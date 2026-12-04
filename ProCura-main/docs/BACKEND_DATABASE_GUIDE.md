# ProCura Backend & Database Technical Guide

> **Target Audience:** Developers, Technical Evaluators, Architects, and Interviewers  
> **Scope:** Backend Architecture, Routing, Directory Structure, Database Connectivity, Middleware/Security Pipeline, Asynchronous Programming, and RESTful Design Principles.  
> *(Note: Machine learning inference engine internals and frontend UI implementation are excluded per specification).*

---

## Table of Contents

1. [Executive Architecture Overview](#1-executive-architecture-overview)
2. [Folder & Directory Structure Detailed Breakdown](#2-folder--directory-structure-detailed-breakdown)
3. [Routing Architecture & Endpoint Specifications](#3-routing-architecture--endpoint-specifications)
4. [Database Connection & Data Layer (MongoDB & Mongoose)](#4-database-connection--data-layer-mongodb--mongoose)
   - Connection Architecture & Lifecycle Management
   - Schema Design & Data Modeling (User & Patient)
   - Security at the Database Layer (Bcrypt, Projections)
5. [Understanding Middleware (and Clarification on Malware)](#5-understanding-middleware-and-clarification-on-malware)
   - The Express Middleware Pipeline & Initialization
   - Core Built-in & Custom Middlewares
   - Security Perspective: What is Malware & How Systems Prevent Its Initialization
6. [Core Technical Concepts & Architecture Q&A](#6-core-technical-concepts--architecture-qa)
   - Why Asynchronous Functions (`async` / `await`) in Node.js?
   - Why REST API Architecture?
   - Stateless Authentication: JWT vs. Server-side Sessions
   - Runtime Data Validation with Zod
   - Centralized Error Handling Pipeline
7. [Slide Presentation Summary (Presentation Ready Deck)](#7-slide-presentation-summary-presentation-ready-deck)

---

## 1. Executive Architecture Overview

The ProCura backend is built as a high-performance, modular, and secure **Node.js / Express 5 REST API** that acts as the single source of truth for user authentication, profile management, and clinical patient records. It uses **MongoDB** as its persistent document database through the **Mongoose ODM (Object Data Modeling)** library.

### High-Level System Flow

```
[ Client Request ]
       │
       ▼
[ Security Layer: Helmet, CORS, JSON Limit, Rate Limiter ]
       │
       ▼
[ Routing Engine: Express Router (Auth, Patients, Health, Risk) ]
       │
       ▼
[ Authentication Middleware: JWT Bearer Token Verification ]
       │
       ▼
[ Runtime Schema Validation: Zod Parser ]
       │
       ▼
[ Business Logic & Data Persistence: Mongoose ODM ]
       │
       ▼
[ MongoDB Database: disease_DB (Port 27017) ]
```

---

## 2. Folder & Directory Structure Detailed Breakdown

The backend codebase adheres strictly to the **Separation of Concerns (SoC)** principle, isolating routing, configuration, middleware, and data models:

```text
Backend/
├── .env                          # Local environment variables and secrets (ignored by Git)
├── .env.example                  # Template configuration detailing required keys
├── package.json                  # Dependencies, engine constraints, and run scripts
├── README.md                     # General setup and deployment instructions
├── SYSTEM_ARCHITECTURE.md        # High-level inter-service architecture guide
├── BACKEND_DATABASE_GUIDE.md     # This comprehensive technical guide
├── src/
│   ├── server.js                 # Entrypoint: Database bootstrap, HTTP listener, graceful shutdown
│   ├── app.js                    # Express app instantiation, global middlewares, route mounting
│   ├── config/
│   │   └── env.js                # Environment variable parsing and validation using Zod
│   ├── middleware/
│   │   └── auth.js               # JWT verification and route protection middleware
│   ├── models/
│   │   ├── User.js               # Mongoose schema for user accounts and password hashing
│   │   └── Patient.js            # Mongoose schema for patient demographics, vitals, lab values, and assessments
│   └── routes/
│       ├── auth.js               # Authentication & profile routes (/api/auth)
│       ├── patients.js           # Patient CRUD operations (/api/patients)
│       ├── risk.js               # Evaluation orchestration router (/api/patients/:id/evaluate)
│       └── risk.test.js          # Automated integration tests for risk routing
└── MLAIM/                        # Python inference engine (isolated sub-service)
```

### Purpose of Each Key File

| File Path | Role and Responsibilities |
| :--- | :--- |
| `src/server.js` | **Server Bootstrap & Lifecycle**: Connects to MongoDB, starts the HTTP server on `PORT`, listens for termination signals (`SIGINT`, `SIGTERM`), and gracefully closes database pools before process exit. |
| `src/app.js` | **Application Pipeline**: Assembles the Express application instance, configures security headers (Helmet), applies CORS, sets payload limits, defines rate limits, attaches routes, and houses global error handlers. |
| `src/config/env.js` | **Type-Safe Environment**: Validates all environment variables (e.g., `PORT`, `MONGO_URI`, `JWT_SECRET`) at boot time using Zod. Crashes immediately if required secrets are missing, preventing runtime undefined errors. |
| `src/middleware/auth.js` | **Guard Middleware**: Intercepts requests, extracts the `Authorization: Bearer <token>` header, verifies the JWT signature, decodes user payload (`sub`, `role`), and populates `req.user`. |
| `src/models/User.js` | **User Entity Model**: Enforces email uniqueness, handles Bcrypt password hashing (cost factor 12) via Mongoose methods, and encapsulates profile fields. |
| `src/models/Patient.js` | **Patient Entity Model**: Stores clinical data, dynamic lab values map (`Map<string, mixed>`), and historical evaluation subdocuments. |
| `src/routes/auth.js` | **Authentication Controller**: Implements registration, login, profile retrieval (`GET /me`), and profile updates (`PUT /me`). |
| `src/routes/patients.js` | **Patient Records Controller**: Protected RESTful CRUD endpoints for patient records scoped strictly to the authenticated owner. |
| `src/routes/risk.js` | **Evaluation Orchestrator**: Reads saved patient clinical data, validates feature completeness against schemas, and persists assessment outputs. |

---

## 3. Routing Architecture & Endpoint Specifications

All endpoints communicate using **JSON payloads** and adhere to REST conventions:

### 1. System Health Check
- `GET /api/health`
  - **Access:** Public
  - **Purpose:** Observability and container health checks.
  - **Response Payload:** Returns server status, current timestamp, and database connectivity state (`connected` / `disconnected`).

### 2. Authentication & Profile Routes (`/api/auth`)
- `POST /api/auth/register`
  - **Access:** Public (Rate-limited: 100 requests per 15 min)
  - **Validation:** Zod schema (`email`, `password` 12-128 chars, `name` 2-100 chars, optional `role`).
  - **Logic:** Checks if email exists (returns `409 Conflict` if duplicate), hashes password via Bcrypt, saves user to MongoDB, issues signed JWT token.
- `POST /api/auth/login`
  - **Access:** Public (Rate-limited)
  - **Logic:** Queries user by email with `+passwordHash`, runs `bcrypt.compare()`. Returns signed JWT upon match.
- `GET /api/auth/me`
  - **Access:** Protected (`requireAuth`)
  - **Logic:** Queries user record by `req.user.sub`, excludes `passwordHash`, returns profile information.
- `PUT /api/auth/me`
  - **Access:** Protected (`requireAuth`)
  - **Logic:** Updates demographic profile fields (city, country, date of birth, height, weight, activity level) with validation.

### 3. Patient Record Management (`/api/patients`)
All routes in this router require authentication via `router.use(requireAuth)`. Every query enforces owner isolation: `{ owner: req.user.sub }`.

- `POST /api/patients`
  - **HTTP Status:** `201 Created`
  - **Logic:** Validates vitals and clinical maps, auto-generates UUID `patientId` if not provided, sets `owner: req.user.sub`, saves document in MongoDB.
- `GET /api/patients`
  - **HTTP Status:** `200 OK`
  - **Logic:** Retrieves all patient records belonging to the authenticated user, sorted in descending order of creation (`{ createdAt: -1 }`).
- `GET /api/patients/:id`
  - **HTTP Status:** `200 OK` / `404 Not Found`
  - **Logic:** Verifies MongoDB `ObjectId` validity. Queries `{ _id: id, owner: req.user.sub }` preventing unauthorized access across accounts.
- `PUT /api/patients/:id`
  - **HTTP Status:** `200 OK`
  - **Logic:** Performs partial update (`findOneAndUpdate`) with schema validation rules enabled (`runValidators: true`).
- `DELETE /api/patients/:id`
  - **HTTP Status:** `204 No Content`
  - **Logic:** Removes the patient document owned by the user.

### 4. Risk Evaluation Orchestration
- `POST /api/patients/:id/evaluate`
  - **Access:** Protected (`requireAuth`)
  - **Body:** `{ "type": "cardiovascular" }` or `{ "type": ["cardiovascular", "diabetes", "copd", "liver"] }`
  - **Logic:** Loads the saved patient record from MongoDB, checks required lab features, routes evaluation, and appends the result to the patient's embedded `riskAssessments` array in MongoDB.

---

## 4. Database Connection & Data Layer (MongoDB & Mongoose)

### 4.1 Connection Architecture & Lifecycle

ProCura uses **Mongoose 8** to connect to **MongoDB** (running on port `27017`, default database `disease_DB`). The connection logic is implemented in `src/server.js`:

```javascript
// src/server.js
import mongoose from "mongoose";
import { app } from "./app.js";
import { env } from "./config/env.js";

async function start() {
  // 1. Establish database connection pool
  await mongoose.connect(env.MONGO_URI, { dbName: env.MONGO_DB });
  
  // 2. Start HTTP listener only after database is ready
  const server = app.listen(env.PORT, () => {
    console.log(`ProCura API listening on http://localhost:${env.PORT}`);
  });

  // 3. Graceful Shutdown Handler
  const shutdown = async (signal) => {
    console.log(`${signal} received; shutting down`);
    await mongoose.disconnect();
    server.close(() => process.exit(0));
  };

  process.once("SIGINT", () => shutdown("SIGINT"));
  process.once("SIGTERM", () => shutdown("SIGTERM"));
}

start().catch((error) => {
  console.error("Failed to start API:", error);
  process.exit(1);
});
```

#### Key Architecture Principles Demonstrated Here:
1. **Dependency Order Bootstrap:** The HTTP server (`app.listen`) is intentionally initialized **only after** `await mongoose.connect(...)` succeeds. This eliminates race conditions where incoming HTTP requests arrive before the database connection pool is active.
2. **Graceful Shutdown:** The process captures termination signals (`SIGINT` from keyboard interruption / `SIGTERM` from Docker/Kubernetes/PM2). It invokes `await mongoose.disconnect()` before closing the HTTP server, ensuring all inflight database transactions complete cleanly without connection leakage or data corruption.
3. **Connection State Monitoring:** The `/api/health` endpoint exposes `mongoose.connection.readyState` (`1 = connected`, `0 = disconnected`), enabling automated orchestration monitors to verify database health.

---

### 4.2 Data Modeling: Schemas & Relationships

#### 1. The `User` Model (`src/models/User.js`)
Stores authenticated accounts, roles, and profile settings.

```javascript
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false }, // Hidden by default
    role: { type: String, enum: ["patient", "clinician", "admin"], default: "patient" },
    profile: {
      city: { type: String, trim: true, maxlength: 100, default: "" },
      country: { type: String, trim: true, maxlength: 100, default: "" },
      dateOfBirth: { type: Date },
      gender: { type: String, enum: ["Female", "Male", "female", "male"], default: "Female" },
      heightCm: { type: Number, min: 50, max: 300 },
      weightKg: { type: Number, min: 5, max: 500 },
      activityLevel: { type: String, enum: ["Low", "Moderate", "High"], default: "Moderate" },
      smokingStatus: { type: String, enum: ["No", "Yes"], default: "No" },
      alcoholStatus: { type: String, enum: ["No", "Yes"], default: "No" },
      medicalCondition: { type: String, enum: ["None", "Diabetes", "Heart Disease", "Hypertension", "Other"], default: "None" },
    },
  },
  { timestamps: true }
);
```

**Security Design Highlights:**
- `select: false` on `passwordHash`: Mongoose automatically omits this field from queries unless explicitly requested via `.select("+passwordHash")`. This prevents accidental password leakage in JSON responses.
- `bcryptjs` encapsulation: Methods `setPassword` and `verifyPassword` are bound directly to the schema instance methods, keeping cryptographic operations encapsulated within the model layer.

---

#### 2. The `Patient` Model (`src/models/Patient.js`)
Represents clinical records, vitals, variable lab results, and diagnostic assessments.

```javascript
const patientSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    patientId: { type: String, required: true, trim: true, unique: true },
    demographics: {
      name: { type: String, trim: true, maxlength: 100 },
      dateOfBirth: { type: Date },
      sex: { type: String, enum: ["female", "male", "intersex", "unknown"] },
    },
    vitals: {
      systolicBp: { type: Number, min: 40, max: 300 },
      diastolicBp: { type: Number, min: 20, max: 200 },
      heartRate: { type: Number, min: 20, max: 250 },
      bloodGlucose: { type: Number, min: 20, max: 2000 },
      temperatureC: { type: Number, min: 25, max: 45 },
      bmi: { type: Number, min: 10, max: 100 },
    },
    clinical: {
      diabetes: { type: Boolean, default: false },
      hypertension: { type: Boolean, default: false },
      smokingStatus: { type: String, enum: ["never", "former", "current", "unknown"], default: "unknown" },
      labValues: { type: Map, of: mongoose.Schema.Types.Mixed, default: {} },
    },
    riskAssessments: [
      {
        type: { type: String, enum: ["cardiovascular", "heart", "diabetes", "liver", "copd", "general"], required: true },
        score: { type: Number, required: true, min: 0, max: 1 },
        category: { type: String, enum: ["low", "moderate", "high"], required: true },
        evaluatedAt: { type: Date, default: Date.now },
        modelVersion: { type: String, default: "general-rule-v1" },
        predictionId: { type: String },
        predictionLabel: { type: String },
        decisionThreshold: { type: Number, min: 0, max: 1 },
      },
    ],
  },
  { timestamps: true }
);
```

**Architecture Decisions in the Schema:**
- **Relational Integrity via Object Reference:** `owner: { type: ObjectId, ref: 'User', index: true }` creates a foreign key reference to the owning user document. Indexing this field ensures `O(log N)` search performance when fetching a user's records.
- **Dynamic Schema via `Map`:** Medical disease predictors require drastically different lab values (e.g., `liver:total_bilirubin` vs `diabetes:HighBP` vs `cardiovascular:ap_hi`). Rather than creating hundreds of sparse columns, `labValues: { type: Map, of: mongoose.Schema.Types.Mixed }` stores arbitrary, disease-namespaced key-value pairs while maintaining document structure.
- **Embedded Subdocument Array:** `riskAssessments: [...]` stores chronological risk evaluations directly inside the patient record. Because assessments are read alongside patient data, embedding provides atomic updates and avoids expensive relational joins.

---

## 5. Understanding Middleware (and Clarification on Malware)

### 5.1 What is Middleware and How is it Initialized?

> **Clarification:** The prompt inquires *"what is malware and how its initialized"*. In web backend development, **Middleware** is the foundational concept that developers initialize and configure in Express. We cover both: first, the technical explanation of **Middleware** and its initialization, followed by a security analysis of **Malware** prevention.

#### Definition
In Express.js, **Middleware** is a function that sits in the execution path between an incoming client request and the final controller handler. It has access to the Request object (`req`), Response object (`res`), and the `next` function in the application runtime.

#### The Middleware Lifecycle Signature
```javascript
function myMiddleware(req, res, next) {
  // 1. Inspect or modify req / res
  // 2. Perform validation, logging, or authorization
  // 3. Either call next() to pass control forward, or terminate with res.status().json()
}
```

#### How Middleware is Initialized in ProCura (`src/app.js`)
Middleware is initialized by mounting it onto the Express application using `app.use()` or directly inside route definitions:

```javascript
export const app = express();

