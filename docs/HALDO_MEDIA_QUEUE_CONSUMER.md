# HalDo Media Generation Queue Consumer

**Module:** worker/media-generation-queue-consumer.js  
**Migrations:** 0005_media_generation_processing_leases.sql, 0006_media_submission_boundary.sql and 0007_media_generation_outbox_consumer_claim.sql  
**Contract test:** scripts/test-media-generation-queue-consumer.mjs

## Purpose

The shared media job ledger and outbox create a durable job and dispatch event atomically. The outbox dispatcher sends only opaque event/job IDs to Cloudflare Queue. The ledger, outbox and Queue transport are designed to be reused by Music Studio and Video Studio without per-app queues, login systems, media libraries or timeline formats. The consumer currently implemented here is deliberately limited to ACE-Step music jobs.

## Current provider scope

The current consumer accepts only jobs with all three exact values:

- `app_id = 'music-studio-pro'`
- `provider_id = 'ace-step'`
- `capability_id = 'music.generate'`

It downloads and stores audio output as `audio_sample` after the ACE-Step task succeeds and the MP3/audio checks pass. Video Studio jobs are rejected before payload decryption or ACE-Step provider construction. **This consumer is not a Video Studio generator.** A video provider needs its own reviewed provider adapter, video container/codec/size/duration validation, private-storage mapping and end-to-end tests before any video job is accepted. It can reuse this shared ledger/outbox/Queue foundation; a second app-specific queue is not required.

## Trust boundaries

- Queue messages are wake-up signals only. The consumer reloads the exact outbox event and media job from D1 before doing work.
- The job is rejoined to the current user, tenant, active membership, provider connection and consent. The stored provider, capability, app, connection consent and operator Secret binding must match exactly.
- A revoked/suspended account, tenant, membership, provider connection or consent prevents payload decryption and provider submission.
- Prompt/Lyrics ciphertext is decrypted only after the joined owner/tenant/provider/consent checks. The wrapped DEK is unwrapped through the server-side versioned keyring; plaintext is never added to Queue messages.
- A conditional D1 batch claims a short-lived processing lease with a random token hash and stamps the exact outbox event with immutable consumed_at_ms in the same transaction. A delayed duplicate cannot reclaim the job after the processing lease is released.
- Immediately before the ACE-Step request, the consumer checks active grants and writes an immutable provider-submission boundary timestamp.

## At-most-once provider submission boundary

ACE-Step's documented interface returns a task ID only after accepting the request; it does not document a client-supplied idempotency key. A Worker can therefore stop after the provider accepted a paid generation but before D1 persisted that task ID. Retrying that submit could create a second paid song.

HalDo uses a conservative rule:

1. If a stale dispatching job has no provider-submission-start timestamp, and its attempt limit is not exhausted, it can safely return to queued and the D1 outbox trigger creates a new dispatch event.
2. Once the immutable submission-start timestamp exists, a stale dispatching job with no saved task ID is ambiguous and fails closed as provider_timeout. It is never blindly submitted again.
3. Once a provider task ID is saved, subsequent Queue messages resume status polling against that exact task reference. Prompt/Lyrics decryption and initial provider submission are not repeated.

This favors avoiding duplicate paid model calls over automatically recovering an ambiguous submission. The UI should surface the failure and allow the user to deliberately create a new job.

## Polling and final media

- Running tasks schedule a new durable dispatch outbox event with a future available_at timestamp; they do not hold a Worker request open while the model runs. Every poll event has its own one-time consumer acknowledgement, so an old Queue message cannot trigger an extra poll.
- Poll count is bounded at 300, and provider retry intervals are bounded by the job/outbox lease logic.
- Only provider status succeeded is eligible for audio download.
- The adapter validates same-origin provider paths, redirect behavior, audio MIME, MP3 container signature, 20-MiB byte bound and duration metadata.
- Actual audio bytes are written to the private R2 binding MEDIA_PRIVATE. A SHA-256 digest and same-user/same-tenant private_media record are inserted in D1; the job only becomes succeeded if the exact private row and lease both match.
- If D1 persistence fails after R2 write, the R2 object is deleted on a best-effort basis. If the operation is uncertain, it is retried under a new lease; it is not reported as success.

## Cancellation

An unstarted queued/dispatching job can be marked cancelled when no processing lease or provider submission boundary exists.

ACE-Step 1.5 currently has no cancellation endpoint in the adapter contract. If a remote task reference exists, or submission might already have begun, HalDo keeps the job visibly cancel_requested. The consumer acknowledges the cancellation message rather than retrying forever, and it never claims the remote provider task was cancelled. A later provider-specific cancellation capability would need a separate tested adapter contract.

## Current release boundary

**Code/schema/tests only. Not active in production.**

The repository still has no production D1 database binding, Queue binding/consumer configuration, scheduled trigger, private R2 bucket, login/session issuer, CSRF/bootstrap flow, payload-keyring Worker Secret, ACE-Step endpoint or ACE-Step API key. The Cloudflare Worker path cannot yet generate a live AI song; the queue consumer is dormant until those exact resources and secrets are deliberately configured and deployed. Video Studio generation is also not implemented by this ACE-Step audio consumer.

