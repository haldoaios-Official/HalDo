/*
 * HalDo Identity — privacy-preserving D1 rate-limit primitives.
 *
 * Callers derive a separate subject hash for each scope and supply
 * route-specific limits. Raw email/IP values are used only as HMAC input;
 * the database receives only a 32-byte keyed digest.
 *
 * This module is a tested foundation. Identity endpoints remain fail-closed
 * until delivery, password hashing, rate-limit secrets and session issuance
 * are configured and reviewed.
 */
const encoder = new TextEncoder();

export const AUTH_RATE_LIMIT_SCOPES = Object.freeze([
  "registration_ip",
  "registration_email",
  "login_ip",
  "login_email",
  "verify_email_ip",
  "verify_email_token",
  "password_reset_ip",
  "password_reset_email",
  "passkey_ip"
]);

const VALID_SCOPES = new Set(AUTH_RATE_LIMIT_SCOPES);

const RATE_LIMIT_UPSERT_SQL = String.raw`
INSERT INTO auth_rate_limit_buckets (
  subject_hash,
  scope,
  window_started_at_ms,
  attempt_count,
  blocked_until_ms,
  created_at_ms,
  updated_at_ms,
  expires_at_ms
) VALUES (?, ?, ?, 1, NULL, ?, ?, ?)
ON CONFLICT(subject_hash, scope) DO UPDATE SET
  window_started_at_ms = CASE
    WHEN auth_rate_limit_buckets.window_started_at_ms + ? <= excluded.updated_at_ms
    THEN excluded.window_started_at_ms
    ELSE auth_rate_limit_buckets.window_started_at_ms
  END,
  attempt_count = CASE
    WHEN auth_rate_limit_buckets.window_started_at_ms + ? <= excluded.updated_at_ms
    THEN 1
    ELSE auth_rate_limit_buckets.attempt_count + 1
  END,
  blocked_until_ms = CASE
    WHEN (
      CASE
        WHEN auth_rate_limit_buckets.window_started_at_ms + ? <= excluded.updated_at_ms
        THEN 1
        ELSE auth_rate_limit_buckets.attempt_count + 1
      END
    ) > ?
    THEN (
      CASE
        WHEN auth_rate_limit_buckets.window_started_at_ms + ? <= excluded.updated_at_ms
        THEN excluded.window_started_at_ms
        ELSE auth_rate_limit_buckets.window_started_at_ms
      END
    ) + ?
    ELSE NULL
  END,
  updated_at_ms = excluded.updated_at_ms,
  expires_at_ms = excluded.expires_at_ms
WHERE auth_rate_limit_buckets.blocked_until_ms IS NULL
   OR auth_rate_limit_buckets.blocked_until_ms <= excluded.updated_at_ms
RETURNING attempt_count, window_started_at_ms, blocked_until_ms
`;

function isPositiveSafeInteger(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function asBytes(value) {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) {
    return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  }
  return null;
}

/**
 * HMAC-SHA-256 domain-separated by HalDo version and scope.
 * The secret must be a server-only binding with at least 256 bits of entropy.
 */
export async function hashAuthRateLimitSubject(secret, scope, subject) {
  if (typeof secret !== "string" || encoder.encode(secret).byteLength < 32) {
    throw new TypeError("auth_rate_limit_secret_invalid");
  }
  if (!VALID_SCOPES.has(scope)) {
    throw new TypeError("auth_rate_limit_scope_invalid");
  }
  if (typeof subject !== "string" || subject.length < 1 || subject.length > 512) {
    throw new TypeError("auth_rate_limit_subject_invalid");
  }

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const message = encoder.encode("haldo-auth-rate-limit-v1\0" + scope + "\0" + subject);
  return new Uint8Array(await crypto.subtle.sign("HMAC", key, message));
}

/**
 * Atomically consumes one attempt in a fixed window.
 * Route handlers keep independent policies for IP, email and challenge scopes.
 */
export async function consumeAuthRateLimit(
  db,
  { subjectHash, scope, nowMs = Date.now(), windowMs, maxAttempts }
) {
  const digest = asBytes(subjectHash);
  if (!db || typeof db.prepare !== "function") {
    throw new TypeError("identity_database_not_configured");
  }
  if (!digest || digest.byteLength !== 32) {
    throw new TypeError("auth_rate_limit_subject_hash_invalid");
  }
  if (!VALID_SCOPES.has(scope)) {
    throw new TypeError("auth_rate_limit_scope_invalid");
  }
  if (!isPositiveSafeInteger(nowMs)) {
    throw new TypeError("auth_rate_limit_clock_invalid");
  }
  if (!isPositiveSafeInteger(windowMs) || windowMs < 1000 || windowMs > 30 * 24 * 60 * 60 * 1000) {
    throw new TypeError("auth_rate_limit_window_invalid");
  }
  if (!isPositiveSafeInteger(maxAttempts) || maxAttempts > 100) {
    throw new TypeError("auth_rate_limit_max_attempts_invalid");
  }

  // Opportunistic indexed cleanup keeps abandoned buckets from accumulating.
  await db.prepare(
    "DELETE FROM auth_rate_limit_buckets WHERE expires_at_ms <= ?"
  ).bind(nowMs).run();

  const row = await db.prepare(RATE_LIMIT_UPSERT_SQL).bind(
    digest,
    scope,
    nowMs,
    nowMs,
    nowMs,
    nowMs + windowMs,
    windowMs,
    windowMs,
    windowMs,
    maxAttempts,
    windowMs,
    windowMs
  ).first();

  if (!row) {
    const blocked = await db.prepare(
      "SELECT attempt_count, window_started_at_ms, blocked_until_ms " +
      "FROM auth_rate_limit_buckets WHERE subject_hash = ? AND scope = ? LIMIT 1"
    ).bind(digest, scope).first();

    const blockedUntilMs = blocked && Number.isSafeInteger(blocked.blocked_until_ms)
      ? blocked.blocked_until_ms
      : null;
    return {
      allowed: false,
      reason: "window_limit_reached",
      attemptCount: blocked?.attempt_count ?? maxAttempts + 1,
      windowEndsAtMs: blockedUntilMs,
      retryAfterMs: blockedUntilMs === null ? null : Math.max(0, blockedUntilMs - nowMs)
    };
  }

  const attemptCount = Number(row.attempt_count);
  const windowStartedAtMs = Number(row.window_started_at_ms);
  const blockedUntilMs = row.blocked_until_ms == null ? null : Number(row.blocked_until_ms);
  const blockedNow = blockedUntilMs !== null && blockedUntilMs > nowMs;

  return {
    allowed: !blockedNow,
    reason: blockedNow ? "window_limit_reached" : "allowed",
    attemptCount,
    windowEndsAtMs: windowStartedAtMs + windowMs,
    retryAfterMs: blockedNow ? blockedUntilMs - nowMs : 0
  };
}