// 1. Security header initialization
app.disable("x-powered-by");
app.use(helmet());

// 2. CORS (Cross-Origin Resource Sharing) initialization
app.use(cors({ origin: env.CORS_ORIGIN.split(",").map(o => o.trim()), credentials: true }));

// 3. Body parser initialization
app.use(express.json({ limit: "1mb" }));

// 4. Rate limiting initialization
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: "draft-8" }));

// 5. Route-level middleware initialization (e.g., auth check)
app.use("/api/patients", patientRoutes); // Internally uses router.use(requireAuth)

// 6. 404 Catch-all middleware
app.use((_req, res) => res.status(404).json({ error: "Route not found" }));

// 7. Error-handling middleware initialization (requires 4 arguments: error, req, res, next)
app.use((error, _req, res, _next) => {
  if (error instanceof ZodError) {
    return res.status(400).json({ error: "Invalid request", details: error.issues });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ error: "Duplicate value" });
  }
  console.error(error);
  return res.status(500).json({ error: "Internal server error" });
});
```

#### Detailed Breakdown of Middlewares Used:
1. **`helmet()`**: Initializes 15+ HTTP security headers, mitigating Cross-Site Scripting (XSS), clickjacking (`X-Frame-Options`), and MIME-sniffing.
2. **`cors()`**: Restricts which client origins (e.g., `http://localhost:5173`) are permitted to read API responses, rejecting unauthorized cross-site requests.
3. **`express.json({ limit: "1mb" })`**: Intercepts the raw TCP stream, parses incoming JSON string bodies into native JavaScript objects on `req.body`, and aborts if payload exceeds 1MB (preventing Denial of Service via memory bloat).
4. **`express-rate-limit`**: Implements a sliding time-window memory store. Tracks IP addresses and limits auth attempts to 100 requests per 15 minutes to thwart credential-stuffing attacks.
5. **`requireAuth` (`src/middleware/auth.js`)**: Custom route-level middleware:
   ```javascript
   export function requireAuth(req, res, next) {
     const header = req.headers.authorization;
     if (!header?.startsWith("Bearer ")) {
       return res.status(401).json({ error: "Authentication required" });
     }
     try {
       const token = header.slice(7);
       req.user = jwt.verify(token, env.JWT_SECRET); // Decodes sub & role
       return next(); // Continues to route handler
     } catch {
       return res.status(401).json({ error: "Invalid or expired token" });
     }
   }
   ```
