(function(window,document){
  'use strict';
  var H=window.HalDo=window.HalDo||{};
  if(H.LiveProductionWorld&&H.LiveProductionWorld.version==='1.0.0')return;
  var TEAM={
    music:[
      {id:'composer',name:'Komponist',role:'Songwriting & Arrangement',icon:'🎼'},
      {id:'singer',name:'Sängerin / Sänger',role:'Gesang & Aufnahme',icon:'🎙️'},
      {id:'musicians',name:'Musikerensemble',role:'Instrumente & Rhythmus',icon:'🎸'},
      {id:'producer',name:'Produzent',role:'Mixing & Mastering',icon:'🎚️'},
      {id:'cyborg',name:'HalDo AI Cyborg',role:'Studio-Koordination',icon:'✧'}
    ],
    video:[
      {id:'director',name:'Regisseur / AI Director',role:'Szenen & Produktionsleitung',icon:'🎬'},
      {id:'actors',name:'Schauspieler',role:'Rollen & Szenen',icon:'🎭'},
      {id:'camera',name:'Kamerateam',role:'Bild & Aufnahme',icon:'📹'},
      {id:'editor',name:'Cutter / Editor',role:'Schnitt & Export',icon:'✂️'},
      {id:'cyborg',name:'HalDo AI Cyborg',role:'Studio-Koordination',icon:'✧'}
    ]
  };
  var PHASE_LABELS={
    idle:'Bereit',importing:'Material wird geladen',writing:'Songtext wird erstellt',
    composing:'Arrangement wird vorbereitet',generating:'KI-Auftrag wird verarbeitet',
    recording:'Aufnahme läuft',playing:'Audio-Wiedergabe aktiv',
    preview:'Szenen-Vorschau aktiv',rendering:'Produktion / Export läuft',
    ready:'Ergebnis bereit',error:'Aktion fehlgeschlagen'
  };
  var STATES={
    music:{
      idle:{composer:['Bereit · wartet auf Songidee',false],singer:['Wartet auf Vocal- oder Aufnahmeauftrag',false],musicians:['Instrumente bereit',false],producer:['Mischplatz bereit',false],cyborg:['Koordination bereit',false]},
      writing:{composer:['Schreibt den angeforderten Liedtext',true],singer:['Wartet auf den fertigen Text',false],musicians:['Warten auf das Arrangement',false],producer:['Produktionsparameter werden vorbereitet',true],cyborg:['Lyrics-Auftrag wird koordiniert',true]},
      composing:{composer:['Erstellt die lokale Songskizze',true],singer:['Vocal-Part wird noch nicht erzeugt',false],musicians:['Patterns und Noten werden aufgebaut',true],producer:['Songstruktur wird vorbereitet',true],cyborg:['Kompositionsschritte werden koordiniert',true]},
      generating:{composer:['Songstruktur an den Musikdienst übergeben',true],singer:['Vocal-/Audio-Auftrag wird verarbeitet',true],musicians:['Musikdienst erstellt die angeforderten Klänge',true],producer:['Audio-Generierung wird überwacht',true],cyborg:['Verbundener KI-Auftrag läuft',true]},
      recording:{composer:['Aufnahme wird dem Projekt zugeordnet',false],singer:['Mikrofonaufnahme aktiv',true],musicians:['Instrumenten- oder Gesangsspur wird aufgenommen',true],producer:['Aufnahmepegel wird überwacht',true],cyborg:['Lokale Aufnahme läuft',true]},
      playing:{composer:['Songstruktur geladen',false],singer:['Audioausgabe aktiv',true],musicians:['Arrangement wird wiedergegeben',true],producer:['Mix wird abgehört',true],cyborg:['Wiedergabezustand synchronisiert',true]},
      rendering:{composer:['Arrangement ist für den Export vorbereitet',false],singer:['Vorhandene Vocal-/Audiospur bleibt erhalten',false],musicians:['Audiospuren werden gerendert',true],producer:['Mixdown / Export läuft',true],cyborg:['Exportstatus wird überwacht',true]},
      ready:{composer:['Songentwurf liegt vor',true],singer:['Audio-/Text-Ergebnis liegt vor',true],musicians:['Arrangement ist bereit',true],producer:['Projekt kann weiter bearbeitet werden',true],cyborg:['Produktionsergebnis wurde übernommen',true]},
      error:{composer:['Wartet auf Korrektur',false],singer:['Kein bestätigtes Audio-Ergebnis',false],musicians:['Wiedergabe / Aufnahme gestoppt',false],producer:['Fehler prüfen',true],cyborg:['Fehler wurde an HalDo gemeldet',true]}
    },
    video:{
      idle:{director:['Bereit · wartet auf Szenen',false],actors:['Warten auf eine Szenenvorschau',false],camera:['Kamera / Vorschau bereit',false],editor:['Schnittplatz bereit',false],cyborg:['Koordination bereit',false]},
      importing:{director:['Prüft den eingehenden Clip-Auftrag',true],actors:['Warten auf freigegebenes Videomaterial',false],camera:['Videometadaten werden geladen',true],editor:['Clips werden für die Timeline vorbereitet',true],cyborg:['Importstatus wird koordiniert',true]},
      preview:{director:['Prüft die laufende Szene',true],actors:['Clip läuft in der Vorschau',true],camera:['Videobild wird wiedergegeben',true],editor:['Schnitt und Timing werden geprüft',true],cyborg:['Vorschauzustand synchronisiert',true]},
      rendering:{director:['Überwacht den aktuellen Export',true],actors:['Szenen werden für den Filmexport abgespielt',true],camera:['Frames werden aufgezeichnet',true],editor:['WebM-Export läuft',true],cyborg:['Exportaufgaben werden koordiniert',true]},
      ready:{director:['Vorschau / Export ist abgeschlossen',true],actors:['Szenenwiedergabe beendet',false],camera:['Aufnahme-Frames abgeschlossen',true],editor:['Ausgabedatei wurde erstellt',true],cyborg:['Produktionsergebnis liegt vor',true]},
      error:{director:['Fehler muss geprüft werden',true],actors:['Szenenwiedergabe gestoppt',false],camera:['Kamera-/Frame-Aufgabe gestoppt',false],editor:['Exportfehler prüfen',true],cyborg:['Fehler wurde an HalDo gemeldet',true]}
    }
  };
  var current={
    music:{phase:'idle',detail:'Das Musikstudio wartet auf deinen Auftrag.'},
    video:{phase:'idle',detail:'Das Videostudio wartet auf deinen Auftrag.'}
  };
  var STYLE_ID='haldo-live-production-world-style';
  function esc(value){
    return String(value==null?'':value).replace(/[&<>"']/g,function(char){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char];
    });
  }
  function normalizeStudio(value){return value==='video'?'video':'music';}
  function ensureStyles(){
    if(document.getElementById(STYLE_ID))return;
    var style=document.createElement('style');style.id=STYLE_ID;
    style.textContent=
      '.hd-live-world{--hd-live-line:rgba(132,190,224,.2);--hd-live-accent:#59d8ed;display:block;margin:10px 0;padding:13px;border:1px solid var(--hd-live-line);border-radius:15px;background:radial-gradient(ellipse at 4% 0,rgba(37,156,188,.15),transparent 48%),linear-gradient(145deg,rgba(8,22,39,.94),rgba(17,18,40,.92));color:#ecf7ff;box-shadow:0 12px 30px rgba(0,0,0,.18)}'+
      '.hd-live-world *{box-sizing:border-box}.hd-live-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.hd-live-brand{font-size:10px;font-weight:900;letter-spacing:.14em;color:#f0d48d}.hd-live-phase{padding:5px 9px;border:1px solid rgba(89,216,237,.3);border-radius:999px;background:rgba(25,126,150,.13);font-size:10px;font-weight:800}.hd-live-world[data-phase=error] .hd-live-phase{color:#ffc1a8;border-color:rgba(255,140,110,.48)}.hd-live-world[data-phase=ready] .hd-live-phase{color:#a7f3d0;border-color:rgba(110,231,183,.42)}'+
      '.hd-live-copy{margin:6px 0 11px;color:#a9bfd1;font-size:10px;line-height:1.5}.hd-live-team{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}.hd-live-member{position:relative;min-width:0;min-height:114px;padding:9px 7px;border:1px solid rgba(132,190,224,.15);border-radius:11px;background:linear-gradient(145deg,rgba(7,22,38,.85),rgba(17,31,50,.72));text-align:center;transition:border-color .2s,box-shadow .2s,transform .2s}.hd-live-member.is-active{border-color:rgba(89,216,237,.65);box-shadow:0 0 17px rgba(69,216,237,.12),inset 0 0 20px rgba(69,216,237,.04)}.hd-live-portrait{position:relative;display:grid;place-items:center;width:44px;height:44px;margin:0 auto 6px;border:1px solid rgba(240,201,120,.32);border-radius:50%;background:radial-gradient(circle,rgba(63,143,169,.3),rgba(6,17,29,.92));font-size:22px;overflow:hidden}.hd-live-portrait img{width:100%;height:100%;object-fit:cover;object-position:50% 24%;border-radius:50%}.hd-live-logo{position:absolute;right:-2px;bottom:-2px;width:17px;height:17px;padding:2px;border:1px solid rgba(240,201,120,.65);border-radius:50%;background:#081321;object-fit:contain}.hd-live-name{display:block;color:#f2f7fc;font-size:10px;font-weight:850;line-height:1.3}.hd-live-role{display:block;margin-top:3px;color:#8da9bd;font-size:9px;line-height:1.3}.hd-live-member-status{display:block;min-height:25px;margin-top:7px;color:#c5d6e4;font-size:9px;line-height:1.3}.hd-live-world[data-phase=playing] .hd-live-member.is-active .hd-live-member-status,.hd-live-world[data-phase=preview] .hd-live-member.is-active .hd-live-member-status,.hd-live-world[data-phase=recording] .hd-live-member.is-active .hd-live-member-status{color:#a7f3d0}.hd-live-actions{display:flex;align-items:center;justify-content:space-between;gap:9px;flex-wrap:wrap;margin-top:9px}.hd-live-detail{min-width:0;flex:1;color:#9eb4c6;font-size:10px;line-height:1.4}.hd-live-avatar-open{border:1px solid rgba(240,201,120,.42);border-radius:999px;padding:7px 10px;background:rgba(125,84,29,.2);color:#ffe7ad;font:750 10px system-ui;cursor:pointer}.hd-live-avatar-open:disabled{opacity:.45;cursor:not-allowed}.hd-live-avatar-open:focus-visible{outline:2px solid #fff0bd;outline-offset:3px}.hd-live-foot{margin-top:7px;color:rgba(179,202,218,.65);font-size:9px;line-height:1.45}' +
      '.hd-live-member.is-active .hd-live-portrait{animation:hd-live-role-breathe 1.9s ease-in-out infinite;box-shadow:0 0 18px rgba(89,216,237,.25)}'+
      '.hd-live-member[data-live-member=singer].is-active .hd-live-portrait,.hd-live-member[data-live-member=actors].is-active .hd-live-portrait{animation:hd-live-performer .56s ease-in-out infinite alternate}'+
      '.hd-live-member[data-live-member=musicians].is-active .hd-live-portrait,.hd-live-member[data-live-member=camera].is-active .hd-live-portrait{animation:hd-live-beat .38s ease-in-out infinite alternate}'+
      '.hd-live-member[data-live-member=producer].is-active .hd-live-portrait,.hd-live-member[data-live-member=editor].is-active .hd-live-portrait{box-shadow:0 0 23px rgba(240,201,120,.32);animation:hd-live-role-breathe 1.35s ease-in-out infinite}'+
      '.hd-live-member[data-live-member=cyborg].is-active .hd-live-portrait img:not(.hd-live-logo){animation:hd-live-cyborg 3.2s ease-in-out infinite}'+
      '@keyframes hd-live-role-breathe{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-2px) scale(1.035)}}'+
      '@keyframes hd-live-performer{from{transform:translateY(1px) rotate(-2deg)}to{transform:translateY(-3px) rotate(2deg)}}'+
      '@keyframes hd-live-beat{from{transform:rotate(-5deg) scale(.98)}to{transform:rotate(5deg) scale(1.04)}}'+
      '@keyframes hd-live-cyborg{0%,100%{filter:brightness(1) saturate(1)}50%{filter:brightness(1.12) saturate(1.16)}}'+
      '@media(max-width:900px){.hd-live-team{grid-template-columns:repeat(3,minmax(0,1fr))}}'+
      '@media(max-width:520px){.hd-live-team{grid-template-columns:repeat(2,minmax(0,1fr))}.hd-live-member{min-height:106px}}'+
      '@media(prefers-reduced-motion:reduce){.hd-live-member{transition:none!important}.hd-live-member.is-active .hd-live-portrait,.hd-live-member[data-live-member=cyborg].is-active .hd-live-portrait img:not(.hd-live-logo){animation:none!important}}';
    (document.head||document.documentElement).appendChild(style);
  }
  function photoFor(studio,photoId){
    var library=H.PersonalPhotoLibrary;if(!library)return null;
    if(photoId&&typeof library.getAsset==='function'){var chosen=library.getAsset(photoId);if(chosen)return chosen;}
    if(typeof library.getForApp==='function')return library.getForApp(studio==='music'?'music-studio':'video-studio');
    if(typeof library.getSelected==='function')return library.getSelected();
    return null;
  }
  function renderMembers(container,studio){
    var members=TEAM[studio]||TEAM.music,photo=photoFor(studio,container.getAttribute('data-photo-id'));
    var html='<section class="hd-live-world" data-live-production-world="'+studio+'" data-phase="idle" aria-label="HalDo Live Production World">';
    html+='<div class="hd-live-head"><span class="hd-live-brand">HALDO LIVE PRODUCTION WORLD</span><span class="hd-live-phase" data-live-phase aria-live="polite">Bereit</span></div>';
    html+='<p class="hd-live-copy">Virtuelle Studio-Crew · Status folgt den tatsächlichen Aktionen dieses Studios.</p><div class="hd-live-team" role="list" aria-label="Virtuelle Studio-Mitarbeiter">';
    members.forEach(function(member){
      var portrait=member.id==='cyborg'?(photo?'<img src="'+esc(photo.src)+'" alt="'+esc(photo.alt||'Persönliches HalDo-Porträt')+'">':'✧'):member.icon;
      var logo=member.id==='cyborg'?'<img class="hd-live-logo" src="logo.png" alt="HalDo Original-Logo">':'';
      html+='<article class="hd-live-member" data-live-member="'+member.id+'" role="listitem"><div class="hd-live-portrait" aria-hidden="true">'+portrait+logo+'</div><strong class="hd-live-name">'+esc(member.name)+'</strong><span class="hd-live-role">'+esc(member.role)+'</span><span class="hd-live-member-status" data-live-role-status="'+member.id+'">Bereit</span></article>';
    });
    html+='</div><div class="hd-live-actions"><span class="hd-live-detail" data-live-detail>Das Studio wartet auf deinen Auftrag.</span><button type="button" class="hd-live-avatar-open" data-live-avatar-open '+(H.LivingAvatar&&typeof H.LivingAvatar.open==='function'?'':'disabled')+'>Persönlichen HalDo-Avatar öffnen</button></div><div class="hd-live-foot">Diese Stufe ist eine statusgebundene 2D-Vorschau. Fotorealistische 3D-Körper, Motion-Capture und phonemgenaue Lippen-Synchronisation sind getrennte Ausbaustufen.</div></section>';
    container.innerHTML=html;
  }
  function statusesFor(studio,phase){var table=STATES[studio]||STATES.music;return table[phase]||table.idle;}
  function renderState(root,studio){
    if(!root)return;
    var state=current[studio]||current.music,phase=root.querySelector('[data-live-phase]');
    if(phase)phase.textContent=PHASE_LABELS[state.phase]||PHASE_LABELS.idle;
    var detail=root.querySelector('[data-live-detail]');if(detail)detail.textContent=state.detail||'';
    root.dataset.phase=state.phase;
    var statuses=statusesFor(studio,state.phase);
    Object.keys(statuses).forEach(function(id){
      var node=root.querySelector('[data-live-role-status="'+id+'"]'),card=root.querySelector('[data-live-member="'+id+'"]'),entry=statuses[id];
      if(node)node.textContent=entry[0];if(card)card.classList.toggle('is-active',!!entry[1]&&state.phase!=='idle'&&state.phase!=='ready'&&state.phase!=='error');
    });
  }
  function renderAll(studio){
    document.querySelectorAll('[data-live-production-world]').forEach(function(root){
      if(root.getAttribute('data-live-production-world')===studio)renderState(root,studio);
    });
  }
  function mount(container,options){
    if(!container||!container.querySelectorAll)return null;
    options=options||{};var studio=normalizeStudio(options.studio);
    ensureStyles();if(options.photoId)container.setAttribute('data-photo-id',String(options.photoId));
    renderMembers(container,studio);renderState(container.querySelector('[data-live-production-world]'),studio);
    if(container.__haldoLiveProductionClick)container.removeEventListener('click',container.__haldoLiveProductionClick);
    container.__haldoLiveProductionClick=function(event){
      var button=event.target&&event.target.closest?event.target.closest('[data-live-avatar-open]'):null;
      if(!button||!container.contains(button)||button.disabled)return;
      var library=H.PersonalPhotoLibrary,photo=photoFor(studio,container.getAttribute('data-photo-id'));
      if(library&&photo&&typeof library.select==='function')library.select(photo.id);
      if(!H.LivingAvatar||typeof H.LivingAvatar.open!=='function')return;
      try{if(typeof H.LivingAvatar.setState==='function')H.LivingAvatar.setState('idle');H.LivingAvatar.open('cyborg');}
      catch(error){if(typeof H.Notify==='function')H.Notify('HalDo-Foto-Avatar konnte nicht geöffnet werden: '+String(error&&error.message||error),'error');}
    };
    container.addEventListener('click',container.__haldoLiveProductionClick);
    var root=container.querySelector('[data-live-production-world]');
    return {studio:studio,element:root,setActivity:function(phase,detail){return setActivity(studio,phase,detail);},dispose:function(){if(container.__haldoLiveProductionClick)container.removeEventListener('click',container.__haldoLiveProductionClick);container.innerHTML='';}};
  }
  function setActivity(studio,phase,detail){
    studio=normalizeStudio(studio);if(!PHASE_LABELS[phase])phase='idle';
    current[studio]={phase:phase,detail:String(detail||PHASE_LABELS[phase]).slice(0,240)};
    renderAll(studio);return getState(studio);
  }
  function getState(studio){studio=normalizeStudio(studio);return {studio:studio,phase:current[studio].phase,detail:current[studio].detail};}
  H.LiveProductionWorld={version:'1.0.0',mount:mount,setActivity:setActivity,getState:getState,getTeams:function(){return {music:TEAM.music.map(function(item){return Object.assign({},item);}),video:TEAM.video.map(function(item){return Object.assign({},item);})};}};
  console.info('[HalDo Live Production World] Gemeinsame, statusgebundene Studio-Crew bereit.');
})(window,document);
