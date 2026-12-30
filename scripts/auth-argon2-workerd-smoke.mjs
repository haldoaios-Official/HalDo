import {
  hashPassword,
  PASSWORD_HASHING_POLICY,
  verifyPassword
} from "../worker/password-hashing.mjs";

function json(status, value) {
  return new Response(JSON.stringify(value), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/health" && request.method === "GET") {
      return json(200, { ok: true, service: "haldo-argon2id-workerd-smoke" });
    }
    if (url.pathname !== "/smoke" || request.method !== "POST") {
      return json(404, { ok: false, code: "not_found" });
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return json(400, { ok: false, code: "invalid_json" });
    }
    if (!payload || typeof payload.password !== "string") {
      return json(400, { ok: false, code: "invalid_password_input" });
    }

    const started = performance.now();
    const encoded = await hashPassword(payload.password);
    const hashWallTimeMs = performance.now() - started;
    const valid = await verifyPassword(payload.password, encoded);
    const wrongPasswordRejected = !(await verifyPassword(payload.password + "!", encoded));

    return json(200, {
      ok: valid && wrongPasswordRejected,
      algorithm: PASSWORD_HASHING_POLICY.algorithm,
      policy: PASSWORD_HASHING_POLICY,
      hashWallTimeMs: Number(hashWallTimeMs.toFixed(2)),
      validPasswordAccepted: valid,
      wrongPasswordRejected
    });
  }
};
