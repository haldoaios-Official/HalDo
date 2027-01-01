/* HalDo AI OS — Cloudflare Worker entrypoint.
 * Static files are served through the ASSETS binding.
 * API routes fail closed until real auth/session/CSRF and provider services exist.
 */
const API_ROOT = "/api/haldo/jarvis/v1";
const MUSIC_API_ROOT = "/api/haldo/music/v1";
const VIDEO_API_ROOT = "/api/haldo/video/v1";
const ACCOUNT_API_ROOT = "/api/haldo/account/v1";

const JSON_HEADERS = Object.freeze({
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY"
});

function json(status, payload, extraHeaders) {
  const headers = new Headers(JSON_HEADERS);
  if (extraHeaders) {
    for (const [name, value] of Object.entries(extraHeaders)) {
      if (name.toLowerCase() === "set-cookie" && Array.isArray(value)) {
        for (const cookie of value) headers.append(name, cookie);
      } else {
        headers.set(name, value);
      }
    }
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

function methodNotAllowed(allow) {
  return json(405, { ok: false, code: "method_not_allowed" }, { Allow: allow });
}

function handleJarvisApi(request, url) {
  const route = url.pathname.slice(API_ROOT.length);

  if (route === "/health") {
    if (request.method !== "GET") return methodNotAllowed("GET");
    // Never return the v1 "ok" payload until auth, CSRF, provider secrets,
    // upstream policy, and server-side failure handling are implemented.
    return json(503, {
      status: "not_configured",
      service: "haldo-jarvis-provider",
      apiVersion: 1,
      code: "backend_not_configured"
    }, { "Retry-After": "60" });
  }

  if (route === "/chat") {
    if (request.method !== "POST") return methodNotAllowed("POST");

    // Reject cross-origin and origin-less browser submissions before a future
    // session/CSRF handler is reached. The route remains fail-closed below.
    const origin = request.headers.get("Origin");
    if (!origin || origin !== url.origin) {
      return json(403, { ok: false, code: "origin_rejected" });
    }

    // Deliberately do not read the request body or call any upstream provider
    // until authenticated sessions, CSRF validation, and provider policy exist.
    return json(503, {
      ok: false,
      code: "backend_not_configured"
    }, { "Retry-After": "60" });
  }

  return json(404, { ok: false, code: "not_found" });
}

async function handleMusicApi(request, url, env) {
  const route = url.pathname.slice(MUSIC_API_ROOT.length);

  if (route === "/health") {
    if (request.method !== "GET") return methodNotAllowed("GET");
    // A configured queue is not proof of a usable end-to-end music backend.
    // Keep health fail-closed until D1, sessions, provider and private storage
    // have been deliberately configured and a live audio round-trip is proven.
    return json(503, {
      status: "not_configured",
      service: "haldo-music-provider",
      apiVersion: 1,
      code: "backend_not_configured"
    }, { "Retry-After": "60" });
  }

  if (route === "/songs") {
    if (request.method !== "POST") return methodNotAllowed("POST");
    const origin = request.headers.get("Origin");
    if (!origin || origin !== url.origin) {
      return json(403, { ok: false, code: "origin_rejected" });
    }
    // Preserve the no-read boundary when production bindings are absent.
    if (!env || !env.DB || typeof env.DB.prepare !== "function") {
      return json(503, { ok: false, code: "backend_not_configured" }, { "Retry-After": "60" });
    }
    const mediaApi = await import("./media-job-api.js");
    const payloadCrypto = await import("./media-payload-crypto.js");
    return mediaApi.createMusicSongJob(request, url, env, {
      findActiveSession,
      constantTimeBytesEqual,
      parseMediaPayloadKeyring: payloadCrypto.parseMediaPayloadKeyring,
      encryptMediaRequestPayload: payloadCrypto.encryptMediaRequestPayload
    });
  }

  const jobMatch = route.match(/^\/jobs\/([A-Za-z0-9_-]{1,128})(?:\/result)?$/);
  if (jobMatch) {
    if (request.method !== "GET") return methodNotAllowed("GET");
    const origin = request.headers.get("Origin");
    if (origin && origin !== url.origin) {
      return json(403, { ok: false, code: "origin_rejected" });
    }
    if (!env || !env.DB || typeof env.DB.prepare !== "function") {
      return json(503, { ok: false, code: "backend_not_configured" }, { "Retry-After": "60" });
    }
    const mediaApi = await import("./media-job-api.js");
    return mediaApi.readMusicJob(
      request, url, env,
      { findActiveSession, constantTimeBytesEqual },
      jobMatch[1],
      route.endsWith("/result")
    );
  }

  if (route === "/lyrics") {
    if (request.method !== "POST") return methodNotAllowed("POST");
    const origin = request.headers.get("Origin");
    if (!origin || origin !== url.origin) {
      return json(403, { ok: false, code: "origin_rejected" });
    }
    // A dedicated Lyrics Writer provider is not implemented. Do not treat
    // ACE-Step's song sample workflow as a text-only lyrics service.
    return json(503, { ok: false, code: "backend_not_configured" }, { "Retry-After": "60" });
  }

  return json(404, { ok: false, code: "not_found" });
}

/*
 * Read-only account/tenant context foundation.
 * Session issuance is intentionally not implemented here. A session must
 * already exist in D1 and be presented in the host-only cookie.
 */
function handleVideoApi(request, url) {
  const route = url.pathname.slice(VIDEO_API_ROOT.length);

  if (route === "/health") {
    if (request.method !== "GET") return methodNotAllowed("GET");
    return json(503, {
      status: "not_configured",
      service: "haldo-video-provider",
      apiVersion: 1,
      code: "backend_not_configured"
    }, { "Retry-After": "60" });
  }

  if (route === "/generate") {
    if (request.method !== "POST") return methodNotAllowed("POST");
    const origin = request.headers.get("Origin");
    if (!origin || origin !== url.origin) {
      return json(403, { ok: false, code: "origin_rejected" });
    }
    // Never consume prompts or reference media until authenticated sessions,
    // CSRF validation, quotas, private media storage and provider policy exist.
    return json(503, {
      ok: false,
      code: "backend_not_configured"
    }, { "Retry-After": "60" });
  }

  const jobMatch = route.match(/^\/jobs\/([A-Za-z0-9_-]{1,128})(?:\/result)?$/);
  if (jobMatch) {
    if (request.method !== "GET") return methodNotAllowed("GET");
    const origin = request.headers.get("Origin");
    if (!origin || origin !== url.origin) {
      return json(403, { ok: false, code: "origin_rejected" });
    }
    // Job ownership, tenant access and output streaming remain unavailable
    // until the authenticated persistent job store is implemented.
    return json(503, {
      ok: false,
      code: "backend_not_configured"
    }, { "Retry-After": "60" });
  }

  return json(404, { ok: false, code: "not_found" });
}

function getNamedCookie(request, name) {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  const matches = [];
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === name) {
      matches.push(part.slice(separator + 1).trim());
    }
  }
  return matches.length === 1 ? matches[0] : null;
}

