"""Tests for Model-to-API exact parity, physiological validation, score semantics, and security hardening."""

from __future__ import annotations

import io
import json
import logging
from typing import Any, Dict, List

import pandas as pd
import pytest
from fastapi.testclient import TestClient

from liver_disease.api.main import create_app
from liver_disease.config import (
    API_TO_RAW_COLUMN_MAP,
    DEFAULT_MODEL_ARTIFACT_PATH,
    MODEL_METADATA_PATH,
    PROCESSED_DATA_DIR,
    RAW_TO_API_COLUMN_MAP,
)
from liver_disease.models.predict import LiverDiseasePredictor
from liver_disease.utils.io import load_json

_LOCAL_TEST_API_KEY = "test-secure-api-key-for-automated-qa-only-9f8e7d6c"


def _row_to_api_payload(row: pd.Series) -> Dict[str, Any]:
    payload: Dict[str, Any] = {}
    for raw_col, api_col in RAW_TO_API_COLUMN_MAP.items():
        val = row[raw_col]
        if api_col == "age":
            payload[api_col] = int(val)
        elif api_col == "gender":
            payload[api_col] = str(val).strip()
        else:
            payload[api_col] = float(val)
    return payload


def test_model_to_api_exact_parity_on_holdout_records(
    api_client: TestClient,
    auth_headers: Dict[str, str],
) -> None:
    predictor = LiverDiseasePredictor(DEFAULT_MODEL_ARTIFACT_PATH)
    test_df = pd.read_csv(PROCESSED_DATA_DIR / "test.csv")

    # Select 10 diverse valid holdout records satisfying physiological DB<=TB & ALB<=TP
    valid_df = test_df[
        (test_df["DB"] <= test_df["TB"]) & (test_df["ALB"] <= test_df["TP"])
    ].head(10).reset_index(drop=True)
    assert len(valid_df) == 10

    raw_features = valid_df[list(API_TO_RAW_COLUMN_MAP.values())]
    direct_pipe_probs = predictor.pipeline.predict_proba(raw_features)[:, 1]

    api_records: List[Dict[str, Any]] = []
    for idx, row in valid_df.iterrows():
        payload = _row_to_api_payload(row)
        api_records.append(payload)

        direct_one = predictor.predict_one(payload)
        resp = api_client.post("/predict", json=payload, headers=auth_headers)
        assert resp.status_code == 200
        api_one = resp.json()

        expected_prob = round(float(direct_pipe_probs[idx]), 4)
        assert direct_one["probability"] == expected_prob
        assert api_one["probability"] == direct_one["probability"]
        assert api_one["model_score"] == api_one["probability"]
        assert api_one["prediction"] == direct_one["prediction"]
        assert api_one["risk_category"] == direct_one["risk_category"]
        assert api_one["decision_threshold"] == direct_one["decision_threshold"]
        assert api_one["is_clinically_calibrated"] is False

    # Batch CSV parity check on the exact same 10 records
    csv_buf = io.StringIO()
    pd.DataFrame(api_records).to_csv(csv_buf, index=False)
    batch_resp = api_client.post(
        "/predict/batch",
        files={"file": ("parity.csv", csv_buf.getvalue().encode("utf-8"), "text/csv")},
        headers=auth_headers,
    )
    assert batch_resp.status_code == 200
    batch_preds = batch_resp.json()["predictions"]
    assert len(batch_preds) == 10
    for idx, bp in enumerate(batch_preds):
        assert bp["probability"] == round(float(direct_pipe_probs[idx]), 4)
        assert bp["model_score"] == bp["probability"]
        assert bp["is_clinically_calibrated"] is False


def test_score_semantics_and_prevalence_disclosure(
    api_client: TestClient,
    auth_headers: Dict[str, str],
    sample_high_risk_patient: Dict[str, Any],
) -> None:
    pred_resp = api_client.post("/predict", json=sample_high_risk_patient, headers=auth_headers)
    assert pred_resp.status_code == 200
    body = pred_resp.json()
    assert body["model_score"] == body["probability"]
    assert body["is_clinically_calibrated"] is False
    assert body["score_type"] == "uncalibrated_ilpd_model_score"
    assert body["training_cohort_prevalence"] == pytest.approx(0.7127, abs=0.01)
    assert "71.3%" in body["prevalence_note"]

    info_resp = api_client.get("/model-info", headers=auth_headers)
    assert info_resp.status_code == 200
    info = info_resp.json()
    assert info["is_clinically_calibrated"] is False
    assert info["score_type"] == "uncalibrated_ilpd_model_score"
    assert info["risk_band_explanation"]


def test_physiological_consistency_validation(
    api_client: TestClient,
    auth_headers: Dict[str, str],
    sample_high_risk_patient: Dict[str, Any],
) -> None:
    # Direct bilirubin > Total bilirubin -> 422
    bad_db = {**sample_high_risk_patient, "total_bilirubin": 1.0, "direct_bilirubin": 1.5}
    r1 = api_client.post("/predict", json=bad_db, headers=auth_headers)
    assert r1.status_code == 422
    assert "direct_bilirubin" in r1.text

    # Albumin > Total proteins -> 422
    bad_alb = {**sample_high_risk_patient, "total_proteins": 5.0, "albumin": 5.5}
    r2 = api_client.post("/predict", json=bad_alb, headers=auth_headers)
    assert r2.status_code == 422
    assert "albumin" in r2.text

    # Boundary equalities (DB == TB, ALB == TP) -> 200
    edge_ok = {
        **sample_high_risk_patient,
        "total_bilirubin": 2.0,
        "direct_bilirubin": 2.0,
        "total_proteins": 5.0,
        "albumin": 5.0,
    }
    r3 = api_client.post("/predict", json=edge_ok, headers=auth_headers)
    assert r3.status_code == 200


