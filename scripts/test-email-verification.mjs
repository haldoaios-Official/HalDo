import assert from "node:assert/strict";
import {
  createEmailVerificationService,
  EMAIL_VERIFICATION_POLICY
} from "../worker/email-verification.mjs";

const fixedNow = 1_800_000_000_000;
const email = "haldo@example.test";
const userId = "pending-user-42";
const destinationKeyBytes = new Uint8Array(32);
const destinationHashKey = "A".repeat(43);

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  try { return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)); }
  finally { bytes.fill(0); }
}
async function destinationHmac(value) {
  const key = await crypto.subtle.importKey(
    "raw", destinationKeyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const bytes = new TextEncoder().encode(value);
  try { return new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes)); }
  finally { bytes.fill(0); }
}

function createIssueDatabase(changes = 1) {
  const capture = { sql: null, bindings: null, runs: 0 };
  const DB = {
    prepare(sql) {
      capture.sql = sql;
      return {
        bind(...bindings) {
          capture.bindings = bindings;
          return { async run() { capture.runs += 1; return { meta: { changes } }; } };
        }
      };
    },
    async batch() { throw new Error("batch_not_expected"); }
  };
  return { DB, capture };
}

function createVerifyDatabase({ destinationHash, selectRow, batchChanges = [1, 1, 2] }) {
  const capture = { selectSql: null, selectBindings: null, statements: [], batches: 0 };
  const DB = {
    prepare(sql) {
      const statement = {
        sql,
        bindings: null,
        bind(...bindings) { this.bindings = bindings; return this; },
        async first() {
          capture.selectSql = sql;
          capture.selectBindings = this.bindings;
          return selectRow === undefined
            ? { user_id: userId, email_normalized: email, destination_hash: destinationHash }
            : selectRow;
        }
      };
      return statement;
    },
    async batch(statements) {
      capture.batches += 1;
      capture.statements = statements.map(s => ({ sql: s.sql, bindings: s.bindings }));
      return batchChanges.map(changes => ({ meta: { changes } }));
    }
  };
  return { DB, capture };
}

assert.deepEqual(EMAIL_VERIFICATION_POLICY, {
  purpose: "email_verification",
  tokenBytes: 32,
  tokenEncoding: "base64url",
  digest: "SHA-256",
  destinationHashAlgorithm: "HMAC-SHA-256",
  destinationHashKeyBytes: 32,
  lifetimeMs: 1_800_000,
  issueCooldownMs: 60_000,
  oneTimeUse: true
});

