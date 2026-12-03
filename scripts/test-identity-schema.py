#!/usr/bin/env python3
"""Exercise the HalDo identity D1 migration against SQLite in memory.

This validates DDL, foreign keys, unique credentials and one-time challenge /
recovery-code state transitions. It does NOT provision D1 or prove Cloudflare
runtime deployment compatibility.
"""
from pathlib import Path
import sqlite3

ROOT = Path(__file__).resolve().parents[1]
MIGRATION = ROOT / "migrations" / "0001_identity_sessions.sql"
SQL = MIGRATION.read_text(encoding="utf-8")

db = sqlite3.connect(":memory:")
db.execute("PRAGMA foreign_keys = ON")
db.executescript(SQL)

expected = {
    "users",
    "webauthn_credentials",
    "webauthn_challenges",
    "sessions",
    "recovery_codes",
    "auth_rate_limits",
}
tables = {
    row[0]
    for row in db.execute(
        "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'"
    )
}
assert expected <= tables, f"Missing tables: {sorted(expected - tables)}"
print("PASS D1 identity migration creates all six required tables.")

now = 1_800_000_000_000
user_id = "haldo-user-test-0001"
db.execute(
    "INSERT INTO users (id, display_name, role, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
    (user_id, "HalDo Test", "owner", "active", now, now),
)
db.execute(
    "INSERT INTO webauthn_credentials "
    "(id, user_id, credential_id, public_key, sign_count, created_at) "
    "VALUES (?, ?, ?, ?, ?, ?)",
    ("credential-test-0001", user_id, "credential-id-test", b"public-key-only", 0, now),
)
db.execute(
    "INSERT INTO webauthn_challenges "
    "(challenge_hash, purpose, user_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
    ("c" * 64, "authentication", user_id, now, now + 60_000),
)
db.execute(
    "INSERT INTO sessions "
    "(session_token_hash, user_id, csrf_token_hash, created_at, last_seen_at, expires_at) "
    "VALUES (?, ?, ?, ?, ?, ?)",
    ("s" * 64, user_id, "c" * 64, now, now, now + 3_600_000),
)
db.execute(
    "INSERT INTO recovery_codes (id, user_id, code_hash, created_at) VALUES (?, ?, ?, ?)",
    ("recovery-test-0001", user_id, "r" * 64, now),
)
db.execute(
    "INSERT INTO auth_rate_limits "
    "(subject_hash, action, window_started_at, attempt_count, updated_at) "
    "VALUES (?, ?, ?, ?, ?)",
    ("i" * 64, "login", now, 1, now),
)
print("PASS User, credential, challenge, hashed session metadata, recovery code and rate-limit rows satisfy the schema.")

try:
    db.execute(
        "INSERT INTO webauthn_credentials "
        "(id, user_id, credential_id, public_key, sign_count, created_at) "
        "VALUES (?, ?, ?, ?, ?, ?)",
        ("credential-test-0002", user_id, "credential-id-test", b"duplicate", 0, now),
    )
    raise AssertionError("Duplicate WebAuthn credential IDs must be rejected.")
except sqlite3.IntegrityError:
    print("PASS Duplicate WebAuthn credential IDs are rejected.")

try:
    db.execute(
        "INSERT INTO webauthn_challenges "
        "(challenge_hash, purpose, user_id, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
        ("e" * 64, "registration", user_id, now, now),
    )
    raise AssertionError("Challenge expiry must be after creation.")
except sqlite3.IntegrityError:
    print("PASS Invalid and immediately expired challenge rows are rejected.")

db.execute(
    "UPDATE webauthn_challenges SET consumed_at = ? WHERE challenge_hash = ? AND consumed_at IS NULL AND expires_at > ?",
    (now + 10, "c" * 64, now + 10),
)
assert db.execute(
    "SELECT consumed_at FROM webauthn_challenges WHERE challenge_hash = ?",
    ("c" * 64,),
).fetchone()[0] == now + 10
try:
    db.execute(
        "UPDATE webauthn_challenges SET consumed_at = ? WHERE challenge_hash = ?",
        (now + 20, "c" * 64),
    )
    raise AssertionError("A consumed challenge must never be consumed again.")
except sqlite3.IntegrityError:
    print("PASS A WebAuthn challenge can transition to consumed only once.")

db.execute(
    "UPDATE recovery_codes SET consumed_at = ? WHERE code_hash = ? AND consumed_at IS NULL",
    (now + 10, "r" * 64),
)
try:
    db.execute(
        "UPDATE recovery_codes SET consumed_at = ? WHERE code_hash = ?",
        (now + 20, "r" * 64),
    )
    raise AssertionError("A consumed recovery code must never be consumed again.")
except sqlite3.IntegrityError:
    print("PASS A recovery code can transition to consumed only once.")

assert db.execute("PRAGMA foreign_key_check").fetchall() == []
print("PASS Foreign-key integrity is clean.")
print("HalDo identity migration: 6/6 test groups passed.")
