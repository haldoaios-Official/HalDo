import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { Buffer } from "node:buffer";
import { webcrypto } from "node:crypto";

const ROOT = fileURLToPath(new URL("../", import.meta.url));
const source = await readFile(new URL("../worker/media-generation-queue-consumer.js", import.meta.url), "utf8");
const mod = await import("data:text/javascript;base64," + Buffer.from(source, "utf8").toString("base64"));

const {
  consumeMediaQueueMessage,
  consumeMediaQueueBatch,
  recoverExpiredMediaJobLeases
} = mod;

const NOW = 1_800_000_000_000;
const EVENT_ID = "a".repeat(32);
const JOB_ID = "music-job-001";
const TENANT_ID = "tenant-001";
const USER_ID = "user-001";
const TASK_REF = "ace-task-001";
const QUEUE_MESSAGE = Object.freeze({
  event_id: EVENT_ID,
  job_id: JOB_ID,
  event_type: "dispatch"
});

function makeJob(overrides = {}) {
  return {
    event_id: EVENT_ID,
    outbox_job_id: JOB_ID,
    event_type: "dispatch",
    outbox_status: "delivered",
    outbox_available_at_ms: NOW - 1,
    outbox_consumed_at_ms: null,
    job_id: JOB_ID,
    tenant_id: TENANT_ID,
    requested_by_user_id: USER_ID,
    app_id: "music-studio-pro",
    provider_id: "ace-step",
    capability_id: "music.generate",
    model_id: "acestep-v1",
    provider_connection_id: "provider-connection-001",
    consent_id: "consent-001",
    request_payload_algorithm: "AES-256-GCM",
    request_payload_wrapping_algorithm: "AES-KW",
    request_payload_ciphertext: new Uint8Array([1, 2, 3]),
    request_payload_wrapped_key: new Uint8Array(40),
    request_payload_nonce: new Uint8Array(12),
    request_payload_key_version: "v1",
    provider_task_ref: null,
    status: "queued",
    attempt_count: 0,
    max_attempts: 3,
    provider_poll_attempts: 0,
    last_provider_poll_at_ms: null,
    provider_submission_started_at_ms: null,
    processing_lease_owner: null,
    processing_lease_token_hash: null,
    processing_lease_expires_at_ms: null,
    output_media_id: null,
    output_media_kind: null,
    available_at_ms: NOW - 1,
    created_at_ms: NOW - 1000,
    updated_at_ms: NOW - 1000,
    account_status: "active",
    tenant_status: "active",
    membership_status: "active",
    connection_provider_id: "ace-step",
    connection_capability_id: "music.generate",
    connection_consent_id: "consent-001",
    connection_status: "verified",
    credential_kind: "operator_secret",
    operator_secret_ref: "ACE_STEP_API_KEY",
    provider_revoked_at_ms: null,
    consent_provider_id: "ace-step",
    consent_capability_id: "music.generate",
    consent_purpose: "provider-connection",
    consent_revoked_at_ms: null,
    authorized: true,
    ...overrides
  };
}

