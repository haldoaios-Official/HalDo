-- Privacy-preserving, per-scope fixed-window rate limits for identity endpoints.
-- Store only keyed HMAC digests of subjects; never persist raw email addresses or IP addresses.
-- A request that exceeds its allowance is blocked until the current window ends.
CREATE TABLE IF NOT EXISTS auth_rate_limit_buckets (
  subject_hash BLOB NOT NULL CHECK(length(subject_hash) = 32),
  scope TEXT NOT NULL CHECK(scope IN (
    'registration_ip',
    'registration_email',
    'login_ip',
    'login_email',
    'verify_email_ip',
    'verify_email_token',
    'password_reset_ip',
    'password_reset_email',
    'passkey_ip'
  )),
  window_started_at_ms INTEGER NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 1 CHECK(attempt_count >= 1),
  blocked_until_ms INTEGER,
  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL,
  expires_at_ms INTEGER NOT NULL,
  PRIMARY KEY (subject_hash, scope),
  CHECK(updated_at_ms >= window_started_at_ms),
  CHECK(expires_at_ms > updated_at_ms),
  CHECK(blocked_until_ms IS NULL OR blocked_until_ms > updated_at_ms)
);

CREATE INDEX IF NOT EXISTS idx_auth_rate_limit_expiry
  ON auth_rate_limit_buckets(expires_at_ms);

-- The HMAC subject and scope identify one bucket permanently.
CREATE TRIGGER IF NOT EXISTS trg_auth_rate_limit_identity_immutable
BEFORE UPDATE OF subject_hash, scope, created_at_ms ON auth_rate_limit_buckets
FOR EACH ROW
WHEN NEW.subject_hash IS NOT OLD.subject_hash
  OR NEW.scope IS NOT OLD.scope
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
BEGIN
  SELECT RAISE(ABORT, 'auth_rate_limit_identity_is_immutable');
END;

-- Attempts may reset only when the fixed window advances; they cannot be
-- decremented inside the same window to bypass a configured limit.
CREATE TRIGGER IF NOT EXISTS trg_auth_rate_limit_attempts_monotonic
BEFORE UPDATE OF window_started_at_ms, attempt_count ON auth_rate_limit_buckets
FOR EACH ROW
WHEN NEW.window_started_at_ms < OLD.window_started_at_ms
  OR (
    NEW.window_started_at_ms = OLD.window_started_at_ms
    AND NEW.attempt_count < OLD.attempt_count
  )
BEGIN
  SELECT RAISE(ABORT, 'auth_rate_limit_attempts_cannot_decrease_inside_window');
END;
