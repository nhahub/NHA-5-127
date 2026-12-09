"""Shared configuration, data loading and calibration helpers.

calibration.py (analysis) and train_final.py (packaging) both import from here,
so there are exactly two places to touch when the rest of the team's work lands:

    * LGBM_PARAMS          -> paste the best Optuna / RandomizedSearchCV params
    * engineer_features()  -> add the engineered columns

After changing either one, re-run `python -m experiments.calibration` and
`python -m production.train_final` from the repo root.
"""
from __future__ import annotations

from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    average_precision_score,
    brier_score_loss,
    log_loss,
    precision_recall_curve,
    roc_auc_score,
)
from sklearn.model_selection import GroupShuffleSplit, StratifiedKFold

ROOT = Path(__file__).resolve().parent          # production/
REPO_ROOT = ROOT.parent                            # repo root (data + artifacts live here)
CSV_PATH = REPO_ROOT / "diabetes_data.csv"
ARTIFACT_DIR = REPO_ROOT / "artifacts"
MODEL_PATH = ARTIFACT_DIR / "diabetes_risk_model.joblib"

RANDOM_STATE = 42
TARGET_RECALL = 0.80      # screening goal from analysis.py
HIGH_RISK_CUTOFF = 0.50   # calibrated probability above which risk is labelled "High"

