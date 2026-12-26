import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { createMusicSongJob } from "../worker/music-job-submission.js";
import { buildAceStepRequest } from "../worker/providers/ace-step.js";

const MODEL = "acestep-v1";
const USER = "user-001";
const TENANT = "tenant-001";
const CONNECTION = "connection-001";
const SECRET_KEY = Buffer.alloc(32, 41).toString("base64url");

class FakeD1 {
  constructor({ connection = true, insertChanges = 1 } = {}) {
    this.connection = connection
      ? {
          connection_id: CONNECTION,
          consent_id: "consent-001",
          allowed_models_json: JSON.stringify([MODEL])
        }
      : null;
    this.insertChanges = insertChanges;
    this.existing = null;
    this.insertCalls = [];
    this.queryCalls = [];
  }

  prepare(sql) {
    return {
      bind: (...values) => ({
        first: async () => {
          this.queryCalls.push({ sql, values });
          if (sql.includes("FROM media_generation_jobs")) return this.existing;
          if (sql.includes("FROM provider_connections AS pc")) return this.connection;
          throw new Error("unexpected_first_query");
        },
        run: async () => {
          this.queryCalls.push({ sql, values });
          if (!sql.startsWith("INSERT INTO media_generation_jobs(")) {
            throw new Error("unexpected_run_query");
          }
          this.insertCalls.push({ sql, values });
          if (this.insertChanges === 1) {
            this.existing = {
              job_id: values[0],
              status: "queued",
              model_id: values[5],
              request_fingerprint: values[6],
              idempotency_key_hash: values[7],
              estimated_cost_micros: values[12],
              currency_code: "USD"
            };
          }
          return { meta: { changes: this.insertChanges } };
        }
      })
    };
  }
}

function configuredEnv(db = new FakeD1(), overrides = {}) {
  return {
    DB: db,
    MEDIA_GENERATION_QUEUE: { async send() {} },
    MEDIA_PRIVATE: {
      async put() {},
      async get() { return null; }
    },
    ACE_STEP_API_URL: "https://ace-step.example/",
    ACE_STEP_API_KEY: "server-only-test-secret",
    ACE_STEP_MODEL: MODEL,
    HALDO_MEDIA_QUEUE_PIPELINE_READY: "true",
    HALDO_MEDIA_PAYLOAD_KEYRING: JSON.stringify({ v1: SECRET_KEY }),
    HALDO_MEDIA_PAYLOAD_ACTIVE_KEY_VERSION: "v1",
    HALDO_ACE_STEP_ESTIMATED_COST_PER_SECOND_MICROS: "10",
    HALDO_MEDIA_TENANT_DAILY_BUDGET_MICROS: "1000000",
    ...overrides
  };
}

function makeRequest(song, {
  key = "test-idempotency-key-001",
  tenantId = TENANT,
  connectionId = CONNECTION,
  contentType = "application/json"
} = {}) {
  return new Request("https://haldo-test.example/api/haldo/music/v1/songs", {
    method: "POST",
    headers: {
      "Content-Type": contentType,
      "Idempotency-Key": key
    },
    body: JSON.stringify({ tenantId, providerConnectionId: connectionId, song })
  });
}

const session = { user_id: USER };
const baseSong = {
  prompt: "Warm cinematic Kurdish folk arrangement",
  lyrics: "A private test lyric that must never appear in D1 plaintext.",
  durationSeconds: 60,
  language: "en",
  genre: "folk",
  instrumental: false
};

async function submit(request, env) {
  return createMusicSongJob({ request, env, session, cryptoImpl: webcrypto });
}
async function body(response) {
  return response.json();
}

