import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";

if (!globalThis.crypto || !globalThis.crypto.subtle) {
  Object.defineProperty(globalThis, "crypto", {
    value: webcrypto,
    configurable: true
  });
}

async function importSource(path) {
  const source = await readFile(new URL(path, import.meta.url), "utf8");
  return import("data:text/javascript;base64," + Buffer.from(source, "utf8").toString("base64"));
}

const api = await importSource("../worker/media-job-api.js");
const aceStepProvider = await importSource("../worker/providers/ace-step.js");
const payloadCrypto = await importSource("../worker/media-payload-crypto.js");
const csrfToken = "C".repeat(43);
const cookieToken = "S".repeat(43);
const csrfHash = new Uint8Array(await crypto.subtle.digest(
  "SHA-256", new TextEncoder().encode(csrfToken)
));
const session = {
  session_id: "session-test",
  user_id: "user-test",
  csrf_token_hash: csrfHash
};
const connection = {
  connection_id: "connection-test",
  consent_id: "consent-test",
  provider_id: "ace-step",
  capability_id: "music.generate",
  connection_status: "verified",
  last_tested_at_ms: 1766750400000,
  revoked_at_ms: null,
  credential_kind: "operator_secret",
  operator_secret_ref: "ACE_STEP_API_KEY",
  allowed_models_json: JSON.stringify(["ace-step-1.5"])
};

class FakeD1 {
  constructor(options = {}) {
    this.connection = options.connection === undefined ? connection : options.connection;
    this.existing = options.existing || null;
    this.job = options.job || null;
    this.quotaDenied = options.quotaDenied === true;
    this.rateLimitDenied = options.rateLimitDenied === true;
    this.calls = [];
    this.insertCount = 0;
    this.insertValues = null;
  }

  prepare(sql) {
    const db = this;
    return {
      bind(...values) {
        return {
          async first() {
            db.calls.push({ kind: "first", sql, values });
            if (sql.includes("FROM provider_connections AS pc")) {
              assert.match(sql, /m\.membership_status = 'active'/);
              assert.match(sql, /m\.member_role IN \('owner','admin','member'\)/);
              assert.match(sql, /t\.tenant_status = 'active'/);
              assert.match(sql, /pc\.connection_status = 'verified'/);
              assert.match(sql, /pc\.last_tested_at_ms IS NOT NULL/);
              assert.match(sql, /pc\.operator_secret_ref = 'ACE_STEP_API_KEY'/);
              assert.match(sql, /c\.revoked_at_ms IS NULL/);
              assert.deepEqual(values.slice(0, 5), [
                "connection-test", "tenant-test", "user-test", "ace-step", "music.generate"
              ]);
              return db.connection;
            }
            if (sql.includes("idempotency_key_hash")) return db.existing;
            if (sql.includes("FROM media_generation_jobs AS j")) {
              assert.match(sql, /j\.requested_by_user_id = \?/);
              assert.match(sql, /m\.membership_status = 'active'/);
              assert.match(sql, /t\.tenant_status = 'active'/);
              assert.deepEqual(values, [values[0], "user-test"]);
              return db.job;
            }
            throw new Error("unexpected_first_query");
          },
          async run() {
            db.calls.push({ kind: "run", sql, values });
            if (!sql.startsWith("INSERT INTO media_generation_jobs")) {
              throw new Error("unexpected_run_query");
            }
            db.insertCount += 1;
            db.insertValues = values;
            assert.match(sql, /SUM\(estimated_cost_micros\)/);
            assert.match(sql, /'queued','dispatching','running','cancel_requested'/);
            assert.match(sql, /requested_by_user_id = \? AND created_at_ms >= \? AND created_at_ms <= \?/);
            const userWindow = values.slice(-5);
            assert.deepEqual(userWindow.slice(0, 4), [
              "tenant-test", "user-test", dependencies.now() - 60_000, dependencies.now()
            ]);
            assert.ok(Number.isInteger(userWindow[4]) && userWindow[4] >= 1 && userWindow[4] <= 30);
            if (db.quotaDenied || db.rateLimitDenied) return { meta: { changes: 0 } };
            db.existing = {
              job_id: values[0],
              status: "queued",
              request_fingerprint: values[9]
            };
            return { meta: { changes: 1 } };
          }
        };
      }
    };
  }
}

