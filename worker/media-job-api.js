/*
 * HalDo authenticated Music Studio job API.
 *
 * Uses the existing D1 media-generation ledger/outbox, provider grants and
 * envelope crypto. This module creates no parallel queue or user store.
 * It remains unavailable until every required binding and server secret is
 * provisioned. User sessions must already have been issued by a reviewed
 * authentication flow; this module does not issue sessions.
 */

const APP_ID = "music-studio-pro";
const PROVIDER_ID = "ace-step";
const CAPABILITY_ID = "music.generate";
const MAX_REQUEST_BYTES = 64 * 1024;
const MAX_PROMPT_CHARS = 8000;
const MAX_LYRICS_CHARS = 30000;
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
const SUPPORTED_CREATION_MODES = new Set([
  "auto", "description-to-song", "lyrics-to-song", "instrumental-first", "with-vocals"
]);
const SUPPORTED_PROFILES = new Set([
  "auto", "ezidi-fusion", "pop-vocal", "cinematic", "electronic", "custom"
]);
const SUPPORTED_STRUCTURES = new Set([
  "auto", "verse-chorus", "verse-chorus-bridge",
  "instrumental-build", "cinematic-journey", "ambient-evolving"
]);
const SUPPORTED_EDIT_SECTIONS = new Set([
  "full-song", "intro", "verse", "pre-chorus", "chorus",
  "bridge", "solo", "break", "outro"
]);
const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const IDEMPOTENCY_PATTERN = /^[A-Za-z0-9._:-]{16,128}$/;
const JOB_ID_PATTERN = /^job_[0-9a-f]{32}$/;

function responseJson(status, payload, extraHeaders = {}) {
  const headers = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
    "Content-Security-Policy": "default-src 'none'",
    ...extraHeaders
  });
  return new Response(JSON.stringify(payload), { status, headers });
}

function fail(status, code, extraHeaders) {
  return responseJson(status, { ok: false, code }, extraHeaders);
}

function isText(value, maxLength) {
  return typeof value === "string" && value.length > 0 &&
    value.length <= maxLength && !/[\u0000\r\n]/.test(value);
}

function positiveInteger(value, max = Number.MAX_SAFE_INTEGER) {
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (typeof value === "string" && !/^[0-9]{1,16}$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 && number <= max ? number : null;
}

function copyText(value, maxLength) {
  if (typeof value !== "string") return "";
  const result = value.trim();
  if (result.length > maxLength || result.includes("\u0000")) {
    throw new TypeError("music_field_too_long_or_invalid");
  }
  return result;
}

function copyChoice(value, maxLength = 180) {
  if (typeof value === "string") return copyText(value, maxLength);
  if (!value || typeof value !== "object" || Array.isArray(value)) return "";
  const id = copyText(typeof value.id === "string" ? value.id : "", 120);
  const label = copyText(
    typeof value.name === "string" ? value.name :
      typeof value.label === "string" ? value.label :
        typeof value.title === "string" ? value.title : "",
    maxLength
  );
  if (id && label) return { id, name: label };
  if (id) return { id };
  return label;
}

function copyChoiceList(value) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > 24) {
    throw new TypeError("music_instrument_list_invalid");
  }
  return value.map(item => copyChoice(item, 180)).filter(Boolean);
}

