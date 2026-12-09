import { Router } from "express";
import { createHash, randomBytes } from "node:crypto";
import rateLimit from "express-rate-limit";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../config/env.js";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";
import { isPasswordResetEmailConfigured, sendPasswordResetEmail } from "../services/email.js";

const router = Router();
const credentialsSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  password: z.string().min(8).max(128),
});
const adultDateOfBirthSchema = z.coerce.date().refine((dateOfBirth) => {
  const today = new Date();
  let age = today.getUTCFullYear() - dateOfBirth.getUTCFullYear();
  if (
    today.getUTCMonth() < dateOfBirth.getUTCMonth() ||
    (today.getUTCMonth() === dateOfBirth.getUTCMonth() &&
      today.getUTCDate() < dateOfBirth.getUTCDate())
  ) {
    age -= 1;
  }
  return age >= 18 && age <= 120;
}, "You must be between 18 and 120 years old.");
const profileGenderSchema = z
  .enum(["Female", "Male", "female", "male"])
  .transform((value) => `${value[0].toUpperCase()}${value.slice(1).toLowerCase()}`);

export const registrationSchema = credentialsSchema.extend({
  name: z.string().trim().min(2).max(100),
  password: z.string().min(8).max(128),
  profile: z.object({
    dateOfBirth: adultDateOfBirthSchema,
    gender: profileGenderSchema,
  }),
});

const profileImagePrefix = "data:image/jpeg;base64,";
const profileImageSchema = z.string()
  .max(700_000)
  .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/, "Profile image must be a JPEG data URL")
  .refine((value) => {
    const imageData = value.slice(profileImagePrefix.length);
    return imageData.length % 4 === 0 && Buffer.byteLength(imageData, "base64") <= 512 * 1024;
  }, "Profile image must be no larger than 512 KB");

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().transform((value) => value.toLowerCase()).optional(),
  profile: z.object({
    city: z.string().trim().max(100).optional(),
    country: z.string().trim().max(100).optional(),
    dateOfBirth: adultDateOfBirthSchema.optional(),
    gender: profileGenderSchema.optional(),
    heightCm: z.coerce.number().min(120).max(220).optional(),
    weightKg: z.coerce.number().min(40).max(180).optional(),
    activityLevel: z.enum(["Low", "Moderate", "High"]).optional(),
    smokingStatus: z.enum(["No", "Yes"]).optional(),
    alcoholStatus: z.enum(["No", "Yes"]).optional(),
    medicalCondition: z.enum(["None", "Diabetes", "Heart Disease", "Hypertension", "Other"]).optional(),
    image: profileImageSchema.optional(),
  }).optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
});
export const resetPasswordSchema = z.object({
  token: z.string().regex(/^[a-f0-9]{64}$/),
  password: z.string().min(8).max(128),
});
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(8).max(128),
  password: z.string().min(8).max(128),
});

const registrationLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
const passwordResetRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many password reset requests. Please try again later." },
});
const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "Too many password reset attempts. Please try again later." },
});
const passwordResetResponse = {
  message: "Password reset instructions have been sent.",
};
const passwordResetLifetimeMs = 15 * 60 * 1000;

export function hashPasswordResetToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export async function findUserWithMatchingPassword(users, password) {
  for (const user of users) {
    if (await user.verifyPassword(password)) return user;
  }
  return null;
}

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

router.post("/register", registrationLimiter, async (req, res, next) => {
  try {
    const data = registrationSchema.parse(req.body);
    if (await User.exists({ email: data.email })) {
      return res.status(409).json({ error: "Email is already registered" });
    }
    const user = new User({
      name: data.name,
      email: data.email,
      role: "patient",
      profile: data.profile,
    });
    await user.setPassword(data.password);
    await user.save();
    return res.status(201).json({
      token: signToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", loginLimiter, async (req, res, next) => {
  try {
    const data = credentialsSchema.omit({ name: true }).parse(req.body);
    const users = await User.find({ email: data.email }).select("+passwordHash");
    const user = await findUserWithMatchingPassword(users, data.password);
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }
    return res.json({
      token: signToken(user),
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    return next(error);
  }
});

router.post("/forgot-password", passwordResetRequestLimiter, async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body);
    if (!isPasswordResetEmailConfigured()) {
      return res.status(503).json({ error: "Password reset email is not configured on the server." });
    }

    const user = await User.findOne({ email });
    if (!user) return res.status(202).json(passwordResetResponse);

    const token = randomBytes(32).toString("hex");
    user.passwordResetTokenHash = hashPasswordResetToken(token);
    user.passwordResetExpiresAt = new Date(Date.now() + passwordResetLifetimeMs);
    await user.save();

    try {
      await sendPasswordResetEmail(user.email, token);
    } catch (error) {
      user.passwordResetTokenHash = undefined;
      user.passwordResetExpiresAt = undefined;
      await user.save();
      console.error("Password reset email delivery failed:", error?.code ?? "unknown");
      return res.status(503).json({ error: "Unable to send password reset email. Please try again later." });
    }

    return res.status(202).json(passwordResetResponse);
  } catch (error) {
    return next(error);
  }
});

router.post("/reset-password", passwordResetLimiter, async (req, res, next) => {
  try {
    const { token, password } = resetPasswordSchema.parse(req.body);
    const result = await User.updateOne(
      {
        passwordResetTokenHash: hashPasswordResetToken(token),
        passwordResetExpiresAt: { $gt: new Date() },
      },
      {
        $set: { passwordHash: await User.hashPassword(password) },
        $unset: {
          passwordResetTokenHash: 1,
          passwordResetExpiresAt: 1,
        },
      },
    );
    if (result.modifiedCount !== 1) {
      return res.status(400).json({ error: "Password reset link is invalid or expired." });
    }

    return res.json({ message: "Password has been reset. You can now sign in." });
  } catch (error) {
    return next(error);
  }
});

router.put("/password", requireAuth, async (req, res, next) => {
  try {
    const { currentPassword, password } = changePasswordSchema.parse(req.body);
    const user = await User.findById(req.user.sub).select("+passwordHash");
    if (!user || !(await user.verifyPassword(currentPassword))) {
      return res.status(401).json({ error: "Current password is incorrect" });
    }
    await user.setPassword(password);
    user.passwordResetTokenHash = undefined;
    user.passwordResetExpiresAt = undefined;
    await user.save();
    return res.json({ message: "Password has been changed." });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.sub).select("-passwordHash");
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
});

router.put("/me", requireAuth, async (req, res, next) => {
  try {
    const data = profileUpdateSchema.parse(req.body);
    if (data.email) {
      const existing = await User.findOne({ email: data.email, _id: { $ne: req.user.sub } });
      if (existing) return res.status(409).json({ error: "Email is already registered" });
    }
    const updates = {
      ...Object.fromEntries(
        Object.entries(data)
          .filter(([key]) => key !== "profile"),
      ),
      ...Object.fromEntries(
        Object.entries(data.profile ?? {})
          .map(([key, value]) => [`profile.${key}`, value]),
      ),
    };
    const user = await User.findByIdAndUpdate(
      req.user.sub,
      { $set: updates },
      { new: true, runValidators: true, context: "query" },
    ).select("-passwordHash");
    if (!user) return res.status(404).json({ error: "User not found" });
    return res.json({ user });
  } catch (error) {
    return next(error);
  }
});

export default router;
