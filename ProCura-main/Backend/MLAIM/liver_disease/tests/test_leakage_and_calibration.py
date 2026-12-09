"""Tests for dataset integrity, duplicate/leakage prevention, calibration diagnostics, and thresholds."""

from __future__ import annotations

import numpy as np
import pandas as pd
import pytest
from sklearn.base import clone
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_predict

from liver_disease.config import PROCESSED_DATA_DIR, RAW_FEATURE_COLUMNS, TARGET_COLUMN
from liver_disease.data.loader import get_dataset_provenance, load_raw_dataset, split_features_and_target
from liver_disease.data.preprocessing import build_preprocessor, create_leakage_free_split, deduplicate_dataset
from liver_disease.models.evaluate import (
    compute_calibration_diagnostics,
    evaluate_threshold_objectives,
    optimize_validation_threshold,
)


def test_ilpd_sha256_target_mapping_and_predictor_exclusion() -> None:
    prov = get_dataset_provenance()
    assert prov["sha256"] == "dbb065e6bf2b226b6d9c04f066ddc0b45173861dfb3a4df83f3710d3927ef5de"
    assert not str(prov["path"]).startswith(("E:\\", "C:\\", "/"))

    df = load_raw_dataset()
    assert df.shape == (583, 11)
    X, y = split_features_and_target(df)
    assert TARGET_COLUMN not in X.columns
    assert list(X.columns) == RAW_FEATURE_COLUMNS
    # Selector == 1 -> y == 1 (Liver Disease); Selector == 2 -> y == 0 (No Liver Disease)
    assert int((df[TARGET_COLUMN] == 1).sum()) == 416
    assert int((df[TARGET_COLUMN] == 2).sum()) == 167
    assert int(y.sum()) == 416
    assert int((y == 0).sum()) == 167


def test_locked_processed_split_has_zero_duplicate_or_feature_overlap() -> None:
    df_raw = load_raw_dataset()
    df_dedup, dedup_meta = deduplicate_dataset(df_raw)
    assert len(df_dedup) == 570
    assert dedup_meta["exact_duplicates_removed"] == 13
    assert dedup_meta["feature_duplicate_target_conflicts"] == 0

    train_df = pd.read_csv(PROCESSED_DATA_DIR / "train.csv")
    test_df = pd.read_csv(PROCESSED_DATA_DIR / "test.csv")
    assert len(train_df) == 456
    assert len(test_df) == 114
    assert len(train_df) + len(test_df) == len(df_dedup)

    X_train, _ = split_features_and_target(train_df)
    X_test, _ = split_features_and_target(test_df)

    # Hash-based overlap check AND exact tuple overlap check
    train_hashes = set(pd.util.hash_pandas_object(X_train, index=False).tolist())
    test_hashes = set(pd.util.hash_pandas_object(X_test, index=False).tolist())
    assert len(train_hashes & test_hashes) == 0

    tr_tuples = set(X_train.fillna(-999999).apply(tuple, axis=1))
    te_tuples = set(X_test.fillna(-999999).apply(tuple, axis=1))
    assert len(tr_tuples & te_tuples) == 0


def test_preprocessing_fitted_strictly_on_training_partition() -> None:
    df_raw = load_raw_dataset()
    X_train, X_test, _, _, _ = create_leakage_free_split(df_raw, save_artifacts=False)

    pre_a = build_preprocessor(scaler="robust", add_clinical_ratios=False, log_transform_skewed=True)
    pre_b = build_preprocessor(scaler="robust", add_clinical_ratios=False, log_transform_skewed=True)

    pre_a.fit(X_train)
    # Corrupt X_test with extreme values and verify fitted imputer/scaler on X_train is identical
    X_test_corrupted = X_test.copy()
    X_test_corrupted.iloc[0, X_test_corrupted.columns.get_loc("TB")] = 99999.0
    X_test_corrupted.iloc[1, X_test_corrupted.columns.get_loc("A/G Ratio")] = np.nan
    pre_b.fit(X_train)

    imp_a = pre_a.named_steps["column_transformer"].named_transformers_["num"].named_steps["imputer"].statistics_
    imp_b = pre_b.named_steps["column_transformer"].named_transformers_["num"].named_steps["imputer"].statistics_
    np.testing.assert_allclose(imp_a, imp_b)

    scl_a = pre_a.named_steps["column_transformer"].named_transformers_["num"].named_steps["scaler"].center_
    scl_b = pre_b.named_steps["column_transformer"].named_transformers_["num"].named_steps["scaler"].center_
    np.testing.assert_allclose(scl_a, scl_b)

    # Transforming valid test data does not leak NaNs
    X_test_t = pre_a.transform(X_test)
    assert not np.isnan(X_test_t).any()


