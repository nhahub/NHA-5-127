import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildPatientUpdate,
  patientSchema,
  patientUpdateSchema,
} from "./patients.js";

test("patient updates preserve omitted nested fields and record timestamps", () => {
  const recordedAt = new Date("2026-12-01T10:30:00.000Z");
  const data = patientUpdateSchema.parse({
    clinical: {
      diabetes: true,
      labValues: { "diabetes:BMI": 24.5 },
    },
    recordedAt,
  });

  assert.deepEqual(buildPatientUpdate(data), {
    "clinical.diabetes": true,
    "clinical.labValues.diabetes:BMI": 24.5,
    recordedAt,
  });
});

test("patient model inputs are validated before storage", () => {
  assert.equal(
    patientUpdateSchema.safeParse({
      clinical: { labValues: { "cardiovascular:ap_hi": 221 } },
    }).success,
    false,
  );
  assert.equal(
    patientUpdateSchema.safeParse({
      clinical: { labValues: { "heart:ap_hi": 221 } },
    }).success,
    false,
  );
  assert.equal(
    patientUpdateSchema.safeParse({
      clinical: { labValues: { "diabetes:BMI": 99 } },
    }).success,
    false,
  );
  assert.equal(
    patientUpdateSchema.safeParse({
      clinical: {
        labValues: {
          "liver:total_bilirubin": 1,
          "liver:direct_bilirubin": 2,
        },
      },
    }).success,
    false,
  );
});

test("patient IDs are assigned by the server and future measurements are rejected", () => {
  const patient = patientSchema.parse({
    patientId: "caller-chosen-id",
    clinical: {},
  });
  const futureMeasurement = patientUpdateSchema.safeParse({
    recordedAt: new Date(Date.now() + 60_000),
  });

  assert.equal(Object.hasOwn(patient, "patientId"), false);
  assert.equal(futureMeasurement.success, false);
});

test("empty patient updates produce no $set fields", () => {
  const data = patientUpdateSchema.parse({});
  assert.deepEqual(buildPatientUpdate(data), {});
});