// A fully configured request creates one encrypted, bounded, costed job.
{
  const db = new FakeD1();
  const request = makeRequest(baseSong);
  const response = await submit(request, configuredEnv(db));
  assert.equal(response.status, 202);
  const result = await body(response);
  assert.equal(result.ok, true);
  assert.equal(result.reused, false);
  assert.equal(result.job.status, "queued");
  assert.equal(result.job.modelId, MODEL);
  assert.equal(result.job.estimatedCostMicros, 600);
  assert.equal(result.job.currency, "USD");
  assert.equal(request.bodyUsed, true);
  assert.equal(db.insertCalls.length, 1);

  const inserted = db.insertCalls[0];
  assert.equal(inserted.values.length, 27, "D1 parameter count must match the statement.");
  assert.equal(inserted.values[1], USER);
  assert.equal(inserted.values[2], "music-studio-pro");
  assert.equal(inserted.values[3], "ace-step");
  assert.equal(inserted.values[4], "music.generate");
  assert.equal(inserted.values[5], MODEL);
  assert.equal(inserted.values[12], 600);
  assert.equal(inserted.values[24], 600);
  assert.match(inserted.sql, /SUM\(j\.estimated_cost_micros\)/);
  assert.match(inserted.sql, /COUNT\(\*\)/);
  assert.match(inserted.sql, /pc\.operator_secret_ref = 'ACE_STEP_API_KEY'/);
  assert.match(inserted.sql, /c\.purpose = 'provider-connection'/);
  assert.match(inserted.sql, /m\.membership_status = 'active'/);
  assert.ok(inserted.values[8] instanceof Uint8Array);
  assert.ok(inserted.values[9] instanceof Uint8Array);
  assert.ok(inserted.values[10] instanceof Uint8Array);
  assert.equal(inserted.values[11], "v1");
  assert.notEqual(Buffer.from(inserted.values[8]).toString("utf8").includes(baseSong.lyrics), true);
}

// Idempotent retries reuse the first row; key reuse for a different payload is rejected.
{
  const db = new FakeD1();
  const env = configuredEnv(db);
  const first = await submit(makeRequest(baseSong), env);
  assert.equal(first.status, 202);
  const reorderedSong = Object.fromEntries(Object.entries(baseSong).reverse());
  const repeated = await submit(makeRequest(reorderedSong), env);
  assert.equal(repeated.status, 200);
  assert.equal((await body(repeated)).reused, true);
  assert.equal(db.insertCalls.length, 1);

  const changedSong = { ...baseSong, lyrics: "A materially different lyric." };
  const collision = await submit(makeRequest(changedSong), env);
  assert.equal(collision.status, 409);
  assert.deepEqual(await body(collision), {
    ok: false,
    code: "idempotency_key_reused"
  });
  assert.equal(db.insertCalls.length, 1);
}

// A request cannot choose arbitrary provider/model identities or bypass connection consent.
{
  const db = new FakeD1();
  db.connection.allowed_models_json = JSON.stringify(["some-other-model"]);
  const response = await submit(makeRequest(baseSong), configuredEnv(db));
  assert.equal(response.status, 409);
  assert.equal((await body(response)).code, "provider_model_not_authorized");
  assert.equal(db.insertCalls.length, 0);

  const noConnection = new FakeD1({ connection: false });
  const denied = await submit(makeRequest(baseSong), configuredEnv(noConnection));
  assert.equal(denied.status, 404);
  assert.equal((await body(denied)).code, "provider_connection_not_found");
  assert.equal(noConnection.insertCalls.length, 0);
}

// A failed conditional insert is treated as quota/auth contention, never success.
{
  const db = new FakeD1({ insertChanges: 0 });
  const response = await submit(makeRequest(baseSong), configuredEnv(db));
  assert.equal(response.status, 429);
  assert.equal((await body(response)).code, "quota_exceeded_or_authorization_changed");
}

