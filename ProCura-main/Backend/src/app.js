import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { ZodError } from "zod";
import { diseaseMlApiBaseUrl, env } from "./config/env.js";
import authRoutes from "./routes/auth.js";
import patientRoutes from "./routes/patients.js";
import riskRoutes from "./routes/risk.js";

export const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({
  origin: (env.CORS_ORIGIN ?? "http://localhost:5173").split(",").map((origin) => origin.trim()),
  credentials: true,
}));
app.use(express.json({ limit: "1mb" }));
let mongoConnectionPromise;

async function connectToDatabase() {
  if (mongoose.connection.readyState === 1) return;

  if (!mongoConnectionPromise) {
    mongoConnectionPromise = mongoose.connect(env.MONGO_URI, { dbName: env.MONGO_DB })
      .catch((error) => {
        mongoConnectionPromise = null;
        throw error;
      });
  }

  await mongoConnectionPromise;
}

async function checkModelsHealth() {
  try {
    const response = await fetch(`${diseaseMlApiBaseUrl()}/health`, {
      signal: AbortSignal.timeout(3_000),
    });
    return response.ok ? "ok" : "unreachable";
  } catch {
    return "unreachable";
  }
}

app.get("/api/health", async (_req, res) => {
  const database = mongoose.connection.readyState === 1 ? "connected" : "disconnected";
  const models = await checkModelsHealth();
  res.json({
    status: database === "connected" && models === "ok" ? "ok" : "degraded",
    database,
    models,
    timestamp: new Date().toISOString(),
  });
});

async function ensureDatabaseConnection(_req, res, next) {
  try {
    await connectToDatabase();
    next();
  } catch (error) {
    console.error("MongoDB connection failed:", error);
    res.status(503).json({ error: "Database unavailable" });
  }
}

app.use("/api/auth", ensureDatabaseConnection, authRoutes);
app.use("/api/patients", ensureDatabaseConnection, patientRoutes);
app.use("/api", ensureDatabaseConnection, riskRoutes);

app.use((_req, res) => res.status(404).json({ error: "Route not found" }));

app.use((error, _req, res, _next) => {
  if (error?.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON payload" });
  }
  if (error?.type === "entity.too.large") {
    return res.status(413).json({ error: "Request payload too large" });
  }
  if (error instanceof ZodError) {
    return res.status(400).json({ error: "Invalid request", details: error.issues });
  }
  if (error?.code === 11000) {
    return res.status(409).json({ error: "Duplicate value" });
  }
  console.error(error);
  return res.status(500).json({ error: "Internal server error" });
});
