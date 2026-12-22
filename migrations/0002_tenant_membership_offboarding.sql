-- Tenant-scoped offboarding: retire only grants owned by the removed member.
-- Keep account-wide sessions and memberships in other tenants independent.
-- This is a new migration; migrations/0001_identity_sessions.sql remains immutable.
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