The session-authenticated Music job API groundwork is now implemented in `worker/media-job-api.js` and wired to the existing Worker route. It provides authenticated song submission, idempotency, encrypted request storage, tenant daily/active-job limits, job status and owner-scoped private MP3 retrieval. This is code and contract-test coverage only; it is not deployed or active. The remaining production gates are: a reviewed session issuer/login and CSRF bootstrap; a deliberate production D1 binding with reviewed migrations; Queue consumer and scheduled trigger bindings; private R2; payload-keyring and ACE-Step Worker Secrets including a trusted model allowlist; operational rate limiting and real cost reconciliation; Browser `window.HalDoServices.music` integration; and a live ACE-Step request plus private audio round-trip. No prompt or lyric is submitted by CI. Before live video generation, add and verify a video-specific provider adapter and output-validation/storage contract on this same shared job infrastructure.

### Song-Composer capability boundary

The current ACE-Step path accepts `auto`, `description-to-song`, `lyrics-to-song`, `instrumental-first` and `with-vocals`. The authenticated payload now preserves the selected production profile, requested song structure, focus section and automatic-arrangement preference; these are prompt-level creative directions, not proof that ACE-Step can reproduce a cultural form or edit an existing audio file.

Modes that require an input recording or MIDI stream, one-track extraction, source-audio extension, karaoke separation, multi-variant output or replacement of an existing section remain unsupported. Examples include `hummed-melody`, `midi-notes`, `develop-existing`, `section-replace`, `style-variants`, `karaoke` and `extend-song`. They are rejected before a provider submission instead of being silently treated as ordinary text-to-music. Dedicated adapters and real media fixtures are required before those modes can be enabled.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**


## Authenticated Music job API groundwork (26.12.2026)

**Module:** `worker/media-job-api.js`  
**Worker routes:**
- `POST /api/haldo/music/v1/songs` creates a Music Studio job.
- `GET /api/haldo/music/v1/jobs/{jobId}` reads the authenticated owner's status.
- `GET /api/haldo/music/v1/jobs/{jobId}/result` streams the completed private MP3.

Submission validates the exact same-origin `Origin`, an already-issued active host-only session, and the session-bound `X-HalDo-CSRF` hash before reading the bounded JSON request. The API accepts only a verified `ace-step` / `music.generate` connection with a non-null `last_tested_at_ms`, active membership/tenant/consent, and a model explicitly listed in that connection's server-side allowlist. Viewer-role memberships cannot submit. The provider key remains a Worker Secret reference; no key is accepted from the browser.

Prompt and lyrics are envelope-encrypted with AES-256-GCM and AES-KW using the existing `worker/media-payload-crypto.js`. An idempotency key is stored only as a SHA-256 hash; retries with the same content reuse the existing job, while changed content with the same key returns HTTP 409. A single conditional D1 insert enforces positive estimated-cost reservation, daily budget, daily job count, active-job limits and a rolling per-user submission window before the existing outbox trigger queues the job. The per-user window defaults to five successfully created jobs per minute and can be lowered or raised up to 30 with `HALDO_MEDIA_USER_PER_MINUTE_JOB_LIMIT`; the check and job insert are atomic, so concurrent submissions cannot bypass the persisted-job cap. The result route checks current owner/membership/tenant, then streams only the matching private R2 object with `private, no-store` headers. The mutating POST requires an exact Origin header; read-only GETs require the active session, allow a missing Origin header for normal same-origin browser fetches, and reject an explicitly foreign Origin.

Protected cultural-form approvals are derived from `HALDO_CULTURAL_FORM_POLICY_JSON` on the server. A browser-supplied approval flag is ignored. The policy format contains `protectedFormIds` and `approvedFormIds`; a protected ID must appear in both lists before the ACE-Step adapter receives the derived approval. The ACE-Step adapter independently protects the known `qewl`, `beyt`, `semah` and `gnawa` IDs and rejects conflicting regional-form IDs or protected display names, so this rule does not depend on the browser-supplied review flag.

**Important limits:** The configured per-second cost is an estimate used for conservative quota reservation, not the actual provider charge or final usage-ledger reconciliation. Failed jobs are still counted against that day's estimated budget until a separately reviewed refund/reconciliation flow exists. The per-user rolling job window limits successfully persisted jobs; it is not an IP-level or failed-request rate limiter. Edge-level/IP throttling and abuse monitoring remain separate operational requirements. The dedicated text-only `/lyrics` endpoint remains unavailable because a separate Lyrics Writer service is not implemented. Cancellation and browser-side queue polling/import are not part of this phase.

**Not live:** The current `wrangler.jsonc` still has no D1, Queue, scheduled-trigger or private R2 bindings, and there is no login/session issuer or CSRF bootstrap. The browser Music Studio is not yet wired to these routes. The API remains fail-closed until all reviewed resources/secrets and a real end-to-end ACE-Step run are in place. The contract test `scripts/test-media-job-api.mjs` uses synthetic D1/provider fixtures; it does not call ACE-Step or generate an actual song.


**Explicit activation gates:** In addition to all bindings and secrets, song submission requires both Worker variables `HALDO_MEDIA_GENERATION_ENABLED=true` and `HALDO_MEDIA_QUEUE_DISPATCH_ENABLED=true`. Neither is configured in the repository. They must be enabled only after the login/session flow, scheduled outbox dispatcher, private storage and live provider round-trip have been reviewed.
