-- Each user has at most one non-deleted personal tenant.
-- The existing tenant insert trigger creates its active owner membership
-- inside the same D1 transaction as account verification.
CREATE UNIQUE INDEX IF NOT EXISTS idx_tenants_one_personal_per_owner
  ON tenants(owner_user_id)
  WHERE tenant_type = 'personal' AND tenant_status <> 'deleted';
