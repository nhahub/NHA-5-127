import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluationSchema, evaluateDisease, evaluateDiseaseModel } from "./risk.js";

test("evaluation accepts multiple unique disease types", () => {
  const parsed = evaluationSchema.safeParse({
    type: ["cardiovascular", "heart", "diabetes", "liver", "copd", "general"],
  });

  assert.equal(parsed.success, true);
});

test("evaluation still accepts one disease and rejects invalid arrays", () => {
  assert.equal(evaluationSchema.safeParse({ type: "liver" }).success, true);
  assert.equal(evaluationSchema.safeParse({ type: [] }).success, false);
  assert.equal(evaluationSchema.safeParse({ type: ["copd", "copd"] }).success, false);
  assert.equal(evaluationSchema.safeParse({ type: ["unknown"] }).success, false);
});

test("liver evaluations use the shared ML service and endpoint", async () => {
  const originalFetch = global.fetch;
  let request;
  global.fetch = async (url, options) => {
    request = { url, options, body: JSON.parse(options.body) };
    return {
      ok: true,
      json: async () => ({
        prediction_id: "prediction-1",
        probability: 0.25,
        prediction_label: "No Liver Disease",
        risk_category: "Low",
        decision_threshold: 0.57,
        model_version: "liver-model-v1",
        disclaimer: "Screening aid only.",
      }),
    };
  };

  const patient = {
    demographics: {
      sex: "male",
      dateOfBirth: new Date("2000-01-01T00:00:00.000Z"),
    },
    clinical: {
      labValues: new Map([
        ["liver:total_bilirubin", 1.2],
        ["liver:direct_bilirubin", 0.3],
        ["liver:alkaline_phosphotase", 200],
        ["liver:alamine_aminotransferase", 30],
        ["liver:aspartate_aminotransferase", 30],
        ["liver:total_proteins", 7],
        ["liver:albumin", 3.5],
        ["liver:albumin_and_globulin_ratio", 1],
      ]),
    },
  };

  try {
    const result = await evaluateDisease(patient, "liver");
    assert.equal(result.assessment.type, "liver");
    assert.equal(result.assessment.modelVersion, "liver-model-v1");
  } finally {
    global.fetch = originalFetch;
  }

  assert.equal(request.url.endsWith("/predict/liver"), true);
  assert.equal(request.options.headers["X-API-Key"], undefined);
  assert.equal(request.body.gender, "Male");
  assert.equal(request.body.total_bilirubin, 1.2);
});

test("disease evaluations call their packaged model endpoint with saved namespaced inputs", async () => {
  const originalFetch = global.fetch;
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url, body: JSON.parse(options.body) });
    return {
      ok: true,
      json: async () => ({
        score: 0.2,
        category: "moderate",
        model_version: "test-model-v1",
        prediction: { risk_score: 0.2 },
        disclaimer: "Screening aid only.",
      }),
    };
  };

  const featureNames = {
    cardiovascular: ["age", "gender", "height", "weight", "ap_hi", "ap_lo", "cholesterol", "gluc", "smoke", "alco", "active"],
    heart: ["age", "gender", "height", "weight", "ap_hi", "ap_lo", "cholesterol", "gluc", "smoke", "alco", "active"],
    diabetes: ["HighBP", "HighChol", "CholCheck", "BMI", "Smoker", "Stroke", "HeartDiseaseorAttack", "PhysActivity", "Fruits", "Veggies", "HvyAlcoholConsump", "AnyHealthcare", "NoDocbcCost", "GenHlth", "MentHlth", "PhysHlth", "DiffWalk", "Sex", "Age", "Education", "Income"],
    copd: ["_AGE80", "SEXVAR", "BMI", "SMOKDAY2", "EXERANY2", "GENHLTH"],
  };
  const labValues = new Map(
    Object.entries(featureNames).flatMap(([type, names]) =>
      names.map((name) => [`${type}:${name}`, 1]),
    ),
  );
  labValues.set("copd:_AGE80", 40);
  const patient = { clinical: { labValues } };

  try {
    for (const type of Object.keys(featureNames)) {
      const result = await evaluateDiseaseModel(patient, type);
      assert.equal(result.assessment.type, type);
      assert.equal(result.assessment.modelVersion, "test-model-v1");
    }
  } finally {
    global.fetch = originalFetch;
  }

  assert.equal(calls[0].url.endsWith("/predict/cardiovascular"), true);
  assert.equal(calls[1].url.endsWith("/predict/cardiovascular"), true);
  assert.equal(calls[2].url.endsWith("/predict/diabetes"), true);
  assert.equal(calls[3].url.endsWith("/predict/copd"), true);
  assert.equal(calls[0].body.features.age, 1);
});

