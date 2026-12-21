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
  updated_at_ms INTEGER NOT NULL,
  CHECK(account_status <> 'active' OR email_verified_at_ms IS NOT NULL)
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
  credential_id BLOB NOT NULL UNIQUE CHECK(length(credential_id) BETWEEN 16 AND 1024),
  public_key BLOB NOT NULL CHECK(length(public_key) BETWEEN 32 AND 4096),
  sign_count INTEGER NOT NULL DEFAULT 0 CHECK(sign_count >= 0),
  transports_json TEXT NOT NULL DEFAULT '[]'
    CHECK(CASE WHEN json_valid(transports_json) THEN json_type(transports_json) = 'array' ELSE 0 END),
  label TEXT NOT NULL DEFAULT '' CHECK(length(label) <= 120),
  created_at_ms INTEGER NOT NULL,
  last_used_at_ms INTEGER,
  revoked_at_ms INTEGER
);
CREATE INDEX IF NOT EXISTS idx_passkeys_user_active
  ON passkeys(user_id, revoked_at_ms);

CREATE TRIGGER IF NOT EXISTS trg_passkey_identity_immutable
BEFORE UPDATE OF passkey_id, user_id, credential_id, public_key, created_at_ms ON passkeys
FOR EACH ROW
WHEN NEW.passkey_id IS NOT OLD.passkey_id
  OR NEW.user_id IS NOT OLD.user_id
  OR NEW.credential_id IS NOT OLD.credential_id
  OR NEW.public_key IS NOT OLD.public_key
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
BEGIN
  SELECT RAISE(ABORT, 'passkey_identity_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_passkey_sign_count_monotonic
BEFORE UPDATE OF sign_count ON passkeys
FOR EACH ROW
WHEN NEW.sign_count < OLD.sign_count
BEGIN
  SELECT RAISE(ABORT, 'passkey_sign_count_cannot_decrease');
END;

CREATE TRIGGER IF NOT EXISTS trg_passkey_revocation_irreversible
BEFORE UPDATE OF revoked_at_ms ON passkeys
FOR EACH ROW
WHEN OLD.revoked_at_ms IS NOT NULL AND NEW.revoked_at_ms IS NULL
BEGIN
  SELECT RAISE(ABORT, 'passkey_revocation_is_irreversible');
END;

CREATE TABLE IF NOT EXISTS auth_challenges (
  challenge_id TEXT PRIMARY KEY NOT NULL,
  challenge_hash BLOB NOT NULL UNIQUE CHECK(length(challenge_hash) = 32),
  user_id TEXT REFERENCES users(user_id) ON DELETE RESTRICT,
  purpose TEXT NOT NULL
    CHECK(purpose IN ('email_verification','password_reset','passkey_registration','passkey_authentication','mfa_enrollment','mfa_recovery')),
  destination_hash BLOB CHECK(destination_hash IS NULL OR length(destination_hash) = 32),
  expires_at_ms INTEGER NOT NULL,
  consumed_at_ms INTEGER,
  created_at_ms INTEGER NOT NULL,
  CHECK(expires_at_ms > created_at_ms),
  CHECK(consumed_at_ms IS NULL OR (
    consumed_at_ms >= created_at_ms AND consumed_at_ms <= expires_at_ms
  ))
);
CREATE INDEX IF NOT EXISTS idx_auth_challenges_user_purpose
  ON auth_challenges(user_id, purpose, expires_at_ms);

CREATE TRIGGER IF NOT EXISTS trg_auth_challenge_identity_immutable
BEFORE UPDATE OF challenge_id, challenge_hash, user_id, purpose, destination_hash, expires_at_ms, created_at_ms ON auth_challenges
FOR EACH ROW
WHEN NEW.challenge_id IS NOT OLD.challenge_id
  OR NEW.challenge_hash IS NOT OLD.challenge_hash
  OR NEW.user_id IS NOT OLD.user_id
  OR NEW.purpose IS NOT OLD.purpose
  OR NEW.destination_hash IS NOT OLD.destination_hash
  OR NEW.expires_at_ms IS NOT OLD.expires_at_ms
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
BEGIN
  SELECT RAISE(ABORT, 'auth_challenge_identity_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_auth_challenge_consumption_once
BEFORE UPDATE OF consumed_at_ms ON auth_challenges
FOR EACH ROW
WHEN OLD.consumed_at_ms IS NOT NULL AND NEW.consumed_at_ms IS NOT OLD.consumed_at_ms
BEGIN
  SELECT RAISE(ABORT, 'auth_challenge_cannot_be_reused');
END;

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
CREATE UNIQUE INDEX IF NOT EXISTS idx_tenant_memberships_single_owner
  ON tenant_memberships(tenant_id) WHERE member_role = 'owner';

-- A tenant can only be created by an active account. Its owner membership is
-- created atomically, so tenant ownership cannot be left without a role row.
CREATE TRIGGER IF NOT EXISTS trg_tenants_owner_must_be_active
BEFORE INSERT ON tenants
FOR EACH ROW
WHEN NOT EXISTS (
  SELECT 1 FROM users
  WHERE user_id = NEW.owner_user_id AND account_status = 'active'
)
BEGIN
  SELECT RAISE(ABORT, 'tenant_owner_must_be_active');
END;

CREATE TRIGGER IF NOT EXISTS trg_tenants_create_owner_membership
AFTER INSERT ON tenants
FOR EACH ROW
BEGIN
  INSERT INTO tenant_memberships(
    tenant_id, user_id, member_role, membership_status,
    invited_by_user_id, created_at_ms, updated_at_ms
  ) VALUES (
    NEW.tenant_id, NEW.owner_user_id, 'owner', 'active',
    NULL, NEW.created_at_ms, NEW.updated_at_ms
  );
END;

CREATE TRIGGER IF NOT EXISTS trg_tenant_owner_immutable
BEFORE UPDATE OF owner_user_id ON tenants
FOR EACH ROW
WHEN NEW.owner_user_id <> OLD.owner_user_id
BEGIN
  SELECT RAISE(ABORT, 'tenant_owner_transfer_requires_reviewed_flow');
END;

CREATE TRIGGER IF NOT EXISTS trg_membership_owner_must_match_tenant
BEFORE INSERT ON tenant_memberships
FOR EACH ROW
WHEN NEW.member_role = 'owner'
 AND NEW.user_id <> (SELECT owner_user_id FROM tenants WHERE tenant_id = NEW.tenant_id)
BEGIN
  SELECT RAISE(ABORT, 'tenant_owner_membership_mismatch');
END;

CREATE TRIGGER IF NOT EXISTS trg_owner_membership_cannot_be_demoted
BEFORE UPDATE OF tenant_id, user_id, member_role, membership_status ON tenant_memberships
FOR EACH ROW
WHEN OLD.member_role = 'owner'
 AND (
   NEW.tenant_id <> OLD.tenant_id
   OR NEW.user_id <> OLD.user_id
   OR NEW.member_role <> 'owner'
   OR NEW.membership_status <> 'active'
 )
BEGIN
  SELECT RAISE(ABORT, 'tenant_owner_membership_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_owner_membership_cannot_be_deleted
BEFORE DELETE ON tenant_memberships
FOR EACH ROW
WHEN OLD.member_role = 'owner'
BEGIN
  SELECT RAISE(ABORT, 'tenant_owner_membership_cannot_be_deleted');
END;

CREATE TRIGGER IF NOT EXISTS trg_active_membership_requires_active_account
BEFORE INSERT ON tenant_memberships
FOR EACH ROW
WHEN NEW.membership_status = 'active'
 AND NOT EXISTS (
   SELECT 1 FROM users
   WHERE user_id = NEW.user_id AND account_status = 'active'
 )
BEGIN
  SELECT RAISE(ABORT, 'active_membership_requires_active_user');
END;

CREATE TRIGGER IF NOT EXISTS trg_membership_update_requires_active_account
BEFORE UPDATE OF tenant_id, user_id, membership_status ON tenant_memberships
FOR EACH ROW
WHEN (
  NEW.membership_status = 'active'
  AND NOT EXISTS (
    SELECT 1 FROM users
    WHERE user_id = NEW.user_id AND account_status = 'active'
  )
)
OR NEW.user_id <> OLD.user_id
OR NEW.tenant_id <> OLD.tenant_id
BEGIN
  SELECT RAISE(ABORT, 'membership_identity_or_active_user_invalid');
END;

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
  user_agent_hash BLOB CHECK(user_agent_hash IS NULL OR length(user_agent_hash) = 32),
  CHECK(expires_at_ms > created_at_ms),
  CHECK(last_seen_at_ms >= created_at_ms AND last_seen_at_ms <= expires_at_ms),
  CHECK(revoked_at_ms IS NULL OR revoked_at_ms >= created_at_ms)
);
CREATE INDEX IF NOT EXISTS idx_sessions_user_active
  ON sessions(user_id, revoked_at_ms, expires_at_ms);

CREATE TRIGGER IF NOT EXISTS trg_sessions_require_active_user
BEFORE INSERT ON sessions
FOR EACH ROW
WHEN NOT EXISTS (
  SELECT 1 FROM users
  WHERE user_id = NEW.user_id AND account_status = 'active'
)
BEGIN
  SELECT RAISE(ABORT, 'session_requires_active_user');
END;

CREATE TRIGGER IF NOT EXISTS trg_account_suspension_revokes_sessions
AFTER UPDATE OF account_status ON users
FOR EACH ROW
WHEN NEW.account_status <> 'active' AND OLD.account_status = 'active'
BEGIN
  UPDATE sessions
  SET revoked_at_ms = COALESCE(revoked_at_ms, NEW.updated_at_ms)
  WHERE user_id = NEW.user_id AND revoked_at_ms IS NULL;
END;

CREATE TRIGGER IF NOT EXISTS trg_session_identity_immutable
BEFORE UPDATE OF session_id, user_id, session_token_hash, csrf_token_hash, created_at_ms, expires_at_ms ON sessions
FOR EACH ROW
WHEN NEW.session_id IS NOT OLD.session_id
  OR NEW.user_id IS NOT OLD.user_id
  OR NEW.session_token_hash IS NOT OLD.session_token_hash
  OR NEW.csrf_token_hash IS NOT OLD.csrf_token_hash
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
  OR NEW.expires_at_ms IS NOT OLD.expires_at_ms
BEGIN
  SELECT RAISE(ABORT, 'session_identity_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_session_revocation_irreversible
BEFORE UPDATE OF revoked_at_ms ON sessions
FOR EACH ROW
WHEN OLD.revoked_at_ms IS NOT NULL AND NEW.revoked_at_ms IS NULL
BEGIN
  SELECT RAISE(ABORT, 'session_revocation_is_irreversible');
END;

CREATE TABLE IF NOT EXISTS consents (
  consent_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT,
  tenant_id TEXT REFERENCES tenants(tenant_id) ON DELETE RESTRICT,
  provider_id TEXT,
  capability_id TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK(length(purpose) BETWEEN 1 AND 160),
  data_categories_json TEXT NOT NULL
    CHECK(CASE WHEN json_valid(data_categories_json) THEN json_type(data_categories_json) = 'array' ELSE 0 END),
  policy_version TEXT NOT NULL,
  granted_at_ms INTEGER NOT NULL,
  revoked_at_ms INTEGER,
  created_at_ms INTEGER NOT NULL,
  UNIQUE (consent_id, user_id, tenant_id),
  FOREIGN KEY (tenant_id, user_id)
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT,
  CHECK(revoked_at_ms IS NULL OR revoked_at_ms >= granted_at_ms)
);
CREATE INDEX IF NOT EXISTS idx_consents_user_provider
  ON consents(user_id, provider_id, capability_id, revoked_at_ms);

CREATE TRIGGER IF NOT EXISTS trg_consent_revocation_irreversible
BEFORE UPDATE OF revoked_at_ms ON consents
FOR EACH ROW
WHEN OLD.revoked_at_ms IS NOT NULL AND NEW.revoked_at_ms IS NULL
BEGIN
  SELECT RAISE(ABORT, 'consent_revocation_is_irreversible');
END;

CREATE TRIGGER IF NOT EXISTS trg_consent_scope_immutable
BEFORE UPDATE OF consent_id, user_id, tenant_id, provider_id, capability_id, purpose, data_categories_json, policy_version, granted_at_ms, created_at_ms ON consents
FOR EACH ROW
WHEN NEW.consent_id IS NOT OLD.consent_id
  OR NEW.user_id IS NOT OLD.user_id
  OR NEW.tenant_id IS NOT OLD.tenant_id
  OR NEW.provider_id IS NOT OLD.provider_id
  OR NEW.capability_id IS NOT OLD.capability_id
  OR NEW.purpose IS NOT OLD.purpose
  OR NEW.data_categories_json IS NOT OLD.data_categories_json
  OR NEW.policy_version IS NOT OLD.policy_version
  OR NEW.granted_at_ms IS NOT OLD.granted_at_ms
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
BEGIN
  SELECT RAISE(ABORT, 'consent_scope_is_immutable');
END;

CREATE TABLE IF NOT EXISTS provider_connections (
  connection_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL,
  created_by_user_id TEXT NOT NULL,
  consent_id TEXT NOT NULL,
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
  scopes_json TEXT NOT NULL DEFAULT '[]'
    CHECK(CASE WHEN json_valid(scopes_json) THEN json_type(scopes_json) = 'array' ELSE 0 END),
  allowed_models_json TEXT NOT NULL DEFAULT '[]'
    CHECK(CASE WHEN json_valid(allowed_models_json) THEN json_type(allowed_models_json) = 'array' ELSE 0 END),
  created_at_ms INTEGER NOT NULL,
  last_tested_at_ms INTEGER,
  rotated_at_ms INTEGER,
  revoked_at_ms INTEGER,
  FOREIGN KEY (tenant_id, created_by_user_id)
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT,
  FOREIGN KEY (consent_id, created_by_user_id, tenant_id)
    REFERENCES consents(consent_id, user_id, tenant_id) ON DELETE RESTRICT,
  UNIQUE (connection_id, tenant_id, created_by_user_id),
  CHECK(connection_status <> 'verified' OR last_tested_at_ms IS NOT NULL),
  CHECK(
    (connection_status = 'revoked' AND revoked_at_ms IS NOT NULL)
    OR (connection_status <> 'revoked' AND revoked_at_ms IS NULL)
  ),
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

CREATE TRIGGER IF NOT EXISTS trg_provider_connection_consent_insert
BEFORE INSERT ON provider_connections
FOR EACH ROW
WHEN NOT EXISTS (
  SELECT 1 FROM consents
  WHERE consent_id = NEW.consent_id
    AND user_id = NEW.created_by_user_id
    AND tenant_id = NEW.tenant_id
    AND provider_id = NEW.provider_id
    AND capability_id = NEW.capability_id
    AND purpose = 'provider-connection'
    AND revoked_at_ms IS NULL
    AND granted_at_ms <= NEW.created_at_ms
)
BEGIN
  SELECT RAISE(ABORT, 'provider_connection_consent_required');
END;

CREATE TRIGGER IF NOT EXISTS trg_provider_connection_consent_active
BEFORE UPDATE OF connection_status ON provider_connections
FOR EACH ROW
WHEN NEW.connection_status <> 'revoked'
  AND NOT EXISTS (
    SELECT 1 FROM consents
    WHERE consent_id = NEW.consent_id
      AND user_id = NEW.created_by_user_id
      AND tenant_id = NEW.tenant_id
      AND provider_id = NEW.provider_id
      AND capability_id = NEW.capability_id
      AND purpose = 'provider-connection'
      AND revoked_at_ms IS NULL
  )
BEGIN
  SELECT RAISE(ABORT, 'provider_connection_consent_revoked');
END;

CREATE TRIGGER IF NOT EXISTS trg_provider_revocation_irreversible
BEFORE UPDATE OF revoked_at_ms, connection_status ON provider_connections
FOR EACH ROW
WHEN (OLD.revoked_at_ms IS NOT NULL AND NEW.revoked_at_ms IS NULL)
  OR (OLD.connection_status = 'revoked' AND NEW.connection_status <> 'revoked')
BEGIN
  SELECT RAISE(ABORT, 'provider_revocation_is_irreversible');
END;

CREATE TRIGGER IF NOT EXISTS trg_provider_identity_immutable
BEFORE UPDATE OF connection_id, tenant_id, created_by_user_id, consent_id, provider_id, capability_id, credential_kind, created_at_ms ON provider_connections
FOR EACH ROW
WHEN NEW.connection_id IS NOT OLD.connection_id
  OR NEW.tenant_id IS NOT OLD.tenant_id
  OR NEW.created_by_user_id IS NOT OLD.created_by_user_id
  OR NEW.consent_id IS NOT OLD.consent_id
  OR NEW.provider_id IS NOT OLD.provider_id
  OR NEW.capability_id IS NOT OLD.capability_id
  OR NEW.credential_kind IS NOT OLD.credential_kind
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
BEGIN
  SELECT RAISE(ABORT, 'provider_connection_identity_is_immutable');
END;

CREATE TABLE IF NOT EXISTS api_tokens (
  api_token_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL,
  created_by_user_id TEXT NOT NULL,
  token_hash BLOB NOT NULL UNIQUE CHECK(length(token_hash) = 32),
  token_prefix TEXT NOT NULL CHECK(length(token_prefix) BETWEEN 4 AND 20),
  label TEXT NOT NULL CHECK(length(label) BETWEEN 1 AND 120),
  scopes_json TEXT NOT NULL
    CHECK(CASE WHEN json_valid(scopes_json) THEN json_type(scopes_json) = 'array' ELSE 0 END),
  app_allowlist_json TEXT NOT NULL DEFAULT '[]'
    CHECK(CASE WHEN json_valid(app_allowlist_json) THEN json_type(app_allowlist_json) = 'array' ELSE 0 END),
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

CREATE TRIGGER IF NOT EXISTS trg_api_token_identity_immutable
BEFORE UPDATE OF api_token_id, tenant_id, created_by_user_id, token_hash, token_prefix, label, scopes_json, app_allowlist_json, created_at_ms, expires_at_ms ON api_tokens
FOR EACH ROW
WHEN NEW.api_token_id IS NOT OLD.api_token_id
  OR NEW.tenant_id IS NOT OLD.tenant_id
  OR NEW.created_by_user_id IS NOT OLD.created_by_user_id
  OR NEW.token_hash IS NOT OLD.token_hash
  OR NEW.token_prefix IS NOT OLD.token_prefix
  OR NEW.label IS NOT OLD.label
  OR NEW.scopes_json IS NOT OLD.scopes_json
  OR NEW.app_allowlist_json IS NOT OLD.app_allowlist_json
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
  OR NEW.expires_at_ms IS NOT OLD.expires_at_ms
BEGIN
  SELECT RAISE(ABORT, 'api_token_identity_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_api_token_revocation_irreversible
BEFORE UPDATE OF revoked_at_ms ON api_tokens
FOR EACH ROW
WHEN OLD.revoked_at_ms IS NOT NULL AND NEW.revoked_at_ms IS NULL
BEGIN
  SELECT RAISE(ABORT, 'api_token_revocation_is_irreversible');
END;

CREATE TABLE IF NOT EXISTS private_media (
  media_id TEXT PRIMARY KEY NOT NULL,
  tenant_id TEXT NOT NULL,
  owner_user_id TEXT NOT NULL,
  object_key TEXT NOT NULL UNIQUE,
  media_kind TEXT NOT NULL CHECK(media_kind IN ('photo','avatar','audio_sample','voice_profile','video','image','document')),
  mime_type TEXT NOT NULL CHECK(length(mime_type) BETWEEN 3 AND 120),
  byte_size INTEGER NOT NULL CHECK(byte_size > 0),
  sha256_hex TEXT NOT NULL CHECK(
    length(sha256_hex) = 64
    AND sha256_hex NOT GLOB '*[^0-9a-f]*'
  ),
  encryption_version TEXT NOT NULL,
  created_at_ms INTEGER NOT NULL,
  deleted_at_ms INTEGER,
  FOREIGN KEY (tenant_id, owner_user_id)
    REFERENCES tenant_memberships(tenant_id, user_id) ON DELETE RESTRICT,
  UNIQUE (media_id, tenant_id, owner_user_id, media_kind)
);
CREATE INDEX IF NOT EXISTS idx_private_media_owner_active
  ON private_media(tenant_id, owner_user_id, deleted_at_ms, created_at_ms);

CREATE TRIGGER IF NOT EXISTS trg_private_media_identity_immutable
BEFORE UPDATE OF media_id, tenant_id, owner_user_id, object_key, media_kind, mime_type, byte_size, sha256_hex, encryption_version, created_at_ms ON private_media
FOR EACH ROW
WHEN NEW.media_id IS NOT OLD.media_id
  OR NEW.tenant_id IS NOT OLD.tenant_id
  OR NEW.owner_user_id IS NOT OLD.owner_user_id
  OR NEW.object_key IS NOT OLD.object_key
  OR NEW.media_kind IS NOT OLD.media_kind
  OR NEW.mime_type IS NOT OLD.mime_type
  OR NEW.byte_size IS NOT OLD.byte_size
  OR NEW.sha256_hex IS NOT OLD.sha256_hex
  OR NEW.encryption_version IS NOT OLD.encryption_version
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
BEGIN
  SELECT RAISE(ABORT, 'private_media_identity_is_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_private_media_deletion_irreversible
BEFORE UPDATE OF deleted_at_ms ON private_media
FOR EACH ROW
WHEN OLD.deleted_at_ms IS NOT NULL AND NEW.deleted_at_ms IS NULL
BEGIN
  SELECT RAISE(ABORT, 'private_media_deletion_is_irreversible');
END;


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
  profile_metadata_json TEXT NOT NULL DEFAULT '{}'
    CHECK(CASE WHEN json_valid(profile_metadata_json) THEN json_type(profile_metadata_json) = 'object' ELSE 0 END),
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

CREATE TRIGGER IF NOT EXISTS trg_identity_profile_owner_and_source_immutable
BEFORE UPDATE OF identity_profile_id, tenant_id, owner_user_id, source_portrait_media_id, source_portrait_media_kind, consent_id, created_at_ms ON identity_profiles
FOR EACH ROW
WHEN NEW.identity_profile_id IS NOT OLD.identity_profile_id
  OR NEW.tenant_id IS NOT OLD.tenant_id
  OR NEW.owner_user_id IS NOT OLD.owner_user_id
  OR NEW.source_portrait_media_id IS NOT OLD.source_portrait_media_id
  OR NEW.source_portrait_media_kind IS NOT OLD.source_portrait_media_kind
  OR NEW.consent_id IS NOT OLD.consent_id
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
BEGIN
  SELECT RAISE(ABORT, 'identity_profile_owner_and_source_are_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_identity_profile_revocation_irreversible
BEFORE UPDATE OF profile_status, revoked_at_ms ON identity_profiles
FOR EACH ROW
WHEN (OLD.profile_status = 'revoked' AND NEW.profile_status <> 'revoked')
  OR (OLD.revoked_at_ms IS NOT NULL AND NEW.revoked_at_ms IS NULL)
BEGIN
  SELECT RAISE(ABORT, 'identity_profile_revocation_is_irreversible');
END;

-- A profile must be backed by an unrevoked, purpose-specific consent belonging
-- to the same user and tenant. Sharing requires a separate sharing consent.
CREATE TRIGGER IF NOT EXISTS trg_identity_profile_consent_insert
BEFORE INSERT ON identity_profiles
FOR EACH ROW
WHEN NEW.profile_status <> 'revoked' AND (
  NOT EXISTS (
    SELECT 1 FROM consents
    WHERE consent_id = NEW.consent_id
      AND user_id = NEW.owner_user_id
      AND tenant_id = NEW.tenant_id
      AND capability_id = 'identity.visual'
      AND purpose = 'identity-profile'
      AND revoked_at_ms IS NULL
      AND granted_at_ms <= NEW.created_at_ms
  )
  OR (
    NEW.visibility = 'shared'
    AND NOT EXISTS (
      SELECT 1 FROM consents
      WHERE consent_id = NEW.share_consent_id
        AND user_id = NEW.owner_user_id
        AND tenant_id = NEW.tenant_id
        AND capability_id = 'identity.visual.share'
        AND purpose = 'identity-profile-sharing'
        AND revoked_at_ms IS NULL
        AND granted_at_ms <= NEW.created_at_ms
    )
  )
)
BEGIN
  SELECT RAISE(ABORT, 'identity_profile_consent_required');
END;

CREATE TRIGGER IF NOT EXISTS trg_identity_profile_consent_update
BEFORE UPDATE OF tenant_id, owner_user_id, consent_id, share_consent_id, visibility, profile_status ON identity_profiles
FOR EACH ROW
WHEN NEW.profile_status <> 'revoked' AND (
  NOT EXISTS (
    SELECT 1 FROM consents
    WHERE consent_id = NEW.consent_id
      AND user_id = NEW.owner_user_id
      AND tenant_id = NEW.tenant_id
      AND capability_id = 'identity.visual'
      AND purpose = 'identity-profile'
      AND revoked_at_ms IS NULL
      AND granted_at_ms <= NEW.updated_at_ms
  )
  OR (
    NEW.visibility = 'shared'
    AND NOT EXISTS (
      SELECT 1 FROM consents
      WHERE consent_id = NEW.share_consent_id
        AND user_id = NEW.owner_user_id
        AND tenant_id = NEW.tenant_id
        AND capability_id = 'identity.visual.share'
        AND purpose = 'identity-profile-sharing'
        AND revoked_at_ms IS NULL
        AND granted_at_ms <= NEW.updated_at_ms
    )
  )
)
BEGIN
  SELECT RAISE(ABORT, 'identity_profile_consent_required');
END;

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
  locale_codes_json TEXT NOT NULL DEFAULT '[]'
    CHECK(CASE WHEN json_valid(locale_codes_json) THEN json_type(locale_codes_json) = 'array' ELSE 0 END),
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
    (verification_status = 'verified'
      AND verification_method IS NOT NULL
      AND verified_at_ms IS NOT NULL
      AND (verification_method <> 'challenge_phrase' OR verification_evidence_media_id IS NOT NULL))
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

CREATE TRIGGER IF NOT EXISTS trg_voice_profile_owner_source_immutable
BEFORE UPDATE OF voice_profile_id, tenant_id, owner_user_id, voice_mode, source_audio_media_id, source_audio_media_kind, consent_id, created_at_ms ON voice_profiles
FOR EACH ROW
WHEN NEW.voice_profile_id IS NOT OLD.voice_profile_id
  OR NEW.tenant_id IS NOT OLD.tenant_id
  OR NEW.owner_user_id IS NOT OLD.owner_user_id
  OR NEW.voice_mode IS NOT OLD.voice_mode
  OR NEW.source_audio_media_id IS NOT OLD.source_audio_media_id
  OR NEW.source_audio_media_kind IS NOT OLD.source_audio_media_kind
  OR NEW.consent_id IS NOT OLD.consent_id
  OR NEW.created_at_ms IS NOT OLD.created_at_ms
BEGIN
  SELECT RAISE(ABORT, 'voice_profile_owner_and_source_are_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_voice_profile_revocation_irreversible
BEFORE UPDATE OF profile_status, revoked_at_ms ON voice_profiles
FOR EACH ROW
WHEN (OLD.profile_status = 'revoked' AND NEW.profile_status <> 'revoked')
  OR (OLD.revoked_at_ms IS NOT NULL AND NEW.revoked_at_ms IS NULL)
BEGIN
  SELECT RAISE(ABORT, 'voice_profile_revocation_is_irreversible');
END;

CREATE TRIGGER IF NOT EXISTS trg_voice_profile_consent_insert
BEFORE INSERT ON voice_profiles
FOR EACH ROW
WHEN NEW.profile_status <> 'revoked' AND (
  NOT EXISTS (
    SELECT 1 FROM consents
    WHERE consent_id = NEW.consent_id
      AND user_id = NEW.owner_user_id
      AND tenant_id = NEW.tenant_id
      AND capability_id = 'voice.clone'
      AND purpose = 'voice-profile-creation'
      AND revoked_at_ms IS NULL
      AND granted_at_ms <= NEW.created_at_ms
  )
  OR (
    NEW.visibility = 'shared'
    AND NOT EXISTS (
      SELECT 1 FROM consents
      WHERE consent_id = NEW.share_consent_id
        AND user_id = NEW.owner_user_id
        AND tenant_id = NEW.tenant_id
        AND capability_id = 'voice.clone.share'
        AND purpose = 'voice-profile-sharing'
        AND revoked_at_ms IS NULL
        AND granted_at_ms <= NEW.created_at_ms
    )
  )
)
BEGIN
  SELECT RAISE(ABORT, 'voice_profile_consent_required');
END;

CREATE TRIGGER IF NOT EXISTS trg_voice_profile_consent_update
BEFORE UPDATE OF tenant_id, owner_user_id, consent_id, share_consent_id, visibility, profile_status ON voice_profiles
FOR EACH ROW
WHEN NEW.profile_status <> 'revoked' AND (
  NOT EXISTS (
    SELECT 1 FROM consents
    WHERE consent_id = NEW.consent_id
      AND user_id = NEW.owner_user_id
      AND tenant_id = NEW.tenant_id
      AND capability_id = 'voice.clone'
      AND purpose = 'voice-profile-creation'
      AND revoked_at_ms IS NULL
      AND granted_at_ms <= NEW.updated_at_ms
  )
  OR (
    NEW.visibility = 'shared'
    AND NOT EXISTS (
      SELECT 1 FROM consents
      WHERE consent_id = NEW.share_consent_id
        AND user_id = NEW.owner_user_id
        AND tenant_id = NEW.tenant_id
        AND capability_id = 'voice.clone.share'
        AND purpose = 'voice-profile-sharing'
        AND revoked_at_ms IS NULL
        AND granted_at_ms <= NEW.updated_at_ms
    )
  )
)
BEGIN
  SELECT RAISE(ABORT, 'voice_profile_consent_required');
END;

-- Revoking source consent disables the corresponding profile; revoking only
-- sharing consent returns it to private instead of deleting the profile.
CREATE TRIGGER IF NOT EXISTS trg_consent_revocation_updates_profiles
AFTER UPDATE OF revoked_at_ms ON consents
FOR EACH ROW
WHEN OLD.revoked_at_ms IS NULL AND NEW.revoked_at_ms IS NOT NULL
BEGIN
  UPDATE provider_connections
    SET connection_status = 'revoked', revoked_at_ms = NEW.revoked_at_ms
    WHERE consent_id = NEW.consent_id AND connection_status <> 'revoked';
  UPDATE identity_profiles
    SET profile_status = 'revoked', revoked_at_ms = NEW.revoked_at_ms,
        visibility = 'private', share_consent_id = NULL, is_default = 0,
        updated_at_ms = NEW.revoked_at_ms
    WHERE consent_id = NEW.consent_id AND profile_status <> 'revoked';
  UPDATE voice_profiles
    SET profile_status = 'revoked', revoked_at_ms = NEW.revoked_at_ms,
        visibility = 'private', share_consent_id = NULL, is_default = 0,
        updated_at_ms = NEW.revoked_at_ms
    WHERE consent_id = NEW.consent_id AND profile_status <> 'revoked';
  UPDATE identity_profiles
    SET visibility = 'private', share_consent_id = NULL,
        updated_at_ms = NEW.revoked_at_ms
    WHERE share_consent_id = NEW.consent_id AND profile_status <> 'revoked';
  UPDATE voice_profiles
    SET visibility = 'private', share_consent_id = NULL,
        updated_at_ms = NEW.revoked_at_ms
    WHERE share_consent_id = NEW.consent_id AND profile_status <> 'revoked';
END;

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
  redacted_metadata_json TEXT NOT NULL DEFAULT '{}'
    CHECK(CASE WHEN json_valid(redacted_metadata_json) THEN json_type(redacted_metadata_json) = 'object' ELSE 0 END),
  created_at_ms INTEGER NOT NULL
);
-- Audit evidence is append-only. Corrections must be recorded as new events.
CREATE TRIGGER IF NOT EXISTS trg_audit_events_no_update
BEFORE UPDATE ON audit_events
FOR EACH ROW
BEGIN
  SELECT RAISE(ABORT, 'audit_events_are_immutable');
END;

CREATE TRIGGER IF NOT EXISTS trg_audit_events_no_delete
BEFORE DELETE ON audit_events
FOR EACH ROW
BEGIN
  SELECT RAISE(ABORT, 'audit_events_are_immutable');
END;

CREATE INDEX IF NOT EXISTS idx_audit_events_tenant_created
  ON audit_events(tenant_id, created_at_ms);

-- Removing a member from one tenant retires that member's tenant-scoped
-- credentials and consent grants. Account-wide sessions are deliberately kept:
-- the user may still belong to another tenant. The Worker must still check the
-- active tenant membership on every protected request.
CREATE TRIGGER IF NOT EXISTS trg_tenant_membership_revocation_retires_tenant_grants
AFTER UPDATE OF membership_status ON tenant_memberships
FOR EACH ROW
WHEN OLD.membership_status = 'active'
  AND NEW.membership_status <> 'active'
BEGIN
  UPDATE api_tokens
    SET revoked_at_ms = MAX(NEW.updated_at_ms, created_at_ms)
    WHERE tenant_id = NEW.tenant_id
      AND created_by_user_id = NEW.user_id
      AND revoked_at_ms IS NULL;

  UPDATE consents
    SET revoked_at_ms = MAX(NEW.updated_at_ms, granted_at_ms)
    WHERE tenant_id = NEW.tenant_id
      AND user_id = NEW.user_id
      AND revoked_at_ms IS NULL;
END;

