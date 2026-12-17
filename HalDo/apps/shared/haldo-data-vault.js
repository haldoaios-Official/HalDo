  function isUnlocked() {
    return sessionKeys.has(VAULT_ID);
  }

  function lock() {
    var removed = sessionKeys.delete(VAULT_ID);
    if (removed) emitAudit('vault-lock', 'success', 'encrypted-vault', 0);
    return removed;
  }

  function lockAll() {
    var count = sessionKeys.size;
    sessionKeys.clear();
    if (count) emitAudit('vault-lock-all', 'success', 'encrypted-vault', count);
    return count;
  }
