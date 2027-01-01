/*
 * HalDo Account Identity — gated HTTP routes for the existing D1 identity model.
 * These routes are reachable only when HALDO_IDENTITY_ENABLED === "true".
 * No bindings or activation values are configured by this module.
 */
import {
  consumeAuthRateLimit,
  hashAuthRateLimitSubject
} from "./auth-rate-limit.js";
import { createEmailVerificationService } from "./email-verification.mjs";
import { createSessionIssuer } from "./session-issuer.mjs";

const ACCOUNT_ROOT = "/api/haldo/account/v1";
const MAX_BODY_BYTES = 8 * 1024;
const SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;
const encoder = new TextEncoder();
const JSON_HEADERS = Object.freeze({
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY"
});
const ROUTE_METHODS = Object.freeze({
  "/register": "POST",
  "/email/verify": "POST",
  "/email/resend": "POST",
  "/login": "POST"
});
const RATE_LIMITS = Object.freeze({
  registration_ip: Object.freeze({ windowMs: 15 * 60 * 1000, maxAttempts: 20 }),
  registration_email: Object.freeze({ windowMs: 60 * 60 * 1000, maxAttempts: 4 }),
  login_ip: Object.freeze({ windowMs: 15 * 60 * 1000, maxAttempts: 30 }),
  login_email: Object.freeze({ windowMs: 15 * 60 * 1000, maxAttempts: 8 }),
  verify_email_ip: Object.freeze({ windowMs: 15 * 60 * 1000, maxAttempts: 30 }),
  verify_email_token: Object.freeze({ windowMs: 30 * 60 * 1000, maxAttempts: 5 })
});
const GENERIC_REGISTRATION = Object.freeze({
  ok: true,
  code: "verification_if_eligible"
});
const GENERIC_AUTH_REJECTION = Object.freeze({
  ok: false,
  code: "authentication_rejected"
});

let passwordModulePromise;
let dummyHashPromise;

function json(status, payload, extraHeaders = {}) {
  const headers = new Headers(JSON_HEADERS);
  for (const [name, value] of Object.entries(extraHeaders)) {
    if (name.toLowerCase() === "set-cookie" && Array.isArray(value)) {
      for (const cookie of value) headers.append(name, cookie);
    } else {
      headers.set(name, value);
    }
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

function methodNotAllowed(method) {
  return json(405, { ok: false, code: "method_not_allowed" }, { Allow: method });
}

function originAllowed(request, url) {
  const origin = request.headers.get("Origin");
  return typeof origin === "string" && origin === url.origin;
}

function isPlainObject(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

async function readLimitedJson(request) {
  const contentType = (request.headers.get("Content-Type") || "")
    .split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    return { ok: false, status: 415, code: "content_type_rejected" };
  }

  const declaredLength = request.headers.get("Content-Length");
  if (declaredLength !== null) {
    if (!/^[0-9]{1,10}$/.test(declaredLength) ||
        Number(declaredLength) > MAX_BODY_BYTES) {
      return { ok: false, status: 413, code: "request_too_large" };
    }
  }

  if (!request.body) {
    return { ok: false, status: 400, code: "invalid_request" };
  }

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      if (!(part.value instanceof Uint8Array)) {
        await reader.cancel();
        return { ok: false, status: 400, code: "invalid_request" };
      }
      total += part.value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return { ok: false, status: 413, code: "request_too_large" };
      }
      chunks.push(part.value);
    }
  } catch {
    return { ok: false, status: 400, code: "invalid_request" };
  } finally {
    // Release the request stream even on early size/type rejection. Workerd
    // must not retain a reader lock after the bounded body parser returns.
    try { reader.releaseLock(); } catch {}
  }

  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const value = JSON.parse(source);
    if (!isPlainObject(value)) {
      return { ok: false, status: 400, code: "invalid_request" };
    }
    return { ok: true, value };
  } catch {
    return { ok: false, status: 400, code: "invalid_request" };
  } finally {
    bytes.fill(0);
  }
}

function exactKeys(value, allowed, required) {
  const keys = Object.keys(value);
  return keys.every(key => allowed.includes(key)) &&
    required.every(key => Object.prototype.hasOwnProperty.call(value, key));
}

function normalizeEmail(value) {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (email.length < 3 || email.length > 254 ||
      /[\s\u0000-\u001f\u007f]/.test(email)) return null;
  const at = email.indexOf("@");
  if (at < 1 || at !== email.lastIndexOf("@") || at === email.length - 1) return null;
  return email;
}