6. **Error-handling Middleware**: Express identifies error handlers by their **4-parameter signature** `(error, req, res, next)`. When any upstream route calls `next(error)` or throws an exception, Express skips all normal route handlers and directs execution straight into this error pipeline.

---

### 5.2 Security Perspective: What is Malware and How is Backend Protected?

If the term **"Malware"** was intended literally in a technical or security examination:

#### What is Malware in the Context of a Backend Server?
**Malware** (Malicious Software) in backend web engineering refers to unauthorized malicious code designed to compromise, exfiltrate data from, or execute arbitrary operations on the server or database. Common backend threats include:
- **Web Shells / Remote Code Execution (RCE):** Scripts allowing attackers to execute host shell commands.
- **NoSQL Injection Payloads:** Crafting malicious JSON queries (e.g. `{"email": {"$gt": ""}}`) to bypass authentication or dump database collections.
- **Supply Chain Attacks:** Malicious third-party npm packages (e.g. containing cryptominers or keyloggers) initialized during build or runtime.
- **Denial of Service (DoS) Payloads:** Abnormally large bodies or recursive structures intended to crash the single-threaded Node.js event loop.

#### How Malware / Malicious Code is Initialized:
Malware typically gains execution on a backend through:
1. **Unsanitized Input Evaluation:** Calling `eval()`, `new Function()`, or `child_process.exec()` with untrusted user input.
2. **Unchecked File Uploads:** Allowing clients to upload executable files (e.g. `.js`, `.sh`, `.exe`) into web-accessible directories.
3. **Unvalidated Deserialization:** Ingesting untrusted binary or object streams.
4. **Dependency Lifecycle Hooks:** Compromised npm packages executing scripts during `npm install` (`preinstall` / `postinstall`).