function normalizeMusicPayload(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new TypeError("music_request_invalid");
  }

  if (input.prompt !== undefined && typeof input.prompt !== "string") {
    throw new TypeError("song_prompt_invalid");
  }
  if (input.lyrics !== undefined && typeof input.lyrics !== "string") {
    throw new TypeError("song_lyrics_invalid");
  }
  if (input.language !== undefined && typeof input.language !== "string") {
    throw new TypeError("song_language_invalid");
  }
  if (input.instrumental !== undefined && typeof input.instrumental !== "boolean") {
    throw new TypeError("music_instrumental_flag_invalid");
  }
  const creationMode = input.creationMode === undefined
    ? "auto"
    : copyText(input.creationMode, 48).toLowerCase();
  const profile = input.profile === undefined
    ? "auto"
    : copyText(input.profile, 48).toLowerCase();
  const structure = input.structure === undefined
    ? "auto"
    : copyText(input.structure, 48).toLowerCase();
  const editSection = input.editSection === undefined
    ? "full-song"
    : copyText(input.editSection, 48).toLowerCase();
  if (!SUPPORTED_CREATION_MODES.has(creationMode)) {
    throw new TypeError("music_creation_mode_not_supported");
  }
  if (!SUPPORTED_PROFILES.has(profile) ||
      !SUPPORTED_STRUCTURES.has(structure) ||
      !SUPPORTED_EDIT_SECTIONS.has(editSection)) {
    throw new TypeError("music_composition_option_invalid");
  }
  if (input.autoArrange !== undefined && typeof input.autoArrange !== "boolean") {
    throw new TypeError("music_auto_arrange_flag_invalid");
  }

  const prompt = copyText(input.prompt || "", MAX_PROMPT_CHARS);
  const lyrics = copyText(input.lyrics || "", MAX_LYRICS_CHARS);
  const instrumental = input.instrumental === true ||
    input.voice === "instrumental" || creationMode === "instrumental-first";
  const durationSeconds = input.durationSeconds;
  if (!Number.isInteger(durationSeconds) || durationSeconds < 30 || durationSeconds > 600) {
    throw new TypeError("song_duration_out_of_range");
  }
  if (!prompt && !lyrics && !instrumental) {
    throw new TypeError("song_prompt_or_lyrics_required");
  }

  const language = copyText(
    typeof input.language === "string" ? input.language.toLowerCase() : "en",
    32
  ) || "en";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(language)) {
    throw new TypeError("song_language_invalid");
  }
  if (["ku-kmr", "ku-sor", "bad", "gor"].includes(language) &&
      !lyrics && !instrumental) {
    throw new TypeError("ace_step_kurdish_sample_requires_user_lyrics");
  }
  if (input.creationMode === "lyrics-to-song" && !lyrics) {
    throw new TypeError("lyrics_required_for_lyrics_to_song");
  }

  const payload = {
    prompt,
    lyrics,
    language,
    durationSeconds,
    instrumental,
    creationMode,
    profile,
    structure,
    editSection,
    autoArrange: input.autoArrange !== false
  };

  const optionalTextFields = [
    ["genre", 180],
    ["mood", 180],
    ["style", 180],
    ["customStyle", 500],
    ["voice", 80],
    ["voiceTone", 80],
    ["voiceDelivery", 80],
    ["voiceRange", 80],
    ["keyScale", 32],
    ["timeSignature", 16],
  ];
  for (const [field, maxLength] of optionalTextFields) {
    if (input[field] !== undefined) payload[field] = copyText(input[field], maxLength);
  }

  for (const field of ["musicGenreProfile", "regionalForm", "regionalFormProfile"]) {
    if (input[field] !== undefined) payload[field] = copyChoice(input[field], 180);
  }
  for (const field of ["regionalFormName"]) {
    if (input[field] !== undefined) payload[field] = copyText(input[field], 180);
  }
  for (const field of ["instrumentNames", "instruments", "instrumentProfiles"]) {
    if (input[field] !== undefined) payload[field] = copyChoiceList(input[field]);
  }

  if (input.voiceCount !== undefined) {
    if (!Number.isInteger(input.voiceCount) || input.voiceCount < 1 || input.voiceCount > 16) {
      throw new TypeError("song_voice_count_invalid");
    }
    payload.voiceCount = input.voiceCount;
  }
  if (input.bpm !== undefined && input.bpm !== null && input.bpm !== "") {
    if (!Number.isInteger(input.bpm) || input.bpm < 30 || input.bpm > 300) {
      throw new TypeError("song_bpm_out_of_range");
    }
    payload.bpm = input.bpm;
  }
  for (const field of ["useFormat", "thinking", "culturalReviewRequired"]) {
    if (input[field] !== undefined) {
      if (typeof input[field] !== "boolean") throw new TypeError("music_boolean_field_invalid");
      payload[field] = input[field];
    }
  }

  // A browser field cannot grant cultural approval. The handler later derives
  // this field from a server-owned, versioned policy allowlist.
  delete payload.culturalReviewRequired;
  delete payload.culturalApprovalForm;
  return payload;
}

