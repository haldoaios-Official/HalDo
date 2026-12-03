# HalDo Jarvis Provider API v1

## Deployment state

The browser client is a static application. GitHub Pages cannot execute the server-side API route required by this contract. **Cloudflare Workers + Static Assets is now the approved target platform**, and a fail-closed Worker scaffold is being added in this branch. The Worker has not been deployed and currently returns `503 backend_not_configured` for health and chat. No live provider server or authenticated HalDo session exists.

The browser client is `js/haldo-jarvis-provider.js`. It only calls the fixed same-origin route below; it does not call Gemini, OpenAI, Anthropic, or any other provider directly.

The page must not receive production endpoint metadata or a CSRF token until a real authenticated server session exists. When enabled in a later phase, the server-rendered HTML must include:

```html
<meta name="haldo-jarvis-provider-endpoint" content="./api/haldo/jarvis/v1">
<meta name="haldo-csrf-token" content="SERVER-ISSUED-SESSION-CSRF-TOKEN">
```

The endpoint metadata is a fixed route identifier, not a configurable arbitrary URL. The CSRF value must be short-lived, session-bound, and issued by the server; never hard-code a production token in the static repository.

## Routes

Base route: `./api/haldo/jarvis/v1`

### GET /health

The route may return the v1 success response only after the backend has valid session/security and provider configuration. Until then the Cloudflare scaffold returns HTTP 503 with `status: "not_configured"`. The browser client maps this exact scaffold response to `not-configured`, not to a generic server failure.

Success response after the future production gate:

```json
{
  "status": "ok",
  "service": "haldo-jarvis-provider",
  "apiVersion": 1
}
```

### POST /chat

Request headers used by the browser:

- `Accept: application/json`
- `Content-Type: application/json`
- `X-HalDo-Request: jarvis-provider-v1`
- `X-CSRF-Token: <short-lived session token>`
- Browser-managed same-origin session cookie (`credentials: same-origin`)

The Worker also requires an exact same-origin `Origin` header for this POST route. Missing or foreign origins receive HTTP 403 before the request body is read. This is an additional origin guard, not a substitute for session authentication or CSRF validation.

Request body:

```json
{
  "apiVersion": 1,
  "messages": [
    { "role": "user", "content": "A user question" }
  ]
}
```

Only `user` and `assistant` messages are accepted by the client. A server must independently validate roles, lengths, number of messages, request body size, user/session authorization, and rate limits. The server—not the browser—injects its own trusted system instructions and selects an allowlisted provider/model.

Success response:

```json
{
  "ok": true,
  "reply": "The assistant response"
}
```

The reply must be plain text with a bounded length. Do not return provider raw errors or secret-bearing diagnostics.

## Required server controls before enabling production traffic

1. **Secret management:** provider API keys are stored only as Cloudflare Worker Secrets or in an appropriate Secrets Store binding. Never return them to the browser or include them in logs. Plaintext `vars` are for non-sensitive configuration only.
2. **Authentication and CSRF:** require an authenticated HalDo session; use secure, HttpOnly, SameSite cookies; validate the request Origin and the session-bound CSRF token. Do not enable permissive CORS.
3. **Provider policy:** server-side allowlist of provider and model identifiers; no caller-supplied arbitrary URL, provider endpoint, model, tools, or function execution.
4. **Resource limits:** enforce request-size and message-count limits, per-user rate limits, concurrency caps, upstream timeouts, and response-size caps.
5. **Privacy:** do not persist prompts or completions by default. Logs may contain request IDs, timestamps, status classes, and latency only; redact prompt content, cookies, CSRF tokens, provider keys, and upstream bodies.
6. **Transport:** HTTPS only; validate upstream TLS; reject redirects to untrusted origins; keep provider credentials server-side.
7. **Error mapping:** return stable HTTP status codes (401/403 session or CSRF, 413 request too large, 429 rate limited, 502/503 upstream failure, 504 upstream timeout) with a small generic JSON error code. Do not return stack traces or raw provider messages.
8. **Health route:** return the exact v1 health object only when the server route is deployed and its basic configuration is valid. Do not claim provider readiness solely because a route responds.

## Browser-client behavior and tests

The client:
- permits exactly the fixed same-origin relative route; no external URLs, query strings, fragments, credentials, or arbitrary paths;
- sends no provider key and no Authorization header;
- uses same-origin credentials, no-store caching, no redirects, no referrer, an explicit CSRF header for chat, and AbortController timeouts;
- validates messages and the response schema;
- distinguishes not configured, configured/untested, checking, reachable, unreachable, and error states;
- maps missing routes, network failures, timeouts, 401/403, 429, 5xx, invalid JSON, and invalid payloads into bounded messages;
- does not store or log chat text.

The Chromium tests in the Jarvis PR use a controlled same-origin proxy simulation. A passing simulation proves the browser contract and error handling—not that a production server or provider account exists.
