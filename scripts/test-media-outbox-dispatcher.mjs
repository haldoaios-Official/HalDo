import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
const workerSource = await readFile(new URL('../worker/index.js', import.meta.url), 'utf8');
const workerModule = await import(
  'data:text/javascript;base64,' + Buffer.from(workerSource, 'utf8').toString('base64')
);
const dispatchMediaOutbox = workerModule.dispatchMediaOutbox;
const worker = workerModule.default;

assert.equal(typeof dispatchMediaOutbox, 'function', 'Dispatcher muss als testbarer Worker-Vertrag exportiert sein.');
assert.equal(typeof worker?.scheduled, 'function', 'Worker muss den Scheduler-Handler bereitstellen.');

const now = 1_800_000_000_000;
const hash = (value) => value instanceof Uint8Array ? Buffer.from(value) : Buffer.from(value || []);

function createHarness({
  events = [],
  jobs = {},
  sendError = false,
  leaseChanges = 1,
  ackError = false,
  releaseError = false
} = {}) {
  const calls = [];
  const messages = [];
  const state = {
    events: [...events],
    jobs: structuredClone(jobs)
  };
  const db = {
    calls,
    state,
    prepare(sql) {
      return {
        bind(...values) {
          return {
            async all() {
              calls.push({ kind: 'all', sql, values });
              assert.match(sql, /media_generation_outbox/);
              assert.match(sql, /media_generation_jobs/);
              const [dueAt, expiredAt, canDispatch, limit] = values;
              const results = state.events
                .filter(event => {
                  const due = event.consumedAt === null &&
                    ((event.status === 'pending' && event.availableAt <= dueAt) ||
                     (event.status === 'leased' && event.leaseExpiresAt <= expiredAt));
                  const job = state.jobs[event.jobId];
                  const authorizedState = job &&
                    ((event.eventType === 'dispatch' && canDispatch === 1 && ['queued', 'running'].includes(job.status)) ||
                     (event.eventType === 'cancel' && job.status === 'cancel_requested'));
                  return due && authorizedState;
                })
                .sort((a, b) => a.availableAt - b.availableAt || a.createdAt - b.createdAt)
                .slice(0, limit)
                .map(event => ({
                  event_id: event.eventId,
                  job_id: event.jobId,
                  tenant_id: event.tenantId,
                  requested_by_user_id: event.userId,
                  event_type: event.eventType,
                  delivery_attempts: event.deliveryAttempts
                }));
              return { results };
            },
            async run() {
              calls.push({ kind: 'run', sql, values });
              if (sql.includes("consumed_at_ms IS NOT NULL") &&
                  sql.includes("WHERE status = 'leased'")) {
                const [finalizedAt, updatedAt, expiredAt] = values;
                let changes = 0;
                for (const event of state.events) {
                  if (event.status !== 'leased' || event.leaseExpiresAt > expiredAt ||
                      event.consumedAt === null) continue;
                  event.status = 'delivered';
                  event.leaseOwner = null;
                  event.leaseTokenHash = null;
                  event.leaseExpiresAt = null;
                  event.finalizedAt = finalizedAt;
                  event.updatedAt = updatedAt;
                  changes += 1;
                }
                return { meta: { changes } };
              }
              if (sql.includes("SET status = 'superseded'")) {
                const [finalizedAt, updatedAt, expiredAt] = values;
                let changes = 0;
                for (const event of state.events) {
                  const eligibleLease = event.status === 'leased' && event.leaseExpiresAt <= expiredAt;
                  if (event.status !== 'pending' && !eligibleLease) continue;
                  const job = state.jobs[event.jobId];
                  const stillRequired = job &&
                    ((event.eventType === 'dispatch' && job.status === 'queued') ||
                     (event.eventType === 'cancel' && job.status === 'cancel_requested'));
                  if (stillRequired) continue;
                  event.status = 'superseded';
                  event.leaseOwner = null;
                  event.leaseTokenHash = null;
                  event.leaseExpiresAt = null;
                  event.finalizedAt = finalizedAt;
                  event.updatedAt = updatedAt;
                  changes += 1;
                }
                return { meta: { changes } };
              }
              if (sql.includes("SET status = 'leased'")) {
                const [owner, leaseTokenHash, leaseExpiresAt, updatedAt,
                  eventId, eventType, tenantId, userId, dueAt, expiredAt, canDispatch] = values;
                const event = state.events.find(item => item.eventId === eventId);
                const job = event && state.jobs[event.jobId];
                if (!event || !job ||
                    event.eventType !== eventType ||
                    event.tenantId !== tenantId ||
                    event.userId !== userId ||
                    event.consumedAt !== null ||
                    !((event.status === 'pending' && event.availableAt <= dueAt) ||
                      (event.status === 'leased' && event.leaseExpiresAt <= expiredAt)) ||
                    (eventType === 'dispatch' && (!canDispatch || !['queued', 'running'].includes(job.status))) ||
                    (eventType === 'cancel' && job.status !== 'cancel_requested') ||
                    leaseChanges !== 1) {
                  return { meta: { changes: 0 } };
                }
                event.status = 'leased';
                event.leaseOwner = owner;
                event.leaseTokenHash = new Uint8Array(leaseTokenHash);
                event.leaseExpiresAt = leaseExpiresAt;
                event.deliveryAttempts += 1;
                event.lastErrorCode = null;
                event.finalizedAt = null;
                event.updatedAt = updatedAt;
                return { meta: { changes: 1 } };
              }
              if (sql.includes("SET status = 'pending'")) {
                if (releaseError) throw new Error('synthetic_release_failure');
                const [availableAt, updatedAt, eventId, leaseTokenHash] = values;
                const event = state.events.find(item => item.eventId === eventId);
                if (!event || event.status !== 'leased' ||
                    !hash(event.leaseTokenHash).equals(hash(leaseTokenHash))) {
                  return { meta: { changes: 0 } };
                }
                event.status = 'pending';
                event.leaseOwner = null;
                event.leaseTokenHash = null;
                event.leaseExpiresAt = null;
                event.availableAt = availableAt;
                event.lastErrorCode = 'temporary_failure';
                event.finalizedAt = null;
                event.updatedAt = updatedAt;
                return { meta: { changes: 1 } };
              }
              if (sql.includes("SET status = 'delivered'")) {
                if (ackError) throw new Error('synthetic_ack_failure');
                const [finalizedAt, updatedAt, eventId, leaseTokenHash] = values;
                const event = state.events.find(item => item.eventId === eventId);
                if (!event || event.status !== 'leased' ||
                    !hash(event.leaseTokenHash).equals(hash(leaseTokenHash))) {
                  return { meta: { changes: 0 } };
                }
                event.status = 'delivered';
                event.leaseOwner = null;
                event.leaseTokenHash = null;
                event.leaseExpiresAt = null;
                event.finalizedAt = finalizedAt;
                event.updatedAt = updatedAt;
                return { meta: { changes: 1 } };
              }
              throw new Error('unexpected_d1_statement: ' + sql);
            }
          };
        }
      };
    }
  };
  const queue = {
    async send(message) {
      if (sendError) throw new Error('synthetic_queue_failure');
      messages.push(structuredClone(message));
    }
  };
  return { db, queue, messages, state, calls };
}

