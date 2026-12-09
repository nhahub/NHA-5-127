import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";
import authRoutes, {
  forgotPasswordSchema,
  findUserWithMatchingPassword,
  hashPasswordResetToken,
  profileUpdateSchema,
  registrationSchema,
  resetPasswordSchema,
} from "./auth.js";
import { env } from "../config/env.js";
import User from "../models/User.js";

function dateOfBirthAtAge(age, daysAfterBirthday = 0) {
  const today = new Date();
  const year = today.getUTCFullYear() - age;
  const month = today.getUTCMonth();
  const lastDayOfMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const day = Math.min(today.getUTCDate(), lastDayOfMonth);
  return new Date(Date.UTC(year, month, day + daysAfterBirthday));
}

test("registration accepts and normalizes signup profile fields", () => {
  const result = registrationSchema.safeParse({
    name: "Test User",
    email: " TEST@example.com ",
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

test("registration requires an adult date of birth", () => {
  const underage = registrationSchema.safeParse({
    name: "Test User",
    email: "underage@example.com",
    password: "a-very-secure-password",
    profile: {
      dateOfBirth: new Date(),
      gender: "Female",
    },
  });
  const missingDateOfBirth = registrationSchema.safeParse({
    name: "Test User",
    email: "missing-dob@example.com",
    password: "a-very-secure-password",
    profile: { gender: "Female" },
  });

  assert.equal(underage.success, false);
  assert.equal(missingDateOfBirth.success, false);
  assert.ok(underage.error.issues.some((issue) => issue.message.includes("18")));
});

test("registration accepts a user on their eighteenth birthday and rejects the day after", () => {
  const registration = (dateOfBirth) => registrationSchema.safeParse({
    name: "Test User",
    email: "boundary@example.com",
    password: "a-very-secure-password",
    profile: { dateOfBirth, gender: "Female" },
  });

  assert.equal(registration(dateOfBirthAtAge(18)).success, true);
  assert.equal(registration(dateOfBirthAtAge(18, 1)).success, false);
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

test("registration accepts an 8-character password and rejects shorter passwords", () => {
  const registration = (password) => registrationSchema.safeParse({
    name: "Test User",
    email: "test@example.com",
    password,
    profile: { dateOfBirth: "2000-01-02", gender: "Female" },
  });

  assert.equal(registration("12345678").success, true);
  assert.equal(registration("1234567").success, false);
});

test("registration ignores a caller-supplied privileged role", () => {
  const result = registrationSchema.safeParse({
    name: "Test User",
    email: "test@example.com",
    password: "a-very-secure-password",
    profile: {
      dateOfBirth: "2000-01-02",
      gender: "Female",
    },
    role: "admin",
  });

  assert.equal(result.success, true);
  assert.equal(result.data.role, undefined);
});

test("forgot password normalizes email and reset schema validates token and password", () => {
  const token = "a".repeat(64);
  const forgot = forgotPasswordSchema.safeParse({ email: "  User@Example.com " });
  const reset = resetPasswordSchema.safeParse({ token, password: "a-secure-password" });
  const eightCharacterReset = resetPasswordSchema.safeParse({ token, password: "12345678" });
  const shortReset = resetPasswordSchema.safeParse({ token, password: "1234567" });

  assert.equal(forgot.success, true);
  assert.equal(forgot.data.email, "user@example.com");
  assert.equal(reset.success, true);
  assert.equal(eightCharacterReset.success, true);
  assert.equal(shortReset.success, false);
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

test("login finds the matching password when duplicate email records exist", async () => {
  const firstUser = new User({ name: "First User", email: "test@example.com" });
  const secondUser = new User({ name: "Second User", email: "test@example.com" });
  await firstUser.setPassword("first-secure-password");
  await secondUser.setPassword("second-secure-password");

  assert.equal(
    await findUserWithMatchingPassword([firstUser, secondUser], "second-secure-password"),
    secondUser,
  );
  assert.equal(
    await findUserWithMatchingPassword([firstUser, secondUser], "wrong-secure-password"),
    null,
  );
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

test("profile updates reject underage birth dates but accept adult dates", () => {
  const underage = profileUpdateSchema.safeParse({
    profile: { dateOfBirth: dateOfBirthAtAge(18, 1) },
  });
  const adult = profileUpdateSchema.safeParse({
    profile: { dateOfBirth: dateOfBirthAtAge(18) },
  });

  assert.equal(underage.success, false);
  assert.equal(adult.success, true);
  assert.ok(underage.error.issues.some((issue) => issue.message.includes("18")));
});

test("registration and profile updates normalize lowercase and capitalized gender values", () => {
  const registered = registrationSchema.safeParse({
    name: "Test User",
    email: "gender@example.com",
    password: "a-very-secure-password",
    profile: {
      dateOfBirth: "2000-01-02",
      gender: "male",
    },
  });
  const updated = profileUpdateSchema.safeParse({
    profile: { gender: "female" },
  });

  assert.equal(registered.success, true);
  assert.equal(registered.data.profile.gender, "Male");
  assert.equal(updated.success, true);
  assert.equal(updated.data.profile.gender, "Female");
});

test("forgot-password returns 503 configuration error when SMTP is not configured", async () => {
  const previousHost = env.SMTP_HOST;
  const previousFrom = env.SMTP_FROM;
  env.SMTP_HOST = "";
  env.SMTP_FROM = "";

  const testApp = express();
  testApp.use(express.json());
  testApp.use("/api/auth", authRoutes);

  const server = testApp.listen(0);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/auth/forgot-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "user@example.com" }),
    });
    assert.equal(res.status, 503);
    assert.deepEqual(await res.json(), {
      error: "Password reset email is not configured on the server.",
    });
  } finally {
    env.SMTP_HOST = previousHost;
    env.SMTP_FROM = previousFrom;
    await new Promise((resolve) => server.close(resolve));
  }
});
