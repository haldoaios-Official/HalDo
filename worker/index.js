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
    for (const [name, value] of Object.entries(extraHeaders)) headers.set(name, value);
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

function handleMusicApi(request, url) {
  const route = url.pathname.slice(MUSIC_API_ROOT.length);

  if (route === "/health") {
    if (request.method !== "GET") return methodNotAllowed("GET");
    // This route advertises the real boundary, not a fictional provider connection.
    // It must remain unavailable until identity, sessions, CSRF, quotas and a
    // server-side provider implementation have all been reviewed and deployed.
    return json(503, {
      status: "not_configured",
      service: "haldo-music-provider",
      apiVersion: 1,
      code: "backend_not_configured"
    }, { "Retry-After": "60" });
  }

  if (route === "/lyrics" || route === "/songs") {
    if (request.method !== "POST") return methodNotAllowed("POST");

    // Reject foreign and origin-less browser requests before any future auth handler.
    // Do not consume the body or forward prompts/lyrics until session and CSRF
    // validation, request limits, quotas and provider policy exist.
    const origin = request.headers.get("Origin");
    if (!origin || origin !== url.origin) {
      return json(403, { ok: false, code: "origin_rejected" });
    }

    return json(503, {
      ok: false,
      code: "backend_not_configured"
    }, { "Retry-After": "60" });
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

function getSessionCookie(request) {
  const header = request.headers.get("Cookie");
  if (!header) return null;
  const matches = [];
  for (const part of header.split(";")) {
    const separator = part.indexOf("=");
    if (separator < 0) continue;
    if (part.slice(0, separator).trim() === "__Host-haldo_session") {
      matches.push(part.slice(separator + 1).trim());
    }
  }
  if (matches.length !== 1) return null;
  return /^[A-Za-z0-9_-]{43}$/.test(matches[0]) ? matches[0] : null;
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
    const csrfToken = request.headers.get("X-HalDo-CSRF");
    if (!csrfToken || !/^[A-Za-z0-9_-]{43}$/.test(csrfToken)) {
      return json(403, { ok: false, code: "csrf_rejected" });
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
    "Set-Cookie": "__Host-haldo_session=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax"
  });
}

async function handleAccountApi(request, url, env) {
  const route = url.pathname.slice(ACCOUNT_API_ROOT.length);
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

export default {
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
        return handleMusicApi(request, url);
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
