-- HalDo Identity & Session metadata, migration 0001.
-- This schema is not applied until a D1 database and binding are explicitly configured.
-- Timestamps are UTC Unix milliseconds. Never store raw session cookies, CSRF values,
-- raw WebAuthn challenges, private keys, provider API keys, health records or sensor data.

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(id) BETWEEN 16 AND 64),
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) BETWEEN 1 AND 100),
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('owner', 'user')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'active', 'suspended', 'disabled')),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  disabled_at INTEGER,
  CHECK (updated_at >= created_at),
  CHECK (disabled_at IS NULL OR disabled_at >= created_at)
);

CREATE TABLE IF NOT EXISTS webauthn_credentials (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(id) BETWEEN 16 AND 64),
  user_id TEXT NOT NULL,
  credential_id TEXT NOT NULL UNIQUE CHECK (length(credential_id) BETWEEN 16 AND 1024),
  public_key BLOB NOT NULL CHECK (length(public_key) > 0),
  sign_count INTEGER NOT NULL DEFAULT 0 CHECK (sign_count >= 0),
  transports_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(transports_json)),
  device_type TEXT NOT NULL DEFAULT 'unknown' CHECK (device_type IN ('singleDevice', 'multiDevice', 'unknown')),
  backed_up INTEGER NOT NULL DEFAULT 0 CHECK (backed_up IN (0, 1)),
  created_at INTEGER NOT NULL,
  last_used_at INTEGER,
  revoked_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CHECK (last_used_at IS NULL OR last_used_at >= created_at),
  CHECK (revoked_at IS NULL OR revoked_at >= created_at)
);

CREATE INDEX IF NOT EXISTS idx_webauthn_credentials_user_active
  ON webauthn_credentials(user_id, revoked_at, created_at);

CREATE TABLE IF NOT EXISTS webauthn_challenges (
  challenge_hash TEXT PRIMARY KEY NOT NULL CHECK (length(challenge_hash) = 64),
  purpose TEXT NOT NULL CHECK (purpose IN ('registration', 'authentication')),
  user_id TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  consumed_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CHECK (expires_at > created_at),
  CHECK (consumed_at IS NULL OR (consumed_at >= created_at AND consumed_at <= expires_at))
);

CREATE INDEX IF NOT EXISTS idx_webauthn_challenges_expiry
  ON webauthn_challenges(expires_at, consumed_at);

CREATE TRIGGER IF NOT EXISTS trg_webauthn_challenge_one_time
BEFORE UPDATE OF consumed_at ON webauthn_challenges
WHEN OLD.consumed_at IS NOT NULL AND NEW.consumed_at IS NOT OLD.consumed_at
BEGIN
  SELECT RAISE(ABORT, 'webauthn challenge already consumed');
END;

CREATE TABLE IF NOT EXISTS sessions (
  session_token_hash TEXT PRIMARY KEY NOT NULL CHECK (length(session_token_hash) = 64),
  user_id TEXT NOT NULL,
  csrf_token_hash TEXT NOT NULL CHECK (length(csrf_token_hash) = 64),
  created_at INTEGER NOT NULL,
  last_seen_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  revoked_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CHECK (last_seen_at >= created_at),
  CHECK (expires_at > last_seen_at),
  CHECK (expires_at > created_at),
  CHECK (revoked_at IS NULL OR revoked_at >= created_at)
);

CREATE INDEX IF NOT EXISTS idx_sessions_user_active
  ON sessions(user_id, revoked_at, expires_at);

CREATE INDEX IF NOT EXISTS idx_sessions_expiry
  ON sessions(expires_at, revoked_at);

CREATE TABLE IF NOT EXISTS recovery_codes (
  id TEXT PRIMARY KEY NOT NULL CHECK (length(id) BETWEEN 16 AND 64),
  user_id TEXT NOT NULL,
  code_hash TEXT NOT NULL UNIQUE CHECK (length(code_hash) = 64),
  created_at INTEGER NOT NULL,
  consumed_at INTEGER,
  FOREIGN KEY (user_id) REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  CHECK (consumed_at IS NULL OR consumed_at >= created_at)
);

CREATE INDEX IF NOT EXISTS idx_recovery_codes_user_unused
  ON recovery_codes(user_id, consumed_at);

CREATE TRIGGER IF NOT EXISTS trg_recovery_code_one_time
BEFORE UPDATE OF consumed_at ON recovery_codes
WHEN OLD.consumed_at IS NOT NULL AND NEW.consumed_at IS NOT OLD.consumed_at
BEGIN
  SELECT RAISE(ABORT, 'recovery code already consumed');
END;

CREATE TABLE IF NOT EXISTS auth_rate_limits (
  subject_hash TEXT NOT NULL CHECK (length(subject_hash) = 64),
  action TEXT NOT NULL CHECK (action IN ('register', 'login', 'recovery', 'session')),
  window_started_at INTEGER NOT NULL,
  attempt_count INTEGER NOT NULL DEFAULT 0 CHECK (attempt_count >= 0),
  blocked_until INTEGER,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (subject_hash, action),
  CHECK (updated_at >= window_started_at),
  CHECK (blocked_until IS NULL OR blocked_until >= window_started_at)
);

CREATE INDEX IF NOT EXISTS idx_auth_rate_limits_blocked
  ON auth_rate_limits(blocked_until, updated_at);