test("cardiovascular evaluation falls back to the authenticated user's profile", async () => {
  const originalFetch = global.fetch;
  let requestBody;
  global.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({
        score: 0.2,
        category: "moderate",
        model_version: "test-model-v1",
        prediction: { risk_score: 0.2 },
        disclaimer: "Screening aid only.",
      }),
    };
  };

  const patient = {
    demographics: {},
    clinical: {
      labValues: new Map([
        ["cardiovascular:ap_hi", 120],
        ["cardiovascular:ap_lo", 80],
        ["cardiovascular:cholesterol", 1],
        ["cardiovascular:gluc", 1],
        ["cardiovascular:smoke", 0],
        ["cardiovascular:alco", 0],
      ]),
    },
  };
  const profile = {
    dateOfBirth: new Date("2000-01-01T00:00:00.000Z"),
    gender: "Female",
    heightCm: 165,
    weightKg: 60,
    activityLevel: "Moderate",
  };

  try {
    await evaluateDiseaseModel(patient, "cardiovascular", profile);
  } finally {
    global.fetch = originalFetch;
  }

  assert.equal(requestBody.features.age, new Date().getUTCFullYear() - 2000);
  assert.equal(requestBody.features.gender, 1);
  assert.equal(requestBody.features.height, 165);
  assert.equal(requestBody.features.weight, 60);
  assert.equal(requestBody.features.active, 1);
});

test("heart evaluation reuses namespaced cardiovascular model inputs", async () => {
  const originalFetch = global.fetch;
  let requestBody;
  global.fetch = async (url, options) => {
    assert.equal(url.endsWith("/predict/cardiovascular"), true);
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({
        score: 0.2,
        category: "moderate",
        model_version: "test-model-v1",
        prediction: { risk_score: 0.2 },
        disclaimer: "Screening aid only.",
      }),
    };
  };

  const patient = {
    vitals: { systolicBp: 120, diastolicBp: 80 },
    clinical: {
      labValues: new Map([
        ["heart:cholesterol", 1],
        ["cardiovascular:cholesterol", 3],
        ["cardiovascular:gluc", 2],
      ]),
    },
  };
  const profile = {
    dateOfBirth: new Date("2000-01-01T00:00:00.000Z"),
    gender: "Female",
    heightCm: 165,
    weightKg: 60,
    activityLevel: "Moderate",
    smokingStatus: "No",
    alcoholStatus: "Yes",
  };

  try {
    await evaluateDiseaseModel(patient, "heart", profile);
  } finally {
    global.fetch = originalFetch;
  }

  assert.equal(requestBody.features.cholesterol, 3);
  assert.equal(requestBody.features.gluc, 2);
  assert.equal(requestBody.features.ap_hi, 120);
  assert.equal(requestBody.features.ap_lo, 80);
});

test("cardiovascular evaluation uses saved vitals and profile smoking and alcohol statuses", async () => {
  const originalFetch = global.fetch;
  let requestBody;
  global.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({
        score: 0.2,
        category: "moderate",
        model_version: "test-model-v1",
        prediction: { risk_score: 0.2 },
        disclaimer: "Screening aid only.",
      }),
    };
  };

  const patient = {
    demographics: {},
    vitals: { systolicBp: 120, diastolicBp: 80 },
    clinical: {
      labValues: new Map([
        ["cardiovascular:cholesterol", 1],
        ["cardiovascular:gluc", 2],
      ]),
    },
  };
  const profile = {
    dateOfBirth: new Date("2000-01-01T00:00:00.000Z"),
    gender: "Male",
    heightCm: 180,
    weightKg: 75,
    activityLevel: "High",
    smokingStatus: "Yes",
    alcoholStatus: "No",
  };

  try {
    await evaluateDiseaseModel(patient, "cardiovascular", profile);
  } finally {
    global.fetch = originalFetch;
  }

  assert.equal(requestBody.features.ap_hi, 120);
  assert.equal(requestBody.features.ap_lo, 80);
  assert.equal(requestBody.features.gluc, 2);
  assert.equal(requestBody.features.smoke, 1);
  assert.equal(requestBody.features.alco, 0);
});