function applyCulturalFormPolicy(payload, env) {
  const form = payload.regionalForm;
  const formId = form && typeof form === "object" ? form.id : form;
  if (!formId) return;
  if (!isText(formId, 120)) {
    throw new TypeError("cultural_form_id_invalid");
  }

  const serialized = env && env.HALDO_CULTURAL_FORM_POLICY_JSON;
  if (!isText(serialized, 8192)) {
    throw new TypeError("cultural_form_policy_not_configured");
  }
  let policy;
  try { policy = JSON.parse(serialized); }
  catch { throw new TypeError("cultural_form_policy_invalid"); }
  if (!policy || typeof policy !== "object" || Array.isArray(policy) ||
      !Array.isArray(policy.protectedFormIds) ||
      !Array.isArray(policy.approvedFormIds) ||
      policy.protectedFormIds.length > 128 ||
      policy.approvedFormIds.length > 128 ||
      !policy.protectedFormIds.every(id => isText(id, 120)) ||
      !policy.approvedFormIds.every(id => isText(id, 120))) {
    throw new TypeError("cultural_form_policy_invalid");
  }
  if (policy.protectedFormIds.includes(formId)) {
    if (!policy.approvedFormIds.includes(formId)) {
      throw new TypeError("protected_cultural_form_approval_required");
    }
    payload.culturalReviewRequired = true;
    payload.culturalApprovalForm = formId;
  }
}

async function readJsonBounded(request) {
  const contentLength = request.headers.get("Content-Length");
  if (contentLength !== null) {
    if (!/^[0-9]{1,12}$/.test(contentLength)) throw new TypeError("content_length_invalid");
    if (Number(contentLength) > MAX_REQUEST_BYTES) {
      const error = new RangeError("request_body_too_large");
      error.status = 413;
      throw error;
    }
  }
  if (!request.body || typeof request.body.getReader !== "function") {
    throw new TypeError("request_body_required");
  }
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      if (!(part.value instanceof Uint8Array)) throw new TypeError("request_body_invalid");
      size += part.value.byteLength;
      if (size > MAX_REQUEST_BYTES) {
        try { await reader.cancel(); } catch {}
        const error = new RangeError("request_body_too_large");
        error.status = 413;
        throw error;
      }
      chunks.push(part.value);
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  let text;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new TypeError("request_body_encoding_invalid");
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new TypeError("request_json_invalid");
  } finally {
    bytes.fill(0);
  }
}

async function digestBytes(value) {
  return new Uint8Array(await crypto.subtle.digest(
    "SHA-256", new TextEncoder().encode(value)
  ));
}

function randomJobId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return "job_" + Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
}

function decodeModelAllowlist(value) {
  if (typeof value !== "string" || value.length > 4096) return null;
  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length < 1 || parsed.length > 64) return null;
    if (!parsed.every(item => isText(item, 120))) return null;
    return parsed;
  } catch {
    return null;
  }
}