let lastEncryptedPayload = null;
const dependencies = {
  findActiveSession: async () => session,
  constantTimeBytesEqual(left, right) {
    const a = Buffer.from(left || []);
    const b = Buffer.from(right || []);
    return a.length === b.length && a.equals(b);
  },
  parseMediaPayloadKeyring: payloadCrypto.parseMediaPayloadKeyring,
  async encryptMediaRequestPayload(options) {
    lastEncryptedPayload = JSON.parse(JSON.stringify(options.payload));
    return payloadCrypto.encryptMediaRequestPayload(options);
  },
  now: () => Date.UTC(2026, 11, 26, 12, 0, 0)
};

function makeEnv(db, overrides = {}) {
  const keyring = JSON.stringify({
    v1: Buffer.alloc(32, 7).toString("base64url")
  });
  return {
    DB: db,
    ACE_STEP_API_URL: "https://ace-step.example",
    ACE_STEP_API_KEY: "test-secret-not-for-provider-call",
    ACE_STEP_MODEL: "ace-step-1.5",
    HALDO_MEDIA_GENERATION_ENABLED: "true",
    HALDO_MEDIA_QUEUE_DISPATCH_ENABLED: "true",
    HALDO_MEDIA_PAYLOAD_KEYRING: keyring,
    HALDO_MEDIA_PAYLOAD_ACTIVE_KEY_VERSION: "v1",
    HALDO_ACE_STEP_ESTIMATED_COST_PER_SECOND_MICROS: "1000",
    HALDO_MEDIA_TENANT_DAILY_BUDGET_MICROS: "1000000",
    HALDO_MEDIA_TENANT_MAX_ACTIVE_JOBS: "2",
    HALDO_MEDIA_TENANT_DAILY_JOB_LIMIT: "10",
    MEDIA_GENERATION_QUEUE: { async send() {} },
    MEDIA_PRIVATE: {
      async put() {},
      async delete() {},
      async get() { return null; }
    },
    ...overrides
  };
}

