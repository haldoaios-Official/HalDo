/*
 * HalDo Account Identity — one-time email verification primitive.
 * No HTTP route or email delivery provider is connected by this module.
 */
const PURPOSE = "email_verification";
const TOKEN_BYTES = 32;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const CHALLENGE_TTL_MS = 30 * 60 * 1000;
const ISSUE_COOLDOWN_MS = 60 * 1000;
const encoder = new TextEncoder();

const SELECT_CHALLENGE_SQL =
  "SELECT c.user_id, c.destination_hash, u.email_normalized " +
  "FROM auth_challenges AS c " +
  "INNER JOIN users AS u ON u.user_id = c.user_id " +
  "WHERE c.challenge_hash = ? AND c.purpose = 'email_verification' " +
  "AND c.consumed_at_ms IS NULL AND c.expires_at_ms > ? " +
  "AND c.destination_hash IS NOT NULL " +
  "AND u.account_status = 'pending' AND u.email_verified_at_ms IS NULL " +
  "LIMIT 1";

const INSERT_CHALLENGE_SQL =
  "INSERT INTO auth_challenges (" +
  "challenge_id, challenge_hash, user_id, purpose, destination_hash, expires_at_ms, created_at_ms" +
  ") SELECT ?, ?, u.user_id, 'email_verification', ?, ?, ? " +
  "FROM users AS u " +
  "WHERE u.user_id = ? AND u.email_normalized = ? " +
  "AND u.account_status = 'pending' AND u.email_verified_at_ms IS NULL " +
  "AND NOT EXISTS (" +
  "SELECT 1 FROM auth_challenges AS previous " +
  "WHERE previous.user_id = u.user_id " +
  "AND previous.purpose = 'email_verification' " +
  "AND previous.created_at_ms > ?" +
  ")";

const CONSUME_CHALLENGE_SQL =
  "UPDATE auth_challenges SET consumed_at_ms = ? " +
  "WHERE challenge_hash = ? AND purpose = 'email_verification' " +
  "AND consumed_at_ms IS NULL AND expires_at_ms > ? " +
  "AND user_id = ? AND destination_hash = ? " +
  "AND NOT EXISTS (" +
  "SELECT 1 FROM tenants AS t WHERE t.owner_user_id = auth_challenges.user_id " +
  "AND t.tenant_type = 'personal' AND t.tenant_status <> 'deleted'" +
  ") AND EXISTS (" +
  "SELECT 1 FROM users AS u WHERE u.user_id = auth_challenges.user_id " +
  "AND u.email_normalized = ? " +
  "AND u.account_status = 'pending' AND u.email_verified_at_ms IS NULL" +
  ")";

const ACTIVATE_USER_SQL =
  "UPDATE users SET email_verified_at_ms = ?, account_status = 'active', updated_at_ms = ? " +
  "WHERE user_id = ? AND email_normalized = ? " +
  "AND account_status = 'pending' AND email_verified_at_ms IS NULL " +
  "AND EXISTS (" +
  "SELECT 1 FROM auth_challenges AS c " +
  "WHERE c.challenge_hash = ? AND c.purpose = 'email_verification' " +
  "AND c.consumed_at_ms = ? AND c.user_id = ? AND c.destination_hash = ?" +
  ")";

const CREATE_PERSONAL_TENANT_SQL =
  "INSERT INTO tenants (" +
  "tenant_id, tenant_type, display_name, owner_user_id, tenant_status, created_at_ms, updated_at_ms" +
  ") SELECT ?, 'personal', " +
  "substr(CASE WHEN length(trim(u.display_name)) > 0 " +
  "THEN trim(u.display_name) ELSE u.email_normalized END, 1, 160), " +
  "u.user_id, 'active', ?, ? FROM users AS u " +
  "WHERE u.user_id = ? AND u.account_status = 'active' " +
  "AND u.email_verified_at_ms = ? " +
  "AND NOT EXISTS (" +
  "SELECT 1 FROM tenants AS t WHERE t.owner_user_id = u.user_id " +
  "AND t.tenant_type = 'personal' AND t.tenant_status <> 'deleted'" +
  ")";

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

