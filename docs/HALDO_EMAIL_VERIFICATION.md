# HalDo Account Identity — Email verification primitive

**Status:** isolated backend scaffold. No public registration/verification route and no email provider is connected.

## Contract

`worker/email-verification.mjs` exposes `createEmailVerificationService({ DB, destinationHashKey, now })` with two methods:

- `issueEmailVerification({ userId, emailNormalized })` creates an opaque, 256-bit token for the exact pending user and normalized email already stored in D1.
- `verifyEmailVerification({ token })` confirms the token once and activates the matching pending account.

The token is 32 cryptographically random bytes encoded as a 43-character base64url string. D1 stores only its SHA-256 hash in `auth_challenges.challenge_hash`; the normalized destination is represented by HMAC-SHA-256 under a separate 256-bit secret key, which prevents a database-only reader from cheaply testing a dictionary of common email addresses. The raw token is returned only to a trusted server-side delivery adapter. The service requires a 32-byte base64url `destinationHashKey` (for example a dedicated Cloudflare Worker secret); that key must never be stored in D1 or returned to the caller. It must not be put into a public registration response, browser storage, logs or analytics.

Challenges use purpose `email_verification`, expire after 30 minutes, and have a 60-second per-user issuance cooldown. The cooldown is a local resend guard only; it is not a substitute for IP/device rate limiting, registration abuse controls or email-provider quotas.

Verification checks the token's expiry, one-time state, pending account status and destination hash. It then uses a two-statement D1 `batch()`: consume the challenge and activate only the same pending account, matching the same stored email. Both writes are executed sequentially in one SQLite transaction. If a statement fails, D1 rolls back the batch. A zero-row conditional update is handled as rejection; no session is issued by this module.

## Boundaries still open

- No outbound email delivery, sender domain, template or destination-HMAC secret is configured. A production deployment must provision a dedicated 256-bit secret and define a rotation/versioning policy before issuing real links.
- No HTTP route calls this module; registration and verification remain fail-closed.
- No IP/device abuse limiter is added here. The email-verification resend cooldown is intentionally narrow.
- Email address changes, password reset and account recovery require separate flows.
- Successful email verification activates the account but does not create a tenant, membership or authenticated session.
- The caller must pass the persisted `email_normalized` from the account record, not an address supplied afresh by an unauthenticated browser request.

## Tests

Run `node scripts/test-email-verification.mjs` and `python3 scripts/test-identity-schema.py`. The Node contract suite verifies hashing, token constraints, SQL boundaries and D1 batch behavior. The Python suite executes the corresponding challenge issuance/consumption/activation SQL against the repository's complete SQLite/D1-compatible migrations.
