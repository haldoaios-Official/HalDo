/* HalDo shared App Dependency Monitor.
 * Read-only diagnostics subtool for the canonical Developer Workbench.
 * Does not register an AppStore tile, modify H.Master/H.Registry/H.Launch,
 * execute app code, or send requests to third-party script origins.
 */
(function (window, document) {
  'use strict';

  var H = window.HalDo = window.HalDo || {};
  if (H.AppDependencyMonitor) return;

  var VERSION = '1.0.0';
  var MAX_CONCURRENT_HEAD_REQUESTS = 6;
  var REQUEST_TIMEOUT_MS = 5000;
  var instanceSequence = 0;

  function text(value) {
    return String(value == null ? '' : value);
  }

  function currentOrigin() {
    try {
      if (window.location && window.location.origin) return window.location.origin;
      return new URL(window.location.href).origin;
    } catch (_) {
      return '';
    }
  }

  function resourceLabel(raw) {
    try {
      var parsed = new URL(text(raw), document.baseURI || window.location.href);
      return parsed.origin === currentOrigin() ? parsed.pathname : parsed.origin + parsed.pathname;
    } catch (_) {
      return text(raw).split(/[?#]/, 1)[0];
    }
  }

  function collectScriptReferences() {
    var nodes = document && typeof document.getElementsByTagName === 'function'
      ? document.getElementsByTagName('script') : [];
    var origin = currentOrigin();
    var references = [];

    Array.prototype.forEach.call(nodes || [], function (node) {
      var raw = node && (node.getAttribute && node.getAttribute('src') || node.src);
      if (!raw) return;

      try {
        var parsed = new URL(raw, document.baseURI || window.location.href);
        var supported = parsed.protocol === 'http:' || parsed.protocol === 'https:';
        var local = supported && !!origin && parsed.origin === origin;
        var label = supported
          ? (local ? parsed.pathname : parsed.origin + parsed.pathname)
          : '[' + parsed.protocol.replace(':', '') + ' resource]';
        references.push({
          src: label,
          url: local ? new URL(parsed.pathname, origin).href : null,
          external: !local,
          status: local ? 'unknown' : 'external'
        });
      } catch (_) {
        references.push({
          src: resourceLabel(raw),
          url: null,
          external: true,
          status: 'unknown'
        });
      }
    });

    return references;
  }

  function launchable(module) {
    return typeof module === 'function' ||
      !!(module && (typeof module.open === 'function' ||
                    typeof module.render === 'function' ||
                    typeof module.mount === 'function'));
  }

  function analyze(input) {
    input = input || {};
    var scripts = Array.isArray(input.scripts) ? input.scripts : [];
    var apps = Array.isArray(input.apps) ? input.apps : [];
    var routes = Array.isArray(input.routes) ? input.routes : [];
    var modules = input.modules || {};
    var origin = currentOrigin();
    var seenScripts = Object.create(null);
    var seenApps = Object.create(null);
    var moduleUsers = Object.create(null);
    var localScripts = [];
    var externalScripts = [];
    var duplicateScripts = [];
    var appDependencies = [];
    var duplicateApps = [];
    var routeIssues = [];

    scripts.forEach(function (item, index) {
      item = item || {};
      var src = resourceLabel(item.src || item.url || '');
      if (!src) return;
      var record = {
        src: src,
        index: index + 1,
        status: text(item.status || 'unknown')
      };
      if (item.external) {
        externalScripts.push(record);
        return;
      }
      localScripts.push(record);
      if (seenScripts[src] !== undefined) {
        duplicateScripts.push({
          src: src,
          firstIndex: seenScripts[src],
          duplicateIndex: index + 1
        });
      } else {
        seenScripts[src] = index + 1;
      }
    });

    var routeSet = Object.create(null);
    routes.forEach(function (id) { routeSet[text(id)] = true; });

    apps.forEach(function (app) {
      if (!app || !app.id) return;
      var id = text(app.id).trim();
      if (!id) return;
      var name = text(app.name || app.n || id);
      if (seenApps[id] !== undefined) {
        duplicateApps.push({ id: id, firstName: seenApps[id], duplicateName: name });
      } else {
        seenApps[id] = name;
      }

      var moduleName = '';
      try {
        moduleName = typeof input.moduleFor === 'function'
          ? text(input.moduleFor(id) || '') : '';
      } catch (_) {
        moduleName = '';
      }

      var target = moduleName ? modules[moduleName] : null;
      var directTarget = modules[id];
      var status = 'no-dispatcher-route';
      var resolvedModule = '';

      if (moduleName && launchable(target)) {
        status = 'resolved';
        resolvedModule = moduleName;
      } else if (launchable(directTarget)) {
        status = 'resolved';
        resolvedModule = id;
      } else if (moduleName) {
        status = 'missing-target';
      } else if (routeSet[id]) {
        status = 'route-without-module';
      }

      var record = {
        id: id,
        name: name,
        module: resolvedModule || moduleName,
        status: status
      };
      appDependencies.push(record);

      if (status === 'resolved') {
        if (!moduleUsers[resolvedModule]) moduleUsers[resolvedModule] = [];
        moduleUsers[resolvedModule].push(id);
      } else {
        routeIssues.push(record);
      }
    });

    var sharedModules = Object.keys(moduleUsers).filter(function (name) {
      return moduleUsers[name].length > 1;
    }).map(function (name) {
      return { module: name, appIds: moduleUsers[name].slice() };
    });

    var loaded = localScripts.filter(function (item) { return item.status === 'loaded'; }).length;
    var missing = localScripts.filter(function (item) { return item.status === 'missing'; }).length;
    var unknown = localScripts.length - loaded - missing;
    var resolvedApps = appDependencies.filter(function (item) { return item.status === 'resolved'; }).length;

    return {
      version: VERSION,
      generatedAt: input.generatedAt || new Date().toISOString(),
      scope: 'Read-only runtime inventory. Same-origin HEAD checks only; external resources are never requested. No app code is executed.',
      summary: {
        scriptReferences: scripts.length,
        localScripts: localScripts.length,
        externalScripts: externalScripts.length,
        loadedLocalScripts: loaded,
        missingLocalScripts: missing,
        unknownLocalScripts: unknown,
        duplicateLocalScripts: duplicateScripts.length,
        registryApps: appDependencies.length,
        duplicateAppIds: duplicateApps.length,
        resolvedAppTargets: resolvedApps,
        appsWithoutResolvedTarget: appDependencies.length - resolvedApps,
        sharedModules: sharedModules.length
      },
      localScripts: localScripts,
      externalScripts: externalScripts,
      duplicateScripts: duplicateScripts,
      appDependencies: appDependencies,
      duplicateApps: duplicateApps,
      routeIssues: routeIssues,
      sharedModules: sharedModules
    };
  }

  async function mapLimit(items, limit, worker) {
    var cursor = 0;
    var results = new Array(items.length);
    var workerCount = Math.min(items.length, Math.max(1, limit));
    var workers = [];

    for (var index = 0; index < workerCount; index += 1) {
      workers.push((async function () {
        while (true) {
          var current = cursor;
          cursor += 1;
          if (current >= items.length) return;
          results[current] = await worker(items[current], current);
        }
      })());
    }

    await Promise.all(workers);
    return results;
  }

  async function checkLocalResource(item) {
    var parsed;
    try {
      parsed = new URL(item.url);
      parsed.search = '';
      parsed.hash = '';
      if (parsed.origin !== currentOrigin()) {
        return Object.assign({}, item, { status: 'external' });
      }

      // Without AbortController, use XMLHttpRequest's native timeout. A
      // Promise.race around fetch would stop waiting but leave the request live.
      if (typeof window.AbortController !== 'function') {
        if (typeof window.XMLHttpRequest !== 'function') {
          return Object.assign({}, item, { status: 'unknown' });
        }
        return await new Promise(function (resolve) {
          var xhr;
          var settled = false;
          function finish(status) {
            if (settled) return;
            settled = true;
            resolve(Object.assign({}, item, { status: status }));
          }
          try {
            xhr = new window.XMLHttpRequest();
            xhr.open('HEAD', parsed.href, true);
            xhr.timeout = REQUEST_TIMEOUT_MS;
            xhr.onload = function () {
              var code = Number(xhr.status) || 0;
              finish(code >= 200 && code < 400 ? 'loaded'
                : code >= 400 ? 'missing' : 'unknown');
            };
            xhr.onerror = function () { finish('unknown'); };
            xhr.ontimeout = function () { finish('unknown'); };
            xhr.onabort = function () { finish('unknown'); };
            xhr.send();
          } catch (_) {
            finish('unknown');
          }
        });
      }

      if (!window.fetch || typeof window.fetch !== 'function') {
        return Object.assign({}, item, { status: 'unknown' });
      }

      var controller = new window.AbortController();
      var timer = null;
      try {
        var timeout = new Promise(function (resolve) {
          timer = window.setTimeout(function () {
            controller.abort();
            resolve(null);
          }, REQUEST_TIMEOUT_MS);
        });

        var request = window.fetch(parsed.href, {
          method: 'HEAD',
          credentials: 'same-origin',
          cache: 'no-store',
          redirect: 'manual',
          signal: controller.signal
        });
        var response = await Promise.race([request, timeout]);
        if (!response) return Object.assign({}, item, { status: 'unknown' });

        return Object.assign({}, item, {
          status: response && response.ok ? 'loaded'
            : response && Number(response.status) >= 400 ? 'missing' : 'unknown'
        });
      } finally {
        if (timer !== null) window.clearTimeout(timer);
      }
    } catch (_) {
      return Object.assign({}, item, { status: 'unknown' });
    }
  }

  async function scan(options) {
    options = options || {};
    var references = collectScriptReferences();
    var checkLocal = options.checkLocalResources !== false;
    var uniqueLocal = [];
    var seen = Object.create(null);

    references.forEach(function (item) {
      if (item.external || !item.url || seen[item.src]) return;
      seen[item.src] = true;
      uniqueLocal.push(item);
    });

    var checked = checkLocal
      ? await mapLimit(uniqueLocal, MAX_CONCURRENT_HEAD_REQUESTS, checkLocalResource)
      : uniqueLocal.map(function (item) { return Object.assign({}, item, { status: 'unknown' }); });

    var statusByPath = Object.create(null);
    checked.forEach(function (item) { statusByPath[item.src] = item.status; });
    var allScripts = references.map(function (item) {
      return Object.assign({}, item, {
        status: item.external ? 'external' : (statusByPath[item.src] || 'unknown')
      });
    });

    var registry = H.Registry && Array.isArray(H.Registry.featured)
      ? H.Registry.featured.slice() : [];
    var routes = [];
    try {
      routes = H.SystemV157 && typeof H.SystemV157.routes === 'function'
        ? H.SystemV157.routes() : [];
    } catch (_) {
      routes = [];
    }

    return analyze({
      scripts: allScripts,
      apps: registry,
      routes: Array.isArray(routes) ? routes : [],
      moduleFor: function (id) {
        return H.SystemV157 && typeof H.SystemV157.moduleFor === 'function'
          ? H.SystemV157.moduleFor(id) : null;
      },
      modules: H
    });
  }

  function appendRows(container, rows, emptyText, labelFor) {
    if (!container) return;
    container.textContent = '';
    if (!rows.length) {
      var empty = document.createElement('p');
      empty.className = 'hdm-empty';
      empty.textContent = emptyText;
      container.appendChild(empty);
      return;
    }
    rows.slice(0, 40).forEach(function (item) {
      var row = document.createElement('div');
      row.className = 'hdm-row';
      row.textContent = labelFor(item);
      container.appendChild(row);
    });
    if (rows.length > 40) {
      var more = document.createElement('p');
      more.className = 'hdm-muted';
      more.textContent = (rows.length - 40) + ' weitere Einträge im JSON-Bericht.';
      container.appendChild(more);
    }
  }

  function open() {
    if (!H.Win || typeof H.Win.open !== 'function') return false;
    instanceSequence += 1;
    var rootId = 'haldo-dependency-monitor-' + Date.now().toString(36) + '-' + instanceSequence;
    H.Win.open('🧩 HalDo Abhängigkeitsprüfung', '<div id="' + rootId + '"></div>', { w: 940, h: 780 });
    window.setTimeout(function () { mount(rootId); }, 90);
    return rootId;
  }

  function mount(rootId) {
    var root = document.getElementById(rootId);
    if (!root || !root.isConnected) return;

    root.className = 'haldo-dependency-monitor-root';
    root.innerHTML = '<style>' +
      '#' + rootId + '{height:100%;overflow:auto;padding:16px;box-sizing:border-box;color:var(--text,#e8eef8);font:13px/1.5 system-ui,sans-serif}' +
      '#' + rootId + ' *{box-sizing:border-box}' +
      '#' + rootId + ' .hdm-head{padding:16px;border:1px solid rgba(65,180,220,.25);border-radius:14px;background:linear-gradient(130deg,rgba(0,130,180,.14),rgba(70,50,130,.14))}' +
      '#' + rootId + ' h2{margin:0 0 5px;font-size:20px}' +
      '#' + rootId + ' .hdm-muted{opacity:.72;font-size:12px}' +
      '#' + rootId + ' .hdm-actions{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}' +
      '#' + rootId + ' button{border:1px solid rgba(100,190,220,.3);border-radius:9px;padding:8px 11px;background:rgba(15,55,80,.65);color:inherit;font:inherit;cursor:pointer}' +
      '#' + rootId + ' button:disabled{opacity:.5;cursor:wait}' +
      '#' + rootId + ' .hdm-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px;margin:12px 0}' +
      '#' + rootId + ' .hdm-stat,#' + rootId + ' .hdm-panel{border:1px solid rgba(120,180,220,.18);border-radius:11px;padding:11px;background:rgba(7,28,48,.5)}' +
      '#' + rootId + ' .hdm-stat strong{display:block;font-size:22px}' +
      '#' + rootId + ' .hdm-panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:9px}' +
      '#' + rootId + ' .hdm-panel h3{margin:0 0 8px;font-size:14px}' +
      '#' + rootId + ' .hdm-row{padding:7px 0;border-bottom:1px solid rgba(255,255,255,.07);overflow-wrap:anywhere}' +
      '#' + rootId + ' .hdm-empty{opacity:.65;margin:6px 0}' +
      '#' + rootId + ' [data-hdm-status]{margin:8px 0;min-height:20px}' +
      '@media(max-width:520px){#' + rootId + ' .hdm-panels{grid-template-columns:1fr}}' +
      '</style>' +
      '<div class="hdm-head"><h2>HalDo App-Abhängigkeiten</h2>' +
      '<div class="hdm-muted">Schreibgeschützte Laufzeitprüfung · keine App wird ausgeführt · keine externen Skripte werden abgefragt</div></div>' +
      '<div class="hdm-actions"><button type="button" data-hdm-run>Prüfung starten</button>' +
      '<button type="button" data-hdm-export disabled>JSON-Bericht exportieren</button></div>' +
      '<div data-hdm-status role="status">Bereit. Prüfung startet …</div>' +
      '<div class="hdm-stats" data-hdm-stats></div>' +
      '<div class="hdm-panels">' +
      '<section class="hdm-panel"><h3>Lokale Skriptpfade</h3><div data-hdm-script-issues></div></section>' +
      '<section class="hdm-panel"><h3>Registry-Startziele</h3><div data-hdm-app-issues></div></section>' +
      '<section class="hdm-panel"><h3>Doppelte Einbindungen</h3><div data-hdm-duplicates></div></section>' +
      '</div>' +
      '<p class="hdm-muted">Ein vorhandenes Modul ist kein Nachweis vollständiger App-Funktionen. Dieser Bericht prüft ausschließlich Script-Pfade, Dispatcher-Zuordnungen und erreichbare Startpunkte.</p>';

    var runButton = root.querySelector('[data-hdm-run]');
    var exportButton = root.querySelector('[data-hdm-export]');
    var status = root.querySelector('[data-hdm-status]');
    var latestReport = null;

    function render(report) {
      latestReport = report;
      exportButton.disabled = false;
      status.textContent = 'Prüfung abgeschlossen: ' + report.summary.localScripts +
        ' lokale Skriptreferenzen, ' + report.summary.registryApps + ' Registry-Apps, ' +
        report.summary.appsWithoutResolvedTarget + ' Startziele ohne auflösbares Modul.';
      var cards = [
        ['Lokale Skripte', report.summary.localScripts],
        ['Geladen', report.summary.loadedLocalScripts],
        ['Fehlend', report.summary.missingLocalScripts],
        ['Unbekannt', report.summary.unknownLocalScripts],
        ['Registry-Apps', report.summary.registryApps],
        ['Zielmodule aufgelöst', report.summary.resolvedAppTargets],
        ['Startziele offen', report.summary.appsWithoutResolvedTarget],
        ['Externe Skripte (nicht abgefragt)', report.summary.externalScripts]
      ];
      var stats = root.querySelector('[data-hdm-stats]');
      stats.textContent = '';
      cards.forEach(function (item) {
        var card = document.createElement('div');
        card.className = 'hdm-stat';
        var value = document.createElement('strong');
        value.textContent = text(item[1]);
        var label = document.createElement('span');
        label.textContent = item[0];
        card.appendChild(value);
        card.appendChild(label);
        stats.appendChild(card);
      });

      appendRows(root.querySelector('[data-hdm-script-issues]'),
        report.localScripts.filter(function (item) { return item.status !== 'loaded'; }),
        'Alle überprüften lokalen Skriptpfade wurden geladen.',
        function (item) { return item.status + ' · ' + item.src; });

      appendRows(root.querySelector('[data-hdm-app-issues]'), report.routeIssues,
        'Alle Registry-Apps haben ein auflösbares Zielmodul.',
        function (item) { return item.id + ' · ' + item.name + ' · ' + item.status + (item.module ? ' (' + item.module + ')' : ''); });

      var duplicateRows = report.duplicateScripts.map(function (item) {
        return 'Skript: ' + item.src + ' (Referenz ' + item.firstIndex + ' / ' + item.duplicateIndex + ')';
      }).concat(report.duplicateApps.map(function (item) {
        return 'App-ID: ' + item.id + ' (' + item.firstName + ' / ' + item.duplicateName + ')';
      }));
      appendRows(root.querySelector('[data-hdm-duplicates]'), duplicateRows,
        'Keine doppelten Script-Pfade oder App-IDs gefunden.', function (item) { return item; });
    }

    async function refresh() {
      if (runButton.disabled) return;
      runButton.disabled = true;
      status.textContent = 'Lese lokale Script-Pfade und Dispatcher-Ziele …';
      try {
        render(await scan({ checkLocalResources: true }));
      } catch (error) {
        status.textContent = 'Prüfung fehlgeschlagen: ' + text(error && error.message || error);
      } finally {
        runButton.disabled = false;
      }
    }

    runButton.addEventListener('click', refresh);
    exportButton.addEventListener('click', function () {
      if (!latestReport) return;
      var blob = new Blob([JSON.stringify(latestReport, null, 2)], { type: 'application/json;charset=utf-8' });
      var url = window.URL.createObjectURL(blob);
      var anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = 'HalDo-App-Abhaengigkeitsbericht.json';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(function () { window.URL.revokeObjectURL(url); }, 1200);
    });

    refresh();
  }

  H.AppDependencyMonitor = {
    version: VERSION,
    analyze: analyze,
    scan: scan,
    open: open
  };
  console.info('[HalDo App Dependency Monitor] Read-only shared diagnostic service ready.');
})(window, document);