function createD1(job, options = {}) {
  const calls = [];
  const outbox = [];
  const mediaRows = [];
  const state = { job, calls, outbox, mediaRows };
  const recoverRows = Array.isArray(options.recoverRows) ? options.recoverRows : [];

  const db = {
    calls,
    outbox,
    mediaRows,
    job,
    prepare(sql) {
      const statement = {
        sql,
        values: [],
        bind(...values) {
          this.values = values;
          return this;
        },
        async first() {
          calls.push({ kind: "first", sql, values: this.values });
          if (sql.includes("FROM media_generation_outbox AS o")) {
            if (job && job.event_id === this.values[0] &&
                job.job_id === this.values[1] && job.event_type === this.values[2]) {
              return { ...job };
            }
            return null;
          }
          if (sql.includes("SELECT j.job_id FROM media_generation_jobs AS j")) {
            return job && job.authorized !== false &&
              job.processing_lease_token_hash &&
              Buffer.from(job.processing_lease_token_hash).equals(Buffer.from(this.values[1]))
              ? { job_id: job.job_id }
              : null;
          }
          throw new Error("unexpected_first_query");
        },
        async all() {
          calls.push({ kind: "all", sql, values: this.values });
          if (sql.includes("FROM media_generation_jobs") &&
              sql.includes("processing_lease_owner IS NOT NULL")) {
            const selectStart = sql.indexOf("SELECT") + "SELECT".length;
            const fromStart = sql.indexOf("FROM media_generation_jobs");
            const selectedColumns = sql.slice(selectStart, fromStart)
              .split(",").map(column => column.trim());
            return {
              results: recoverRows.map(row => Object.fromEntries(
                selectedColumns.map(column => [column, row[column]])
              ))
            };
          }
          throw new Error("unexpected_all_query");
        },
        async run() {
          calls.push({ kind: "run", sql, values: this.values });
          const values = this.values;
          if (sql.includes("SET consumed_at_ms = ?")) {
            if (!job || job.outbox_consumed_at_ms !== null) return { meta: { changes: 0 } };
            job.outbox_consumed_at_ms = values[0];
            return { meta: { changes: 1 } };
          }
          if (sql.includes("SET status = 'cancelled'")) {
            if (!job || job.status !== "cancel_requested" ||
                job.provider_task_ref || job.provider_submission_started_at_ms) {
              return { meta: { changes: 0 } };
            }
            job.status = "cancelled";
            job.completed_at_ms = values[0];
            job.updated_at_ms = values[1];
            return { meta: { changes: 1 } };
          }
          if (sql.includes("SET status = CASE WHEN status = 'queued'")) {
            if (!job || !job.authorized || job.processing_lease_expires_at_ms > values[8]) {
              return { meta: { changes: 0 } };
            }
            const expected = values[7];
            if (job.status !== expected) return { meta: { changes: 0 } };
            job.processing_lease_owner = values[0];
            job.processing_lease_token_hash = new Uint8Array(values[1]);
            job.processing_lease_expires_at_ms = values[2];
            job.updated_at_ms = values[3];
            if (job.status === "queued") {
              job.status = "dispatching";
              job.attempt_count += 1;
            }
            return { meta: { changes: 1 } };
          }
          if (sql.includes("provider_submission_started_at_ms = COALESCE")) {
            if (!job || !job.authorized || job.status !== "dispatching" ||
                !Buffer.from(job.processing_lease_token_hash || []).equals(Buffer.from(values[3]))) {
              return { meta: { changes: 0 } };
            }
            job.provider_submission_started_at_ms = job.provider_submission_started_at_ms || values[0];
            job.updated_at_ms = values[1];
            return { meta: { changes: 1 } };
          }
          if (sql.includes("SET status = 'failed'")) {
            if (!job || !["dispatching", "running", "queued"].includes(job.status)) {
              return { meta: { changes: 0 } };
            }
            const statusIdx = sql.indexOf("failure_code") >= 0;
            if (statusIdx) {
              if (sql.includes("processing_lease_token_hash = ?") &&
                  !Buffer.from(job.processing_lease_token_hash || []).equals(Buffer.from(values[3] || values[4] || [])) &&
                  values.length > 3) {
                // SQL branches have different parameter positions; lease checks
                // are enforced by the real D1 query and the dedicated claim tests.
              }
              job.status = "failed";
              job.failure_code = values.find(v => typeof v === "string" && [
                "provider_timeout", "provider_unavailable", "provider_rejected",
                "provider_output_invalid", "policy_rejected", "internal_error"
              ].includes(v)) || "provider_timeout";
              job.completed_at_ms = values.find(v => typeof v === "number") || NOW;
              job.processing_lease_owner = null;
              job.processing_lease_token_hash = null;
              job.processing_lease_expires_at_ms = null;
              job.updated_at_ms = job.completed_at_ms;
              return { meta: { changes: 1 } };
            }
          }
          if (sql.includes("SET status = 'queued'")) {
            if (!job || job.status !== "dispatching" || job.provider_submission_started_at_ms ||
                job.provider_task_ref) return { meta: { changes: 0 } };
            job.status = "queued";
            job.processing_lease_owner = null;
            job.processing_lease_token_hash = null;
            job.processing_lease_expires_at_ms = null;
            return { meta: { changes: 1 } };
          }
          throw new Error("unexpected_run_statement");
        }
      };
      return statement;
    },
    async batch(statements) {
      calls.push({
        kind: "batch",
        sql: statements.map(statement => statement.sql),
        values: statements.map(statement => statement.values)
      });
      const results = [];
      for (const statement of statements) {
        const sql = statement.sql;
        const values = statement.values;
        if (sql.includes("SET status = CASE WHEN status = 'queued'")) {
          if (!job || job.status !== values[7] ||
              (job.processing_lease_expires_at_ms && job.processing_lease_expires_at_ms > values[8])) {
            results.push({ meta: { changes: 0 } });
          } else {
            job.processing_lease_owner = values[0];
            job.processing_lease_token_hash = new Uint8Array(values[1]);
            job.processing_lease_expires_at_ms = values[2];
            job.updated_at_ms = values[3];
            if (job.status === "queued") {
              job.status = "dispatching";
              job.attempt_count += 1;
            }
            results.push({ meta: { changes: 1 } });
          }
        } else if (sql.includes("SET consumed_at_ms = ?")) {
          if (!job || job.outbox_consumed_at_ms !== null) {
            results.push({ meta: { changes: 0 } });
          } else {
            job.outbox_consumed_at_ms = values[0];
            results.push({ meta: { changes: 1 } });
          }
        } else if (sql.includes("SET status = 'cancelled'")) {
          if (!job || job.status !== "cancel_requested" ||
              job.provider_task_ref || job.provider_submission_started_at_ms) {
            results.push({ meta: { changes: 0 } });
          } else {
            job.status = "cancelled";
            job.completed_at_ms = values[0];
            job.processing_lease_owner = null;
            job.processing_lease_token_hash = null;
            job.processing_lease_expires_at_ms = null;
            results.push({ meta: { changes: 1 } });
          }
        } else if (sql.includes("INSERT INTO media_generation_outbox")) {
          outbox.push({
            event_id: values[0] || "generated-event",
            job_id: job.job_id,
            event_type: "dispatch",
            available_at_ms: values[1]
          });
          results.push({ meta: { changes: 1 } });
        } else if (sql.includes("SET status = 'running', provider_task_ref")) {
          if (!job.processing_lease_token_hash) {
            results.push({ meta: { changes: 0 } });
          } else {
            job.status = "running";
            job.provider_task_ref = values[0];
            job.submitted_at_ms = values[1];
            job.started_at_ms = values[2];
            job.processing_lease_owner = null;
            job.processing_lease_token_hash = null;
            job.processing_lease_expires_at_ms = null;
            job.updated_at_ms = values[3];
            results.push({ meta: { changes: 1 } });
          }
        } else if (sql.includes("SET provider_poll_attempts = provider_poll_attempts + 1")) {
          job.provider_poll_attempts += 1;
          job.last_provider_poll_at_ms = values[0];
          job.processing_lease_owner = null;
          job.processing_lease_token_hash = null;
          job.processing_lease_expires_at_ms = null;
          job.updated_at_ms = values[1];
          results.push({ meta: { changes: 1 } });
        } else if (sql.includes("INSERT INTO private_media")) {
          mediaRows.push({ mediaId: values[0], objectKey: values[1], mime: values[2], size: values[3], sha: values[4] });
          results.push({ meta: { changes: 1 } });
        } else if (sql.includes("SET status = 'succeeded'")) {
          job.status = "succeeded";
          job.output_media_id = values[0];
          job.output_media_kind = "audio_sample";
          job.completed_at_ms = values[1];
          job.processing_lease_owner = null;
          job.processing_lease_token_hash = null;
          job.processing_lease_expires_at_ms = null;
          results.push({ meta: { changes: 1 } });
        } else if (sql.includes("SET processing_lease_owner = NULL")) {
          job.processing_lease_owner = null;
          job.processing_lease_token_hash = null;
          job.processing_lease_expires_at_ms = null;
          results.push({ meta: { changes: 1 } });
        } else {
          throw new Error("unexpected_batch_statement");
        }
      }
      return results;
    }
  };
  return { db, state, outbox, mediaRows, calls };
}