test("COPD evaluation derives age and sex codes from the account profile", async () => {
  const originalFetch = global.fetch;
  let requestBody;
  global.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({
        score: 0.2,
        category: "moderate",
        model_version: "test-model-v1",
        prediction: { risk_score: 0.2 },
        disclaimer: "Screening aid only.",
      }),
    };
  };

  const currentYear = new Date().getUTCFullYear();
  const patient = {
    clinical: {
      labValues: new Map([
        ["copd:BMI", 25],
        ["copd:SMOKDAY2", 2],
        ["copd:EXERANY2", 1],
        ["copd:GENHLTH", 3],
      ]),
    },
  };
  const profile = {
    dateOfBirth: new Date(Date.UTC(currentYear - 40, 0, 1)),
    gender: "Male",
  };

  try {
    await evaluateDiseaseModel(patient, "copd", profile);
  } finally {
    global.fetch = originalFetch;
  }

  assert.equal(requestBody.features._AGE80, 40);
  assert.equal(requestBody.features.SEXVAR, 1);
});

test("COPD age is capped at the model's 80-plus value", async () => {
  const originalFetch = global.fetch;
  let requestBody;
  global.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({
        score: 0.2,
        category: "moderate",
        model_version: "test-model-v1",
        prediction: { risk_score: 0.2 },
        disclaimer: "Screening aid only.",
      }),
    };
  };

  const patient = {
    clinical: {
      labValues: new Map([
        ["copd:BMI", 25],
        ["copd:SMOKDAY2", 2],
        ["copd:EXERANY2", 1],
        ["copd:GENHLTH", 3],
      ]),
    },
  };
  const profile = {
    dateOfBirth: new Date("1900-01-01T00:00:00.000Z"),
    gender: "Female",
  };

  try {
    await evaluateDiseaseModel(patient, "copd", profile);
  } finally {
    global.fetch = originalFetch;
  }

  assert.equal(requestBody.features._AGE80, 80);
  assert.equal(requestBody.features.SEXVAR, 2);
});

test("COPD evaluation rejects ages below the model's supported range", async () => {
  const patient = {
    clinical: {
      labValues: new Map([
        ["copd:BMI", 25],
        ["copd:SMOKDAY2", 2],
        ["copd:EXERANY2", 1],
        ["copd:GENHLTH", 3],
      ]),
    },
  };
  const profile = {
    dateOfBirth: new Date(Date.UTC(new Date().getUTCFullYear() - 17, 0, 1)),
    gender: "Female",
  };

  await assert.rejects(
    evaluateDiseaseModel(patient, "copd", profile),
    { message: "COPD screening model requires an age of at least 18" },
  );
});

test("diabetes evaluation derives sex and reuses COPD smoking and general-health values", async () => {
  const originalFetch = global.fetch;
  let requestBody;
  global.fetch = async (_url, options) => {
    requestBody = JSON.parse(options.body);
    return {
      ok: true,
      json: async () => ({
        score: 0.2,
        category: "moderate",
        model_version: "test-model-v1",
        prediction: { risk_score: 0.2 },
        disclaimer: "Screening aid only.",
      }),
    };
  };

  const patient = {
    clinical: {
      labValues: new Map([
        ["diabetes:HighBP", 1],
        ["diabetes:HighChol", 1],
        ["diabetes:CholCheck", 0],
        ["diabetes:BMI", 40],
        ["diabetes:Stroke", 0],
        ["diabetes:HeartDiseaseorAttack", 1],
        ["diabetes:PhysActivity", 1],
        ["diabetes:Fruits", 1],
        ["diabetes:Veggies", 1],
        ["diabetes:HvyAlcoholConsump", 1],
        ["diabetes:AnyHealthcare", 1],
        ["diabetes:NoDocbcCost", 1],
        ["diabetes:MentHlth", 20],
        ["diabetes:PhysHlth", 10],
        ["diabetes:DiffWalk", 0],
        ["diabetes:Age", 2],
        ["diabetes:Education", 5],
        ["diabetes:Income", 1],
        ["copd:SMOKE100", 1],
        ["copd:GENHLTH", 3],
      ]),
    },
  };

  try {
    await evaluateDiseaseModel(patient, "diabetes", { gender: "Female" });
  } finally {
    global.fetch = originalFetch;
  }

  assert.equal(requestBody.features.Smoker, 1);
  assert.equal(requestBody.features.GenHlth, 3);
  assert.equal(requestBody.features.Sex, 0);
});