function event({
  eventId = 'event-0001',
  jobId = 'job-0001',
  eventType = 'dispatch',
  status = 'pending',
  availableAt = now - 1,
  leaseExpiresAt = null,
  deliveryAttempts = 0,
  tenantId = 'tenant-private',
  userId = 'user-private'
} = {}) {
  return {
    eventId, jobId, eventType, status, availableAt, leaseExpiresAt,
    deliveryAttempts, tenantId, userId, createdAt: now - 500,
    leaseOwner: null, leaseTokenHash: null, lastErrorCode: null,
    finalizedAt: null, consumedAt: null, updatedAt: now - 500
  };
}

function envFor(harness) {
  return {
    DB: harness.db,
    MEDIA_GENERATION_QUEUE: harness.queue,
    MEDIA_PRIVATE: {
      async put() {},
      async delete() {}
    },
    ACE_STEP_API_URL: "https://ace-step.test",
    ACE_STEP_API_KEY: "test-secret",
    HALDO_MEDIA_PAYLOAD_KEYRING: JSON.stringify({ v1: "test-keyring-value" })
  };
}

// Missing bindings leave the dispatcher dormant and do not touch D1.
{
  const skippedDatabase = await dispatchMediaOutbox({}, now);
  assert.deepEqual(skippedDatabase, {
    ok: false, skipped: true, reason: 'database_not_configured'
  });
  const calls = [];
  const skippedQueue = await dispatchMediaOutbox({
    DB: { prepare() { calls.push('prepare'); throw new Error('must_not_read_d1'); } }
  }, now);
  assert.deepEqual(skippedQueue, {
    ok: false, skipped: true, reason: 'queue_not_configured'
  });
  assert.deepEqual(calls, [], 'Ohne Queue-Binding darf der Dispatcher D1 nicht verändern.');
}

