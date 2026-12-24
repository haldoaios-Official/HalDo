# HalDo Media Outbox Dispatcher

**Stand:** 24.12.2026  
**Runtime:** `worker/index.js`  
**Contract test:** `scripts/test-media-outbox-dispatcher.mjs`  
**Queue payload:** opaque event/job IDs only

## Purpose

The media-job migration provides a durable D1 outbox. This Worker addition implements the first delivery hop from that outbox to a Cloudflare Queue. It does not execute music/video generation and does not call any provider.

The shared architecture remains one pipeline for Music Studio and Video Studio. There is no separate per-app queue or job store.

## Dispatch lifecycle

1. A scheduled Worker invocation requires both `env.DB` and `env.MEDIA_GENERATION_QUEUE`. If either binding is absent, it returns a skipped result without touching D1.
2. Obsolete pending events and expired leases are marked `superseded` when their job is no longer in the matching state. A live lease is not changed.
3. Due `dispatch` events are eligible only while the matching job is `queued`. Due `cancel` events are eligible only while the matching job is `cancel_requested`.
4. Each candidate is claimed with a conditional D1 update, a random lease-token hash, a 45-second expiration and an incremented delivery-attempt count. A competing dispatcher that did not win the conditional update cannot send the event.
5. The Queue receives only `event_id`, `job_id` and `event_type`. No prompt, lyrics, encrypted payload, tenant/user data, provider task reference, credential, signed URL or media bytes are copied into the message.
6. After Queue acceptance, the dispatcher acknowledges the same lease as `delivered`. A send failure releases only the matching lease to `pending` with exponential backoff capped at 15 minutes.
7. If Queue acceptance succeeds but the D1 acknowledgement fails, the lease is left to expire. A later run may send a duplicate. This is intentionally at-least-once delivery; the consumer must deduplicate from D1 and claim the job conditionally before doing any provider work.

## Safety and concurrency

- A D1 row is the source of truth; a queue message is only a wake-up signal.
- Every claim rechecks event identity, tenant/user binding, due time, lease expiry and the required job status.
- A lease hash is stored, not the random lease token.
- A live lease is not superseded by cleanup.
- Queue errors never mark a job successful or change its generation status.
- The dispatcher never reads a media-job request payload or provider secret.
- The message body is not an authorization credential. A future consumer must re-read the event and job from D1, verify the event status and ownership, perform an idempotent claim, and re-check provider connection and consent before dispatching upstream.
- Queue delivery is not proof of generation. A job becomes successful only after the later consumer/provider path has verified and stored real media bytes.

## Current release boundary

**Code and contract tests only; not active in production.**

The current `wrangler.jsonc` still has no D1 database binding, Queue binding or Cron trigger. No production database or Queue resource was created, no remote migration was applied, and no deployment was performed. The current Worker therefore does not run this dispatcher on a schedule.

Do not configure the Queue binding or enable the Cron trigger until the reviewed consumer is deployed and its duplicate-delivery, ownership, cancellation, quota, timeout and provider-output tests pass. Do not send live jobs to a queue without a consumer that can safely claim and process them.

The next implementation step is the queue consumer and idempotent D1 job-claim protocol. It must not be enabled until the provider, private media storage, key management, budget controls and real end-to-end media validation have been configured and reviewed.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**
