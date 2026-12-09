import "dotenv/config";
import { z } from "zod";

export const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  MONGO_URI: z.string().min(1),
  MONGO_DB: z.string().default("disease_DB"),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("7d"),
  CORS_ORIGIN: z.string().trim().min(1).optional(),
  DISEASE_ML_API_URL: z.url().default("http://localhost:8001"),
  ML_API_KEY: z.string().default(""),
  SMTP_HOST: z.string().default(""),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_SECURE: z.enum(["true", "false"]).default("false").transform((value) => value === "true"),
  SMTP_USER: z.string().default(""),
  SMTP_PASSWORD: z.string().default(""),
  SMTP_FROM: z.string().default(""),
  FRONTEND_URL: z.url()
    .refine((value) => ["http:", "https:"].includes(new URL(value).protocol))
    .optional(),
}).superRefine((values, context) => {
  if (values.NODE_ENV === "production") {
    if (!values.CORS_ORIGIN) {
      context.addIssue({
        code: "custom",
        path: ["CORS_ORIGIN"],
        message: "CORS_ORIGIN is required in production",
      });
    }
    if (!values.ML_API_KEY.trim()) {
      context.addIssue({
        code: "custom",
        path: ["ML_API_KEY"],
        message: "ML_API_KEY is required in production",
      });
    }
    if (!values.FRONTEND_URL) {
      context.addIssue({
        code: "custom",
        path: ["FRONTEND_URL"],
        message: "FRONTEND_URL is required in production",
      });
    }
  }
}).transform((values) => ({
  ...values,
  FRONTEND_URL: values.FRONTEND_URL ?? "http://localhost:5173",
}));

export const env = envSchema.parse(process.env);

export function diseaseMlApiBaseUrl() {
  const boundUrl = process.env.MLAIM_URL;
  return boundUrl
    ? new URL(boundUrl).toString().replace(/\/$/, "")
    : env.DISEASE_ML_API_URL.replace(/\/$/, "");
}