function validDisplayName(value) {
  if (value === undefined) return "";
  if (typeof value !== "string" || /[\u0000-\u001f\u007f]/.test(value)) return null;
  const name = value.trim();
  return Array.from(name).length <= 120 ? name : null;
}

function validPassword(value) {
  if (typeof value !== "string" || value.length === 0) return false;
  const bytes = encoder.encode(value);
  const valid = bytes.byteLength >= 12 && bytes.byteLength <= 1024;
  bytes.fill(0);
  return valid;
}

function trustedClientIp(request) {
  // Cloudflare supplies CF-Connecting-IP at its edge. Never accept a client
  // supplied X-Forwarded-For value or a caller-selected rate-limit subject.
  const value = request.headers.get("CF-Connecting-IP");
  if (typeof value !== "string") return null;
  const ip = value.trim();
  if (!ip || ip.length > 64 || /[\s,\u0000-\u001f\u007f]/.test(ip)) return null;
  return ip;
}

function coreBindingsReady(env) {
  return !!(
    env && env.DB && typeof env.DB.prepare === "function" &&
    typeof env.DB.batch === "function" &&
    typeof env.HALDO_AUTH_RATE_LIMIT_SECRET === "string" &&
    encoder.encode(env.HALDO_AUTH_RATE_LIMIT_SECRET).byteLength >= 32 &&
    typeof env.HALDO_IDENTITY_DESTINATION_HASH_KEY === "string" &&
    /^[A-Za-z0-9_-]{43}$/.test(env.HALDO_IDENTITY_DESTINATION_HASH_KEY)
  );
}

function deliveryBindingsReady(env) {
  return !!(
    env && env.IDENTITY_EMAIL_DELIVERY &&
    typeof env.IDENTITY_EMAIL_DELIVERY.fetch === "function" &&
    typeof env.IDENTITY_EMAIL_DELIVERY_TOKEN === "string" &&
    env.IDENTITY_EMAIL_DELIVERY_TOKEN.length >= 32
  );
}

async function consumeScopedLimit(env, scope, subject) {
  const policy = RATE_LIMITS[scope];
  if (!policy) throw new Error("identity_rate_limit_policy_missing");
  const subjectHash = await hashAuthRateLimitSubject(
    env.HALDO_AUTH_RATE_LIMIT_SECRET, scope, subject
  );
  return consumeAuthRateLimit(env.DB, {
    subjectHash,
    scope,
    nowMs: Date.now(),
    windowMs: policy.windowMs,
    maxAttempts: policy.maxAttempts
  });
}

function rateLimited(result, scope) {
  const seconds = Math.max(1, Math.ceil(
    (Number(result.retryAfterMs) || RATE_LIMITS[scope].windowMs) / 1000
  ));
  return json(429, { ok: false, code: "rate_limit_exceeded" }, {
    "Retry-After": String(seconds)
  });
}

async function checkIpLimit(request, env, scope) {
  const ip = trustedClientIp(request);
  if (!ip) return { response: json(503, { ok: false, code: "identity_client_ip_unavailable" }) };
  const result = await consumeScopedLimit(env, scope, ip);
  return result.allowed ? { ip } : { response: rateLimited(result, scope) };
}

async function loadPasswordModule() {
  if (!passwordModulePromise) {
    passwordModulePromise = import("./password-hashing.mjs").catch(error => {
      passwordModulePromise = undefined;
      throw error;
    });
  }
  return passwordModulePromise;
}

function randomBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

async function getDummyPasswordHash(passwordModule) {
  if (!dummyHashPromise) {
    dummyHashPromise = (async () => {
      const bytes = crypto.getRandomValues(new Uint8Array(32));
      let sentinel;
      try {
        sentinel = randomBase64Url(bytes);
        return await passwordModule.hashPassword(sentinel);
      } finally {
        bytes.fill(0);
        sentinel = "";
      }
    })().catch(error => {
      dummyHashPromise = undefined;
      throw error;
    });
  }
  return dummyHashPromise;
}

async function sendVerification(env, email, token) {
  const request = new Request(
    "https://identity-email-delivery.internal/v1/verification",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + env.IDENTITY_EMAIL_DELIVERY_TOKEN
      },
      body: JSON.stringify({ email, token })
    }
  );
  try {
    const response = await env.IDENTITY_EMAIL_DELIVERY.fetch(request);
    return !!response && response.status >= 200 && response.status < 300;
  } catch {
    return false;
  }
}

function genericRegistrationResponse() {
  return json(202, GENERIC_REGISTRATION);
}

