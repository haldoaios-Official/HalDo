-- HalDo multi-user identity and provider foundation.
-- All *_ms timestamps are Unix epoch milliseconds.
-- This migration is a design/schema artifact only until a D1 database is
-- explicitly provisioned and the reviewed migration is applied.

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
  created_at_ms INTEGER NOT NULL,
  UNIQUE (consent_id, user_id, tenant_id)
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
  UNIQUE (connection_id, tenant_id, created_by_user_id),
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
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT,
  UNIQUE (media_id, tenant_id, owner_user_id, media_kind)
);
CREATE INDEX IF NOT EXISTS idx_private_media_owner_active
  ON private_media(tenant_id, owner_user_id, deleted_at_ms, created_at_ms);


-- User-owned identity variants (human portrait, 2D/3D avatar, android, cyborg, etc.).
-- All media references are constrained to the same owner and tenant.
CREATE TABLE IF NOT EXISTS identity_profiles (
  identity_profile_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL,
  owner_user_id TEXT NOT NULL,
  profile_type TEXT NOT NULL CHECK(profile_type IN (
    'personal_human','avatar_2d','avatar_3d','android','cyborg','robot','hologram','golden_angel'
  )),
  display_name TEXT NOT NULL CHECK(length(display_name) BETWEEN 1 AND 120),
  source_portrait_media_id TEXT,
  source_portrait_media_kind TEXT CHECK(source_portrait_media_kind IN ('photo','avatar','image')),
  rendered_media_id TEXT,
  rendered_media_kind TEXT CHECK(rendered_media_kind IN ('photo','avatar','image')),
  profile_metadata_json TEXT NOT NULL DEFAULT '{}',
  visibility TEXT NOT NULL DEFAULT 'private' CHECK(visibility IN ('private','shared')),
  consent_id TEXT NOT NULL,
  share_consent_id TEXT,
  is_default INTEGER NOT NULL DEFAULT 0 CHECK(is_default IN (0,1)),
  profile_status TEXT NOT NULL DEFAULT 'active'
    CHECK(profile_status IN ('draft','active','disabled','revoked','deleted')),
  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL,
  revoked_at_ms INTEGER,
  FOREIGN KEY (tenant_id, owner_user_id)
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT,
  FOREIGN KEY (source_portrait_media_id, tenant_id, owner_user_id, source_portrait_media_kind)
    REFERENCES private_media(media_id, tenant_id, owner_user_id, media_kind) ON DELETE RESTRICT,
  FOREIGN KEY (rendered_media_id, tenant_id, owner_user_id, rendered_media_kind)
    REFERENCES private_media(media_id, tenant_id, owner_user_id, media_kind) ON DELETE RESTRICT,
  FOREIGN KEY (consent_id, owner_user_id, tenant_id)
    REFERENCES consents(consent_id, user_id, tenant_id) ON DELETE RESTRICT,
  FOREIGN KEY (share_consent_id, owner_user_id, tenant_id)
    REFERENCES consents(consent_id, user_id, tenant_id) ON DELETE RESTRICT,
  CHECK(
    (source_portrait_media_id IS NULL AND source_portrait_media_kind IS NULL)
    OR
    (source_portrait_media_id IS NOT NULL AND source_portrait_media_kind IN ('photo','avatar','image'))
  ),
  CHECK(
    (rendered_media_id IS NULL AND rendered_media_kind IS NULL)
    OR
    (rendered_media_id IS NOT NULL AND rendered_media_kind IN ('photo','avatar','image'))
  ),
  CHECK(profile_type <> 'personal_human' OR source_portrait_media_id IS NOT NULL),
  CHECK(
    (visibility = 'private' AND share_consent_id IS NULL)
    OR
    (visibility = 'shared' AND share_consent_id IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_identity_profiles_owner
  ON identity_profiles(tenant_id, owner_user_id, profile_status, profile_type);
CREATE UNIQUE INDEX IF NOT EXISTS idx_identity_profiles_one_default
  ON identity_profiles(tenant_id, owner_user_id)
  WHERE is_default = 1 AND revoked_at_ms IS NULL AND profile_status = 'active';

-- Personal speech/singing/dubbing profiles are separate capabilities.
-- Provider voice references are opaque IDs, never API keys or bearer tokens.
CREATE TABLE IF NOT EXISTS voice_profiles (
  voice_profile_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL,
  owner_user_id TEXT NOT NULL,
  display_name TEXT NOT NULL CHECK(length(display_name) BETWEEN 1 AND 120),
  voice_mode TEXT NOT NULL CHECK(voice_mode IN ('speech','singing','dubbing','live_assistant')),
  source_audio_media_id TEXT NOT NULL,
  source_audio_media_kind TEXT NOT NULL DEFAULT 'audio_sample'
    CHECK(source_audio_media_kind = 'audio_sample'),
  provider_connection_id TEXT,
  provider_voice_ref TEXT CHECK(provider_voice_ref IS NULL OR length(provider_voice_ref) BETWEEN 1 AND 160),
  provider_model_id TEXT CHECK(provider_model_id IS NULL OR length(provider_model_id) BETWEEN 1 AND 120),
  locale_codes_json TEXT NOT NULL DEFAULT '[]',
  verification_status TEXT NOT NULL DEFAULT 'unverified'
    CHECK(verification_status IN ('unverified','pending','verified','rejected','revoked')),
  verification_method TEXT
    CHECK(verification_method IS NULL OR verification_method IN ('challenge_phrase','provider_verified','manual_review')),
  verification_evidence_media_id TEXT,
  verification_evidence_media_kind TEXT
    CHECK(verification_evidence_media_kind IS NULL OR verification_evidence_media_kind = 'audio_sample'),
  verified_at_ms INTEGER,
  profile_status TEXT NOT NULL DEFAULT 'draft'
    CHECK(profile_status IN ('draft','active','disabled','revoked','deleted')),
  visibility TEXT NOT NULL DEFAULT 'private' CHECK(visibility IN ('private','shared')),
  consent_id TEXT NOT NULL,
  share_consent_id TEXT,
  is_default INTEGER NOT NULL DEFAULT 0 CHECK(is_default IN (0,1)),
  created_at_ms INTEGER NOT NULL,
  updated_at_ms INTEGER NOT NULL,
  revoked_at_ms INTEGER,
  FOREIGN KEY (tenant_id, owner_user_id)
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT,
  FOREIGN KEY (source_audio_media_id, tenant_id, owner_user_id, source_audio_media_kind)
    REFERENCES private_media(media_id, tenant_id, owner_user_id, media_kind) ON DELETE RESTRICT,
  FOREIGN KEY (verification_evidence_media_id, tenant_id, owner_user_id, verification_evidence_media_kind)
    REFERENCES private_media(media_id, tenant_id, owner_user_id, media_kind) ON DELETE RESTRICT,
  FOREIGN KEY (provider_connection_id, tenant_id, owner_user_id)
    REFERENCES provider_connections(connection_id, tenant_id, created_by_user_id) ON DELETE RESTRICT,
  FOREIGN KEY (consent_id, owner_user_id, tenant_id)
    REFERENCES consents(consent_id, user_id, tenant_id) ON DELETE RESTRICT,
  FOREIGN KEY (share_consent_id, owner_user_id, tenant_id)
    REFERENCES consents(consent_id, user_id, tenant_id) ON DELETE RESTRICT,
  CHECK(
    (verification_evidence_media_id IS NULL AND verification_evidence_media_kind IS NULL)
    OR
    (verification_evidence_media_id IS NOT NULL AND verification_evidence_media_kind = 'audio_sample')
  ),
  CHECK(
    (verification_status = 'verified' AND verification_method IS NOT NULL AND verified_at_ms IS NOT NULL)
    OR
    (verification_status <> 'verified' AND verified_at_ms IS NULL)
  ),
  CHECK(
    (visibility = 'private' AND share_consent_id IS NULL)
    OR
    (visibility = 'shared' AND share_consent_id IS NOT NULL)
  )
);
CREATE INDEX IF NOT EXISTS idx_voice_profiles_owner
  ON voice_profiles(tenant_id, owner_user_id, voice_mode, profile_status);
CREATE UNIQUE INDEX IF NOT EXISTS idx_voice_profiles_one_default_per_mode
  ON voice_profiles(tenant_id, owner_user_id, voice_mode)
  WHERE is_default = 1 AND revoked_at_ms IS NULL AND profile_status = 'active';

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