// Dispatch and cancel events send only opaque references, then acknowledge the exact lease.
{
  const harness = createHarness({
    events: [
      event(),
      event({ eventId: 'event-cancel', jobId: 'job-cancel', eventType: 'cancel' })
    ],
    jobs: {
      'job-0001': { status: 'queued' },
      'job-cancel': { status: 'cancel_requested' }
    }
  });
  const result = await dispatchMediaOutbox(envFor(harness), now, 8);
  assert.deepEqual(result, {
    ok: true, examined: 2, delivered: 2, sendFailed: 0,
    leaseLost: 0, acknowledgementUncertain: 0
  });
  assert.equal(harness.messages.length, 2);
  assert.deepEqual(Object.keys(harness.messages[0]).sort(), ['event_id', 'event_type', 'job_id']);
  assert.deepEqual(harness.messages[0], {
    event_id: 'event-0001', job_id: 'job-0001', event_type: 'dispatch'
  });
  assert.deepEqual(harness.messages[1], {
    event_id: 'event-cancel', job_id: 'job-cancel', event_type: 'cancel'
  });
  assert.equal(harness.state.events.every(item =>
    item.status === 'delivered' && item.leaseTokenHash === null &&
    item.leaseOwner === null && item.leaseExpiresAt === null
  ), true);
  assert.equal(harness.messages.some(message =>
    Object.keys(message).some(key => /prompt|lyric|secret|media|tenant|user|url/i.test(key))
  ), false, 'Queue darf keine Prompt-, Lyrics-, Secret-, Tenant- oder Medienfelder erhalten.');
}

// Stale pending/expired events are superseded after job state changes; live leases stay untouched.
{
  const staleDispatch = event({ eventId: 'stale-dispatch' });
  const staleCancel = event({
    eventId: 'stale-cancel', jobId: 'job-done', eventType: 'cancel'
  });
  const liveLease = event({
    eventId: 'live-lease', status: 'leased', leaseExpiresAt: now + 60_000
  });
  liveLease.leaseOwner = 'another-dispatcher';
  liveLease.leaseTokenHash = new Uint8Array(32).fill(3);
  const harness = createHarness({
    events: [staleDispatch, staleCancel, liveLease],
    jobs: {
      'job-0001': { status: 'succeeded' },
      'job-done': { status: 'cancelled' },
      'job-live': { status: 'queued' }
    }
  });
  liveLease.jobId = 'job-live';
  const result = await dispatchMediaOutbox(envFor(harness), now);
  assert.equal(result.examined, 0);
  assert.equal(harness.messages.length, 0);
  assert.equal(staleDispatch.status, 'superseded');
  assert.equal(staleCancel.status, 'superseded');
  assert.equal(liveLease.status, 'leased');
  assert.ok(liveLease.leaseTokenHash);
}

// An expired lease can be reclaimed and delivered by a later scheduled run.
{
  const expired = event({
    status: 'leased', leaseExpiresAt: now - 1, deliveryAttempts: 2
  });
  expired.leaseOwner = 'crashed-dispatcher';
  expired.leaseTokenHash = new Uint8Array(32).fill(4);
  const harness = createHarness({
    events: [expired],
    jobs: { 'job-0001': { status: 'queued' } }
  });
  const result = await dispatchMediaOutbox(envFor(harness), now);
  assert.equal(result.delivered, 1);
  assert.equal(expired.status, 'delivered');
  assert.equal(expired.deliveryAttempts, 3);
  assert.equal(expired.leaseOwner, null);
}

// Queue rejection releases only the matching lease and schedules exponential retry.
{
  const pending = event({ deliveryAttempts: 1 });
  const harness = createHarness({
    events: [pending],
    jobs: { 'job-0001': { status: 'queued' } },
    sendError: true
  });
  const result = await dispatchMediaOutbox(envFor(harness), now);
  assert.equal(result.sendFailed, 1);
  assert.equal(result.delivered, 0);
  assert.equal(pending.status, 'pending');
  assert.equal(pending.deliveryAttempts, 2);
  assert.equal(pending.availableAt, now + 2_000);
  assert.equal(pending.lastErrorCode, 'temporary_failure');
  assert.equal(pending.leaseTokenHash, null);
}

// A lost lease is not sent; another dispatcher may have won the conditional update.
{
  const pending = event();
  const harness = createHarness({
    events: [pending],
    jobs: { 'job-0001': { status: 'queued' } },
    leaseChanges: 0
  });
  const result = await dispatchMediaOutbox(envFor(harness), now);
  assert.equal(result.leaseLost, 1);
  assert.equal(harness.messages.length, 0);
  assert.equal(pending.status, 'pending');
}

// If the Queue accepted the message but D1 acknowledgement failed, keep the lease
// and report uncertainty. Expiry/retry may duplicate delivery; this is intentional.
{
  const pending = event();
  const harness = createHarness({
    events: [pending],
    jobs: { 'job-0001': { status: 'queued' } },
    ackError: true
  });
  const result = await dispatchMediaOutbox(envFor(harness), now);
  assert.equal(result.acknowledgementUncertain, 1);
  assert.equal(harness.messages.length, 1);
  assert.equal(pending.status, 'leased');
  assert.ok(pending.leaseTokenHash);
}

