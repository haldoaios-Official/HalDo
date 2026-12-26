# HalDo Music Job Submission API

**Route:** `POST /api/haldo/music/v1/songs`  
**Implementation:** `worker/music-job-submission.js`  
**Worker entry:** `worker/index.js`  
**Contract test:** `scripts/test-media-job-submission.mjs`

## Release boundary

This module implements the authenticated, encrypted creation boundary for a Music Studio job. It is not a login provider, an audio-generation frontend, a job-status API, or a deployment configuration. It returns a queued job identifier only after the durable D1 insert succeeds.

The existing Worker can validate a session that already exists in D1, but the repository does not yet issue user sessions through a login, email-verification, or passkey flow. A caller therefore needs a valid `__Host-haldo_session` cookie and its matching CSRF token from an independently established session. No such login flow is claimed by this change.

The current `wrangler.jsonc` still has no production D1 binding, Queue binding, private R2 bucket, or scheduled trigger. The ACE-Step endpoint, API key, model, payload keyring and cost settings are also not configured here. The handler remains unavailable until those dependencies are deliberately deployed and verified. **This code change alone cannot generate a live song.**

## Request contract

The browser must send all of the following:

- Same-origin `Origin` header.
- Existing host-only `__Host-haldo_session` cookie.
- Matching `X-HalDo-CSRF` header.
- `Content-Type: application/json`.
- An `Idempotency-Key` containing 16–128 allowed ASCII characters.

The CSRF value is SHA-256 hashed and compared in constant time with the hash stored on the active D1 session. Foreign origins, missing sessions, expired/revoked sessions, malformed tokens and mismatched CSRF values are rejected before the request body is read.

The JSON body has exactly three top-level properties:

```json
{
  "tenantId": "tenant-id",
  "providerConnectionId": "verified-connection-id",
  "song": {
    "prompt": "A warm cinematic folk arrangement",
    "lyrics": "Lyrics supplied by the user",
    "durationSeconds": 180,
    "language": "en",
    "instrumental": false
  }
}
```

The request body is streamed with a 64 KiB maximum. The allowlist matches the current Music Studio composer payload, including genre/instrument/form profiles, arrangement options, voice settings and project metadata. Profile metadata is validated but reduced to safe display identifiers before it is sent to the provider. Provider, capability, model, cost, credentials, object keys and output destinations are never accepted from the browser. The existing ACE-Step request builder remains responsible for music-specific duration, lyrics, BPM, language and arrangement validation.

The route currently accepts only Music Studio's exact `music-studio-pro` / `ace-step` / `music.generate` identity. The selected model comes from `ACE_STEP_MODEL` and must appear in the exact verified provider connection's `allowed_models_json` allowlist. That connection must belong to the authenticated user and tenant, reference an active provider-connection consent, and remain verified. The backend derives protected-form policy itself: Qewl, Beyt, Semah and Gnawa require the form-specific user acknowledgement. The client-supplied `culturalReviewRequired` boolean is never trusted; the ACE-Step adapter independently enforces the same policy.

## Encryption and idempotency

Prompt and lyrics are encrypted before D1 insertion using the existing AES-256-GCM / AES-KW media payload envelope. Its authenticated additional data binds the ciphertext to the job ID, tenant, user, app, provider and capability. The D1 row and Queue message contain no plaintext prompt or lyrics; the Queue continues to carry only opaque outbox/job identifiers.

The idempotency key is hashed with tenant, user and app context. A retry with the same normalized request returns the existing job; reuse with a different request fingerprint returns HTTP 409. Object keys in the fingerprint are sorted so JSON property order does not create false collisions.

## Cost and workload guard

The job's estimate is calculated server-side as:

`durationSeconds × HALDO_ACE_STEP_ESTIMATED_COST_PER_SECOND_MICROS`

A single conditional `INSERT ... SELECT` verifies the active tenant, membership, account, provider connection and consent while reserving the estimate against the tenant's UTC-day budget. It also caps the number of active tenant jobs at three. The existing D1 insert trigger creates the dispatch outbox event atomically with the job row. A failed insert is never reported as queued.

This is a **reservation estimate**, not a final provider invoice. The value depends on an operator-calibrated positive cost-per-second setting. Failed jobs are conservatively counted against the day budget; refund/reconciliation and usage-ledger linkage require a separately reviewed implementation.

Text-to-song requests without user-supplied lyrics require `ACE_STEP_5HZ_ADDON_READY=true`. Instrumental requests and requests with supplied lyrics do not use that text-idea add-on gate.

## Required server configuration

All values below are server-side Worker bindings or secrets; never send them from the browser.

| Name | Requirement |
|---|---|
| `DB` | D1 with reviewed identity, tenant, consent, provider and media-job migrations applied |
| `MEDIA_GENERATION_QUEUE` | Cloudflare Queue binding |
| `MEDIA_PRIVATE` | Private R2 bucket binding |
| Scheduled trigger | Must invoke the existing outbox dispatcher/lease recovery handler |
| `HALDO_MEDIA_QUEUE_PIPELINE_READY` | Exact string `true`, only after Queue, D1, R2 and scheduled dispatch are verified |
| `ACE_STEP_API_URL` | HTTPS origin only; server-side |
| `ACE_STEP_API_KEY` | Server-side Worker secret; never browser supplied |
| `ACE_STEP_MODEL` | Exact server-selected model ID, present in the connection allowlist |
| `HALDO_MEDIA_PAYLOAD_KEYRING` | JSON map of version labels to base64url 32-byte wrapping keys |
| `HALDO_MEDIA_PAYLOAD_ACTIVE_KEY_VERSION` | Active version that exists in the keyring |
| `HALDO_ACE_STEP_ESTIMATED_COST_PER_SECOND_MICROS` | Positive integer, operator-calibrated estimate |
| `HALDO_MEDIA_TENANT_DAILY_BUDGET_MICROS` | Positive integer maximum reservation per tenant per UTC day |
| `ACE_STEP_5HZ_ADDON_READY` | Exact string `true` only after the required add-on model has actually been installed and verified |

A missing binding, missing secret, invalid keyring, invalid cost setting or absent pipeline-ready flag returns HTTP 503 before the prompt body is read.

## Not included in this phase

- Session issuance, login, email verification, passkey registration/authentication and CSRF-token bootstrap.
- Browser Music Studio submission integration and user-facing job-status/result polling.
- Private audio download/stream route.
- Actual deployed D1/Queue/R2/scheduled resources and ACE-Step service.
- Final-cost reconciliation and refund/usage-ledger accounting.
- Video generation. The shared ledger/outbox may be reused later, but the current Queue consumer remains ACE-Step music only.

No live model inference is implied by unit fixtures, contract tests, or a queued job response. Release requires real resource provisioning, migration application, login/session issuance, live ACE-Step model readiness, end-to-end generation tests and private result retrieval.
