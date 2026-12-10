# HalDo API Tester security and resource limits — 2026-12-10

## Current-main finding

The inline API Tester accepted an arbitrary value as a fetch URL, sent it directly from the browser, had no request timeout or payload limits, allowed repeat clicks while a request was active, and treated HTTP error responses like ordinary successful responses. A browser page should not silently attach cookies or referrer information to user-selected endpoints.

## Scoped correction

The API Tester remains a browser-side HTTP client and keeps the existing GET, POST, PUT, and DELETE controls. The current-main candidate now:

- accepts HTTPS targets; plain HTTP is allowed only for loopback development targets (`localhost`, `127.0.0.1`, `[::1]`);
- rejects non-HTTP(S) protocols and URLs containing embedded username/password credentials;
- omits cookies/HTTP credentials, referrer, cache and redirects;
- validates POST/PUT JSON before sending and limits the serialized request body to 64 KiB;
- aborts after 15 seconds and prevents concurrent duplicate submissions;
- streams response bytes and cancels reading above 1 MiB, then separately limits visible output to 100,000 characters;
- reports HTTP non-success status separately and renders all response content through `textContent`;
- hides query parameters in the UI status line so tokens in a URL are not repeated on screen.

## Browser verification

`scripts/test-api-tester-safety.mjs` opens the real HalDo main shell in Chromium and tests launcher integration, GET/POST/PUT/DELETE, cookies omitted, invalid schemes, embedded URL credentials, non-HTTPS external targets, malformed and oversized JSON bodies, HTTP errors, HTML/script response text, oversized response cancellation, 15-second abort, button recovery, and page errors.

## Boundary

The API Tester deliberately sends requests directly from the user's browser. CORS and browser network restrictions still apply; this is not a backend proxy, an SSRF-safe server service, or a credential vault. The UI offers no token field and the code does not persist API credentials. Requests to third-party services should use only endpoints and data the user is authorized to access.