function constantTimeBytesEqual(left, right) {
  const a = bytesOf(left);
  const b = bytesOf(right);
  if (!a || !b || a.byteLength !== b.byteLength) return false;
  let difference = 0;
  for (let index = 0; index < a.byteLength; index += 1) {
    difference |= a[index] ^ b[index];
  }
  return difference === 0;
}

function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function createToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
  try {
    return base64Url(bytes);
  } finally {
    bytes.fill(0);
  }
}

async function hashBytes(bytes) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
}

async function hashText(value) {
  const bytes = encoder.encode(value);
  try {
    return await hashBytes(bytes);
  } finally {
    bytes.fill(0);
  }
}

function validateUserId(userId) {
  if (typeof userId !== "string" || userId.trim().length === 0 ||
      userId.length > 128 || /[\u0000-\u001f\u007f]/.test(userId)) {
    throw new TypeError("email_verification_user_id_invalid");
  }
}

function validateNormalizedEmail(emailNormalized) {
  if (typeof emailNormalized !== "string" ||
      emailNormalized.length < 3 || emailNormalized.length > 254 ||
      emailNormalized !== emailNormalized.trim() ||
      emailNormalized !== emailNormalized.toLowerCase() ||
      /[\s\u0000-\u001f\u007f]/.test(emailNormalized)) {
    throw new TypeError("email_verification_email_invalid");
  }
  const at = emailNormalized.indexOf("@");
  if (at < 1 || at !== emailNormalized.lastIndexOf("@") ||
      at === emailNormalized.length - 1) {
    throw new TypeError("email_verification_email_invalid");
  }
}

function validNow(now) {
  return Number.isSafeInteger(now) && now >= 0;
}

function isOneChange(result) {
  return !!(result && result.meta && result.meta.changes === 1);
}

function hasChanges(result) {
  const changes = result?.meta?.changes;
  return Number.isSafeInteger(changes) && changes >= 1;
}

/**
 * Construct the isolated email-verification service.
 * emailNormalized must come from the trusted persisted registration record.
 */
function decodeDestinationHashKey(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(value)) {
    throw new TypeError("email_verification_destination_key_invalid");
  }
  const base64 = value.replace(/-/g, "+").replace(/_/g, "/") + "=";
  const binary = atob(base64);
  if (binary.length !== 32) {
    throw new TypeError("email_verification_destination_key_invalid");
  }
  const bytes = new Uint8Array(32);
  for (let index = 0; index < bytes.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  if (base64Url(bytes) !== value) {
    bytes.fill(0);
    throw new TypeError("email_verification_destination_key_invalid");
  }
  return bytes;
}

