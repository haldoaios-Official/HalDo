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
  if (H.SystemCenter && H.SystemCenter.version === '1.2.0') return;

  var MODULE_CANDIDATES = {
    'system-center': ['SystemCenter'],
    'project-explorer': ['SystemCenter'],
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
    'email': ['EmailPro'],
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

  // Exact app.id dispatches found in the launcher chain across index.html and
  // the two active integration scripts. Presence here is static source evidence,
  // never a claim that the app passed a browser acceptance test.
  var EXPLICIT_LAUNCH_IDS = [
    'settings', 'avatar', 'chat', 'weather', 'calculator', 'notes', 'timer',
    'password', 'app-registry', 'tasks', 'habits', 'goals', 'journal', 'calendar',
    'ezidi', 'fahrschule', 'traffic', 'navigation', 'music', 'arztbuch',
    'api-keys', 'translator', 'anatomy', 'system-center', 'project-explorer'
  ];

  var state = {
    tab: 'overview',
    query: '',
    category: 'all',
    status: 'all',
    auditQuery: '',
    auditStatus: 'all',
    auditCategory: 'all',
    projectCatalog: null,
    projectLoading: false,
    projectError: '',
    projectQuery: '',
    projectArea: 'all',
    projectType: 'all',
    projectStatus: 'all',
    projectPage: 0,
    acceptanceEvidence: null,
    acceptanceLoading: false,
    acceptanceError: '',
    acceptanceQuery: '',
    acceptanceStatus: 'all',
    roadmapData: null,
    roadmapLoading: false,
    roadmapError: '',
    roadmapQuery: '',
    roadmapStatus: 'all',
    roadmapGroup: 'all'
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
    // Some modules extend Registry.featured after the legacy getFeatured()
    // accessor was created. Merge both sources so late-registered professional
    // apps remain visible in System Center; stable IDs prevent duplicates.
    var sources = [];
    if (H.Registry && typeof H.Registry.getFeatured === 'function') {
      var featuredSnapshot = H.Registry.getFeatured();
      if (Array.isArray(featuredSnapshot)) sources.push(featuredSnapshot);
    }
    if (H.Registry && Array.isArray(H.Registry.featured)) {
      sources.push(H.Registry.featured);
    }
    var byId = Object.create(null);
    sources.forEach(function (source) {
      source.forEach(function (app) {
        if (!app || !app.id) return;
        var id = String(app.id);
        var current = byId[id];
        // Prefer the live Registry.featured entry when the accessor contains
        // an older copy, while preserving the original insertion order.
        if (!current || source === H.Registry.featured) byId[id] = app;
      });
    });
    return Object.keys(byId).map(function (id) {
      var app = byId[id];
      return {
        id: id,
        name: String(app.n || app.name || id),
        icon: String(app.i || app.icon || '📱')
      };
    });
  }

  function getModuleInfo(app) {
    // Prefer a module registered under the app's own ID; then try documented aliases.
    var names = [app.id].concat(MODULE_CANDIDATES[app.id] || []);
    var seen = Object.create(null);
    for (var i = 0; i < names.length; i += 1) {
      var name = names[i];
      if (!name || seen[name]) continue;
      seen[name] = true;
      var candidate = H[name];
      if (!candidate || typeof candidate.open !== 'function') continue;
      var source = Function.prototype.toString.call(candidate.open);
      if (source.indexOf('haldo_gen_') !== -1) {
        return {
          kind: 'generic',
          moduleName: name,
          label: 'Generische Basis-App',
          detail: 'Eine generische Basisfunktion ist registriert; eine app-spezifische Funktionsabnahme ist nicht nachgewiesen.'
        };
      }
      return {
        kind: 'module',
        moduleName: name,
        label: 'Modul vorhanden',
        detail: 'Ein Objekt mit open()-Methode ist unter HalDo.' + name + ' registriert. Das beweist weder einen erfolgreichen Start noch vollständige Funktionen.'
      };
    }
    return {
      kind: 'unverified',
      moduleName: '',
      label: 'Modul nicht nachgewiesen',
      detail: 'Unter der App-ID und den dokumentierten Modulaliasen wurde kein open()-Modul gefunden.'
    };
  }

  function buildFunctionAudit(apps, categories) {
    var categoryById = Object.create(null);
    categories.forEach(function (category) {
      category.apps.forEach(function (entry) {
        if (!categoryById[entry.id]) categoryById[entry.id] = [];
        categoryById[entry.id].push(category.key + ' · ' + category.name);
      });
    });
    return apps.map(function (app) {
      var module = getModuleInfo(app);
      // v183 core supports dynamic stable-ID dispatch: HalDo[app.id].open().
      // A module under its own ID is therefore launchable even without a legacy hard-coded route entry.
      var dynamicIdDispatch = module.kind === 'module' && module.moduleName === app.id && typeof H.Launch === 'function';
      var systemRoutes = H.SystemV157 && typeof H.SystemV157.routes === 'function' ? H.SystemV157.routes() : [];
      var explicitRoute = EXPLICIT_LAUNCH_IDS.indexOf(app.id) !== -1 || systemRoutes.indexOf(app.id) !== -1;
      var routeAvailable = explicitRoute || dynamicIdDispatch;
      var status = routeAvailable
        ? (module.kind === 'module' ? 'route-module' : (module.kind === 'generic' ? 'route-generic' : 'route-only'))
        : (module.kind === 'module' || module.kind === 'generic' ? 'module-no-route' : 'unverified');
      return {
        id: app.id,
        name: app.name,
        icon: app.icon,
        categories: categoryById[app.id] || [],
        module: module,
        explicitRoute: explicitRoute,
        dynamicIdDispatch: dynamicIdDispatch,
        status: status
      };
    });
  }

  function renderFunctionAudit(apps, categories) {
    var all = buildFunctionAudit(apps, categories);
    var filtered = all.filter(function (entry) {
      var haystack = (entry.name + ' ' + entry.id + ' ' + entry.module.moduleName + ' ' + entry.categories.join(' ')).toLowerCase();
      var matchesQuery = !state.auditQuery || haystack.indexOf(state.auditQuery.toLowerCase()) !== -1;
      var matchesStatus = state.auditStatus === 'all' || entry.status === state.auditStatus;
      var matchesCategory = state.auditCategory === 'all' || entry.categories.some(function (category) {
        return category.indexOf(state.auditCategory + ' · ') === 0;
      });
      return matchesQuery && matchesStatus && matchesCategory;
    });
    var counts = all.reduce(function (result, entry) {
      result[entry.status] = (result[entry.status] || 0) + 1;
      return result;
    }, {});
    var statusNames = {
      'route-module': 'Route + Modul gefunden',
      'route-generic': 'Route + Basisfunktion',
      'route-only': 'Route · Modul offen',
      'module-no-route': 'Modul · Route offen',
      'unverified': 'Route und Modul offen'
    };
    var statusDetails = {
      'route-module': 'Ein expliziter oder dynamischer Launcher-Pfad und ein open()-Modul sind im geladenen Quellstand erkennbar. Browser-Funktionstest bleibt offen.',
      'route-generic': 'Ein Launcher-Zweig und eine generische Basisfunktion sind erkennbar. App-spezifische Funktionen bleiben offen.',
      'route-only': 'Ein expliziter Launcher-Zweig ist erkennbar, aber kein zugeordnetes open()-Modul wurde gefunden.',
      'module-no-route': 'Ein open()-Modul ist vorhanden, aber kein expliziter app.id-Launcher-Zweig wurde in den geprüften Quellen gefunden.',
      'unverified': 'Kein expliziter Launcher-Zweig und kein zugeordnetes open()-Modul wurden nachgewiesen.'
    };
    return '<section class="hsc-panel"><div class="hsc-section-head"><div><h3>App-Funktions- und Abhängigkeitsprüfung</h3><p>' + all.length + ' benannte Registry-Apps · statische Quellcode-Inventur</p></div></div>' +
      '<div class="hsc-project-summary">' +
      '<article><small>ROUTE + MODUL</small><strong>' + (counts['route-module'] || 0) + '</strong></article>' +
      '<article><small>ROUTE + BASIS</small><strong>' + (counts['route-generic'] || 0) + '</strong></article>' +
      '<article><small>ROUTE / MODUL OFFEN</small><strong>' + ((counts['route-only'] || 0) + (counts['module-no-route'] || 0)) + '</strong></article>' +
      '<article><small>NICHT NACHGEWIESEN</small><strong>' + (counts.unverified || 0) + '</strong></article></div>' +
      '<p class="hsc-audit-warning">Wichtig: „gefunden“ bedeutet nur, dass ein Dispatch-Zweig oder eine open()-Methode im Quellcode erkennbar ist. Es ist kein erfolgreicher Klick-, Browser-, Daten-, Mobil- oder Sicherheitstest.</p>' +
      '<div class="hsc-filters hsc-audit-filters"><input type="search" data-audit-query placeholder="App, ID oder Modul suchen…" value="' + escapeHtml(state.auditQuery) + '">' +
      '<select data-audit-category><option value="all">Alle A–Z-Kategorien</option>' +
      categories.map(function (category) { return '<option value="' + escapeHtml(category.key) + '"' + (state.auditCategory === category.key ? ' selected' : '') + '>' + escapeHtml(category.key + ' · ' + category.name) + '</option>'; }).join('') + '</select>' +
      '<select data-audit-status><option value="all">Alle Prüfstatus</option>' +
      Object.keys(statusNames).map(function (key) { return '<option value="' + key + '"' + (state.auditStatus === key ? ' selected' : '') + '>' + statusNames[key] + '</option>'; }).join('') + '</select></div>' +
      '<div class="hsc-project-result-head"><span>' + filtered.length + ' von ' + all.length + ' Apps</span><span>Launcher: ' + (typeof H.Launch === 'function' ? 'vorhanden' : 'fehlt') + ' · Fenstersystem: ' + (H.Win && typeof H.Win.open === 'function' ? 'vorhanden' : 'fehlt') + '</span></div>' +
      '<div class="hsc-audit-list">' + (filtered.length ? filtered.map(function (entry) {
        var label = statusNames[entry.status];
        var categoryText = entry.categories.length ? entry.categories.join(' · ') : 'Keine A–Z-Zuordnung';
        var moduleText = entry.module.moduleName ? 'HalDo.' + entry.module.moduleName + '.open()' : 'Kein Modulalias gefunden';
        return '<article class="hsc-audit-card"><div class="hsc-audit-title"><span>' + escapeHtml(entry.icon) + '</span><div><strong>' + escapeHtml(entry.name) + '</strong><small>' + escapeHtml(entry.id) + '</small></div><b class="hsc-audit-status hsc-audit-' + entry.status + '">' + escapeHtml(label) + '</b></div>' +
          '<p><strong>Launcher:</strong> ' + (entry.dynamicIdDispatch ? 'dynamischer ID-Dispatch über HalDo[app.id].open() verfügbar' : (entry.explicitRoute ? 'expliziter Dispatch-Zweig im Quellcode gefunden' : 'kein expliziter Dispatch-Zweig nachgewiesen')) + '</p>' +
          '<p><strong>Modul:</strong> ' + escapeHtml(moduleText) + ' · ' + escapeHtml(entry.module.label) + '</p>' +
          '<p><strong>A–Z:</strong> ' + escapeHtml(categoryText) + '</p>' +
          '<small>' + escapeHtml(statusDetails[entry.status]) + '</small>' +
          '<div class="hsc-audit-actions"><button type="button" class="hsc-action" data-launch="' + escapeHtml(entry.id) + '">App-Start anfordern</button></div></article>';
      }).join('') : '<p class="hsc-empty">Keine Apps entsprechen den aktuellen Filtern.</p>') + '</div></section>';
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
      '<button type="button" data-launch="settings">⚙️ Einstellungen Pro</button>' +
      '<button type="button" data-launch="app-registry">📦 App-Registry</button>' +
      '' +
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


  function statusTitle(status) {
    var labels = {
      'main-entry': 'Hauptseite',
      'loaded-in-shell': 'In Haupt-Shell geladen',
      'standalone-entry': 'Eigenständiger HTML-Einstieg',
      'repository-source': 'Quellcode im Repository',
      'asset-unverified': 'Asset · Verwendung prüfen',
      'documentation': 'Dokumentation',
      'quality-tooling': 'Test / Workflow',
      'repository-file': 'Datei im Repository'
    };
    return labels[status] || status || 'Unbekannt';
  }

  function sizeLabel(bytes) {
    var size = Number(bytes || 0);
    if (size >= 1024 * 1024) return (size / (1024 * 1024)).toFixed(2) + ' MB';
    if (size >= 1024) return (size / 1024).toFixed(1) + ' KB';
    return size + ' B';
  }

  function renderProject() {
    if (state.projectLoading) {
      return '<section class="hsc-panel"><h3>Projekt-Explorer</h3><p class="hsc-muted">Repository-Katalog wird geladen…</p></section>';
    }
    if (state.projectError) {
      return '<section class="hsc-panel"><h3>Projekt-Explorer</h3><p class="hsc-project-error">' + escapeHtml(state.projectError) + '</p><button type="button" class="hsc-action" data-retry-catalog>↻ Erneut laden</button></section>';
    }
    var catalog = state.projectCatalog;
    if (!catalog || !Array.isArray(catalog.entries)) {
      return '<section class="hsc-panel"><h3>Projekt-Explorer</h3><p class="hsc-muted">Noch kein Projektkatalog geladen.</p><button type="button" class="hsc-action" data-retry-catalog>Katalog laden</button></section>';
    }

    var entries = catalog.entries;
    var areas = Array.from(new Set(entries.map(function (entry) { return entry.area || 'Sonstiges'; }))).sort();
    var types = Array.from(new Set(entries.map(function (entry) { return entry.type || 'Datei'; }))).sort();
    var statuses = Array.from(new Set(entries.map(function (entry) { return entry.status || 'repository-file'; }))).sort();
    var filtered = entries.filter(function (entry) {
      var haystack = [entry.path, entry.area, entry.type, entry.status].join(' ').toLowerCase();
      return (!state.projectQuery || haystack.indexOf(state.projectQuery.toLowerCase()) !== -1) &&
        (state.projectArea === 'all' || entry.area === state.projectArea) &&
        (state.projectType === 'all' || entry.type === state.projectType) &&
        (state.projectStatus === 'all' || entry.status === state.projectStatus);
    });
    var pageSize = 40;
    var pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
    state.projectPage = Math.max(0, Math.min(state.projectPage, pageCount - 1));
    var pageEntries = filtered.slice(state.projectPage * pageSize, (state.projectPage + 1) * pageSize);
    var counts = catalog.statusCounts || {};
    var areaStats = areas.map(function (area) {
      return { name: area, count: entries.filter(function (entry) { return entry.area === area; }).length };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 7);
    var areaCards = areaStats.map(function (item) {
      return '<article class="hsc-project-area"><strong>' + escapeHtml(item.count) + '</strong><span>' + escapeHtml(item.name) + '</span></article>';
    }).join('');
    var rows = pageEntries.map(function (entry) {
      var path = String(entry.path || '');
      var sourceUrl = 'https://github.com/' + encodeURIComponent(catalog.repository || 'haldoaios-Official/HalDo').replace('%2F','/') +
        '/blob/' + encodeURIComponent(catalog.generatedFrom && catalog.generatedFrom.commit || '') + '/' +
        path.split('/').map(encodeURIComponent).join('/');
      return '<article class="hsc-project-file"><div class="hsc-project-file-main"><strong>' + escapeHtml(path) + '</strong>' +
        '<small>' + escapeHtml(entry.area || 'Sonstiges') + ' · ' + escapeHtml(entry.type || 'Datei') + ' · ' + escapeHtml(sizeLabel(entry.size)) + '</small></div>' +
        '<span class="hsc-project-status hsc-project-' + escapeHtml(entry.status || 'repository-file') + '">' + escapeHtml(statusTitle(entry.status)) + '</span>' +
        '<a href="' + sourceUrl + '" target="_blank" rel="noopener noreferrer">Datei öffnen ↗</a></article>';
    }).join('');

    return '<section class="hsc-panel"><div class="hsc-section-head"><div><h3>Projekt- und Modul-Explorer</h3>' +
      '<p>' + escapeHtml(catalog.fileCount) + ' erfasste Dateien · Snapshot ' + escapeHtml((catalog.generatedFrom && catalog.generatedFrom.commit || '').slice(0, 10)) + '</p></div>' +
      '<button type="button" data-retry-catalog>↻ Katalog aktualisieren</button></div>' +
      '<div class="hsc-project-summary">' +
      '<article><small>IM HAUPTSYSTEM GELADEN</small><strong>' + escapeHtml(counts['loaded-in-shell'] || 0) + '</strong></article>' +
      '<article><small>QUELLCODE NICHT NACHGEWIESEN GELADEN</small><strong>' + escapeHtml(counts['repository-source'] || 0) + '</strong></article>' +
      '<article><small>HTML-EINSTIEGE</small><strong>' + escapeHtml(counts['standalone-entry'] || 0) + '</strong></article>' +
      '<article><small>ASSETS</small><strong>' + escapeHtml(counts['asset-unverified'] || 0) + '</strong></article>' +
      '</div>' +
      '<div class="hsc-project-areas">' + areaCards + '</div>' +
      '<div class="hsc-filters hsc-project-filters">' +
      '<input type="search" data-project-query placeholder="Dateipfad, Modul oder Bereich suchen…" value="' + escapeHtml(state.projectQuery) + '">' +
      '<select data-project-area><option value="all">Alle Bereiche</option>' + areas.map(function (v) { return '<option value="' + escapeHtml(v) + '"' + (state.projectArea === v ? ' selected' : '') + '>' + escapeHtml(v) + '</option>'; }).join('') + '</select>' +
      '<select data-project-type><option value="all">Alle Dateitypen</option>' + types.map(function (v) { return '<option value="' + escapeHtml(v) + '"' + (state.projectType === v ? ' selected' : '') + '>' + escapeHtml(v) + '</option>'; }).join('') + '</select>' +
      '<select data-project-status><option value="all">Alle Einbindungsstatus</option>' + statuses.map(function (v) { return '<option value="' + escapeHtml(v) + '"' + (state.projectStatus === v ? ' selected' : '') + '>' + escapeHtml(statusTitle(v)) + '</option>'; }).join('') + '</select>' +
      '</div>' +
      '<div class="hsc-project-result-head"><strong>' + filtered.length + ' Treffer</strong><small>Seite ' + (state.projectPage + 1) + ' / ' + pageCount + ' · 40 Einträge pro Seite</small></div>' +
      '<div class="hsc-project-list">' + (rows || '<p class="hsc-empty">Keine Dateien für diese Filter gefunden.</p>') + '</div>' +
      '<div class="hsc-project-pager"><button type="button" data-project-page="prev"' + (state.projectPage === 0 ? ' disabled' : '') + '>← Zurück</button>' +
      '<button type="button" data-project-page="next"' + (state.projectPage >= pageCount - 1 ? ' disabled' : '') + '>Weiter →</button></div>' +
      '<p class="hsc-project-note">Der Katalog ist ein versionierter Repository-Snapshot. „In Haupt-Shell geladen“ bedeutet, dass die Datei direkt als lokales Skript in index.html eingebunden ist; es bestätigt nicht die vollständige Funktion. „Quellcode im Repository“ bedeutet, dass keine direkte Script-Einbindung in index.html nachgewiesen wurde. GLB-/Bilddateien sind Assets, keine automatisch startbaren Apps.</p>' +
      '</section>';
  }

  function loadProjectCatalog(build) {
    if (state.projectCatalog || state.projectLoading) return;
    state.projectLoading = true;
    state.projectError = '';
    window.fetch('project-catalog.json', { cache: 'no-store' }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status + ' beim Laden von project-catalog.json');
      return response.json();
    }).then(function (catalog) {
      if (!catalog || catalog.schemaVersion !== 1 || !Array.isArray(catalog.entries)) {
        throw new Error('Der Projektkatalog hat ein unbekanntes Format.');
      }
      state.projectCatalog = catalog;
    }).catch(function (error) {
      console.error('[HalDo Project Explorer]', error);
      state.projectError = 'Projektkatalog konnte nicht geladen werden: ' + (error.message || error);
    }).finally(function () {
      state.projectLoading = false;
      if (state.tab === 'project') build();
    });
  }


  function hasCompleteReleaseGates(record, manifest) {
    if (!record || record.maturity !== 'accepted') return false;
    var gates = manifest && manifest.policy && Array.isArray(manifest.policy.requiredReleaseGates)
      ? manifest.policy.requiredReleaseGates : [];
    if (!gates.length || !record.gateResults || !Array.isArray(record.openGates) || record.openGates.length !== 0) return false;
    var gatesComplete = gates.every(function (gate) {
      var result = record.gateResults[gate.id];
      return !!result && (result.status === 'passed' ||
        (result.status === 'not-applicable' && typeof result.reason === 'string' && result.reason.trim().length > 0));
    });
    var testsComplete = Array.isArray(record.testSuites) && record.testSuites.length > 0 &&
      record.testSuites.every(function (suite) {
        return Number(suite.passedChecks) > 0 &&
          Number(suite.passedChecks) === Number(suite.totalChecks) &&
          suite.lastSuccessfulCommit === (manifest.snapshot && manifest.snapshot.testedCommit) &&
          typeof suite.lastSuccessfulRunUrl === 'string' &&
          /^https:\/\/github\.com\/[^/]+\/[^/]+\/actions\/runs\/\d+$/.test(suite.lastSuccessfulRunUrl);
      });
    return gatesComplete && testsComplete;
  }

  function getAcceptanceState(app, manifest) {
    var records = manifest && Array.isArray(manifest.evidence) ? manifest.evidence : [];
    var record = records.find(function (entry) { return entry && entry.appId === app.id; }) || null;
    if (!record) return { status: 'unverified', record: null };
    if (hasCompleteReleaseGates(record, manifest)) return { status: 'accepted', record: record };
    var hasPassingTestEvidence = Array.isArray(record.testSuites) && record.testSuites.some(function (suite) {
      return Number(suite.passedChecks) > 0 && Number(suite.passedChecks) === Number(suite.totalChecks);
    });
    return { status: hasPassingTestEvidence ? 'partial' : 'unverified', record: record };
  }

  function loadAcceptanceEvidence(build) {
    if (state.acceptanceEvidence || state.acceptanceLoading) return;
    state.acceptanceLoading = true;
    state.acceptanceError = '';
    window.fetch('app-acceptance-evidence.json', { cache: 'no-store' }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status + ' beim Laden der Abnahmenachweise');
      return response.json();
    }).then(function (manifest) {
      if (!manifest || manifest.schemaVersion !== 1 ||
          !manifest.policy || !Array.isArray(manifest.policy.requiredReleaseGates) ||
          !Array.isArray(manifest.evidence)) {
        throw new Error('Die Abnahme-Evidenzdatei hat ein unbekanntes Format.');
      }
      state.acceptanceEvidence = manifest;
    }).catch(function (error) {
      console.error('[HalDo App Acceptance Gate]', error);
      state.acceptanceError = 'Abnahmeübersicht konnte nicht geladen werden: ' + (error.message || error);
    }).finally(function () {
      state.acceptanceLoading = false;
      if (state.tab === 'acceptance') build();
    });
  }

  function loadProductRoadmap(build) {
    if (state.roadmapData || state.roadmapLoading) return;
    state.roadmapLoading = true;
    state.roadmapError = '';
    window.fetch('haldo-product-roadmap.json', { cache: 'no-store' }).then(function (response) {
      if (!response.ok) throw new Error('HTTP ' + response.status + ' beim Laden der Produkt-Roadmap');
      return response.json();
    }).then(function (roadmap) {
      if (!roadmap || roadmap.schemaVersion !== 1 || !Array.isArray(roadmap.entries) ||
          !roadmap.entries.length || roadmap.entries.some(function (entry) {
            return !entry || !entry.id || !entry.title || !Array.isArray(entry.features) ||
              ['partial','base','planned'].indexOf(entry.statusBucket) === -1;
          })) {
        throw new Error('Die Produkt-Roadmap hat ein unbekanntes oder unvollständiges Format.');
      }
      state.roadmapData = roadmap;
    }).catch(function (error) {
      console.error('[HalDo Product Roadmap]', error);
      state.roadmapError = 'Produkt-Roadmap konnte nicht geladen werden: ' + (error.message || error);
    }).finally(function () {
      state.roadmapLoading = false;
      if (state.tab === 'roadmap') build();
    });
  }

  function renderAcceptance(apps, categories) {
    if (state.acceptanceLoading) {
      return '<section class="hsc-panel"><h3>Verbindliche App-Abnahme</h3><p class="hsc-muted">Nachweismatrix wird geladen…</p></section>';
    }
    if (state.acceptanceError) {
      return '<section class="hsc-panel"><h3>Verbindliche App-Abnahme</h3><p class="hsc-project-error">' + escapeHtml(state.acceptanceError) + '</p><button type="button" class="hsc-action" data-retry-acceptance>↻ Erneut laden</button></section>';
    }
    var manifest = state.acceptanceEvidence;
    if (!manifest) {
      return '<section class="hsc-panel"><h3>Verbindliche App-Abnahme</h3><p class="hsc-muted">Noch keine Nachweismatrix geladen.</p><button type="button" class="hsc-action" data-retry-acceptance>Nachweise laden</button></section>';
    }

    var assessed = apps.map(function (app) {
      var result = getAcceptanceState(app, manifest);
      var categoriesForApp = [];
      categories.forEach(function (category) {
        if (category.apps.some(function (entry) { return entry && entry.id === app.id; })) {
          categoriesForApp.push(category.key + ' · ' + category.name);
        }
      });
      return { app: app, status: result.status, record: result.record, categories: categoriesForApp, module: getModuleInfo(app) };
    });
    var counts = assessed.reduce(function (result, entry) {
      result[entry.status] = (result[entry.status] || 0) + 1;
      return result;
    }, { accepted: 0, partial: 0, unverified: 0 });
    // The visible A-Z accessor filters missing Registry records before the UI receives them.
    // Use the source-backed runtime audit snapshot for unresolved raw references.
    var categorySnapshot = manifest.snapshot && manifest.snapshot.runtimeCategorySnapshot
      ? manifest.snapshot.runtimeCategorySnapshot : {};
    var unresolvedCategoryIds = Number(categorySnapshot.unresolvedCategoryReferences) || 0;
    var unassignedRegistryIds = Number(categorySnapshot.registryAppsWithoutCategory) || 0;
    var renderedCategoryPlacements = Number(categorySnapshot.renderedPlacements) || 0;
    var renderedUniqueAppIds = Number(categorySnapshot.renderedUniqueAppIds) || 0;
    var statusNames = {
      accepted: 'Vollständig freigegeben',
      partial: 'Teilweise browsergetestet',
      unverified: 'Funktionsprüfung offen'
    };
    var filtered = assessed.filter(function (entry) {
      var haystack = (entry.app.name + ' ' + entry.app.id + ' ' + entry.categories.join(' ')).toLowerCase();
      return (!state.acceptanceQuery || haystack.indexOf(state.acceptanceQuery.toLowerCase()) !== -1) &&
        (state.acceptanceStatus === 'all' || entry.status === state.acceptanceStatus);
    });
    var rows = filtered.map(function (entry) {
      var testRows = entry.record && Array.isArray(entry.record.testSuites) ? entry.record.testSuites.map(function (suite) {
        var scope = Array.isArray(suite.verifiedScopes) ? suite.verifiedScopes : [];
        return '<div class="hsc-acceptance-test"><strong>' + escapeHtml(suite.name || suite.id) + '</strong>' +
          '<span>' + escapeHtml(suite.passedChecks) + ' / ' + escapeHtml(suite.totalChecks) + ' Prüfschritte im letzten erfolgreichen Lauf</span>' +
          '<small>' + escapeHtml(suite.testFile || '') + '</small>' +
          (scope.length ? '<small>Nachgewiesen: ' + escapeHtml(scope.join(' · ')) + '</small>' : '') +
          (suite.lastSuccessfulRunUrl ? '<a href="' + escapeHtml(suite.lastSuccessfulRunUrl) + '" target="_blank" rel="noopener noreferrer">CI-Protokoll öffnen ↗</a>' : '') +
          '</div>';
      }).join('') : '';
      var openGateCount = entry.record && Array.isArray(entry.record.openGates)
        ? entry.record.openGates.length
        : (manifest.policy.requiredReleaseGates || []).length;
      var technical = entry.module.kind === 'module' ? 'Spezialmodul im Quellstand gefunden'
        : entry.module.kind === 'generic' ? 'Generische Basisfunktion gefunden'
        : 'Kein passendes open()-Modul nachgewiesen';
      var detail = entry.record && entry.record.note
        ? entry.record.note
        : 'Für diese App liegt noch kein app-spezifischer Browser- oder Funktionsnachweis in der zentralen Evidenzliste vor.';
      return '<article class="hsc-acceptance-card" data-app-id="' + escapeHtml(entry.app.id) + '" data-acceptance-status="' + entry.status + '">' +
        '<header class="hsc-acceptance-title"><span>' + escapeHtml(entry.app.icon) + '</span><div><strong>' + escapeHtml(entry.app.name) + '</strong><small>' + escapeHtml(entry.app.id) + '</small></div>' +
        '<b class="hsc-acceptance-badge hsc-acceptance-' + entry.status + '">' + statusNames[entry.status] + '</b></header>' +
        '<p><strong>Technischer Befund:</strong> ' + escapeHtml(technical) + '. Dieser Befund allein ist keine Funktionsfreigabe.</p>' +
        '<p><strong>A–Z:</strong> ' + escapeHtml(entry.categories.length ? entry.categories.join(' · ') : 'Keine Kategorie zugeordnet') + '</p>' +
        '<p>' + escapeHtml(detail) + '</p>' +
        (testRows ? '<div class="hsc-acceptance-tests">' + testRows + '</div>' : '') +
        '<small class="hsc-acceptance-open">' + (entry.status === 'accepted' ? 'Alle verbindlichen Freigabekriterien sind nachgewiesen.' : openGateCount + ' verbindliche Freigabekriterien sind noch offen; kein Release-Status „fertig“.') + '</small>' +
        '<div class="hsc-audit-actions"><button type="button" class="hsc-action" data-launch="' + escapeHtml(entry.app.id) + '">App öffnen</button></div>' +
        '</article>';
    }).join('');

    return '<section class="hsc-panel"><div class="hsc-section-head"><div><h3>Verbindliche App-Abnahme</h3><p>' + apps.length + ' Registry-Apps · Nachweise statt bloßer Modul- oder Kachelnamen</p></div>' +
      '<strong class="hsc-health-score">' + counts.accepted + ' / ' + apps.length + ' freigegeben</strong></div>' +
      '<div class="hsc-project-summary hsc-acceptance-summary">' +
      '<article><small>VOLLSTÄNDIG FREIGEGEBEN</small><strong data-acceptance-count="accepted">' + counts.accepted + '</strong><span>Alle Pflichtkriterien bestanden</span></article>' +
      '<article><small>TEILWEISE GETESTET</small><strong data-acceptance-count="partial">' + counts.partial + '</strong><span>Begrenzte Browsernachweise</span></article>' +
      '<article><small>FUNKTIONSABNAHME OFFEN</small><strong data-acceptance-count="unverified">' + counts.unverified + '</strong><span>Kein individueller Funktionsnachweis</span></article>' +
      '<article><small>A–Z-REFERENZEN OFFEN</small><strong>' + unresolvedCategoryIds + '</strong><span>' + unassignedRegistryIds + ' Registry-Apps ohne Zuordnung · ' + renderedCategoryPlacements + ' sichtbare Platzierungen / ' + renderedUniqueAppIds + ' Apps</span></article>' +
      '</div>' +
      '<p class="hsc-audit-warning">Verbindliche Regel: Ein Eintrag, eine Kachel, eine vorhandene Datei, eine open()-Methode oder ein erfolgreicher Syntaxcheck ist keine fertige App. Der Status „Vollständig freigegeben“ wird nur berechnet, wenn jedes Pflichtkriterium mit Testnachweis bestanden oder begründet als nicht zutreffend dokumentiert ist.</p>' +
      '<div class="hsc-filters hsc-acceptance-filters"><input type="search" data-acceptance-query placeholder="App oder ID suchen…" value="' + escapeHtml(state.acceptanceQuery) + '">' +
      '<select data-acceptance-status-filter><option value="all">Alle Abnahmestatus</option>' +
      '<option value="accepted"' + (state.acceptanceStatus === 'accepted' ? ' selected' : '') + '>Vollständig freigegeben</option>' +
      '<option value="partial"' + (state.acceptanceStatus === 'partial' ? ' selected' : '') + '>Teilweise browsergetestet</option>' +
      '<option value="unverified"' + (state.acceptanceStatus === 'unverified' ? ' selected' : '') + '>Funktionsprüfung offen</option></select></div>' +
      '<div class="hsc-project-result-head"><strong>' + filtered.length + ' von ' + apps.length + ' Apps</strong><small>Snapshot ' + escapeHtml(manifest.snapshot && manifest.snapshot.testedCommit ? manifest.snapshot.testedCommit.slice(0, 10) : 'unbekannt') + '</small></div>' +
      '<div class="hsc-acceptance-list">' + (rows || '<p class="hsc-empty">Keine Apps entsprechen den aktuellen Filtern.</p>') + '</div>' +
      '<p class="hsc-project-note">Die Evidenzmatrix dokumentiert nur konkrete, im Repository vorhandene Tests. Ein grüner Testlauf gilt ausschließlich für seinen geprüften Umfang. Offene Kriterien werden nicht automatisch durch andere App- oder Systemtests geschlossen.</p>' +
      '</section>';
  }

  function roadmapStatusLabel(bucket) {
    return bucket === 'partial' ? 'Teilweise vorhanden · Ausbau offen'
      : bucket === 'base' ? 'Grundlage vorhanden · Ausbau offen'
      : 'Geplant · noch nicht implementiert';
  }

  function renderProductRoadmap() {
    if (state.roadmapLoading) {
      return '<section class="hsc-panel"><h3>Geplant &amp; gewünscht</h3><p class="hsc-muted">Die verbindliche HalDo-Produkt-Roadmap wird geladen…</p></section>';
    }
    if (state.roadmapError) {
      return '<section class="hsc-panel"><h3>Geplant &amp; gewünscht</h3><p class="hsc-project-error">' + escapeHtml(state.roadmapError) + '</p><button type="button" class="hsc-action" data-retry-roadmap>↻ Roadmap erneut laden</button></section>';
    }
    var roadmap = state.roadmapData;
    if (!roadmap || !Array.isArray(roadmap.entries)) {
      return '<section class="hsc-panel"><h3>Geplant &amp; gewünscht</h3><p class="hsc-muted">Noch kein Projektkatalog geladen.</p><button type="button" class="hsc-action" data-retry-roadmap>Roadmap laden</button></section>';
    }
    var entries = roadmap.entries;
    var counts = entries.reduce(function (result, entry) {
      result[entry.statusBucket] = (result[entry.statusBucket] || 0) + 1;
      return result;
    }, { partial: 0, base: 0, planned: 0 });
    var groups = Array.from(new Set(entries.map(function (entry) { return entry.group || 'Weitere Ideen'; }))).sort();
    var filtered = entries.filter(function (entry) {
      var features = Array.isArray(entry.features) ? entry.features.join(' ') : '';
      var appIds = Array.isArray(entry.appIds) ? entry.appIds.join(' ') : '';
      var haystack = [entry.title, entry.summary, entry.current, entry.target, entry.group,
        entry.priority, entry.implementationStatus, features, appIds].join(' ').toLowerCase();
      return (!state.roadmapQuery || haystack.indexOf(state.roadmapQuery.toLowerCase()) !== -1) &&
        (state.roadmapStatus === 'all' || entry.statusBucket === state.roadmapStatus) &&
        (state.roadmapGroup === 'all' || entry.group === state.roadmapGroup);
    });
    function sourceLink(entry) {
      var path = String(entry.sourceDocument || 'HALDO_MASTERPLAN.md');
      var allowed = [
        'HALDO_MASTERPLAN.md',
        'docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md',
        'docs/ARZTBUCH_MASTERKATALOG_A-Z.md',
        'docs/HALDO_CORE_APPS_GAP_ANALYSIS.md',
        'docs/HALDO_APP_ACCEPTANCE_GATE.md'
      ];
      if (allowed.indexOf(path) === -1) path = 'HALDO_MASTERPLAN.md';
      return 'https://github.com/haldoaios-Official/HalDo/blob/main/' + path.split('/').map(encodeURIComponent).join('/');
    }
    var apps = getApps();
    var cards = filtered.map(function (entry) {
      var imagePath = ['logo.png','cyborg.png','earth.png'].indexOf(entry.image) !== -1 ? entry.image : '';
      var image = imagePath
        ? '<img class="hsc-roadmap-image" src="' + imagePath + '" alt="" loading="lazy" onerror="this.hidden=true">'
        : '<span class="hsc-roadmap-image-fallback">' + escapeHtml(entry.icon || '✨') + '</span>';
      var features = entry.features.map(function (feature) { return '<li>' + escapeHtml(feature) + '</li>'; }).join('');
      var acceptance = Array.isArray(entry.acceptance) ? entry.acceptance : [];
      var relatedApp = Array.isArray(entry.appIds) && entry.relatedAppId &&
        entry.appIds.indexOf(entry.relatedAppId) !== -1 ? apps.find(function (app) { return app.id === entry.relatedAppId; }) : null;
      var appAction = relatedApp
        ? '<button type="button" class="hsc-roadmap-open" data-roadmap-launch="' + escapeHtml(relatedApp.id) + '">Basis-App öffnen: ' + escapeHtml(relatedApp.name) + '</button>'
        : '<span class="hsc-roadmap-not-registered">Noch keine eigene App-Registrierung</span>';
      var categoryText = Array.isArray(entry.appIds) && entry.appIds.length
        ? 'Bestehende App-ID(s): ' + entry.appIds.join(', ')
        : 'Plattform-/Funktionsidee · noch keine App-ID';
      return '<article class="hsc-roadmap-card" data-roadmap-id="' + escapeHtml(entry.id) + '" data-roadmap-status="' + escapeHtml(entry.statusBucket) + '">' +
        '<div class="hsc-roadmap-visual">' + image + '<span class="hsc-roadmap-priority">' + escapeHtml(entry.priority || 'P2') + '</span></div>' +
        '<div class="hsc-roadmap-content"><div class="hsc-roadmap-meta"><span>' + escapeHtml(entry.group || 'Weitere Ideen') + '</span><b>' + escapeHtml(roadmapStatusLabel(entry.statusBucket)) + '</b></div>' +
        '<h4>' + escapeHtml(entry.title) + '</h4><p class="hsc-roadmap-summary">' + escapeHtml(entry.summary) + '</p>' +
        '<p><strong>Ist-Stand:</strong> ' + escapeHtml(entry.current) + '</p><p><strong>Gewünschtes Ziel:</strong> ' + escapeHtml(entry.target) + '</p>' +
        '<div class="hsc-roadmap-subhead">Geplante Funktionen</div><ul class="hsc-roadmap-features">' + features + '</ul>' +
        (acceptance.length ? '<details class="hsc-roadmap-acceptance"><summary>Fertigstellungs- und Prüfkriterien (' + acceptance.length + ')</summary><ul>' + acceptance.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('') + '</ul></details>' : '') +
        '<div class="hsc-roadmap-footer"><small>' + escapeHtml(categoryText) + '</small><div class="hsc-roadmap-actions">' + appAction +
        '<a href="' + sourceLink(entry) + '" target="_blank" rel="noopener noreferrer">Anforderungsdokument öffnen ↗</a></div></div></div></article>';
    }).join('');
    var plannedNewApps = entries.filter(function (entry) { return entry.kind === 'planned-app'; }).length;
    return '<section class="hsc-roadmap-hero"><div class="hsc-roadmap-brand"><img src="logo.png" alt="HalDo" loading="lazy"><div><span>HALDO AI OS PRO MAX</span><h2>Geplant &amp; gewünscht</h2><p>Das dauerhafte Projektgedächtnis für Apps, Funktionen, Bilder, lebendige Identitäten und neue Ideen.</p></div></div>' +
      '<p class="hsc-roadmap-rule">Wichtig: Geplant bedeutet noch nicht benutzbar. Eine Funktion wird erst nach realer Implementierung und erfolgreicher App-Abnahme als fertig geführt.</p></section>' +
      '<div class="hsc-roadmap-metrics">' +
      '<article><small>PRODUKT-/FUNKTIONSPLÄNE</small><strong>' + entries.length + '</strong><span>Dokumentierte Ausbaupakete</span></article>' +
      '<article><small>TEILWEISE VORHANDEN</small><strong>' + counts.partial + '</strong><span>Weitere Kernfunktionen offen</span></article>' +
      '<article><small>GRUNDLAGE VORHANDEN</small><strong>' + counts.base + '</strong><span>Professioneller Ausbau offen</span></article>' +
      '<article><small>GEPLANT</small><strong>' + counts.planned + '</strong><span>' + plannedNewApps + ' neue App-Ideen noch nicht registriert</span></article></div>' +
      '<section class="hsc-panel"><div class="hsc-section-head"><div><h3>Alle HalDo-Wünsche und Ausbaupläne</h3><p>Suche jede App und Funktion; öffne vorhandene Basis-Apps oder das vollständige Anforderungsdokument.</p></div><button type="button" data-retry-roadmap>↻ Aktualisieren</button></div>' +
      '<div class="hsc-filters hsc-roadmap-filters"><input type="search" data-roadmap-query placeholder="App, Funktion oder Wunsch suchen…" value="' + escapeHtml(state.roadmapQuery) + '">' +
      '<select data-roadmap-status><option value="all">Alle Umsetzungsstände</option><option value="partial"' + (state.roadmapStatus === 'partial' ? ' selected' : '') + '>Teilweise vorhanden</option><option value="base"' + (state.roadmapStatus === 'base' ? ' selected' : '') + '>Grundlage vorhanden</option><option value="planned"' + (state.roadmapStatus === 'planned' ? ' selected' : '') + '>Geplant</option></select>' +
      '<select data-roadmap-group><option value="all">Alle Bereiche</option>' + groups.map(function (group) { return '<option value="' + escapeHtml(group) + '"' + (state.roadmapGroup === group ? ' selected' : '') + '>' + escapeHtml(group) + '</option>'; }).join('') + '</select></div>' +
      '<div class="hsc-project-result-head"><strong>' + filtered.length + ' von ' + entries.length + ' Einträgen</strong><small>Roadmap-Stand ' + escapeHtml(roadmap.updatedAt || 'ohne Datum') + '</small></div>' +
      '<div class="hsc-roadmap-list">' + (cards || '<p class="hsc-empty">Keine Wünsche passen zu dieser Suche oder diesem Filter.</p>') + '</div>' +
      '<p class="hsc-project-note">Die Roadmap wird aus haldo-product-roadmap.json geladen und gemeinsam mit HALDO_MASTERPLAN.md und docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md versioniert. Neue App-Ideen werden nicht als Registry-App oder fertige Kachel ausgegeben, bevor ein echtes Modul existiert.</p>' +
      '</section>';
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
        : state.tab === 'project' ? renderProject()
        : state.tab === 'roadmap' ? renderProductRoadmap()
        : state.tab === 'audit' ? renderFunctionAudit(apps, categories)
        : state.tab === 'acceptance' ? renderAcceptance(apps, categories)
        : renderOverview(apps, categories);

      root.innerHTML = '<style>' +
        '.hsc{color:#eaf3ff;font:13px/1.5 system-ui,sans-serif}.hsc *{box-sizing:border-box}' +
        '.hsc .hsc-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 2px 12px}.hsc .hsc-brand{font-weight:800;letter-spacing:.5px;color:#ffe0a0}.hsc .hsc-head small{display:block;color:#9fb0c6;font-size:10px}' +
        '.hsc .hsc-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 12px}.hsc button,.hsc input,.hsc select{font:inherit}.hsc button{cursor:pointer}.hsc .hsc-tabs button,.hsc .hsc-hero-actions button,.hsc .hsc-section-head button{border:1px solid rgba(126,185,230,.24);background:rgba(60,125,175,.12);color:#eaf3ff;border-radius:10px;padding:9px 12px;white-space:nowrap}.hsc .hsc-tabs button[aria-current=page]{border-color:#f5d28a;color:#ffe0a0;background:rgba(245,210,138,.12)}' +
        '.hsc .hsc-hero{padding:18px;border:1px solid rgba(245,210,138,.28);border-radius:16px;background:radial-gradient(circle at 85% 0,rgba(244,190,103,.18),transparent 42%),linear-gradient(135deg,#0b2035,#14102b)}.hsc .hsc-kicker{font-size:9px;letter-spacing:1.6px;color:#f5d28a}.hsc .hsc-hero h2{margin:5px 0;color:#ffe0a0;font-size:21px}.hsc .hsc-hero p{margin:0;color:#b9c9dc;font-size:12px}.hsc .hsc-hero-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}' +
        '.hsc .hsc-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:12px 0}.hsc .hsc-metrics article,.hsc .hsc-panel{border:1px solid rgba(150,185,220,.16);background:rgba(255,255,255,.035);border-radius:13px;padding:12px}.hsc .hsc-metrics small{display:block;color:#91a5bd;font-size:9px;font-weight:700;letter-spacing:.45px}.hsc .hsc-metrics strong{display:block;color:#ffe0a0;font-size:24px;margin:4px 0}.hsc .hsc-metrics span{display:block;color:#aabbd0;font-size:10px}.hsc .hsc-panel{margin-top:11px}.hsc .hsc-section-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}.hsc .hsc-section-head h3{margin:0;color:#f5d28a;font-size:14px}.hsc .hsc-section-head p{margin:2px 0 0;color:#9eb0c7;font-size:10px}.hsc .hsc-category-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.hsc .hsc-category{display:grid;grid-template-columns:30px 1fr auto;align-items:center;gap:5px;text-align:left;border:1px solid rgba(126,185,230,.15);border-radius:10px;padding:9px;background:rgba(10,26,44,.68);color:#eaf3ff}.hsc .hsc-category-icon{font-size:21px}.hsc .hsc-category-title{font-size:10px;font-weight:700}.hsc .hsc-category strong{font-size:10px;color:#f5d28a}.hsc .hsc-progress{grid-column:2/4;height:4px;border-radius:4px;background:rgba(255,255,255,.1);overflow:hidden}.hsc .hsc-progress i{display:block;height:100%;background:linear-gradient(90deg,#4bc6d8,#f5d28a)}.hsc .hsc-quick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.hsc .hsc-quick button,.hsc .hsc-chip-list button{border:1px solid rgba(126,185,230,.2);background:rgba(42,94,140,.13);color:#eaf3ff;border-radius:9px;padding:10px;text-align:left}' +
        '.hsc .hsc-filters{display:grid;grid-template-columns:1.4fr 1fr 1fr;gap:7px;margin-bottom:10px}.hsc .hsc-filters input,.hsc .hsc-filters select{min-width:0;width:100%;padding:10px;border:1px solid rgba(126,185,230,.25);border-radius:9px;background:#0b1b2d;color:#eaf3ff}.hsc .hsc-app-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.hsc .hsc-app{display:flex;align-items:center;gap:8px;min-width:0;padding:9px;border:1px solid rgba(126,185,230,.16);border-radius:10px;background:rgba(10,26,44,.72);color:#eaf3ff;text-align:left}.hsc .hsc-app-icon{font-size:21px}.hsc .hsc-app-main{display:block;min-width:0;flex:1}.hsc .hsc-app-main strong,.hsc .hsc-app-main small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hsc .hsc-app-main strong{font-size:11px}.hsc .hsc-app-main small{font-size:9px;color:#91a5bd}.hsc .hsc-status{font-size:8px;padding:3px 5px;border-radius:6px;white-space:nowrap}.hsc .hsc-module{background:rgba(64,185,140,.13);color:#8de5bd}.hsc .hsc-generic{background:rgba(245,190,85,.12);color:#f4d18c}.hsc .hsc-unverified{background:rgba(245,125,125,.12);color:#ffb1b1}' +
        '.hsc .hsc-category-list{display:grid;gap:8px}.hsc .hsc-category-detail{padding:11px;border:1px solid rgba(126,185,230,.16);border-radius:11px;background:rgba(10,26,44,.6)}.hsc .hsc-category-detail header{display:flex;align-items:center;gap:10px;margin-bottom:8px}.hsc .hsc-category-detail header>span{font-size:23px}.hsc .hsc-category-detail header strong,.hsc .hsc-category-detail header small{display:block}.hsc .hsc-category-detail header small,.hsc .hsc-muted{font-size:10px;color:#91a5bd}.hsc .hsc-chip-list{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.hsc .hsc-chip-list button{font-size:10px;padding:6px 8px}.hsc .hsc-check-list{display:grid;gap:6px}.hsc .hsc-check-list article{display:flex;align-items:center;gap:9px;padding:10px;border-radius:9px;background:rgba(8,24,40,.75)}.hsc .hsc-check-list article>div{flex:1}.hsc .hsc-check-list strong,.hsc .hsc-check-list small{display:block}.hsc .hsc-check-list small{color:#91a5bd;font-size:10px}.hsc .hsc-check-list b{font-size:9px}.hsc .hsc-check-ok,.hsc .hsc-check-warn{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;font-weight:900}.hsc .hsc-check-ok{background:rgba(64,185,140,.14);color:#8de5bd}.hsc .hsc-check-warn{background:rgba(245,190,85,.14);color:#f4d18c}.hsc .hsc-health-score{color:#ffe0a0}.hsc .hsc-empty{padding:22px;text-align:center;color:#91a5bd}' +
        '.hsc .hsc-audit-warning{margin:8px 0 12px;padding:10px;border-left:3px solid #e5b968;background:rgba(229,185,104,.09);color:#e8d7b8;font-size:10px;line-height:1.55}.hsc .hsc-audit-list{display:grid;gap:7px}.hsc .hsc-audit-card{border:1px solid rgba(126,185,230,.16);border-radius:11px;padding:10px;background:rgba(10,26,44,.68)}.hsc .hsc-audit-title{display:flex;align-items:center;gap:8px}.hsc .hsc-audit-title>span{font-size:22px}.hsc .hsc-audit-title>div{flex:1;min-width:0}.hsc .hsc-audit-title strong,.hsc .hsc-audit-title small{display:block;overflow-wrap:anywhere}.hsc .hsc-audit-title strong{font-size:11px}.hsc .hsc-audit-title small{color:#91a5bd;font-size:9px}.hsc .hsc-audit-status{font-size:8px;padding:4px 6px;border-radius:6px;max-width:170px}.hsc .hsc-audit-route-module{color:#8de5bd;background:rgba(64,185,140,.13)}.hsc .hsc-audit-route-generic,.hsc .hsc-audit-module-no-route{color:#f4d18c;background:rgba(245,190,85,.12)}.hsc .hsc-audit-route-only,.hsc .hsc-audit-unverified{color:#ffb1b1;background:rgba(245,125,125,.12)}.hsc .hsc-audit-card p{margin:7px 0;color:#b9c9dc;font-size:10px;overflow-wrap:anywhere}.hsc .hsc-audit-card p strong{color:#f5d28a}.hsc .hsc-audit-card>small{display:block;color:#91a5bd;font-size:9px;line-height:1.5}.hsc .hsc-audit-actions{margin-top:8px}.hsc .hsc-audit-filters{grid-template-columns:1.6fr 1fr 1fr}.hsc .hsc-project-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:10px 0}.hsc .hsc-project-summary article,.hsc .hsc-project-area{padding:10px;border:1px solid rgba(126,185,230,.16);border-radius:9px;background:rgba(10,26,44,.68)}.hsc .hsc-project-summary small{display:block;color:#91a5bd;font-size:8px}.hsc .hsc-project-summary strong{display:block;color:#ffe0a0;font-size:20px}.hsc .hsc-project-areas{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:10px 0}.hsc .hsc-project-area strong,.hsc .hsc-project-area span{display:block}.hsc .hsc-project-area strong{color:#f5d28a;font-size:16px}.hsc .hsc-project-area span{font-size:9px;color:#aabbd0}.hsc .hsc-project-filters{grid-template-columns:1.6fr repeat(3,1fr)}.hsc .hsc-project-result-head,.hsc .hsc-project-pager{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:10px 0;color:#9eb0c7;font-size:10px}.hsc .hsc-project-list{display:grid;gap:5px}.hsc .hsc-project-file{display:flex;align-items:center;gap:9px;padding:8px;border:1px solid rgba(126,185,230,.14);border-radius:8px;background:rgba(10,26,44,.55)}.hsc .hsc-project-file-main{min-width:0;flex:1}.hsc .hsc-project-file-main strong,.hsc .hsc-project-file-main small{display:block;overflow-wrap:anywhere}.hsc .hsc-project-file-main strong{font-size:10px;color:#eaf3ff}.hsc .hsc-project-file-main small{font-size:9px;color:#91a5bd}.hsc .hsc-project-file a{font-size:9px;color:#f5d28a;text-decoration:none;white-space:nowrap}.hsc .hsc-project-status{font-size:8px;padding:4px 6px;border-radius:6px;background:rgba(245,190,85,.12);color:#f4d18c;max-width:145px}.hsc .hsc-project-loaded-in-shell{background:rgba(64,185,140,.13);color:#8de5bd}.hsc .hsc-project-asset-unverified{background:rgba(140,160,185,.12);color:#bac9d8}.hsc .hsc-project-documentation,.hsc .hsc-project-quality-tooling{background:rgba(100,145,220,.13);color:#b6d2ff}.hsc .hsc-project-note,.hsc .hsc-muted{font-size:10px;color:#91a5bd;line-height:1.5;margin-top:12px}.hsc .hsc-project-error{color:#ffb1b1;font-size:11px}.hsc .hsc-action,.hsc .hsc-project-pager button{border:1px solid rgba(126,185,230,.24);background:rgba(60,125,175,.12);color:#eaf3ff;border-radius:8px;padding:8px 10px}.hsc .hsc-action:disabled,.hsc .hsc-project-pager button:disabled{opacity:.35;cursor:not-allowed}' +
        '.hsc .hsc-acceptance-list{display:grid;gap:8px}.hsc .hsc-acceptance-card{padding:11px;border:1px solid rgba(126,185,230,.16);border-radius:11px;background:rgba(10,26,44,.68)}.hsc .hsc-acceptance-title{display:flex;align-items:center;gap:8px}.hsc .hsc-acceptance-title>span{font-size:22px}.hsc .hsc-acceptance-title>div{flex:1;min-width:0}.hsc .hsc-acceptance-title strong,.hsc .hsc-acceptance-title small{display:block;overflow-wrap:anywhere}.hsc .hsc-acceptance-title strong{font-size:11px}.hsc .hsc-acceptance-title small{color:#91a5bd;font-size:9px}.hsc .hsc-acceptance-badge{font-size:8px;padding:4px 6px;border-radius:6px;max-width:180px}.hsc .hsc-acceptance-accepted{background:rgba(64,185,140,.13);color:#8de5bd}.hsc .hsc-acceptance-partial{background:rgba(245,190,85,.12);color:#f4d18c}.hsc .hsc-acceptance-unverified{background:rgba(245,125,125,.12);color:#ffb1b1}.hsc .hsc-acceptance-card p{margin:7px 0;color:#b9c9dc;font-size:10px;overflow-wrap:anywhere}.hsc .hsc-acceptance-card p strong{color:#f5d28a}.hsc .hsc-acceptance-tests{display:grid;gap:6px;margin:9px 0}.hsc .hsc-acceptance-test{display:grid;gap:3px;padding:8px;border-radius:8px;background:rgba(255,255,255,.035)}.hsc .hsc-acceptance-test strong{font-size:10px;color:#ffe0a0}.hsc .hsc-acceptance-test span,.hsc .hsc-acceptance-test small{font-size:9px;color:#aabbd0;overflow-wrap:anywhere}.hsc .hsc-acceptance-test a{font-size:9px;color:#f5d28a;text-decoration:none}.hsc .hsc-acceptance-open{display:block;margin-top:8px;color:#f4d18c;font-size:9px}.hsc .hsc-acceptance-filters{grid-template-columns:1.6fr 1fr}' +
        '.hsc .hsc-roadmap-hero{margin:0 0 12px;padding:15px;border:1px solid rgba(245,210,138,.25);border-radius:15px;background:linear-gradient(125deg,#0b2035,#14102b)}.hsc .hsc-roadmap-brand{display:flex;align-items:center;gap:14px}.hsc .hsc-roadmap-brand img{width:74px;height:74px;object-fit:contain;border-radius:13px;background:rgba(255,255,255,.04)}.hsc .hsc-roadmap-brand span{font-size:9px;letter-spacing:1.4px;color:#f5d28a}.hsc .hsc-roadmap-brand h2{margin:3px 0;color:#ffe0a0;font-size:20px}.hsc .hsc-roadmap-brand p{margin:0;color:#b9c9dc;font-size:11px}.hsc .hsc-roadmap-rule{margin:12px 0 0;padding:9px;border-left:3px solid #e5b968;background:rgba(229,185,104,.08);color:#e8d7b8;font-size:10px}.hsc .hsc-roadmap-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:10px 0}.hsc .hsc-roadmap-metrics article{padding:10px;border:1px solid rgba(150,185,220,.16);border-radius:10px;background:rgba(255,255,255,.035)}.hsc .hsc-roadmap-metrics small,.hsc .hsc-roadmap-metrics span{display:block;color:#91a5bd;font-size:8px}.hsc .hsc-roadmap-metrics strong{display:block;margin:4px 0;color:#ffe0a0;font-size:22px}.hsc .hsc-roadmap-filters{grid-template-columns:1.6fr 1fr 1fr}.hsc .hsc-roadmap-list{display:grid;gap:9px}.hsc .hsc-roadmap-card{display:grid;grid-template-columns:112px minmax(0,1fr);gap:12px;padding:11px;border:1px solid rgba(126,185,230,.16);border-radius:12px;background:rgba(10,26,44,.68)}.hsc .hsc-roadmap-visual{position:relative;display:grid;place-items:center;min-height:110px;border-radius:9px;background:radial-gradient(circle at 50% 35%,rgba(55,155,185,.22),rgba(8,20,37,.9))}.hsc .hsc-roadmap-image{width:100%;height:100%;max-height:150px;object-fit:contain;border-radius:8px}.hsc .hsc-roadmap-image-fallback{font-size:42px}.hsc .hsc-roadmap-priority{position:absolute;top:6px;left:6px;padding:3px 6px;border-radius:6px;background:rgba(0,0,0,.62);color:#ffe0a0;font-size:8px}.hsc .hsc-roadmap-content{min-width:0}.hsc .hsc-roadmap-meta{display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap}.hsc .hsc-roadmap-meta span{color:#91a5bd;font-size:9px}.hsc .hsc-roadmap-meta b{padding:3px 6px;border-radius:6px;background:rgba(245,190,85,.12);color:#f4d18c;font-size:8px}.hsc .hsc-roadmap-card h4{margin:5px 0;color:#ffe0a0;font-size:14px}.hsc .hsc-roadmap-card p{margin:6px 0;color:#b9c9dc;font-size:10px;line-height:1.5}.hsc .hsc-roadmap-card p strong,.hsc .hsc-roadmap-subhead{color:#f5d28a}.hsc .hsc-roadmap-subhead{margin-top:8px;font-size:10px;font-weight:800}.hsc .hsc-roadmap-features,.hsc .hsc-roadmap-acceptance ul{margin:5px 0 8px;padding-left:17px;color:#d0dceb;font-size:10px}.hsc .hsc-roadmap-features li,.hsc .hsc-roadmap-acceptance li{margin:3px 0}.hsc .hsc-roadmap-acceptance{margin:8px 0}.hsc .hsc-roadmap-acceptance summary{cursor:pointer;color:#f5d28a;font-size:10px}.hsc .hsc-roadmap-footer{display:flex;justify-content:space-between;align-items:flex-end;gap:9px;flex-wrap:wrap;margin-top:8px;padding-top:8px;border-top:1px solid rgba(126,185,230,.13)}.hsc .hsc-roadmap-footer>small{color:#91a5bd;font-size:9px}.hsc .hsc-roadmap-actions{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.hsc .hsc-roadmap-actions a,.hsc .hsc-roadmap-open{font-size:9px;color:#ffe0a0;text-decoration:none}.hsc .hsc-roadmap-open{border:1px solid rgba(245,210,138,.28);background:rgba(245,210,138,.1);border-radius:8px;padding:6px 8px}.hsc .hsc-roadmap-not-registered{font-size:9px;color:#f4d18c}' +
        '@media(max-width:620px){.hsc .hsc-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.hsc .hsc-filters{grid-template-columns:1fr}.hsc .hsc-app-list{grid-template-columns:1fr}.hsc .hsc-category-grid{grid-template-columns:1fr}.hsc .hsc-quick{grid-template-columns:1fr}.hsc .hsc-project-summary,.hsc .hsc-project-areas{grid-template-columns:repeat(2,minmax(0,1fr))}.hsc .hsc-project-filters{grid-template-columns:1fr}.hsc .hsc-project-file{flex-wrap:wrap}.hsc .hsc-project-status{max-width:none}.hsc .hsc-roadmap-card{grid-template-columns:1fr}.hsc .hsc-roadmap-visual{min-height:90px}.hsc .hsc-roadmap-image{max-height:110px}.hsc .hsc-roadmap-filters{grid-template-columns:1fr}.hsc .hsc-roadmap-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}}' +
        '@media(prefers-reduced-motion:reduce){.hsc *{scroll-behavior:auto!important;animation:none!important;transition:none!important}}' +
        '</style><div class="hsc"><header class="hsc-head"><div><div class="hsc-brand">🦚 HALDO COMMAND</div><small>System Center Pro · Live-Daten aus dem laufenden System</small></div><button type="button" data-refresh>↻ Aktualisieren</button></header>' +
        '<nav class="hsc-tabs" aria-label="System Center Bereiche">' +
        [['overview','Übersicht'],['apps','Apps'],['categories','A–Z'],['roadmap','Geplant & gewünscht'],['audit','Funktion & Abhängigkeiten'],['acceptance','Qualitätsfreigabe'],['health','Systemprüfung']].map(function (item) {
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
      var auditQuery = root.querySelector('[data-audit-query]');
      if (auditQuery) auditQuery.addEventListener('input', function () {
        state.auditQuery = auditQuery.value;
        var cursor = auditQuery.selectionStart;
        build();
        var next = root.querySelector('[data-audit-query]');
        if (next) { next.focus(); next.setSelectionRange(cursor, cursor); }
      });
      var auditStatus = root.querySelector('[data-audit-status]');
      if (auditStatus) auditStatus.addEventListener('change', function () { state.auditStatus = auditStatus.value; build(); });
      var auditCategory = root.querySelector('[data-audit-category]');
      if (auditCategory) auditCategory.addEventListener('change', function () { state.auditCategory = auditCategory.value; build(); });
      var acceptanceQuery = root.querySelector('[data-acceptance-query]');
      if (acceptanceQuery) acceptanceQuery.addEventListener('input', function () {
        state.acceptanceQuery = acceptanceQuery.value;
        var cursor = acceptanceQuery.selectionStart;
        build();
        var next = root.querySelector('[data-acceptance-query]');
        if (next) { next.focus(); next.setSelectionRange(cursor, cursor); }
      });
      var acceptanceStatus = root.querySelector('[data-acceptance-status-filter]');
      if (acceptanceStatus) acceptanceStatus.addEventListener('change', function () {
        state.acceptanceStatus = acceptanceStatus.value;
        build();
      });
      root.querySelectorAll('[data-retry-acceptance]').forEach(function (button) {
        button.addEventListener('click', function () {
          state.acceptanceEvidence = null;
          state.acceptanceError = '';
          state.acceptanceLoading = false;
          loadAcceptanceEvidence(build);
        });
      });
      var roadmapQuery = root.querySelector('[data-roadmap-query]');
      if (roadmapQuery) roadmapQuery.addEventListener('input', function () {
        state.roadmapQuery = roadmapQuery.value;
        var cursor = roadmapQuery.selectionStart;
        build();
        var next = root.querySelector('[data-roadmap-query]');
        if (next) { next.focus(); next.setSelectionRange(cursor, cursor); }
      });
      var roadmapStatus = root.querySelector('[data-roadmap-status]');
      if (roadmapStatus) roadmapStatus.addEventListener('change', function () { state.roadmapStatus = roadmapStatus.value; build(); });
      var roadmapGroup = root.querySelector('[data-roadmap-group]');
      if (roadmapGroup) roadmapGroup.addEventListener('change', function () { state.roadmapGroup = roadmapGroup.value; build(); });
      root.querySelectorAll('[data-roadmap-launch]').forEach(function (button) {
        button.addEventListener('click', function () {
          var app = getApps().find(function (entry) { return entry.id === button.dataset.roadmapLaunch; });
          if (app && typeof H.Launch === 'function') H.Launch(app);
        });
      });
      root.querySelectorAll('[data-retry-roadmap]').forEach(function (button) {
        button.addEventListener('click', function () {
          state.roadmapData = null;
          state.roadmapError = '';
          state.roadmapLoading = false;
          loadProductRoadmap(build);
        });
      });
      var refresh = root.querySelector('[data-refresh]');
      if (refresh) refresh.addEventListener('click', function () {
        if (state.tab === 'acceptance') {
          state.acceptanceEvidence = null;
          state.acceptanceError = '';
          state.acceptanceLoading = false;
          loadAcceptanceEvidence(build);
        } else if (state.tab === 'roadmap') {
          state.roadmapData = null;
          state.roadmapError = '';
          state.roadmapLoading = false;
          loadProductRoadmap(build);
        } else {
          build();
        }
      });
      var projectQuery = root.querySelector('[data-project-query]');
      if (projectQuery) projectQuery.addEventListener('input', function () {
        state.projectQuery = projectQuery.value;
        state.projectPage = 0;
        var cursor = projectQuery.selectionStart;
        build();
        var next = root.querySelector('[data-project-query]');
        if (next) { next.focus(); next.setSelectionRange(cursor, cursor); }
      });
      var projectArea = root.querySelector('[data-project-area]');
      if (projectArea) projectArea.addEventListener('change', function () { state.projectArea = projectArea.value; state.projectPage = 0; build(); });
      var projectType = root.querySelector('[data-project-type]');
      if (projectType) projectType.addEventListener('change', function () { state.projectType = projectType.value; state.projectPage = 0; build(); });
      var projectStatus = root.querySelector('[data-project-status]');
      if (projectStatus) projectStatus.addEventListener('change', function () { state.projectStatus = projectStatus.value; state.projectPage = 0; build(); });
      root.querySelectorAll('[data-project-page]').forEach(function (button) {
        button.addEventListener('click', function () {
          state.projectPage += button.dataset.projectPage === 'next' ? 1 : -1;
          build();
        });
      });
      root.querySelectorAll('[data-retry-catalog]').forEach(function (button) {
        button.addEventListener('click', function () {
          state.projectCatalog = null;
          state.projectError = '';
          state.projectLoading = false;
          loadProjectCatalog(build);
        });
      });
      if (state.tab === 'project' && !state.projectCatalog && !state.projectLoading && !state.projectError) {
        loadProjectCatalog(build);
      }
      if (state.tab === 'acceptance' && !state.acceptanceEvidence && !state.acceptanceLoading && !state.acceptanceError) {
        loadAcceptanceEvidence(build);
      }
      if (state.tab === 'roadmap' && !state.roadmapData && !state.roadmapLoading && !state.roadmapError) {
        loadProductRoadmap(build);
      }
    }
    build();
  }

  var app = {
    version: '1.2.0',
    open: function (initialTab) {
      if (initialTab) state.tab = initialTab;
      var rootId = 'haldo-system-center-' + Date.now().toString(36);
      H.Win.open('🖥️ HalDo System Center Pro', '<div id="' + rootId + '" style="min-height:320px"></div>', { w: 980, h: 780 });
      window.setTimeout(function () {
        mount(document.getElementById(rootId));
      }, 90);
    }
  };

  H.SystemCenter = app;
  H['system-center'] = app; // expose the same handler to the v183 AppStore readiness check
  if (H.Registry && Array.isArray(H.Registry.featured) &&
      !H.Registry.featured.some(function (entry) { return entry.id === 'system-center'; })) {
    H.Registry.featured.push({
      id: 'system-center',
      n: 'HalDo System Center Pro',
      i: '🖥️',
      category: 'S',
      desc: 'Live-Appübersicht, A–Z-Fortschritt, Funktions- und Systemprüfung'
    });
  }
  if (H.Registry && typeof H.Registry.registerCategoryApp === 'function') {
    H.Registry.registerCategoryApp('S', 'system-center');
  }

  // The main branch exposes category mappings through H.Master rather than registerCategoryApp.
  // Add this tool to S without altering the planned 375 capacity or duplicating existing entries.
  if (H.Master && typeof H.Master.getCategoryApps === 'function') {
    var previousCategoryApps = H.Master.getCategoryApps;
    H.Master.getCategoryApps = function (key) {
      var entries = previousCategoryApps.apply(this, arguments) || [];
      if (key !== 'S' || entries.some(function (entry) { return entry && entry.id === 'system-center'; })) return entries;
      return entries.concat([{ id: 'system-center', name: 'HalDo System Center Pro', icon: '🖥️' }]);
    };
  }

  var previousLaunch = H.Launch;
  if (typeof previousLaunch === 'function') {
    H.Launch = function (entry) {
      if (entry && entry.id === 'system-center') return H.SystemCenter.open();
      if (entry && entry.id === 'project-explorer') return H.SystemCenter.open('project');
      return previousLaunch.apply(this, arguments);
    };
  }

  console.info('[HalDo System Center] Live registry command hub registered.');
})(window, document);