function getSessionCookie(request) {
  const token = getNamedCookie(request, "__Host-haldo_session");
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}

function getCsrfCookie(request) {
  const token = getNamedCookie(request, "__Host-haldo_csrf");
  return token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;
}

async function findActiveSession(request, env) {
  if (!env || !env.DB || typeof env.DB.prepare !== "function") {
    throw new Error("identity_database_not_configured");
  }
  const token = getSessionCookie(request);
  if (!token) return null;
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token)
  );
  return env.DB.prepare(
    "SELECT s.session_id, s.user_id, s.csrf_token_hash " +
    "FROM sessions AS s INNER JOIN users AS u ON u.user_id = s.user_id " +
    "WHERE s.session_token_hash = ? AND s.revoked_at_ms IS NULL " +
    "AND s.expires_at_ms > ? AND u.account_status = 'active' LIMIT 1"
  ).bind(new Uint8Array(digest), Date.now()).first();
}


function constantTimeBytesEqual(left, right) {
  const toBytes = (value) => {
    if (value instanceof Uint8Array) return value;
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    if (ArrayBuffer.isView(value)) {
      return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    }
    return null;
  };
  const a = toBytes(left);
  const b = toBytes(right);
  if (!a || !b || a.byteLength !== b.byteLength) return false;
  let difference = 0;
  for (let index = 0; index < a.byteLength; index += 1) {
    difference |= a[index] ^ b[index];
  }
  return difference === 0;
}