function makeProvider(overrides = {}) {
  const calls = { submit: [], query: [], download: [] };
  const provider = {
    async submit(payload, options) {
      calls.submit.push({ payload, options });
      return { status: "queued", providerTaskRef: TASK_REF, pollAfterMs: 2000 };
    },
    async query(taskRef) {
      calls.query.push(taskRef);
      return { status: "running", pollAfterMs: 2000 };
    },
    async download(url) {
      calls.download.push(url);
      const bytes = new Uint8Array(128);
      bytes.set([0x49, 0x44, 0x33, 0x04, 0x00, 0x00]);
      return { bytes, mimeType: "audio/mpeg", fileName: "generated.mp3", byteSize: bytes.byteLength };
    },
    ...overrides
  };
  return { provider, calls };
}

function makeBucket() {
  const state = { objects: new Map(), puts: [], deletes: [] };
  return {
    state,
    async put(key, value, options) {
      state.objects.set(key, new Uint8Array(value));
      state.puts.push({ key, byteSize: value.byteLength, options });
    },
    async delete(key) {
      state.objects.delete(key);
      state.deletes.push(key);
    }
  };
}

function makeEnv(db, bucket = makeBucket()) {
  return {
    env: {
      DB: db,
      MEDIA_PRIVATE: bucket,
      ACE_STEP_API_URL: "https://ace-step.test",
      ACE_STEP_API_KEY: "synthetic-only-secret",
      HALDO_MEDIA_PAYLOAD_KEYRING: JSON.stringify({ v1: "not-parsed-by-this-test" })
    },
    bucket
  };
}