#### How ProCura Systematically Defends Against Backend Malware & Injections:
- **Strict Zod Runtime Parsing:** Every inbound parameter is validated against strict types (e.g. numbers cannot be objects, preventing Mongo operator injection attacks like `$gt` or `$where`).
- **No `eval()` or Dynamic Command Execution:** No user input is ever passed to system shells or dynamic interpreters.
- **Strict Payload Limits:** `express.json({ limit: "1mb" })` terminates requests exceeding 1MB before parsing, preventing buffer overflow or memory exhaustion payloads.
- **Obfuscation Removal (`app.disable("x-powered-by")`):** Strips server branding headers so attackers cannot easily fingerprint the underlying software versions.
- **Non-root Container Isolation:** Recommended deployment runs Node.js inside unprivileged containers, preventing host compromise even if a process is breached.

---

## 6. Core Technical Concepts & Architecture Q&A

### Q1: Why do we use `async` / `await` functions in backend development?

#### Answer:
Node.js operates on a **Single-Threaded Event Loop** model. This architectural choice enables Node.js to handle tens of thousands of concurrent connections with minimal memory overhead, provided the thread is **never blocked**.

1. **The Problem with Synchronous Execution:**
   If database queries or network requests were synchronous (blocking):
   ```javascript
   // HYPOTHETICAL SYNCHRONOUS CODE (BLOCKING)
   const user = User.findOneSync({ email }); // Takes 50ms
   // DURING THESE 50ms, THE ENTIRE SERVER STOPS.
   // No other user can log in, load pages, or receive API responses.
   ```
