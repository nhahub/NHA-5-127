"""Shared data helpers for the COPD scripts.

The cleaning itself (missing values, outliers, correlated column) is done and explained in
COPD_EDA_Cleaning.ipynb, which writes COPD_clean.csv and artifacts/copd_cleaning.json.
LazyPredict, Grid Search and the final model all read that file through these helpers,
so every step uses exactly the same split and the same balancing.

Leakage-safe splitting
----------------------
The file has no respondent ID and many people give identical answers, so a plain random split
puts the same "profile" (the same 6 answers) in both train and test (about 47% of test rows had an
identical profile in train). Dropping those rows would change the COPD rate (8.1% -> 11.3%) and break
calibration, so instead every split is GROUPED by profile: all people with the same answers go to the
same side. Nothing is dropped, and train / calibration / test never share a profile.
"""
import json
from pathlib import Path

import numpy as np
import pandas as pd
from imblearn.under_sampling import RandomUnderSampler
from sklearn.model_selection import StratifiedGroupKFold

ROOT = Path(__file__).resolve().parent
CLEAN_CSV = ROOT / "COPD_clean.csv"
CLEANING_JSON = ROOT / "artifacts" / "copd_cleaning.json"
GROUP_COLUMN = "profile_id"


def cleaning_settings() -> dict:
    if not CLEANING_JSON.exists():
        raise FileNotFoundError(
            f"{CLEANING_JSON} not found. Run COPD_EDA_Cleaning.ipynb first (it creates the clean data).")
    return json.loads(CLEANING_JSON.read_text())


# ----------------------------------------------------------------- grouped splitting
def profile_ids(X: pd.DataFrame) -> np.ndarray:
    """One integer per distinct combination of feature values (NaN counts as a value)."""
    return pd.util.hash_pandas_object(X, index=False).to_numpy().view("int64")


def group_split_idx(y, groups, test_size=0.20, random_state=42):
    """Stratified split in which a group (profile) never appears on both sides.

    Returns positional (train_idx, test_idx). Only y, groups and the row order matter, so the
    notebook and the scripts get exactly the same partition.
    """
    n_splits = int(round(1 / test_size))
    sgkf = StratifiedGroupKFold(n_splits=n_splits, shuffle=True, random_state=random_state)
    y = np.asarray(y)
    return next(sgkf.split(np.zeros(len(y)), y, groups=np.asarray(groups)))


def shared_profiles(groups_a, groups_b) -> int:
    """Number of rows in B whose profile also appears in A (0 = no overlap)."""
    return int(np.isin(np.asarray(groups_b), np.asarray(groups_a)).sum())


# ------------------------------------------------------------------------- loading
def load_clean_full():
    """Return (X, y, groups) from the cleaned data produced by the EDA notebook."""
    if not CLEAN_CSV.exists():
        raise FileNotFoundError(f"{CLEAN_CSV} not found. Run COPD_EDA_Cleaning.ipynb first.")
    s = cleaning_settings()
    df = pd.read_csv(CLEAN_CSV)
    X, y = df[s["features"]], df[s["target"]]
    groups = df[GROUP_COLUMN].to_numpy() if GROUP_COLUMN in df.columns else profile_ids(X)
    return X, y, groups


def load_clean():
    """Return (X, y) from the cleaned data produced by the EDA notebook."""
    X, y, _ = load_clean_full()
    return X, y


def get_train_test_groups(test_size=0.20, random_state=42):
    """Grouped 80/20 split: (X_train, X_test, y_train, y_test, groups_train, groups_test)."""
    X, y, g = load_clean_full()
    tr, te = group_split_idx(y, g, test_size, random_state)
    return X.iloc[tr], X.iloc[te], y.iloc[tr], y.iloc[te], g[tr], g[te]


def get_train_test(test_size=0.20, random_state=42):
    """Same grouped split as the notebook and every other COPD script."""
    return get_train_test_groups(test_size, random_state)[:4]


def balance(X, y, random_state=42):
    """Balance 50/50 by random under-sampling. Use on TRAINING data only, never on test."""
    Xb, yb = RandomUnderSampler(random_state=random_state).fit_resample(X, y)
    return Xb, yb


# ---------------------------------------------------------------------- inference
def prepare_patient(patient: dict):
    """Raw survey answers for one patient -> (one-row frame ready for the model, missing fields).

    Accepts the original survey fields (including SMOKE100, which is no longer a model feature
    but is used to fill SMOKDAY2 for never-smokers), applies the same clipping and filling
    as the notebook, and returns the model columns in the right order.
    """
    s = cleaning_settings()
    row = {k: (np.nan if v is None else v) for k, v in patient.items()}
    if row.get("SMOKE100") == 2:                      # never smoked -> not asked about current smoking
        row["SMOKDAY2"] = 0
    df = pd.DataFrame([row]).reindex(columns=s["features"]).apply(pd.to_numeric, errors="raise")
    lo, hi = s["bmi_clip"]
    df["BMI"] = df["BMI"].clip(lo, hi)
    missing = [c for c in s["features"] if pd.isna(df.at[0, c])]
    return df.fillna(s["fill_values"]), missing