function request(path, method = "POST", body, headers = {}) {
  const baseHeaders = {
    Origin: "https://haldo.example",
    Cookie: "__Host-haldo_session=" + cookieToken,
    "X-HalDo-CSRF": csrfToken,
    ...headers
  };
  return new Request("https://haldo.example" + path, {
    method,
    headers: baseHeaders,
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

function songBody(overrides = {}) {
  return {
    tenantId: "tenant-test",
    providerConnectionId: "connection-test",
    prompt: "A hopeful acoustic song with warm strings",
    lyrics: "[Verse 1]\nThe morning opens wide",
    language: "en",
    durationSeconds: 120,
    bpm: 96,
    instrumental: false,
    genre: "acoustic folk",
    mood: "hopeful",
    instrumentNames: ["daf", "tanbur"],
    profile: "ezidi-fusion",
    structure: "verse-chorus-bridge",
    editSection: "chorus",
    autoArrange: true,
    ...overrides
  };
}

const songPath = "/api/haldo/music/v1/songs";
const idempotencyHeaders = {
  "Content-Type": "application/json",
  "Idempotency-Key": "haldo-test-idempotency-0001"
};

// 1. Authenticated song submission creates exactly one encrypted ledger job.
{
  const db = new FakeD1();
  const response = await api.createMusicSongJob(
    request(songPath, "POST", songBody(), idempotencyHeaders),
    new URL("https://haldo.example" + songPath),
    makeEnv(db),
    dependencies
  );
  assert.equal(response.status, 202);
  const data = await response.json();
  assert.equal(data.ok, true);
  assert.match(data.job.id, /^job_[0-9a-f]{32}$/);
  assert.equal(data.job.status, "queued");
  assert.equal(db.insertCount, 1);
  assert.equal(db.insertValues[3], "music-studio-pro");
  assert.equal(db.insertValues[4], "ace-step");
  assert.equal(db.insertValues[5], "music.generate");
  assert.equal(db.insertValues[6], "ace-step-1.5");
  assert.equal(db.insertValues[16], 120000);
  assert.equal(lastEncryptedPayload.creationMode, "auto");
  assert.equal(lastEncryptedPayload.profile, "ezidi-fusion");
  assert.equal(lastEncryptedPayload.structure, "verse-chorus-bridge");
  assert.equal(lastEncryptedPayload.editSection, "chorus");
  assert.equal(lastEncryptedPayload.autoArrange, true);
  assert.equal(db.insertValues.some(value =>
    typeof value === "string" && value.includes("hopeful acoustic song")
  ), false, "The plaintext prompt must never be bound to the D1 job insert.");
  assert.ok(db.insertValues[12] instanceof Uint8Array);
  assert.ok(db.insertValues[13] instanceof Uint8Array);
  assert.ok(db.insertValues[14] instanceof Uint8Array);
  console.log("PASS authenticated submission encrypts prompts and creates a tenant-scoped queued job.");
}

// Unsupported composer modes are rejected before encryption or D1 insertion.
{
  const db = new FakeD1();
  const response = await api.createMusicSongJob(
    request(songPath, "POST", songBody({ creationMode: "hummed-melody" }), {
      ...idempotencyHeaders,
      "Idempotency-Key": "haldo-unsupported-mode-0001"
    }),
    new URL("https://haldo.example" + songPath),
    makeEnv(db),
    dependencies
  );
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), {
    ok: false,
    code: "music_creation_mode_not_supported"
  });
  assert.equal(db.insertCount, 0);
  console.log("PASS unsupported audio/MIDI/edit modes are rejected before an encrypted job is persisted.");
}

// 2. A repeated idempotency key returns the existing job, never a second insert.
{
  const db = new FakeD1();
  const first = await api.createMusicSongJob(
    request(songPath, "POST", songBody(), idempotencyHeaders),
    new URL("https://haldo.example" + songPath),
    makeEnv(db),
    dependencies
  );
  const firstData = await first.json();
  const retry = await api.createMusicSongJob(
    request(songPath, "POST", songBody(), idempotencyHeaders),
    new URL("https://haldo.example" + songPath),
    makeEnv(db),
    dependencies
  );
  const retryData = await retry.json();
  assert.equal(retry.status, 200);
  assert.equal(retryData.job.id, firstData.job.id);
  assert.equal(db.insertCount, 1);
  console.log("PASS idempotent retries reuse the exact existing job.");
}

// 3. Prompt-only samples and explicit thinking mode require 5Hz readiness.
{
  const promptOnlyDb = new FakeD1();
  const promptOnly = await api.createMusicSongJob(
    request(songPath, "POST", songBody({ lyrics: "", thinking: false }), {
      ...idempotencyHeaders,
      "Idempotency-Key": "haldo-5hz-prompt-only-0001"
    }),
    new URL("https://haldo.example" + songPath),
    makeEnv(promptOnlyDb),
    dependencies
  );
  assert.equal(promptOnly.status, 409);
  assert.equal((await promptOnly.json()).code, "ace_step_5hz_addon_not_ready");
  assert.equal(promptOnlyDb.insertCount, 0);

  const lyricsThinkingDb = new FakeD1();
  const lyricsThinking = await api.createMusicSongJob(
    request(songPath, "POST", songBody({ thinking: true }), {
      ...idempotencyHeaders,
      "Idempotency-Key": "haldo-5hz-lyrics-thinking-0001"
    }),
    new URL("https://haldo.example" + songPath),
    makeEnv(lyricsThinkingDb),
    dependencies
  );
  assert.equal(lyricsThinking.status, 409);
  assert.equal((await lyricsThinking.json()).code, "ace_step_5hz_addon_not_ready");
  assert.equal(lyricsThinkingDb.insertCount, 0);

  const readyLyricsDb = new FakeD1();
  const readyLyrics = await api.createMusicSongJob(
    request(songPath, "POST", songBody({ thinking: true }), {
      ...idempotencyHeaders,
      "Idempotency-Key": "haldo-5hz-lyrics-thinking-0002"
    }),
    new URL("https://haldo.example" + songPath),
    makeEnv(readyLyricsDb, { ACE_STEP_5HZ_ADDON_READY: "true" }),
    dependencies
  );
  assert.equal(readyLyrics.status, 202);
  assert.equal(readyLyricsDb.insertCount, 1);

  const instrumentalDb = new FakeD1();
  const instrumental = await api.createMusicSongJob(
    request(songPath, "POST", songBody({
      lyrics: "", creationMode: "instrumental-first", thinking: true
    }), {
      ...idempotencyHeaders,
      "Idempotency-Key": "haldo-5hz-instrumental-0001"
    }),
    new URL("https://haldo.example" + songPath),
    makeEnv(instrumentalDb),
    dependencies
  );
  assert.equal(instrumental.status, 202);
  assert.equal(instrumentalDb.insertCount, 1);
  assert.equal(lastEncryptedPayload.instrumental, true,
    "The instrumental-first composer mode must normalize to the protected DiT-only path.");

  const providerInstrumental = aceStepProvider.buildAceStepRequest({
    prompt: "Instrumental-only provider adapter test",
    durationSeconds: 60,
    instrumental: true,
    thinking: true
  });
  assert.equal(providerInstrumental.body.thinking, false,
    "Instrumental requests must stay on the DiT-only path even if the UI sends thinking=true.");
  console.log("PASS 5Hz gate covers sample and thinking paths; instrumental remains DiT-only.");
}

// 4. Reusing the same idempotency key for different content is rejected.
{
  const db = new FakeD1();
  await api.createMusicSongJob(
    request(songPath, "POST", songBody(), idempotencyHeaders),
    new URL("https://haldo.example" + songPath),
    makeEnv(db),
    dependencies
  );
  const response = await api.createMusicSongJob(
    request(songPath, "POST", songBody({ prompt: "A different song" }), idempotencyHeaders),
    new URL("https://haldo.example" + songPath),
    makeEnv(db),
    dependencies
  );
  assert.equal(response.status, 409);
  assert.deepEqual(await response.json(), { ok: false, code: "idempotency_key_reused" });
  assert.equal(db.insertCount, 1);
  console.log("PASS idempotency-key content mismatch is rejected without a second job.");
}

// 5. Missing sessions and invalid CSRF are rejected before the request body is read.
{
  const noSessionDeps = { ...dependencies, findActiveSession: async () => null };
  const unauthenticated = request(songPath, "POST", songBody(), idempotencyHeaders);
  const denied = await api.createMusicSongJob(
    unauthenticated, new URL("https://haldo.example" + songPath), makeEnv(new FakeD1()), noSessionDeps
  );
  assert.equal(denied.status, 401);
  assert.equal(unauthenticated.bodyUsed, false);

  const badCsrf = request(songPath, "POST", songBody(), {
    ...idempotencyHeaders,
    "X-HalDo-CSRF": "X".repeat(43)
  });
  const csrfDenied = await api.createMusicSongJob(
    badCsrf, new URL("https://haldo.example" + songPath), makeEnv(new FakeD1()), dependencies
  );
  assert.equal(csrfDenied.status, 403);
  assert.equal(badCsrf.bodyUsed, false);
  console.log("PASS absent sessions and incorrect CSRF hashes cannot consume song prompts.");
}

// 6. Foreign or absent Origin is denied before database access.
{
  const db = new FakeD1();
  const foreign = request(songPath, "POST", songBody(), {
    ...idempotencyHeaders,
    Origin: "https://attacker.example"
  });
  const response = await api.createMusicSongJob(
    foreign, new URL("https://haldo.example" + songPath), makeEnv(db), dependencies
  );
  assert.equal(response.status, 403);
  assert.equal(foreign.bodyUsed, false);
  assert.equal(db.calls.length, 0);
  console.log("PASS cross-origin submission is rejected before session or D1 access.");
}

// 7. Provider connection, consent and model allowlist are required.
{
  const noConnection = new FakeD1({ connection: null });
  const noGrant = await api.createMusicSongJob(
    request(songPath, "POST", songBody(), idempotencyHeaders),
    new URL("https://haldo.example" + songPath), makeEnv(noConnection), dependencies
  );
  assert.equal(noGrant.status, 403);

  const wrongModel = new FakeD1({
    connection: { ...connection, allowed_models_json: JSON.stringify(["different-model"]) }
  });
  const noModelGrant = await api.createMusicSongJob(
    request(songPath, "POST", songBody(), idempotencyHeaders),
    new URL("https://haldo.example" + songPath), makeEnv(wrongModel), dependencies
  );
  assert.equal(noModelGrant.status, 403);
  assert.equal(wrongModel.insertCount, 0);

  const brokenDb = {
    prepare() { throw new Error("synthetic_d1_unavailable"); }
  };
  const dbFailure = await api.createMusicSongJob(
    request(songPath, "POST", songBody(), idempotencyHeaders),
    new URL("https://haldo.example" + songPath),
    makeEnv(brokenDb),
    dependencies
  );
  assert.equal(dbFailure.status, 503);
  console.log("PASS inactive provider grants, unavailable D1 and unapproved models cannot create jobs.");
}

// 8. Missing runtime services and missing budgets fail closed before body read.
{
  const noBudget = request(songPath, "POST", songBody(), idempotencyHeaders);
  const response = await api.createMusicSongJob(
    noBudget,
    new URL("https://haldo.example" + songPath),
    makeEnv(new FakeD1(), { HALDO_MEDIA_TENANT_DAILY_BUDGET_MICROS: undefined }),
    dependencies
  );
  assert.equal(response.status, 503);
  assert.equal(noBudget.bodyUsed, false);

  const noGenerationGate = request(songPath, "POST", songBody(), idempotencyHeaders);
  const gateResponse = await api.createMusicSongJob(
    noGenerationGate,
    new URL("https://haldo.example" + songPath),
    makeEnv(new FakeD1(), { HALDO_MEDIA_GENERATION_ENABLED: "false" }),
    dependencies
  );
  assert.equal(gateResponse.status, 503);
  assert.equal(noGenerationGate.bodyUsed, false);

  const noDispatchGate = request(songPath, "POST", songBody(), idempotencyHeaders);
  const dispatchGateResponse = await api.createMusicSongJob(
    noDispatchGate,
    new URL("https://haldo.example" + songPath),
    makeEnv(new FakeD1(), { HALDO_MEDIA_QUEUE_DISPATCH_ENABLED: undefined }),
    dependencies
  );
  assert.equal(dispatchGateResponse.status, 503);
  assert.equal(noDispatchGate.bodyUsed, false);

  const noQueue = request(songPath, "POST", songBody(), idempotencyHeaders);
  const queueResponse = await api.createMusicSongJob(
    noQueue,
    new URL("https://haldo.example" + songPath),
    makeEnv(new FakeD1(), { MEDIA_GENERATION_QUEUE: undefined }),
    dependencies
  );
  assert.equal(queueResponse.status, 503);
  assert.equal(noQueue.bodyUsed, false);

  const noPrivateBucket = request(songPath, "POST", songBody(), idempotencyHeaders);
  const bucketResponse = await api.createMusicSongJob(
    noPrivateBucket,
    new URL("https://haldo.example" + songPath),
    makeEnv(new FakeD1(), { MEDIA_PRIVATE: undefined }),
    dependencies
  );
  assert.equal(bucketResponse.status, 503);
  assert.equal(noPrivateBucket.bodyUsed, false);
  console.log("PASS missing Queue, private storage or cost-budget configuration stays fail-closed.");
}

// 9. Bounded schema rejects invalid lengths, unsupported durations and empty ideas.
{
  const tooLong = request(songPath, "POST", songBody({ prompt: "x".repeat(8001) }), idempotencyHeaders);
  const response = await api.createMusicSongJob(
    tooLong, new URL("https://haldo.example" + songPath), makeEnv(new FakeD1()), dependencies
  );
  assert.equal(response.status, 400);

  const badDuration = await api.createMusicSongJob(
    request(songPath, "POST", songBody({ durationSeconds: 601 }), idempotencyHeaders),
    new URL("https://haldo.example" + songPath), makeEnv(new FakeD1()), dependencies
  );
  assert.equal(badDuration.status, 400);

  const empty = await api.createMusicSongJob(
    request(songPath, "POST", songBody({ prompt: "", lyrics: "" }), idempotencyHeaders),
    new URL("https://haldo.example" + songPath), makeEnv(new FakeD1()), dependencies
  );
  assert.equal(empty.status, 400);

  const wrongType = await api.createMusicSongJob(
    request(songPath, "POST", songBody({ prompt: 123 }), idempotencyHeaders),
    new URL("https://haldo.example" + songPath), makeEnv(new FakeD1()), dependencies
  );
  assert.equal(wrongType.status, 400);
  console.log("PASS request bounds, field types, song duration and required song content are enforced.");
}

// 10. Daily estimated-cost, daily-job and active-job limits gate the atomic INSERT.
{
  const db = new FakeD1({ quotaDenied: true });
  const response = await api.createMusicSongJob(
    request(songPath, "POST", songBody(), idempotencyHeaders),
    new URL("https://haldo.example" + songPath), makeEnv(db), dependencies
  );
  assert.equal(response.status, 429);
  assert.equal(db.insertCount, 1);
  assert.match(db.calls.find(call => call.kind === "run").sql, /created_at_ms >= \? AND created_at_ms < \?/);
  console.log("PASS the atomic D1 insert enforces daily cost, daily job and active job limits.");
}

// 11. A single atomic D1 insert enforces a rolling per-user job window.
{
  const db = new FakeD1({ rateLimitDenied: true });
  const response = await api.createMusicSongJob(
    request(songPath, "POST", songBody(), {
      ...idempotencyHeaders,
      "Idempotency-Key": "haldo-user-minute-limit-0001"
    }),
    new URL("https://haldo.example" + songPath),
    makeEnv(db),
    dependencies
  );
  assert.equal(response.status, 429);
  assert.equal((await response.json()).code, "tenant_generation_limit_exceeded");
  const insert = db.calls.find(call => call.kind === "run");
  assert.ok(insert);
  assert.match(insert.sql, /requested_by_user_id = \? AND created_at_ms >= \? AND created_at_ms <= \?/);
  assert.deepEqual(insert.values.slice(-5), [
    "tenant-test", "user-test", dependencies.now() - 60_000, dependencies.now(), 5
  ]);

  const stricterDb = new FakeD1();
  const stricter = await api.createMusicSongJob(
    request(songPath, "POST", songBody(), {
      ...idempotencyHeaders,
      "Idempotency-Key": "haldo-user-minute-limit-0002"
    }),
    new URL("https://haldo.example" + songPath),
    makeEnv(stricterDb, { HALDO_MEDIA_USER_PER_MINUTE_JOB_LIMIT: "2" }),
    dependencies
  );
  assert.equal(stricter.status, 202);
  assert.equal(stricterDb.insertValues.slice(-1)[0], 2);
  console.log("PASS atomic per-user rolling minute window defaults to five jobs and supports a stricter operator limit.");
}

// 12. Job status is visible only to the authenticated owner with active membership.
{
  const jobId = "job_" + "a".repeat(32);
  const db = new FakeD1({
    job: {
      job_id: jobId, status: "running", failure_code: null, model_id: "ace-step-1.5",
      created_at_ms: 10, updated_at_ms: 20, output_media_id: null,
      object_key: null, mime_type: null, byte_size: null
    }
  });
  const response = await api.readMusicJob(
    request("/api/haldo/music/v1/jobs/" + jobId, "GET"),
    new URL("https://haldo.example/api/haldo/music/v1/jobs/" + jobId),
    makeEnv(db), dependencies, jobId, false
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).job.status, "running");

  // A safe same-origin GET may omit Origin; the active session is still required.
  const noOriginRequest = new Request(
    "https://haldo.example/api/haldo/music/v1/jobs/" + jobId,
    { method: "GET", headers: { Cookie: "__Host-haldo_session=" + cookieToken } }
  );
  const noOriginRead = await api.readMusicJob(
    noOriginRequest,
    new URL("https://haldo.example/api/haldo/music/v1/jobs/" + jobId),
    makeEnv(db), dependencies, jobId, false
  );
  assert.equal(noOriginRead.status, 200);

  const foreignOriginRequest = new Request(
    "https://haldo.example/api/haldo/music/v1/jobs/" + jobId,
    { method: "GET", headers: {
      Cookie: "__Host-haldo_session=" + cookieToken,
      Origin: "https://attacker.example"
    } }
  );
  const foreignOriginRead = await api.readMusicJob(
    foreignOriginRequest,
    new URL("https://haldo.example/api/haldo/music/v1/jobs/" + jobId),
    makeEnv(db), dependencies, jobId, false
  );
  assert.equal(foreignOriginRead.status, 403);

  db.job = null;
  const hidden = await api.readMusicJob(
    request("/api/haldo/music/v1/jobs/" + jobId, "GET"),
    new URL("https://haldo.example/api/haldo/music/v1/jobs/" + jobId),
    makeEnv(db), dependencies, jobId, false
  );
  assert.equal(hidden.status, 404);
  console.log("PASS status lookup is owner- and active-membership-scoped.");
}