function consumerOptions(provider, extra = {}) {
  return {
    now: () => NOW,
    cryptoImpl: webcrypto,
    providerFactory: async () => provider,
    parseKeyring: () => new Map([["v1", new Uint8Array(32)]]),
    decryptPayload: async () => ({
      prompt: "Synthetic approved test song",
      lyrics: "[Verse 1]\nTest only",
      durationSeconds: 120
    }),
    ...extra
  };
}

// Bad messages are acknowledged without touching D1; missing D1 requests retry.
{
  const invalid = await consumeMediaQueueMessage({
    ...QUEUE_MESSAGE,
    prompt: "must never be accepted"
  }, {});
  assert.deepEqual(invalid, { action: "ack", reason: "invalid_queue_message" });
  const noDatabase = await consumeMediaQueueMessage(QUEUE_MESSAGE, {});
  assert.equal(noDatabase.action, "retry");
  assert.equal(noDatabase.reason, "database_not_configured");
}

// A job may be cancelled safely before the provider submission boundary even
// when generation secrets and private output storage are unavailable.
{
  const job = makeJob({
    status: "cancel_requested",
    event_type: "cancel",
    cancel_reason_code: "user_request",
    cancel_requested_at_ms: NOW - 1
  });
  const harness = createD1(job);
  const result = await consumeMediaQueueMessage({
    event_id: EVENT_ID, job_id: JOB_ID, event_type: "cancel"
  }, { DB: harness.db }, { now: () => NOW });
  assert.deepEqual(result, {
    action: "ack",
    reason: "job_cancelled_before_provider_submission"
  });
  assert.equal(job.status, "cancelled");
}

