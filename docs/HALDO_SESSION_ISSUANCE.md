# HalDo Account Identity — Session issuance primitive

**Status:** isolated backend scaffold; not a production login service and not connected to a public Worker route.

## Contract

`worker/session-issuer.mjs` exposes `createSessionIssuer({ DB, now })`. The returned function creates one browser session for a user ID supplied by a trusted server-side caller.

- Session and CSRF tokens are independently generated from 32 cryptographically random bytes and encoded as 43-character base64url strings.
- D1 stores only SHA-256 hashes of those tokens. The raw session token is returned only in the session-cookie value. The raw CSRF token is returned once to a trusted future route handler, which must set it in the readable `__Host-haldo_csrf` cookie on a `Cache-Control: no-store` response; it must never be written to browser storage, URLs, logs or analytics.
- The insert is an `INSERT … SELECT` restricted to `account_status = 'active'` and a non-null `email_verified_at_ms`; the database trigger independently requires an active account.
- The service returns a cookie with `__Host-`, `Path=/`, `Secure`, `HttpOnly`, `SameSite=Lax`, and no `Domain` attribute.
- The initial absolute lifetime is 12 hours. There is no sliding extension or refresh operation in this primitive.
- The optional device label is bounded to 120 Unicode characters and control characters are rejected. Raw user-agent strings are not stored.
- The D1 operation must report exactly one changed row. Zero or an ambiguous result is rejected and no token is returned.

## Security boundary

This module does **not** verify a password, passkey, MFA factor, email challenge or recovery code. A caller must first complete the relevant authentication flow and must never take `userId` from an unauthenticated request as proof of identity. The primitive does not add registration, login, refresh, session listing, origin validation, CSRF validation, account recovery, rate limiting or audit-event handling.

No route imports this module yet. Do not expose it through `/session/login` or registration until password/passkey verification, email verification, anti-abuse/rate limits, origin checks, CSRF response handling, session rotation/revocation policy and production CPU/runtime limits have been separately reviewed and tested. No D1 database is provisioned or migrated by this change.

The 12-hour lifetime is an initial conservative engineering default, not a final product policy. Reauthentication, idle expiry, MFA step-up and device/session management remain open design gates.

## Tests

Run `node scripts/test-session-issuer.mjs` with Node.js 22+. The test uses a D1-compatible fake to inspect the exact SQL and bound values. The existing identity-schema suite continues to exercise the real SQLite/D1-compatible migration constraints, including active-account-only sessions.