// 13. A completed result is streamed only from private R2 after owner checks.
{
  const jobId = "job_" + "b".repeat(32);
  const audio = new Uint8Array([0x49, 0x44, 0x33, 0x01, 0x02]);
  const db = new FakeD1({
    job: {
      job_id: jobId, status: "succeeded", failure_code: null, model_id: "ace-step-1.5",
      created_at_ms: 10, updated_at_ms: 20, output_media_id: "media-one",
      object_key: "private/tenant-test/user-test/media-one.mp3",
      mime_type: "audio/mpeg", byte_size: audio.byteLength
    }
  });
  const env = makeEnv(db, {
    MEDIA_PRIVATE: {
      async put() {},
      async delete() {},
      async get(key) {
        assert.equal(key, "private/tenant-test/user-test/media-one.mp3");
        return { body: new Response(audio).body, size: audio.byteLength };
      }
    }
  });
  const response = await api.readMusicJob(
    request("/api/haldo/music/v1/jobs/" + jobId + "/result", "GET"),
    new URL("https://haldo.example/api/haldo/music/v1/jobs/" + jobId + "/result"),
    env, dependencies, jobId, true
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "audio/mpeg");
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  assert.equal(response.headers.get("content-disposition"),
    'attachment; filename="HalDo-' + jobId + '.mp3"');
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), audio);
  console.log("PASS completed audio is served as a private no-store owner-scoped stream.");
}


