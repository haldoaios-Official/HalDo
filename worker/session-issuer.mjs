/*
 * HalDo Account Identity — isolated session issuance primitive.
 * This module does not authenticate credentials or expose an HTTP route.
 * Call it only after a separate password/passkey/MFA verifier succeeds.
 */
const SESSION_COOKIE_NAME = "__Host-haldo_session";
const SESSION_LIFETIME_MS = 12 * 60 * 60 * 1000;
const SESSION_LIFETIME_SECONDS = SESSION_LIFETIME_MS / 1000;
const TOKEN_BYTES = 32;
const MAX_DEVICE_LABEL_CHARS = 120;
const encoder = new TextEncoder();
const INSERT_SESSION_SQL =
  "INSERT INTO sessions (" +
  "session_id, user_id, session_token_hash, csrf_token_hash, " +
  "created_at_ms, expires_at_ms, last_seen_at_ms, device_label" +
  ") SELECT ?, user_id, ?, ?, ?, ?, ?, ? FROM users " +
  "WHERE user_id = ? AND account_status = 'active' " +
  "AND email_verified_at_ms IS NOT NULL";
function base64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function createOpaqueToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(TOKEN_BYTES));
  try { return base64Url(bytes); } finally { bytes.fill(0); }
}
async function hashToken(token) {
  const bytes = encoder.encode(token);
  try { return new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)); }
  finally { bytes.fill(0); }
}
function validateUserId(userId) {
  if (typeof userId !== "string" || userId.trim().length === 0 ||
      userId.length > 128 || /[\u0000-\u001f\u007f]/.test(userId)) {
    throw new TypeError("session_user_id_invalid");
  }
}
function normalizeDeviceLabel(value) {
  if (value === undefined) return "";
  if (typeof value !== "string" || /[\u0000-\u001f\u007f]/.test(value)) {
    throw new TypeError("session_device_label_invalid");
  }
  const label = value.trim();
  if (Array.from(label).length > MAX_DEVICE_LABEL_CHARS) {
    throw new RangeError("session_device_label_too_large");
  }
  return label;
}
/**
 * Build a session issuer around a Cloudflare D1-compatible database.
 * The injected clock is for deterministic tests; never pass client-controlled time.
 */
export function createSessionIssuer({ DB, now = () => Date.now() } = {}) {
  if (!DB || typeof DB.prepare !== "function" || typeof now !== "function") {
    throw new TypeError("session_issuer_dependencies_invalid");
  }
  return async function issueSession({ userId, deviceLabel } = {}) {
    validateUserId(userId);
    const normalizedDeviceLabel = normalizeDeviceLabel(deviceLabel);
    const createdAtMs = now();
    if (!Number.isSafeInteger(createdAtMs) || createdAtMs < 0) {
      throw new TypeError("session_clock_invalid");
    }
    const expiresAtMs = createdAtMs + SESSION_LIFETIME_MS;
    if (!Number.isSafeInteger(expiresAtMs)) throw new RangeError("session_expiry_invalid");
    const sessionId = crypto.randomUUID();
    const sessionToken = createOpaqueToken();
    const csrfToken = createOpaqueToken();
    const sessionTokenHash = await hashToken(sessionToken);
    const csrfTokenHash = await hashToken(csrfToken);
    const result = await DB.prepare(INSERT_SESSION_SQL).bind(
      sessionId, sessionTokenHash, csrfTokenHash, createdAtMs, expiresAtMs,
      createdAtMs, normalizedDeviceLabel, userId
    ).run();
    // Return no bearer material unless D1 confirms exactly one active, verified user insert.
    if (!result || !result.meta || result.meta.changes !== 1) {
      throw new Error("session_issue_rejected");
    }
    const setCookie =
      SESSION_COOKIE_NAME + "=" + sessionToken +
      "; Path=/; Max-Age=" + SESSION_LIFETIME_SECONDS +
      "; Secure; HttpOnly; SameSite=Lax";
    return Object.freeze({ setCookie, csrfToken, expiresAtMs });
  };
}
export const SESSION_ISSUER_POLICY = Object.freeze({
  cookieName: SESSION_COOKIE_NAME,
  lifetimeMs: SESSION_LIFETIME_MS,
  tokenBytes: TOKEN_BYTES,
  tokenEncoding: "base64url",
  digest: "SHA-256",
  deviceLabelMaxChars: MAX_DEVICE_LABEL_CHARS
});
