# ProCura System Architecture & Technical Documentation

> **Version:** 1.0.0  
> **Classification:** Engineering & Clinical Decision Support Specification  
> **Status:** Production-Ready  
> **Author:** ProCura Engineering & Medical Informatics Team  

---

## Table of Contents

1. [Executive Summary & Clinical Vision](#1-executive-summary--clinical-vision)
2. [End-to-End System Topology](#2-end-to-end-system-topology)
3. [Frontend Application Architecture (React 19)](#3-frontend-application-architecture-react-19)
   - 3.1 Technology Stack & Build Pipeline
   - 3.2 Layout & Routing Topology
   - 3.3 State Management & Configuration Context
   - 3.4 API Gateway Client (`lib/api.js`)
   - 3.5 UI Component System & Disease Dashboards
4. [Backend API & Service Architecture (Express 5)](#4-backend-api--service-architecture-express-5)
   - 4.1 Server Lifecycle & Initialization
   - 4.2 Security & Middleware Pipeline
   - 4.3 Authentication & Session Management
   - 4.4 Password Recovery & SMTP Subsystem
   - 4.5 Patient Data & Clinical Record Controllers
   - 4.6 Risk Assessment Orchestrator
5. [Machine Learning & AI Inference Architecture (`MLAIM`)](#5-machine-learning--ai-inference-architecture-mlaim)
   - 5.1 Shared Inference Engine Architecture (`procura_ml_api.py`)
   - 5.2 Cardiovascular Disease & Heart Disease Screening Models
   - 5.3 Chronic Obstructive Pulmonary Disease (COPD) Model
   - 5.4 Type 2 Diabetes Screening & Clinical Rules Engine
   - 5.5 Laboratory Report OCR Extraction & Adapter Subsystem
   - 5.6 Liver Disease Machine Learning Package
   - 5.7 General Health Rule-Based Evaluator
6. [Database Schema & Data Persistence Layer (MongoDB)](#6-database-schema--data-persistence-layer-mongodb)
   - 6.1 Database Configuration & Connection Lifecycle
   - 6.2 User Schema (`users` collection)
   - 6.3 Patient Schema (`patients` collection)
   - 6.4 Disease Prediction Historical Collections
   - 6.5 Indexing Strategy & Referential Integrity
7. [Comprehensive API Reference](#7-comprehensive-api-reference)
   - 7.1 Authentication Endpoints (`/api/auth`)
   - 7.2 Patient Management Endpoints (`/api/patients`)
   - 7.3 Risk Evaluation Endpoint (`/api/patients/:id/evaluate`)
   - 7.4 System Health Endpoint (`/api/health`)
   - 7.5 Machine Learning Microservice Endpoints (Port 8001)
8. [Local Development, Installation & Environment Setup](#8-local-development-installation--environment-setup)
   - 8.1 System Prerequisites
   - 8.2 Database Initialization
   - 8.3 ML Microservice Setup
   - 8.4 Backend API Setup
   - 8.5 Frontend Setup
   - 8.6 Full Stack Environment Variable Reference
9. [Networking, Tunnels & Remote Access](#9-networking-tunnels--remote-access)
10. [Automated Testing & Quality Assurance](#10-automated-testing--quality-assurance)
11. [Security, Privacy & Clinical Disclaimers](#11-security-privacy--clinical-disclaimers)

---

## 1. Executive Summary & Clinical Vision

Chronic non-communicable diseases—primarily cardiovascular conditions, chronic respiratory diseases, diabetes mellitus, and hepatic dysfunctions—account for the majority of global mortality and long-term healthcare expenditure. Early screening, longitudinal biometric monitoring, and risk stratification enable proactive interventions that significantly mitigate severe clinical events.

**ProCura** is an integrated software platform engineered to provide accessible, data-driven, multi-organ clinical screening. The platform unifies:
- **Biometric & Clinical Data Ingestion**: Capturing standard physiological parameters, historical risk factors, and lab values.
- **Calibrated Multi-Model AI Inference**: Running predictive machine learning pipelines calibrated to output true statistical probabilities rather than arbitrary confidence scores.
- **Dedicated Audit Trail & History**: Preserving complete evaluation input snapshots and model artifacts across independent collections for longitudinal auditing.
- **Interactive Visual Feedback**: Giving users and medical evaluators clear charts, risk categorization (low, moderate, high), and clinical lifestyle indicators.

```
       [ Patient Biometrics / Lab Inputs ]
                       │
                       ▼
         [ ProCura Frontend Dashboard ]
                       │  (REST + Bearer JWT)
                       ▼
        [ Express 5 Secure Backend API ]
                       │
         ┌─────────────┴─────────────┐
         ▼                           ▼
[ MongoDB: Clinical Store ]   [ FastAPI: ML Inference Engine ]
• users                       • Cardiovascular Model
• patients                    • COPD Model
• *_predictions (6 colls)     • Diabetes Model + Lab OCR
                              • Liver Disease Package
```

---

## 2. End-to-End System Topology

ProCura operates across four distinct application tiers:

```mermaid
flowchart TB
    subgraph ClientTier["1. Presentation Tier (Frontend)"]
        Browser["Web Browser / Mobile Client"]
        ReactApp["React 19 SPA (Vite 8)\nPort: 5173"]
        SettingsCtx["Settings Context (Units & UI)"]
        ApiClient["API Client (lib/api.js)"]
        
        Browser <--> ReactApp
        ReactApp --- SettingsCtx
        ReactApp --- ApiClient
    end

    subgraph GatewayTier["2. Ingress & Development Gateway"]
        Tunnel["Cloudflare Tunnel (cloudflared)\n*.trycloudflare.com"]
        ViteDevProxy["Vite Dev Proxy\nRoute: /api -> localhost:5000"]
        
        Tunnel -.->|External Web Traffic| ReactApp
        ApiClient -->|/api/*| ViteDevProxy
    end

    subgraph ServiceTier["3. Application & Service Tier (Backend)"]
        ExpressApp["Express 5 REST API\nPort: 5000"]
        MW_Pipeline["Security Middleware (Helmet, CORS, RateLimit)"]
        AuthModule["JWT Auth Middleware & Zod Validation"]
        RouteAuth["/api/auth Router"]
        RoutePatients["/api/patients Router"]
        RouteRisk["/api/patients/:id/evaluate Router"]
        SMTPService["Nodemailer SMTP Service"]

        ViteDevProxy --> ExpressApp
        ExpressApp --> MW_Pipeline --> AuthModule
        AuthModule --> RouteAuth
        AuthModule --> RoutePatients
        AuthModule --> RouteRisk
        RouteAuth --> SMTPService
    end

    subgraph InferenceTier["4. Machine Learning Inference Tier"]
        MLService["FastAPI Inference Microservice\nPort: 8001"]
        CardioEngine["Cardiovascular / Heart Model Pipeline"]
        COPDEngine["COPD Model Pipeline (BRFSS)"]
        DiabEngine["Diabetes Model Pipeline + Rules"]
        LiverEngine["Liver Disease Predictor (XGBoost/SHAP)"]

        MLService --> CardioEngine
        MLService --> COPDEngine
        MLService --> DiabEngine
        MLService --> LiverEngine
    end

    subgraph PersistenceTier["5. Data Persistence Tier (MongoDB)"]
        MongoCluster[("MongoDB Server 27017\nDatabase: disease_DB")]
        CollUsers["users"]
        CollPatients["patients"]
        CollPredictions["cardiovascular_predictions\nheart_predictions\ndiabetes_predictions\nliver_predictions\ncopd_predictions\ngeneral_predictions"]

        MongoCluster --- CollUsers
        MongoCluster --- CollPatients
        MongoCluster --- CollPredictions
    end

    RouteRisk -->|"POST /predict/{model}\nPOST /predict/liver"| MLService
    RouteAuth -->|"Mongoose ODM"| MongoCluster
    RoutePatients -->|"Mongoose ODM"| MongoCluster
    RouteRisk -->|"Mongoose ODM"| MongoCluster
```

---

## 3. Frontend Application Architecture (React 19)

### 3.1 Technology Stack & Build Pipeline
- **Core Runtime:** React 19 (`^19.3.1`) & React DOM (`^19.3.1`).
- **Build Tool:** Vite 8 (`^8.3.6`) with `@vitejs/plugin-react`.
- **Router:** React Router DOM v7 (`^7.18.5`).
- **Data Visualization:** Recharts (`^3.11.3`).
- **Linter:** Oxlint (`^1.90.0`) for ultra-fast static code inspection.

### 3.2 Layout & Routing Topology
The frontend application employs nested routes split into authenticated and unauthenticated layouts:

```
App.jsx (Router)
 ├── Auth_Layout (Unauthenticated Wrapper)
 │    ├── /get-started  -> Landing_Page (Hero, Features, About, Footer)
 │    ├── /sign-in      -> Sign_In
 │    ├── /sign-up      -> Sign_Up
 │    ├── /forgot-password -> Forgot_Password
 │    └── /reset-password  -> Reset_Password
 │
 └── Layout (Authenticated Main Application Shell)
      ├── / or /dashboard
      │    ├── Overview (Summary vitals & risk cards)
      │    ├── /cardiovascular
      │    ├── /chronic-obstructive-pulmonary
      │    ├── /diabetes
      │    ├── /heart
      │    └── /liver
      ├── /patient-info
      │    ├── /patient-info (General health vitals & demographics)
      │    ├── /cardiovascular
      │    ├── /chronic-obstructive-pulmonary
      │    ├── /diabetes
      │    ├── /heart
      │    └── /liver
      ├── /profile
      ├── /edit-profile
      └── /settings
```

### 3.3 State Management & Configuration Context
Global settings are managed via `SettingsContext.jsx`:
- **Units Configuration:**
  - `bloodGlucose`: `mg/dL` vs `mmol/L` (automatic conversion factor: `18.0182`).
  - `bloodPressure`: `mmHg` vs `kPa`.
  - `height`: `cm` vs `ft/in`.
  - `weight`: `kg` vs `lbs`.
  - `temperature`: `°C` vs `°F`.
- **Display Preferences:**
  - Risk categorization coloring, notifications, and language.
  - Persisted dynamically in `localStorage` under keys `procura_units` and `procura_preferences`.

### 3.4 API Gateway Client (`lib/api.js`)
All communication with the backend passes through `apiRequest(path, options)`:
- Sets `Content-Type: application/json` for non-form payloads.
- Automatically injects `Authorization: Bearer <token>` when a token is supplied.
- Handles empty 204 responses cleanly.
- Unifies backend error formats: parses nested Zod validation issues (`details` array) and backend message strings (`error` or `detail`).
- Provides explicit gateway fallback errors for HTTP 502/503 indicating if the Express backend or Vite dev proxy is offline.

---

## 4. Backend API & Service Architecture (Express 5)

### 4.1 Server Lifecycle & Initialization
The API server is initialized in two modular layers:
1. `src/server.js`:
   - Validates environment configurations via `src/config/env.js` (Zod schema checking `PORT`, `MONGO_URI`, `JWT_SECRET`, etc.).
   - Connects to MongoDB using Mongoose with connection retry mechanics.
   - Binds to the designated port (`5000`).
   - Implements graceful shutdown listeners (`SIGTERM`, `SIGINT`) disconnecting Mongoose and terminating the HTTP server without dropping active connections.
2. `src/app.js`:
   - Configures middleware, attaches routes, and implements centralized 404 and 500 error handlers.

### 4.2 Security & Middleware Pipeline

```mermaid
flowchart TD
    Req["Incoming HTTP Request"] --> Helmet["Helmet (Security Headers: CSP, HSTS, X-Frame)"]
    Helmet --> CORS["CORS Origin Validation (Dynamic Multi-Origin Check)"]
    CORS --> RateLimiter["Express Rate Limiting (100 req / 15 min window)"]
    RateLimiter --> BodyParser["Express JSON Parser (Strict 1MB Limit)"]
    BodyParser --> Routing["Express Router Handlers (/api/auth, /api/patients, /api/health)"]
    Routing --> ErrorMW["Centralized Error Middleware (Error Normalization & Status Code Mapping)"]
```

### 4.3 Authentication & Session Management
- **Stateless Bearer Tokens:** Authentication uses RFC 7519 JSON Web Tokens signed with HMAC-SHA256.
- **Authorization Guard (`src/middleware/auth.js`):**
  - Extracts the bearer token from the `Authorization` header.
  - Verifies signature, expiry, and structure against `JWT_SECRET`.
  - Attaches `req.user = { id: decoded.id }` for downstream controller access.
  - Returns `401 Unauthorized` for missing or expired tokens.
- **Password Protection:** Uses `bcryptjs` with salt round cost factor of 10. Passwords are never stored in plain text.

### 4.4 Password Recovery & SMTP Subsystem
- **Forgot Password Flow:**
  - Client submits email to `POST /api/auth/forgot-password`.
  - The controller checks if the user exists. To prevent account enumeration attacks, the endpoint returns an identical generic confirmation message regardless of whether the email was registered.
  - Generates a cryptographically random 32-byte hex token (`crypto.randomBytes(32)`).
  - Hashes the token using SHA-256 before persisting it in `user.resetPasswordToken` with a 15-minute expiration timestamp (`user.resetPasswordExpires`).
  - Dispatches an HTML email via `nodemailer` using configured SMTP credentials (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`).
- **Reset Password Flow:**
  - Client sends token and new password to `POST /api/auth/reset-password`.
  - Hashes the incoming token with SHA-256 and searches for an unexpired match in MongoDB.
  - Hashes the new password with bcrypt, clears reset token fields, and updates the document.

### 4.5 Patient Data & Clinical Record Controllers
Located in `src/routes/patients.js`:
- Enforces strict tenant isolation: queries include `{ _id: id, owner: req.user.id }`.
- Automatically assigns a unique `patientId` (e.g. `P-XXXXXXXXX`) upon initial creation.
- Stores physiological vitals with strict boundary assertions (systolic BP 40–300, diastolic BP 20–200, heart rate 20–250, glucose 20–2000, BMI 10–100, temperature 25–45°C).

### 4.6 Risk Assessment Orchestrator
Located in `src/routes/risk.js`:
- Orchestrates clinical evaluations against local rule engines and the remote FastAPI ML service.
- **Multi-Disease Evaluation:** Accepts a single disease string or an array of up to 6 unique disease types:
  ```json
  { "type": ["cardiovascular", "heart", "diabetes", "liver", "copd", "general"] }
  ```
- **Feature Derivation Engine:**
  - Merges data from the patient document with the user's account profile (e.g., date of birth, sex, smoking status, alcohol usage).
  - Handles specialized transformations:
    - Calculates age from `dateOfBirth`.
    - Normalizes COPD age into BRFSS cohorts (`18-24`, `25-29`, ..., `80+` coded as `1` through `13`).
    - Translates binary lifestyle indicators into one-hot or categorical representations.
- **Partial Failure Resilience (HTTP 207 Multi-Status):**
  - If a batch evaluation encounters failures on one disease (e.g., missing specific liver enzymes) while others succeed, successful assessments are saved to MongoDB.
  - The API returns HTTP status `207` containing a `results` list and an `errors` list.

---

## 5. Machine Learning & AI Inference Architecture (`MLAIM`)

The Machine Learning subsystem operates as an independent microservice located in `Backend/MLAIM/procura_ml_api.py`.

```mermaid
flowchart LR
    subgraph FastAPI["FastAPI Inference Engine (Port 8001)"]
        direction TB
        EndpointCardio["POST /predict/cardiovascular"]
        EndpointHeart["POST /predict/heart"]
        EndpointCOPD["POST /predict/copd"]
        EndpointDiab["POST /predict/diabetes"]
        EndpointLiver["POST /predict/liver"]
        HealthEndpoint["GET /health"]
    end

    subgraph Pipelines["Predictive Pipelines"]
        CardioPipe["Cardio_Packaging.py\n(CatBoost / XGBoost / LightGBM)"]
        COPDPipe["COPD_Packaging.py\n(Calibrated BRFSS Pipeline)"]
        DiabPipe["production/predict.py\n(Calibrated GBDT + Clinical Rules)"]
        LiverPipe["liver_disease Package\n(Trained Estimator + SHAP)"]
        OCRAdapter["production/lab_adapter.py\n(OCR Extractor)"]
    end

    EndpointCardio --> CardioPipe
    EndpointHeart --> CardioPipe
    EndpointCOPD --> COPDPipe
    EndpointDiab --> DiabPipe
    EndpointLiver --> LiverPipe
    OCRAdapter -.-> DiabPipe
```

### 5.1 Shared Inference Engine Architecture (`procura_ml_api.py`)
- Built on **FastAPI** with **Pydantic** input validation.
- Validates that all incoming feature maps contain finite numeric values and explicitly rejects booleans, NaN, and positive/negative infinity.
- Uses `lifespan` async context management to load serialized models into memory once at startup, eliminating cold-start latency per inference request.

---

### 5.2 Cardiovascular Disease & Heart Disease Screening Models

- **Source & Dataset:** Trained on cardiovascular clinical cohort datasets comprising ~70,000 anonymized patient records.
- **Model Bundle Artifact:** `Backend/MLAIM/artifacts/cardiovascular_model_bundle.joblib`.
- **Feature Set (11 features):**
  1. `age`: Age in days (converted from years).
  2. `gender`: Biological sex code (1: female, 2: male).
  3. `height`: Stature in centimeters.
  4. `weight`: Mass in kilograms.
  5. `ap_hi`: Systolic blood pressure (mmHg).
  6. `ap_lo`: Diastolic blood pressure (mmHg).
  7. `cholesterol`: Categorical tier (1: normal, 2: above normal, 3: well above normal).
  8. `gluc`: Glucose tier (1: normal, 2: above normal, 3: well above normal).
  9. `smoke`: Binary smoking status (0: non-smoker, 1: smoker).
  10. `alco`: Binary alcohol intake (0: non-drinker, 1: drinker).
  11. `active`: Binary physical activity (0: inactive, 1: active).
- **Calibration & Output:**
  - Probability output calibrated using sigmoid/isotonic regression to reflect empirical event incidence.
  - Risk classification tiers:
    - `low`: Risk probability $< 0.35$
    - `moderate`: $0.35 \le$ Risk probability $< 0.60$
    - `high`: Risk probability $\ge 0.60$

---

### 5.3 Chronic Obstructive Pulmonary Disease (COPD) Model

- **Source & Dataset:** Developed using the CDC Behavioral Risk Factor Surveillance System (BRFSS).
- **Model Bundle Artifact:** `Backend/MLAIM/artifacts/copd_model_bundle.joblib`.
- **Feature Set (6 features):**
  1. `_AGE80`: BRFSS 5-year age category (1: 18–24 up to 13: 80+).
  2. `SEXVAR`: Biological sex (1: male, 2: female).
  3. `BMI`: Body Mass Index computed as $\frac{\text{weight (kg)}}{(\text{height (m)})^2}$.
  4. `SMOKDAY2`: Smoking frequency frequency code (1: every day, 2: some days, 3: not at all).
  5. `EXERANY2`: Any physical exercise in past 30 days (1: yes, 2: no).
  6. `GENHLTH`: Self-rated general health (1: excellent, 2: very good, 3: good, 4: fair, 5: poor).
- **Risk Categorization:**
  - Low ($< 0.15$), Moderate ($0.15 \le p < 0.40$), High ($\ge 0.40$).

---

### 5.4 Type 2 Diabetes Screening & Clinical Rules Engine

- **Model Artifact:** `Backend/MLAIM/artifacts/diabetes_model_bundle.joblib`.
- **Feature Set (21 BRFSS features):**
  `HighBP`, `HighChol`, `CholCheck`, `BMI`, `Smoker`, `Stroke`, `HeartDiseaseorAttack`, `PhysActivity`, `Fruits`, `Veggies`, `HvyAlcoholConsump`, `AnyHealthcare`, `NoDocbcCost`, `GenHlth`, `MentHlth`, `PhysHlth`, `DiffWalk`, `Sex`, `Age`, `Education`, `Income`.
- **Clinical Advisor (`production/advisor.py` & `production/clinical_rules.py`):**
  - Synthesizes model probability with guideline-based clinical indicators (ADA criteria).
  - Evaluates fasting blood glucose ($\ge 126\text{ mg/dL}$ triggers high-risk rule override) and HbA1c ($\ge 6.5\%$ triggers diabetic assessment rule).
  - Emits tailored lifestyle, screening, and primary care consultation recommendations.

---

### 5.5 Laboratory Report OCR Extraction & Adapter Subsystem

Located in `Backend/MLAIM/production/lab_ocr/` and `production/lab_adapter.py`:
- Extracts clinical lab metrics directly from unstructured report text or OCR JSON streams.
- Recognizes test names, reference intervals, and unit variations (e.g., Fasting Plasma Glucose, Glycated Hemoglobin HbA1c, Serum Creatinine, Total Cholesterol, HDL, LDL, Triglycerides).
- The `LabToDiabetesAdapter` standardizes extracted metrics and maps them directly into model-ready features for automated assessment.

---

### 5.6 Liver Disease Machine Learning Package

Located in `Backend/MLAIM/liver_disease/`:
- **Architecture:** Standalone Python package with modular API, training, and inference layers.
- **Model:** Gradient boosted tree ensemble trained on liver biochemical indicators:
  - Total Bilirubin, Direct Bilirubin.
  - Alkaline Phosphatase (ALP).
  - Alanine Aminotransferase (ALT), Aspartate Aminotransferase (AST).
  - Total Proteins, Albumin, Albumin/Globulin Ratio.
- **Explainability (SHAP):** Computes TreeSHAP feature attributions, explaining the primary physiological drivers behind each individual's risk score.
- **Decision Thresholding:** Uses calibrated decision boundary optimization to maximize clinical sensitivity for early-stage liver disease screening.

---

### 5.7 General Health Rule-Based Evaluator

For routine physiological surveillance, the backend implements evidence-based heuristic guidelines (`src/routes/risk.js`):
- **Blood Pressure (JNC 8 Guidelines):**
  - Normal: Systolic $< 120$ and Diastolic $< 80\text{ mmHg}$.
  - Elevated: Systolic $120\text{--}129$ and Diastolic $< 80\text{ mmHg}$.
  - Stage 1 Hypertension: Systolic $130\text{--}139$ or Diastolic $80\text{--}89\text{ mmHg}$.
  - Stage 2 Hypertension: Systolic $\ge 140$ or Diastolic $\ge 90\text{ mmHg}$.
  - Hypertensive Crisis: Systolic $> 180$ or Diastolic $> 120\text{ mmHg}$.
- **Blood Glucose (American Diabetes Association):**
  - Normal: $70\text{--}99\text{ mg/dL}$ (fasting).
  - Impaired Fasting Glucose (Prediabetes): $100\text{--}125\text{ mg/dL}$.
  - Diabetic Range: $\ge 126\text{ mg/dL}$.
- **Heart Rate (AHA):**
  - Normal resting rate: $60\text{--}100\text{ bpm}$.
  - Bradycardia: $< 60\text{ bpm}$; Tachycardia: $> 100\text{ bpm}$.
- **Body Mass Index (WHO):**
  - Underweight: $< 18.5$; Normal: $18.5\text{--}24.9$; Overweight: $25.0\text{--}29.9$; Obese: $\ge 30.0$.

---

## 6. Database Schema & Data Persistence Layer (MongoDB)

The data tier is hosted in MongoDB on port `27017` under the database name `disease_DB`.

### 6.1 Database Connection Lifecycle
Managed in `src/server.js`:
- Uses Mongoose ODM (`mongoose.connect(env.MONGO_URI, { dbName: env.MONGO_DB })`).
- Registers lifecycle event handlers: `connected`, `error`, `disconnected`.
- Performs graceful connection closure during process shutdown.

---

### 6.2 User Schema (`users` collection)

| Field | Type | Modifiers / Validation | Purpose |
|---|---|---|---|
| `_id` | `ObjectId` | Auto-generated | Unique identifier |
| `name` | `String` | Required, Trimmed | Full user name |
| `email` | `String` | Required, Unique, Lowercase | User account email & login identifier |
| `password` | `String` | Required, Min 8 chars | Bcrypt hashed password (10 rounds) |
| `profile.dateOfBirth` | `Date` | Optional | Baseline date of birth |
| `profile.gender` | `String` | `male`, `female`, `other` | Self-reported gender identity |
| `profile.image` | `String` | Max 100KB JPEG Data URL | Profile avatar image |
| `profile.lifestyle.*` | `Various` | Smoking, alcohol, physical activity | Lifestyle factors |
| `resetPasswordToken` | `String` | Hex string | SHA-256 hashed one-time reset token |
| `resetPasswordExpires`| `Date` | Timestamp | Expiration cutoff (15 minutes from issue) |
| `timestamps` | `Date` | `createdAt`, `updatedAt` | Automatic audit timestamps |

---

### 6.3 Patient Schema (`patients` collection)

| Field | Type | Modifiers / Validation | Purpose |
|---|---|---|---|
| `_id` | `ObjectId` | Auto-generated | Document ID |
| `owner` | `ObjectId` | Ref: `User`, Required, Indexed | Multi-tenant user ownership reference |
| `patientId` | `String` | Required, Unique, Indexed | Clinical patient identifier (e.g. `P-8A2F1C`) |
| `demographics.name` | `String` | Max 100 chars | Patient name |
| `demographics.dateOfBirth` | `Date` | Valid date | Date of birth for age derivation |
| `demographics.sex` | `String` | `female`, `male`, `intersex`, `unknown` | Clinical biological sex |
| `vitals.systolicBp` | `Number` | Min 40, Max 300 | Systolic blood pressure (mmHg) |
| `vitals.diastolicBp` | `Number` | Min 20, Max 200 | Diastolic blood pressure (mmHg) |
| `vitals.heartRate` | `Number` | Min 20, Max 250 | Resting heart rate (bpm) |
| `vitals.bloodGlucose`| `Number` | Min 20, Max 2000 | Fasting blood glucose (mg/dL) |
| `vitals.temperatureC`| `Number` | Min 25, Max 45 | Body temperature (°C) |
| `vitals.bmi` | `Number` | Min 10, Max 100 | Body Mass Index |
| `recordedAt` | `Date` | Timestamp | Timestamp when vitals were recorded |
| `clinical.diabetes` | `Boolean` | Default: `false` | Diagnosed history of diabetes |
| `clinical.hypertension`| `Boolean`| Default: `false` | Diagnosed history of hypertension |
| `clinical.smokingStatus`| `String` | `never`, `former`, `current`, `unknown` | Smoking status |
| `clinical.labValues`| `Map<Mixed>`| Default: `{}` | Arbitrary clinical laboratory parameters |
| `riskAssessments` | `Array` | Subdocument list | Compact historical screening summaries |

---

### 6.4 Disease Prediction Historical Collections

Every successful evaluation run is saved as a complete, independent document in a collection dedicated to that disease type (`src/models/DiseasePrediction.js`):

| Evaluation Type | MongoDB Collection Name | Model Name |
|---|---|---|
| Cardiovascular | `cardiovascular_predictions` | `CardiovascularPrediction` |
| Heart Disease | `heart_predictions` | `HeartPrediction` |
| Type 2 Diabetes | `diabetes_predictions` | `DiabetesPrediction` |
| Liver Disease | `liver_predictions` | `LiverPrediction` |
| COPD | `copd_predictions` | `CopdPrediction` |
| General Health | `general_predictions` | `GeneralPrediction` |

**Prediction Document Structure:**
```json
{
  "_id": "674a2b91c01e9d3b48f1e2a0",
  "owner": "674a29a0c01e9d3b48f1e290",
  "patient": "674a2a12c01e9d3b48f1e295",
  "patientId": "P-8A2F1C",
  "diseaseType": "cardiovascular",
  "inputs": {
    "age": 18262,
    "gender": 2,
    "height": 175,
    "weight": 78,
    "ap_hi": 130,
    "ap_lo": 85,
    "cholesterol": 2,
    "gluc": 1,
    "smoke": 0,
    "alco": 0,
    "active": 1
  },
  "assessment": {
    "score": 0.42,
    "category": "moderate",
    "evaluatedAt": "2026-11-30T17:35:00.000Z",
    "modelVersion": "cardio-pipeline-v1.0.0",
    "predictionId": "pred-cvd-9831",
    "predictionLabel": "Moderate Risk",
    "decisionThreshold": 0.35
  },
  "prediction": {
    "probability": 0.42,
    "features_processed": 11
  },
  "disclaimer": "This is a statistical screening estimation and does not constitute a medical diagnosis.",
  "createdAt": "2026-11-30T17:35:00.125Z",
  "updatedAt": "2026-11-30T17:35:00.125Z"
}
```

---

## 7. Comprehensive API Reference

Base API Path: `/api`

### 7.1 Authentication Endpoints (`/api/auth`)

#### `POST /api/auth/register`
Creates a new user account.
- **Request Headers:** `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "name": "Jane Doe",
    "email": "jane@example.com",
    "password": "SecurePassword123!",
    "profile": {
      "dateOfBirth": "1988-06-15",
      "gender": "female"
    }
  }
  ```
- **Responses:**
  - `201 Created`: Returns JWT token and sanitized user object.
  - `400 Bad Request`: Validation failure or email already registered.

#### `POST /api/auth/login`
Authenticates existing user and generates JWT.
- **Request Body:**
  ```json
  {
    "email": "jane@example.com",
    "password": "SecurePassword123!"
  }
  ```
- **Responses:**
  - `200 OK`: `{"token": "<jwt>", "user": { "id": "...", "name": "...", "email": "..." }}`
  - `401 Unauthorized`: Invalid credentials.

#### `POST /api/auth/forgot-password`
Initiates password recovery via email.
- **Request Body:** `{"email": "jane@example.com"}`
- **Responses:**
  - `200 OK`: `{"message": "If that email is registered, a password reset link has been sent."}`

#### `POST /api/auth/reset-password`
Completes password recovery.
- **Request Body:**
  ```json
  {
    "token": "a4f89b...",
    "password": "NewSecurePassword123!"
  }
  ```
- **Responses:**
  - `200 OK`: `{"message": "Password reset successful"}`
  - `400 Bad Request`: Invalid or expired reset token.

#### `GET /api/auth/me`
Retrieves current user profile.
- **Request Headers:** `Authorization: Bearer <token>`
- **Responses:** `200 OK`

#### `PUT /api/auth/me`
Updates user profile and preferences.
- **Request Headers:** `Authorization: Bearer <token>`
- **Responses:** `200 OK` with updated profile.

---

### 7.2 Patient Management Endpoints (`/api/patients`)

#### `GET /api/patients`
Retrieves all patient records owned by the authenticated user.
- **Request Headers:** `Authorization: Bearer <token>`
- **Responses:** `200 OK` with array of patient objects.

#### `POST /api/patients`
Creates a patient record.
- **Request Headers:** `Authorization: Bearer <token>`
- **Request Body:**
  ```json
  {
    "demographics": {
      "name": "John Smith",
      "dateOfBirth": "1975-04-12",
      "sex": "male"
    },
    "vitals": {
      "systolicBp": 135,
      "diastolicBp": 88,
      "heartRate": 74,
      "bloodGlucose": 105,
      "bmi": 27.4,
      "temperatureC": 36.8
    },
    "clinical": {
      "smokingStatus": "former",
      "hypertension": true
    }
  }
  ```
- **Responses:** `201 Created`

#### `GET /api/patients/:id`
Retrieves a specific patient record by MongoDB ObjectId.
- **Responses:** `200 OK` or `404 Not Found`.

#### `PUT /api/patients/:id`
Updates an existing patient record.
- **Responses:** `200 OK` or `404 Not Found`.

#### `DELETE /api/patients/:id`
Deletes an existing patient record and its associated data.
- **Responses:** `200 OK` or `404 Not Found`.

---

### 7.3 Risk Evaluation Endpoint (`/api/patients/:id/evaluate`)

- **Method:** `POST`
- **Request Headers:** `Authorization: Bearer <token>`, `Content-Type: application/json`
- **Request Body:**
  ```json
  {
    "type": ["cardiovascular", "diabetes", "copd", "liver", "general"]
  }
  ```
- **Response Format (Multi-disease evaluation):**
  ```json
  {
    "results": [
      {
        "type": "cardiovascular",
        "score": 0.42,
        "category": "moderate",
        "modelVersion": "cardio-pipeline-v1.0.0",
        "disclaimer": "This is a statistical screening estimation and does not constitute a medical diagnosis.",
        "prediction": { "probability": 0.42 }
      },
      {
        "type": "general",
        "score": 0.50,
        "category": "moderate",
        "modelVersion": "general-rule-v1",
        "disclaimer": "This is a statistical screening estimation and does not constitute a medical diagnosis."
      }
    ],
    "errors": []
  }
  ```
- **Status Codes:**
  - `200 OK`: All requested evaluations executed successfully.
  - `207 Multi-Status`: Partial success (some disease models evaluated, others had missing inputs).
  - `400 Bad Request`: Invalid request structure or duplicate disease types.
  - `404 Not Found`: Patient record not found.

---

### 7.4 System Health Endpoint (`/api/health`)

- **Method:** `GET`
- **Responses:** `200 OK`
  ```json
  {
    "status": "healthy",
    "timestamp": "2026-11-30T17:40:00.000Z",
    "database": "connected"
  }
  ```

---

### 7.5 Machine Learning Microservice Endpoints (Port 8001)

- `GET /health` - Microservice health status.
- `POST /predict/cardiovascular` - Run cardiovascular inference model.
- `POST /predict/heart` - Run heart disease inference model.
- `POST /predict/copd` - Run COPD inference model.
- `POST /predict/diabetes` - Run diabetes inference model.
- `POST /predict/liver` - Run liver disease pipeline.

---

## 8. Local Development, Installation & Environment Setup

### 8.1 System Prerequisites
Ensure the hosting environment has:
- **Node.js:** v18.0.0+ (LTS recommended)
- **Python:** v3.10+ or v3.11+
- **MongoDB:** v6.0+ running on port `27017`
- **Git**

---

### 8.2 Database Initialization
Start local MongoDB daemon:
```powershell
mongod --dbpath C:\data\db
```

---

### 8.3 ML Microservice Setup
Open Terminal 1:
```powershell
cd Backend/MLAIM
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r inference-requirements.txt
uvicorn procura_ml_api:app --host 127.0.0.1 --port 8001 --reload
```

---

### 8.4 Backend API Setup
Open Terminal 2:
```powershell
cd Backend
cp .env.example .env
# Edit .env with your secrets
npm install
npm test
npm run dev
```

---

### 8.5 Frontend Setup
Open Terminal 3:
```powershell
cd Frontend
npm install
npm run lint
npm run dev
```

---

### 8.6 Full Stack Environment Variable Reference

#### Backend Variables (`Backend/.env`)
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/disease_DB
MONGO_DB=disease_DB
JWT_SECRET=replace_with_a_long_random_secure_hex_key
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:5173
DISEASE_ML_API_URL=http://localhost:8001
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-account@gmail.com
SMTP_PASSWORD=your-google-app-password
SMTP_FROM=ProCura Health <your-account@gmail.com>
FRONTEND_URL=http://localhost:5173
```

#### Frontend Variables (`Frontend/.env` or `.env.local`)
```env
# Optional in dev (defaults to /api which proxies to localhost:5000)
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 9. Networking, Tunnels & Remote Access

ProCura supports remote access via Cloudflare Tunnels without port-forwarding or public IP exposure:
1. Ensure Vite development server is running (`npm run dev` in `Frontend/`).
2. Run Cloudflare Tunnel:
   ```powershell
   cloudflared tunnel --url http://localhost:5173
   ```
3. Add the issued tunnel hostname to `Frontend/vite.config.js`:
   ```javascript
   server: {
     allowedHosts: ['your-tunnel-name.trycloudflare.com']
   }
   ```
4. If requests bypass the Vite proxy, append the tunnel origin to `CORS_ORIGIN` in `Backend/.env`:
   ```env
   CORS_ORIGIN=http://localhost:5173,https://your-tunnel-name.trycloudflare.com
   ```

---

## 10. Automated Testing & Quality Assurance

ProCura incorporates automated test suites covering backend functionality, frontend code quality, and ML model inference:

### Backend Test Suite
Executed using Node.js's native test runner (`node --test`):
```powershell
cd Backend
npm test
```
**Coverage includes:**
- Verification of disease-specific MongoDB collections.
- Retention of patient linkages and input snapshots.
- Registration normalization and schema validations.
- Password hashing and SMTP reset token expiration.
- Avatar image format validation (bounding to 100KB JPEG).
- Evaluation schema handling (single disease and multi-disease unique arrays).
- ML microservice integration and feature payload mapping.
- COPD age cohort binning and range bounding.

### Frontend Linting
Powered by Oxlint:
```powershell
cd Frontend
npm run lint
```

### Machine Learning Unit Tests
Executed via Pytest:
```powershell
cd Backend/MLAIM
pytest tests/
```

---

## 11. Security, Privacy & Clinical Disclaimers

### Security Hardening
- **HTTP Headers:** Helmet enables Strict-Transport-Security, X-Content-Type-Options, Frameguard, and Cross-Origin Resource Policies.
- **Rate Limiting:** Protects endpoints against denial-of-service and credential stuffing attacks.
- **Payload Limits:** Strict 1MB JSON payload cutoff prevents heap overflow attacks.
- **Input Sanitization:** Runtime schema parsing with Zod discards undocumented attributes and validates numeric ranges before data reaches database or ML layers.

### Data Privacy
- Passwords are encrypted using one-way cryptographic bcrypt hashes.
- Reset tokens are stored hashed (SHA-256) and invalidated immediately upon first use or 15-minute expiration.
- All clinical patient documents are strictly scoped to the authenticated owner's `ObjectId`.

### Clinical Governance & Medical Disclaimer
> [!CAUTION]
> **ProCura is designed as an investigative screening and clinical decision support system, NOT a definitive diagnostic medical device.**  
> The machine learning models and heuristic scoring tools provided in this repository estimate statistical risk probabilities based on user-provided biometrics and retrospective datasets. Risk evaluations must be reviewed by certified medical professionals and do not replace formal clinical examinations, laboratory pathology tests, or professional medical advice.
