import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    passwordResetTokenHash: { type: String, select: false, index: true },
    passwordResetExpiresAt: { type: Date, select: false },
    role: { type: String, enum: ["patient", "clinician", "admin"], default: "patient" },
    profile: {
      city: { type: String, trim: true, maxlength: 100, default: "" },
      country: { type: String, trim: true, maxlength: 100, default: "" },
      image: { type: String, maxlength: 700_000 },
      dateOfBirth: { type: Date },
      gender: { type: String, enum: ["Female", "Male", "female", "male"], default: "Female" },
      heightCm: { type: Number, min: 120, max: 220 },
      weightKg: { type: Number, min: 40, max: 180 },
      activityLevel: { type: String, enum: ["Low", "Moderate", "High"], default: "Moderate" },
      smokingStatus: { type: String, enum: ["No", "Yes"], default: "No" },
      alcoholStatus: { type: String, enum: ["No", "Yes"], default: "No" },
      medicalCondition: { type: String, enum: ["None", "Diabetes", "Heart Disease", "Hypertension", "Other"], default: "None" },
    },
  },
  { timestamps: true },
);

userSchema.methods.setPassword = async function setPassword(password) {
  this.passwordHash = await this.constructor.hashPassword(password);
};

userSchema.methods.verifyPassword = function verifyPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};

userSchema.statics.hashPassword = function hashPassword(password) {
  return bcrypt.hash(password, 12);
};

export default mongoose.model("User", userSchema);
