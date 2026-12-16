/* HalDo Überwachungskamera AI Pro Max — authorized camera inventory.
 * No recording, face recognition, live discovery or RTSP playback is claimed in this browser module.
 */
(function (global, document) {
  'use strict';
  var H = global.HalDo = global.HalDo || {};
  if (!H.Win || !H.Store || H.SecurityCameraAI) return;

  var APP_ID = 'security-camera-ai-pro';
  var APP_NAME = 'HalDo Überwachungskamera AI Pro Max';
  var STORAGE_KEY = 'haldo.security-camera.v1';
  var PROTOCOLS = ['ONVIF Profile T', 'ONVIF Profile M', 'RTSP (Gateway erforderlich)', 'HLS / WebRTC Gateway', 'Hersteller-API', 'Noch unbekannt'];
  var state = { cameras: [] };
  var root = null, activeTab = 'overview';

  function clean(value, max) {
    return String(value == null ? '' : value).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max || 160);
  }
  function uid() { return 'cam-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char];
    });
  }
  function safeManagementUrl(value) {
    var raw = String(value || '').trim();
    if (!raw) return '';
    if (raw.length > 300) throw new Error('Kamera-Adresse ist zu lang.');
    var url;
    try { url = new URL(raw); } catch (_) { throw new Error('Bitte eine vollständige HTTP(S)-Verwaltungsadresse eintragen.'); }
    if (['http:', 'https:'].indexOf(url.protocol) < 0 || url.username || url.password || url.search || url.hash) {
      throw new Error('Nur HTTP(S) ohne eingebettete Zugangsdaten, Query-Token oder Fragmente sind erlaubt.');
    }
    return url.origin + url.pathname.replace(/\/+$/, '');
  }
  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var name = clean(raw.name, 70), vendor = clean(raw.vendor, 70), model = clean(raw.model, 70);
    var site = clean(raw.site, 70), notes = clean(raw.notes, 180);
    var protocol = String(raw.protocol || '');
    if (!name || PROTOCOLS.indexOf(protocol) < 0 || vendor.length > 70 || model.length > 70 || site.length > 70 || notes.length > 180) return null;
    var managementUrl = '';
    try { managementUrl = safeManagementUrl(raw.managementUrl || ''); } catch (_) { return null; }
    return {
      id: /^[a-zA-Z0-9_-]{1,80}$/.test(String(raw.id || '')) ? String(raw.id) : uid(),
      name: name, vendor: vendor, model: model, site: site, notes: notes,
      protocol: protocol, managementUrl: managementUrl,
      status: 'inventory-only',
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }
  function readState() {
    try {
      var parsed = JSON.parse(global.localStorage.getItem(STORAGE_KEY) || '{}');
      var cameras = Array.isArray(parsed.cameras) ? parsed.cameras.map(normalize).filter(Boolean).slice(0, 100) : [];
      var seen = Object.create(null);
      cameras.forEach(function (camera) { if (seen[camera.id]) camera.id = uid(); seen[camera.id] = true; });
      state = { cameras: cameras };
    } catch (error) {
      state = { cameras: [] };
      console.warn('[HalDo Kamera AI] Lokales Inventar nicht lesbar:', error);
    }
    return state;
  }
  function writeState(next) {
    state = next;
    try { global.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); return true; }
    catch (error) { console.warn('[HalDo Kamera AI] Speichern fehlgeschlagen:', error); return false; }
  }
  function notify(message, type) {
    if (H.Toast && typeof H.Toast.show === 'function') H.Toast.show(message, 3000, type || 'info');
    else if (H.Notify && typeof H.Notify === 'function') H.Notify(message, type || 'info');
  }
  function open() {
    if (!H.Win || typeof H.Win.open !== 'function') return false;
    var id = 'haldo-camera-ai-' + Date.now().toString(36);
    H.Win.open('📹 ' + APP_NAME, '<div id="' + id + '" class="hcam-host"></div>', {w: 1060, h: 780});
    global.setTimeout(function () { mount(document.getElementById(id)); }, 80);
    return true;
  }
  function styles() {
    return '<style>.hcam{font:14px/1.5 system-ui,sans-serif;color:#eaf1ff}.hcam *{box-sizing:border-box}.hcam-head{padding:16px;border:1px solid #53648a66;border-radius:16px;background:linear-gradient(130deg,#152743,#14132d);display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap}.hcam-title{font-size:20px;font-weight:800}.hcam-muted{color:#aab8d3;font-size:12px}.hcam-tabs{display:flex;gap:7px;flex-wrap:wrap;margin:12px 0}.hcam button,.hcam input,.hcam select,.hcam textarea{font:inherit}.hcam button{cursor:pointer;border:1px solid #52678b;background:#172641;color:#eff5ff;border-radius:10px;padding:8px 11px}.hcam button.primary{background:#705723;border-color:#d6b965}.hcam button.danger{border-color:#a45c5c;color:#ffbaba}.hcam-tab[aria-selected=true]{background:#705723}.hcam-card{background:#111c33;border:1px solid #52678b66;border-radius:14px;padding:14px;margin:9px 0}.hcam-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}.hcam-label{display:block;color:#aab8d3;font-size:12px;margin:8px 0 3px}.hcam-field{width:100%;background:#091327;color:#f2f5fc;border:1px solid #52678b;border-radius:9px;padding:9px}.hcam-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.hcam-pill{font-size:11px;border:1px solid #607194;border-radius:99px;padding:3px 8px}.hcam-warning{padding:11px;border:1px solid #ad8b4b66;background:#392f1c66;border-radius:12px;color:#f1dba8;margin:10px 0}.hcam-empty{padding:18px;text-align:center;border:1px dashed #53648a;border-radius:12px;color:#aab8d3}.hcam-list{display:grid;gap:8px}@media(max-width:600px){.hcam-head{align-items:flex-start}.hcam-tabs button{flex:1 1 43%}}</style>';
  }
  function inventoryHtml() {
    var list = state.cameras.length ? state.cameras.map(function (camera) {
      return '<div class="hcam-card"><div class="hcam-row"><strong>' + escapeHtml(camera.name) + '</strong><span class="hcam-pill">Nur Inventar</span></div>' +
        '<div>' + escapeHtml([camera.vendor, camera.model].filter(Boolean).join(' · ') || 'Hersteller/Modell unbekannt') + '</div>' +
        '<div class="hcam-muted">' + escapeHtml(camera.site || 'Kein Standort') + ' · ' + escapeHtml(camera.protocol) + '</div>' +
        (camera.managementUrl ? '<div class="hcam-muted">' + escapeHtml(camera.managementUrl) + '</div><button data-manage-camera="' + escapeHtml(camera.id) + '">Verwaltungsseite öffnen</button>' : '') +
        (camera.notes ? '<div class="hcam-muted">' + escapeHtml(camera.notes) + '</div>' : '') +
        '<div class="hcam-row"><button data-edit-camera="' + escapeHtml(camera.id) + '">Bearbeiten</button><button class="danger" data-delete-camera="' + escapeHtml(camera.id) + '">Entfernen</button></div></div>';
    }).join('') : '<div class="hcam-empty">Noch keine autorisierten Kameras eingetragen.</div>';
    return '<div class="hcam-card"><h3>Eigene oder ausdrücklich autorisierte Kamera hinzufügen</h3><form data-camera-form><input type="hidden" name="id">' +
      '<label class="hcam-label">Kameraname *</label><input class="hcam-field" name="name" maxlength="70" required placeholder="z. B. Haustür Kamera">' +
      '<div class="hcam-grid"><div><label class="hcam-label">Hersteller</label><input class="hcam-field" name="vendor" maxlength="70"></div><div><label class="hcam-label">Modell</label><input class="hcam-field" name="model" maxlength="70"></div><div><label class="hcam-label">Standort</label><input class="hcam-field" name="site" maxlength="70" placeholder="z. B. Einfahrt"></div></div>' +
      '<label class="hcam-label">Geplantes / dokumentiertes Protokoll</label><select class="hcam-field" name="protocol">' + PROTOCOLS.map(function (item) { return '<option>' + escapeHtml(item) + '</option>'; }).join('') + '</select>' +
      '<label class="hcam-label">Verwaltungsadresse ohne Zugangsdaten (optional)</label><input class="hcam-field" name="managementUrl" type="url" maxlength="300" placeholder="https://camera.local">' +
      '<label class="hcam-label">Notiz</label><textarea class="hcam-field" name="notes" rows="2" maxlength="180"></textarea>' +
      '<div class="hcam-row" style="margin-top:9px"><button class="primary" type="submit">Kamera speichern</button><button type="button" data-cancel-camera hidden>Abbrechen</button></div></form>' +
      '<div class="hcam-muted">Speichert nur Metadaten. Keine Passwörter, Streams, Videoaufnahmen oder Schlüssel in diesem Browser-Inventar ablegen.</div></div>' +
      '<h3>Kameras (' + state.cameras.length + ')</h3><div class="hcam-list">' + list + '</div>';
  }
  function overviewHtml() {
    return '<div class="hcam-grid">' +
      '<div class="hcam-card"><div class="hcam-muted">Kameras im lokalen Inventar</div><div style="font-size:24px;font-weight:800">' + state.cameras.length + '</div></div>' +
      '<div class="hcam-card"><div class="hcam-muted">Live-Streams</div><div style="font-size:24px;font-weight:800">0</div><div class="hcam-muted">Noch kein Stream-Gateway verbunden</div></div>' +
      '<div class="hcam-card"><div class="hcam-muted">Aufzeichnung</div><div style="font-size:24px;font-weight:800">Nicht aktiv</div><div class="hcam-muted">Keine Videoaufzeichnung in dieser Browser-Version</div></div>' +
      '</div><div class="hcam-card"><h3>🧠 HalDo AI · Kamera-Hub</h3><p>Die App kann später autorisierte Kameraadapter, ONVIF-Metadaten, Ereignisse und gesicherte Stream-Gateways verbinden. Automatische Erkennung, Bewegungserkennung, Objektanalyse und Aufzeichnung sind noch nicht implementiert.</p>' +
      '<div class="hcam-row"><span class="hcam-pill">' + (H.DeviceHub ? 'Device Hub verbunden' : 'Device Hub nicht geladen') + '</span><span class="hcam-pill">' + (H.Jarvis ? 'Jarvis verfügbar' : 'Jarvis nicht geladen') + '</span><span class="hcam-pill">' + (H.LivingIdentity ? 'Cyborg / Living Identity' : 'Cyborg-Visual nicht geladen') + '</span></div>' +
      '<div class="hcam-muted">HalDo Cyborg ist hier nur die visuelle Assistenzpräsenz. Kamera-Zugriff, Streams und Aufzeichnung benötigen getrennte Rechte.</div></div>' +
      '<div class="hcam-warning">Datenschutz: Nur eigene oder ausdrücklich autorisierte Kameras verwalten. Sichtbare Hinweise, Zugriffsrechte, kurze Aufbewahrung und ein klarer Aufnahmebereich gehören zur späteren Freigabe. Gesichtserkennung oder verdeckte Aufzeichnung ist hier nicht enthalten.</div>';
  }
  function integrationsHtml() {
    return '<div class="hcam-card"><h3>Kompatibilität und sichere Integration</h3><div class="hcam-list">' +
      '<div><strong>ONVIF Profile T</strong><div class="hcam-muted">Bevorzugter Integrationspfad für moderne IP-Streams, Ereignisse und Gerätefunktionen – nur bei bestätigter Geräte-Konformität.</div></div>' +
      '<div><strong>ONVIF Profile M</strong><div class="hcam-muted">Optionale Metadaten- und Ereignisschnittstelle für kompatible Kamera-/Analytics-Systeme.</div></div>' +
      '<div><strong>RTSP</strong><div class="hcam-muted">Ein Browser spielt RTSP nicht nativ ab. Ein separat gehärtetes Gateway kann später RTSP kontrolliert in WebRTC/HLS übersetzen.</div></div>' +
      '<div><strong>HalDo Router AI</strong><div class="hcam-muted">Lokales Geräteinventar und spätere Router-/VLAN-/WLAN-Verbindungen; kein automatischer Netzwerk-Scan.</div></div>' +
      '<div><strong>HalDo Car K.I.T.T.</strong><div class="hcam-muted">Dashcams oder autorisierte Fahrzeugkameras nur über einen separaten Adapter und bei geparktem Fahrzeug verwalten.</div></div>' +
      '</div></div>';
  }
  function mount(element) {
    if (!element || element.dataset.hcamMounted === 'true') return;
    element.dataset.hcamMounted = 'true'; root = element; readState();
    root.innerHTML = styles() + '<div class="hcam"><div class="hcam-head"><div><div class="hcam-title">📹 ' + APP_NAME + '</div><div class="hcam-muted">Autorisierte Kameras · ONVIF · sicherer Stream-Hub · HalDo AI</div></div><span class="hcam-pill">Metadaten-Inventar · keine Live-Streams</span></div>' +
      '<div class="hcam-tabs"><button class="hcam-tab" data-tab="overview" aria-selected="true">Übersicht</button><button class="hcam-tab" data-tab="inventory" aria-selected="false">Meine Kameras</button><button class="hcam-tab" data-tab="integrations" aria-selected="false">Verbindungen</button></div><div data-panel></div></div>';
    function render() {
      if (!root || !root.isConnected) return;
      root.querySelector('[data-panel]').innerHTML = activeTab === 'inventory' ? inventoryHtml() : activeTab === 'integrations' ? integrationsHtml() : overviewHtml();
      root.querySelectorAll('[data-tab]').forEach(function (button) { button.setAttribute('aria-selected', String(button.dataset.tab === activeTab)); });
    }
    root.addEventListener('click', function (event) {
      var button = event.target.closest('button'); if (!button) return;
      if (button.dataset.tab) { activeTab = button.dataset.tab; render(); return; }
      if (button.dataset.manageCamera) {
        var camera = state.cameras.find(function (item) { return item.id === button.dataset.manageCamera; });
        if (camera && camera.managementUrl) global.open(camera.managementUrl, '_blank', 'noopener,noreferrer');
      }
      if (button.dataset.editCamera) {
        var item = state.cameras.find(function (entry) { return entry.id === button.dataset.editCamera; });
        if (!item) return;
        render();
        var form = root.querySelector('[data-camera-form]');
        form.elements.id.value = item.id; form.elements.name.value = item.name; form.elements.vendor.value = item.vendor;
        form.elements.model.value = item.model; form.elements.site.value = item.site; form.elements.protocol.value = item.protocol;
        form.elements.managementUrl.value = item.managementUrl; form.elements.notes.value = item.notes;
        form.querySelector('[data-cancel-camera]').hidden = false;
        form.scrollIntoView({block:'nearest'});
      }
      if (button.dataset.cancelCamera !== undefined) render();
      if (button.dataset.deleteCamera) {
        if (!global.confirm('Kamera aus dem lokalen Inventar entfernen?')) return;
        state.cameras = state.cameras.filter(function (camera) { return camera.id !== button.dataset.deleteCamera; });
        writeState(state); render();
      }
    });
    root.addEventListener('submit', function (event) {
      if (!event.target.matches('[data-camera-form]')) return;
      event.preventDefault();
      var form = event.target, managementUrl = '';
      try { managementUrl = safeManagementUrl(form.elements.managementUrl.value); }
      catch (error) { notify(error.message, 'error'); return; }
      var id = String(form.elements.id.value || '');
      var previous = state.cameras.find(function (item) { return item.id === id; });
      var record = normalize({
        id: id || uid(), name: form.elements.name.value, vendor: form.elements.vendor.value,
        model: form.elements.model.value, site: form.elements.site.value, protocol: form.elements.protocol.value,
        managementUrl: managementUrl, notes: form.elements.notes.value,
        createdAt: previous && previous.createdAt
      });
      if (!record) { notify('Bitte Kameraname und Protokoll prüfen.', 'warning'); return; }
      if (!previous && state.cameras.length >= 100) { notify('Maximal 100 Kameras im lokalen Inventar.', 'warning'); return; }
      if (previous) state.cameras = state.cameras.map(function (item) { return item.id === id ? record : item; });
      else state.cameras.unshift(record);
      if (!writeState(state)) { notify('Kamera konnte nicht gespeichert werden.', 'error'); return; }
      notify(previous ? 'Kameraprofil aktualisiert.' : 'Kamera im lokalen Inventar gespeichert.', 'success'); render();
    });
    render();
  }
  function getStatus() {
    readState();
    return {
      status: 'inventory-only', source: APP_ID, observedAt: new Date().toISOString(),
      summary: state.cameras.length + ' autorisierte Kamera-Profile; 0 Live-Streams, keine Aufzeichnung und keine automatische Erkennung.',
      live: false, capabilities: ['camera-inventory', 'protocol-notes', 'management-link-validation']
    };
  }
  H.SecurityCameraAI = {
    version: '1.0.0', id: APP_ID, name: APP_NAME, open: open, getStatus: getStatus,
    getCameras: function () { readState(); return state.cameras.slice(); }
  };
  if (H.DeviceHub && typeof H.DeviceHub.registerModule === 'function') {
    H.DeviceHub.registerModule({
      id: APP_ID, name: APP_NAME, domain: 'security-camera', version: '1.0.0',
      description: 'Autorisierte Kamera-Metadaten und Protokollinventar; Live-Streams benötigen ein gesichertes Gateway.',
      getStatus: getStatus, open: open
    });
  }
  if (H.Registry && Array.isArray(H.Registry.featured) && !H.Registry.featured.some(function (item) { return item && item.id === APP_ID; })) {
    H.Registry.featured.push({id: APP_ID, n: APP_NAME, i: '📹'});
  }
  if (H.Master && typeof H.Master.getCategoryApps === 'function') {
    var previousCategoryApps = H.Master.getCategoryApps;
    H.Master.getCategoryApps = function (key) {
      var items = previousCategoryApps.apply(this, arguments) || [];
      if (key !== 'R' || items.some(function (item) { return item && item.id === APP_ID; })) return items;
      return items.concat([{id:APP_ID, name:APP_NAME, icon:'📹'}]);
    };
  }
  if (typeof H.Launch === 'function') {
    var previousLaunch = H.Launch;
    H.Launch = function (app) {
      if (app && app.id === APP_ID) return H.SecurityCameraAI.open();
      return previousLaunch.apply(this, arguments);
    };
  }
  if (H.Jarvis && typeof H.Jarvis.registerSkill === 'function') {
    try {
      H.Jarvis.registerSkill({
        id: 'security-camera-inventory', name: 'Kamera-Inventar lesen',
        description: 'Liest nur Anzahl und Status lokal gespeicherter autorisierter Kameraprofile. Kein Stream-Zugriff.',
        permission: 'camera.read', run: function () { return H.SecurityCameraAI.getStatus().summary; }
      });
    } catch (error) { console.warn('[HalDo Kamera AI] Jarvis-Skill nicht registriert:', error); }
  }
  if (H.AppVoice && typeof H.AppVoice.command === 'function') {
    try {
      H.AppVoice.command('security-camera-status', ['kamera inventar status', 'überwachungskamera status', 'kameras status'], function () {
        return H.SecurityCameraAI.getStatus().summary;
      });
    } catch (_) {}
  }
  console.info('[HalDo Kamera AI] Authorized camera inventory registered; live video remains gated.');
})(window, document);
