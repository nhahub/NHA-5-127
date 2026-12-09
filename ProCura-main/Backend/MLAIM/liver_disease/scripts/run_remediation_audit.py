"""Reproducible audit script for Phases 4, 5, 6, & 7 remediation:
1. Refreshes data_audit_report.json with portable relative provenance paths.
2. Runs strictly leakage-free Nested 5x5 Stratified CV on X_train ONLY.
3. Evaluates calibration diagnostics (OOF + single-pass Holdout Test) and
   multi-objective threshold trade-offs (OOF only) on the frozen pipeline.
4. Updates metadata & evaluation reports with portable paths and full diagnostics
   when the frozen model satisfies the Nested-CV retention criteria.
"""

from __future__ import annotations

import sys
import warnings
from pathlib import Path
from typing import Any, Dict

import joblib
import pandas as pd
from sklearn.base import clone
from sklearn.model_selection import StratifiedKFold, cross_val_predict

PROJECT_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(PROJECT_ROOT / "src"))

from liver_disease.config import (
    DEFAULT_MODEL_ARTIFACT_PATH,
    FIGURES_DIR,
    MODEL_METADATA_PATH,
    PROCESSED_DATA_DIR,
    RANDOM_STATE,
    REPORTS_DIR,
    ensure_project_directories,
)
from liver_disease.data.loader import get_dataset_provenance, load_raw_dataset, split_features_and_target
from liver_disease.data.validation import run_comprehensive_data_audit
from liver_disease.models.evaluate import (
    compute_calibration_diagnostics,
    evaluate_threshold_objectives,
    save_oof_and_test_calibration_plot,
)
from liver_disease.models.predict import _sanitize_dataset_info
from liver_disease.models.train import run_nested_cv_audit
from liver_disease.utils.io import load_json, save_json
from liver_disease.utils.logging_config import setup_logging


def _rel_path(raw: str) -> str:
    p = Path(raw)
    if not raw:
        return raw
    try:
        return p.resolve().relative_to(PROJECT_ROOT.resolve()).as_posix()
    except Exception:
        if "artifacts" in p.parts:
            idx = p.parts.index("artifacts")
            return "/".join(p.parts[idx:])
        return p.name


