/*
 * Local-only D1 integration fixture for HalDo identity primitives.
 * Diagnostic output includes result flags and counts only, never raw bearer data.
 * This module is used only by the Wrangler test runner; it is not imported
 * by worker/index.js and does not add a production API route.
 */
import {
  consumeAuthRateLimit,
  hashAuthRateLimitSubject
} from "../worker/auth-rate-limit.js";
import {
  createEmailVerificationService,
  EMAIL_VERIFICATION_POLICY
} from "../worker/email-verification.mjs";
import { createSessionIssuer } from "../worker/session-issuer.mjs";

const RATE_LIMIT_TEST_SECRET =
  "haldo-local-d1-integration-only-secret-with-at-least-256-bits";
const DESTINATION_HASH_TEST_KEY = "A".repeat(43);
const FIXED_NOW = 1_800_000_000_000;
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_ATTEMPTS = 5;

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

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function bytesOf(value) {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  // Cloudflare D1 returns stored BLOB values as number arrays when read back.
  // Validate every byte before normalizing so malformed values fail closed.
  if (Array.isArray(value)) {
    if (!value.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255)) {
      return null;
    }
    return Uint8Array.from(value);
  }
  return null;
}

function equalBytes(left, right) {
  const a = bytesOf(left);
  const b = bytesOf(right);
  if (!a || !b || a.byteLength !== b.byteLength) return false;
  let difference = 0;
  for (let index = 0; index < a.byteLength; index += 1) {
    difference |= a[index] ^ b[index];
  }
  return difference === 0;
}

async function sha256(value) {
  const bytes = new TextEncoder().encode(value);
  try {
    return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  } finally {
    bytes.fill(0);
  }
}

async function createPendingUser(DB, suffix, nowMs) {
  const userId = "local-d1-" + suffix;
  const emailNormalized = "identity-" + suffix + "@example.test";
  await DB.prepare(
    "INSERT INTO users (" +
    "user_id,email_normalized,email_display,display_name,account_status," +
    "email_verified_at_ms,created_at_ms,updated_at_ms" +
    ") VALUES (?,?,?,?, 'pending', NULL, ?, ?)"
  ).bind(
    userId, emailNormalized, emailNormalized, "Local D1 Integration",
    nowMs, nowMs
  ).run();
  return { userId, emailNormalized };
}

async function runRateLimitContract(DB, suffix) {
  const subject = "parallel-login-" + suffix;
  const subjectHash = await hashAuthRateLimitSubject(
    RATE_LIMIT_TEST_SECRET, "login_email", subject
  );
  const burst = await Promise.all(
    Array.from({ length: 20 }, () => consumeAuthRateLimit(DB, {
      subjectHash,
      scope: "login_email",
      nowMs: FIXED_NOW,
      windowMs: RATE_WINDOW_MS,
      maxAttempts: RATE_MAX_ATTEMPTS
    }))
  );
  const allowedCount = burst.filter(item => item.allowed).length;
  const blockedCount = burst.length - allowedCount;
  assert(
    allowedCount === RATE_MAX_ATTEMPTS && blockedCount === 15,
    "parallel D1 rate-limit burst did not enforce the exact attempt ceiling"
  );

  const beforeBoundary = await consumeAuthRateLimit(DB, {
    subjectHash,
    scope: "login_email",
    nowMs: FIXED_NOW + RATE_WINDOW_MS - 1,
    windowMs: RATE_WINDOW_MS,
    maxAttempts: RATE_MAX_ATTEMPTS
  });
  assert(!beforeBoundary.allowed, "rate limit reopened before the exact window boundary");

  const atBoundary = await consumeAuthRateLimit(DB, {
    subjectHash,
    scope: "login_email",
    nowMs: FIXED_NOW + RATE_WINDOW_MS,
    windowMs: RATE_WINDOW_MS,
    maxAttempts: RATE_MAX_ATTEMPTS
  });
  assert(
    atBoundary.allowed && atBoundary.attemptCount === 1,
    "rate limit did not reset exactly at the window boundary"
  );

  const stored = await DB.prepare(
    "SELECT attempt_count, window_started_at_ms FROM auth_rate_limit_buckets " +
    "WHERE subject_hash = ? AND scope = ?"
  ).bind(subjectHash, "login_email").first();
  assert(
    stored && Number(stored.attempt_count) === 1 &&
    Number(stored.window_started_at_ms) === FIXED_NOW + RATE_WINDOW_MS,
    "D1 rate-limit row does not reflect the new fixed window"
  );

  return {
    burstRequests: burst.length,
    allowed: allowedCount,
    blocked: blockedCount,
    blockedBeforeBoundary: !beforeBoundary.allowed,
    reopenedAtBoundary: atBoundary.allowed,
    resetAttemptCount: Number(stored.attempt_count)
  };
}

