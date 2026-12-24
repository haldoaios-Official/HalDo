-- Make the wrapped media request data key self-describing and decryptable.
-- AES-256-GCM protects request bytes; AES-256-KW wraps the 256-bit DEK.
-- Old rows remain unreadable unless their wrapped key matches this exact contract.
ALTER TABLE media_generation_jobs
  ADD COLUMN request_payload_wrapping_algorithm TEXT NOT NULL DEFAULT 'AES-KW'
  CHECK(request_payload_wrapping_algorithm = 'AES-KW');

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_wrapped_key_contract
BEFORE INSERT ON media_generation_jobs
FOR EACH ROW
WHEN NEW.request_payload_wrapping_algorithm <> 'AES-KW'
  OR length(NEW.request_payload_wrapped_key) <> 40
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_wrapped_key_must_be_aes_kw_256');
END;

CREATE TRIGGER IF NOT EXISTS trg_media_generation_job_wrapped_key_immutable
BEFORE UPDATE OF request_payload_wrapping_algorithm, request_payload_wrapped_key
ON media_generation_jobs
FOR EACH ROW
WHEN NEW.request_payload_wrapping_algorithm IS NOT OLD.request_payload_wrapping_algorithm
  OR NEW.request_payload_wrapped_key IS NOT OLD.request_payload_wrapped_key
BEGIN
  SELECT RAISE(ABORT, 'media_generation_job_wrapped_key_is_immutable');
END;