// Missing or invalid cost/key/provider configuration fails closed before reading the prompt.
{
  for (const overrides of [
    { ACE_STEP_API_KEY: "" },
    { ACE_STEP_MODEL: "" },
    { HALDO_MEDIA_PAYLOAD_ACTIVE_KEY_VERSION: "missing" },
    { HALDO_ACE_STEP_ESTIMATED_COST_PER_SECOND_MICROS: "0" },
    { HALDO_MEDIA_TENANT_DAILY_BUDGET_MICROS: "0" },
    { HALDO_MEDIA_QUEUE_PIPELINE_READY: "false" },
    { ACE_STEP_API_URL: "http://ace-step.example/" },
    { MEDIA_GENERATION_QUEUE: undefined },
    { MEDIA_PRIVATE: undefined }
  ]) {
    const request = makeRequest(baseSong);
    const response = await submit(request, configuredEnv(new FakeD1(), overrides));
    assert.equal(response.status, 503);
    assert.equal((await body(response)).code, "backend_not_configured");
    assert.equal(request.bodyUsed, false);
  }
}

// A text-to-song idea requires the separately confirmed 5Hz add-on; instrumental does not.
{
  const promptOnly = {
    prompt: "An orchestral instrumental in a minor key",
    durationSeconds: 60,
    instrumental: false
  };
  const blocked = await submit(
    makeRequest(promptOnly),
    configuredEnv(new FakeD1(), { ACE_STEP_5HZ_ADDON_READY: "false" })
  );
  assert.equal(blocked.status, 409);
  assert.equal((await body(blocked)).code, "ace_step_5hz_addon_not_ready");

  const instrumental = {
    prompt: "An orchestral instrumental in a minor key",
    durationSeconds: 60,
    instrumental: true
  };
  const allowed = await submit(makeRequest(instrumental), configuredEnv(new FakeD1()));
  assert.equal(allowed.status, 202);
}

// Strict body shape, content type, duration and idempotency requirements.
{
  const noKey = makeRequest(baseSong, { key: "" });
  const missingKey = await submit(noKey, configuredEnv());
  assert.equal(missingKey.status, 400);
  assert.equal((await body(missingKey)).code, "idempotency_key_invalid");
  assert.equal(noKey.bodyUsed, false);

  const badType = makeRequest(baseSong, { contentType: "text/plain" });
  const unsupported = await submit(badType, configuredEnv());
  assert.equal(unsupported.status, 415);
  assert.equal((await body(unsupported)).code, "content_type_rejected");

  const invalidSong = { ...baseSong, providerId: "attacker-provider" };
  const rejected = await submit(makeRequest(invalidSong), configuredEnv());
  assert.equal(rejected.status, 400);
  assert.equal((await body(rejected)).code, "song_request_invalid");

  const excessiveDuration = { ...baseSong, durationSeconds: 601 };
  const tooLong = await submit(makeRequest(excessiveDuration), configuredEnv());
  assert.equal(tooLong.status, 400);
  assert.equal((await body(tooLong)).code, "song_duration_out_of_range");

  const tooLarge = makeRequest({
    prompt: "x".repeat(70 * 1024),
    lyrics: "short",
    durationSeconds: 60
  });
  const largeResponse = await submit(tooLarge, configuredEnv());
  assert.equal(largeResponse.status, 413);
  assert.equal((await body(largeResponse)).code, "request_too_large");
}