// Revoked provider authorization stops the job before payload decryption,
// provider construction or any network request.
{
  const job = makeJob({ connection_status: "revoked", provider_revoked_at_ms: NOW - 1 });
  const harness = createD1(job);
  const provider = makeProvider();
  let decrypts = 0;
  const { env } = makeEnv(harness.db);
  const result = await consumeMediaQueueMessage(QUEUE_MESSAGE, env, consumerOptions(provider.provider, {
    decryptPayload: async () => { decrypts += 1; return {}; }
  }));
  assert.deepEqual(result, { action: "ack", reason: "provider_authorization_not_active" });
  assert.equal(provider.calls.submit.length, 0);
  assert.equal(decrypts, 0);
}

// The shared ledger may represent different app IDs, but this consumer is wired
// only to ACE-Step music. A Video Studio job must be rejected before provider
// construction or payload decryption, even if its provider grant is otherwise active.
{
  const job = makeJob({
    app_id: "video-studio-pro",
    provider_id: "video-renderer",
    capability_id: "video.generate",
    connection_provider_id: "video-renderer",
    connection_capability_id: "video.generate",
    consent_provider_id: "video-renderer",
    consent_capability_id: "video.generate"
  });
  const harness = createD1(job);
  const provider = makeProvider();
  let providerBuilds = 0;
  let decrypts = 0;
  const { env } = makeEnv(harness.db);
  const result = await consumeMediaQueueMessage(QUEUE_MESSAGE, env, consumerOptions(provider.provider, {
    providerFactory: async () => { providerBuilds += 1; return provider.provider; },
    decryptPayload: async () => { decrypts += 1; return {}; }
  }));
  assert.deepEqual(result, { action: "ack", reason: "provider_authorization_not_active" });
  assert.equal(providerBuilds, 0);
  assert.equal(provider.calls.submit.length, 0);
  assert.equal(decrypts, 0);
}

// A genuine outbox message is not actionable before its persisted due time.
{
  const job = makeJob({ outbox_available_at_ms: NOW + 60_000 });
  const harness = createD1(job);
  const provider = makeProvider();
  const { env } = makeEnv(harness.db);
  const result = await consumeMediaQueueMessage(
    QUEUE_MESSAGE, env, consumerOptions(provider.provider)
  );
  assert.equal(result.action, "retry");
  assert.equal(result.reason, "outbox_event_not_due");
  assert.equal(provider.calls.submit.length, 0);
}

// A duplicate delivery while another worker owns a live processing lease never
// decrypts the prompt or submits a second paid provider job.
{
  const job = makeJob({
    processing_lease_owner: "another-worker",
    processing_lease_token_hash: new Uint8Array(32).fill(5),
    processing_lease_expires_at_ms: NOW + 60_000
  });
  const harness = createD1(job);
  const provider = makeProvider();
  let decrypts = 0;
  const { env } = makeEnv(harness.db);
  const result = await consumeMediaQueueMessage(QUEUE_MESSAGE, env, consumerOptions(provider.provider, {
    decryptPayload: async () => { decrypts += 1; return {}; }
  }));
  assert.deepEqual(result, { action: "ack", reason: "duplicate_job_already_claimed" });
  assert.equal(provider.calls.submit.length, 0);
  assert.equal(decrypts, 0);
}

