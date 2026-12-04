# ProCura - Intelligent Multi-Disease Screening & Health Monitoring Platform

[![React](https://img.shields.io/badge/Frontend-React%2019%20%7C%20Vite%208-61DAFB?logo=react&logoColor=white)](Frontend/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%7C%20Express%205-339933?logo=node.js&logoColor=white)](Backend/)
[![Python](https://img.shields.io/badge/ML%20Engine-FastAPI%20%7C%20Python%203.11-3776AB?logo=python&logoColor=white)](Backend/MLAIM/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20%7C%20Mongoose%208-47A248?logo=mongodb&logoColor=white)](Backend/)
[![License](https://img.shields.io/badge/License-Proprietary-blue.svg)](#)

> **ProCura** is an end-to-end clinical screening and chronic disease risk monitoring web platform. It pairs a modern React interface with an Express/Node.js REST service, a MongoDB clinical data store, and a Python FastAPI machine learning engine to deliver calibrated risk assessments for **Cardiovascular Disease**, **Heart Disease**, **Type 2 Diabetes**, **Chronic Obstructive Pulmonary Disease (COPD)**, and **Liver Disease**, complemented by a clinical rules-based **General Health** evaluation engine.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Project Directory Structure](#project-directory-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Complete Dependency Installation](#complete-dependency-installation)
  - [1. Clone Repository](#1-clone-repository)
  - [2. MongoDB Setup](#2-mongodb-setup)
  - [3. Machine Learning Microservice Setup](#3-machine-learning-microservice-setup)
  - [4. Express Backend Setup](#4-express-backend-setup)
  - [5. React Frontend Setup](#5-react-frontend-setup)
- [Environment Variables](#environment-variables)
- [API Overview](#api-overview)
- [Testing & Quality Assurance](#testing--quality-assurance)
- [Remote Access via Cloudflare Tunnel](#remote-access-via-cloudflare-tunnel)
- [Detailed Technical Documentation](#detailed-technical-documentation)
- [Medical Disclaimer](#medical-disclaimer)

---

## Overview

Modern preventative healthcare relies on early detection and risk stratification. **ProCura** bridges patient health data collection and multi-model machine learning inference into a unified workflow:

1. **Patient Data Collection**: Patients or clinicians record biometric vitals (blood pressure, heart rate, BMI, glucose, temperature), clinical flags, and lifestyle variables.
2. **Multi-Model ML Inference**: Data is processed by specialized ML pipelines trained on large-scale epidemiological datasets (such as CDC BRFSS and cardiovascular cohorts).
3. **Calibrated Probabilities**: Outputs include calibrated probability scores, discrete risk tiers (`low`, `moderate`, `high`), decision thresholds, model versioning, and clinical disclaimers.
4. **Historical Persistence**: Every evaluation run is immutably persisted in dedicated MongoDB collections for longitudinal health tracking.
5. **Interactive Visualization**: Patients track their risk trajectories, biometric trends, and lifestyle recommendations over time via an intuitive dashboard.

---

## Key Features

- **Multi-Disease Screening Engine**:
  - **Cardiovascular Disease**: Evaluates 11 clinical features (blood pressure, cholesterol, glucose, smoking, alcohol, activity, BMI, age) using calibrated tree-boosted models.
  - **Heart Disease**: Evaluates coronary disease risk utilizing validated cardiovascular parameters.
  - **Type 2 Diabetes**: Evaluates 21 CDC BRFSS lifestyle, demographic, and clinical indicators with calibrated risk categorization and optional OCR lab report extraction.
  - **COPD (Chronic Obstructive Pulmonary Disease)**: Calibrated screening pipeline based on age cohorts, sex, BMI, smoking history, and physical exercise.
  - **Liver Disease**: Dedicated package featuring XGBoost/ensemble classifiers, feature validation, optimal decision thresholding, and SHAP explainability.
  - **General Health**: Heuristic evaluation engine benchmarking vitals against standard clinical guidelines (JNC 8 blood pressure, ADA glucose, AHA heart rate, WHO BMI).
- **Stateless Authentication & Security**:
  - Secure registration, login, and password management with bcrypt password hashing.
  - JWT (JSON Web Token) bearer authentication with account-scoped resource isolation.
  - 15-minute one-time hashed token reset flow via SMTP email integration.
  - Security hardening with Helmet headers, CORS policies, rate-limiting, and strict Zod runtime payload validation.
- **Data Persistence & Isolation**:
  - MongoDB database (`disease_DB`) with Mongoose ODM.
  - Strict owner linkage for all patient records and risk assessments.
  - Individual document collections per disease (`cardiovascular_predictions`, `diabetes_predictions`, etc.) preserving input snapshots and results for auditability.
- **Modern Responsive UI**:
  - React 19 single-page application built with Vite 8.
  - Interactive data charts powered by Recharts.
  - Dynamic unit conversion (Metric vs Imperial, mg/dL vs mmol/L).
  - Cloudflare Tunnel integration for seamless external/mobile testing.

---

## System Architecture

```mermaid
flowchart TD
    subgraph Client["Client Tier (Frontend)"]
        UI["React 19 + Vite 8 App\n(Port 5173)"]
        Router["React Router v7"]
        ViteProxy["Vite Dev Proxy\n(/api -> localhost:5000)"]
        UI --> Router
        Router --> ViteProxy
    end

    subgraph Gateway["Tunneling & Network"]
        CFTunnel["Cloudflare Tunnel\n(trycloudflare.com)"]
        CFTunnel -.->|Forward| ViteProxy
    end

    subgraph Service["Service Tier (Backend REST API)"]
        Express["Express 5 REST API\n(Port 5000)"]
        SecMW["Security: Helmet, CORS, RateLimit"]
        AuthMW["JWT Auth & Zod Validation"]
        Express --> SecMW --> AuthMW
    end

    subgraph Data["Persistence Tier (MongoDB)"]
        Mongo[("MongoDB 27017\n(disease_DB)")]
        UsersColl["users"]
        PatientsColl["patients"]
        PredsColl["*_predictions (6 collections)"]
        Mongo --- UsersColl
        Mongo --- PatientsColl
        Mongo --- PredsColl
    end

    subgraph ML["Inference Tier (FastAPI ML Service)"]
        FastAPI["Shared ML API\n(Port 8001)"]
        CardioModel["Cardio / Heart Model"]
        COPDModel["COPD Model"]
        DiabModel["Diabetes Model & Lab OCR"]
        LiverModel["Liver Disease Pipeline"]
        FastAPI --> CardioModel
        FastAPI --> COPDModel
        FastAPI --> DiabModel
        FastAPI --> LiverModel
    end

    ViteProxy -->|"REST + Bearer JWT"| Express
    AuthMW -->|"Mongoose ODM"| Mongo
    AuthMW -->|"POST /predict/{model}\nPOST /predict/liver"| FastAPI
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, React Router DOM 7, Recharts, Context API, CSS3 |
| **Backend API** | Node.js (ES Modules), Express 5, Mongoose 8, Zod, JWT (`jsonwebtoken`), Bcrypt.js, Helmet, Express Rate Limit, Nodemailer |
| **Machine Learning** | Python 3.10+, FastAPI, Uvicorn, Scikit-learn, XGBoost, CatBoost, LightGBM, SHAP, Joblib, Pandas, NumPy, Pydantic |
| **Database** | MongoDB 6.0+ (Port 27017, Database: `disease_DB`) |
| **Tooling & Tunnel** | Oxlint, Node.js Native Test Runner (`node --test`), Pytest, Cloudflare Tunnel (`cloudflared`) |

---

## Project Directory Structure

```text
ProCura/
├── README.md                      # Primary project overview and instructions (this file)
├── DOCUMENTATION.md               # Comprehensive master technical reference manual
├── BACKEND_DATABASE_GUIDE.md      # Detailed backend & database guide with Q&A and presentation deck
├── Backend/                       # Node.js Express 5 REST API
│   ├── .env.example               # Backend environment template
│   ├── package.json               # Backend dependencies and scripts
│   ├── README.md                  # Backend setup and API documentation
│   ├── SYSTEM_ARCHITECTURE.md     # Backend architecture & data flow
│   ├── src/                       # Backend application source code
│   │   ├── server.js              # Server bootstrapper & MongoDB connection
│   │   ├── app.js                 # Express application & middleware assembly
│   │   ├── config/                # Environment validation (Zod)
│   │   ├── middleware/            # JWT authorization middleware
│   │   ├── models/                # Mongoose schemas (User, Patient, DiseasePrediction)
│   │   ├── routes/                # Route handlers (auth, patients, risk)
│   │   └── services/              # External integrations (Nodemailer email service)
│   └── MLAIM/                     # Machine Learning & AI Module
│       ├── procura_ml_api.py      # Shared FastAPI inference microservice (Port 8001)
│       ├── inference-requirements.txt # Production inference Python requirements
│       ├── artifacts/             # Serialized joblib/pkl model bundles
│       ├── production/            # Diabetes inference, clinical rules, and OCR pipeline
│       ├── liver_disease/         # Liver disease training, evaluation, and inference package
│       ├── tests/                 # FastAPI ML test suite (pytest)
│       └── Cardio_*/COPD_*        # Model training, calibration, and packaging scripts
└── Frontend/                      # React 19 + Vite 8 SPA
    ├── index.html                 # HTML shell
    ├── package.json               # Frontend dependencies and scripts
    ├── vite.config.js             # Vite configuration with proxy and tunnel hosts
    ├── README.md                  # Frontend setup guide
    └── src/                       # Frontend application source code
        ├── main.jsx               # React entry point
        ├── App.jsx                # Route definitions & layout wrapping
        ├── lib/api.js             # Centralized fetch client with bearer auth
        ├── context/               # Global state (SettingsContext: units & themes)
        ├── assets/                # SVGs, icons, logos, and images
        ├── components/            # Reusable UI components (Layout, Navbar, Button, Badge, etc.)
        └── pages/                 # Views (Landing, Auth, Dashboard, Patient Info, Profile, Settings)
```

---

## Getting Started

### Prerequisites

Ensure you have the following installed locally:
- **Node.js**: v18.0.0 or later (v20+ recommended)
- **Python**: v3.10 or v3.11
- **MongoDB**: Community Server v6.0 or later (running locally on port `27017`)
- **Git**
- **Tesseract OCR**: required only for OCR extraction of scanned lab reports
- **Cloudflared**: optional, required only for a public Cloudflare Tunnel

---

### Complete Dependency Installation

Install dependencies from the repository root. Python dependencies must be installed in `Backend/MLAIM/.venv`, while Node dependencies must be installed in their respective package directories.

#### 1. Unified backend launcher

The unified launcher is located in `Backend/scripts/start-all.js` and is registered in `Backend/package.json`.

From the repository root:

```powershell
cd Backend
npm run start-all
```

Dependencies must already be installed in `Backend/` and `Frontend/`, and the Python virtual environment must exist at `Backend/MLAIM/.venv`.

#### 2. Express backend dependencies

Install these in `Backend/`:

```powershell
cd Backend
npm install
```

The backend package installs:

- `express`, `cors`, `helmet`, and `express-rate-limit` for the HTTP API and security
- `mongoose` for MongoDB
- `bcryptjs` for password hashing
- `jsonwebtoken` for authentication
- `dotenv` for environment variables
- `nodemailer` for password-reset email
- `zod` for request validation

Return to the repository root after installation:

```powershell
cd ..
```

#### 3. React frontend dependencies

Install these in `Frontend/`:

```powershell
cd Frontend
npm install
```

The frontend package installs:

- `react` and `react-dom`
- `react-router-dom`
- `recharts`
- `vite`
- `@vitejs/plugin-react`
- `oxlint`
- `@types/react` and `@types/react-dom`

Return to the repository root:

```powershell
cd ..
```

#### 4. Main Python virtual environment

From the repository root:

```powershell
cd Backend/MLAIM
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r inference-requirements.txt
```

`inference-requirements.txt` provides the dependencies required by the shared ML API on port `8001`, including NumPy, Pandas, Scikit-learn, LightGBM, CatBoost, imbalanced-learn, Joblib, FastAPI, Uvicorn, SHAP, and Matplotlib.

Keep this virtual environment activated for ML and OCR commands.

#### 5. Optional OCR dependencies

OCR is not initialized by the frontend or Express backend. To enable OCR lab-report processing, install the full OCR requirements inside `Backend/MLAIM/.venv`:

```powershell
cd Backend/MLAIM
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
```

This installs PyTesseract, Pillow, PyMuPDF, OpenCV Headless, Pydantic, FastAPI, Uvicorn, Python-Multipart, HTTPX, pytest, and the project model/training dependencies listed in `requirements.txt`.

You must also install the Tesseract executable separately:

- Windows: install Tesseract OCR, for example from the UB Mannheim Tesseract build
- Set `TESSERACT_CMD` to the executable path if it is not found automatically
- Add the Tesseract language data directory to the Tesseract installation
- English is the default OCR language; override it with `LAB_OCR_LANGUAGE`

Example:

```powershell
$env:TESSERACT_CMD="C:\Program Files\Tesseract-OCR\tesseract.exe"
$env:LAB_OCR_LANGUAGE="eng"
```

OCR upload support also requires PyMuPDF and Pillow. The OCR module is not exposed through the unified launcher until its FastAPI routes are integrated.

#### 6. Optional liver-disease standalone dependencies

The shared ProCura ML API uses the liver model included with the main inference requirements. Installing the separate Streamlit prototype or developing/training the liver package requires additional packages:

```powershell
cd Backend/MLAIM
.\.venv\Scripts\Activate.ps1
python -m pip install -r liver_disease/requirements.txt
```

This installs the liver package's scientific, visualization, explainability, API, Streamlit, testing, and notebook dependencies.

#### 7. Optional development tools

Install these only when needed:

- `pytest` is included in both ML dependency files
- `cloudflared` is optional for external tunnel access
- MongoDB Shell is optional for database administration
- SMTP credentials are required only for forgot-password email delivery

---

### Start the complete application

After installing the project dependencies and ensuring MongoDB is running, start the frontend, Express backend, and machine-learning service from one terminal:

```powershell
cd Backend
npm run start-all
```

The services use these URLs:

- Frontend: `http://localhost:5173`
- Express API: `http://localhost:5000`
- Machine-learning API: `http://localhost:8001`

Press `Ctrl+C` in this terminal to stop all three services.

---

### 1. Clone Repository

```bash
git clone https://github.com/hadymohamed1371/ProCura.git
cd ProCura
```

---

### 2. MongoDB Setup

Ensure your local MongoDB daemon is running:

```powershell
# Windows Service or mongod process
mongod --dbpath <path-to-your-db-data>
```
*Default connection URI: `mongodb://127.0.0.1:27017/disease_DB`*

---

### 3. Machine Learning Microservice Setup

The screening models are served via FastAPI on port `8001`. This is already started by `npm run start-all` from `Backend/`. Use the commands below only when starting the ML service separately.

```powershell
# Navigate to MLAIM directory
cd Backend/MLAIM

# Create and activate virtual environment (recommended)
python -m venv .venv
.\.venv\Scripts\Activate.ps1

# Install inference requirements
pip install -r inference-requirements.txt

# Start the ML inference service
uvicorn procura_ml_api:app --host 127.0.0.1 --port 8001 --reload
```
*The ML API documentation is available at `http://localhost:8001/docs`.*

---

### 4. Express Backend Setup

Use this only when starting the Express API separately instead of through `npm run start-all`:

```powershell
# Navigate to Backend directory
cd Backend

# Create .env and set MONGO_URI, JWT_SECRET, and optional SMTP credentials
# Install dependencies
npm install

# Run backend unit tests to verify installation
npm test

# Start backend in development mode
npm run dev
```
*The backend API will run on `http://localhost:5000` (Health check: `http://localhost:5000/api/health`).*

---

### 5. React Frontend Setup

Use this only when starting Vite separately instead of through `npm run start-all`:

```powershell
# Navigate to Frontend directory
cd Frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```
*The frontend will launch on `http://localhost:5173`. All requests to `/api/*` are automatically forwarded to `http://localhost:5000` via the Vite proxy.*

---

## Environment Variables

### Backend Configuration (`Backend/.env`)

| Variable | Required | Default / Description |
|---|---|---|
| `PORT` | Optional | `5000` - Port for the Express server |
| `NODE_ENV` | Optional | `development` (`production`, `test`) |
| `MONGO_URI` | Required | `mongodb://127.0.0.1:27017/disease_DB` |
| `MONGO_DB` | Optional | `disease_DB` |
| `JWT_SECRET` | Required | High-entropy string for signing JWT tokens |
| `JWT_EXPIRES_IN` | Optional | `7d` |
| `CORS_ORIGIN` | Optional | `http://localhost:5173` (comma-separated for tunnels) |
| `DISEASE_ML_API_URL` | Optional | `http://localhost:8001` (FastAPI ML microservice) |
| `SMTP_HOST` | Optional | `smtp.gmail.com` (required for password recovery) |
| `SMTP_PORT` | Optional | `465` (SSL) or `587` (TLS) |
| `SMTP_SECURE` | Optional | `true` |
| `SMTP_USER` | Optional | Your email address |
| `SMTP_PASSWORD` | Optional | App-specific password |
| `SMTP_FROM` | Optional | Sender name and email header |
| `FRONTEND_URL` | Optional | `http://localhost:5173` (used in reset email link) |

### Frontend Configuration (`Frontend/.env` or `.env.local`)

| Variable | Required | Default / Description |
|---|---|---|
| `VITE_API_BASE_URL` | Optional | `/api` (uses Vite proxy in local dev; set to absolute URL in production) |

### OCR Configuration (`Backend/MLAIM/.env` or process environment)

| Variable | Required | Default / Description |
|---|---|---|
| `TESSERACT_CMD` | Required only if Tesseract is not automatically detected | Full path to `tesseract.exe` |
| `LAB_OCR_LANGUAGE` | Optional | `eng` |
| `LAB_OCR_MODEL_SPEC` | Optional | Path to a diabetes model-spec JSON file |

---

## API Overview

### Authentication Routes (`/api/auth`)
- `POST /api/auth/register` - Create user account with optional health profile.
- `POST /api/auth/login` - Authenticate with email/password and obtain JWT.
- `POST /api/auth/forgot-password` - Trigger 15-minute password reset link via SMTP.
- `POST /api/auth/reset-password` - Complete password reset using one-time token.
- `GET /api/auth/me` - Retrieve current authenticated user profile (`Bearer <token>`).
- `PUT /api/auth/me` - Update profile information or avatar.

### Patient & Health Data Routes (`/api/patients`)
- `GET /api/patients` - List all patient records belonging to the authenticated user.
- `POST /api/patients` - Create a new patient record (biometrics, vitals, labs).
- `GET /api/patients/:id` - Fetch patient record details by ID.
- `PUT /api/patients/:id` - Update patient biometrics and clinical values.
- `DELETE /api/patients/:id` - Remove patient record and associated data.

### Disease Risk Screening Route
- `POST /api/patients/:id/evaluate` - Execute clinical risk evaluation.
  - Supports single disease: `{"type": "cardiovascular"}`
  - Supports multi-disease batch evaluation:
    ```json
    {
      "type": ["cardiovascular", "heart", "diabetes", "liver", "copd", "general"]
    }
    ```
  - Returns `200 OK` on full success or `207 Multi-Status` on partial evaluation completion.

---

## Testing & Quality Assurance

### Backend Automated Tests
Built using Node.js's native test runner (`node --test`), verifying auth validation, schema integrity, multi-disease evaluation, profile updates, and database collection isolation:

```powershell
cd Backend
npm test
```
*Current status: 20 passing unit & integration tests.*

### Frontend Code Quality
Powered by Oxlint:

```powershell
cd Frontend
npm run lint
```

### Machine Learning Service Tests
Powered by Pytest:

```powershell
cd Backend/MLAIM
pytest tests/
```

---

## Remote Access via Cloudflare Tunnel

To test on mobile devices or demonstrate remotely without port-forwarding:

1. Launch both Backend (`npm run dev`) and Frontend (`npm run dev`).
2. Run Cloudflare Tunnel exposing the Vite dev server:
   ```powershell
   cloudflared tunnel --url http://localhost:5173
   ```
3. Add the generated tunnel domain (e.g. `*.trycloudflare.com`) to `Frontend/vite.config.js` under `server.allowedHosts` and to `CORS_ORIGIN` in `Backend/.env`.

---

## Detailed Technical Documentation

For in-depth guides, architectural blueprints, data dictionaries, and developer onboarding:
- 📖 [DOCUMENTATION.md](DOCUMENTATION.md) - Master End-to-End System & Architecture Reference Manual.
- 🗄️ [BACKEND_DATABASE_GUIDE.md](BACKEND_DATABASE_GUIDE.md) - Deep-dive Backend & Database Technical Guide with Q&A and presentation slides.
- ⚙️ [Backend/SYSTEM_ARCHITECTURE.md](Backend/SYSTEM_ARCHITECTURE.md) - Backend subsystem and service boundaries.
- 💻 [Frontend/README.md](Frontend/README.md) - Frontend component architecture and UI documentation.

---

## Medical Disclaimer

> [!CAUTION]
> **ProCura is an investigative screening and clinical decision support system, NOT a definitive diagnostic medical device.**  
> The machine learning models and heuristic scoring tools provided in this repository estimate statistical risk probabilities based on user-provided biometrics and retrospective datasets. Risk evaluations must be reviewed by certified medical professionals and do not replace formal clinical examinations, laboratory pathology tests, or professional medical advice.
