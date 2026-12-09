import { Router } from "express";
import { randomUUID } from "node:crypto";
import mongoose from "mongoose";
import { z } from "zod";
import Patient from "../models/Patient.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

const demographicsSchema = z.object({
    name: z.string().trim().min(1).max(100).optional(),
    dateOfBirth: z.coerce.date().optional(),
    sex: z.enum(["female", "male", "intersex", "unknown"]).optional(),
});
const vitalsSchema = z.object({
    systolicBp: z.number().min(80).max(220).optional(),
    diastolicBp: z.number().min(40).max(140).optional(),
    heartRate: z.number().min(20).max(250).optional(),
    bloodGlucose: z.number().min(20).max(2000).optional(),
    temperatureC: z.number().min(25).max(45).optional(),
    bmi: z.number().min(10).max(100).optional(),
});
const MODEL_FEATURE_RANGES = {
  cardiovascular: {
    age: [1, 120], gender: [1, 2], height: [120, 220], weight: [40, 180],
    ap_hi: [80, 220], ap_lo: [40, 140], cholesterol: [1, 3], gluc: [1, 3],
    smoke: [0, 1], alco: [0, 1], active: [0, 1],
  },
  heart: {
    age: [1, 120], gender: [1, 2], height: [120, 220], weight: [40, 180],
    ap_hi: [80, 220], ap_lo: [40, 140], cholesterol: [1, 3], gluc: [1, 3],
    smoke: [0, 1], alco: [0, 1], active: [0, 1],
  },
  diabetes: {
    HighBP: [0, 1], HighChol: [0, 1], CholCheck: [0, 1], BMI: [12, 98],
    Smoker: [0, 1], Stroke: [0, 1], HeartDiseaseorAttack: [0, 1],
    PhysActivity: [0, 1], Fruits: [0, 1], Veggies: [0, 1],
    HvyAlcoholConsump: [0, 1], AnyHealthcare: [0, 1], NoDocbcCost: [0, 1],
    GenHlth: [1, 5], MentHlth: [0, 30], PhysHlth: [0, 30], DiffWalk: [0, 1],
    Sex: [0, 1], Age: [1, 13], Education: [1, 6], Income: [1, 8],
  },
  copd: {
    _AGE80: [18, 80], SEXVAR: [1, 2], BMI: [10, 80], SMOKDAY2: [0, 3],
    SMOKE100: [1, 2], EXERANY2: [1, 2], GENHLTH: [1, 5],
  },
  liver: {
    age: [1, 120], total_bilirubin: [0.05, 100], direct_bilirubin: [0, 50],
    alkaline_phosphotase: [10, 5000], alamine_aminotransferase: [1, 5000],
    aspartate_aminotransferase: [1, 10000], total_proteins: [1, 20],
    albumin: [0.5, 12], albumin_and_globulin_ratio: [0.1, 10],
  },
};
const labValuesSchema = z.record(
  z.string().regex(/^[A-Za-z0-9:_-]+$/),
  z.union([z.number(), z.string()]),
).superRefine((values, context) => {
  for (const [key, value] of Object.entries(values)) {
    const [model, feature] = key.split(":");
    const ranges = model
      ? [MODEL_FEATURE_RANGES[model]?.[feature]].filter(Boolean)
      : Object.values(MODEL_FEATURE_RANGES)
        .map((features) => features[feature])
        .filter(Boolean);
    if (ranges.length === 0) continue;

    const numericValue = Number(value);
    const minimum = Math.max(...ranges.map(([min]) => min));
    const maximum = Math.min(...ranges.map(([, max]) => max));
    if (!Number.isFinite(numericValue) || numericValue < minimum || numericValue > maximum) {
      context.addIssue({
        code: "custom",
        path: [key],
        message: `${feature} must be between ${minimum} and ${maximum}`,
      });
    }
  }
  const getNumericValue = (feature) => {
    const value = values[`liver:${feature}`] ?? values[feature];
    return value === undefined ? undefined : Number(value);
  };
  const totalBilirubin = getNumericValue("total_bilirubin");
  const directBilirubin = getNumericValue("direct_bilirubin");
  if (
    Number.isFinite(totalBilirubin) &&
    Number.isFinite(directBilirubin) &&
    directBilirubin > totalBilirubin
  ) {
    context.addIssue({
      code: "custom",
      path: ["liver:direct_bilirubin"],
      message: "Direct bilirubin cannot exceed total bilirubin",
    });
  }
  const totalProteins = getNumericValue("total_proteins");
  const albumin = getNumericValue("albumin");
  if (
    Number.isFinite(totalProteins) &&
    Number.isFinite(albumin) &&
    albumin > totalProteins
  ) {
    context.addIssue({
      code: "custom",
      path: ["liver:albumin"],
      message: "Albumin cannot exceed total proteins",
    });
  }
});
const clinicalCreateSchema = z.object({
    diabetes: z.boolean().default(false),
    hypertension: z.boolean().default(false),
    smokingStatus: z.enum(["never", "former", "current", "unknown"]).default("unknown"),
    labValues: labValuesSchema.default({}),
});
const clinicalUpdateSchema = z.object({
  diabetes: z.boolean().optional(),
  hypertension: z.boolean().optional(),
  smokingStatus: z.enum(["never", "former", "current", "unknown"]).optional(),
  labValues: labValuesSchema.optional(),
});
const recordedAtSchema = z.coerce.date().refine(
  (date) => date <= new Date(),
  "Recorded time cannot be in the future",
).optional();

