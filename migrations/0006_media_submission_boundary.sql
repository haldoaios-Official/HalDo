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