// Release failure leaves the bounded lease in place for automatic expiry/reclaim.
{
  const pending = event();
  const harness = createHarness({
    events: [pending],
    jobs: { 'job-0001': { status: 'queued' } },
    sendError: true,
    releaseError: true
  });
  const result = await dispatchMediaOutbox(envFor(harness), now);
  assert.equal(result.sendFailed, 1);
  assert.equal(pending.status, 'leased');
  assert.ok(pending.leaseExpiresAt <= now + 45_000);
}

// Cancellation-only queue delivery remains possible when provider keys, the
// payload keyring or private output storage are unavailable.
{
  const dispatch = event({ eventId: 'event-needs-provider', jobId: 'job-needs-provider' });
  const cancel = event({
    eventId: 'event-cancel-without-provider',
    jobId: 'job-needs-cancel',
    eventType: 'cancel'
  });
  const harness = createHarness({
    events: [dispatch, cancel],
    jobs: {
      'job-needs-provider': { status: 'queued' },
      'job-needs-cancel': { status: 'cancel_requested' }
    }
  });
  const restricted = envFor(harness);
  delete restricted.MEDIA_PRIVATE;
  delete restricted.ACE_STEP_API_URL;
  delete restricted.ACE_STEP_API_KEY;
  delete restricted.HALDO_MEDIA_PAYLOAD_KEYRING;
  const result = await dispatchMediaOutbox(restricted, now);
  assert.equal(result.delivered, 1);
  assert.deepEqual(harness.messages, [{
    event_id: 'event-cancel-without-provider',
    job_id: 'job-needs-cancel',
    event_type: 'cancel'
  }]);
  assert.equal(dispatch.status, 'pending');
  assert.equal(cancel.status, 'delivered');
}


// The scheduled handler uses waitUntil and leaves behavior disabled without bindings.
{
  let waited = null;
  await worker.scheduled({ scheduledTime: now }, {}, {
    waitUntil(promise) { waited = promise; }
  });
  assert.deepEqual(await waited, {
    ok: false, skipped: true, reason: 'database_not_configured'
  });
}

// The Worker's own Queue entrypoint retries safely when D1 is not bound.
{
  const retries = [];
  const batch = {
    messages: [{
      body: { event_id: 'event-no-d1', job_id: 'job-no-d1', event_type: 'dispatch' },
      ack() { throw new Error('A message without D1 must never be acknowledged.'); },
      retry(options) { retries.push(options); }
    }]
  };
  const result = await worker.queue(batch, {});
  assert.deepEqual(result, { received: 1, acknowledged: 0, retried: 1 });
  assert.deepEqual(retries, [{ delaySeconds: 60 }]);
}

// A consumed dispatch event is never sent twice, even after its job lease is released.
{
  const consumed = event({ eventId: 'event-consumed', status: 'delivered' });
  consumed.consumedAt = now - 1;
  const harness = createHarness({
    events: [consumed],
    jobs: { 'job-0001': { status: 'running' } }
  });
  const result = await dispatchMediaOutbox(envFor(harness), now);
  assert.equal(result.examined, 0);
  assert.equal(harness.messages.length, 0);
  assert.equal(consumed.status, 'delivered');
}

// If the Queue accepted an event and the consumer claimed it before the
// dispatcher acknowledgement was persisted, recovery finalizes the expired
// send lease as delivered instead of sending a duplicate.
{
  const consumedLease = event({
    eventId: 'event-consumed-lease',
    status: 'leased',
    leaseExpiresAt: now - 1
  });
  consumedLease.consumedAt = now - 2;
  consumedLease.leaseOwner = 'dispatcher-crashed';
  consumedLease.leaseTokenHash = new Uint8Array(32).fill(7);
  const harness = createHarness({
    events: [consumedLease],
    jobs: { 'job-0001': { status: 'running' } }
  });
  const result = await dispatchMediaOutbox(envFor(harness), now);
  assert.equal(result.examined, 0);
  assert.equal(harness.messages.length, 0);
  assert.equal(consumedLease.status, 'delivered');
  assert.equal(consumedLease.leaseTokenHash, null);
}

console.log('PASS D1 outbox dispatcher claims due events with an expiring conditional lease.');
console.log('PASS Dispatch and cancel messages contain opaque IDs only; no prompts, secrets or media data.');
console.log('PASS Job-state rechecks supersede obsolete pending/expired events while preserving live leases.');
console.log('PASS Expired leases can be reclaimed after a crashed dispatcher.');
console.log('PASS Queue failures release only the matching lease and schedule exponential retry.');
console.log('PASS Concurrent lease loss prevents duplicate in-flight send by the losing dispatcher.');
console.log('PASS Queue acceptance followed by D1 ack failure is reported as uncertain and safely retried.');
console.log('PASS Missing production bindings keep the scheduled dispatcher dormant.');
console.log('HalDo media outbox dispatcher: 8/8 contract groups passed.');
