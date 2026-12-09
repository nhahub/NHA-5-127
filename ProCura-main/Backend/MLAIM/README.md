# Diabetes Risk Screening

LightGBM screening aid trained on the CDC BRFSS diabetes survey (UCI id 891,
`diabetes_data.csv`). Takes either direct survey-style features or raw lab OCR
JSON and returns a calibrated risk score with a screening recommendation.

> **Screening aid only — not a diagnosis.**

## Layout

```
production/                       # pipeline (import as `from production.…`)
  common.py                       # config, splits, calibration + missingness helpers
  train_final.py                  # train + calibrate + package model → artifacts/
  predict.py                      # predict_risk() inference API (NaN-tolerant)
  lab_adapter.py                  # lab JSON → CDC features (unit-aware; survey history stays explicit)
  pipeline.py                     # end-to-end: report/JSON → risk → advice
  advisor.py                      # AI advice (Claude) with rule-based fallback (en/ar)
  integrations/                   # bridge between lab_ocr and the model bundle
  lab_ocr/                        # FastAPI OCR + review UI + model-spec predictor
    models/diabetes_spec.json     # points the OCR predictor at our bundle
    tests/                        # OCR suite (pytest)
  tests/                          # advisor + integration tests
experiments/                      # benchmarks & analysis (documentation, not deployed)
  main.py                         # LogReg vs RandomForest vs GBDT comparison
  TreeBoosts.py                   # LightGBM vs CatBoost comparison
  analysis.py                     # threshold strategy + SHAP importance
  calibration.py                  # reliability curves + calibrator selection
  Eda.py                          # exploratory analysis + feature ideas
artifacts/                        # diabetes_risk_model.joblib, metrics.json
lab_ocr_sample.json               # OCR contract example 
```

## Setup

```bash
python -m venv .venv && source .venv/bin/activate
pip install -r training-requirements.txt
# OCR also needs the Tesseract binary: https://github.com/UB-Mannheim/tesseract/wiki
# AI advice needs a key:  cp production/.env.example production/.env  (never commit .env)
```

## Usage

```bash
# (re)train — LightGBM on full + lab-masked copies, calibrate, package
python -m production.train_final

# end-to-end from OCR JSON or a PDF/image report (advice stays local unless consent is explicit)
python -m production.pipeline --json lab_ocr_sample.json --advice --lang ar
python -m production.pipeline --file report.pdf

# OCR web app (upload → review → predict), with optional AI advice
LAB_OCR_MODEL_SPEC=production/lab_ocr/models/diabetes_spec.json python -m production.lab_ocr serve

# inference demos
python -m production.predict
python -m experiments.Eda
python -m experiments.calibration

# tests (OCR mocked, no internet)
python -m pytest production/tests production/lab_ocr/tests -q
```

```python
from production.predict import predict_risk
from production.pipeline import predict_from_lab_json, predict_from_report

# direct 21 CDC features (see predict.py docstring for coding)
predict_risk({"HighBP": 1, "HighChol": 1, ...})

# raw lab OCR JSON, any lab naming/units — see lab_ocr_sample.json
predict_from_lab_json([
    {"test": "Blood Pressure", "value": "138/86", "unit": "mmHg"},
    {"test": "Total Cholesterol", "value": 212, "unit": "mg/dL"},
], advice=True)
```

## Modules

- **OCR (`production.lab_ocr`)** — FastAPI backend + static review UI + CLI prototype. It can
  extract values from PDFs/images, map test names, and request user review. It has not been
  evaluated against the 90% accuracy target and is not connected to the Liver model.
- **Adapter (`production.lab_adapter`)** — maps recognized laboratory fields to supported CDC
  inputs. A single measured blood-pressure or cholesterol result does not establish BRFSS
  `HighBP`/`HighChol` history ("ever told by a doctor"); those features remain missing unless
  supplied explicitly. Weight is converted from pounds only when the unit is explicitly stated.
  HbA1c/glucose signals are handled separately by the ADA clinical-rules layer.
- **Bridge (`production.integrations`)** — lets the OCR predictor call the calibrated,
  NaN-tolerant production bundle instead of a plain estimator, incorporating glycemic safety overrides.
- **Advisor (`production.advisor`)** — optional AI advice (Anthropic Claude, Google Gemini, or OpenAI)
  in English/Arabic, with a rule-based fallback so the app never breaks. External calls require
  `consent_given=True`; without explicit consent, advice remains local. The advisor contextualizes
  risk scores, laboratory findings (`lab_signals`), and clinical alerts.

## Model notes

- Missing-robust: survey-only fields may be `NaN`; LightGBM handles them natively
  (trained with lab-missingness augmentation). After the leakage-safe retrain, test
  ROC-AUC is 0.8111 full-input and 0.7755 in the labs-only stress test.
- Of the 253,680 source rows, 23,899 exact duplicate records are removed before
  splitting, and identical feature profiles are kept within a single
  fit/calibration/test split to prevent leakage.
- The binary diabetes target predicts self-reported diagnosed diabetes
  (`Diabetes_012 == 2`). BRFSS prediabetes (`Diabetes_012 == 1`) is grouped with
  no reported diabetes, so this model is not a prediabetes screen and a low score
  does not rule out prediabetes.
- Glucose/HbA1c are extracted to `lab_signals`. Because the CDC-21 survey model lacks a glucose slot,
  an automated clinical rule layer evaluates glycemic signals against ADA diagnostic thresholds
  (HbA1c ≥ 6.5% or glucose ≥ 126 mg/dL elevates risk to High with immediate clinical testing recommendation).
- Qualitative rule-based levels are not class probabilities. When a production rule path has no
  estimator-derived probability, its `probabilities` field is `null`; do not interpret a rule level
  as a model probability.
- Future diseases: add alias groups in `lab_adapter.py` + new model heads;
  `experiments/` stays as the audit trail.

## Shared COPD and Liver inference

The deployed multi-model FastAPI entry point is `procura_ml_api.py` (port 8001).
It now loads the versioned COPD model from `copd_v2/` and the updated Liver
predictor from `liver_disease/src/`. The COPD artifact and its preprocessing
metadata are stored together under `copd_v2/artifacts/`; inference fails
explicitly if that artifact is missing and never trains inside a request.

COPD's calibrated estimate applies to self-reported COPD in the U.S. BRFSS
cohort (about 8.1% prevalence). The API returns `relative_to_average`, and the
dashboard presents that multiple rather than a personal diagnosis probability.
The Liver value is an uncalibrated ILPD model score from a referral cohort with
about 71% positive cases; it is displayed on a 0–100 model-score scale, not as
a percentage chance of disease. Neither model is a clinical diagnosis.

Run the shared API from `Backend/MLAIM` with `uvicorn procura_ml_api:app
--host 0.0.0.0 --port 8001`. Set `ML_API_KEY` in the service environment before
starting it; `/predict/*` requires the matching `X-API-Key` header, while `/health`
remains public. Configure the same long random key in the Express backend. The API
returns `503` if its key is not configured and `401` for a missing or incorrect key.
Never commit the key.

```powershell
python -m pytest tests\test_procura_ml_api.py liver_disease\tests -q
```