function providerConfiguration(env) {
  const endpoint = isText(env && env.ACE_STEP_API_URL, 2048) ? env.ACE_STEP_API_URL.trim() : "";
  const apiKey = isText(env && env.ACE_STEP_API_KEY, 4096) ? env.ACE_STEP_API_KEY.trim() : "";
  const modelId = isText(env && env.ACE_STEP_MODEL, 120) ? env.ACE_STEP_MODEL.trim() : "";
  // Explicit operator gates prevent accidental activation from bindings/secrets alone.
  if (env.HALDO_MEDIA_GENERATION_ENABLED !== "true" ||
      env.HALDO_MEDIA_QUEUE_DISPATCH_ENABLED !== "true") return null;
  let url;
  try { url = new URL(endpoint); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash || !apiKey || !modelId) return null;
  if (!env.MEDIA_GENERATION_QUEUE || typeof env.MEDIA_GENERATION_QUEUE.send !== "function") return null;
  if (!env.MEDIA_PRIVATE || typeof env.MEDIA_PRIVATE.put !== "function" ||
      typeof env.MEDIA_PRIVATE.get !== "function" || typeof env.MEDIA_PRIVATE.delete !== "function") return null;
  const activeKeyVersion = env.HALDO_MEDIA_PAYLOAD_ACTIVE_KEY_VERSION;
  if (!isText(activeKeyVersion, 120)) return null;

  const costPerSecond = positiveInteger(env.HALDO_ACE_STEP_ESTIMATED_COST_PER_SECOND_MICROS);
  const dailyBudget = positiveInteger(env.HALDO_MEDIA_TENANT_DAILY_BUDGET_MICROS);
  const maxActiveJobs = positiveInteger(env.HALDO_MEDIA_TENANT_MAX_ACTIVE_JOBS, 50);
  const dailyJobLimit = positiveInteger(env.HALDO_MEDIA_TENANT_DAILY_JOB_LIMIT, 500);
  const userJobLimitRaw = env.HALDO_MEDIA_USER_PER_MINUTE_JOB_LIMIT === undefined
    ? "5"
    : env.HALDO_MEDIA_USER_PER_MINUTE_JOB_LIMIT;
  const maxUserJobsPerMinute = positiveInteger(userJobLimitRaw, 30);
  if (!costPerSecond || !dailyBudget || !maxActiveJobs || !dailyJobLimit ||
      !maxUserJobsPerMinute) return null;

  return {
    modelId,
    activeKeyVersion,
    costPerSecond,
    dailyBudget,
    maxActiveJobs,
    dailyJobLimit,
    maxUserJobsPerMinute
  };
}

async function authenticate(request, url, env, dependencies, requireCsrf, requireOrigin = true) {
  const origin = request.headers.get("Origin");
  if ((requireOrigin && (!origin || origin !== url.origin)) ||
      (!requireOrigin && origin && origin !== url.origin)) {
    return { response: fail(403, "origin_rejected") };
  }
  if (!env || !env.DB || typeof env.DB.prepare !== "function") {
    return { response: fail(503, "backend_not_configured", { "Retry-After": "60" }) };
  }
  let session;
  try {
    session = await dependencies.findActiveSession(request, env);
  } catch {
    return { response: fail(503, "backend_unavailable", { "Retry-After": "60" }) };
  }
  if (!session || !isText(session.session_id, 200) || !isText(session.user_id, 200)) {
    return { response: fail(401, "authentication_required") };
  }
  if (requireCsrf) {
    const csrfToken = request.headers.get("X-HalDo-CSRF");
    if (!SESSION_TOKEN_PATTERN.test(csrfToken || "")) {
      return { response: fail(403, "csrf_rejected") };
    }
    let csrfHash;
    try {
      csrfHash = await digestBytes(csrfToken);
    } catch {
      return { response: fail(503, "backend_unavailable", { "Retry-After": "60" }) };
    }
    if (!dependencies.constantTimeBytesEqual(
      csrfHash, session.csrf_token_hash
    )) {
      return { response: fail(403, "csrf_rejected") };
    }
  }
  return { session };
}