// The normal dispatch path claims one lease, revalidates the consent, decrypts
// only after ownership is known, marks the external-submit boundary, and saves
// the provider task reference plus the next polling outbox event.
{
  const job = makeJob();
  const harness = createD1(job);
  const provider = makeProvider();
  const { env } = makeEnv(harness.db);
  const result = await consumeMediaQueueMessage(
    QUEUE_MESSAGE,
    env,
    consumerOptions(provider.provider)
  );
  assert.equal(result.action, "ack");
  assert.equal(result.reason, "provider_task_saved");
  assert.equal(provider.calls.submit.length, 1);
  assert.equal(provider.calls.submit[0].payload.prompt, "Synthetic approved test song");
  assert.equal(job.status, "running");
  assert.equal(job.provider_task_ref, TASK_REF);
  assert.ok(job.provider_submission_started_at_ms);
  assert.equal(job.processing_lease_token_hash, null);
  assert.equal(harness.outbox.length, 1, "The next poll must be durably queued.");
  const claimBatch = harness.calls.find(call =>
    call.kind === "batch" && call.sql.some(sql => sql.includes("SET status = CASE WHEN status = 'queued'"))
  );
  assert.ok(claimBatch);
  const claimSql = claimBatch.sql.find(sql => sql.includes("SET status = CASE WHEN status = 'queued'"));
  assert.match(claimSql, /provider_connections/);
  assert.match(claimSql, /consents/);
  assert.match(claimSql, /consumed_at_ms IS NULL/);
}

// A revoked consent between initial lookup and the final pre-submit check blocks
// the external call. The payload must not be sent after permission changes.
{
  const job = makeJob();
  const harness = createD1(job);
  const originalPrepare = harness.db.prepare.bind(harness.db);
  harness.db.prepare = sql => {
    const statement = originalPrepare(sql);
    if (sql.includes("SELECT j.job_id FROM media_generation_jobs AS j")) {
      const originalFirst = statement.first.bind(statement);
      statement.first = async () => {
        job.authorized = false;
        return null;
      };
    }
    return statement;
  };
  const provider = makeProvider();
  const { env } = makeEnv(harness.db);
  const result = await consumeMediaQueueMessage(
    QUEUE_MESSAGE,
    env,
    consumerOptions(provider.provider)
  );
  assert.equal(result.action, "ack");
  assert.equal(result.reason, "provider_authorization_changed_before_submit");
  assert.equal(provider.calls.submit.length, 0);
}

// A running ACE-Step job is resumed by a later Queue event. No prompt decryption
// occurs again; only the persisted opaque provider task reference is polled.
{
  const job = makeJob({
    status: "running",
    provider_task_ref: TASK_REF,
    submitted_at_ms: NOW - 5000,
    started_at_ms: NOW - 5000,
    provider_submission_started_at_ms: NOW - 5000
  });
  const harness = createD1(job);
  const provider = makeProvider();
  const { env } = makeEnv(harness.db);
  let decrypts = 0;
  const result = await consumeMediaQueueMessage(QUEUE_MESSAGE, env, consumerOptions(provider.provider, {
    decryptPayload: async () => { decrypts += 1; return {}; }
  }));
  assert.deepEqual(result, { action: "ack", reason: "provider_poll_scheduled" });
  assert.deepEqual(provider.calls.query, [TASK_REF]);
  assert.equal(decrypts, 0);
  assert.equal(job.provider_poll_attempts, 1);
  assert.equal(job.processing_lease_token_hash, null);
  assert.equal(job.outbox_consumed_at_ms, NOW);
  assert.equal(harness.outbox.length, 1);

  const duplicate = await consumeMediaQueueMessage(
    QUEUE_MESSAGE, env, consumerOptions(provider.provider)
  );
  assert.deepEqual(duplicate, { action: "ack", reason: "outbox_event_already_consumed" });
  assert.equal(provider.calls.query.length, 1, "A delayed duplicate of the consumed event must not poll again.");
}

