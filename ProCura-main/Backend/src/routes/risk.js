import { Router } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import Patient from "../models/Patient.js";
import User from "../models/User.js";
import { saveDiseasePrediction } from "../models/DiseasePrediction.js";
import { requireAuth } from "../middleware/auth.js";
import { env } from "../config/env.js";

const router = Router();
router.use(requireAuth);

const diseaseTypeSchema = z.enum(["cardiovascular", "heart", "diabetes", "liver", "copd", "general"]);
export const evaluationSchema = z.object({
  type: z.union([
    diseaseTypeSchema,
    z.array(diseaseTypeSchema)
      .min(1)
      .max(6)
      .refine((types) => new Set(types).size === types.length, "Disease types must be unique"),
  ]),
});
const liverPredictionSchema = z.object({
  prediction_id: z.string(),
  probability: z.number().min(0).max(1),
  prediction_label: z.string(),
  risk_category: z.enum(["Low", "Moderate", "High"]),
  decision_threshold: z.number().min(0).max(1),
  model_version: z.string(),
  disclaimer: z.string(),
});
const diseaseModelPredictionSchema = z.object({
  score: z.number().min(0).max(1),
  category: z.enum(["low", "moderate", "high"]),
  model_version: z.string(),
  prediction: z.record(z.string(), z.unknown()),
  disclaimer: z.string(),
});
const DISEASE_MODEL_FEATURES = {
  cardiovascular: [
    "age", "gender", "height", "weight", "ap_hi", "ap_lo", "cholesterol",
    "gluc", "smoke", "alco", "active",
  ],
  heart: [
    "age", "gender", "height", "weight", "ap_hi", "ap_lo", "cholesterol",
    "gluc", "smoke", "alco", "active",
  ],
  diabetes: [
    "HighBP", "HighChol", "CholCheck", "BMI", "Smoker", "Stroke",
    "HeartDiseaseorAttack", "PhysActivity", "Fruits", "Veggies",
    "HvyAlcoholConsump", "AnyHealthcare", "NoDocbcCost", "GenHlth",
    "MentHlth", "PhysHlth", "DiffWalk", "Sex", "Age", "Education", "Income",
  ],
  copd: ["_AGE80", "SEXVAR", "BMI", "SMOKDAY2", "EXERANY2", "GENHLTH"],
};

class EvaluationError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function getProfileModelFeature(patient, profile, name) {
  if (name === "age" || name === "_AGE80") {
    const birthDateValue = profile?.dateOfBirth ?? patient.demographics?.dateOfBirth;
    if (!birthDateValue) return undefined;
    const birthDate = new Date(birthDateValue);
    if (!Number.isFinite(birthDate.getTime())) return undefined;
    const today = new Date();
    const beforeBirthday =
      today.getUTCMonth() < birthDate.getUTCMonth() ||
      (today.getUTCMonth() === birthDate.getUTCMonth() && today.getUTCDate() < birthDate.getUTCDate());
    const age = today.getUTCFullYear() - birthDate.getUTCFullYear() - Number(beforeBirthday);
    if (age < 0) return undefined;
    return name === "_AGE80" ? Math.min(age, 80) : age;
  }

  if (name === "gender" || name === "SEXVAR") {
    const gender = String(profile?.gender ?? patient.demographics?.sex ?? "").toLowerCase();
    if (name === "SEXVAR") {
      if (gender === "male") return 1;
      if (gender === "female") return 2;
      return undefined;
    }
    if (gender === "female") return 1;
    if (gender === "male") return 2;
    return undefined;
  }

  if (name === "Sex") {
    const gender = String(profile?.gender ?? patient.demographics?.sex ?? "").toLowerCase();
    if (gender === "female") return 0;
    if (gender === "male") return 1;
    return undefined;
  }

  const labValues = patient.clinical?.labValues ?? {};
  if (name === "Smoker") {
    const smoked100 =
      labValues.get?.("copd:SMOKE100") ??
      labValues["copd:SMOKE100"];
    if (Number(smoked100) === 1) return 1;
    if (Number(smoked100) === 2) return 0;
  }
  if (name === "GenHlth") {
    return labValues.get?.("copd:GENHLTH") ?? labValues["copd:GENHLTH"];
  }

  if (name === "height") return profile?.heightCm;
  if (name === "weight") return profile?.weightKg;
  if (name === "ap_hi") return patient.vitals?.systolicBp;
  if (name === "ap_lo") return patient.vitals?.diastolicBp;
  if (name === "active") {
    const activityLevel = String(profile?.activityLevel ?? "").toLowerCase();
    if (activityLevel === "low") return 0;
    if (activityLevel === "moderate" || activityLevel === "high") return 1;
  }
  if (name === "smoke" || name === "alco") {
    const status = name === "smoke" ? profile?.smokingStatus : profile?.alcoholStatus;
    if (status === "No") return 0;
    if (status === "Yes") return 1;
  }
  return undefined;
}