2. **The Asynchronous Non-Blocking Solution:**
   When using asynchronous functions:
   ```javascript
   // ASYNCHRONOUS CODE (NON-BLOCKING)
   router.post("/login", async (req, res, next) => {
     try {
       const user = await User.findOne({ email: data.email });
       // While MongoDB searches for the document, the Node.js event loop
       // is immediately freed to serve hundreds of other client requests!
       // When MongoDB finishes, an event is placed on the queue,
       // and execution resumes here seamlessly.
     } catch (err) {
       next(err);
     }
   });
   ```
3. **Why `async`/`await` over Callbacks and Promises?**
   - **Avoids "Callback Hell":** Eliminates deeply nested indentation and complex closure scoping.
   - **Clean Error Handling:** Allows standard `try / catch` blocks to catch both synchronous errors and rejected asynchronous Promises uniformly.
   - **Maintainability:** Reads sequentially from top to bottom like synchronous code while preserving all non-blocking I/O benefits.

---

### Q2: Why do we use a REST API instead of traditional monolithic templates or RPC?

#### Answer:
**REST (Representational State Transfer)** is an architectural style for networked systems. ProCura adopts REST for several reasons:

1. **Client-Server Decoupling:**
   The backend serves purely as a data and business-logic engine delivering JSON. It has zero knowledge of the presentation layer. The same REST endpoints can power a React web app, a mobile Flutter app, an automated third-party hospital integration, or CLI tools without changing a single line of backend code.
