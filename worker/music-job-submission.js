/*
 * Authenticated Music Studio job submission.
 *
 * The browser chooses creative inputs and an already-authorized connection,
 * never the provider, capability, model, cost, credentials or storage target.
 * The D1 job insert atomically reserves the daily estimate; its trigger writes
 * the dispatch outbox event in the same transaction.
 */
import {
  encryptMediaRequestPayload,
  parseMediaPayloadKeyring
} from "./media-payload-crypto.js";
import { buildAceStepRequest, isProtectedCulturalForm } from "./providers/ace-step.js";

const APP_ID = "music-studio-pro";
const PROVIDER_ID = "ace-step";
const CAPABILITY_ID = "music.generate";
const MAX_BODY_BYTES = 64 * 1024;
const ACTIVE_JOB_LIMIT = 3;

const SONG_FIELDS = new Set([
  "prompt", "lyrics", "durationSeconds", "duration", "bpm",
  "keyScale", "key_scale", "timeSignature", "time_signature",
  "language", "instrumental", "creationMode", "thinking", "profile",
  "musicGenreProfile", "genre", "mood", "style", "customStyle",
  "regionalForm", "regionalFormName", "regionalFormProfile",
  "instrumentNames", "instruments", "instrumentProfiles",
  "voice", "voiceTone", "voiceDelivery", "voiceRange", "voiceCount",
  "structure", "editSection", "autoArrange", "musicCatalogVersion",
  "culturalApprovalForm", "culturalReviewRequired",
  "audioFormat", "projectName", "format", "useFormat"
]);
const STRING_LIMITS = Object.freeze({
  prompt: 8000, lyrics: 30000, keyScale: 32, key_scale: 32,
  timeSignature: 16, time_signature: 16, language: 32,
  creationMode: 80, profile: 80, genre: 120, style: 120,
  customStyle: 500, regionalFormName: 180, structure: 120,
  editSection: 120, musicCatalogVersion: 120, culturalApprovalForm: 120,
  audioFormat: 16, projectName: 160, format: 16,
  voice: 80, voiceTone: 80, voiceDelivery: 80, voiceRange: 80
});
const LABEL_FIELDS = new Set([
  "musicGenreProfile", "genre", "mood", "style", "regionalFormProfile", "regionalForm"
]);
const ARRAY_FIELDS = new Set(["instrumentNames", "instruments", "instrumentProfiles"]);
const NUMBER_FIELDS = new Set(["durationSeconds", "duration", "bpm", "voiceCount"]);
const BOOLEAN_FIELDS = new Set(["instrumental", "thinking", "useFormat", "autoArrange", "culturalReviewRequired"]);

