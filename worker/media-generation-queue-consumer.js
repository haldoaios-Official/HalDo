/*
 * HalDo shared media-generation Queue consumer.
 *
 * Queue messages are wake-up signals only. D1 owns job state, permissions,
 * provider task references and the durable outbox. Prompts are decrypted only
 * after the exact owner/tenant/provider/consent relationship is revalidated.
 *
 * Provider submission is intentionally at-most-once from HalDo's side because
 * ACE-Step does not document an idempotency key. If a Worker crashes after the
 * provider accepted a request but before its task reference is saved, a stale
 * dispatching lease is failed as ambiguous rather than submitted a second time.
 */

const CONSUMER_ID = "haldo-media-generation-consumer-v1";
const PROCESSING_LEASE_MS = 90_000;
const DEFAULT_RETRY_SECONDS = 45;
const MAX_POLL_ATTEMPTS = 300;
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const ALLOWED_AUDIO_MIME = new Set(["audio/mpeg", "audio/mp3"]);

function result(action, reason, extra = {}) {
  return { action, reason, ...extra };
}

function isText(value, max = 200) {
  return typeof value === "string" && value.length > 0 &&
    value.length <= max && !value.includes("\u0000");
}

function safeCode(error) {
  const code = error && typeof error.code === "string" ? error.code : "";
  return /^[a-z0-9_]{1,80}$/.test(code) ? code : "media_consumer_error";
}

