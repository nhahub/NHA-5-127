import assert from "node:assert/strict";
import { test } from "node:test";
import {
  forgotPasswordSchema,
  hashPasswordResetToken,
  profileUpdateSchema,
  registrationSchema,
  resetPasswordSchema,
} from "./auth.js";
import User from "../models/User.js";

test("registration accepts and normalizes signup profile fields", () => {
  const result = registrationSchema.safeParse({
    name: "Test User",
    email: "TEST@example.com",
    password: "a-very-secure-password",
    profile: {
      dateOfBirth: "2000-01-02",
      gender: "Female",
    },
  });

  assert.equal(result.success, true);
  assert.equal(result.data.email, "test@example.com");
  assert.equal(result.data.profile.dateOfBirth.toISOString(), "2000-01-02T00:00:00.000Z");
  assert.equal(result.data.profile.gender, "Female");
});

test("registration rejects invalid profile gender values", () => {
  const result = registrationSchema.safeParse({
    name: "Test User",
    email: "test@example.com",
    password: "a-very-secure-password",
    profile: { gender: "unknown" },
  });

  assert.equal(result.success, false);
});

test("registration ignores a caller-supplied privileged role", () => {
  const result = registrationSchema.safeParse({
    name: "Test User",
    email: "test@example.com",
    password: "a-very-secure-password",
    role: "admin",
  });

  assert.equal(result.success, true);
  assert.equal(result.data.role, undefined);
});

test("forgot password normalizes email and reset schema validates token and password", () => {
  const token = "a".repeat(64);
  const forgot = forgotPasswordSchema.safeParse({ email: "  User@Example.com " });
  const reset = resetPasswordSchema.safeParse({ token, password: "a-secure-password" });

  assert.equal(forgot.success, true);
  assert.equal(forgot.data.email, "user@example.com");
  assert.equal(reset.success, true);
  assert.equal(hashPasswordResetToken(token).length, 64);
  assert.notEqual(hashPasswordResetToken(token), token);
});

test("reset password rejects malformed tokens and short passwords", () => {
  assert.equal(
    resetPasswordSchema.safeParse({ token: "not-a-token", password: "a-secure-password" }).success,
    false,
  );
  assert.equal(
    resetPasswordSchema.safeParse({ token: "a".repeat(64), password: "short" }).success,
    false,
  );
});

test("user password helpers use the same hashing method for reset flows", async () => {
  const user = new User({
    name: "Test User",
    email: "test@example.com",
    passwordHash: "",
  });
  const password = "a-secure-password";

  await user.setPassword(password);

  assert.equal(await user.verifyPassword(password), true);
  assert.equal(await user.verifyPassword("another-password"), false);
});

test("profile updates accept a bounded JPEG data URL", () => {
  const result = profileUpdateSchema.safeParse({
    profile: { image: "data:image/jpeg;base64,/9j/2Q==" },
  });

  assert.equal(result.success, true);
});

test("profile updates reject unsupported or oversized profile images", () => {
  const unsupported = profileUpdateSchema.safeParse({
    profile: { image: "data:image/svg+xml;base64,PHN2Zy8+" },
  });
  const oversizedImage = `data:image/jpeg;base64,${Buffer.alloc(512 * 1024 + 1).toString("base64")}`;
  const oversized = profileUpdateSchema.safeParse({
    profile: { image: oversizedImage },
  });

  assert.equal(unsupported.success, false);
  assert.equal(oversized.success, false);
});
