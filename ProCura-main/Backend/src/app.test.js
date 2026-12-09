import assert from "node:assert/strict";
import { test } from "node:test";
import { app } from "./app.js";

test("health check reports ML service reachability", async () => {
  const originalFetch = global.fetch;
  const server = app.listen(0);
  const { port } = server.address();

  try {
    global.fetch = async (url, options) => {
      if (String(url).startsWith(`http://127.0.0.1:${port}`)) {
        return originalFetch(url, options);
      }
      return { ok: true };
    };

    const okRes = await originalFetch(`http://127.0.0.1:${port}/api/health`);
    const okBody = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.equal(okBody.models, "ok");

    global.fetch = async (url, options) => {
      if (String(url).startsWith(`http://127.0.0.1:${port}`)) {
        return originalFetch(url, options);
      }
      throw new Error("connect ECONNREFUSED");
    };

    const downRes = await originalFetch(`http://127.0.0.1:${port}/api/health`);
    const downBody = await downRes.json();
    assert.equal(downRes.status, 200);
    assert.equal(downBody.models, "unreachable");
    assert.equal(downBody.status, "degraded");
  } finally {
    global.fetch = originalFetch;
    await new Promise((resolve) => server.close(resolve));
  }
});

test("malformed JSON returns 400 and oversized payloads return 413", async () => {
  const server = app.listen(0);
  const { port } = server.address();

  try {
    const malformedRes = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    assert.equal(malformedRes.status, 400);
    assert.deepEqual(await malformedRes.json(), { error: "Invalid JSON payload" });

    const oversizedBody = JSON.stringify({ data: "a".repeat(1_100_000) });
    const oversizedRes = await fetch(`http://127.0.0.1:${port}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: oversizedBody,
    });
    assert.equal(oversizedRes.status, 413);
    assert.deepEqual(await oversizedRes.json(), { error: "Request payload too large" });
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
