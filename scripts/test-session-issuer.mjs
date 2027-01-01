import assert from "node:assert/strict";
import { createSessionIssuer, SESSION_ISSUER_POLICY } from "../worker/session-issuer.mjs";
const fixedNow = 1_800_000_000_000;
function fakeDatabase(changes = 1) {
  const capture = { sql: null, bindings: null, runCalls: 0 };
  const DB = { prepare(sql) {
    capture.sql = sql;
    return { bind(...bindings) {
      capture.bindings = bindings;
      return { async run() { capture.runCalls += 1; return { meta: { changes } }; } };
    }};
  }};
  return { DB, capture };
}
async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  try { return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)); }
  finally { bytes.fill(0); }
}
const { DB, capture } = fakeDatabase(1);
const issuer = createSessionIssuer({ DB, now: () => fixedNow });
const issued = await issuer({ userId: "user-123", deviceLabel: "HalDo Desktop" });
assert.deepEqual(SESSION_ISSUER_POLICY, {
  cookieName: "__Host-haldo_session", lifetimeMs: 43_200_000, tokenBytes: 32,
  tokenEncoding: "base64url", digest: "SHA-256", deviceLabelMaxChars: 120
});
assert.equal(capture.runCalls, 1);
assert.match(capture.sql, /^INSERT INTO sessions \(/);
assert.match(capture.sql, /SELECT \?, user_id, \?, \?, \?, \?, \?, \?/);
assert.match(capture.sql, /account_status = 'active'/);
assert.match(capture.sql, /email_verified_at_ms IS NOT NULL/);
assert.equal(capture.bindings.length, 8);
const cookieMatch = issued.setCookie.match(/^__Host-haldo_session=([A-Za-z0-9_-]{43}); (.+)$/);
assert.ok(cookieMatch, "Cookie must contain one 256-bit base64url token.");
const sessionToken = cookieMatch[1];
assert.deepEqual(cookieMatch[2].split("; "), [
  "Path=/", "Max-Age=43200", "Secure", "HttpOnly", "SameSite=Lax"
]);
assert.match(issued.csrfToken, /^[A-Za-z0-9_-]{43}$/);
assert.notEqual(sessionToken, issued.csrfToken);
assert.equal(issued.expiresAtMs, fixedNow + SESSION_ISSUER_POLICY.lifetimeMs);
const [sessionId, sessionHash, csrfHash, createdAt, expiresAt, lastSeenAt, deviceLabel, userId] = capture.bindings;
assert.match(sessionId, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
assert.deepEqual(new Uint8Array(sessionHash), await sha256(sessionToken));
assert.deepEqual(new Uint8Array(csrfHash), await sha256(issued.csrfToken));
assert.equal(sessionHash.byteLength, 32);
assert.equal(csrfHash.byteLength, 32);
assert.equal(createdAt, fixedNow);
assert.equal(expiresAt, fixedNow + SESSION_ISSUER_POLICY.lifetimeMs);
assert.equal(lastSeenAt, fixedNow);
assert.equal(deviceLabel, "HalDo Desktop");
assert.equal(userId, "user-123");
assert.ok(!capture.bindings.includes(sessionToken), "Raw session token must never be bound to D1.");
assert.ok(!capture.bindings.includes(issued.csrfToken), "Raw CSRF token must never be bound to D1.");
const second = await issuer({ userId: "user-123" });
assert.notEqual(second.setCookie.match(/^__Host-haldo_session=([^;]+)/)[1], sessionToken);
assert.notEqual(second.csrfToken, issued.csrfToken);
const { DB: rejectedDB, capture: rejectedCapture } = fakeDatabase(0);
const rejectedIssuer = createSessionIssuer({ DB: rejectedDB, now: () => fixedNow });
await assert.rejects(() => rejectedIssuer({ userId: "pending-or-suspended-user" }), /session_issue_rejected/);
assert.equal(rejectedCapture.runCalls, 1);
await assert.rejects(() => issuer({ userId: "" }), /session_user_id_invalid/);
await assert.rejects(() => issuer({ userId: "user-123", deviceLabel: "x".repeat(121) }), /session_device_label_too_large/);
await assert.rejects(() => issuer({ userId: "user-123", deviceLabel: "bad\nlabel" }), /session_device_label_invalid/);
assert.throws(() => createSessionIssuer({ DB: null }), /session_issuer_dependencies_invalid/);
await assert.rejects(() => createSessionIssuer({ DB, now: () => -1 })({ userId: "user-123" }), /session_clock_invalid/);
console.log("PASS 256-bit random session and independent CSRF tokens.");
console.log("PASS D1 receives only SHA-256 token hashes and only for active, email-verified users.");
console.log("PASS __Host- Secure/HttpOnly/SameSite cookie policy and 12-hour absolute lifetime.");
console.log("PASS zero-row issuance is rejected; invalid IDs, labels and clocks fail closed.");