async function runEmailAndSessionContract(DB, suffix) {
  const pending = await createPendingUser(DB, suffix, FIXED_NOW);
  const issuer = createSessionIssuer({ DB, now: () => FIXED_NOW + 1 });

  let pendingSessionRejected = false;
  try {
    await issuer({ userId: pending.userId, deviceLabel: "D1 integration test" });
  } catch (error) {
    pendingSessionRejected = error?.message === "session_issue_rejected";
  }
  assert(pendingSessionRejected, "an unverified pending account received a session");

  const emailService = createEmailVerificationService({
    DB,
    destinationHashKey: DESTINATION_HASH_TEST_KEY,
    now: () => FIXED_NOW
  });
  const issued = await emailService.issueEmailVerification({
    userId: pending.userId,
    emailNormalized: pending.emailNormalized
  });
  assert(
    /^[A-Za-z0-9_-]{43}$/.test(issued.token),
    "email-verification token was not a 256-bit base64url token"
  );

  const challengeHashForAudit = await sha256(issued.token);
  const challengeBeforeVerify = await DB.prepare(
    "SELECT c.user_id, c.purpose, c.destination_hash, c.expires_at_ms, " +
    "c.consumed_at_ms, u.email_normalized, u.account_status, u.email_verified_at_ms " +
    "FROM auth_challenges AS c INNER JOIN users AS u ON u.user_id = c.user_id " +
    "WHERE c.challenge_hash = ?"
  ).bind(challengeHashForAudit).first();
  const testKeyBytes = new Uint8Array(32);
  const hmacKey = await crypto.subtle.importKey(
    "raw", testKeyBytes, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]
  );
  const emailBytes = new TextEncoder().encode(pending.emailNormalized);
  const expectedDestinationHash = new Uint8Array(
    await crypto.subtle.sign("HMAC", hmacKey, emailBytes)
  );
  emailBytes.fill(0);
  const preVerifyDiagnostics = {
    challengeFound: Boolean(challengeBeforeVerify),
    userMatches: challengeBeforeVerify?.user_id === pending.userId,
    emailMatches: challengeBeforeVerify?.email_normalized === pending.emailNormalized,
    pendingAccount: challengeBeforeVerify?.account_status === "pending",
    notYetConsumed: challengeBeforeVerify?.consumed_at_ms == null,
    notExpired: Number(challengeBeforeVerify?.expires_at_ms) > FIXED_NOW + 1,
    destinationHashMatches: equalBytes(
      challengeBeforeVerify?.destination_hash, expectedDestinationHash
    ),
    destinationHashBytes: bytesOf(challengeBeforeVerify?.destination_hash)?.byteLength ?? null
  };
  const batchDiagnostics = [];
  const tracedDB = {
    prepare(sql) { return DB.prepare(sql); },
    async batch(statements) {
      const results = await DB.batch(statements);
      batchDiagnostics.push(results.map(result => ({
        success: result?.success ?? null,
        changes: result?.meta?.changes ?? null
      })));
      return results;
    }
  };
  const verificationService = createEmailVerificationService({
    DB: tracedDB,
    destinationHashKey: DESTINATION_HASH_TEST_KEY,
    now: () => FIXED_NOW + 1
  });
  const concurrentResults = await Promise.all([
    verificationService.verifyEmailVerification({ token: issued.token }),
    verificationService.verifyEmailVerification({ token: issued.token })
  ]);
  const successCount = concurrentResults.filter(item => item.ok).length;
  const rejectionCount = concurrentResults.length - successCount;
  const verificationOutcomes = concurrentResults.map(item => ({
    ok: Boolean(item?.ok),
    code: item?.code || null
  }));
  assert(
    successCount === 1 && rejectionCount === 1,
    "concurrent verification must activate exactly once; observed " +
    successCount + " successes / " + rejectionCount + " rejections: " +
    JSON.stringify({
      outcomes: verificationOutcomes,
      preVerify: preVerifyDiagnostics,
      batchResults: batchDiagnostics
    })
  );

  const replay = await verificationService.verifyEmailVerification({ token: issued.token });
  assert(!replay.ok, "a consumed email-verification token was accepted on replay");

  const account = await DB.prepare(
    "SELECT account_status, email_verified_at_ms FROM users WHERE user_id = ?"
  ).bind(pending.userId).first();
  assert(
    account?.account_status === "active" &&
    Number(account.email_verified_at_ms) === FIXED_NOW + 1,
    "successful verification did not activate the exact pending account"
  );

  const personalTenantCount = await DB.prepare(
    "SELECT COUNT(*) AS tenant_count FROM tenants " +
    "WHERE owner_user_id = ? AND tenant_type = 'personal' AND tenant_status <> 'deleted'"
  ).bind(pending.userId).first();
  assert(Number(personalTenantCount?.tenant_count) === 1,
    "successful verification must create exactly one personal tenant");
  const ownerMembership = await DB.prepare(
    "SELECT t.tenant_id, t.tenant_status, m.member_role, m.membership_status " +
    "FROM tenants AS t INNER JOIN tenant_memberships AS m ON m.tenant_id = t.tenant_id " +
    "WHERE t.owner_user_id = ? AND t.tenant_type = 'personal' AND t.tenant_status = 'active' " +
    "AND m.user_id = ?"
  ).bind(pending.userId, pending.userId).first();
  assert(ownerMembership?.tenant_id && ownerMembership.tenant_status === "active" &&
    ownerMembership.member_role === "owner" && ownerMembership.membership_status === "active",
    "personal tenant must have its active owner membership");
  let duplicatePersonalTenantRejected = false;
  try {
    await DB.prepare(
      "INSERT INTO tenants (tenant_id, tenant_type, display_name, owner_user_id, " +
      "tenant_status, created_at_ms, updated_at_ms) VALUES (?, 'personal', ?, ?, 'active', ?, ?)"
    ).bind(crypto.randomUUID(), "Duplicate", pending.userId, FIXED_NOW + 2, FIXED_NOW + 2).run();
  } catch {
    duplicatePersonalTenantRejected = true;
  }
  assert(duplicatePersonalTenantRejected,
    "D1 must reject a second non-deleted personal tenant for the same owner");

  const challengeHash = await sha256(issued.token);
  const challenge = await DB.prepare(
    "SELECT consumed_at_ms, destination_hash FROM auth_challenges " +
    "WHERE challenge_hash = ? AND purpose = 'email_verification'"
  ).bind(challengeHash).first();
  assert(
    challenge && Number(challenge.consumed_at_ms) === FIXED_NOW + 1,
    "successful verification did not consume the challenge"
  );

  const session = await issuer({
    userId: pending.userId,
    deviceLabel: "HalDo local D1 test"
  });
  const cookieMatch = session.setCookie.match(
    /^__Host-haldo_session=([A-Za-z0-9_-]{43}); (.+)$/
  );
  assert(cookieMatch, "session cookie did not use the __Host- 256-bit format");
  assert(
    cookieMatch[2] === "Path=/; Max-Age=43200; Secure; HttpOnly; SameSite=Lax",
    "session cookie attributes were incomplete or changed"
  );
  assert(/^[A-Za-z0-9_-]{43}$/.test(session.csrfToken), "CSRF token was malformed");

  const storedSession = await DB.prepare(
    "SELECT session_token_hash, csrf_token_hash, device_label, expires_at_ms " +
    "FROM sessions WHERE user_id = ?"
  ).bind(pending.userId).first();
  assert(storedSession, "active verified user did not receive a D1 session");
  assert(
    equalBytes(storedSession.session_token_hash, await sha256(cookieMatch[1])),
    "D1 session token hash does not match the cookie token"
  );
  assert(
    equalBytes(storedSession.csrf_token_hash, await sha256(session.csrfToken)),
    "D1 CSRF hash does not match the returned CSRF token"
  );
  assert(
    storedSession.device_label === "HalDo local D1 test" &&
    Number(storedSession.expires_at_ms) === FIXED_NOW + 1 + 43_200_000,
    "D1 session metadata does not match the bounded session policy"
  );

  // Force the tenant insert (the third verification statement) to fail.
  // D1 must roll back both the account activation and challenge consumption.
  const rollbackUser = await createPendingUser(DB, suffix + "-tenant-rollback", FIXED_NOW);
  const rollbackIssue = await emailService.issueEmailVerification({
    userId: rollbackUser.userId,
    emailNormalized: rollbackUser.emailNormalized
  });
  const rollbackTrigger = "test_fail_personal_tenant_" + suffix;
  await DB.prepare(
    "CREATE TRIGGER " + rollbackTrigger +
    " BEFORE INSERT ON tenants WHEN NEW.owner_user_id = '" + rollbackUser.userId + "'" +
    " BEGIN SELECT RAISE(ABORT, 'synthetic_personal_tenant_failure'); END"
  ).run();
  const rollbackService = createEmailVerificationService({
    DB,
    destinationHashKey: DESTINATION_HASH_TEST_KEY,
    now: () => FIXED_NOW + 1
  });
  let tenantProvisioningFailureObserved = false;
  try {
    await rollbackService.verifyEmailVerification({ token: rollbackIssue.token });
  } catch {
    tenantProvisioningFailureObserved = true;
  }
  await DB.prepare("DROP TRIGGER " + rollbackTrigger).run();
  assert(tenantProvisioningFailureObserved,
    "synthetic personal-tenant failure must not be reported as success");
  const rollbackAccount = await DB.prepare(
    "SELECT account_status, email_verified_at_ms FROM users WHERE user_id = ?"
  ).bind(rollbackUser.userId).first();
  const rollbackChallengeHash = await sha256(rollbackIssue.token);
  const rollbackChallenge = await DB.prepare(
    "SELECT consumed_at_ms FROM auth_challenges WHERE challenge_hash = ?"
  ).bind(rollbackChallengeHash).first();
  assert(rollbackAccount?.account_status === "pending" &&
    rollbackAccount.email_verified_at_ms == null &&
    rollbackChallenge?.consumed_at_ms == null,
    "failed tenant insert must roll back challenge consumption and account activation");
  const tenantRetry = await rollbackService.verifyEmailVerification({ token: rollbackIssue.token });
  assert(tenantRetry.ok === true && tenantRetry.userId === rollbackUser.userId,
    "the same verification token must retry successfully after removing the failing trigger");
  const retryTenant = await DB.prepare(
    "SELECT t.tenant_id, m.member_role, m.membership_status " +
    "FROM tenants AS t INNER JOIN tenant_memberships AS m ON m.tenant_id = t.tenant_id " +
    "WHERE t.owner_user_id = ? AND t.tenant_type = 'personal'"
  ).bind(rollbackUser.userId).first();
  assert(retryTenant?.tenant_id && retryTenant.member_role === "owner" &&
    retryTenant.membership_status === "active",
    "retry must create the personal tenant and its active owner membership");

  // A legacy or inconsistent pending account may already own a personal
  // tenant. Verification must reject before consuming the challenge or
  // activating the account; a zero-row tenant INSERT is not a D1 rollback.
  const existingTenantUser = await createPendingUser(
    DB, suffix + "-existing-personal-tenant", FIXED_NOW
  );
  const existingTenantId = crypto.randomUUID();
  await DB.prepare(
    "UPDATE users SET account_status = 'active', email_verified_at_ms = ?, " +
    "updated_at_ms = ? WHERE user_id = ?"
  ).bind(FIXED_NOW + 1, FIXED_NOW + 1, existingTenantUser.userId).run();
  await DB.prepare(
    "INSERT INTO tenants (tenant_id, tenant_type, display_name, owner_user_id, " +
    "tenant_status, created_at_ms, updated_at_ms) VALUES (?, 'personal', ?, ?, 'active', ?, ?)"
  ).bind(
    existingTenantId, "Existing personal tenant", existingTenantUser.userId,
    FIXED_NOW + 1, FIXED_NOW + 1
  ).run();
  await DB.prepare(
    "UPDATE users SET account_status = 'pending', email_verified_at_ms = NULL, " +
    "updated_at_ms = ? WHERE user_id = ?"
  ).bind(FIXED_NOW + 2, existingTenantUser.userId).run();
  const existingTenantIssue = await emailService.issueEmailVerification({
    userId: existingTenantUser.userId,
    emailNormalized: existingTenantUser.emailNormalized
  });
  const existingTenantService = createEmailVerificationService({
    DB,
    destinationHashKey: DESTINATION_HASH_TEST_KEY,
    now: () => FIXED_NOW + 3
  });
  const existingTenantResult = await existingTenantService.verifyEmailVerification({
    token: existingTenantIssue.token
  });
  const existingTenantAccount = await DB.prepare(
    "SELECT account_status, email_verified_at_ms FROM users WHERE user_id = ?"
  ).bind(existingTenantUser.userId).first();
  const existingTenantChallengeHash = await sha256(existingTenantIssue.token);
  const existingTenantChallenge = await DB.prepare(
    "SELECT consumed_at_ms FROM auth_challenges WHERE challenge_hash = ?"
  ).bind(existingTenantChallengeHash).first();
  const existingTenantCount = await DB.prepare(
    "SELECT COUNT(*) AS tenant_count FROM tenants WHERE owner_user_id = ? " +
    "AND tenant_type = 'personal' AND tenant_status <> 'deleted'"
  ).bind(existingTenantUser.userId).first();
  assert(!existingTenantResult.ok &&
    existingTenantAccount?.account_status === "pending" &&
    existingTenantAccount.email_verified_at_ms == null &&
    existingTenantChallenge?.consumed_at_ms == null &&
    Number(existingTenantCount?.tenant_count) === 1,
    "existing personal tenant must not allow partial challenge consumption or account activation");

  const expiredUser = await createPendingUser(DB, suffix + "-expired", FIXED_NOW);
  const expiredIssue = await emailService.issueEmailVerification({
    userId: expiredUser.userId,
    emailNormalized: expiredUser.emailNormalized
  });
  const expiredService = createEmailVerificationService({
    DB,
    destinationHashKey: DESTINATION_HASH_TEST_KEY,
    now: () => FIXED_NOW + EMAIL_VERIFICATION_POLICY.lifetimeMs
  });
  const expiredResult = await expiredService.verifyEmailVerification({
    token: expiredIssue.token
  });
  assert(!expiredResult.ok, "an expired email-verification token was accepted");
  const expiredAccount = await DB.prepare(
    "SELECT account_status, email_verified_at_ms FROM users WHERE user_id = ?"
  ).bind(expiredUser.userId).first();
  assert(
    expiredAccount?.account_status === "pending" &&
    expiredAccount.email_verified_at_ms == null,
    "an expired challenge changed the pending account"
  );

  const challengeSchema = await DB.prepare(
    "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?"
  ).bind("auth_challenges").first();
  assert(
    typeof challengeSchema?.sql === "string" &&
    !/\b(email|raw_token|token_value)\b/i.test(challengeSchema.sql),
    "auth_challenges schema must not contain raw email or token columns"
  );

  return {
    pendingSessionRejected,
    concurrentVerificationSuccesses: successCount,
    concurrentVerificationRejections: rejectionCount,
    replayRejected: !replay.ok,
    expiredChallengeRejected: !expiredResult.ok,
    accountActivated: account.account_status === "active",
    exactlyOnePersonalTenant: Number(personalTenantCount.tenant_count) === 1,
    personalTenantOwnerMembership: ownerMembership.member_role === "owner" &&
      ownerMembership.membership_status === "active",
    duplicatePersonalTenantRejected,
    tenantProvisioningFailureRolledBack: tenantProvisioningFailureObserved &&
      rollbackAccount.account_status === "pending" && rollbackChallenge.consumed_at_ms == null,
    tenantProvisioningRetrySucceeded: tenantRetry.ok === true && Boolean(retryTenant?.tenant_id),
    existingPersonalTenantDoesNotPartiallyActivate: !existingTenantResult.ok &&
      existingTenantAccount.account_status === "pending" &&
      existingTenantAccount.email_verified_at_ms == null &&
      existingTenantChallenge.consumed_at_ms == null &&
      Number(existingTenantCount.tenant_count) === 1,
    sessionStoredAsHashes: true,
    sessionCookiePolicyVerified: true,
    challengeSchemaHasNoRawEmailOrToken: true
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
      return json(404, { ok: false, code: "local_test_only" });
    }
    if (url.pathname === "/health" && request.method === "GET") {
      try {
        await env.DB.prepare("SELECT 1 AS ready").first();
        return json(200, {
          ok: true,
          service: "haldo-identity-d1-integration",
          localDatabase: true
        });
      } catch {
        return json(503, { ok: false, code: "local_d1_unavailable" });
      }
    }
    if (url.pathname !== "/run" || request.method !== "POST") {
      return json(404, { ok: false, code: "not_found" });
    }
    if (!env.DB || typeof env.DB.prepare !== "function" ||
        typeof env.DB.batch !== "function") {
      return json(503, { ok: false, code: "d1_binding_unavailable" });
    }

    try {
      const suffix = crypto.randomUUID().replace(/-/g, "");
      const rateLimit = await runRateLimitContract(env.DB, suffix);
      const identity = await runEmailAndSessionContract(env.DB, suffix);
      return json(200, { ok: true, rateLimit, identity });
    } catch (error) {
      return json(500, {
        ok: false,
        code: "identity_d1_integration_failed",
        detail: String(error?.message || error).slice(0, 500)
      });
    }
  }
};