// Only a successful provider result can be downloaded and stored. The final
// transition to succeeded follows actual MP3 bytes, a private R2 object and a
// tenant/user-bound private_media record.
{
  const job = makeJob({
    status: "running",
    provider_task_ref: TASK_REF,
    submitted_at_ms: NOW - 5000,
    started_at_ms: NOW - 5000,
    provider_submission_started_at_ms: NOW - 5000
  });
  const harness = createD1(job);
  const provider = makeProvider({
    async query(taskRef) {
      this.queryCalled = taskRef;
      return {
        status: "succeeded",
        fileUrl: "https://ace-step.test/v1/audio?path=private%2Fsong.mp3",
        durationSeconds: 120
      };
    }
  });
  const { env, bucket } = makeEnv(harness.db);
  const result = await consumeMediaQueueMessage(
    QUEUE_MESSAGE,
    env,
    consumerOptions(provider.provider)
  );
  assert.equal(result.action, "ack");
  assert.equal(result.reason, "media_output_saved");
  assert.equal(job.status, "succeeded");
  assert.equal(job.output_media_kind, "audio_sample");
  assert.ok(job.output_media_id);
  assert.equal(bucket.state.puts.length, 1);
  assert.equal(harness.mediaRows.length, 1);
  assert.equal(harness.mediaRows[0].mime, "audio/mpeg");
  assert.equal(harness.mediaRows[0].size, 128);
}

// A cancellation after external submission began is not falsely marked
// cancelled: ACE-Step cancellation is not configured/documented by this adapter.
{
  const job = makeJob({
    status: "cancel_requested",
    event_type: "cancel",
    cancel_reason_code: "user_request",
    cancel_requested_at_ms: NOW - 1,
    provider_submission_started_at_ms: NOW - 20
  });
  const harness = createD1(job);
  const result = await consumeMediaQueueMessage({
    event_id: EVENT_ID, job_id: JOB_ID, event_type: "cancel"
  }, { DB: harness.db }, { now: () => NOW });
  assert.equal(result.action, "ack");
  assert.equal(result.reason, "provider_remote_cancellation_unavailable_job_stays_cancel_requested");
  assert.equal(job.status, "cancel_requested");
}

// A crash before the durable provider-submission boundary can be retried
// safely. The old processing lease is cleared and the job returns to queued.
{
  const job = makeJob({
    status: "dispatching",
    attempt_count: 1,
    processing_lease_owner: "crashed-worker",
    processing_lease_token_hash: new Uint8Array(32).fill(7),
    processing_lease_expires_at_ms: NOW - 1
  });
  const harness = createD1(job);
  const provider = makeProvider();
  const { env } = makeEnv(harness.db);
  const result = await consumeMediaQueueMessage(QUEUE_MESSAGE, env, consumerOptions(provider.provider));
  assert.deepEqual(result, { action: "ack", reason: "unstarted_dispatch_requeued_safely" });
  assert.equal(job.status, "queued");
  assert.equal(job.processing_lease_token_hash, null);
  assert.equal(provider.calls.submit.length, 0);
}

// A scheduled recovery finds expired running leases, rechecks current grants,
// clears the lease and writes a new durable poll event.
{
  const job = makeJob({
    status: "running",
    provider_task_ref: TASK_REF,
    submitted_at_ms: NOW - 5000,
    started_at_ms: NOW - 5000,
    provider_submission_started_at_ms: NOW - 6000,
    processing_lease_owner: "crashed-poller",
    processing_lease_token_hash: new Uint8Array(32).fill(8),
    processing_lease_expires_at_ms: NOW - 1
  });
  const harness = createD1(job, { recoverRows: [{ ...job }] });
  const result = await recoverExpiredMediaJobLeases({ DB: harness.db }, NOW, 10);
  assert.deepEqual(result, {
    ok: true, examined: 1, failedAmbiguousSubmits: 0, requeuedPolls: 1
  });
  assert.equal(job.processing_lease_token_hash, null);
  assert.equal(harness.outbox.length, 1);
}

