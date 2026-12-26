(function(window,document){
'use strict';
var H=window.HalDo=window.HalDo||{};
if(H.LiveProductionWorld&&H.LiveProductionWorld.__version)return;
var states={music:{studio:'music',phase:'ready',taskId:null,providerId:null,taskType:null,progress:null,detail:'',updatedAt:Date.now()},video:{studio:'video',phase:'ready',taskId:null,providerId:null,taskType:null,progress:null,detail:'',updatedAt:Date.now()}};
var subscribers=[];
var PERSONAS=[
 {id:'ai',label:'HalDo AI',short:'AI'},
 {id:'ki',label:'HalDo KI',short:'KI'},
 {id:'jarvis',label:'Jarvis',short:'Jarvis'},
 {id:'cyborg',label:'Cyborg',short:'Cyborg'},
 {id:'robot',label:'Roboter',short:'Robot'},
 {id:'hologram',label:'Hologramm',short:'Holo'}
];
var selectedPersona='ai',identityActivity='idle';
try{if(H.LivingAvatar&&typeof H.LivingAvatar.getPersona==='function')selectedPersona=H.LivingAvatar.getPersona()||'ai';}catch(e){}
var labels={ready:'Bereit',queued:'In Warteschlange',preparing:'Vorbereitung',generating:'KI-Generierung',completed:'Abgeschlossen',failed:'Fehlgeschlagen',cancelled:'Abgebrochen',interrupted:'Unterbrochen','not-configured':'Nicht eingerichtet',unavailable:'Nicht verfügbar',composing:'Komposition',drafted:'Entwurf erstellt',playing:'Musikwiedergabe',performing:'HalDo Performer aktiv',recording:'Aufnahme',recorded:'Aufnahme abgeschlossen',stopped:'Gestoppt',imported:'Material importiert',preview:'Videovorschau',rendering:'WebM-Export',exported:'Export abgeschlossen',error:'Fehler'};
var roles={
 music:[
  {id:'vocals',icon:'🎙️',title:'Mikrofon / Gesang',role:'Lokale Audioaufnahme',fallback:'Eigene Mikrofonspur und Aufnahmeverwaltung.',active:['recording','recorded'],messages:{recording:'Deine echte Mikrofonaufnahme läuft.',recorded:'Deine Aufnahme wurde lokal gespeichert.'}},
  {id:'performer',icon:'🎤',title:'HalDo Foto-Performer',role:'Dein persönlicher Künstler-Avatar',fallback:'Dein eigenes Foto · lebendige 2D-Bühnenpräsenz; keine erfundene KI-Stimme.',active:['performing'],messages:{performing:'Dein persönlicher Foto-Avatar begleitet den abgespielten generierten Song.'}},
  {id:'musicians',icon:'🎹',title:'Musikerinnen & Musiker',role:'Instrumentalspuren',fallback:'Lokale Synth-/Drum-Spuren im Sequencer.',active:['playing','performing'],messages:{playing:'Die lokalen Instrumentalspuren werden abgespielt.',performing:'Die Instrumental- und Audio-Spuren deines Songs laufen.'}},
  {id:'composer',icon:'🎼',title:'Komposition',role:'Song & Arrangement',fallback:'Pattern, Piano Roll und Acht-Takt-Arrangement.',active:['composing','queued','preparing','generating','drafted'],messages:{composing:'Der lokale Instrumentalentwurf wird aufgebaut.',queued:'Der Musikauftrag wartet auf den verbundenen Provider.',preparing:'Songdaten und Provider werden vorbereitet.',generating:'Der verbundene KI-Musikdienst erzeugt Audio.',drafted:'Vier bearbeitbare Patterns und acht Takte wurden erstellt.'}},
  {id:'producer',icon:'🎚️',title:'Produktion',role:'Mixer & Master',fallback:'Mixer, Effekte sowie WAV-/MIDI-Export.',active:['playing','performing','queued','preparing','generating'],messages:{playing:'Der lokale Web-Audio-Mix läuft.',performing:'Der generierte Song läuft durch den HalDo-Mixer.',queued:'Der Musikauftrag wartet auf den Provider.',preparing:'Die Musikproduktion wird vorbereitet.',generating:'Der verbundene Provider verarbeitet den Musikauftrag.'}},
  {id:'cyborg',icon:'🤖',title:'HalDo Cyborg',role:'Studio-Koordination',fallback:'Gemeinsame Status- und Ablaufkoordination.',active:['playing','performing','recording','recorded','composing','queued','preparing','generating','drafted','failed','cancelled','interrupted','unavailable'],messages:{playing:'Koordiniert die laufende lokale Musikwiedergabe.',performing:'Koordiniert die Wiedergabe des generierten Songs.',recording:'Zeigt den aktiven Mikrofon-Aufnahmestatus.',recorded:'Die lokale Mikrofonaufnahme wurde gespeichert.',composing:'Koordiniert den lokalen Songentwurf.',queued:'Koordiniert den wartenden Musikauftrag.',preparing:'Prüft Songdaten und Providerbereitschaft.',generating:'Koordiniert den tatsächlichen Musik-KI-Auftrag.',drafted:'Koordiniert den fertigen lokalen Instrumentalentwurf.',failed:'Meldet einen fehlgeschlagenen Musikauftrag.',cancelled:'Meldet den Abbruch des Musikauftrags.',interrupted:'Meldet die Unterbrechung der Musik-Anfrage.',unavailable:'Der verbundene Musikdienst ist nicht bereit.'}}
 ],
 video:[
  {id:'director',icon:'🎬',title:'Regie',role:'Projekt & Szenenfolge',fallback:'Projektname, Clip-Reihenfolge und Schnittplanung.',active:['preview','queued','preparing','generating','rendering'],messages:{preview:'Überwacht die aktuelle Clip-Vorschau.',queued:'Der Videoauftrag wartet auf den Provider.',preparing:'Szene, Referenzen und Provider werden vorbereitet.',generating:'Koordiniert die tatsächlich gestartete Video-KI-Generierung.',rendering:'Prüft die aktive Exportfolge.'}},
  {id:'actors',icon:'🎭',title:'Darsteller',role:'Im Quellmaterial',fallback:'Darsteller aus importiertem Quellmaterial; kein KI-Schauspieler verbunden.',active:[],messages:{preview:'Sichtbar sind ausschließlich Darsteller im Quellvideo.',rendering:'Das importierte Quellmaterial wird verarbeitet.'}},
  {id:'camera',icon:'📹',title:'Kamera',role:'Bild & Vorschau',fallback:'Lokale Videovorschau aus importierten Quelldateien.',active:['preview','rendering'],messages:{preview:'Das Quellvideo läuft in der Vorschau.',rendering:'Quellframes werden in den WebM-Export übernommen.'}},
  {id:'editor',icon:'✂️',title:'Schnitt & Postproduktion',role:'Timeline & Export',fallback:'Clips, Trimmung, Titel und WebM-Export.',active:['rendering'],messages:{rendering:'Der WebM-Export wird tatsächlich gerendert.'}},
  {id:'cyborg',icon:'🤖',title:'HalDo Cyborg',role:'Studio-Koordination',fallback:'Gemeinsame Status- und Ablaufkoordination.',active:['preview','queued','preparing','generating','rendering','failed','cancelled','interrupted','unavailable'],messages:{preview:'Koordiniert die laufende Videovorschau.',queued:'Koordiniert den wartenden Videoauftrag.',preparing:'Prüft Szene, Referenzen und Provider.',generating:'Koordiniert die tatsächlich gestartete Video-KI-Generierung.',rendering:'Koordiniert den aktiven WebM-Export.',failed:'Meldet einen fehlgeschlagenen Videoauftrag.',cancelled:'Meldet den Abbruch des Videoauftrags.',interrupted:'Meldet die Unterbrechung der Video-Anfrage.',unavailable:'Der verbundene Videoanbieter ist nicht bereit.'}}
 ]};
function snapshot(studio){var s=states[studio];return s?{studio:s.studio,phase:s.phase,taskId:s.taskId||null,providerId:s.providerId||null,taskType:s.taskType||null,progress:s.progress==null?null:s.progress,detail:s.detail,updatedAt:s.updatedAt}:null;}
function safeHtml(value){return String(value==null?'':value).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function identityStateLabel(){return ({idle:'Avatar bereit',listening:'Hört zu …',thinking:'Denkt nach …',speaking:'Spricht …',performing:'Musiziert …',error:'Avatar meldet einen Fehler'})[identityActivity]||'Avatar bereit';}
function renderIdentityPresence(){
 Array.prototype.forEach.call(document.querySelectorAll('[data-live-production-world]'),function(panel){
  panel.setAttribute('data-hldp-identity-state',identityActivity);
  var label=panel.querySelector('[data-hldp-identity-state-label]');if(label)label.textContent=identityStateLabel();
  panel.querySelectorAll('[data-hldp-persona]').forEach(function(button){
   button.setAttribute('aria-pressed',String(button.getAttribute('data-hldp-persona')===selectedPersona));
  });
 });
}
function personaMarkup(){
 var library=H.PersonalPhotoLibrary;
 return '<section class="hldp-world-personas" aria-label="Lebendige HalDo-Identitäten"><div class="hldp-world-personas-head"><strong>HalDo Identitäten</strong><span data-hldp-identity-state-label aria-live="polite">'+identityStateLabel()+'</span></div><div class="hldp-world-personas-grid">'+PERSONAS.map(function(persona){
  var photo=library&&typeof library.getForPersona==='function'?library.getForPersona(persona.id):null;
  if(!photo&&library&&typeof library.getAsset==='function'){
   var defaults={ai:'portrait',ki:'side-profile',jarvis:'selfie',cyborg:'three-quarter-profile',robot:'three-quarter-profile',hologram:'portrait'};
   photo=library.getAsset(defaults[persona.id])||(typeof library.getSelected==='function'?library.getSelected():null);
  }
  photo=photo||{src:'./logo.png',alt:'HalDo Logo'};
  return '<button type="button" class="hldp-world-persona" data-hldp-persona="'+persona.id+'" aria-label="'+safeHtml(persona.label)+' Avatar öffnen" aria-pressed="'+(persona.id===selectedPersona)+'"><img data-hldp-persona-photo data-persona="'+persona.id+'" src="'+safeHtml(photo.src)+'" alt="" loading="lazy" decoding="async"><span>'+safeHtml(persona.short)+'</span></button>';
 }).join('')+'</div></section>';
}
function statusText(studio,phase,state){
 state=state||{};
 if(phase==='queued')return'Der echte Produktionsauftrag wartet auf den Provider';
 if(phase==='preparing')return'Produktionsauftrag und Eingaben werden vorbereitet';
 if(phase==='completed')return state.taskType==='lyrics-generation'?'KI-Liedtext wurde erstellt und gespeichert':state.taskType==='audio-generation'?'KI-Audio wurde importiert und im Projekt gespeichert':'Provider-Ergebnis wurde geprüft und übernommen';
 if(phase==='failed'||phase==='error')return'Produktionsauftrag ist fehlgeschlagen';
 if(phase==='cancelled')return'Der lokale Produktionsauftrag wurde abgebrochen';
 if(phase==='interrupted')return'Die lokale Anfrage wurde unterbrochen; ein entfernter Auftrag kann weiterlaufen';
 if(phase==='not-configured')return studio==='music'?'Kein KI-Musikdienst eingerichtet':'Kein KI-Videodienst eingerichtet';
 if(phase==='unavailable')return studio==='music'?'Der KI-Musikdienst ist nicht verfügbar':'Der KI-Videodienst ist nicht verfügbar';
 if(studio==='music'){
  if(phase==='generating')return state.taskType==='lyrics-generation'?'Der verbundene KI-Lyrics-Dienst erstellt Text':'Der verbundene Musikdienst erzeugt Audio';
  if(phase==='playing')return'Musikwiedergabe läuft';
  if(phase==='performing')return'Dein HalDo Foto-Performer begleitet den generierten Song';
  if(phase==='recording')return'Mikrofonaufnahme läuft';
  if(phase==='recorded')return'Mikrofonaufnahme abgeschlossen';
  if(phase==='drafted')return'Lokaler Instrumental-Entwurf erstellt';
  if(phase==='composing')return'Lokaler Songentwurf wird erstellt';
  if(phase==='stopped')return'Wiedergabe gestoppt';
  return'Musikstudio wartet auf deinen Auftrag';
 }
 if(phase==='generating')return'Der Video-KI-Provider erzeugt den Clip';
 if(phase==='preview')return'Videovorschau läuft';
 if(phase==='rendering')return'WebM-Export läuft';
 if(phase==='exported')return'WebM-Export abgeschlossen';
 if(phase==='imported')return'Videoquelle importiert';
 if(phase==='stopped')return'Wiedergabe gestoppt';
 return'Videostudio wartet auf deinen Auftrag';
}
function renderPanel(panel,studio){
 var s=states[studio];if(!s||!panel)return;
 panel.setAttribute('data-hldp-phase',s.phase);
 if(s.taskId)panel.setAttribute('data-hldp-task-id',s.taskId);else panel.removeAttribute('data-hldp-task-id');
 if(s.providerId)panel.setAttribute('data-hldp-provider-id',s.providerId);else panel.removeAttribute('data-hldp-provider-id');
 if(s.taskType)panel.setAttribute('data-hldp-task-type',s.taskType);else panel.removeAttribute('data-hldp-task-type');
 if(s.progress==null)panel.removeAttribute('data-hldp-progress');else panel.setAttribute('data-hldp-progress',String(s.progress));
 var status=panel.querySelector('[data-hldp-status]'),detail=panel.querySelector('[data-hldp-detail]'),phase=panel.querySelector('[data-hldp-phase-label]');
 if(status)status.textContent=statusText(studio,s.phase,s);
 if(detail)detail.textContent=s.detail||(studio==='music'?'Sequencer, Arrangement und lokale Web-Audio-Engine melden ihren tatsächlichen Arbeitszustand.':'Import, Vorschau und WebM-Export melden ihren tatsächlichen Arbeitszustand.');
 if(phase)phase.textContent=labels[s.phase]||'Bereit';
 panel.setAttribute('data-hldp-identity-state',identityActivity);
 var identityLabel=panel.querySelector('[data-hldp-identity-state-label]');if(identityLabel)identityLabel.textContent=identityStateLabel();
 panel.querySelectorAll('[data-hldp-persona]').forEach(function(button){button.setAttribute('aria-pressed',String(button.getAttribute('data-hldp-persona')===selectedPersona));});
 roles[studio].forEach(function(m){
  var card=panel.querySelector('[data-hldp-role-card="'+m.id+'"]');if(!card)return;
  card.classList.toggle('is-active',m.active.indexOf(s.phase)>=0);
  var target=card.querySelector('[data-hldp-role-status]');if(target)target.textContent=m.messages&&m.messages[s.phase]||m.fallback;
 });
 var updated=panel.querySelector('[data-hldp-updated]');if(updated)updated.textContent=new Date(s.updatedAt).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
}
function renderAll(studio){Array.prototype.forEach.call(document.querySelectorAll('[data-live-production-world="'+studio+'"]'),function(p){renderPanel(p,studio);});}
function publish(studio,phase,options){
 if(!states[studio]||!Object.prototype.hasOwnProperty.call(labels,phase))return false;
 options=options||{};
 var progress=typeof options.progress==='number'&&isFinite(options.progress)&&options.progress>=0&&options.progress<=100?Math.round(options.progress*10)/10:null;
 function cleanId(value,max){var text=String(value==null?'':value).trim().replace(/[^A-Za-z0-9._:-]/g,'-').slice(0,max);return text||null;}
 states[studio]={studio:studio,phase:phase,taskId:cleanId(options.taskId,120),providerId:cleanId(options.providerId,100),taskType:cleanId(options.taskType,80),progress:progress,detail:String(options.detail||'').slice(0,180),updatedAt:Date.now()};
 renderAll(studio);var data=snapshot(studio);
 var all={music:snapshot('music'),video:snapshot('video')};
 subscribers.slice().forEach(function(fn){try{fn(all,data);}catch(e){console.error('HalDo Live Production subscriber:',e);}});
 try{if(typeof window.CustomEvent==='function')document.dispatchEvent(new CustomEvent('haldo:live-production:update',{detail:data}));}catch(e){}
 return true;
}
function subscribe(fn){if(typeof fn!=='function')return function(){};subscribers.push(fn);try{fn({music:snapshot('music'),video:snapshot('video')},null);}catch(e){}return function(){var i=subscribers.indexOf(fn);if(i>=0)subscribers.splice(i,1);};}
function styles(){
 if(document.getElementById('haldo-live-production-world-style'))return;
 var s=document.createElement('style');s.id='haldo-live-production-world-style';
 s.textContent='.hldp-world{display:block;min-width:0;margin:0 0 10px;padding:12px;border:1px solid rgba(226,190,115,.28);border-radius:14px;background:linear-gradient(135deg,rgba(18,30,48,.96),rgba(8,19,34,.97));color:#eff7ff;box-shadow:0 8px 26px rgba(0,0,0,.18),inset 0 1px rgba(255,255,255,.035);font:12px/1.45 system-ui,sans-serif}.hldp-world *{box-sizing:border-box}.hldp-world-head{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0}.hldp-world-brand{display:flex;align-items:center;gap:10px;min-width:0}.hldp-world-logo{width:38px;height:38px;flex:0 0 38px;object-fit:contain;border-radius:50%;border:1px solid rgba(240,201,120,.5);background:rgba(240,201,120,.08);padding:3px}.hldp-world-heading{min-width:0}.hldp-world-heading strong{display:block;color:#f4d28d;font-size:12px;letter-spacing:.08em}.hldp-world-heading span{display:block;margin-top:2px;color:#a8bed2;font-size:10px}.hldp-world-toggle{flex:0 0 auto;padding:7px 9px;border:1px solid rgba(160,194,220,.25);border-radius:8px;background:rgba(255,255,255,.05);color:#eaf5ff;font:inherit;cursor:pointer}.hldp-world-toggle:focus-visible{outline:2px solid #75dff2;outline-offset:2px}.hldp-world-status{display:flex;align-items:flex-start;gap:8px;margin-top:10px;padding:9px 10px;border:1px solid rgba(92,197,220,.22);border-radius:9px;background:rgba(12,82,103,.18)}.hldp-world-status strong{display:block;color:#dffaff;font-size:11px}.hldp-world-detail{display:block;margin-top:2px;color:#afc7d9;font-size:10px;overflow-wrap:anywhere}.hldp-world-phase{flex:0 0 auto;max-width:95px;padding:4px 7px;border-radius:14px;background:rgba(226,190,115,.12);color:#f4d28d;font-size:9px;text-align:center}.hldp-world-crew{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:7px;margin-top:9px}.hldp-world-member{display:flex;align-items:flex-start;gap:8px;min-width:0;padding:9px;border:1px solid rgba(151,187,214,.14);border-radius:10px;background:rgba(255,255,255,.025)}.hldp-world-member.is-active{border-color:rgba(86,222,204,.5);background:rgba(32,145,139,.10)}.hldp-world-avatar{display:grid;place-items:center;flex:0 0 32px;width:32px;height:32px;border:1px solid rgba(174,209,230,.2);border-radius:50%;background:rgba(129,173,208,.09);font-size:17px}.hldp-world-avatar-photo{display:block;object-fit:cover;object-position:50% 24%;padding:0}.hldp-world-member.is-active .hldp-world-avatar{border-color:rgba(86,222,204,.75);box-shadow:0 0 13px rgba(86,222,204,.2);animation:hldp-world-pulse 1.8s ease-in-out infinite}.hldp-world-copy{min-width:0}.hldp-world-copy strong{display:block;color:#f0f7fc;font-size:10px}.hldp-world-copy em{display:block;margin-top:1px;color:#8daac0;font-size:9px;font-style:normal}.hldp-world-copy span{display:block;margin-top:4px;color:#b9cddd;font-size:10px;line-height:1.35;overflow-wrap:anywhere}.hldp-world-note{margin:9px 1px 0;color:#8ea9bc;font-size:9px;line-height:1.4}.hldp-world-body[hidden]{display:none!important}@keyframes hldp-world-pulse{0%,100%{transform:scale(1);opacity:.86}50%{transform:scale(1.045);opacity:1}}@media(max-width:620px){.hldp-world{padding:9px}.hldp-world-head{align-items:flex-start}.hldp-world-crew{grid-template-columns:repeat(2,minmax(0,1fr))}.hldp-world-member{padding:7px;gap:6px}.hldp-world-avatar{width:28px;height:28px;flex-basis:28px;font-size:15px}.hldp-world-heading strong{font-size:10px}.hldp-world-phase{max-width:78px}}@media(max-width:380px){.hldp-world-crew{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.hldp-world-member.is-active .hldp-world-avatar{animation:none}}';
 (document.head||document.documentElement).appendChild(s);
}
function personaStyles(){
 if(document.getElementById('haldo-live-production-avatar-style'))return;
 var s=document.createElement('style');s.id='haldo-live-production-avatar-style';
 s.textContent='.hldp-world-personas{margin-top:8px;min-width:0}.hldp-world-personas-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 1px 5px;color:#dcecff;font-size:9px}.hldp-world-personas-head span{color:#92cbd5;font-size:9px}.hldp-world-personas-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}.hldp-world-persona{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:3px;min-width:0;min-height:50px;padding:4px 2px;border:1px solid rgba(151,187,214,.18);border-radius:9px;background:rgba(255,255,255,.025);color:#eaf5ff;cursor:pointer;font:650 9px/1.1 system-ui,sans-serif;transition:border-color .18s,background .18s,transform .18s}.hldp-world-persona img{display:block;width:28px;height:28px;max-width:100%;border:1px solid rgba(240,205,136,.52);border-radius:50%;object-fit:cover;object-position:50% 24%;box-shadow:0 0 10px rgba(237,194,116,.15);animation:hldp-persona-breathe 4.2s ease-in-out infinite}.hldp-world-persona span{overflow:hidden;max-width:100%;text-overflow:ellipsis;white-space:nowrap}.hldp-world-persona[aria-pressed=true]{border-color:rgba(245,207,130,.72);background:rgba(176,126,56,.15);box-shadow:inset 0 0 0 1px rgba(245,207,130,.12)}.hldp-world-persona:focus-visible{outline:2px solid #83e7f2;outline-offset:2px}.hldp-world-persona[data-hldp-persona=ki] img{filter:saturate(1.12) contrast(1.04)}.hldp-world-persona[data-hldp-persona=jarvis] img{filter:sepia(.18) saturate(1.2) hue-rotate(7deg)}.hldp-world-persona[data-hldp-persona=cyborg] img{filter:saturate(.72) contrast(1.16) hue-rotate(155deg)}.hldp-world-persona[data-hldp-persona=robot] img{filter:grayscale(.45) contrast(1.15)}.hldp-world-persona[data-hldp-persona=hologram] img{filter:sepia(.15) hue-rotate(155deg) saturate(1.55)}.hldp-world[data-hldp-identity-state=listening] .hldp-world-persona[aria-pressed=true] img{box-shadow:0 0 0 3px rgba(75,220,220,.25),0 0 18px rgba(75,220,220,.58)}.hldp-world[data-hldp-identity-state=thinking] .hldp-world-persona[aria-pressed=true] img{animation:hldp-persona-thinking 1.2s ease-in-out infinite}.hldp-world[data-hldp-identity-state=speaking] .hldp-world-persona[aria-pressed=true] img{animation:hldp-persona-speaking .2s ease-in-out infinite alternate;box-shadow:0 0 0 3px rgba(245,207,130,.2),0 0 20px rgba(245,207,130,.6)}.hldp-world[data-hldp-identity-state=error] .hldp-world-persona[aria-pressed=true] img{box-shadow:0 0 0 3px rgba(255,106,106,.2),0 0 16px rgba(255,106,106,.45)}@keyframes hldp-persona-breathe{0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-1px) scale(1.035)}}@keyframes hldp-persona-thinking{0%,100%{transform:scale(1);opacity:.86}50%{transform:scale(1.08);opacity:1}}@keyframes hldp-persona-speaking{from{transform:scale(1)}to{transform:scale(1.09)}}@media(max-width:620px){.hldp-world-personas-grid{gap:3px}.hldp-world-persona{min-height:46px;font-size:8px}.hldp-world-persona img{width:25px;height:25px}}@media(prefers-reduced-motion:reduce){.hldp-world-persona img,.hldp-world[data-hldp-identity-state=thinking] .hldp-world-persona[aria-pressed=true] img,.hldp-world[data-hldp-identity-state=speaking] .hldp-world-persona[aria-pressed=true] img{animation:none!important;transition:none!important}}';
 (document.head||document.documentElement).appendChild(s);
}
function makePanel(studio){
 var panel=document.createElement('section');panel.className='hldp-world';panel.setAttribute('data-live-production-world',studio);panel.setAttribute('aria-label','HalDo Live Production World');
 var appPhotoId=studio==='music'?'music-studio':'video-studio';
 var crew=roles[studio].map(function(m){
  var hasPersonalPhoto=m.id==='performer'||(studio==='video'&&m.id==='cyborg');
  var avatar=hasPersonalPhoto
   ? '<img class="hldp-world-avatar hldp-world-avatar-photo" data-avatar-photo data-avatar-app="'+appPhotoId+'" src="./logo.png" alt="HalDo persönliche Studio-Identität" loading="lazy" decoding="async">'
   : '<span class="hldp-world-avatar" aria-hidden="true">'+m.icon+'</span>';
  return '<article class="hldp-world-member" data-hldp-role-card="'+m.id+'">'+avatar+'<div class="hldp-world-copy"><strong>'+m.title+'</strong><em>'+m.role+'</em><span data-hldp-role-status>'+m.fallback+'</span></div></article>';
 }).join('');
 panel.innerHTML='<div class="hldp-world-head"><div class="hldp-world-brand"><img class="hldp-world-logo" src="./logo.png" alt="Originales HalDo-Logo" loading="lazy"><div class="hldp-world-heading"><strong>HALDO LIVE PRODUCTION WORLD</strong><span>'+(studio==='music'?'Musikproduktion · Live Stage':'Filmproduktion · Live Stage')+'</span></div></div><span class="hldp-world-phase" data-hldp-phase-label>Bereit</span><button type="button" class="hldp-world-toggle" data-hldp-toggle aria-expanded="true">Bühne ausblenden</button></div><div class="hldp-world-body" data-hldp-body><div class="hldp-world-status"><div><strong data-hldp-status aria-live="polite">Studio wartet auf deinen Auftrag</strong><span class="hldp-world-detail" data-hldp-detail></span><span class="hldp-world-detail">Letzte Aktualisierung: <time data-hldp-updated></time></span></div></div>'+personaMarkup()+'<div class="hldp-world-crew">'+crew+'</div><p class="hldp-world-note">Die Rollenanzeige folgt echten Studioereignissen. Fotorealistische 3D-Rigs, virtuelle Schauspieler und ein KI-Gesangsprovider sind noch nicht verbunden. Das Original-Logo bleibt unverändert.</p></div>';
 var toggle=panel.querySelector('[data-hldp-toggle]'),body=panel.querySelector('[data-hldp-body]');
 toggle.addEventListener('click',function(){var expanded=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!expanded));body.hidden=expanded;toggle.textContent=expanded?'Bühne einblenden':'Bühne ausblenden';});
 panel.addEventListener('click',function(event){
  var button=event.target.closest('[data-hldp-persona]');if(!button||!panel.contains(button))return;
  var persona=button.getAttribute('data-hldp-persona');if(!PERSONAS.some(function(item){return item.id===persona;}))return;
  if(!H.LivingAvatar||typeof H.LivingAvatar.open!=='function'){
   var state=panel.querySelector('[data-hldp-identity-state-label]');if(state)state.textContent='Living Avatar nicht verfügbar';
   return;
  }
  try{
   var opened=H.LivingAvatar.open(persona);
   if(opened===false){var failed=panel.querySelector('[data-hldp-identity-state-label]');if(failed)failed.textContent='Avatar konnte nicht geöffnet werden';return;}
   selectedPersona=persona;renderIdentityPresence();
  }catch(error){console.error('HalDo Studio Avatar konnte nicht geöffnet werden:',error);var failed=panel.querySelector('[data-hldp-identity-state-label]');if(failed)failed.textContent='Avatar-Fehler';}
 });
 var logo=panel.querySelector('.hldp-world-logo');logo.addEventListener('error',function(){logo.hidden=true;});
 renderPanel(panel,studio);return panel;
}
function enhance(root,studio){
 if(!root||root.getAttribute('data-hldp-enhanced')==='true')return;
 styles();personaStyles();var panel=makePanel(studio);
 if(studio==='music'){
  var main=root.querySelector('.hdms-main'),head=root.querySelector('.hdms-main-head'),editor=root.querySelector('#hdms-panel');
  if(!main||!head||!editor)return;main.insertBefore(panel,editor);
 }else{
  var hero=root.querySelector('.hdvs-hero');if(!hero||!hero.parentNode)return;hero.parentNode.insertBefore(panel,hero.nextSibling);
 }
 if(H.PersonalPhotoLibrary&&typeof H.PersonalPhotoLibrary.sync==='function'){
   try{H.PersonalPhotoLibrary.sync(panel,studio==='music'?'music-studio':'video-studio');}
   catch(error){console.warn('HalDo Live Production: Studio-Porträt konnte nicht synchronisiert werden.',error);}
  }
  root.setAttribute('data-hldp-enhanced','true');
}
function enhanceRoot(root){
 if(root.matches&&root.matches('.hdms-root'))enhance(root,'music');
 else if(root.matches&&root.matches('.hdvs-root'))enhance(root,'video');
}
function scan(node){
 if(!node||node.nodeType!==1)return;
 enhanceRoot(node);
 if(node.querySelectorAll){
  Array.prototype.forEach.call(node.querySelectorAll('.hdms-root, .hdvs-root'),enhanceRoot);
 }
}
function scanAdded(records){
 var candidates=[];
 records.forEach(function(record){
  Array.prototype.forEach.call(record.addedNodes,function(node){
   if(!node||node.nodeType!==1)return;
   // Keep only the outermost inserted subtrees in this mutation batch. A
   // window manager often inserts a full app tree and then hydrates children;
   // rescanning every nested node makes discovery unnecessarily quadratic.
   if(candidates.some(function(parent){return parent===node||parent.contains(node);}))return;
   candidates=candidates.filter(function(child){return !node.contains(child);});
   candidates.push(node);
  });
 });
 candidates.forEach(scan);
}
document.addEventListener('haldo:identity:activity',function(event){
 var activity=String(event&&event.detail&&event.detail.activity||'').toLowerCase();
 identityActivity=['idle','listening','thinking','speaking','performing','error'].indexOf(activity)>=0?activity:'idle';
 renderIdentityPresence();
});
H.LiveProductionWorld={__version:'1.2.0',publish:publish,createTask:function(studio,taskType,provider){if(!states[studio])return null;provider=provider||{};var random=window.crypto&&typeof window.crypto.randomUUID==='function'?window.crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10);var providerId=provider.providerId||provider.id||provider.kind||provider.provider||('connected-'+studio+'-provider');return{taskId:studio+'-'+random,providerId:String(providerId).replace(/[^A-Za-z0-9._:-]/g,'-').slice(0,100),taskType:String(taskType||'production-task').replace(/[^A-Za-z0-9._:-]/g,'-').slice(0,80),progress:null};},getState:snapshot,getAllStates:function(){return{music:snapshot('music'),video:snapshot('video')};},subscribe:subscribe,getIdentityPresence:function(){return{persona:selectedPersona,state:identityActivity};}};
scan(document.documentElement);
renderIdentityPresence();
if(typeof MutationObserver==='function'&&document.documentElement){
 var observer=new MutationObserver(scanAdded);
 observer.observe(document.documentElement,{childList:true,subtree:true});
}
console.info('HalDo Live Production World: shared status-driven studio stage registered.');
})(window,document);
