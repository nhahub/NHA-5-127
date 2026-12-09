import pandas as pd

from production.common import CSV_PATH, get_splits, load_data


def _feature_profiles(frame):
    return set(pd.util.hash_pandas_object(frame, index=False).to_numpy())


def test_load_data_removes_exact_source_duplicate_rows():
    source = pd.read_csv(CSV_PATH)
    X, _ = load_data()

    assert len(X) == len(source) - int(source.duplicated().sum())


def test_identical_feature_profiles_do_not_cross_fit_calibration_or_test():
    splits = get_splits()
    fit, calibration, test = (
        _feature_profiles(splits[name][0]) for name in ("fit", "cal", "test")
    )

    assert fit.isdisjoint(calibration)
    assert fit.isdisjoint(test)
    assert calibration.isdisjoint(test)
