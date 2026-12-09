from fastapi.testclient import TestClient
import pytest

import procura_ml_api
from copd_v2.COPD_Packaging import predict_risk as predict_copd

API_TEST_KEY = "test-inference-api-key"


@pytest.fixture(autouse=True)
def configured_api_key(monkeypatch):
    monkeypatch.setenv("ML_API_KEY", API_TEST_KEY)


def test_predict_endpoint_requires_api_key():
    with TestClient(procura_ml_api.app) as client:
        response = client.post("/predict/copd", json={"features": {}})

    assert response.status_code == 401


def test_predict_endpoint_fails_closed_when_api_key_is_not_configured(monkeypatch):
    monkeypatch.delenv("ML_API_KEY")
    with TestClient(procura_ml_api.app, headers={"X-API-Key": API_TEST_KEY}) as client:
        response = client.post("/predict/copd", json={"features": {}})

    assert response.status_code == 503


def test_predict_endpoint_runs_each_packaged_model():
    cases = {
        "cardiovascular": {
            "age": 55,
            "gender": 2,
            "height": 175,
            "weight": 90,
            "ap_hi": 150,
            "ap_lo": 95,
            "cholesterol": 3,
            "gluc": 1,
            "smoke": 1,
            "alco": 0,
            "active": 0,
        },
        "copd": {
            "_AGE80": 68,
            "SEXVAR": 1,
            "BMI": 24,
            "SMOKDAY2": 1,
            "EXERANY2": 2,
            "GENHLTH": 5,
        },
        "diabetes": {
            "HighBP": 1,
            "HighChol": 1,
            "CholCheck": 1,
            "BMI": 30,
            "Smoker": 1,
            "Stroke": 0,
            "HeartDiseaseorAttack": 0,
            "PhysActivity": 0,
            "Fruits": 1,
            "Veggies": 1,
            "HvyAlcoholConsump": 0,
            "AnyHealthcare": 1,
            "NoDocbcCost": 0,
            "GenHlth": 3,
            "MentHlth": 0,
            "PhysHlth": 0,
            "DiffWalk": 0,
            "Sex": 1,
            "Age": 8,
            "Education": 5,
            "Income": 6,
        },
    }

    with TestClient(procura_ml_api.app, headers={"X-API-Key": API_TEST_KEY}) as client:
        for model_type, features in cases.items():
            response = client.post(f"/predict/{model_type}", json={"features": features})
            assert response.status_code == 200
            result = response.json()
            assert 0 <= result["score"] <= 1
            assert result["category"] in {"low", "moderate", "high"}
            assert result["model_version"]
            assert result["prediction"]
            if model_type in procura_ml_api.MODEL_VERSIONS:
                assert result["model_version"] == procura_ml_api.MODEL_VERSIONS[model_type]
            if model_type == "cardiovascular":
                assert result["score_type"] == "uncalibrated_cardio_model_score"
                assert result["is_clinically_calibrated"] is False
                assert abs(result["training_cohort_prevalence"] - 0.5) < 0.02
                assert "not an individual population risk probability" in result["prevalence_note"]
            if model_type == "copd":
                assert result["score_type"] == "brfss_self_reported_copd_probability"
                assert result["is_clinically_calibrated"] is False
                assert 0 < result["calibration_cohort_prevalence"] < 0.2
                assert result["relative_to_average"] > 0
            if model_type == "diabetes":
                assert "prediabetes" in result["disclaimer"].lower()


def test_liver_prediction_uses_the_integrated_service():
    patient = {
        "age": 55,
        "gender": "Male",
        "total_bilirubin": 1.2,
        "direct_bilirubin": 0.3,
        "alkaline_phosphotase": 200,
        "alamine_aminotransferase": 30,
        "aspartate_aminotransferase": 30,
        "total_proteins": 7,
        "albumin": 3.5,
        "albumin_and_globulin_ratio": 1,
    }

    with TestClient(procura_ml_api.app, headers={"X-API-Key": API_TEST_KEY}) as client:
        response = client.post("/predict/liver", json=patient)

    assert response.status_code == 200
    result = response.json()
    assert 0 <= result["probability"] <= 1
    assert result["model_score"] == result["probability"]
    assert result["score_type"] == "uncalibrated_ilpd_model_score"
    assert result["is_clinically_calibrated"] is False
    assert result["training_cohort_prevalence"] > 0.7
    assert result["prevalence_note"]
    assert result["risk_category"] in {"Low", "Moderate", "High"}
    assert result["model_version"]


def test_copd_model_accepts_two_missing_survey_features():
    features = {
        "_AGE80": 68,
        "SEXVAR": 1,
        "BMI": 24,
        "GENHLTH": 5,
    }

    with TestClient(procura_ml_api.app, headers={"X-API-Key": API_TEST_KEY}) as client:
        response = client.post("/predict/copd", json={"features": features})

    assert response.status_code == 200
    result = response.json()
    assert result["prediction"]["missing_features"] == ["SMOKDAY2", "EXERANY2"]
    assert result["relative_to_average"] > 0


def test_copd_model_returns_no_score_when_more_than_two_features_are_missing():
    features = {"_AGE80": 68, "SEXVAR": 1, "BMI": 24}

    with TestClient(procura_ml_api.app, headers={"X-API-Key": API_TEST_KEY}) as client:
        response = client.post("/predict/copd", json={"features": features})

    assert response.status_code == 422
    assert response.json()["detail"]["missing_features"] == ["SMOKDAY2", "EXERANY2", "GENHLTH"]


def test_copd_inference_does_not_train_when_artifact_is_missing(tmp_path):
    with pytest.raises(FileNotFoundError, match="Train and package the model"):
        predict_copd({"_AGE80": 68}, model_path=tmp_path / "missing.joblib")


def test_predict_endpoint_reports_missing_model_features():
    with TestClient(procura_ml_api.app, headers={"X-API-Key": API_TEST_KEY}) as client:
        response = client.post("/predict/diabetes", json={"features": {"HighBP": 1}})

    assert response.status_code == 422
    assert "missing_features" in response.json()["detail"]


def test_predict_endpoint_rejects_fractional_coded_inputs():
    features = {
        "_AGE80": 68,
        "SEXVAR": 1,
        "BMI": 24,
        "SMOKDAY2": 1,
        "EXERANY2": 2,
        "GENHLTH": 3.5,
    }

    with TestClient(procura_ml_api.app, headers={"X-API-Key": API_TEST_KEY}) as client:
        response = client.post("/predict/copd", json={"features": features})

    assert response.status_code == 422
    assert "whole numbers" in response.json()["detail"]
