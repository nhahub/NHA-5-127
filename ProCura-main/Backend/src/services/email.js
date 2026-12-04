import nodemailer from "nodemailer";
import { env } from "../config/env.js";

export function isPasswordResetEmailConfigured() {
  const hasSmtpCredentials = Boolean(env.SMTP_USER || env.SMTP_PASSWORD);
  return Boolean(
    env.SMTP_HOST &&
    env.SMTP_FROM &&
    (!hasSmtpCredentials || (env.SMTP_USER && env.SMTP_PASSWORD)),
  );
}

export async function sendPasswordResetEmail(email, token) {
  if (!isPasswordResetEmailConfigured()) {
    throw new Error("Password reset email is not configured on the server.");
  }

  const resetUrl = new URL("/reset-password", env.FRONTEND_URL);
  resetUrl.hash = new URLSearchParams({ token }).toString();
  const auth = env.SMTP_USER && env.SMTP_PASSWORD
    ? { user: env.SMTP_USER, pass: env.SMTP_PASSWORD }
    : undefined;
  const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    ...(auth ? { auth } : {}),
  });

  await transporter.sendMail({
    from: env.SMTP_FROM,
    to: email,
    subject: "Reset your ProCura password",
    text: [
      "We received a request to reset the password for your ProCura account.",
      "",
      `Use this one-time link within 15 minutes: ${resetUrl}`,
      "",
      "If you did not request this, you can ignore this email.",
    ].join("\n"),
  });
}
