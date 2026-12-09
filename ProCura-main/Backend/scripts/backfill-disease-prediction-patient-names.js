import mongoose from "mongoose";
import { env } from "../src/config/env.js";
import { diseasePredictionModels } from "../src/models/DiseasePrediction.js";
import Patient from "../src/models/Patient.js";

async function backfillPatientNames() {
  await mongoose.connect(env.MONGO_URI, { dbName: env.MONGO_DB });

  try {
    const patients = await Patient.find({})
      .select("_id patientId demographics.name")
      .lean();
    const namesByPatientId = new Map(
      patients.map((patient) => [
        String(patient._id),
        patient.demographics?.name?.trim() || patient.patientId,
      ]),
    );
    let updatedCount = 0;

    for (const model of Object.values(diseasePredictionModels)) {
      const predictions = await model.find({
        $or: [
          { patientName: { $exists: false } },
          { patientName: null },
          { patientName: "" },
        ],
      })
        .select("_id patient patientId")
        .lean();

      if (predictions.length === 0) continue;

      const updates = predictions.map((prediction) => ({
        updateOne: {
          filter: { _id: prediction._id },
          update: {
            $set: {
              patientName:
                namesByPatientId.get(String(prediction.patient)) ??
                prediction.patientId,
            },
          },
        },
      }));
      const result = await model.bulkWrite(updates);
      updatedCount += result.modifiedCount;
    }

    console.log(`Backfilled patient names on ${updatedCount} disease predictions.`);
  } finally {
    await mongoose.disconnect();
  }
}

backfillPatientNames().catch((error) => {
  console.error("Failed to backfill disease-prediction patient names:", error);
  process.exitCode = 1;
});