async function loadProviderConnection(db, tenantId, userId, connectionId, now) {
  return db.prepare(
    "SELECT pc.connection_id, pc.consent_id, pc.provider_id, pc.capability_id, " +
    "pc.connection_status, pc.revoked_at_ms, pc.credential_kind, " +
    "pc.operator_secret_ref, pc.allowed_models_json " +
    "FROM provider_connections AS pc " +
    "INNER JOIN tenant_memberships AS m ON m.tenant_id = pc.tenant_id " +
      "AND m.user_id = pc.created_by_user_id " +
    "INNER JOIN tenants AS t ON t.tenant_id = pc.tenant_id " +
    "INNER JOIN consents AS c ON c.consent_id = pc.consent_id " +
      "AND c.user_id = pc.created_by_user_id AND c.tenant_id = pc.tenant_id " +
    "WHERE pc.connection_id = ? AND pc.tenant_id = ? " +
      "AND pc.created_by_user_id = ? AND pc.provider_id = ? AND pc.capability_id = ? " +
      "AND m.member_role IN ('owner','admin','member') " +
      "AND pc.connection_status = 'verified' AND pc.revoked_at_ms IS NULL " +
       "AND pc.last_tested_at_ms IS NOT NULL " +
      "AND pc.credential_kind = 'operator_secret' " +
      "AND pc.operator_secret_ref = 'ACE_STEP_API_KEY' " +
      "AND m.membership_status = 'active' AND t.tenant_status = 'active' " +
      "AND c.provider_id = pc.provider_id AND c.capability_id = pc.capability_id " +
      "AND c.purpose = 'provider-connection' AND c.revoked_at_ms IS NULL " +
      "AND c.granted_at_ms <= ? LIMIT 1"
  ).bind(
    connectionId, tenantId, userId, PROVIDER_ID, CAPABILITY_ID, now
  ).first();
}

async function findIdempotentJob(db, tenantId, userId, keyHash) {
  return db.prepare(
    "SELECT job_id, status, request_fingerprint FROM media_generation_jobs " +
    "WHERE tenant_id = ? AND requested_by_user_id = ? AND app_id = ? " +
    "AND idempotency_key_hash = ? LIMIT 1"
  ).bind(tenantId, userId, APP_ID, keyHash).first();
}

function idempotentResponse(existing, fingerprint) {
  if (!existing) return null;
  const same = constantBytesEqual(existing.request_fingerprint, fingerprint);
  if (!same) return fail(409, "idempotency_key_reused");
  const url = "/api/haldo/music/v1/jobs/" + encodeURIComponent(existing.job_id);
  return responseJson(200, {
    ok: true,
    job: { id: existing.job_id, status: existing.status, statusUrl: url }
  }, { Location: url });
}

function constantBytesEqual(left, right) {
  const toBytes = value => {
    if (value instanceof Uint8Array) return value;
    if (value instanceof ArrayBuffer) return new Uint8Array(value);
    if (ArrayBuffer.isView(value)) {
      return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
    }
    return null;
  };
  const a = toBytes(left);
  const b = toBytes(right);
  if (!a || !b || a.byteLength !== b.byteLength) return false;
  let difference = 0;
  for (let i = 0; i < a.byteLength; i += 1) difference |= a[i] ^ b[i];
  return difference === 0;
}

function responseForJob(jobId) {
  const statusUrl = "/api/haldo/music/v1/jobs/" + encodeURIComponent(jobId);
  return responseJson(202, {
    ok: true,
    job: { id: jobId, status: "queued", statusUrl }
  }, { Location: statusUrl, "Retry-After": "2" });
}