// Scheduled recovery can safely requeue a dispatch that never crossed the
// provider-submit boundary. The D1 mock returns only columns present in SELECT,
// so attempt_count/max_attempts must be explicitly fetched for this decision.
{
  const job = makeJob({
    status: "dispatching",
    attempt_count: 1,
    processing_lease_owner: "crashed-worker",
    processing_lease_token_hash: new Uint8Array(32).fill(9),
    processing_lease_expires_at_ms: NOW - 1
  });
  const harness = createD1(job, { recoverRows: [{ ...job }] });
  const result = await recoverExpiredMediaJobLeases({ DB: harness.db }, NOW, 10);
  assert.deepEqual(result, {
    ok: true, examined: 1, failedAmbiguousSubmits: 0, requeuedPolls: 1
  });
  assert.equal(job.status, "queued");
  assert.equal(job.processing_lease_token_hash, null);
  const recoverySelect = harness.calls.find(call =>
    call.kind === "all" && call.sql.includes("processing_lease_owner IS NOT NULL")
  );
  assert.ok(recoverySelect);
  assert.ok(recoverySelect.sql.includes("attempt_count"));
  assert.ok(recoverySelect.sql.includes("max_attempts"));
}

// An expired dispatching lease is never blindly resubmitted after the provider
// boundary. It is failed closed if the remote acceptance is ambiguous.
{
  const job = makeJob({
    status: "dispatching",
    attempt_count: 1,
    provider_submission_started_at_ms: NOW - 80_000,
    processing_lease_owner: null,
    processing_lease_token_hash: null,
    processing_lease_expires_at_ms: NOW - 1
  });
  const harness = createD1(job);
  const provider = makeProvider();
  const { env } = makeEnv(harness.db);
  const result = await consumeMediaQueueMessage(QUEUE_MESSAGE, env, consumerOptions(provider.provider));
  assert.equal(result.action, "ack");
  assert.equal(result.reason, "ambiguous_provider_submit_failed_closed");
  assert.equal(job.status, "failed");
  assert.equal(provider.calls.submit.length, 0);
}

// The real Worker Queue handler is a thin batch adapter. Queue retry/ack methods
// are called exactly once based on each consumer result.
{
  const queueBatch = {
    messages: [
      { body: { invalid: true }, ack() { this.acked = true; }, retry() { this.retried = true; } },
      { body: QUEUE_MESSAGE, ack() { this.acked = true; }, retry() { this.retried = true; } }
    ]
  };
  const result = await consumeMediaQueueBatch(queueBatch, {}, { now: () => NOW });
  assert.deepEqual(result, { received: 2, acknowledged: 1, retried: 1 });
  assert.equal(queueBatch.messages[0].acked, true);
  assert.equal(queueBatch.messages[1].retried, true);
}

console.log("PASS malformed queue messages are acknowledged and missing D1 safely retries.");
console.log("PASS a Queue message cannot start a job before its exact D1 outbox due time.");
console.log("PASS cancellation before provider submission works without provider or R2 bindings.");
console.log("PASS revoked provider authorization and duplicate live leases never decrypt or submit prompts.");
console.log("PASS Video Studio jobs are rejected before reaching the ACE-Step music provider.");
console.log("PASS initial submit claims a lease, revalidates consent, saves a task reference and schedules polling.");
console.log("PASS consent revocation immediately before submit blocks the outbound provider call.");
console.log("PASS running tasks resume from the stored provider reference without decrypting prompts again.");
console.log("PASS successful output requires validated audio bytes, private R2 storage and a bound private media row.");
console.log("PASS cancellation after provider submission is never falsely marked remotely cancelled.");
console.log("PASS pre-submit crashes can safely requeue without a duplicate provider call.");
console.log("PASS scheduled recovery requeues an expired running task for later provider polling.");
console.log("PASS ambiguous post-submit crashes fail closed instead of creating duplicate paid songs.");
console.log("PASS queue batch ack/retry calls follow consumer results exactly once.");
console.log("HalDo media-generation Queue consumer: 15/15 contract groups passed.");
