/* HalDo Jarvis AI Pro Max — first native app core.
 * Uses the shared HalDo Registry, Window Manager, Store and Voice Hub.
 * Browser-only capabilities are explicit; no arbitrary shell/JS execution.
 */
(function (global) {
  'use strict';
  var H = global.HalDo;
  if (!H || !H.Win || !H.Store || H.Jarvis) return;

  var APP_ID = 'jarvis';
  var APP_NAME = 'HalDo Jarvis AI Pro Max';
  var BUILD = '1.0.0';
  var PREF_KEY = 'jarvis_v1_preferences';
  var root = null;
  var windowId = '';
  var activeTab = 'overview';
  var activity = [];
  var skills = new Map();
  var PERMISSION_POLICY = Object.freeze({
    'system.read': {risk:'safe', label:'Systemdaten lesen'},
    'time.read': {risk:'safe', label:'Datum und Uhrzeit lesen'},
    'apps.open': {risk:'safe', label:'Registrierte HalDo-App öffnen'},
    'voice.read': {risk:'safe', label:'Aktives Fenster vorlesen'},
    'data.write': {risk:'confirm', label:'Daten verändern'},
    'system.modify': {risk:'confirm', label:'Systemeinstellung verändern'},
    'external.send': {risk:'confirm', label:'Externe Aktion senden'},
    'code.execute': {risk:'blocked', label:'Beliebigen Code ausführen'},
    'system.admin': {risk:'blocked', label:'Administrative Systemaktion'}
  });
  var voiceUnsubscribers = [];
  var observer = null;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
    });
  }
  function uid() {
    return 'hdj-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function normalize(value) {
    return String(value || '').toLowerCase().normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9\s-]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  var preferenceStorageStatus = 'unverified';
  function preferences() {
    var defaults = {autoSpeak:false, language:'de-DE'};
    try {
      var stored;
      if (H.Store && typeof H.Store.inspect === 'function') {
        var inspection = H.Store.inspect(PREF_KEY, {});
        preferenceStorageStatus = inspection && inspection.status ? inspection.status : 'unavailable';
        if (!inspection || inspection.status === 'corrupt' || inspection.status === 'unavailable') return defaults;
        stored = inspection.value;
      } else {
        stored = H.Store.get(PREF_KEY, {});
        preferenceStorageStatus = 'unverified';
      }
      if (!stored || typeof stored !== 'object' || Array.isArray(stored)) {
        preferenceStorageStatus = 'invalid-value';
        return defaults;
      }
      if (preferenceStorageStatus === 'ok' || preferenceStorageStatus === 'missing') {
        // Accept older v1 objects, but expose only the supported preference fields.
      } else if (preferenceStorageStatus !== 'unverified') {
        preferenceStorageStatus = 'unavailable';
        return defaults;
      }
      return {
        autoSpeak: stored.autoSpeak === true,
        language: typeof stored.language === 'string' && /^[a-z]{2}(?:-[A-Z]{2})?$/.test(stored.language)
          ? stored.language : defaults.language
      };
    } catch (_) {
      preferenceStorageStatus = 'unavailable';
      return defaults;
    }
  }
  function savePreferences(value) {
    try {
      var payload = {
        autoSpeak: !!(value && value.autoSpeak === true),
        language: value && typeof value.language === 'string' &&
          /^[a-z]{2}(?:-[A-Z]{2})?$/.test(value.language) ? value.language : 'de-DE'
      };
      var saved = H.Store.set(PREF_KEY, payload);
      if (saved === false) {
        notify('Jarvis-Einstellungen konnten nicht gespeichert werden: Der Speicher hat den Schreibvorgang abgelehnt.', 'error');
        return false;
      }
      preferenceStorageStatus = 'ok';
      return true;
    } catch (error) {
      preferenceStorageStatus = 'unavailable';
      notify('Jarvis-Einstellungen konnten nicht gespeichert werden: ' + error.message, 'error');
      return false;
    }
  }
  function notify(message, type) {
    try { if (H.Toast && typeof H.Toast.show === 'function') H.Toast.show(String(message), 2600, type || 'notify'); }
    catch (_) { console.info('[HalDo Jarvis]', message); }
  }
  function registry() {
    return (H.Registry && Array.isArray(H.Registry.featured) ? H.Registry.featured : [])
      .filter(function (item) { return item && item.id; });
  }
  function backendConfigurationStatus() {
    try {
      if (!H.JarvisProvider || typeof H.JarvisProvider.status !== 'function') return 'unavailable';
      return H.JarvisProvider.status().state;
    } catch (_) {
      return 'error';
    }
  }
  function localAIStatus() {
    try {
      if (!H.AIEngine || typeof H.AIEngine.isReady !== 'function') return 'unavailable';
      return H.AIEngine.isReady() ? 'ready' : 'not-ready';
    } catch (_) {
      return 'error';
    }
  }
  function capabilities() {
    preferences();
    return {
      appCount: registry().length,
      voiceHub: !!(H.VoiceHub && typeof H.VoiceHub.process === 'function'),
      speechOutput: !!(global.speechSynthesis && global.SpeechSynthesisUtterance),
      speechInput: !!(global.SpeechRecognition || global.webkitSpeechRecognition),
      backendStatus: backendConfigurationStatus(),
      localAIStatus: localAIStatus(),
      preferenceStorageStatus: preferenceStorageStatus,
      livingAvatar: !!(H.LivingAvatar && typeof H.LivingAvatar.open === 'function'),
      secureContext: !!global.isSecureContext
    };
  }
  function statusSummary() {
    var c = capabilities();
    var backendLabels = {
      'not-configured':'nicht konfiguriert',
      'configured-untested':'konfiguriert; noch nicht geprüft',
      'checking':'Verbindung wird geprüft',
      'reachable':'erreichbar',
      'unreachable':'nicht erreichbar',
      'error':'Fehler in Konfiguration oder Serverantwort',
      'unavailable':'Provider-Modul nicht verfügbar'
    };
    var backendLabel = backendLabels[c.backendStatus] || 'Status unbekannt';
    var localAILabel = c.localAIStatus === 'ready' ? 'geladen und bereit' :
      c.localAIStatus === 'not-ready' ? 'vorhanden, aber noch nicht geladen' :
      c.localAIStatus === 'unavailable' ? 'Modul nicht verfügbar' : 'Statusprüfung fehlgeschlagen';
    return 'Jarvis-Systemstatus: ' + c.appCount + ' registrierte HalDo-Apps. ' +
      'Voice Hub: ' + (c.voiceHub ? 'verbunden' : 'nicht verfügbar') + '. ' +
      'Sprachausgabe: ' + (c.speechOutput ? 'verfügbar' : 'nicht verfügbar') + '. ' +
      'Spracheingabe: ' + (c.speechInput ? 'verfügbar' : 'nicht verfügbar') + '. ' +
      'Externes KI-Backend: ' + backendLabel + '. Lokale KI: ' + localAILabel + '. ' +
      'Jarvis-Einstellungsspeicher: ' + (c.preferenceStorageStatus === 'ok' ? 'lesbar' : c.preferenceStorageStatus === 'missing' ? 'noch nicht angelegt' : c.preferenceStorageStatus === 'corrupt' ? 'beschädigt; Standardwerte aktiv' : c.preferenceStorageStatus === 'invalid-value' ? 'ungültiges Datenformat; Standardwerte aktiv' : c.preferenceStorageStatus === 'unavailable' ? 'nicht lesbar' : 'nicht vollständig prüfbar') + '.';
  }
  function dateTimeSummary() {
    var now = new Date();
    return 'Es ist ' + now.toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit'}) +
      ' Uhr am ' + now.toLocaleDateString('de-DE', {weekday:'long', year:'numeric', month:'long', day:'numeric'}) + '.';
  }
  function appListSummary() {
    var names = registry().map(function (item) { return item.n || item.id; });
    return names.length + ' Apps sind registriert: ' + names.slice(0, 24).join(', ') +
      (names.length > 24 ? ' und ' + (names.length - 24) + ' weitere.' : '.');
  }
  var HELP_TEXT = 'Jarvis-Befehle: „Öffne Arztbuch“, „Starte Fahrschule“, „Öffne 3D Anatomie“, „Systemstatus“, „Wie spät ist es?“, „Welche Apps gibt es?“, „Lies die aktive App vor“, „Öffne Voice Hub“ und „Stop“. Für freie KI-Antworten muss ein sicherer HTTPS-KI-Backend-Dienst verbunden sein.';
  function resolveApp(query) {
    var q = normalize(query);
    var aliases = {
      'arztbuch':'arztbuch','3d anatomie':'anatomy','anatomie':'anatomy',
      'fahrschule':'fahrschule','musikstudio':'music-studio','musik studio':'music-studio',
      'music studio':'music-studio','videostudio':'video-studio','video studio':'video-studio',
      'voice core':'ai-voice-core','sprachkern':'ai-voice-core',
      'system center':'system-center','systemcenter':'system-center',
      'e mail':'email','telefon':'phone','videoanruf':'videocall',
      'jarvis':'jarvis','cyborg':'cyborg'
    };
    if (aliases[q] === 'cyborg') return {id:'cyborg', n:'HalDo Cyborg'};
    var alias = aliases[q];
    var apps = registry();
    if (alias) {
      var exact = apps.find(function (item) { return item.id === alias; });
      if (exact) return exact;
    }
    return apps.find(function (item) {
      var id = normalize(item.id);
      var name = normalize(item.n || item.name);
      var shortName = name.replace(/^haldo\s+/, '');
      return q === id || q === name || q === shortName || (q.length > 2 && (name.includes(q) || shortName.includes(q)));
    }) || null;
  }
  function addActivity(label, result) {
    activity.unshift({
      at: new Date().toLocaleTimeString('de-DE', {hour:'2-digit', minute:'2-digit', second:'2-digit'}),
      label: String(label || 'Aktion').slice(0, 80),
      result: String(result || 'abgeschlossen').slice(0, 90)
    });
    activity = activity.slice(0, 25);
    renderActivity();
  }
  function setReply(message, type) {
    if (!root || !root.isConnected) return;
    var reply = String(message || '');
    var box = root.querySelector('[data-jarvis-response]');
    if (box) {
      box.textContent = reply;
      box.setAttribute('data-state', type || 'info');
    }
    var status = root.querySelector('[data-jarvis-status]');
    if (status) status.textContent = type === 'error' ? 'Fehler' : type === 'working' ? 'Arbeite …' : 'Bereit';
    if (type !== 'working' && reply && preferences().autoSpeak &&
        H.VoiceHub && typeof H.VoiceHub.speak === 'function') {
      try { H.VoiceHub.speak(reply); }
      catch (error) { console.warn('[HalDo Jarvis] Gemeinsame Sprachausgabe:', error); }
    }
  }
  function renderActivity() {
    if (!root || !root.isConnected) return;
    var list = root.querySelector('[data-jarvis-activity]');
    if (!list) return;
    list.innerHTML = activity.length ? activity.map(function (entry) {
      return '<div class="hdj-activity-item"><time>' + esc(entry.at) + '</time><b>' +
        esc(entry.label) + '</b><span>' + esc(entry.result) + '</span></div>';
    }).join('') : '<div class="hdj-empty">In dieser Sitzung wurden noch keine Jarvis-Aktionen ausgeführt.</div>';
  }
  function openApp(app) {
    if (!app) return false;
    if (app.id === 'jarvis') {
      setReply('Jarvis ist bereits geöffnet. Du kannst direkt hier weiterarbeiten.');
      return true;
    }
    if (app.id === 'cyborg') {
      if (H.LivingAvatar && typeof H.LivingAvatar.open === 'function') {
        H.LivingAvatar.open('cyborg');
        addActivity('Cyborg-Avatar öffnen', 'Avatar-Oberfläche gestartet');
        setReply('Die separate Cyborg-Avatar-Oberfläche wurde geöffnet.');
        return true;
      }
      setReply('Die Cyborg-Avatar-Funktion ist aktuell nicht verfügbar.', 'error');
      return false;
    }
    try {
      H.Launch(app);
      addActivity('App öffnen: ' + (app.n || app.id), 'Start an HalDo übergeben');
      setReply('Ich öffne ' + (app.n || app.id) + '. Die App-Begrüßung wartet auf deine Bestätigung.');
      return true;
    } catch (error) {
      setReply('Die App konnte nicht gestartet werden: ' + error.message, 'error');
      return false;
    }
  }
  async function execute(raw) {
    var input = String(raw || '').trim();
    if (!input) { setReply('Gib einen Befehl ein oder starte die Spracheingabe.', 'error'); return ''; }
    var q = normalize(input);
    setReply('Befehl wird geprüft …', 'working');

    if (/^(hilfe|help|befehle|was kannst du)$/.test(q)) {
      setReply(HELP_TEXT); addActivity('Hilfe anzeigen', 'Befehlsübersicht ausgegeben'); return HELP_TEXT;
    }
    if (/^(status|systemstatus|system status|statusbericht|wie geht es dem system)$/.test(q)) {
      var status = statusSummary(); setReply(status); addActivity('Systemstatus', 'Lokale Verfügbarkeit abgefragt'); return status;
    }
    if (/(wie spaet|wie spat|uhrzeit|welcher tag|welches datum|datum heute)/.test(q)) {
      var time = dateTimeSummary();
      setReply(time); addActivity('Datum und Uhrzeit', 'Lokale Browserzeit gelesen'); return time;
    }
    if (/^(welche apps|zeige apps|app liste|app-liste|liste der apps)$/.test(q)) {
      var names = registry().map(function (item) { return item.n || item.id; });
      var appList = appListSummary();
      setReply(appList); addActivity('App-Registry abfragen', names.length + ' Einträge'); return appList;
    }
    if (/^(vorlesen|lies aktive app|lies die aktive app vor|lies das fenster vor)$/.test(q)) {
      if (H.VoiceHub && typeof H.VoiceHub.readActive === 'function') {
        H.VoiceHub.readActive(); addActivity('Aktive App vorlesen', 'An Voice Hub übergeben');
        setReply('Der Voice Hub liest das aktive Fenster vor.'); return 'Vorlesen gestartet.';
      }
      setReply('Der gemeinsame Voice Hub ist nicht verfügbar.', 'error'); return '';
    }
    if (/^(stop|stopp|abbrechen|sprache stoppen)$/.test(q)) {
      if (H.VoiceHub && typeof H.VoiceHub.stop === 'function') H.VoiceHub.stop();
      addActivity('Sprachsteuerung stoppen', 'Stop-Befehl übergeben');
      setReply('Sprachsteuerung und Sprachausgabe wurden gestoppt.'); return 'Gestoppt.';
    }
    if (/^(oeffne|öffne|starte|open) voice hub$/.test(q)) {
      if (H.VoiceHub && typeof H.VoiceHub.open === 'function') H.VoiceHub.open();
      setReply('Der gemeinsame HalDo Voice Hub wurde geöffnet.');
      addActivity('Voice Hub öffnen', 'Gemeinsame Sprachoberfläche geöffnet'); return 'Voice Hub geöffnet.';
    }
    if (/^(oeffne|öffne|starte) cyborg$/.test(q)) {
      openApp({id:'cyborg', n:'HalDo Cyborg'}); return 'Cyborg geöffnet.';
    }
    var openMatch = input.match(/^(?:bitte\s+)?(?:oeffne|öffne|starte|zeige|open|launch)\s+(.+)$/i);
    if (openMatch) {
      var app = resolveApp(openMatch[1]);
      if (app) { openApp(app); return 'Startauftrag für ' + (app.n || app.id) + ' übergeben.'; }
    }

    if (H.VoiceHub && typeof H.VoiceHub.process === 'function') {
      try {
        var reply = await H.VoiceHub.process(input);
        var text = typeof reply === 'string' ? reply : (reply && reply.message) || 'Der gemeinsame Voice Hub hat den Befehl verarbeitet.';
        setReply(text);
        addActivity('Voice-Hub-Befehl', 'An gemeinsame Sprachsteuerung übergeben');
        return text;
      } catch (error) {
        setReply('Der gemeinsame Voice Hub meldet einen Fehler: ' + error.message, 'error');
        addActivity('Voice-Hub-Befehl', 'Fehler bei der Verarbeitung');
        return '';
      }
    }
    var fallback = 'Der lokale Jarvis-Befehl wurde nicht erkannt. Der gemeinsame Voice Hub ist nicht verfügbar; freie KI-Antworten benötigen einen sicheren Backend-Dienst.';
    setReply(fallback, 'error'); return fallback;
  }

  function registerCoreSkill(skill) {
    if (!skill || !/^[a-z0-9][a-z0-9._-]{1,63}$/i.test(String(skill.id || '')) ||
        typeof skill.run !== 'function' || !String(skill.name || '').trim()) {
      throw new Error('Ungültiger Jarvis-Skill: ID, Name und run-Funktion sind erforderlich.');
    }
    var permission = String(skill.permission || '');
    var policy = PERMISSION_POLICY[permission];
    if (!policy) throw new Error('Unbekannte oder fehlende Jarvis-Berechtigung: ' + (permission || '(leer)'));
    if (skill.risk && skill.risk !== policy.risk) {
      throw new Error('Risikostufe widerspricht der Berechtigung ' + permission + '. Erwartet: ' + policy.risk);
    }
    if (skills.has(skill.id)) throw new Error('Jarvis-Skill ist bereits registriert: ' + skill.id);
    skills.set(skill.id, {
      id:skill.id, name:String(skill.name), description:String(skill.description || ''),
      permission:permission, permissionLabel:policy.label, risk:policy.risk, run:skill.run
    });
    return function () { skills.delete(skill.id); };
  }
  async function executeSkill(skill, context) {
    try {
      return {ok:true, status:'completed', result:await skill.run(context || {})};
    } catch (error) {
      return {ok:false, status:'error', message:error && error.message ? error.message : String(error)};
    }
  }
  function contextFingerprint(context) {
    try { return JSON.stringify(context == null ? {} : context); }
    catch (_) { return null; }
  }
  var issuedApprovals = new WeakSet();
  var consumedApprovals = new WeakSet();
  function consumeApproval(approval, skill, context) {
    if (!approval || !issuedApprovals.has(approval) || consumedApprovals.has(approval)) return false;
    if (approval.skillId !== skill.id || approval.expiresAt <= Date.now()) return false;
    var fingerprint = contextFingerprint(context);
    if (fingerprint === null || approval.contextFingerprint !== fingerprint) return false;
    consumedApprovals.add(approval);
    return true;
  }
  async function runSkill(id, context) {
    var skill = skills.get(id);
    if (!skill) return {ok:false, status:'not-found', message:'Unbekannter Skill: ' + id};
    if (PERMISSION_POLICY[skill.permission].risk === 'blocked') return {ok:false, status:'blocked', message:'Die Berechtigung „' + skill.permission + '“ ist aus Sicherheitsgründen gesperrt.'};
    if (PERMISSION_POLICY[skill.permission].risk === 'confirm') {
      return {ok:false, status:'confirmation-required', message:'Für „' + skill.name + '“ muss die Freigabe sichtbar in Jarvis erteilt werden.'};
    }
    return executeSkill(skill, context);
  }
  async function runSkillFromUi(id, context) {
    var skill = skills.get(id);
    if (!skill) return {ok:false, status:'not-found', message:'Unbekannter Skill: ' + id};
    if (PERMISSION_POLICY[skill.permission].risk === 'blocked') return {ok:false, status:'blocked', message:'Die Berechtigung „' + skill.permission + '“ ist aus Sicherheitsgründen gesperrt.'};
    if (PERMISSION_POLICY[skill.permission].risk !== 'confirm') return executeSkill(skill, context);
    if (typeof global.confirm !== 'function') {
      return {ok:false, status:'confirmation-unavailable', message:'Der Browser stellt keinen sicheren Bestätigungsdialog bereit.'};
    }
    var approved = false;
    try {
      approved = global.confirm('HalDo Jarvis – ausdrückliche Freigabe\n\nAktion: ' + skill.name +
        '\nBeschreibung: ' + (skill.description || 'Keine Beschreibung vorhanden.') +
        '\n\nNur „OK“ führt diese Aktion einmalig aus.');
    } catch (_) { approved = false; }
    if (!approved) return {ok:false, status:'denied', message:'Aktion wurde nicht freigegeben und nicht ausgeführt.'};
    var fingerprint = contextFingerprint(context);
    if (fingerprint === null) {
      return {ok:false, status:'invalid-context', message:'Der Aktionskontext ist nicht sicher prüfbar; der Skill wurde nicht ausgeführt.'};
    }
    var approval = Object.freeze({
      skillId:skill.id,
      contextFingerprint:fingerprint,
      expiresAt:Date.now() + 10000
    });
    issuedApprovals.add(approval);
    if (!consumeApproval(approval, skill, context)) {
      return {ok:false, status:'invalid-approval', message:'Freigabe ist ungültig, abgelaufen oder bereits verwendet.'};
    }
    return executeSkill(skill, context);
  }
  registerCoreSkill({id:'system-status', name:'Systemstatus lesen', description:'Liest nur technische Verfügbarkeiten der Browser-/HalDo-Schnittstellen.', permission:'system.read', run:statusSummary});
  registerCoreSkill({id:'date-time', name:'Datum und Uhrzeit', description:'Liest die lokale Browserzeit.', permission:'time.read', run:function(){return new Date().toLocaleString('de-DE');}});
  registerCoreSkill({id:'open-app', name:'HalDo-App öffnen', description:'Startet eine existierende App über die offizielle HalDo-Registry.', permission:'apps.open', run:function(context){var app=resolveApp(context.app||'');if(!app)throw new Error('App nicht in der Registry gefunden.');return openApp(app);}});
  registerCoreSkill({id:'read-active', name:'Aktives Fenster vorlesen', description:'Verwendet den gemeinsamen Voice Hub.', permission:'voice.read', run:function(){if(!H.VoiceHub||!H.VoiceHub.readActive)throw new Error('Voice Hub nicht verfügbar.');return H.VoiceHub.readActive();}});
  registerCoreSkill({id:'system-modification-template', name:'Systemänderung', description:'Vorlage für künftige Aktionen, die eine Bestätigung brauchen.', permission:'system.modify', run:function(){return 'Die bestätigungspflichtige Aktion wurde freigegeben.';}});
  registerCoreSkill({id:'arbitrary-code', name:'Beliebige Codeausführung', description:'Nicht unterstützt und ausdrücklich gesperrt.', permission:'code.execute', run:function(){throw new Error('Nicht verfügbar.');}});

  function skillMarkup() {
    var items = Array.from(skills.values());
    return items.map(function (skill) {
      var action = skill.risk === 'blocked' ? '' :
        '<button type="button" data-skill-run="' + esc(skill.id) + '">' +
        (skill.risk === 'confirm' ? 'Prüfen &amp; bestätigen' : 'Ausführen') + '</button>';
      return '<div class="hdj-skill"><div><b>' + esc(skill.name) + '</b><p>' + esc(skill.description) + '</p><p class="hdj-muted">Berechtigung: ' + esc(skill.permission) + ' · ' + esc(skill.permissionLabel) + '</p><div class="hdj-skill-action">' + action + '</div></div><span class="hdj-risk ' +
        esc(skill.risk) + '">' + (skill.risk === 'safe' ? 'Sicher' : skill.risk === 'confirm' ? 'Bestätigung' : 'Gesperrt') + '</span></div>';
    }).join('');
  }
  function render() {
    if (!root || !root.isConnected) return;
    var p = preferences(), c = capabilities();
    var panels = {
      overview: '<div class="hdj-grid"><article class="hdj-card"><span>🤖</span><b>Jarvis-Kern</b><p>Lokale Befehle und Skill-Verwaltung sind aktiv.</p></article>' +
        '<article class="hdj-card"><span>🎙️</span><b>Voice Hub</b><p>' + (c.voiceHub ? 'Gemeinsame Sprachschnittstelle verfügbar.' : 'Sprachschnittstelle nicht verfügbar.') + '</p></article>' +
        '<article class="hdj-card"><span>🌐</span><b>Externes KI-Backend</b><p>' +
        (c.backendStatus === 'not-configured' ? 'Nicht konfiguriert. Es wird keine externe KI-Anfrage gesendet.' :
          c.backendStatus === 'configured-untested' ? 'Same-origin Serverroute eingetragen; noch nicht geprüft.' :
          c.backendStatus === 'checking' ? 'Verbindung oder Anfrage wird geprüft.' :
          c.backendStatus === 'reachable' ? 'Serververbindung bestätigt.' :
          c.backendStatus === 'unreachable' ? 'Serverroute derzeit nicht erreichbar.' :
          c.backendStatus === 'unavailable' ? 'Provider-Modul nicht verfügbar.' : 'Konfigurations- oder Serverfehler.') +
        '</p></article>' +
        '<article class="hdj-card"><span>🧠</span><b>Lokale KI</b><p>' +
        (c.localAIStatus === 'ready' ? 'KI-Engine geladen und bereit.' : c.localAIStatus === 'not-ready' ? 'KI-Engine vorhanden, aber noch nicht geladen.' : c.localAIStatus === 'unavailable' ? 'KI-Engine nicht verfügbar.' : 'Statusprüfung fehlgeschlagen.') +
        '</p></article>' +
        '<article class="hdj-card"><span>🦾</span><b>Living Cyborg</b><p>' + (c.livingAvatar ? 'Die gemeinsame Avatar-Oberfläche ist verfügbar.' : 'Avatar-Modul nicht verfügbar.') + '</p></article></div>' +
        '<div class="hdj-section"><h3>Schnellstart</h3><div class="hdj-actions">' +
        '<button type="button" data-open-app="arztbuch">🩺 Arztbuch</button><button type="button" data-open-app="anatomy">🦴 3D Anatomie</button>' +
        '<button type="button" data-open-app="fahrschule">🚗 Fahrschule</button><button type="button" data-open-app="music-studio">🎼 Musikstudio</button>' +
        '<button type="button" data-open-app="video-studio">🎬 Videostudio</button><button type="button" data-open-app="ai-voice-core">🎙️ Voice Core</button>' +
        '</div></div><div class="hdj-section"><h3>Erste Befehle</h3><div class="hdj-chips">' +
        '<button data-shortcut="Hilfe">Hilfe</button><button data-shortcut="Systemstatus">Systemstatus</button><button data-shortcut="Welche Apps gibt es?">App-Liste</button><button data-shortcut="Wie spät ist es?">Uhrzeit</button>' +
        '</div></div>',
      commands: '<div class="hdj-section"><h3>Sprich oder schreibe mit Jarvis</h3><p class="hdj-muted">Die Spracheingabe startet nur nach deinem Klick. Das Mikrofon bleibt nicht dauerhaft aktiv.</p>' +
        '<form data-jarvis-form><label for="hdj-command">Lokaler HalDo-Befehl</label><textarea id="hdj-command" data-jarvis-input rows="3" placeholder="Zum Beispiel: Öffne HalDo Arztbuch oder Systemstatus"></textarea>' +
        '<div class="hdj-actions"><button class="primary" type="submit">➤ Befehl ausführen</button><button type="button" data-jarvis-listen>🎤 Zuhören</button><button type="button" data-jarvis-stop>⏹ Stop</button><button type="button" data-shortcut="Hilfe">Hilfe</button></div></form>' +
        '<div class="hdj-response" data-jarvis-response aria-live="polite">Lokale Befehle funktionieren unabhängig vom externen KI-Server.</div></div>' +
        '<div class="hdj-section"><h3>🔒 Sichere Provider-Anfrage</h3><p class="hdj-muted">Die Frage wird nur nach deiner ausdrücklichen Bestätigung an den gleich-originigen HalDo-Server gesendet. Ohne Serverroute und gültige Sitzung wird nichts übertragen. API-Schlüssel werden nicht im Browser gespeichert.</p>' +
        '<form data-jarvis-ai-form><label for="hdj-ai-question">Deine Frage an HalDo KI</label><textarea id="hdj-ai-question" data-jarvis-ai-input rows="3" maxlength="8000" placeholder="Frage eingeben – externe Übertragung erst nach Bestätigung"></textarea>' +
        '<div class="hdj-actions"><button class="primary" type="submit" data-jarvis-ai-send>🛡️ Sicher an HalDo KI senden</button></div></form>' +
        '<div class="hdj-response" data-jarvis-ai-response aria-live="polite">Backend-Status: ' + esc(c.backendStatus) + '. Noch keine externe Anfrage gesendet.</div></div>',
      skills: '<div class="hdj-section"><h3>Jarvis Skill-System</h3><p class="hdj-muted">Skills sind registrierte HalDo-Funktionen. Jede Fähigkeit besitzt eine Risikostufe. Bestätigungspflichtige Aktionen werden ohne Freigabe nicht ausgeführt; gesperrte Aktionen bleiben gesperrt.</p>' +
        '<div class="hdj-skill-list">' + skillMarkup() + '</div></div>',
      activity: '<div class="hdj-section"><h3>Aktivitätsprotokoll dieser Sitzung</h3><p class="hdj-muted">Aus Datenschutzgründen werden hier nur Aktionsarten, Status und Uhrzeiten angezeigt. Gesprochene Texte und komplette Befehle werden nicht dauerhaft gespeichert.</p><div data-jarvis-activity></div></div>',
      settings: '<div class="hdj-section"><h3>Einstellungen</h3><label class="hdj-setting"><input type="checkbox" data-jarvis-autospeak ' + (p.autoSpeak ? 'checked' : '') + '> Jarvis-Antworten mit der gemeinsamen HalDo-Stimme vorlesen</label>' +
        '<p class="hdj-muted">Sprache, installierte Stimmen und Mikrofonberechtigungen verwaltet der gemeinsame HalDo Voice Hub. Keine API-Schlüssel werden in dieser App gespeichert.</p>' +
        '<div class="hdj-status-list"><div>Registrierte Apps <b>' + c.appCount + '</b></div><div>Spracheingabe <b>' + (c.speechInput ? 'verfügbar' : 'nicht verfügbar') + '</b></div><div>Sprachausgabe <b>' + (c.speechOutput ? 'verfügbar' : 'nicht verfügbar') + '</b></div><div>Lokale KI <b>' + (c.localAIStatus === 'ready' ? 'bereit' : c.localAIStatus === 'not-ready' ? 'nicht geladen' : c.localAIStatus === 'unavailable' ? 'nicht verfügbar' : 'Fehler') + '</b></div><div>Externes KI-Backend <b data-jarvis-backend-state>' + esc(c.backendStatus) + '</b></div><div>Jarvis-Speicher <b>' + (c.preferenceStorageStatus === 'ok' ? 'lesbar' : c.preferenceStorageStatus === 'missing' ? 'noch nicht angelegt' : c.preferenceStorageStatus === 'corrupt' ? 'beschädigt' : c.preferenceStorageStatus === 'invalid-value' ? 'ungültiges Format' : c.preferenceStorageStatus === 'unavailable' ? 'nicht lesbar' : 'ungeprüft') + '</b></div><div>Sicherer Kontext <b>' + (c.secureContext ? 'ja' : 'nein') + '</b></div></div><div class="hdj-actions"><button type="button" data-jarvis-provider-probe>🔎 Sichere Serververbindung prüfen</button></div><p class="hdj-muted" data-jarvis-provider-feedback>Es werden keine Anbieter-Schlüssel im Browser gespeichert. Der Server-Endpunkt muss separat bereitgestellt werden.</p></div>'
    };
    var tabs = [['overview','Übersicht'],['commands','Befehle'],['skills','Fähigkeiten'],['activity','Aktivität'],['settings','Einstellungen']];
    root.innerHTML = '<div class="hdj">' +
      '<style>.hdj{--jarvis:#5eead4;color:var(--text,#eaf2ff);font:13px/1.5 system-ui,sans-serif;padding:14px;background:linear-gradient(145deg,#071525,#101d39);border-radius:16px;box-sizing:border-box;min-height:570px}.hdj *{box-sizing:border-box}.hdj-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:16px;border:1px solid #5eead444;border-radius:15px;background:radial-gradient(circle at 88% 0,#14b8a633,transparent 55%),#0e2037}.hdj-title{font-size:21px;font-weight:900}.hdj-sub,.hdj-muted{font-size:11px;color:#aab8cf;line-height:1.55}.hdj-status{border:1px solid #5eead455;background:#0a3b3b;color:#a7f3e6;padding:5px 9px;border-radius:20px;font-size:10px;white-space:nowrap}.hdj-tabs{display:flex;gap:6px;overflow:auto;margin:12px 0}.hdj-tabs button,.hdj button{border:1px solid #5eead444;border-radius:10px;background:#102d43;color:#e8f5ff;padding:9px 12px;font:inherit;font-weight:750;cursor:pointer}.hdj-tabs button.active,.hdj button.primary{background:linear-gradient(120deg,#0e7490,#0f766e);border-color:#5eead4}.hdj-panel{display:none}.hdj-panel.active{display:block}.hdj-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:9px}.hdj-card,.hdj-section{padding:14px;margin:9px 0;border:1px solid #ffffff20;border-radius:13px;background:#0b1c31}.hdj-card span{display:block;font-size:24px;margin-bottom:8px}.hdj-card b{font-size:13px}.hdj-card p{font-size:11px;color:#aab8cf;line-height:1.5;margin:6px 0 0}.hdj-actions,.hdj-chips{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}.hdj button{font-size:11px}.hdj label{display:block;font-size:11px;margin:8px 0 5px;color:#c5d2e6}.hdj textarea{width:100%;resize:vertical;min-height:80px;background:#061326;color:#f4f8ff;border:1px solid #5eead444;border-radius:10px;padding:11px;font:inherit}.hdj-response{padding:13px;margin-top:12px;min-height:54px;border-radius:11px;background:#062c35;border:1px solid #5eead444;color:#c9fff3;white-space:pre-wrap;overflow-wrap:anywhere}.hdj-response[data-state="error"]{background:#391b26;border-color:#fb7185;color:#ffe4e6}.hdj-response[data-state="working"]{opacity:.8}.hdj-skill-list{display:grid;gap:7px}.hdj-skill{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:10px;border:1px solid #ffffff18;border-radius:10px;background:#081729}.hdj-skill b{font-size:12px}.hdj-skill p{font-size:10px;color:#aab8cf;margin:3px 0 0}.hdj-skill-action{margin-top:7px}.hdj-skill-action button{font-size:10px;padding:6px 9px}.hdj-risk{white-space:nowrap;font-size:9px;border-radius:20px;padding:4px 7px}.hdj-risk.safe{background:#0b493d;color:#a7f3d0}.hdj-risk.confirm{background:#594319;color:#fde68a}.hdj-risk.blocked{background:#5b202c;color:#fecdd3}.hdj-activity-item{display:grid;grid-template-columns:65px 1fr;gap:3px 8px;padding:9px;border-bottom:1px solid #ffffff15}.hdj-activity-item time{grid-row:span 2;color:#8da2bd;font-size:10px}.hdj-activity-item b{font-size:11px}.hdj-activity-item span{font-size:10px;color:#aab8cf}.hdj-empty{padding:20px;text-align:center;color:#91a5bd;font-size:11px}.hdj-setting{display:flex!important;align-items:center;gap:8px}.hdj-setting input{width:auto}.hdj-status-list{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:12px}.hdj-status-list div{padding:10px;border-radius:8px;background:#081729;color:#aab8cf;font-size:10px}.hdj-status-list b{display:block;color:#e6fffb;font-size:12px;margin-top:4px}.hdj-foot{font-size:10px;color:#7f93ae;margin:12px 2px 2px}@media(max-width:520px){.hdj{padding:9px}.hdj-head{padding:11px}.hdj-title{font-size:17px}.hdj-status-list{grid-template-columns:1fr}}</style>' +
      '<div class="hdj-head"><div><div class="hdj-title">🤖 HalDo Jarvis AI Pro Max</div><div class="hdj-sub">Eigenständiger Assistent · gemeinsame HalDo-Stimme · kontrollierte Skills · Build ' + BUILD + '</div></div><span class="hdj-status" data-jarvis-status>Bereit</span></div>' +
      '<div class="hdj-tabs">' + tabs.map(function (tab) { return '<button type="button" data-jarvis-tab="' + tab[0] + '" class="' + (activeTab === tab[0] ? 'active' : '') + '">' + tab[1] + '</button>'; }).join('') + '</div>' +
      tabs.map(function (tab) { return '<section class="hdj-panel ' + (activeTab === tab[0] ? 'active' : '') + '" data-jarvis-panel="' + tab[0] + '">' + panels[tab[0]] + '</section>'; }).join('') +
      '<div class="hdj-foot">Jarvis steuert nur ausdrücklich integrierte HalDo-Funktionen. Kein stiller Mikrofonbetrieb, keine beliebige Shell-/Codeausführung und keine unbestätigten externen Aktionen.</div></div>';
    root.querySelectorAll('[data-jarvis-tab]').forEach(function (button) {
      button.addEventListener('click', function () { activeTab = button.dataset.jarvisTab; render(); });
    });
    var form = root.querySelector('[data-jarvis-form]');
    if (form) form.addEventListener('submit', function (event) {
      event.preventDefault();
      var input = root.querySelector('[data-jarvis-input]');
      var value = input ? input.value : '';
      execute(value).then(function () { if (input) input.value = ''; });
    });
    var aiForm = root.querySelector('[data-jarvis-ai-form]');
    if (aiForm) aiForm.addEventListener('submit', function (event) {
      event.preventDefault();
      var input = root.querySelector('[data-jarvis-ai-input]');
      var output = root.querySelector('[data-jarvis-ai-response]');
      var button = root.querySelector('[data-jarvis-ai-send]');
      var question = input ? String(input.value || '').trim() : '';
      if (!question) {
        if (output) { output.textContent = 'Bitte zuerst eine Frage eingeben.'; output.dataset.state = 'error'; }
        return;
      }
      if (!H.JarvisProvider || typeof H.JarvisProvider.chat !== 'function') {
        if (output) { output.textContent = 'Der sichere Provider-Client ist nicht verfügbar. Es wurde nichts gesendet.'; output.dataset.state = 'error'; }
        return;
      }
      var approved = false;
      try {
        approved = typeof global.confirm === 'function' &&
          global.confirm('HalDo Jarvis – externe KI-Anfrage\\n\\nDeine Frage wird an den gleich-originigen HalDo-Server übertragen.\\nProvider-Schlüssel bleiben auf dem Server.\\n\\nJetzt einmalig senden?');
      } catch (_) { approved = false; }
      if (!approved) {
        if (output) { output.textContent = 'Nicht freigegeben. Es wurde nichts gesendet.'; output.dataset.state = ''; }
        addActivity('Externe KI-Anfrage', 'Nicht freigegeben');
        return;
      }
      if (button) button.disabled = true;
      if (output) { output.textContent = 'Sichere Anfrage wird übertragen …'; output.dataset.state = 'working'; }
      H.JarvisProvider.chat([{role:'user', content:question}]).then(function (result) {
        if (!root || !root.isConnected || !output) return;
        if (result && result.ok) {
          output.textContent = result.reply;
          output.dataset.state = '';
          if (input) input.value = '';
          addActivity('Externe KI-Anfrage', 'Antwort empfangen; Frage und Antwort nicht protokolliert');
        } else {
          output.textContent = result && result.message ? result.message : 'Die KI-Anfrage konnte nicht verarbeitet werden.';
          output.dataset.state = 'error';
          addActivity('Externe KI-Anfrage', result && result.status ? result.status : 'Fehler');
        }
      }).catch(function () {
        if (output) { output.textContent = 'Die KI-Anfrage ist fehlgeschlagen. Es wurden keine technischen Details oder Schlüssel ausgegeben.'; output.dataset.state = 'error'; }
        addActivity('Externe KI-Anfrage', 'Fehler');
      }).then(function () {
        if (button) button.disabled = false;
      });
    });
    var providerProbeButton = root.querySelector('[data-jarvis-provider-probe]');
    if (providerProbeButton) providerProbeButton.addEventListener('click', function () {
      var feedback = root.querySelector('[data-jarvis-provider-feedback]');
      var backendState = root.querySelector('[data-jarvis-backend-state]');
      providerProbeButton.disabled = true;
      if (feedback) feedback.textContent = 'Verbindung wird geprüft …';
      H.JarvisProvider.probe().then(function (result) {
        if (!root || !root.isConnected) return;
        if (backendState) backendState.textContent = result.state;
        if (feedback) feedback.textContent = result.message;
        addActivity('KI-Server prüfen', result.state);
      }).catch(function () {
        if (feedback) feedback.textContent = 'Statusprüfung fehlgeschlagen.';
      }).then(function () {
        providerProbeButton.disabled = false;
      });
    });
    root.querySelectorAll('[data-shortcut]').forEach(function (button) {
      button.addEventListener('click', function () {
        activeTab = 'commands'; render();
        var input = root.querySelector('[data-jarvis-input]');
        if (input) { input.value = button.dataset.shortcut; input.focus(); }
      });
    });
    root.querySelectorAll('[data-open-app]').forEach(function (button) {
      button.addEventListener('click', function () { var app = resolveApp(button.dataset.openApp); if (app) openApp(app); });
    });
    root.querySelectorAll('[data-skill-run]').forEach(function (button) {
      button.addEventListener('click', function () {
        var skillId = button.dataset.skillRun;
        button.disabled = true;
        runSkillFromUi(skillId, {}).then(function (result) {
          var label = skills.get(skillId);
          var name = label ? label.name : skillId;
          addActivity('Skill: ' + name, result.status);
          setReply(result.status === 'completed'
            ? 'Skill „' + name + '“ wurde ausgeführt.'
            : (result.message || 'Skill wurde nicht ausgeführt.'), result.status === 'completed' ? 'info' : 'error');
          button.disabled = false;
        });
      });
    });
    var listen = root.querySelector('[data-jarvis-listen]');
    if (listen) listen.addEventListener('click', function () {
      if (!H.VoiceHub || typeof H.VoiceHub.listen !== 'function') { setReply('Der gemeinsame Voice Hub ist nicht verfügbar.', 'error'); return; }
      activeTab = 'commands'; H.VoiceHub.listen();
      setReply('Mikrofonstart wurde angefordert. Der Browser fragt gegebenenfalls nach deiner Berechtigung.');
    });
    var stop = root.querySelector('[data-jarvis-stop]');
    if (stop) stop.addEventListener('click', function () {
      if (H.VoiceHub && typeof H.VoiceHub.stop === 'function') H.VoiceHub.stop();
      setReply('Sprachsteuerung gestoppt.');
    });
    var autoSpeak = root.querySelector('[data-jarvis-autospeak]');
    if (autoSpeak) autoSpeak.addEventListener('change', function () {
      var p = preferences();
      var requestedValue = autoSpeak.checked;
      p.autoSpeak = requestedValue;
      if (!savePreferences(p)) {
        autoSpeak.checked = !requestedValue;
        setReply('Jarvis-Einstellung wurde nicht gespeichert. Die vorherige Einstellung bleibt aktiv.', 'error');
        return;
      }
      notify('Jarvis-Einstellung gespeichert.', 'success');
    });
    renderActivity();
  }
  function subscribeVoice() {
    if (!H.VoiceHub || typeof H.VoiceHub.on !== 'function') return;
    voiceUnsubscribers.push(H.VoiceHub.on('state', function (payload) {
      if (root && root.isConnected) {
        var status = root.querySelector('[data-jarvis-status]');
        if (status && payload && payload.state) status.textContent = payload.state === 'listening' ? 'Hört zu' : payload.state === 'speaking' ? 'Spricht' : payload.state === 'thinking' ? 'Denkt nach' : 'Bereit';
      }
    }));
    voiceUnsubscribers.push(H.VoiceHub.on('transcript', function (payload) {
      if (root && root.isConnected && payload && payload.text) {
        var box = root.querySelector('[data-jarvis-response]');
        if (box) box.textContent = 'Spracherkennung: ' + payload.text;
      }
    }));
  }
  function open() {
    if (root && root.isConnected) {
      var existing = root.closest('.win-pro');
      if (existing) { existing.classList.add('active'); existing.style.zIndex = '9999'; }
      return windowId;
    }
    activeTab = 'overview';
    windowId = uid();
    H.Win.open('🤖 ' + APP_NAME, '<div class="hdj-root" id="' + esc(windowId) + '"></div>', {w:820, h:760});
    global.setTimeout(function () {
      root = global.document.getElementById(windowId);
      if (!root || !root.isConnected) return;
      render();
      subscribeVoice();
      if (observer) observer.disconnect();
      observer = new MutationObserver(function () {
        if (root && !root.isConnected) {
          voiceUnsubscribers.forEach(function (unsubscribe) { try { unsubscribe(); } catch (_) {} });
          voiceUnsubscribers = [];
          observer.disconnect(); observer = null; root = null; windowId = '';
        }
      });
      observer.observe(global.document.body, {childList:true, subtree:true});
    }, 80);
    return windowId;
  }
  function status() {
    var c = capabilities();
    return Object.assign({version:BUILD, appId:APP_ID, appName:APP_NAME, skillCount:skills.size}, c);
  }

  H.Jarvis = {
    id:APP_ID, name:APP_NAME, version:BUILD, open:open, execute:execute,
    status:status, statusSummary:statusSummary,
    listSkills:function(){return Array.from(skills.values()).map(function (skill) {
      return {id:skill.id,name:skill.name,description:skill.description,permission:skill.permission,permissionLabel:skill.permissionLabel,risk:skill.risk};
    });},
    runSkill:runSkill
  };
  H.jarvis = H.Jarvis;

  if (H.Registry && Array.isArray(H.Registry.featured)) {
    var existing = H.Registry.featured.find(function (item) { return item && item.id === APP_ID; });
    if (existing) { existing.n = APP_NAME; existing.i = '🤖'; }
    else H.Registry.featured.push({id:APP_ID, n:APP_NAME, i:'🤖'});
  }
  if (H.Master && typeof H.Master.getCategoryApps === 'function' && !H.Master.__jarvisCategoryExtension) {
    var previousCategoryLookup = H.Master.getCategoryApps.bind(H.Master);
    H.Master.getCategoryApps = function (letter) {
      var entries = previousCategoryLookup(letter) || [];
      if (letter !== 'A' || entries.some(function (entry) { return entry && entry.id === APP_ID; })) return entries;
      return entries.concat([{id:APP_ID, name:APP_NAME, icon:'🤖'}]);
    };
    H.Master.__jarvisCategoryExtension = true;
  }
  try {
    if (H.AppVoice && typeof H.AppVoice.command === 'function') {
      H.AppVoice.command('jarvis-status', ['jarvis status','systemstatus jarvis','wie geht es jarvis'], function () { return statusSummary(); });
      H.AppVoice.command('jarvis-help', ['jarvis hilfe','jarvis hilf mir','jarvis befehle'], function () { return HELP_TEXT; });
      H.AppVoice.command('jarvis-date-time', ['jarvis wie spät ist es','jarvis uhrzeit','jarvis aktuelles datum'], function () { return dateTimeSummary(); });
      H.AppVoice.command('jarvis-app-list', ['jarvis welche apps','jarvis zeige apps','jarvis app liste'], function () { return appListSummary(); });
    }
  } catch (error) { console.warn('[HalDo Jarvis] Sprachbefehl konnte nicht registriert werden:', error); }

  console.info('HalDo Jarvis AI Pro Max v' + BUILD + ' bereit: eigener App-Start, kontrollierte Skills und gemeinsamer Voice Hub.');
})(window);