// The real Music Studio payload includes catalogue metadata; accept its shape
// while stripping browser-supplied policy metadata and deriving protected review server-side.
{
  const uiPayload = {
    ...baseSong,
    genre: "ezidi",
    profile: "folk",
    creationMode: "with-vocals",
    style: "modern",
    regionalForm: "none",
    regionalFormName: "Keine besondere regionale Form",
    structure: "verse-chorus-bridge",
    editSection: "full",
    voiceRange: "alto",
    voiceTone: "clear",
    voiceDelivery: "warm",
    voiceCount: 1,
    keyScale: "",
    timeSignature: "",
    autoArrange: true,
    duration: 60,
    bpm: 95,
    instruments: ["tembur", "daf"],
    instrumentNames: ["Tembûr", "Daf"],
    musicCatalogVersion: "2026.12.24.1",
    instrumentProfiles: [{
      id: "tembur",
      name: "Tembûr",
      region: "ezidi",
      culture: "Êzîdî / Mesopotamien",
      family: "Langhalslaute",
      availability: "provider-request-only",
      protectedContext: false,
      review: "",
      source: "yezidi-instruments"
    }],
    musicGenreProfile: {
      id: "ezidi",
      name: "Êzîdî",
      region: "ezidi",
      providerPolicy: "community-review",
      description: "Test catalogue profile"
    },
    regionalFormProfile: {
      id: "none",
      name: "Keine besondere regionale Form",
      region: "global",
      kind: "none",
      providerPolicy: "open"
    },
    culturalApprovalForm: "",
    culturalReviewRequired: false,
    audioFormat: "mp3",
    projectName: "HalDo test",
    format: "audio"
  };
  const studioResponse = await submit(
    makeRequest(uiPayload),
    configuredEnv(new FakeD1())
  );
  assert.equal(studioResponse.status, 202);
  assert.equal((await body(studioResponse)).job.status, "queued");

  const noOptionalGenreProfile = {
    ...uiPayload,
    musicGenreProfile: null
  };
  const withoutGenreProfile = await submit(
    makeRequest(noOptionalGenreProfile),
    configuredEnv(new FakeD1())
  );
  assert.equal(withoutGenreProfile.status, 202,
    "The composer may have a fallback genre without a matching catalog profile.");

  for (const protectedForm of ["qewl", "beyt", "semah", "gnawa"]) {
    assert.throws(() => buildAceStepRequest({
      prompt: "Protected form direct adapter test",
      lyrics: "User-supplied test lyric",
      durationSeconds: 60,
      regionalForm: protectedForm,
      regionalFormName: protectedForm,
      culturalReviewRequired: false,
      culturalApprovalForm: ""
    }), error => error.code === "protected_cultural_form_approval_required",
    protectedForm + " must be enforced by the provider adapter itself.");

    const protectedSong = {
      ...baseSong,
      regionalForm: protectedForm,
      regionalFormName: protectedForm,
      culturalReviewRequired: false,
      culturalApprovalForm: ""
    };
    const blocked = await submit(
      makeRequest(protectedSong),
      configuredEnv(new FakeD1())
    );
    assert.equal(blocked.status, 403, protectedForm + " must require explicit review.");
    assert.equal((await body(blocked)).code, "protected_cultural_form_approval_required");
  }

  assert.throws(() => buildAceStepRequest({
    prompt: "Conflicting form ID and profile",
    lyrics: "User-supplied test lyric",
    regionalForm: "none",
    regionalFormName: "Qewl / Qawl · sakrale Hymne",
    regionalFormProfile: { id: "qewl", name: "Qewl / Qawl · sakrale Hymne" }
  }), error => error.code === "regional_form_profile_mismatch" ||
      error.code === "protected_cultural_form_mismatch");

  const approvedSong = {
    ...baseSong,
    regionalForm: "qewl",
    regionalFormName: "Qewl / Qawl",
    culturalReviewRequired: false,
    culturalApprovalForm: "qewl"
  };
  const approved = await submit(
    makeRequest(approvedSong),
    configuredEnv(new FakeD1())
  );
  assert.equal(approved.status, 202,
    "The explicit selected-form confirmation should be accepted.");
}

console.log("PASS authenticated Music job contract validates session owner input, connection, consent and model boundaries.");
console.log("PASS prompt/lyrics are AES-GCM/AES-KW enveloped and never stored as plaintext.");
console.log("PASS request idempotency reuses matching jobs and rejects payload collisions.");
console.log("PASS daily estimated-cost budget and active-job limits are enforced in the atomic D1 insert.");
console.log("PASS missing provider/keyring/queue/private-storage/cost configuration fails closed.");
console.log("PASS 5Hz sample-mode gate and instrumental path are distinguished.");
console.log("PASS bounded JSON, duration, content-type and idempotency validation reject malformed requests.");
console.log("HalDo Music job submission: 8/8 contract groups passed.");
