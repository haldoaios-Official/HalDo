-- Durable, tenant-scoped media generation ledger and transactional outbox.
-- Schema foundation only: this migration is not applied to a production D1 database.
-- Prompt/lyrics payloads are envelope-encrypted; this table stores no plaintext prompt.
CREATE TABLE IF NOT EXISTS media_generation_jobs (
  job_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL,
  requested_by_user_id TEXT NOT NULL,
  app_id TEXT NOT NULL CHECK(app_id IN ('music-studio-pro','video-studio-pro')),
  provider_id TEXT NOT NULL CHECK(length(provider_id) BETWEEN 1 AND 80),
  capability_id TEXT NOT NULL CHECK(length(capability_id) BETWEEN 1 AND 80),
  model_id TEXT CHECK(model_id IS NULL OR length(model_id) BETWEEN 1 AND 120),
  provider_connection_id TEXT NOT NULL,
  consent_id TEXT NOT NULL,
  request_fingerprint BLOB NOT NULL CHECK(length(request_fingerprint) = 32),
  idempotency_key_hash BLOB NOT NULL CHECK(length(idempotency_key_hash) = 32),
  request_payload_algorithm TEXT NOT NULL CHECK(request_payload_algorithm = 'AES-256-GCM'),
  request_payload_ciphertext BLOB NOT NULL CHECK(length(request_payload_ciphertext) > 16),
  request_payload_wrapped_key BLOB NOT NULL CHECK(length(request_payload_wrapped_key) > 0),
  request_payload_nonce BLOB NOT NULL CHECK(length(request_payload_nonce) = 12),
  request_payload_key_version TEXT NOT NULL CHECK(length(request_payload_key_version) BETWEEN 1 AND 120),
  provider_task_ref TEXT CHECK(provider_task_ref IS NULL OR length(provider_task_ref) BETWEEN 1 AND 200),
  status TEXT NOT NULL DEFAULT 'queued'
    CHECK(status IN ('queued','dispatching','running','cancel_requested','succeeded','failed','cancelled','expired')),
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK(attempt_count >= 0),
  max_attempts INTEGER NOT NULL DEFAULT 3 CHECK(max_attempts BETWEEN 1 AND 5),
  output_media_id TEXT,
  output_media_kind TEXT CHECK(output_media_kind IN ('audio_sample','video')),
  failure_code TEXT CHECK(failure_code IN (
    'provider_unavailable','provider_rejected','provider_timeout',
    'provider_output_invalid','quota_exceeded','policy_rejected','internal_error'
  )),
  cancel_reason_code TEXT CHECK(cancel_reason_code IN (
    'user_request','consent_revoked','provider_connection_revoked',
    'membership_revoked','account_suspended','tenant_suspended'
  )),
  cancel_requested_at_ms INTEGER,
  submitted_at_ms INTEGER,
  started_at_ms INTEGER,
  completed_at_ms INTEGER,
  estimated_cost_micros INTEGER NOT NULL DEFAULT 0 CHECK(estimated_cost_micros >= 0),
  final_cost_micros INTEGER CHECK(final_cost_micros IS NULL OR final_cost_micros >= 0),
  currency_code TEXT NOT NULL DEFAULT 'USD' CHECK(length(currency_code) = 3),
  available_at_ms INTEGER NOT NULL,
  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL,
  FOREIGN KEY (tenant_id, requested_by_user_id)
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT,
  FOREIGN KEY (provider_connection_id, tenant_id, requested_by_user_id)
    REFERENCES provider_connections(connection_id, tenant_id, created_by_user_id) ON DELETE RESTRICT,
  FOREIGN KEY (consent_id, requested_by_user_id, tenant_id)
    REFERENCES consents(consent_id, user_id, tenant_id) ON DELETE RESTRICT,
  FOREIGN KEY (output_media_id, tenant_id, requested_by_user_id, output_media_kind)
    REFERENCES private_media(media_id, tenant_id, owner_user_id, media_kind) ON DELETE RESTRICT,
  UNIQUE (job_id, tenant_id, requested_by_user_id),
  UNIQUE (tenant_id, requested_by_user_id, app_id, idempotency_key_hash),
  CHECK(attempt_count <= max_attempts),
  CHECK(updated_at_ms >= created_at_ms),
  CHECK(available_at_ms >= created_at_ms),
  CHECK(submitted_at_ms IS NULL OR submitted_at_ms >= created_at_ms),
  CHECK(started_at_ms IS NULL OR started_at_ms >= created_at_ms),
  CHECK(completed_at_ms IS NULL OR completed_at_ms >= created_at_ms),
  CHECK((output_media_id IS NULL AND output_media_kind IS NULL)
     OR (output_media_id IS NOT NULL AND output_media_kind IS NOT NULL)),
  CHECK(status <> 'succeeded' OR (
    output_media_id IS NOT NULL AND completed_at_ms IS NOT NULL
    AND started_at_ms IS NOT NULL AND submitted_at_ms IS NOT NULL
    AND failure_code IS NULL
  )),
  CHECK(status NOT IN ('succeeded','failed','cancelled','expired') OR completed_at_ms IS NOT NULL),
  CHECK((status = 'failed' AND failure_code IS NOT NULL)
     OR (status <> 'failed' AND failure_code IS NULL)),
  CHECK((status IN ('cancel_requested','cancelled')
      AND cancel_requested_at_ms IS NOT NULL AND cancel_reason_code IS NOT NULL)
     OR (status NOT IN ('cancel_requested','cancelled')
      AND cancel_requested_at_ms IS NULL AND cancel_reason_code IS NULL)),
  CHECK(status NOT IN ('running','succeeded') OR (
    started_at_ms IS NOT NULL AND submitted_at_ms IS NOT NULL
  )),
  CHECK(status = 'succeeded' OR output_media_id IS NULL)
);

