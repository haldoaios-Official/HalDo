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
  // Fixed capability policy for first-party integrations. This is an allowlist,
  // not a JavaScript sandbox against arbitrary same-origin code.
  var PERMISSION_POLICY = Object.freeze({
    'system.read': Object.freeze({risk:'safe', label:'HalDo-Systemdaten lesen'}),
    'time.read': Object.freeze({risk:'safe', label:'Lokale Zeit lesen'}),
    'apps.open': Object.freeze({risk:'safe', label:'Registrierte HalDo-App öffnen'}),
    'voice.read': Object.freeze({risk:'safe', label:'Aktives Fenster vorlesen'}),
    'avatar.update': Object.freeze({risk:'safe', label:'Erlaubten Avatar-Zustand setzen'}),
    'vehicle.read': Object.freeze({risk:'safe', label:'Lokales Fahrzeugprofil lesen'}),
    'camera.read': Object.freeze({risk:'safe', label:'Lokales Kamera-Inventar lesen'}),
    'data.write': Object.freeze({risk:'confirm', label:'Daten verändern'}),
    'system.modify': Object.freeze({risk:'confirm', label:'Systemeinstellungen verändern'}),
    'external.send': Object.freeze({risk:'confirm', label:'Externe Aktion senden'}),
    'code.execute': Object.freeze({risk:'blocked', label:'Beliebigen Code ausführen'}),
    'system.admin': Object.freeze({risk:'blocked', label:'Administrative Systemaktion'})
  });
  var CORE_SKILL_PERMISSIONS = Object.freeze({
    'system-status':'system.read',
    'date-time':'time.read',
    'open-app':'apps.open',
    'read-active':'voice.read',
    'system-modification-template':'system.modify',
    'arbitrary-code':'code.execute'
  });
  var EXTENSION_SKILL_PERMISSIONS = Object.freeze({
    'device-hub-summary':'system.read',
    'device-hub-connected-apps':'system.read',
    'device-hub-device-control':'system.admin',
    'device-hub-cyborg-activity':'avatar.update',
    'car-kitt-status':'vehicle.read',
    'security-camera-inventory':'camera.read'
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
  function preferences() {
    var defaults = {autoSpeak:false, language:'de-DE'};
    try { return Object.assign({}, defaults, H.Store.get(PREF_KEY, {})); }
    catch (_) { return defaults; }
  }
  function savePreferences(value) {
    try {
      if (H.Store && typeof H.Store.setOrThrow === 'function') H.Store.setOrThrow(PREF_KEY, value);
      else if (H.Store.set(PREF_KEY, value) === false) throw new Error('Der HalDo-Speicher hat den Schreibvorgang abgelehnt.');
      return true;
    } catch (error) {
      notify('Jarvis-Einstellungen konnten nicht gespeichert werden: ' + (error && error.message || error), 'error');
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
  function providerStatus() {
    if (!H.JarvisProvider || typeof H.JarvisProvider.status !== 'function') return {state:'not-configured',message:'Kein sicherer HalDo-Server ist konfiguriert.'};
    try { return H.JarvisProvider.status(); } catch (_) { return {state:'error',message:'Der sichere Providerstatus konnte nicht gelesen werden.'}; }
  }
  function backendConfigured() {
    var state=providerStatus().state;
    return state==='configured-untested'||state==='checking'||state==='reachable'||state==='unreachable';
  }
  function capabilities() {
    return {
      appCount: registry().length,
      voiceHub: !!(H.VoiceHub && typeof H.VoiceHub.process === 'function'),
      speechOutput: !!(global.speechSynthesis && global.SpeechSynthesisUtterance),
      speechInput: !!(global.SpeechRecognition || global.webkitSpeechRecognition),
      backendConfigured: backendConfigured(),
      backendStatus: providerStatus().state,
      livingAvatar: !!(H.LivingAvatar && typeof H.LivingAvatar.open === 'function'),
      secureContext: !!global.isSecureContext
    };
  }
  function statusSummary() {
    var c = capabilities();
    return 'Jarvis-Systemstatus: ' + c.appCount + ' registrierte HalDo-Apps. ' +
      'Voice Hub: ' + (c.voiceHub ? 'verbunden' : 'nicht verfügbar') + '. ' +
      'Sprachausgabe: ' + (c.speechOutput ? 'verfügbar' : 'nicht verfügbar') + '. ' +
      'Spracheingabe: ' + (c.speechInput ? 'verfügbar' : 'nicht verfügbar') + '. ' +
      'KI-Backend: ' + c.backendStatus + '. Eine lokale URL-Einstellung gilt nicht als sichere Serververbindung.';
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
  var HELP_TEXT = 'Jarvis-Befehle: „Öffne Arztbuch“, „Starte Fahrschule“, „Öffne 3D Anatomie“, „Öffne HalDo AI“, „Öffne HalDo KI“, „Öffne Cyborg“, „Öffne Roboter“, „Systemstatus“, „Welche Apps gibt es?“, „Lies die aktive App vor“, „Öffne Voice Hub“ und „Stop“. Für freie KI-Antworten muss ein sicherer HTTPS-KI-Backend-Dienst verbunden sein.';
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
  function openPersona(persona) {
    var allowed = ['ai','ki','cyborg','robot','hologram'];
    var next = String(persona || '').toLowerCase();
    if (allowed.indexOf(next) === -1) return false;
    var opened = false;
    try {
      if (H.AssistantCore && typeof H.AssistantCore.openPersona === 'function') {
        opened = H.AssistantCore.openPersona(next) !== false;
      } else if (H.LivingAvatar && typeof H.LivingAvatar.open === 'function') {
        opened = H.LivingAvatar.open(next) !== false;
      }
    } catch (error) {
      setReply('Die HalDo-Identität konnte nicht geöffnet werden: ' + error.message, 'error');
      return false;
    }
    if (!opened) {
      setReply('Die HalDo-Identität ' + next + ' ist aktuell nicht verfügbar.', 'error');
      return false;
    }
    addActivity('HalDo-Identität öffnen: ' + next, 'Living Avatar gestartet');
    setReply('HalDo ' + next.toUpperCase() + ' wurde über die gemeinsame Identitätsbrücke geöffnet.');
    return true;
  }
  async function execute(raw) {
    var input = String(raw || '').trim();
    if (!input) { setReply('Gib einen Befehl ein oder starte die Spracheingabe.', 'error'); return ''; }
    var q = normalize(input);
    setReply('Befehl wird geprüft …', 'working');

    var personaMatch = input.match(/^(?:bitte\s+)?(?:oeffne|öffne|starte|zeige|open|launch)\s+(?:haldo\s+)?(ai|ki|cyborg|robot|roboter|hologram|hologramm)$/i);
    if (personaMatch) {
      var role = personaMatch[1].toLowerCase();
      if (role === 'roboter' || role === 'robot') role = 'robot';
      if (role === 'hologram' || role === 'hologramm') role = 'hologram';
      return openPersona(role) ? 'HalDo-Identität ' + role + ' geöffnet.' : '';
    }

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
      openPersona('cyborg'); return 'Cyborg geöffnet.';
    }
    var openMatch = input.match(/^(?:bitte\s+)?(?:oeffne|öffne|starte|zeige|open|launch)\s+(.+)$/i);
    if (openMatch) {
      var app = resolveApp(openMatch[1]);
      if (app) { openApp(app); return 'Startauftrag für ' + (app.n || app.id) + ' übergeben.'; }
    }

    if (H.VoiceHub && typeof H.VoiceHub.process === 'function') {
      try {
        var reply = await H.VoiceHub.process(input, { __haldoJarvisFallback:true });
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

  function storeSkill(skill, permission) {
    if (!skill || !/^[a-z0-9][a-z0-9._-]{1,63}$/i.test(String(skill.id || '')) ||
        typeof skill.run !== 'function' || !String(skill.name || '').trim()) {
      throw new Error('Ungültiger Jarvis-Skill: ID, Name und run-Funktion sind erforderlich.');
    }
    var policy = PERMISSION_POLICY[permission];
    if (!policy) throw new Error('Unbekannte Jarvis-Berechtigung: ' + permission);
    if (skill.permission && skill.permission !== permission) {
      throw new Error('Berechtigungszuordnung für Jarvis-Skill stimmt nicht: ' + skill.id);
    }
    if (skill.risk && skill.risk !== policy.risk) {
      throw new Error('Risikostufe widerspricht der festen Jarvis-Berechtigung: ' + skill.id);
    }
    if (skills.has(skill.id)) throw new Error('Jarvis-Skill ist bereits registriert: ' + skill.id);
    skills.set(skill.id, {
      id:skill.id, name:String(skill.name), description:String(skill.description || ''),
      permission:permission, permissionLabel:policy.label, risk:policy.risk, run:skill.run
    });
    if (root && root.isConnected) render();
    return function () {
      var removed = skills.delete(skill.id);
      if (removed && root && root.isConnected) render();
    };
  }
  function registerCoreSkill(skill) {
    var permission = skill && CORE_SKILL_PERMISSIONS[skill.id];
    if (!permission) throw new Error('Unbekannter Jarvis-Core-Skill: ' + (skill && skill.id));
    return storeSkill(skill, permission);
  }
  // Existing first-party modules may register only an explicitly listed ID.
  // The permission and risk are derived here; callers cannot elevate either.
  function registerSkill(skill) {
    var id = skill && String(skill.id || '');
    var permission = EXTENSION_SKILL_PERMISSIONS[id];
    if (!permission) throw new Error('Nicht freigegebene Jarvis-Erweiterungs-Skill-ID: ' + id);
    return storeSkill(skill, permission);
  }
  function contextFingerprint(context) {
    try { return JSON.stringify(context == null ? {} : context); }
    catch (_) { return null; }
  }
  var issuedApprovals = new WeakSet();
  var consumedApprovals = new WeakSet();
  function issueApproval(skill, context) {
    var fingerprint = contextFingerprint(context);
    if (fingerprint === null) return null;
    var approval = Object.freeze({
      skillId: skill.id,
      expiresAt: Date.now() + 10000,
      contextFingerprint: fingerprint
    });
    issuedApprovals.add(approval);
    return approval;
  }
  function consumeApproval(approval, skill, context) {
    if (!approval || !issuedApprovals.has(approval) || consumedApprovals.has(approval)) return false;
    if (approval.skillId !== skill.id || approval.expiresAt <= Date.now()) return false;
    var fingerprint = contextFingerprint(context);
    if (fingerprint === null || approval.contextFingerprint !== fingerprint) return false;
    consumedApprovals.add(approval);
    return true;
  }
  async function executeSkill(skill, context) {
    try {
      return {ok:true, status:'completed', result:await skill.run(context || {})};
    } catch (error) {
      return {ok:false, status:'error', message:error && error.message ? error.message : String(error)};
    }
  }
  // Public callers can run safe skills, but cannot approve confirm-risk skills
  // by passing a boolean or any other caller-created third argument.
  async function runSkill(id, context) {
    var skill = skills.get(id);
    if (!skill) return {ok:false, status:'not-found', message:'Unbekannter Skill: ' + id};
    if (skill.risk === 'blocked') return {ok:false, status:'blocked', message:'Dieser Skill ist aus Sicherheitsgründen gesperrt.'};
    if (skill.risk === 'confirm') {
      return {ok:false, status:'confirmation-required', message:'Für „' + skill.name + '“ muss die Freigabe sichtbar in Jarvis erteilt werden.'};
    }
    return executeSkill(skill, context);
  }
  async function runSkillFromUi(id, context) {
    var skill = skills.get(id);
    if (!skill) return {ok:false, status:'not-found', message:'Unbekannter Skill: ' + id};
    if (skill.risk === 'blocked') return {ok:false, status:'blocked', message:'Dieser Skill ist aus Sicherheitsgründen gesperrt.'};
    if (skill.risk !== 'confirm') return executeSkill(skill, context);
    if (typeof global.confirm !== 'function') {
      return {ok:false, status:'confirmation-unavailable', message:'Der Browser stellt keinen Bestätigungsdialog bereit.'};
    }
    var approved = false;
    try {
      approved = global.confirm('HalDo Jarvis – ausdrückliche Freigabe\\n\\nAktion: ' + skill.name +
        '\\nBeschreibung: ' + (skill.description || 'Keine Beschreibung vorhanden.') +
        '\\n\\nNur diese eine Aktion wird freigegeben. Fortfahren?');
    } catch (_) { approved = false; }
    if (!approved) return {ok:false, status:'not-approved', message:'Nicht freigegeben. Die Aktion wurde nicht ausgeführt.'};
    var approval = issueApproval(skill, context || {});
    if (!consumeApproval(approval, skill, context || {})) {
      return {ok:false, status:'approval-invalid', message:'Die einmalige Freigabe ist ungültig oder abgelaufen.'};
    }
    return executeSkill(skill, context);
  }
  registerCoreSkill({id:'system-status', name:'Systemstatus lesen', description:'Liest nur technische Verfügbarkeiten der Browser-/HalDo-Schnittstellen.', risk:'safe', run:statusSummary});
  registerCoreSkill({id:'date-time', name:'Datum und Uhrzeit', description:'Liest die lokale Browserzeit.', risk:'safe', run:function(){return new Date().toLocaleString('de-DE');}});
  registerCoreSkill({id:'open-app', name:'HalDo-App öffnen', description:'Startet eine existierende App über die offizielle HalDo-Registry.', risk:'safe', run:function(context){var app=resolveApp(context.app||'');if(!app)throw new Error('App nicht in der Registry gefunden.');return openApp(app);}});
  registerCoreSkill({id:'read-active', name:'Aktives Fenster vorlesen', description:'Verwendet den gemeinsamen Voice Hub.', risk:'safe', run:function(){if(!H.VoiceHub||!H.VoiceHub.readActive)throw new Error('Voice Hub nicht verfügbar.');return H.VoiceHub.readActive();}});
  registerCoreSkill({id:'system-modification-template', name:'Systemänderung', description:'Vorlage für künftige Aktionen, die eine Bestätigung brauchen.', risk:'confirm', run:function(){return 'Die bestätigungspflichtige Aktion wurde freigegeben.';}});
  registerCoreSkill({id:'arbitrary-code', name:'Beliebige Codeausführung', description:'Nicht unterstützt und ausdrücklich gesperrt.', risk:'blocked', run:function(){throw new Error('Nicht verfügbar.');}});

  function skillMarkup() {
    var items = Array.from(skills.values());
    return items.map(function (skill) {
      var action = skill.risk === 'blocked' ? '' :
        '<button type="button" class="hdj-skill-run" data-jarvis-skill-run="' + esc(skill.id) + '">' +
        (skill.risk === 'confirm' ? 'Prüfen &amp; bestätigen' : 'Ausführen') + '</button>';
      return '<div class="hdj-skill" data-skill-id="' + esc(skill.id) + '"><div><b>' + esc(skill.name) +
        '</b><p>' + esc(skill.description) + '</p><small class="hdj-muted" data-skill-permission="' + esc(skill.permission) +
        '">Berechtigung: ' + esc(skill.permissionLabel) + ' (' + esc(skill.permission) + ')</small>' +
        '<div class="hdj-skill-actions">' + action + '</div></div><span class="hdj-risk ' + esc(skill.risk) + '">' +
        (skill.risk === 'safe' ? 'Sicher' : skill.risk === 'confirm' ? 'Bestätigung' : 'Gesperrt') + '</span></div>';
    }).join('');
  }
  function render() {
    if (!root || !root.isConnected) return;
    var p = preferences(), c = capabilities();
    var providerInfo = providerStatus();
    var sharedLanguage = H.AssistantCore && typeof H.AssistantCore.getLanguage === 'function' ?
      H.AssistantCore.getLanguage() : (H.VoiceHub && typeof H.VoiceHub.getLanguage === 'function' ? H.VoiceHub.getLanguage() : 'de-DE');
    var sharedLanguages = H.AssistantCore && typeof H.AssistantCore.getLanguages === 'function' ?
      H.AssistantCore.getLanguages() : [{locale:'de-DE',name:'Deutsch'},{locale:'en-US',name:'English'}];
    var languageOptions = sharedLanguages.map(function (item) {
      return '<option value="' + esc(item.locale) + '"' + (item.locale === sharedLanguage ? ' selected' : '') + '>' +
        esc(item.name) + '</option>';
    }).join('');
    var panels = {
      overview: '<div class="hdj-grid"><article class="hdj-card"><span>🤖</span><b>Jarvis-Kern</b><p>Lokale Befehle und Skill-Verwaltung sind aktiv.</p></article>' +
        '<article class="hdj-card"><span>🎙️</span><b>Voice Hub</b><p>' + (c.voiceHub ? 'Gemeinsame Sprachschnittstelle verfügbar.' : 'Sprachschnittstelle nicht verfügbar.') + '</p></article>' +
        '<article class="hdj-card"><span>🧠</span><b>KI-Backend</b><p>' + esc(providerInfo.state) + ' · ' + esc(providerInfo.message) + '</p></article>' +
        '<article class="hdj-card"><span>🦾</span><b>Living Cyborg</b><p>' + (c.livingAvatar ? 'Die gemeinsame Avatar-Oberfläche ist verfügbar.' : 'Avatar-Modul nicht verfügbar.') + '</p></article></div>' +
        '<div class="hdj-section"><h3>Schnellstart</h3><div class="hdj-actions">' +
        '<button type="button" data-open-app="arztbuch">🩺 Arztbuch</button><button type="button" data-open-app="anatomy">🦴 3D Anatomie</button>' +
        '<button type="button" data-open-app="fahrschule">🚗 Fahrschule</button><button type="button" data-open-app="music-studio">🎼 Musikstudio</button>' +
        '<button type="button" data-open-app="video-studio">🎬 Videostudio</button><button type="button" data-open-app="ai-voice-core">🎙️ Voice Core</button>' +
        '</div></div><div class="hdj-section"><h3>HalDo Identitäten</h3><p class="hdj-muted">Alle Rollen bleiben mit derselben Jarvis-/Voice-/Living-Identity-Brücke verbunden.</p><div class="hdj-actions">' +
        '<button type="button" data-open-persona="ai">🤖 HalDo AI</button><button type="button" data-open-persona="ki">🧠 HalDo KI</button>' +
        '<button type="button" data-open-persona="cyborg">🦾 Cyborg</button><button type="button" data-open-persona="robot">⚙️ Roboter</button><button type="button" data-open-persona="hologram">💠 Hologramm</button>' +
        '</div></div><div class="hdj-section"><h3>Erste Befehle</h3><div class="hdj-chips">' +
        '<button data-shortcut="Hilfe">Hilfe</button><button data-shortcut="Systemstatus">Systemstatus</button><button data-shortcut="Welche Apps gibt es?">App-Liste</button><button data-shortcut="Wie spät ist es?">Uhrzeit</button>' +
        '</div></div>',
      commands: '<div class="hdj-section"><h3>Sprich oder schreibe mit Jarvis</h3><p class="hdj-muted">Die Spracheingabe startet nur nach deinem Klick. Das Mikrofon bleibt nicht dauerhaft aktiv.</p>' +
        '<form data-jarvis-form><label for="hdj-command">Befehl</label><textarea id="hdj-command" data-jarvis-input rows="3" placeholder="Zum Beispiel: Öffne HalDo Arztbuch oder Systemstatus"></textarea>' +
        '<div class="hdj-actions"><button class="primary" type="submit">➤ Befehl ausführen</button><button type="button" data-jarvis-listen>🎤 Zuhören</button><button type="button" data-jarvis-stop>⏹ Stop</button><button type="button" data-shortcut="Hilfe">Hilfe</button></div></form>' +
        '<div class="hdj-response" data-jarvis-response aria-live="polite">Jarvis ist bereit. Für freie KI-Antworten verbinde einen sicheren HTTPS-Backend-Dienst.</div></div>',
      skills: '<div class="hdj-section"><h3>Jarvis Skill-System</h3><p class="hdj-muted">Skills sind registrierte HalDo-Funktionen. Jede Fähigkeit besitzt eine Risikostufe. Bestätigungspflichtige Aktionen werden ohne Freigabe nicht ausgeführt; gesperrte Aktionen bleiben gesperrt.</p>' +
        '<div class="hdj-skill-list">' + skillMarkup() + '</div></div>',
      activity: '<div class="hdj-section"><h3>Aktivitätsprotokoll dieser Sitzung</h3><p class="hdj-muted">Aus Datenschutzgründen werden hier nur Aktionsarten, Status und Uhrzeiten angezeigt. Gesprochene Texte und komplette Befehle werden nicht dauerhaft gespeichert.</p><div data-jarvis-activity></div></div>',
      settings: '<div class="hdj-section"><h3>Einstellungen</h3><label class="hdj-setting"><input type="checkbox" data-jarvis-autospeak ' + (p.autoSpeak ? 'checked' : '') + '> Jarvis-Antworten mit der gemeinsamen HalDo-Stimme vorlesen</label>' +
        '<label for="hdj-shared-language">Gemeinsame Sprache / Region</label><select id="hdj-shared-language" data-jarvis-language>' + languageOptions + '</select>' +
        '<p class="hdj-muted">Diese Auswahl gilt zentral für Jarvis, HalDo AI/KI, Voice Hub, Voice Core und die angeschlossenen Avatar-Module. Installierte Browser-Stimmen und Spracherkennung hängen weiterhin vom jeweiligen Gerät ab. Keine API-Schlüssel werden in dieser App gespeichert.</p>' +
        '<div class="hdj-status-list"><div>Registrierte Apps <b>' + c.appCount + '</b></div><div>Spracheingabe <b>' + (c.speechInput ? 'verfügbar' : 'nicht verfügbar') + '</b></div><div>Sprachausgabe <b>' + (c.speechOutput ? 'verfügbar' : 'nicht verfügbar') + '</b></div><div>Sicherer Kontext <b>' + (c.secureContext ? 'ja' : 'nein') + '</b></div></div>' +
        '<div class="hdj-section"><h3>Sichere KI-Verbindung</h3><p class="hdj-muted" data-jarvis-provider-feedback>' + esc(providerInfo.message) + '</p><div class="hdj-actions"><button type="button" data-jarvis-provider-probe>Verbindung prüfen</button></div><p class="hdj-muted">Nur die feste HalDo-Same-Origin-Route wird unterstützt. Ohne serverseitige Sitzung und CSRF-Freigabe wird keine Chat-Anfrage gesendet.</p></div></div>'
    };
    var tabs = [['overview','Übersicht'],['commands','Befehle'],['skills','Fähigkeiten'],['activity','Aktivität'],['settings','Einstellungen']];
    root.innerHTML = '<div class="hdj">' +
      (H.AppIdentityUI && typeof H.AppIdentityUI.render === 'function' ? H.AppIdentityUI.render(APP_ID, APP_NAME, 'Persönlicher Jarvis-Assistent · Voice Hub · sichere lokale Aktionen') : '') +
      '<style>.hdj{--jarvis:#5eead4;color:var(--text,#eaf2ff);font:13px/1.5 system-ui,sans-serif;padding:14px;background:linear-gradient(145deg,#071525,#101d39);border-radius:16px;box-sizing:border-box;min-height:570px}.hdj *{box-sizing:border-box}.hdj-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;padding:16px;border:1px solid #5eead444;border-radius:15px;background:radial-gradient(circle at 88% 0,#14b8a633,transparent 55%),#0e2037}.hdj-title{font-size:21px;font-weight:900}.hdj-sub,.hdj-muted{font-size:11px;color:#aab8cf;line-height:1.55}.hdj-status{border:1px solid #5eead455;background:#0a3b3b;color:#a7f3e6;padding:5px 9px;border-radius:20px;font-size:10px;white-space:nowrap}.hdj-tabs{display:flex;gap:6px;overflow:auto;margin:12px 0}.hdj-tabs button,.hdj button{border:1px solid #5eead444;border-radius:10px;background:#102d43;color:#e8f5ff;padding:9px 12px;font:inherit;font-weight:750;cursor:pointer}.hdj-tabs button.active,.hdj button.primary{background:linear-gradient(120deg,#0e7490,#0f766e);border-color:#5eead4}.hdj-panel{display:none}.hdj-panel.active{display:block}.hdj-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:9px}.hdj-card,.hdj-section{padding:14px;margin:9px 0;border:1px solid #ffffff20;border-radius:13px;background:#0b1c31}.hdj-card span{display:block;font-size:24px;margin-bottom:8px}.hdj-card b{font-size:13px}.hdj-card p{font-size:11px;color:#aab8cf;line-height:1.5;margin:6px 0 0}.hdj-actions,.hdj-chips{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}.hdj button{font-size:11px}.hdj label{display:block;font-size:11px;margin:8px 0 5px;color:#c5d2e6}.hdj textarea{width:100%;resize:vertical;min-height:80px;background:#061326;color:#f4f8ff;border:1px solid #5eead444;border-radius:10px;padding:11px;font:inherit}.hdj-response{padding:13px;margin-top:12px;min-height:54px;border-radius:11px;background:#062c35;border:1px solid #5eead444;color:#c9fff3;white-space:pre-wrap;overflow-wrap:anywhere}.hdj-response[data-state="error"]{background:#391b26;border-color:#fb7185;color:#ffe4e6}.hdj-response[data-state="working"]{opacity:.8}.hdj-skill-list{display:grid;gap:7px}.hdj-skill{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;padding:10px;border:1px solid #ffffff18;border-radius:10px;background:#081729}.hdj-skill b{font-size:12px}.hdj-skill p{font-size:10px;color:#aab8cf;margin:3px 0 0}.hdj-skill-actions{margin-top:7px}.hdj-skill-run{min-height:32px;padding:6px 9px!important;font-size:10px!important}.hdj-risk{white-space:nowrap;font-size:9px;border-radius:20px;padding:4px 7px}.hdj-risk.safe{background:#0b493d;color:#a7f3d0}.hdj-risk.confirm{background:#594319;color:#fde68a}.hdj-risk.blocked{background:#5b202c;color:#fecdd3}.hdj-activity-item{display:grid;grid-template-columns:65px 1fr;gap:3px 8px;padding:9px;border-bottom:1px solid #ffffff15}.hdj-activity-item time{grid-row:span 2;color:#8da2bd;font-size:10px}.hdj-activity-item b{font-size:11px}.hdj-activity-item span{font-size:10px;color:#aab8cf}.hdj-empty{padding:20px;text-align:center;color:#91a5bd;font-size:11px}.hdj-setting{display:flex!important;align-items:center;gap:8px}.hdj-setting input{width:auto}.hdj-status-list{display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-top:12px}.hdj-status-list div{padding:10px;border-radius:8px;background:#081729;color:#aab8cf;font-size:10px}.hdj-status-list b{display:block;color:#e6fffb;font-size:12px;margin-top:4px}.hdj-foot{font-size:10px;color:#7f93ae;margin:12px 2px 2px}@media(max-width:520px){.hdj{padding:9px}.hdj-head{padding:11px}.hdj-title{font-size:17px}.hdj-status-list{grid-template-columns:1fr}}\n.hdj{display:flex;flex-direction:column;min-width:0;min-height:0;height:100%;overflow:hidden}\n.hdj-head{flex:0 0 auto}\n.hdj-workspace{display:grid;grid-template-columns:165px minmax(280px,1fr) 175px;gap:0;flex:1 1 auto;min-width:0;min-height:0;overflow:hidden;margin-top:10px;border:1px solid #5eead433;border-radius:14px;background:rgba(3,14,30,.46)}\n.hdj-nav{grid-column:1;min-width:0;min-height:0;overflow:auto;padding:12px 10px;border-right:1px solid #5eead433;background:linear-gradient(180deg,#0b2038cc,#071528bb)}\n.hdj-nav-brand{display:flex;align-items:center;gap:8px;padding:4px 6px 13px;margin-bottom:10px;border-bottom:1px solid #ffffff18}\n.hdj-nav-mark{display:grid;place-items:center;width:34px;height:34px;flex:0 0 34px;border:1px solid #5eead466;border-radius:11px;background:linear-gradient(145deg,#0e749044,#5eead422);font-size:18px}\n.hdj-nav-brand b{display:block;font-size:12px}.hdj-nav-brand small{display:block;font-size:10px;color:#91a7c3}\n.hdj-nav-label,.hdj-context-title{margin:10px 6px 7px;color:#91a7c3;font-size:9px;font-weight:900;letter-spacing:1.2px;text-transform:uppercase}\n.hdj-tabs{display:grid;gap:6px;margin:0;overflow:visible}\n.hdj-tabs button{display:flex;align-items:center;gap:8px;width:100%;min-height:42px;padding:9px 10px;text-align:left;background:transparent;border-color:transparent;color:#aab8cf}\n.hdj-tabs button.active{background:linear-gradient(110deg,#0e749055,#0f766633);border-color:#5eead466;color:#e8fffb;box-shadow:inset 3px 0 #5eead4}\n.hdj-tab-index{display:grid;place-items:center;width:25px;height:25px;flex:0 0 25px;border-radius:8px;background:#ffffff0b;font-size:10px;color:#9eb3ca}\n.hdj-main{grid-column:2;min-width:0;min-height:0;overflow:auto;padding:12px 14px;overscroll-behavior:contain}\n.hdj-main>.hdj-foot{margin:14px 2px 3px;padding-top:10px;border-top:1px solid #ffffff16}\n.hdj-context{grid-column:3;min-width:0;min-height:0;overflow:auto;padding:12px 11px;border-left:1px solid #5eead433;background:rgba(6,17,34,.72)}\n.hdj-context-card{padding:11px;margin:0 0 9px;border:1px solid #ffffff20;border-radius:12px;background:linear-gradient(145deg,#102b4655,#0b1c31cc)}\n.hdj-context-kicker{display:block;color:#83b8bb;font-size:9px;font-weight:850;letter-spacing:.1em;text-transform:uppercase}\n.hdj-context-card strong{display:block;margin:5px 0;color:#e6fffb;font-size:13px;overflow-wrap:anywhere}\n.hdj-context-card small{display:block;color:#aab8cf;font-size:10px;line-height:1.5}\n.hdj-context-note{padding:11px;border:1px solid #5eead433;border-radius:11px;background:#0d343522;color:#a9c5d3;font-size:10px;line-height:1.55}\n.hdj-workspace button:focus-visible,.hdj-workspace input:focus-visible,.hdj-workspace textarea:focus-visible,.hdj-workspace select:focus-visible{outline:2px solid #5eead4;outline-offset:2px}\n@media(max-width:760px){\n  .hdj{height:auto;min-height:0;overflow:visible}\n  .hdj-workspace{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(250px,1fr) auto;overflow:visible}\n  .hdj-nav{grid-column:1;grid-row:1;padding:8px;border-right:0;border-bottom:1px solid #5eead433}\n  .hdj-nav-brand{padding:2px 4px 8px;margin-bottom:5px}\n  .hdj-nav-label{display:none}\n  .hdj-tabs{display:flex;flex-wrap:wrap;gap:5px}\n  .hdj-tabs button{flex:1 1 28%;width:auto;min-height:38px;justify-content:center;padding:7px 8px}\n  .hdj-tabs button.active{box-shadow:inset 0 -2px #5eead4}\n  .hdj-main{grid-column:1;grid-row:2;padding:9px}\n  .hdj-context{grid-column:1;grid-row:3;max-height:210px;border-left:0;border-top:1px solid #5eead433;padding:10px}\n  .hdj-context-title{margin:2px 5px 7px}\n}\n@media(prefers-reduced-motion:reduce){.hdj-tabs button{transition:none!important}}\n</style>' +
      '<div class="hdj-head"><div><div class="hdj-title">🤖 HalDo Jarvis AI Pro Max</div><div class="hdj-sub">Eigenständiger Assistent · gemeinsame HalDo-Stimme · kontrollierte Skills · Build ' + BUILD + '</div></div><span class="hdj-status" data-jarvis-status>Bereit</span></div>' +
      '<div class="hdj-workspace" data-jarvis-workspace>' +
      '<nav class="hdj-nav" data-jarvis-area="navigation" aria-label="Jarvis-Arbeitsbereiche">' +
      '<div class="hdj-nav-brand"><span class="hdj-nav-mark">🤖</span><span><b>Jarvis</b><small>HalDo-Assistent</small></span></div>' +
      '<div class="hdj-nav-label">Arbeitsbereiche</div>' +
      '<div class="hdj-tabs" role="tablist" aria-label="Jarvis-Bereiche">' + tabs.map(function (tab, index) { return '<button type="button" role="tab" aria-selected="' + (activeTab === tab[0] ? 'true' : 'false') + '" aria-current="' + (activeTab === tab[0] ? 'page' : 'false') + '" aria-controls="hdj-panel-' + tab[0] + '" data-jarvis-tab="' + tab[0] + '" class="' + (activeTab === tab[0] ? 'active' : '') + '"><span class="hdj-tab-index">' + String(index + 1).padStart(2,'0') + '</span><span>' + tab[1] + '</span></button>'; }).join('') + '</div>' +
      '</nav>' +
      '<main class="hdj-main" data-jarvis-area="work" aria-label="Jarvis-Arbeitsbereich">' +
      tabs.map(function (tab) { return '<section id="hdj-panel-' + tab[0] + '" class="hdj-panel ' + (activeTab === tab[0] ? 'active' : '') + '" role="tabpanel" aria-label="' + tab[1] + '" data-jarvis-panel="' + tab[0] + '">' + panels[tab[0]] + '</section>'; }).join('') +
      '<div class="hdj-foot">Jarvis steuert nur ausdrücklich integrierte HalDo-Funktionen. Kein stiller Mikrofonbetrieb, keine beliebige Shell-/Codeausführung und keine unbestätigten externen Aktionen.</div>' +
      '</main>' +
      '<aside class="hdj-context" data-jarvis-area="context" aria-label="Jarvis-Status und Kontext">' +
      '<div class="hdj-context-title">Status & Kontext</div>' +
      '<div class="hdj-context-card"><span class="hdj-context-kicker">Aktiver Bereich</span><strong>' + esc((tabs.find(function(tab){return tab[0]===activeTab;})||tabs[0])[1]) + '</strong><small>Ausgewählter Jarvis-Arbeitsbereich</small></div>' +
      '<div class="hdj-context-card"><span class="hdj-context-kicker">Gemeinsame Sprache</span><strong>' + esc(sharedLanguage) + '</strong><small>Synchronisiert über den vorhandenen HalDo Assistant Core, sofern verfügbar.</small></div>' +
      '<div class="hdj-context-card"><span class="hdj-context-kicker">Voice Hub</span><strong>' + (c.voiceHub ? 'Schnittstelle verfügbar' : 'Nicht verfügbar') + '</strong><small>Das Mikrofon startet ausschließlich nach bewusster Betätigung.</small></div>' +
      '<div class="hdj-context-card"><span class="hdj-context-kicker">KI-Verbindung</span><strong>' + esc(providerInfo.state) + '</strong><small>' + esc(providerInfo.message) + '</small></div>' +
      '<div class="hdj-context-note"><b>Schutzregeln</b><br>Bestätigungspflichtige Aktionen warten auf Freigabe. Gesperrte Fähigkeiten bleiben gesperrt. Kein stiller Mikrofonbetrieb.</div>' +
      '</aside></div></div>';
    root.querySelectorAll('[data-jarvis-tab]').forEach(function (button) {
      button.addEventListener('click', function () { activeTab = button.dataset.jarvisTab; render(); });
    });
    root.querySelectorAll('[data-jarvis-skill-run]').forEach(function (button) {
      button.addEventListener('click', function () {
        var skillId = button.getAttribute('data-jarvis-skill-run');
        var skill = skills.get(skillId);
        if (!skill || button.disabled) return;
        button.disabled = true;
        runSkillFromUi(skillId, {}).then(function (result) {
          var name = skill ? skill.name : skillId;
          addActivity('Skill: ' + name, result.status);
          var reply = result.status === 'completed'
            ? (typeof result.result === 'string' ? result.result : 'Skill „' + name + '“ wurde ausgeführt.')
            : (result.message || 'Skill wurde nicht ausgeführt.');
          setReply(reply, result.status === 'completed' ? 'info' : 'error');
          if (button.isConnected) button.disabled = false;
        }).catch(function (error) {
          setReply('Skill-Fehler: ' + (error && error.message ? error.message : String(error)), 'error');
          if (button.isConnected) button.disabled = false;
        });
      });
    });
    var form = root.querySelector('[data-jarvis-form]');
    if (form) form.addEventListener('submit', function (event) {
      event.preventDefault();
      var input = root.querySelector('[data-jarvis-input]');
      var value = input ? input.value : '';
      execute(value).then(function () { if (input) input.value = ''; });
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
    root.querySelectorAll('[data-open-persona]').forEach(function (button) {
      button.addEventListener('click', function () { openPersona(button.dataset.openPersona); });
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
    var languageSelect = root.querySelector('[data-jarvis-language]');
    if (languageSelect) languageSelect.addEventListener('change', function () {
      // The shared Assistant Core owns normal synchronization. Keep this
      // fallback only for an older shell without that module.
      if (H.AssistantCore && typeof H.AssistantCore.setLanguage === 'function') return;
      var ok = H.VoiceHub && typeof H.VoiceHub.setLanguage === 'function' ?
        H.VoiceHub.setLanguage(languageSelect.value) : false;
      if (!ok) {
        languageSelect.value = sharedLanguage;
        notify('Gemeinsame HalDo-Sprache konnte nicht geändert werden.', 'error');
      }
    });
    var providerProbe = root.querySelector('[data-jarvis-provider-probe]');
    if (providerProbe) providerProbe.addEventListener('click', function () {
      var feedback = root.querySelector('[data-jarvis-provider-feedback]');
      if (!H.JarvisProvider || typeof H.JarvisProvider.probe !== 'function') { if (feedback) feedback.textContent = 'Sicherer Provider-Client ist nicht geladen.'; return; }
      providerProbe.disabled = true;
      H.JarvisProvider.probe().then(function (result) { if (feedback) feedback.textContent = result && result.message ? result.message : 'Kein Status vom HalDo-Server erhalten.'; })
        .catch(function () { if (feedback) feedback.textContent = 'Die sichere Statusprüfung ist fehlgeschlagen.'; })
        .finally(function () { if (providerProbe.isConnected) providerProbe.disabled = false; });
    });
    var autoSpeak = root.querySelector('[data-jarvis-autospeak]');
    if (autoSpeak) autoSpeak.addEventListener('change', function () {
      var previous = preferences().autoSpeak;
      var p = preferences(); p.autoSpeak = autoSpeak.checked;
      if (savePreferences(p)) notify('Jarvis-Einstellung gespeichert.', 'success');
      else autoSpeak.checked = previous;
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
    H.Win.open('🤖 ' + APP_NAME, '<div class="hdj-root" id="' + esc(windowId) + '"></div>', {w:920, h:760});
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
    registerSkill:registerSkill, listSkills:function(){return Array.from(skills.values()).map(function (skill) {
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
