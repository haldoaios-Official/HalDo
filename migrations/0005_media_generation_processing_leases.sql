-- Durable processing lease for idempotent media Queue consumers.
-- A stale 'dispatching' lease without a provider task ref is ambiguous: the
-- provider may have accepted the request before the Worker crashed. The
-- consumer must fail that job rather than submit a duplicate paid generation.
ALTER TABLE media_generation_jobs
  ADD COLUMN processing_lease_owner TEXT
    CHECK(processing_lease_owner IS NULL OR length(processing_lease_owner) BETWEEN 1 AND 120);

ALTER TABLE media_generation_jobs
  ADD COLUMN processing_lease_token_hash BLOB
    CHECK(processing_lease_token_hash IS NULL OR length(processing_lease_token_hash) = 32);

ALTER TABLE media_generation_jobs
  ADD COLUMN processing_lease_expires_at_ms INTEGER
    CHECK(processing_lease_expires_at_ms IS NULL OR processing_lease_expires_at_ms > 0);

ALTER TABLE media_generation_jobs
  ADD COLUMN provider_poll_attempts INTEGER NOT NULL DEFAULT 0
    CHECK(provider_poll_attempts BETWEEN 0 AND 300);

ALTER TABLE media_generation_jobs
  ADD COLUMN last_provider_poll_at_ms INTEGER
    CHECK(last_provider_poll_at_ms IS NULL OR last_provider_poll_at_ms >= created_at_ms);

CREATE INDEX IF NOT EXISTS idx_media_generation_jobs_processing_lease
  ON media_generation_jobs(status, processing_lease_expires_at_ms, available_at_ms);

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_processing_lease_pair_insert
BEFORE INSERT ON media_generation_jobs
FOR EACH ROW
WHEN NOT (
  (NEW.processing_lease_owner IS NULL
    AND NEW.processing_lease_token_hash IS NULL
    AND NEW.processing_lease_expires_at_ms IS NULL)
  OR
  (NEW.processing_lease_owner IS NOT NULL
    AND NEW.processing_lease_token_hash IS NOT NULL
    AND NEW.processing_lease_expires_at_ms IS NOT NULL)
)
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_processing_lease_incomplete');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_processing_lease_pair_update
BEFORE UPDATE OF processing_lease_owner, processing_lease_token_hash, processing_lease_expires_at_ms
ON media_generation_jobs
FOR EACH ROW
WHEN NOT (
  (NEW.processing_lease_owner IS NULL
    AND NEW.processing_lease_token_hash IS NULL
    AND NEW.processing_lease_expires_at_ms IS NULL)
  OR
  (NEW.processing_lease_owner IS NOT NULL
    AND NEW.processing_lease_token_hash IS NOT NULL
    AND NEW.processing_lease_expires_at_ms IS NOT NULL)
)
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_processing_lease_incomplete');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_terminal_no_processing_lease
BEFORE UPDATE OF status, processing_lease_owner, processing_lease_token_hash,
  processing_lease_expires_at_ms ON media_generation_jobs
FOR EACH ROW
WHEN NEW.status IN ('succeeded','failed','cancelled','expired')
 AND (
   NEW.processing_lease_owner IS NOT NULL
   OR NEW.processing_lease_token_hash IS NOT NULL
   OR NEW.processing_lease_expires_at_ms IS NOT NULL
 )
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_terminal_cannot_hold_processing_lease');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_poll_attempts_monotonic
BEFORE UPDATE OF provider_poll_attempts ON media_generation_jobs
FOR EACH ROW
WHEN NEW.provider_poll_attempts < OLD.provider_poll_attempts
  OR NEW.provider_poll_attempts > 300
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_poll_attempts_invalid');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_last_poll_monotonic
BEFORE UPDATE OF last_provider_poll_at_ms ON media_generation_jobs
FOR EACH ROW
WHEN OLD.last_provider_poll_at_ms IS NOT NULL
  AND NEW.last_provider_poll_at_ms IS NOT NULL
  AND NEW.last_provider_poll_at_ms < OLD.last_provider_poll_at_ms
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_last_poll_cannot_decrease');
END;