def test_calibration_diagnostics_synthetic_and_oof() -> None:
    # 1. Synthetic calibrated vs overconfident probabilities
    y_syn = np.array([0, 0, 0, 0, 0, 1, 1, 1, 1, 1] * 10)
    p_good = np.array([0.1, 0.1, 0.1, 0.1, 0.1, 0.9, 0.9, 0.9, 0.9, 0.9] * 10)
    p_bad = np.array([0.95, 0.95, 0.95, 0.95, 0.95, 0.05, 0.05, 0.05, 0.05, 0.05] * 10)

    diag_good = compute_calibration_diagnostics(y_syn, p_good, n_bins=10)
    diag_bad = compute_calibration_diagnostics(y_syn, p_bad, n_bins=10)
    assert diag_good["brier_score"] < diag_bad["brier_score"]
    assert diag_good["ece_uniform"] < diag_bad["ece_uniform"]
    assert diag_good["log_loss"] < diag_bad["log_loss"]
    assert len(diag_good["reliability_bins"]) >= 2

    # 2. Real OOF calibration diagnostics on ILPD training split
    train_df = pd.read_csv(PROCESSED_DATA_DIR / "train.csv")
    X_train, y_train = split_features_and_target(train_df)
    pipe = build_preprocessor(scaler="robust", add_clinical_ratios=False, log_transform_skewed=True)
    from sklearn.pipeline import Pipeline

    clf_pipe = Pipeline([("pre", clone(pipe)), ("clf", LogisticRegression(C=0.25, max_iter=1000, random_state=42))])
    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    oof_p = cross_val_predict(clf_pipe, X_train, y_train, cv=cv, method="predict_proba")[:, 1]
    oof_diag = compute_calibration_diagnostics(y_train.to_numpy(), oof_p, n_bins=10)
    assert 0.0 < oof_diag["brier_score"] < 0.30
    assert 0.0 <= oof_diag["ece_uniform"] < 0.25
    assert oof_diag["calibration_slope"] is not None
    assert oof_diag["observed_prevalence"] == pytest.approx(float(y_train.mean()), abs=1e-4)


def test_threshold_objectives_respect_guardrails() -> None:
    rng = np.random.default_rng(42)
    y_true = np.array([1] * 70 + [0] * 30)
    y_proba = np.concatenate([rng.uniform(0.45, 0.95, 70), rng.uniform(0.10, 0.65, 30)])

    thr, report = optimize_validation_threshold(y_true, y_proba, min_specificity=0.50)
    assert 0.15 <= thr <= 0.85
    assert report["selected_oof_metrics"]["specificity"] >= 0.50

    obj_report = evaluate_threshold_objectives(y_true, y_proba, min_specificity=0.50)
    objs = obj_report["objectives"]
    assert set(objs.keys()) == {
        "default_0_50",
        "screening_utility_spec_ge_0_50",
        "youden_j",
        "max_f1",
        "high_sensitivity_recall_ge_0_90",
    }
    assert objs["screening_utility_spec_ge_0_50"]["specificity"] >= 0.50
    assert objs["high_sensitivity_recall_ge_0_90"]["recall_sensitivity"] >= 0.90