async function handleSessionLogout(request, url, env) {
  const origin = request.headers.get("Origin");
  if (!origin || origin !== url.origin) {
    return json(403, { ok: false, code: "origin_rejected" });
  }

  const csrfToken = request.headers.get("X-HalDo-CSRF");
  const csrfCookie = getCsrfCookie(request);
  if (!csrfToken || !csrfCookie ||
      !/^[A-Za-z0-9_-]{43}$/.test(csrfToken)) {
    return json(403, { ok: false, code: "csrf_rejected" });
  }
  const headerBytes = new TextEncoder().encode(csrfToken);
  const cookieBytes = new TextEncoder().encode(csrfCookie);
  const csrfMatchesCookie = constantTimeBytesEqual(headerBytes, cookieBytes);
  headerBytes.fill(0);
  cookieBytes.fill(0);
  if (!csrfMatchesCookie) {
    return json(403, { ok: false, code: "csrf_rejected" });
  }

  if (!env || !env.DB || typeof env.DB.prepare !== "function") {
    return json(503, { ok: false, code: "backend_not_configured" }, { "Retry-After": "60" });
  }

  let session;
  let csrfHash;
  try {
    session = await findActiveSession(request, env);
    if (!session || !session.session_id || !session.user_id) {
      return json(401, { ok: false, code: "authentication_required" });
    }
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(csrfToken)
    );
    csrfHash = new Uint8Array(digest);
  } catch {
    return json(503, { ok: false, code: "backend_unavailable" }, { "Retry-After": "60" });
  }

  if (!constantTimeBytesEqual(csrfHash, session.csrf_token_hash)) {
    return json(403, { ok: false, code: "csrf_rejected" });
  }

  const now = Date.now();
  let revocation;
  try {
    revocation = await env.DB.prepare(
      "UPDATE sessions SET revoked_at_ms = ? " +
      "WHERE session_id = ? AND user_id = ? " +
      "AND revoked_at_ms IS NULL AND expires_at_ms > ?"
    ).bind(now, session.session_id, session.user_id, now).run();
  } catch {
    return json(503, { ok: false, code: "backend_unavailable" }, { "Retry-After": "60" });
  }
  if (!revocation || !revocation.meta || revocation.meta.changes !== 1) {
    return json(401, { ok: false, code: "authentication_required" });
  }

  return json(200, {
    ok: true,
    code: "session_revoked"
  }, {
    "Set-Cookie": [
      "__Host-haldo_session=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax",
      "__Host-haldo_csrf=; Path=/; Max-Age=0; Secure; SameSite=Lax"
    ]
  });
}

async function handleAccountApi(request, url, env) {
  const route = url.pathname.slice(ACCOUNT_API_ROOT.length);
  if (["/register", "/email/verify", "/email/resend", "/login"].includes(route)) {
    // The full account lifecycle is deliberately unavailable unless every
    // operator-controlled prerequisite is explicitly enabled and configured.
    if (!env || env.HALDO_IDENTITY_ENABLED !== "true") {
      return json(404, { ok: false, code: "not_found" });
    }
    const identityApi = await import("./identity-api.mjs");
    return identityApi.handleIdentityApi(request, url, env);
  }
  if (route === "/session/logout") {
    if (request.method !== "POST") return methodNotAllowed("POST");
    return handleSessionLogout(request, url, env);
  }
  const tenantMatch = route.match(/^\/tenants\/([A-Za-z0-9_-]{1,128})$/);
  if (!tenantMatch) return json(404, { ok: false, code: "not_found" });
  if (request.method !== "GET") return methodNotAllowed("GET");

  const origin = request.headers.get("Origin");
  if (!origin || origin !== url.origin) {
    return json(403, { ok: false, code: "origin_rejected" });
  }
  if (!env || !env.DB || typeof env.DB.prepare !== "function") {
    return json(503, { ok: false, code: "backend_not_configured" }, { "Retry-After": "60" });
  }

  let session;
  try {
    session = await findActiveSession(request, env);
  } catch {
    return json(503, { ok: false, code: "backend_unavailable" }, { "Retry-After": "60" });
  }
  if (!session || !session.user_id) {
    return json(401, { ok: false, code: "authentication_required" });
  }

  let tenant;
  try {
    tenant = await env.DB.prepare(
      "SELECT t.tenant_id, t.tenant_type, t.display_name, m.member_role " +
      "FROM tenant_memberships AS m " +
      "INNER JOIN tenants AS t ON t.tenant_id = m.tenant_id " +
      "WHERE m.tenant_id = ? AND m.user_id = ? " +
      "AND m.membership_status = 'active' AND t.tenant_status = 'active' LIMIT 1"
    ).bind(tenantMatch[1], session.user_id).first();
  } catch {
    return json(503, { ok: false, code: "backend_unavailable" }, { "Retry-After": "60" });
  }

  // Unknown and unauthorized tenants share the same response to avoid
  // disclosing whether another user's tenant identifier exists.
  if (!tenant) return json(404, { ok: false, code: "not_found" });

  return json(200, {
    ok: true,
    tenant: {
      id: tenant.tenant_id,
      type: tenant.tenant_type,
      name: tenant.display_name,
      role: tenant.member_role
    }
  });
}