function isValidMp3Bytes(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 44) return false;
  return (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
    (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
}

function makeAbortError() {
  const error = new Error("media_consumer_request_aborted");
  error.name = "AbortError";
  error.code = "media_consumer_request_aborted";
  return error;
}

function requestWasAborted(signal) {
  return !!(signal && signal.aborted);
}

async function newLease(cryptoImpl, now) {
  const token = cryptoImpl.getRandomValues(new Uint8Array(32));
  const hash = new Uint8Array(await cryptoImpl.subtle.digest("SHA-256", token));
  token.fill(0);
  return {
    owner: CONSUMER_ID,
    hash,
    expiresAt: now + PROCESSING_LEASE_MS
  };
}

function toHex(bytes) {
  return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
}

function randomId(cryptoImpl) {
  if (typeof cryptoImpl.randomUUID === "function") return cryptoImpl.randomUUID();
  const bytes = cryptoImpl.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = toHex(bytes);
  return h.slice(0, 8) + "-" + h.slice(8, 12) + "-" + h.slice(12, 16) +
    "-" + h.slice(16, 20) + "-" + h.slice(20);
}

function validateMessage(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const keys = Object.keys(body).sort();
  if (keys.join(",") !== "event_id,event_type,job_id") return null;
  if (!/^[a-f0-9]{32}$/i.test(body.event_id)) return null;
  if (!isText(body.job_id, 128)) return null;
  if (body.event_type !== "dispatch" && body.event_type !== "cancel") return null;
  return {
    eventId: body.event_id,
    jobId: body.job_id,
    eventType: body.event_type
  };
}

function normalizeJobContext(job) {
  return {
    jobId: job.job_id,
    tenantId: job.tenant_id,
    userId: job.requested_by_user_id,
    appId: job.app_id,
    providerId: job.provider_id,
    capabilityId: job.capability_id
  };
}

function isProviderAuthorized(job) {
  return job.account_status === "active" &&
    job.tenant_status === "active" &&
    job.membership_status === "active" &&
    job.provider_id === "ace-step" &&
    job.capability_id === "music.generate" &&
    job.app_id === "music-studio-pro" &&
    job.connection_provider_id === job.provider_id &&
    job.connection_capability_id === job.capability_id &&
    job.connection_consent_id === job.consent_id &&
    job.connection_status === "verified" &&
    job.provider_revoked_at_ms === null &&
    job.credential_kind === "operator_secret" &&
    job.operator_secret_ref === "ACE_STEP_API_KEY" &&
    job.consent_provider_id === job.provider_id &&
    job.consent_capability_id === job.capability_id &&
    job.consent_purpose === "provider-connection" &&
    job.consent_revoked_at_ms === null;
}

function mapSubmitError(error) {
  if (error && error.code === "ace_step_api_rejected_request") return "provider_rejected";
  if (error && error.code === "ace_step_http_error" &&
      Number(error.status) >= 400 && Number(error.status) < 500) return "provider_rejected";
  return "provider_timeout";
}

function mapPollError(error) {
  if (error && error.code === "ace_step_api_rejected_request") return "provider_rejected";
  if (error && error.code === "ace_step_http_error" &&
      Number(error.status) >= 400 && Number(error.status) < 500) return "provider_rejected";
  if (error && typeof error.code === "string" && [
    "ace_step_task_id_invalid", "ace_step_task_status_invalid",
    "ace_step_task_not_found", "ace_step_task_result_invalid",
    "ace_step_audio_reference_missing", "ace_step_result_url_invalid",
    "ace_step_result_url_rejected", "ace_step_result_duration_invalid",
    "ace_step_audio_download_failed", "ace_step_audio_redirect_rejected",
    "ace_step_audio_mime_invalid", "ace_step_audio_container_invalid",
    "ace_step_audio_too_large", "ace_step_streaming_download_required"
  ].includes(error.code)) return "provider_output_invalid";
  return "provider_unavailable";
}

async function loadProvider(env, options) {
  if (typeof options.providerFactory === "function") {
    return options.providerFactory(env, options);
  }
  const module = await import("./providers/ace-step.js");
  return module.createAceStepProvider(env, { fetchImpl: options.fetchImpl });
}

async function loadPayloadCrypto(env, options) {
  if (typeof options.decryptPayload === "function" &&
      typeof options.parseKeyring === "function") {
    return {
      decryptPayload: options.decryptPayload,
      parseKeyring: options.parseKeyring(env.HALDO_MEDIA_PAYLOAD_KEYRING)
    };
  }
  const module = await import("./media-payload-crypto.js");
  const keyring = module.parseMediaPayloadKeyring(env.HALDO_MEDIA_PAYLOAD_KEYRING);
  return {
    decryptPayload: (args) => module.decryptMediaRequestPayloadJson(args),
    parseKeyring: keyring
  };
}

async function loadAuthorizedJob(db, message) {
  return db.prepare(
    "SELECT o.event_id, o.job_id AS outbox_job_id, o.event_type, o.status AS outbox_status, " +
    "o.available_at_ms AS outbox_available_at_ms, o.consumed_at_ms AS outbox_consumed_at_ms, " +
    "j.*, u.account_status, t.tenant_status, m.membership_status, " +
    "pc.provider_id AS connection_provider_id, pc.capability_id AS connection_capability_id, " +
    "pc.consent_id AS connection_consent_id, pc.connection_status, pc.credential_kind, pc.operator_secret_ref, " +
    "pc.revoked_at_ms AS provider_revoked_at_ms, " +
    "c.provider_id AS consent_provider_id, c.capability_id AS consent_capability_id, " +
    "c.purpose AS consent_purpose, c.revoked_at_ms AS consent_revoked_at_ms " +
    "FROM media_generation_outbox AS o " +
    "INNER JOIN media_generation_jobs AS j ON j.job_id = o.job_id " +
    "AND j.tenant_id = o.tenant_id AND j.requested_by_user_id = o.requested_by_user_id " +
    "INNER JOIN users AS u ON u.user_id = j.requested_by_user_id " +
    "INNER JOIN tenants AS t ON t.tenant_id = j.tenant_id " +
    "INNER JOIN tenant_memberships AS m ON m.tenant_id = j.tenant_id " +
    "AND m.user_id = j.requested_by_user_id " +
    "INNER JOIN provider_connections AS pc ON pc.connection_id = j.provider_connection_id " +
    "AND pc.tenant_id = j.tenant_id AND pc.created_by_user_id = j.requested_by_user_id " +
    "INNER JOIN consents AS c ON c.consent_id = j.consent_id " +
    "AND c.user_id = j.requested_by_user_id AND c.tenant_id = j.tenant_id " +
    "WHERE o.event_id = ? AND o.job_id = ? AND o.event_type = ? LIMIT 1"
  ).bind(message.eventId, message.jobId, message.eventType).first();
}

async function leaseStillAuthorized(db, job, lease) {
  const active = await db.prepare(
    "SELECT j.job_id FROM media_generation_jobs AS j " +
    "INNER JOIN users AS u ON u.user_id = j.requested_by_user_id " +
    "INNER JOIN tenants AS t ON t.tenant_id = j.tenant_id " +
    "INNER JOIN tenant_memberships AS m ON m.tenant_id = j.tenant_id " +
      "AND m.user_id = j.requested_by_user_id " +
    "INNER JOIN provider_connections AS pc ON pc.connection_id = j.provider_connection_id " +
      "AND pc.tenant_id = j.tenant_id AND pc.created_by_user_id = j.requested_by_user_id " +
    "INNER JOIN consents AS c ON c.consent_id = j.consent_id " +
      "AND c.user_id = j.requested_by_user_id AND c.tenant_id = j.tenant_id " +
    "WHERE j.job_id = ? AND j.status IN ('dispatching','running') " +
      "AND j.processing_lease_token_hash = ? " +
      "AND u.account_status = 'active' AND t.tenant_status = 'active' " +
      "AND m.membership_status = 'active' " +
      "AND pc.connection_status = 'verified' AND pc.revoked_at_ms IS NULL " +
      "AND pc.provider_id = j.provider_id AND pc.capability_id = j.capability_id " +
      "AND pc.consent_id = c.consent_id " +
      "AND pc.credential_kind = 'operator_secret' AND pc.operator_secret_ref = 'ACE_STEP_API_KEY' " +
      "AND c.provider_id = j.provider_id AND c.capability_id = j.capability_id " +
      "AND c.purpose = 'provider-connection' AND c.revoked_at_ms IS NULL LIMIT 1"
  ).bind(job.job_id, lease.hash).first();
  return !!active;
}

async function claimJob(db, job, lease, now, eventId) {
  const expectedStatus = job.status === "queued" ? "queued" : "running";
  const updateJob = db.prepare(
    "UPDATE media_generation_jobs " +
    "SET status = CASE WHEN status = 'queued' THEN 'dispatching' ELSE status END, " +
    "attempt_count = attempt_count + CASE WHEN status = 'queued' THEN 1 ELSE 0 END, " +
    "processing_lease_owner = ?, processing_lease_token_hash = ?, " +
    "processing_lease_expires_at_ms = ?, updated_at_ms = ? " +
    "WHERE job_id = ? AND tenant_id = ? AND requested_by_user_id = ? AND status = ? " +
    "AND (processing_lease_expires_at_ms IS NULL OR processing_lease_expires_at_ms <= ?) " +
    "AND media_generation_jobs.available_at_ms <= ? " +
    "AND EXISTS (SELECT 1 FROM users AS u " +
      "INNER JOIN tenants AS t ON t.tenant_id = media_generation_jobs.tenant_id " +
      "INNER JOIN tenant_memberships AS m ON m.tenant_id = media_generation_jobs.tenant_id " +
        "AND m.user_id = media_generation_jobs.requested_by_user_id " +
      "INNER JOIN provider_connections AS pc ON pc.connection_id = media_generation_jobs.provider_connection_id " +
        "AND pc.tenant_id = media_generation_jobs.tenant_id " +
        "AND pc.created_by_user_id = media_generation_jobs.requested_by_user_id " +
      "INNER JOIN consents AS c ON c.consent_id = media_generation_jobs.consent_id " +
        "AND c.user_id = media_generation_jobs.requested_by_user_id " +
        "AND c.tenant_id = media_generation_jobs.tenant_id " +
      "WHERE u.user_id = media_generation_jobs.requested_by_user_id " +
        "AND u.account_status = 'active' AND t.tenant_status = 'active' " +
        "AND m.membership_status = 'active' " +
        "AND pc.connection_status = 'verified' AND pc.revoked_at_ms IS NULL " +
        "AND pc.provider_id = media_generation_jobs.provider_id " +
        "AND pc.capability_id = media_generation_jobs.capability_id " +
        "AND pc.consent_id = c.consent_id " +
        "AND pc.credential_kind = 'operator_secret' " +
        "AND pc.operator_secret_ref = 'ACE_STEP_API_KEY' " +
        "AND c.provider_id = media_generation_jobs.provider_id " +
        "AND c.capability_id = media_generation_jobs.capability_id " +
        "AND c.purpose = 'provider-connection' AND c.revoked_at_ms IS NULL) " +
    "AND EXISTS (SELECT 1 FROM media_generation_outbox AS o " +
      "WHERE o.event_id = ? AND o.job_id = media_generation_jobs.job_id " +
      "AND o.tenant_id = media_generation_jobs.tenant_id " +
      "AND o.requested_by_user_id = media_generation_jobs.requested_by_user_id " +
      "AND o.event_type = 'dispatch' AND o.status IN ('leased','delivered') " +
      "AND o.consumed_at_ms IS NULL AND o.available_at_ms <= ?)"
  ).bind(
    lease.owner, lease.hash, lease.expiresAt, now,
    job.job_id, job.tenant_id, job.requested_by_user_id, expectedStatus, now,
    now, eventId, now
  );
  const consumeEvent = db.prepare(
    "UPDATE media_generation_outbox SET consumed_at_ms = ? " +
    "WHERE event_id = ? AND job_id = ? AND tenant_id = ? AND requested_by_user_id = ? " +
    "AND event_type = 'dispatch' AND status IN ('leased','delivered') " +
    "AND consumed_at_ms IS NULL AND available_at_ms <= ? " +
    "AND EXISTS (SELECT 1 FROM media_generation_jobs AS j " +
      "WHERE j.job_id = media_generation_outbox.job_id " +
      "AND j.status IN ('dispatching','running') " +
      "AND j.processing_lease_token_hash = ?)"
  ).bind(
    now, eventId, job.job_id, job.tenant_id, job.requested_by_user_id, now, lease.hash
  );
  const results = await db.batch([updateJob, consumeEvent]);
  return !!(
    results && results[0] && results[0].meta && results[0].meta.changes === 1 &&
    results[1] && results[1].meta && results[1].meta.changes === 1
  );
}

function pollOutboxInsert(db, job, availableAt, now, eventId, taskRef) {
  return db.prepare(
    "INSERT INTO media_generation_outbox(" +
      "event_id, job_id, tenant_id, requested_by_user_id, event_type, sequence_no, " +
      "status, available_at_ms, created_at_ms, updated_at_ms" +
    ") " +
    "SELECT ?, j.job_id, j.tenant_id, j.requested_by_user_id, 'dispatch', " +
      "(SELECT COALESCE(MAX(o.sequence_no), 0) + 1 FROM media_generation_outbox AS o " +
       "WHERE o.job_id = j.job_id AND o.event_type = 'dispatch'), " +
      "'pending', ?, ?, ? " +
    "FROM media_generation_jobs AS j " +
    "WHERE j.job_id = ? AND j.status = 'running' AND j.provider_task_ref = ? " +
      "AND j.processing_lease_token_hash IS NULL"
  ).bind(eventId, availableAt, now, now, job.job_id, taskRef);
}

async function finalizeFailure(db, job, lease, failureCode, now) {
  const result = await db.prepare(
    "UPDATE media_generation_jobs SET status = 'failed', failure_code = ?, " +
    "completed_at_ms = ?, processing_lease_owner = NULL, " +
    "processing_lease_token_hash = NULL, processing_lease_expires_at_ms = NULL, " +
    "updated_at_ms = ? " +
    "WHERE job_id = ? AND status IN ('dispatching','running') " +
    "AND processing_lease_token_hash = ?"
  ).bind(
    failureCode, now, now, job.job_id, lease.hash
  ).run();
  return !!(result && result.meta && result.meta.changes === 1);
}

async function releaseForPoll(db, job, lease, now, delayMs, cryptoImpl) {
  const eventId = randomId(cryptoImpl);
  const event = pollOutboxInsert(
    db, job, now + Math.max(1000, Math.min(60_000, delayMs)), now,
    eventId, job.provider_task_ref
  );
  const update = db.prepare(
    "UPDATE media_generation_jobs SET provider_poll_attempts = provider_poll_attempts + 1, " +
    "last_provider_poll_at_ms = ?, processing_lease_owner = NULL, " +
    "processing_lease_token_hash = NULL, processing_lease_expires_at_ms = NULL, " +
    "updated_at_ms = ? " +
    "WHERE job_id = ? AND status = 'running' AND provider_task_ref = ? " +
    "AND processing_lease_token_hash = ? AND provider_poll_attempts < ? " +
    "AND EXISTS (SELECT 1 FROM users AS u " +
      "INNER JOIN tenants AS t ON t.tenant_id = media_generation_jobs.tenant_id " +
      "INNER JOIN tenant_memberships AS m ON m.tenant_id = media_generation_jobs.tenant_id " +
        "AND m.user_id = media_generation_jobs.requested_by_user_id " +
      "INNER JOIN provider_connections AS pc ON pc.connection_id = media_generation_jobs.provider_connection_id " +
        "AND pc.tenant_id = media_generation_jobs.tenant_id " +
        "AND pc.created_by_user_id = media_generation_jobs.requested_by_user_id " +
      "INNER JOIN consents AS c ON c.consent_id = media_generation_jobs.consent_id " +
        "AND c.user_id = media_generation_jobs.requested_by_user_id " +
        "AND c.tenant_id = media_generation_jobs.tenant_id " +
      "WHERE u.user_id = media_generation_jobs.requested_by_user_id " +
        "AND u.account_status = 'active' AND t.tenant_status = 'active' " +
        "AND m.membership_status = 'active' " +
        "AND pc.connection_status = 'verified' AND pc.revoked_at_ms IS NULL " +
        "AND pc.provider_id = media_generation_jobs.provider_id " +
        "AND pc.capability_id = media_generation_jobs.capability_id " +
        "AND pc.consent_id = c.consent_id " +
        "AND pc.credential_kind = 'operator_secret' AND pc.operator_secret_ref = 'ACE_STEP_API_KEY' " +
        "AND c.provider_id = media_generation_jobs.provider_id " +
        "AND c.capability_id = media_generation_jobs.capability_id " +
        "AND c.purpose = 'provider-connection' AND c.revoked_at_ms IS NULL)"
  ).bind(
    now, now, job.job_id, job.provider_task_ref, lease.hash, MAX_POLL_ATTEMPTS
  );
  const results = await db.batch([update, event]);
  return !!(results && results[0] && results[0].meta && results[0].meta.changes === 1);
}

async function storeSuccessfulAudio(db, bucket, job, lease, audio, now, cryptoImpl, options) {
  if (!isValidMp3Bytes(audio.bytes) ||
      audio.bytes.byteLength > MAX_AUDIO_BYTES || !ALLOWED_AUDIO_MIME.has(audio.mimeType)) {
    throw Object.assign(new Error("media_output_validation_failed"), { code: "provider_output_invalid" });
  }
  const digest = new Uint8Array(await cryptoImpl.subtle.digest("SHA-256", audio.bytes));
  const sha256 = toHex(digest);
  const mediaId = randomId(cryptoImpl);
  const objectKey = "generated/audio/" + mediaId + ".mp3";
  let stored = false;

  await bucket.put(objectKey, audio.bytes, {
    httpMetadata: { contentType: audio.mimeType },
    customMetadata: { mediaId, sha256 }
  });
  stored = true;

  try {
    const insertMedia = db.prepare(
      "INSERT INTO private_media(" +
        "media_id, tenant_id, owner_user_id, object_key, media_kind, mime_type, " +
        "byte_size, sha256_hex, encryption_version, created_at_ms" +
      ") " +
      "SELECT ?, j.tenant_id, j.requested_by_user_id, ?, 'audio_sample', ?, ?, ?, " +
        "'r2-server-side-managed-v1', ? " +
      "FROM media_generation_jobs AS j " +
      "INNER JOIN users AS u ON u.user_id = j.requested_by_user_id " +
      "INNER JOIN tenants AS t ON t.tenant_id = j.tenant_id " +
      "INNER JOIN tenant_memberships AS m ON m.tenant_id = j.tenant_id " +
        "AND m.user_id = j.requested_by_user_id " +
      "INNER JOIN provider_connections AS pc ON pc.connection_id = j.provider_connection_id " +
        "AND pc.tenant_id = j.tenant_id AND pc.created_by_user_id = j.requested_by_user_id " +
      "INNER JOIN consents AS c ON c.consent_id = j.consent_id " +
        "AND c.user_id = j.requested_by_user_id AND c.tenant_id = j.tenant_id " +
      "WHERE j.job_id = ? AND j.status = 'running' AND j.provider_task_ref = ? " +
        "AND j.processing_lease_token_hash = ? " +
        "AND u.account_status = 'active' AND t.tenant_status = 'active' " +
        "AND m.membership_status = 'active' " +
        "AND pc.connection_status = 'verified' AND pc.revoked_at_ms IS NULL " +
        "AND pc.provider_id = j.provider_id AND pc.capability_id = j.capability_id " +
        "AND pc.consent_id = c.consent_id " +
        "AND pc.credential_kind = 'operator_secret' AND pc.operator_secret_ref = 'ACE_STEP_API_KEY' " +
        "AND c.provider_id = j.provider_id AND c.capability_id = j.capability_id " +
        "AND c.purpose = 'provider-connection' AND c.revoked_at_ms IS NULL"
    ).bind(
      mediaId, objectKey, audio.mimeType, audio.bytes.byteLength, sha256, now,
      job.job_id, job.provider_task_ref, lease.hash
    );

    const updateJob = db.prepare(
      "UPDATE media_generation_jobs SET status = 'succeeded', output_media_id = ?, " +
      "output_media_kind = 'audio_sample', completed_at_ms = ?, " +
      "processing_lease_owner = NULL, processing_lease_token_hash = NULL, " +
      "processing_lease_expires_at_ms = NULL, updated_at_ms = ? " +
      "WHERE job_id = ? AND status = 'running' AND provider_task_ref = ? " +
      "AND processing_lease_token_hash = ? " +
      "AND EXISTS (SELECT 1 FROM private_media AS pm WHERE pm.media_id = ? " +
        "AND pm.tenant_id = media_generation_jobs.tenant_id " +
        "AND pm.owner_user_id = media_generation_jobs.requested_by_user_id " +
        "AND pm.media_kind = 'audio_sample')"
    ).bind(
      mediaId, now, now, job.job_id, job.provider_task_ref, lease.hash, mediaId
    );

    const results = await db.batch([insertMedia, updateJob]);
    if (!results || !results[0] || !results[0].meta || results[0].meta.changes !== 1 ||
        !results[1] || !results[1].meta || results[1].meta.changes !== 1) {
      throw Object.assign(new Error("media_output_owner_or_lease_changed"), { code: "media_output_owner_or_lease_changed" });
    }
  } catch (error) {
    if (stored && typeof bucket.delete === "function") {
      try { await bucket.delete(objectKey); } catch {}
    }
    throw error;
  }

  return { mediaId, objectKey, byteSize: audio.bytes.byteLength, sha256 };
}

function envelopeFromJob(job) {
  return {
    algorithm: job.request_payload_algorithm,
    wrappingAlgorithm: job.request_payload_wrapping_algorithm,
    ciphertext: job.request_payload_ciphertext,
    wrappedKey: job.request_payload_wrapped_key,
    nonce: job.request_payload_nonce,
    keyVersion: job.request_payload_key_version
  };
}

async function markProviderSubmissionStarted(db, job, lease, now) {
  const marked = await db.prepare(
    "UPDATE media_generation_jobs SET provider_submission_started_at_ms = " +
    "COALESCE(provider_submission_started_at_ms, ?), updated_at_ms = ? " +
    "WHERE job_id = ? AND status = 'dispatching' AND processing_lease_token_hash = ? " +
    "AND EXISTS (SELECT 1 FROM users AS u " +
      "INNER JOIN tenants AS t ON t.tenant_id = media_generation_jobs.tenant_id " +
      "INNER JOIN tenant_memberships AS m ON m.tenant_id = media_generation_jobs.tenant_id " +
        "AND m.user_id = media_generation_jobs.requested_by_user_id " +
      "INNER JOIN provider_connections AS pc ON pc.connection_id = media_generation_jobs.provider_connection_id " +
        "AND pc.tenant_id = media_generation_jobs.tenant_id " +
        "AND pc.created_by_user_id = media_generation_jobs.requested_by_user_id " +
      "INNER JOIN consents AS c ON c.consent_id = media_generation_jobs.consent_id " +
        "AND c.user_id = media_generation_jobs.requested_by_user_id " +
        "AND c.tenant_id = media_generation_jobs.tenant_id " +
      "WHERE u.user_id = media_generation_jobs.requested_by_user_id " +
        "AND u.account_status = 'active' AND t.tenant_status = 'active' " +
        "AND m.membership_status = 'active' " +
        "AND pc.connection_status = 'verified' AND pc.revoked_at_ms IS NULL " +
        "AND pc.provider_id = media_generation_jobs.provider_id " +
        "AND pc.capability_id = media_generation_jobs.capability_id " +
        "AND pc.consent_id = c.consent_id " +
        "AND pc.credential_kind = 'operator_secret' AND pc.operator_secret_ref = 'ACE_STEP_API_KEY' " +
        "AND c.provider_id = media_generation_jobs.provider_id " +
        "AND c.capability_id = media_generation_jobs.capability_id " +
        "AND c.purpose = 'provider-connection' AND c.revoked_at_ms IS NULL)"
  ).bind(now, now, job.job_id, lease.hash).run();
  return !!(marked && marked.meta && marked.meta.changes === 1);
}

async function submitInitialJob(db, job, lease, env, provider, payloadCrypto, now, cryptoImpl, options) {
  let payload;
  try {
    payload = await payloadCrypto.decryptPayload({
      envelope: envelopeFromJob(job),
      context: normalizeJobContext(job),
      keyring: payloadCrypto.parseKeyring,
      cryptoImpl
    });
  } catch {
    await finalizeFailure(db, job, lease, "policy_rejected", now);
    return result("ack", "payload_decryption_failed");
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    await finalizeFailure(db, job, lease, "policy_rejected", now);
    return result("ack", "payload_schema_invalid");
  }

  let stillAuthorized = false;
  try { stillAuthorized = await leaseStillAuthorized(db, job, lease); } catch {}
  if (!stillAuthorized) {
    return result("ack", "provider_authorization_changed_before_submit");
  }

  let submissionStarted = false;
  try { submissionStarted = await markProviderSubmissionStarted(db, job, lease, now); } catch {}
  if (!submissionStarted) {
    return result("ack", "provider_authorization_changed_before_submit");
  }
  // Re-read the active grants once more immediately before the network call.
  // Revocation after this check is still handled by the SQL cancel triggers and
  // the persistent cancel outbox event.
  let finalAuthorization = false;
  try { finalAuthorization = await leaseStillAuthorized(db, job, lease); } catch {}
  if (!finalAuthorization) {
    return result("ack", "provider_authorization_changed_at_submit_boundary");
  }

  let submitted;
  try {
    submitted = await provider.submit(payload, { signal: options.signal });
  } catch (error) {
    // Submission is not safely repeatable without a documented provider
    // idempotency key. Treat ambiguous timeouts as terminal; users can submit
    // a new, explicit job instead of silently buying a duplicate song.
    await finalizeFailure(db, job, lease, mapSubmitError(error), now);
    return result("ack", "provider_submission_failed");
  }

  if (!submitted || submitted.status !== "queued" ||
      !isText(submitted.providerTaskRef, 160)) {
    await finalizeFailure(db, job, lease, "provider_output_invalid", now);
    return result("ack", "provider_task_reference_invalid");
  }

  const nextNow = typeof options.now === "function" ? Number(options.now()) : Date.now();
  const nextEventId = randomId(cryptoImpl);
  const update = db.prepare(
    "UPDATE media_generation_jobs SET status = 'running', provider_task_ref = ?, " +
    "submitted_at_ms = COALESCE(submitted_at_ms, ?), started_at_ms = COALESCE(started_at_ms, ?), " +
    "processing_lease_owner = NULL, processing_lease_token_hash = NULL, " +
    "processing_lease_expires_at_ms = NULL, updated_at_ms = ? " +
    "WHERE job_id = ? AND status = 'dispatching' AND processing_lease_token_hash = ?"
  ).bind(
    submitted.providerTaskRef, nextNow, nextNow, nextNow,
    job.job_id, lease.hash
  );
  const event = pollOutboxInsert(
    db, { ...job, provider_task_ref: submitted.providerTaskRef },
    nextNow + Math.max(1000, Number(submitted.pollAfterMs) || 2500),
    nextNow, nextEventId, submitted.providerTaskRef
  );
  const results = await db.batch([update, event]);
  if (!results || !results[0] || !results[0].meta || results[0].meta.changes !== 1 ||
      !results[1] || !results[1].meta || results[1].meta.changes !== 1) {
    return result("ack", "provider_submission_persist_uncertain");
  }
  return result("ack", "provider_task_saved");
}

async function pollRunningJob(db, bucket, job, lease, env, provider, now, cryptoImpl, options) {
  if (!isText(job.provider_task_ref, 200)) {
    await finalizeFailure(db, job, lease, "internal_error", now);
    return result("ack", "running_job_missing_provider_reference");
  }
  if (Number(job.provider_poll_attempts) >= MAX_POLL_ATTEMPTS) {
    await finalizeFailure(db, job, lease, "provider_timeout", now);
    return result("ack", "provider_poll_limit_reached");
  }

  let stillAuthorized = false;
  try { stillAuthorized = await leaseStillAuthorized(db, job, lease); } catch {}
  if (!stillAuthorized) {
    return result("ack", "provider_authorization_changed_before_poll");
  }

  let status;
  try {
    status = await provider.query(job.provider_task_ref, { signal: options.signal });
  } catch (error) {
    const failure = mapPollError(error);
    if (failure === "provider_rejected" || failure === "provider_output_invalid") {
      await finalizeFailure(db, job, lease, failure, now);
      return result("ack", failure === "provider_output_invalid"
        ? "provider_poll_output_invalid"
        : "provider_poll_rejected");
    }
    const released = await releaseForPoll(db, job, lease, now, 15_000, cryptoImpl);
    return released
      ? result("ack", "provider_poll_retry_scheduled")
      : result("retry", "provider_poll_lease_lost", { delaySeconds: DEFAULT_RETRY_SECONDS });
  }

  if (!status || typeof status.status !== "string") {
    await finalizeFailure(db, job, lease, "provider_output_invalid", now);
    return result("ack", "provider_status_invalid");
  }

  if (status.status === "running") {
    const released = await releaseForPoll(
      db, job, lease, now, Number(status.pollAfterMs) || 2500, cryptoImpl
    );
    return released
      ? result("ack", "provider_poll_scheduled")
      : result("retry", "provider_poll_lease_lost", { delaySeconds: DEFAULT_RETRY_SECONDS });
  }

  if (status.status === "failed") {
    await finalizeFailure(db, job, lease, "provider_rejected", now);
    return result("ack", "provider_generation_failed");
  }

  if (status.status !== "succeeded" || !isText(status.fileUrl, 2048)) {
    await finalizeFailure(db, job, lease, "provider_output_invalid", now);
    return result("ack", "provider_success_payload_invalid");
  }
  const outputDuration = Number(status.durationSeconds);
  if (!Number.isFinite(outputDuration) || outputDuration < 30 || outputDuration > 600) {
    await finalizeFailure(db, job, lease, "provider_output_invalid", now);
    return result("ack", "provider_audio_duration_invalid");
  }

  let audio;
  try {
    audio = await provider.download(status.fileUrl, { signal: options.signal });
  } catch (error) {
    const failure = mapPollError(error);
    if (failure === "provider_rejected" || failure === "provider_output_invalid") {
      await finalizeFailure(db, job, lease, "provider_output_invalid", now);
      return result("ack", "provider_audio_download_rejected");
    }
    const released = await releaseForPoll(db, job, lease, now, 15_000, cryptoImpl);
    return released
      ? result("ack", "provider_audio_retry_scheduled")
      : result("retry", "provider_audio_lease_lost", { delaySeconds: DEFAULT_RETRY_SECONDS });
  }

  try {
    const stored = await storeSuccessfulAudio(db, bucket, job, lease, audio, now, cryptoImpl, options);
    return result("ack", "media_output_saved", stored);
  } catch (error) {
    if (error && error.code === "provider_output_invalid") {
      await finalizeFailure(db, job, lease, "provider_output_invalid", now);
      return result("ack", "provider_audio_validation_failed");
    }
    const released = await releaseForPoll(db, job, lease, now, 30_000, cryptoImpl);
    return released
      ? result("ack", "media_output_retry_scheduled")
      : result("retry", "media_output_persist_uncertain", { delaySeconds: DEFAULT_RETRY_SECONDS });
  }
}

async function handleCancel(db, job, message, now) {
  const acknowledgeOutbox = db.prepare(
    "UPDATE media_generation_outbox SET consumed_at_ms = ? " +
    "WHERE event_id = ? AND job_id = ? AND event_type = 'cancel' " +
    "AND status IN ('leased','delivered') AND consumed_at_ms IS NULL " +
    "AND available_at_ms <= ?"
  ).bind(now, message.eventId, job.job_id, now);

  if (job.status !== "cancel_requested") {
    await acknowledgeOutbox.run();
    return result("ack", "stale_cancel_event");
  }
  if (job.processing_lease_expires_at_ms &&
      Number(job.processing_lease_expires_at_ms) > now) {
    return result("retry", "job_processing_lease_active", { delaySeconds: 30 });
  }

  if (job.provider_task_ref || job.provider_submission_started_at_ms) {
    // ACE-Step 1.5 currently has no documented cancellation endpoint. Preserve
    // cancel_requested for the UI, consume this event, and never claim that the
    // remote provider task was stopped.
    const consume = db.prepare(
      "UPDATE media_generation_outbox SET consumed_at_ms = ? " +
      "WHERE event_id = ? AND job_id = ? AND event_type = 'cancel' " +
      "AND status IN ('leased','delivered') AND consumed_at_ms IS NULL " +
      "AND available_at_ms <= ? " +
      "AND EXISTS (SELECT 1 FROM media_generation_jobs AS j " +
        "WHERE j.job_id = media_generation_outbox.job_id " +
        "AND j.status = 'cancel_requested' " +
        "AND (j.provider_task_ref IS NOT NULL OR j.provider_submission_started_at_ms IS NOT NULL))"
    ).bind(now, message.eventId, job.job_id, now);
    const consumed = await consume.run();
    return consumed && consumed.meta && consumed.meta.changes === 1
      ? result("ack", "provider_remote_cancellation_unavailable_job_stays_cancel_requested")
      : result("retry", "cancel_event_consumption_unavailable", { delaySeconds: DEFAULT_RETRY_SECONDS });
  }

  const cancelJob = db.prepare(
    "UPDATE media_generation_jobs SET status = 'cancelled', completed_at_ms = ?, " +
    "processing_lease_owner = NULL, processing_lease_token_hash = NULL, " +
    "processing_lease_expires_at_ms = NULL, updated_at_ms = ? " +
    "WHERE job_id = ? AND status = 'cancel_requested' AND provider_task_ref IS NULL " +
    "AND provider_submission_started_at_ms IS NULL " +
    "AND (processing_lease_expires_at_ms IS NULL OR processing_lease_expires_at_ms <= ?)"
  ).bind(now, now, job.job_id, now);
  const consume = db.prepare(
    "UPDATE media_generation_outbox SET consumed_at_ms = ? " +
    "WHERE event_id = ? AND job_id = ? AND event_type = 'cancel' " +
    "AND status IN ('leased','delivered') AND consumed_at_ms IS NULL " +
    "AND available_at_ms <= ? " +
    "AND EXISTS (SELECT 1 FROM media_generation_jobs AS j " +
      "WHERE j.job_id = media_generation_outbox.job_id AND j.status = 'cancelled')"
  ).bind(now, message.eventId, job.job_id, now);
  const results = await db.batch([cancelJob, consume]);
  return results && results[0] && results[0].meta && results[0].meta.changes === 1 &&
    results[1] && results[1].meta && results[1].meta.changes === 1
    ? result("ack", "job_cancelled_before_provider_submission")
    : result("retry", "media_cancel_persistence_unavailable", { delaySeconds: DEFAULT_RETRY_SECONDS });
}

export async function consumeMediaQueueMessage(body, env, options = {}) {
  const message = validateMessage(body);
  if (!message) return result("ack", "invalid_queue_message");
  if (!env || !env.DB || typeof env.DB.prepare !== "function") {
    return result("retry", "database_not_configured", { delaySeconds: 60 });
  }
  if (requestWasAborted(options.signal)) return result("retry", "request_aborted", { delaySeconds: 30 });

  let row;
  try {
    row = await loadAuthorizedJob(env.DB, message);
  } catch {
    return result("retry", "media_job_lookup_unavailable", { delaySeconds: DEFAULT_RETRY_SECONDS });
  }
  if (!row || !["delivered", "leased"].includes(row.outbox_status)) {
    return result("ack", "stale_or_unrecognized_outbox_event");
  }
  if (row.outbox_consumed_at_ms !== null && row.outbox_consumed_at_ms !== undefined) {
    return result("ack", "outbox_event_already_consumed");
  }
  const nowForEvent = Number(options.now ? options.now() : Date.now());
  const outboxAvailableAt = Number(row.outbox_available_at_ms);
  if (!Number.isFinite(outboxAvailableAt) || outboxAvailableAt > nowForEvent) {
    return result("retry", "outbox_event_not_due", {
      delaySeconds: Number.isFinite(outboxAvailableAt)
        ? Math.max(1, Math.min(60, Math.ceil((outboxAvailableAt - nowForEvent) / 1000)))
        : DEFAULT_RETRY_SECONDS
    });
  }

  if (message.eventType === "cancel") {
    try {
      return await handleCancel(env.DB, row, message, Number(options.now ? options.now() : Date.now()));
    } catch {
      return result("retry", "media_cancel_persistence_unavailable", { delaySeconds: DEFAULT_RETRY_SECONDS });
    }
  }

  const bucket = env.MEDIA_PRIVATE;
  if (!bucket || typeof bucket.put !== "function" || typeof bucket.delete !== "function") {
    return result("retry", "private_media_storage_not_configured", { delaySeconds: 60 });
  }
  if (!isText(env.HALDO_MEDIA_PAYLOAD_KEYRING, 4096) ||
      !isText(env.ACE_STEP_API_URL, 2048) || !isText(env.ACE_STEP_API_KEY, 4096)) {
    return result("retry", "media_provider_or_keyring_not_configured", { delaySeconds: 60 });
  }

  if (!isProviderAuthorized(row)) {
    return result("ack", "provider_authorization_not_active");
  }
  if (!["queued", "dispatching", "running"].includes(row.status)) {
    return result("ack", "media_job_not_dispatchable");
  }

  const now = Number(options.now ? options.now() : Date.now());
  const leaseExpiresAt = Number(row.processing_lease_expires_at_ms || 0);
  if (row.status === "dispatching" && !row.provider_task_ref) {
    if (leaseExpiresAt > now) return result("ack", "duplicate_dispatch_already_claimed");
    // Before the durable submit-boundary timestamp, the external provider was
    // not called and a retry is safe. After it, no provider idempotency key is
    // documented, so the task must fail closed instead of being resubmitted.
    try {
      const canRetry = !row.provider_submission_started_at_ms &&
        Number(row.attempt_count) < Number(row.max_attempts);
      const update = canRetry
        ? env.DB.prepare(
            "UPDATE media_generation_jobs SET status = 'queued', processing_lease_owner = NULL, " +
            "processing_lease_token_hash = NULL, processing_lease_expires_at_ms = NULL, " +
            "updated_at_ms = ? WHERE job_id = ? AND status = 'dispatching' " +
            "AND provider_task_ref IS NULL AND provider_submission_started_at_ms IS NULL " +
            "AND processing_lease_expires_at_ms <= ?"
          ).bind(now, row.job_id, now)
        : env.DB.prepare(
            "UPDATE media_generation_jobs SET status = 'failed', failure_code = 'provider_timeout', " +
            "completed_at_ms = ?, processing_lease_owner = NULL, " +
            "processing_lease_token_hash = NULL, processing_lease_expires_at_ms = NULL, " +
            "updated_at_ms = ? WHERE job_id = ? AND status = 'dispatching' " +
            "AND provider_task_ref IS NULL AND (processing_lease_expires_at_ms IS NULL " +
            "OR processing_lease_expires_at_ms <= ?)"
          ).bind(now, now, row.job_id, now);
      const updated = await update.run();
      if (!updated || !updated.meta || updated.meta.changes !== 1) {
        return result("ack", "stale_dispatch_after_ambiguous_submit");
      }
      return canRetry
        ? result("ack", "unstarted_dispatch_requeued_safely")
        : result("ack", "ambiguous_provider_submit_failed_closed");
    } catch {
      return result("retry", "ambiguous_dispatch_recovery_unavailable", { delaySeconds: DEFAULT_RETRY_SECONDS });
    }
  }
  if (row.status === "dispatching") return result("ack", "dispatching_job_state_invalid");
  if (leaseExpiresAt > now) return result("ack", "duplicate_job_already_claimed");
  if (row.status === "queued" && Number(row.attempt_count) >= Number(row.max_attempts)) {
    try {
      const exhausted = await env.DB.prepare(
        "UPDATE media_generation_jobs SET status = 'failed', failure_code = 'provider_unavailable', " +
        "completed_at_ms = ?, updated_at_ms = ? WHERE job_id = ? AND status = 'queued' " +
        "AND attempt_count >= max_attempts"
      ).bind(now, now, row.job_id).run();
      return exhausted && exhausted.meta && exhausted.meta.changes === 1
        ? result("ack", "provider_submit_attempt_limit_reached")
        : result("ack", "job_no_longer_queued");
    } catch {
      return result("retry", "provider_attempt_limit_persist_failed", { delaySeconds: DEFAULT_RETRY_SECONDS });
    }
  }

  const cryptoImpl = options.cryptoImpl || globalThis.crypto;
  if (!cryptoImpl || !cryptoImpl.subtle || typeof cryptoImpl.getRandomValues !== "function") {
    return result("retry", "webcrypto_not_available", { delaySeconds: 60 });
  }

  let provider, payloadCrypto;
  try {
    provider = await loadProvider(env, options);
    if (!row.provider_task_ref) payloadCrypto = await loadPayloadCrypto(env, options);
  } catch {
    return result("retry", "provider_runtime_not_configured", { delaySeconds: 60 });
  }

  let lease;
  try {
    lease = await newLease(cryptoImpl, now);
    const claimed = await claimJob(env.DB, row, lease, now, message.eventId);
    if (!claimed) return result("ack", "duplicate_or_revoked_job_not_claimed");
  } catch {
    return result("retry", "media_job_claim_unavailable", { delaySeconds: DEFAULT_RETRY_SECONDS });
  }

  const currentJob = {
    ...row,
    status: row.status === "queued" ? "dispatching" : row.status
  };
  if (currentJob.status === "dispatching") {
    return submitInitialJob(
      env.DB, currentJob, lease, env, provider, payloadCrypto, now, cryptoImpl, options
    );
  }
  return pollRunningJob(env.DB, bucket, currentJob, lease, env, provider, now, cryptoImpl, options);
}

export async function recoverExpiredMediaJobLeases(env, nowMs = Date.now(), limit = 50) {
  if (!env || !env.DB || typeof env.DB.prepare !== "function") {
    return { ok: false, skipped: true, reason: "database_not_configured" };
  }
  const boundedLimit = Math.max(1, Math.min(100, Number.isFinite(limit) ? Math.floor(limit) : 50));
  const rows = await env.DB.prepare(
    "SELECT job_id, tenant_id, requested_by_user_id, status, provider_task_ref, " +
    "provider_submission_started_at_ms, attempt_count, max_attempts, " +
    "processing_lease_token_hash FROM media_generation_jobs " +
    "WHERE processing_lease_owner IS NOT NULL " +
    "AND processing_lease_expires_at_ms <= ? " +
    "AND status IN ('dispatching','running') " +
    "ORDER BY processing_lease_expires_at_ms ASC LIMIT ?"
  ).bind(nowMs, boundedLimit).all();

  const candidates = Array.isArray(rows && rows.results) ? rows.results : [];
  const summary = { ok: true, examined: candidates.length, failedAmbiguousSubmits: 0, requeuedPolls: 0 };
  for (const job of candidates) {
    if (job.status === "dispatching" && !job.provider_task_ref) {
      if (!job.provider_submission_started_at_ms && Number(job.attempt_count) < Number(job.max_attempts)) {
        const requeued = await env.DB.prepare(
          "UPDATE media_generation_jobs SET status = 'queued', processing_lease_owner = NULL, " +
          "processing_lease_token_hash = NULL, processing_lease_expires_at_ms = NULL, " +
          "updated_at_ms = ? WHERE job_id = ? AND status = 'dispatching' " +
          "AND provider_task_ref IS NULL AND provider_submission_started_at_ms IS NULL " +
          "AND processing_lease_token_hash = ? AND processing_lease_expires_at_ms <= ? " +
          "AND attempt_count < max_attempts"
        ).bind(nowMs, job.job_id, job.processing_lease_token_hash, nowMs).run();
        if (requeued && requeued.meta && requeued.meta.changes === 1) summary.requeuedPolls += 1;
      } else {
        const failureCode = job.provider_submission_started_at_ms ? "provider_timeout" : "provider_unavailable";
        const failed = await env.DB.prepare(
          "UPDATE media_generation_jobs SET status = 'failed', failure_code = ?, " +
          "completed_at_ms = ?, processing_lease_owner = NULL, processing_lease_token_hash = NULL, " +
          "processing_lease_expires_at_ms = NULL, updated_at_ms = ? " +
          "WHERE job_id = ? AND status = 'dispatching' AND provider_task_ref IS NULL " +
          "AND processing_lease_token_hash = ? AND processing_lease_expires_at_ms <= ?"
        ).bind(failureCode, nowMs, nowMs, job.job_id, job.processing_lease_token_hash, nowMs).run();
        if (failed && failed.meta && failed.meta.changes === 1) summary.failedAmbiguousSubmits += 1;
      }
      continue;
    }

    if (job.status === "running" && isText(job.provider_task_ref, 200)) {
      let stillAuthorized = false;
      try {
        stillAuthorized = await leaseStillAuthorized(
          env.DB, job, { hash: job.processing_lease_token_hash }
        );
      } catch {}
      if (!stillAuthorized) {
        await env.DB.prepare(
          "UPDATE media_generation_jobs SET status = 'cancel_requested', " +
          "cancel_requested_at_ms = COALESCE(cancel_requested_at_ms, ?), " +
          "cancel_reason_code = COALESCE(cancel_reason_code, 'provider_connection_revoked'), " +
          "processing_lease_owner = NULL, processing_lease_token_hash = NULL, " +
          "processing_lease_expires_at_ms = NULL, updated_at_ms = ? " +
          "WHERE job_id = ? AND status = 'running' " +
          "AND processing_lease_token_hash = ? AND processing_lease_expires_at_ms <= ?"
        ).bind(nowMs, nowMs, job.job_id, job.processing_lease_token_hash, nowMs).run();
        continue;
      }
      const eventId = randomId(globalThis.crypto);
      const clearLease = env.DB.prepare(
        "UPDATE media_generation_jobs SET processing_lease_owner = NULL, " +
        "processing_lease_token_hash = NULL, processing_lease_expires_at_ms = NULL, " +
        "updated_at_ms = ? WHERE job_id = ? AND status = 'running' " +
        "AND provider_task_ref = ? AND processing_lease_token_hash = ? " +
        "AND processing_lease_expires_at_ms <= ?"
      ).bind(nowMs, job.job_id, job.provider_task_ref, job.processing_lease_token_hash, nowMs);
      const enqueue = pollOutboxInsert(
        env.DB, job, nowMs, nowMs, eventId, job.provider_task_ref
      );
      const results = await env.DB.batch([clearLease, enqueue]);
      if (results && results[0] && results[0].meta && results[0].meta.changes === 1 &&
          results[1] && results[1].meta && results[1].meta.changes === 1) {
        summary.requeuedPolls += 1;
      }
    }
  }
  return summary;
}

export async function consumeMediaQueueBatch(batch, env, options = {}) {
  const messages = Array.isArray(batch && batch.messages) ? batch.messages : [];
  const summary = { received: messages.length, acknowledged: 0, retried: 0 };
  for (const message of messages) {
    let outcome;
    try {
      outcome = await consumeMediaQueueMessage(message && message.body, env, options);
    } catch {
      outcome = result("retry", "media_consumer_unexpected_error", { delaySeconds: DEFAULT_RETRY_SECONDS });
    }
    if (outcome.action === "retry") {
      if (message && typeof message.retry === "function") {
        message.retry({ delaySeconds: outcome.delaySeconds || DEFAULT_RETRY_SECONDS });
      }
      summary.retried += 1;
    } else {
      if (message && typeof message.ack === "function") message.ack();
      summary.acknowledged += 1;
    }
  }
  return summary;
}