CREATE INDEX IF NOT EXISTS idx_media_generation_jobs_dispatch
  ON media_generation_jobs(status, available_at_ms, created_at_ms);
CREATE INDEX IF NOT EXISTS idx_media_generation_jobs_owner
  ON media_generation_jobs(tenant_id, requested_by_user_id, created_at_ms);
CREATE INDEX IF NOT EXISTS idx_media_generation_jobs_provider_task
  ON media_generation_jobs(provider_id, provider_task_ref);

-- Outbox events contain only opaque job IDs and control metadata, never prompts,
-- lyrics, provider secrets, signed URLs or generated media bytes.
CREATE TABLE IF NOT EXISTS media_generation_outbox (
  event_id TEXT PRIMARY KEY NOT NULL,
  job_id TEXT NOT NULL,
  tenant_id TEXT NOT NULL,
  requested_by_user_id TEXT NOT NULL,
  event_type TEXT NOT NULL CHECK(event_type IN ('dispatch','cancel')),
  sequence_no INTEGER NOT NULL DEFAULT 1 CHECK(sequence_no >= 1),
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK(status IN ('pending','leased','delivered','dead_lettered','superseded')),
  delivery_attempts INTEGER NOT NULL DEFAULT 0 CHECK(delivery_attempts >= 0),
  available_at_ms INTEGER NOT NULL,
  lease_owner TEXT CHECK(lease_owner IS NULL OR length(lease_owner) BETWEEN 1 AND 120),
  lease_token_hash BLOB CHECK(lease_token_hash IS NULL OR length(lease_token_hash) = 32),
  lease_expires_at_ms INTEGER,
  last_error_code TEXT CHECK(last_error_code IN (
    'temporary_failure','consumer_unavailable','permanent_failure'
  )),
  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL,
  finalized_at_ms INTEGER,
  FOREIGN KEY (job_id, tenant_id, requested_by_user_id)
    REFERENCES media_generation_jobs(job_id, tenant_id, requested_by_user_id) ON DELETE RESTRICT,
  UNIQUE (job_id, event_type, sequence_no),
  CHECK(updated_at_ms >= created_at_ms),
  CHECK(available_at_ms >= created_at_ms),
  CHECK(
    (status = 'leased' AND lease_owner IS NOT NULL
      AND lease_token_hash IS NOT NULL AND lease_expires_at_ms IS NOT NULL
      AND finalized_at_ms IS NULL)
    OR
    (status <> 'leased' AND lease_owner IS NULL
      AND lease_token_hash IS NULL AND lease_expires_at_ms IS NULL)
  ),
  CHECK(
    (status IN ('delivered','dead_lettered','superseded') AND finalized_at_ms IS NOT NULL)
    OR
    (status IN ('pending','leased') AND finalized_at_ms IS NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_media_generation_outbox_ready
  ON media_generation_outbox(status, available_at_ms, lease_expires_at_ms, created_at_ms);
CREATE INDEX IF NOT EXISTS idx_media_generation_outbox_job
  ON media_generation_outbox(job_id, event_type, sequence_no);

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_authorized_insert
BEFORE INSERT ON media_generation_jobs
FOR EACH ROW
WHEN NOT EXISTS (
  SELECT 1
  FROM tenant_memberships AS m
  INNER JOIN tenants AS t ON t.tenant_id = m.tenant_id
  INNER JOIN provider_connections AS pc
    ON pc.connection_id = NEW.provider_connection_id
   AND pc.tenant_id = NEW.tenant_id
   AND pc.created_by_user_id = NEW.requested_by_user_id
  INNER JOIN consents AS c
    ON c.consent_id = NEW.consent_id
   AND c.user_id = NEW.requested_by_user_id
   AND c.tenant_id = NEW.tenant_id
  WHERE m.tenant_id = NEW.tenant_id
    AND m.user_id = NEW.requested_by_user_id
    AND m.membership_status = 'active'
    AND t.tenant_status = 'active'
    AND pc.connection_status = 'verified'
    AND pc.revoked_at_ms IS NULL
    AND pc.consent_id = c.consent_id
    AND pc.provider_id = NEW.provider_id
    AND pc.capability_id = NEW.capability_id
    AND c.provider_id = NEW.provider_id
    AND c.capability_id = NEW.capability_id
    AND c.purpose = 'provider-connection'
    AND c.revoked_at_ms IS NULL
    AND c.granted_at_ms <= NEW.created_at_ms
)
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_authorization_required');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_identity_immutable
BEFORE UPDATE OF job_id, tenant_id, requested_by_user_id, app_id, provider_id,
  capability_id, model_id, provider_connection_id, consent_id, request_fingerprint,
  idempotency_key_hash, request_payload_algorithm, request_payload_ciphertext,
  request_payload_wrapped_key, request_payload_nonce, request_payload_key_version,
  max_attempts, created_at_ms ON media_generation_jobs
FOR EACH ROW
WHEN NEW.job_id IS NOT OLD.job_id
  OR NEW.tenant_id IS NOT OLD.tenant_id
  OR NEW.requested_by_user_id IS NOT OLD.requested_by_user_id
  OR NEW.app_id IS NOT OLD.app_id
  OR NEW.provider_id IS NOT OLD.provider_id
  OR NEW.capability_id IS NOT OLD.capability_id
  OR NEW.model_id IS NOT OLD.model_id
  OR NEW.provider_connection_id IS NOT OLD.provider_connection_id
  OR NEW.consent_id IS NOT OLD.consent_id
  OR NEW.request_fingerprint IS NOT OLD.request_fingerprint
  OR NEW.idempotency_key_hash IS NOT OLD.idempotency_key_hash
  OR NEW.request_payload_algorithm IS NOT OLD.request_payload_algorithm
  OR NEW.request_payload_ciphertext IS NOT OLD.request_payload_ciphertext
  OR NEW.request_payload_wrapped_key IS NOT OLD.request_payload_wrapped_key
  OR NEW.request_payload_nonce IS NOT OLD.request_payload_nonce
  OR NEW.request_payload_key_version IS NOT OLD.request_payload_key_version
  OR NEW.max_attempts IS NOT OLD.max_attempts
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_identity_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_status_transition
BEFORE UPDATE OF status ON media_generation_jobs
FOR EACH ROW
WHEN NEW.status <> OLD.status
 AND NOT (
   (OLD.status = 'queued' AND NEW.status IN ('dispatching','cancel_requested','failed','expired'))
   OR (OLD.status = 'dispatching' AND NEW.status IN ('running','queued','cancel_requested','failed','expired'))
   OR (OLD.status = 'running' AND NEW.status IN ('queued','cancel_requested','succeeded','failed','expired'))
   OR (OLD.status = 'cancel_requested' AND NEW.status IN ('cancelled','failed','expired'))
 )
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_status_transition_invalid');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_authorized_progress
BEFORE UPDATE OF status ON media_generation_jobs
FOR EACH ROW
WHEN NEW.status IN ('dispatching','running','succeeded')
 AND NOT EXISTS (
  SELECT 1
  FROM tenant_memberships AS m
  INNER JOIN tenants AS t ON t.tenant_id = m.tenant_id
  INNER JOIN provider_connections AS pc
    ON pc.connection_id = NEW.provider_connection_id
   AND pc.tenant_id = NEW.tenant_id
   AND pc.created_by_user_id = NEW.requested_by_user_id
  INNER JOIN consents AS c
    ON c.consent_id = NEW.consent_id
   AND c.user_id = NEW.requested_by_user_id
   AND c.tenant_id = NEW.tenant_id
  WHERE m.tenant_id = NEW.tenant_id
    AND m.user_id = NEW.requested_by_user_id
    AND m.membership_status = 'active'
    AND t.tenant_status = 'active'
    AND pc.connection_status = 'verified'
    AND pc.revoked_at_ms IS NULL
    AND pc.provider_id = NEW.provider_id
    AND pc.capability_id = NEW.capability_id
    AND pc.consent_id = c.consent_id
    AND c.provider_id = NEW.provider_id
    AND c.capability_id = NEW.capability_id
    AND c.revoked_at_ms IS NULL
 )
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_authorization_revoked');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_terminal_immutable
BEFORE UPDATE ON media_generation_jobs
FOR EACH ROW
WHEN OLD.status IN ('succeeded','failed','cancelled','expired')
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_terminal_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_no_delete
BEFORE DELETE ON media_generation_jobs
FOR EACH ROW
BEGIN
  SELECT RAISE(ABORT, 'media_generation_jobs_are_retained');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_outbox_status_transition
BEFORE UPDATE OF status ON media_generation_outbox
FOR EACH ROW
WHEN NEW.status <> OLD.status
 AND NOT (
   (OLD.status = 'pending' AND NEW.status IN ('leased','dead_lettered','superseded'))
   OR (OLD.status = 'leased' AND NEW.status IN ('pending','delivered','dead_lettered','superseded'))
 )
BEGIN
  SELECT RAISE(ABORT, 'media_generation_outbox_status_transition_invalid');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_outbox_identity_immutable
BEFORE UPDATE OF event_id, job_id, tenant_id, requested_by_user_id,
  event_type, sequence_no, created_at_ms ON media_generation_outbox
FOR EACH ROW
WHEN NEW.event_id IS NOT OLD.event_id
  OR NEW.job_id IS NOT OLD.job_id
  OR NEW.tenant_id IS NOT OLD.tenant_id
  OR NEW.requested_by_user_id IS NOT OLD.requested_by_user_id
  OR NEW.event_type IS NOT OLD.event_type
  OR NEW.sequence_no IS NOT OLD.sequence_no
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
BEGIN
  SELECT RAISE(ABORT, 'media_generation_outbox_identity_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_outbox_no_delete
BEFORE DELETE ON media_generation_outbox
FOR EACH ROW
BEGIN
  SELECT RAISE(ABORT, 'media_generation_outbox_is_retained');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_enqueue
AFTER INSERT ON media_generation_jobs
FOR EACH ROW
BEGIN
  INSERT INTO media_generation_outbox(
    event_id, job_id, tenant_id, requested_by_user_id,
    event_type, sequence_no, status, available_at_ms,
    created_at_ms, updated_at_ms
  ) VALUES (
    lower(hex(randomblob(16))), NEW.job_id, NEW.tenant_id, NEW.requested_by_user_id,
    'dispatch', 1, 'pending', NEW.available_at_ms,
    NEW.created_at_ms, NEW.created_at_ms
  );
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_retry_enqueue
AFTER UPDATE OF status ON media_generation_jobs
FOR EACH ROW
WHEN NEW.status = 'queued' AND OLD.status IN ('dispatching','running')
BEGIN
  INSERT INTO media_generation_outbox(
    event_id, job_id, tenant_id, requested_by_user_id,
    event_type, sequence_no, status, available_at_ms,
    created_at_ms, updated_at_ms
  )
  SELECT lower(hex(randomblob(16))), NEW.job_id, NEW.tenant_id, NEW.requested_by_user_id,
    'dispatch', COALESCE(MAX(sequence_no), 0) + 1, 'pending', MAX(NEW.available_at_ms, NEW.updated_at_ms),
    NEW.updated_at_ms, NEW.updated_at_ms
  FROM media_generation_outbox
  WHERE job_id = NEW.job_id AND event_type = 'dispatch';
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_cancel_enqueue
AFTER UPDATE OF status ON media_generation_jobs
FOR EACH ROW
WHEN NEW.status = 'cancel_requested' AND OLD.status <> 'cancel_requested'
BEGIN
  UPDATE media_generation_outbox
    SET status = 'superseded',
        finalized_at_ms = NEW.updated_at_ms,
        updated_at_ms = NEW.updated_at_ms
    WHERE job_id = NEW.job_id
      AND event_type = 'dispatch'
      AND status = 'pending';
  INSERT INTO media_generation_outbox(
    event_id, job_id, tenant_id, requested_by_user_id,
    event_type, sequence_no, status, available_at_ms,
    created_at_ms, updated_at_ms
  ) VALUES (
    lower(hex(randomblob(16))), NEW.job_id, NEW.tenant_id, NEW.requested_by_user_id,
    'cancel', 1, 'pending', NEW.updated_at_ms,
    NEW.updated_at_ms, NEW.updated_at_ms
  );
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_consent_revoked
AFTER UPDATE OF revoked_at_ms ON consents
FOR EACH ROW
WHEN OLD.revoked_at_ms IS NULL AND NEW.revoked_at_ms IS NOT NULL
BEGIN
  UPDATE media_generation_jobs
    SET status = 'cancel_requested',
        cancel_requested_at_ms = NEW.revoked_at_ms,
        cancel_reason_code = 'consent_revoked',
        updated_at_ms = MAX(updated_at_ms, NEW.revoked_at_ms)
    WHERE consent_id = NEW.consent_id
      AND status IN ('queued','dispatching','running');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_provider_revoked
AFTER UPDATE OF connection_status ON provider_connections
FOR EACH ROW
WHEN OLD.connection_status <> 'revoked' AND NEW.connection_status = 'revoked'
BEGIN
  UPDATE media_generation_jobs
    SET status = 'cancel_requested',
        cancel_requested_at_ms = COALESCE(NEW.revoked_at_ms, NEW.last_tested_at_ms, updated_at_ms),
        cancel_reason_code = CASE
          WHEN EXISTS (
            SELECT 1 FROM consents AS c
            WHERE c.consent_id = NEW.consent_id AND c.revoked_at_ms IS NOT NULL
          ) THEN 'consent_revoked'
          ELSE 'provider_connection_revoked'
        END,
        updated_at_ms = MAX(updated_at_ms, COALESCE(NEW.revoked_at_ms, NEW.last_tested_at_ms, updated_at_ms))
    WHERE provider_connection_id = NEW.connection_id
      AND status IN ('queued','dispatching','running');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_membership_revoked
AFTER UPDATE OF membership_status ON tenant_memberships
FOR EACH ROW
WHEN OLD.membership_status = 'active' AND NEW.membership_status <> 'active'
BEGIN
  UPDATE media_generation_jobs
    SET status = 'cancel_requested',
        cancel_requested_at_ms = COALESCE(cancel_requested_at_ms, NEW.updated_at_ms),
        cancel_reason_code = COALESCE(cancel_reason_code, 'membership_revoked'),
        updated_at_ms = MAX(updated_at_ms, NEW.updated_at_ms)
    WHERE tenant_id = NEW.tenant_id
      AND requested_by_user_id = NEW.user_id
      AND status IN ('queued','dispatching','running');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_account_suspended
AFTER UPDATE OF account_status ON users
FOR EACH ROW
WHEN OLD.account_status = 'active' AND NEW.account_status <> 'active'
BEGIN
  UPDATE media_generation_jobs
    SET status = 'cancel_requested',
        cancel_requested_at_ms = COALESCE(cancel_requested_at_ms, NEW.updated_at_ms),
        cancel_reason_code = COALESCE(cancel_reason_code, 'account_suspended'),
        updated_at_ms = MAX(updated_at_ms, NEW.updated_at_ms)
    WHERE requested_by_user_id = NEW.user_id
      AND status IN ('queued','dispatching','running');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_tenant_suspended
AFTER UPDATE OF tenant_status ON tenants
FOR EACH ROW
WHEN OLD.tenant_status = 'active' AND NEW.tenant_status <> 'active'
BEGIN
  UPDATE media_generation_jobs
    SET status = 'cancel_requested',
        cancel_requested_at_ms = COALESCE(cancel_requested_at_ms, NEW.updated_at_ms),
        cancel_reason_code = COALESCE(cancel_reason_code, 'tenant_suspended'),
        updated_at_ms = MAX(updated_at_ms, NEW.updated_at_ms)
    WHERE tenant_id = NEW.tenant_id
      AND status IN ('queued','dispatching','running');
END;