// 14. Protected cultural-form approvals are derived only from server-owned policy.
{
  const body = songBody({
    regionalForm: { id: "sacred-form-a", name: "Protected form A" },
    culturalReviewRequired: true,
    culturalApprovalForm: "sacred-form-a"
  });
  const deniedMissingPolicy = await api.createMusicSongJob(
    request(songPath, "POST", body, {
      ...idempotencyHeaders,
      "Idempotency-Key": "haldo-test-idempotency-0002"
    }),
    new URL("https://haldo.example" + songPath),
    makeEnv(new FakeD1()),
    dependencies
  );
  assert.equal(deniedMissingPolicy.status, 503);

  const deniedUnapproved = await api.createMusicSongJob(
    request(songPath, "POST", body, {
      ...idempotencyHeaders,
      "Idempotency-Key": "haldo-test-idempotency-0003"
    }),
    new URL("https://haldo.example" + songPath),
    makeEnv(new FakeD1(), {
      HALDO_CULTURAL_FORM_POLICY_JSON: JSON.stringify({
        protectedFormIds: ["sacred-form-a"],
        approvedFormIds: []
      })
    }),
    dependencies
  );
  assert.equal(deniedUnapproved.status, 403);

  const approvedDb = new FakeD1();
  const approved = await api.createMusicSongJob(
    request(songPath, "POST", body, {
      ...idempotencyHeaders,
      "Idempotency-Key": "haldo-test-idempotency-0004"
    }),
    new URL("https://haldo.example" + songPath),
    makeEnv(approvedDb, {
      HALDO_CULTURAL_FORM_POLICY_JSON: JSON.stringify({
        protectedFormIds: ["sacred-form-a"],
        approvedFormIds: ["sacred-form-a"]
      })
    }),
    dependencies
  );
  assert.equal(approved.status, 202);
  assert.equal(approvedDb.insertCount, 1);
  console.log("PASS protected cultural-form approval is checked against server-owned policy, not browser claims.");
}

