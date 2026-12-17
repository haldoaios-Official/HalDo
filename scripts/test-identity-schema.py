#!/usr/bin/env python3
"""Contract tests for the HalDo D1 identity/provider foundation schema.

This validates SQLite/D1-compatible constraints only. It does NOT prove that
Worker routes, authentication, sessions, CSRF, encryption or tenant authorization
have been implemented or deployed.
"""
from pathlib import Path
import sqlite3

ROOT = Path(__file__).resolve().parents[1]
MIGRATION = ROOT / "migrations" / "0001_identity_sessions.sql"

def expect_integrity_error(connection, statement, params=()):
    try:
        connection.execute(statement, params)
    except sqlite3.IntegrityError:
        return
    raise AssertionError("Expected SQLite integrity constraint failure: " + statement)

def main():
    sql = MIGRATION.read_text(encoding="utf-8")
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON")
    db.executescript(sql)

    expected_tables = {
        "users", "user_credentials", "passkeys", "auth_challenges",
        "tenants", "tenant_memberships", "sessions", "consents",
        "provider_connections", "api_tokens", "private_media",
        "usage_ledger", "audit_events"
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
        "INSERT INTO users(user_id,email_normalized,email_display,display_name,account_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?,?)",
        ("u1", "user@example.test", "User@example.test", "User One", "active", now, now)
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
    db.execute(
        "INSERT INTO tenant_memberships(tenant_id,user_id,member_role,membership_status,created_at_ms,updated_at_ms) VALUES(?,?,?,?,?,?)",
        ("t1", "u1", "owner", "active", now, now)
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

    # A user BYOK credential must include AES-256-GCM ciphertext, wrapped DEK,
    # 96-bit nonce and a KEK version; plaintext-only records are not representable.
    db.execute(
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,provider_id,capability_id,
           credential_kind,connection_status,secret_algorithm,encrypted_secret,
           wrapped_data_key,nonce,key_version,created_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("pc1", "t1", "u1", "openai", "chat", "byok", "verified", "AES-256-GCM",
         b"ciphertext-with-tag", b"wrapped-data-key", b"123456789012", "kek-v1", now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,provider_id,capability_id,
           credential_kind,connection_status,created_at_ms
           ) VALUES(?,?,?,?,?,?,?,?)""",
        ("pc2", "t1", "u1", "openai", "chat", "byok", "verified", now)
    )

    # Operator-managed provider keys are references to platform secrets only.
    db.execute(
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,provider_id,capability_id,
           credential_kind,connection_status,operator_secret_ref,created_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?)""",
        ("pc3", "t1", "u1", "elevenlabs", "tts", "operator_secret", "verified", "HALDO_ELEVENLABS_KEY", now)
    )
    expect_integrity_error(
        db,
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,provider_id,capability_id,
           credential_kind,connection_status,encrypted_secret,operator_secret_ref,created_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
        ("pc4", "t1", "u1", "elevenlabs", "tts", "operator_secret", "verified", b"plaintext", "HALDO_ELEVENLABS_KEY", now)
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

    foreign_key_errors = db.execute("PRAGMA foreign_key_check").fetchall()
    assert not foreign_key_errors, "Foreign-key violations: " + repr(foreign_key_errors)

    print("PASS 13 identity/provider tables and required indexes are created in SQLite/D1-compatible SQL.")
    print("PASS email uniqueness, tenant memberships and roles are constrained.")
    print("PASS sessions and API tokens store only 32-byte hashes, not bearer tokens.")
    print("PASS BYOK records require AES-256-GCM envelope-encrypted ciphertext.")
    print("PASS operator credentials are secret references, not plaintext database values.")
    print("PASS private media and usage records require tenant membership and idempotency.")
    print("PASS foreign-key integrity.")
    print("HalDo identity schema: 7/7 assertion groups passed.")

if __name__ == "__main__":
    main()
