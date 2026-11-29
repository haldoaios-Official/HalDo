/* HalDo System Center Pro — version 1.0.0
 * Live command hub for the current HalDo AI OS shell.
 * Reads the active registry and launcher; does not activate the legacy Runtime API.
 */
(function (window, document) {
  'use strict';

  var H = window.HalDo;
  if (!H || !H.Win || typeof H.Win.open !== 'function') {
    console.error('[HalDo System Center] HalDo core/window manager unavailable.');
    return;
  }
  if (H.SystemCenter && H.SystemCenter.version === '1.0.0') return;

  var MODULE_CANDIDATES = {
    'system-center': ['SystemCenter'],
    'visual-experience': ['visual-experience'],
    'anatomy': ['Anatomy3D', 'Anatomy'],
    'app-registry': ['AppBrowser'],
    'ai-memory': ['Memory'],
    'journal': ['Journal'],
    'goals': ['Goals'],
    'habits': ['Habits'],
    'tasks': ['Tasks'],
    'reminders': ['Reminders'],
    'dashboard': ['Dashboard'],
    'avatar': ['Chat'],
    'chat': ['Chat'],
    'calendar': ['Calendar'],
    'fahrschule': ['FahrschuleProMax', 'FahrschuleSim', 'Fahrschule'],
    'traffic': ['Blitzer'],
    'weather': ['Weather'],
    'contacts': ['KontaktePro'],
    'notes': ['Notes'],
    'finance': ['Finance'],
    'music': ['Music'],
    'calculator': ['Calc'],
    'recipes': ['Recipes'],
    'shopping': ['Shopping'],
    'timer': ['TimerApp'],
    'translator': ['Translator'],
    'workout': ['Workout', 'Fitness'],
    'password': ['PassGen'],
    'clipboard': ['Clipboard'],
    'pomodoro': ['Pomodoro'],
    'water': ['Water'],
    'breathing': ['Breathing'],
    'stats': ['Stats'],
    'stats2': ['Stats'],
    'currency': ['Currency'],
    'emergency': ['Emergency'],
    'voicememo': ['VoiceMemos'],
    'camera': ['Camera'],
    'filemanager': ['FileManager'],
    'sleep': ['Sleep'],
    'mood': ['Mood'],
    'bookmarks': ['Bookmarks'],
    'reading': ['ReadingList'],
    'vocab': ['Vocab'],
    'flashcards': ['Flashcards'],
    'ptable': ['PeriodicTable'],
    'mathsolver': ['MathSolver'],
    'geo-quiz': ['GeoQuiz'],
    'ezidi': ['Ezidi'],
    'recipe-scaler': ['RecipeScaler'],
    'music-studio': ['MusicStudio'],
    'video-studio': ['VideoStudio'],
    'api-keys': ['ApiKeys'],
    'settings': ['Settings'],
    'arztbuch': ['Arztbuch'],
    'navigation': ['Navigation'],
    'network-info': ['NetworkInfo'],
    'health': ['Health'],
    'symptom': ['SymptomChecker'],
    'meds': ['Meds'],
    'anatomy': ['Anatomy3D', 'Anatomy'],
    'fitness': ['Fitness'],
    'nutrition': ['Nutrition'],
    'impfungen': ['Impfungen'],
    'lab': ['Lab'],
    'mental': ['MentalHealth'],
    'code-editor': ['CodeEditor'],
    'terminal': ['Terminal'],
    'api-tester': ['ApiTester'],
    'debugger': ['Debugger'],
    'job-search': ['JobSearch'],
    'bewerbung': ['Bewerbung'],
    'zeiterfassung': ['Zeiterfassung'],
    'projekte': ['Projekte'],
    'meeting': ['MeetingNotizen'],
    'gehalt': ['Gehalt'],
    'report': ['ReportGen'],
    'absence': ['Absence'],
    'podcasts': ['Podcasts'],
    'radio': ['Radio'],
    'mediathek': ['Mediathek'],
    'streaming': ['Streaming'],
    'video': ['VideoPlayer'],
    'gallery': ['Gallery'],
    'sticky': ['StickyNotes'],
    'browser': ['Browser'],
    'cloud': ['Cloud'],
    'downloads': ['Downloads'],
    'search': ['Search'],
    'social': ['Social'],
    'news': ['News']
  };

  var state = {
    tab: 'overview',
    query: '',
    category: 'all',
    status: 'all'
  };

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return {
        '&': '&amp;', '<': '&lt;', '>': '&gt;',
        '"': '&quot;', "'": '&#39;'
      }[ch];
    });
  }

  function getApps() {
    var source = H.Registry && typeof H.Registry.getFeatured === 'function'
      ? H.Registry.getFeatured()
      : (H.Registry && Array.isArray(H.Registry.featured) ? H.Registry.featured : []);
    var seen = Object.create(null);
    return source.filter(function (app) {
      if (!app || !app.id || seen[app.id]) return false;
      seen[app.id] = true;
      return true;
    }).map(function (app) {
      return {
        id: String(app.id),
        name: String(app.n || app.name || app.id),
        icon: String(app.i || app.icon || '📱')
      };
    });
  }

  function getModuleInfo(app) {
    var names = MODULE_CANDIDATES[app.id] || [app.id];
    for (var i = 0; i < names.length; i += 1) {
      var candidate = H[names[i]];
      if (!candidate || typeof candidate.open !== 'function') continue;
      var source = Function.prototype.toString.call(candidate.open);
      if (source.indexOf('haldo_gen_') !== -1) {
        return { kind: 'generic', label: 'Generische Basis-App', detail: 'Ein allgemeiner Listen-/Notiz-Arbeitsbereich ist vorhanden; die app-spezifische Funktion ist noch auszubauen.' };
      }
      return { kind: 'module', label: 'Modul vorhanden', detail: 'Ein eigenes startbares Modul ist unter HalDo.' + names[i] + ' registriert. Die vollständige Browser-Abnahme bleibt separat.' };
    }
    return {
      kind: 'unverified',
      label: 'Startweg vorhanden · prüfen',
      detail: 'Der zentrale Launcher ist vorhanden. Ein eigenständiges App-Modul wurde in der bekannten Modulzuordnung nicht sicher nachgewiesen.'
    };
  }

  function getCategoryData() {
    var categories = H.Registry && typeof H.Registry.getCategories === 'function'
      ? H.Registry.getCategories() : {};
    return Object.keys(categories).sort().map(function (key) {
      var meta = categories[key] || {};
      var apps = H.Master && typeof H.Master.getCategoryApps === 'function'
        ? H.Master.getCategoryApps(key) : [];
      return {
        key: key,
        name: meta.name || ('Kategorie ' + key),
        icon: meta.icon || '📦',
        planned: Number(meta.count || 0),
        apps: Array.isArray(apps) ? apps : []
      };
    });
  }

  function getPlanCount() {
    if (H.Master && Number.isFinite(Number(H.Master.plannedApps))) return Number(H.Master.plannedApps);
    return getCategoryData().reduce(function (sum, category) { return sum + category.planned; }, 0);
  }

  function getDiagnostics() {
    var storageOk = false;
    try {
      storageOk = !!window.localStorage && typeof window.localStorage.length === 'number';
    } catch (error) {
      storageOk = false;
    }
    var checks = [
      { name: 'HalDo-Kern', ok: !!H, detail: H ? 'HalDo-Objekt geladen' : 'nicht verfügbar' },
      { name: 'Fenstermanager', ok: !!(H.Win && typeof H.Win.open === 'function'), detail: H.Win && typeof H.Win.open === 'function' ? 'H.Win.open verfügbar' : 'Startfunktion fehlt' },
      { name: 'App-Registry', ok: !!(H.Registry && typeof H.Registry.getFeatured === 'function'), detail: H.Registry ? 'Featured-Registry verfügbar' : 'Registry fehlt' },
      { name: 'A–Z-Masterplan', ok: !!(H.Master && typeof H.Master.getCategoryApps === 'function'), detail: H.Master ? 'Kategoriezuordnung verfügbar' : 'Masterplan-API fehlt' },
      { name: 'HalDo Arztbuch', ok: !!(H.Arztbuch && typeof H.Arztbuch.open === 'function'), detail: H.Arztbuch ? 'eigenes Arztbuch-Modul verfügbar' : 'Modul nicht nachgewiesen' },
      { name: '3D-Anatomie-Start', ok: !!(H.Anatomy3D && typeof H.Anatomy3D.open === 'function'), detail: H.Anatomy3D ? 'separate Anatomy3D-Bridge verfügbar' : 'Bridge nicht geladen' },
      { name: 'Visual Experience', ok: !!(H['visual-experience'] && typeof H['visual-experience'].open === 'function'), detail: H['visual-experience'] ? 'Bildgalerie-Modul verfügbar' : 'Modul nicht geladen' },
      { name: 'Lokaler Speicher', ok: storageOk, detail: storageOk ? 'localStorage lesbar' : 'Speicherzugriff eingeschränkt' },
      { name: 'WebGL', ok: typeof window.WebGLRenderingContext !== 'undefined' || typeof window.WebGL2RenderingContext !== 'undefined', detail: typeof window.WebGLRenderingContext !== 'undefined' || typeof window.WebGL2RenderingContext !== 'undefined' ? 'Browser-WebGL-Schnittstelle vorhanden' : 'WebGL-Schnittstelle nicht erkannt' }
    ];
    return checks;
  }

  function appCard(app) {
    var info = getModuleInfo(app);
    var kindLabel = info.kind === 'module' ? 'Spezialmodul' : (info.kind === 'generic' ? 'Basisfunktion' : 'Prüfung offen');
    return '<button class="hsc-app" type="button" data-launch="' + escapeHtml(app.id) + '">' +
      '<span class="hsc-app-icon">' + escapeHtml(app.icon) + '</span>' +
      '<span class="hsc-app-main"><strong>' + escapeHtml(app.name) + '</strong>' +
      '<small>' + escapeHtml(app.id) + '</small></span>' +
      '<span class="hsc-status hsc-' + info.kind + '">' + kindLabel + '</span>' +
      '</button>';
  }

  function renderOverview(apps, categories) {
    var plan = getPlanCount();
    var assignments = categories.reduce(function (sum, item) { return sum + item.apps.length; }, 0);
    var uniqueAssignments = Object.create(null);
    categories.forEach(function (item) {
      item.apps.forEach(function (app) { uniqueAssignments[app.id] = true; });
    });
    var moduleCount = apps.filter(function (app) { return getModuleInfo(app).kind === 'module'; }).length;
    var genericCount = apps.filter(function (app) { return getModuleInfo(app).kind === 'generic'; }).length;
    var unverifiedCount = apps.length - moduleCount - genericCount;

    return '<section class="hsc-hero"><div class="hsc-kicker">HALDO AI OS PRO MAX PROFESSIONAL</div>' +
      '<h2>System Center Pro</h2><p>Deine Kommandozentrale für Apps, Kategorien, Laufzeit und Entwicklungsstand.</p>' +
      '<div class="hsc-hero-actions"><button type="button" data-tab="apps">Alle Apps ansehen</button><button type="button" data-tab="health">Systemprüfung öffnen</button></div></section>' +
      '<div class="hsc-metrics">' +
      '<article><small>BENANNTE REGISTRY-APPS</small><strong>' + apps.length + '</strong><span>einzeln registrierte Einträge</span></article>' +
      '<article><small>GEPLANTE A–Z-PLÄTZE</small><strong>' + plan + '</strong><span>Planungsumfang, keine fertigen Apps</span></article>' +
      '<article><small>MODULE GEFUNDEN</small><strong>' + moduleCount + '</strong><span>eigene open()-Module nachweisbar</span></article>' +
      '<article><small>GENERISCHE / OFFENE</small><strong>' + (genericCount + unverifiedCount) + '</strong><span>' + genericCount + ' generisch · ' + unverifiedCount + ' noch zu prüfen</span></article>' +
      '</div>' +
      '<section class="hsc-panel"><div class="hsc-section-head"><div><h3>Fortschritt nach Kategorie</h3><p>' + categories.length + ' Kategorien · ' + assignments + ' Zuordnungen · ' + Object.keys(uniqueAssignments).length + ' eindeutige IDs</p></div><button type="button" data-tab="categories">A–Z öffnen →</button></div>' +
      '<div class="hsc-category-grid">' + categories.map(function (item) {
        var count = item.apps.length;
        var percent = item.planned > 0 ? Math.min(100, Math.round(count / item.planned * 100)) : 0;
        return '<button type="button" class="hsc-category" data-category="' + escapeHtml(item.key) + '">' +
          '<span class="hsc-category-icon">' + escapeHtml(item.icon) + '</span><span class="hsc-category-title">' + escapeHtml(item.key + ' · ' + item.name) + '</span>' +
          '<strong>' + count + ' / ' + item.planned + '</strong><span class="hsc-progress"><i style="width:' + percent + '%"></i></span></button>';
      }).join('') + '</div></section>' +
      '<section class="hsc-panel"><div class="hsc-section-head"><div><h3>Wichtige Bereiche</h3><p>Direktzugriff auf bereits angebundene HalDo-Module</p></div></div>' +
      '<div class="hsc-quick">' +
      '<button type="button" data-launch="arztbuch">🩺 HalDo Arztbuch</button>' +
      '<button type="button" data-launch="anatomy">🦴 3D Anatomie Pro Max</button>' +
      '<button type="button" data-launch="visual-experience">🌌 Visual Experience</button>' +
      '<button type="button" data-launch="app-registry">📦 App-Registry</button>' +
      '</div></section>';
  }

  function renderApps(apps, categories) {
    var filtered = apps.filter(function (app) {
      var matchesQuery = !state.query || (app.name + ' ' + app.id).toLowerCase().indexOf(state.query.toLowerCase()) !== -1;
      var matchesCategory = state.category === 'all' || categories.some(function (category) {
        return category.key === state.category && category.apps.some(function (entry) { return entry.id === app.id; });
      });
      var info = getModuleInfo(app);
      var matchesStatus = state.status === 'all' || info.kind === state.status;
      return matchesQuery && matchesCategory && matchesStatus;
    });
    return '<section class="hsc-panel"><div class="hsc-section-head"><div><h3>App-Manager</h3><p>' + filtered.length + ' von ' + apps.length + ' Registry-Apps</p></div></div>' +
      '<div class="hsc-filters"><input type="search" data-query placeholder="App oder ID suchen…" value="' + escapeHtml(state.query) + '">' +
      '<select data-category-filter><option value="all">Alle Kategorien</option>' +
      categories.map(function (category) { return '<option value="' + escapeHtml(category.key) + '"' + (state.category === category.key ? ' selected' : '') + '>' + escapeHtml(category.key + ' · ' + category.name) + '</option>'; }).join('') +
      '</select><select data-status-filter><option value="all">Alle Status</option><option value="module"' + (state.status === 'module' ? ' selected' : '') + '>Spezialmodul vorhanden</option><option value="generic"' + (state.status === 'generic' ? ' selected' : '') + '>Generische Basis-App</option><option value="unverified"' + (state.status === 'unverified' ? ' selected' : '') + '>Prüfung offen</option></select></div>' +
      '<div class="hsc-app-list">' + (filtered.length ? filtered.map(appCard).join('') : '<p class="hsc-empty">Keine passenden Apps gefunden.</p>') + '</div></section>';
  }

  function renderCategories(categories) {
    return '<section class="hsc-panel"><div class="hsc-section-head"><div><h3>A–Z Kategorien</h3><p>Nur vorhandene Registry-Zuordnungen werden als App-Kacheln gezeigt; offene Plätze bleiben als Planung gekennzeichnet.</p></div></div>' +
      '<div class="hsc-category-list">' + categories.map(function (category) {
        var rest = Math.max(0, category.planned - category.apps.length);
        return '<article class="hsc-category-detail"><header><span>' + escapeHtml(category.icon) + '</span><div><strong>' + escapeHtml(category.key + ' · ' + category.name) + '</strong><small>' + category.apps.length + ' benannte Zuordnungen · ' + category.planned + ' geplante Plätze</small></div></header>' +
          '<div class="hsc-chip-list">' + (category.apps.length ? category.apps.map(function (app) {
            return '<button type="button" data-launch="' + escapeHtml(app.id) + '">' + escapeHtml(app.icon || '📱') + ' ' + escapeHtml(app.name || app.id) + '</button>';
          }).join('') : '<span class="hsc-muted">Noch keine einzeln benannten Zuordnungen.</span>') + '</div>' +
          '<small class="hsc-muted">' + rest + ' Plätze sind geplant und noch nicht als einzelne Registry-App benannt.</small></article>';
      }).join('') + '</div></section>';
  }

  function renderHealth() {
    var checks = getDiagnostics();
    var okCount = checks.filter(function (check) { return check.ok; }).length;
    return '<section class="hsc-panel"><div class="hsc-section-head"><div><h3>Systemprüfung</h3><p>Technische Verfügbarkeit im aktuell laufenden Browser. Keine externe Sicherheits- oder Lastprüfung.</p></div><strong class="hsc-health-score">' + okCount + ' / ' + checks.length + '</strong></div>' +
      '<div class="hsc-check-list">' + checks.map(function (check) {
        return '<article><span class="' + (check.ok ? 'hsc-check-ok' : 'hsc-check-warn') + '">' + (check.ok ? '✓' : '!') + '</span><div><strong>' + escapeHtml(check.name) + '</strong><small>' + escapeHtml(check.detail) + '</small></div><b>' + (check.ok ? 'Verfügbar' : 'Prüfen') + '</b></article>';
      }).join('') + '</div></section>';
  }

  function mount(root) {
    if (!root || !root.isConnected) return;
    function build() {
      var apps = getApps();
      var categories = getCategoryData();
      var body = state.tab === 'apps' ? renderApps(apps, categories)
        : state.tab === 'categories' ? renderCategories(categories)
        : state.tab === 'health' ? renderHealth()
        : renderOverview(apps, categories);

      root.innerHTML = '<style>' +
        '.hsc{color:#eaf3ff;font:13px/1.5 system-ui,sans-serif}.hsc *{box-sizing:border-box}' +
        '.hsc .hsc-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 2px 12px}.hsc .hsc-brand{font-weight:800;letter-spacing:.5px;color:#ffe0a0}.hsc .hsc-head small{display:block;color:#9fb0c6;font-size:10px}' +
        '.hsc .hsc-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 12px}.hsc button,.hsc input,.hsc select{font:inherit}.hsc button{cursor:pointer}.hsc .hsc-tabs button,.hsc .hsc-hero-actions button,.hsc .hsc-section-head button{border:1px solid rgba(126,185,230,.24);background:rgba(60,125,175,.12);color:#eaf3ff;border-radius:10px;padding:9px 12px;white-space:nowrap}.hsc .hsc-tabs button[aria-current=page]{border-color:#f5d28a;color:#ffe0a0;background:rgba(245,210,138,.12)}' +
        '.hsc .hsc-hero{padding:18px;border:1px solid rgba(245,210,138,.28);border-radius:16px;background:radial-gradient(circle at 85% 0,rgba(244,190,103,.18),transparent 42%),linear-gradient(135deg,#0b2035,#14102b)}.hsc .hsc-kicker{font-size:9px;letter-spacing:1.6px;color:#f5d28a}.hsc .hsc-hero h2{margin:5px 0;color:#ffe0a0;font-size:21px}.hsc .hsc-hero p{margin:0;color:#b9c9dc;font-size:12px}.hsc .hsc-hero-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}' +
        '.hsc .hsc-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}.hsc .hsc-metrics article,.hsc .hsc-panel{border:1px solid rgba(150,185,220,.16);background:rgba(255,255,255,.035);border-radius:13px;padding:12px}.hsc .hsc-metrics small{display:block;color:#91a5bd;font-size:9px;font-weight:700;letter-spacing:.45px}.hsc .hsc-metrics strong{display:block;color:#ffe0a0;font-size:24px;margin:4px 0}.hsc .hsc-metrics span{display:block;color:#aabbd0;font-size:10px}.hsc .hsc-panel{margin-top:11px}.hsc .hsc-section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.hsc .hsc-section-head h3{margin:0;color:#f5d28a;font-size:14px}.hsc .hsc-section-head p{margin:2px 0 0;color:#9eb0c7;font-size:10px}.hsc .hsc-category-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.hsc .hsc-category{display:grid;grid-template-columns:30px 1fr auto;align-items:center;gap:5px;text-align:left;border:1px solid rgba(126,185,230,.15);border-radius:10px;padding:9px;background:rgba(10,26,44,.68);color:#eaf3ff}.hsc .hsc-category-icon{font-size:21px}.hsc .hsc-category-title{font-size:10px;font-weight:700}.hsc .hsc-category strong{font-size:10px;color:#f5d28a}.hsc .hsc-progress{grid-column:2/4;height:4px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}.hsc .hsc-progress i{display:block;height:100%;background:linear-gradient(90deg,#4bc6d8,#f5d28a)}.hsc .hsc-quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.hsc .hsc-quick button,.hsc .hsc-chip-list button{border:1px solid rgba(126,185,230,.2);background:rgba(42,94,140,.13);color:#eaf3ff;border-radius:9px;padding:10px;text-align:left}' +
        '.hsc .hsc-filters{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:7px;margin-bottom:10px}.hsc .hsc-filters input,.hsc .hsc-filters select{min-width:0;width:100%;padding:10px;border:1px solid rgba(126,185,230,.25);border-radius:9px;background:#0b1b2d;color:#eaf3ff}.hsc .hsc-app-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.hsc .hsc-app{display:flex;align-items:center;gap:8px;min-width:0;padding:9px;border:1px solid rgba(126,185,230,.16);border-radius:10px;background:rgba(10,26,44,.72);color:#eaf3ff;text-align:left}.hsc .hsc-app-icon{font-size:21px}.hsc .hsc-app-main{display:block;min-width:0;flex:1}.hsc .hsc-app-main strong,.hsc .hsc-app-main small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hsc .hsc-app-main strong{font-size:11px}.hsc .hsc-app-main small{font-size:9px;color:#91a5bd}.hsc .hsc-status{font-size:8px;padding:3px 5px;border-radius:6px;white-space:nowrap}.hsc .hsc-module{background:rgba(64,185,140,.13);color:#8de5bd}.hsc .hsc-generic{background:rgba(245,190,85,.12);color:#f4d18c}.hsc .hsc-unverified{background:rgba(245,125,125,.12);color:#ffb1b1}' +
        '.hsc .hsc-category-list{display:grid;gap:8px}.hsc .hsc-category-detail{padding:11px;border:1px solid rgba(126,185,230,.16);border-radius:11px;background:rgba(10,26,44,.6)}.hsc .hsc-category-detail header{display:flex;align-items:center;gap:10px;margin-bottom:8px}.hsc .hsc-category-detail header>span{font-size:23px}.hsc .hsc-category-detail header strong,.hsc .hsc-category-detail header small{display:block}.hsc .hsc-category-detail header small,.hsc .hsc-muted{font-size:10px;color:#91a5bd}.hsc .hsc-chip-list{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.hsc .hsc-chip-list button{font-size:10px;padding:6px 8px}.hsc .hsc-check-list{display:grid;gap:6px}.hsc .hsc-check-list article{display:flex;align-items:center;gap:9px;padding:10px;border-radius:9px;background:rgba(8,24,40,.75)}.hsc .hsc-check-list article>div{flex:1}.hsc .hsc-check-list strong,.hsc .hsc-check-list small{display:block}.hsc .hsc-check-list small{color:#91a5bd;font-size:10px}.hsc .hsc-check-list b{font-size:9px}.hsc .hsc-check-ok,.hsc .hsc-check-warn{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;font-weight:900}.hsc .hsc-check-ok{background:rgba(64,185,140,.14);color:#8de5bd}.hsc .hsc-check-warn{background:rgba(245,190,85,.14);color:#f4d18c}.hsc .hsc-health-score{color:#ffe0a0}.hsc .hsc-empty{padding:22px;text-align:center;color:#91a5bd}' +
        '@media(max-width:620px){.hsc .hsc-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.hsc .hsc-filters{grid-template-columns:1fr}.hsc .hsc-app-list{grid-template-columns:1fr}.hsc .hsc-category-grid{grid-template-columns:1fr}.hsc .hsc-quick{grid-template-columns:1fr}}' +
        '@media(prefers-reduced-motion:reduce){.hsc *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}' +
        '</style><div class="hsc"><header class="hsc-head"><div><div class="hsc-brand">🦚 HALDO COMMAND</div><small>System Center Pro · Live-Daten aus dem laufenden System</small></div><button type="button" data-refresh>↻ Aktualisieren</button></header>' +
        '<nav class="hsc-tabs" aria-label="System Center Bereiche">' +
        [['overview','Übersicht'],['apps','Apps'],['categories','A–Z'],['health','Systemprüfung']].map(function (item) {
          return '<button type="button" data-tab="' + item[0] + '"' + (state.tab === item[0] ? ' aria-current="page"' : '') + '>' + item[1] + '</button>';
        }).join('') + '</nav>' + body + '</div>';

      root.querySelectorAll('[data-tab]').forEach(function (button) {
        button.addEventListener('click', function () {
          state.tab = button.dataset.tab;
          build();
        });
      });
      root.querySelectorAll('[data-launch]').forEach(function (button) {
        button.addEventListener('click', function () {
          var app = getApps().find(function (entry) { return entry.id === button.dataset.launch; });
          if (app && typeof H.Launch === 'function') H.Launch(app);
        });
      });
      root.querySelectorAll('[data-category]').forEach(function (button) {
        button.addEventListener('click', function () {
          state.category = button.dataset.category;
          state.tab = 'apps';
          build();
        });
      });
      var search = root.querySelector('[data-query]');
      if (search) search.addEventListener('input', function () {
        state.query = search.value;
        var cursor = search.selectionStart;
        build();
        var next = root.querySelector('[data-query]');
        if (next) { next.focus(); next.setSelectionRange(cursor, cursor); }
      });
      var categoryFilter = root.querySelector('[data-category-filter]');
      if (categoryFilter) categoryFilter.addEventListener('change', function () {
        state.category = categoryFilter.value;
        build();
      });
      var statusFilter = root.querySelector('[data-status-filter]');
      if (statusFilter) statusFilter.addEventListener('change', function () {
        state.status = statusFilter.value;
        build();
      });
      var refresh = root.querySelector('[data-refresh]');
      if (refresh) refresh.addEventListener('click', build);
    }
    build();
  }

  var app = {
    version: '1.0.0',
    open: function () {
      var rootId = 'haldo-system-center-' + Date.now().toString(36);
      H.Win.open('🖥️ HalDo System Center Pro', '<div id="' + rootId + '" style="min-height:320px"></div>', { w: 980, h: 780 });
      window.setTimeout(function () {
        mount(document.getElementById(rootId));
      }, 90);
    }
  };

  H.SystemCenter = app;
  if (H.Registry && Array.isArray(H.Registry.featured) &&
      !H.Registry.featured.some(function (entry) { return entry.id === 'system-center'; })) {
    H.Registry.featured.push({ id: 'system-center', n: 'HalDo System Center Pro', i: '🖥️' });
  }

  var previousLaunch = H.Launch;
  if (typeof previousLaunch === 'function') {
    H.Launch = function (entry) {
      if (entry && entry.id === 'system-center') return H.SystemCenter.open();
      return previousLaunch.apply(this, arguments);
    };
  }

  console.info('[HalDo System Center] Live registry command hub registered.');
})(window, document);