2. **Statelessness:**
   In REST, every client request must contain all the information necessary to understand and process the request (such as the `Authorization: Bearer <token>` header). The server stores no session memory of previous requests. This allows the backend to scale horizontally across multiple container instances behind a load balancer without needing shared session stores.
3. **Standard HTTP Verbs & Semantics:**
   REST leverages existing HTTP protocol standards rather than inventing custom action verbs:
   - `GET` : Safe, idempotent retrieval (e.g. `GET /api/patients`)
   - `POST`: Non-idempotent resource creation (e.g. `POST /api/patients`)
   - `PUT` : Complete replacement or idempotent update (e.g. `PUT /api/patients/:id`)
   - `DELETE`: Resource removal (e.g. `DELETE /api/patients/:id`)
4. **Predictable Status Codes:**
   Clients receive standard, standardized HTTP responses:
   - `200 OK` / `201 Created` / `204 No Content` for success.
   - `400 Bad Request` (Zod validation failure).
   - `401 Unauthorized` (missing/invalid JWT).
   - `404 Not Found` (resource does not exist).
   - `409 Conflict` (duplicate email registered).
   - `422 Unprocessable Entity` (incomplete medical features).
   - `500 Internal Server Error` (unexpected crash).

---

### Q3: Why JSON Web Tokens (JWT) instead of Server-Side Sessions?

#### Answer:
- **Session-Based Auth:** Requires the server to store a session ID in memory (e.g. Redis or database). In distributed systems, sticky sessions or synchronized caches are required.
- **JWT-Based Auth:** The token is cryptographically signed using `HMAC-SHA256` with a private secret (`JWT_SECRET`). The user payload (`sub`, `role`) is encoded inside the token itself. The server only needs to mathematically verify the signature. No database lookup is required just to authenticate a request, dramatically decreasing database load and enabling effortless horizontal scaling.

---

### Q4: Why use Zod for schema validation if Mongoose already validates schemas?