def test_security_headers_and_no_host_path_leakage(
    api_client: TestClient,
    auth_headers: Dict[str, str],
    sample_high_risk_patient: Dict[str, Any],
) -> None:
    resp = api_client.post("/predict", json=sample_high_risk_patient, headers=auth_headers)
    assert resp.status_code == 200
    assert resp.headers.get("X-Content-Type-Options") == "nosniff"
    assert resp.headers.get("X-Frame-Options") == "DENY"
    assert resp.headers.get("Referrer-Policy") == "no-referrer"
    assert resp.headers.get("Cache-Control") == "no-store"

    info_resp = api_client.get("/model-info", headers=auth_headers)
    assert info_resp.status_code == 200
    info_str = json.dumps(info_resp.json())
    assert "E:\\" not in info_str and "C:\\" not in info_str and "Users\\" not in info_str

    meta = load_json(MODEL_METADATA_PATH)
    meta_str = json.dumps(meta)
    assert "E:\\" not in meta_str and "C:\\" not in meta_str and "Users\\" not in meta_str


def test_rate_limiting_and_upload_size_limit(
    monkeypatch: pytest.MonkeyPatch,
    sample_high_risk_patient: Dict[str, Any],
) -> None:
    monkeypatch.setenv("LIVER_API_KEY", _LOCAL_TEST_API_KEY)
    monkeypatch.setenv("MAX_UPLOAD_BYTES", "220")
    headers = {"X-API-Key": _LOCAL_TEST_API_KEY}

    app = create_app(
        model_artifact_path=DEFAULT_MODEL_ARTIFACT_PATH,
        rate_limit_requests=3,
        rate_limit_window_seconds=60,
    )
    with TestClient(app, backend="asyncio") as client:
        for _ in range(3):
            ok = client.post("/predict", json=sample_high_risk_patient, headers=headers)
            assert ok.status_code == 200
        limited = client.post("/predict", json=sample_high_risk_patient, headers=headers)
        assert limited.status_code == 429
        assert int(limited.headers.get("Retry-After", "0")) >= 1

        # Health endpoint remains exempt from rate limiting
        assert client.get("/health").status_code == 200

    # Separate app with higher rate limit to test MAX_UPLOAD_BYTES=220 enforcement
    app_upload = create_app(
        model_artifact_path=DEFAULT_MODEL_ARTIFACT_PATH,
        rate_limit_requests=20,
        rate_limit_window_seconds=60,
    )
    oversized_csv = (
        "age,gender,total_bilirubin,direct_bilirubin,alkaline_phosphotase,"
        "alamine_aminotransferase,aspartate_aminotransferase,total_proteins,albumin,albumin_and_globulin_ratio\n"
        + ("62,Male,10.9,5.5,699,64,100,7.5,3.2,0.74\n" * 5)
    )
    with TestClient(app_upload, backend="asyncio") as client:
        resp_413 = client.post(
            "/predict/batch",
            files={"file": ("big.csv", oversized_csv.encode("utf-8"), "text/csv")},
            headers=headers,
        )
        assert resp_413.status_code == 413

    monkeypatch.setenv("MAX_UPLOAD_BYTES", "4096")
    monkeypatch.setenv("MAX_BATCH_ROWS", "1")
    app_row_limit = create_app(
        model_artifact_path=DEFAULT_MODEL_ARTIFACT_PATH,
        rate_limit_requests=20,
        rate_limit_window_seconds=60,
    )
    csv_with_two_rows = (
        "age,gender,total_bilirubin,direct_bilirubin,alkaline_phosphotase,"
        "alamine_aminotransferase,aspartate_aminotransferase,total_proteins,albumin,albumin_and_globulin_ratio\n"
        + ("62,Male,10.9,5.5,699,64,100,7.5,3.2,0.74\n" * 2)
    )
    with TestClient(app_row_limit, backend="asyncio") as client:
        resp_413 = client.post(
            "/predict/batch",
            files={"file": ("too-many-rows.csv", csv_with_two_rows.encode("utf-8"), "text/csv")},
            headers=headers,
        )
        assert resp_413.status_code == 413


def test_no_patient_phi_logged_during_prediction(
    api_client: TestClient,
    auth_headers: Dict[str, str],
    sample_high_risk_patient: Dict[str, Any],
    caplog: pytest.LogCaptureFixture,
) -> None:
    sentinel_patient = {**sample_high_risk_patient, "alkaline_phosphotase": 699.1234}
    with caplog.at_level(logging.DEBUG):
        resp = api_client.post("/predict", json=sentinel_patient, headers=auth_headers)
    assert resp.status_code == 200
    assert "699.1234" not in caplog.text


def test_procura_shared_api_contract_compatibility(
    sample_high_risk_patient: Dict[str, Any],
) -> None:
    """Verify LiverDiseasePredictor + PatientFeatures + PredictionResponse stay compatible with procura_ml_api.py."""
    from liver_disease.api.schemas import PatientFeatures, PredictionResponse

    validated = PatientFeatures(**sample_high_risk_patient)
    predictor = LiverDiseasePredictor(DEFAULT_MODEL_ARTIFACT_PATH)
    raw_out = predictor.predict_one(validated.model_dump())
    resp_model = PredictionResponse(**raw_out)
    dumped = resp_model.model_dump()
    assert 0 <= dumped["probability"] <= 1
    assert dumped["risk_category"] in {"Low", "Moderate", "High"}
    assert dumped["model_version"]
