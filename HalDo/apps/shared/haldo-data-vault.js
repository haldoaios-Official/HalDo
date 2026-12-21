/* ================================================================
   HALDO AI OS PRO MAX — shared encrypted DataVault
   Local-only encrypted IndexedDB vault, AES-GCM-256, PBKDF2-SHA-256; per-app namespace guard.
   Passphrases are never persisted; CryptoKeys live in memory only.
   This service is separate from the Arztbuch vault; it never migrates or reads Arztbuch records.
   ================================================================ */
(function (window, document) {
  'use strict';

  var H = window.HalDo = window.HalDo || {};
  var VERSION = '1.0.0';
  var DB_NAME = 'haldo_datavault_v1';
  var DB_VERSION = 1;
  var VAULT_ID = 'primary';
  var DELETION_GENERATION_ID = '__haldo_datavault_deletion_generation_v1__';
  var CHECK_ID = '__haldo_datavault_key_check_v1__';
  var BACKUP_FORMAT = 'HalDoDataVaultEncryptedBackup';
  var ITERATIONS = 310000;
  var MAX_RECORD_BYTES = 2 * 1024 * 1024;
  var MAX_BACKUP_BYTES = 25 * 1024 * 1024;
  var MAX_RECORDS = 5000;
  var encoder = new TextEncoder();
  var decoder = new TextDecoder('utf-8', { fatal: true });
  var sessionKeys = new Map();
  var sessionGenerations = new Map();
  // Invalidates asynchronous unlocks when a manual, remote or page-lifecycle lock occurs.
  var lockEpoch = 0;
  // Blocks new create/unlock operations while an atomic deletion is in flight.
  var vaultDeletionInProgress = false;
  // Changes whenever a deletion starts, even if it finishes before a pending create resumes.
  var vaultDeletionEpoch = 0;
  // Tracks concurrent same-origin deletion operations independently. A failed operation
  // must not release the gate while another tab is still deleting the same vault.
  var activeDeletionIds = new Set();
  // Startup-query requesters need a terminal relay if the original broadcast predates their tab.
  var deletionQueryWaiters = new Map();
  // Identifies this tab so deletion-state handshakes can target late-opening tabs.
  var lockClientId = 'tab-' + (window.crypto && window.crypto.randomUUID
    ? window.crypto.randomUUID()
    : Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10));
  var lockChannel = null;
  var dbPromise = null;
  // Read/write transactions tied to the active key are aborted when the vault locks.
  var guardedWriteTransactions = new Set();
  var APP_ID = 'data-vault';
  var ROOT_PREFIX = 'hdv1-';

  function secureCryptoAvailable() {
    return !!(window.isSecureContext && window.crypto && window.crypto.subtle &&
      window.crypto.getRandomValues && window.indexedDB);
  }

  function assertSecureRuntime() {
    if (!secureCryptoAvailable()) {
      throw new Error('HalDo DataVault benötigt HTTPS oder localhost, IndexedDB und Web Crypto.');
    }
  }

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function normalizePassphrase(value) {
    if (typeof value !== 'string') throw new TypeError('Bitte eine Passphrase eingeben.');
    var passphrase = value.normalize ? value.normalize('NFKC') : value;
    if (passphrase.length < 12) throw new Error('Die Passphrase muss mindestens 12 Zeichen enthalten.');
    if (passphrase.length > 200) throw new Error('Die Passphrase darf höchstens 200 Zeichen enthalten.');
    return passphrase;
  }

  function base64(bytes) {
    var output = '';
    var chunk = 0x8000;
    for (var i = 0; i < bytes.length; i += chunk) {
      output += String.fromCharCode.apply(null, bytes.subarray(i, Math.min(i + chunk, bytes.length)));
    }
    return window.btoa(output);
  }

  function unbase64(value, maxBytes) {
    if (typeof value !== 'string' || value.length > Math.ceil((maxBytes || MAX_BACKUP_BYTES) * 4 / 3) + 8) {
      throw new Error('Ungültige verschlüsselte Backup-Daten.');
    }
    var raw;
    try { raw = window.atob(value); } catch (_) { throw new Error('Ungültige Base64-Daten im Backup.'); }
    if (raw.length > (maxBytes || MAX_BACKUP_BYTES)) throw new Error('Backup-Daten überschreiten das Limit.');
    var bytes = new Uint8Array(raw.length);
    for (var i = 0; i < raw.length; i += 1) bytes[i] = raw.charCodeAt(i);
    return bytes;
  }

  function randomBytes(length) {
    var value = new Uint8Array(length);
    window.crypto.getRandomValues(value);
    return value;
  }

  function randomId() {
    if (window.crypto.randomUUID) return window.crypto.randomUUID();
    return Array.prototype.map.call(randomBytes(16), function (byte) {
      return byte.toString(16).padStart(2, '0');
    }).join('');
  }

  function validateRecordId(id) {
    if (typeof id !== 'string' || !/^[a-f0-9-]{16,64}$/i.test(id)) {
      throw new Error('Ungültige Datensatzkennung.');
    }
    return id;
  }

  function keyFor(id) {
    return VAULT_ID + ':' + validateRecordId(id);
  }

  // Storage metadata (database key, vault ID, random record ID, app namespace,
  // AES-GCM IV and timestamps) remains visible for lookup and listing.
  // Names, case details, titles and note content stay inside the AES-GCM payload.
  function normalizeAppId(value) {
    if (value == null || value === '') return 'general';
    if (typeof value !== 'string' || !/^[a-z0-9][a-z0-9-]{0,63}$/.test(value)) {
      throw new Error('Ungültiger App-Namespace für den DataVault-Datensatz.');
    }
    return value;
  }

  function aadFor(recordId) {
    return encoder.encode(DB_NAME + '|' + DB_VERSION + '|' + VAULT_ID + '|' + recordId);
  }

  function deriveKey(passphrase, salt) {
    var pass = normalizePassphrase(passphrase);
    return window.crypto.subtle.importKey(
      'raw',
      encoder.encode(pass),
      'PBKDF2',
      false,
      ['deriveKey']
    ).then(function (baseKey) {
      return window.crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: salt, iterations: ITERATIONS, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt', 'decrypt']
      );
    });
  }

  function openDb() {
    assertSecureRuntime();
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      var request;
      try { request = window.indexedDB.open(DB_NAME, DB_VERSION); }
      catch (error) { reject(error); return; }
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains('vaults')) {
          db.createObjectStore('vaults', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('records')) {
          var store = db.createObjectStore('records', { keyPath: 'key' });
          store.createIndex('vaultId', 'vaultId', { unique: false });
        }
      };
      request.onsuccess = function () {
        var db = request.result;
        db.onversionchange = function () {
          try { db.close(); } catch (_) {}
          dbPromise = null;
        };
        resolve(db);
      };
      request.onerror = function () {
        dbPromise = null;
        reject(request.error || new Error('IndexedDB konnte nicht geöffnet werden.'));
      };
      request.onblocked = function () {
        dbPromise = null;
        reject(new Error('Eine andere HalDo DataVault-Verbindung blockiert die Datenbankaktualisierung.'));
      };
    });
    return dbPromise;
  }

  function idbGet(storeName, key) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction([storeName], 'readonly');
        var request = tx.objectStore(storeName).get(key);
        request.onsuccess = function () { resolve(request.result || null); };
        request.onerror = function () { reject(request.error || new Error('IndexedDB-Lesevorgang fehlgeschlagen.')); };
        tx.onerror = function () { reject(tx.error || new Error('IndexedDB-Lesetransaktion fehlgeschlagen.')); };
      });
    });
  }

  function idbGetAll(storeName) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction([storeName], 'readonly');
        var request = tx.objectStore(storeName).getAll();
        request.onsuccess = function () { resolve(request.result || []); };
        request.onerror = function () { reject(request.error || new Error('IndexedDB-Lesevorgang fehlgeschlagen.')); };
        tx.onerror = function () { reject(tx.error || new Error('IndexedDB-Lesetransaktion fehlgeschlagen.')); };
      });
    });
  }

  function idbCountByVault() {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx = db.transaction(['records'], 'readonly');
        var request = tx.objectStore('records').index('vaultId').count(VAULT_ID);
        request.onsuccess = function () { resolve(request.result || 0); };
        request.onerror = function () { reject(request.error || new Error('IndexedDB-Zählung fehlgeschlagen.')); };
        tx.onerror = function () { reject(tx.error || new Error('IndexedDB-Zähltransaktion fehlgeschlagen.')); };
      });
    });
  }

  function guardedWriteIsCurrent(guard) {
    if (!guard) return true;
    if (typeof guard.epoch === 'number' && lockEpoch !== guard.epoch) return false;
    if (typeof guard.deletionEpoch === 'number' && vaultDeletionEpoch !== guard.deletionEpoch) return false;
    if (guard.requireSessionKey && sessionKeys.get(VAULT_ID) !== guard.key) return false;
    return true;
  }

  function abortGuardedWriteTransactions() {
    Array.from(guardedWriteTransactions).forEach(function (tx) {
      try { tx.abort(); } catch (_) {}
    });
  }

  function idbWrite(storeNames, callback, guard) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        if (!guardedWriteIsCurrent(guard)) {
          reject(new Error(guard && guard.errorMessage || 'Der Tresor wurde während des Schreibens gesperrt.'));
          return;
        }
        var tx;
        try {
          tx = db.transaction(storeNames, 'readwrite');
        } catch (error) {
          reject(error);
          return;
        }
        var trackGuardedWrite = !!guard && guard.trackForLock !== false;
        if (trackGuardedWrite) guardedWriteTransactions.add(tx);
        tx.oncomplete = function () {
          if (trackGuardedWrite) guardedWriteTransactions.delete(tx);
          resolve(true);
        };
        tx.onerror = function () {
          // IndexedDB emits the transaction error before its abort event. Do not
          // reject here: a domain-specific abort reason may be attached by the
          // request handler and is only final once the transaction has aborted.
          tx.__haldoRequestError = tx.error || new Error('IndexedDB-Schreibvorgang fehlgeschlagen.');
        };
        tx.onabort = function () {
          if (trackGuardedWrite) guardedWriteTransactions.delete(tx);
          reject(tx.__haldoAbortError || tx.__haldoRequestError || tx.error || new Error(guard && guard.errorMessage || 'IndexedDB-Schreibvorgang wurde abgebrochen.'));
        };
        try {
          callback(tx);
          if (!guardedWriteIsCurrent(guard)) {
            try { tx.abort(); } catch (_) {}
          }
        } catch (error) {
          try { tx.abort(); } catch (_) {}
          reject(error);
        }
      });
    });
  }

  function emitAudit(action, status, resourceType, count) {
    try {
      if (H.AICore && H.AICore.events && typeof H.AICore.events.emit === 'function') {
        H.AICore.events.emit('datavault:operation', {
          appId: APP_ID,
          action: action,
          status: status,
          resourceType: resourceType,
          source: 'datavault-core',
          count: typeof count === 'number' ? count : 0
        });
      }
    } catch (error) {
      console.warn('[HalDo v180] Audit-Metadaten konnten nicht publiziert werden:', error);
    }
  }

  function getVaultMeta() {
    return idbGet('vaults', VAULT_ID);
  }

  function readDeletionGeneration(record) {
    if (!record) return 0;
    var generation = record.generation;
    if (typeof generation !== 'number' || !isFinite(generation) ||
        generation < 0 || Math.floor(generation) !== generation || generation > 9007199254740990) {
      throw new Error('Der persistente DataVault-Löschzähler ist ungültig. Der Tresor bleibt gesperrt.');
    }
    return generation;
  }

  function getVaultDeletionGeneration() {
    return idbGet('vaults', DELETION_GENERATION_ID).then(readDeletionGeneration);
  }

  // This read/write transaction check is the durable cross-tab guard. IndexedDB
  // serializes overlapping write transactions on the same vault store, so a
  // create/import that starts after a committed deletion must see its new generation.
  function writeVaultIfGenerationCurrent(tx, expectedGeneration, write, errorMessage, requireExistingVault) {
    var store = tx.objectStore('vaults');
    var request = store.get(DELETION_GENERATION_ID);
    request.onsuccess = function () {
      var currentGeneration;
      try {
        currentGeneration = readDeletionGeneration(request.result);
      } catch (error) {
        tx.__haldoAbortError = error;
        try { tx.abort(); } catch (_) {}
        return;
      }
      if (currentGeneration !== expectedGeneration) {
        tx.__haldoAbortError = new Error(errorMessage || 'Der Tresor wurde zwischenzeitlich gelöscht. Bitte erneut versuchen.');
        try { tx.abort(); } catch (_) {}
        return;
      }
      function commitWrite() {
        try {
          write(store);
        } catch (error) {
          tx.__haldoAbortError = error;
          try { tx.abort(); } catch (_) {}
        }
      }
      if (requireExistingVault === true) {
        var metaRequest = store.get(VAULT_ID);
        metaRequest.onerror = function () {
          tx.__haldoAbortError = metaRequest.error || new Error('Tresormetadaten konnten nicht geprüft werden.');
          try { tx.abort(); } catch (_) {}
        };
        metaRequest.onsuccess = function () {
          if (!metaRequest.result) {
            tx.__haldoAbortError = new Error(errorMessage || 'Der Tresor wurde zwischenzeitlich gelöscht.');
            try { tx.abort(); } catch (_) {}
            return;
          }
          commitWrite();
        };
        return;
      }
      commitWrite();
    };
  }

  function create(passphrase) {
    assertSecureRuntime();
    if (vaultDeletionInProgress) {
      return Promise.reject(new Error('Der Tresor wird gerade gelöscht. Erstellen ist vorübergehend gesperrt.'));
    }
    var normalized = normalizePassphrase(passphrase);
    var operationEpoch = lockEpoch;
    var operationDeletionEpoch = vaultDeletionEpoch;
    return getVaultDeletionGeneration().then(function (persistentGeneration) {
      if (vaultDeletionInProgress || vaultDeletionEpoch !== operationDeletionEpoch) {
        throw new Error('Tresorerstellung wurde durch eine Tresorlöschung abgebrochen.');
      }
      return getVaultMeta().then(function (existing) {
        if (vaultDeletionInProgress || vaultDeletionEpoch !== operationDeletionEpoch) {
          throw new Error('Tresorerstellung wurde durch eine Tresorlöschung abgebrochen.');
        }
        if (existing) throw new Error('Ein HalDo DataVault existiert bereits. Bitte entsperren oder das Backup importieren.');
        var salt = randomBytes(16);
        return deriveKey(normalized, salt).then(function (key) {
          var checkIv = randomBytes(12);
          var checkAad = aadFor(CHECK_ID);
          return window.crypto.subtle.encrypt(
            { name: 'AES-GCM', iv: checkIv, additionalData: checkAad },
            key,
            encoder.encode('HALDO-DATAVAULT-V1-KEY-CHECK')
          ).then(function (cipher) {
            if (vaultDeletionInProgress || vaultDeletionEpoch !== operationDeletionEpoch) {
              throw new Error('Tresorerstellung wurde durch eine Tresorlöschung abgebrochen.');
            }
            var meta = {
              id: VAULT_ID,
              version: 1,
              algorithm: 'AES-GCM-256',
              kdf: 'PBKDF2-SHA-256',
              iterations: ITERATIONS,
              salt: base64(salt),
              checkIv: base64(checkIv),
              checkCiphertext: base64(new Uint8Array(cipher)),
              createdAt: new Date().toISOString()
            };
            return idbWrite(['vaults'], function (tx) {
              writeVaultIfGenerationCurrent(tx, persistentGeneration, function (store) {
                store.add(meta);
              }, 'Tresorerstellung wurde durch eine zwischenzeitliche Tresorlöschung abgebrochen.');
            }, {
              deletionEpoch: operationDeletionEpoch,
              trackForLock: false,
              errorMessage: 'Tresorerstellung wurde durch eine Tresorlöschung abgebrochen.'
            }).then(function () {
              // Re-read after the commit as well: a deletion can serialize after
              // this create transaction but before its promise continuation runs.
              return getVaultDeletionGeneration().then(function (currentGeneration) {
                if (lockEpoch !== operationEpoch ||
                    vaultDeletionInProgress ||
                    vaultDeletionEpoch !== operationDeletionEpoch ||
                    currentGeneration !== persistentGeneration) {
                  return { created: true, unlocked: false };
                }
                setSessionKey(key, persistentGeneration);
                dispatchUnlockEvent('create');
                emitAudit('vault-create', 'success', 'encrypted-vault', 0);
                return { created: true, unlocked: true };
              });
            });
          });
        });
      });
    });
  }

  function verifyKey(meta, key) {
    return window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: unbase64(meta.checkIv, 12),
        additionalData: aadFor(CHECK_ID)
      },
      key,
      unbase64(meta.checkCiphertext, 128)
    ).then(function (plain) {
      if (decoder.decode(plain) !== 'HALDO-DATAVAULT-V1-KEY-CHECK') {
        throw new Error('Passphrase falsch oder Tresor beschädigt.');
      }
      return true;
    });
  }

  function unlock(passphrase) {
    assertSecureRuntime();
    if (vaultDeletionInProgress) {
      return Promise.reject(new Error('Der Tresor wird gerade gelöscht. Entsperren ist vorübergehend gesperrt.'));
    }
    var normalized = normalizePassphrase(passphrase);
    var operationEpoch = lockEpoch;
    var operationDeletionEpoch = vaultDeletionEpoch;
    return getVaultDeletionGeneration().then(function (persistentGeneration) {
      if (vaultDeletionInProgress || vaultDeletionEpoch !== operationDeletionEpoch) {
        throw new Error('Der Tresor wird gerade gelöscht. Entsperren ist vorübergehend gesperrt.');
      }
      return getVaultMeta().then(function (meta) {
        if (!meta) throw new Error('Es wurde noch kein HalDo DataVault angelegt.');
        if (meta.version !== 1 || meta.algorithm !== 'AES-GCM-256' ||
            meta.kdf !== 'PBKDF2-SHA-256' || meta.iterations !== ITERATIONS) {
          throw new Error('Das Tresorformat oder die Schlüsselableitung wird nicht unterstützt.');
        }
        return deriveKey(normalized, unbase64(meta.salt, 16)).then(function (key) {
          return verifyKey(meta, key).then(function () {
            if (vaultDeletionInProgress || vaultDeletionEpoch !== operationDeletionEpoch ||
                lockEpoch !== operationEpoch) {
              throw new Error('Der Tresor wurde während des Entsperrens gesperrt oder gelöscht.');
            }
            return getVaultDeletionGeneration().then(function (currentGeneration) {
              if (currentGeneration !== persistentGeneration) {
                throw new Error('Der Tresor wurde während des Entsperrens in einer anderen Registerkarte gelöscht.');
              }
              if (vaultDeletionInProgress || vaultDeletionEpoch !== operationDeletionEpoch ||
                  lockEpoch !== operationEpoch) {
                throw new Error('Der Tresor wurde während des Entsperrens gesperrt oder gelöscht.');
              }
              setSessionKey(key, persistentGeneration);
              dispatchUnlockEvent('unlock');
              emitAudit('vault-unlock', 'success', 'encrypted-vault', 0);
              return { unlocked: true };
            });
          });
        }).catch(function (error) {
          if (error && /während des Entsperrens|wird gerade gelöscht|in einer anderen Registerkarte gelöscht/.test(error.message || '')) throw error;
          // A bad passphrase must not revoke a separate, already-valid session key.
          throw new Error('Entsperren fehlgeschlagen. Prüfe die Passphrase oder die Tresordaten.');
        });
      });
    });
  }

  function setSessionKey(key, generation) {
    if (typeof generation !== 'number' || !isFinite(generation) ||
        generation < 0 || Math.floor(generation) !== generation) {
      throw new Error('Die persistente Tresorgeneration ist ungültig. Der Tresor bleibt gesperrt.');
    }
    sessionKeys.set(VAULT_ID, key);
    sessionGenerations.set(VAULT_ID, generation);
  }

  function clearSessionKey() {
    var removed = sessionKeys.delete(VAULT_ID);
    sessionGenerations.delete(VAULT_ID);
    return removed;
  }

  function clearSessionKeys() {
    var count = sessionKeys.size;
    sessionKeys.clear();
    sessionGenerations.clear();
    return count;
  }

  function sessionGenerationFor(key) {
    if (!key || sessionKeys.get(VAULT_ID) !== key ||
        !sessionGenerations.has(VAULT_ID)) {
      throw new Error('HalDo DataVault ist gesperrt. Bitte zuerst entsperren.');
    }
    return sessionGenerations.get(VAULT_ID);
  }

  function assertSessionGeneration(key, expectedGeneration) {
    var sessionGeneration;
    try {
      sessionGeneration = sessionGenerationFor(key);
    } catch (error) {
      return Promise.reject(error);
    }
    if (typeof expectedGeneration === 'number' && expectedGeneration !== sessionGeneration) {
      return Promise.reject(new Error('Die Tresorsitzung wurde zwischenzeitlich gesperrt.'));
    }
    return getVaultDeletionGeneration().then(function (currentGeneration) {
      if (sessionKeys.get(VAULT_ID) !== key ||
          sessionGenerations.get(VAULT_ID) !== sessionGeneration) {
        throw new Error('Der Tresor wurde während des Zugriffs gesperrt.');
      }
      if (currentGeneration !== sessionGeneration) {
        clearSessionKey();
        dispatchLockEvent('deleted');
        throw new Error('Der Tresor wurde in einer anderen Registerkarte gelöscht. Bitte neu entsperren.');
      }
      return sessionGeneration;
    }).catch(function (error) {
      // Invalid/corrupt generation metadata is fail-closed too: no stale key may remain usable.
      if (sessionKeys.get(VAULT_ID) === key) {
        clearSessionKey();
        dispatchLockEvent('generation-invalid');
      }
      throw error;
    });
  }

  function requireKey() {
    var key = sessionKeys.get(VAULT_ID);
    if (!key) throw new Error('HalDo DataVault ist gesperrt. Bitte zuerst entsperren.');
    sessionGenerationFor(key);
    return key;
  }

  function isUnlocked() {
    return sessionKeys.has(VAULT_ID) && sessionGenerations.has(VAULT_ID);
  }

  function dispatchLockEvent(reason) {
    try {
      window.dispatchEvent(new CustomEvent('haldo:datavault-locked', {
        detail: { vaultId: VAULT_ID, reason: reason || 'manual' }
      }));
    } catch (_) {}
  }

  function dispatchUnlockEvent(reason) {
    try {
      window.dispatchEvent(new CustomEvent('haldo:datavault-unlocked', {
        detail: { vaultId: VAULT_ID, reason: reason || 'unlock' }
      }));
    } catch (_) {}
  }

  function announceLock(reason) {
    dispatchLockEvent(reason);
    if (!lockChannel) return;
    try {
      lockChannel.postMessage({ type: 'lock', vaultId: VAULT_ID, reason: reason || 'manual' });
    } catch (_) {}
  }

  function announceDeletionState(state, operationId, targetId, requestId) {
    if (!lockChannel) return;
    try {
      lockChannel.postMessage({
        type: 'delete-state',
        vaultId: VAULT_ID,
        state: state,
        senderId: lockClientId,
        operationId: operationId || null,
        targetId: targetId || null,
        requestId: requestId || null
      });
    } catch (_) {}
  }

  function deletionOperationId(message) {
    if (message && typeof message.operationId === 'string' && message.operationId) {
      return message.operationId;
    }
    // Older open tabs did not send operationId. Keep their messages interoperable
    // by deriving one stable operation identity from the legacy sender tab.
    if (message && typeof message.senderId === 'string' && message.senderId) {
      return 'legacy:' + message.senderId;
    }
    return '';
  }

  function activateDeletionOperation(operationId) {
    if (!operationId) return false;
    var alreadyActive = activeDeletionIds.has(operationId);
    if (!alreadyActive) vaultDeletionEpoch += 1;
    activeDeletionIds.add(operationId);
    vaultDeletionInProgress = activeDeletionIds.size > 0;
    return !alreadyActive;
  }

  function completeDeletionOperation(operationId) {
    if (operationId) activeDeletionIds.delete(operationId);
    vaultDeletionInProgress = activeDeletionIds.size > 0;
    return vaultDeletionInProgress;
  }

  function createDeletionOperationId() {
    return 'delete-' + lockClientId + '-' + Date.now().toString(36) + '-' +
      Math.random().toString(36).slice(2, 10);
  }

  function rememberDeletionQueryWaiter(operationId, targetId, requestId) {
    if (!operationId || !targetId) return;
    var waiters = deletionQueryWaiters.get(operationId);
    if (!waiters) {
      waiters = new Map();
      deletionQueryWaiters.set(operationId, waiters);
    }
    waiters.set(targetId, requestId || null);
  }

  function relayDeletionStateToQueryWaiters(operationId, state) {
    var waiters = deletionQueryWaiters.get(operationId);
    if (!waiters) return;
    deletionQueryWaiters.delete(operationId);
    waiters.forEach(function (requestId, targetId) {
      announceDeletionState(state, operationId, targetId, requestId);
    });
  }

  function setupLockChannel() {
    if (typeof window.BroadcastChannel !== 'function') return;
    try {
      lockChannel = new window.BroadcastChannel('haldo-datavault-lock-v1');
      lockChannel.onmessage = function (event) {
        var message = event && event.data;
        if (!message || message.vaultId !== VAULT_ID) return;
        if (message.type === 'delete-state') {
          if (message.targetId && message.targetId !== lockClientId) return;
          if (message.state === 'query') {
            if (vaultDeletionInProgress && message.senderId && message.senderId !== lockClientId) {
              var activeIds = Array.from(activeDeletionIds);
              if (!activeIds.length) activeIds.push('legacy:' + lockClientId);
              activeIds.forEach(function (operationId) {
                rememberDeletionQueryWaiter(operationId, message.senderId, message.requestId);
                announceDeletionState('starting', operationId, message.senderId, message.requestId);
              });
            }
            return;
          }
          if (message.state === 'starting') {
            var incomingOperationId = deletionOperationId(message);
            if (!activateDeletionOperation(incomingOperationId)) return;
            lockEpoch += 1;
            abortGuardedWriteTransactions();
            var activeKeys = sessionKeys.size;
            clearSessionKeys();
            if (activeKeys) emitAudit('vault-delete-lock-received', 'success', 'encrypted-vault', activeKeys);
            dispatchLockEvent('deleting');
            return;
          }
          if (message.state === 'finished' || message.state === 'failed') {
            var completedOperationId = deletionOperationId(message);
            if (!completedOperationId || !activeDeletionIds.has(completedOperationId)) return;
            var anotherDeletionActive = completeDeletionOperation(completedOperationId);
            relayDeletionStateToQueryWaiters(completedOperationId, message.state);
            lockEpoch += 1;
            abortGuardedWriteTransactions();
            clearSessionKeys();
            emitAudit('vault-delete-' + message.state + '-received', 'success', 'encrypted-vault', 0);
            dispatchLockEvent(anotherDeletionActive
              ? 'deleting'
              : (message.state === 'finished' ? 'deleted' : 'delete-failed'));
            return;
          }
        }
        if (message.type !== 'lock') return;
        var count = sessionKeys.size;
        lockEpoch += 1;
        abortGuardedWriteTransactions();
        clearSessionKeys();
        if (count) emitAudit('vault-lock-received', 'success', 'encrypted-vault', count);
        // Notify this tab's open app windows even when this tab was already locked.
        dispatchLockEvent(typeof message.reason === 'string' ? message.reason : 'remote');
      };
      // A tab opened during deletion missed the original start broadcast.
      // Ask existing tabs whether a deletion gate is currently active.
      lockChannel.postMessage({
        type: 'delete-state',
        vaultId: VAULT_ID,
        state: 'query',
        senderId: lockClientId,
        requestId: lockClientId
      });
    } catch (_) {
      lockChannel = null;
    }
  }

  setupLockChannel();

  function lock() {
    lockEpoch += 1;
    abortGuardedWriteTransactions();
    var removed = clearSessionKey();
    if (removed) emitAudit('vault-lock', 'success', 'encrypted-vault', 0);
    // Broadcast even while locally locked: this cancels pending unlocks in other tabs.
    announceLock('manual');
    return removed;
  }

  function lockAll() {
    lockEpoch += 1;
    abortGuardedWriteTransactions();
    var count = sessionKeys.size;
    clearSessionKeys();
    if (count) emitAudit('vault-lock-all', 'success', 'encrypted-vault', count);
    // A zero-count lock is still authoritative while an asynchronous unlock is pending.
    announceLock('global');
    return count;
  }

  function normalizePayload(value, expectedAppId) {
    var serialized;
    try { serialized = JSON.stringify(value); } catch (_) {
      throw new Error('Der Datensatz enthält nicht serialisierbare Werte.');
    }
    if (typeof serialized !== 'string' || serialized === 'undefined') {
      throw new Error('Der Datensatz muss gültige JSON-Daten enthalten.');
    }
    if (expectedAppId != null) {
      var serializedPayload;
      try { serializedPayload = JSON.parse(serialized); } catch (_) {
        throw new Error('Der DataVault-Datensatz enthält keinen gültigen JSON-Payload.');
      }
      if (!serializedPayload || typeof serializedPayload !== 'object' ||
          Array.isArray(serializedPayload) ||
          !Object.prototype.hasOwnProperty.call(serializedPayload, 'appId') ||
          serializedPayload.appId !== expectedAppId) {
        throw new Error('Der App-Namespace muss als eigenes JSON-Feld im Datensatz enthalten sein.');
      }
    }
    var bytes = encoder.encode(serialized);
    if (bytes.length > MAX_RECORD_BYTES) throw new Error('Ein Datensatz darf höchstens 2 MB groß sein.');
    return { serialized: serialized, bytes: bytes };
  }

  function put(value, existingId, requiredAppId) {
    var key = requireKey();
    var sessionGeneration = sessionGenerationFor(key);
    var operationEpoch = lockEpoch;
    var operationDeletionEpoch = vaultDeletionEpoch;
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('DataVault-Datensätze müssen JSON-Objekte sein.');
    }
    // Public callers have already supplied and validated the namespace once.
    // Do not invoke a caller-controlled getter a second time before JSON serialization:
    // normalizePayload verifies the actual serialized own-property value below.
    var appId = requiredAppId == null ? normalizeAppId(value.appId) : requiredAppId;
    var payload = normalizePayload(value, requiredAppId);
    var id = existingId ? validateRecordId(existingId) : randomId();
    var storageKey = keyFor(id);
    return assertSessionGeneration(key, sessionGeneration).then(function () {
      return idbGet('records', storageKey);
    }).then(function (existing) {
      if (existingId && (!existing || existing.vaultId !== VAULT_ID)) {
        throw new Error('Der zu bearbeitende Datensatz wurde nicht gefunden.');
      }
      if (existingId && normalizeAppId(existing.appId) !== appId) {
        throw new Error('Ein DataVault-Datensatz darf seinen App-Namespace nicht wechseln.');
      }
      return existing;
    }).then(function (existing) {
      return assertSessionGeneration(key, sessionGeneration).then(function () {
        var iv = randomBytes(12);
        return window.crypto.subtle.encrypt(
          { name: 'AES-GCM', iv: iv, additionalData: aadFor(id) },
          key,
          payload.bytes
        ).then(function (cipher) {
          var now = new Date().toISOString();
          var item = {
            key: storageKey,
            vaultId: VAULT_ID,
            id: id,
            appId: appId,
            iv: base64(iv),
            ciphertext: base64(new Uint8Array(cipher)),
            createdAt: existing && existing.createdAt || now,
            updatedAt: now
          };
          return idbWrite(['vaults', 'records'], function (tx) {
            writeVaultIfGenerationCurrent(tx, sessionGeneration, function () {
              var recordStore = tx.objectStore('records');
              function abortRecordWrite(error) {
                tx.__haldoAbortError = error;
                try { tx.abort(); } catch (_) {}
              }
              if (existingId) {
                // Re-check the target record inside the same read/write transaction.
                // A concurrent delete must not turn an update into an uncounted insert.
                var currentRequest = recordStore.get(storageKey);
                currentRequest.onerror = function () {
                  abortRecordWrite(currentRequest.error || new Error('Der zu bearbeitende Datensatz konnte nicht geprüft werden.'));
                };
                currentRequest.onsuccess = function () {
                  var current = currentRequest.result;
                  if (!current || current.vaultId !== VAULT_ID) {
                    abortRecordWrite(new Error('Der zu bearbeitende Datensatz wurde nicht gefunden.'));
                    return;
                  }
                  var currentAppId;
                  try { currentAppId = normalizeAppId(current.appId); }
                  catch (error) { abortRecordWrite(error); return; }
                  if (currentAppId !== appId) {
                    abortRecordWrite(new Error('Ein DataVault-Datensatz darf seinen App-Namespace nicht wechseln.'));
                    return;
                  }
                  item.createdAt = current.createdAt || item.createdAt;
                  recordStore.put(item);
                };
                return;
              }

              // The capacity check and insert share one IndexedDB read/write
              // transaction. Competing tabs therefore cannot both consume the
              // last available slot after observing the same earlier count.
              var countRequest = recordStore.index('vaultId').count(VAULT_ID);
              countRequest.onerror = function () {
                abortRecordWrite(countRequest.error || new Error('Die Tresorkapazität konnte nicht geprüft werden.'));
              };
              countRequest.onsuccess = function () {
                if (countRequest.result >= MAX_RECORDS) {
                  abortRecordWrite(new Error('Der Tresor ist auf 5.000 Datensätze begrenzt.'));
                  return;
                }
                recordStore.add(item);
              };
            }, 'Der Tresor wurde während des Speicherns gelöscht.', true);
          }, {
            epoch: operationEpoch,
            deletionEpoch: operationDeletionEpoch,
            key: key,
            requireSessionKey: true,
            errorMessage: 'Der Tresor wurde während des Speicherns gesperrt oder gelöscht.'
          }).then(function () {
            return assertSessionGeneration(key, sessionGeneration);
          }).then(function () {
            emitAudit(existing ? 'record-update' : 'record-create', 'success', 'encrypted-record', 1);
            return id;
          });
        });
      });
    });
  }

  function decryptRecord(item, key) {
    return window.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: unbase64(item.iv, 12),
        additionalData: aadFor(item.id)
      },
      key,
      unbase64(item.ciphertext, MAX_RECORD_BYTES + 32)
    ).then(function (plain) {
      var text = decoder.decode(plain);
      if (encoder.encode(text).length > MAX_RECORD_BYTES) throw new Error('Datensatz überschreitet das Größenlimit.');
      var payload = JSON.parse(text);
      if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
          normalizeAppId(payload.appId) !== normalizeAppId(item.appId)) {
        throw new Error('Der entschlüsselte Datensatz passt nicht zu seinem App-Namespace.');
      }
      return payload;
    });
  }

  function requireRecordNamespace(appId) {
    if (typeof appId !== 'string' || !appId.trim()) {
      throw new Error('Ein App-Namespace muss für Speicher-, Lese-, Listen- und Löschvorgänge angegeben werden.');
    }
    return normalizeAppId(appId);
  }

  // Public record access is always namespace-scoped. The vault manager keeps
  // its all-record view inside this module and does not use these public wrappers.
  function putForApp(value, existingId) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new TypeError('DataVault-Datensätze müssen JSON-Objekte sein.');
    }
    var appId = requireRecordNamespace(value.appId);
    return put(value, existingId, appId);
  }
  function getForApp(id, appId) {
    return get(id, requireRecordNamespace(appId));
  }

  function listForApp(appId) {
    return list(requireRecordNamespace(appId));
  }

  function deleteRecordForApp(id, appId) {
    return deleteRecord(id, requireRecordNamespace(appId));
  }
  function get(id, expectedAppId) {
    var key = requireKey();
    var sessionGeneration = sessionGenerationFor(key);
    var storageKey = keyFor(id);
    return assertSessionGeneration(key, sessionGeneration).then(function () {
      return idbGet('records', storageKey);
    }).then(function (item) {
      if (!item || item.vaultId !== VAULT_ID) {
        return assertSessionGeneration(key, sessionGeneration).then(function () { return null; });
      }
      if (expectedAppId != null && normalizeAppId(item.appId) !== normalizeAppId(expectedAppId)) {
        return assertSessionGeneration(key, sessionGeneration).then(function () { return null; });
      }
      if (sessionKeys.get(VAULT_ID) !== key) {
        throw new Error('Der Tresor wurde vor Abschluss des Lesens gesperrt.');
      }
      return decryptRecord(item, key).catch(function () {
        throw new Error('Datensatz konnte nicht authentifiziert oder entschlüsselt werden.');
      }).then(function (payload) {
        return assertSessionGeneration(key, sessionGeneration).then(function () { return payload; });
      });
    });
  }

  function list(appId) {
    var key = requireKey();
    var operationEpoch = lockEpoch;
    var sessionGeneration = sessionGenerationFor(key);
    var expectedAppId = appId == null ? null : normalizeAppId(appId);
    return assertSessionGeneration(key, sessionGeneration).then(function () {
      return idbGetAll('records');
    }).then(function (items) {
      if (lockEpoch !== operationEpoch || sessionKeys.get(VAULT_ID) !== key) {
        throw new Error('Der Tresor wurde während des Lesens gesperrt.');
      }
      return assertSessionGeneration(key, sessionGeneration).then(function () {
        return items.filter(function (item) {
          return item.vaultId === VAULT_ID &&
            (expectedAppId == null || normalizeAppId(item.appId) === expectedAppId);
        }).map(function (item) {
          return { id: item.id, appId: normalizeAppId(item.appId), createdAt: item.createdAt, updatedAt: item.updatedAt };
        }).sort(function (a, b) {
          return String(b.updatedAt).localeCompare(String(a.updatedAt));
        });
      });
    });
  }

  function deleteRecord(id, expectedAppId) {
    var key = requireKey();
    var operationEpoch = lockEpoch;
    var operationDeletionEpoch = vaultDeletionEpoch;
    var sessionGeneration = sessionGenerationFor(key);
    var storageKey = keyFor(id);
    return assertSessionGeneration(key, sessionGeneration).then(function () {
      return idbGet('records', storageKey);
    }).then(function (item) {
      if (!item || item.vaultId !== VAULT_ID ||
          (expectedAppId != null && normalizeAppId(item.appId) !== normalizeAppId(expectedAppId))) {
        return assertSessionGeneration(key, sessionGeneration).then(function () { return false; });
      }

      // A namespace is visible metadata, not authenticated by itself. Verify the
      // stored ciphertext against its payload before allowing a namespace-scoped delete.
      return decryptRecord(item, key).then(function () {
        return idbWrite(['vaults', 'records'], function (tx) {
          writeVaultIfGenerationCurrent(tx, sessionGeneration, function () {
            var recordStore = tx.objectStore('records');
            var currentRequest = recordStore.get(storageKey);
            currentRequest.onerror = function () {
              tx.__haldoAbortError = currentRequest.error ||
                new Error('Der Datensatz konnte während des Löschens nicht erneut geprüft werden.');
              try { tx.abort(); } catch (_) {}
            };
            currentRequest.onsuccess = function () {
              var current = currentRequest.result;
              // Re-check the exact authenticated row inside the delete transaction;
              // a changed namespace or ciphertext must not be deleted on stale authority.
              if (!current || current.vaultId !== item.vaultId ||
                  current.key !== item.key || current.id !== item.id ||
                  current.appId !== item.appId || current.iv !== item.iv ||
                  current.ciphertext !== item.ciphertext ||
                  current.createdAt !== item.createdAt || current.updatedAt !== item.updatedAt) {
                tx.__haldoAbortError = new Error(
                  'Der Datensatz wurde während des Löschens verändert. Bitte erneut versuchen.'
                );
                try { tx.abort(); } catch (_) {}
                return;
              }
              recordStore.delete(storageKey);
            };
          }, 'Der Tresor wurde während des Löschens gelöscht.', true);
        }, {
          epoch: operationEpoch,
          deletionEpoch: operationDeletionEpoch,
          key: key,
          requireSessionKey: true,
          errorMessage: 'Der Tresor wurde während des Löschens gesperrt oder gelöscht.'
        });
      }).then(function () {
        return assertSessionGeneration(key, sessionGeneration);
      }).then(function () {
        emitAudit('record-delete', 'success', 'encrypted-record', 1);
        return true;
      });
    });
  }

  function exportEncryptedBackup() {
    var key = requireKey();
    var sessionGeneration = sessionGenerationFor(key);
    return assertSessionGeneration(key, sessionGeneration).then(function () {
      return Promise.all([getVaultMeta(), idbGetAll('records')]);
    }).then(function (results) {
      var meta = results[0];
      if (!meta) throw new Error('Der Tresor wurde nicht gefunden.');
      var records = results[1].filter(function (item) { return item.vaultId === VAULT_ID; });
      var pack = {
        format: BACKUP_FORMAT,
        version: 1,
        encrypted: true,
        algorithm: meta.algorithm,
        kdf: meta.kdf,
        iterations: meta.iterations,
        vault: {
          id: meta.id,
          version: meta.version,
          algorithm: meta.algorithm,
          kdf: meta.kdf,
          iterations: meta.iterations,
          salt: meta.salt,
          checkIv: meta.checkIv,
          checkCiphertext: meta.checkCiphertext,
          createdAt: meta.createdAt
        },
        records: records.map(function (item) {
          return {
            id: item.id,
            appId: normalizeAppId(item.appId),
            iv: item.iv,
            ciphertext: item.ciphertext,
            createdAt: item.createdAt,
            updatedAt: item.updatedAt
          };
        }),
        exportedAt: new Date().toISOString()
      };
      var serialized = JSON.stringify(pack);
      if (encoder.encode(serialized).length > MAX_BACKUP_BYTES) {
        throw new Error('Das verschlüsselte Backup überschreitet 25 MB.');
      }
      return assertSessionGeneration(key, sessionGeneration).then(function () {
        emitAudit('backup-export', 'success', 'encrypted-backup', records.length);
        return pack;
      });
    });
  }

  function validateBackup(input) {
    var pack = input;
    if (typeof input === 'string') {
      if (encoder.encode(input).length > MAX_BACKUP_BYTES) throw new Error('Backup-Datei überschreitet 25 MB.');
      try { pack = JSON.parse(input); } catch (_) { throw new Error('Backup-Datei ist kein gültiges JSON.'); }
    }
    if (!pack || Object.prototype.toString.call(pack) !== '[object Object]' ||
        pack.format !== BACKUP_FORMAT || pack.version !== 1 || pack.encrypted !== true ||
        !pack.vault || pack.vault.id !== VAULT_ID || pack.vault.version !== 1 ||
        pack.algorithm !== 'AES-GCM-256' || pack.kdf !== 'PBKDF2-SHA-256' ||
        pack.iterations !== ITERATIONS || pack.vault.algorithm !== 'AES-GCM-256' ||
        pack.vault.kdf !== 'PBKDF2-SHA-256' || pack.vault.iterations !== ITERATIONS ||
        !Array.isArray(pack.records) || pack.records.length > MAX_RECORDS) {
      throw new Error('Backup-Format oder Verschlüsselungsparameter werden nicht unterstützt.');
    }
    unbase64(pack.vault.salt, 16);
    if (unbase64(pack.vault.salt, 16).length !== 16 ||
        unbase64(pack.vault.checkIv, 12).length !== 12 ||
        unbase64(pack.vault.checkCiphertext, 128).length < 16) {
      throw new Error('Backup-Schlüsselprüfung ist ungültig.');
    }
    var seen = new Set();
    var total = 0;
    var records = pack.records.map(function (item) {
      if (!item || typeof item !== 'object') throw new Error('Backup enthält einen ungültigen Datensatz.');
      var id = validateRecordId(item.id);
      if (seen.has(id)) throw new Error('Backup enthält doppelte Datensatzkennungen.');
      seen.add(id);
      if (unbase64(item.iv, 12).length !== 12) throw new Error('Backup enthält eine ungültige IV.');
      var cipher = unbase64(item.ciphertext, MAX_RECORD_BYTES + 32);
      if (cipher.length < 16) throw new Error('Backup enthält einen unvollständigen Chiffretext.');
      total += cipher.length;
      if (total > MAX_BACKUP_BYTES) throw new Error('Backup-Daten überschreiten das Gesamtlimit.');
      return {
        key: keyFor(id),
        vaultId: VAULT_ID,
        id: id,
        appId: normalizeAppId(item.appId),
        iv: item.iv,
        ciphertext: item.ciphertext,
        createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
        updatedAt: typeof item.updatedAt === 'string' ? item.updatedAt : ''
      };
    });
    var meta = {
      id: VAULT_ID,
      version: 1,
      algorithm: 'AES-GCM-256',
      kdf: 'PBKDF2-SHA-256',
      iterations: ITERATIONS,
      salt: pack.vault.salt,
      checkIv: pack.vault.checkIv,
      checkCiphertext: pack.vault.checkCiphertext,
      createdAt: typeof pack.vault.createdAt === 'string' ? pack.vault.createdAt : ''
    };
    return { meta: meta, records: records };
  }

  function importEncryptedBackup(input, passphrase) {
    assertSecureRuntime();
    if (vaultDeletionInProgress) {
      return Promise.reject(new Error('Der Tresor wird gerade gelöscht. Backup-Import ist vorübergehend gesperrt.'));
    }
    var normalized = normalizePassphrase(passphrase);
    var validated = validateBackup(input);
    var operationEpoch = lockEpoch;
    var operationDeletionEpoch = vaultDeletionEpoch;
    return getVaultDeletionGeneration().then(function (persistentGeneration) {
      if (vaultDeletionInProgress || vaultDeletionEpoch !== operationDeletionEpoch) {
        throw new Error('Backup-Import wurde durch eine Tresorlöschung abgebrochen.');
      }
      return getVaultMeta().then(function (existing) {
        if (existing) {
          throw new Error('Import abgebrochen: In diesem Browser existiert bereits ein DataVault. Zuerst separat sichern und löschen.');
        }
        return deriveKey(normalized, unbase64(validated.meta.salt, 16)).then(function (key) {
          return verifyKey(validated.meta, key).then(function () {
            return validated.records.reduce(function (chain, item) {
              return chain.then(function () {
                return decryptRecord(item, key).then(function (payload) {
                  normalizePayload(payload);
                }).catch(function () {
                  throw new Error('Backup-Prüfung fehlgeschlagen. Passphrase oder Datensatz ist ungültig.');
                });
              });
            }, Promise.resolve()).then(function () {
              if (lockEpoch !== operationEpoch || vaultDeletionInProgress ||
                  vaultDeletionEpoch !== operationDeletionEpoch) {
                throw new Error('Backup-Import wurde durch eine Tresorsperre oder Tresorlöschung abgebrochen.');
              }
              return idbWrite(['vaults', 'records'], function (tx) {
                writeVaultIfGenerationCurrent(tx, persistentGeneration, function (vaultStore) {
                  vaultStore.add(validated.meta);
                  var store = tx.objectStore('records');
                  validated.records.forEach(function (item) { store.add(item); });
                }, 'Backup-Import wurde durch eine zwischenzeitliche Tresorlöschung abgebrochen.');
              }, {
                epoch: operationEpoch,
                deletionEpoch: operationDeletionEpoch,
                errorMessage: 'Backup-Import wurde durch eine Tresorsperre oder Tresorlöschung abgebrochen.'
              });
            }).then(function () {
              return getVaultDeletionGeneration().then(function (currentGeneration) {
                if (lockEpoch !== operationEpoch || vaultDeletionInProgress ||
                    vaultDeletionEpoch !== operationDeletionEpoch ||
                    currentGeneration !== persistentGeneration) {
                  return { imported: true, records: validated.records.length, unlocked: false };
                }
                setSessionKey(key, currentGeneration);
                dispatchUnlockEvent('backup-import');
                emitAudit('backup-import', 'success', 'encrypted-backup', validated.records.length);
                return { imported: true, records: validated.records.length, unlocked: true };
              });
            });
          }).catch(function (error) {
            if (error && /Import abgebrochen|durch eine Tresorsperre|durch eine Tresorlöschung|zwischenzeitliche Tresorlöschung/.test(error.message || '')) throw error;
            throw new Error('Backup-Import fehlgeschlagen. Prüfe die Passphrase und die Integrität der Datei.');
          });
        });
      });
    });
  }

  function deleteVault() {
    var deletingKey = requireKey();
    var deletingSessionGeneration = sessionGenerationFor(deletingKey);
    if (vaultDeletionInProgress) {
      return Promise.reject(new Error('Eine HalDo DataVault-Löschung läuft bereits.'));
    }
    // Fail closed immediately: clear the tab-local key and every open plaintext
    // view before the persistent delete begins. Each operation has its own ID so
    // an overlapping tab cannot prematurely release another deletion's gate.
    var operationId = createDeletionOperationId();
    activateDeletionOperation(operationId);
    lockEpoch += 1;
    var operationEpoch = lockEpoch;
    abortGuardedWriteTransactions();
    var removed = clearSessionKey();
    if (removed) emitAudit('vault-delete-lock', 'success', 'encrypted-vault', 0);
    announceLock('deleting');
    announceDeletionState('starting', operationId);

    return idbWrite(['vaults', 'records'], function (tx) {
      var vaultStore = tx.objectStore('vaults');
      var generationRequest = vaultStore.get(DELETION_GENERATION_ID);
      generationRequest.onsuccess = function () {
        var currentGeneration;
        try {
          currentGeneration = readDeletionGeneration(generationRequest.result);
        } catch (error) {
          tx.__haldoAbortError = error;
          try { tx.abort(); } catch (_) {}
          return;
        }
        if (currentGeneration !== deletingSessionGeneration) {
          tx.__haldoAbortError = new Error('Die Tresorsitzung ist veraltet. Bitte den aktuellen Tresor erneut entsperren, bevor du ihn löschst.');
          try { tx.abort(); } catch (_) {}
          return;
        }
        if (currentGeneration >= 9007199254740990) {
          tx.__haldoAbortError = new Error('Der DataVault-Löschzähler hat sein sicheres Limit erreicht.');
          try { tx.abort(); } catch (_) {}
          return;
        }
        vaultStore.put({
          id: DELETION_GENERATION_ID,
          generation: currentGeneration + 1,
          updatedAt: new Date().toISOString()
        });
      };
      vaultStore.delete(VAULT_ID);
      tx.objectStore('records').clear();
    }, {
      epoch: operationEpoch,
      errorMessage: 'Tresorlöschung wurde durch eine Tresorsperre abgebrochen.'
    }).then(function () {
      if (lockEpoch !== operationEpoch) {
        throw new Error('Tresorlöschung wurde durch eine Tresorsperre abgebrochen.');
      }
      // Invalidate any unlock that was already awaiting PBKDF2/AES-GCM. Keep
      // the vault locked before removing only this operation from the gate.
      lockEpoch += 1;
      clearSessionKey();
      abortGuardedWriteTransactions();
      var anotherDeletionActive = completeDeletionOperation(operationId);
      relayDeletionStateToQueryWaiters(operationId, 'finished');
      emitAudit('vault-delete', 'success', 'encrypted-vault', 0);
      // Refresh status panels and preserve the gate if another tab is still deleting.
      dispatchLockEvent(anotherDeletionActive ? 'deleting' : 'deleted');
      announceDeletionState('finished', operationId);
      announceLock(anotherDeletionActive ? 'deleting' : 'deleted');
      return true;
    }).catch(function (error) {
      // A failed/aborted deletion is fail-closed too: keep the previous vault
      // intact, clear any key, and remove only this operation from the shared gate.
      lockEpoch += 1;
      clearSessionKey();
      abortGuardedWriteTransactions();
      var anotherDeletionActive = completeDeletionOperation(operationId);
      relayDeletionStateToQueryWaiters(operationId, 'failed');
      emitAudit('vault-delete', 'failure', 'encrypted-vault', 0);
      dispatchLockEvent(anotherDeletionActive ? 'deleting' : 'delete-failed');
      announceDeletionState('failed', operationId);
      announceLock(anotherDeletionActive ? 'deleting' : 'delete-failed');
      throw error;
    });
  }

  function getStatus() {
    if (!secureCryptoAvailable()) {
      return Promise.resolve({
        version: VERSION,
        storage: 'unavailable',
        storageAvailable: false,
        vaultExists: false,
        unlocked: false,
        deletionInProgress: false,
        recordCount: 0,
        keyPersistence: 'memory-only',
        crossTabLockAvailable: !!lockChannel,
        remoteSync: false,
        keyRecovery: false
      });
    }
    return Promise.all([getVaultMeta(), idbCountByVault(), getVaultDeletionGeneration()]).then(function (results) {
      var sessionKey = sessionKeys.get(VAULT_ID);
      if (sessionKey && sessionGenerations.get(VAULT_ID) !== results[2]) {
        clearSessionKey();
        dispatchLockEvent('deleted');
      }
      return {
        version: VERSION,
        storage: 'indexeddb-encrypted',
        storageAvailable: true,
        vaultExists: !!results[0],
        unlocked: isUnlocked(),
        deletionInProgress: vaultDeletionInProgress,
        recordCount: results[1],
        algorithm: 'AES-GCM-256',
        kdf: 'PBKDF2-SHA-256',
        iterations: ITERATIONS,
        keyPersistence: 'memory-only',
        passphraseStored: false,
        crossTabLockAvailable: !!lockChannel,
        remoteSync: false,
        keyRecovery: false
      };
    });
  }

  function uid() {
    return ROOT_PREFIX + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function open() {
    var rootId = uid();
    var winId = H.Win.open('🔐 HalDo DataVault Pro', '<div id="' + esc(rootId) + '" class="hdv1-root"></div>', { w: 820, h: 760 });
    window.setTimeout(function () {
      var root = document.getElementById(rootId);
      if (!root) return;
      var query = '';
      var renderSequence = 0;
      var lockHandler = function () {
        if (!root.isConnected) return;
        query = '';
        render();
      };
      var observer = new MutationObserver(function () {
        if (root.isConnected) return;
        observer.disconnect();
        window.removeEventListener('haldo:datavault-locked', lockHandler);
      });
      window.addEventListener('haldo:datavault-locked', lockHandler);
      observer.observe(document.body, { childList: true, subtree: true });

      function notice(message, type) {
        var host = root.querySelector('[data-vault-notice]');
        if (!host) return;
        host.textContent = message;
        host.style.color = type === 'error' ? '#ff9a9a' : type === 'success' ? '#86efac' : 'var(--text,#eef5ff)';
      }

      function downloadBackup(pack) {
        var blob = new Blob([JSON.stringify(pack, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        link.href = url;
        link.download = 'haldo-datavault-' + new Date().toISOString().slice(0, 10) + '.hdvault';
        link.click();
        window.setTimeout(function () { URL.revokeObjectURL(url); }, 1200);
      }

      function renderRecords(host, status) {
        var sequence = ++renderSequence;
        host.textContent = 'Verschlüsselte Einträge werden geladen …';
        if (!status.unlocked) return;
        list().then(function (items) {
          var selected = items.slice(0, 50);
          return Promise.all(selected.map(function (item) {
            return get(item.id).then(function (payload) {
              return { meta: item, payload: payload };
            });
          }));
        }).then(function (items) {
          if (!root.isConnected || sequence !== renderSequence) return;
          var visible = items.filter(function (item) {
            var title = item.payload && item.payload.title || '';
            var body = item.payload && item.payload.body || '';
            return (String(title) + ' ' + String(body)).toLowerCase().indexOf(query.toLowerCase()) !== -1;
          });
          host.innerHTML = visible.map(function (item) {
            var payload = item.payload && typeof item.payload === 'object' ? item.payload : {};
            var title = payload.title || 'Unbenannter Eintrag';
            var body = String(payload.body || '').slice(0, 240);
            return '<article class="hdv1-record"><div><strong>' + esc(title) + '</strong><p>' +
              esc(body || 'Kein Zusatztext') + '</p><small>' + esc(item.meta.updatedAt) + '</small></div>' +
              '<button type="button" data-delete-record="' + esc(item.meta.id) + '" aria-label="Datensatz ' + esc(title) + ' löschen">Löschen</button></article>';
          }).join('') || '<p class="hdv1-muted">Noch keine passenden Datensätze gespeichert.</p>';
        }).catch(function (error) {
          if (root.isConnected && sequence === renderSequence) host.textContent = error.message || 'Datensätze konnten nicht geladen werden.';
        });
      }

      function render() {
        if (!root.isConnected) return;
        var sequence = ++renderSequence;
        getStatus().then(function (status) {
          if (!root.isConnected || sequence !== renderSequence) return;
          var styles = '<style>' +
            '.hdv1-root{font:14px/1.5 system-ui,sans-serif;color:var(--text,#edf6ff);padding:10px;box-sizing:border-box;height:100%;overflow:auto}' +
            '.hdv1-root *{box-sizing:border-box}.hdv1-hero{padding:18px;border-radius:16px;border:1px solid rgba(56,189,248,.3);background:linear-gradient(120deg,rgba(14,165,233,.17),rgba(124,58,237,.18));margin-bottom:13px}' +
            '.hdv1-root .hdv1-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px}' +
            '.hdv1-root .hdv1-card{padding:12px;border:1px solid var(--border,rgba(255,255,255,.14));border-radius:12px;background:rgba(255,255,255,.035);margin:9px 0}' +
            '.hdv1-root input,.hdv1-root textarea{width:100%;padding:10px;border-radius:9px;border:1px solid var(--border,rgba(255,255,255,.2));background:rgba(0,0,0,.2);color:inherit;font:inherit;margin:4px 0}' +
            '.hdv1-root textarea{min-height:92px;resize:vertical}.hdv1-root button{padding:9px 12px;border-radius:9px;border:1px solid rgba(56,189,248,.4);background:rgba(14,165,233,.12);color:inherit;cursor:pointer;margin:3px}' +
            '.hdv1-root button.primary{background:linear-gradient(110deg,#087fae,#6546b8);border:0}.hdv1-root button.danger{border-color:rgba(255,100,120,.45)}' +
            '.hdv1-root .hdv1-muted{opacity:.7;font-size:12px}.hdv1-root .hdv1-record{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:10px;margin:8px 0;border:1px solid var(--border,rgba(255,255,255,.14));border-radius:11px}' +
            '.hdv1-root .hdv1-record p{margin:4px 0;opacity:.8;overflow-wrap:anywhere}.hdv1-root .hdv1-record small{opacity:.55}@media(max-width:520px){.hdv1-root .hdv1-record{align-items:flex-start;flex-direction:column}}' +
            '</style>';
          var header = '<section class="hdv1-hero"><div style="font-size:30px">🔐</div><h2 style="margin:3px 0 5px;color:var(--accent,#67e8f9)">HalDo DataVault Pro</h2>' +
            '<div class="hdv1-muted">Lokaler verschlüsselter Datentresor · AES-GCM-256 · PBKDF2-SHA-256</div></section>' +
            '<div class="hdv1-grid"><div class="hdv1-card"><strong>' + (status.vaultExists ? 'Tresor angelegt' : 'Noch kein Tresor') + '</strong><div class="hdv1-muted">Tresorstatus</div></div>' +
            '<div class="hdv1-card"><strong>' + (status.unlocked ? 'Entsperrt' : 'Gesperrt') + '</strong><div class="hdv1-muted">Arbeitssitzung</div></div>' +
            '<div class="hdv1-card"><strong>' + status.recordCount + '</strong><div class="hdv1-muted">Verschlüsselte Datensätze</div></div></div>';
          var auth = !status.unlocked ? '<section class="hdv1-card"><h3 style="margin-top:0">' + (status.vaultExists ? 'Tresor entsperren' : 'Neuen Tresor erstellen') + '</h3>' +
            '<form data-vault-auth><label for="' + esc(rootId + '-passphrase') + '">Passphrase (mindestens 12 Zeichen)</label><input id="' + esc(rootId + '-passphrase') + '" type="password" name="passphrase" autocomplete="new-password" minlength="12" maxlength="200" required>' +
            '<button class="primary" type="submit">' + (status.vaultExists ? '🔓 Entsperren' : '✨ Tresor erstellen') + '</button></form>' +
            '<p class="hdv1-muted">Die Passphrase wird weder gespeichert noch übertragen. Bei Verlust gibt es keine Rücksetzung. Der Arbeitsschlüssel bleibt nur im Speicher dieser Browser-Registerkarte; er wird beim manuellen Sperren, Neuladen oder Schließen der Registerkarte entfernt.</p></section>' : '';
          var importMarkup = !status.vaultExists ? '<section class="hdv1-card"><h3 style="margin-top:0">Verschlüsseltes Backup importieren</h3><label for="' + esc(rootId + '-import-file') + '">Datei auswählen</label><input id="' + esc(rootId + '-import-file') + '" type="file" accept=".hdvault,.json,application/json" data-vault-import-file><button type="button" data-vault-import>Backup prüfen und importieren</button><p class="hdv1-muted">Import ist nur möglich, wenn in diesem Browser noch kein DataVault vorhanden ist.</p></section>' : '';
          var workspace = '';
          if (status.unlocked) {
            workspace = '<section class="hdv1-card"><h3 style="margin-top:0">＋ Verschlüsselten Datensatz speichern</h3><form data-vault-record-form><label for="' + esc(rootId + '-record-title') + '">Titel</label><input id="' + esc(rootId + '-record-title') + '" name="title" maxlength="180" required placeholder="z. B. Persönliche Notiz"><label for="' + esc(rootId + '-record-body') + '">Inhalt</label><textarea id="' + esc(rootId + '-record-body') + '" name="body" maxlength="2000000" placeholder="Inhalt wird vor dem Speichern lokal verschlüsselt."></textarea><button class="primary" type="submit">Verschlüsselt speichern</button></form></section>' +
              '<section class="hdv1-card"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3 style="margin:0">Tresor-Inhalt</h3><input data-vault-search type="search" aria-label="DataVault-Einträge durchsuchen" placeholder="Entschlüsselt suchen …" style="max-width:230px"></div><div data-vault-records></div></section>' +
              '<section class="hdv1-card"><h3 style="margin-top:0">Sicherung und Verwaltung</h3><button type="button" data-vault-export>🔒 Verschlüsseltes Backup exportieren</button><button type="button" data-vault-lock>🔐 Jetzt sperren</button><button type="button" class="danger" data-vault-delete>Gesamten Tresor löschen</button></section>';
          }
          root.innerHTML = styles + header + auth + importMarkup + workspace +
            '<p class="hdv1-muted" data-vault-notice role="status" aria-live="polite"></p>' +
            '<p class="hdv1-muted">Speicherung erfolgt ausschließlich lokal in IndexedDB. Datensatzinhalte werden vor dem Speichern verschlüsselt. Unverschlüsselt bleiben technische Metadaten wie Datenbankschlüssel, zufällige Datensatz-ID, App-Namespace, IV sowie Erstellungs- und Änderungszeitpunkt sichtbar; dadurch bleiben Anzahl und zeitliche Aktivität ableitbar. Die App-ID ist als einziges Namespace-Metadatum sichtbar; alle Fach-Apps verwenden denselben lokalen Tresor-Schlüssel. Der Namespace ist ein logischer Filter für vertrauenswürdige HalDo-Module, keine Sicherheitsgrenze gegen beliebigen JavaScript-Code im selben Origin. Nicht vertrauenswürdige Plugins oder unabhängige Mandanten benötigen eine getrennte Origin-/Server-Isolation. Tabübergreifende Sperrbenachrichtigung: ' + (status.crossTabLockAvailable ? 'verfügbar' : 'in diesem Browser nicht verfügbar') + '. Keine Cloud-Synchronisierung, kein Konten- oder Wiederherstellungsdienst und keine automatische Migration aus dem Arztbuch-Tresor. Für echte Mandanten-, Rechts- oder Patientendaten sind zusätzliche fachliche Datenschutz-, Berufsrechts- und Sicherheitsprüfungen erforderlich.</p>';

          var authForm = root.querySelector('[data-vault-auth]');
          if (authForm) authForm.addEventListener('submit', function (event) {
            event.preventDefault();
            var form = event.currentTarget;
            var pass = form.elements.passphrase.value;
            var action = status.vaultExists ? unlock : create;
            var submit = form.querySelector('button');
            submit.disabled = true;
            action(pass).then(function () {
              form.elements.passphrase.value = '';
              notice(status.vaultExists ? 'DataVault wurde entsperrt.' : 'DataVault wurde erstellt und entsperrt.', 'success');
              render();
            }).catch(function (error) {
              form.elements.passphrase.value = '';
              notice(error.message || 'Vorgang fehlgeschlagen.', 'error');
              submit.disabled = false;
            });
          });

          var importButton = root.querySelector('[data-vault-import]');
          if (importButton) importButton.addEventListener('click', function () {
            var fileInput = root.querySelector('[data-vault-import-file]');
            var passInput = root.querySelector('[data-vault-auth] input[name="passphrase"]');
            var file = fileInput && fileInput.files && fileInput.files[0];
            if (!file) { notice('Bitte zuerst eine Backup-Datei auswählen.', 'error'); return; }
            if (file.size > MAX_BACKUP_BYTES) { notice('Backup-Datei überschreitet 25 MB.', 'error'); return; }
            var passphrase = passInput ? passInput.value : '';
            if (passInput) passInput.value = '';
            importButton.disabled = true;
            importButton.setAttribute('aria-busy', 'true');
            if (fileInput) fileInput.disabled = true;
            file.text().then(function (text) {
              return importEncryptedBackup(text, passphrase);
            }).then(function (result) {
              if (!root.isConnected) return;
              if (fileInput) fileInput.value = '';
              notice('Backup importiert: ' + result.records + ' Datensätze.', 'success');
              render();
            }).catch(function (error) {
              if (!root.isConnected) return;
              notice(error.message || 'Backup-Import fehlgeschlagen.', 'error');
            }).finally(function () {
              // Drop the captured passphrase and re-enable a failed import for an explicit retry.
              passphrase = '';
              if (importButton.isConnected) {
                importButton.disabled = false;
                importButton.removeAttribute('aria-busy');
              }
              if (fileInput && fileInput.isConnected) fileInput.disabled = false;
            });
          });

          if (status.unlocked) {
            renderRecords(root.querySelector('[data-vault-records]'), status);
            root.querySelector('[data-vault-record-form]').addEventListener('submit', function (event) {
              event.preventDefault();
              var form = event.currentTarget;
              put({ appId: 'data-vault', title: form.elements.title.value.trim(), body: form.elements.body.value }).then(function () {
                form.reset();
                notice('Datensatz verschlüsselt gespeichert.', 'success');
                render();
              }).catch(function (error) { notice(error.message || 'Speichern fehlgeschlagen.', 'error'); });
            });
            var search = root.querySelector('[data-vault-search]');
            search.value = query;
            search.addEventListener('input', function () {
              query = search.value;
              renderRecords(root.querySelector('[data-vault-records]'), status);
            });
            root.querySelector('[data-vault-export]').addEventListener('click', function () {
              exportEncryptedBackup().then(function (pack) {
                downloadBackup(pack);
                notice('Verschlüsseltes Backup exportiert.', 'success');
              }).catch(function (error) { notice(error.message || 'Backup-Export fehlgeschlagen.', 'error'); });
            });
            root.querySelector('[data-vault-lock]').addEventListener('click', function () {
              lock();
              render();
            });
            root.querySelector('[data-vault-delete]').addEventListener('click', function () {
              if (!window.confirm('Den gesamten gemeinsamen HalDo DataVault endgültig löschen? Dadurch werden auch sämtliche verschlüsselten Einträge aus allen Fach-Apps (z. B. Anwälte, Gesetze, Logo/Patent) gelöscht. Dieser Vorgang ist nicht rückgängig zu machen.')) return;
              deleteVault().then(function () {
                notice('DataVault wurde gelöscht.', 'success');
                render();
              }).catch(function (error) { notice(error.message || 'Löschen fehlgeschlagen.', 'error'); });
            });
            root.querySelector('[data-vault-records]').addEventListener('click', function (event) {
              var button = event.target.closest('[data-delete-record]');
              if (!button) return;
              var id = button.getAttribute('data-delete-record');
              if (!window.confirm('Diesen verschlüsselten Datensatz löschen?')) return;
              deleteRecord(id).then(function () {
                notice('Datensatz gelöscht.', 'success');
                render();
              }).catch(function (error) { notice(error.message || 'Löschen fehlgeschlagen.', 'error'); });
            });
          }
        }).catch(function (error) {
          if (root.isConnected && sequence === renderSequence) {
            root.textContent = 'HalDo DataVault konnte nicht geladen werden: ' + (error.message || String(error));
          }
        });
      }

      render();
    }, 80);
    return winId;
  }

  var api = {
    version: VERSION,
    storageName: DB_NAME,
    algorithm: 'AES-GCM-256',
    kdf: 'PBKDF2-SHA-256',
    iterations: ITERATIONS,
    limits: Object.freeze({ maxRecordBytes: MAX_RECORD_BYTES, maxRecords: MAX_RECORDS, maxBackupBytes: MAX_BACKUP_BYTES }),
    create: create,
    unlock: unlock,
    lock: lock,
    lockAll: lockAll,
    isUnlocked: isUnlocked,
    put: putForApp,
    get: getForApp,
    list: listForApp,
    deleteRecord: deleteRecordForApp,
    exportEncryptedBackup: exportEncryptedBackup,
    importEncryptedBackup: importEncryptedBackup,
    deleteVault: deleteVault,
    getStatus: getStatus,
    open: open
  };

  H.DataVault = api;
  H[APP_ID] = { open: open, version: VERSION, implementationKind: 'module' };

  if (H.Registry && Array.isArray(H.Registry.featured)) {
    var entry = H.Registry.featured.find(function (app) { return app && app.id === APP_ID; });
    if (entry) {
      entry.n = 'HalDo DataVault Pro';
      entry.i = '🔐';
    } else {
      H.Registry.featured.push({ id: APP_ID, n: 'HalDo DataVault Pro', i: '🔐' });
    }
    if (typeof H.Registry.registerCategoryApp === 'function') H.Registry.registerCategoryApp('D', APP_ID);
  }

  if (H.Master) {
    H.Master.dataVaultVersion = VERSION;
  }

  if (H.Master && typeof H.Master.getCategoryApps === 'function' && !H.Master.__dataVaultCategoryExtension) {
    var previousCategoryApps = H.Master.getCategoryApps;
    H.Master.getCategoryApps = function (letter) {
      var entries = previousCategoryApps.apply(this, arguments) || [];
      if (letter !== 'D' || entries.some(function (entry) { return entry && entry.id === APP_ID; })) return entries;
      return entries.concat([{ id: APP_ID, name: 'HalDo DataVault Pro', icon: '🔐' }]);
    };
    H.Master.__dataVaultCategoryExtension = true;
  }

  if (H.AICore) {
    H.AICore.dataVault = Object.freeze({
      create: create,
      unlock: unlock,
      lock: lock,
      isUnlocked: isUnlocked,
      put: putForApp,
      get: getForApp,
      list: listForApp,
      deleteRecord: deleteRecordForApp,
      exportEncryptedBackup: exportEncryptedBackup,
      importEncryptedBackup: importEncryptedBackup,
      deleteVault: deleteVault,
      getStatus: getStatus,
      hasService: function () { return secureCryptoAvailable(); }
    });
    var previousStatus = H.AICore.getStatus;
    if (typeof previousStatus === 'function' && !previousStatus.__sharedDataVaultWrapped) {
      var wrappedStatus = function () {
        var status = previousStatus.call(H.AICore);
        status.commonSecureVault = secureCryptoAvailable();
        status.dataVaultVersion = VERSION;
        status.vaultStorage = secureCryptoAvailable() ? 'indexeddb-encrypted' : 'unavailable';
        status.vaultKeyPersistence = 'memory-only';
        status.vaultRemoteSync = false;
        status.vaultKeyRecovery = false;
        return status;
      };
      wrappedStatus.__sharedDataVaultWrapped = true;
      H.AICore.getStatus = wrappedStatus;
    }
  }

  function lockForPageHide() {
    lockEpoch += 1;
    abortGuardedWriteTransactions();
    var count = sessionKeys.size;
    clearSessionKeys();
    if (count) emitAudit('vault-pagehide-lock', 'success', 'encrypted-vault', count);
    // Page lifecycle cleanup is local to this tab; explicit manual lock/delete
    // remains the cross-tab operation announced through BroadcastChannel.
    dispatchLockEvent('pagehide');
    return count;
  }

  window.addEventListener('pagehide', lockForPageHide);
  console.info('[HalDo DataVault] Lokaler AES-GCM-256 IndexedDB-Tresor bereit:', secureCryptoAvailable());
})(window, document);