# Currently the LightGBM settings from analysis.py (no class weights, so the
# probabilities start out close to calibrated). Replace with the tuned values.
LGBM_PARAMS = dict(
    n_estimators=250,
    max_depth=6,
    num_leaves=31,
    learning_rate=0.05,
    random_state=RANDOM_STATE,
    n_jobs=-1,
    verbose=-1,
)


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Hook for the feature-engineering work. Must work on raw patient columns only.

    It is applied during training AND inside predict_risk(), so anything added here
    reaches the packaged model automatically. Currently a no-op.
    """
    return df


# Features typically present in lab OCR output (via lab_adapter). Everything else
# is survey/lifestyle/history and is often missing at lab-inference time.
LAB_MAPPABLE = ["HighBP", "HighChol", "CholCheck", "BMI", "Smoker", "Sex", "Age"]
SURVEY_ONLY = ["Stroke", "HeartDiseaseorAttack", "PhysActivity", "Fruits", "Veggies",
               "HvyAlcoholConsump", "AnyHealthcare", "NoDocbcCost", "GenHlth",
               "MentHlth", "PhysHlth", "DiffWalk", "Education", "Income"]

# Missingness augmentation rates used to make the model robust to lab-partial input.
MASK_SURVEY_RATE = 0.60   # P(mask each survey-only field in an augmented copy)
MASK_MAPPABLE_RATE = 0.10  # P(mask each lab-mappable field (simulates absent panel item)


def apply_lab_missingness(X: pd.DataFrame, seed: int = 0,
                          survey_rate: float = MASK_SURVEY_RATE,
                          mappable_rate: float = MASK_MAPPABLE_RATE) -> pd.DataFrame:
    """Return a copy of X with random NaNs injected to mimic lab-partial input.

    Survey-only columns are masked aggressively, lab-mappable ones rarely.
    LightGBM handles NaN natively, so no imputation is needed.
    """
    rng = np.random.default_rng(seed)
    Xm = X.copy()
    for col in X.columns:
        rate = survey_rate if col in SURVEY_ONLY else mappable_rate if col in LAB_MAPPABLE else 0.0
        if rate > 0:
            Xm.loc[rng.random(len(Xm)) < rate, col] = np.nan
    return Xm


def labs_only_frame(X: pd.DataFrame) -> pd.DataFrame:
    """Worst-case lab input: keep only lab-mappable columns, mask the rest."""
    Xm = X.copy()
    Xm[SURVEY_ONLY] = np.nan
    return Xm


# --------------------------------------------------------------------------- data
def load_data(path: Path = CSV_PATH) -> tuple[pd.DataFrame, pd.Series]:
    """Load CDC data, remove exact source-row duplicates, and return features/target."""
    df = pd.read_csv(path)
    if "Diabetes_binary" in df:
        raw_target = df.pop("Diabetes_binary")
        y = raw_target
    elif "Diabetes" in df:
        raw_target = df.pop("Diabetes")
        y = raw_target
    elif "Diabetes_012" in df:
        raw_target = df.pop("Diabetes_012")
        # This is a diagnosed-diabetes target, not a prediabetes screen.
        y = raw_target == 2
    else:
        raise ValueError(f"No diabetes target column found in {path}")

    source_rows = df.copy()
    source_rows["__source_target"] = raw_target
    keep = ~source_rows.duplicated()
    return df.loc[keep].reset_index(drop=True), y.loc[keep].astype(int).reset_index(drop=True)


def get_splits() -> dict[str, tuple[pd.DataFrame, np.ndarray]]:
    """Return fit / cal / test splits without identical-feature leakage.

    Exact source duplicates are removed in ``load_data``. Identical feature profiles
    are then grouped so each profile belongs to only one split. The test split is 20%;
    the remaining data is split 75/25 into fit and calibration. Test is never used
    for fitting or selection.
    """
    X, y = load_data()
    X = engineer_features(X)
    groups = pd.util.hash_pandas_object(X, index=False).to_numpy()
    outer_split = GroupShuffleSplit(
        n_splits=1, test_size=0.20, random_state=RANDOM_STATE
    )
    train_val_idx, test_idx = next(outer_split.split(X, y, groups))
    X_train_val, y_train_val = X.iloc[train_val_idx], y.iloc[train_val_idx]
    train_val_groups = groups[train_val_idx]

    inner_split = GroupShuffleSplit(
        n_splits=1, test_size=0.25, random_state=RANDOM_STATE + 1
    )
    fit_idx, cal_idx = next(inner_split.split(X_train_val, y_train_val, train_val_groups))
    return {
        "fit": (X_train_val.iloc[fit_idx], y_train_val.iloc[fit_idx].to_numpy()),
        "cal": (X_train_val.iloc[cal_idx], y_train_val.iloc[cal_idx].to_numpy()),
        "test": (X.iloc[test_idx], y.iloc[test_idx].to_numpy()),
    }


# ---------------------------------------------------------------- calibrators
def _logit(p: np.ndarray) -> np.ndarray:
    p = np.clip(np.asarray(p, dtype=float), 1e-6, 1 - 1e-6)
    return np.log(p / (1 - p)).reshape(-1, 1)


def fit_calibrator(method: str, p_raw: np.ndarray, y: np.ndarray):
    """method: 'none' | 'sigmoid' (Platt scaling) | 'isotonic'."""
    if method == "none":
        return None
    if method == "sigmoid":
        # Platt scaling: logistic regression on the model's log-odds.
        return LogisticRegression(C=1e6, max_iter=1000).fit(_logit(p_raw), y)
    if method == "isotonic":
        return IsotonicRegression(out_of_bounds="clip", y_min=0.0, y_max=1.0).fit(p_raw, y)
    raise ValueError(f"Unknown calibration method: {method}")


def apply_calibrator(method: str, calibrator, p_raw: np.ndarray) -> np.ndarray:
    p_raw = np.asarray(p_raw, dtype=float)
    if method == "none":
        return p_raw
    if method == "sigmoid":
        return calibrator.predict_proba(_logit(p_raw))[:, 1]
    if method == "isotonic":
        return calibrator.predict(p_raw)
    raise ValueError(f"Unknown calibration method: {method}")


def select_method(p_raw: np.ndarray, y: np.ndarray, methods=("sigmoid", "isotonic"), n_splits: int = 5):
    """Pick the calibrator with the lowest cross-validated Brier score on the calibration set.

    Only the calibration split is used, so the test set is never consulted.
    """
    skf = StratifiedKFold(n_splits=n_splits, shuffle=True, random_state=RANDOM_STATE)
    scores = {m: [] for m in methods}
    for tr, va in skf.split(p_raw, y):
        for m in methods:
            cal = fit_calibrator(m, p_raw[tr], y[tr])
            scores[m].append(brier_score_loss(y[va], apply_calibrator(m, cal, p_raw[va])))
    mean_scores = {m: float(np.mean(v)) for m, v in scores.items()}
    return min(mean_scores, key=mean_scores.get), mean_scores


# -------------------------------------------------------------------- metrics
def expected_calibration_error(y: np.ndarray, p: np.ndarray, n_bins: int = 15) -> float:
    """Weighted average gap between predicted probability and observed rate per bin."""
    y = np.asarray(y, dtype=float)
    p = np.asarray(p, dtype=float)
    bins = np.clip((p * n_bins).astype(int), 0, n_bins - 1)
    ece = 0.0
    for b in range(n_bins):
        mask = bins == b
        if mask.any():
            ece += mask.mean() * abs(p[mask].mean() - y[mask].mean())
    return float(ece)


def calibration_metrics(y: np.ndarray, p: np.ndarray) -> dict:
    return {
        "Brier": brier_score_loss(y, p),
        "LogLoss": log_loss(y, np.clip(p, 1e-6, 1 - 1e-6)),
        "ECE": expected_calibration_error(y, p),
        "MeanPredicted": float(np.mean(p)),
        "ObservedRate": float(np.mean(y)),
        "ROC-AUC": roc_auc_score(y, p),
        "PR-AUC": average_precision_score(y, p),
    }


def pick_clinical_threshold(y: np.ndarray, p: np.ndarray, target_recall: float = TARGET_RECALL) -> float:
    """Highest threshold (so best precision) that still reaches the target recall."""
    _, recalls, thresholds = precision_recall_curve(y, p)
    ok = np.where(recalls[:-1] >= target_recall)[0]
    if len(ok) == 0:
        # Target recall unreachable: fall back to the lowest threshold (max recall).
        return float(thresholds[0])
    return float(thresholds[ok[-1]])


def threshold_report(y: np.ndarray, p: np.ndarray, threshold: float) -> dict:
    pred = np.asarray(p) >= threshold
    y = np.asarray(y)
    tp = int(np.sum(pred & (y == 1)))
    fp = int(np.sum(pred & (y == 0)))
    fn = int(np.sum(~pred & (y == 1)))
    tn = int(np.sum(~pred & (y == 0)))
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    precision = tp / (tp + fp) if (tp + fp) else 0.0
    specificity = tn / (tn + fp) if (tn + fp) else 0.0
    return {
        "Threshold": threshold,
        "Recall": recall,
        "Precision": precision,
        "Specificity": specificity,
        "F1": 2 * precision * recall / (precision + recall) if (precision + recall) else 0.0,
        "FlaggedShare": float(np.mean(pred)) if len(pred) else 0.0,
        "TP": tp, "FP": fp, "FN": fn, "TN": tn,
    }
