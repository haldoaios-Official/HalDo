/*
 * Local-only D1 integration fixture for HalDo identity primitives.
 * Diagnostic output includes result flags and counts only, never raw bearer data.
 * This module is used only by the Wrangler test runner. It imports the
 * Worker to exercise feature-gated HTTP routes against local D1 and a fake
 * mail binding; it is never imported by the production Worker.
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
import haldoWorker from "../worker/index.js";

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
assert.equal = (actual, expected, message) => {
  if (!Object.is(actual, expected)) {
    throw new Error(message || "assert_equal_failed");
  }
};
assert.deepEqual = (actual, expected, message) => {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(message || "assert_deep_equal_failed");
  }
};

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


async function runIdentityHttpContract(DB, suffix) {
  const deliveryMessages = [];
  const deliveryToken = "haldo-local-email-delivery-token-not-for-production-2027";
  let d1Calls = 0;
  const tracedDB = {
    prepare(sql) {
      d1Calls += 1;
      return DB.prepare(sql);
    },
    batch(statements) {
      d1Calls += 1;
      return DB.batch(statements);
    }
  };
  const runtimeEnv = {
    DB: tracedDB,
    HALDO_IDENTITY_ENABLED: "true",
    HALDO_AUTH_RATE_LIMIT_SECRET: RATE_LIMIT_TEST_SECRET,
    HALDO_IDENTITY_DESTINATION_HASH_KEY: DESTINATION_HASH_TEST_KEY,
    IDENTITY_EMAIL_DELIVERY_TOKEN: deliveryToken,
    IDENTITY_EMAIL_DELIVERY: {
      async fetch(request) {
        assert(request.method === "POST", "email delivery must use POST");
        assert(request.url === "https://identity-email-delivery.internal/v1/verification",
          "email delivery must use the dedicated internal endpoint");
        assert(request.headers.get("Authorization") === "Bearer " + deliveryToken,
          "email delivery must authenticate with its server-side binding secret");
        const message = await request.json();
        assert(typeof message.email === "string" &&
          /^[A-Za-z0-9_-]{43}$/.test(message.token),
          "mail adapter must receive a normalized destination and opaque verification token");
        deliveryMessages.push(message);
        return new Response(null, {
          status: message.email.includes("mail-failure-") ? 503 : 202
        });
      }
    }
  };

  async function call(path, payload, options = {}) {
    const headers = {
      "Content-Type": options.contentType || "application/json",
      "CF-Connecting-IP": options.ip || "192.0.2.44"
    };
    if (options.origin !== null) headers.Origin = options.origin || "https://haldo-identity-test.example";
    const request = new Request(
      "https://haldo-identity-test.example/api/haldo/account/v1" + path,
      {
        method: options.method || "POST",
        headers,
        body: options.rawBody !== undefined
          ? options.rawBody
          : payload === undefined ? undefined : JSON.stringify(payload)
      }
    );
    try {
      return {
        request,
        response: await haldoWorker.fetch(request, options.env || runtimeEnv)
      };
    } catch (error) {
      throw new Error("identity_http_route_" + path + "_fetch_failed: " +
        String(error?.stack || error?.message || error));
    }
  }

  const envWithoutDelivery = { ...runtimeEnv };
  delete envWithoutDelivery.IDENTITY_EMAIL_DELIVERY;
  delete envWithoutDelivery.IDENTITY_EMAIL_DELIVERY_TOKEN;
  const noDeliveryEmail = "no-delivery-" + suffix + "@example.test";
  const noDelivery = await call("/register", {
    email: noDeliveryEmail,
    displayName: "Delivery Not Configured",
    password: "HalDo local identity route password 2027!"
  }, { env: envWithoutDelivery });
  assert.equal(noDelivery.response.status, 503,
    "registration must fail closed when no internal mail delivery binding exists");
  assert.deepEqual(await noDelivery.response.json(), {
    ok: false, code: "identity_delivery_not_configured"
  });
  const noDeliveryUser = await DB.prepare(
    "SELECT user_id FROM users WHERE email_normalized = ?"
  ).bind(noDeliveryEmail).first();
  assert.equal(noDeliveryUser, null,
    "missing email delivery configuration must not create a pending account");
  assert.equal(deliveryMessages.length, 0,
    "missing email delivery configuration must not invoke a delivery adapter");

  const shortPasswordEmail = "short-password-" + suffix + "@example.test";
  const shortPassword = await call("/register", {
    email: shortPasswordEmail, displayName: "Short Password", password: "too-short"
  });
  assert.equal(shortPassword.response.status, 400,
    "registration must reject passwords shorter than 12 UTF-8 bytes");
  const shortPasswordUser = await DB.prepare(
    "SELECT user_id FROM users WHERE email_normalized = ?"
  ).bind(shortPasswordEmail).first();
  assert.equal(shortPasswordUser, null,
    "short passwords must not create pending accounts");

  const email = "identity-route-" + suffix + "@example.test";
  const password = "HalDo local identity route password 2027!";
  const registration = await call("/register", {
    email: "  " + email.toUpperCase() + "  ",
    displayName: "Identity Route Test",
    password
  });
  assert.equal(registration.response.status, 202,
    "registration must return the generic verification response");
  assert.deepEqual(await registration.response.json(), {
    ok: true, code: "verification_if_eligible"
  });
  assert.equal(deliveryMessages.length, 1, "new pending accounts should enqueue one verification delivery");
  assert.equal(deliveryMessages[0].email, email, "email addresses must be normalized before storage and delivery");

  const pending = await DB.prepare(
    "SELECT user_id, account_status, email_verified_at_ms FROM users WHERE email_normalized = ?"
  ).bind(email).first();
  const credential = await DB.prepare(
    "SELECT password_hash, password_hash_scheme, password_hash_version " +
    "FROM user_credentials WHERE user_id = ?"
  ).bind(pending?.user_id).first();
  assert(pending?.user_id && pending.account_status === "pending" &&
    pending.email_verified_at_ms == null,
    "registration must create a pending account without verifying it");
  assert(credential?.password_hash_scheme === "argon2id" &&
    Number(credential.password_hash_version) === 1 &&
    typeof credential.password_hash === "string" && !credential.password_hash.includes(password),
    "registration must store only the managed Argon2id credential hash");
  const pendingTenant = await DB.prepare(
    "SELECT COUNT(*) AS count FROM tenants WHERE owner_user_id = ?"
  ).bind(pending.user_id).first();
  const pendingSessions = await DB.prepare(
    "SELECT COUNT(*) AS count FROM sessions WHERE user_id = ?"
  ).bind(pending.user_id).first();
  assert(Number(pendingTenant?.count) === 0 && Number(pendingSessions?.count) === 0,
    "pending registration must not create an active tenant or session");

  const duplicate = await call("/register", { email, displayName: "Duplicate Attempt", password });
  assert.equal(duplicate.response.status, 202);
  assert.deepEqual(await duplicate.response.json(), {
    ok: true, code: "verification_if_eligible"
  });
  assert.equal(deliveryMessages.length, 1,
    "duplicate registration must not create another account or send another verification mail");
  const duplicateCount = await DB.prepare(
    "SELECT COUNT(*) AS count FROM users WHERE email_normalized = ?"
  ).bind(email).first();
  assert.equal(Number(duplicateCount?.count), 1);

  const cooldownResend = await call("/email/resend", { email });
  assert.equal(cooldownResend.response.status, 202);
  assert.deepEqual(await cooldownResend.response.json(), {
    ok: true, code: "verification_if_eligible"
  });
  assert.equal(deliveryMessages.length, 1,
    "resend cooldown must suppress a second challenge and mail delivery");

  const token = deliveryMessages[0].token;
  const verification = await call("/email/verify", { token });
  assert.equal(verification.response.status, 200);
  assert.deepEqual(await verification.response.json(), {
    ok: true, code: "email_verified"
  });
  const activated = await DB.prepare(
    "SELECT account_status, email_verified_at_ms FROM users WHERE user_id = ?"
  ).bind(pending.user_id).first();
  const tenant = await DB.prepare(
    "SELECT t.tenant_id, t.tenant_status, m.member_role, m.membership_status " +
    "FROM tenants AS t INNER JOIN tenant_memberships AS m ON m.tenant_id = t.tenant_id " +
    "WHERE t.owner_user_id = ? AND t.tenant_type = 'personal'"
  ).bind(pending.user_id).first();
  assert(activated?.account_status === "active" && activated.email_verified_at_ms != null,
    "email verification must activate the pending account");
  assert(tenant?.tenant_id && tenant.tenant_status === "active" &&
    tenant.member_role === "owner" && tenant.membership_status === "active",
    "email verification must create the personal tenant and active owner membership");

  const replay = await call("/email/verify", { token });
  assert.equal(replay.response.status, 400,
    "a consumed one-time verification token must be rejected on replay");
  assert.deepEqual(await replay.response.json(), {
    ok: false, code: "verification_rejected"
  });

  const login = await call("/login", {
    email, password, deviceLabel: "Local identity API test"
  });
  assert.equal(login.response.status, 200, "verified account must be able to log in");
  assert.deepEqual(await login.response.json(), {
    ok: true, code: "authenticated"
  });
  const cookieParts = typeof login.response.headers.getSetCookie === "function"
    ? login.response.headers.getSetCookie()
    : (login.response.headers.get("set-cookie") || "")
      .split(/,\s*(?=__Host-haldo_)/).filter(Boolean);
  assert.equal(cookieParts.length, 2, "login must set both the HttpOnly session cookie and readable CSRF cookie");
  const sessionMatch = cookieParts.find(value => value.startsWith("__Host-haldo_session="))?.match(
    /^__Host-haldo_session=([A-Za-z0-9_-]{43}); Path=\/; Max-Age=43200; Secure; HttpOnly; SameSite=Lax$/
  );
  const csrfMatch = cookieParts.find(value => value.startsWith("__Host-haldo_csrf="))?.match(
    /^__Host-haldo_csrf=([A-Za-z0-9_-]{43}); Path=\/; Max-Age=43200; Secure; SameSite=Lax$/
  );
  assert(sessionMatch && csrfMatch, "login cookies must retain the documented __Host- attributes");
  const storedSession = await DB.prepare(
    "SELECT session_token_hash, csrf_token_hash FROM sessions WHERE user_id = ?"
  ).bind(pending.user_id).first();
  assert(storedSession &&
    equalBytes(storedSession.session_token_hash, await sha256(sessionMatch[1])) &&
    equalBytes(storedSession.csrf_token_hash, await sha256(csrfMatch[1])),
    "D1 must store only SHA-256 hashes of the issued session and CSRF tokens");
  const loginJson = await login.response.clone().json();
  assert(!JSON.stringify(loginJson).includes(sessionMatch[1]) &&
    !JSON.stringify(loginJson).includes(csrfMatch[1]),
    "login response JSON must never expose bearer tokens");

  const wrongPassword = await call("/login", { email, password: password + "!" });
  const unknownAccount = await call("/login", {
    email: "unknown-" + suffix + "@example.test", password
  });
  assert.equal(wrongPassword.response.status, 401);
  assert.equal(unknownAccount.response.status, 401);
  assert.deepEqual(await wrongPassword.response.json(), GENERIC_AUTH_REJECTION_FOR_TEST);
  assert.deepEqual(await unknownAccount.response.json(), GENERIC_AUTH_REJECTION_FOR_TEST);

  const failedMailEmail = "mail-failure-" + suffix + "@example.test";
  const failedMail = await call("/register", {
    email: failedMailEmail, displayName: "Delivery Failure", password
  });
  assert.equal(failedMail.response.status, 202,
    "mail-provider failure must not disclose account eligibility or claim confirmed delivery");
  assert.deepEqual(await failedMail.response.json(), {
    ok: true, code: "verification_if_eligible"
  });
  const failedMailUser = await DB.prepare(
    "SELECT user_id, account_status FROM users WHERE email_normalized = ?"
  ).bind(failedMailEmail).first();
  assert(failedMailUser?.user_id && failedMailUser.account_status === "pending",
    "delivery failure must leave the account pending and recoverable by a later resend");
  const pendingLogin = await call("/login", { email: failedMailEmail, password });
  assert.equal(pendingLogin.response.status, 401,
    "a pending account must not receive a session even when the mail service fails");

  const beforeOversized = d1Calls;
  const oversized = await call("/register", undefined, {
    rawBody: "{" + "x".repeat(9 * 1024) + "}"
  });
  assert.equal(oversized.response.status, 413,
    "streamed request bodies above 8 KiB must be rejected");
  assert.equal(d1Calls, beforeOversized,
    "oversized registration bodies must be rejected before any D1 operation");

  const beforeForeign = d1Calls;
  const foreign = await call("/register", {
    email: "foreign-" + suffix + "@example.test", password
  }, { origin: "https://attacker.example" });
  assert.equal(foreign.response.status, 403);
  assert.equal(foreign.request.bodyUsed, false,
    "cross-origin requests must be rejected before consuming credentials");
  assert.equal(d1Calls, beforeForeign,
    "cross-origin requests must be rejected before any D1 operation");

  return {
    registrationCreatesPendingHashOnlyAccount: true,
    shortPasswordRejectedBeforeAccountCreation: true,
    duplicateRegistrationDoesNotCreateSecondAccount: true,
    registrationDeliveryAndResendCooldownVerified: true,
    missingDeliveryBindingFailsBeforeAccountCreation: true,
    verificationActivatesAndCreatesPersonalTenant: true,
    verificationReplayRejected: true,
    loginIssuesSessionAndCsrfCookiesAsHashes: true,
    wrongAndUnknownAccountLoginUseGenericRejection: true,
    deliveryFailureRemainsPendingAndGeneric: true,
    oversizedBodyRejectedBeforeD1: true,
    foreignOriginRejectedBeforeBodyAndD1: true
  };
}

const GENERIC_AUTH_REJECTION_FOR_TEST = {
  ok: false,
  code: "authentication_rejected"
};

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
      const identityRoutes = await runIdentityHttpContract(env.DB, suffix);
      return json(200, { ok: true, rateLimit, identity, identityRoutes });
    } catch (error) {
      return json(500, {
        ok: false,
        code: "identity_d1_integration_failed",
        detail: String(error?.stack || error?.message || error).slice(0, 1200)
      });
    }
  }
};
