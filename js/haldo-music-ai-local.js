/* HalDo Music Studio — local ACE-Step AI bridge client.
 * This module keeps provider secrets on the user's own machine. Only the
 * non-secret loopback/HTTPS bridge URL is stored in localStorage.
 */
(function(window){
  'use strict';
  var H=window.HalDo=window.HalDo||{};
  window.HalDoServices=window.HalDoServices||{};
  if(window.HalDoServices.musicLocal)return;

  var STORAGE_KEY='haldo_music_ai_bridge_url_v1';
  var DEFAULT_URL='http://127.0.0.1:8787';
  var state={
    checked:false,
    audioReady:false,
    cpuDitOnly:false,
    llmReady:false,
    llmModelStatus:'not_initialized',
    loadedLmModel:null,
    availableLmModels:[],
    supportedLmModels:['acestep-5Hz-lm-0.6B','acestep-5Hz-lm-1.7B','acestep-5Hz-lm-4B'],
    lyricsReady:false,
    provider:'ACE-Step 1.5',
    code:'not_checked',
    checkedAt:null
  };

  function readBaseUrl(){
    try{
      var saved=window.localStorage.getItem(STORAGE_KEY);
      return validateBaseUrl(saved||DEFAULT_URL);
    }catch(error){return DEFAULT_URL;}
  }
  var baseUrl=readBaseUrl();

  function validateBaseUrl(value){
    var url=new URL(String(value||'').trim());
    var loopback=url.hostname==='localhost'||url.hostname==='127.0.0.1'||url.hostname==='[::1]';
    if(url.protocol!=='https:'&&!(url.protocol==='http:'&&loopback)){
      throw new Error('Die KI-Bridge benötigt HTTPS oder eine lokale Loopback-Adresse (localhost).');
    }
    if(url.username||url.password||url.search||url.hash){
      throw new Error('Die Bridge-Adresse darf keine Zugangsdaten, Query-Parameter oder Fragmente enthalten.');
    }
    url.pathname=url.pathname.replace(/\/+$/,'');
    return url.toString().replace(/\/+$/g, '');
  }

  function getStatus(){
    return Object.assign({},state,{baseUrl:baseUrl,message:statusMessage()});
  }

  function setBaseUrl(value){
    baseUrl=validateBaseUrl(value);
    try{window.localStorage.setItem(STORAGE_KEY,baseUrl);}
    catch(error){throw new Error('Die Bridge-Adresse konnte nicht lokal gespeichert werden.');}
    state.checked=false;
    state.audioReady=false;
    state.cpuDitOnly=false;
    state.llmReady=false;
    state.llmModelStatus='not_initialized';
    state.loadedLmModel=null;
    state.availableLmModels=[];
    state.lyricsReady=false;
    state.code='not_checked';
    state.checkedAt=null;
    return baseUrl;
  }

  async function checkConnection(options){
    options=options||{};
    var response;
    try{
      response=await fetch(baseUrl+'/health',{
        method:'GET',
        mode:'cors',
        credentials:'omit',
        cache:'no-store',
        redirect:'error',
        signal:options.signal
      });
    }catch(error){
      state={checked:true,audioReady:false,cpuDitOnly:false,lyricsReady:false,provider:'ACE-Step 1.5',code:'bridge_unreachable',checkedAt:new Date().toISOString()};
      throw new Error('HalDo Music AI Bridge nicht erreichbar. Starte zuerst die lokale Bridge auf '+baseUrl+'.');
    }
    var payload={};
    try{payload=await response.json();}catch(error){}
    state={
      checked:true,
      audioReady:!!(payload&&payload.audioReady),
      cpuDitOnly:!!(payload&&payload.cpuDitOnly),
      llmReady:!!(payload&&payload.llmReady),
      llmModelStatus:String(payload&&payload.llmModelStatus||'not_initialized'),
      loadedLmModel:payload&&payload.loadedLmModel||null,
      availableLmModels:Array.isArray(payload&&payload.availableLmModels)?payload.availableLmModels.slice(0,20):[],
      supportedLmModels:Array.isArray(payload&&payload.supportedLmModels)?payload.supportedLmModels.slice(0,10):state.supportedLmModels,
      lyricsReady:!!(payload&&payload.lyricsReady),
      provider:String(payload&&payload.provider||'ACE-Step 1.5'),
      code:String(payload&&payload.code||'bridge_unavailable'),
      lyricsProvider:payload&&payload.lyricsProvider||null,
      model:payload&&payload.model||null,
      lyricsModel:String(payload&&payload.lyricsModel||''),
      aceStep:payload&&payload.aceStep||null,
      lyricsConfigured:!!(payload&&payload.lyricsConfigured),
      lyricsModelStatus:String(payload&&payload.lyricsModelStatus||'not_configured'),
      availableLyricsModels:Array.isArray(payload&&payload.availableLyricsModels)?payload.availableLyricsModels.slice(0,20):[],
      checkedAt:new Date().toISOString()
    };
    if(!response.ok||(!state.audioReady&&!state.lyricsReady)){
      throw new Error('Lokale KI-Dienste sind nicht erreichbar. '+statusMessage());
    }
    return getStatus();
  }

  function lyricsStatusNote(){
    if(state.lyricsReady)return ' Der separate Lyrics-Dienst ist ebenfalls verbunden.';
    if(state.lyricsModelStatus==='requested_model_unavailable'){
      return ' Der konfigurierte Lyrics-Modellname ist nicht verfügbar: '+String(state.lyricsModel||'').trim()+'.';
    }
    if(state.lyricsModelStatus==='no_models_available'){
      return ' Der Lyrics-Server meldet keine verfügbaren Modelle.';
    }
    if(state.lyricsModelStatus==='model_list_unavailable'){
      return ' Der Lyrics-Server antwortet nicht korrekt auf /models.';
    }
    return ' Ein separater KI-Lyrics-Dienst ist nicht konfiguriert; eigene Lyrics kannst du weiterhin eingeben.';
  }

  function statusMessage(){
    if(!state.checked)return 'Verbindung noch nicht geprüft.';
    if(!state.audioReady){
      var lyricsNote=state.lyricsReady?' Der separate Lyrics-Dienst ist unabhängig davon verbunden.':'';
      if(state.aceStep&&state.aceStep.modelStatus==='requested_model_unavailable'){
        return 'ACE-Step-Server erreichbar, aber das konfigurierte Modell ist nicht in /v1/models verfügbar: '+String(state.model||'').trim()+'. Prüfe ACE_STEP_MODEL und die installierten Modellnamen.'+lyricsNote;
      }
      if(state.aceStep&&state.aceStep.modelStatus==='no_models_available'){
        return 'ACE-Step-Server erreichbar, aber es ist kein Musikmodell verfügbar. Lade zuerst ein DiT-Modell.'+lyricsNote;
      }
      if(state.aceStep&&state.aceStep.modelStatus==='model_not_loaded'){
        return 'ACE-Step-Server erreichbar, aber das DiT-Modell ist noch nicht initialisiert. Lade es im ACE-Step-Server, bevor du Audio generierst.'+lyricsNote;
      }
      if(state.aceStep&&state.aceStep.modelStatus==='model_load_state_unavailable'){
        return 'ACE-Step listet ein Modell, kann dessen geladenen Zustand aber nicht bestätigen. Prüfe /health und /v1/models der installierten API.'+lyricsNote;
      }
      if(state.aceStep&&state.aceStep.modelStatus==='model_list_unavailable'){
        return 'ACE-Step-Server antwortet, aber /v1/models kann nicht gelesen werden. Prüfe die installierte ACE-Step-API.'+lyricsNote;
      }
      return 'ACE-Step ist nicht erreichbar. Prüfe, ob der Modellserver auf Port 8001 läuft.'+lyricsNote;
    }
    if(state.cpuDitOnly){
      return 'ACE-Step Audio-Modell ist im CPU-only-DiT-Modus bereit. CPU-Inferenz kann deutlich langsamer sein. 5Hz-/Sample-Modi und deren Downloads sind gesperrt; verwende eigene Lyrics oder ein Instrumentalstück.'+lyricsStatusNote();
    }
    if(!state.llmReady){
      var lmMessage=state.llmModelStatus==='no_lm_model_available'
        ?'Für Songideen ohne eigenen Liedtext fehlt noch ein verfügbares ACE-Step-5Hz-Language-Model.'
        :'Das verfügbare ACE-Step-5Hz-Language-Model ist noch nicht initialisiert.';
      return 'ACE-Step Audio-Modell ist bereit. '+lmMessage+lyricsStatusNote()+' Eigene Lyrics oder ein Instrumentalstück funktionieren auch ohne dieses Zusatzmodell.';
    }
    if(!state.lyricsReady){
      return 'ACE-Step Audio-Modell und 5Hz-Language-Model sind bereit.'+lyricsStatusNote();
    }
    return 'Audio- und Lyrics-KI sind verbunden.';
  }

  async function requestJson(path,payload,signal){
    var response;
    try{
      response=await fetch(baseUrl+path,{
        method:'POST',
        mode:'cors',
        credentials:'omit',
        cache:'no-store',
        redirect:'error',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(payload||{}),
        signal:signal
      });
    }catch(error){
      throw new Error('Lokale Musik-KI-Verbindung fehlgeschlagen: '+String(error&&error.message||error));
    }
    var data={};
    try{data=await response.json();}catch(error){}
    if(!response.ok||!data.ok){
      var code=String(data&&data.code||'bridge_request_failed');
      var messages={
        lyrics_provider_not_configured:'Der Lyrics-Dienst ist noch nicht konfiguriert. Verbinde einen OpenAI-kompatiblen Lyrics-Dienst in der lokalen Bridge.',
        lyrics_generation_in_progress:'Der Lyrics-Dienst arbeitet bereits in einem anderen HalDo-Fenster. Warte auf den Abschluss und versuche es danach erneut.',
        lyrics_generation_timeout:'Die KI-Lyrics-Anfrage hat das Zeitlimit überschritten. Prüfe den Lyrics-Server und versuche es erneut.',
        lyrics_generation_aborted:'Die KI-Lyrics-Anfrage wurde abgebrochen.',
        acestep_lm_initialization_in_progress:'Das 5Hz-Modell wird bereits in einem anderen HalDo-Fenster geladen. Warte auf den Abschluss und prüfe danach erneut den Verbindungsstatus.',
        invalid_lm_model_name:'Das ausgewählte 5Hz-Modell hat keinen gültigen ACE-Step-Modellnamen.',
        acestep_dit_model_not_ready:'Das DiT-Audiomodell ist noch nicht geladen. Lade zuerst das ACE-Step-Audiomodell.',
        acestep_lm_model_unavailable:'Das ausgewählte 5Hz-Modell ist in der ACE-Step-Installation nicht verfügbar.',
        acestep_lm_initialization_timeout:'Das Laden des 5Hz-Modells hat das Zeitlimit überschritten. Prüfe das ACE-Step-Fenster und den verfügbaren Arbeitsspeicher.',
        acestep_lm_initialization_aborted:'Das Laden des 5Hz-Modells wurde abgebrochen.',
        acestep_lm_initialization_unverified:'ACE-Step hat das Laden beendet, aber der Healthcheck bestätigt das 5Hz-Modell noch nicht.',
        acestep_lm_initialization_failed:'ACE-Step konnte das 5Hz-Language-Model nicht initialisieren. Prüfe die ACE-Step-Konsole.'
      };
      throw new Error(messages[code]||('Musik-KI meldet: '+code+' (HTTP '+response.status+').'));
    }
    return data;
  }

  async function loadLanguageModel(options){
    options=options||{};
    var signal=options.signal;
    await checkConnection({signal:signal});
    if(state.cpuDitOnly)throw new Error('CPU-only-DiT-Modus: 5Hz-/Sample-Modi und deren Downloads sind gesperrt.');
    if(!state.audioReady)throw new Error(statusMessage());
    var selectedModel=String(options.lmModel||state.loadedLmModel||
      (state.availableLmModels&&state.availableLmModels[0])||
      (state.supportedLmModels&&state.supportedLmModels[0])||'').trim();
    if(!selectedModel)throw new Error('ACE-Step meldet kein verfügbares 5Hz-Language-Model. Prüfe die installierten Modelle.');
    var result=await requestJson('/api/music/language-model/init',{lmModel:selectedModel},signal);
    state=Object.assign({},state,{
      checked:true,
      audioReady:!!result.audioReady,
      llmReady:!!result.llmReady,
      llmModelStatus:result.llmReady?'ready':'not_initialized',
      loadedLmModel:result.loadedLmModel||null,
      availableLmModels:Array.isArray(result.availableLmModels)?result.availableLmModels.slice(0,20):state.availableLmModels,
      supportedLmModels:Array.isArray(result.supportedLmModels)?result.supportedLmModels.slice(0,10):state.supportedLmModels,
      aceStep:result.aceStep||state.aceStep,
      code:String(result.code||'acestep_lm_initialized'),
      checkedAt:new Date().toISOString()
    });
    return getStatus();
  }

  async function generateLyrics(payload){
    if(!state.lyricsReady)await checkConnection({signal:payload&&payload.signal});
    if(!state.lyricsReady)throw new Error('Kein Lyrics-Dienst verbunden.');
    return requestJson('/api/music/lyrics',payload,payload&&payload.signal);
  }

  async function generateSong(payload){
    if(!state.audioReady)await checkConnection({signal:payload&&payload.signal});
    if(!state.audioReady)throw new Error(statusMessage());
    var response;
    try{
      response=await fetch(baseUrl+'/api/music/songs',{
        method:'POST',
        mode:'cors',
        credentials:'omit',
        cache:'no-store',
        redirect:'error',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify(payload||{}),
        signal:payload&&payload.signal
      });
    }catch(error){
      throw new Error('Song-Generierung konnte die lokale Bridge nicht erreichen: '+String(error&&error.message||error));
    }
    if(!response.ok){
      var problem={};try{problem=await response.json();}catch(error){}
      var code=String(problem&&problem.code||'');
      if(code==='acestep_5hz_lm_not_initialized'){
        throw new Error('Das ACE-Step-5Hz-Language-Model ist nicht initialisiert. Für Songs nur aus einer Beschreibung bitte zuerst ein Lyrics-Modell laden oder eigene Lyrics eingeben; Instrumentalstücke benötigen das Zusatzmodell nicht.');
      }
      if(code==='acestep_dit_model_not_ready'){
        throw new Error(statusMessage());
      }
      if(code==='ace_step_kurdish_sample_requires_user_lyrics'){
        throw new Error('ACE-Step führt Kurdisch derzeit nicht als offiziell unterstützte automatische Gesangssprache. Bitte füge deinen Kurmanji-, Sorani-, Badini- oder Gorani-Liedtext selbst ein. HalDo übermittelt den Text unverändert mit einer neutralen Spracheinstellung; automatische kurdische Sample-Lyrics sind noch nicht verfügbar.');
      }
      if(code==='ace_step_creation_mode_not_supported'){
        throw new Error('Dieser Erstellungsweg benötigt noch eine eigene Audio-, MIDI- oder Bearbeitungsintegration. Aktuell funktionieren Songidee, eigener Liedtext, Gesang aus einer Songidee und Instrumentalproduktion.');
      }
      if(code==='music_composition_option_invalid'){
        throw new Error('Eine Song-Einstellung ist nicht gültig. Bitte prüfe Produktionsprofil, Songstruktur und Fokus-Abschnitt.');
      }
      throw new Error('Song-Generierung fehlgeschlagen: '+(code||('HTTP '+response.status)));
    }
    var mime=String(response.headers.get('content-type')||'');
    if(!mime.toLowerCase().startsWith('audio/'))throw new Error('Die Bridge hat keine Audio-Datei zurückgegeben.');
    var contentLength=Number(response.headers.get('content-length')||0);
    if(contentLength>20*1024*1024)throw new Error('Die generierte Audiodatei überschreitet 20 MiB.');
    var blob=await response.blob();
    if(blob.size<44||blob.size>20*1024*1024)throw new Error('Die generierte Audiodatei ist leer oder überschreitet 20 MiB.');
    var duration=Number(response.headers.get('x-haldo-audio-duration')||0);
    if(duration>600)throw new Error('Die generierte Audiodatei überschreitet 10 Minuten.');
    return {
      audioBlob:blob,
      mimeType:mime,
      fileName:'HalDo-KI-Song-'+Date.now()+'.'+(mime.indexOf('mpeg')>=0?'mp3':mime.indexOf('wav')>=0?'wav':mime.indexOf('ogg')>=0?'ogg':'audio'),
      provider:response.headers.get('x-haldo-audio-provider')||'ACE-Step 1.5',
      durationSeconds:duration||undefined
    };
  }

  var service=Object.freeze({
    version:'1.0.0',
    kind:'local-acestep-bridge',
    getStatus:getStatus,
    getBaseUrl:function(){return baseUrl;},
    setBaseUrl:setBaseUrl,
    checkConnection:checkConnection,
    loadLanguageModel:loadLanguageModel,
    generateLyrics:generateLyrics,
    generateSong:generateSong
  });
  window.HalDoServices.musicLocal=service;
  if(!window.HalDoServices.music)window.HalDoServices.music=service;
  H.MusicAI=Object.freeze({localBridge:service});
  console.info('[HalDo Music AI] Lokaler ACE-Step-Adapter bereit; noch nicht verbunden. Keine Zugangsdaten im Browser gespeichert.');
})(window);