const MEDIA_OUTBOX_BATCH_SIZE = 8;
const MEDIA_OUTBOX_LEASE_MS = 45_000;
const MEDIA_OUTBOX_MAX_BACKOFF_MS = 15 * 60 * 1000;
const MEDIA_OUTBOX_DISPATCHER_ID = "haldo-media-outbox-dispatcher-v1";

function mediaOutboxRetryDelay(attempt) {
  const exponent = Math.max(0, Math.min(10, attempt - 1));
  return Math.min(1000 * (2 ** exponent), MEDIA_OUTBOX_MAX_BACKOFF_MS);
}

async function newMediaOutboxLeaseHash() {
  const token = crypto.getRandomValues(new Uint8Array(32));
  return new Uint8Array(await crypto.subtle.digest("SHA-256", token));
}

/*
 * Deliver only opaque references from the durable D1 outbox to a configured
 * Cloudflare Queue. This does not execute a provider job or read its payload.
 * Delivery is at-least-once: the future consumer must claim jobs idempotently.
 */
export async function dispatchMediaOutbox(env, nowMs = Date.now(), limit = MEDIA_OUTBOX_BATCH_SIZE) {
  if (!env || !env.DB || typeof env.DB.prepare !== "function") {
    return { ok: false, skipped: true, reason: "database_not_configured" };
  }
  if (!env.MEDIA_GENERATION_QUEUE || typeof env.MEDIA_GENERATION_QUEUE.send !== "function") {
    return { ok: false, skipped: true, reason: "queue_not_configured" };
  }
  const canDispatchJobs = !!(
    env.MEDIA_PRIVATE && typeof env.MEDIA_PRIVATE.put === "function" &&
    typeof env.MEDIA_PRIVATE.delete === "function" &&
    env.ACE_STEP_API_URL && env.ACE_STEP_API_KEY && env.HALDO_MEDIA_PAYLOAD_KEYRING
  );

  const db = env.DB;
  const queue = env.MEDIA_GENERATION_QUEUE;
  const boundedLimit = Number.isFinite(limit)
    ? Math.max(1, Math.min(25, Math.floor(limit)))
    : MEDIA_OUTBOX_BATCH_SIZE;

  // If a consumer acknowledged an event before the dispatcher could persist
  // its Queue-send acknowledgement, finalize that expired lease as delivered.
  await db.prepare(
    "UPDATE media_generation_outbox " +
    "SET status = 'delivered', lease_owner = NULL, lease_token_hash = NULL, " +
    "lease_expires_at_ms = NULL, finalized_at_ms = ?, updated_at_ms = ? " +
    "WHERE status = 'leased' AND lease_expires_at_ms <= ? AND consumed_at_ms IS NOT NULL"
  ).bind(nowMs, nowMs, nowMs).run();

  // Retire only pending events or leases that have expired. A live lease is
  // never superseded while a dispatcher may still be sending it.
  await db.prepare(
    "UPDATE media_generation_outbox " +
    "SET status = 'superseded', lease_owner = NULL, lease_token_hash = NULL, " +
    "lease_expires_at_ms = NULL, finalized_at_ms = ?, updated_at_ms = ? " +
    "WHERE (status = 'pending' OR (status = 'leased' AND lease_expires_at_ms <= ?)) " +
    "AND ((event_type = 'dispatch' AND NOT EXISTS (" +
    "SELECT 1 FROM media_generation_jobs AS j WHERE j.job_id = media_generation_outbox.job_id " +
    "AND j.tenant_id = media_generation_outbox.tenant_id " +
    "AND j.requested_by_user_id = media_generation_outbox.requested_by_user_id " +
    "AND j.status IN ('queued','running'))) OR (event_type = 'cancel' AND NOT EXISTS (" +
    "SELECT 1 FROM media_generation_jobs AS j WHERE j.job_id = media_generation_outbox.job_id " +
    "AND j.tenant_id = media_generation_outbox.tenant_id " +
    "AND j.requested_by_user_id = media_generation_outbox.requested_by_user_id " +
    "AND j.status = 'cancel_requested')))"
  ).bind(nowMs, nowMs, nowMs).run();

  const selected = await db.prepare(
    "SELECT o.event_id, o.job_id, o.tenant_id, o.requested_by_user_id, o.event_type, o.delivery_attempts " +
    "FROM media_generation_outbox AS o " +
    "INNER JOIN media_generation_jobs AS j ON j.job_id = o.job_id " +
    "AND j.tenant_id = o.tenant_id AND j.requested_by_user_id = o.requested_by_user_id " +
    "WHERE ((o.status = 'pending' AND o.available_at_ms <= ?) " +
    "OR (o.status = 'leased' AND o.lease_expires_at_ms <= ?)) " +
    "AND o.consumed_at_ms IS NULL " +
    "AND ((o.event_type = 'dispatch' AND j.status IN ('queued','running') AND ? = 1) " +
    "OR (o.event_type = 'cancel' AND j.status = 'cancel_requested')) " +
    "ORDER BY o.available_at_ms ASC, o.created_at_ms ASC LIMIT ?"
  ).bind(nowMs, nowMs, canDispatchJobs ? 1 : 0, boundedLimit).all();

  const candidates = Array.isArray(selected && selected.results) ? selected.results : [];
  const summary = {
    ok: true,
    examined: candidates.length,
    delivered: 0,
    sendFailed: 0,
    leaseLost: 0,
    acknowledgementUncertain: 0
  };

  for (const candidate of candidates) {
    if (!candidate || typeof candidate.event_id !== "string" ||
        typeof candidate.job_id !== "string" ||
        !["dispatch", "cancel"].includes(candidate.event_type) ||
        typeof candidate.tenant_id !== "string" ||
        typeof candidate.requested_by_user_id !== "string") {
      summary.leaseLost += 1;
      continue;
    }

    const leaseHash = await newMediaOutboxLeaseHash();
    const jobStatusPredicate = candidate.event_type === "dispatch"
      ? "j.status IN ('queued','running')"
      : "j.status = 'cancel_requested'";
    const lease = await db.prepare(
      "UPDATE media_generation_outbox " +
      "SET status = 'leased', lease_owner = ?, lease_token_hash = ?, " +
      "lease_expires_at_ms = ?, delivery_attempts = delivery_attempts + 1, " +
      "last_error_code = NULL, finalized_at_ms = NULL, updated_at_ms = ? " +
      "WHERE event_id = ? AND event_type = ? AND tenant_id = ? AND requested_by_user_id = ? " +
      "AND consumed_at_ms IS NULL " +
      "AND ((status = 'pending' AND available_at_ms <= ?) " +
      "OR (status = 'leased' AND lease_expires_at_ms <= ?)) " +
      "AND EXISTS (SELECT 1 FROM media_generation_jobs AS j " +
      "WHERE j.job_id = media_generation_outbox.job_id " +
      "AND j.tenant_id = media_generation_outbox.tenant_id " +
      "AND j.requested_by_user_id = media_generation_outbox.requested_by_user_id " +
      "AND " + jobStatusPredicate + " AND (? = 1 OR media_generation_outbox.event_type = 'cancel'))"
    ).bind(
      MEDIA_OUTBOX_DISPATCHER_ID,
      leaseHash,
      nowMs + MEDIA_OUTBOX_LEASE_MS,
      nowMs,
      candidate.event_id,
      candidate.event_type,
      candidate.tenant_id,
      candidate.requested_by_user_id,
      nowMs,
      nowMs,
      canDispatchJobs ? 1 : 0
    ).run();

    if (!lease || !lease.meta || lease.meta.changes !== 1) {
      summary.leaseLost += 1;
      continue;
    }

    // Queue payloads deliberately contain no tenant data, prompt, lyrics,
    // provider references, credentials, signed URLs or media bytes.
    const message = {
      event_id: candidate.event_id,
      job_id: candidate.job_id,
      event_type: candidate.event_type
    };

    try {
      await queue.send(message);
    } catch {
      const retryAt = nowMs + mediaOutboxRetryDelay(Number(candidate.delivery_attempts || 0) + 1);
      try {
        await db.prepare(
          "UPDATE media_generation_outbox " +
          "SET status = 'pending', lease_owner = NULL, lease_token_hash = NULL, " +
          "lease_expires_at_ms = NULL, available_at_ms = ?, " +
          "last_error_code = 'temporary_failure', finalized_at_ms = NULL, updated_at_ms = ? " +
          "WHERE event_id = ? AND status = 'leased' AND lease_token_hash = ?"
        ).bind(retryAt, nowMs, candidate.event_id, leaseHash).run();
      } catch {
        // Keep the lease until expiry; the next scheduled run can reclaim it.
      }
      summary.sendFailed += 1;
      continue;
    }

    try {
      const acknowledgement = await db.prepare(
        "UPDATE media_generation_outbox " +
        "SET status = 'delivered', lease_owner = NULL, lease_token_hash = NULL, " +
        "lease_expires_at_ms = NULL, finalized_at_ms = ?, updated_at_ms = ? " +
        "WHERE event_id = ? AND status = 'leased' AND lease_token_hash = ?"
      ).bind(nowMs, nowMs, candidate.event_id, leaseHash).run();

      if (acknowledgement && acknowledgement.meta && acknowledgement.meta.changes === 1) {
        summary.delivered += 1;
      } else {
        // Queue accepted the message but this lease could not be acknowledged.
        // Leave the lease untouched; it will be reclaimed after expiry and may
        // produce a duplicate, which the consumer must safely deduplicate.
        summary.acknowledgementUncertain += 1;
      }
    } catch {
      summary.acknowledgementUncertain += 1;
    }
  }

  return summary;
}