async function registerAccount(env, payload) {
  if (!exactKeys(payload, ["email", "displayName", "password"], ["email", "password"])) {
    return json(400, { ok: false, code: "invalid_request" });
  }
  const email = normalizeEmail(payload.email);
  const displayName = validDisplayName(payload.displayName);
  if (!email || displayName === null || !validPassword(payload.password)) {
    return json(400, { ok: false, code: "invalid_request" });
  }
  if (!deliveryBindingsReady(env)) {
    return json(503, { ok: false, code: "identity_delivery_not_configured" }, { "Retry-After": "60" });
  }

  const emailLimit = await consumeScopedLimit(env, "registration_email", email);
  if (!emailLimit.allowed) return rateLimited(emailLimit, "registration_email");

  const passwordModule = await loadPasswordModule();
  const passwordHash = await passwordModule.hashPassword(payload.password);
  const userId = crypto.randomUUID();
  const now = Date.now();
  if (!Number.isSafeInteger(now) || now < 0) {
    return json(503, { ok: false, code: "backend_unavailable" }, { "Retry-After": "60" });
  }

  try {
    const results = await env.DB.batch([
      env.DB.prepare(
        "INSERT INTO users (" +
        "user_id,email_normalized,email_display,display_name,account_status," +
        "email_verified_at_ms,created_at_ms,updated_at_ms" +
        ") VALUES (?,?,?,?, 'pending',NULL,?,?) " +
        "ON CONFLICT(email_normalized) DO NOTHING"
      ).bind(userId, email, email, displayName, now, now),
      env.DB.prepare(
        "INSERT INTO user_credentials (" +
        "user_id,password_hash,password_hash_scheme,password_hash_version," +
        "password_changed_at_ms,created_at_ms" +
        ") VALUES (?,?,'argon2id',1,?,?)"
      ).bind(userId, passwordHash, now, now)
    ]);
    if (!Array.isArray(results) || results.length !== 2 ||
        results[0]?.meta?.changes !== 1 || results[1]?.meta?.changes !== 1) {
      throw new Error("identity_registration_batch_rejected");
    }
  } catch {
    // A duplicate address follows the same public response as a new pending
    // account. Any other D1 failure remains a backend error.
    const existing = await env.DB.prepare(
      "SELECT user_id FROM users WHERE email_normalized = ? LIMIT 1"
    ).bind(email).first();
    if (existing && typeof existing.user_id === "string") return genericRegistrationResponse();
    return json(503, { ok: false, code: "backend_unavailable" }, { "Retry-After": "60" });
  }

  try {
    const service = createEmailVerificationService({
      DB: env.DB,
      destinationHashKey: env.HALDO_IDENTITY_DESTINATION_HASH_KEY
    });
    const issued = await service.issueEmailVerification({ userId, emailNormalized: email });
    await sendVerification(env, email, issued.token);
  } catch {
    // The pending account is deliberately retained. A later resend may recover
    // delivery; never claim that a message was actually delivered.
  }
  return genericRegistrationResponse();
}

async function verifyEmail(env, payload) {
  if (!exactKeys(payload, ["token"], ["token"]) ||
      typeof payload.token !== "string" || payload.token.length > 128) {
    return json(400, { ok: false, code: "verification_rejected" });
  }
  const tokenSubject = payload.token.length > 0 ? payload.token : "missing-token";
  const tokenLimit = await consumeScopedLimit(env, "verify_email_token", tokenSubject);
  if (!tokenLimit.allowed) return rateLimited(tokenLimit, "verify_email_token");

  const service = createEmailVerificationService({
    DB: env.DB,
    destinationHashKey: env.HALDO_IDENTITY_DESTINATION_HASH_KEY
  });
  const result = await service.verifyEmailVerification({ token: payload.token });
  if (!result.ok) return json(400, { ok: false, code: "verification_rejected" });
  return json(200, { ok: true, code: "email_verified" });
}

async function resendVerification(env, payload) {
  if (!exactKeys(payload, ["email"], ["email"])) {
    return json(400, { ok: false, code: "invalid_request" });
  }
  const email = normalizeEmail(payload.email);
  if (!email) return json(400, { ok: false, code: "invalid_request" });
  if (!deliveryBindingsReady(env)) {
    return json(503, { ok: false, code: "identity_delivery_not_configured" }, { "Retry-After": "60" });
  }

  const emailLimit = await consumeScopedLimit(env, "registration_email", email);
  if (!emailLimit.allowed) return rateLimited(emailLimit, "registration_email");

  const user = await env.DB.prepare(
    "SELECT user_id, email_normalized FROM users " +
    "WHERE email_normalized = ? AND account_status = 'pending' " +
    "AND email_verified_at_ms IS NULL LIMIT 1"
  ).bind(email).first();
  if (!user || typeof user.user_id !== "string") return genericRegistrationResponse();

  try {
    const service = createEmailVerificationService({
      DB: env.DB,
      destinationHashKey: env.HALDO_IDENTITY_DESTINATION_HASH_KEY
    });
    const issued = await service.issueEmailVerification({
      userId: user.user_id,
      emailNormalized: user.email_normalized
    });
    await sendVerification(env, email, issued.token);
  } catch {
    // Cooldown, missing account, database error and mail failure do not reveal
    // whether an address has an eligible account.
  }
  return genericRegistrationResponse();
}

