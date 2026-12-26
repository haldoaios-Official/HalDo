#!/usr/bin/env python3
"""SQLite/D1 contract tests for the durable media-generation job ledger.

This validates schema constraints and trigger behavior only. It does NOT prove
that a production D1 database, Queue, consumer, provider, or Worker endpoint exists.
"""
from pathlib import Path
import sqlite3

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = sorted((ROOT / "migrations").glob("*.sql"))


def expect_integrity_error(connection, statement, params=()):
    try:
        connection.execute(statement, params)
    except sqlite3.IntegrityError:
        return
    raise AssertionError("Expected SQLite integrity constraint failure: " + statement)


def create_job(db, job_id, idempotency, now, provider_id="ace-step", capability_id="music.generate", wrapped_key=b"w" * 40):
    db.execute(
        """INSERT INTO media_generation_jobs(
           job_id,tenant_id,requested_by_user_id,app_id,provider_id,capability_id,
           provider_connection_id,consent_id,request_fingerprint,idempotency_key_hash,
           request_payload_algorithm,request_payload_ciphertext,request_payload_wrapped_key,
           request_payload_nonce,request_payload_key_version,available_at_ms,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        (job_id, "t1", "u1", "music-studio-pro", provider_id, capability_id,
         "pc-music", "consent-music", b"f" * 32, idempotency,
         "AES-256-GCM", b"ciphertext-with-authentication-tag",
         wrapped_key, b"123456789012", "kms-v1",
         now, now, now)
    )


def main():
    assert MIGRATIONS, "No SQL migrations were found."
    db = sqlite3.connect(":memory:")
    db.execute("PRAGMA foreign_keys = ON")
    for migration in MIGRATIONS:
        db.executescript(migration.read_text(encoding="utf-8"))

    now = 1_800_000_000_000
    db.execute(
        """INSERT INTO users(
           user_id,email_normalized,display_name,account_status,email_verified_at_ms,
           created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?)""",
        ("u1", "media@example.test", "Media User", "active", now, now, now)
    )
    db.execute(
        """INSERT INTO tenants(
           tenant_id,tenant_type,display_name,owner_user_id,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?)""",
        ("t1", "personal", "Media User", "u1", now, now)
    )
    db.execute(
        """INSERT INTO consents(
           consent_id,user_id,tenant_id,provider_id,capability_id,purpose,
           data_categories_json,policy_version,granted_at_ms,created_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
        ("consent-music", "u1", "t1", "ace-step", "music.generate",
         "provider-connection", '["prompt","lyrics","audio_output"]',
         "media-v1", now, now)
    )
    db.execute(
        """INSERT INTO provider_connections(
           connection_id,tenant_id,created_by_user_id,consent_id,provider_id,
           capability_id,credential_kind,connection_status,operator_secret_ref,
           created_at_ms,last_tested_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?)""",
        ("pc-music", "t1", "u1", "consent-music", "ace-step", "music.generate",
         "operator_secret", "verified", "ACE_STEP_API_KEY", now, now)
    )

    job_columns = {
        row[1] for row in db.execute("PRAGMA table_info(media_generation_jobs)")
    }
    assert {
        "request_payload_ciphertext", "request_payload_wrapped_key",
        "request_payload_nonce", "request_payload_key_version",
        "request_payload_wrapping_algorithm",
        "request_fingerprint", "idempotency_key_hash"
    } <= job_columns
    assert {
        "processing_lease_owner", "processing_lease_token_hash",
        "processing_lease_expires_at_ms", "provider_poll_attempts",
        "last_provider_poll_at_ms", "provider_submission_started_at_ms"
    } <= job_columns
    assert not ({"prompt", "lyrics", "raw_request_json", "request_payload"} & job_columns)
    try:
        create_job(db, "job-bad-key-wrap", b"w" * 32, now + 4, wrapped_key=b"x" * 39)
    except sqlite3.IntegrityError:
        pass
    else:
        raise AssertionError("A non-AES-KW-sized wrapped 256-bit DEK must be rejected.")
    outbox_columns = {
        row[1] for row in db.execute("PRAGMA table_info(media_generation_outbox)")
    }
    assert "consumed_at_ms" in outbox_columns
    assert not ({"payload", "prompt", "lyrics", "provider_secret", "signed_url"} & outbox_columns)

    create_job(db, "job-success", b"k" * 32, now + 1)
    assert db.execute(
        "SELECT request_payload_wrapping_algorithm FROM media_generation_jobs WHERE job_id='job-success'"
    ).fetchone() == ("AES-KW",)
    dispatch = db.execute(
        """SELECT event_type,status,sequence_no FROM media_generation_outbox
           WHERE job_id='job-success'"""
    ).fetchall()
    assert dispatch == [("dispatch", "pending", 1)], "A job and its dispatch event must be committed together."

    pending_event = db.execute(
        "SELECT event_id FROM media_generation_outbox WHERE job_id='job-success'"
    ).fetchone()[0]
    expect_integrity_error(
        db,
        "UPDATE media_generation_outbox SET consumed_at_ms=? WHERE event_id=?",
        (now + 2, pending_event)
    )
    db.execute(
        """UPDATE media_generation_outbox SET status='leased',lease_owner='consumer-1',
           lease_token_hash=?,lease_expires_at_ms=?,updated_at_ms=? WHERE event_id=?""",
        (b"l" * 32, now + 90_000, now + 2, pending_event)
    )
    db.execute(
        """UPDATE media_generation_outbox SET status='delivered',lease_owner=NULL,
           lease_token_hash=NULL,lease_expires_at_ms=NULL,finalized_at_ms=?,updated_at_ms=?
           WHERE event_id=?""",
        (now + 3, now + 3, pending_event)
    )
    db.execute(
        "UPDATE media_generation_outbox SET consumed_at_ms=? WHERE event_id=?",
        (now + 4, pending_event)
    )
    expect_integrity_error(
        db,
        "UPDATE media_generation_outbox SET consumed_at_ms=NULL WHERE event_id=?",
        (pending_event,)
    )

    expect_integrity_error(
        db,
        """INSERT INTO media_generation_jobs(
           job_id,tenant_id,requested_by_user_id,app_id,provider_id,capability_id,
           provider_connection_id,consent_id,request_fingerprint,idempotency_key_hash,
           request_payload_algorithm,request_payload_ciphertext,request_payload_wrapped_key,
           request_payload_nonce,request_payload_key_version,available_at_ms,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("job-bad-envelope", "t1", "u1", "music-studio-pro", "ace-step", "music.generate",
         "pc-music", "consent-music", b"f" * 32, b"z" * 32,
         "AES-256-GCM", b"short", b"wrapped-key", b"123456789012", "kms-v1",
         now + 2, now + 2, now + 2)
    )
    expect_integrity_error(
        db,
        """INSERT INTO media_generation_jobs(
           job_id,tenant_id,requested_by_user_id,app_id,provider_id,capability_id,
           provider_connection_id,consent_id,request_fingerprint,idempotency_key_hash,
           request_payload_algorithm,request_payload_ciphertext,request_payload_wrapped_key,
           request_payload_nonce,request_payload_key_version,available_at_ms,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("job-bad-scope", "t1", "u1", "music-studio-pro", "openai", "music.generate",
         "pc-music", "consent-music", b"g" * 32, b"h" * 32,
         "AES-256-GCM", b"ciphertext-with-authentication-tag",
         b"wrapped-key", b"123456789012", "kms-v1",
         now + 2, now + 2, now + 2)
    )
    expect_integrity_error(
        db,
        """INSERT INTO media_generation_jobs(
           job_id,tenant_id,requested_by_user_id,app_id,provider_id,capability_id,
           provider_connection_id,consent_id,request_fingerprint,idempotency_key_hash,
           request_payload_algorithm,request_payload_ciphertext,request_payload_wrapped_key,
           request_payload_nonce,request_payload_key_version,available_at_ms,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("job-duplicate-key", "t1", "u1", "music-studio-pro", "ace-step", "music.generate",
         "pc-music", "consent-music", b"x" * 32, b"k" * 32,
         "AES-256-GCM", b"ciphertext-with-authentication-tag",
         b"wrapped-key", b"123456789012", "kms-v1",
         now + 3, now + 3, now + 3)
    )

    expect_integrity_error(
        db,
        "UPDATE media_generation_jobs SET status='succeeded' WHERE job_id='job-success'"
    )
    db.execute(
        """UPDATE media_generation_jobs SET status='dispatching',updated_at_ms=?
           WHERE job_id='job-success'""",
        (now + 2,)
    )
    db.execute(
        """UPDATE media_generation_jobs
           SET status='running',attempt_count=1,provider_task_ref='ace-task-001',
               submitted_at_ms=?,started_at_ms=?,updated_at_ms=?
           WHERE job_id='job-success'""",
        (now + 3, now + 3, now + 3)
    )

    db.execute(
        """INSERT INTO private_media(
           media_id,tenant_id,owner_user_id,object_key,media_kind,mime_type,
           byte_size,sha256_hex,encryption_version,created_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?)""",
        ("audio-job-success", "t1", "u1", "private/t1/u1/job-success/audio",
         "audio_sample", "audio/mpeg", 1024, "a" * 64, "R2-AES256-GCM-v1", now + 4)
    )
    db.execute(
        """UPDATE media_generation_jobs
           SET status='succeeded',output_media_id='audio-job-success',
               output_media_kind='audio_sample',completed_at_ms=?,updated_at_ms=?
           WHERE job_id='job-success'""",
        (now + 5, now + 5)
    )
    success_state = db.execute(
        """SELECT status,output_media_id,output_media_kind,attempt_count
           FROM media_generation_jobs WHERE job_id='job-success'"""
    ).fetchone()
    assert success_state == ("succeeded", "audio-job-success", "audio_sample", 1)

    dispatch_id = db.execute(
        """SELECT event_id FROM media_generation_outbox
           WHERE job_id='job-success' AND event_type='dispatch'"""
    ).fetchone()[0]
    db.execute(
        """UPDATE media_generation_outbox
           SET status='leased',delivery_attempts=1,lease_owner='dispatcher-1',
               lease_token_hash=?,lease_expires_at_ms=?,updated_at_ms=?
           WHERE event_id=?""",
        (b"l" * 32, now + 10_000, now + 6, dispatch_id)
    )
    db.execute(
        """UPDATE media_generation_outbox
           SET status='delivered',lease_owner=NULL,lease_token_hash=NULL,
               lease_expires_at_ms=NULL,finalized_at_ms=?,updated_at_ms=?
           WHERE event_id=?""",
        (now + 7, now + 7, dispatch_id)
    )
    expect_integrity_error(
        db,
        "UPDATE media_generation_outbox SET status='pending' WHERE event_id=?",
        (dispatch_id,)
    )
    expect_integrity_error(
        db,
        "UPDATE media_generation_jobs SET status='queued' WHERE job_id='job-success'"
    )
    expect_integrity_error(
        db,
        "UPDATE media_generation_jobs SET request_payload_wrapping_algorithm='RSA-OAEP' WHERE job_id='job-success'"
    )
    print("PASS encrypted request envelope, owner/tenant/provider/consent scope and idempotency constraints.")
    print("PASS atomic job-to-outbox insertion, leasing, acknowledgement and immutable terminal state.")
    print("PASS successful jobs require a same-owner private media record with a verified output reference.")

    # A processing lease is all-or-nothing, hash-only, and may not survive a
    # terminal state. Poll counters and provider timestamps are monotonic.
    create_job(db, "job-consumer-lease", b"q" * 32, now + 30)
    expect_integrity_error(
        db,
        "UPDATE media_generation_jobs SET processing_lease_token_hash=NULL WHERE job_id='job-consumer-lease'"
    )
    db.execute(
        """UPDATE media_generation_jobs
           SET status='dispatching',processing_lease_owner='consumer-1',
               processing_lease_token_hash=?,processing_lease_expires_at_ms=?,
               provider_poll_attempts=1,last_provider_poll_at_ms=?,updated_at_ms=?
           WHERE job_id='job-consumer-lease'""",
        (b"c" * 32, now + 90_000, now + 31, now + 31)
    )
    expect_integrity_error(
        db,
        "UPDATE media_generation_jobs SET provider_poll_attempts=0 WHERE job_id='job-consumer-lease'"
    )
    expect_integrity_error(
        db,
        "UPDATE media_generation_jobs SET last_provider_poll_at_ms=? WHERE job_id='job-consumer-lease'",
        (now + 30,)
    )
    expect_integrity_error(
        db,
        """UPDATE media_generation_jobs
           SET status='failed',failure_code='provider_timeout',completed_at_ms=?,
               processing_lease_owner='consumer-1'
           WHERE job_id='job-consumer-lease'""",
        (now + 32,)
    )

    # The exact moment a provider submission starts is immutable. It separates
    # a retryable pre-submit crash from an ambiguous post-submit crash.
    create_job(db, "job-submit-boundary", b"s" * 32, now + 40)
    db.execute(
        """UPDATE media_generation_jobs SET status='dispatching',
           provider_submission_started_at_ms=?,updated_at_ms=?
           WHERE job_id='job-submit-boundary'""",
        (now + 41, now + 41)
    )
    expect_integrity_error(
        db,
        "UPDATE media_generation_jobs SET provider_submission_started_at_ms=? WHERE job_id='job-submit-boundary'",
        (now + 42,)
    )
    print("PASS outbox consumer acknowledgement is allowed only after delivery and is irreversible.")
    print("PASS durable consumer processing leases are complete, hash-only, monotonic and terminal-safe.")
    print("PASS provider submission boundary is immutable for safe crash recovery and duplicate prevention.")


    create_job(db, "job-retry", b"r" * 32, now + 20)
    first_retry_event = db.execute(
        """SELECT event_id FROM media_generation_outbox
           WHERE job_id='job-retry' AND event_type='dispatch' AND sequence_no=1"""
    ).fetchone()[0]
    db.execute(
        """UPDATE media_generation_outbox
           SET status='leased',delivery_attempts=1,lease_owner='dispatcher-retry',
               lease_token_hash=?,lease_expires_at_ms=?,updated_at_ms=?
           WHERE event_id=?""",
        (b"m" * 32, now + 30_000, now + 21, first_retry_event)
    )
    db.execute(
        """UPDATE media_generation_outbox
           SET status='delivered',lease_owner=NULL,lease_token_hash=NULL,
               lease_expires_at_ms=NULL,finalized_at_ms=?,updated_at_ms=?
           WHERE event_id=?""",
        (now + 22, now + 22, first_retry_event)
    )
    db.execute(
        """UPDATE media_generation_jobs SET status='dispatching',updated_at_ms=?
           WHERE job_id='job-retry'""",
        (now + 23,)
    )
    db.execute(
        """UPDATE media_generation_jobs
           SET status='running',attempt_count=1,provider_task_ref='ace-task-retry-001',
               submitted_at_ms=?,started_at_ms=?,updated_at_ms=?
           WHERE job_id='job-retry'""",
        (now + 24, now + 24, now + 24)
    )
    # Leave available_at_ms at the original request time. The retry trigger must
    # clamp the next outbox event to updated_at_ms instead of creating a stale event.
    db.execute(
        """UPDATE media_generation_jobs SET status='queued',updated_at_ms=?
           WHERE job_id='job-retry'""",
        (now + 28,)
    )
    retry_events = db.execute(
        """SELECT event_type,sequence_no,status,available_at_ms,created_at_ms
           FROM media_generation_outbox WHERE job_id='job-retry'
           ORDER BY sequence_no"""
    ).fetchall()
    assert retry_events == [
        ("dispatch", 1, "delivered", now + 20, now + 20),
        ("dispatch", 2, "pending", now + 28, now + 28)
    ], "A retry must receive a fresh, time-valid outbox sequence."
    print("PASS retries create a new dispatch sequence and clamp stale availability to the retry time.")

    create_job(db, "job-cancel", b"c" * 32, now + 20)
    db.execute(
        "UPDATE consents SET revoked_at_ms=? WHERE consent_id='consent-music'",
        (now + 21,)
    )
    cancel_state = db.execute(
        """SELECT status,cancel_reason_code,cancel_requested_at_ms
           FROM media_generation_jobs WHERE job_id='job-cancel'"""
    ).fetchone()
    assert cancel_state == ("cancel_requested", "consent_revoked", now + 21)
    outbox_state = db.execute(
        """SELECT event_type,status FROM media_generation_outbox
           WHERE job_id='job-cancel' ORDER BY event_type"""
    ).fetchall()
    assert outbox_state == [("cancel", "pending"), ("dispatch", "superseded")]
    db.execute(
        """UPDATE media_generation_jobs
           SET status='cancelled',completed_at_ms=?,updated_at_ms=?
           WHERE job_id='job-cancel'""",
        (now + 22, now + 22)
    )
    assert db.execute(
        "SELECT status FROM media_generation_jobs WHERE job_id='job-cancel'"
    ).fetchone() == ("cancelled",)
    expect_integrity_error(
        db,
        """INSERT INTO media_generation_jobs(
           job_id,tenant_id,requested_by_user_id,app_id,provider_id,capability_id,
           provider_connection_id,consent_id,request_fingerprint,idempotency_key_hash,
           request_payload_algorithm,request_payload_ciphertext,request_payload_wrapped_key,
           request_payload_nonce,request_payload_key_version,available_at_ms,created_at_ms,updated_at_ms
           ) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)""",
        ("job-after-revoke", "t1", "u1", "music-studio-pro", "ace-step", "music.generate",
         "pc-music", "consent-music", b"r" * 32, b"s" * 32,
         "AES-256-GCM", b"ciphertext-with-authentication-tag",
         b"wrapped-key", b"123456789012", "kms-v1",
         now + 23, now + 23, now + 23)
    )
    print("PASS consent revocation cancels queued jobs, supersedes stale dispatch, emits cancellation and blocks new jobs.")

    expect_integrity_error(
        db,
        "DELETE FROM media_generation_jobs WHERE job_id='job-success'"
    )
    expect_integrity_error(
        db,
        "DELETE FROM media_generation_outbox WHERE job_id='job-success'"
    )
    foreign_key_errors = db.execute("PRAGMA foreign_key_check").fetchall()
    assert not foreign_key_errors, "Foreign-key violations: " + repr(foreign_key_errors)
    print("PASS job/outbox retention and foreign-key integrity.")
    print("HalDo media job ledger: 10/10 assertion groups passed.")


if __name__ == "__main__":
    main()
