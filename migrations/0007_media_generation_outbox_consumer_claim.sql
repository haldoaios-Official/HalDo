-- Persist consumer acknowledgement independently from Queue delivery.
-- A Queue is at-least-once: a delayed duplicate must not reclaim a job after
-- its earlier processing lease has been released and a later poll was queued.
ALTER TABLE media_generation_outbox
  ADD COLUMN consumed_at_ms INTEGER
    CHECK(consumed_at_ms IS NULL OR consumed_at_ms >= created_at_ms);

CREATE INDEX IF NOT EXISTS idx_media_generation_outbox_consumer_ready
  ON media_generation_outbox(consumed_at_ms, status, available_at_ms, created_at_ms);

CREATE TRIGGER IF NOT EXISTS trg_media_generation_outbox_consumed_once
BEFORE UPDATE OF consumed_at_ms ON media_generation_outbox
FOR EACH ROW
WHEN (OLD.consumed_at_ms IS NOT NULL AND NEW.consumed_at_ms IS NOT OLD.consumed_at_ms)
  OR (OLD.consumed_at_ms IS NULL AND NEW.consumed_at_ms IS NOT NULL
    AND OLD.status NOT IN ('leased','delivered'))
BEGIN
  SELECT RAISE(ABORT, 'media_generation_outbox_consumer_ack_is_irreversible');
END;
