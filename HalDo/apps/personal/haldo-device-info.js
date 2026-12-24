/* HalDo Device Info Pro — read-only browser capability snapshot.
 * It never opens cameras/microphones, requests permissions, or scans radios.
 */
(function (window, document) {
  'use strict';
  var H = window.HalDo;
  if (!H || !H.Win) {
    console.error('[HalDo Device Info] Shared Window API is unavailable.');
    return;
  }
  var VERSION = '1.0.0';
  if (H.PersonalDeviceInfo && H.PersonalDeviceInfo.version === VERSION) return;

  function value(value, fallback) {
    return value === undefined || value === null || value === '' ? (fallback || 'Nicht verfügbar') : String(value);
  }
  function readSnapshot() {
    var nav = window.navigator || {};
    var screenInfo = window.screen || {};
    var connection = null;
    try { connection = nav.connection || nav.mozConnection || nav.webkitConnection || null; } catch (_) {}
    var userAgent = value(nav.userAgent);
    return {
      capturedAt:new Date().toLocaleString('de-DE'),
      browser:userAgent.length > 180 ? userAgent.slice(0, 177) + '…' : userAgent,
      platform:value(nav.userAgentData && nav.userAgentData.platform ? nav.userAgentData.platform : nav.platform),
      language:value(nav.language),
      languages:Array.isArray(nav.languages) ? nav.languages.join(', ') : value(nav.language),
      timezone:value(Intl.DateTimeFormat().resolvedOptions().timeZone),
      online:typeof nav.onLine === 'boolean' ? (nav.onLine ? 'Online' : 'Offline') : 'Nicht verfügbar',
      cookies:typeof nav.cookieEnabled === 'boolean' ? (nav.cookieEnabled ? 'Aktiviert' : 'Deaktiviert') : 'Nicht verfügbar',
      cores:Number.isFinite(nav.hardwareConcurrency) ? nav.hardwareConcurrency : null,
      memoryGb:Number.isFinite(nav.deviceMemory) ? nav.deviceMemory : null,
      touchPoints:Number.isFinite(nav.maxTouchPoints) ? nav.maxTouchPoints : 0,
      screenWidth:screenInfo.width || 0,
      screenHeight:screenInfo.height || 0,
      availableWidth:screenInfo.availWidth || 0,
      availableHeight:screenInfo.availHeight || 0,
      pixelRatio:window.devicePixelRatio || 1,
      viewportWidth:window.innerWidth || 0,
      viewportHeight:window.innerHeight || 0,
      connection:connection ? {
        effectiveType:value(connection.effectiveType),
        downlink:Number.isFinite(connection.downlink) ? connection.downlink : null,
        rtt:Number.isFinite(connection.rtt) ? connection.rtt : null,
        saveData:typeof connection.saveData === 'boolean' ? connection.saveData : null
      } : null,
      capabilities:{
        serviceWorker:!!nav.serviceWorker,
        webGL:!!(window.WebGLRenderingContext || window.WebGL2RenderingContext),
        cameraApi:!!(nav.mediaDevices && typeof nav.mediaDevices.getUserMedia === 'function'),
        microphoneApi:!!(nav.mediaDevices && typeof nav.mediaDevices.getUserMedia === 'function'),
        bluetoothApi:!!nav.bluetooth,
        geolocationApi:!!nav.geolocation,
        clipboardApi:!!(nav.clipboard && typeof nav.clipboard.writeText === 'function'),
        storageEstimateApi:!!(nav.storage && typeof nav.storage.estimate === 'function')
      }
    };
  }
  function open() {
    var id = 'hd-device-info-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
    H.Win.open('📱 HalDo Geräte-Info Pro',
      '<div class="hddi-root" data-hd-app="device-info" id="' + id + '" style="height:100%;overflow:auto;padding:12px"></div>',
      { w:760, h:720 });
    window.setTimeout(function () { mount(id); }, 70);
  }
  function mount(id) {
    var root = document.getElementById(id);
    if (!root || !root.isConnected) return;
    root.innerHTML = '<style>' +
      '.hddi{color:var(--text,#eaf5ff);font:13px/1.5 system-ui,sans-serif;display:grid;gap:12px}.hddi *{box-sizing:border-box}' +
      '.hddi-hero{padding:16px;border:1px solid rgba(0,229,255,.24);border-radius:15px;background:linear-gradient(120deg,rgba(0,160,220,.14),rgba(145,90,220,.12))}.hddi-title{font-size:19px;font-weight:850;color:var(--accent,#00e5ff)}' +
      '.hddi-panel{padding:13px;border:1px solid rgba(0,229,255,.18);border-radius:13px;background:rgba(5,20,42,.55);min-width:0}.hddi-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:9px;border:1px solid rgba(0,229,255,.12);border-radius:9px;background:rgba(0,10,28,.3);min-width:0}.hddi-row span{font-size:11px;opacity:.72;flex:0 0 42%}.hddi-row strong{font-size:11px;text-align:right;overflow-wrap:anywhere;min-width:0}.hddi-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.hddi-list{display:grid;gap:7px}.hddi-muted{font-size:11px;line-height:1.5;opacity:.72}.hddi-btn{padding:8px 11px;border:1px solid rgba(0,229,255,.28);border-radius:9px;background:linear-gradient(110deg,#00d8ef,#65aaff);color:#031320;font:inherit;font-weight:800;cursor:pointer}.hddi-status{min-height:18px;font-size:11px;color:#8fffd0}' +
      '@media(max-width:580px){.hddi-grid{grid-template-columns:1fr}}' +
      '</style><div class="hddi"><header class="hddi-hero"><div class="hddi-title">📱 HalDo Geräte-Info Pro</div>' +
      '<div class="hddi-muted">Lesende Diagnose der Informationen, die dieser Browser bereitstellt. Die Daten bleiben auf dieser Seite und werden nicht gespeichert oder übertragen.</div></header>' +
      '<div class="hddi-row"><div><strong>Geräteübersicht</strong><div class="hddi-muted">Erfasst: <span data-di-captured>–</span></div></div><button type="button" class="hddi-btn" data-di-refresh>Aktualisieren</button></div>' +
      '<section class="hddi-panel"><h3>Browser und Gerät</h3><div class="hddi-grid" data-di-details></div></section>' +
      '<section class="hddi-panel"><h3>Browser-Funktionen</h3><div class="hddi-grid" data-di-capabilities></div><p class="hddi-muted">„API vorhanden“ bedeutet nicht, dass eine Berechtigung erteilt wurde. Kamera, Mikrofon, Bluetooth und Standort werden hier nicht gestartet oder abgefragt.</p>' +
      '<p class="hddi-muted">WLAN-SSID, MAC-Adressen, gekoppelte Bluetooth-Geräte und direkte Funksteuerung sind in dieser Browseransicht nicht verfügbar.</p></section>' +
      '<section class="hddi-panel"><h3>Browser-Speicher</h3><p class="hddi-muted" data-di-storage>Speicherbelegung wird gelesen …</p></section>' +
      '<div class="hddi-status" data-di-status role="status" aria-live="polite"></div></div>';

    function addPair(container, label, content) {
      var row = document.createElement('div');
      row.className = 'hddi-row';
      var key = document.createElement('span');
      var val = document.createElement('strong');
      key.textContent = label;
      val.textContent = content;
      row.appendChild(key);
      row.appendChild(val);
      container.appendChild(row);
    }
    function formatBytes(bytes) {
      if (!Number.isFinite(bytes) || bytes < 0) return 'Nicht verfügbar';
      var units = ['B','KB','MB','GB'];
      var index = 0, amount = bytes;
      while (amount >= 1024 && index < units.length - 1) { amount /= 1024; index += 1; }
      return amount.toLocaleString('de-DE', { maximumFractionDigits:1 }) + ' ' + units[index];
    }
    async function refresh() {
      var snapshot = readSnapshot();
      root.querySelector('[data-di-captured]').textContent = snapshot.capturedAt;
      var details = root.querySelector('[data-di-details]');
      var caps = root.querySelector('[data-di-capabilities]');
      details.textContent = '';
      caps.textContent = '';
      [
        ['Browser-Kennung',snapshot.browser],['Plattform',snapshot.platform],
        ['Sprache',snapshot.language],['Weitere Sprachen',snapshot.languages],
        ['Zeitzone',snapshot.timezone],['Verbindung',snapshot.online],
        ['Cookies',snapshot.cookies],['Logische CPU-Threads',value(snapshot.cores)],
        ['Gerätespeicher (Schätzung)',snapshot.memoryGb === null ? 'Nicht verfügbar' : snapshot.memoryGb + ' GB'],
        ['Touch-Punkte',String(snapshot.touchPoints)],
        ['Bildschirm',snapshot.screenWidth + ' × ' + snapshot.screenHeight],
        ['Nutzbare Bildschirmfläche',snapshot.availableWidth + ' × ' + snapshot.availableHeight],
        ['Viewport',snapshot.viewportWidth + ' × ' + snapshot.viewportHeight],
        ['Pixelverhältnis',String(snapshot.pixelRatio)],
        ['Netzwerktyp',snapshot.connection ? snapshot.connection.effectiveType : 'Nicht verfügbar'],
        ['Netzwerk-Latenz',snapshot.connection && snapshot.connection.rtt !== null ? snapshot.connection.rtt + ' ms' : 'Nicht verfügbar'],
        ['Downlink (Schätzung)',snapshot.connection && snapshot.connection.downlink !== null ? snapshot.connection.downlink + ' Mbit/s' : 'Nicht verfügbar']
      ].forEach(function (entry) { addPair(details, entry[0], String(entry[1])); });
      [
        ['Service Worker',snapshot.capabilities.serviceWorker],
        ['WebGL',snapshot.capabilities.webGL],
        ['Kamera-API',snapshot.capabilities.cameraApi],
        ['Mikrofon-API',snapshot.capabilities.microphoneApi],
        ['Bluetooth-API',snapshot.capabilities.bluetoothApi],
        ['Standort-API',snapshot.capabilities.geolocationApi],
        ['Zwischenablage-API',snapshot.capabilities.clipboardApi],
        ['Speicher-Schätzung',snapshot.capabilities.storageEstimateApi]
      ].forEach(function (entry) {
        addPair(caps, entry[0], entry[1] ? 'API vorhanden' : 'Nicht verfügbar');
      });
      var storageNode = root.querySelector('[data-di-storage]');
      if (storageNode) {
        try {
          if (!navigator.storage || typeof navigator.storage.estimate !== 'function') {
            storageNode.textContent = 'Dieser Browser stellt keine Speicher-Schätzung bereit.';
          } else {
            var estimate = await navigator.storage.estimate();
            if (root.isConnected && storageNode.isConnected) {
              storageNode.textContent = estimate && Number.isFinite(estimate.usage) && Number.isFinite(estimate.quota)
                ? 'Verwendet: ' + formatBytes(estimate.usage) + ' · Geschätztes Limit: ' + formatBytes(estimate.quota)
                : 'Speicher-Schätzung nicht verfügbar.';
            }
          }
        } catch (_) {
          if (root.isConnected && storageNode.isConnected) storageNode.textContent = 'Speicher-Schätzung wurde vom Browser nicht freigegeben.';
        }
      }
      var status = root.querySelector('[data-di-status]');
      if (status) status.textContent = 'Aktualisiert. Es wurden keine Geräteberechtigungen angefordert.';
    }
    root.addEventListener('click', function (event) {
      var button = event.target.closest('button');
      if (button && button.hasAttribute('data-di-refresh')) refresh();
    });
    refresh();
  }

  var api = { version:VERSION, open:open, readSnapshot:readSnapshot };
  H.PersonalDeviceInfo = api;
  H['device-info'] = { open:open, version:VERSION, isGenericFallback:false };
  if (H.Registry && Array.isArray(H.Registry.featured)) {
    var app = H.Registry.featured.find(function (item) { return item && item.id === 'device-info'; });
    if (app) { app.n = 'HalDo Geräte-Info Pro'; app.i = '📱'; }
  }
  if (H.AppVoice && typeof H.AppVoice.command === 'function') {
    try { H.AppVoice.command('haldo-open-device-info',['öffne geräte info','starte geräte info','zeige browser funktionen'],function () { open(); return 'HalDo Geräte-Info Pro wird geöffnet.'; }); }
    catch (error) { console.warn('[HalDo Device Info] Voice command registration failed:', error); }
  }
  console.info('[HalDo Device Info] Existing device-info Registry entry now has a tested read-only implementation.');
})(window, document);
