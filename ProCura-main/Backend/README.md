# ProCura MERN Backend

The API is an Express/Mongoose service for authentication and patient health records.
See [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) for the backend and ML file structure and system architecture.

## Local setup

1. Copy `.env.example` to `.env`.
2. Replace the MongoDB password and JWT secret with independent long random values.
3. Start MongoDB locally on port `27017`.
4. Start the API with `npm run dev`.
5. Start the ML services as described below.
6. Open `http://localhost:5000/api/health`.

MongoDB and the API normally run on ports `27017` and `5000`, respectively.
Patient records are stored in the `disease_DB` database by default (`MONGO_DB` can override the database name).

## API

- `POST /api/auth/register`
- `POST /api/auth/login`
- `POST /api/auth/forgot-password`
- `POST /api/auth/reset-password`
- `GET /api/auth/me`
- `PUT /api/auth/me`
- `POST /api/patients`
- `GET /api/patients`
- `GET /api/patients/:id`
- `PUT /api/patients/:id`
- `DELETE /api/patients/:id`
- `POST /api/patients/:id/evaluate`

Send `Authorization: Bearer <token>` for protected endpoints.

Password recovery uses a one-time, 15-minute reset link sent over SMTP. The reset token is stored hashed and is invalidated after use. Configure these values in `Backend/.env` (the credentials must stay on the backend):

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-address@gmail.com
SMTP_PASSWORD=your-google-app-password
SMTP_FROM=ProCura <your-address@gmail.com>
FRONTEND_URL=http://localhost:5173
```

For Gmail, use an App Password, not your normal account password. For a deployed or tunneled frontend, set `FRONTEND_URL` to the URL users open. Until SMTP is configured, password-reset requests return an explicit configuration error. The forgot-password response is otherwise intentionally generic so it does not disclose whether an email is registered. Restart the backend after setting these values.

The Cardiovascular, Heart, COPD, Diabetes, and Liver `/evaluate` requests call the shared `MLAIM/procura_ml_api.py` service on port `8001`. Heart uses the Cardiovascular model and input schema; it is not a separate model. General requests remain rule-based. These results are screening support, not medical diagnoses.

For local development, install `Backend/MLAIM/inference-requirements.txt`, then run the shared service from `Backend/MLAIM` with `uvicorn procura_ml_api:app --host 127.0.0.1 --port 8001`. The backend defaults to `DISEASE_ML_API_URL=http://localhost:8001`; no separate Liver service or Liver API key is needed for ProCura.

The Cardiovascular and COPD model artifacts are packaged in `Backend/MLAIM/artifacts`. If regenerating them, run `python Cardio_Packaging.py` and `python COPD_Packaging.py` from `Backend/MLAIM` before building the ML service. The Diabetes artifact is already packaged there.

Save the patient's input values first; `/evaluate` reads the saved record. Evaluate one disease with a string as before, or request several in one call by passing a unique array of disease types:

```json
{
  "type": ["cardiovascular", "heart", "diabetes", "liver", "copd", "general"]
}
```

Array requests return a `results` list containing each completed assessment and an `errors` list for any disease that could not be evaluated. Successful assessments are saved even when another requested disease fails; a partial result uses HTTP `207`. A single-string request keeps its original response format. Each result includes the model version and its model-specific prediction details.

Every successful evaluation is also saved as a separate MongoDB document with patient and owner references, the inputs used for that run, prediction output, risk assessment, and timestamp. MongoDB creates the disease-specific collection on its first successful prediction:

| Evaluation type | MongoDB collection |
|---|---|
| Cardiovascular | `cardiovascular_predictions` |
| Heart | `heart_predictions` |
| Diabetes | `diabetes_predictions` |
| Liver | `liver_predictions` |
| COPD | `copd_predictions` |
| General | `general_predictions` |

These collections preserve every evaluation. The compact `riskAssessments` history remains on the patient document for compatibility.

The React sign-in and sign-up pages call the API and receive a JWT after successful authentication. The frontend keeps the token in browser storage and sends it as `Authorization: Bearer <token>` on protected requests. The JWT is not saved in MongoDB; patient records are associated with the account through their `owner` user ID.