export default {
  async scheduled(controller, env, context) {
    const task = (async () => {
      if (env && env.DB && env.MEDIA_GENERATION_QUEUE &&
          env.MEDIA_PRIVATE && env.ACE_STEP_API_URL &&
          env.ACE_STEP_API_KEY && env.HALDO_MEDIA_PAYLOAD_KEYRING) {
        const consumer = await import("./media-generation-queue-consumer.js");
        await consumer.recoverExpiredMediaJobLeases(env);
      }
      return dispatchMediaOutbox(env);
    })();
    if (context && typeof context.waitUntil === "function") {
      context.waitUntil(task);
      return;
    }
    return task;
  },
  async queue(batch, env) {
    if (!env || !env.DB) {
      const messages = Array.isArray(batch && batch.messages) ? batch.messages : [];
      for (const message of messages) {
        if (message && typeof message.retry === "function") message.retry({ delaySeconds: 60 });
      }
      return { received: messages.length, acknowledged: 0, retried: messages.length };
    }
    const consumer = await import("./media-generation-queue-consumer.js");
    return consumer.consumeMediaQueueBatch(batch, env);
  },
  async fetch(request, env) {
    const url = new URL(request.url);

    // Every /api/* request is handled by the Worker first. Unknown API paths
    // must not fall through to a static file or expose arbitrary content.
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      if (url.pathname === ACCOUNT_API_ROOT || url.pathname.startsWith(ACCOUNT_API_ROOT + "/")) {
        return handleAccountApi(request, url, env);
      }
      if (url.pathname === API_ROOT || url.pathname.startsWith(API_ROOT + "/")) {
        return handleJarvisApi(request, url);
      }
      if (url.pathname === MUSIC_API_ROOT || url.pathname.startsWith(MUSIC_API_ROOT + "/")) {
        return handleMusicApi(request, url, env);
      }
      if (url.pathname === VIDEO_API_ROOT || url.pathname.startsWith(VIDEO_API_ROOT + "/")) {
        return handleVideoApi(request, url);
      }
      return json(404, { ok: false, code: "not_found" });
    }

    if (!env || !env.ASSETS || typeof env.ASSETS.fetch !== "function") {
      return json(503, { ok: false, code: "static_assets_unavailable" });
    }

    return env.ASSETS.fetch(request);
  }
};
