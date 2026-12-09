import assert from "node:assert/strict";
import { test } from "node:test";
import { envSchema } from "./env.js";

test("production environment requires CORS_ORIGIN, ML_API_KEY, and FRONTEND_URL", () => {
  const result = envSchema.safeParse({
    NODE_ENV: "production",
    MONGO_URI: "mongodb://localhost/test",
    JWT_SECRET: "a-secure-test-secret-that-is-at-least-32-characters",
  });

  assert.equal(result.success, false);
  const paths = result.error.issues.map((issue) => issue.path[0]);
  assert.ok(paths.includes("CORS_ORIGIN"));
  assert.ok(paths.includes("ML_API_KEY"));
  assert.ok(paths.includes("FRONTEND_URL"));
});

test("development environment keeps its localhost fallbacks", () => {
  const result = envSchema.safeParse({
    NODE_ENV: "development",
    MONGO_URI: "mongodb://localhost/test",
    JWT_SECRET: "a-secure-test-secret-that-is-at-least-32-characters",
  });

  assert.equal(result.success, true);
  assert.equal(result.data.CORS_ORIGIN, undefined);
  assert.equal(result.data.FRONTEND_URL, "http://localhost:5173");
});