export function createEmailVerificationService({
  DB, destinationHashKey, now = () => Date.now()
} = {}) {
  if (!DB || typeof DB.prepare !== "function" ||
      typeof DB.batch !== "function" || typeof now !== "function") {
    throw new TypeError("email_verification_dependencies_invalid");
  }
  const destinationKeyBytes = decodeDestinationHashKey(destinationHashKey);
  let destinationKeyPromise;
  async function hashDestination(emailNormalized) {
    if (!destinationKeyPromise) {
      destinationKeyPromise = crypto.subtle.importKey(
        "raw",
        destinationKeyBytes,
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      ).finally(() => destinationKeyBytes.fill(0));
    }
    const key = await destinationKeyPromise;
    const bytes = encoder.encode(emailNormalized);
    try {
      return new Uint8Array(await crypto.subtle.sign("HMAC", key, bytes));
    } finally {
      bytes.fill(0);
    }
  }

  async function issueEmailVerification({ userId, emailNormalized } = {}) {
    validateUserId(userId);
    validateNormalizedEmail(emailNormalized);
    const createdAtMs = now();
    if (!validNow(createdAtMs)) throw new TypeError("email_verification_clock_invalid");

    const expiresAtMs = createdAtMs + CHALLENGE_TTL_MS;
    if (!Number.isSafeInteger(expiresAtMs)) {
      throw new RangeError("email_verification_expiry_invalid");
    }

    const token = createToken();
    const challengeHash = await hashText(token);
    const destinationHash = await hashDestination(emailNormalized);
    const challengeId = crypto.randomUUID();
    const cooldownFloorMs = Math.max(0, createdAtMs - ISSUE_COOLDOWN_MS);

    const result = await DB.prepare(INSERT_CHALLENGE_SQL).bind(
      challengeId,
      challengeHash,
      destinationHash,
      expiresAtMs,
      createdAtMs,
      userId,
      emailNormalized,
      cooldownFloorMs
    ).run();

    if (!isOneChange(result)) {
      throw new Error("email_verification_issue_rejected");
    }

    // Only the trusted delivery adapter may receive this token. Never expose it
    // in a public registration response, browser storage, logs or analytics.
    return Object.freeze({ token, expiresAtMs });
  }

  async function verifyEmailVerification({ token } = {}) {
    if (typeof token !== "string" || !TOKEN_PATTERN.test(token)) {
      return Object.freeze({ ok: false, code: "verification_rejected" });
    }
    const verifiedAtMs = now();
    if (!validNow(verifiedAtMs)) throw new TypeError("email_verification_clock_invalid");

    const challengeHash = await hashText(token);
    const challenge = await DB.prepare(SELECT_CHALLENGE_SQL)
      .bind(challengeHash, verifiedAtMs)
      .first();

    if (!challenge || typeof challenge.user_id !== "string" ||
        typeof challenge.email_normalized !== "string") {
      return Object.freeze({ ok: false, code: "verification_rejected" });
    }

    try {
      validateNormalizedEmail(challenge.email_normalized);
    } catch {
      return Object.freeze({ ok: false, code: "verification_rejected" });
    }

    const expectedDestinationHash = await hashDestination(challenge.email_normalized);
    if (!constantTimeBytesEqual(expectedDestinationHash, challenge.destination_hash)) {
      return Object.freeze({ ok: false, code: "verification_rejected" });
    }

    // Challenge consumption, account activation and personal-tenant creation
    // commit together. The existing tenant trigger creates the active owner
    // membership in the same D1 transaction.
    const results = await DB.batch([
      DB.prepare(CONSUME_CHALLENGE_SQL).bind(
        verifiedAtMs,
        challengeHash,
        verifiedAtMs,
        challenge.user_id,
        expectedDestinationHash,
        challenge.email_normalized
      ),
      DB.prepare(ACTIVATE_USER_SQL).bind(
        verifiedAtMs,
        verifiedAtMs,
        challenge.user_id,
        challenge.email_normalized,
        challengeHash,
        verifiedAtMs,
        challenge.user_id,
        expectedDestinationHash
      ),
      DB.prepare(CREATE_PERSONAL_TENANT_SQL).bind(
        crypto.randomUUID(),
        verifiedAtMs,
        verifiedAtMs,
        challenge.user_id,
        verifiedAtMs
      )
    ]);

    if (!Array.isArray(results) || results.length !== 3 ||
        !isOneChange(results[0]) || !isOneChange(results[1]) ||
        !hasChanges(results[2])) {
      return Object.freeze({ ok: false, code: "verification_rejected" });
    }

    return Object.freeze({ ok: true, userId: challenge.user_id });
  }

  return Object.freeze({ issueEmailVerification, verifyEmailVerification });
}

export const EMAIL_VERIFICATION_POLICY = Object.freeze({
  purpose: PURPOSE,
  tokenBytes: TOKEN_BYTES,
  tokenEncoding: "base64url",
  digest: "SHA-256",
  destinationHashAlgorithm: "HMAC-SHA-256",
  destinationHashKeyBytes: 32,
  lifetimeMs: CHALLENGE_TTL_MS,
  issueCooldownMs: ISSUE_COOLDOWN_MS,
  oneTimeUse: true
});