export const patientSchema = z.object({
  demographics: demographicsSchema.optional(),
  vitals: vitalsSchema.default({}),
  clinical: clinicalCreateSchema.default({}),
  recordedAt: recordedAtSchema,
});
export const patientUpdateSchema = z.object({
  demographics: demographicsSchema.optional(),
  vitals: vitalsSchema.optional(),
  clinical: clinicalUpdateSchema.optional(),
  recordedAt: recordedAtSchema,
});

export function buildPatientUpdate(data) {
  const updates = {};
  for (const [section, values] of Object.entries(data)) {
    if (section === "recordedAt") {
      updates.recordedAt = values;
      continue;
    }
    if (section !== "clinical") {
      for (const [field, value] of Object.entries(values ?? {})) {
        updates[`${section}.${field}`] = value;
      }
      continue;
    }

    for (const [field, value] of Object.entries(values ?? {})) {
      if (field === "labValues") {
        for (const [name, labValue] of Object.entries(value)) {
          updates[`clinical.labValues.${name}`] = labValue;
        }
      } else {
        updates[`clinical.${field}`] = value;
      }
    }
  }
  return updates;
}

router.post("/", async (req, res, next) => {
  try {
    const data = patientSchema.parse(req.body);
    const patient = await Patient.create({
      ...data,
      patientId: randomUUID(),
      owner: req.user.sub,
    });
    return res.status(201).json({ patient });
  } catch (error) {
    return next(error);
  }
});

router.get("/", async (req, res, next) => {
  try {
    const patients = await Patient.find({ owner: req.user.sub }).sort({ createdAt: -1 });
    return res.json({ patients });
  } catch (error) {
    return next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid patient ID" });
    }
    const patient = await Patient.findOne({ _id: req.params.id, owner: req.user.sub });
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    return res.json({ patient });
  } catch (error) {
    return next(error);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid patient ID" });
    }
    const data = patientUpdateSchema.parse(req.body);
    const updates = buildPatientUpdate(data);
    const filter = { _id: req.params.id, owner: req.user.sub };
    const patient = Object.keys(updates).length === 0
      ? await Patient.findOne(filter)
      : await Patient.findOneAndUpdate(
        filter,
        { $set: updates },
        { new: true, runValidators: true },
      );
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    return res.json({ patient });
  } catch (error) {
    return next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ error: "Invalid patient ID" });
    }
    const patient = await Patient.findOneAndDelete({ _id: req.params.id, owner: req.user.sub });
    if (!patient) return res.status(404).json({ error: "Patient not found" });
    return res.status(204).send();
  } catch (error) {
    return next(error);
  }
});

export default router;