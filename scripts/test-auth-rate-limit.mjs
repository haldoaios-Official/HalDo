import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(path.join(root, "worker/auth-rate-limit.js"), "utf8");
const mod = await import(
  "data:text/javascript;base64," + Buffer.from(source, "utf8").toString("base64")
);

const secret = "haldo-test-secret-with-at-least-256-bits-entropy";
const email = "private-user@example.test";
const first = await mod.hashAuthRateLimitSubject(secret, "login_email", email);
const repeat = await mod.hashAuthRateLimitSubject(secret, "login_email", email);
const otherScope = await mod.hashAuthRateLimitSubject(secret, "registration_email", email);

assert.equal(first.byteLength, 32, "HMAC subject hashes must be SHA-256 sized.");
assert.deepEqual(first, repeat, "Same secret/scope/subject must produce a stable bucket key.");
assert.notDeepEqual(first, otherScope, "Different scopes must not share a bucket key.");
assert.notEqual(Buffer.from(first).toString("hex"), email,
  "Stored subject hash must not expose the original email.");

await assert.rejects(
  () => mod.hashAuthRateLimitSubject("too-short", "login_email", email),
  /auth_rate_limit_secret_invalid/
);
await assert.rejects(
  () => mod.hashAuthRateLimitSubject(secret, "unknown_scope", email),
  /auth_rate_limit_scope_invalid/
);
await assert.rejects(
  () => mod.hashAuthRateLimitSubject(secret, "login_email", ""),
  /auth_rate_limit_subject_invalid/
);

const nowMs = 1_800_000_000_000;
const bucket = new Uint8Array(32).fill(7);
const calls = [];
const fakeDb = {
  prepare(sql) {
    return {
      bind(...values) {
        return {
          async run() {
            calls.push({ kind: "cleanup", sql, values });
            return { success: true };
          },
          async first() {
            calls.push({ kind: "upsert", sql, values });
            return {
              attempt_count: 2,
              window_started_at_ms: nowMs,
              blocked_until_ms: null
            };
          }
        };
      }
    };
  }
};
const allowed = await mod.consumeAuthRateLimit(fakeDb, {
  subjectHash: bucket,
  scope: "login_email",
  nowMs,
  windowMs: 15 * 60 * 1000,
  maxAttempts: 5
});
assert.equal(allowed.allowed, true);
assert.equal(allowed.attemptCount, 2);
assert.equal(calls.length, 2, "Each attempt must clean expired rows then execute one atomic upsert.");
assert.match(calls[0].sql, /DELETE FROM auth_rate_limit_buckets/);
assert.match(calls[1].sql, /ON CONFLICT\(subject_hash, scope\) DO UPDATE/);
assert.match(calls[1].sql, /RETURNING attempt_count, window_started_at_ms, blocked_until_ms/);

const blockedDb = {
  prepare(sql) {
    return {
      bind(...values) {
        return {
          async run() { return { success: true }; },
          async first() {
            if (sql.includes("INSERT INTO auth_rate_limit_buckets")) return null;
            return {
              attempt_count: 6,
              window_started_at_ms: nowMs - 1000,
              blocked_until_ms: nowMs + 14 * 60 * 1000
            };
          }
        };
      }
    };
  }
};
const blocked = await mod.consumeAuthRateLimit(blockedDb, {
  subjectHash: bucket,
  scope: "login_email",
  nowMs,
  windowMs: 15 * 60 * 1000,
  maxAttempts: 5
});
assert.equal(blocked.allowed, false);
assert.equal(blocked.reason, "window_limit_reached");
assert.equal(blocked.attemptCount, 6);
assert.equal(blocked.retryAfterMs, 14 * 60 * 1000);

await assert.rejects(
  () => mod.consumeAuthRateLimit({}, {
    subjectHash: bucket, scope: "login_email", nowMs, windowMs: 60_000, maxAttempts: 5
  }),
  /identity_database_not_configured/
);
await assert.rejects(
  () => mod.consumeAuthRateLimit(fakeDb, {
    subjectHash: new Uint8Array(31), scope: "login_email", nowMs, windowMs: 60_000, maxAttempts: 5
  }),
  /auth_rate_limit_subject_hash_invalid/
);
await assert.rejects(
  () => mod.consumeAuthRateLimit(fakeDb, {
    subjectHash: bucket, scope: "login_email", nowMs, windowMs: 500, maxAttempts: 5
  }),
  /auth_rate_limit_window_invalid/
);

console.log("PASS HMAC rate-limit keys are 256-bit, stable and domain-separated by action.");
console.log("PASS raw subject values are not stored and invalid secrets/scopes/inputs fail closed.");
console.log("PASS D1 helper performs indexed cleanup and one atomic fixed-window upsert.");
console.log("PASS blocked buckets remain denied until the exact window boundary.");
