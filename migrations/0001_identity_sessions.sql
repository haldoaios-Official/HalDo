-- HalDo multi-user identity and provider foundation.
-- All *_ms timestamps are Unix epoch milliseconds.
-- This migration is a design/schema artifact only until a D1 database is
-- explicitly provisioned and the reviewed migration is applied.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  user_id TEXT PRIMARY KEY NOT NULL,
  email_normalized TEXT NOT NULL UNIQUE COLLATE NOCASE
    CHECK(length(email_normalized) BETWEEN 3 AND 254),
  email_display TEXT,
  display_name TEXT NOT NULL DEFAULT ''
    CHECK(length(display_name) <= 120),
  account_status TEXT NOT NULL DEFAULT 'pending'
    CHECK(account_status IN ('pending','active','suspended','deletion_pending','deleted')),
  email_verified_at_ms INTEGER,
  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS user_credentials (
  user_id TEXT PRIMARY KEY NOT NULL
    REFERENCES users(user_id) ON DELETE RESTRICT,
  password_hash TEXT NOT NULL
    CHECK(length(password_hash) BETWEEN 20 AND 1024),
  password_hash_scheme TEXT NOT NULL
    CHECK(password_hash_scheme IN ('argon2id','pbkdf2-sha256')),
  password_hash_version INTEGER NOT NULL DEFAULT 1
    CHECK(password_hash_version >= 1),
  password_changed_at_ms INTEGER NOT NULL,
  created_at_ms INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS passkeys (
  passkey_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  credential_id BLOB NOT NULL UNIQUE,
  public_key BLOB NOT NULL,
  sign_count INTEGER NOT NULL DEFAULT 0 CHECK(sign_count >= 0),
  transports_json TEXT NOT NULL DEFAULT '[]',
  label TEXT NOT NULL DEFAULT '' CHECK(length(label) <= 120),
  created_at_ms INTEGER NOT NULL,
  last_used_at_ms INTEGER,
  revoked_at_ms INTEGER
);
CREATE INDEX IF NOT EXISTS idx_passkeys_user_active
  ON passkeys(user_id, revoked_at_ms);

CREATE TABLE IF NOT EXISTS auth_challenges (
  challenge_id TEXT PRIMARY KEY NOT NULL,
  challenge_hash BLOB NOT NULL UNIQUE CHECK(length(challenge_hash) = 32),
  user_id TEXT REFERENCES users(user_id) ON DELETE RESTRICT,
  purpose TEXT NOT NULL
    CHECK(purpose IN ('email_verification','password_reset','passkey_registration','passkey_authentication','mfa_enrollment','mfa_recovery')),
  destination_hash BLOB,
  expires_at_ms INTEGER NOT NULL,
  consumed_at_ms INTEGER,
  created_at_ms INTEGER NOT NULL,
  CHECK(expires_at_ms > created_at_ms)
);
CREATE INDEX IF NOT EXISTS idx_auth_challenges_user_purpose
  ON auth_challenges(user_id, purpose, expires_at_ms);

CREATE TABLE IF NOT EXISTS tenants (
  tenant_id TEXT PRIMARY KEY NOT NULL,
  tenant_type TEXT NOT NULL CHECK(tenant_type IN ('personal','organization')),
  display_name TEXT NOT NULL CHECK(length(display_name) BETWEEN 1 AND 160),
  owner_user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  tenant_status TEXT NOT NULL DEFAULT 'active'
    CHECK(tenant_status IN ('active','suspended','deletion_pending','deleted')),
  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tenants_owner_status
  ON tenants(owner_user_id, tenant_status);

CREATE TABLE IF NOT EXISTS tenant_memberships (
  tenant_id TEXT NOT NULL REFERENCES tenants(tenant_id) ON DELETE RESTRICT,
  user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  member_role TEXT NOT NULL CHECK(member_role IN ('owner','admin','member','viewer')),
  membership_status TEXT NOT NULL DEFAULT 'active'
    CHECK(membership_status IN ('invited','active','suspended','revoked')),
  invited_by_user_id TEXT REFERENCES users(user_id) ON DELETE RESTRICT,
  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL,
  PRIMARY KEY (tenant_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_memberships_user_status
  ON tenant_memberships(user_id, membership_status, tenant_id);

CREATE TABLE IF NOT EXISTS sessions (
  session_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  session_token_hash BLOB NOT NULL UNIQUE CHECK(length(session_token_hash) = 32),
  csrf_token_hash BLOB NOT NULL CHECK(length(csrf_token_hash) = 32),
  created_at_ms INTEGER NOT NULL,
  expires_at_ms INTEGER NOT NULL,
  last_seen_at_ms INTEGER NOT NULL,
  revoked_at_ms INTEGER,
  device_label TEXT NOT NULL DEFAULT '' CHECK(length(device_label) <= 120),
  user_agent_hash BLOB,
  CHECK(expires_at_ms > created_at_ms)
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_active
  ON sessions(user_id, revoked_at_ms, expires_at_ms);

CREATE TABLE IF NOT EXISTS consents (
  consent_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  tenant_id TEXT REFERENCES tenants(tenant_id) ON DELETE RESTRICT,
  provider_id TEXT,
  capability_id TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK(length(purpose) BETWEEN 1 AND 160),
  data_categories_json TEXT NOT NULL,
  policy_version TEXT NOT NULL,
  granted_at_ms INTEGER NOT NULL,
  revoked_at_ms INTEGER,
  created_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_consents_user_provider
  ON consents(user_id, provider_id, capability_id, revoked_at_ms);

CREATE TABLE IF NOT EXISTS provider_connections (
  connection_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL,
  created_by_user_id TEXT NOT NULL,
  provider_id TEXT NOT NULL CHECK(length(provider_id) BETWEEN 1 AND 80),
  capability_id TEXT NOT NULL CHECK(length(capability_id) BETWEEN 1 AND 80),
  credential_kind TEXT NOT NULL CHECK(credential_kind IN ('byok','operator_secret')),
  connection_status TEXT NOT NULL DEFAULT 'pending'
    CHECK(connection_status IN ('pending','verified','failed','revoked','disabled')),
  secret_algorithm TEXT,
  encrypted_secret BLOB,
  wrapped_data_key BLOB,
  nonce BLOB,
  key_version TEXT,
  operator_secret_ref TEXT,
  scopes_json TEXT NOT NULL DEFAULT '[]',
  allowed_models_json TEXT NOT NULL DEFAULT '[]',
  created_at_ms INTEGER NOT NULL,
  last_tested_at_ms INTEGER,
  rotated_at_ms INTEGER,
  revoked_at_ms INTEGER,
  FOREIGN KEY (tenant_id, created_by_user_id)
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT,
  CHECK(
    (credential_kind = 'byok'
      AND secret_algorithm = 'AES-256-GCM'
      AND encrypted_secret IS NOT NULL
      AND length(encrypted_secret) > 16
      AND wrapped_data_key IS NOT NULL
      AND length(wrapped_data_key) > 0
      AND nonce IS NOT NULL
      AND length(nonce) = 12
      AND key_version IS NOT NULL
      AND length(key_version) > 0
      AND operator_secret_ref IS NULL)
    OR
    (credential_kind = 'operator_secret'
      AND encrypted_secret IS NULL
      AND wrapped_data_key IS NULL
      AND nonce IS NULL
      AND key_version IS NULL
      AND operator_secret_ref IS NOT NULL
      AND length(operator_secret_ref) BETWEEN 1 AND 120)
  )
);
CREATE INDEX IF NOT EXISTS idx_provider_connections_owner
  ON provider_connections(tenant_id, created_by_user_id, provider_id, capability_id, connection_status);

CREATE TABLE IF NOT EXISTS api_tokens (
  api_token_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL,
  created_by_user_id TEXT NOT NULL,
  token_hash BLOB NOT NULL UNIQUE CHECK(length(token_hash) = 32),
  token_prefix TEXT NOT NULL CHECK(length(token_prefix) BETWEEN 4 AND 20),
  label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 120),
  scopes_json TEXT NOT NULL,
  app_allowlist_json TEXT NOT NULL DEFAULT '[]',
  created_at_ms INTEGER NOT NULL,
  expires_at_ms INTEGER NOT NULL,
  last_used_at_ms INTEGER,
  revoked_at_ms INTEGER,
  FOREIGN KEY (tenant_id, created_by_user_id)
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT,
  CHECK(expires_at_ms > created_at_ms)
);
CREATE INDEX IF NOT EXISTS idx_api_tokens_owner_active
  ON api_tokens(tenant_id, created_by_user_id, revoked_at_ms, expires_at_ms);

CREATE TABLE IF NOT EXISTS private_media (
  media_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL,
  owner_user_id TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  media_kind TEXT NOT NULL CHECK(media_kind IN ('photo','avatar','audio_sample','voice_profile','video','image','document')),
  mime_type TEXT NOT NULL CHECK(length(mime_type) BETWEEN 3 AND 120),
  byte_size INTEGER NOT NULL CHECK(byte_size > 0),
  sha256_hex TEXT NOT NULL CHECK(length(sha256_hex) = 64),
  encryption_version TEXT NOT NULL,
  created_at_ms INTEGER NOT NULL,
  deleted_at_ms INTEGER,
  FOREIGN KEY (tenant_id, owner_user_id)
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_private_media_owner_active
  ON private_media(tenant_id, owner_user_id, deleted_at_ms, created_at_ms);

CREATE TABLE IF NOT EXISTS usage_ledger (
  usage_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  app_id TEXT NOT NULL,
  provider_id TEXT NOT NULL,
  capability_id TEXT NOT NULL,
  model_id TEXT,
  idempotency_key TEXT NOT NULL,
  input_units INTEGER NOT NULL DEFAULT 0 CHECK(input_units >= 0),
  output_units INTEGER NOT NULL DEFAULT 0 CHECK(output_units >= 0),
  estimated_cost_micros INTEGER NOT NULL DEFAULT 0 CHECK(estimated_cost_micros >= 0),
  final_cost_micros INTEGER CHECK(final_cost_micros IS NULL OR final_cost_micros >= 0),
  currency_code TEXT NOT NULL DEFAULT 'USD' CHECK(length(currency_code) = 3),
  usage_status TEXT NOT NULL CHECK(usage_status IN ('pending','succeeded','failed','cancelled','refunded')),
  created_at_ms INTEGER NOT NULL,
  FOREIGN KEY (tenant_id, user_id)
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT,
  UNIQUE (tenant_id, idempotency_key)
);
CREATE INDEX IF NOT EXISTS idx_usage_ledger_tenant_created
  ON usage_ledger(tenant_id, created_at_ms);

CREATE TABLE IF NOT EXISTS audit_events (
  audit_event_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT REFERENCES tenants(tenant_id) ON DELETE RESTRICT,
  actor_user_id TEXT REFERENCES users(user_id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK(length(event_type) BETWEEN 1 AND 120),
  resource_type TEXT,
  resource_id TEXT,
  outcome TEXT NOT NULL CHECK(outcome IN ('allowed','denied','succeeded','failed')),
  request_id TEXT,
  redacted_metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at_ms INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_events_tenant_created
  ON audit_events(tenant_id, created_at_ms);