async function loginAccount(env, payload) {
  if (!exactKeys(payload, ["email", "password", "deviceLabel"], ["email", "password"])) {
    return json(400, { ok: false, code: "invalid_request" });
  }
  const email = normalizeEmail(payload.email);
  if (!email || !validPassword(payload.password) ||
      (payload.deviceLabel !== undefined &&
       (typeof payload.deviceLabel !== "string" ||
        Array.from(payload.deviceLabel).length > 120 ||
        /[\u0000-\u001f\u007f]/.test(payload.deviceLabel)))) {
    return json(400, { ok: false, code: "invalid_request" });
  }

  const emailLimit = await consumeScopedLimit(env, "login_email", email);
  if (!emailLimit.allowed) return rateLimited(emailLimit, "login_email");

  const passwordModule = await loadPasswordModule();
  // Prepare the same-cost dummy PHC before the account lookup on every
  // isolate's first login. Unknown users then execute the same Argon2 verifier.
  const dummyHash = await getDummyPasswordHash(passwordModule);
  const row = await env.DB.prepare(
    "SELECT u.user_id, u.account_status, u.email_verified_at_ms, " +
    "c.password_hash, c.password_hash_scheme, c.password_hash_version " +
    "FROM users AS u LEFT JOIN user_credentials AS c ON c.user_id = u.user_id " +
    "WHERE u.email_normalized = ? LIMIT 1"
  ).bind(email).first();

  const storedHashValid = !!(
    row && row.password_hash_scheme === "argon2id" &&
    Number(row.password_hash_version) === 1 &&
    passwordModule.isManagedPasswordHash(row.password_hash)
  );
  const candidateHash = storedHashValid ? row.password_hash : dummyHash;
  const passwordMatches = await passwordModule.verifyPassword(payload.password, candidateHash);
  if (!row || !storedHashValid || row.account_status !== "active" ||
      row.email_verified_at_ms == null || !passwordMatches) {
    return json(401, GENERIC_AUTH_REJECTION);
  }

  const issuer = createSessionIssuer({ DB: env.DB });
  const session = await issuer({
    userId: row.user_id,
    deviceLabel: payload.deviceLabel || ""
  });
  const csrfCookie = "__Host-haldo_csrf=" + session.csrfToken +
    "; Path=/; Max-Age=" + SESSION_MAX_AGE_SECONDS + "; Secure; SameSite=Lax";
  return json(200, { ok: true, code: "authenticated" }, {
    "Set-Cookie": [session.setCookie, csrfCookie]
  });
}

export async function handleIdentityApi(request, url, env) {
  const route = url.pathname.slice(ACCOUNT_ROOT.length);
  const requiredMethod = ROUTE_METHODS[route];
  if (!requiredMethod) return json(404, { ok: false, code: "not_found" });
  if (request.method !== requiredMethod) return methodNotAllowed(requiredMethod);
  if (!originAllowed(request, url)) {
    return json(403, { ok: false, code: "origin_rejected" });
  }

  const parsed = await readLimitedJson(request);
  if (!parsed.ok) {
    return json(parsed.status, { ok: false, code: parsed.code });
  }
  if (!coreBindingsReady(env)) {
    return json(503, { ok: false, code: "identity_not_configured" }, { "Retry-After": "60" });
  }

  const scope = route === "/login" ? "login_ip" :
    route === "/email/verify" ? "verify_email_ip" : "registration_ip";
  try {
    const ipLimit = await checkIpLimit(request, env, scope);
    if (ipLimit.response) return ipLimit.response;
    if (route === "/register") return await registerAccount(env, parsed.value);
    if (route === "/email/verify") return await verifyEmail(env, parsed.value);
    if (route === "/email/resend") return await resendVerification(env, parsed.value);
    return await loginAccount(env, parsed.value);
  } catch {
    return json(503, { ok: false, code: "backend_unavailable" }, { "Retry-After": "60" });
  }
}
