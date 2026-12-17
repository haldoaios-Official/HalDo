(function () {
  'use strict';

  var H = window.HalDo = window.HalDo || {};
  if (H.HaldoFitnessV2) return;

  var STORE_KEY = 'fitness';
  var LEGACY_KEY = 'haldo_fitness_v1';
  var BACKUP_FORMAT = 'haldo-fitness-backup';
  var BACKUP_VERSION = 1;
  var MAX_IMPORT_BYTES = 1024 * 1024;
  var PLANS = {
    'Ganzkörper': ['Kniebeugen', 'Liegestütze', 'Ausfallschritte', 'Plank'],
    'Beine': ['Kniebeugen', 'Ausfallschritte', 'Wadenheben'],
    'Oberkörper': ['Liegestütze', 'Rudern', 'Schulterdrücken'],
    'Core': ['Plank', 'Dead Bug', 'Bird Dog'],
    'Cardio': ['Gehen', 'Radfahren', 'Laufen'],
    'Mobilität': ['Schulterkreisen', 'Hüftmobilität', 'Rückenmobilität']
  };
  var state = null;

  function localDateKey(date) {
    var d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function uid() {
    return window.crypto && typeof window.crypto.randomUUID === 'function'
      ? 'fit-' + window.crypto.randomUUID()
      : 'fit-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[ch];
    });
  }
  function number(value, min, max, integer) {
    var n = Number(value);
    if (!Number.isFinite(n) || n < min || n > max || (integer && !Number.isInteger(n))) return null;
    return n;
  }
  function notify(message, type) {
    try {
      if (H.Toast && typeof H.Toast.show === 'function') H.Toast.show(message, 3200, type || 'info');
    } catch (_) {
      console.info('[HalDo Fitness]', message);
    }
  }
  function freshState() {
    return {
      schema: 2,
      activities: [],
      steps: {},
      water: {},
      weights: [],
      goals: { steps: 8000, water: 8 },
      migration: { legacyV1Imported: false }
    };
  }
  function normaliseState(input) {
    var s = input && typeof input === 'object' ? input : freshState();
    var out = freshState();
    out.activities = Array.isArray(s.activities) ? s.activities.filter(function (x) {
      return x && typeof x.id === 'string' && typeof x.type === 'string' &&
        Number.isFinite(Number(x.createdAt)) && Number.isFinite(Number(x.amount));
    }).slice(-5000) : [];
    var rawSteps = s.steps && typeof s.steps === 'object' && !Array.isArray(s.steps) ? s.steps : {};
    var rawWater = s.water && typeof s.water === 'object' && !Array.isArray(s.water) ? s.water : {};
    Object.keys(rawSteps).slice(-730).forEach(function (key) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
      var value = number(rawSteps[key], 0, 100000000, true);
      if (value !== null) out.steps[key] = value;
    });
    Object.keys(rawWater).slice(-730).forEach(function (key) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
      var value = number(rawWater[key], 0, 1000, true);
      if (value !== null) out.water[key] = value;
    });
    out.weights = Array.isArray(s.weights) ? s.weights.filter(function (x) {
      var kg = x && number(x.kg,20,400,false);
      var createdAt = x && Number(x.createdAt);
      return x && typeof x.id === 'string' && kg !== null && Number.isSafeInteger(createdAt) && createdAt > 0;
    }).slice(-1000) : [];
    out.goals.steps = number(s.goals && s.goals.steps, 500, 100000, true) || 8000;
    out.goals.water = number(s.goals && s.goals.water, 1, 30, true) || 8;
    out.migration.legacyV1Imported = Boolean(s.migration && s.migration.legacyV1Imported);
    return out;
  }
  function isPlainObject(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    var prototype = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
  }
  function canonicalActivity(item) {
    return {
      id: item.id,
      type: item.type,
      title: item.title,
      amount: Number(item.amount),
      unit: item.unit || '',
      createdAt: Number(item.createdAt),
      note: item.note || '',
      source: item.source || ''
    };
  }
  function canonicalWeight(item) {
    return { id: item.id, kg: Number(item.kg), createdAt: Number(item.createdAt) };
  }
  function decodeBackup(text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (_) {
      throw new Error('Die Datei enthält kein gültiges JSON.');
    }
    if (!isPlainObject(parsed)) throw new Error('Das Backup muss ein JSON-Objekt enthalten.');
    var raw = parsed;
    if (Object.prototype.hasOwnProperty.call(parsed, 'format')) {
      if (parsed.format !== BACKUP_FORMAT || parsed.version !== BACKUP_VERSION) {
        throw new Error('Dieses Fitness-Backupformat oder seine Version wird nicht unterstützt.');
      }
      if (!isPlainObject(parsed.data)) throw new Error('Im Backup fehlen die Fitnessdaten.');
      raw = parsed.data;
    } else if (parsed.schema !== 2) {
      throw new Error('Unbekanntes Backupformat. Unterstützt werden HalDo-Fitness-Backups und ältere Schema-2-Exporte.');
    }
    if (!isPlainObject(raw) || raw.schema !== 2) throw new Error('Das Backup besitzt kein unterstütztes Datenschema (Schema 2).');
    if (!Array.isArray(raw.activities) || !Array.isArray(raw.weights) ||
        !isPlainObject(raw.steps) || !isPlainObject(raw.water) || !isPlainObject(raw.goals)) {
      throw new Error('Das Backup ist unvollständig oder besitzt ungültige Datenbereiche.');
    }
    if (raw.activities.length > 5000 || raw.weights.length > 1000 ||
        Object.keys(raw.steps).length > 730 || Object.keys(raw.water).length > 730) {
      throw new Error('Das Backup überschreitet die erlaubte Anzahl an Einträgen.');
    }
    var activityIds = Object.create(null);
    var activities = raw.activities.map(function (item) {
      if (!isPlainObject(item) || typeof item.id !== 'string' || !item.id.trim() || item.id.length > 160 ||
          typeof item.type !== 'string' || !item.type.trim() || item.type.length > 40 ||
          typeof item.title !== 'string' || item.title.length > 200 ||
          typeof item.unit !== 'string' || item.unit.length > 40 ||
          !Number.isFinite(item.amount) || item.amount <= 0 || item.amount > 100000000 ||
          !Number.isSafeInteger(item.createdAt) || item.createdAt <= 0 ||
          (item.note !== undefined && (typeof item.note !== 'string' || item.note.length > 160)) ||
          (item.source !== undefined && (typeof item.source !== 'string' || item.source.length > 64))) {
        throw new Error('Mindestens eine Trainingsaktivität enthält ungültige Felder.');
      }
      if (activityIds[item.id]) throw new Error('Das Backup enthält doppelte Aktivitäts-IDs.');
      activityIds[item.id] = true;
      return canonicalActivity(item);
    });
    var weightIds = Object.create(null);
    var weights = raw.weights.map(function (item) {
      var kg = item && number(item.kg, 20, 400, false);
      if (!isPlainObject(item) || typeof item.id !== 'string' || !item.id.trim() || item.id.length > 160 ||
          kg === null || !Number.isSafeInteger(item.createdAt) || item.createdAt <= 0) {
        throw new Error('Mindestens ein Gewichtseintrag enthält ungültige Felder.');
      }
      if (weightIds[item.id]) throw new Error('Das Backup enthält doppelte Gewichts-IDs.');
      weightIds[item.id] = true;
      return canonicalWeight(item);
    });
    function validateDayMap(map, label, maximum) {
      var result = {};
      Object.keys(map).forEach(function (key) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) throw new Error(label + ': ungültiges Datumsformat.');
        var date = new Date(key + 'T00:00:00.000Z');
        if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== key) throw new Error(label + ': ungültiges Kalenderdatum.');
        var value = typeof map[key] === 'number' ? number(map[key], 0, maximum, true) : null;
        if (value === null) throw new Error(label + ': ungültiger Tageswert.');
        result[key] = value;
      });
      return result;
    }
    var steps = validateDayMap(raw.steps, 'Schritte', 100000000);
    var water = validateDayMap(raw.water, 'Wasser', 1000);
    var stepGoal = typeof raw.goals.steps === 'number' ? number(raw.goals.steps, 500, 100000, true) : null;
    var waterGoal = typeof raw.goals.water === 'number' ? number(raw.goals.water, 1, 30, true) : null;
    if (stepGoal === null || waterGoal === null) throw new Error('Die Fitness-Tagesziele sind ungültig.');
    return {
      schema: 2,
      activities: activities,
      steps: steps,
      water: water,
      weights: weights,
      goals: { steps: stepGoal, water: waterGoal },
      migration: { legacyV1Imported: Boolean(raw.migration && raw.migration.legacyV1Imported) }
    };
  }
  function prepareBackupImport(imported, current) {
    var candidate = JSON.parse(JSON.stringify(current));
    var report = {
      newActivities: 0,
      existingActivities: 0,
      newWeights: 0,
      existingWeights: 0,
      newStepDays: 0,
      existingStepDays: 0,
      newWaterDays: 0,
      existingWaterDays: 0,
      settingsUpdated: false,
      conflicts: []
    };
    var activityIndex = Object.create(null);
    candidate.activities.forEach(function (item) { activityIndex[item.id] = item; });
    imported.activities.forEach(function (item) {
      var existing = activityIndex[item.id];
      if (!existing) {
        candidate.activities.push(item);
        activityIndex[item.id] = item;
        report.newActivities += 1;
      } else if (JSON.stringify(canonicalActivity(existing)) === JSON.stringify(canonicalActivity(item))) {
        report.existingActivities += 1;
      } else {
        report.conflicts.push('Aktivität ' + item.id);
      }
    });
    var weightIndex = Object.create(null);
    candidate.weights.forEach(function (item) { weightIndex[item.id] = item; });
    imported.weights.forEach(function (item) {
      var existing = weightIndex[item.id];
      if (!existing) {
        candidate.weights.push(item);
        weightIndex[item.id] = item;
        report.newWeights += 1;
      } else if (JSON.stringify(canonicalWeight(existing)) === JSON.stringify(canonicalWeight(item))) {
        report.existingWeights += 1;
      } else {
        report.conflicts.push('Gewichtseintrag ' + item.id);
      }
    });
    Object.keys(imported.steps).forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(candidate.steps, key)) {
        candidate.steps[key] = imported.steps[key];
        report.newStepDays += 1;
      } else if (candidate.steps[key] === imported.steps[key]) {
        report.existingStepDays += 1;
      } else {
        report.conflicts.push('Schritte am ' + key);
      }
    });
    Object.keys(imported.water).forEach(function (key) {
      if (!Object.prototype.hasOwnProperty.call(candidate.water, key)) {
        candidate.water[key] = imported.water[key];
        report.newWaterDays += 1;
      } else if (candidate.water[key] === imported.water[key]) {
        report.existingWaterDays += 1;
      } else {
        report.conflicts.push('Wasser am ' + key);
      }
    });
    report.settingsUpdated = candidate.goals.steps !== imported.goals.steps ||
      candidate.goals.water !== imported.goals.water;
    candidate.goals = { steps: imported.goals.steps, water: imported.goals.water };
    candidate.migration.legacyV1Imported = Boolean(candidate.migration.legacyV1Imported || imported.migration.legacyV1Imported);
    report.changes = report.newActivities + report.newWeights + report.newStepDays +
      report.newWaterDays + (report.settingsUpdated ? 1 : 0);
    if (candidate.activities.length > 5000 || candidate.weights.length > 1000 ||
        Object.keys(candidate.steps).length > 730 || Object.keys(candidate.water).length > 730) {
      throw new Error('Der zusammengeführte Bestand überschreitet die erlaubte Speichermenge.');
    }
    return { candidate: normaliseState(candidate), report: report };
  }

  function getStore() {
    if (!H.Store || typeof H.Store.get !== 'function' || typeof H.Store.set !== 'function') {
      throw new Error('Der gemeinsame HalDo-Speicher ist nicht verfügbar.');
    }
    return {
      get: function (key, fallback) {
        return H.Store.get(STORE_KEY + ':' + key, fallback);
      },
      set: function (key, value) {
        return H.Store.set(STORE_KEY + ':' + key, value);
      }
    };
  }
  function loadState() {
    var store = getStore();
    var stored = store.get('state', null);
    var next = normaliseState(stored);
    if (!next.migration.legacyV1Imported && H.Store && typeof H.Store.get === 'function') {
      var legacy = H.Store.get(LEGACY_KEY, []);
      if (Array.isArray(legacy)) {
        legacy.slice(-500).forEach(function (item) {
          var amount = number(item && item.n, 1, 10000, true);
          var stamp = number(item && item.ts, 1, Number.MAX_SAFE_INTEGER, true);
          var type = String(item && item.t || '').slice(0, 40);
          if (amount === null || stamp === null || !type) return;
          next.activities.push({
            id: 'legacy-' + stamp + '-' + type,
            type: 'Trainingseintrag',
            title: type,
            amount: amount,
            unit: 'Wiederholungen',
            createdAt: stamp,
            source: 'legacy-fitness-v1'
          });
        });
      }
      next.migration.legacyV1Imported = true;
      if (!store.set('state', next)) throw new Error('Alte Fitnessdaten konnten nicht sicher übernommen werden. Die Originaldaten bleiben erhalten.');
      state = next;
    } else {
      state = next;
    }
    return state;
  }
  function persist(candidate) {
    var next = normaliseState(candidate);
    if (!getStore().set('state', next)) {
      notify('Speichern fehlgeschlagen. Die letzte gültige Ansicht und deine Eingabe bleiben erhalten.', 'error');
      return false;
    }
    state = next;
    return true;
  }
  function todayActivities() {
    var today = localDateKey();
    return state.activities.filter(function (x) { return localDateKey(new Date(x.createdAt)) === today; });
  }
  function totalToday(type) {
    return todayActivities().filter(function (x) { return x.type === type; })
      .reduce(function (sum, x) { return sum + Number(x.amount || 0); }, 0);
  }
  function download(name, text, mime) {
    var blob = new Blob([text], { type: mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.hidden = true;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function open() {
    if (!H.Win || typeof H.Win.open !== 'function') {
      notify('Die HalDo-Fensterverwaltung ist nicht verfügbar.', 'error');
      return false;
    }
    var id = 'haldo-fitness-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
    H.Win.open('💪 HalDo Fitness Pro', '<div class="hfit-root" id="' + id + '"><p>Fitness wird geladen …</p></div>', { w: 920, h: 760 });
    window.setTimeout(function () {
      var root = document.getElementById(id);
      if (root && root.isConnected) mount(root);
    }, 90);
    return true;
  }

  function fitWindowToViewport(root) {
    var win = root && root.closest ? root.closest('.window,.win-pro') : null;
    if (!win) return;
    var viewportWidth = Math.max(280, Number(document.documentElement.clientWidth || window.innerWidth) || 320);
    var viewportHeight = Math.max(320, Number(document.documentElement.clientHeight || window.innerHeight) || 600);
    var width = Math.min(920, Math.max(260, viewportWidth - 16));
    var height = Math.min(760, Math.max(320, viewportHeight - 80));
    var left = Number.parseFloat(win.style.left);
    var top = Number.parseFloat(win.style.top);
    var maxLeft = Math.max(8, viewportWidth - width - 8);
    var maxTop = Math.max(60, viewportHeight - height - 16);
    win.style.width = width + 'px';
    win.style.maxWidth = 'calc(100vw - 16px)';
    win.style.height = height + 'px';
    win.style.maxHeight = 'calc(100vh - 80px)';
    win.style.left = Math.max(8, Math.min(maxLeft, Number.isFinite(left) ? left : 8)) + 'px';
    win.style.top = Math.max(60, Math.min(maxTop, Number.isFinite(top) ? top : 60)) + 'px';
  }

  function mount(root) {
    var activeTab = 'overview';
    var disposed = false;
    var observer = null;
    var viewportObserver = null;
    var resizeHandler = function () {
      if (disposed || !root.isConnected) return;
      fitWindowToViewport(root);
    };
    try {
      loadState();
    } catch (error) {
      root.innerHTML = '<div class="hfit-root"><p role="alert">' + esc(error.message || error) + '</p></div>';
      return;
    }
    root.innerHTML = [
      '<style>',
      '.hfit-root{height:100%;min-height:540px;display:flex;flex-direction:column;gap:10px;padding:12px;overflow:auto;box-sizing:border-box;color:var(--text,#eaf7ff);font:13px/1.45 system-ui,sans-serif;background:radial-gradient(ellipse at 85% 0,rgba(0,210,255,.1),transparent 42%)}',
      '.hfit-root *{box-sizing:border-box}.hfit-head{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px;border:1px solid rgba(0,220,255,.22);border-radius:13px;background:rgba(0,20,42,.58)}.hfit-head h2{margin:0;font-size:18px}.hfit-muted{font-size:10px;opacity:.68}.hfit-tabs{display:flex;gap:6px;flex-wrap:wrap}.hfit-tab,.hfit-btn{border:1px solid rgba(0,220,255,.25);background:rgba(0,220,255,.07);color:inherit;border-radius:9px;padding:8px 11px;min-height:35px;font:inherit;cursor:pointer}.hfit-tab.active,.hfit-btn.primary{background:linear-gradient(120deg,rgba(0,175,215,.3),rgba(145,90,220,.22));border-color:rgba(0,220,255,.55)}.hfit-btn.danger{border-color:rgba(255,90,110,.4);background:rgba(255,80,100,.08)}.hfit-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:9px}.hfit-card{padding:12px;border:1px solid rgba(0,220,255,.17);border-radius:12px;background:rgba(0,17,36,.48);min-width:0}.hfit-card h3{margin:0 0 8px;font-size:12px}.hfit-value{font-size:27px;font-weight:800;font-variant-numeric:tabular-nums;color:#78eaff}.hfit-actions{display:flex;gap:7px;flex-wrap:wrap;align-items:center}.hfit-field{display:flex;flex-direction:column;gap:4px;min-width:0}.hfit-field label{font-size:10px;opacity:.72}.hfit-field input,.hfit-field select,.hfit-field textarea{width:100%;min-height:36px;border:1px solid rgba(0,220,255,.22);border-radius:8px;padding:8px 9px;background:rgba(0,5,20,.55);color:inherit;font:inherit}.hfit-field textarea{min-height:68px;resize:vertical}.hfit-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:9px;align-items:end}.hfit-list{display:grid;gap:6px}.hfit-row{display:flex;align-items:center;gap:10px;padding:8px 9px;border-radius:8px;background:rgba(255,255,255,.035);min-width:0}.hfit-row>span:first-child{min-width:0;flex:1;overflow-wrap:anywhere}.hfit-status{padding:8px 10px;border:1px solid rgba(0,220,255,.18);background:rgba(0,0,0,.18);border-radius:9px;font-size:11px}.hfit-empty{padding:24px;text-align:center;border:1px dashed rgba(0,220,255,.22);border-radius:10px;opacity:.7}.hfit-progress{height:7px;background:rgba(255,255,255,.09);border-radius:8px;overflow:hidden}.hfit-progress i{display:block;height:100%;background:linear-gradient(90deg,#21c7e8,#a78bfa)}',
      '@media(max-width:600px){.hfit-root{padding:8px}.hfit-head{align-items:flex-start;flex-direction:column}.hfit-tabs{display:grid;grid-template-columns:repeat(3,1fr)}.hfit-tab{padding:7px 5px;font-size:10px}}',
      '</style>',
      '<div class="hfit-head"><div><h2>💪 HalDo Fitness Pro</h2><div class="hfit-muted">Training · Schritte · Wasser · Gewicht · BMI · Verlauf</div></div><div class="hfit-actions"><button type="button" class="hfit-btn" data-fit-action="import-json">JSON wiederherstellen</button><button type="button" class="hfit-btn" data-fit-action="export-json">JSON exportieren</button><button type="button" class="hfit-btn" data-fit-action="export-csv">CSV exportieren</button><input type="file" accept=".json,application/json" data-fit-import-file hidden></div></div>',
      '<nav class="hfit-tabs" aria-label="Fitnessbereiche">',
      '<button class="hfit-tab active" type="button" data-fit-tab="overview">Übersicht</button>',
      '<button class="hfit-tab" type="button" data-fit-tab="training">Training</button>',
      '<button class="hfit-tab" type="button" data-fit-tab="steps">Schritte</button>',
      '<button class="hfit-tab" type="button" data-fit-tab="water">Wasser</button>',
      '<button class="hfit-tab" type="button" data-fit-tab="weight">Gewicht</button>',
      '<button class="hfit-tab" type="button" data-fit-tab="bmi">BMI-Rechner</button>',
      '</nav>',
      '<div data-fit-status class="hfit-status" role="status" aria-live="polite">Lokaler Fitnessspeicher bereit.</div>',
      '<section data-fit-import-preview class="hfit-card" hidden aria-live="polite"></section>',
      '<section data-fit-panel></section>',
      '<p class="hfit-muted">Daten werden lokal in deinem HalDo-Browserprofil gespeichert. Schritt- und Wassermengen werden manuell erfasst, nicht durch Sensoren gemessen. JSON-Backups sind unverschlüsselt und enthalten persönliche Fitnessdaten; sichere sie nur an einem vertrauenswürdigen Ort. Der BMI ist nur ein grober Rechenwert und keine Diagnose oder medizinische Empfehlung.</p>'
    ].join('');

    var panel = root.querySelector('[data-fit-panel]');
    var status = root.querySelector('[data-fit-status]');
    var importPreview = root.querySelector('[data-fit-import-preview]');
    var importFile = root.querySelector('[data-fit-import-file]');
    var pendingImport = null;
    function setStatus(message) { if (status) status.textContent = message; }
    function showImportPreview(fileName, prepared) {
      importPreview.replaceChildren();
      importPreview.hidden = false;
      var heading = document.createElement('h3');
      heading.textContent = 'JSON-Backup geprüft';
      var detail = document.createElement('p');
      var r = prepared.report;
      detail.textContent = 'Datei: ' + fileName + '\nNeue Aktivitäten: ' + r.newActivities +
        ' · bereits vorhanden: ' + r.existingActivities +
        '\nNeue Gewichtseinträge: ' + r.newWeights + ' · bereits vorhanden: ' + r.existingWeights +
        '\nNeue Schritt-/Wassertage: ' + r.newStepDays + ' / ' + r.newWaterDays +
        '\nTagesziele: ' + (r.settingsUpdated ? 'werden aus dem Backup übernommen' : 'unverändert') +
        '\nKonflikte: ' + r.conflicts.length;
      var buttons = document.createElement('div');
      buttons.className = 'hfit-actions';
      var confirm = document.createElement('button');
      confirm.type = 'button';
      confirm.className = 'hfit-btn primary';
      confirm.setAttribute('data-fit-action', 'confirm-import');
      confirm.textContent = 'Zusammenführen bestätigen';
      confirm.disabled = r.conflicts.length > 0 || r.changes === 0;
      var cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'hfit-btn';
      cancel.setAttribute('data-fit-action', 'cancel-import');
      cancel.textContent = 'Abbrechen';
      buttons.append(confirm, cancel);
      var warning = document.createElement('p');
      warning.className = 'hfit-muted';
      warning.textContent = r.conflicts.length
        ? 'Es gibt abweichende Einträge mit derselben ID oder demselben Tagesdatum. Es wurde nichts gespeichert. Bitte Konflikte außerhalb des Imports prüfen.'
        : r.changes === 0
          ? 'Alle Daten sind bereits identisch vorhanden. Es ist keine Änderung nötig.'
          : 'Vorhandene Daten werden nicht überschrieben. Identische Einträge werden übersprungen; abweichende Einträge blockieren den Import.';
      importPreview.append(heading, detail, warning, buttons);
      pendingImport = r.conflicts.length === 0 && r.changes > 0 ? prepared : null;
    }
    function hideImportPreview() {
      pendingImport = null;
      importPreview.replaceChildren();
      importPreview.hidden = true;
    }
    function commitBackupImport(prepared) {
      var previous = state;
      var candidate = normaliseState(prepared.candidate);
      var store = getStore();
      var saved = false;
      try { saved = store.set('state', candidate); } catch (error) {
        state = previous;
        setStatus('Wiederherstellung fehlgeschlagen: ' + (error && error.message ? error.message : 'Speicherfehler.'));
        return false;
      }
      if (!saved) {
        setStatus('Wiederherstellung fehlgeschlagen. Der letzte gültige Fitness-Bestand bleibt erhalten.');
        return false;
      }
      var readBack = null;
      try { readBack = store.get('state', null); } catch (error) {
        state = previous;
        setStatus('Die Speicherung wurde ausgelöst, aber das Rücklesen ist fehlgeschlagen. Die Anzeige bleibt beim letzten gültigen Stand.');
        return false;
      }
      if (!readBack || JSON.stringify(normaliseState(readBack)) !== JSON.stringify(candidate)) {
        state = previous;
        setStatus('Die Speicherung konnte nicht durch Rücklesen bestätigt werden. Die Anzeige bleibt beim letzten gültigen Stand; bitte den Speicher prüfen.');
        return false;
      }
      state = normaliseState(readBack);
      hideImportPreview();
      render();
      var r = prepared.report;
      setStatus('Backup sicher zusammengeführt: ' + r.newActivities + ' Aktivitäten, ' + r.newWeights +
        ' Gewichtseinträge und ' + (r.newStepDays + r.newWaterDays) + ' Tageswerte importiert.');
      return true;
    }
    if (importFile) importFile.addEventListener('change', function () {
      var file = importFile.files && importFile.files[0];
      importFile.value = '';
      if (!file) return;
      hideImportPreview();
      if (file.size > MAX_IMPORT_BYTES) {
        setStatus('Backup abgelehnt: Die JSON-Datei darf höchstens 1 MiB groß sein.');
        return;
      }
      file.text().then(function (text) {
        var imported = decodeBackup(text);
        var prepared = prepareBackupImport(imported, state);
        showImportPreview(file.name, prepared);
        setStatus(prepared.report.conflicts.length
          ? 'Backup geprüft; Konflikte gefunden. Es wurde nichts verändert.'
          : 'Backup-Vorschau bereit. Noch wurde nichts gespeichert.');
      }).catch(function (error) {
        setStatus('Backup abgelehnt: ' + (error && error.message ? error.message : String(error)));
      });
    });
    function progress(value, goal) {
      var pct = goal > 0 ? Math.max(0, Math.min(100, Math.round(value / goal * 100))) : 0;
      return '<div class="hfit-progress"><i style="width:' + pct + '%"></i></div>';
    }
    function renderOverview() {
      var steps = Number(state.steps[localDateKey()] || 0);
      var water = Number(state.water[localDateKey()] || 0);
      var activities = todayActivities();
      var workouts = activities.filter(function (x) { return x.type === 'workout'; }).length;
      return '<div class="hfit-grid">' +
        '<article class="hfit-card"><h3>👟 Schritte heute</h3><div class="hfit-value">' + steps.toLocaleString('de-DE') + '</div><div class="hfit-muted">Ziel ' + state.goals.steps.toLocaleString('de-DE') + '</div>' + progress(steps, state.goals.steps) + '</article>' +
        '<article class="hfit-card"><h3>💧 Wasser heute</h3><div class="hfit-value">' + water + ' / ' + state.goals.water + '</div><div class="hfit-muted">Gläser · manuell erfasst</div>' + progress(water, state.goals.water) + '</article>' +
        '<article class="hfit-card"><h3>🏋️ Training heute</h3><div class="hfit-value">' + workouts + '</div><div class="hfit-muted">abgeschlossene Einheiten</div></article>' +
        '<article class="hfit-card"><h3>⚖️ Gewichtseinträge</h3><div class="hfit-value">' + state.weights.length + '</div><div class="hfit-muted">lokale Historie</div></article>' +
        '</div><div class="hfit-card" style="margin-top:10px"><h3>Letzte Aktivitäten</h3>' + renderActivityList(state.activities.slice().sort(function(a,b){return b.createdAt-a.createdAt;}).slice(0,8)) + '</div>';
    }
    function renderActivityList(items) {
      if (!items.length) return '<div class="hfit-empty">Noch keine Aktivitäten gespeichert.</div>';
      return '<div class="hfit-list">' + items.map(function (item) {
        var note = item.note ? '<div class="hfit-muted" data-fit-activity-note>Notiz: ' + esc(item.note) + '</div>' : '';
        return '<div class="hfit-row"><span><strong>' + esc(item.title) + '</strong>' + note + '<div class="hfit-muted">' +
          new Date(item.createdAt).toLocaleString('de-DE') + ' · ' + Number(item.amount).toLocaleString('de-DE') + ' ' + esc(item.unit || '') +
          '</div></span></div>';
      }).join('') + '</div>';
    }
    function renderTraining() {
      var plans = Object.keys(PLANS).map(function (name) {
        return '<option value="' + esc(name) + '">' + esc(name) + '</option>';
      }).join('');
      return '<div class="hfit-card"><h3>🏋️ Trainingseinheit protokollieren</h3>' +
        '<div class="hfit-form"><div class="hfit-field"><label for="fit-plan">Trainingsart</label><select id="fit-plan">' + plans + '</select></div>' +
        '<div class="hfit-field"><label for="fit-duration">Dauer (Minuten)</label><input id="fit-duration" type="number" min="1" max="600" value="30"></div>' +
        '<div class="hfit-field"><label for="fit-note">Notiz (optional)</label><input id="fit-note" type="text" maxlength="160" placeholder="z. B. lockere Einheit"></div>' +
        '<button class="hfit-btn primary" type="button" data-fit-action="save-workout">Einheit speichern</button></div></div>' +
        '<div class="hfit-card" style="margin-top:9px"><h3>Übungen im Plan</h3><div data-fit-exercises>' + PLANS[Object.keys(PLANS)[0]].map(function (x) { return '<div class="hfit-row">' + esc(x) + '</div>'; }).join('') + '</div></div>' +
        '<div class="hfit-card" style="margin-top:9px"><h3>Trainingsverlauf</h3>' + renderActivityList(state.activities.filter(function (x) { return x.type === 'workout' || x.source === 'legacy-fitness-v1'; }).sort(function(a,b){return b.createdAt-a.createdAt;}).slice(0,25)) + '</div>';
    }
    function renderSteps() {
      var current = Number(state.steps[localDateKey()] || 0);
      return '<div class="hfit-card"><h3>👟 Schrittzähler – manuelle Erfassung</h3><div class="hfit-value">' + current.toLocaleString('de-DE') + '</div><div class="hfit-muted">Ziel ' + state.goals.steps.toLocaleString('de-DE') + ' Schritte</div>' + progress(current,state.goals.steps) +
        '<div class="hfit-form" style="margin-top:12px"><div class="hfit-field"><label for="fit-step-add">Schritte hinzufügen</label><input id="fit-step-add" type="number" min="1" max="100000" step="1" value="500"></div>' +
        '<div class="hfit-field"><label for="fit-step-goal">Tagesziel</label><input id="fit-step-goal" type="number" min="500" max="100000" step="500" value="' + state.goals.steps + '"></div>' +
        '<button class="hfit-btn primary" type="button" data-fit-action="add-steps">Schritte speichern</button>' +
        '<button class="hfit-btn danger" type="button" data-fit-action="reset-steps">Heute zurücksetzen</button></div></div>';
    }
    function renderWater() {
      var current = Number(state.water[localDateKey()] || 0);
      return '<div class="hfit-card"><h3>💧 Wassertracker – manuelle Erfassung</h3><div class="hfit-value">' + current + ' / ' + state.goals.water + '</div><div class="hfit-muted">Gläser heute</div>' + progress(current,state.goals.water) +
        '<div class="hfit-actions" style="margin-top:12px"><button class="hfit-btn primary" type="button" data-fit-action="add-water">+ 1 Glas</button><button class="hfit-btn" type="button" data-fit-action="remove-water">− 1 Glas</button></div>' +
        '<div class="hfit-form" style="margin-top:12px"><div class="hfit-field"><label for="fit-water-goal">Tagesziel (Gläser)</label><input id="fit-water-goal" type="number" min="1" max="30" step="1" value="' + state.goals.water + '"></div>' +
        '<button class="hfit-btn" type="button" data-fit-action="save-water-goal">Ziel speichern</button></div></div>';
    }
    function renderWeight() {
      var records = state.weights.slice().sort(function(a,b){return b.createdAt-a.createdAt;}).slice(0,30);
      return '<div class="hfit-card"><h3>⚖️ Gewichtstagebuch</h3><div class="hfit-form"><div class="hfit-field"><label for="fit-weight">Gewicht (kg)</label><input id="fit-weight" type="number" min="20" max="400" step="0.1" placeholder="z. B. 75,5"></div>' +
        '<button class="hfit-btn primary" type="button" data-fit-action="save-weight">Eintrag speichern</button></div></div>' +
        '<div class="hfit-card" style="margin-top:9px"><h3>Verlauf</h3>' +
        (records.length ? '<div class="hfit-list">' + records.map(function (r) {
          return '<div class="hfit-row"><span><strong>' + Number(r.kg).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1}) + ' kg</strong><div class="hfit-muted">' + new Date(r.createdAt).toLocaleString('de-DE') + '</div></span><button type="button" class="hfit-btn danger" data-fit-delete-weight="' + esc(r.id) + '">Löschen</button></div>';
        }).join('') + '</div>' : '<div class="hfit-empty">Noch keine Gewichtseinträge.</div>') + '</div>';
    }
    function renderBmi() {
      return '<div class="hfit-card"><h3>📏 BMI-Rechner</h3><div class="hfit-form"><div class="hfit-field"><label for="fit-height">Größe (cm)</label><input id="fit-height" type="number" min="100" max="250" step="1" placeholder="175"></div>' +
        '<div class="hfit-field"><label for="fit-bmi-weight">Gewicht (kg)</label><input id="fit-bmi-weight" type="number" min="20" max="400" step="0.1" placeholder="75"></div>' +
        '<button class="hfit-btn primary" type="button" data-fit-action="calculate-bmi">BMI berechnen</button></div><div data-fit-bmi-result class="hfit-status" style="margin-top:10px">Gib Größe und Gewicht ein.</div></div>';
    }
    function render() {
      if (disposed || !root.isConnected) return;
      root.querySelectorAll('[data-fit-tab]').forEach(function (button) {
        button.classList.toggle('active', button.getAttribute('data-fit-tab') === activeTab);
      });
      var html = activeTab === 'training' ? renderTraining() :
        activeTab === 'steps' ? renderSteps() :
        activeTab === 'water' ? renderWater() :
        activeTab === 'weight' ? renderWeight() :
        activeTab === 'bmi' ? renderBmi() : renderOverview();
      panel.innerHTML = html;
    }
    function update(mutator, successMessage) {
      var candidate = JSON.parse(JSON.stringify(state));
      mutator(candidate);
      if (persist(candidate)) {
        render();
        setStatus(successMessage || 'Gespeichert.');
        try { if (H.Sound && typeof H.Sound.play === 'function') H.Sound.play('success'); } catch (_) {}
      }
    }
    function addActivity(candidate, record) {
      candidate.activities.push(record);
      if (candidate.activities.length > 5000) candidate.activities = candidate.activities.slice(-5000);
    }
    root.addEventListener('click', function (event) {
      var tab = event.target.closest('[data-fit-tab]');
      if (tab) {
        activeTab = tab.getAttribute('data-fit-tab');
        render();
        return;
      }
      var button = event.target.closest('[data-fit-action]');
      if (button) {
        var action = button.getAttribute('data-fit-action');
        if (action === 'save-workout') {
          var plan = root.querySelector('#fit-plan').value;
          var minutes = number(root.querySelector('#fit-duration').value,1,600,true);
          var note = String(root.querySelector('#fit-note').value || '').trim().slice(0,160);
          if (minutes === null) { setStatus('Bitte eine Dauer von 1 bis 600 Minuten eingeben.'); return; }
          update(function (c) { addActivity(c,{id:uid(),type:'workout',title:plan,note:note,amount:minutes,unit:'Minuten',createdAt:Date.now()}); },'Trainingseinheit gespeichert.');
        }
        if (action === 'add-steps') {
          var add = number(root.querySelector('#fit-step-add').value,1,100000,true);
          var goal = number(root.querySelector('#fit-step-goal').value,500,100000,true);
          if (add === null || goal === null) { setStatus('Schritte/Ziel müssen gültige ganze Zahlen im erlaubten Bereich sein.'); return; }
          var stepsKey = localDateKey();
          var currentSteps = number(state.steps[stepsKey] || 0,0,100000000,true);
          if (currentSteps === null || currentSteps + add > 100000000) { setStatus('Der gespeicherte Tageswert darf 100.000.000 Schritte nicht überschreiten.'); return; }
          update(function (c) {
            c.steps[stepsKey] = currentSteps + add;
            c.goals.steps = goal;
          },'Schritte und Tagesziel gespeichert.');
        }
        if (action === 'reset-steps') {
          update(function (c) { c.steps[localDateKey()] = 0; },'Schritte für heute zurückgesetzt.');
        }
        if (action === 'add-water' || action === 'remove-water') {
          update(function (c) {
            var key = localDateKey();
            var current = number(c.water[key] || 0,0,100000,true) || 0;
            c.water[key] = action === 'add-water' ? Math.min(1000,current + 1) : Math.max(0,current - 1);
          },action === 'add-water' ? 'Ein Glas Wasser gespeichert.' : 'Ein Glas aus dem Tageswert entfernt.');
        }
        if (action === 'save-water-goal') {
          var waterGoal = number(root.querySelector('#fit-water-goal').value,1,30,true);
          if (waterGoal === null) { setStatus('Das Wasserziel muss zwischen 1 und 30 Gläsern liegen.'); return; }
          update(function (c) { c.goals.water = waterGoal; },'Wasserziel gespeichert.');
        }
        if (action === 'save-weight') {
          var kg = number(root.querySelector('#fit-weight').value,20,400,false);
          if (kg === null) { setStatus('Bitte ein Gewicht zwischen 20 und 400 kg eingeben.'); return; }
          update(function (c) { c.weights.push({id:uid(),kg:Math.round(kg*10)/10,createdAt:Date.now()}); },'Gewichtseintrag gespeichert.');
        }
        if (action === 'calculate-bmi') {
          var cm = number(root.querySelector('#fit-height').value,100,250,false);
          var weight = number(root.querySelector('#fit-bmi-weight').value,20,400,false);
          if (cm === null || weight === null) { setStatus('Bitte gültige Größe (100–250 cm) und Gewicht (20–400 kg) eingeben.'); return; }
          var bmi = weight / Math.pow(cm/100,2);
          var result = root.querySelector('[data-fit-bmi-result]');
          if (result) result.textContent = 'BMI: ' + bmi.toFixed(1).replace('.',',') + ' · reiner Rechenwert, keine Diagnose.';
          setStatus('BMI-Rechenwert berechnet.');
        }
        if (action === 'import-json') {
          if (importFile) importFile.click();
        }
        if (action === 'confirm-import') {
          if (!pendingImport) { setStatus('Es liegt keine gültige Import-Vorschau vor.'); return; }
          commitBackupImport(pendingImport);
        }
        if (action === 'cancel-import') {
          hideImportPreview();
          setStatus('Backup-Import abgebrochen. Der gespeicherte Bestand blieb unverändert.');
        }
        if (action === 'export-json') {
          var backup = { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data: state };
          download('haldo-fitness-backup.json',JSON.stringify(backup,null,2),'application/json');
          setStatus('JSON-Sicherung wurde heruntergeladen.');
        }
        if (action === 'export-csv') {
          var rows = [['Datum','Typ','Titel','Menge','Einheit','Notiz']];
          state.activities.forEach(function (x) {
            rows.push([new Date(x.createdAt).toISOString(),x.type,x.title,x.amount,x.unit,x.note || '']);
          });
          function csvCell(value) {
            var text = String(value == null ? '' : value);
            if (/^[\t\r\n ]*[=+@-]/.test(text)) text = "'" + text;
            return '"' + text.replace(/"/g,'""') + '"';
          }
          var csv = rows.map(function (row) { return row.map(csvCell).join(';'); }).join('\r\n');
          download('haldo-fitness-aktivitaeten.csv','\ufeff' + csv,'text/csv;charset=utf-8');
          setStatus('Aktivitäts-CSV wurde heruntergeladen.');
        }
        return;
      }
      var del = event.target.closest('[data-fit-delete-weight]');
      if (del) {
        var id = del.getAttribute('data-fit-delete-weight');
        update(function (c) { c.weights = c.weights.filter(function (x) { return x.id !== id; }); },'Gewichtseintrag gelöscht.');
      }
    });
    var legacyCount = state.activities.filter(function (x) { return x.source === 'legacy-fitness-v1'; }).length;
    if (legacyCount) setStatus(legacyCount + ' ältere Fitness-Einträge übernommen; Originaldaten bleiben erhalten.');
    render();
    fitWindowToViewport(root);
    window.addEventListener('resize', resizeHandler, { passive: true });
    if (window.visualViewport && typeof window.visualViewport.addEventListener === 'function') {
      window.visualViewport.addEventListener('resize', resizeHandler, { passive: true });
    }
    if (typeof ResizeObserver === 'function' && document.documentElement) {
      viewportObserver = new ResizeObserver(resizeHandler);
      viewportObserver.observe(document.documentElement);
    }
    if (typeof window.requestAnimationFrame === 'function') window.requestAnimationFrame(resizeHandler);
    observer = new MutationObserver(function () {
      if (!root.isConnected && !disposed) {
        disposed = true;
        window.removeEventListener('resize', resizeHandler);
        if (window.visualViewport && typeof window.visualViewport.removeEventListener === 'function') {
          window.visualViewport.removeEventListener('resize', resizeHandler);
        }
        if (viewportObserver) viewportObserver.disconnect();
        if (observer) observer.disconnect();
      }
    });
    observer.observe(document.body,{childList:true,subtree:true});
  }

  H.Fitness = {
    version: '2.0.0',
    open: open,
    summary: function () {
      if (!state) loadState();
      return {activities:state.activities.length,weights:state.weights.length,stepsToday:Number(state.steps[localDateKey()]||0),waterToday:Number(state.water[localDateKey()]||0)};
    }
  };
  H.HaldoFitnessV2 = true;
  if (H.Registry && Array.isArray(H.Registry.featured) &&
      !H.Registry.featured.some(function (item) { return item && item.id === 'fitness'; })) {
    H.Registry.featured.push({ id: 'fitness', n: 'HalDo Fitness Pro', i: '🏋️' });
  }
  var previousCapabilityReport = H.getCapabilityReport;
  H.getCapabilityReport = function () {
    var report = typeof previousCapabilityReport === 'function' ? previousCapabilityReport() : {};
    report.fitness = {
      status: 'partial',
      storage: 'HalDo app-scoped local storage',
      tabs: ['overview','training','steps','water','weight','bmi'],
      manualEntry: true,
      legacyMigration: 'haldo_fitness_v1',
      export: ['json','csv'],
      import: ['json'],
      importMode: 'validated non-destructive merge'
    };
    return report;
  };
  console.info('[HalDo Fitness] Fitness Pro module v2 loaded.');
})();
