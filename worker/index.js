/* HalDo AI OS — Cloudflare Worker entrypoint.
 * Static files are served through the ASSETS binding.
 * API routes fail closed until real auth/session/CSRF and provider services exist.
 */
const API_ROOT = "/api/haldo/jarvis/v1";
const MUSIC_API_ROOT = "/api/haldo/music/v1";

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
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Every /api/* request is handled by the Worker first. Unknown API paths
    // must not fall through to a static file or expose arbitrary content.
    if (url.pathname === "/api" || url.pathname.startsWith("/api/")) {
      if (url.pathname === API_ROOT || url.pathname.startsWith(API_ROOT + "/")) {
        return handleJarvisApi(request, url);
      }
      if (url.pathname === MUSIC_API_ROOT || url.pathname.startsWith(MUSIC_API_ROOT + "/")) {
        return handleMusicApi(request, url);
      }
      return json(404, { ok: false, code: "not_found" });
    }

    if (!env || !env.ASSETS || typeof env.ASSETS.fetch !== "function") {
      return json(503, { ok: false, code: "static_assets_unavailable" });
    }

    return env.ASSETS.fetch(request);
  }
};
