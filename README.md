# 🩺 ProCura — Patient Health Risk Predictor & Tracker

ProCura is a web application for recording patient health information, viewing health data, and requesting screening assessments from machine-learning models. It was developed as a graduation project for the Digital Egypt Pioneers Initiative.

> ⚠️ **Medical disclaimer:** ProCura provides screening support for informational purposes only. It is not a medical device and does not provide a diagnosis or replace advice from a qualified healthcare professional.

## ✨ Features

- Account registration, sign-in, and profile management.
- Patient health records and disease-specific input fields.
- React dashboards for health information and trends.
- Backend endpoints for general, cardiovascular, heart, COPD, diabetes, and liver risk assessments.
- Optional password-reset email support through SMTP.

## 🏗️ System architecture

The application separates the user interface, API, database, and model inference. The Express API authenticates and authorizes requests, persists users and patient records in MongoDB, and calls the Python inference service for supported disease models. General screening is handled by the API. The browser does not run model predictions.

```mermaid
flowchart LR
    Browser["React + Vite frontend<br/>port 5173"] -->|"REST / Bearer JWT"| API["Express API<br/>port 5000"]
    API -->|"users, profiles, patient records, assessments"| DB[("MongoDB<br/>port 27017")]
    API -->|"model inference"| ML["FastAPI inference service<br/>port 8001"]
    ML --> Cardio["Cardiovascular"]
    ML --> COPD["COPD"]
    ML --> Diabetes["Diabetes"]
    ML --> Liver["Liver"]
    API --> General["General rule-based screening"]
```

The optional lab-report OCR subsystem is under `Backend/MLAIM/production/lab_ocr/`; it runs separately and is not part of the standard patient-evaluation request flow. For the backend structure and detailed data flows, see [Backend/SYSTEM_ARCHITECTURE.md](ProCura-main/Backend/SYSTEM_ARCHITECTURE.md).

## 🧰 Technology

- 🖥️ **Frontend:** React 19, React Router, Recharts, and Vite 8.
- 🔌 **API:** Node.js, Express 5, Mongoose, and JSON Web Tokens.
- 🗄️ **Database:** MongoDB (the included Compose configuration uses MongoDB 8).
- 🤖 **Machine learning:** Python, FastAPI, scikit-learn, LightGBM, CatBoost, and packaged model artifacts.

## 📋 Prerequisites

Install the following software before setting up the project:

- **Git**
- **Node.js 22.12 or newer** (or Node.js 20.19 or newer) and npm. These versions satisfy the Vite 8 runtime requirement.
- **Python 3.11 or newer** and pip for the inference service.
- **MongoDB 8 or newer**, running locally or at a reachable MongoDB URI.

The Python inference dependencies are pinned or bounded in `Backend/MLAIM/inference-requirements.txt`. The frontend and API dependency versions are recorded in their respective `package-lock.json` files.

## 🚀 Installation

Commands below use PowerShell. Unless a step says otherwise, start each code block in a new terminal opened at the cloned repository root. The application source is in `ProCura-main`.

### 1. Install frontend and API dependencies

```powershell
cd .\ProCura-main\Frontend
npm ci

cd ..\Backend
npm ci
```

### 2. Configure the API

```powershell
cd .\ProCura-main\Backend
Copy-Item .env.example .env
```

Edit `Backend/.env` and set at least:

- `MONGO_URI` to the connection string for your MongoDB instance. For a local MongoDB server without authentication, use `mongodb://127.0.0.1:27017/disease_DB`. If authentication is enabled, use the correct username, password, and authentication database.
- `JWT_SECRET` to a private, random value at least 32 characters long.
- `CORS_ORIGIN` to the frontend origin; for local development this is `http://localhost:5173`.
- `DISEASE_ML_API_URL` to `http://localhost:8001` for the local inference service.

Keep `.env` and all credentials private; do not commit them. SMTP settings are only needed for password-reset email.

### 3. Install Python inference dependencies

```powershell
cd .\ProCura-main\Backend\MLAIM
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r inference-requirements.txt
```

Ensure MongoDB is running and accessible using the `MONGO_URI` configured above. Start the frontend, API, and inference service in separate terminals:

```powershell
# Terminal 1
cd .\ProCura-main\Frontend
npm run dev
```

```powershell
# Terminal 2
cd .\ProCura-main\Backend
npm run dev
```

```powershell
# Terminal 3
cd .\ProCura-main\Backend\MLAIM
.\.venv\Scripts\python.exe -m uvicorn procura_ml_api:app --host 127.0.0.1 --port 8001
```