The profile page reads the authenticated user through `GET /api/auth/me`, and profile edits are saved through `PUT /api/auth/me`. The patient-info form saves general health measurements and disease-specific inputs to `POST /api/patients` on the first save, then updates that same owner-linked record with `PUT /api/patients/:id` on later saves. MongoDB is the source of truth; the frontend's stored patient ID is only used to address the record on subsequent saves.

Configure the frontend API origin with `VITE_API_BASE_URL` in `Frontend/.env` or `Frontend/.env.local`. Patient data is not saved until the user selects **Save Data**. Prediction history can be persisted by calling the protected `/api/patients/:id/evaluate` endpoint; the current dashboard UI does not yet call that endpoint or load stored assessments.

## Deploying the API on Vercel

The Express app is exported from `src/index.js` as the Vercel entry point. Create a Vercel project for this repository and set its **Root Directory** to `Backend`; Vercel will deploy the Express app as a serverless function. The app connects to MongoDB on the first API request and reuses the connection across warm invocations.

Configure these Vercel environment variables for the API project:

- `MONGO_URI` and optionally `MONGO_DB`
- `JWT_SECRET` (at least 32 characters) and optionally `JWT_EXPIRES_IN`
- `CORS_ORIGIN` set to the deployed frontend origin
- `FRONTEND_URL` set to the deployed frontend URL (used for password-reset links)
- `DISEASE_ML_API_URL` set to a publicly reachable deployment of the ML API
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM` if password-reset email is enabled

Deploy `Frontend/` as a separate Vercel project and set its build environment variable `VITE_API_BASE_URL` to the backend deployment URL followed by `/api` (for example, `https://your-api.vercel.app/api`). Do not use the local ML API URL in production; deploy the ML service separately and point `DISEASE_ML_API_URL` to it.

## Accessing the app through Cloudflare Tunnel

When another device opens the Vite tunnel, requests to `/api` pass through the Vite development proxy to the backend running on the hosting computer. Only the frontend tunnel is needed. Make sure MongoDB is reachable, the backend is listening on port `5000`, and start the frontend tunnel:

1. Start `npm run dev` in `Backend/` and `Frontend/`.
2. On the hosting computer, expose the frontend:

   ```powershell
   cloudflared tunnel --url http://localhost:5173
   ```

   Keep the terminal running and ensure its HTTPS `trycloudflare.com` origin is allowed in `Frontend/vite.config.js`. If the browser calls the API directly rather than through the Vite proxy, ensure `CORS_ORIGIN` in `Backend/.env` includes the frontend origin. For example:

   ```env
   CORS_ORIGIN=http://localhost:5173,https://deposits-presently-knee-implied.trycloudflare.com
   ```

3. Keep the frontend tunnel, Vite server, backend, and MongoDB running. For a deployed frontend that does not use the Vite development server, set `VITE_API_BASE_URL` to a reachable API origin and configure CORS accordingly.

Only expose the API port needed by the frontend. Do not tunnel MongoDB or publish secrets. If the API does not start because of a MongoDB authentication error, fix `MONGO_URI` first; a tunnel cannot make an API available while it is not listening.

## Patient input parameters

The patient-info screens now use named model features and inline descriptions. Values are stored under `clinical.labValues` with disease-prefixed keys, for example `cardiovascular:ap_hi`, `copd:BMI`, `diabetes:HighBP`, `heart:ap_hi`, and `liver:total_bilirubin`. This keeps similarly named fields from different models separate. Cardiovascular and Heart evaluation also fills missing age, gender, height, weight, and activity inputs from the authenticated user's saved profile. Activity maps to the model's binary feature as Low = 0 and Moderate/High = 1; explicitly saved disease inputs take precedence.

The ML modules use the following real input features. These names and encodings come from their training/inference code:

### Cardiovascular

The Cardio model uses 11 features; `id` and the target column `cardio` are not inputs.