def main() -> None:
    logger = setup_logging("INFO")
    ensure_project_directories()

    # 1. Refresh data_audit_report.json with portable relative path
    df_raw = load_raw_dataset()
    provenance = get_dataset_provenance()
    audit = run_comprehensive_data_audit(df_raw)
    save_json({"provenance": provenance, "audit": audit}, REPORTS_DIR / "data_audit_report.json")
    logger.info("Refreshed data_audit_report.json with portable provenance path.")

    # 2. Load locked train/test split
    X_train, y_train = split_features_and_target(pd.read_csv(PROCESSED_DATA_DIR / "train.csv"))
    X_test, y_test = split_features_and_target(pd.read_csv(PROCESSED_DATA_DIR / "test.csv"))

    # 3. Nested 5x5 CV audit on X_train ONLY
    logger.info("Running strictly leakage-free Nested 5x5 CV audit on X_train (n=%d)...", len(X_train))
    nested_report = run_nested_cv_audit(
        X_train=X_train,
        y_train=y_train,
        add_clinical_ratios=False,
        log_transform_skewed=True,
        random_state=RANDOM_STATE,
        n_jobs=1,
    )
    save_json(nested_report, REPORTS_DIR / "nested_cv_benchmark.json")
    logger.info("Saved nested_cv_benchmark.json")

    print("\n=== NESTED 5x5 CV AUDIT (X_train ONLY, n=456) ===")
    for row in nested_report["candidates"]:
        cal = row["pooled_oof_calibration"]
        print(
            f"{row['candidate']:28s} | FoldROC={row['roc_auc_mean']:.4f}+/-{row['roc_auc_std']:.4f} "
            f"| PoolROC={row['pooled_oof_roc_auc']:.4f} | PoolPR={row['pooled_oof_pr_auc']:.4f} "
            f"| Brier={cal['brier_score']:.4f} | LogLoss={cal['log_loss']:.4f} "
            f"| ECE={cal['ece_uniform']:.4f} | MCE={cal['mce_uniform']:.4f} | Slope={cal['calibration_slope']}"
        )

    # Check retention vs replacement decision rule
    rows_by_name = {r["candidate"]: r for r in nested_report["candidates"]}
    sv_row = rows_by_name["SoftVoting_ET_RF_LR"]
    uncalibrated_singles = [
        r for r in nested_report["candidates"]
        if not any(s in r["candidate"] for s in ("SoftVoting", "Sigmoid", "Isotonic"))
    ]
    best_single = max(uncalibrated_singles, key=lambda r: r["roc_auc_mean"])
    roc_gap = best_single["roc_auc_mean"] - sv_row["roc_auc_mean"]
    brier_gap = sv_row["pooled_oof_calibration"]["brier_score"] - best_single["pooled_oof_calibration"]["brier_score"]
    ece_gap = sv_row["pooled_oof_calibration"]["ece_uniform"] - best_single["pooled_oof_calibration"]["ece_uniform"]

    cal_variants = [rows_by_name["SoftVoting_ET_RF_LR_Sigmoid"], rows_by_name["SoftVoting_ET_RF_LR_Isotonic"]]
    best_cal_brier_gain = max(
        sv_row["pooled_oof_calibration"]["brier_score"] - c["pooled_oof_calibration"]["brier_score"]
        for c in cal_variants
    )
    best_cal_ece_gain = max(
        sv_row["pooled_oof_calibration"]["ece_uniform"] - c["pooled_oof_calibration"]["ece_uniform"]
        for c in cal_variants
    )

    replan_needed = (
        roc_gap > 0.015
        or brier_gap > 0.010
        or ece_gap > 0.010
        or (best_cal_brier_gain >= 0.005 and best_cal_ece_gain >= 0.015)
    )
    print(
        f"\nRetention check: best_single={best_single['candidate']} (ROC_gap={roc_gap:+.4f}, "
        f"Brier_gap={brier_gap:+.4f}, ECE_gap={ece_gap:+.4f}); "
        f"cal_gains=(Brier={best_cal_brier_gain:+.4f}, ECE={best_cal_ece_gain:+.4f}) -> "
        f"replan_needed={replan_needed}"
    )

    # 4. Evaluate frozen pipeline on 5-fold OOF (X_train) and single-pass X_test
    bundle: Dict[str, Any] = joblib.load(DEFAULT_MODEL_ARTIFACT_PATH)
    frozen_pipe = bundle["pipeline"]
    cv_oof = StratifiedKFold(n_splits=5, shuffle=True, random_state=RANDOM_STATE)
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        oof_proba = cross_val_predict(
            clone(frozen_pipe),
            X_train,
            y_train,
            cv=cv_oof,
            method="predict_proba",
            n_jobs=1,
        )[:, 1]
    test_proba = frozen_pipe.predict_proba(X_test)[:, 1]

    cal_oof = compute_calibration_diagnostics(y_train.to_numpy(), oof_proba, n_bins=10)
    cal_test = compute_calibration_diagnostics(y_test.to_numpy(), test_proba, n_bins=10)
    thr_objectives = evaluate_threshold_objectives(y_train.to_numpy(), oof_proba, min_specificity=0.50)
    cal_plot_rel = save_oof_and_test_calibration_plot(
        y_oof=y_train.to_numpy(),
        p_oof=oof_proba,
        y_test=y_test.to_numpy(),
        p_test=test_proba,
        model_name=str(bundle["model_name"]),
        figures_dir=FIGURES_DIR,
    )

    cal_and_thr_report = {
        "model_name": bundle["model_name"],
        "calibration_method": bundle.get("calibration_method", "none"),
        "decision_threshold": float(bundle["decision_threshold"]),
        "oof_calibration_diagnostics": cal_oof,
        "holdout_test_calibration_diagnostics": cal_test,
        "oof_threshold_objectives": thr_objectives["objectives"],
        "calibration_comparison_figure": cal_plot_rel,
        "replan_triggered": replan_needed,
    }
    save_json(cal_and_thr_report, REPORTS_DIR / "calibration_and_threshold_report.json")
    print("\n=== FROZEN PIPELINE CALIBRATION DIAGNOSTICS ===")
    print("OOF (n=456):", {k: v for k, v in cal_oof.items() if k != "reliability_bins"})
    print("TEST (n=114):", {k: v for k, v in cal_test.items() if k != "reliability_bins"})
    print("\n=== OOF MULTI-OBJECTIVE THRESHOLD SUMMARY ===")
    for obj_name, obj_vals in thr_objectives["objectives"].items():
        print(
            f"{obj_name:32s} | thr={obj_vals['threshold']:.2f} | Rec={obj_vals['recall_sensitivity']:.4f} "
            f"| Spec={obj_vals['specificity']:.4f} | Prec={obj_vals['precision']:.4f} "
            f"| F1={obj_vals['f1_score']:.4f} | BalAcc={obj_vals['balanced_accuracy']:.4f} "
            f"| FPR={obj_vals['fpr']:.4f} | FNR={obj_vals['fnr']:.4f}"
        )

    if replan_needed:
        print("REPLAN_REQUIRED=True")
        return

    # 5. Update model_metadata.json and final_evaluation_report.json with portable paths & diagnostics
    meta = load_json(MODEL_METADATA_PATH)
    meta["artifact_path"] = "artifacts/models/liver_disease_pipeline.joblib"
    meta["dataset_info"] = _sanitize_dataset_info(meta.get("dataset_info", {}))
    if isinstance(meta.get("figures"), dict):
        meta["figures"] = {k: _rel_path(str(v)) for k, v in meta["figures"].items()}
        meta["figures"]["oof_and_test_calibration_curve"] = cal_plot_rel
    meta["evaluation_metrics"]["nested_cv_unbiased_audit"] = [
        {k: v for k, v in r.items() if k != "pooled_oof_calibration"} | {
            "pooled_oof_brier": r["pooled_oof_calibration"]["brier_score"],
            "pooled_oof_log_loss": r["pooled_oof_calibration"]["log_loss"],
            "pooled_oof_ece_uniform": r["pooled_oof_calibration"]["ece_uniform"],
            "pooled_oof_mce_uniform": r["pooled_oof_calibration"]["mce_uniform"],
            "pooled_oof_calibration_slope": r["pooled_oof_calibration"]["calibration_slope"],
            "pooled_oof_calibration_intercept": r["pooled_oof_calibration"]["calibration_intercept"],
        }
        for r in nested_report["candidates"]
    ]
    meta["evaluation_metrics"]["calibration_diagnostics_oof"] = cal_oof
    meta["evaluation_metrics"]["calibration_diagnostics_test"] = cal_test
    meta["evaluation_metrics"]["threshold_objectives_oof"] = thr_objectives["objectives"]
    save_json(meta, MODEL_METADATA_PATH)

    final_rep_path = REPORTS_DIR / "final_evaluation_report.json"
    if final_rep_path.exists():
        final_rep = load_json(final_rep_path)
        final_rep["model_metadata"] = meta
        final_rep["nested_cv_unbiased_audit"] = nested_report
        final_rep["calibration_and_threshold_diagnostics"] = cal_and_thr_report
        save_json(final_rep, final_rep_path)

    logger.info("Remediation audit complete; updated metadata and reports cleanly.")


if __name__ == "__main__":
    main()
