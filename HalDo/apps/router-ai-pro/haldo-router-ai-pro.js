/* HalDo Router AI Pro Max Professional — main-shell browser module.
 * Browser build manages the user's inventory and preferences. Native network
 * control is available only through a separately installed, permissioned adapter.
 */
(function (global, document) {
  'use strict';
  var H = global.HalDo = global.HalDo || {};
  var Core = H.NetworkCore;
  if (!Core) {
    console.error('[HalDo Router AI] NetworkCore fehlt; App wird nicht registriert.');
    return;
  }
  if (H.RouterAIPro) return;

  var STORAGE_KEY = 'haldo.router-ai-pro.v1';
  var DEVICE_TYPES = [
    'Router', 'Mesh-System', 'Access Point', 'Repeater', 'Switch', 'Modem',
    'NAS', 'Smartphone/Tablet', 'PC/Laptop', 'Smart-TV', 'IoT-Gerät',
    'Drucker', 'USB-/Ethernet-Adapter', 'Sonstiges'
  ];
  var CONNECTION_TYPES = ['Unbekannt', 'WLAN', 'Ethernet', 'Mobilfunk', 'USB', 'Bluetooth'];
  var MANAGEMENT_PROTOCOLS = [
    'Nicht festgelegt', 'Nur Inventar', 'USP/TR-369', 'AVM TR-064',
    'UniFi API', 'OpenWrt ubus', 'SNMPv3', 'Hersteller-API'
  ];
  var PARENT_TYPES = ['Router', 'Mesh-System', 'Access Point', 'Switch', 'Modem'];
  var PROFILES = [
    { id: 'balanced', name: 'Ausgewogen', detail: 'Stabilität und Datenverbrauch gemeinsam berücksichtigen.' },
    { id: 'performance', name: 'Leistung', detail: 'Messwerte und Latenz stärker gewichten – keine Systemumschaltung.' },
    { id: 'data-saver', name: 'Datensparen', detail: 'Datenverbrauch im Blick behalten und Messungen begrenzen.' },
    { id: 'security', name: 'Sicherheit', detail: 'Vertrauenswürdige, bekannte Verbindungen bevorzugen.' },
    { id: 'travel', name: 'Unterwegs', detail: 'Roaming, mobile Daten und Standortfreigaben bewusst kontrollieren.' }
  ];
  var memoryState = { devices: [], profile: 'balanced' };
  var storageAvailable = true;
  var activeRoot = null;
  var unsubscribe = null;

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char];
    });
  }
  function uid() {
    return 'net-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);
  }
  function validParent(device) {
    return !!device && PARENT_TYPES.indexOf(device.type) !== -1;
  }
  function wouldCreateCycle(deviceId, parentId, devices) {
    var cursor = parentId;
    var visited = Object.create(null);
    while (cursor) {
      if (cursor === deviceId) return true;
      if (visited[cursor]) return true;
      visited[cursor] = true;
      var parent = devices.find(function (item) { return item.id === cursor; });
      cursor = parent && parent.parentId ? parent.parentId : '';
    }
    return false;
  }
  function sanitizeDevices(rawDevices) {
    var devices = (Array.isArray(rawDevices) ? rawDevices : [])
      .map(normalizeImportedDevice).filter(Boolean).slice(0, 250);
    var seen = Object.create(null);
    devices.forEach(function (item) {
      if (seen[item.id]) item.id = uid();
      seen[item.id] = true;
    });
    devices.forEach(function (item) {
      if (!item.parentId) return;
      var parent = devices.find(function (candidate) { return candidate.id === item.parentId; });
      if (!validParent(parent) || wouldCreateCycle(item.id, item.parentId, devices)) item.parentId = '';
    });
    return devices;
  }
  function readState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { devices: [], profile: 'balanced' };
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return { devices: [], profile: 'balanced' };
      return {
        devices: sanitizeDevices(parsed.devices),
        profile: PROFILES.some(function (item) { return item.id === parsed.profile; }) ? parsed.profile : 'balanced'
      };
    } catch (error) {
      storageAvailable = false;
      console.warn('[HalDo Router AI] Lokaler Speicher nicht verfügbar:', error);
      return { devices: [], profile: 'balanced' };
    }
  }
  function writeState(next) {
    memoryState = next;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      storageAvailable = true;
      return true;
    } catch (error) {
      storageAvailable = false;
      console.warn('[HalDo Router AI] Speichern fehlgeschlagen:', error);
      return false;
    }
  }
  function notify(message, type) {
    if (H.Toast && typeof H.Toast.show === 'function') H.Toast.show(message, 2800, type || 'info');
    else if (H.Notify && typeof H.Notify === 'function') H.Notify(message, type || 'info');
  }
  function safeManagementUrl(value) {
    var text = String(value || '').trim();
    if (!text) return '';
    if (text.length > 300) throw new Error('Die Verwaltungsadresse ist zu lang.');
    var url;
    try { url = new URL(text); } catch (_) { throw new Error('Bitte eine vollständige http://- oder https://-Adresse eingeben.'); }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('Nur HTTP und HTTPS sind als Verwaltungsadresse erlaubt.');
    if (url.username || url.password || url.search || url.hash) throw new Error('Zugangsdaten, Query-Parameter und Fragmente dürfen nicht in der Verwaltungsadresse gespeichert werden.');
    return url.origin + url.pathname.replace(/\/+$/, '');
  }
  function openWindow() {
    var id = 'haldo-router-ai-' + Date.now().toString(36);
    if (!H.Win || typeof H.Win.open !== 'function') {
      notify('Das HalDo-Fenstersystem ist nicht verfügbar.', 'error');
      return false;
    }
    H.Win.open('🌐 HalDo Router AI Pro Max Professional',
      '<div id="' + id + '" class="hrp-host" style="min-height:320px"></div>', { w: 1080, h: 800 });
    global.setTimeout(function () { mount(document.getElementById(id)); }, 80);
    return true;
  }

  function renderStyles() {
    return '<style>' +
      '.hrp{color:#eaf1ff;font:14px/1.5 system-ui,sans-serif;max-width:100%;box-sizing:border-box}' +
      '.hrp *{box-sizing:border-box}.hrp-head{display:flex;justify-content:space-between;gap:12px;align-items:center;flex-wrap:wrap;padding:16px;border:1px solid #53648a66;border-radius:16px;background:linear-gradient(130deg,#142443,#11162d)}' +
      '.hrp-title{font-size:19px;font-weight:800}.hrp-sub,.hrp-muted{color:#aab8d3;font-size:12px}.hrp-status{display:inline-flex;align-items:center;gap:7px;border-radius:99px;background:#1a3352;padding:6px 11px;font-size:12px}' +
      '.hrp-dot{width:8px;height:8px;border-radius:50%;background:#e5b55d}.hrp-dot.ok{background:#54d69c}.hrp-dot.bad{background:#ed7d7d}' +
      '.hrp-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0}.hrp button,.hrp input,.hrp select,.hrp textarea{font:inherit}' +
      '.hrp button{cursor:pointer;border:1px solid #52678b;background:#172641;color:#eff5ff;border-radius:10px;padding:8px 11px}.hrp button:hover{border-color:#e4c57c}.hrp button.primary{background:#735a25;border-color:#d5b866}.hrp button.danger{border-color:#9c5656;color:#ffbdbd}' +
      '.hrp-tab[aria-selected=true]{background:#735a25;border-color:#dfc06c}.hrp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}.hrp-card{background:#111c33;border:1px solid #52678b66;border-radius:14px;padding:13px;margin:9px 0}.hrp-card h3{margin:0 0 7px;font-size:15px}.hrp-value{font-size:23px;font-weight:800}.hrp-field{width:100%;background:#091327;color:#f2f5fc;border:1px solid #52678b;border-radius:9px;padding:9px;margin:4px 0 10px}.hrp-label{display:block;color:#aab8d3;font-size:12px;margin-top:8px}.hrp-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.hrp-device{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;flex-wrap:wrap}.hrp-device-actions{display:flex;gap:6px;flex-wrap:wrap}.hrp-pill{font-size:11px;border:1px solid #607194;border-radius:99px;padding:2px 8px;color:#cbd8ef}.hrp-list{display:grid;gap:8px}.hrp-cap{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;border-bottom:1px solid #46557455;padding:9px 0}.hrp-cap:last-child{border:0}.hrp-empty{padding:18px;text-align:center;color:#aab8d3;border:1px dashed #53648a;border-radius:12px}.hrp-warning{padding:10px 12px;border:1px solid #ad8b4b66;background:#392f1c66;border-radius:12px;color:#f1dba8;margin:10px 0}.hrp-good{color:#84dfb5}.hrp-bad{color:#ffabab}.hrp-tabpanel{min-height:330px}' +
      '@media(max-width:600px){.hrp-head{align-items:flex-start}.hrp-tabs button{flex:1 1 43%}.hrp-device{display:block}.hrp-device-actions{margin-top:9px}}' +
      '</style>';
  }

  function capabilityRows(capabilities) {
    var labels = {
      connectionEvents: 'Verbindungsstatus-Ereignisse', networkInformation: 'Netzwerk-Informationen', geolocation: 'GPS / Standortfreigabe',
      wifiScan: 'WLAN-Netzwerksuche', wifiConfiguration: 'WLAN-Konfiguration', cellularStatus: 'Mobilfunkstatus', simManagement: 'SIM / eSIM',
      routerManagement: 'Router-Verwaltung', meshManagement: 'Mesh-Verwaltung', ethernetManagement: 'Ethernet / Adapter',
      wifiStationHotspotConcurrency: 'WLAN-Client + eigener Hotspot gleichzeitig',
      deviceDiscovery: 'Geräteerkennung im lokalen Netz', vpnManagement: 'VPN-Verwaltung', satelliteStatus: 'Satellitenstatus'
    };
    var items = capabilities.items || {};
    return Object.keys(labels).map(function (key) {
      var item = items[key] || { status: 'unavailable', reason: 'Kein Adapter meldet diese Funktion.' };
      var title = item.status === 'supported' ? 'Verfügbar' :
        item.status === 'permission-required' ? 'Berechtigung erforderlich' :
        item.status === 'restricted' ? 'Eingeschränkt' : 'Nicht verfügbar';
      return '<div class="hrp-cap"><div><strong>' + labels[key] + '</strong><div class="hrp-muted">' +
        escapeHtml(item.source || 'keine Datenquelle') + ' · ' + escapeHtml(item.reason || '') +
        '</div></div><span class="hrp-pill">' + title + '</span></div>';
    }).join('');
  }

  function overviewHtml(snapshot, recommendation, capabilities) {
    var online = snapshot.browserOnline;
    var status = online === true ? 'Browser meldet online' : online === false ? 'Browser meldet offline' : 'Status unbekannt';
    var dot = online === true ? 'ok' : online === false ? 'bad' : '';
    var networkApi = snapshot.effectiveType || 'nicht offengelegt';
    var downlink = snapshot.downlinkMbps == null ? 'nicht verfügbar' : snapshot.downlinkMbps + ' Mbit/s (Schätzwert)';
    var rtt = snapshot.rttMs == null ? 'nicht verfügbar' : snapshot.rttMs + ' ms (Schätzwert)';
    var platform = capabilities.platformHint || 'unknown';
    return '<div class="hrp-grid">' +
      '<div class="hrp-card"><div class="hrp-muted">Browser-Verbindung</div><div class="hrp-value">' + status + '</div><div class="hrp-sub">Kein Nachweis für erreichbares Internet</div></div>' +
      '<div class="hrp-card"><div class="hrp-muted">Plattform-Hinweis</div><div class="hrp-value">' + escapeHtml(platform) + '</div><div class="hrp-sub">User-Agent-Hinweis, keine Geräteinventur</div></div>' +
      '<div class="hrp-card"><div class="hrp-muted">Effektiver Verbindungstyp</div><div class="hrp-value">' + escapeHtml(networkApi) + '</div><div class="hrp-sub">Nur falls der Browser die Network Information API anbietet</div></div>' +
      '<div class="hrp-card"><div class="hrp-muted">Downlink / RTT</div><div class="hrp-value">' + escapeHtml(downlink) + '</div><div class="hrp-sub">RTT: ' + escapeHtml(rtt) + '</div></div>' +
      '</div>' +
      '<div class="hrp-card"><h3>📶 WLAN und eigener Hotspot parallel</h3>' +
      '<p class="hrp-muted">HalDo prüft diese Funktion über einen nativen Geräteadapter. Voraussetzung sind eine kompatible WLAN-Funkhardware, Firmware und eine vom Betriebssystem freigegebene STA/AP-Kombination. Ohne diesen Nachweis bleibt die Funktion deaktiviert.</p>' +
      '<div class="hrp-row"><span class="hrp-pill">' + escapeHtml((capabilities.items.wifiStationHotspotConcurrency || {}).status || 'unavailable') + '</span>' +
      '<span class="hrp-muted">' + escapeHtml((capabilities.items.wifiStationHotspotConcurrency || {}).reason || 'Kein nativer Hardware-Nachweis vorhanden.') + '</span></div></div>' +
      '<div class="hrp-card"><h3><span class="hrp-dot ' + dot + '"></span> Verbindungs-Empfehlung</h3><p>' + escapeHtml(recommendation.message) + '</p>' +
      '<div class="hrp-muted">Quelle: ' + escapeHtml(snapshot.source || 'unbekannt') + ' · Messzeit: ' + escapeHtml(snapshot.observedAt || 'unbekannt') + '</div></div>' +
      '<div class="hrp-warning">HalDo zeigt hier ausschließlich browserseitig verfügbare Angaben. WLAN-Scan, 4G/5G-Auswahl, SIM-Steuerung, Router-Login und Funkverstärkung benötigen kompatible native Hardware- und Rechte-Adapter.</div>' +
      '<div class="hrp-row"><button data-hrp-refresh class="primary">Status aktualisieren</button><button data-hrp-location>GPS-Standort freiwillig abfragen</button><span class="hrp-muted" data-hrp-location-result>Standort wurde noch nicht abgefragt.</span></div>';
  }

  function devicesHtml(currentId) {
    var devices = memoryState.devices;
    var options = DEVICE_TYPES.map(function (item) {
      return '<option value="' + escapeHtml(item) + '">' + escapeHtml(item) + '</option>';
    }).join('');
    var parentOptions = '<option value="">Kein übergeordnetes Netzwerkgerät</option>' +
      devices.filter(function (item) {
        return item.id !== currentId && validParent(item);
      }).map(function (item) {
        return '<option value="' + escapeHtml(item.id) + '">' + escapeHtml(item.name) +
          ' · ' + escapeHtml(item.type) + '</option>';
      }).join('');
    var connectionOptions = CONNECTION_TYPES.map(function (item) {
      return '<option value="' + escapeHtml(item) + '">' + escapeHtml(item) + '</option>';
    }).join('');
    var protocolOptions = MANAGEMENT_PROTOCOLS.map(function (item) {
      return '<option value="' + escapeHtml(item) + '">' + escapeHtml(item) + '</option>';
    }).join('');
    var list = devices.length ? devices.map(function (device) {
      var parent = devices.find(function (item) { return item.id === device.parentId; });
      var detail = [device.manufacturer, device.model].filter(Boolean).join(' · ');
      return '<div class="hrp-card hrp-device"><div><strong>' + escapeHtml(device.name) + '</strong> <span class="hrp-pill">' + escapeHtml(device.type) + '</span>' +
        '<div class="hrp-muted">' + escapeHtml(device.location || 'Kein Standort') + '</div>' +
        (detail ? '<div class="hrp-muted">' + escapeHtml(detail) + '</div>' : '') +
        '<div class="hrp-muted">Verbindung: ' + escapeHtml(device.connection || 'Unbekannt') +
        ' · Verwaltung: ' + escapeHtml(device.managementProtocol || 'Nicht festgelegt') + '</div>' +
        (parent ? '<div class="hrp-muted">Verbunden mit (Inventarzuordnung): ' + escapeHtml(parent.name) + '</div>' : '') +
        (device.managementUrl ? '<div class="hrp-muted">' + escapeHtml(device.managementUrl) + '</div>' : '') +
        (device.notes ? '<div>' + escapeHtml(device.notes) + '</div>' : '') +
        '<div class="hrp-muted">Nur Inventareintrag · keine Live-Verbindung bestätigt</div></div>' +
        '<div class="hrp-device-actions">' +
        (device.managementUrl ? '<button data-hrp-manage="' + escapeHtml(device.id) + '">Verwaltungsseite öffnen</button>' : '') +
        '<button data-hrp-edit="' + escapeHtml(device.id) + '">Bearbeiten</button>' +
        '<button class="danger" data-hrp-delete="' + escapeHtml(device.id) + '">Entfernen</button></div></div>';
    }).join('') : '<div class="hrp-empty">Noch keine Geräte eingetragen. Füge Router, Mesh-Knoten, Smartphones, PCs, NAS, Drucker und weitere eigene Geräte hinzu.</div>';

    return '<div class="hrp-card"><h3>Eigener Geräte- und Netzwerk-Hub</h3><div class="hrp-row"><button type="button" data-hrp-export>Inventar exportieren</button><label class="hrp-label">JSON-Inventar importieren <input data-hrp-import type="file" accept="application/json,.json"></label></div><form data-hrp-device-form>' +
      '<input type="hidden" name="id" value="">' +
      '<label class="hrp-label">Gerätename *</label><input class="hrp-field" name="name" maxlength="80" required placeholder="z. B. Heimrouter Wohnzimmer">' +
      '<div class="hrp-grid"><div><label class="hrp-label">Gerätetyp</label><select class="hrp-field" name="type">' + options + '</select></div>' +
      '<div><label class="hrp-label">Standort / Bereich</label><input class="hrp-field" name="location" maxlength="80" placeholder="z. B. Zuhause · Wohnzimmer"></div></div>' +
      '<div class="hrp-grid"><div><label class="hrp-label">Hersteller (optional)</label><input class="hrp-field" name="manufacturer" maxlength="80" placeholder="z. B. AVM, Ubiquiti, Apple"></div>' +
      '<div><label class="hrp-label">Modell (optional)</label><input class="hrp-field" name="model" maxlength="80" placeholder="z. B. FRITZ!Box / ThinkPad"></div></div>' +
      '<div class="hrp-grid"><div><label class="hrp-label">Verbindungsart (Angabe)</label><select class="hrp-field" name="connection">' + connectionOptions + '</select></div>' +
      '<div><label class="hrp-label">Vorgesehenes Verwaltungsprotokoll</label><select class="hrp-field" name="managementProtocol">' + protocolOptions + '</select></div></div>' +
      '<label class="hrp-label">Übergeordnetes Netzwerkgerät (manuelle Topologie-Zuordnung)</label><select class="hrp-field" name="parentId">' + parentOptions + '</select>' +
      '<label class="hrp-label">Verwaltungsadresse (optional, ohne Benutzername/Passwort)</label><input class="hrp-field" name="url" type="url" maxlength="300" placeholder="http://192.168.1.1 oder https://router.example">' +
      '<label class="hrp-label">Notiz (keine Passwörter oder Zugangsschlüssel)</label><textarea class="hrp-field" name="notes" rows="2" maxlength="240" placeholder="Zusätzliche Geräteinformation"></textarea>' +
      '<div class="hrp-row"><button class="primary" type="submit" data-hrp-save>Gerät speichern</button><button type="button" data-hrp-cancel-edit hidden>Bearbeitung abbrechen</button></div>' +
      '</form><div class="hrp-muted">Das Inventar wird lokal in diesem Browser gespeichert. Eltern-/Kind-Zuordnungen sind manuell gepflegte Topologie-Notizen, keine automatisch erkannten Verbindungen. Geräte werden noch nicht live gescannt, gepaart oder synchronisiert. Der Browser-Speicher ist hier nicht verschlüsselt: keine WLAN-Passwörter, SIM-PINs, privaten Schlüssel oder Router-Zugangsdaten eintragen.</div></div>' +
      '<h3>Meine Geräte (' + devices.length + ')</h3><div class="hrp-list">' + list + '</div>';
  }

  function profilesHtml() {
    return '<div class="hrp-grid">' + PROFILES.map(function (profile) {
      var active = memoryState.profile === profile.id;
      return '<div class="hrp-card"><h3>' + escapeHtml(profile.name) + (active ? ' <span class="hrp-pill">Aktiv</span>' : '') + '</h3>' +
        '<p class="hrp-muted">' + escapeHtml(profile.detail) + '</p><button data-hrp-profile="' + profile.id + '" ' + (active ? 'disabled' : '') + '>Profil auswählen</button></div>';
    }).join('') + '</div><div class="hrp-warning">Profile sind in dieser Browser-Stufe HalDo-interne Präferenzen. Sie ändern weder WLAN noch Mobilfunk, VPN, DNS oder Betriebssystem-Routing.</div>';
  }

  function integrationsHtml() {
    var hub = H.DeviceHub && typeof H.DeviceHub.getSnapshot === 'function'
      ? H.DeviceHub.getSnapshot() : null;
    if (!hub) return '<div class="hrp-empty">Der gemeinsame HalDo Device Hub ist noch nicht geladen. Bitte Seite aktualisieren.</div>';
    var modules = hub.modules.map(function (item) {
      var badge = item.status.live ? 'Live-Status gemeldet' :
        item.status.status === 'ready' ? 'Bereit' :
        item.status.status === 'permission-required' ? 'Berechtigung erforderlich' :
        item.status.status === 'error' ? 'Fehler' :
        item.status.status === 'inventory-only' ? 'Nur Inventar' : 'Nicht verbunden';
      return '<div class="hrp-card hrp-device"><div><strong>' + escapeHtml(item.name) + '</strong> <span class="hrp-pill">' + escapeHtml(item.domain) + '</span>' +
        '<div class="hrp-muted">' + escapeHtml(item.description) + '</div>' +
        '<div class="hrp-muted">' + escapeHtml(item.status.summary) + '</div></div>' +
        '<div class="hrp-device-actions"><span class="hrp-pill">' + escapeHtml(badge) + '</span>' +
        (item.open ? '<button data-hrp-hub-open="' + escapeHtml(item.id) + '">App öffnen</button>' : '') + '</div></div>';
    }).join('');
    return '<div class="hrp-grid">' +
      '<div class="hrp-card"><div class="hrp-muted">Registrierte HalDo-Module</div><div class="hrp-value">' + hub.moduleCount + '</div><div class="hrp-sub">Apps im gemeinsamen Geräte-Hub</div></div>' +
      '<div class="hrp-card"><div class="hrp-muted">Vertrauenswürdige Adapter</div><div class="hrp-value">' + hub.adapterCount + '</div><div class="hrp-sub">Nur registrierte Adapter melden Fähigkeiten</div></div>' +
      '<div class="hrp-card"><div class="hrp-muted">Live-Statusmeldungen</div><div class="hrp-value">' + hub.liveModuleCount + '</div><div class="hrp-sub">Muss von einem echten Adapter belegt werden</div></div>' +
      '</div><div class="hrp-card"><h3>🤖 HalDo AI · KI · Jarvis · Cyborg · JavaScript</h3>' +
      '<p>Der gemeinsame Device Hub verbindet die Router-App mit K.I.T.T., Kamera-Verwaltung und weiteren HalDo-Modulen. Jarvis kann den gemeinsamen Gerätestatus lesen; Aktionsrechte bleiben pro Modul und Risiko getrennt.</p>' +
      '<div class="hrp-row">' +
      '<span class="hrp-pill">' + (hub.assistant.jarvis ? 'Jarvis verbunden' : 'Jarvis nicht geladen') + '</span>' +
      '<span class="hrp-pill">' + (hub.assistant.voiceHub ? 'Voice Hub verfügbar' : 'Voice Hub nicht verfügbar') + '</span>' +
      '<span class="hrp-pill">' + (hub.assistant.livingIdentity ? 'Living Identity aktivierbar' : 'Living Identity nicht geladen') + '</span>' +
      '<span class="hrp-pill">' + (hub.assistant.identityBridge ? 'Identity Bridge bereit' : 'Identity Bridge nicht geladen') + '</span></div>' +
      (hub.assistant.livingIdentity ? '<div class="hrp-row" style="margin-top:10px">' +
        '<button data-hrp-cyborg-activity="friendly">Cyborg: freundlich</button>' +
        '<button data-hrp-cyborg-activity="listening">Cyborg: zuhören</button>' +
        '<button data-hrp-cyborg-activity="thinking">Cyborg: denken</button>' +
        '<button data-hrp-cyborg-activity="speaking">Cyborg: sprechen</button></div>' : '') +
      '<div class="hrp-muted">Diese Schalter ändern nur den sichtbaren Avatar-Zustand. Sie vergeben keine Geräte-, Netzwerk- oder Systemrechte.</div></div>' +
      '<h3>Verknüpfte HalDo-Apps</h3>' + (modules || '<div class="hrp-empty">Noch keine weiteren App-Module registriert.</div>') +
      '<div class="hrp-warning">Ein Modul erscheint hier erst nach seinem echten Script-Start. „Verbunden“ bedeutet nicht automatisch, dass ein physisches Gerät gepaart ist. Live-Verbindungen benötigen zusätzlich authentifizierte Adapter.</div>' +
      '<div class="hrp-row"><button data-hrp-hub-refresh>Hub-Status aktualisieren</button></div>';
  }

  function diagnosticsHtml() {
    var capabilities = Core.getCapabilities();
    return '<div class="hrp-card"><h3>Erkannte technische Fähigkeiten</h3><div class="hrp-muted">Plattform-Hinweis: ' + escapeHtml(capabilities.platformHint) +
      ' · aktiver Adapter: ' + escapeHtml(capabilities.activeAdapter) + '</div>' + capabilityRows(capabilities) + '</div>' +
      '<div class="hrp-card"><h3>Native Adapter-Schnittstelle</h3><p class="hrp-muted">Registrierte Adapter: ' +
      escapeHtml(Core.getRegisteredAdapters().map(function (item) { return item.id + ' (' + item.platform + ')'; }).join(', ')) +
      '. Native Adapter müssen Messwerte mit Quelle, Zeitstempel und Berechtigungsstatus liefern. Ein Browser-Stub gilt nicht als Hardware-Nachweis.</p></div>';
  }

  function exportInventory() {
    memoryState.devices = sanitizeDevices(memoryState.devices);
    writeState({ devices: memoryState.devices, profile: memoryState.profile });
    var payload = { schemaVersion: 1, exportedAt: new Date().toISOString(), devices: memoryState.devices };
    var blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    var url = global.URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = 'haldo-router-ai-inventory.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    global.setTimeout(function () { global.URL.revokeObjectURL(url); }, 1000);
  }

  function normalizeImportedDevice(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var name = typeof raw.name === 'string' ? raw.name.trim() : '';
    var type = String(raw.type || '');
    var location = typeof raw.location === 'string' ? raw.location.trim() : '';
    var notes = typeof raw.notes === 'string' ? raw.notes.trim() : '';
    var manufacturer = typeof raw.manufacturer === 'string' ? raw.manufacturer.trim() : '';
    var model = typeof raw.model === 'string' ? raw.model.trim() : '';
    var connection = CONNECTION_TYPES.indexOf(raw.connection) !== -1 ? raw.connection : 'Unbekannt';
    var managementProtocol = MANAGEMENT_PROTOCOLS.indexOf(raw.managementProtocol) !== -1 ? raw.managementProtocol : 'Nicht festgelegt';
    if (!name || name.length > 80 || DEVICE_TYPES.indexOf(type) === -1 ||
        location.length > 80 || notes.length > 240 ||
        manufacturer.length > 80 || model.length > 80) return null;
    var managementUrl = '';
    try { managementUrl = safeManagementUrl(raw.managementUrl || raw.url || ''); }
    catch (_) { return null; }
    var id = typeof raw.id === 'string' && /^[a-zA-Z0-9_-]{1,80}$/.test(raw.id) ? raw.id : uid();
    return {
      id: id, name: name, type: type, location: location, notes: notes,
      manufacturer: manufacturer, model: model, connection: connection,
      managementProtocol: managementProtocol,
      parentId: typeof raw.parentId === 'string' ? raw.parentId.slice(0, 80) : '',
      managementUrl: managementUrl,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }

  async function importInventory(file) {
    if (!file) return;
    if (file.size > 1024 * 1024) {
      notify('Die JSON-Datei ist größer als 1 MiB und wurde nicht importiert.', 'warning');
      return;
    }
    try {
      var parsed = JSON.parse(await file.text());
      var records = Array.isArray(parsed) ? parsed : parsed && parsed.devices;
      if (!Array.isArray(records) || records.length > 250) throw new Error('Die Datei muss ein Gerätearray mit höchstens 250 Einträgen enthalten.');
      var next = memoryState.devices.slice();
      var importedEntries = [];
      var idMap = Object.create(null);
      var imported = 0;
      var skipped = 0;
      records.forEach(function (raw) {
        var item = normalizeImportedDevice(raw);
        if (!item) { skipped += 1; return; }
        var originalId = item.id;
        if (next.some(function (current) { return current.id === item.id; })) item.id = uid();
        if (originalId && !idMap[originalId]) idMap[originalId] = item.id;
        importedEntries.push({ item: item, sourceParentId: item.parentId });
        item.parentId = '';
        next.push(item);
        imported += 1;
      });
      importedEntries.forEach(function (entry) {
        var mappedParent = idMap[entry.sourceParentId] || entry.sourceParentId;
        var parent = next.find(function (item) { return item.id === mappedParent; });
        if (validParent(parent) && !wouldCreateCycle(entry.item.id, mappedParent, next)) entry.item.parentId = mappedParent;
      });
      if (next.length > 250) throw new Error('Das Inventar würde 250 Geräte überschreiten. Bitte entferne zuerst Einträge.');
      if (!writeState({ devices: next, profile: memoryState.profile })) {
        notify('Import konnte nicht lokal gespeichert werden.', 'error');
        return;
      }
      notify(imported + ' Gerät(e) importiert; ' + skipped + ' ungültige Einträge übersprungen. Unsichere Verwaltungsadressen und Zugangsdaten wurden nicht übernommen.', 'success');
      if (activeRoot && activeRoot.isConnected) {
        var tabButton = activeRoot.querySelector('[data-hrp-tab="devices"]');
        if (tabButton) tabButton.click();
      }
    } catch (error) {
      notify('JSON-Import fehlgeschlagen: ' + error.message, 'error');
    }
  }

  function mount(root) {
    if (!root || root.dataset.hrpMounted === 'true') return;
    root.dataset.hrpMounted = 'true';
    activeRoot = root;
    memoryState = readState();
    var tab = 'overview';
    var snapshot = null;
    var editingId = '';
    root.innerHTML = renderStyles() +
      '<div class="hrp"><div class="hrp-head"><div><div class="hrp-title">🌐 HalDo Router AI Pro Max Professional</div>' +
      '<div class="hrp-sub">Netzwerk · Geräteinventar · Router · Mesh · Mobilfunk · GPS · Sicherheit</div></div>' +
      '<span class="hrp-status" data-hrp-state>Netzwerkstatus wird gelesen …</span></div>' +
      '<div class="hrp-tabs" role="tablist">' +
      '<button class="hrp-tab" data-hrp-tab="overview" aria-selected="true">Übersicht</button>' +
      '<button class="hrp-tab" data-hrp-tab="devices" aria-selected="false">Meine Geräte</button>' +
      '<button class="hrp-tab" data-hrp-tab="profiles" aria-selected="false">Profile</button>' +
      '<button class="hrp-tab" data-hrp-tab="integrations" aria-selected="false">HalDo AI · Geräte-Hub</button>' +
      '<button class="hrp-tab" data-hrp-tab="diagnostics" aria-selected="false">Fähigkeiten & Diagnose</button></div>' +
      '<div class="hrp-tabpanel" data-hrp-panel></div></div>';

    function render() {
      if (!root.isConnected) return;
      var panel = root.querySelector('[data-hrp-panel]');
      if (tab === 'devices') panel.innerHTML = devicesHtml(editingId);
      else if (tab === 'profiles') panel.innerHTML = profilesHtml();
      else if (tab === 'diagnostics') panel.innerHTML = diagnosticsHtml();
      else if (tab === 'integrations') panel.innerHTML = integrationsHtml();
      else if (snapshot) panel.innerHTML = overviewHtml(snapshot, Core.recommend(snapshot, memoryState.profile), Core.getCapabilities());
      root.querySelectorAll('[data-hrp-tab]').forEach(function (button) {
        button.setAttribute('aria-selected', String(button.dataset.hrpTab === tab));
      });
      var state = root.querySelector('[data-hrp-state]');
      if (state && snapshot) state.textContent = snapshot.browserOnline === true ? 'Browser online · Internet ungeprüft' :
        snapshot.browserOnline === false ? 'Browser offline' : 'Netzwerkstatus unbekannt';
    }
    async function refresh() {
      snapshot = await Core.getSnapshot();
      render();
    }

    root.addEventListener('click', async function (event) {
      var button = event.target.closest('button');
      if (!button) return;
      if (button.dataset.hrpTab) { tab = button.dataset.hrpTab; render(); return; }
      if (button.dataset.hrpHubOpen && H.DeviceHub && typeof H.DeviceHub.openModule === 'function') {
        if (!H.DeviceHub.openModule(button.dataset.hrpHubOpen)) notify('Die App ist noch nicht startbereit.', 'warning');
        return;
      }
      if (button.dataset.hrpCyborgActivity && H.AIDeviceBridge && typeof H.AIDeviceBridge.setCyborgActivity === 'function') {
        var applied = H.AIDeviceBridge.setCyborgActivity(button.dataset.hrpCyborgActivity);
        notify(applied ? 'HalDo Cyborg: ' + button.dataset.hrpCyborgActivity : 'Living Identity konnte den Zustand nicht setzen.', applied ? 'success' : 'warning');
        return;
      }
      if (button.hasAttribute('data-hrp-hub-refresh')) { render(); notify('HalDo Device Hub aktualisiert.', 'info'); return; }
      if (button.hasAttribute('data-hrp-refresh')) { await refresh(); notify('Browser-Netzwerkstatus aktualisiert. Keine Systemeinstellung geändert.', 'info'); return; }
      if (button.hasAttribute('data-hrp-location')) {
        var result = root.querySelector('[data-hrp-location-result]');
        if (!global.navigator.geolocation) { result.textContent = 'Geolocation wird von diesem Gerät/Browser nicht angeboten.'; return; }
        result.textContent = 'Standortfreigabe wird angefragt …';
        global.navigator.geolocation.getCurrentPosition(function (position) {
          result.textContent = 'Standort nur in dieser Sitzung: ' + position.coords.latitude.toFixed(5) + ', ' + position.coords.longitude.toFixed(5) + ' · Genauigkeit ca. ' + Math.round(position.coords.accuracy) + ' m';
        }, function (error) {
          result.textContent = 'Standort nicht verfügbar: ' + (error && error.message ? error.message : 'Berechtigung abgelehnt oder Fehler');
        }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
        return;
      }
      if (button.dataset.hrpProfile) {
        memoryState.profile = button.dataset.hrpProfile;
        if (!writeState(memoryState)) notify('Profil konnte nicht dauerhaft gespeichert werden; es gilt nur vorübergehend.', 'warning');
        else notify('HalDo-Profil lokal gespeichert. Das Betriebssystemnetzwerk bleibt unverändert.', 'success');
        tab = 'profiles'; render(); return;
      }
      if (button.dataset.hrpEdit) {
        var device = memoryState.devices.find(function (item) { return item.id === button.dataset.hrpEdit; });
        if (!device) return;
        editingId = device.id;
        render();
        var form = root.querySelector('[data-hrp-device-form]');
        form.elements.id.value = device.id;
        form.elements.name.value = device.name;
        form.elements.type.value = device.type;
        form.elements.location.value = device.location || '';
        form.elements.manufacturer.value = device.manufacturer || '';
        form.elements.model.value = device.model || '';
        form.elements.connection.value = device.connection || 'Unbekannt';
        form.elements.managementProtocol.value = device.managementProtocol || 'Nicht festgelegt';
        form.elements.parentId.value = device.parentId || '';
        form.elements.url.value = device.managementUrl || '';
        form.elements.notes.value = device.notes || '';
        form.querySelector('[data-hrp-save]').textContent = 'Änderungen speichern';
        form.querySelector('[data-hrp-cancel-edit]').hidden = false;
        form.scrollIntoView({ block: 'nearest' });
        return;
      }
      if (button.dataset.hrpCancelEdit !== undefined) { editingId = ''; render(); return; }
      if (button.dataset.hrpDelete) {
        if (!global.confirm('Dieses Gerät aus deinem lokalen HalDo-Inventar entfernen? Zugeordnete Geräte bleiben erhalten und verlieren nur diese Elternzuordnung.')) return;
        var removedId = button.dataset.hrpDelete;
        var remaining = memoryState.devices.filter(function (item) { return item.id !== removedId; });
        remaining.forEach(function (item) { if (item.parentId === removedId) item.parentId = ''; });
        if (!writeState({ devices: remaining, profile: memoryState.profile })) notify('Entfernen konnte nicht gespeichert werden.', 'error');
        editingId = '';
        tab = 'devices'; render(); return;
      }
      if (button.hasAttribute('data-hrp-export')) { exportInventory(); return; }
      if (button.dataset.hrpManage) {
        var target = memoryState.devices.find(function (item) { return item.id === button.dataset.hrpManage; });
        if (target && target.managementUrl) global.open(target.managementUrl, '_blank', 'noopener,noreferrer');
      }
    });

    root.addEventListener('change', function (event) {
      if (event.target.matches('[data-hrp-import]')) {
        importInventory(event.target.files && event.target.files[0]);
        event.target.value = '';
      }
    });

    root.addEventListener('submit', function (event) {
      if (!event.target.matches('[data-hrp-device-form]')) return;
      event.preventDefault();
      var form = event.target;
      var name = String(form.elements.name.value || '').trim();
      var type = String(form.elements.type.value || '');
      var location = String(form.elements.location.value || '').trim();
      var manufacturer = String(form.elements.manufacturer.value || '').trim();
      var model = String(form.elements.model.value || '').trim();
      var connection = String(form.elements.connection.value || 'Unbekannt');
      var managementProtocol = String(form.elements.managementProtocol.value || 'Nicht festgelegt');
      var parentId = String(form.elements.parentId.value || '');
      var notes = String(form.elements.notes.value || '').trim();
      var next = memoryState.devices.slice();
      var id = editingId || uid();
      var previous = next.find(function (item) { return item.id === id; });
      if (!previous && next.length >= 250) {
        notify('Das lokale Inventar ist auf 250 Geräte begrenzt. Bitte exportiere oder entferne zuerst Einträge.', 'warning');
        return;
      }
      if (!name || name.length > 80 || DEVICE_TYPES.indexOf(type) === -1 ||
          location.length > 80 || manufacturer.length > 80 || model.length > 80 ||
          CONNECTION_TYPES.indexOf(connection) === -1 ||
          MANAGEMENT_PROTOCOLS.indexOf(managementProtocol) === -1 || notes.length > 240) {
        notify('Bitte überprüfe Gerätename, Gerätetyp, Verbindung, Verwaltungsprotokoll und Feldlängen.', 'warning');
        return;
      }
      var parent = parentId ? next.find(function (item) { return item.id === parentId; }) : null;
      if (parentId && (!validParent(parent) || wouldCreateCycle(id, parentId, next))) {
        notify('Die Elternzuordnung ist ungültig oder würde eine Schleife in der Gerätetopologie erzeugen.', 'warning');
        return;
      }
      var managementUrl;
      try { managementUrl = safeManagementUrl(form.elements.url.value); }
      catch (error) { notify(error.message, 'error'); return; }

      var entry = {
        id: id, name: name, type: type, location: location, notes: notes,
        manufacturer: manufacturer, model: model, connection: connection,
        managementProtocol: managementProtocol, parentId: parentId,
        managementUrl: managementUrl,
        createdAt: previous ? previous.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      if (previous) next = next.map(function (item) { return item.id === id ? entry : item; });
      else next.unshift(entry);
      if (!writeState({ devices: next, profile: memoryState.profile })) {
        notify('Speichern fehlgeschlagen. Prüfe den lokalen Browser-Speicher.', 'error');
        return;
      }
      editingId = '';
      tab = 'devices';
      render();
      notify(previous ? 'Gerätedaten lokal aktualisiert.' : 'Gerät im lokalen Inventar gespeichert.', 'success');
    });

    function onNetworkChange() { refresh(); }
    if (unsubscribe) unsubscribe();
    unsubscribe = Core.subscribe(onNetworkChange);
    if (!storageAvailable) notify('Lokaler Speicher ist nicht verfügbar; Änderungen können verloren gehen.', 'warning');
    refresh();
  }

  H.RouterAIPro = {
    version: '1.0.0',
    open: openWindow,
    getInventory: function () {
      memoryState = readState();
      if (storageAvailable) writeState({ devices: memoryState.devices, profile: memoryState.profile });
      return memoryState.devices.slice();
    },
    getProfile: function () { return readState().profile; }
  };

  if (H.DeviceHub && typeof H.DeviceHub.registerModule === 'function') {
    H.DeviceHub.registerModule({
      id: 'router-ai-pro',
      name: 'HalDo Router AI Pro Max Professional',
      domain: 'network',
      version: '1.0.0',
      description: 'Lokales Netzwerk- und Geräteinventar; native Router-/WLAN-Verbindungen erst nach Pairing und Adapterfreigabe.',
      getStatus: function () {
        var snapshot = Core.getSnapshot();
        var caps = Core.getCapabilities();
        return {
          status: 'inventory-only',
          source: snapshot.source || 'browser',
          observedAt: snapshot.observedAt || new Date().toISOString(),
          summary: 'Lokales Netzwerkprofil vorhanden; Internet, Routersteuerung und Geräteverbindungen sind nicht live verifiziert.',
          live: false,
          capabilities: Object.keys(caps.items || {}).filter(function (key) {
            return caps.items[key] && caps.items[key].status === 'supported';
          })
        };
      },
      open: openWindow
    });
  }

  var appId = 'router-ai-pro';
  var title = 'HalDo Router AI Pro Max Professional';
  if (H.Registry && Array.isArray(H.Registry.featured) &&
      !H.Registry.featured.some(function (item) { return item && item.id === appId; })) {
    H.Registry.featured.push({ id: appId, n: title, i: '🌐' });
  }
  if (H.Master && typeof H.Master.getCategoryApps === 'function') {
    var previousCategoryApps = H.Master.getCategoryApps;
    H.Master.getCategoryApps = function (key) {
      var entries = previousCategoryApps.apply(this, arguments) || [];
      if (key !== 'N' || entries.some(function (entry) { return entry && entry.id === appId; })) return entries;
      return entries.concat([{ id: appId, name: title, icon: '🌐' }]);
    };
  }
  if (typeof H.Launch === 'function') {
    var previousLaunch = H.Launch;
    H.Launch = function (app) {
      if (app && app.id === appId) return H.RouterAIPro.open();
      return previousLaunch.apply(this, arguments);
    };
  } else {
    console.error('[HalDo Router AI] HalDo.Launch fehlt; Modul bleibt registriert, aber nicht startbar.');
  }
  console.info('[HalDo Router AI] Browser module loaded. Native hardware features remain gated by adapters.');
})(window, document);