function json(status, payload, headers = {}) {
  const outputHeaders = new Headers({
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY"
  });
  for (const [key, value] of Object.entries(headers)) outputHeaders.set(key, value);
  return new Response(JSON.stringify(payload), { status, headers: outputHeaders });
}
function isRecord(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
function canonicalJson(value) {
  const ordered = (item) => {
    if (Array.isArray(item)) return item.map(ordered);
    if (isRecord(item)) {
      return Object.fromEntries(
        Object.keys(item).sort().map(key => [key, ordered(item[key])])
      );
    }
    return item;
  };
  return JSON.stringify(ordered(value));
}
function positiveInteger(value) {
  const source = typeof value === "number" ? String(value) : String(value || "");
  if (!/^[1-9][0-9]{0,15}$/.test(source)) return null;
  const parsed = Number(source);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}
function normalizeLabel(value, field) {
  if (typeof value === "string") {
    const normalized = value.trim();
    if (normalized.length > 180 || normalized.includes("\u0000")) {
      throw new TypeError("song_field_invalid:" + field);
    }
    return normalized;
  }
  const allowed = new Set([
    "id", "name", "label", "title", "region", "culture", "family",
    "availability", "protectedContext", "review", "source", "kind",
    "providerPolicy", "description"
  ]);
  if (!isRecord(value) || Object.keys(value).some(key => !allowed.has(key))) {
    throw new TypeError("song_field_invalid:" + field);
  }
  const normalized = {};
  // Keep only display identity; catalogue metadata is not authoritative here.
  for (const key of ["id", "name", "label", "title"]) {
    if (value[key] === undefined) continue;
    if (typeof value[key] !== "string" || value[key].length > 180 ||
        value[key].includes("\u0000")) throw new TypeError("song_field_invalid:" + field);
    normalized[key] = value[key].trim();
  }
  for (const [key, item] of Object.entries(value)) {
    if (key === "protectedContext") {
      if (typeof item !== "boolean") throw new TypeError("song_field_invalid:" + field);
    } else if (typeof item !== "string" || item.length > 2000 ||
        item.includes("\u0000")) {
      throw new TypeError("song_field_invalid:" + field);
    }
  }
  if (!Object.keys(normalized).length) throw new TypeError("song_field_invalid:" + field);
  return normalized;
}
function normalizeSongPayload(input) {
  if (!isRecord(input)) throw new TypeError("song_payload_invalid");
  const normalized = {};
  for (const [field, value] of Object.entries(input)) {
    if (!SONG_FIELDS.has(field)) throw new TypeError("song_field_not_allowed:" + field);
    if (Object.hasOwn(STRING_LIMITS, field)) {
      if (typeof value !== "string" || value.length > STRING_LIMITS[field] ||
          value.includes("\u0000")) throw new TypeError("song_field_invalid:" + field);
      normalized[field] = value.trim();
    } else if (LABEL_FIELDS.has(field)) {
      if (value === null && ["musicGenreProfile", "regionalFormProfile"].includes(field)) {
        normalized[field] = null;
      } else {
        normalized[field] = normalizeLabel(value, field);
      }
    } else if (ARRAY_FIELDS.has(field)) {
      if (!Array.isArray(value) || value.length > 24) {
        throw new TypeError("song_field_invalid:" + field);
      }
      normalized[field] = value.map(item => normalizeLabel(item, field));
    } else if (NUMBER_FIELDS.has(field)) {
      if (typeof value !== "number" || !Number.isFinite(value)) {
        throw new TypeError("song_field_invalid:" + field);
      }
      normalized[field] = value;
    } else if (BOOLEAN_FIELDS.has(field)) {
      if (typeof value !== "boolean") throw new TypeError("song_field_invalid:" + field);
      normalized[field] = value;
    }
  }
  return normalized;
}
async function readBoundedJson(request) {
  const contentType = (request.headers.get("Content-Type") || "")
    .split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    throw Object.assign(new Error("content_type_rejected"), { status: 415, code: "content_type_rejected" });
  }
  const declaredLength = request.headers.get("Content-Length");
  if (declaredLength !== null &&
      (!/^[0-9]+$/.test(declaredLength) || Number(declaredLength) > MAX_BODY_BYTES)) {
    throw Object.assign(new Error("request_too_large"), { status: 413, code: "request_too_large" });
  }
  if (!request.body || typeof request.body.getReader !== "function") {
    throw Object.assign(new Error("request_body_required"), { status: 400, code: "request_body_required" });
  }
  const reader = request.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      if (!(part.value instanceof Uint8Array)) {
        throw Object.assign(new Error("request_body_invalid"), { status: 400, code: "request_body_invalid" });
      }
      size += part.value.byteLength;
      if (size > MAX_BODY_BYTES) {
        try { await reader.cancel(); } catch {}
        throw Object.assign(new Error("request_too_large"), { status: 413, code: "request_too_large" });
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
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch {
    throw Object.assign(new Error("json_body_invalid"), { status: 400, code: "json_body_invalid" });
  } finally {
    bytes.fill(0);
  }
}
async function digest(value, cryptoImpl) {
  return new Uint8Array(await cryptoImpl.subtle.digest(
    "SHA-256", new TextEncoder().encode(value)
  ));
}
function equalBytes(left, right) {
  if (!(left instanceof Uint8Array) || !(right instanceof Uint8Array) ||
      left.byteLength !== right.byteLength) return false;
  let difference = 0;
  for (let index = 0; index < left.byteLength; index += 1) {
    difference |= left[index] ^ right[index];
  }
  return difference === 0;
}
function toHex(bytes) {
  return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
}
function configuredBackend(env) {
  if (!env || !env.DB || typeof env.DB.prepare !== "function" ||
      !env.MEDIA_GENERATION_QUEUE || typeof env.MEDIA_GENERATION_QUEUE.send !== "function" ||
      !env.MEDIA_PRIVATE || typeof env.MEDIA_PRIVATE.put !== "function" ||
      typeof env.MEDIA_PRIVATE.get !== "function" ||
      env.HALDO_MEDIA_QUEUE_PIPELINE_READY !== "true") return null;
  const apiUrl = typeof env.ACE_STEP_API_URL === "string" ? env.ACE_STEP_API_URL.trim() : "";
  const apiKey = typeof env.ACE_STEP_API_KEY === "string" ? env.ACE_STEP_API_KEY.trim() : "";
  const modelId = typeof env.ACE_STEP_MODEL === "string" ? env.ACE_STEP_MODEL.trim() : "";
  if (!apiUrl || !apiKey || /[\r\n]/.test(apiKey) ||
      !/^[A-Za-z0-9._:-]{1,120}$/.test(modelId)) return null;
  let url;
  try { url = new URL(apiUrl); } catch { return null; }
  if (url.protocol !== "https:" || url.username || url.password ||
      url.pathname !== "/" || url.search || url.hash) return null;
  const activeKeyVersion = typeof env.HALDO_MEDIA_PAYLOAD_ACTIVE_KEY_VERSION === "string"
    ? env.HALDO_MEDIA_PAYLOAD_ACTIVE_KEY_VERSION.trim() : "";
  const costPerSecond = positiveInteger(env.HALDO_ACE_STEP_ESTIMATED_COST_PER_SECOND_MICROS);
  const dailyBudget = positiveInteger(env.HALDO_MEDIA_TENANT_DAILY_BUDGET_MICROS);
  if (!activeKeyVersion || !costPerSecond || !dailyBudget) return null;
  let keyring;
  try { keyring = parseMediaPayloadKeyring(env.HALDO_MEDIA_PAYLOAD_KEYRING); }
  catch { return null; }
  if (!keyring.has(activeKeyVersion)) return null;
  return { modelId, activeKeyVersion, keyring, costPerSecond, dailyBudget };
}
async function findExistingJob(db, tenantId, userId, idempotencyHash) {
  return db.prepare(
    "SELECT j.job_id, j.status, j.model_id, j.estimated_cost_micros, " +
    "j.currency_code, j.request_fingerprint " +
    "FROM media_generation_jobs AS j " +
    "INNER JOIN users AS u ON u.user_id = j.requested_by_user_id " +
    "INNER JOIN tenants AS t ON t.tenant_id = j.tenant_id " +
    "INNER JOIN tenant_memberships AS m ON m.tenant_id = j.tenant_id " +
      "AND m.user_id = j.requested_by_user_id " +
    "WHERE j.tenant_id = ? AND j.requested_by_user_id = ? " +
      "AND j.app_id = ? AND j.idempotency_key_hash = ? " +
      "AND u.account_status = 'active' AND t.tenant_status = 'active' " +
      "AND m.membership_status = 'active' LIMIT 1"
  ).bind(tenantId, userId, APP_ID, idempotencyHash).first();
}
function existingJobResponse(job, fingerprint) {
  if (!equalBytes(job.request_fingerprint, fingerprint)) {
    return json(409, { ok: false, code: "idempotency_key_reused" });
  }
  return json(200, {
    ok: true, reused: true,
    job: {
      id: job.job_id, status: job.status, modelId: job.model_id,
      estimatedCostMicros: job.estimated_cost_micros, currency: job.currency_code
    }
  });
}
async function findAuthorizedConnection(db, tenantId, userId, connectionId, now) {
  return db.prepare(
    "SELECT pc.connection_id, pc.consent_id, pc.allowed_models_json " +
    "FROM provider_connections AS pc " +
    "INNER JOIN users AS u ON u.user_id = pc.created_by_user_id " +
    "INNER JOIN tenants AS t ON t.tenant_id = pc.tenant_id " +
    "INNER JOIN tenant_memberships AS m ON m.tenant_id = pc.tenant_id " +
      "AND m.user_id = pc.created_by_user_id " +
    "INNER JOIN consents AS c ON c.consent_id = pc.consent_id " +
      "AND c.user_id = pc.created_by_user_id AND c.tenant_id = pc.tenant_id " +
    "WHERE pc.connection_id = ? AND pc.tenant_id = ? AND pc.created_by_user_id = ? " +
      "AND pc.provider_id = ? AND pc.capability_id = ? " +
      "AND pc.credential_kind = 'operator_secret' " +
      "AND pc.operator_secret_ref = 'ACE_STEP_API_KEY' " +
      "AND pc.connection_status = 'verified' AND pc.revoked_at_ms IS NULL " +
      "AND pc.last_tested_at_ms IS NOT NULL " +
      "AND u.account_status = 'active' AND t.tenant_status = 'active' " +
      "AND m.membership_status = 'active' " +
      "AND c.provider_id = pc.provider_id AND c.capability_id = pc.capability_id " +
      "AND c.purpose = 'provider-connection' AND c.revoked_at_ms IS NULL " +
      "AND c.granted_at_ms <= ? LIMIT 1"
  ).bind(connectionId, tenantId, userId, PROVIDER_ID, CAPABILITY_ID, now).first();
}

export async function createMusicSongJob({
  request, env, session, cryptoImpl = globalThis.crypto,
  buildRequest = buildAceStepRequest,
  encryptPayload = encryptMediaRequestPayload
}) {
  const configured = configuredBackend(env);
  if (!configured) {
    return json(503, { ok: false, code: "backend_not_configured" }, { "Retry-After": "60" });
  }
  if (!session || typeof session.user_id !== "string" || !session.user_id) {
    return json(401, { ok: false, code: "authentication_required" });
  }
  const idempotencyKey = request.headers.get("Idempotency-Key") || "";
  if (!/^[A-Za-z0-9._~:-]{16,128}$/.test(idempotencyKey)) {
    return json(400, { ok: false, code: "idempotency_key_invalid" });
  }

  let body;
  let song;
  let prepared;
  try {
    body = await readBoundedJson(request);
    if (!isRecord(body) ||
        Object.keys(body).sort().join(",") !== "providerConnectionId,song,tenantId") {
      throw Object.assign(new Error("request_shape_invalid"), { status: 400, code: "request_shape_invalid" });
    }
    if (typeof body.tenantId !== "string" ||
        !/^[A-Za-z0-9._:-]{1,128}$/.test(body.tenantId) ||
        typeof body.providerConnectionId !== "string" ||
        !/^[A-Za-z0-9._:-]{1,128}$/.test(body.providerConnectionId)) {
      throw Object.assign(new Error("request_identity_invalid"), { status: 400, code: "request_identity_invalid" });
    }
    const normalizedSong = normalizeSongPayload(body.song);
    const regionalFormId = typeof normalizedSong.regionalForm === "string"
      ? normalizedSong.regionalForm
      : isRecord(normalizedSong.regionalForm) ? normalizedSong.regionalForm.id : "";
    const culturalReviewRequired = isProtectedCulturalForm(regionalFormId);
    song = {
      ...normalizedSong,
      // Never trust the browser's culturalReviewRequired flag.
      culturalReviewRequired,
      culturalApprovalForm: culturalReviewRequired
        ? (normalizedSong.culturalApprovalForm || "")
        : ""
    };
    prepared = buildRequest(song);
  } catch (error) {
    const status = Number.isInteger(error && error.status) ? error.status :
      (error && error.code === "protected_cultural_form_approval_required" ? 403 : 400);
    const code = error && typeof error.code === "string" &&
      /^[a-z0-9_]{1,80}$/.test(error.code)
      ? error.code
      : status === 413 ? "request_too_large" : "song_request_invalid";
    return json(status, { ok: false, code });
  }

  const tenantId = body.tenantId;
  const userId = session.user_id;
  const durationSeconds = Number(prepared.durationSeconds);
  if (!Number.isFinite(durationSeconds) || durationSeconds < 30 || durationSeconds > 600) {
    return json(400, { ok: false, code: "song_duration_out_of_range" });
  }
  const estimatedCostMicros = Math.ceil(durationSeconds * configured.costPerSecond);
  if (!Number.isSafeInteger(estimatedCostMicros) || estimatedCostMicros < 1 ||
      estimatedCostMicros > configured.dailyBudget) {
    return json(429, { ok: false, code: "quota_exceeded" });
  }

  let idempotencyHash;
  let fingerprint;
  try {
    idempotencyHash = await digest(
      "haldo-media-idempotency-v1\n" + tenantId + "\n" + userId + "\n" +
      APP_ID + "\n" + idempotencyKey,
      cryptoImpl
    );
    fingerprint = await digest(canonicalJson({
      tenantId, userId, appId: APP_ID,
      providerConnectionId: body.providerConnectionId,
      providerId: PROVIDER_ID, capabilityId: CAPABILITY_ID,
      modelId: configured.modelId, song
    }), cryptoImpl);
  } catch {
    return json(503, { ok: false, code: "backend_unavailable" }, { "Retry-After": "60" });
  }

  let existing;
  try { existing = await findExistingJob(env.DB, tenantId, userId, idempotencyHash); }
  catch {
    return json(503, { ok: false, code: "backend_unavailable" }, { "Retry-After": "60" });
  }
  if (existing) return existingJobResponse(existing, fingerprint);

  const needs5HzAddon = !song.lyrics && song.instrumental !== true &&
    song.voice !== "instrumental";
  if (needs5HzAddon && env.ACE_STEP_5HZ_ADDON_READY !== "true") {
    return json(409, { ok: false, code: "ace_step_5hz_addon_not_ready" });
  }

  const now = Date.now();
  let connection;
  try {
    connection = await findAuthorizedConnection(
      env.DB, tenantId, userId, body.providerConnectionId, now
    );
  } catch {
    return json(503, { ok: false, code: "backend_unavailable" }, { "Retry-After": "60" });
  }
  if (!connection) return json(404, { ok: false, code: "provider_connection_not_found" });

  let allowedModels;
  try { allowedModels = JSON.parse(connection.allowed_models_json); }
  catch { return json(409, { ok: false, code: "provider_model_not_authorized" }); }
  if (!Array.isArray(allowedModels) || !allowedModels.includes(configured.modelId)) {
    return json(409, { ok: false, code: "provider_model_not_authorized" });
  }

  const jobId = typeof cryptoImpl.randomUUID === "function"
    ? cryptoImpl.randomUUID()
    : toHex(cryptoImpl.getRandomValues(new Uint8Array(16)));
  const context = {
    jobId, tenantId, userId, appId: APP_ID,
    providerId: PROVIDER_ID, capabilityId: CAPABILITY_ID
  };
  let encrypted;
  try {
    encrypted = await encryptPayload({
      payload: song, context,
      keyVersion: configured.activeKeyVersion,
      keyring: configured.keyring, cryptoImpl
    });
  } catch {
    return json(503, { ok: false, code: "payload_encryption_unavailable" }, {
      "Retry-After": "60"
    });
  }

  const dayStart = Math.floor(now / 86_400_000) * 86_400_000;
  const dayEnd = dayStart + 86_400_000;
  const insertSql =
    "INSERT INTO media_generation_jobs(" +
      "job_id, tenant_id, requested_by_user_id, app_id, provider_id, capability_id, model_id, " +
      "provider_connection_id, consent_id, request_fingerprint, idempotency_key_hash, " +
      "request_payload_algorithm, request_payload_ciphertext, request_payload_wrapped_key, " +
      "request_payload_nonce, request_payload_key_version, status, max_attempts, " +
      "estimated_cost_micros, currency_code, available_at_ms, created_at_ms, updated_at_ms" +
    ") " +
    "SELECT ?, t.tenant_id, ?, ?, ?, ?, ?, pc.connection_id, c.consent_id, ?, ?, " +
      "'AES-256-GCM', ?, ?, ?, ?, 'queued', 3, ?, 'USD', ?, ?, ? " +
    "FROM tenants AS t " +
    "INNER JOIN tenant_memberships AS m ON m.tenant_id = t.tenant_id AND m.user_id = ? " +
    "INNER JOIN users AS u ON u.user_id = m.user_id " +
    "INNER JOIN provider_connections AS pc ON pc.tenant_id = t.tenant_id " +
      "AND pc.created_by_user_id = m.user_id " +
    "INNER JOIN consents AS c ON c.consent_id = pc.consent_id " +
      "AND c.user_id = m.user_id AND c.tenant_id = t.tenant_id " +
    "WHERE t.tenant_id = ? AND m.membership_status = 'active' " +
      "AND t.tenant_status = 'active' AND u.account_status = 'active' " +
      "AND pc.connection_id = ? AND pc.provider_id = ? AND pc.capability_id = ? " +
      "AND pc.credential_kind = 'operator_secret' AND pc.operator_secret_ref = 'ACE_STEP_API_KEY' " +
      "AND pc.connection_status = 'verified' AND pc.revoked_at_ms IS NULL " +
      "AND pc.last_tested_at_ms IS NOT NULL " +
      "AND c.provider_id = pc.provider_id AND c.capability_id = pc.capability_id " +
      "AND c.purpose = 'provider-connection' AND c.revoked_at_ms IS NULL " +
      "AND c.granted_at_ms <= ? " +
      "AND (SELECT COALESCE(SUM(j.estimated_cost_micros), 0) " +
        "FROM media_generation_jobs AS j WHERE j.tenant_id = t.tenant_id " +
        "AND j.created_at_ms >= ? AND j.created_at_ms < ?) + ? <= ? " +
      "AND (SELECT COUNT(*) FROM media_generation_jobs AS active " +
        "WHERE active.tenant_id = t.tenant_id " +
        "AND active.status IN ('queued','dispatching','running','cancel_requested')) < ?";

  try {
    const inserted = await env.DB.prepare(insertSql).bind(
      jobId, userId, APP_ID, PROVIDER_ID, CAPABILITY_ID, configured.modelId,
      fingerprint, idempotencyHash,
      encrypted.ciphertext, encrypted.wrappedKey, encrypted.nonce, encrypted.keyVersion,
      estimatedCostMicros, now, now, now,
      userId, tenantId, body.providerConnectionId, PROVIDER_ID, CAPABILITY_ID,
      now, dayStart, dayEnd, estimatedCostMicros, configured.dailyBudget, ACTIVE_JOB_LIMIT
    ).run();

    if (!inserted || !inserted.meta || inserted.meta.changes !== 1) {
      const raced = await findExistingJob(env.DB, tenantId, userId, idempotencyHash);
      if (raced) return existingJobResponse(raced, fingerprint);
      return json(429, { ok: false, code: "quota_exceeded_or_authorization_changed" });
    }
  } catch {
    try {
      const raced = await findExistingJob(env.DB, tenantId, userId, idempotencyHash);
      if (raced) return existingJobResponse(raced, fingerprint);
    } catch {}
    return json(503, { ok: false, code: "job_submission_unavailable" }, {
      "Retry-After": "60"
    });
  }

  return json(202, {
    ok: true, reused: false,
    job: {
      id: jobId, status: "queued", modelId: configured.modelId,
      estimatedCostMicros, currency: "USD"
    }
  }, { "Retry-After": "3" });
}
