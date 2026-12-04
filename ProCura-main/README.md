# ProCura

ProCura is a health-record and screening application with a React frontend, an Express/MongoDB API, and optional machine-learning services. Screening results are informational and are not medical diagnoses.

## Project structure

```text
ProCura/
├── Backend/       Express API, MongoDB integration, and ML integration
│   └── MLAIM/     Machine-learning models and inference services
├── Frontend/      React application built with Vite
└── docs/          Project and technical documentation
```

See [Backend/README.md](Backend/README.md) for API, ML-service, and deployment details, and [docs/README.md](docs/README.md) for the documentation index.

## Requirements

- Node.js 22 LTS and npm
- MongoDB for the backend
- Python only when running the optional ML inference services

## Run locally

Clone the repository:

```powershell
git clone https://github.com/hadymohamed1371/ProCura.git
cd ProCura
```

Configure the backend environment file, then start MongoDB and the API. Review `Backend/.env.example` and replace its placeholder database credentials and JWT secret with strong, unique values:

```powershell
Copy-Item Backend/.env.example Backend/.env
cd Backend
npm ci
npm run dev
```

From the repository root, open a second terminal and start the frontend:

```powershell
cd Frontend
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). During development, Vite proxies `/api` requests to the backend at `http://localhost:5000`. The backend health endpoint is `http://localhost:5000/api/health`.

The frontend can be configured with `VITE_API_BASE_URL` in `Frontend/.env.local` if the API is hosted at a different origin. Values prefixed with `VITE_` are included in browser code: never put passwords, API keys, or other secrets in frontend environment variables.

Some disease predictions require the optional ML service. Follow the setup instructions in [Backend/README.md](Backend/README.md). MongoDB and the API are required for account and patient-record features.

## Checks

From the repository root, run backend tests:

```powershell
cd Backend
npm test
```

From the repository root, build and lint the frontend:

```powershell
cd Frontend
npm ci
npm run lint
npm run build
```

## Security and sensitive data

- Keep real credentials in local environment files or your deployment platform's secret manager. Commit only example files such as `.env.example`; never commit passwords, tokens, private keys, or production connection strings.
- Use synthetic data for development and testing. Patient health information is sensitive; do not add real patient records, database files, or uploads to the repository.
- Use HTTPS for deployed services, restrict database and API access, and set production CORS origins explicitly.
- The root `.gitignore` helps prevent common local secrets and generated files from being staged. Git ignores do not affect files already tracked or remove secrets from commit history. If a credential was committed, revoke or rotate it immediately.

Before committing, review `git status` and stage only the intended files.

## Contributing

Create a feature branch from the latest `main`, commit focused changes, and open a pull request targeting `main`:

```powershell
git switch main
git pull origin main
git switch -c feature/short-description
git status
git add <intended-files>
git commit -m "Describe your changes"
git push -u origin feature/short-description
```
