import assert from "node:assert/strict";
import mongoose from "mongoose";
import { test } from "node:test";
import {
  diseasePredictionModels,
  saveDiseasePrediction,
} from "./DiseasePrediction.js";

test("disease types use separate prediction collections", () => {
  const expectedCollections = {
    cardiovascular: "cardiovascular_predictions",
    heart: "heart_predictions",
    diabetes: "diabetes_predictions",
    liver: "liver_predictions",
    copd: "copd_predictions",
    general: "general_predictions",
  };

  for (const [type, collectionName] of Object.entries(expectedCollections)) {
    assert.equal(diseasePredictionModels[type].collection.name, collectionName);
  }
});

test("prediction records retain patient links, input snapshots, and results", async () => {
  const model = diseasePredictionModels.cardiovascular;
  const originalCreate = model.create;
  const patient = {
    _id: new mongoose.Types.ObjectId(),
    owner: new mongoose.Types.ObjectId(),
    patientId: "patient-123",
    demographics: { name: "Alex Patient" },
  };
  const result = {
    inputs: { age: 55, cholesterol: 2 },
    prediction: { risk_score: 0.75 },
    disclaimer: "Screening aid only.",
  };
  const assessment = {
    score: 0.75,
    category: "high",
    modelVersion: "cardio-v1",
  };
  let savedRecord;
  model.create = async (record) => {
    savedRecord = record;
    return record;
  };

  try {
    await saveDiseasePrediction({
      diseaseType: "cardiovascular",
      patient,
      result,
      assessment,
    });
  } finally {
    model.create = originalCreate;
  }

  assert.equal(savedRecord.patient, patient._id);
  assert.equal(savedRecord.owner, patient.owner);
  assert.equal(savedRecord.patientId, "patient-123");
  assert.equal(savedRecord.patientName, "Alex Patient");
  assert.deepEqual(savedRecord.inputs, result.inputs);
  assert.equal(savedRecord.assessment.modelVersion, "cardio-v1");
  assert.deepEqual(savedRecord.prediction, result.prediction);
});
