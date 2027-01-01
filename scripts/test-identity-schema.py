#!/usr/bin/env python3
"""Contract tests for the HalDo D1 identity/provider foundation schema.

This validates SQLite/D1-compatible constraints only. It does NOT prove that
Worker routes, authentication, sessions, CSRF, encryption or tenant authorization
have been implemented or deployed.
"""
from pathlib import Path
import sqlite3
import re

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = sorted((ROOT / "migrations").glob("*.sql"))

def expect_integrity_error(connection, statement, params=()):
    try:
        connection.execute(statement, params)
    except sqlite3.IntegrityError:
        return
    raise AssertionError("Expected SQLite integrity constraint failure: " + statement)

def main():
    assert MIGRATIONS, "No identity SQL migrations were found."
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON")
    for migration in MIGRATIONS:
        db.executescript(migration.read_text(encoding="utf-8"))

    expected_tables = {
        "users", "user_credentials", "passkeys", "auth_challenges",
        "tenants", "tenant_memberships", "sessions", "auth_rate_limit_buckets", "consents",
        "provider_connections", "api_tokens", "private_media",
        "identity_profiles", "voice_profiles", "usage_ledger", "audit_events"
    }
    tables = {
        row[0] for row in db.execute(
            "SELECT name FROM sqlite_master WHERE type='table'"
        )
    }
    assert expected_tables <= tables, "Missing identity/provider tables: " + repr(expected_tables - tables)

    # The schema may keep password hashes, never raw passwords.
    credential_columns = {row[1] for row in db.execute("PRAGMA table_info(user_credentials)")}
    assert {"password_hash", "password_hash_scheme", "password_hash_version"} <= credential_columns
    assert "password" not in credential_columns

    # No provider plaintext/API-key column is present; BYOK requires envelope-encrypted data.
    provider_columns = {row[1] for row in db.execute("PRAGMA table_info(provider_connections)")}
    assert {"credential_kind", "encrypted_secret", "wrapped_data_key", "nonce", "key_version", "operator_secret_ref"} <= provider_columns
    forbidden_provider_columns = {"api_key", "api_secret", "plaintext_secret", "raw_key", "secret"}
    assert not (provider_columns & forbidden_provider_columns)

    now = 1_800_000_000_000
    db.execute(
        "INSERT INTO users(user_id,email_normalized,email_display,display_name,account_status,email_verified_at_ms,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?,?,?)",
        ("u1", "user@example.test", "User@example.test", "User One", "active", now, now, now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO users(user_id,email_normalized,created_at_ms,updated_at_ms) VALUES(?,?,?,?)",
        ("u2", "USER@example.test", now, now)
    )
    db.execute(
        "INSERT INTO user_credentials(user_id,password_hash,password_hash_scheme,password_hash_version,password_changed_at_ms,created_at_ms) VALUES(?,?,?,?,?,?)",
        ("u1", "$argon2id$v=19$m=65536,t=3,p=1$example$examplehash", "argon2id", 1, now, now)
    )
    db.execute(
        "INSERT INTO tenants(tenant_id,tenant_type,display_name,owner_user_id,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t1", "personal", "User One", "u1", now, now)
    )
    owner_membership = db.execute(
        "SELECT member_role, membership_status FROM tenant_memberships WHERE tenant_id='t1' AND user_id='u1'"
    ).fetchone()
    assert owner_membership == ("owner", "active"), "Tenant creation must automatically provision its active owner membership."
    expect_integrity_error(
        db,
        "INSERT INTO tenants(tenant_id,tenant_type,display_name,owner_user_id,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t1-duplicate-personal", "personal", "Duplicate Personal", "u1", now, now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO tenant_memberships(tenant_id,user_id,member_role,membership_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t1", "u1", "owner", "active", now, now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO tenant_memberships(tenant_id,user_id,member_role,membership_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t1", "u1", "superadmin", "active", now, now)
    )
    expect_integrity_error(
        db,
        "DELETE FROM tenant_memberships WHERE tenant_id='t1' AND user_id='u1'"
    )

    db.execute(
        "INSERT INTO users(user_id,email_normalized,display_name,account_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("pending-user", "pending@example.test", "Pending User", "pending", now, now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO tenant_memberships(tenant_id,user_id,member_role,membership_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t1", "pending-user", "member", "active", now, now)
    )

    expect_integrity_error(
        db,
        "INSERT INTO users(user_id,email_normalized,display_name,account_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("unverified-active", "unverified@example.test", "Unverified", "active", now, now)
    )
    expect_integrity_error(
        db,
        "UPDATE users SET account_status='active' WHERE user_id='pending-user'"
    )

    expect_integrity_error(
        db,
        "INSERT INTO tenants(tenant_id,tenant_type,display_name,owner_user_id,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t-pending", "personal", "Pending Owner", "pending-user", now, now)
    )
    # Sessions store SHA-256-sized token and CSRF hashes, not bearer values.
    db.execute(
        "INSERT INTO sessions(session_id,user_id,session_token_hash,csrf_token_hash,created_at_ms,expires_at_ms,last_seen_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("s1", "u1", b"s" * 32, b"c" * 32, now, now + 3_600_000, now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO sessions(session_id,user_id,session_token_hash,csrf_token_hash,created_at_ms,expires_at_ms,last_seen_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("s2", "u1", b"s" * 31, b"c" * 32, now, now + 3_600_000, now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO sessions(session_id,user_id,session_token_hash,csrf_token_hash,created_at_ms,expires_at_ms,last_seen_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("s-pending", "pending-user", b"p" * 32, b"q" * 32, now, now + 3_600_000, now)
    )

    # Provider credentials are bound to an explicit, purpose-specific consent
    # for the same owner, tenant, provider and capability.
    for consent_id, provider_id, capability_id in [
        ("consent-provider-speech", "elevenlabs", "speech"),
        ("consent-provider-tts", "elevenlabs", "tts"),
        ("consent-provider-openai-chat", "openai", "chat"),
    ]:
        db.execute(
            "INSERT INTO consents(consent_id,user_id,tenant_id,provider_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?,?)",
            (consent_id, "u1", "t1", provider_id, capability_id, "provider-connection",
             '["provider_credential","provider_data"]', "v1", now, now)
        )

    # A user BYOK credential must include AES-256-GCM ciphertext, wrapped DEK,
    # 96-bit nonce and a KEK version; plaintext-only records are not representable.
    db.execute(
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,consent_id,provider_id,capability_id,
           credential_kind,connection_status,secret_algorithm,encrypted_secret,
           wrapped_data_key,nonce,key_version,created_at_ms,last_tested_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("pc1", "t1", "u1", "consent-provider-speech", "elevenlabs", "speech", "byok", "verified", "AES-256-GCM",
         b"ciphertext-with-tag", b"wrapped-data-key", b"123456789012", "kek-v1", now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,consent_id,provider_id,capability_id,
           credential_kind,connection_status,created_at_ms,last_tested_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
        ("pc2", "t1", "u1", "consent-provider-openai-chat", "openai", "chat", "byok", "verified", now, now)
    )


    expect_integrity_error(
        db,
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,consent_id,provider_id,capability_id,
           credential_kind,connection_status,secret_algorithm,encrypted_secret,
           wrapped_data_key,nonce,key_version,created_at_ms,last_tested_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("pc-wrong-consent", "t1", "u1", "consent-provider-openai-chat", "elevenlabs", "speech",
         "byok", "verified", "AES-256-GCM", b"ciphertext-with-tag", b"wrapped-key",
         b"123456789012", "kek-v1", now, now)
    )

    # Operator-managed provider keys are references to platform secrets only.
    db.execute(
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,consent_id,provider_id,capability_id,
           credential_kind,connection_status,operator_secret_ref,created_at_ms,last_tested_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?)""",
        ("pc3", "t1", "u1", "consent-provider-tts", "elevenlabs", "tts", "operator_secret", "verified", "HALDO_ELEVENLABS_KEY", now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,consent_id,provider_id,capability_id,
           credential_kind,connection_status,encrypted_secret,operator_secret_ref,created_at_ms,last_tested_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("pc4", "t1", "u1", "consent-provider-tts", "elevenlabs", "tts", "operator_secret", "verified", b"plaintext", "HALDO_ELEVENLABS_KEY", now, now)
    )

    # Internal HalDo API tokens store only a fixed-size hash, never the token value.
    api_columns = {row[1] for row in db.execute("PRAGMA table_info(api_tokens)")}
    assert "token_hash" in api_columns
    assert not ({"token", "raw_token", "secret"} & api_columns)
    db.execute(
        """INSERT INTO api_tokens(
           api_token_id,tenant_id,created_by_user_id,token_hash,token_prefix,label,
           scopes_json,created_at_ms,expires_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?)""",
        ("at1", "t1", "u1", b"a" * 32, "hdo_1234", "CI token", '["apps:read"]', now, now + 86_400_000)
    )
    expect_integrity_error(
        db,
        """INSERT INTO api_tokens(
           api_token_id,tenant_id,created_by_user_id,token_hash,token_prefix,label,
           scopes_json,created_at_ms,expires_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?)""",
        ("at2", "t1", "u1", b"b" * 32, "hdo_1234", "Bad token", '["apps:admin"]', now, now)
    )

    # Provision a second user in the same tenant to exercise same-tenant ownership boundaries.
    db.execute(
        "INSERT INTO users(user_id,email_normalized,display_name,account_status,email_verified_at_ms,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("u2", "second@example.test", "User Two", "active", now, now, now)
    )
    db.execute(
        "INSERT INTO tenant_memberships(tenant_id,user_id,member_role,membership_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t1", "u2", "member", "active", now, now)
    )
    expect_integrity_error(
        db,
        "UPDATE tenant_memberships SET tenant_id='t2' WHERE tenant_id='t1' AND user_id='u2'"
    )

    expect_integrity_error(
        db,
        "INSERT INTO tenant_memberships(tenant_id,user_id,member_role,membership_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t1", "u2", "owner", "active", now, now)
    )
    expect_integrity_error(
        db,
        "UPDATE tenants SET owner_user_id='u2' WHERE tenant_id='t1'"
    )
    db.execute(
        "INSERT INTO consents(consent_id,user_id,tenant_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?)",
        ("consent-identity-share", "u1", "t1", "identity.visual.share", "identity-profile-sharing", '["avatar"]', "v1", now + 1, now + 1)
    )
    db.execute(
        "INSERT INTO tenants(tenant_id,tenant_type,display_name,owner_user_id,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t2", "organization", "Second Tenant", "u1", now, now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO consents(consent_id,user_id,tenant_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?)",
        ("consent-cross-tenant", "u2", "t2", "identity.visual", "identity-profile", '[]', "v1", now, now)
    )

    # Owner-bound image records and explicit consent create a private identity graph.
    db.execute(
        "INSERT INTO consents(consent_id,user_id,tenant_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?)",
        ("consent-identity", "u1", "t1", "identity.visual", "identity-profile", '["photo","avatar"]', "v1", now, now)
    )
    db.execute(
        "INSERT INTO consents(consent_id,user_id,tenant_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?)",
        ("consent-identity-u2", "u2", "t1", "identity.visual", "identity-profile", '["photo","avatar"]', "v1", now, now)
    )
    db.execute(
        "INSERT INTO private_media(media_id,tenant_id,owner_user_id,object_key,media_kind,mime_type,byte_size,sha256_hex,encryption_version,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?,?)",
        ("portrait-1", "t1", "u1", "private/t1/u1/original.webp", "photo", "image/webp", 1234, "b" * 64, "r2-e2e-v1", now)
    )
    db.execute(
        "INSERT INTO private_media(media_id,tenant_id,owner_user_id,object_key,media_kind,mime_type,byte_size,sha256_hex,encryption_version,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?,?)",
        ("avatar-1", "t1", "u1", "private/t1/u1/cyborg.webp", "avatar", "image/webp", 2345, "c" * 64, "r2-e2e-v1", now)
    )
    db.execute(
        """INSERT INTO identity_profiles(
           identity_profile_id,tenant_id,owner_user_id,profile_type,display_name,
           source_portrait_media_id,source_portrait_media_kind,rendered_media_id,
           rendered_media_kind,profile_metadata_json,visibility,consent_id,
           is_default,profile_status,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("identity-1", "t1", "u1", "cyborg", "HalDo Cyborg", "portrait-1", "photo",
         "avatar-1", "avatar", '{"variant":"cyborg","source":"owner-portrait"}',
         "private", "consent-identity", 1, "active", now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO identity_profiles(
           identity_profile_id,tenant_id,owner_user_id,profile_type,display_name,
           source_portrait_media_id,source_portrait_media_kind,visibility,consent_id,
           is_default,profile_status,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("identity-cross-owner", "t1", "u2", "avatar_2d", "Foreign owner's portrait",
         "portrait-1", "photo", "private", "consent-identity-u2", 0, "active", now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO identity_profiles(
           identity_profile_id,tenant_id,owner_user_id,profile_type,display_name,
           source_portrait_media_id,source_portrait_media_kind,visibility,consent_id,
           is_default,profile_status,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("identity-default-duplicate", "t1", "u1", "android", "Second default identity",
         "portrait-1", "photo", "private", "consent-identity", 1, "active", now, now)
    )

    expect_integrity_error(
        db,
        """INSERT INTO identity_profiles(
           identity_profile_id,tenant_id,owner_user_id,profile_type,display_name,
           source_portrait_media_id,source_portrait_media_kind,visibility,consent_id,
           is_default,profile_status,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("identity-wrong-consent", "t1", "u1", "avatar_2d", "Wrong consent",
         "portrait-1", "photo", "private", "consent-identity-share", 0, "active", now, now)
    )
    db.execute(
        """INSERT INTO identity_profiles(
           identity_profile_id,tenant_id,owner_user_id,profile_type,display_name,
           source_portrait_media_id,source_portrait_media_kind,visibility,consent_id,
           share_consent_id,is_default,profile_status,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("identity-shared", "t1", "u1", "avatar_2d", "Shared Avatar",
         "portrait-1", "photo", "shared", "consent-identity", "consent-identity-share",
         0, "active", now + 2, now + 2)
    )
    expect_integrity_error(
        db,
        """INSERT INTO identity_profiles(
           identity_profile_id,tenant_id,owner_user_id,profile_type,display_name,
           source_portrait_media_id,source_portrait_media_kind,visibility,consent_id,
           share_consent_id,is_default,profile_status,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("identity-shared-wrong-consent", "t1", "u1", "avatar_2d", "Wrong share consent",
         "portrait-1", "photo", "shared", "consent-identity", "consent-identity",
         0, "active", now, now)
    )

    # Speech and singing are distinct user-owned capabilities, with separate consent purposes.
    db.execute(
        "INSERT INTO consents(consent_id,user_id,tenant_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?)",
        ("consent-voice", "u1", "t1", "voice.clone", "voice-profile-creation", '["voice_sample","voice_profile"]', "v1", now, now)
    )
    db.execute(
        "INSERT INTO consents(consent_id,user_id,tenant_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?)",
        ("consent-voice-u2", "u2", "t1", "voice.clone", "voice-profile-creation", '["voice_sample","voice_profile"]', "v1", now, now)
    )
    db.execute(
        "INSERT INTO consents(consent_id,user_id,tenant_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?)",
        ("consent-voice-share", "u1", "t1", "voice.clone.share", "voice-profile-sharing", '["voice_profile"]', "v1", now + 1, now + 1)
    )
    db.execute(
        "INSERT INTO private_media(media_id,tenant_id,owner_user_id,object_key,media_kind,mime_type,byte_size,sha256_hex,encryption_version,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?,?)",
        ("voice-sample-1", "t1", "u1", "private/t1/u1/voice-sample.webm", "audio_sample", "audio/webm", 4096, "d" * 64, "r2-e2e-v1", now)
    )
    db.execute(
        "INSERT INTO private_media(media_id,tenant_id,owner_user_id,object_key,media_kind,mime_type,byte_size,sha256_hex,encryption_version,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?,?)",
        ("voice-sample-2", "t1", "u2", "private/t1/u2/voice-sample.webm", "audio_sample", "audio/webm", 4096, "e" * 64, "r2-e2e-v1", now)
    )
    db.execute(
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,provider_connection_id,
           provider_voice_ref,provider_model_id,locale_codes_json,verification_status,
           profile_status,visibility,consent_id,is_default,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-1", "t1", "u1", "HalDo Speech Voice", "speech", "voice-sample-1",
         "audio_sample", "pc1", "provider-voice-opaque-id", "eleven_multilingual_v2",
         '["de-DE","ku-TR"]', "pending", "active", "private", "consent-voice", 1, now, now)
    )
    db.execute(
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,locale_codes_json,
           verification_status,profile_status,visibility,consent_id,is_default,
           created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-sing-1", "t1", "u1", "HalDo Singing Voice", "singing", "voice-sample-1",
         "audio_sample", '["de-DE","ku-TR"]', "unverified", "draft", "private",
         "consent-voice", 0, now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,provider_connection_id,
           provider_voice_ref,provider_model_id,locale_codes_json,verification_status,
           profile_status,visibility,consent_id,is_default,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-cross-owner-media", "t1", "u2", "Foreign owner's audio", "speech",
         "voice-sample-1", "audio_sample", None, None, None, "[]", "unverified",
         "draft", "private", "consent-voice-u2", 0, now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,provider_connection_id,
           provider_voice_ref,provider_model_id,locale_codes_json,verification_status,
           profile_status,visibility,consent_id,is_default,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-cross-owner-provider", "t1", "u2", "Foreign owner's provider voice", "speech",
         "voice-sample-2", "audio_sample", "pc1", "foreign", "model", "[]", "unverified",
         "draft", "private", "consent-voice-u2", 0, now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,provider_connection_id,
           locale_codes_json,verification_status,profile_status,visibility,consent_id,
           is_default,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-default-duplicate", "t1", "u1", "Second default speech", "speech",
         "voice-sample-1", "audio_sample", "pc1", "[]", "unverified", "active",
         "private", "consent-voice", 1, now, now)
    )

    expect_integrity_error(
        db,
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,locale_codes_json,
           verification_status,profile_status,visibility,consent_id,is_default,
           created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-wrong-consent", "t1", "u1", "Wrong consent", "speech", "voice-sample-1",
         "audio_sample", "[]", "unverified", "draft", "private", "consent-identity", 0, now, now)
    )
    db.execute(
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,locale_codes_json,
           verification_status,profile_status,visibility,consent_id,share_consent_id,
           is_default,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-shared", "t1", "u1", "Shared Speech", "speech", "voice-sample-1",
         "audio_sample", "[]", "unverified", "draft", "shared", "consent-voice",
         "consent-voice-share", 0, now + 2, now + 2)
    )
    expect_integrity_error(
        db,
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,locale_codes_json,
           verification_status,profile_status,visibility,consent_id,share_consent_id,
           is_default,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-shared-wrong-consent", "t1", "u1", "Wrong share", "speech", "voice-sample-1",
         "audio_sample", "[]", "unverified", "draft", "shared", "consent-voice",
         "consent-identity-share", 0, now, now)
    )

    # A user may grant a separate sharing consent after a private profile already exists.
    # Updating the profile must validate against updated_at_ms, not the original creation time.
    db.execute(
        "UPDATE identity_profiles SET visibility='shared',share_consent_id='consent-identity-share',updated_at_ms=? WHERE identity_profile_id='identity-1'",
        (now + 2,)
    )
    assert db.execute(
        "SELECT visibility,share_consent_id FROM identity_profiles WHERE identity_profile_id='identity-1'"
    ).fetchone() == ("shared", "consent-identity-share")
    db.execute(
        "UPDATE voice_profiles SET visibility='shared',share_consent_id='consent-voice-share',updated_at_ms=? WHERE voice_profile_id='voice-1'",
        (now + 2,)
    )
    assert db.execute(
        "SELECT visibility,share_consent_id FROM voice_profiles WHERE voice_profile_id='voice-1'"
    ).fetchone() == ("shared", "consent-voice-share")

    # A verified voice must have a concrete verification method and timestamp.
    expect_integrity_error(
        db,
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,locale_codes_json,
           verification_status,profile_status,visibility,consent_id,is_default,
           created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-unverified-claim", "t1", "u1", "Unproven voice", "dubbing",
         "voice-sample-1", "audio_sample", "[]", "verified", "active", "private",
         "consent-voice", 0, now, now)
    )
    db.execute(
        "INSERT INTO private_media(media_id,tenant_id,owner_user_id,object_key,media_kind,mime_type,byte_size,sha256_hex,encryption_version,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?,?)",
        ("voice-evidence-1", "t1", "u1", "private/t1/u1/verification-sample.webm", "audio_sample", "audio/webm", 1024, "f" * 64, "r2-e2e-v1", now)
    )
    db.execute(
        """UPDATE voice_profiles
           SET verification_status='verified',
               verification_method='challenge_phrase',
               verification_evidence_media_id='voice-evidence-1',
               verification_evidence_media_kind='audio_sample',
               verified_at_ms=?
           WHERE voice_profile_id='voice-1'""",
        (now,)
    )
    verified_voice = db.execute(
        "SELECT verification_status, verification_method, verified_at_ms FROM voice_profiles WHERE voice_profile_id='voice-1'"
    ).fetchone()
    assert verified_voice == ("verified", "challenge_phrase", now)

    db.execute(
        "UPDATE consents SET revoked_at_ms=? WHERE consent_id='consent-identity-share'",
        (now + 1,)
    )
    identity_sharing_after_revoke = db.execute(
        "SELECT visibility, share_consent_id FROM identity_profiles WHERE identity_profile_id='identity-shared'"
    ).fetchone()
    assert identity_sharing_after_revoke == ("private", None)
    db.execute(
        "UPDATE consents SET revoked_at_ms=? WHERE consent_id='consent-voice-share'",
        (now + 2,)
    )
    voice_sharing_after_revoke = db.execute(
        "SELECT visibility, share_consent_id FROM voice_profiles WHERE voice_profile_id='voice-shared'"
    ).fetchone()
    assert voice_sharing_after_revoke == ("private", None)
    db.execute(
        "UPDATE consents SET revoked_at_ms=? WHERE consent_id='consent-identity'",
        (now + 3,)
    )
    identity_after_revoke = db.execute(
        "SELECT profile_status, visibility, share_consent_id, is_default FROM identity_profiles WHERE identity_profile_id='identity-1'"
    ).fetchone()
    assert identity_after_revoke == ("revoked", "private", None, 0)
    db.execute(
        "UPDATE consents SET revoked_at_ms=? WHERE consent_id='consent-voice'",
        (now + 4,)
    )
    voice_after_revoke = db.execute(
        "SELECT profile_status, visibility, share_consent_id, is_default FROM voice_profiles WHERE voice_profile_id='voice-1'"
    ).fetchone()
    assert voice_after_revoke == ("revoked", "private", None, 0)

    # Tenant-owned resources must reference an active membership row at insert time.
    expect_integrity_error(
        db,
        """INSERT INTO private_media(
           media_id,tenant_id,owner_user_id,object_key,media_kind,mime_type,
           byte_size,sha256_hex,encryption_version,created_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
        ("m1", "missing-tenant", "u1", "private/u1/photo.webp", "photo",
         "image/webp", 123, "a" * 64, "r2-e2e-v1", now)
    )

    # Usage entries are idempotent per tenant; another request cannot double bill.
    db.execute(
        """INSERT INTO usage_ledger(
           usage_id,tenant_id,user_id,app_id,provider_id,capability_id,idempotency_key,
           input_units,output_units,estimated_cost_micros,currency_code,usage_status,created_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("use1", "t1", "u1", "chat-pro", "openai", "chat", "req-1", 10, 20, 100, "USD", "succeeded", now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO usage_ledger(
           usage_id,tenant_id,user_id,app_id,provider_id,capability_id,idempotency_key,
           input_units,output_units,estimated_cost_micros,currency_code,usage_status,created_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("use2", "t1", "u1", "chat-pro", "openai", "chat", "req-1", 10, 20, 100, "USD", "succeeded", now)
    )

    db.execute(
        "UPDATE users SET account_status='suspended',updated_at_ms=? WHERE user_id='u1'",
        (now + 5,)
    )
    revoked_session = db.execute(
        "SELECT revoked_at_ms FROM sessions WHERE session_id='s1'"
    ).fetchone()
    assert revoked_session == (now + 5,), "Suspending a user must revoke active sessions."
    expect_integrity_error(
        db,
        "UPDATE tenant_memberships SET membership_status='active' WHERE tenant_id='t1' AND user_id='u1'"
    )

    # Audit evidence is append-only; corrections must be recorded as new events.
    db.execute(
        "INSERT INTO audit_events(audit_event_id,tenant_id,actor_user_id,event_type,outcome,redacted_metadata_json,created_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("audit-append-only", "t1", "u1", "schema.test", "succeeded", "{}", now)
    )
    expect_integrity_error(
        db,
        "UPDATE audit_events SET outcome='failed' WHERE audit_event_id='audit-append-only'"
    )
    expect_integrity_error(
        db,
        "DELETE FROM audit_events WHERE audit_event_id='audit-append-only'"
    )

    # Reject malformed JSON payloads and invalid media digest data at the database boundary.
    expect_integrity_error(
        db,
        "INSERT INTO passkeys(passkey_id,user_id,credential_id,public_key,transports_json,created_at_ms) VALUES(?,?,?,?,?,?)",
        ("pk-invalid-json", "u1", b"p" * 32, b"k" * 64, "not-json", now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO auth_challenges(challenge_id,challenge_hash,user_id,purpose,destination_hash,expires_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("challenge-invalid-hash", b"h" * 32, "u1", "password_reset", b"d" * 31, now + 1000, now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO consents(consent_id,user_id,tenant_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?)",
        ("consent-invalid-json", "u1", "t1", "identity.visual", "identity-profile", "not-json", "v1", now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,provider_id,capability_id,
           credential_kind,connection_status,operator_secret_ref,scopes_json,created_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
        ("pc-invalid-json", "t1", "u1", "openai", "chat", "operator_secret", "pending",
         "HALDO_OPENAI_KEY", "not-json", now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO api_tokens(
           api_token_id,tenant_id,created_by_user_id,token_hash,token_prefix,label,
           scopes_json,app_allowlist_json,created_at_ms,expires_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
        ("at-invalid-json", "t1", "u1", b"j" * 32, "hdo_json", "Invalid JSON",
         "not-json", "[]", now, now + 1000)
    )
    expect_integrity_error(
        db,
        """INSERT INTO identity_profiles(
           identity_profile_id,tenant_id,owner_user_id,profile_type,display_name,
           source_portrait_media_id,source_portrait_media_kind,profile_metadata_json,
           visibility,consent_id,is_default,profile_status,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("identity-invalid-json", "t1", "u1", "avatar_2d", "Invalid metadata", "portrait-1",
         "photo", "not-json", "private", "consent-identity", 0, "active", now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,locale_codes_json,
           verification_status,profile_status,visibility,consent_id,is_default,
           created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-invalid-json", "t1", "u1", "Invalid locales", "speech", "voice-sample-1",
         "audio_sample", "not-json", "unverified", "draft", "private", "consent-voice", 0, now, now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO private_media(media_id,tenant_id,owner_user_id,object_key,media_kind,mime_type,byte_size,sha256_hex,encryption_version,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?,?)",
        ("media-invalid-hash", "t1", "u1", "private/t1/u1/invalid.webp", "photo",
         "image/webp", 123, "g" * 64, "r2-e2e-v1", now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO audit_events(audit_event_id,tenant_id,actor_user_id,event_type,outcome,redacted_metadata_json,created_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("audit-invalid-json", "t1", "u1", "test", "allowed", "not-json", now)
    )

    # Valid JSON with the wrong top-level type must also be rejected.
    expect_integrity_error(
        db,
        "INSERT INTO passkeys(passkey_id,user_id,credential_id,public_key,transports_json,created_at_ms) VALUES(?,?,?,?,?,?)",
        ("pk-object-json", "u1", b"o" * 32, b"k" * 64, "{}", now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO consents(consent_id,user_id,tenant_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?)",
        ("consent-object-json", "u1", "t1", "identity.visual", "identity-profile", "{}", "v1", now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO api_tokens(
           api_token_id,tenant_id,created_by_user_id,token_hash,token_prefix,label,
           scopes_json,app_allowlist_json,created_at_ms,expires_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
        ("at-object-json", "t1", "u1", b"z" * 32, "hdo_obj", "Object is not scopes array",
         "{}", "[]", now, now + 1000)
    )
    expect_integrity_error(
        db,
        """INSERT INTO identity_profiles(
           identity_profile_id,tenant_id,owner_user_id,profile_type,display_name,
           source_portrait_media_id,source_portrait_media_kind,profile_metadata_json,
           visibility,consent_id,is_default,profile_status,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("identity-array-json", "t1", "u1", "avatar_2d", "Array metadata", "portrait-1",
         "photo", "[]", "private", "consent-identity", 0, "active", now, now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,locale_codes_json,
           verification_status,profile_status,visibility,consent_id,is_default,
           created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-object-json", "t1", "u1", "Object locales", "speech", "voice-sample-1",
         "audio_sample", "{}", "unverified", "draft", "private", "consent-voice", 0, now, now)
    )
    expect_integrity_error(
        db,
        "INSERT INTO audit_events(audit_event_id,tenant_id,actor_user_id,event_type,outcome,redacted_metadata_json,created_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("audit-array-json", "t1", "u1", "test", "allowed", "[]", now)
    )

    # One-time auth challenges can be consumed only once.
    db.execute(
        "INSERT INTO auth_challenges(challenge_id,challenge_hash,user_id,purpose,expires_at_ms,created_at_ms) VALUES(?,?,?,?,?,?)",
        ("challenge-one-time", b"q" * 32, "u1", "password_reset", now + 1000, now)
    )
    db.execute(
        "UPDATE auth_challenges SET consumed_at_ms=? WHERE challenge_id='challenge-one-time'",
        (now + 1,)
    )
    expect_integrity_error(
        db,
        "UPDATE auth_challenges SET consumed_at_ms=? WHERE challenge_id='challenge-one-time'",
        (now + 2,)
    )

    # Authentication rate-limit buckets store keyed subject digests only.
    rate_columns = {row[1] for row in db.execute("PRAGMA table_info(auth_rate_limit_buckets)")}
    assert {"subject_hash", "scope", "window_started_at_ms", "attempt_count",
            "blocked_until_ms", "expires_at_ms"} <= rate_columns
    db.execute(
        "INSERT INTO auth_rate_limit_buckets(subject_hash,scope,window_started_at_ms,attempt_count,created_at_ms,updated_at_ms,expires_at_ms) VALUES(?,?,?,?,?,?,?)",
        (b"r" * 32, "login_email", now, 1, now, now, now + 60_000)
    )
    expect_integrity_error(
        db,
        "INSERT INTO auth_rate_limit_buckets(subject_hash,scope,window_started_at_ms,created_at_ms,updated_at_ms,expires_at_ms) VALUES(?,?,?,?,?,?)",
        (b"r" * 31, "login_ip", now, now, now, now + 60_000)
    )
    expect_integrity_error(
        db,
        "INSERT INTO auth_rate_limit_buckets(subject_hash,scope,window_started_at_ms,created_at_ms,updated_at_ms,expires_at_ms) VALUES(?,?,?,?,?,?)",
        (b"s" * 32, "unknown_scope", now, now, now, now + 60_000)
    )
    expect_integrity_error(
        db,
        "UPDATE auth_rate_limit_buckets SET subject_hash=? WHERE scope='login_email'",
        (b"x" * 32,)
    )

    # Execute the exact UPSERT shipped in the Worker against SQLite, including
    # reset, lockout and independent-scope behavior.
    worker_rate_limit_source = (ROOT / "worker" / "auth-rate-limit.js").read_text(encoding="utf-8")
    upsert_match = re.search(
        r"const RATE_LIMIT_UPSERT_SQL = String\.raw\x60([\s\S]*?)\x60;",
        worker_rate_limit_source
    )
    assert upsert_match, "Worker rate-limit SQL must remain extractable for database-level tests."
    rate_limit_upsert_sql = upsert_match.group(1)
    assert rate_limit_upsert_sql.count("?") == 12

    rate_subject = b"z" * 32
    rate_window_ms = 60_000
    max_rate_attempts = 3
    rate_start = now + 10_000_000

    def execute_rate_attempt(at_ms, scope="login_email"):
        db.execute(
            "DELETE FROM auth_rate_limit_buckets WHERE expires_at_ms <= ?",
            (at_ms,)
        )
        params = (
            rate_subject, scope, at_ms, at_ms, at_ms, at_ms + rate_window_ms,
            rate_window_ms, rate_window_ms, rate_window_ms, max_rate_attempts,
            rate_window_ms, rate_window_ms
        )
        row = db.execute(rate_limit_upsert_sql, params).fetchone()
        if row is not None:
            return row
        return db.execute(
            "SELECT attempt_count, window_started_at_ms, blocked_until_ms FROM auth_rate_limit_buckets WHERE subject_hash=? AND scope=?",
            (rate_subject, scope)
        ).fetchone()

    for expected_attempt in range(1, max_rate_attempts + 1):
        row = execute_rate_attempt(rate_start + (expected_attempt - 1) * 1000)
        assert row[0] == expected_attempt and row[2] is None
    blocked_at = rate_start + max_rate_attempts * 1000
    blocked_row = execute_rate_attempt(blocked_at)
    assert blocked_row[0] == max_rate_attempts + 1
    assert blocked_row[2] == rate_start + rate_window_ms
    still_blocked = execute_rate_attempt(blocked_at + 1000)
    assert still_blocked == blocked_row, "A blocked bucket must not keep incrementing attempts."
    reset_row = execute_rate_attempt(rate_start + rate_window_ms)
    assert reset_row[0] == 1 and reset_row[1] == rate_start + rate_window_ms and reset_row[2] is None
    independent_scope = execute_rate_attempt(rate_start + rate_window_ms, "login_ip")
    assert independent_scope[0] == 1 and independent_scope[2] is None
    print("PASS auth rate-limit buckets retain only keyed digests, enforce immutable scope, and atomically block/reset fixed windows.")

    # Revoke transitions are irreversible for sessions, consents, provider links,
    # API tokens and private media metadata.
    expect_integrity_error(
        db,
        "UPDATE sessions SET revoked_at_ms=NULL WHERE session_id='s1'"
    )
    expect_integrity_error(
        db,
        "UPDATE sessions SET expires_at_ms=? WHERE session_id='s1'",
        (now + 7_200_000,)
    )
    expect_integrity_error(
        db,
        "UPDATE consents SET revoked_at_ms=NULL WHERE consent_id='consent-identity'"
    )
    db.execute(
        "UPDATE consents SET revoked_at_ms=? WHERE consent_id='consent-provider-speech'",
        (now + 6,)
    )
    revoked_provider = db.execute(
        "SELECT connection_status,revoked_at_ms FROM provider_connections WHERE connection_id='pc1'"
    ).fetchone()
    assert revoked_provider == ("revoked", now + 6), "Revoking provider consent must revoke the linked connection."
    expect_integrity_error(
        db,
        "UPDATE provider_connections SET connection_status='verified',revoked_at_ms=NULL WHERE connection_id='pc1'"
    )
    expect_integrity_error(
        db,
        "UPDATE provider_connections SET connection_status='verified' WHERE connection_id='pc1'"
    )
    db.execute(
        "UPDATE api_tokens SET revoked_at_ms=? WHERE api_token_id='at1'",
        (now + 7,)
    )
    expect_integrity_error(
        db,
        "UPDATE api_tokens SET revoked_at_ms=NULL WHERE api_token_id='at1'"
    )
    db.execute(
        "UPDATE private_media SET deleted_at_ms=? WHERE media_id='avatar-1'",
        (now + 8,)
    )
    expect_integrity_error(
        db,
        "UPDATE private_media SET deleted_at_ms=NULL WHERE media_id='avatar-1'"
    )

    # Consent scope and owner-bound personal identity cannot be rewritten after creation.
    expect_integrity_error(
        db,
        "UPDATE consents SET capability_id='voice.clone' WHERE consent_id='consent-identity'"
    )
    expect_integrity_error(
        db,
        "UPDATE provider_connections SET provider_id='anthropic' WHERE connection_id='pc1'"
    )
    expect_integrity_error(
        db,
        "UPDATE provider_connections SET consent_id='consent-provider-tts' WHERE connection_id='pc1'"
    )
    expect_integrity_error(
        db,
        "UPDATE identity_profiles SET owner_user_id='u2' WHERE identity_profile_id='identity-1'"
    )
    expect_integrity_error(
        db,
        "UPDATE identity_profiles SET profile_status='active' WHERE identity_profile_id='identity-1'"
    )
    expect_integrity_error(
        db,
        "UPDATE voice_profiles SET owner_user_id='u2' WHERE voice_profile_id='voice-1'"
    )
    expect_integrity_error(
        db,
        "UPDATE voice_profiles SET profile_status='active' WHERE voice_profile_id='voice-1'"
    )

    # Offboarding from one tenant retires only that tenant's credentials and consents.
    # A user-level session and memberships in other tenants remain separate.
    db.execute(
        "INSERT INTO tenant_memberships(tenant_id,user_id,member_role,membership_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t2", "u2", "member", "active", now, now)
    )
    db.execute(
        "INSERT INTO sessions(session_id,user_id,session_token_hash,csrf_token_hash,created_at_ms,expires_at_ms,last_seen_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("s-u2", "u2", b"2" * 32, b"3" * 32, now, now + 3_600_000, now)
    )
    db.execute(
        "INSERT INTO consents(consent_id,user_id,tenant_id,provider_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?,?)",
        ("consent-provider-u2", "u2", "t1", "elevenlabs", "speech", "provider-connection",
         '["provider_credential","provider_data"]', "v1", now, now)
    )
    db.execute(
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,consent_id,provider_id,capability_id,
           credential_kind,connection_status,operator_secret_ref,created_at_ms,last_tested_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?)""",
        ("pc-u2", "t1", "u2", "consent-provider-u2", "elevenlabs", "speech",
         "operator_secret", "verified", "HALDO_TEST_ELEVENLABS_KEY", now, now)
    )
    db.execute(
        """INSERT INTO api_tokens(
           api_token_id,tenant_id,created_by_user_id,token_hash,token_prefix,label,
           scopes_json,app_allowlist_json,created_at_ms,expires_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
        ("at-u2-t1", "t1", "u2", b"m" * 32, "hdo_u2t1", "Tenant one test token",
         '["apps:read"]', '["chat-pro"]', now, now + 86_400_000)
    )
    db.execute(
        """INSERT INTO api_tokens(
           api_token_id,tenant_id,created_by_user_id,token_hash,token_prefix,label,
           scopes_json,app_allowlist_json,created_at_ms,expires_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
        ("at-u2-t2", "t2", "u2", b"n" * 32, "hdo_u2t2", "Other tenant test token",
         '["apps:read"]', '["chat-pro"]', now, now + 86_400_000)
    )
    db.execute(
        "INSERT INTO private_media(media_id,tenant_id,owner_user_id,object_key,media_kind,mime_type,byte_size,sha256_hex,encryption_version,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?,?)",
        ("portrait-u2", "t1", "u2", "private/t1/u2/original.webp", "photo", "image/webp",
         1234, "a" * 64, "r2-e2e-v1", now)
    )
    db.execute(
        """INSERT INTO identity_profiles(
           identity_profile_id,tenant_id,owner_user_id,profile_type,display_name,
           source_portrait_media_id,source_portrait_media_kind,profile_metadata_json,
           visibility,consent_id,is_default,profile_status,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("identity-u2", "t1", "u2", "personal_human", "User Two",
         "portrait-u2", "photo", "{}", "private", "consent-identity-u2", 0, "active", now, now)
    )
    db.execute(
        """INSERT INTO voice_profiles(
           voice_profile_id,tenant_id,owner_user_id,display_name,voice_mode,
           source_audio_media_id,source_audio_media_kind,provider_connection_id,
           provider_voice_ref,provider_model_id,locale_codes_json,verification_status,
           profile_status,visibility,consent_id,is_default,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("voice-u2", "t1", "u2", "User Two Speech", "speech", "voice-sample-2", "audio_sample",
         "pc-u2", "user-two-voice-ref", "test-model", "[]", "unverified",
         "active", "private", "consent-voice-u2", 0, now, now)
    )

    db.execute(
        "UPDATE tenant_memberships SET membership_status='revoked',updated_at_ms=? WHERE tenant_id='t1' AND user_id='u2'",
        (now + 9,)
    )
    assert db.execute(
        "SELECT membership_status FROM tenant_memberships WHERE tenant_id='t1' AND user_id='u2'"
    ).fetchone() == ("revoked",)
    assert db.execute(
        "SELECT connection_status,revoked_at_ms FROM provider_connections WHERE connection_id='pc-u2'"
    ).fetchone() == ("revoked", now + 9)
    assert db.execute(
        "SELECT revoked_at_ms FROM api_tokens WHERE api_token_id='at-u2-t1'"
    ).fetchone() == (now + 9,)
    assert db.execute(
        "SELECT revoked_at_ms FROM consents WHERE consent_id='consent-provider-u2'"
    ).fetchone() == (now + 9,)
    assert db.execute(
        "SELECT profile_status,visibility,share_consent_id,is_default,revoked_at_ms FROM identity_profiles WHERE identity_profile_id='identity-u2'"
    ).fetchone() == ("revoked", "private", None, 0, now + 9)
    assert db.execute(
        "SELECT profile_status,visibility,share_consent_id,is_default,revoked_at_ms FROM voice_profiles WHERE voice_profile_id='voice-u2'"
    ).fetchone() == ("revoked", "private", None, 0, now + 9)

    # The same user can still use their account in another tenant; session validity
    # does not replace the per-request tenant-membership check required in the Worker.
    assert db.execute(
        "SELECT revoked_at_ms FROM sessions WHERE session_id='s-u2'"
    ).fetchone() == (None,)
    assert db.execute(
        "SELECT membership_status FROM tenant_memberships WHERE tenant_id='t2' AND user_id='u2'"
    ).fetchone() == ("active",)
    assert db.execute(
        "SELECT revoked_at_ms FROM api_tokens WHERE api_token_id='at-u2-t2'"
    ).fetchone() == (None,)

    # Re-adding the membership does not silently reactivate the old grants.
    db.execute(
        "UPDATE tenant_memberships SET membership_status='active',updated_at_ms=? WHERE tenant_id='t1' AND user_id='u2'",
        (now + 10,)
    )
    assert db.execute(
        "SELECT revoked_at_ms FROM api_tokens WHERE api_token_id='at-u2-t1'"
    ).fetchone() == (now + 9,)
    assert db.execute(
        "SELECT connection_status,revoked_at_ms FROM provider_connections WHERE connection_id='pc-u2'"
    ).fetchone() == ("revoked", now + 9)
    assert db.execute(
        "SELECT revoked_at_ms FROM consents WHERE consent_id='consent-provider-u2'"
    ).fetchone() == (now + 9,)
    assert db.execute(
        "SELECT profile_status FROM identity_profiles WHERE identity_profile_id='identity-u2'"
    ).fetchone() == ("revoked",)
    assert db.execute(
        "SELECT profile_status FROM voice_profiles WHERE voice_profile_id='voice-u2'"
    ).fetchone() == ("revoked",)
    expect_integrity_error(
        db,
        "UPDATE api_tokens SET revoked_at_ms=NULL WHERE api_token_id='at-u2-t1'"
    )
    expect_integrity_error(
        db,
        "UPDATE provider_connections SET connection_status='verified',revoked_at_ms=NULL WHERE connection_id='pc-u2'"
    )
    expect_integrity_error(
        db,
        "UPDATE consents SET revoked_at_ms=NULL WHERE consent_id='consent-provider-u2'"
    )


    # The other supported non-active transitions must retire fresh tenant grants too.
    # This exercises suspended and invited separately after reactivating only the
    # membership row; previously revoked records stay revoked.
    for status, suffix, issued_at, token_byte in (
        ("suspended", "susp", now + 20, b"p"),
        ("invited", "invite", now + 30, b"q"),
    ):
        token_id = "at-u2-t1-" + suffix
        consent_id = "consent-provider-u2-" + suffix
        connection_id = "pc-u2-" + suffix
        revoked_at = issued_at + 1
        db.execute(
            """INSERT INTO api_tokens(
               api_token_id,tenant_id,created_by_user_id,token_hash,token_prefix,label,
               scopes_json,app_allowlist_json,created_at_ms,expires_at_ms
               ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
            (token_id, "t1", "u2", token_byte * 32, "hdo_" + suffix,
             "Tenant one " + status + " token", '["apps:read"]', '["chat-pro"]',
             issued_at, issued_at + 86_400_000)
        )
        db.execute(
            "INSERT INTO consents(consent_id,user_id,tenant_id,provider_id,capability_id,purpose,data_categories_json,policy_version,granted_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?,?,?,?)",
            (consent_id, "u2", "t1", "elevenlabs", "speech", "provider-connection",
             '["provider_credential","provider_data"]', "v1", issued_at, issued_at)
        )
        db.execute(
            """INSERT INTO provider_connections(
               connection_id,tenant_id,created_by_user_id,consent_id,provider_id,capability_id,
               credential_kind,connection_status,operator_secret_ref,created_at_ms,last_tested_at_ms
               ) VALUES(?,?,?,?,?,?,?,?,?,?,?)""",
            (connection_id, "t1", "u2", consent_id, "elevenlabs", "speech",
             "operator_secret", "verified", "HALDO_TEST_ELEVENLABS_KEY_" + suffix.upper(),
             issued_at, issued_at)
        )
        db.execute(
            "UPDATE tenant_memberships SET membership_status=?,updated_at_ms=? WHERE tenant_id='t1' AND user_id='u2'",
            (status, revoked_at)
        )
        assert db.execute(
            "SELECT membership_status FROM tenant_memberships WHERE tenant_id='t1' AND user_id='u2'"
        ).fetchone() == (status,)
        assert db.execute(
            "SELECT revoked_at_ms FROM api_tokens WHERE api_token_id=?",
            (token_id,)
        ).fetchone() == (revoked_at,)
        assert db.execute(
            "SELECT revoked_at_ms FROM consents WHERE consent_id=?",
            (consent_id,)
        ).fetchone() == (revoked_at,)
        assert db.execute(
            "SELECT connection_status,revoked_at_ms FROM provider_connections WHERE connection_id=?",
            (connection_id,)
        ).fetchone() == ("revoked", revoked_at)
        if status != "invited":
            db.execute(
                "UPDATE tenant_memberships SET membership_status='active',updated_at_ms=? WHERE tenant_id='t1' AND user_id='u2'",
                (revoked_at + 1,)
            )
            assert db.execute(
                "SELECT revoked_at_ms FROM api_tokens WHERE api_token_id=?",
                (token_id,)
            ).fetchone() == (revoked_at,)
            assert db.execute(
                "SELECT revoked_at_ms FROM consents WHERE consent_id=?",
                (consent_id,)
            ).fetchone() == (revoked_at,)
            assert db.execute(
                "SELECT connection_status FROM provider_connections WHERE connection_id=?",
                (connection_id,)
            ).fetchone() == ("revoked",)
    assert db.execute(
        "SELECT revoked_at_ms FROM sessions WHERE session_id='s-u2'"
    ).fetchone() == (None,)
    assert db.execute(
        "SELECT membership_status FROM tenant_memberships WHERE tenant_id='t2' AND user_id='u2'"
    ).fetchone() == ("active",)
    assert db.execute(
        "SELECT revoked_at_ms FROM api_tokens WHERE api_token_id='at-u2-t2'"
    ).fetchone() == (None,)

    print("PASS tenant membership revocation retires only tenant-scoped API tokens, provider links and consent-backed profiles; account sessions and other tenants remain separate.")

    # Exercise the exact D1 INSERT..SELECT issuance gate: active and verified only.
    db.execute(
        "INSERT INTO users(user_id,email_normalized,email_display,display_name,account_status,email_verified_at_ms,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?,?,?)",
        ("u-session-issuer", "session-issuer@example.test", "session-issuer@example.test",
         "Session Issuer Test", "active", now, now, now)
    )
    db.execute(
        "INSERT INTO users(user_id,email_normalized,email_display,display_name,account_status,email_verified_at_ms,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?,?,?)",
        ("u-session-suspended", "session-suspended@example.test", "session-suspended@example.test",
         "Suspended Session Test", "suspended", now, now, now)
    )
    session_insert_sql = (
        "INSERT INTO sessions (session_id, user_id, session_token_hash, csrf_token_hash, "
        "created_at_ms, expires_at_ms, last_seen_at_ms, device_label) "
        "SELECT ?, user_id, ?, ?, ?, ?, ?, ? FROM users "
        "WHERE user_id = ? AND account_status = 'active' "
        "AND email_verified_at_ms IS NOT NULL"
    )
    inserted_session = db.execute(
        session_insert_sql,
        ("s-issued-active", b"z" * 32, b"w" * 32, now, now + 43_200_000,
         now, "HalDo Desktop", "u-session-issuer")
    )
    assert inserted_session.rowcount == 1
    assert db.execute(
        "SELECT session_token_hash,csrf_token_hash,expires_at_ms,device_label "
        "FROM sessions WHERE session_id='s-issued-active'"
    ).fetchone() == (b"z" * 32, b"w" * 32, now + 43_200_000, "HalDo Desktop")
    pending_session = db.execute(
        session_insert_sql,
        ("s-issued-pending", b"p" * 32, b"q" * 32, now, now + 43_200_000,
         now, "", "pending-user")
    )
    assert pending_session.rowcount == 0
    suspended_session = db.execute(
        session_insert_sql,
        ("s-issued-suspended", b"x" * 32, b"y" * 32, now, now + 43_200_000,
         now, "", "u-session-suspended")
    )
    assert suspended_session.rowcount == 0
    assert db.execute(
        "SELECT COUNT(*) FROM sessions WHERE user_id IN ('pending-user','u-session-suspended')"
    ).fetchone() == (0,)
    print("PASS the session issuer INSERT..SELECT creates a session only for active, email-verified users.")

    # Email verification issues a one-time destination-bound challenge and activates atomically.
    email_user = "email-verification-user"
    email_address = "haldo@example.test"
    destination_hash = b"d" * 32
    challenge_hash = b"h" * 32
    db.execute(
        "INSERT INTO users(user_id,email_normalized,display_name,account_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        (email_user, email_address, "Email Verification Test", "pending", now, now)
    )
    issue_challenge_sql = (
        "INSERT INTO auth_challenges (challenge_id, challenge_hash, user_id, purpose, "
        "destination_hash, expires_at_ms, created_at_ms) "
        "SELECT ?, ?, u.user_id, 'email_verification', ?, ?, ? FROM users AS u "
        "WHERE u.user_id = ? AND u.email_normalized = ? "
        "AND u.account_status = 'pending' AND u.email_verified_at_ms IS NULL "
        "AND NOT EXISTS (SELECT 1 FROM auth_challenges AS previous "
        "WHERE previous.user_id = u.user_id "
        "AND previous.purpose = 'email_verification' AND previous.created_at_ms > ?)"
    )
    first_issue = db.execute(
        issue_challenge_sql,
        ("email-challenge-1", challenge_hash, destination_hash, now + 1_800_000,
         now, email_user, email_address, now - 60_000)
    )
    assert first_issue.rowcount == 1
    cooldown_issue = db.execute(
        issue_challenge_sql,
        ("email-challenge-2", b"2" * 32, destination_hash, now + 1_800_000,
         now, email_user, email_address, now - 60_000)
    )
    assert cooldown_issue.rowcount == 0, "A pending account must observe the resend cooldown."

    consume_challenge_sql = (
        "UPDATE auth_challenges SET consumed_at_ms = ? "
        "WHERE challenge_hash = ? AND purpose = 'email_verification' "
        "AND consumed_at_ms IS NULL AND expires_at_ms > ? "
        "AND user_id = ? AND destination_hash = ? "
        "AND EXISTS (SELECT 1 FROM users AS u WHERE u.user_id = auth_challenges.user_id "
        "AND u.email_normalized = ? AND u.account_status = 'pending' "
        "AND u.email_verified_at_ms IS NULL)"
    )
    activate_verified_user_sql = (
        "UPDATE users SET email_verified_at_ms = ?, account_status = 'active', updated_at_ms = ? "
        "WHERE user_id = ? AND email_normalized = ? "
        "AND account_status = 'pending' AND email_verified_at_ms IS NULL "
        "AND EXISTS (SELECT 1 FROM auth_challenges AS c "
        "WHERE c.challenge_hash = ? AND c.purpose = 'email_verification' "
        "AND c.consumed_at_ms = ? AND c.user_id = ? AND c.destination_hash = ?)"
    )
    verified_at = now + 2
    with db:
        consumed = db.execute(
            consume_challenge_sql,
            (verified_at, challenge_hash, verified_at, email_user,
             destination_hash, email_address)
        )
        activated = db.execute(
            activate_verified_user_sql,
            (verified_at, verified_at, email_user, email_address,
             challenge_hash, verified_at, email_user, destination_hash)
        )
        assert consumed.rowcount == 1
        assert activated.rowcount == 1
    assert db.execute(
        "SELECT account_status,email_verified_at_ms FROM users WHERE user_id=?",
        (email_user,)
    ).fetchone() == ("active", verified_at)
    assert db.execute(
        "SELECT consumed_at_ms FROM auth_challenges WHERE challenge_hash=?",
        (challenge_hash,)
    ).fetchone() == (verified_at,)
    replay = db.execute(
        consume_challenge_sql,
        (verified_at + 1, challenge_hash, verified_at + 1, email_user,
         destination_hash, email_address)
    )
    assert replay.rowcount == 0, "A consumed email verification challenge must not be reusable."

    # A destination mismatch and an expired challenge cannot consume or activate an account.
    mismatch_user = "email-verification-mismatch"
    db.execute(
        "INSERT INTO users(user_id,email_normalized,display_name,account_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        (mismatch_user, "changed@example.test", "Mismatch Test", "pending", now, now)
    )
    mismatch_hash = b"m" * 32
    db.execute(
        "INSERT INTO auth_challenges(challenge_id,challenge_hash,user_id,purpose,destination_hash,expires_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("email-challenge-mismatch", mismatch_hash, mismatch_user, "email_verification",
         b"o" * 32, now + 1_800_000, now)
    )
    mismatch_consume = db.execute(
        consume_challenge_sql,
        (verified_at, mismatch_hash, verified_at, mismatch_user,
         b"x" * 32, "changed@example.test")
    )
    assert mismatch_consume.rowcount == 0
    assert db.execute(
        "SELECT account_status,email_verified_at_ms FROM users WHERE user_id=?",
        (mismatch_user,)
    ).fetchone() == ("pending", None)

    expired_user = "email-verification-expired"
    expired_hash = b"e" * 32
    db.execute(
        "INSERT INTO users(user_id,email_normalized,display_name,account_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        (expired_user, "expired@example.test", "Expired Test", "pending", now, now)
    )
    db.execute(
        "INSERT INTO auth_challenges(challenge_id,challenge_hash,user_id,purpose,destination_hash,expires_at_ms,created_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("email-challenge-expired", expired_hash, expired_user, "email_verification",
         b"z" * 32, now + 100, now)
    )
    expired_consume = db.execute(
        consume_challenge_sql,
        (now + 100, expired_hash, now + 100, expired_user,
         b"z" * 32, "expired@example.test")
    )
    assert expired_consume.rowcount == 0
    assert db.execute(
        "SELECT account_status,email_verified_at_ms FROM users WHERE user_id=?",
        (expired_user,)
    ).fetchone() == ("pending", None)
    print("PASS email verification uses destination-bound single-use challenges, a resend cooldown and transactional account activation.")

    foreign_key_errors = db.execute("PRAGMA foreign_key_check").fetchall()
    assert not foreign_key_errors, "Foreign-key violations: " + repr(foreign_key_errors)

    print("PASS 16 identity/provider tables and required indexes are created in SQLite/D1-compatible SQL.")
    print("PASS email uniqueness and verification are required before account activation; tenant-owner membership and role invariants are constrained.")
    print("PASS active accounts are required for new sessions and active memberships.")
    print("PASS sessions and API tokens store only 32-byte hashes, not bearer tokens.")
    print("PASS BYOK records require AES-256-GCM envelope-encrypted ciphertext.")
    print("PASS operator credentials are secret references, not plaintext database values.")
    print("PASS provider connections require exact owner/tenant/provider/capability consent and are revoked when consent is revoked.")
    print("PASS tenant-scoped consents require membership and purpose-specific identity/voice consent.")
    print("PASS consent revocation disables profiles and removes sharing access.")
    print("PASS private media, identity profiles and voice profiles are bound to their own tenant/user media and consents.")
    print("PASS personal human portraits, avatar variants and speech/singing voice modes are represented separately.")
    print("PASS private profile defaults are unique per owner and voice mode.")
    print("PASS usage records require tenant membership and idempotency.")
    print("PASS audit events are append-only and cannot be changed or deleted.")
    print("PASS foreign-key integrity.")
    print("HalDo identity schema: 16/16 assertion groups passed.")

if __name__ == "__main__":
    main()