// 15. The provider adapter independently enforces protected forms and profile identity.
{
  const protectedNames = {
    qewl: "Qewl / Qawl · sakrale Hymne",
    beyt: "Beyt · sakrale poetische Form",
    semah: "Semah",
    gnawa: "Gnawa"
  };
  for (const [formId, formName] of Object.entries(protectedNames)) {
    assert.throws(() => aceStepProvider.buildAceStepRequest({
      prompt: "Adapter-level protected cultural form test",
      lyrics: "User-supplied test lyrics",
      durationSeconds: 60,
      regionalForm: formId,
      regionalFormName: formName,
      culturalReviewRequired: false,
      culturalApprovalForm: ""
    }), error => error.code === "protected_cultural_form_approval_required",
    formId + " must be protected even when a caller omits the review flag.");
  }

  assert.throws(() => aceStepProvider.buildAceStepRequest({
    prompt: "Mismatched regional profile test",
    lyrics: "User-supplied test lyrics",
    durationSeconds: 60,
    regionalForm: "none",
    regionalFormProfile: { id: "qewl", name: protectedNames.qewl },
    regionalFormName: "Keine besondere regionale Form"
  }), error => error.code === "regional_form_profile_mismatch");

  assert.throws(() => aceStepProvider.buildAceStepRequest({
    prompt: "Mismatched protected display name test",
    lyrics: "User-supplied test lyrics",
    durationSeconds: 60,
    regionalForm: "none",
    regionalFormName: protectedNames.qewl
  }), error => error.code === "protected_cultural_form_mismatch");

  const approved = aceStepProvider.buildAceStepRequest({
    prompt: "Reviewed protected form test",
    lyrics: "User-supplied test lyrics",
    durationSeconds: 60,
    regionalForm: "qewl",
    regionalFormName: protectedNames.qewl,
    regionalFormProfile: { id: "qewl", name: protectedNames.qewl },
    culturalReviewRequired: true,
    culturalApprovalForm: "qewl"
  });
  assert.equal(approved.body.lyrics, "User-supplied test lyrics");
  console.log("PASS provider-level cultural safeguards reject unapproved sacred forms and mismatched profiles.");
}

console.log("HalDo authenticated Music job API: 15/15 contract groups passed.");
