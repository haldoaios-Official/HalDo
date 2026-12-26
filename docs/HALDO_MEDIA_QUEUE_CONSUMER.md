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

Before live music generation: add a session-authenticated, CSRF-protected job-creation/status/result API; enforce tenant quotas, rate limits and cost budgets; apply reviewed D1 migrations to a real D1 database; configure Queue, Cron and private R2 bindings; provision the payload keyring and ACE-Step secrets in Cloudflare Worker Secrets; then test a real ACE-Step request and private audio round-trip end to end. Before live video generation, add and verify a video-specific provider adapter and output-validation/storage contract on this same shared job infrastructure.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**
