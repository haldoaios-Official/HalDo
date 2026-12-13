(function () {
  'use strict';

  var H = window.HalDo = window.HalDo || {};
  if (H.HaldoFitnessV2) return;

  var STORE_KEY = 'fitness';
  var LEGACY_KEY = 'haldo_fitness_v1';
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
      return x && typeof x.id === 'string' && Number.isFinite(Number(x.kg)) &&
        Number.isFinite(Number(x.createdAt));
    }).slice(-1000) : [];
    out.goals.steps = number(s.goals && s.goals.steps, 500, 100000, true) || 8000;
    out.goals.water = number(s.goals && s.goals.water, 1, 30, true) || 8;
    out.migration.legacyV1Imported = Boolean(s.migration && s.migration.legacyV1Imported);
    return out;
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
    H.Win.open('💪 HalDo Fitness Pro', '<div class="hfit-root" id="' + id + '"><p>Fitness wird geladen …</p></div>', { w: 1180, h: 780 });
    window.setTimeout(function () {
      var root = document.getElementById(id);
      if (root && root.isConnected) mount(root);
    }, 90);
    return true;
  }

  function mount(root) {
    var activeTab = 'overview';
    var disposed = false;
    var observer = null;
    try {
      loadState();
    } catch (error) {
      root.innerHTML = '<div class="hfit-root"><p role="alert">' + esc(error.message || error) + '</p></div>';
      return;
    }
    root.innerHTML = [
      '<style>',
      '.hfit-root{height:100%;min-height:0;min-width:0;color:var(--text,#eaf7ff);font:13px/1.45 system-ui,sans-serif;background:radial-gradient(ellipse at 85% 0,rgba(0,210,255,.1),transparent 42%)}',
      '.hfit-root *{box-sizing:border-box}.hfit-workspace{display:grid;grid-template-columns:minmax(180px,196px) minmax(0,1fr) minmax(230px,260px);gap:11px;width:100%;height:100%;min-width:0;min-height:0;overflow:hidden}',
      '.hfit-nav,.hfit-main,.hfit-side{min-width:0;min-height:0;max-height:100%;overflow:auto;border:1px solid rgba(0,220,255,.18);border-radius:14px;background:rgba(0,17,36,.48);padding:11px}',
      '.hfit-nav{display:flex;flex-direction:column;gap:12px}.hfit-brand small,.hfit-eyebrow{display:block;font-size:9px;font-weight:850;letter-spacing:.14em;color:var(--text-dim,rgba(220,240,255,.62))}.hfit-brand strong{display:block;margin-top:5px;font-size:17px;line-height:1.2}.hfit-brand span{display:block;margin-top:5px;font-size:10px;line-height:1.45;color:var(--text-dim,rgba(220,240,255,.62))}',
      '.hfit-nav-items{display:grid;gap:6px}.hfit-tab,.hfit-btn{display:flex;align-items:center;gap:8px;width:100%;min-height:38px;padding:8px 10px;border:1px solid rgba(0,220,255,.19);border-radius:9px;background:rgba(0,220,255,.045);color:inherit;text-align:left;font:inherit;font-size:12px;cursor:pointer}.hfit-tab.active,.hfit-btn.primary{background:linear-gradient(120deg,rgba(0,175,215,.25),rgba(145,90,220,.19));border-color:rgba(0,220,255,.52);box-shadow:inset 2px 0 rgba(90,230,255,.8)}.hfit-btn.danger{border-color:rgba(255,90,110,.4);background:rgba(255,80,100,.08)}.hfit-nav-export{display:grid;gap:6px;padding-top:10px;border-top:1px solid rgba(0,220,255,.13)}.hfit-nav-footer{margin-top:auto;padding-top:10px;border-top:1px solid rgba(0,220,255,.13);font-size:10px;line-height:1.55;color:var(--text-dim,rgba(220,240,255,.62))}',
      '.hfit-main{display:flex;flex-direction:column;gap:10px}.hfit-main-head{display:flex;align-items:end;justify-content:space-between;gap:10px;padding:3px 2px 10px;border-bottom:1px solid rgba(0,220,255,.16)}.hfit-main-head h2{margin:4px 0 0;font-size:19px;line-height:1.2}.hfit-muted{font-size:10px;line-height:1.5;color:var(--text-dim,rgba(220,240,255,.66))}.hfit-status{padding:8px 10px;border:1px solid rgba(0,220,255,.18);background:rgba(0,0,0,.18);border-radius:9px;font-size:11px}.hfit-panel{min-height:0;min-width:0}',
      '.hfit-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(165px,1fr));gap:9px}.hfit-card{padding:12px;border:1px solid rgba(0,220,255,.17);border-radius:12px;background:rgba(0,17,36,.48);min-width:0}.hfit-card h3{margin:0 0 8px;font-size:12px}.hfit-value{font-size:27px;font-weight:800;font-variant-numeric:tabular-nums;color:#78eaff}.hfit-actions{display:flex;gap:7px;flex-wrap:wrap;align-items:center}.hfit-field{display:flex;flex-direction:column;gap:4px;min-width:0}.hfit-field label{font-size:10px;opacity:.72}.hfit-field input,.hfit-field select,.hfit-field textarea{width:100%;min-height:36px;border:1px solid rgba(0,220,255,.22);border-radius:8px;padding:8px 9px;background:rgba(0,5,20,.55);color:inherit;font:inherit}.hfit-field textarea{min-height:68px;resize:vertical}.hfit-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:9px;align-items:end}.hfit-list{display:grid;gap:6px}.hfit-row{display:flex;align-items:center;gap:10px;padding:8px 9px;border-radius:8px;background:rgba(255,255,255,.035);min-width:0}.hfit-row>span:first-child{min-width:0;flex:1;overflow-wrap:anywhere}.hfit-empty{padding:24px;text-align:center;border:1px dashed rgba(0,220,255,.22);border-radius:10px;opacity:.7}.hfit-progress{height:7px;background:rgba(255,255,255,.09);border-radius:8px;overflow:hidden}.hfit-progress i{display:block;height:100%;background:linear-gradient(90deg,#21c7e8,#a78bfa)}',
      '.hfit-side{display:flex;flex-direction:column;gap:9px}.hfit-side-card{padding:11px;border:1px solid rgba(0,220,255,.15);border-radius:11px;background:rgba(0,8,24,.34)}.hfit-side-card h3{margin:0 0 8px;font-size:11px}.hfit-side-value{font-size:20px;font-weight:800;color:#78eaff;font-variant-numeric:tabular-nums}.hfit-side-stat{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-bottom:1px solid rgba(255,255,255,.06);font-size:10px}.hfit-side-stat:last-child{border-bottom:0}.hfit-side-footer{margin-top:auto;font-size:10px;line-height:1.55;color:var(--text-dim,rgba(220,240,255,.62))}',
      '@media(max-width:980px) and (min-width:761px){.hfit-workspace{grid-template-columns:minmax(160px,178px) minmax(0,1fr) minmax(205px,220px);gap:8px}.hfit-nav,.hfit-main,.hfit-side{padding:9px}}',
      '@media(max-width:760px){.hfit-root{height:auto;min-height:100%;overflow:auto}.hfit-workspace{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(270px,auto) auto;height:auto;min-height:100%;overflow:visible;gap:9px}.hfit-nav,.hfit-main,.hfit-side{max-height:none;overflow:visible}.hfit-nav{display:flex;gap:9px}.hfit-nav-items{grid-template-columns:repeat(2,minmax(0,1fr))}.hfit-nav-export{grid-template-columns:repeat(2,minmax(0,1fr))}.hfit-main{min-height:300px}.hfit-side{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.hfit-side-footer{grid-column:1/-1}.hfit-tab{min-height:42px}.hfit-main-head h2{font-size:17px}}',
      '@media(prefers-reduced-motion:reduce){.hfit-root *{scroll-behavior:auto!important;transition:none!important;animation:none!important}}',
      '</style>',
      '<div class="hfit-workspace" data-fit-workspace>',
      '<aside class="hfit-nav" data-fit-zone="navigation" aria-label="Fitnessnavigation">',
      '<div class="hfit-brand"><small>HALDO HEALTH & ACTIVITY</small><strong>💪 Fitness Pro</strong><span>Deine Trainings- und Tagesübersicht</span></div>',
      '<nav class="hfit-nav-items" aria-label="Fitnessbereiche">',
      '<button class="hfit-tab active" type="button" data-fit-tab="overview" aria-current="page">◈ Übersicht</button>',
      '<button class="hfit-tab" type="button" data-fit-tab="training">🏋️ Training</button>',
      '<button class="hfit-tab" type="button" data-fit-tab="steps">👟 Schritte</button>',
      '<button class="hfit-tab" type="button" data-fit-tab="water">💧 Wasser</button>',
      '<button class="hfit-tab" type="button" data-fit-tab="weight">⚖️ Gewicht</button>',
      '<button class="hfit-tab" type="button" data-fit-tab="bmi">📏 BMI-Rechner</button>',
      '</nav>',
      '<div class="hfit-nav-export"><button type="button" class="hfit-btn" data-fit-action="export-json">↓ JSON-Sicherung</button><button type="button" class="hfit-btn" data-fit-action="export-csv">↓ CSV-Verlauf</button></div>',
      '<div class="hfit-nav-footer">Lokaler HalDo-Speicher<br>Keine Cloud-Synchronisierung</div>',
      '</aside>',
      '<main class="hfit-main" data-fit-zone="workspace" aria-label="Fitnessarbeitsbereich">',
      '<div class="hfit-main-head"><div><span class="hfit-eyebrow">ARBEITSBEREICH</span><h2 data-fit-heading>Dein Überblick</h2></div><span class="hfit-muted">Heute · ' + esc(new Date().toLocaleDateString('de-DE')) + '</span></div>',
      '<div data-fit-status class="hfit-status" role="status" aria-live="polite">Lokaler Fitnessspeicher bereit.</div>',
      '<section data-fit-panel class="hfit-panel"></section>',
      '</main>',
      '<aside class="hfit-side" data-fit-zone="details" aria-label="Tageswerte und Hinweise"><div data-fit-side-content></div></aside>',
      '</div>'
    ].join('');

    var panel = root.querySelector('[data-fit-panel]');
    var status = root.querySelector('[data-fit-status]');
    var heading = root.querySelector('[data-fit-heading]');
    var sideContent = root.querySelector('[data-fit-side-content]');
    function setStatus(message) { if (status) status.textContent = message; }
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
    function renderSide() {
      var steps = Number(state.steps[localDateKey()] || 0);
      var water = Number(state.water[localDateKey()] || 0);
      var workouts = todayActivities().filter(function (x) { return x.type === 'workout'; }).length;
      var lastWeight = state.weights.slice().sort(function (a,b) { return b.createdAt-a.createdAt; })[0];
      var latest = state.activities.slice().sort(function (a,b) { return b.createdAt-a.createdAt; }).slice(0,3);
      return '<section class="hfit-side-card"><span class="hfit-eyebrow">DEIN TAG</span><h3>Aktueller Fortschritt</h3>' +
        '<div class="hfit-side-stat"><span>Schritte</span><strong>' + steps.toLocaleString('de-DE') + '</strong></div>' +
        '<div class="hfit-side-stat"><span>Wasser</span><strong>' + water + ' / ' + state.goals.water + ' Gläser</strong></div>' +
        '<div class="hfit-side-stat"><span>Training</span><strong>' + workouts + ' Einheiten</strong></div>' +
        '<div class="hfit-side-stat"><span>Gewicht</span><strong>' + (lastWeight ? Number(lastWeight.kg).toLocaleString('de-DE',{minimumFractionDigits:1,maximumFractionDigits:1}) + ' kg' : 'Noch kein Eintrag') + '</strong></div></section>' +
        '<section class="hfit-side-card"><h3>Zuletzt erfasst</h3>' +
        (latest.length ? latest.map(function (item) { return '<div class="hfit-side-stat"><span>' + esc(item.title || item.type) + '</span><strong>' + esc(new Date(item.createdAt).toLocaleDateString('de-DE')) + '</strong></div>'; }).join('') : '<div class="hfit-muted">Noch keine Aktivität gespeichert.</div>') +
        '</section><div class="hfit-side-footer">Schritte und Wasser werden manuell erfasst, nicht durch Sensoren oder Wearables gemessen. Der BMI ist ein grober Rechenwert und keine Diagnose oder medizinische Empfehlung.</div>';
    }
    function render() {
      if (disposed || !root.isConnected) return;
      var headings = { overview:'Dein Überblick', training:'Training dokumentieren', steps:'Schritte erfassen', water:'Wasserübersicht', weight:'Gewichtsverlauf', bmi:'BMI-Rechner' };
      root.querySelectorAll('[data-fit-tab]').forEach(function (button) {
        var selected = button.getAttribute('data-fit-tab') === activeTab;
        button.classList.toggle('active', selected);
        if (selected) button.setAttribute('aria-current','page');
        else button.removeAttribute('aria-current');
      });
      if (heading) heading.textContent = headings[activeTab] || headings.overview;
      var html = activeTab === 'training' ? renderTraining() :
        activeTab === 'steps' ? renderSteps() :
        activeTab === 'water' ? renderWater() :
        activeTab === 'weight' ? renderWeight() :
        activeTab === 'bmi' ? renderBmi() : renderOverview();
      panel.innerHTML = html;
      if (sideContent) sideContent.innerHTML = renderSide();
    }
    function update(mutator, successMessage) {
      var candidate = JSON.parse(JSON.stringify(state));
      mutator(candidate);
      if (persist(candidate)) {
        render();
        setStatus(successMessage || 'Gespeichert.');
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
          update(function (c) {
            var key = localDateKey();
            var current = number(c.steps[key] || 0,0,100000000,true) || 0;
            c.steps[key] = current + add;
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
        if (action === 'export-json') {
          download('haldo-fitness-backup.json',JSON.stringify(state,null,2),'application/json');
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
    observer = new MutationObserver(function () {
      if (!root.isConnected && !disposed) {
        disposed = true;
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
      export: ['json','csv']
    };
    return report;
  };
  console.info('[HalDo Fitness] Fitness Pro module v2 loaded.');
})();
