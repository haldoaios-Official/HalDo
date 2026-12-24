-- Distinguish an unstarted submit from an ambiguous provider acceptance.
-- Once the submit boundary is crossed, a missing provider task reference cannot
-- be treated as proof that no remote task exists.
ALTER TABLE media_generation_jobs
  ADD COLUMN provider_submission_started_at_ms INTEGER
    CHECK(provider_submission_started_at_ms IS NULL
      OR provider_submission_started_at_ms >= created_at_ms);

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_submission_start_immutable
BEFORE UPDATE OF provider_submission_started_at_ms ON media_generation_jobs
FOR EACH ROW
WHEN OLD.provider_submission_started_at_ms IS NOT NULL
 AND NEW.provider_submission_started_at_ms IS NOT OLD.provider_submission_started_at_ms
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_submission_start_is_immutable');
END;
-- Disabling a verified provider connection also requests cancellation for its
-- active jobs. A disabled connection is not a valid generation credential.
CREATE TRIGGER IF NOT EXISTS trg_media_generation_provider_disabled
AFTER UPDATE OF connection_status ON provider_connections
FOR EACH ROW
WHEN OLD.connection_status = 'verified' AND NEW.connection_status = 'disabled'
BEGIN
  UPDATE media_generation_jobs
    SET status = 'cancel_requested',
        cancel_requested_at_ms = COALESCE(cancel_requested_at_ms, NEW.last_tested_at_ms, updated_at_ms),
        cancel_reason_code = COALESCE(cancel_reason_code, 'provider_connection_revoked'),
        updated_at_ms = MAX(updated_at_ms, COALESCE(NEW.last_tested_at_ms, updated_at_ms))
    WHERE provider_connection_id = NEW.connection_id
      AND status IN ('queued','dispatching','running');
END;
