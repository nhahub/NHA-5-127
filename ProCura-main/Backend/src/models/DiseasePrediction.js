import mongoose from "mongoose";

const diseaseTypes = {
  cardiovascular: {
    modelName: "CardiovascularPrediction",
    collectionName: "cardiovascular_predictions",
  },
  heart: {
    modelName: "HeartPrediction",
    collectionName: "heart_predictions",
  },
  diabetes: {
    modelName: "DiabetesPrediction",
    collectionName: "diabetes_predictions",
  },
  liver: {
    modelName: "LiverPrediction",
    collectionName: "liver_predictions",
  },
  copd: {
    modelName: "CopdPrediction",
    collectionName: "copd_predictions",
  },
  general: {
    modelName: "GeneralPrediction",
    collectionName: "general_predictions",
  },
};

const assessmentSchema = new mongoose.Schema(
  {
    score: { type: Number, required: true, min: 0, max: 1 },
    category: { type: String, enum: ["low", "moderate", "high"], required: true },
    evaluatedAt: { type: Date, default: Date.now },
    modelVersion: { type: String, required: true },
    scoreType: { type: String },
    isClinicallyCalibrated: { type: Boolean },
    trainingCohortPrevalence: { type: Number, min: 0, max: 1 },
    calibrationCohortPrevalence: { type: Number, min: 0, max: 1 },
    relativeToAverage: { type: Number, min: 0 },
    imputedFeatures: [{ type: String }],
    predictionId: { type: String },
    predictionLabel: { type: String },
    decisionThreshold: { type: Number, min: 0, max: 1 },
  },
  { _id: false },
);

const predictionSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    patient: { type: mongoose.Schema.Types.ObjectId, ref: "Patient", required: true },
    patientId: { type: String, required: true },
    patientName: { type: String, required: true, trim: true },
    diseaseType: {
      type: String,
      enum: Object.keys(diseaseTypes),
      required: true,
    },
    inputs: { type: Map, of: mongoose.Schema.Types.Mixed, required: true },
    assessment: { type: assessmentSchema, required: true },
    prediction: { type: mongoose.Schema.Types.Mixed },
    disclaimer: { type: String, required: true },
  },
  { timestamps: true },
);

predictionSchema.index({ owner: 1, patient: 1, createdAt: -1 });

export const diseasePredictionModels = Object.fromEntries(
  Object.entries(diseaseTypes).map(([type, { modelName, collectionName }]) => [
    type,
    mongoose.models[modelName] ??
      mongoose.model(modelName, predictionSchema, collectionName),
  ]),
);

export async function saveDiseasePrediction({
  diseaseType,
  patient,
  result,
  assessment,
}) {
  const model = diseasePredictionModels[diseaseType];
  if (!model) {
    throw new Error(`Unsupported disease prediction type: ${diseaseType}`);
  }

  return model.create({
    owner: patient.owner,
    patient: patient._id,
    patientId: patient.patientId,
    patientName: patient.demographics?.name?.trim() || patient.patientId,
    diseaseType,
    inputs: result.inputs,
    assessment: typeof assessment.toObject === "function"
      ? assessment.toObject()
      : assessment,
    ...(result.prediction ? { prediction: result.prediction } : {}),
    disclaimer: result.disclaimer,
  });
}
