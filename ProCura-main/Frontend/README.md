# ProCura Frontend

This folder contains the ProCura React website. It is built with Vite and React and communicates with the backend through the `/api` path.

## Run locally

Requirements:

- Node.js
- npm

```powershell
cd Frontend
npm install
npm run dev
```

Available commands:

```powershell
npm run dev      # Start the development server
npm run build    # Create the production build
npm run preview  # Preview the production build
npm run lint     # Check the source with oxlint
```

The development server proxies `/api` to the backend host in `vite.config.js`. The Vercel deployment forwards `/api` to the same backend through `vercel.json`.

## Main pages

- **Landing page:** Introduces ProCura and links to account registration and sign-in.
- **Dashboard:** Shows saved vital signs and health-risk predictions. It includes a general overview and cardiovascular, COPD, diabetes, heart, and liver sections.
- **Patient information:** Collects general health details and disease-specific inputs. Saving creates or updates the saved patient record and requests an evaluation.
- **Patient history:** Displays the saved patient profile and the available prediction history.
- **Profile:** Shows account details, lifestyle information, and a profile image. The profile editor lets the user update them.
- **Settings:** Changes English or Arabic language, light or dark theme, and measurement units.

Dashboard, patient information, patient history, profile, and settings require sign-in.

## Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Landing page |
| `/sign-in` | Sign in |
| `/sign-up` | Create an account |
| `/forgot-password` | Request a password-reset email |
| `/reset-password` | Set a new password |
| `/dashboard` | General health dashboard |
| `/dashboard/:disease` | Disease dashboard |
| `/patient-info/:disease` | Health information form |
| `/patient-history` | Saved health profile and predictions |
| `/settings` | Language, theme, and unit preferences |
| `/profile` | View the profile |
| `/profile/edit` | Edit the profile |

The supported disease routes are `cardiovascular`, `chronic-obstructive-pulmonary`, `diabetes`, `heart`, and `liver`.

## Project layout

```text
Frontend/
├── src/
│   ├── App.jsx       # Application routes
│   ├── components/   # Shared layouts and UI components
│   ├── context/      # Language, theme, and unit settings
│   ├── i18n/         # English and Arabic translations
│   ├── lib/          # API request helper
│   ├── pages/        # Website pages
│   └── utils/        # Shared utilities
├── package.json
├── vite.config.js
└── vercel.json
```
