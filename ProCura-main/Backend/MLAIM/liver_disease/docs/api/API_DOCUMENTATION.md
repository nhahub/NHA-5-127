# API Documentation — Liver Disease Prediction REST API

- **Framework**: FastAPI (`v1.0.0`)
- **Interactive Swagger UI**: `GET /docs`
- **ReDoc**: `GET /redoc`
- **OpenAPI JSON Schema**: `GET /openapi.json`
- **Authentication Header**: `X-API-Key: <LIVER_API_KEY>`

> **Academic Research Disclaimer**: Predictions returned by this API are statistical outputs of an academic ML prototype trained on UCI ILPD and are **not** clinically validated diagnostic results.

---

## Authentication

All endpoints except `/health`, `/docs`, `/redoc`, and `/openapi.json` require the `X-API-Key` HTTP header. The server validates the header against the `LIVER_API_KEY` environment variable using constant-time comparison (`hmac.compare_digest`).

- Missing or invalid `X-API-Key` → **HTTP 401 Unauthorized**
- Unconfigured `LIVER_API_KEY` on server → **HTTP 503 Service Unavailable** (fails closed)
- Rate limit exceeded (`RATE_LIMIT_REQUESTS` / `RATE_LIMIT_WINDOW_SECONDS`, default `120` req / `60`s per client IP; `/health` and docs exempt) → **HTTP 429 Too Many Requests** with `Retry-After` header
- Defensive HTTP response headers on all responses: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store`

---

## Endpoints

### 1. `GET /health`

Health and model readiness probe (unauthenticated).

**Response (`200 OK`)**:
```json
{
  "status": "healthy",
  "api_version": "1.0.0",
  "model_loaded": true,
  "model_version": "1.0.0",
  "model_name": "SoftVoting_ET_RF_LR"
}
```

---

### 2. `GET /model-info` *(Auth Required)*

Returns model version, architecture, decision threshold, risk tiers, required features with medical units and validation bounds, global SHAP importance, dataset provenance, and evaluation metrics.

**Headers**: `X-API-Key: <YOUR_API_KEY>`

**Response (`200 OK`)** *(abbreviated)*:
```json
{
  "model_version": "1.0.0",
  "model_name": "SoftVoting_ET_RF_LR",
  "model_type": "VotingClassifier",
  "calibration_method": "none",
  "score_type": "uncalibrated_ilpd_model_score",
  "is_clinically_calibrated": false,
  "training_cohort_prevalence": 0.7127,
  "prevalence_note": "ILPD training cohort positive prevalence is ~71.3% (referral-clinic prior)...",
  "risk_band_explanation": "Qualitative score bands ('Low' < 0.35, 'Moderate' 0.35-<0.65, 'High' >= 0.65)...",
  "decision_threshold": 0.57,
  "default_threshold": 0.5,
  "risk_category_bands": {
    "Low": "< 0.35",
    "Moderate": "0.35 – < 0.65",
    "High": ">= 0.65"
  },
  "target_encoding": {
    "1": "Liver Disease",
    "2": "No Liver Disease"
  },
  "explainability_supported": true,
  "explainer_type": "KernelExplainer",
  "required_features": [
    {
      "api_name": "age",
      "raw_csv_name": "Age",
      "display_name": "Age",
      "dtype": "int",
      "unit": "years",
      "min_value": 1.0,
      "max_value": 120.0,
      "normal_reference_range": "1–120 years"
    }
  ]
}
```

---

### 3. `POST /predict` *(Auth Required)*

Predict liver disease class, model probability score, and qualitative risk category for one patient.

**Headers**:
- `Content-Type: application/json`
- `X-API-Key: <YOUR_API_KEY>`

**Request Body** (all 10 fields strictly required; extra fields rejected with HTTP 422):
```json
{
  "age": 62,
  "gender": "Male",
  "total_bilirubin": 10.9,
  "direct_bilirubin": 5.5,
  "alkaline_phosphotase": 699.0,
  "alamine_aminotransferase": 64.0,
  "aspartate_aminotransferase": 100.0,
  "total_proteins": 7.5,
  "albumin": 3.2,
  "albumin_and_globulin_ratio": 0.74
}
```

**Allowed Input Ranges**:

| Field | Allowed value |
|---|---:|
| `age` | 1–120 years (whole number) |
| `gender` | `"Male"` or `"Female"` |
| `total_bilirubin` | 0.05–100.0 mg/dL |
| `direct_bilirubin` | 0.0–50.0 mg/dL |
| `alkaline_phosphotase` | 10.0–5000.0 IU/L |
| `alamine_aminotransferase` | 1.0–5000.0 IU/L |
| `aspartate_aminotransferase` | 1.0–10000.0 IU/L |
| `total_proteins` | 1.0–20.0 g/dL |
| `albumin` | 0.5–12.0 g/dL |
| `albumin_and_globulin_ratio` | 0.1–10.0 |

Numeric values must be finite and booleans are rejected. The schema also enforces `direct_bilirubin <= total_bilirubin` and `albumin <= total_proteins`.

**Response (`200 OK`)**:
```json
{
  "prediction_id": "7f3c8e58-1b2a-4c6e-8d19-2a9c5b4f0e11",
  "prediction": 1,
  "prediction_label": "Liver Disease",
  "probability": 0.9823,
  "model_score": 0.9823,
  "score_type": "uncalibrated_ilpd_model_score",
  "is_clinically_calibrated": false,
  "training_cohort_prevalence": 0.7127,
  "prevalence_note": "ILPD training cohort positive prevalence is ~71.3% (referral-clinic prior)...",
  "risk_category": "High",
  "decision_threshold": 0.57,
  "model_version": "1.0.0",
  "disclaimer": "ACADEMIC RESEARCH PROTOTYPE DISCLAIMER: ..."
}
```

**Validation Errors (`422 Unprocessable Content`)**:
- Missing any required feature
- Extra/unexpected JSON field
- Invalid `gender` (must be `"Male"` or `"Female"`)
- Out-of-range numeric measurement (e.g., negative bilirubin or `age > 120`)
- Physiological inconsistency (`direct_bilirubin > total_bilirubin` or `albumin > total_proteins`)
- Non-numeric, boolean, `NaN`, or `Infinity` values

#### Frontend Display Semantics Requirement
- **Primary Score Field**: Clients MUST prefer `model_score` (on a `0.00–1.00` relative scale) over the backward-compatible `probability` alias when rendering UI readouts or gauges.
- **No Clinical Probability % Misrepresentation**: Because `is_clinically_calibrated` is `false` (`score_type: "uncalibrated_ilpd_model_score"`), frontends MUST NOT label `probability` or `model_score` as a clinical `%` disease probability or diagnostic certainty. Always render `is_clinically_calibrated`, `score_type`, and `prevalence_note` alongside any score readout.
- **SHAP Fallback**: When calling `/explain` in environments without `shap`, clients should handle HTTP `501` gracefully by falling back to `/predict` with an informational notice.

#### Physiological Validation Assumptions & Units
- **Direct vs. Total Bilirubin (`direct_bilirubin <= total_bilirubin`)**: Both measurements are in `mg/dL` (`total_bilirubin` bounds `0.05–100.0`, `direct_bilirubin` bounds `0.0–50.0`). Because conjugated (direct) bilirubin is a biological fraction of total serum bilirubin, `direct_bilirubin > total_bilirubin` triggers HTTP `422`. *(Audit note: 3 historical rows in raw 2012 ILPD — indices `[246, 261, 279]`, 1 in `test.csv` — exhibit `DB > TB` due to apparent source-dataset recording errors; strict live API rejection is retained intentionally as a clinical safety guardrail.)*
- **Albumin vs. Total Proteins (`albumin <= total_proteins`)**: Both measurements are in `g/dL` (`total_proteins` bounds `1.0–20.0`, `albumin` bounds `0.5–12.0`). Because serum albumin is a fraction of total serum protein, `albumin > total_proteins` triggers HTTP `422` (`0` violations in raw ILPD).

---

### 4. `POST /explain` *(Auth Required)*

Returns the same prediction output as `/predict` plus individual **SHAP** local feature attributions ranked by absolute impact.

**Headers**:
- `Content-Type: application/json`
- `X-API-Key: <YOUR_API_KEY>`

**Request Body**: Identical to `POST /predict`.

**Response (`200 OK`)** *(abbreviated)*:
```json
{
  "prediction_id": "2c91a4d1-90a2-4c77-a1b8-6e8b9213c8a4",
  "prediction": 1,
  "prediction_label": "Liver Disease",
  "probability": 0.9823,
  "risk_category": "High",
  "decision_threshold": 0.57,
  "model_version": "1.0.0",
  "disclaimer": "ACADEMIC RESEARCH PROTOTYPE DISCLAIMER: ...",
  "explanation": {
    "explainer_type": "KernelExplainer",
    "base_value": 0.70614,
    "top_contributing_features": [
      {
        "feature": "DB",
        "raw_value": 5.5,
        "transformed_value": 1.4481,
        "shap_value": 0.0752,
        "abs_impact": 0.0752,
        "direction": "increases_risk"
      }
    ],
    "all_feature_contributions": [],
    "limitations_note": "Feature attributions (SHAP values) quantify each feature's statistical contribution to this model's output relative to the ILPD training baseline. Correlated biomarkers (e.g., Total vs Direct Bilirubin, AST vs ALT) share attribution weight, and feature importance is NOT evidence of biological causation or clinical diagnosis.",
    "disclaimer": "ACADEMIC RESEARCH PROTOTYPE DISCLAIMER: ..."
  }
}
```

---

### 5. `POST /predict/batch` *(Auth Required)*

Accepts a `.csv` file upload via `multipart/form-data`, validates schema and every row strictly, returns predictions for all valid rows, and explicitly reports any invalid rows (never silently accepting malformed medical records).

**Headers**:
- `X-API-Key: <YOUR_API_KEY>`

**Accepted CSV Header Schemas** (exact match required; extra or missing columns return HTTP 422):
1. Canonical API columns: `age,gender,total_bilirubin,direct_bilirubin,alkaline_phosphotase,alamine_aminotransferase,aspartate_aminotransferase,total_proteins,albumin,albumin_and_globulin_ratio`
2. Raw ILPD columns: `Age,Gender,TB,DB,Alkphos,Sgpt,Sgot,TP,ALB,A/G Ratio`

**Response (`200 OK`)**:
```json
{
  "batch_id": "b62f12d4-3c98-4027-9d4e-01d23b6f4f9c",
  "model_version": "1.0.0",
  "total_rows": 3,
  "valid_count": 2,
  "invalid_count": 1,
  "predictions": [
    {
      "row_index": 0,
      "prediction_id": "a1b2c3d4-...",
      "prediction": 1,
      "prediction_label": "Liver Disease",
      "probability": 0.9823,
      "model_score": 0.9823,
      "score_type": "uncalibrated_ilpd_model_score",
      "is_clinically_calibrated": false,
      "risk_category": "High",
      "decision_threshold": 0.57,
      "model_version": "1.0.0"
    }
  ],
  "invalid_records": [
    {
      "row_index": 2,
      "errors": ["total_bilirubin: Input should be greater than or equal to 0.05"]
    }
  ],
  "disclaimer": "ACADEMIC RESEARCH PROTOTYPE DISCLAIMER: ..."
}
```

**Error Responses**:
- `400 Bad Request`: Non-`.csv` file, empty file, invalid UTF-8, or malformed CSV syntax.
- `401 Unauthorized`: Missing or invalid `X-API-Key`.
- `413 Payload Too Large`: Upload exceeds `MAX_UPLOAD_BYTES` (default `5242880` bytes) or row count exceeds `MAX_BATCH_ROWS` (default `5000`).
- `422 Unprocessable Content`: Missing/unexpected columns, or 100% of rows failed medical input validation.
- `429 Too Many Requests`: Rate limit exceeded (see `Retry-After` header).
- `501 Not Implemented` *(on `/explain` only)*: Returned cleanly when optional `shap` package is not installed in the runtime environment.