#### Answer:
- **Boundary Defense:** Zod validates incoming data at the **HTTP layer** before execution enters routes or touches database queries. Mongoose validates data only when saving to the database.
- **Defense in Depth:** Zod catches malformed payloads, invalid types, and unexpected parameters upfront, returning human-friendly `400 Bad Request` messages and saving unnecessary database roundtrips.
- **Type Coercion & Trimming:** Zod safely sanitizes strings (`.trim()`, `.toLowerCase()`) and converts dates (`z.coerce.date()`) before business logic processes them.

---

## 7. Slide Presentation Summary (Presentation Ready Deck)

This section provides a ready-to-present, slide-by-slide outline for technical presentations, code walkthroughs, or architectural reviews:

---

### Slide 1: ProCura Backend Architecture Overview
- **Title:** ProCura Backend & Database Systems Architecture
- **Subtitle:** Scalable, Secure, and Stateless Clinical Data Platform
- **Key Points:**
  - Modern Node.js (ES Modules) & Express 5 API
  - MongoDB persistent document storage managed via Mongoose 8
  - Decoupled RESTful architecture serving client applications via JSON
  - High-standard security: Bcrypt (factor 12), JWT Bearer auth, Helmet headers, rate limiting

---

### Slide 2: Folder Structure & Separation of Concerns
- **Title:** Directory Organization & Modularity
- **Key Points:**
  - `src/server.js`: Process lifecycle, DB bootstrap, graceful termination
  - `src/app.js`: Express configuration, middleware pipeline, error management
  - `src/config/`: Runtime environment validation with Zod
  - `src/middleware/`: Reusable guards (JWT authentication)
  - `src/models/`: Strongly typed Mongoose data schemas
  - `src/routes/`: Route controllers (`auth`, `patients`, `risk`)

---

### Slide 3: Database Connection & Lifecycle Management
- **Title:** MongoDB Connectivity with Mongoose
- **Key Points:**
  - **Connection Bootstrap:** Server listens on port `5000` only after MongoDB connection is confirmed.
  - **Observability:** `/api/health` continuously reports real-time `mongoose.connection.readyState`.
  - **Graceful Termination:** Listens to `SIGINT`/`SIGTERM` to close database pools before process exit, preventing data corruption.

---

### Slide 4: Data Layer Design (User & Patient Models)
- **Title:** Schema Architecture & Clinical Data Modeling
- **Key Points:**
  - **User Schema:** Secure Bcrypt password hashing, hidden password projection (`select: false`), granular user profiles.
  - **Patient Schema:** Direct foreign-key reference (`owner: ObjectId`), indexed for fast lookup.
  - **Dynamic Lab Map:** `clinical.labValues` uses a MongoDB `Map` for disease-namespaced features (`cardio:ap_hi`, `liver:total_bilirubin`).
  - **Embedded History:** `riskAssessments` array provides atomic chronological logging without cross-table joins.

---

### Slide 5: The Middleware Pipeline Explained
- **Title:** Express Middleware Architecture
- **Key Points:**
  - **What it is:** Functions that inspect, process, or filter requests before reaching route handlers.
  - **Execution Order:**
    1. Security Headers (`helmet`)
    2. Cross-Origin Control (`cors`)
    3. Payload Parsing (`express.json` with 1MB cap)
    4. Rate Limiting (`express-rate-limit` on auth)
    5. Route Guard (`requireAuth` verifying Bearer JWT)
    6. Centralized Error Handler (Zod & Mongo errors)

---

### Slide 6: Backend Security & Malware Prevention
- **Title:** Hardening the Backend Against Attacks
- **Key Points:**
  - Clarified Middleware vs. Malware concepts.
  - **Threats:** Injection, payload bloat, unauthorized access, denial-of-service.
  - **Mitigations:**
    - Zod runtime validation stops NoSQL parameter injection.
    - Rate-limiting stops automated brute-force attacks.
    - Zero `eval()` or dynamic shell execution prevents RCE/web shells.
    - Scoped queries (`{ owner: req.user.sub }`) enforce multi-tenant isolation.

---

### Slide 7: Technical Deep Dive: Why Async/Await & REST?
- **Title:** Architectural Design Justifications
- **Key Points:**
  - **Async/Await:** Leverages the single-threaded Node.js event loop for non-blocking I/O; keeps the server responsive during database operations.
  - **REST API:** Completely decouples presentation from data; delivers statelessness, horizontal scalability, and standard HTTP semantics.
  - **JWT:** Eliminates server-side session overhead, enabling seamless scaling across instances.