export async function evaluateDiseaseModel(patient, type, profile = {}) {
  const labValues = patient.clinical?.labValues ?? {};
  const features = {};
  const missingFeatures = [];
  const invalidFeatures = [];

  for (const name of DISEASE_MODEL_FEATURES[type]) {
    const typeSpecificValue =
      labValues.get?.(`${type}:${name}`) ??
      labValues[`${type}:${name}`];
    const cardiovascularValue = type === "heart"
      ? labValues.get?.(`cardiovascular:${name}`) ?? labValues[`cardiovascular:${name}`]
      : undefined;
    const savedValue =
      cardiovascularValue ??
      typeSpecificValue ??
      labValues.get?.(name) ??
      labValues[name];
    const profileValue = ["cardiovascular", "heart", "copd", "diabetes"].includes(type)
      ? getProfileModelFeature(patient, profile, name)
      : undefined;
    const value = savedValue === undefined || savedValue === null || savedValue === ""
      ? profileValue
      : savedValue;
    if (value === undefined || value === null || value === "") {
      missingFeatures.push(name);
      continue;
    }
    const numericValue = Number(value);
    if (typeof value === "boolean" || !Number.isFinite(numericValue)) {
      invalidFeatures.push(name);
      continue;
    }
    if (type === "copd" && name === "_AGE80" && numericValue < 18) {
      throw new EvaluationError(422, "COPD screening model requires an age of at least 18", ["_AGE80"]);
    }
    features[name] = numericValue;
  }

  if (missingFeatures.length > 0) {
    throw new EvaluationError(422, `Missing ${type} model inputs`, missingFeatures);
  }
  if (invalidFeatures.length > 0) {
    throw new EvaluationError(422, `Invalid ${type} model inputs`, invalidFeatures);
  }

  const modelType = type === "heart" ? "cardiovascular" : type;
  let mlResponse;
  try {
    mlResponse = await fetch(`${env.DISEASE_ML_API_URL.replace(/\/$/, "")}/predict/${modelType}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ features }),
    });
  } catch (error) {
    console.error(`${type} ML request failed:`, error);
    throw new EvaluationError(503, `${type} ML service is unavailable`);
  }

  let rawPrediction;
  try {
    rawPrediction = await mlResponse.json();
  } catch {
    throw new EvaluationError(502, `${type} ML service returned an invalid response`);
  }
  if (!mlResponse.ok) {
    throw new EvaluationError(
      mlResponse.status === 422 || mlResponse.status === 503 ? mlResponse.status : 502,
      `${type} ML prediction failed`,
      rawPrediction.detail ?? rawPrediction,
    );
  }
  const predictionResult = diseaseModelPredictionSchema.safeParse(rawPrediction);
  if (!predictionResult.success) {
    throw new EvaluationError(502, `${type} ML service returned an unsupported prediction response`);
  }
  const prediction = predictionResult.data;
  return {
    assessment: {
      type,
      score: prediction.score,
      category: prediction.category,
      modelVersion: prediction.model_version,
    },
    inputs: features,
    prediction: prediction.prediction,
    disclaimer: prediction.disclaimer,
  };
}

export async function evaluateDisease(patient, type, profile) {
  if (type === "liver") {
    const sex = patient.demographics?.sex;
    const labValues = patient.clinical?.labValues ?? {};
    const getLiverValue = (name) =>
      labValues.get?.(`liver:${name}`) ??
      labValues[`liver:${name}`] ??
      labValues.get?.(name) ??
      labValues[name];
    const genderValue = sex === "male" || sex === "female" ? sex : getLiverValue("gender");
    const normalizedGender = typeof genderValue === "string" ? genderValue.toLowerCase() : "";
    if (normalizedGender !== "male" && normalizedGender !== "female") {
      throw new EvaluationError(422, "Liver screening requires a recorded male or female sex value");
    }

    const features = {
      total_bilirubin: getLiverValue("total_bilirubin"),
      direct_bilirubin: getLiverValue("direct_bilirubin"),
      alkaline_phosphotase: getLiverValue("alkaline_phosphotase"),
      alamine_aminotransferase: getLiverValue("alamine_aminotransferase"),
      aspartate_aminotransferase: getLiverValue("aspartate_aminotransferase"),
      total_proteins: getLiverValue("total_proteins"),
      albumin: getLiverValue("albumin"),
      albumin_and_globulin_ratio: getLiverValue("albumin_and_globulin_ratio"),
    };
    const missingFeatures = Object.entries(features)
      .filter(([, value]) => value === undefined || value === null)
      .map(([name]) => name);
    if (missingFeatures.length > 0) {
      throw new EvaluationError(422, "Missing liver test values", missingFeatures);
    }

    let age = Number(getLiverValue("age"));
    if (patient.demographics?.dateOfBirth) {
      const dateOfBirth = new Date(patient.demographics.dateOfBirth);
      const today = new Date();
      age = today.getFullYear() - dateOfBirth.getFullYear() -
        (today < new Date(today.getFullYear(), dateOfBirth.getMonth(), dateOfBirth.getDate()) ? 1 : 0);
    }
    if (!Number.isInteger(age) || age < 1 || age > 120) {
      throw new EvaluationError(422, "Liver screening requires a patient age between 1 and 120 years");
    }

    let mlResponse;
    try {
      mlResponse = await fetch(`${env.DISEASE_ML_API_URL.replace(/\/$/, "")}/predict/liver`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ age, gender: normalizedGender === "male" ? "Male" : "Female", ...features }),
      });
    } catch (error) {
      console.error("Liver ML request failed:", error);
      throw new EvaluationError(503, "Liver ML service is unavailable");
    }

    let rawPrediction;
    try {
      rawPrediction = await mlResponse.json();
    } catch {
      throw new EvaluationError(502, "Liver ML service returned an invalid response");
    }
    if (!mlResponse.ok) {
      throw new EvaluationError(
        mlResponse.status === 422 || mlResponse.status === 503 ? mlResponse.status : 502,
        "Liver ML prediction failed",
        rawPrediction.detail ?? rawPrediction,
      );
    }
    const predictionResult = liverPredictionSchema.safeParse(rawPrediction);
    if (!predictionResult.success) {
      throw new EvaluationError(502, "Liver ML service returned an unsupported prediction response");
    }
    const prediction = predictionResult.data;
    return {
      assessment: {
        type,
        score: prediction.probability,
        category: prediction.risk_category.toLowerCase(),
        modelVersion: prediction.model_version,
        predictionId: prediction.prediction_id,
        predictionLabel: prediction.prediction_label,
        decisionThreshold: prediction.decision_threshold,
      },
      inputs: {
        age,
        gender: normalizedGender === "male" ? "Male" : "Female",
        ...features,
      },
      prediction,
      disclaimer: prediction.disclaimer,
    };
  }

  if (Object.hasOwn(DISEASE_MODEL_FEATURES, type)) {
    return evaluateDiseaseModel(patient, type, profile);
  }

  let score = 0.1;
  if (patient.clinical?.diabetes) score += 0.25;
  if (patient.clinical?.hypertension) score += 0.25;
  if (patient.clinical?.smokingStatus === "current") score += 0.2;
  if ((patient.vitals?.bmi ?? 0) >= 30) score += 0.15;
  if ((patient.vitals?.systolicBp ?? 0) >= 140) score += 0.15;
  score = Math.min(score, 1);
  const category = score >= 0.7 ? "high" : score >= 0.4 ? "moderate" : "low";

  return {
    assessment: { type, score, category, modelVersion: "general-rule-v1" },
    inputs: {
      diabetes: Boolean(patient.clinical?.diabetes),
      hypertension: Boolean(patient.clinical?.hypertension),
      smokingStatus: patient.clinical?.smokingStatus ?? "unknown",
      bmi: patient.vitals?.bmi ?? null,
      systolicBp: patient.vitals?.systolicBp ?? null,
    },
    disclaimer: "Rule-based screening support only. It is not a medical diagnosis.",
  };
}

router.post("/patients/:id/evaluate", async (req, res, next) => {
  try {
    const { type } = evaluationSchema.parse(req.body);
    const types = Array.isArray(type) ? type : [type];
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid patient ID" });
    }
    const patient = await Patient.findOne({ _id: req.params.id, owner: req.user.sub });
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    const profileTypes = new Set(["cardiovascular", "heart", "copd", "diabetes"]);
    let profile = {};
    if (types.some((diseaseType) => profileTypes.has(diseaseType))) {
      const user = await User.findById(req.user.sub).select("profile").lean();
      if (!user) return res.status(404).json({ error: "User not found" });
      profile = user.profile ?? {};
    }

    const results = [];
    const errors = [];
    const predictionRecords = [];
    for (const diseaseType of types) {
      try {
        const result = await evaluateDisease(patient, diseaseType, profile);
        patient.riskAssessments.push(result.assessment);
        const assessment = patient.riskAssessments.at(-1);
        predictionRecords.push({ diseaseType, patient, result, assessment });
        results.push({
          type: diseaseType,
          assessment,
          ...(result.prediction ? { prediction: result.prediction } : {}),
          disclaimer: result.disclaimer,
        });
      } catch (error) {
        if (!(error instanceof EvaluationError)) throw error;
        errors.push({
          type: diseaseType,
          error: error.message,
          ...(error.details !== undefined ? { details: error.details } : {}),
          status: error.status,
        });
      }
    }

    if (results.length > 0) {
      await Promise.all(predictionRecords.map(saveDiseasePrediction));
      await patient.save();
    }
    if (!Array.isArray(type)) {
      if (errors.length > 0) {
        const { status, ...errorBody } = errors[0];
        return res.status(status).json(errorBody);
      }
      const { assessment, prediction, disclaimer } = results[0];
      return res.status(201).json({
        assessment,
        ...(prediction ? { prediction } : {}),
        disclaimer,
      });
    }

    const status = errors.length === 0 ? 201 : results.length > 0 ? 207 : errors[0].status;
    return res.status(status).json({ results, errors });
  } catch (error) {
    return next(error);
  }
});

export default router;
