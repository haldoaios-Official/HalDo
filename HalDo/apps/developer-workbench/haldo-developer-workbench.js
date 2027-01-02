/* HalDo Developer Workbench — canonical developer app, stable ID: devtools.
 * Public project inventory is read-only. No GitHub write token, direct commit,
 * automatic file deletion or production deployment is implemented here.
 */
(function(window, document) {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win || typeof H.Win.open !== 'function') {
    console.error('[HalDo Developer Workbench] Window manager unavailable.');
    return;
  }
  if (H.DeveloperWorkbench && H.DeveloperWorkbench.version === '1.1.0') return;

  var APP_ID = 'devtools';
  var APP_NAME = 'HalDo Entwickler Pro Max';
  var STORAGE_KEY = 'haldo_developer_workbench_v1';
  var MAX_NOTES = 10000;
  var MAX_BACKUP_BYTES = 32768;
  var scriptUrl = document.currentScript && document.currentScript.src
    ? document.currentScript.src
    : new URL('./HalDo/apps/developer-workbench/haldo-developer-workbench.js', window.location.href).href;

  function assetUrl(name) {
    return new URL('../../../' + name, scriptUrl).toString();
  }
  function notify(message, type) {
    try {
      if (H.Toast && typeof H.Toast.show === 'function') H.Toast.show(String(message), 2600, type || 'info');
      else if (typeof H.Notify === 'function') H.Notify(String(message), type || 'info');
    } catch (error) { console.warn('[HalDo Developer Workbench]', error); }
  }
  function loadNotes() {
    try {
      var value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) || 'null');
      return value && value.schemaVersion === 1 && typeof value.notes === 'string'
        ? value.notes.slice(0, MAX_NOTES) : '';
    } catch (_) { return ''; }
  }
  function saveNotes(notes) {
    if (typeof notes !== 'string' || notes.length > MAX_NOTES) throw new Error('Maximal ' + MAX_NOTES + ' Zeichen erlaubt.');
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
      schemaVersion: 1, notes: notes, updatedAt: new Date().toISOString()
    }));
  }
  function utf8Size(value) {
    var total = 0;
    for (var index = 0; index < value.length; index += 1) {
      var code = value.charCodeAt(index);
      if (code < 0x80) total += 1;
      else if (code < 0x800) total += 2;
      else if (code >= 0xD800 && code <= 0xDBFF && index + 1 < value.length &&
               value.charCodeAt(index + 1) >= 0xDC00 && value.charCodeAt(index + 1) <= 0xDFFF) {
        total += 4; index += 1;
      } else total += 3;
    }
    return total;
  }
  function validateBackup(value) {
    if (!value || Object.getPrototypeOf(value) !== Object.prototype) throw new Error('Kein einfaches JSON-Objekt.');
    var keys = Object.keys(value).sort();
    var expected = ['createdAt', 'notes', 'product', 'schemaVersion'];
    if (keys.length !== expected.length || keys.some(function(key, index) { return key !== expected[index]; })) {
      throw new Error('Unbekannte oder fehlende Sicherungsfelder.');
    }
    if (value.schemaVersion !== 1 || value.product !== 'HalDo Developer Workbench') throw new Error('Sicherungsversion nicht unterstützt.');
    if (typeof value.createdAt !== 'string' || !Number.isFinite(Date.parse(value.createdAt))) throw new Error('Sicherungsdatum ungültig.');
    if (typeof value.notes !== 'string' || value.notes.length > MAX_NOTES) throw new Error('Notizen ungültig oder zu groß.');
    return { notes: value.notes };
  }
  function downloadJson(name, data) {
    var url = window.URL.createObjectURL(new Blob([data], { type: 'application/json' }));
    var link = document.createElement('a');
    link.href = url; link.download = name; link.hidden = true;
    document.body.appendChild(link); link.click(); link.remove();
    window.setTimeout(function() { window.URL.revokeObjectURL(url); }, 1000);
  }
  function githubFileUrl(filePath) {
    if (typeof filePath !== 'string' || !filePath || filePath.charAt(0) === '/' ||
        filePath.indexOf('\\') !== -1 ||
        filePath.split('/').some(function(part) { return !part || part === '.' || part === '..'; })) return null;
    return 'https://github.com/haldoaios-Official/HalDo/blob/main/' +
      filePath.split('/').map(encodeURIComponent).join('/');
  }
  function auditRegistry() {
    var apps = H.Registry && Array.isArray(H.Registry.featured) ? H.Registry.featured : [];
    var seen = Object.create(null);
    var duplicates = [];
    apps.forEach(function(app) {
      if (!app || typeof app.id !== 'string' || !app.id) return;
      if (seen[app.id]) duplicates.push(app.id);
      seen[app.id] = true;
    });
    var placements = [];
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function(letter) {
      var list = H.Master && typeof H.Master.getCategoryApps === 'function'
        ? H.Master.getCategoryApps(letter) || [] : [];
      list.forEach(function(app) {
        if (app && typeof app.id === 'string') placements.push({ id: app.id, category: letter });
      });
    });
    var counts = Object.create(null);
    placements.forEach(function(item) { counts[item.id] = (counts[item.id] || 0) + 1; });
    return {
      apps: Object.keys(seen).length,
      appIds: Object.keys(seen),
      duplicates: duplicates,
      duplicatePlacements: Object.keys(counts).filter(function(id) { return counts[id] > 1; }),
      placements: placements.length,
      uniqueMappedIds: Object.keys(counts).length
    };
  }
  function auditAzCatalog(catalog) {
    var categories = catalog && Array.isArray(catalog.categories) ? catalog.categories : [];
    var mappedIds = Object.create(null);
    var registeredIds = Object.create(null);
    var unresolvedIds = Object.create(null);
    var runtimeIds = Object.create(null);
    var topLevelUnresolvedIds = Object.create(null);
    var duplicates = [];
    var invalid = [];
    var plannedCapacity = 0;
    var staticCategoryIds = 0;
    var moduleOwnedCategoryIds = 0;
    var systemOwnedCategoryIds = 0;
    var categoryCodes = [];

    function addIds(target, values, categoryCode, label, objectEntries) {
      if (!Array.isArray(values)) {
        invalid.push(categoryCode + ': ' + label + ' fehlt');
        return;
      }
      values.forEach(function (item) {
        var id = objectEntries ? (item && item.id) : item;
        if (typeof id !== 'string' || !id.trim()) {
          invalid.push(categoryCode + ': ungültige ID in ' + label);
          return;
        }
        id = id.trim();
        if (target[id]) duplicates.push(categoryCode + ': doppelte ID ' + id + ' in ' + label);
        target[id] = true;
      });
    }

    categories.forEach(function (category) {
      if (!category || typeof category.code !== 'string' ||
          !/^[A-Z]$/.test(category.code) ||
          !Number.isSafeInteger(category.plannedSlots) || category.plannedSlots < 0) {
        invalid.push('Ungültige Kategorie oder Sollplatz-Anzahl');
        return;
      }
      if (categoryCodes.indexOf(category.code) !== -1) {
        invalid.push('Doppelter A–Z-Kategoriecode: ' + category.code);
      }
      categoryCodes.push(category.code);
      plannedCapacity += category.plannedSlots;
      staticCategoryIds += Array.isArray(category.staticIds) ? category.staticIds.length : 0;
      moduleOwnedCategoryIds += Array.isArray(category.moduleOwnedIds) ? category.moduleOwnedIds.length : 0;
      systemOwnedCategoryIds += Array.isArray(category.systemOwnedIds) ? category.systemOwnedIds.length : 0;
      addIds(mappedIds, category.staticIds, category.code, 'staticIds', false);
      addIds(mappedIds, category.moduleOwnedIds, category.code, 'moduleOwnedIds', false);
      addIds(mappedIds, category.systemOwnedIds, category.code, 'systemOwnedIds', false);
      addIds(registeredIds, category.registeredApps, category.code, 'registeredApps', true);
      addIds(unresolvedIds, category.unresolvedPlannedApps, category.code, 'unresolvedPlannedApps', true);
    });

    var mappedCount = Object.keys(mappedIds).length;
    var registeredCount = Object.keys(registeredIds).length;
    var unresolvedCount = Object.keys(unresolvedIds).length;
    var unnamedPlanSlots = plannedCapacity - mappedCount;
    var runtimeRegistry = catalog && catalog.runtimeRegistry;
    var baseRuntimeCount = 0;
    var dynamicRuntimeCount = 0;

    function addRuntimeIds(values, label) {
      if (!Array.isArray(values)) {
        invalid.push('Runtime-Registry ' + label + ' fehlt');
        return;
      }
      values.forEach(function (item) {
        var id = item && item.id;
        if (typeof id !== 'string' || !id.trim()) {
          invalid.push('Ungültige Runtime-ID in ' + label);
          return;
        }
        id = id.trim();
        if (runtimeIds[id]) invalid.push('Doppelte Runtime-ID: ' + id);
        runtimeIds[id] = true;
        if (!registeredIds[id]) invalid.push('Runtime-App ist keiner registrierten A–Z-ID zugeordnet: ' + id);
      });
    }

    if (runtimeRegistry) {
      baseRuntimeCount = Array.isArray(runtimeRegistry.baseFeaturedApps) ? runtimeRegistry.baseFeaturedApps.length : 0;
      dynamicRuntimeCount = Array.isArray(runtimeRegistry.dynamicModuleApps) ? runtimeRegistry.dynamicModuleApps.length : 0;
      addRuntimeIds(runtimeRegistry.baseFeaturedApps, 'baseFeaturedApps');
      addRuntimeIds(runtimeRegistry.dynamicModuleApps, 'dynamicModuleApps');
    } else {
      invalid.push('Runtime-Registry fehlt');
    }
    Object.keys(registeredIds).forEach(function (id) {
      if (!runtimeIds[id]) invalid.push('Registrierte A–Z-ID fehlt in der Runtime-Registry: ' + id);
      if (unresolvedIds[id]) invalid.push('ID ist gleichzeitig registriert und geplant: ' + id);
      if (!mappedIds[id]) invalid.push('Registrierte A–Z-ID fehlt in den Kategoriezuordnungen: ' + id);
    });
    Object.keys(unresolvedIds).forEach(function (id) {
      if (!mappedIds[id]) invalid.push('Plan-ID fehlt in den Kategoriezuordnungen: ' + id);
    });
    Object.keys(mappedIds).forEach(function (id) {
      if (!registeredIds[id] && !unresolvedIds[id]) {
        invalid.push('Kategorie-ID ist weder registriert noch als Plan-ID markiert: ' + id);
      }
    });

    if (!catalog || !Array.isArray(catalog.unresolvedPlannedIds)) {
      invalid.push('Globale Liste der offenen Plan-IDs fehlt');
    } else {
      catalog.unresolvedPlannedIds.forEach(function (item) {
        var id = item && item.id;
        if (typeof id !== 'string' || !id.trim()) {
          invalid.push('Ungültige ID in der globalen Planliste');
          return;
        }
        id = id.trim();
        if (topLevelUnresolvedIds[id]) duplicates.push('Doppelte globale Plan-ID: ' + id);
        topLevelUnresolvedIds[id] = true;
        if (!unresolvedIds[id]) invalid.push('Globale Plan-ID fehlt in den A–Z-Kategorien: ' + id);
      });
    }
    Object.keys(unresolvedIds).forEach(function (id) {
      if (!topLevelUnresolvedIds[id]) invalid.push('Kategorie-Plan-ID fehlt in der globalen Planliste: ' + id);
    });

    var snapshot = catalog && catalog.verifiedSnapshot || {};
    var snapshotMatches = snapshot.categoryCount === categories.length &&
      snapshot.plannedCapacity === plannedCapacity &&
      snapshot.staticCategoryIds === staticCategoryIds &&
      snapshot.staticCategoryIdsUnique === staticCategoryIds &&
      snapshot.moduleOwnedCategoryIds === moduleOwnedCategoryIds &&
      snapshot.systemOwnedCategoryIds === systemOwnedCategoryIds &&
      snapshot.allMappedCategoryIds === mappedCount &&
      snapshot.mappedCategoryDuplicates === 0 &&
      snapshot.runtimeRegistryApps === registeredCount &&
      snapshot.registeredAppsMapped === registeredCount &&
      snapshot.baseFeaturedRegistryApps === baseRuntimeCount &&
      snapshot.dynamicRegistryApps === dynamicRuntimeCount &&
      snapshot.unresolvedPlannedIds === unresolvedCount &&
      snapshot.unnamedPlanSlots === unnamedPlanSlots &&
      topLevelUnresolvedIds && Object.keys(topLevelUnresolvedIds).length === unresolvedCount;

    return {
      valid: !!catalog && catalog.schemaVersion === 1 &&
        categoryCodes.join('') === 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' &&
        categories.length === 26 && plannedCapacity === 375 &&
        duplicates.length === 0 && invalid.length === 0 &&
        unnamedPlanSlots >= 0 &&
        registeredCount + unresolvedCount === mappedCount &&
        Object.keys(runtimeIds).length === registeredCount &&
        Object.keys(topLevelUnresolvedIds).length === unresolvedCount &&
        snapshotMatches,
      categoryCount: categories.length,
      plannedCapacity: plannedCapacity,
      staticCategoryIds: staticCategoryIds,
      moduleOwnedCategoryIds: moduleOwnedCategoryIds,
      systemOwnedCategoryIds: systemOwnedCategoryIds,
      uniqueMappedIds: mappedCount,
      registeredApps: registeredCount,
      registeredAppIds: Object.keys(registeredIds),
      unresolvedPlanIds: unresolvedCount,
      unnamedPlanSlots: unnamedPlanSlots,
      duplicates: duplicates,
      invalid: invalid,
      snapshotMatches: snapshotMatches
    };
  }
  function auditCatalog(catalog) {
    var entries = catalog && Array.isArray(catalog.entries) ? catalog.entries : [];
    var paths = Object.create(null), statuses = Object.create(null), invalid = [];
    entries.forEach(function(entry) {
      if (!entry || typeof entry.path !== 'string' || !entry.path || entry.path.charAt(0) === '/' ||
          entry.path.indexOf('\\') !== -1 ||
          entry.path.split('/').some(function(part) { return !part || part === '.' || part === '..'; }) ||
          !Number.isSafeInteger(entry.size) || entry.size < 0 || typeof entry.status !== 'string') {
        invalid.push(entry && entry.path ? String(entry.path) : '[Pfad fehlt]');
        return;
      }
      paths[entry.path] = (paths[entry.path] || 0) + 1;
      statuses[entry.status] = (statuses[entry.status] || 0) + 1;
    });
    var duplicates = Object.keys(paths).filter(function(path) { return paths[path] > 1; });
    var declared = catalog && catalog.statusCounts || {};
    var countsMatch = Object.keys(statuses).length === Object.keys(declared).length &&
      Object.keys(statuses).every(function(status) { return declared[status] === statuses[status]; });
    return {
      count: entries.length,
      duplicates: duplicates,
      invalid: invalid,
      countsMatch: countsMatch,
      valid: !!catalog && catalog.schemaVersion === 1 && catalog.fileCount === entries.length &&
        duplicates.length === 0 && invalid.length === 0 && countsMatch
    };
  }
  function openTool(handler, label) {
    if (typeof handler !== 'function') {
      notify(label + ' ist in diesem Build nicht verfügbar.', 'warning');
      return;
    }
    try { handler(); }
    catch (error) { notify(label + ': ' + (error && error.message || error), 'error'); }
  }

  function mount(root) {
    if (!root || root.dataset.haldoWorkbenchMounted === 'true') return;
    root.dataset.haldoWorkbenchMounted = 'true';
    root.className = 'haldo-developer-workbench-root';
    root.innerHTML =
      '<style>' +
      '.hdw{height:100%;min-height:520px;display:flex;flex-direction:column;gap:12px;padding:14px;box-sizing:border-box;color:var(--text,#e8eef8);font:13px/1.45 system-ui,sans-serif;overflow:hidden}' +
      '.hdw *{box-sizing:border-box}.hdw-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap}.hdw-title{font-size:20px;font-weight:800;margin:0}.hdw-muted{color:var(--muted,#95a3b8);font-size:12px}.hdw-tabs{display:flex;gap:6px;flex-wrap:wrap;border-bottom:1px solid var(--border,rgba(255,255,255,.14));padding-bottom:8px}.hdw-btn,.hdw-tab{border:1px solid var(--border,rgba(255,255,255,.18));background:rgba(255,255,255,.05);color:inherit;border-radius:9px;padding:8px 11px;cursor:pointer;font:inherit}.hdw-tab[aria-selected=true],.hdw-btn.primary{background:var(--accent,rgba(50,150,255,.25));border-color:var(--accent,#3996e8)}.hdw-btn:focus-visible,.hdw-tab:focus-visible,.hdw a:focus-visible,.hdw input:focus-visible,.hdw textarea:focus-visible,.hdw select:focus-visible{outline:2px solid var(--accent,#56aaff);outline-offset:2px}.hdw-content{min-height:0;overflow:auto;flex:1;padding-right:2px}.hdw-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.hdw-card{min-width:0;border:1px solid var(--border,rgba(255,255,255,.14));background:rgba(255,255,255,.035);border-radius:12px;padding:12px}.hdw-card strong{display:block;font-size:20px;font-weight:800;overflow-wrap:anywhere}.hdw-card small{display:block;color:var(--muted,#95a3b8);font-size:11px}.hdw-section-title{font-size:15px;margin:16px 0 8px}.hdw-toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}.hdw-field{min-width:0;max-width:100%;background:rgba(0,0,0,.12);color:inherit;border:1px solid var(--border,rgba(255,255,255,.18));border-radius:8px;padding:8px;font:inherit}.hdw-search{flex:1;min-width:180px}.hdw-list{display:flex;flex-direction:column;gap:6px}.hdw-file{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px;border:1px solid var(--border,rgba(255,255,255,.12));border-radius:9px;padding:9px}.hdw-file a{color:var(--accent,#74b7ff);overflow-wrap:anywhere}.hdw-file small{display:block;color:var(--muted,#95a3b8)}.hdw-status{font-size:11px;border:1px solid var(--border,rgba(255,255,255,.16));padding:3px 7px;border-radius:999px;white-space:nowrap}.hdw-status.ok{color:#69d7a1}.hdw-status.warn{color:#f3c56b}.hdw-tools{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.hdw-tools .hdw-card{display:flex;flex-direction:column;gap:8px}.hdw-tool-desc{color:var(--muted,#95a3b8);min-height:36px;font-size:12px}.hdw-note{width:100%;min-height:180px;resize:vertical}.hdw-report{padding:10px;border-radius:9px;background:rgba(0,0,0,.12);border:1px solid var(--border,rgba(255,255,255,.12));white-space:pre-wrap;overflow-wrap:anywhere}.hdw-warning{border-left:3px solid #e6b856;padding:9px 11px;background:rgba(230,184,86,.08);border-radius:7px}.hdw-empty{padding:18px;text-align:center;color:var(--muted,#95a3b8)}.hdw-footer{font-size:11px;color:var(--muted,#95a3b8);border-top:1px solid var(--border,rgba(255,255,255,.14));padding-top:8px}.hdw-document{margin-top:10px;padding:12px;border:1px solid var(--border,rgba(255,255,255,.14));border-radius:10px;background:rgba(0,0,0,.14);white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal;font:12px/1.6 system-ui,sans-serif;color:inherit}' +
      '@media(max-width:700px){.hdw{padding:9px;gap:8px}.hdw-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hdw-tools{grid-template-columns:repeat(2,minmax(0,1fr))}.hdw-title{font-size:17px}.hdw-file{grid-template-columns:1fr}.hdw-search{min-width:120px}}' +
      '@media(max-width:420px){.hdw-tools{grid-template-columns:1fr}.hdw-card{padding:9px}.hdw-tabs{gap:4px}.hdw-tab{padding:7px 8px;font-size:12px}.hdw-activity-row{flex-direction:column}.hdw-activity-badge{align-self:flex-start}}' +
      '.hdw-activity-head{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap}.hdw-activity-row{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:10px;border:1px solid var(--border,rgba(255,255,255,.13));border-radius:10px;background:rgba(255,255,255,.025)}.hdw-activity-main{min-width:0;flex:1}.hdw-activity-main strong{display:block;overflow-wrap:anywhere}.hdw-activity-meta{font-size:11px;color:var(--muted,#95a3b8);margin-top:4px;overflow-wrap:anywhere}.hdw-activity-links{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px}.hdw-activity-links a,.hdw-activity-run a{color:var(--accent,#74b7ff);font-size:12px}.hdw-activity-badge{font-size:10px;border:1px solid var(--border,rgba(255,255,255,.16));padding:3px 7px;border-radius:999px;white-space:nowrap}.hdw-activity-badge.ok{color:#69d7a1}.hdw-activity-badge.warn{color:#f3c56b}.hdw-activity-badge.bad{color:#ff8b8b}.hdw-activity-refresh{white-space:nowrap}.hdw-activity-section{display:flex;flex-direction:column;gap:7px;margin-top:14px}.hdw-activity-run-list{display:flex;flex-direction:column;gap:4px;margin-top:8px}.hdw-activity-run{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--muted,#95a3b8)}' +
      '</style><div class="hdw">' +
        '<header class="hdw-head"><div><h2 class="hdw-title">👨‍💻 HalDo Entwickler Pro Max</h2><div class="hdw-muted">Eine Werkstatt · eine App-ID · sichere vorhandene Werkzeuge</div></div><span>Workbench 1.1.0</span></header>' +
        '<nav class="hdw-tabs" aria-label="Entwickler-Werkstatt">' +
          '<button class="hdw-tab" data-wb-tab="overview" aria-selected="true">Übersicht</button>' +
        '<button class="hdw-tab" data-wb-tab="activity" aria-selected="false">Arbeitsprotokoll</button>' +
          '<button class="hdw-tab" data-wb-tab="files" aria-selected="false">Projektdateien</button>' +
          '<button class="hdw-tab" data-wb-tab="tools" aria-selected="false">Werkzeuge</button>' +
          '<button class="hdw-tab" data-wb-tab="backup" aria-selected="false">Sicherung</button>' +
          '<button class="hdw-tab" data-wb-tab="security" aria-selected="false">Sicherheit & Freigabe</button>' +
          '<button class="hdw-tab" data-wb-tab="masterplan" aria-selected="false">Gesamtprüfung & Masterplan</button>' +
        '</nav><main class="hdw-content" data-wb-content aria-live="polite"></main>' +
        '<footer class="hdw-footer">Inventur nur lesend. Dateien werden nicht automatisch verändert, gelöscht oder deployed. Quellcode-Änderungen laufen über überprüfte Commits und Pull Requests.</footer></div>';

    var content = root.querySelector('[data-wb-content]');
    var state = {
      tab: 'overview', catalog: null, audit: null, registry: auditRegistry(),
      activity: { loading: false, loaded: false, pulls: [], runs: [], commits: [], errors: [], updatedAt: '' },
      activityRequestId: 0,
      azAudit: null, azCatalogError: '',
      statusLine: 'Lädt Projektinventar …', loadError: '', query: '', fileStatus: 'all',
      limit: 80, notes: loadNotes(), backupStatus: 'Lokale Notizen sind bereit.',
      masterplanText: '', masterplanError: '', systemAuditText: '', systemAuditError: ''
    };

    function renderFiles() {
      var list = content.querySelector('[data-wb-file-list]');
      var summary = content.querySelector('[data-wb-file-summary]');
      if (!list || !summary) return;
      list.textContent = '';
      var entries = state.catalog && Array.isArray(state.catalog.entries) ? state.catalog.entries.slice() : [];
      var filtered = entries.filter(function(entry) {
        var path = String(entry.path || '');
        var query = state.query.toLowerCase();
        return (state.fileStatus === 'all' || entry.status === state.fileStatus) &&
          (!query || path.toLowerCase().indexOf(query) !== -1);
      });
      summary.textContent = filtered.length + ' Treffer · ' + entries.length + ' katalogisierte Dateien';
      filtered.slice(0, state.limit).forEach(function(entry) {
        var row = document.createElement('div');
        row.className = 'hdw-file';
        var info = document.createElement('div');
        var link = document.createElement('a');
        var url = githubFileUrl(entry.path);
        link.textContent = entry.path;
        if (url) { link.href = url; link.target = '_blank'; link.rel = 'noopener noreferrer'; }
        else { link.textContent += ' · ungültiger Pfad'; }
        info.appendChild(link);
        var detail = document.createElement('small');
        detail.textContent = String(entry.area || entry.type || 'Datei') + ' · ' + String(entry.size) + ' Bytes';
        info.appendChild(detail);
        var badge = document.createElement('span');
        badge.className = 'hdw-status';
        badge.classList.add(entry.status === 'loaded-in-shell' ? 'ok' : 'warn');
        badge.textContent = entry.status || 'ohne Status';
        row.appendChild(info); row.appendChild(badge); list.appendChild(row);
      });
      if (!filtered.length) {
        var empty = document.createElement('div');
        empty.className = 'hdw-empty';
        empty.textContent = 'Keine passenden Dateien gefunden.';
        list.appendChild(empty);
      }
      var more = content.querySelector('[data-wb-more]');
      if (more) {
        more.hidden = filtered.length <= state.limit;
        more.textContent = 'Weitere ' + Math.min(80, filtered.length - state.limit) + ' anzeigen';
      }
    }

    function renderOverview() {
      var audit = state.audit, registry = state.registry;
      content.innerHTML = '<section class="hdw-grid">' +
        '<article class="hdw-card"><small>Projektdateien</small><strong>' + (audit ? audit.count : '—') + '</strong><small>' + (audit && audit.valid ? 'Katalog strukturell konsistent' : 'Prüfung offen oder fehlerhaft') + '</small></article>' +
        '<article class="hdw-card"><small>Registry-Apps</small><strong>' + registry.apps + '</strong><small>' + (registry.duplicates.length ? 'Doppelte App-IDs gefunden' : 'Keine doppelten App-IDs') + '</small></article>' +
        '<article class="hdw-card"><small>A–Z-Zuordnungen</small><strong>' + registry.placements + '</strong><small>' + registry.duplicatePlacements.length + ' mehrfach zugeordnete IDs</small></article>' +
        '<article class="hdw-card"><small>Katalogstatus</small><strong>' + (audit && audit.valid ? 'PASS' : 'OFFEN') + '</strong><small>' + (state.loadError || state.statusLine) + '</small></article></section>' +
        '<h3 class="hdw-section-title">Arbeitsablauf</h3><div class="hdw-warning">Erst prüfen, dann gezielt ändern und anschließend die passende Browser- und CI-Prüfung ausführen. Die Werkstatt löscht keine Dateien und schreibt nicht direkt nach GitHub.</div>' +
        '<div class="hdw-tools" style="margin-top:10px">' +
        '<article class="hdw-card"><strong>🔎 Inventur</strong><div class="hdw-tool-desc">Projektkatalog, Dateipfade und Registry-Duplikate prüfen.</div><button class="hdw-btn" data-wb-tab-open="files">Projektdateien prüfen</button></article>' +
        '<article class="hdw-card"><strong>🧪 Debugging</strong><div class="hdw-tool-desc">Vorhandene Sandbox, Terminal und Debugger öffnen.</div><button class="hdw-btn" data-wb-tab-open="tools">Werkzeuge öffnen</button></article>' +
        '<article class="hdw-card"><strong>🛡️ Freigabe</strong><div class="hdw-tool-desc">Sicherheitsgrenzen und menschliche Prüfschritte ansehen.</div><button class="hdw-btn" data-wb-tab-open="security">Freigabe prüfen</button></article>' +
        '<article class="hdw-card"><strong>📡 Arbeitsprotokoll</strong><div class="hdw-tool-desc">Offene Pull Requests, letzte Main-Commits und sichtbare CI-Läufe direkt aus GitHub lesen.</div><button class="hdw-btn" data-wb-tab-open="activity">Repository-Fortschritt ansehen</button></article></div>' +
        '<h3 class="hdw-section-title">Befund</h3><div class="hdw-report" data-wb-report></div>';
      content.querySelector('[data-wb-report]').textContent = [
        'Katalog: ' + (audit && audit.valid ? 'strukturell gültig' : 'nicht vollständig geprüft'),
        'Registry-Duplikate: ' + registry.duplicates.length,
        'Mehrfach-Zuordnungen: ' + registry.duplicatePlacements.length,
        'Doppelte Dateipfade: ' + (audit ? audit.duplicates.length : 'nicht geprüft'),
        'Ungültige Katalogeinträge: ' + (audit ? audit.invalid.length : 'nicht geprüft')
      ].join('\n');
    }

    function renderFilesTab() {
      content.innerHTML = '<h3 class="hdw-section-title" style="margin-top:0">Projektdateien · nur lesen</h3>' +
        '<div class="hdw-toolbar"><input class="hdw-field hdw-search" data-wb-file-query type="search" placeholder="Pfad oder Dateiname suchen" aria-label="Projektdateien durchsuchen">' +
        '<select class="hdw-field" data-wb-file-status aria-label="Dateistatus filtern"><option value="all">Alle Status</option><option value="loaded-in-shell">In Shell geladen</option><option value="repository-source">Quellcode</option><option value="quality-tooling">Qualitätsprüfung</option><option value="documentation">Dokumentation</option><option value="asset-unverified">Asset ungeprüft</option><option value="backend-scaffold">Backend-Grundlage</option></select></div>' +
        '<div class="hdw-muted" data-wb-file-summary></div><div class="hdw-list" data-wb-file-list></div><button class="hdw-btn" data-wb-more hidden>Weitere anzeigen</button>';
      content.querySelector('[data-wb-file-query]').value = state.query;
      content.querySelector('[data-wb-file-status]').value = state.fileStatus;
      renderFiles();
    }

    function renderTools() {
      content.innerHTML = '<h3 class="hdw-section-title" style="margin-top:0">Vorhandene Werkzeuge</h3><div class="hdw-tools">' +
        '<article class="hdw-card"><strong>💻 Code-Editor</strong><div class="hdw-tool-desc">Bestehenden Editor mit Sandbox-Frame und Worker verwenden.</div><button class="hdw-btn primary" data-wb-tool="code">Code-Editor öffnen</button></article>' +
        '<article class="hdw-card"><strong>⌨️ Terminal</strong><div class="hdw-tool-desc">Vorhandenes Terminal starten; Browsergrenzen beachten.</div><button class="hdw-btn" data-wb-tool="terminal">Terminal öffnen</button></article>' +
        '<article class="hdw-card"><strong>🔌 API-Tester</strong><div class="hdw-tool-desc">Bestehenden API-Tester als Unterwerkzeug öffnen.</div><button class="hdw-btn" data-wb-tool="api">API-Tester öffnen</button></article>' +
        '<article class="hdw-card"><strong>🐛 Debugger</strong><div class="hdw-tool-desc">Vorhandene isolierte Debug-Konsole öffnen.</div><button class="hdw-btn" data-wb-tool="debugger">Debugger öffnen</button></article>' +
        '<article class="hdw-card"><strong>🖥️ System Center</strong><div class="hdw-tool-desc">Zentrale App-Inventur, Funktionsprüfung und Akzeptanzmatrix.</div><button class="hdw-btn" data-wb-tool="system">System Center öffnen</button></article>' +
        '<article class="hdw-card"><strong>🧩 Abhängigkeitsprüfung</strong><div class="hdw-tool-desc">Lokale Skriptpfade, doppelte Einbindungen und Registry-Startziele lesen; externe Skripte werden nicht abgefragt.</div><button class="hdw-btn" data-wb-tool="dependencies">Abhängigkeiten prüfen</button></article>' +
        '<article class="hdw-card"><strong>🆙 Update Center</strong><div class="hdw-tool-desc">Vorhandenes Update-Modul öffnen; kein automatisches Deployment.</div><button class="hdw-btn" data-wb-tool="update">Update Center öffnen</button></article>' +
        '<article class="hdw-card"><strong>💾 Backup & Recovery</strong><div class="hdw-tool-desc">Vorhandenes OS-Backup-Modul öffnen. Workbench-Notizen separat sichern.</div><button class="hdw-btn" data-wb-tool="recovery">Backup & Recovery öffnen</button></article>' +
        '<article class="hdw-card"><strong>📋 GitHub</strong><div class="hdw-tool-desc">Quellcode, PRs und Actions prüfen; Änderungen nur über überprüfte PRs.</div><a class="hdw-btn" href="https://github.com/haldoaios-Official/HalDo" target="_blank" rel="noopener noreferrer">Repository öffnen</a></article>' +
        '<article class="hdw-card"><strong>✅ GitHub Actions</strong><div class="hdw-tool-desc">Rote und grüne Workflow-Läufe ansehen.</div><a class="hdw-btn" href="https://github.com/haldoaios-Official/HalDo/actions" target="_blank" rel="noopener noreferrer">Prüfläufe öffnen</a></article></div>';
    }

    function renderBackup() {
      content.innerHTML = '<h3 class="hdw-section-title" style="margin-top:0">Workbench-Notizen sichern</h3>' +
        '<div class="hdw-warning">Diese lokale Sicherung umfasst ausschließlich die hier gespeicherten Notizen. Sie ist nicht verschlüsselt und ersetzt kein vollständiges HalDo-Systembackup. Keine Passwörter, API-Schlüssel, Patientendaten oder anderen Geheimnisse eintragen.</div>' +
        '<label class="hdw-section-title" for="hdw-notes">Eigene Arbeitsnotizen</label><textarea id="hdw-notes" class="hdw-field hdw-note" maxlength="' + MAX_NOTES + '" placeholder="Prüfhinweise, nächste Schritte, bekannte Grenzen …"></textarea>' +
        '<div class="hdw-toolbar"><button class="hdw-btn primary" data-wb-action="save">Notizen lokal speichern</button><button class="hdw-btn" data-wb-action="export">JSON-Sicherung exportieren</button><button class="hdw-btn" data-wb-action="import">Sicherung importieren</button><input type="file" accept="application/json,.json" data-wb-import hidden></div>' +
        '<div class="hdw-muted" data-wb-backup-status role="status"></div>';
      content.querySelector('#hdw-notes').value = state.notes;
      content.querySelector('[data-wb-backup-status]').textContent = state.backupStatus;
    }

    function renderSecurity() {
      var audit = state.audit, registry = state.registry;
      content.innerHTML = '<h3 class="hdw-section-title" style="margin-top:0">Sicherheits- und Freigabegrenzen</h3>' +
        '<div class="hdw-warning">Diese Werkstatt liest den öffentlichen Projektkatalog und öffnet vorhandene lokale Werkzeuge. Sie besitzt keinen GitHub-Schreibzugriff, kein Deployment-Token und keine Betriebssystemrechte.</div>' +
        '<div class="hdw-list" style="margin-top:10px">' +
        '<div class="hdw-card"><strong>Keine automatische Löschung</strong><span class="hdw-muted">Doppelte IDs/Pfade werden gemeldet. Quellcode wird erst nach Diff, Tests und menschlicher Freigabe entfernt.</span></div>' +
        '<div class="hdw-card"><strong>Kein direktes GitHub-Schreiben</strong><span class="hdw-muted">Codeänderungen gehen über nachvollziehbare Commits und Pull Requests. Diese Browser-App kann Repository-Dateien nicht selbst committen.</span></div>' +
        '<div class="hdw-card"><strong>Codeausführung bleibt begrenzt</strong><span class="hdw-muted">Der vorhandene Code-Editor verwendet einen isolierten Sandbox-Frame/Worker; diese Oberfläche umgeht diese Grenze nicht.</span></div>' +
        '<div class="hdw-card"><strong>Notizen sind unverschlüsselt lokal</strong><span class="hdw-muted">localStorage ist ursprungsgebunden, aber keine Tresor-/Mandantentrennung. Keine Geheimnisse speichern.</span></div>' +
        '<div class="hdw-card"><strong>Freigabe bleibt pro App</strong><span class="hdw-muted">Ein grüner gemeinsamer Workflow ersetzt nicht die neun individuellen Release-Gates einer App.</span></div></div>' +
        '<h3 class="hdw-section-title">Aktueller lokaler Prüfbefund</h3><div class="hdw-report" data-wb-security-report></div>';
      content.querySelector('[data-wb-security-report]').textContent = [
        'Projektkatalog: ' + (audit && audit.valid ? 'PASS' : 'OFFEN'),
        'Registry-Duplikate: ' + registry.duplicates.length,
        'Mehrfach-Zuordnungen: ' + registry.duplicatePlacements.length,
        'Doppelte Dateipfade: ' + (audit ? audit.duplicates.length : 'nicht geprüft'),
        'Ungültige Katalogeinträge: ' + (audit ? audit.invalid.length : 'nicht geprüft')
      ].join('\n');
    }

    function renderMasterplan() {
      var live = state.registry || auditRegistry();
      var az = state.azAudit;
      var liveIds = (live.appIds || []).slice().sort();
      var catalogIds = (az && az.registeredAppIds || []).slice().sort();
      var liveIdsMatch = liveIds.length === catalogIds.length &&
        liveIds.every(function (id, index) { return id === catalogIds[index]; });
      var aligned = !!(az && az.valid &&
        live.apps === az.registeredApps &&
        live.uniqueMappedIds === az.registeredApps &&
        liveIdsMatch &&
        live.duplicates.length === 0 &&
        live.duplicatePlacements.length === 0);
      var statusText = !az
        ? (state.azCatalogError || 'A–Z-Produktkatalog wird geladen …')
        : (!az.valid
          ? 'A–Z-Katalogprüfung meldet Befunde. Die Zähler werden nicht als freigegeben angezeigt.'
          : (aligned
            ? 'Live-Registry und A–Z-Katalog stimmen überein: ' + live.apps + ' aktive Apps; Plan-IDs bleiben getrennt.'
            : 'Abweichung zwischen Live-Registry und A–Z-Katalog. Registry: ' + live.apps +
              ', Katalog: ' + az.registeredApps + '. Vor Änderungen zuerst die Quellen prüfen.'));
      content.innerHTML = '<h3 class="hdw-section-title" style="margin-top:0">Gesamtprüfung & Masterplan</h3>' +
        '<div class="hdw-muted">Live-Werte aus der geladenen Registry und dem kanonischen A–Z-Produktkatalog · aktueller Masterplan plus letzte vollständige Systemprüfung vom 21.12.2026</div>' +
        '<section class="hdw-grid" data-wb-masterplan-stats style="margin-top:10px">' +
        '<article class="hdw-card"><small>Live-Registry</small><strong data-wb-masterplan-stat="registry">' + live.apps + '</strong><small>' + (live.duplicates.length ? live.duplicates.length + ' doppelte IDs' : 'Keine doppelten App-IDs') + '</small></article>' +
        '<article class="hdw-card"><small>A–Z-Index</small><strong data-wb-masterplan-stat="mapped">' + (az && az.valid ? az.uniqueMappedIds : '—') + '</strong><small>' + (az && az.valid ? az.categoryCount + ' Kategorien · ' + az.registeredApps + ' live + ' + az.unresolvedPlanIds + ' Plan-IDs' : 'Katalogwerte noch nicht bestätigt') + '</small></article>' +
        '<article class="hdw-card"><small>Offene Planung</small><strong data-wb-masterplan-stat="unresolved">' + (az && az.valid ? az.unresolvedPlanIds : '—') + '</strong><small><span data-wb-masterplan-stat="unnamed">' + (az && az.valid ? az.unnamedPlanSlots : '—') + '</span> unbenannte von <span data-wb-masterplan-stat="capacity">' + (az && az.valid ? az.plannedCapacity : '—') + '</span> Sollplätzen</small></article>' +
        '<article class="hdw-card"><small>Kanonische Entwickler-App</small><strong>devtools</strong><small>Eine Werkstatt · keine zweite App</small></article></section>' +
        '<div class="hdw-warning" data-wb-masterplan-status role="status" style="margin-top:10px"></div>' +
        '<div class="hdw-warning" style="margin-top:10px">Eine Registry-Kachel oder ein grüner Workflow ist keine Produktfreigabe. Die App-spezifischen Release-Gates bleiben separat nachzuweisen.</div>' +
        '<pre class="hdw-document" data-wb-masterplan-doc aria-label="Gesamtprüfung und Masterplan"></pre>';
      var statusNode = content.querySelector('[data-wb-masterplan-status]');
      if (statusNode) statusNode.textContent = statusText;
      var documentNode = content.querySelector('[data-wb-masterplan-doc]');
      var documents = [];
      if (state.masterplanText) {
        documents.push('AKTUELLER MASTERPLAN\n\n' + state.masterplanText);
      } else if (state.masterplanError) {
        documents.push(state.masterplanError);
      }
      if (state.systemAuditText) {
        documents.push('LETZTE VOLLSTÄNDIGE SYSTEM-GESAMTPRÜFUNG (21.12.2026)\n\n' + state.systemAuditText);
      } else if (state.systemAuditError) {
        documents.push(state.systemAuditError);
      }
      documentNode.textContent = documents.join('\n\n\n') ||
        'Die versionierten Projektberichte werden geladen …';
    }

    function activityApi(endpoint) {
      if (typeof window.fetch !== 'function') return Promise.reject(new Error('Fetch ist in diesem Browser nicht verfügbar.'));
      var controller = typeof window.AbortController === 'function' ? new window.AbortController() : null;
      var timeout = window.setTimeout(function() {
        if (controller) controller.abort();
      }, 12000);
      var options = {
        method: 'GET',
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store'
      };
      if (controller) options.signal = controller.signal;
      return window.fetch('https://api.github.com/repos/haldoaios-Official/HalDo/' + endpoint, options)
        .then(function(response) {
          if (!response.ok) throw new Error('GitHub API HTTP ' + response.status);
          return response.json();
        })
        .then(function(data) {
          window.clearTimeout(timeout);
          return data;
        }, function(error) {
          window.clearTimeout(timeout);
          throw error;
        });
    }

    function activityDate(value) {
      var timestamp = Date.parse(value || '');
      if (!Number.isFinite(timestamp)) return 'Datum unbekannt';
      try {
        return new Intl.DateTimeFormat('de-DE', {
          dateStyle: 'medium', timeStyle: 'short'
        }).format(new Date(timestamp));
      } catch (_) {
        return new Date(timestamp).toLocaleString();
      }
    }

    function activityGithubUrl(value) {
      try {
        var url = new URL(String(value || ''));
        if (url.protocol === 'https:' && url.hostname === 'github.com' &&
            url.pathname.indexOf('/haldoaios-Official/HalDo/') === 0) return url.href;
      } catch (_) {}
      return '';
    }

    function activityNode(tag, className, text) {
      var node = document.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined && text !== null) node.textContent = String(text);
      return node;
    }

    function activityLink(parent, url, label) {
      var safeUrl = activityGithubUrl(url);
      if (!safeUrl) {
        parent.appendChild(activityNode('span', 'hdw-activity-meta', label));
        return;
      }
      var link = activityNode('a', '', label);
      link.href = safeUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      parent.appendChild(link);
    }

    function loadActivity() {
      if (state.activity.loading) return;
      state.activity.loading = true;
      state.activity.errors = [];
      var requestId = ++state.activityRequestId;
      if (state.tab === 'activity') renderActivity();

      function request(key, endpoint, validate) {
        return activityApi(endpoint).then(function(data) {
          if (!validate(data)) throw new Error('GitHub-Antwort für ' + key + ' hat ein unerwartetes Format.');
          return { key: key, data: data };
        }).catch(function(error) {
          return { key: key, error: String(error && error.message || error) };
        });
      }

      Promise.all([
        request('pulls', 'pulls?state=open&per_page=30&sort=updated&direction=desc', Array.isArray),
        request('runs', 'actions/runs?per_page=100', function(data) {
          return !!data && Array.isArray(data.workflow_runs);
        }),
        request('commits', 'commits?sha=main&per_page=5', Array.isArray)
      ]).then(function(results) {
        if (requestId !== state.activityRequestId) return;
        results.forEach(function(result) {
          if (result.error) {
            state.activity.errors.push(result.key + ': ' + result.error);
            return;
          }
          if (result.key === 'pulls') state.activity.pulls = result.data;
          else if (result.key === 'runs') state.activity.runs = result.data.workflow_runs;
          else if (result.key === 'commits') state.activity.commits = result.data;
        });
        state.activity.loading = false;
        state.activity.loaded = true;
        state.activity.updatedAt = new Date().toISOString();
        if (state.tab === 'activity') renderActivity();
      }).catch(function(error) {
        if (requestId !== state.activityRequestId) return;
        state.activity.loading = false;
        state.activity.errors = [String(error && error.message || error)];
        state.activity.loaded = true;
        state.activity.updatedAt = new Date().toISOString();
        if (state.tab === 'activity') renderActivity();
      });
    }

    function renderActivity() {
      var activity = state.activity;
      var openPulls = Array.isArray(activity.pulls) ? activity.pulls : [];
      var runs = Array.isArray(activity.runs) ? activity.runs : [];
      var commits = Array.isArray(activity.commits) ? activity.commits : [];
      var runningCount = runs.filter(function(run) {
        return run && run.status && run.status !== 'completed';
      }).length;
      var failedCount = runs.filter(function(run) {
        return run && run.status === 'completed' &&
          ['failure', 'timed_out', 'action_required'].indexOf(run.conclusion) !== -1;
      }).length;
      var successCount = runs.filter(function(run) {
        return run && run.status === 'completed' && run.conclusion === 'success';
      }).length;

      content.innerHTML =
        '<div class=\"hdw-activity-head\"><div><h3 class=\"hdw-section-title\" style=\"margin:0\">Arbeitsprotokoll & GitHub-Status</h3>' +
        '<div class=\"hdw-muted\">Nachvollziehbare Repository-Arbeit: offene PRs, letzte Main-Commits und GitHub-Actions.</div></div>' +
        '<button class=\"hdw-btn primary hdw-activity-refresh\" data-wb-action=\"refresh-activity\" ' +
        (activity.loading ? 'disabled' : '') + '>' + (activity.loading ? 'Aktualisiere …' : '↻ Aktualisieren') + '</button></div>' +
        '<section class=\"hdw-grid\" style=\"margin-top:10px\">' +
        '<article class=\"hdw-card\"><small>Offene Pull Requests</small><strong>' + openPulls.length + '</strong><small>Maximal 30 zuletzt geänderte</small></article>' +
        '<article class=\"hdw-card\"><small>CI-Läufe erfolgreich</small><strong>' + successCount + '</strong><small>Aus den 100 neuesten Actions-Läufen</small></article>' +
        '<article class=\"hdw-card\"><small>CI-Läufe in Arbeit</small><strong>' + runningCount + '</strong><small>Wartend oder laufend</small></article>' +
        '<article class=\"hdw-card\"><small>CI-Fehler im Ausschnitt</small><strong>' + failedCount + '</strong><small>Abgeschlossene fehlgeschlagene Läufe</small></article></section>' +
        '<div class=\"hdw-warning\" data-wb-activity-status role=\"status\" style=\"margin-top:10px\"></div>' +
        '<h3 class=\"hdw-section-title\">Offene Pull Requests</h3><div class=\"hdw-activity-section\" data-wb-activity-prs></div>' +
        '<h3 class=\"hdw-section-title\">Zuletzt auf main veröffentlicht</h3><div class=\"hdw-activity-section\" data-wb-activity-commits></div>' +
        '<div class=\"hdw-muted\" style=\"margin-top:12px\">Read-only-Snapshot: keine GitHub-Schreibrechte. Es werden höchstens 30 offene PRs, 100 aktuelle Actions-Läufe und 5 Main-Commits abgefragt. Ein fehlender Lauf im Ausschnitt ist kein Beweis, dass kein CI-Lauf existiert; die Anzeige ersetzt weder den Stable PR Gate noch die vollständige Freigabe.</div>';

      var statusNode = content.querySelector('[data-wb-activity-status]');
      var messages = [];
      if (activity.loading) messages.push('GitHub-Daten werden gelesen …');
      else if (activity.updatedAt) messages.push('Letzte Aktualisierung: ' + activityDate(activity.updatedAt));
      if (activity.errors.length) messages.push('Teilweise nicht verfügbar: ' + activity.errors.join(' · '));
      if (!activity.loaded && !activity.loading) messages.push('Noch nicht geladen. Aktualisieren, um den Repository-Stand abzurufen.');
      if (statusNode) statusNode.textContent = messages.join('\n');

      var pullList = content.querySelector('[data-wb-activity-prs]');
      if (!openPulls.length) {
        pullList.appendChild(activityNode('div', 'hdw-empty',
          activity.errors.some(function(error) { return error.indexOf('pulls:') === 0; })
            ? 'Pull Requests konnten nicht geladen werden.'
            : 'Keine offenen Pull Requests im geladenen Ausschnitt.'));
      } else {
        openPulls.slice(0, 30).forEach(function(pr) {
          var row = activityNode('article', 'hdw-activity-row');
          var main = activityNode('div', 'hdw-activity-main');
          main.appendChild(activityNode('strong', '', '#' + Number(pr.number || 0) + ' · ' + String(pr.title || 'Ohne Titel')));
          main.appendChild(activityNode('div', 'hdw-activity-meta',
            String(pr.head && pr.head.ref || 'Branch unbekannt') + ' → ' +
            String(pr.base && pr.base.ref || 'Ziel unbekannt') + ' · aktualisiert ' + activityDate(pr.updated_at)));
          var links = activityNode('div', 'hdw-activity-links');
          activityLink(links, pr.html_url, 'Pull Request öffnen');
          var matchingRuns = runs.filter(function(run) {
            return run && pr.head && run.head_sha && run.head_sha === pr.head.sha &&
              (!run.event || run.event === 'pull_request');
          });
          var ok = matchingRuns.filter(function(run) {
            return run.status === 'completed' && run.conclusion === 'success';
          }).length;
          var pending = matchingRuns.filter(function(run) {
            return run.status && run.status !== 'completed';
          }).length;
          var failed = matchingRuns.filter(function(run) {
            return run.status === 'completed' &&
              ['failure', 'timed_out', 'action_required'].indexOf(run.conclusion) !== -1;
          }).length;
          var other = matchingRuns.length - ok - pending - failed;
          var ciText = matchingRuns.length
            ? 'CI-Ausschnitt: ' + ok + ' erfolgreich · ' + pending + ' offen · ' + failed + ' fehlgeschlagen' +
              (other ? ' · ' + other + ' weitere' : '')
            : 'Kein zugehöriger Lauf in den 100 neuesten Actions-Läufen gefunden.';
          main.appendChild(activityNode('div', 'hdw-activity-meta', ciText));
          if (matchingRuns.length) {
            var runList = activityNode('div', 'hdw-activity-run-list');
            matchingRuns.slice().sort(function(left, right) {
              return Date.parse(right && right.created_at || '') - Date.parse(left && left.created_at || '');
            }).slice(0, 8).forEach(function(run) {
              var runRow = activityNode('div', 'hdw-activity-run');
              var runState = run.status === 'completed'
                ? (run.conclusion === 'success' ? 'Erfolgreich' :
                  (run.conclusion === 'failure' || run.conclusion === 'timed_out' ? 'Fehlgeschlagen' : 'Abgeschlossen'))
                : (run.status === 'queued' ? 'Wartet' : (run.status === 'in_progress' ? 'Läuft' : 'Offen'));
              runRow.appendChild(activityNode('span', '', String(run.name || 'GitHub Actions') + ' · ' + runState));
              activityLink(runRow, run.html_url, 'Prüflauf öffnen');
              runList.appendChild(runRow);
            });
            main.appendChild(runList);
          }
          row.appendChild(main);
          var badges = activityNode('div', 'hdw-activity-links');
          badges.appendChild(activityNode('span',
            'hdw-activity-badge ' + (pr.draft ? 'warn' : 'ok'),
            pr.draft ? 'Draft' : 'Zur Review'));
          var ciBadgeClass = failed ? 'bad' : (pending || other ? 'warn' : (ok ? 'ok' : ''));
          var ciBadgeLabel = failed ? 'CI-Fehler' : (pending ? 'CI läuft' : (other ? 'CI unvollständig' : (ok ? 'Erfasste CI grün' : 'CI unbekannt')));
          badges.appendChild(activityNode('span', 'hdw-activity-badge ' + ciBadgeClass, ciBadgeLabel));
          row.appendChild(badges);
          pullList.appendChild(row);
        });
      }

      var commitList = content.querySelector('[data-wb-activity-commits]');
      if (!commits.length) {
        commitList.appendChild(activityNode('div', 'hdw-empty',
          activity.errors.some(function(error) { return error.indexOf('commits:') === 0; })
            ? 'Main-Commits konnten nicht geladen werden.'
            : 'Noch keine Main-Commits im geladenen Ausschnitt.'));
      } else {
        commits.slice(0, 5).forEach(function(item) {
          var row = activityNode('article', 'hdw-activity-row');
          var main = activityNode('div', 'hdw-activity-main');
          var message = String(item.commit && item.commit.message || 'Commit ohne Nachricht').split('\n')[0];
          main.appendChild(activityNode('strong', '', message));
          main.appendChild(activityNode('div', 'hdw-activity-meta',
            String(item.sha || '').slice(0, 12) + ' · ' +
            activityDate(item.commit && item.commit.author && item.commit.author.date)));
          var links = activityNode('div', 'hdw-activity-links');
          activityLink(links, item.html_url, 'Commit öffnen');
          row.appendChild(main);
          row.appendChild(links);
          commitList.appendChild(row);
        });
      }
    }

    function render() {
      root.querySelectorAll('[data-wb-tab]').forEach(function(button) {
        button.setAttribute('aria-selected', button.getAttribute('data-wb-tab') === state.tab ? 'true' : 'false');
      });
      if (state.tab === 'overview') renderOverview();
      else if (state.tab === 'files') renderFilesTab();
      else if (state.tab === 'tools') renderTools();
      else if (state.tab === 'backup') renderBackup();
      else if (state.tab === 'security') renderSecurity();
      else if (state.tab === 'masterplan') renderMasterplan();
      else if (state.tab === 'activity') renderActivity();
      else renderOverview();
    }
    function switchTab(tab) {
      if (['overview', 'files', 'tools', 'backup', 'security', 'masterplan', 'activity'].indexOf(tab) === -1) return;
      state.tab = tab;
      render();
      if (tab === 'activity' && !state.activity.loaded) loadActivity();
    }

    root.addEventListener('click', function(event) {
      var tab = event.target.closest('[data-wb-tab]');
      if (tab) { switchTab(tab.getAttribute('data-wb-tab')); return; }
      var openTab = event.target.closest('[data-wb-tab-open]');
      if (openTab) { switchTab(openTab.getAttribute('data-wb-tab-open')); return; }
      var more = event.target.closest('[data-wb-more]');
      if (more) { state.limit += 80; renderFiles(); return; }
      var tool = event.target.closest('[data-wb-tool]');
      if (tool) {
        var key = tool.getAttribute('data-wb-tool');
        if (key === 'code') openTool(H.CodeEditor && H.CodeEditor.open, 'Code-Editor');
        else if (key === 'terminal') openTool(H.Terminal && H.Terminal.open, 'Terminal');
        else if (key === 'api') openTool(H.ApiTester && H.ApiTester.open, 'API-Tester');
        else if (key === 'debugger') openTool(H.Debugger && H.Debugger.open, 'Debugger');
        else if (key === 'system') openTool(H.SystemCenter && H.SystemCenter.open, 'System Center');
        else if (key === 'dependencies') openTool(H.AppDependencyMonitor && H.AppDependencyMonitor.open, 'Abhängigkeitsprüfung');
        else if (key === 'update') openTool(function() { H.Launch({ id: 'update-center' }); }, 'Update Center');
        else if (key === 'recovery') openTool(function() { H.Launch({ id: 'backup-recovery' }); }, 'Backup & Recovery');
        return;
      }
      var action = event.target.closest('[data-wb-action]');
      if (!action) return;
      var name = action.getAttribute('data-wb-action');
      if (name === 'refresh-activity') {
        loadActivity();
        return;
      }
      if (name === 'save') {
        try {
          state.notes = content.querySelector('#hdw-notes').value;
          saveNotes(state.notes);
          state.backupStatus = 'Notizen lokal gespeichert (' + state.notes.length + ' Zeichen).';
        } catch (error) {
          state.backupStatus = 'Fehler: ' + error.message;
        }
        var saveStatus = content.querySelector('[data-wb-backup-status]');
        if (saveStatus) saveStatus.textContent = state.backupStatus;
      } else if (name === 'export') {
        try {
          state.notes = content.querySelector('#hdw-notes').value;
          var backup = {
            schemaVersion: 1,
            product: 'HalDo Developer Workbench',
            createdAt: new Date().toISOString(),
            notes: state.notes
          };
          var json = JSON.stringify(backup, null, 2);
          if (utf8Size(json) > MAX_BACKUP_BYTES) throw new Error('Sicherung überschreitet die erlaubte Größe.');
          downloadJson('haldo-developer-workbench-backup.json', json);
          state.backupStatus = 'JSON-Sicherung erstellt (' + utf8Size(json) + ' Bytes).';
        } catch (error) {
          state.backupStatus = 'Export fehlgeschlagen: ' + error.message;
        }
        var exportStatus = content.querySelector('[data-wb-backup-status]');
        if (exportStatus) exportStatus.textContent = state.backupStatus;
      } else if (name === 'import') {
        var input = content.querySelector('[data-wb-import]');
        if (input) input.click();
      }
    });

    root.addEventListener('input', function(event) {
      if (event.target.matches('[data-wb-file-query]')) {
        state.query = event.target.value;
        renderFiles();
      } else if (event.target.matches('#hdw-notes')) {
        state.notes = event.target.value;
      }
    });

    root.addEventListener('change', function(event) {
      if (event.target.matches('[data-wb-file-status]')) {
        state.fileStatus = event.target.value;
        renderFiles();
        return;
      }
      if (!event.target.matches('[data-wb-import]')) return;
      var file = event.target.files && event.target.files[0];
      if (!file) return;
      var status = content.querySelector('[data-wb-backup-status]');
      if (file.size > MAX_BACKUP_BYTES) {
        state.backupStatus = 'Import abgelehnt: Datei ist zu groß.';
        if (status) status.textContent = state.backupStatus;
        event.target.value = '';
        return;
      }
      var reader = new FileReader();
      reader.onload = function() {
        try {
          var restored = validateBackup(JSON.parse(String(reader.result || '')));
          saveNotes(restored.notes);
          state.notes = restored.notes;
          state.backupStatus = 'Sicherung geprüft und Notizen wiederhergestellt (' + state.notes.length + ' Zeichen).';
          var note = content.querySelector('#hdw-notes');
          if (note) note.value = state.notes;
        } catch (error) {
          state.backupStatus = 'Import abgelehnt: ' + error.message;
        }
        var current = content.querySelector('[data-wb-backup-status]');
        if (current) current.textContent = state.backupStatus;
        event.target.value = '';
      };
      reader.onerror = function() {
        state.backupStatus = 'Import fehlgeschlagen: Datei konnte nicht gelesen werden.';
        if (status) status.textContent = state.backupStatus;
        event.target.value = '';
      };
      reader.readAsText(file);
    });

    render();
    window.fetch(assetUrl('HALDO_MASTERPLAN.md'), { cache: 'no-store' }).then(function(response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.text();
    }).then(function(markdown) {
      state.masterplanText = markdown;
      if (state.tab === 'masterplan') renderMasterplan();
    }).catch(function(error) {
      state.masterplanError = 'Aktueller Masterplan nicht verfügbar: ' + (error && error.message || error);
      if (state.tab === 'masterplan') renderMasterplan();
    });

    window.fetch(assetUrl('docs/HALDO_SYSTEM_AUDIT_MASTERPLAN_2026-12-21.md'), { cache: 'no-store' }).then(function(response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.text();
    }).then(function(markdown) {
      state.systemAuditText = markdown;
      if (state.tab === 'masterplan') renderMasterplan();
    }).catch(function(error) {
      state.systemAuditError = 'Letzte vollständige Systemprüfung nicht verfügbar: ' + (error && error.message || error);
      if (state.tab === 'masterplan') renderMasterplan();
    });

    window.fetch(assetUrl('haldo-az-product-catalog.json'), { cache: 'no-store' }).then(function(response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function(catalog) {
      state.azAudit = auditAzCatalog(catalog);
      state.azCatalogError = state.azAudit.valid ? '' : 'A–Z-Katalog ist strukturell nicht konsistent.';
      if (state.tab === 'masterplan') renderMasterplan();
    }).catch(function(error) {
      state.azAudit = null;
      state.azCatalogError = 'A–Z-Produktkatalog nicht verfügbar: ' + (error && error.message || error);
      if (state.tab === 'masterplan') renderMasterplan();
    });

    window.fetch(assetUrl('project-catalog.json'), { cache: 'no-store' }).then(function(response) {
      if (!response.ok) throw new Error('HTTP ' + response.status);
      return response.json();
    }).then(function(catalog) {
      state.catalog = catalog;
      state.audit = auditCatalog(catalog);
      state.statusLine = state.audit.valid ? 'Katalog strukturell geprüft' : 'Katalogprüfung meldet Befunde';
      if (state.tab === 'overview' || state.tab === 'security') render();
      else if (state.tab === 'files') renderFiles();
    }).catch(function(error) {
      state.loadError = 'Inventur nicht verfügbar: ' + (error && error.message || error);
      state.statusLine = 'Katalog konnte nicht gelesen werden';
      if (state.tab === 'overview' || state.tab === 'security') render();
    });
  }

  var api = {
    version: '1.1.0',
    appId: APP_ID,
    open: function() {
      var rootId = 'haldo-developer-workbench-' + Date.now().toString(36);
      H.Win.open('👨‍💻 ' + APP_NAME, '<div id="' + rootId + '" style="min-height:520px;height:100%"></div>', { w: 1080, h: 760 });
      window.setTimeout(function() {
        mount(document.getElementById(rootId));
      }, 90);
    }
  };

  H.DeveloperWorkbench = api;
  H.DevTools = api;
  H.devtools = api;
  if (H.Registry && Array.isArray(H.Registry.featured)) {
    var app = H.Registry.featured.find(function(entry) { return entry && entry.id === APP_ID; });
    if (app) {
      app.n = APP_NAME; app.i = '👨‍💻';
      app.desc = 'Sichere Entwickler-Werkstatt mit Projektinventur und vorhandenen Unterwerkzeugen.';
    } else {
      H.Registry.featured.push({
        id: APP_ID, n: APP_NAME, i: '👨‍💻',
        desc: 'Sichere Entwickler-Werkstatt mit Projektinventur und vorhandenen Unterwerkzeugen.'
      });
    }
  }

  var previousLaunch = H.Launch;
  if (typeof previousLaunch === 'function') {
    H.Launch = function(entry) {
      if (entry && entry.id === APP_ID) return api.open();
      return previousLaunch.apply(this, arguments);
    };
  }
  console.info('[HalDo Developer Workbench] Registered one canonical app ID: devtools.');
})(window, document);