export async function createMusicSongJob(request, url, env, dependencies) {
  if (request.method !== "POST") return fail(405, "method_not_allowed", { Allow: "POST" });
  const auth = await authenticate(request, url, env, dependencies, true);
  if (auth.response) return auth.response;

  const configuration = providerConfiguration(env);
  if (!configuration) return fail(503, "media_generation_not_configured", { "Retry-After": "60" });

  const contentType = (request.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  if (contentType !== "application/json") return fail(415, "content_type_must_be_json");
  const idempotencyKey = request.headers.get("Idempotency-Key") || "";
  if (!IDEMPOTENCY_PATTERN.test(idempotencyKey)) {
    return fail(400, "idempotency_key_required");
  }

  let raw;
  try {
    raw = await readJsonBounded(request);
  } catch (error) {
    const status = Number.isInteger(error && error.status) ? error.status : 400;
    const code = error instanceof RangeError ? "request_body_too_large" : "request_body_invalid";
    return fail(status, code);
  }

  let tenantId, connectionId, payload;
  try {
    tenantId = copyText(raw.tenantId, 128);
    connectionId = copyText(raw.providerConnectionId, 128);
    if (!/^[A-Za-z0-9_-]{1,128}$/.test(tenantId) ||
        !/^[A-Za-z0-9_-]{1,128}$/.test(connectionId)) {
      throw new TypeError("music_owner_reference_invalid");
    }
    payload = normalizeMusicPayload(raw);
    applyCulturalFormPolicy(payload, env);
  } catch (error) {
    const code = isText(error && error.message, 120) ? error.message : "music_request_invalid";
    const status = code === "cultural_form_policy_not_configured" ||
      code === "cultural_form_policy_invalid" ? 503 :
      code === "protected_cultural_form_approval_required" ? 403 : 400;
    return fail(status, code, status === 503 ? { "Retry-After": "60" } : {});
  }

  const now = Number(dependencies.now ? dependencies.now() : Date.now());
  let connection;
  try {
    connection = await loadProviderConnection(
      env.DB, tenantId, auth.session.user_id, connectionId, now
    );
  } catch {
    return fail(503, "backend_unavailable", { "Retry-After": "60" });
  }
  if (!connection) return fail(403, "provider_connection_not_active");
  const allowedModels = decodeModelAllowlist(connection.allowed_models_json);
  if (!allowedModels || !allowedModels.includes(configuration.modelId)) {
    return fail(403, "provider_model_not_authorized");
  }

  const instrumentalOnly = payload.instrumental === true;
  if (!payload.prompt && !payload.lyrics && !instrumentalOnly) {
    return fail(400, "song_prompt_or_lyrics_required");
  }

  const canonicalRequest = JSON.stringify({
    tenantId,
    providerConnectionId: connectionId,
    appId: APP_ID,
    providerId: PROVIDER_ID,
    capabilityId: CAPABILITY_ID,
    modelId: configuration.modelId,
    payload
  });

  let keyHash, fingerprint;
  try {
    keyHash = await digestBytes(idempotencyKey);
    fingerprint = new Uint8Array(await crypto.subtle.digest(
      "SHA-256", new TextEncoder().encode(canonicalRequest)
    ));
  } catch {
    return fail(503, "cryptography_unavailable", { "Retry-After": "60" });
  }

  try {
    const existing = await findIdempotentJob(env.DB, tenantId, auth.session.user_id, keyHash);
    const replay = idempotentResponse(existing, fingerprint);
    if (replay) return replay;
  } catch {
    return fail(503, "backend_unavailable", { "Retry-After": "60" });
  }

  // ACE-Step prompt-only sample mode and explicit non-instrumental thinking
  // require the separately installed 5Hz language-model add-on. Authored lyrics
  // with thinking=false and instrumental requests remain on the DiT path.
  // Readiness is an operator assertion, not automatic model detection.
  const needs5HzAddon = payload.instrumental !== true &&
    (payload.thinking === true || !payload.lyrics);
  if (needs5HzAddon && env.ACE_STEP_5HZ_ADDON_READY !== "true") {
    return fail(409, "ace_step_5hz_addon_not_ready");
  }

  const estimatedCost = configuration.costPerSecond * payload.durationSeconds;
  if (!Number.isSafeInteger(estimatedCost) || estimatedCost > configuration.dailyBudget) {
    return fail(429, "tenant_daily_budget_exceeded");
  }

  let keyring;
  let envelope;
  const jobId = randomJobId();
  try {
    keyring = dependencies.parseMediaPayloadKeyring(env.HALDO_MEDIA_PAYLOAD_KEYRING);
    if (!keyring || typeof keyring.has !== "function" ||
        !keyring.has(configuration.activeKeyVersion)) {
      return fail(503, "media_payload_keyring_not_configured", { "Retry-After": "60" });
    }
    envelope = await dependencies.encryptMediaRequestPayload({
      payload,
      context: {
        jobId,
        tenantId,
        userId: auth.session.user_id,
        appId: APP_ID,
        providerId: PROVIDER_ID,
        capabilityId: CAPABILITY_ID
      },
      keyVersion: configuration.activeKeyVersion,
      keyring
    });
  } catch {
    return fail(503, "media_payload_encryption_unavailable", { "Retry-After": "60" });
  }

  const dayStart = Math.floor(now / DAY_MS) * DAY_MS;
  const dayEnd = dayStart + DAY_MS;
  const insertSql =
    "INSERT INTO media_generation_jobs (" +
      "job_id, tenant_id, requested_by_user_id, app_id, provider_id, capability_id, model_id, " +
      "provider_connection_id, consent_id, request_fingerprint, idempotency_key_hash, " +
      "request_payload_algorithm, request_payload_ciphertext, request_payload_wrapped_key, " +
      "request_payload_nonce, request_payload_key_version, estimated_cost_micros, currency_code, " +
      "available_at_ms, created_at_ms, updated_at_ms" +
    ") SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'USD', ?, ?, ? " +
    "WHERE (SELECT COALESCE(SUM(estimated_cost_micros), 0) FROM media_generation_jobs " +
      "WHERE tenant_id = ? AND created_at_ms >= ? AND created_at_ms < ?) + ? <= ? " +
    "AND (SELECT COUNT(*) FROM media_generation_jobs WHERE tenant_id = ? " +
      "AND status IN ('queued','dispatching','running','cancel_requested')) < ? " +
    "AND (SELECT COUNT(*) FROM media_generation_jobs WHERE tenant_id = ? " +
      "AND created_at_ms >= ? AND created_at_ms < ?) < ? " +
    "AND (SELECT COUNT(*) FROM media_generation_jobs WHERE tenant_id = ? " +
      "AND requested_by_user_id = ? AND created_at_ms >= ? AND created_at_ms <= ?) < ?";

  try {
    const inserted = await env.DB.prepare(insertSql).bind(
      jobId,
      tenantId,
      auth.session.user_id,
      APP_ID,
      PROVIDER_ID,
      CAPABILITY_ID,
      configuration.modelId,
      connectionId,
      connection.consent_id,
      fingerprint,
      keyHash,
      envelope.algorithm,
      envelope.ciphertext,
      envelope.wrappedKey,
      envelope.nonce,
      envelope.keyVersion,
      estimatedCost,
      now,
      now,
      now,
      tenantId,
      dayStart,
      dayEnd,
      estimatedCost,
      configuration.dailyBudget,
      tenantId,
      configuration.maxActiveJobs,
      tenantId,
      dayStart,
      dayEnd,
      configuration.dailyJobLimit,
      tenantId,
      auth.session.user_id,
      now - MINUTE_MS,
      now,
      configuration.maxUserJobsPerMinute
    ).run();

    if (!inserted || !inserted.meta || inserted.meta.changes !== 1) {
      return fail(429, "tenant_generation_limit_exceeded", { "Retry-After": "60" });
    }
    return responseForJob(jobId);
  } catch {
    // A concurrent retry can win the unique idempotency constraint after the
    // initial read. Return that exact job only when the canonical fingerprint
    // matches; never create a second billable provider request.
    try {
      const existing = await findIdempotentJob(env.DB, tenantId, auth.session.user_id, keyHash);
      const replay = idempotentResponse(existing, fingerprint);
      if (replay) return replay;
      const stillAuthorized = await loadProviderConnection(
        env.DB, tenantId, auth.session.user_id, connectionId, now
      );
      if (!stillAuthorized) return fail(403, "provider_connection_not_active");
    } catch {}
    return fail(503, "media_job_persistence_unavailable", { "Retry-After": "60" });
  }
}

async function loadOwnedJob(db, jobId, userId) {
  return db.prepare(
    "SELECT j.job_id, j.status, j.failure_code, j.model_id, j.created_at_ms, " +
    "j.updated_at_ms, j.output_media_id, pm.object_key, pm.mime_type, pm.byte_size " +
    "FROM media_generation_jobs AS j " +
    "INNER JOIN tenant_memberships AS m ON m.tenant_id = j.tenant_id " +
      "AND m.user_id = j.requested_by_user_id " +
    "INNER JOIN tenants AS t ON t.tenant_id = j.tenant_id " +
    "LEFT JOIN private_media AS pm ON pm.media_id = j.output_media_id " +
      "AND pm.tenant_id = j.tenant_id AND pm.owner_user_id = j.requested_by_user_id " +
      "AND pm.media_kind = 'audio_sample' AND pm.deleted_at_ms IS NULL " +
    "WHERE j.job_id = ? AND j.requested_by_user_id = ? " +
      "AND m.membership_status = 'active' AND t.tenant_status = 'active' LIMIT 1"
  ).bind(jobId, userId).first();
}

export async function readMusicJob(request, url, env, dependencies, jobId, wantResult = false) {
  if (request.method !== "GET") return fail(405, "method_not_allowed", { Allow: "GET" });
  if (!JOB_ID_PATTERN.test(jobId || "")) return fail(404, "not_found");
  // Read-only GETs do not depend on browsers sending Origin, but reject an
  // explicitly foreign Origin and always require the authenticated session.
  const auth = await authenticate(request, url, env, dependencies, false, false);
  if (auth.response) return auth.response;

  let job;
  try {
    job = await loadOwnedJob(env.DB, jobId, auth.session.user_id);
  } catch {
    return fail(503, "backend_unavailable", { "Retry-After": "60" });
  }
  // Unknown, cross-user and no-longer-member jobs have the same response.
  if (!job) return fail(404, "not_found");

  if (!wantResult) {
    const statusUrl = "/api/haldo/music/v1/jobs/" + encodeURIComponent(job.job_id);
    const resultUrl = job.status === "succeeded"
      ? statusUrl + "/result"
      : null;
    return responseJson(200, {
      ok: true,
      job: {
        id: job.job_id,
        status: job.status,
        failureCode: job.failure_code || null,
        modelId: job.model_id || null,
        createdAtMs: Number(job.created_at_ms),
        updatedAtMs: Number(job.updated_at_ms),
        resultUrl
      }
    }, job.status === "queued" || job.status === "dispatching" || job.status === "running"
      ? { "Retry-After": "3" }
      : {});
  }

  if (job.status !== "succeeded" || !job.output_media_id) {
    return fail(409, "music_result_not_ready");
  }
  if (job.mime_type !== "audio/mpeg" ||
      typeof job.object_key !== "string" ||
      !Number.isInteger(Number(job.byte_size)) ||
      Number(job.byte_size) < 1 ||
      Number(job.byte_size) > MAX_AUDIO_BYTES) {
    return fail(503, "music_result_unavailable", { "Retry-After": "30" });
  }
  if (!env.MEDIA_PRIVATE || typeof env.MEDIA_PRIVATE.get !== "function") {
    return fail(503, "private_media_storage_not_configured", { "Retry-After": "60" });
  }

  let object;
  try {
    object = await env.MEDIA_PRIVATE.get(job.object_key);
  } catch {
    return fail(503, "private_media_storage_unavailable", { "Retry-After": "30" });
  }
  if (!object || !object.body ||
      (Number.isFinite(object.size) && Number(object.size) !== Number(job.byte_size))) {
    return fail(503, "music_result_unavailable", { "Retry-After": "30" });
  }

  return new Response(object.body, {
    status: 200,
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Length": String(job.byte_size),
      "Content-Disposition": 'attachment; filename="HalDo-' + job.job_id + '.mp3"',
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "X-Frame-Options": "DENY",
      "Content-Security-Policy": "default-src 'none'"
    }
  });
}