| Feature | Meaning / encoding |
| --- | --- |
| `age` | Age in years; the source dataset stores days and training converts it to years. |
| `gender` | `1` = female, `2` = male. |
| `height` | Height in centimeters. |
| `weight` | Weight in kilograms. |
| `ap_hi` | Systolic blood pressure, mmHg. |
| `ap_lo` | Diastolic blood pressure, mmHg. |
| `cholesterol` | `1` = normal, `2` = above normal, `3` = well above normal. |
| `gluc` | Glucose category: `1` = normal, `2` = above normal, `3` = well above normal. |
| `smoke` | Smoking indicator: `0` = no, `1` = yes. |
| `alco` | Alcohol indicator: `0` = no, `1` = yes. |
| `active` | Physical activity indicator: `0` = no, `1` = yes. |

### COPD

The trained COPD model uses `_AGE80`, `SEXVAR`, `BMI`, `SMOKDAY2`, `EXERANY2`, and `GENHLTH`. `SMOKE100` may also be supplied to the inference helper to set `SMOKDAY2` for never-smokers; it is not itself a trained feature.

| Feature | Meaning / encoding |
|---|---|
| `_AGE80` | Age in years, `18–80` (`80` represents 80+). |
| `SEXVAR` | `1` = male, `2` = female. |
| `BMI` | Body mass index, not multiplied by 100. |
| `SMOKDAY2` | Smoking frequency: `0` = never smoked, `1` = every day, `2` = some days, `3` = not at all/former smoker. |
| `EXERANY2` | Any exercise in the past 30 days: `1` = yes, `2` = no. |
| `GENHLTH` | General health: `1` = excellent through `5` = poor. |
| `SMOKE100` (helper only) | Smoked at least 100 cigarettes in life: `1` = yes, `2` = no. |

### Diabetes

The CDC/BRFSS diabetes model expects these 21 features. `Diabetes_012` is the dataset target, not an input.

| Feature | Meaning / encoding |
|---|---|
| `HighBP`, `HighChol`, `CholCheck`, `Smoker`, `Stroke`, `HeartDiseaseorAttack`, `PhysActivity`, `Fruits`, `Veggies`, `HvyAlcoholConsump`, `AnyHealthcare`, `NoDocbcCost`, `DiffWalk` | Binary survey fields: `0` = no, `1` = yes. |
| `BMI` | Body mass index. |
| `GenHlth` | General health: `1` = excellent through `5` = poor. |
| `MentHlth`, `PhysHlth` | Number of days (0–30) of poor mental or physical health in the past 30 days. |
| `Sex` | `0` = female, `1` = male. |
| `Age` | Age band: `1` = 18–24, `2` = 25–29, then increasing age bands through `13` = 80+. |
| `Education` | Education category, `1–6`. |
| `Income` | Income category, `1–8`. |

### Heart

There is no separate Heart-specific ML model in the backend ML modules. The Heart screen uses the cardiovascular feature set above and saves it under the `heart:` prefix. This is a shared input schema, not a separate Heart prediction model.

### Liver

The liver prediction API requires all 10 features below. It does not accept generic `Parameter 1–4` values as substitutes.

| API feature | Meaning / unit |
|---|---|
| `age` | Age in years. |
| `gender` | `"Male"` or `"Female"`. |
| `total_bilirubin` | Total bilirubin, mg/dL. |
| `direct_bilirubin` | Direct bilirubin, mg/dL. |
| `alkaline_phosphotase` | Alkaline phosphatase, IU/L. |
| `alamine_aminotransferase` | Alanine aminotransferase (ALT/SGPT), IU/L. |
| `aspartate_aminotransferase` | Aspartate aminotransferase (AST/SGOT), IU/L. |
| `total_proteins` | Total serum proteins, g/dL. |
| `albumin` | Serum albumin, g/dL. |
| `albumin_and_globulin_ratio` | Albumin-to-globulin ratio. |

The Liver screen now collects these named features. To request its `/evaluate` proxy, save the patient record and send `POST /api/patients/:id/evaluate` with `{"type":"liver"}`. Run the Liver prediction service locally and supply its backend-only API key. These results are screening support, not a diagnosis.
