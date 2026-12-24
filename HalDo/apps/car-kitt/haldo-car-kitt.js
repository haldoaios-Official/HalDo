/* HalDo Car K.I.T.T. AI Pro Max — browser foundation and safe vehicle companion.
 * The browser version stores user-entered vehicle profiles and service notes only.
 * Live vehicle telemetry and actuation require a trusted native/OEM/OBD adapter.
 */
(function (global, document) {
  'use strict';
  var H = global.HalDo = global.HalDo || {};
  if (!H.Win || !H.Store || H.CarKITT) return;

  var APP_ID = 'car-kitt-ai-pro';
  var APP_NAME = 'HalDo Car K.I.T.T. AI Pro Max';
  var STORAGE_KEY = 'haldo.car-kitt.v1';
  var SERVICE_TYPES = ['Inspektion', 'Öl / Filter', 'Reifen', 'Bremsen', 'Batterie', 'HU / AU', 'Reparatur', 'Sonstiges'];
  var root = null;
  var windowId = '';
  var activeTab = 'cockpit';
  var state = { vehicles: [], service: [] };

  function clean(value, max) {
    return String(value == null ? '' : value).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max || 160);
  }
  function uid() { return 'car-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char];
    });
  }
  function readState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      var parsed = raw ? JSON.parse(raw) : {};
      var vehicles = Array.isArray(parsed.vehicles) ? parsed.vehicles.map(normalizeVehicle).filter(Boolean).slice(0, 25) : [];
      var ids = Object.create(null);
      vehicles.forEach(function (item) { if (ids[item.id]) item.id = uid(); ids[item.id] = true; });
      var service = Array.isArray(parsed.service) ? parsed.service.map(normalizeService).filter(Boolean).slice(0, 500) : [];
      service = service.filter(function (entry) { return vehicles.some(function (vehicle) { return vehicle.id === entry.vehicleId; }); });
      state = { vehicles: vehicles, service: service };
    } catch (error) {
      state = { vehicles: [], service: [] };
      console.warn('[HalDo K.I.T.T.] Lokales Inventar nicht lesbar:', error);
    }
    return state;
  }
  function writeState(next) {
    state = next;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return true;
    } catch (error) {
      console.warn('[HalDo K.I.T.T.] Speichern fehlgeschlagen:', error);
      return false;
    }
  }
  function normalizeVehicle(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var name = clean(raw.name, 60), make = clean(raw.make, 60), model = clean(raw.model, 60);
    var year = Number(raw.year || 0);
    var notes = clean(raw.notes, 220);
    if (!name || make.length > 60 || model.length > 60 || (year && (!Number.isInteger(year) || year < 1950 || year > new Date().getFullYear() + 1))) return null;
    return {
      id: /^[a-zA-Z0-9_-]{1,80}$/.test(String(raw.id || '')) ? String(raw.id) : uid(),
      name: name, make: make, model: model, year: year || null,
      notes: notes,
      connection: 'not-connected',
      telemetry: 'not-available',
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
    };
  }
  function normalizeService(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var date = String(raw.date || '');
    var type = String(raw.type || '');
    var notes = clean(raw.notes, 240);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || SERVICE_TYPES.indexOf(type) < 0 || !notes) return null;
    return {
      id: /^[a-zA-Z0-9_-]{1,80}$/.test(String(raw.id || '')) ? String(raw.id) : uid(),
      vehicleId: String(raw.vehicleId || '').slice(0, 80),
      date: date, type: type, notes: notes,
      createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString()
    };
  }
  function notify(message, type) {
    if (H.Toast && typeof H.Toast.show === 'function') H.Toast.show(message, 3000, type || 'info');
    else if (H.Notify && typeof H.Notify === 'function') H.Notify(message, type || 'info');
  }
  function open() {
    if (!H.Win || typeof H.Win.open !== 'function') return false;
    windowId = 'haldo-kitt-' + Date.now().toString(36);
    H.Win.open('🚗 ' + APP_NAME, '<div id="' + windowId + '" class="hkitt-host"></div>', {w: 1080, h: 800});
    global.setTimeout(function () { mount(document.getElementById(windowId)); }, 80);
    return true;
  }
  function styles() {
    return '<style>' +
      '.hkitt{font:14px/1.5 system-ui,sans-serif;color:#eaf1ff;height:100%;min-height:0}.hkitt *{box-sizing:border-box}' +
      '.hkitt-shell{height:100%;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr);overflow:hidden}.hkitt-head{padding:10px 14px;border:1px solid #6e80a866;border-radius:14px;background:linear-gradient(110deg,#142443,#10172d);display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.hkitt-layout{display:grid;grid-template-columns:205px minmax(0,1fr) 245px;min-height:0;height:100%;overflow:hidden}' +
      '.hkitt-title{font-size:18px;font-weight:850}.hkitt-muted{color:#aab8d3;font-size:12px}.hkitt-nav{min-width:0;overflow:auto;padding:12px 10px;border-right:1px solid #61739a55;background:rgba(9,19,39,.32)}.hkitt-nav-item{display:flex;flex-direction:column;gap:2px;width:100%;margin:0 0 7px;padding:10px 11px;text-align:left;border-color:transparent!important;background:transparent!important}.hkitt-nav-item[aria-selected=true]{background:linear-gradient(110deg,rgba(136,103,39,.38),rgba(36,58,87,.66))!important;border-color:#d6b96577!important;box-shadow:inset 3px 0 #d6b965}.hkitt-nav-label{font-size:13px;font-weight:800}.hkitt-nav-sub{font-size:10px;color:#aab8d3}.hkitt-main{min-width:0;min-height:0;overflow:auto;padding:12px 14px 20px;overscroll-behavior:contain}.hkitt-context{min-width:0;min-height:0;overflow:auto;padding:12px 10px;border-left:1px solid #61739a55;background:rgba(9,19,39,.24)}.hkitt-context-card,.hkitt-context-note{padding:12px;border:1px solid #52678b66;border-radius:13px;background:linear-gradient(145deg,rgba(21,39,67,.85),rgba(13,25,46,.8));margin:0 0 10px}.hkitt-context-eyebrow{font-size:9px;font-weight:850;letter-spacing:.13em;color:#d9bd7a}.hkitt-context-card h3{margin:5px 0;font-size:15px}.hkitt-context-card p,.hkitt-context-note p{font-size:11px;line-height:1.55;color:#b9c5dc;margin:7px 0}.hkitt-context-stat{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid #52678b44;font-size:11px}.hkitt-context-stat strong{font-variant-numeric:tabular-nums;color:#f5dfa4}.hkitt-context-item{display:grid;gap:2px;padding:8px 0;border-top:1px solid #52678b44}.hkitt-context-item b{font-size:11px;overflow-wrap:anywhere}.hkitt-context-item small{font-size:10px;color:#aab8d3}.hkitt-context-action{width:100%;margin-top:10px;background:#705723!important;border-color:#d6b965!important;font-size:11px}.hkitt-context-note b{font-size:11px;color:#f1dba8}.hkitt-nav button,.hkitt-context button{max-width:100%}' +
      '.hkitt-main h3{margin-top:2px}.hkitt-main>h3{margin:12px 0 6px}' +
      '.hkitt button,.hkitt input,.hkitt select,.hkitt textarea{font:inherit}.hkitt button{cursor:pointer;border:1px solid #52678b;background:#172641;color:#eff5ff;border-radius:10px;padding:8px 11px}' +
      '.hkitt button.primary{background:#705723;border-color:#d6b965}.hkitt button.danger{border-color:#a45c5c;color:#ffbaba}.hkitt-tab[aria-selected=true]{background:#705723}' +
      '.hkitt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}.hkitt-card{background:#111c33;border:1px solid #52678b66;border-radius:14px;padding:14px;margin:9px 0}' +
      '.hkitt-value{font-size:22px;font-weight:800}.hkitt-label{display:block;color:#aab8d3;font-size:12px;margin:8px 0 3px}.hkitt-field{width:100%;background:#091327;color:#f2f5fc;border:1px solid #52678b;border-radius:9px;padding:9px}' +
      '.hkitt-row{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.hkitt-pill{font-size:11px;border:1px solid #607194;border-radius:99px;padding:3px 8px}.hkitt-warning{padding:11px;border:1px solid #ad8b4b66;background:#392f1c66;border-radius:12px;color:#f1dba8;margin:10px 0}' +
      '.hkitt-list{display:grid;gap:8px}.hkitt-empty{padding:18px;text-align:center;border:1px dashed #53648a;border-radius:12px;color:#aab8d3}' +
      '@media(max-width:900px) and (min-width:761px){.hkitt-layout{grid-template-columns:175px minmax(0,1fr) 210px}.hkitt-nav{padding:10px 7px}.hkitt-context{padding:10px 8px}.hkitt-main{padding:10px}}' +
      '@media(max-width:760px){.hkitt-shell{height:auto;min-height:100%;overflow:visible}.hkitt-layout{height:auto;min-height:0;grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(320px,auto) auto;overflow:visible}.hkitt-nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;padding:8px;border-right:0;border-bottom:1px solid #61739a55;overflow:visible}.hkitt-nav-item{align-items:center;justify-content:center;text-align:center;padding:9px 5px;margin:0;min-height:48px}.hkitt-nav-item[aria-selected=true]{box-shadow:inset 0 -3px #d6b965}.hkitt-nav-sub{display:none}.hkitt-main{overflow:visible;min-height:320px;padding:10px}.hkitt-context{border-left:0;border-top:1px solid #61739a55;padding:10px}.hkitt-grid{grid-template-columns:repeat(auto-fit,minmax(145px,1fr))}}' +
      '@media(max-width:460px){.hkitt-nav{grid-template-columns:repeat(2,minmax(0,1fr))}.hkitt-head{align-items:flex-start}.hkitt-pill{white-space:normal}}' +
      '</style>';
  }
  function vehiclesHtml() {
    var options = state.vehicles.map(function (vehicle) {
      return '<option value="' + escapeHtml(vehicle.id) + '">' + escapeHtml(vehicle.name) + '</option>';
    }).join('');
    var list = state.vehicles.length ? state.vehicles.map(function (vehicle) {
      return '<div class="hkitt-card"><div class="hkitt-row"><strong>' + escapeHtml(vehicle.name) + '</strong><span class="hkitt-pill">Profil gespeichert</span></div>' +
        '<div>' + escapeHtml([vehicle.make, vehicle.model, vehicle.year].filter(Boolean).join(' · ') || 'Modellangaben fehlen') + '</div>' +
        '<div class="hkitt-muted">Telemetrie: nicht verbunden · Fahrzeugdaten nicht live gelesen</div>' +
        (vehicle.notes ? '<div class="hkitt-muted">' + escapeHtml(vehicle.notes) + '</div>' : '') +
        '<div class="hkitt-row" style="margin-top:8px"><button data-edit-vehicle="' + escapeHtml(vehicle.id) + '">Bearbeiten</button><button class="danger" data-delete-vehicle="' + escapeHtml(vehicle.id) + '">Entfernen</button></div></div>';
    }).join('') : '<div class="hkitt-empty">Noch kein Fahrzeugprofil angelegt.</div>';
    return '<div class="hkitt-card"><h3>Eigenes Fahrzeug eintragen</h3><form data-vehicle-form>' +
      '<input type="hidden" name="id">' +
      '<label class="hkitt-label">Fahrzeugname *</label><input class="hkitt-field" name="name" maxlength="60" required placeholder="z. B. Mein Auto">' +
      '<div class="hkitt-grid"><div><label class="hkitt-label">Hersteller</label><input class="hkitt-field" name="make" maxlength="60" placeholder="Hersteller"></div><div><label class="hkitt-label">Modell</label><input class="hkitt-field" name="model" maxlength="60" placeholder="Modell"></div><div><label class="hkitt-label">Baujahr</label><input class="hkitt-field" name="year" type="number" min="1950" max="' + (new Date().getFullYear()+1) + '"></div></div>' +
      '<label class="hkitt-label">Notiz (keine FIN/VIN, Kennzeichen oder Zugangsdaten)</label><textarea class="hkitt-field" name="notes" rows="2" maxlength="220"></textarea>' +
      '<div class="hkitt-row" style="margin-top:9px"><button class="primary" type="submit">Fahrzeugprofil speichern</button><button type="button" data-cancel-vehicle hidden>Abbrechen</button></div></form>' +
      '<div class="hkitt-muted">Nur lokales Profil. Keine OBD-, CAN-, Hersteller- oder Fahrzeugverbindung wurde hergestellt.</div></div>' +
      '<h3>Meine Fahrzeuge (' + state.vehicles.length + ')</h3><div class="hkitt-list">' + list + '</div>';
  }
  function serviceHtml() {
    var options = state.vehicles.map(function (vehicle) {
      return '<option value="' + escapeHtml(vehicle.id) + '">' + escapeHtml(vehicle.name) + '</option>';
    }).join('');
    var list = state.service.length ? state.service.slice().sort(function (a,b) { return b.date.localeCompare(a.date); }).map(function (entry) {
      var vehicle = state.vehicles.find(function (item) { return item.id === entry.vehicleId; });
      return '<div class="hkitt-card"><strong>' + escapeHtml(entry.type) + ' · ' + escapeHtml(entry.date) + '</strong><div>' + escapeHtml(vehicle ? vehicle.name : 'Fahrzeug entfernt') + '</div><div>' + escapeHtml(entry.notes) + '</div><button class="danger" data-delete-service="' + escapeHtml(entry.id) + '">Eintrag entfernen</button></div>';
    }).join('') : '<div class="hkitt-empty">Noch keine Wartungsnotizen vorhanden.</div>';
    return '<div class="hkitt-card"><h3>Wartung oder Service dokumentieren</h3>' +
      (state.vehicles.length ? '<form data-service-form><label class="hkitt-label">Fahrzeug</label><select class="hkitt-field" name="vehicleId">' + options + '</select>' +
      '<label class="hkitt-label">Datum</label><input class="hkitt-field" name="date" type="date" required value="' + new Date().toISOString().slice(0,10) + '">' +
      '<label class="hkitt-label">Art</label><select class="hkitt-field" name="type">' + SERVICE_TYPES.map(function (type) { return '<option>' + escapeHtml(type) + '</option>'; }).join('') + '</select>' +
      '<label class="hkitt-label">Notiz</label><textarea class="hkitt-field" name="notes" rows="3" maxlength="240" required placeholder="Was wurde geprüft oder erledigt?"></textarea><button class="primary" type="submit" style="margin-top:9px">Serviceeintrag speichern</button></form>' :
      '<div class="hkitt-empty">Lege zuerst ein Fahrzeugprofil an.</div>') + '</div><h3>Servicehistorie</h3><div class="hkitt-list">' + list + '</div>';
  }
  function cockpitHtml() {
    var count = state.vehicles.length;
    return '<div class="hkitt-grid">' +
      '<div class="hkitt-card"><div class="hkitt-muted">Fahrzeuge im persönlichen Profil</div><div class="hkitt-value">' + count + '</div></div>' +
      '<div class="hkitt-card"><div class="hkitt-muted">Aktive Fahrzeugverbindungen</div><div class="hkitt-value">0</div><div class="hkitt-muted">Noch kein nativer/OEM-Adapter gepaart</div></div>' +
      '<div class="hkitt-card"><div class="hkitt-muted">Wartungsnotizen</div><div class="hkitt-value">' + state.service.length + '</div></div>' +
      '</div><div class="hkitt-card"><h3>🧠 K.I.T.T. · HalDo AI / Jarvis</h3><p>Jarvis kann Fahrzeugprofile und Service-Notizen zusammenfassen. Live-Fahrzeugwerte werden erst nach ausdrücklicher Kopplung eines kompatiblen, authentifizierten Adapters angezeigt.</p>' +
      '<div class="hkitt-row"><span class="hkitt-pill">' + (H.Jarvis ? 'Jarvis verfügbar' : 'Jarvis nicht geladen') + '</span><span class="hkitt-pill">' + (H.VoiceHub ? 'Voice Hub vorhanden' : 'Voice Hub nicht erkannt') + '</span><span class="hkitt-pill">' + (H.LivingIdentity ? 'HalDo Cyborg / Living Identity' : 'Cyborg-Visual nicht geladen') + '</span></div>' +
      (H.AIDeviceBridge && H.LivingIdentity ? '<div class="hkitt-row" style="margin-top:9px"><button data-kitt-cyborg="friendly">Cyborg freundlich</button><button data-kitt-cyborg="listening">Cyborg zuhören</button><button data-kitt-cyborg="thinking">Cyborg denken</button></div>' : '') +
      '<div class="hkitt-muted">Avatar-Zustände beeinflussen nur die visuelle HalDo-Präsenz, niemals Fahrzeugfunktionen.</div></div>' +
      '<div class="hkitt-warning">Sicherheitsmodus: Während der Fahrt keine komplexe Bedienung, Videoanzeige, Wartungseingabe oder Fahrzeugsteuerung. Diese Browser-Version simuliert keine Geschwindigkeit, Motordaten, Sensorwerte oder Fahrzeugaktionen.</div>';
  }
  function integrationsHtml() {
    var wifiCapability = H.NetworkCore && typeof H.NetworkCore.getCapabilities === 'function'
      ? H.NetworkCore.getCapabilities().items.wifiStationHotspotConcurrency
      : {status:'unavailable',reason:'Network Core nicht geladen.'};
    var wifiLabel = wifiCapability.status === 'supported' ? 'Hardware meldet Unterstützung' :
      wifiCapability.status === 'permission-required' ? 'Berechtigung erforderlich' :
      wifiCapability.status === 'restricted' ? 'Durch Plattform eingeschränkt' : 'Nicht verfügbar / nicht nachgewiesen';
    return '<div class="hkitt-card"><h3>📶 WLAN-Client + eigener Hotspot gleichzeitig</h3>' +
      '<div class="hkitt-row"><span class="hkitt-pill">' + escapeHtml(wifiLabel) + '</span></div>' +
      '<p class="hkitt-muted">' + escapeHtml(wifiCapability.reason || 'STA/AP-Kombination muss von Funkhardware, Firmware und Betriebssystemadapter bestätigt werden.') + '</p>' +
      '<p>Wenn das Smartphone diese Kombination nicht unterstützt, kann K.I.T.T. keinen Parallelbetrieb erzwingen. Für eine stabile Verbindung ist dann ein separater mobiler Router / Dual-Radio-Hotspot die Alternative.</p></div>' +
      '<div class="hkitt-card"><h3>Geplante native Verbindungen</h3><div class="hkitt-list">' +
      '<div><strong>Android Auto / Android Automotive OS</strong><div class="hkitt-muted">Separate native App mit freigegebenen, fahrerfreundlichen Vorlagen und UX-Restrictions erforderlich.</div></div>' +
      '<div><strong>Apple CarPlay</strong><div class="hkitt-muted">Native iOS-App und passendes CarPlay-Entitlement bzw. eine zugelassene App-Kategorie erforderlich.</div></div>' +
      '<div><strong>OBD-II / BLE / Wi-Fi</strong><div class="hkitt-muted">Read-only-Diagnoseadapter und protokollgeprüfte Fahrzeugkompatibilität erforderlich; keine Steuerbefehle an Bremsen, Lenkung oder Antrieb.</div></div>' +
      '<div><strong>HalDo Router AI / WLAN + Hotspot</strong><div class="hkitt-muted">Nur wenn Smartphone-/Fahrzeughardware simultanen WLAN-Client- und AP-Betrieb tatsächlich unterstützt. Sonst separater mobiler Router/Hotspot als Alternative.</div></div>' +
      '<div><strong>HalDo Kamera AI</strong><div class="hkitt-muted">Dashcams oder autorisierte Fahrzeugkameras werden später über einen getrennten, gesicherten Kameradapter verbunden.</div></div>' +
      '</div></div>';
  }
  function contextHtml() {
    var vehicleCount = state.vehicles.length;
    var serviceCount = state.service.length;
    var firstVehicle = state.vehicles[0] || null;
    var heading = 'Systemstatus';
    var copy = 'Nur lokale Fahrzeugprofile und Servicenotizen. Es besteht keine direkte Verbindung zum Fahrzeug.';
    var detail = '';
    var action = 'vehicles';
    var actionLabel = 'Fahrzeugprofile öffnen';
    if (activeTab === 'vehicles') {
      heading = 'Fahrzeug-Kontext';
      copy = vehicleCount ? 'Gespeicherte Profile bleiben lokal auf diesem Gerät.' : 'Noch kein Profil vorhanden. Du kannst dein Fahrzeug im mittleren Bereich erfassen.';
      detail = '<div class="hkitt-context-stat"><span>Profile</span><strong>' + vehicleCount + ' / 25</strong></div>' +
        (firstVehicle ? '<div class="hkitt-context-item"><b>' + escapeHtml(firstVehicle.name) + '</b><small>' + escapeHtml([firstVehicle.make, firstVehicle.model, firstVehicle.year].filter(Boolean).join(' · ') || 'Modellangaben fehlen') + '</small></div>' : '');
      action = 'service'; actionLabel = 'Wartung öffnen';
    } else if (activeTab === 'service') {
      heading = 'Wartungs-Kontext';
      copy = vehicleCount ? 'Serviceeinträge dokumentieren durchgeführte Arbeiten; sie sind keine Fahrzeugdiagnose.' : 'Lege zuerst ein Fahrzeugprofil an, damit Wartungseinträge zugeordnet werden können.';
      var latest = state.service.slice().sort(function (a,b) { return b.date.localeCompare(a.date); })[0];
      detail = '<div class="hkitt-context-stat"><span>Einträge</span><strong>' + serviceCount + ' / 500</strong></div>' +
        (latest ? '<div class="hkitt-context-item"><b>' + escapeHtml(latest.type) + '</b><small>' + escapeHtml(latest.date) + '</small></div>' : '');
      action = 'vehicles'; actionLabel = 'Fahrzeuge öffnen';
    } else if (activeTab === 'integrations') {
      heading = 'Verbindungsstatus';
      copy = 'Native, OEM- und OBD-Adapter sind in dieser Browser-Version noch nicht gekoppelt.';
      detail = '<div class="hkitt-context-stat"><span>Live-Verbindungen</span><strong>0</strong></div><div class="hkitt-context-item"><b>Telemetrie</b><small>Nicht verfügbar · nicht nachgewiesen</small></div>';
      action = 'cockpit'; actionLabel = 'Zur Übersicht';
    } else {
      detail = '<div class="hkitt-context-stat"><span>Fahrzeugprofile</span><strong>' + vehicleCount + '</strong></div>' +
        '<div class="hkitt-context-stat"><span>Wartungsnotizen</span><strong>' + serviceCount + '</strong></div>' +
        '<div class="hkitt-context-item"><b>Live-Telemetrie</b><small>Keine Verbindung aktiv</small></div>';
      action = vehicleCount ? 'service' : 'vehicles';
      actionLabel = vehicleCount ? 'Wartung dokumentieren' : 'Fahrzeug hinzufügen';
    }
    return '<section class="hkitt-context-card"><div class="hkitt-context-eyebrow">K.I.T.T. · KONTEXT</div><h3>' + heading + '</h3><p>' + copy + '</p>' + detail +
      '<button class="hkitt-context-action" type="button" data-context-tab="' + action + '">' + actionLabel + '</button></section>' +
      '<section class="hkitt-context-note"><b>Sicherheitsgrenze</b><p>Keine Live-Werte, Fahrzeugsteuerung oder Kompatibilität werden ohne bestätigten Adapter behauptet. Komplexe Bedienung nur im Stand.</p></section>';
  }

  function mount(element) {
    if (!element || element.dataset.kittMounted === 'true') return;
    element.dataset.kittMounted = 'true';
    root = element;
    var ownerWindow=root.closest('.win-pro,.window,.window-pro');
    if(ownerWindow){
      ownerWindow.dataset.haldoAppId=APP_ID;
      root.dataset.haldoAppId=APP_ID;
      if(H.Experience&&typeof H.Experience.bindWindow==='function')H.Experience.bindWindow(ownerWindow,APP_ID);
      if(H.PersonalPhotoLibrary&&typeof H.PersonalPhotoLibrary.sync==='function')H.PersonalPhotoLibrary.sync(ownerWindow,APP_ID);
    }
    if(H.AppMenu&&typeof H.AppMenu.register==='function'){
      H.AppMenu.register(APP_ID,[
        {id:'kitt-add-vehicle',label:'Fahrzeugprofil hinzufügen',category:'Fahrzeug',hint:'Öffnet das Formular für ein lokales Fahrzeugprofil.',focusSelector:'[data-vehicle-form] [name="name"]',tabSelector:'.hkitt-nav [data-tab="vehicles"]'},
        {id:'kitt-add-service',label:'Wartungseintrag erfassen',category:'Fahrzeug',hint:'Erfasst einen lokalen Wartungsnachweis, keine Fahrzeugdiagnose.',focusSelector:'[data-service-form] [name="date"]',tabSelector:'.hkitt-nav [data-tab="service"]',isEnabled:function(){return H.CarKITT&&H.CarKITT.getVehicles().length>0;},disabledReason:'Lege zuerst ein Fahrzeugprofil an.'},
        {id:'kitt-cyborg-friendly',label:'Cyborg: freundliche Präsenz',category:'Cyborg',targetSelector:'[data-kitt-cyborg="friendly"]',tabSelector:'.hkitt-nav [data-tab="cockpit"]',isEnabled:function(){return !!(H.AIDeviceBridge&&H.LivingIdentity);},disabledReason:'Living Identity ist aktuell nicht verfügbar.'},
        {id:'kitt-cyborg-listening',label:'Cyborg: zuhören',category:'Cyborg',targetSelector:'[data-kitt-cyborg="listening"]',tabSelector:'.hkitt-nav [data-tab="cockpit"]',isEnabled:function(){return !!(H.AIDeviceBridge&&H.LivingIdentity);},disabledReason:'Living Identity ist aktuell nicht verfügbar.'},
        {id:'kitt-cyborg-thinking',label:'Cyborg: denken',category:'Cyborg',targetSelector:'[data-kitt-cyborg="thinking"]',tabSelector:'.hkitt-nav [data-tab="cockpit"]',isEnabled:function(){return !!(H.AIDeviceBridge&&H.LivingIdentity);},disabledReason:'Living Identity ist aktuell nicht verfügbar.'}
      ]);
    }
    readState();
    root.innerHTML = styles() + '<div class="hkitt hkitt-shell"><header class="hkitt-head"><div><div class="hkitt-title">🚗 ' + APP_NAME + '</div><div class="hkitt-muted">Persönlicher Fahrzeug-Hub · HalDo AI · Jarvis · Voice · Netzwerk</div></div><span class="hkitt-pill">Lokales Browser-Profil · keine Live-Telemetrie</span></header>' +
      '<div class="hkitt-layout" data-kitt-workspace>' +
      '<nav class="hkitt-nav" data-kitt-area="navigation" aria-label="K.I.T.T.-Navigation" role="tablist">' +
      '<button class="hkitt-nav-item" data-tab="cockpit" role="tab" aria-selected="true"><span class="hkitt-nav-label">Übersicht</span><small class="hkitt-nav-sub">Cockpit und Status</small></button>' +
      '<button class="hkitt-nav-item" data-tab="vehicles" role="tab" aria-selected="false"><span class="hkitt-nav-label">Fahrzeuge</span><small class="hkitt-nav-sub">Profile verwalten</small></button>' +
      '<button class="hkitt-nav-item" data-tab="service" role="tab" aria-selected="false"><span class="hkitt-nav-label">Wartung</span><small class="hkitt-nav-sub">Servicehistorie</small></button>' +
      '<button class="hkitt-nav-item" data-tab="integrations" role="tab" aria-selected="false"><span class="hkitt-nav-label">Verbindungen</span><small class="hkitt-nav-sub">Adapter und Netzwerk</small></button>' +
      '</nav><main class="hkitt-main" data-kitt-area="work" data-panel></main><aside class="hkitt-context" data-kitt-area="context" aria-label="Aktueller K.I.T.T.-Kontext"></aside></div></div>';
    function render() {
      if (!root || !root.isConnected) return;
      var panel = root.querySelector('[data-panel]');
      if (activeTab === 'vehicles') panel.innerHTML = vehiclesHtml();
      else if (activeTab === 'service') panel.innerHTML = serviceHtml();
      else if (activeTab === 'integrations') panel.innerHTML = integrationsHtml();
      else panel.innerHTML = cockpitHtml();
      var context = root.querySelector('[data-kitt-area="context"]');
      if (context) context.innerHTML = contextHtml();
      root.querySelectorAll('.hkitt-nav [data-tab]').forEach(function (button) {
        button.setAttribute('aria-selected', String(button.dataset.tab === activeTab));
        button.setAttribute('aria-current', button.dataset.tab === activeTab ? 'page' : 'false');
      });
    }
    root.addEventListener('click', function (event) {
      var button = event.target.closest('button');
      if (!button) return;
      var requestedTab = button.dataset.tab || button.dataset.contextTab;
      if (requestedTab) { activeTab = requestedTab; render(); return; }
      if (button.dataset.kittCyborg && H.AIDeviceBridge) {
        var visualApplied = H.AIDeviceBridge.setCyborgActivity(button.dataset.kittCyborg);
        notify(visualApplied ? 'HalDo Cyborg: ' + button.dataset.kittCyborg : 'Living Identity nicht verfügbar.', visualApplied ? 'success' : 'warning');
        return;
      }
      if (button.dataset.editVehicle) {
        var vehicle = state.vehicles.find(function (item) { return item.id === button.dataset.editVehicle; });
        if (!vehicle) return;
        activeTab = 'vehicles'; render();
        var form = root.querySelector('[data-vehicle-form]');
        form.elements.id.value = vehicle.id; form.elements.name.value = vehicle.name;
        form.elements.make.value = vehicle.make; form.elements.model.value = vehicle.model;
        form.elements.year.value = vehicle.year || ''; form.elements.notes.value = vehicle.notes || '';
        form.querySelector('[data-cancel-vehicle]').hidden = false;
        form.scrollIntoView({block:'nearest'});
      }
      if (button.dataset.cancelVehicle !== undefined) { render(); return; }
      if (button.dataset.deleteVehicle) {
        if (!global.confirm('Fahrzeugprofil und zugehörige lokale Wartungsnotizen entfernen?')) return;
        state.vehicles = state.vehicles.filter(function (item) { return item.id !== button.dataset.deleteVehicle; });
        state.service = state.service.filter(function (item) { return item.vehicleId !== button.dataset.deleteVehicle; });
        writeState(state); render();
      }
      if (button.dataset.deleteService) {
        state.service = state.service.filter(function (item) { return item.id !== button.dataset.deleteService; });
        writeState(state); render();
      }
    });
    root.addEventListener('submit', function (event) {
      if (event.target.matches('[data-vehicle-form]')) {
        event.preventDefault();
        var form = event.target;
        var id = String(form.elements.id.value || '');
        var previous = state.vehicles.find(function (item) { return item.id === id; });
        var record = normalizeVehicle({
          id: id || uid(), name: form.elements.name.value, make: form.elements.make.value,
          model: form.elements.model.value, year: form.elements.year.value, notes: form.elements.notes.value,
          createdAt: previous && previous.createdAt
        });
        if (!record) { notify('Bitte prüfe Name, Hersteller, Modell und Baujahr.', 'warning'); return; }
        if (!previous && state.vehicles.length >= 25) { notify('Maximal 25 lokale Fahrzeugprofile.', 'warning'); return; }
        if (previous) state.vehicles = state.vehicles.map(function (item) { return item.id === id ? record : item; });
        else state.vehicles.unshift(record);
        if (!writeState(state)) { notify('Fahrzeugprofil konnte nicht gespeichert werden.', 'error'); return; }
        notify(previous ? 'Fahrzeugprofil aktualisiert.' : 'Fahrzeugprofil gespeichert.', 'success');
        render();
      }
      if (event.target.matches('[data-service-form]')) {
        event.preventDefault();
        var form = event.target;
        var record = normalizeService({
          vehicleId: form.elements.vehicleId.value, date: form.elements.date.value,
          type: form.elements.type.value, notes: form.elements.notes.value
        });
        if (!record || !state.vehicles.some(function (item) { return item.id === record.vehicleId; })) {
          notify('Bitte Fahrzeug, Datum und Servicenotiz prüfen.', 'warning'); return;
        }
        if (state.service.length >= 500) { notify('Maximal 500 lokale Serviceeinträge.', 'warning'); return; }
        state.service.unshift(record);
        if (!writeState(state)) { notify('Serviceeintrag konnte nicht gespeichert werden.', 'error'); return; }
        notify('Serviceeintrag lokal gespeichert.', 'success'); render();
      }
    });
    render();
  }

  function getStatus() {
    readState();
    return {
      status: 'inventory-only', source: APP_ID, observedAt: new Date().toISOString(),
      summary: state.vehicles.length + ' lokale Fahrzeugprofile, ' + state.service.length + ' Serviceeinträge; keine aktive Fahrzeug-Telemetrie.',
      live: false, capabilities: ['vehicle-profile', 'maintenance-log', 'jarvis-read-summary']
    };
  }
  H.CarKITT = {
    version: '1.0.0', id: APP_ID, name: APP_NAME, open: open,
    getStatus: getStatus,
    getVehicles: function () { readState(); return state.vehicles.slice(); },
    getServiceHistory: function () { readState(); return state.service.slice(); }
  };
  if (H.DeviceHub && typeof H.DeviceHub.registerModule === 'function') {
    H.DeviceHub.registerModule({
      id: APP_ID, name: APP_NAME, domain: 'vehicle', version: '1.0.0',
      description: 'Fahrzeugprofile und Wartungslog; Live-Telemetrie nur über spätere native Adapter.',
      getStatus: getStatus, open: open
    });
  }
  if (H.Registry && Array.isArray(H.Registry.featured) && !H.Registry.featured.some(function (item) { return item && item.id === APP_ID; })) {
    H.Registry.featured.push({id: APP_ID, n: APP_NAME, i: '🚗'});
  }
  if (H.Master && typeof H.Master.getCategoryApps === 'function') {
    var previousCategoryApps = H.Master.getCategoryApps;
    H.Master.getCategoryApps = function (key) {
      var items = previousCategoryApps.apply(this, arguments) || [];
      if (key !== 'C' || items.some(function (item) { return item && item.id === APP_ID; })) return items;
      return items.concat([{id:APP_ID, name:APP_NAME, icon:'🚗'}]);
    };
  }
  if (typeof H.Launch === 'function') {
    var previousLaunch = H.Launch;
    H.Launch = function (app) {
      if (app && app.id === APP_ID) return H.CarKITT.open();
      return previousLaunch.apply(this, arguments);
    };
  }
  if (H.Jarvis && typeof H.Jarvis.registerSkill === 'function') {
    try {
      H.Jarvis.registerSkill({
        id: 'car-kitt-status', name: 'K.I.T.T. Fahrzeugstatus lesen',
        description: 'Liest nur lokale Fahrzeugprofile und Wartungsanzahl. Keine Live-Fahrzeugsteuerung.',
        permission: 'vehicle.read', run: function () { return H.CarKITT.getStatus().summary; }
      });
    } catch (error) { console.warn('[HalDo K.I.T.T.] Jarvis-Skill nicht registriert:', error); }
  }
  if (H.AppVoice && typeof H.AppVoice.command === 'function') {
    try {
      H.AppVoice.command('car-kitt-status', ['kitt status', 'kitt fahrzeug status', 'fahrzeugprofil status'], function () {
        return H.CarKITT.getStatus().summary;
      });
    } catch (_) {}
  }
  console.info('[HalDo K.I.T.T.] Local vehicle companion registered; telematics remains gated.');
})(window, document);