Open the frontend URL printed by Vite (normally `http://localhost:5173`). The backend and model service health checks are available at `http://localhost:5000/api/health` and `http://localhost:8001/health`.

Once the dependencies and Python virtual environment are installed, you can start the frontend, API, and inference service together with this command from the repository root. It does **not** start MongoDB:

```powershell
cd .\ProCura-main\Backend
npm run start-all
```

## 💡 Usage examples

### Use the web application

1. Open the Vite URL and create an account or sign in.
2. Update your profile and enter patient information.
3. Select **Save Data** to persist patient inputs to the API and MongoDB.
4. Browse the dashboard to review the available health information.

The backend exposes a separate protected evaluation endpoint; the current dashboard does not automatically request or display saved model assessments.

### Check service availability

```powershell
curl.exe http://localhost:5000/api/health
curl.exe http://localhost:8001/health
```

### Call the patient evaluation API

After registering or signing in, save a patient record through the API and use its ID to request an evaluation. Replace the placeholders with a valid token and patient ID:

```powershell
curl.exe -X POST "http://localhost:5000/api/patients/PATIENT_ID/evaluate" `
  -H "Authorization: Bearer YOUR_JWT" `
  -H "Content-Type: application/json" `
  -d '{ "type": "diabetes" }'
```

The endpoint supports `cardiovascular`, `heart`, `copd`, `diabetes`, `liver`, and `general`. The `heart` option uses the cardiovascular model and input schema. Disease-specific evaluations require the corresponding saved input fields; see [Backend/README.md](ProCura-main/Backend/README.md) for request details and model feature definitions.

For a deployed frontend, configure `VITE_API_BASE_URL` as the API base URL ending in `/api` (for example, `https://api.example.com/api`). During local Vite development, `/api` requests are proxied to `http://localhost:5000`.

## 🧪 Tests and quality checks

Run the frontend build and linter:

```powershell
cd .\ProCura-main\Frontend
npm run build
npm run lint
```

Run the backend tests:

```powershell
cd .\ProCura-main\Backend
npm test
```

Run the packaged inference-service tests:

```powershell
cd .\ProCura-main\Backend\MLAIM
.\.venv\Scripts\python.exe -m pytest tests -v
```

## 🛠️ Troubleshooting

- **API cannot connect to MongoDB:** Confirm MongoDB is running and reachable, then check `MONGO_URI` in `Backend/.env`. The username, password, and `authSource` must match your MongoDB configuration.
- **API exits with environment validation errors:** Check that `MONGO_URI` is set and that `JWT_SECRET` contains at least 32 characters. Restart the API after editing `.env`.
- **Frontend requests fail or return a gateway error:** Confirm the API is listening on port `5000`; local Vite proxies `/api` to that port. For direct or deployed requests, configure `VITE_API_BASE_URL` and the backend `CORS_ORIGIN` to match the frontend origin.
- **Risk evaluation cannot reach the model service:** Start the FastAPI service on port `8001` and check `DISEASE_ML_API_URL`. Verify it responds at `http://localhost:8001/health`.
- **Model service fails during startup:** Install dependencies from `Backend/MLAIM/inference-requirements.txt` into the active Python environment and confirm the packaged model files are present under `Backend/MLAIM/artifacts/` and `Backend/MLAIM/liver_disease/artifacts/`.
- **A disease evaluation rejects its input:** Save the patient record first and provide all required fields for that disease. Field names, value ranges, and encodings are documented in [Backend/README.md](ProCura-main/Backend/README.md).
- **Password reset does not send email:** Configure the SMTP variables in `Backend/.env`; restart the API after changing them. For Gmail, use an App Password rather than an account password.
- **A port is already in use:** Stop the other process using port `5173`, `5000`, `8001`, or `27017`, or update the relevant service configuration consistently.

## 🤝 Contributing

Contributions and bug reports are welcome. Before opening a pull request:

1. Open an issue for significant changes so the approach can be discussed.
2. Create a focused branch from `main` and keep the change scoped.
3. Follow the existing project structure and coding style; do not commit `.env` files, credentials, patient data, or generated secrets.
4. Add or update tests for behavior changes and run the relevant checks from [Tests and quality checks](#tests-and-quality-checks).
5. Update documentation when setup, API behavior, or user-facing workflows change.
6. Open a pull request against `main` with a clear summary, motivation, and test results.

## 📬 Contact and support

For help, first check the troubleshooting notes and the detailed [backend setup and API guide](ProCura-main/Backend/README.md). If the issue persists, [open an issue in this repository](https://github.com/nhahub/NHA-5-127/issues) with reproduction steps, expected and actual behavior, relevant error output, and your operating system/runtime versions. Remove secrets and personal health information before sharing logs.