const { DB: issueDB, capture: issueCapture } = createIssueDatabase(1);
const issueService = createEmailVerificationService({ DB: issueDB, destinationHashKey, now: () => fixedNow });
const issued = await issueService.issueEmailVerification({ userId, emailNormalized: email });
assert.match(issued.token, /^[A-Za-z0-9_-]{43}$/);
assert.equal(issued.expiresAtMs, fixedNow + EMAIL_VERIFICATION_POLICY.lifetimeMs);
assert.match(issueCapture.sql, /^INSERT INTO auth_challenges \(/);
assert.match(issueCapture.sql, /purpose = 'email_verification'/);
assert.match(issueCapture.sql, /account_status = 'pending'/);
assert.match(issueCapture.sql, /email_verified_at_ms IS NULL/);
assert.match(issueCapture.sql, /previous\.created_at_ms > \?/);
assert.deepEqual(new Uint8Array(issueCapture.bindings[1]), await sha256(issued.token));
assert.deepEqual(new Uint8Array(issueCapture.bindings[2]), await destinationHmac(email));
assert.equal(issueCapture.bindings[5], userId);
assert.equal(issueCapture.bindings[6], email);
assert.equal(issueCapture.bindings[7], fixedNow - EMAIL_VERIFICATION_POLICY.issueCooldownMs);
assert.ok(!issueCapture.bindings.includes(issued.token), "Raw verification token must never be stored in D1.");
assert.ok(!issueCapture.bindings.includes(destinationHashKey), "Destination HMAC key must never be bound to D1.");
assert.equal(issueCapture.bindings[6], email, "The canonical address is used only as a database equality guard.");
const insertColumnList = issueCapture.sql.slice(0, issueCapture.sql.indexOf(") SELECT"));
assert.doesNotMatch(insertColumnList, /email/i, "The email address must not be stored in auth_challenges.");
assert.equal(issueCapture.runs, 1);

const { DB: rejectedIssueDB } = createIssueDatabase(0);
const rejectedIssueService = createEmailVerificationService({ DB: rejectedIssueDB, destinationHashKey, now: () => fixedNow });
await assert.rejects(
  () => rejectedIssueService.issueEmailVerification({ userId, emailNormalized: email }),
  /email_verification_issue_rejected/
);

const { DB: verifyDB, capture: verifyCapture } = createVerifyDatabase({
  // D1 BLOB reads are returned as number arrays, not Uint8Array instances.
  destinationHash: Array.from(await destinationHmac(email))
});
const verifyService = createEmailVerificationService({ DB: verifyDB, destinationHashKey, now: () => fixedNow + 1 });
const verified = await verifyService.verifyEmailVerification({ token: issued.token });
assert.deepEqual(verified, { ok: true, userId });
assert.equal(verifyCapture.batches, 1);
assert.equal(verifyCapture.statements.length, 3);
assert.match(verifyCapture.statements[0].sql, /^UPDATE auth_challenges SET consumed_at_ms/);
assert.match(verifyCapture.statements[0].sql, /consumed_at_ms IS NULL/);
assert.match(verifyCapture.statements[0].sql, /expires_at_ms > \?/);
assert.match(verifyCapture.statements[0].sql, /AND NOT EXISTS \(SELECT 1 FROM tenants AS t/);
assert.match(verifyCapture.statements[0].sql, /t\.tenant_status <> 'deleted'/);
assert.match(verifyCapture.statements[1].sql, /^UPDATE users SET email_verified_at_ms/);
assert.match(verifyCapture.statements[1].sql, /account_status = 'pending'/);
assert.match(verifyCapture.statements[1].sql, /c\.consumed_at_ms = \?/);
assert.match(verifyCapture.statements[2].sql, /^INSERT INTO tenants \(/);
assert.match(verifyCapture.statements[2].sql, /u\.account_status = 'active'/);
assert.match(verifyCapture.statements[2].sql, /u\.email_verified_at_ms = \?/);
assert.match(verifyCapture.statements[2].sql, /NOT EXISTS \(/);
assert.match(verifyCapture.statements[2].bindings[0], /^[0-9a-f-]{36}$/i);
assert.deepEqual(verifyCapture.statements[2].bindings.slice(1), [
  fixedNow + 1, fixedNow + 1, userId, fixedNow + 1
]);
assert.equal(verifyCapture.statements[0].bindings[0], fixedNow + 1);
assert.deepEqual(
  new Uint8Array(verifyCapture.statements[0].bindings[1]),
  await sha256(issued.token)
);
assert.deepEqual(
  new Uint8Array(verifyCapture.statements[0].bindings[4]),
  await destinationHmac(email)
);

const { DB: mismatchDB, capture: mismatchCapture } = createVerifyDatabase({
  destinationHash: new Uint8Array(32).fill(0x7f)
});
const mismatchService = createEmailVerificationService({ DB: mismatchDB, destinationHashKey, now: () => fixedNow + 1 });
assert.deepEqual(
  await mismatchService.verifyEmailVerification({ token: issued.token }),
  { ok: false, code: "verification_rejected" }
);
assert.equal(mismatchCapture.batches, 0, "A changed email destination must never activate the account.");

const { DB: expiredDB, capture: expiredCapture } = createVerifyDatabase({
  selectRow: null
});
const expiredService = createEmailVerificationService({ DB: expiredDB, destinationHashKey, now: () => fixedNow + 1 });
assert.deepEqual(
  await expiredService.verifyEmailVerification({ token: issued.token }),
  { ok: false, code: "verification_rejected" }
);
assert.equal(expiredCapture.batches, 0);

const { DB: usedDB, capture: usedCapture } = createVerifyDatabase({
  destinationHash: Array.from(await destinationHmac(email)),
  batchChanges: [0, 0, 0]
});
const usedService = createEmailVerificationService({ DB: usedDB, destinationHashKey, now: () => fixedNow + 2 });
assert.deepEqual(
  await usedService.verifyEmailVerification({ token: issued.token }),
  { ok: false, code: "verification_rejected" }
);
assert.equal(usedCapture.batches, 1);

const { DB: tenantFailureDB, capture: tenantFailureCapture } = createVerifyDatabase({
  destinationHash: Array.from(await destinationHmac(email)),
  batchChanges: [1, 1, 0]
});
const tenantFailureService = createEmailVerificationService({
  DB: tenantFailureDB, destinationHashKey, now: () => fixedNow + 1
});
assert.deepEqual(
  await tenantFailureService.verifyEmailVerification({ token: issued.token }),
  { ok: false, code: "verification_rejected" }
);
assert.equal(tenantFailureCapture.batches, 1,
  "A verification batch that cannot insert the personal tenant must not report success.");

const invalidVerify = await verifyService.verifyEmailVerification({ token: "short" });
assert.deepEqual(invalidVerify, { ok: false, code: "verification_rejected" });
assert.equal(verifyCapture.batches, 1, "Malformed token must be rejected before database access.");

await assert.rejects(
  () => issueService.issueEmailVerification({ userId, emailNormalized: " HALDO@EXAMPLE.TEST " }),
  /email_verification_email_invalid/
);
await assert.rejects(
  () => issueService.issueEmailVerification({ userId: "", emailNormalized: email }),
  /email_verification_user_id_invalid/
);
assert.throws(
  () => createEmailVerificationService({ DB: { prepare() {}, batch() {} }, destinationHashKey: "bad" }),
  /email_verification_destination_key_invalid/
);
assert.throws(
  () => createEmailVerificationService({ DB: { prepare() {} }, destinationHashKey }),
  /email_verification_dependencies_invalid/
);
await assert.rejects(
  () => createEmailVerificationService({ DB: issueDB, destinationHashKey, now: () => -1 })
    .issueEmailVerification({ userId, emailNormalized: email }),
  /email_verification_clock_invalid/
);

console.log("PASS 256-bit opaque email-verification token; token hash and keyed destination HMAC are persisted, never the raw token or email.");
console.log("PASS issuance is scoped to the exact pending user and canonical email, with a 60-second resend cooldown.");
console.log("PASS verification checks expiry and destination binding, consumes once, then activates in one D1 batch.");
console.log("PASS expired, replayed, malformed, mismatched and inactive-account challenges fail closed.");
