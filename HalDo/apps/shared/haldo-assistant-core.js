/* HalDo Assistant Core — one shared command, identity and language bridge.
 * Connects existing APIs; does not create a second assistant or microphone engine.
 * Browser/provider availability is reported, never assumed.
 */
(function (global) {
  'use strict';
  var H = global.HalDo = global.HalDo || {};
  if (H.AssistantCore) return;

  var STORE_KEY = 'haldo_assistant_core_v1';
  var DEFAULT_LANGUAGE = 'de-DE';
  var LANGUAGES = [
    ['de-DE','Deutsch'],['en-US','English (US)'],['en-GB','English (UK)'],
    ['ku-TR','Kurmancî'],['ckb-IQ','Kurdî (Soranî)'],['tr-TR','Türkçe'],
    ['ar-SA','العربية'],['fa-IR','فارسی'],['fr-FR','Français'],['es-ES','Español'],
    ['it-IT','Italiano'],['ru-RU','Русский'],['nl-NL','Nederlands'],['pl-PL','Polski'],
    ['pt-PT','Português'],['sv-SE','Svenska'],['da-DK','Dansk'],['nb-NO','Norsk'],
    ['fi-FI','Suomi'],['el-GR','Ελληνικά'],['hi-IN','हिन्दी'],['ur-PK','اردو'],
    ['pa-IN','ਪੰਜਾਬੀ'],['bn-BD','বাংলা'],['zh-CN','中文'],['ja-JP','日本語'],
    ['ko-KR','한국어'],['vi-VN','Tiếng Việt'],['id-ID','Bahasa Indonesia'],
    ['sw-KE','Kiswahili'],['he-IL','עברית'],['uk-UA','Українська'],
    ['ro-RO','Română'],['hu-HU','Magyar'],['az-AZ','Azərbaycanca'],
    ['hy-AM','Հայերեն'],['ka-GE','ქართული'],['ps-AF','پښتو'],
    ['so-SO','Soomaali'],['af-ZA','Afrikaans']
  ];
  var LANGUAGE_SET = new Set(LANGUAGES.map(function (item) { return item[0]; }));
  var currentLanguage = DEFAULT_LANGUAGE;
  var initialized = false;
  var syncingLanguage = false;
  var compatibilitySynced = false;
  var observer = null;

  function validLanguage(value) {
    return LANGUAGE_SET.has(String(value || ''));
  }
  function safeStoreGet(key, fallback) {
    try {
      var value = H.Store && typeof H.Store.get === 'function' ? H.Store.get(key, fallback) : fallback;
      return value && typeof value === 'object' ? value : fallback;
    } catch (_) { return fallback; }
  }
  function safeStoreSet(key, value) {
    try {
      if (H.Store && typeof H.Store.setOrThrow === 'function') {
        if (H.Store.setOrThrow(key, value) !== true) throw new Error('HalDo Store did not confirm the write.');
        return true;
      }
      if (H.Store && typeof H.Store.set === 'function') {
        if (H.Store.set(key, value) === false) throw new Error('HalDo Store rejected the write.');
        return true;
      }
    } catch (error) {
      console.warn('[HalDo Assistant Core] Store write failed:', key, error);
    }
    return false;
  }
  function localGet(key) {
    try {
      var value = global.localStorage.getItem(key);
      return value ? JSON.parse(value) : {};
    } catch (_) { return {}; }
  }
  function localSet(key, value) {
    try {
      global.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn('[HalDo Assistant Core] Local preference write failed:', key, error);
      return false;
    }
  }
  function localeFromLegacy(value) {
    if (validLanguage(value)) return value;
    var aliases = {
      de:'de-DE',en:'en-US',ku:'ku-TR',ckb:'ckb-IQ',tr:'tr-TR',ar:'ar-SA',
      fa:'fa-IR',fr:'fr-FR',es:'es-ES',it:'it-IT',ru:'ru-RU',nl:'nl-NL',
      pl:'pl-PL',pt:'pt-PT',sv:'sv-SE',da:'da-DK',no:'nb-NO',fi:'fi-FI',
      el:'el-GR',hi:'hi-IN',ur:'ur-PK',pa:'pa-IN',bn:'bn-BD',zh:'zh-CN',
      ja:'ja-JP',ko:'ko-KR',vi:'vi-VN',id:'id-ID',sw:'sw-KE',he:'he-IL',
      uk:'uk-UA',ro:'ro-RO',hu:'hu-HU',az:'az-AZ',hy:'hy-AM',ka:'ka-GE',
      ps:'ps-AF',so:'so-SO',af:'af-ZA'
    };
    return aliases[String(value || '').toLowerCase()] || null;
  }
  function initialLanguage() {
    var canonical = localeFromLegacy(safeStoreGet(STORE_KEY, {}).language);
    if (canonical) return canonical;
    var candidates = [
      safeStoreGet('haldo_universal_voicehub_v1', {}).language,
      safeStoreGet('master150_avatar_prefs_v1', {}).language,
      safeStoreGet('jarvis_v1_preferences', {}).language,
      localGet('haldo_v158_voice_settings').language,
      localGet('haldo_v159_voice_core').language
    ].map(localeFromLegacy).filter(Boolean);
    return candidates.find(function (locale) { return locale !== DEFAULT_LANGUAGE; }) ||
      candidates[0] || DEFAULT_LANGUAGE;
  }
  function mergeStoreLanguage(key, locale) {
    var next = Object.assign({}, safeStoreGet(key, {}), { language: locale });
    return safeStoreSet(key, next);
  }
  function mergeLocalLanguage(key, locale) {
    return localSet(key, Object.assign({}, localGet(key), { language: locale }));
  }
  function optionsMarkup() {
    return LANGUAGES.map(function (item) {
      return '<option value="' + item[0] + '">' + item[1] + '</option>';
    }).join('');
  }
  function hydrateSelect(select) {
    if (!select || (select.dataset.haldoLanguageOptions === '40' &&
        select.options && select.options.length >= LANGUAGES.length)) {
      if (select && select.value !== currentLanguage) select.value = currentLanguage;
      return;
    }
    var previous = select.value;
    select.innerHTML = optionsMarkup();
    select.dataset.haldoLanguageOptions = '40';
    select.value = validLanguage(previous) ? previous : currentLanguage;
  }
  function refreshLanguageSelects(dispatchChange) {
    if (!global.document) return;
    var selectors = [
      '#haldoVoiceHub select[data-hv-language]',
      '.hv158 select[data-hv-language]',
      '.hdj-root select[data-jarvis-language]',
      '[data-avatar-persona-root] select[data-avatar-lang]',
      '.hv159 select[data-lang]'
    ];
    selectors.forEach(function (selector) {
      global.document.querySelectorAll(selector).forEach(function (select) {
        hydrateSelect(select);
        select.value = currentLanguage;
        if (dispatchChange) {
          select.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    });
  }
  function syncLegacyPreferences(locale) {
    return [
      mergeStoreLanguage('haldo_universal_voicehub_v1', locale),
      mergeStoreLanguage('master150_avatar_prefs_v1', locale),
      mergeStoreLanguage('jarvis_v1_preferences', locale),
      mergeLocalLanguage('haldo_v158_voice_settings', locale),
      mergeLocalLanguage('haldo_v159_voice_core', locale)
    ].every(Boolean);
  }
  function osLanguageCode(locale) {
    return String(locale || '').split('-')[0].toLowerCase();
  }
  function updateUiLocale(locale) {
    var rtl = ['ar-SA','fa-IR','he-IL','ur-PK','ckb-IQ'].indexOf(locale) >= 0;
    if (global.document && global.document.documentElement) {
      global.document.documentElement.lang = locale;
      global.document.documentElement.dir = rtl ? 'rtl' : 'ltr';
    }
    var shortCode = osLanguageCode(locale);
    if (H.AppThemeV157 && typeof H.AppThemeV157.setLanguage === 'function') {
      var uiLanguages = ['de','en','tr','ku','ar','fa','fr','es','it','ru'];
      if (uiLanguages.indexOf(shortCode) >= 0) H.AppThemeV157.setLanguage(shortCode);
    }
    if (H.i18n && typeof H.i18n.setLang === 'function') {
      var i18nCode = locale === 'ckb-IQ' ? 'ckb' : shortCode;
      if (typeof H.i18n.listLangs === 'function' && H.i18n.listLangs().indexOf(i18nCode) >= 0) {
        H.i18n.setLang(i18nCode);
      }
    }
  }
  function notifyLanguageChanged(locale, source) {
    var detail = { language: locale, source: source || 'assistant-core', languageCount: LANGUAGES.length };
    try {
      global.dispatchEvent(new CustomEvent('haldo:assistant:languagechange', { detail: detail }));
    } catch (_) {}
    try {
      H.Events && typeof H.Events.emit === 'function' && H.Events.emit('assistant:languagechange', detail);
    } catch (_) {}
  }
  function setLanguage(locale, options) {
    options = options || {};
    var next = localeFromLegacy(locale);
    if (!next) return { ok:false, status:'unsupported-language', language:currentLanguage };
    if (!safeStoreSet(STORE_KEY, { language: next, source: String(options.source || 'assistant-core') })) {
      refreshLanguageSelects(false);
      try {
        H.Toast && typeof H.Toast.show === 'function' &&
          H.Toast.show('Die gemeinsame HalDo-Sprache konnte nicht gespeichert werden. Die bisherige Sprache bleibt aktiv.', 3200, 'error');
      } catch (_) {}
      return { ok:false, status:'write-failed', language:currentLanguage, languageCount:LANGUAGES.length };
    }
    currentLanguage = next;
    compatibilitySynced = syncLegacyPreferences(next);
    if (H.VoiceCore && typeof H.VoiceCore.setConfig === 'function' && options.source !== 'voice-core-ui') {
      try { H.VoiceCore.setConfig({ language: next }); } catch (error) {
        console.warn('[HalDo Assistant Core] Voice Core language sync failed:', error);
      }
    }
    updateUiLocale(next);
    refreshLanguageSelects(false);
    notifyLanguageChanged(next, options.source);
    if (!compatibilitySynced) {
      try {
        H.Toast && typeof H.Toast.show === 'function' &&
          H.Toast.show('Die gemeinsame Sprache ist gespeichert; einzelne ältere Spracheinstellungen konnten nicht gespiegelt werden.', 3600, 'warning');
      } catch (_) {}
    }
    return {
      ok:true,
      status:compatibilitySynced ? 'saved' : 'saved-with-compatibility-warning',
      language:next,
      languageCount:LANGUAGES.length,
      compatibilitySynced:compatibilitySynced
    };
  }
  function getLanguage() {
    return currentLanguage;
  }
  function getLanguages() {
    return LANGUAGES.map(function (item) { return { locale:item[0], name:item[1] }; });
  }
  function setActivity(activity) {
    var next = String(activity || '').toLowerCase();
    if (next === 'idle') next = 'friendly';
    if (H.AIDeviceBridge && typeof H.AIDeviceBridge.setCyborgActivity === 'function') {
      return H.AIDeviceBridge.setCyborgActivity(next);
    }
    if (H.LivingIdentity && typeof H.LivingIdentity.setActivity === 'function') {
      return H.LivingIdentity.setActivity(next) === true;
    }
    return false;
  }
  function openPersona(persona) {
    if (!H.LivingAvatar || typeof H.LivingAvatar.open !== 'function') return false;
    var allowed = ['ai','ki','jarvis','cyborg','robot','hologram'];
    var next = String(persona || 'ai').toLowerCase();
    if (allowed.indexOf(next) < 0) return false;
    return H.LivingAvatar.open(next);
  }
  function openJarvis() {
    if (!H.Jarvis || typeof H.Jarvis.open !== 'function') return false;
    return H.Jarvis.open();
  }
  function process(text) {
    if (H.VoiceHub && typeof H.VoiceHub.process === 'function') return H.VoiceHub.process(String(text || ''));
    if (H.Jarvis && typeof H.Jarvis.execute === 'function') return H.Jarvis.execute(String(text || ''));
    return Promise.reject(new Error('HalDo Voice Hub und Jarvis sind nicht verfügbar.'));
  }
  function speak(text) {
    if (!H.VoiceHub || typeof H.VoiceHub.speak !== 'function') return false;
    return H.VoiceHub.speak(String(text || ''));
  }
  function listen() {
    if (!H.VoiceHub || typeof H.VoiceHub.listen !== 'function') return false;
    return H.VoiceHub.listen();
  }
  function backendStatus() {
    if (!H.JarvisProvider || typeof H.JarvisProvider.status !== 'function') return 'not-configured';
    try { var status=H.JarvisProvider.status(); return status&&typeof status.state==='string'?status.state:'error'; }
    catch (_) { return 'error'; }
  }
  function getBrowserVoices(locale) {
    var prefix = String(locale || '').split('-')[0].toLowerCase();
    if (!prefix) return [];
    try {
      return global.speechSynthesis && typeof global.speechSynthesis.getVoices === 'function' ?
        global.speechSynthesis.getVoices().filter(function (voice) {
          return String(voice.lang || '').toLowerCase().split('-')[0] === prefix;
        }).map(function (voice) {
          return { name:String(voice.name || ''), language:String(voice.lang || '') };
        }) : [];
    } catch (_) { return []; }
  }
  function getLanguageCapabilities(locale) {
    var selected = localeFromLegacy(locale) || currentLanguage;
    var language = LANGUAGES.find(function (item) { return item[0] === selected; });
    var browserVoices = getBrowserVoices(selected);
    var ttsApiAvailable = !!(global.speechSynthesis && typeof global.speechSynthesis.speak === 'function' &&
      typeof global.SpeechSynthesisUtterance === 'function');
    var Recognition = global.SpeechRecognition || global.webkitSpeechRecognition;
    var sttApiAvailable = typeof Recognition === 'function';
    var voiceCoreConfig = {};
    try {
      if (H.VoiceCore && typeof H.VoiceCore.getConfig === 'function') {
        voiceCoreConfig = H.VoiceCore.getConfig() || {};
      }
    } catch (_) {}
    var endpointConfigured = voiceCoreConfig.endpointConfigured === true;
    var i18nCode = selected === 'ckb-IQ' ? 'ckb' : osLanguageCode(selected);
    var translationDictionaryPresent = false;
    try {
      translationDictionaryPresent = !!(H.i18n && typeof H.i18n.listLangs === 'function' &&
        H.i18n.listLangs().indexOf(i18nCode) >= 0);
    } catch (_) {}
    var themeLanguages = ['de','en','tr','ku','ar','fa','fr','es','it','ru'];
    var rtl = ['ar-SA','fa-IR','he-IL','ur-PK','ckb-IQ'].indexOf(selected) >= 0;
    return {
      locale:selected,
      name:language ? language[1] : selected,
      selectable:!!language,
      ui:{
        documentLocaleAvailable:!!global.document && !!global.document.documentElement,
        rtl:rtl,
        themeDictionaryPresent:themeLanguages.indexOf(osLanguageCode(selected)) >= 0,
        translationDictionaryPresent:translationDictionaryPresent,
        fullAppTranslationVerified:false
      },
      speechToText:{
        browserApiAvailable:sttApiAvailable,
        requestedLocale:selected,
        localeQualityVerified:false,
        note:'Eine vorhandene Browser-SpeechRecognition-API beweist weder Dialektqualität noch Offline-Verarbeitung.'
      },
      textToSpeech:{
        browserApiAvailable:ttsApiAvailable,
        matchingBrowserVoices:browserVoices,
        matchingBrowserVoiceCount:browserVoices.length,
        localeQualityVerified:false,
        providerEndpointConfigured:endpointConfigured,
        providerConnectionTested:false
      },
      personalVoiceClone:{
        status:'not-verified',
        configuredVoiceIdPresent:!!String(voiceCoreConfig.voiceId || '').trim(),
        providerEndpointConfigured:endpointConfigured,
        ownerIdentityVerified:false,
        localeQualityVerified:false
      },
      singingVoice:{
        status:'separate-provider-required',
        providerConnected:false,
        localeQualityVerified:false,
        note:'Normale TTS-/Sprechstimmen sind kein Nachweis für eine singende Stimme.'
      },
      culturalContext:{
        ezidi:{ isLanguage:false, type:'culture-and-knowledge-context', selectedSeparately:true }
      }
    };
  }
  function getSnapshot() {
    var voiceState = H.VoiceHub && typeof H.VoiceHub.getState === 'function' ? H.VoiceHub.getState() : null;
    var identityStatus = H.IdentityBridge && typeof H.IdentityBridge.getStatus === 'function' ?
      H.IdentityBridge.getStatus() : { installed:false, identityAvailable:!!H.LivingIdentity };
    var device = H.DeviceHub && typeof H.DeviceHub.getSnapshot === 'function' ? H.DeviceHub.getSnapshot() : null;
    var personas = H.LivingAvatar && typeof H.LivingAvatar.getPersonas === 'function' ? H.LivingAvatar.getPersonas() : [];
    var voices = getBrowserVoices(currentLanguage);
    return {
      version:'1.0.0',
      language:{ locale:currentLanguage, available:LANGUAGES.length, matchingBrowserVoices:voices, capabilities:getLanguageCapabilities(currentLanguage), compatibilitySynced:compatibilitySynced },
      integrations:{
        voiceHub:!!(H.VoiceHub && typeof H.VoiceHub.process === 'function' && typeof H.VoiceHub.speak === 'function'),
        jarvis:!!(H.Jarvis && typeof H.Jarvis.execute === 'function' && typeof H.Jarvis.open === 'function'),
        livingAvatar:!!(H.LivingAvatar && typeof H.LivingAvatar.open === 'function'),
        livingIdentity:!!(H.LivingIdentity && typeof H.LivingIdentity.setActivity === 'function'),
        identityBridge:!!(identityStatus.installed && identityStatus.identityAvailable),
        deviceHub:!!(H.DeviceHub && typeof H.DeviceHub.getSnapshot === 'function'),
        deviceBridge:!!(H.AIDeviceBridge && typeof H.AIDeviceBridge.getContext === 'function'),
        voiceCore:!!(H.VoiceCore && typeof H.VoiceCore.speak === 'function' && typeof H.VoiceCore.listen === 'function'),
        languageVoiceStudio:!!(H.LanguageVoiceStudio && typeof H.LanguageVoiceStudio.open === 'function')
      },
      avatarRoles:personas.map(function (item) { return item.id; }),
      voiceState:voiceState ? { mode:voiceState.mode, listening:!!voiceState.recognition } : null,
      backend:backendStatus(),
      deviceModules:device ? device.moduleCount : 0
    };
  }
  function installVoiceHubLanguageApi() {
    if (!H.VoiceHub) return;
    if (typeof H.VoiceHub.getLanguage !== 'function') {
      H.VoiceHub.getLanguage = function () {
        return safeStoreGet('haldo_universal_voicehub_v1', {}).language || currentLanguage;
      };
    }
    if (typeof H.VoiceHub.setLanguage !== 'function') {
      H.VoiceHub.setLanguage = function (locale) {
        var next = localeFromLegacy(locale);
        if (!next) return false;
        mergeStoreLanguage('haldo_universal_voicehub_v1', next);
        var select = global.document && global.document.querySelector('#haldoVoiceHub [data-hv-language]');
        if (select) select.value = next;
        return true;
      };
    }
  }
  function installJarvisRouting() {
    if (!H.VoiceHub || typeof H.VoiceHub.process !== 'function' ||
        !H.Jarvis || typeof H.Jarvis.execute !== 'function' || H.VoiceHub.process.__haldoJarvisRouter) return;
    var originalProcess = H.VoiceHub.process;
    function sharedProcess(text, meta) {
      if (meta && meta.__haldoJarvisFallback === true) return originalProcess.apply(this, arguments);
      var commandText = String(text || '');
      if (meta && meta.source === 'speech' && typeof H.VoiceHub.emit === 'function') {
        H.VoiceHub.emit('transcript', { text:commandText, final:true, source:'assistant-core' });
      }
      try { return Promise.resolve(H.Jarvis.execute(commandText)); }
      catch (error) { return Promise.reject(error); }
    }
    sharedProcess.__haldoJarvisRouter = true;
    sharedProcess.__haldoOriginal = originalProcess;
    H.VoiceHub.process = sharedProcess;
  }
  function installVoiceCoreAdapter() {
    if (!H.VoiceCore) return;
    if (typeof H.VoiceCore.speak === 'function' && !H.VoiceCore.speak.__haldoSharedVoice) {
      var originalSpeak = H.VoiceCore.speak;
      function sharedSpeak(text, options) {
        options = options || {};
        var config = H.VoiceCore.getConfig && H.VoiceCore.getConfig();
        if (config && config.endpointConfigured) return originalSpeak.apply(this, arguments);
        if (options.language) setLanguage(options.language, { source:'voice-core-call' });
        if (!H.VoiceHub || typeof H.VoiceHub.speak !== 'function') return originalSpeak.apply(this, arguments);
        return H.VoiceHub.speak(String(text || '')) ?
          Promise.resolve({ mode:'shared-voice-hub', language:currentLanguage }) :
          Promise.reject(new Error('Gemeinsamer HalDo Voice Hub konnte die Sprachausgabe nicht starten.'));
      }
      sharedSpeak.__haldoSharedVoice = true;
      sharedSpeak.__haldoOriginal = originalSpeak;
      H.VoiceCore.speak = sharedSpeak;
    }
    if (typeof H.VoiceCore.stop === 'function' && !H.VoiceCore.stop.__haldoSharedVoice) {
      var originalStop = H.VoiceCore.stop;
      function sharedStop() {
        try { H.VoiceHub && typeof H.VoiceHub.stop === 'function' && H.VoiceHub.stop(); } catch (_) {}
        return originalStop.apply(this, arguments);
      }
      sharedStop.__haldoSharedVoice = true;
      sharedStop.__haldoOriginal = originalStop;
      H.VoiceCore.stop = sharedStop;
    }
    if (typeof H.VoiceCore.listen === 'function' && !H.VoiceCore.listen.__haldoSharedVoice) {
      var originalListen = H.VoiceCore.listen;
      function sharedListen(options) {
        options = options || {};
        if (options.language) setLanguage(options.language, { source:'voice-core-call' });
        if (!H.VoiceHub || typeof H.VoiceHub.listen !== 'function' ||
            typeof H.VoiceHub.on !== 'function') return originalListen.apply(this, arguments);
        return new Promise(function (resolve, reject) {
          var finished = false;
          var unsubscribe = H.VoiceHub.on('transcript', function (payload) {
            if (finished || !payload || !String(payload.text || '').trim()) return;
            var voiceState = H.VoiceHub.getState && H.VoiceHub.getState();
            if (payload.final !== true && (!voiceState || voiceState.mode !== 'listening')) return;
            finished = true;
            if (typeof unsubscribe === 'function') unsubscribe();
            resolve({ text:String(payload.text || ''), language:currentLanguage });
          });
          var started = false;
          try { started = H.VoiceHub.listen(); }
          catch (error) {
            finished = true;
            if (typeof unsubscribe === 'function') unsubscribe();
            reject(error);
            return;
          }
          if (started === false) {
            finished = true;
            if (typeof unsubscribe === 'function') unsubscribe();
            reject(new Error('Gemeinsame HalDo-Spracherkennung konnte nicht gestartet werden.'));
          }
        });
      }
      sharedListen.__haldoSharedVoice = true;
      sharedListen.__haldoOriginal = originalListen;
      H.VoiceCore.listen = sharedListen;
    }
  }
  function installLanguageVoiceStudioAdapter() {
    if (!H.LanguageVoiceStudio || typeof H.LanguageVoiceStudio.speak !== 'function') return;
    H.LanguageVoiceStudio.setLanguage = function (locale) {
      var result = setLanguage(locale, { source:'language-voice-studio-api' });
      return result.ok;
    };
    if (H.LanguageVoiceStudio.__haldoClickAdapter) return;
    H.LanguageVoiceStudio.__haldoClickAdapter = true;
    global.document.addEventListener('click', function (event) {
      var button = event.target && event.target.closest ? event.target.closest('.hv158 [data-hv-speak]') : null;
      if (!button) return;
      var root = button.closest('.hv158');
      if (!root) return;
      var endpoint = root.querySelector('[data-hv-endpoint]');
      if (endpoint && endpoint.value.trim()) return;
      var text = root.querySelector('[data-hv-text]');
      var language = root.querySelector('[data-hv-language]');
      if (!text || !text.value.trim() || !H.VoiceHub || typeof H.VoiceHub.speak !== 'function') return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (language) setLanguage(language.value, { source:'language-voice-studio-ui' });
      var started = H.VoiceHub.speak(text.value);
      var status = root.querySelector('[data-hv-status]');
      if (status) status.textContent = started ?
        'Über den gemeinsamen HalDo Voice Hub gestartet.' :
        'Die gemeinsame HalDo-Sprachausgabe konnte nicht gestartet werden.';
    }, true);
  }
  function installDomLanguageSync() {
    if (!global.document) return;
    global.document.addEventListener('change', function (event) {
      if (syncingLanguage) return;
      var target = event.target;
      if (!target || !target.matches) return;
      var source = null;
      if (target.matches('#haldoVoiceHub [data-hv-language]')) source = 'voice-hub-ui';
      else if (target.matches('.hv158 [data-hv-language]')) source = 'language-voice-studio-ui';
      else if (target.matches('.hdj-root [data-jarvis-language]')) source = 'jarvis-ui';
      else if (target.matches('[data-avatar-lang]')) source = 'avatar-ui';
      else if (target.matches('.hv159 [data-lang]')) source = 'voice-core-ui';
      else if (target.matches('[data-language]')) source = 'system-ui';
      if (!source) return;
      var locale = localeFromLegacy(target.value);
      if (locale) setLanguage(locale, { source:source });
    });
  }
  function connect() {
    if (initialized) return;
    initialized = true;
    currentLanguage = initialLanguage();
    installVoiceHubLanguageApi();
    installJarvisRouting();
    installVoiceCoreAdapter();
    installLanguageVoiceStudioAdapter();
    installDomLanguageSync();
    syncingLanguage = true;
    var canonicalLanguageSaved = safeStoreSet(STORE_KEY, { language:currentLanguage, source:'migration' });
    compatibilitySynced = canonicalLanguageSaved && syncLegacyPreferences(currentLanguage);
    if (H.VoiceCore && typeof H.VoiceCore.setConfig === 'function') {
      try { H.VoiceCore.setConfig({ language:currentLanguage }); } catch (_) {}
    }
    updateUiLocale(currentLanguage);
    refreshLanguageSelects(false);
    syncingLanguage = false;
    if (global.speechSynthesis && typeof global.speechSynthesis.addEventListener === 'function') {
      global.speechSynthesis.addEventListener('voiceschanged', function () {
        refreshLanguageSelects(false);
      });
    }
    observer = new MutationObserver(function () {
      refreshLanguageSelects(false);
    });
    if (global.document.body) observer.observe(global.document.body, { childList:true, subtree:true });
    notifyLanguageChanged(currentLanguage, 'initial-sync');
    console.info('[HalDo Assistant Core] Shared Jarvis / Voice / Identity bridge ready; selectable languages:', LANGUAGES.length);
  }

  H.AssistantCore = {
    version:'1.0.0',
    getLanguage:getLanguage,
    setLanguage:setLanguage,
    getLanguages:getLanguages,
    getLanguageCapabilities:getLanguageCapabilities,
    getSnapshot:getSnapshot,
    process:process,
    speak:speak,
    listen:listen,
    openJarvis:openJarvis,
    openPersona:openPersona,
    setActivity:setActivity,
    backendStatus:backendStatus,
    isReady:function () { return initialized; }
  };
  if (global.document) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', connect, { once:true });
    } else {
      connect();
    }
  } else {
    connect();
  }
})(window);
