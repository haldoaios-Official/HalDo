/* ================================================================
   HALDO AI OS PRO MAX — v183 Medical Vault Migration
   Explicit, local-only, resumable migration from the v167 per-app
   localStorage vaults into the v180 encrypted IndexedDB DataVault.
   Source vaults are never deleted or rewritten by this module.
   ================================================================ */
(function (window, document) {
  'use strict';

  var H = window.HalDo;
  var VERSION = '183.0.0';
  var APP_ID = 'medical-vault-migration-pro';
  var FORMAT = 'haldo-medical-vault-migration-v1';
  var MAX_SOURCE_RECORDS = 50000;
  var encoder = new TextEncoder();
  var SOURCES = Object.freeze([
    Object.freeze({
      id: 'laborwerte-pro',
      title: 'HalDo Laborwerte Pro',
      label: 'Laborwerte'
    }),
    Object.freeze({
      id: 'medikamentenplan-pro',
      title: 'HalDo Medikamentenplan Pro',
      label: 'Medikamentenplan'
    })
  ]);

  if (!H || !H.Win || !H.MedicalVault ||
      typeof H.MedicalVault.exportForMigration !== 'function' ||
      !H.DataVault || typeof H.DataVault.isUnlocked !== 'function' ||
      typeof H.DataVault.list !== 'function' || typeof H.DataVault.get !== 'function' ||
      typeof H.DataVault.put !== 'function') {
    console.error('[HalDo v183] Medical Vault Migration benötigt v167 MedicalVault und v180 DataVault.');
    return;
  }
  if (H.MedicalVaultMigration && H.MedicalVaultMigration.version === VERSION) return;

  function fail(message) {
    return new Error(message);
  }

  function cloneJson(value) {
    var serialized;
    try { serialized = JSON.stringify(value); } catch (_) {
      throw fail('Ein Quelldatensatz ist nicht als JSON lesbar.');
    }
    if (typeof serialized !== 'string' || serialized === 'undefined') {
      throw fail('Ein Quelldatensatz enthält keine gültigen JSON-Daten.');
    }
    return JSON.parse(serialized);
  }

  function cleanRows(rows) {
    if (!Array.isArray(rows)) return;
    rows.forEach(function (record) {
      if (!record || typeof record !== 'object') return;
      Object.keys(record).forEach(function (key) {
        try { record[key] = null; } catch (_) { /* best effort only */ }
      });
    });
    rows.length = 0;
  }

  function sourceById(id) {
    return SOURCES.find(function (source) { return source.id === id; }) || null;
  }

  function validateSourceRows(source, rows) {
    if (!Array.isArray(rows)) throw fail(source.title + ': Die entschlüsselten Daten sind keine Datensatzliste.');
    if (rows.length > MAX_SOURCE_RECORDS) throw fail(source.title + ': Das sichere Quell-Limit wurde überschritten.');
    var seen = new Set();
    rows.forEach(function (record) {
      if (!record || typeof record !== 'object' || Array.isArray(record) ||
          typeof record.id !== 'string' || !record.id || record.id.length > 160) {
        throw fail(source.title + ': Mindestens ein Datensatz besitzt keine gültige Quell-ID.');
      }
      if (seen.has(record.id)) throw fail(source.title + ': Doppelte Quell-Datensatz-ID erkannt; Migration gestoppt.');
      seen.add(record.id);
    });
  }

  function summaryFor(record) {
    var fields = [
      ['Datum', record.date],
      ['Wert', record.value],
      ['Einheit', record.unit],
      ['Referenz', record.reference],
      ['Dosierung', record.dose],
      ['Anwendung', record.route],
      ['Einnahmezeiten', record.times],
      ['Beginn', record.start],
      ['Ende', record.end]
    ];
    return fields.filter(function (pair) {
      return pair[1] !== undefined && pair[1] !== null && String(pair[1]) !== '';
    }).map(function (pair) {
      return pair[0] + ': ' + String(pair[1]);
    }).join(' · ');
  }

  function payloadFor(source, sourceRecord) {
    var record = cloneJson(sourceRecord);
    var label = record.name || record.medication || record.value || 'Eintrag';
    label = String(label).replace(/\s+/g, ' ').trim().slice(0, 140) || 'Eintrag';
    var payload = {
      type: 'haldo-medical-record',
      version: 1,
      title: source.title + ' — ' + label,
      body: summaryFor(record) || 'Übertragener medizinischer Dokumentationseintrag.',
      migration: {
        format: FORMAT,
        sourceAppId: source.id,
        sourceRecordId: sourceRecord.id,
        sourceCreatedAt: typeof sourceRecord.createdAt === 'string' ? sourceRecord.createdAt : '',
        sourceUpdatedAt: typeof sourceRecord.updatedAt === 'string' ? sourceRecord.updatedAt : ''
      },
      record: record
    };
    var bytes = encoder.encode(JSON.stringify(payload)).length;
    var limit = H.DataVault.limits && H.DataVault.limits.maxRecordBytes;
    if (typeof limit === 'number' && bytes > limit) {
      throw fail(source.title + ': Ein Datensatz überschreitet das DataVault-Größenlimit.');
    }
    return payload;
  }

  function fingerprintRows(rows) {
    if (!window.crypto || !window.crypto.subtle ||
        typeof window.crypto.subtle.digest !== 'function') {
      return Promise.reject(fail('Die sichere SHA-256-Prüfung ist in diesem Browser nicht verfügbar.'));
    }
    var bytes = encoder.encode(JSON.stringify(rows));
    return window.crypto.subtle.digest('SHA-256', bytes).then(function (digest) {
      return Array.from(new Uint8Array(digest)).map(function (value) {
        return value.toString(16).padStart(2, '0');
      }).join('');
    });
  }

  function migrationKey(sourceAppId, sourceRecordId) {
    return String(sourceAppId) + '\u001f' + String(sourceRecordId);
  }

  function assertTargetReady() {
    if (!H.DataVault.isUnlocked()) {
      return Promise.reject(fail('Bitte zuerst HalDo DataVault Pro öffnen und entsperren.'));
    }
    return H.DataVault.getStatus().then(function (status) {
      if (!status || !status.vaultExists || !status.unlocked) {
        throw fail('Das Ziel-DataVault ist nicht angelegt oder nicht entsperrt.');
      }
      return H.DataVault.list();
    });
  }

  function existingMigrationIndex(items) {
    var index = new Map();
    return items.reduce(function (chain, item) {
      return chain.then(function () {
        return H.DataVault.get(item.id).then(function (payload) {
          var marker = payload && payload.migration;
          if (!marker || marker.format !== FORMAT ||
              typeof marker.sourceAppId !== 'string' ||
              typeof marker.sourceRecordId !== 'string') return;
          var key = migrationKey(marker.sourceAppId, marker.sourceRecordId);
          if (index.has(key)) {
            index.set(key, { duplicateTarget: true, payload: null });
          } else {
            index.set(key, { duplicateTarget: false, payload: payload });
          }
        });
      });
    }, Promise.resolve()).then(function () { return index; });
  }

  function reportSource(passphrases, source, targetIndex, counts) {
    var passphrase = passphrases && passphrases[source.id];
    var sourceRows = null;
    return H.MedicalVault.exportForMigration(source.id, passphrase).then(function (rows) {
      sourceRows = rows;
      validateSourceRows(source, sourceRows);
      return fingerprintRows(sourceRows).then(function (fingerprint) {
        var sourceReport = {
          sourceAppId: source.id,
          title: source.title,
          total: sourceRows.length,
          alreadyImported: 0,
          newRecords: 0,
          conflicts: 0
        };
        counts.sourceFingerprints[source.id] = fingerprint;
        sourceRows.forEach(function (record) {
          var key = migrationKey(source.id, record.id);
          var existing = targetIndex.get(key);
          if (!existing) {
            payloadFor(source, record);
            sourceReport.newRecords += 1;
            return;
          }
          if (existing.duplicateTarget ||
              !existing.payload ||
              JSON.stringify(existing.payload.record) !== JSON.stringify(record)) {
            sourceReport.conflicts += 1;
            counts.conflicts += 1;
            return;
          }
          sourceReport.alreadyImported += 1;
        });
        counts.totalRecords += sourceReport.total;
        counts.alreadyImported += sourceReport.alreadyImported;
        counts.newRecords += sourceReport.newRecords;
        counts.bySource.push(sourceReport);
        return sourceReport;
      });
    }).finally(function () {
      cleanRows(sourceRows);
    });
  }

  function inspect(passphrases) {
    return assertTargetReady().then(function (items) {
      return existingMigrationIndex(items).then(function (targetIndex) {
        var counts = {
          version: VERSION,
          format: FORMAT,
          targetRecords: items.length,
          totalRecords: 0,
          alreadyImported: 0,
          newRecords: 0,
          conflicts: 0,
          sourceFingerprints: {},
          capacityAvailable: true,
          canMigrate: false,
          bySource: []
        };
        return SOURCES.reduce(function (chain, source) {
          return chain.then(function () {
            return reportSource(passphrases, source, targetIndex, counts);
          });
        }, Promise.resolve()).then(function () {
          var maxRecords = H.DataVault.limits && H.DataVault.limits.maxRecords;
          if (typeof maxRecords === 'number' && items.length + counts.newRecords > maxRecords) {
            counts.capacityAvailable = false;
          }
          counts.canMigrate = counts.conflicts === 0 &&
            counts.capacityAvailable && counts.newRecords > 0;
          return counts;
        });
      });
    });
  }

  function sameCounts(a, b) {
    if (!a || !b) return false;
    return a.totalRecords === b.totalRecords &&
      a.alreadyImported === b.alreadyImported &&
      a.newRecords === b.newRecords &&
      a.conflicts === b.conflicts &&
      a.targetRecords === b.targetRecords &&
      JSON.stringify(a.sourceFingerprints || {}) === JSON.stringify(b.sourceFingerprints || {});
  }

  function migrate(passphrases, expectedReport) {
    return inspect(passphrases).then(function (freshReport) {
      if (!sameCounts(freshReport, expectedReport)) {
        throw fail('Der Bestand hat sich seit der Prüfung geändert. Bitte die Prüfung erneut starten.');
      }
      if (!freshReport.canMigrate) {
        throw fail(freshReport.conflicts
          ? 'Konflikte erkannt: Bereits importierte Datensätze weichen ab oder sind doppelt vorhanden. Es wurde nichts geschrieben.'
          : 'Es gibt keine neuen Datensätze oder die Kapazität des Ziel-Tresors reicht nicht aus.');
      }

      return assertTargetReady().then(function (items) {
        return existingMigrationIndex(items).then(function (targetIndex) {
          var result = {
            totalRecords: freshReport.totalRecords,
            alreadyImported: freshReport.alreadyImported,
            imported: 0,
            verified: 0,
            failed: 0
          };

          return SOURCES.reduce(function (chain, source) {
            return chain.then(function () {
              var passphrase = passphrases && passphrases[source.id];
              var rowsForSource = null;
              return H.MedicalVault.exportForMigration(source.id, passphrase).then(function (rows) {
                rowsForSource = rows;
                validateSourceRows(source, rowsForSource);
                return fingerprintRows(rowsForSource).then(function (fingerprint) {
                  if (fingerprint !== freshReport.sourceFingerprints[source.id]) {
                    throw fail(source.title + ': Quelldaten haben sich seit der Bestandsprüfung geändert. Bitte die Prüfung erneut starten.');
                  }
                  return rowsForSource.reduce(function (recordChain, sourceRecord) {
                  return recordChain.then(function () {
                    var key = migrationKey(source.id, sourceRecord.id);
                    var existing = targetIndex.get(key);
                    if (existing) {
                      if (existing.duplicateTarget || !existing.payload ||
                          JSON.stringify(existing.payload.record) !== JSON.stringify(sourceRecord)) {
                        throw fail(source.title + ': Der Zielbestand hat sich geändert. Es wurde kein bestehender Eintrag überschrieben.');
                      }
                      return;
                    }

                    var payload = payloadFor(source, sourceRecord);
                    return H.DataVault.put(payload).then(function (targetId) {
                      result.imported += 1;
                      return H.DataVault.get(targetId).then(function (savedPayload) {
                        if (JSON.stringify(savedPayload) !== JSON.stringify(payload)) {
                          throw fail(source.title + ': Rückleseprüfung fehlgeschlagen. Die Quelldaten bleiben erhalten; bereits geschriebene Zieleinträge werden nicht automatisch gelöscht.');
                        }
                        result.verified += 1;
                        targetIndex.set(key, { duplicateTarget: false, payload: savedPayload });
                      }).catch(function (error) {
                        var verificationError = fail(source.title + ': Der Ziel-Datensatz wurde geschrieben, konnte aber nicht erfolgreich zurückgelesen und verifiziert werden. Quelldaten bleiben erhalten; den Bestand bitte erneut prüfen.');
                        verificationError.cause = error;
                        throw verificationError;
                      });
                    }).catch(function (error) {
                      // Count both destination write errors and read-back/verification errors.
                      result.failed += 1;
                      throw error;
                    });
                  });
                  }, Promise.resolve());
                });
              }).finally(function () {
                cleanRows(rowsForSource);
              });
            });
          }, Promise.resolve()).then(function () {
            return result;
          }).catch(function (error) {
            var migrationError = error instanceof Error
              ? error
              : fail(String(error || 'Die Migration wurde unerwartet abgebrochen.'));
            migrationError.migrationReport = {
              imported: result.imported,
              verified: result.verified,
              failed: result.failed,
              sourcePreserved: true
            };
            throw migrationError;
          });
        });
      });
    });
  }

  function open() {
    var rootId = 'haldo-v183-medical-migration-root';
    var windowId = H.Win.open('🔐 HalDo Medical Vault Migration Pro',
      '<div id="' + rootId + '" style="height:100%;overflow:auto"></div>',
      { w: 800, h: 760 });

    window.setTimeout(function () {
      var root = document.getElementById(rootId);
      if (!root || !root.isConnected) return;
      var preview = null;
      var observer = new MutationObserver(function () {
        if (root.isConnected) return;
        observer.disconnect();
        preview = null;
        root.querySelectorAll('input[type="password"]').forEach(function (input) { input.value = ''; });
      });
      observer.observe(document.body, { childList: true, subtree: true });

      root.innerHTML =
        '<main style="font:14px/1.5 system-ui,sans-serif;color:var(--text,#edf6ff);padding:16px;box-sizing:border-box">' +
        '<section style="padding:16px;border:1px solid rgba(56,189,248,.3);border-radius:16px;background:linear-gradient(120deg,rgba(14,165,233,.15),rgba(124,58,237,.15))">' +
        '<div style="font-size:28px">🔐</div><h2 style="margin:4px 0">HalDo Medical Vault Migration Pro</h2>' +
        '<p style="opacity:.78;margin:4px 0">Kontrollierte Übertragung aus Laborwerte Pro und Medikamentenplan Pro in den bereits entsperrten HalDo DataVault.</p></section>' +
        '<section style="padding:13px;border:1px solid var(--border,rgba(255,255,255,.15));border-radius:12px;margin:12px 0">' +
        '<strong>Vorbereitung</strong><p style="opacity:.75">Das Ziel-DataVault muss angelegt und entsperrt sein. Öffne es hier, falls es noch gesperrt ist. Die alten Tresore bleiben nach der Migration unverändert erhalten. Passphrasen werden weder gespeichert noch übertragen.</p>' +
        '<button type="button" id="h183-open-target" style="padding:9px 12px">HalDo DataVault Pro öffnen / entsperren</button>' +
        '<label for="h183-lab-pass">Bisherige Passphrase – Laborwerte</label><input id="h183-lab-pass" type="password" autocomplete="current-password" style="width:100%;padding:10px;box-sizing:border-box" />' +
        '<label for="h183-med-pass">Bisherige Passphrase – Medikamentenplan</label><input id="h183-med-pass" type="password" autocomplete="current-password" style="width:100%;padding:10px;box-sizing:border-box" />' +
        '<button type="button" id="h183-inspect" style="padding:10px 14px;margin-top:10px">1. Bestand sicher prüfen</button>' +
        '<div id="h183-report" role="status" aria-live="polite" style="white-space:pre-wrap;margin-top:12px"></div></section>' +
        '<section style="padding:13px;border:1px solid var(--border,rgba(255,255,255,.15));border-radius:12px;margin:12px 0">' +
        '<strong>Migration starten</strong><p style="opacity:.75">Nach der Prüfung müssen die Quell-Passphrasen erneut eingegeben werden. Vor dem Schreiben wird der Bestand nochmals verglichen.</p>' +
        '<button type="button" id="h183-migrate" disabled style="padding:10px 14px">2. Geprüfte Datensätze migrieren</button>' +
        '</section><p style="font-size:12px;opacity:.7">Keine automatische Löschung, keine Cloud-Übertragung und keine Änderung der bisherigen Quell-Backups. Ein Abbruch lässt bereits erfolgreich verifizierte Zielkopien bestehen; ein erneuter Lauf erkennt sie anhand der Quellkennungen und setzt die Übertragung fort.</p>' +
        '</main>';

      var targetButton = root.querySelector('#h183-open-target');
      var labInput = root.querySelector('#h183-lab-pass');
      var medInput = root.querySelector('#h183-med-pass');
      var inspectButton = root.querySelector('#h183-inspect');
      targetButton.addEventListener('click', function () { H.DataVault.open(); });
      var migrateButton = root.querySelector('#h183-migrate');
      var reportNode = root.querySelector('#h183-report');

      function getPassphrases() {
        return {
          'laborwerte-pro': labInput.value,
          'medikamentenplan-pro': medInput.value
        };
      }
      function clearPassphrases() {
        labInput.value = '';
        medInput.value = '';
      }
      function renderReport(report, completed) {
        var lines = [
          'Quell-Datensätze: ' + report.totalRecords,
          'Bereits identisch importiert: ' + report.alreadyImported,
          'Neu zu übertragen: ' + report.newRecords,
          'Konflikte: ' + report.conflicts,
          'Ziel-Datensätze aktuell: ' + report.targetRecords,
          'Kapazität ausreichend: ' + (report.capacityAvailable ? 'Ja' : 'Nein')
        ];
        report.bySource.forEach(function (source) {
          lines.push(source.title + ': ' + source.total + ' gesamt, ' +
            source.alreadyImported + ' vorhanden, ' + source.newRecords + ' neu');
        });
        if (completed) {
          lines.push('Importiert: ' + completed.imported);
          lines.push('Rücklese-geprüft: ' + completed.verified);
          lines.push('Fehler: ' + completed.failed);
        }
        reportNode.textContent = lines.join('\n');
      }

      inspectButton.addEventListener('click', function () {
        preview = null;
        migrateButton.disabled = true;
        inspectButton.disabled = true;
        reportNode.textContent = 'Quell-Tresore werden lokal entschlüsselt und geprüft …';
        var passphrases = getPassphrases();
        clearPassphrases();
        inspect(passphrases).then(function (report) {
          renderReport(report);
          if (report.canMigrate) {
            preview = report;
            migrateButton.disabled = false;
            reportNode.textContent += '\nPrüfung erfolgreich. Für den nächsten Schritt Passphrasen erneut eingeben.';
          } else if (report.conflicts) {
            reportNode.textContent += '\nSicherheitsstopp: Konflikte müssen manuell geprüft werden.';
          } else if (!report.capacityAvailable) {
            reportNode.textContent += '\nSicherheitsstopp: Im Ziel-Tresor ist nicht genug Platz.';
          } else {
            reportNode.textContent += '\nKeine neuen Datensätze vorhanden.';
          }
        }).catch(function (error) {
          reportNode.textContent = error.message || 'Bestandsprüfung fehlgeschlagen.';
        }).finally(function () {
          inspectButton.disabled = false;
        });
      });

      migrateButton.addEventListener('click', function () {
        if (!preview) return;
        var passphrases = getPassphrases();
        clearPassphrases();
        if (!window.confirm('Die Prüfung hat ' + preview.newRecords + ' neue Datensätze gefunden. Diese werden in HalDo DataVault kopiert und einzeln zurückgelesen. Die Quell-Tresore bleiben erhalten. Jetzt starten?')) {
          return;
        }
        migrateButton.disabled = true;
        inspectButton.disabled = true;
        reportNode.textContent = 'Migration läuft. Jeder Ziel-Datensatz wird nach dem Schreiben zurückgelesen …';
        migrate(passphrases, preview).then(function (result) {
          preview = null;
          reportNode.textContent = [
            'Migration abgeschlossen.',
            'Quell-Datensätze: ' + result.totalRecords,
            'Bereits vorhanden: ' + result.alreadyImported,
            'Neu importiert: ' + result.imported,
            'Rücklese-geprüft: ' + result.verified,
            'Fehler: ' + result.failed,
            'Die ursprünglichen Quell-Tresore und Backups wurden nicht verändert.'
          ].join('\n');
        }).catch(function (error) {
          preview = null;
          var detail = error.migrationReport;
          reportNode.textContent = (error.message || 'Migration fehlgeschlagen.') +
            (detail ? '\nBereits importiert: ' + detail.imported + ' · verifiziert: ' + detail.verified + ' · fehlgeschlagen: ' + detail.failed + '. Erneute Bestandsprüfung kann sichere Fortsetzung ermöglichen.' : '');
        }).finally(function () {
          clearPassphrases();
          inspectButton.disabled = false;
          migrateButton.disabled = true;
        });
      });
    }, 80);
    return windowId;
  }

  var api = Object.freeze({
    version: VERSION,
    format: FORMAT,
    sources: SOURCES,
    inspect: inspect,
    migrate: migrate,
    open: open
  });
  H.MedicalVaultMigration = api;
  H[APP_ID] = { open: open, version: VERSION, implementationKind: 'module' };

  if (H.Registry && Array.isArray(H.Registry.featured)) {
    var entry = H.Registry.featured.find(function (app) { return app && app.id === APP_ID; });
    if (entry) {
      entry.n = 'HalDo Medical Vault Migration Pro';
      entry.i = '🔐';
    } else {
      H.Registry.featured.push({ id: APP_ID, n: 'HalDo Medical Vault Migration Pro', i: '🔐' });
    }
    if (typeof H.Registry.registerCategoryApp === 'function') {
      H.Registry.registerCategoryApp('M', APP_ID);
    }
  }
  if (H.Master) {
    H.Master.medicalVaultMigrationVersion = VERSION;
    H.Master.namedCoreApps = H.Registry && H.Registry.featured
      ? H.Registry.featured.length
      : H.Master.namedCoreApps;
    if (typeof H.Master.getCategoryApps === 'function') {
      var previousGetCategoryApps = H.Master.getCategoryApps.bind(H.Master);
      H.Master.getCategoryApps = function (letter) {
        var current = previousGetCategoryApps(letter) || [];
        if (letter !== 'M' || current.some(function (item) { return item && item.id === APP_ID; })) {
          return current;
        }
        return current.concat([{
          id: APP_ID,
          name: 'HalDo Medical Vault Migration Pro',
          icon: '🔐'
        }]);
      };
    }
  }
  console.info('[HalDo v183] Medical Vault Migration Pro bereit. Keine automatische Migration gestartet.');
})(window, document);
