/* HalDo Router AI Pro Max Professional — platform-neutral network core.
 * The browser adapter reports browser-observable hints only. Native adapters
 * must be supplied by trusted platform shells and must report real capabilities.
 */
(function (global) {
  'use strict';
  var H = global.HalDo = global.HalDo || {};
  if (H.NetworkCore && H.NetworkCore.version === '1.0.0') return;

  var adapters = Object.create(null);
  var CAPABILITY_KEYS = [
    'connectionEvents', 'networkInformation', 'geolocation',
    'wifiScan', 'wifiConfiguration', 'cellularStatus', 'simManagement',
    'routerManagement', 'meshManagement', 'ethernetManagement',
    'wifiStationHotspotConcurrency', 'deviceDiscovery', 'vpnManagement', 'satelliteStatus'
  ];

  function platformHint() {
    var ua = (global.navigator && global.navigator.userAgent) || '';
    if (/Android/i.test(ua)) return 'android';
    if (/iPhone|iPad|iPod/i.test(ua)) return 'ios';
    if (/Windows/i.test(ua)) return 'windows';
    if (/Macintosh|Mac OS X/i.test(ua)) return 'macos';
    if (/Linux/i.test(ua)) return 'linux';
    return 'unknown';
  }

  function browserConnection() {
    var nav = global.navigator || {};
    return nav.connection || nav.mozConnection || nav.webkitConnection || null;
  }

  function browserSnapshot() {
    var nav = global.navigator || {};
    var connection = browserConnection();
    return {
      source: 'browser',
      platformHint: platformHint(),
      observedAt: new Date().toISOString(),
      browserOnline: typeof nav.onLine === 'boolean' ? nav.onLine : null,
      internetReachability: 'not-verified',
      transport: 'not-exposed-by-browser',
      effectiveType: connection && typeof connection.effectiveType === 'string' ? connection.effectiveType : null,
      downlinkMbps: connection && Number.isFinite(Number(connection.downlink)) ? Number(connection.downlink) : null,
      rttMs: connection && Number.isFinite(Number(connection.rtt)) ? Number(connection.rtt) : null,
      saveData: connection && typeof connection.saveData === 'boolean' ? connection.saveData : null
    };
  }

  function baseCapabilities() {
    var nav = global.navigator || {};
    var connection = browserConnection();
    return {
      connectionEvents: { status: 'supported', source: 'browser online/offline events', reason: 'Zeigt den Browser-Netzwerkstatus, nicht zwingend Internetzugriff.' },
      networkInformation: connection
        ? { status: 'supported', source: 'Network Information API', reason: 'Browserabhängige Schätzwerte; nicht auf allen Plattformen verfügbar.' }
        : { status: 'unavailable', source: 'browser', reason: 'Diese Browser-Engine stellt keine Network Information API bereit.' },
      wifiStationHotspotConcurrency: { status: 'unavailable', source: 'browser', reason: 'Gleichzeitiger WLAN-Client- und Hotspotbetrieb kann nur ein nativer Plattformadapter nach Prüfung von WLAN-Chip, Firmware und Betriebssystemfreigaben bestätigen.' },
      geolocation: nav.geolocation
        ? { status: 'permission-required', source: 'Geolocation API', reason: 'Standort wird erst nach ausdrücklicher Nutzeraktion angefragt.' }
        : { status: 'unavailable', source: 'browser', reason: 'Geolocation API ist nicht verfügbar.' },
      wifiScan: { status: 'unavailable', source: 'browser', reason: 'Browser dürfen keine beliebigen WLAN-Scans durchführen.' },
      wifiConfiguration: { status: 'unavailable', source: 'browser', reason: 'WLAN-Profile können nicht systemweit vom Browser verwaltet werden.' },
      cellularStatus: { status: 'unavailable', source: 'browser', reason: 'Mobilfunkmodem- und Zellstatus sind im Browser nicht offengelegt.' },
      simManagement: { status: 'unavailable', source: 'browser', reason: 'SIM-/eSIM-Verwaltung benötigt native, hersteller- und betreiberabhängige Rechte.' },
      routerManagement: { status: 'unavailable', source: 'browser', reason: 'Routersteuerung benötigt eine explizite Router-Integration und Authentifizierung.' },
      meshManagement: { status: 'unavailable', source: 'browser', reason: 'Mesh-Verwaltung benötigt einen kompatiblen Hersteller- oder lokalen Managementadapter.' },
      ethernetManagement: { status: 'unavailable', source: 'browser', reason: 'Physische Schnittstellen und Treiber sind im Browser nicht steuerbar.' },
      deviceDiscovery: { status: 'unavailable', source: 'browser', reason: 'Kein freier LAN-Scan aus einer gewöhnlichen Browser-App.' },
      vpnManagement: { status: 'unavailable', source: 'browser', reason: 'VPN-Konfiguration ist eine Betriebssystemfunktion.' },
      satelliteStatus: { status: 'unavailable', source: 'browser', reason: 'Satellitenstatus benötigt kompatible Gerätehardware und einen nativen Anbieteradapter.' }
    };
  }

  function registerAdapter(id, adapter) {
    if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(String(id || ''))) {
      throw new TypeError('Adapter-ID muss aus 2–40 Kleinbuchstaben, Zahlen oder Bindestrichen bestehen.');
    }
    if (!adapter || typeof adapter.getCapabilities !== 'function' || typeof adapter.getSnapshot !== 'function') {
      throw new TypeError('Ein Adapter benötigt getCapabilities() und getSnapshot().');
    }
    if (adapters[id]) throw new Error('Adapter bereits registriert: ' + id);
    adapters[id] = {
      id: id,
      platform: String(adapter.platform || 'unknown'),
      priority: Number.isFinite(Number(adapter.priority)) ? Number(adapter.priority) : 10,
      isAvailable: typeof adapter.isAvailable === 'function' ? adapter.isAvailable : function () { return true; },
      getCapabilities: adapter.getCapabilities,
      getSnapshot: adapter.getSnapshot
    };
    return true;
  }

  function activeAdapter() {
    return Object.keys(adapters).map(function (id) { return adapters[id]; })
      .filter(function (adapter) {
        try { return adapter.isAvailable() === true; } catch (_) { return false; }
      })
      .sort(function (a, b) { return b.priority - a.priority; })[0] || null;
  }

  function getCapabilities() {
    var capabilities = baseCapabilities();
    var adapter = activeAdapter();
    if (adapter) {
      try {
        var nativeCapabilities = adapter.getCapabilities() || {};
        Object.keys(nativeCapabilities).forEach(function (key) {
          if (CAPABILITY_KEYS.indexOf(key) === -1) return;
          var item = nativeCapabilities[key];
          if (item && ['supported', 'permission-required', 'restricted', 'unavailable'].indexOf(item.status) !== -1) {
            capabilities[key] = {
              status: item.status,
              source: String(item.source || adapter.id),
              reason: String(item.reason || '')
            };
          }
        });
      } catch (_) {
        // Keep conservative browser defaults if an adapter fails to describe itself.
      }
    }
    return {
      platformHint: platformHint(),
      activeAdapter: adapter ? adapter.id : 'browser',
      items: capabilities
    };
  }

  async function getSnapshot() {
    var adapter = activeAdapter();
    if (adapter) {
      try {
        var snapshot = await adapter.getSnapshot();
        if (snapshot && typeof snapshot === 'object') {
          return Object.assign({ source: adapter.id, platformHint: adapter.platform, observedAt: new Date().toISOString() }, snapshot);
        }
      } catch (_) {
        // An adapter failure must not turn into fabricated connectivity data.
      }
    }
    return browserSnapshot();
  }

  function subscribe(callback) {
    if (typeof callback !== 'function') throw new TypeError('callback muss eine Funktion sein.');
    var nav = global.navigator || {};
    var connection = browserConnection();
    var handler = function (event) { callback({ type: event.type, snapshot: browserSnapshot() }); };
    global.addEventListener && global.addEventListener('online', handler);
    global.addEventListener && global.addEventListener('offline', handler);
    connection && connection.addEventListener && connection.addEventListener('change', handler);
    return function unsubscribe() {
      global.removeEventListener && global.removeEventListener('online', handler);
      global.removeEventListener && global.removeEventListener('offline', handler);
      connection && connection.removeEventListener && connection.removeEventListener('change', handler);
    };
  }

  function recommend(snapshot, profile) {
    if (!snapshot || snapshot.browserOnline === false) {
      return { status: 'no-browser-network', action: 'none', message: 'Der Browser meldet keine Netzwerkverbindung. HalDo ändert keine Systemeinstellungen.' };
    }
    if (snapshot.internetReachability === true) {
      return { status: 'connected', action: 'keep-current', message: 'Die vorhandene Verbindung ist durch eine native Quelle als erreichbar bestätigt. Ein Wechsel ist nicht erforderlich.' };
    }
    return {
      status: 'unverified',
      action: 'no-system-change',
      profile: String(profile || 'balanced'),
      message: 'Die Systemverbindung wird vom Betriebssystem verwaltet. Der Browser liefert nicht genug Daten, um WLAN, Mobilfunk oder Router sicher gegeneinander zu bewerten.'
    };
  }

  registerAdapter('browser', {
    platform: 'web',
    priority: 1,
    isAvailable: function () { return true; },
    getCapabilities: function () { return baseCapabilities(); },
    getSnapshot: function () { return browserSnapshot(); }
  });

  H.NetworkCore = {
    version: '1.0.0',
    registerAdapter: registerAdapter,
    getCapabilities: getCapabilities,
    getSnapshot: getSnapshot,
    subscribe: subscribe,
    recommend: recommend,
    getRegisteredAdapters: function () {
      return Object.keys(adapters).map(function (id) {
        return { id: id, platform: adapters[id].platform, priority: adapters[id].priority };
      });
    }
  };
})(window);
