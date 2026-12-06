/* HalDo Live Wallpaper — shared, selectable cosmic backgrounds.
   The 3D solar-system canvas remains a separate transparent layer above the artwork. */
(function(){
  'use strict';

  var H=window.HalDo=window.HalDo||{};
  var WALLPAPER_KEY='haldo.wallpaper.id.v1';
  var MOTION_KEY='haldo.wallpaper.motion.v1';
  var WALLPAPERS=[
    {id:'original',name:'3D-Kosmos',description:'Das originale HalDo-Sonnensystem mit Sternen und umlaufenden Planeten',src:null,preview:'original'},
    {id:'milky-way-ringworld',name:'Milchstraße & Ringplanet',description:'Spiralgalaxie, Sternenmeer und ein leuchtender Ringplanet',src:'./assets/images/cosmic-wallpapers/milky-way-ringworld.svg'},
    {id:'earth-galaxy-horizon',name:'Erde & Galaxienhorizont',description:'Planetenkante, ferne Galaxie und violette Nebel',src:'./assets/images/cosmic-wallpapers/earth-galaxy-horizon.svg'},
    {id:'golden-nebula-world',name:'Goldene Nebelwelt',description:'Goldene Sonnenwolken, Planet und tiefblauer Weltraum',src:'./assets/images/cosmic-wallpapers/golden-nebula-world.svg'},
    {id:'blue-galaxy-earthrise',name:'Blaue Galaxie & Erde',description:'Leuchtende Galaxie über einem blauen Planetenhorizont',src:'./assets/images/cosmic-wallpapers/blue-galaxy-earthrise.svg'}
  ];
  var layer=document.getElementById('haldo-live-wallpaper');
  var canvas=document.getElementById('cosmosBg');
  var trigger=document.getElementById('btn-wallpaper');
  var selected='original';
  var motionEnabled=true;
  var panel=null;
  var lastFocus=null;
  var media=window.matchMedia?window.matchMedia('(prefers-reduced-motion: reduce)'):null;

  if(!layer||!canvas||!trigger){
    console.warn('[HalDo Live Wallpaper] Required background layer, canvas or picker button is missing.');
    return;
  }

  function storageGet(key){
    try{return window.localStorage.getItem(key);}catch(_){return null;}
  }
  function storageSet(key,value){
    try{window.localStorage.setItem(key,value);return true;}catch(_){return false;}
  }
  function storageRemove(key){
    try{window.localStorage.removeItem(key);}catch(_){}
  }
  function isReducedMotion(){
    return !!(media&&media.matches);
  }
  function findWallpaper(id){
    return WALLPAPERS.find(function(item){return item.id===id;})||WALLPAPERS[0];
  }
  function notify(message){
    try{
      if(H.Toast&&typeof H.Toast.show==='function')H.Toast.show(message,2200,'success');
    }catch(_){}
  }
  function syncMotionClasses(){
    var reduced=isReducedMotion();
    document.documentElement.classList.toggle('haldo-wallpaper-static',!motionEnabled||reduced);
    document.documentElement.classList.toggle('haldo-wallpaper-reduced-motion',reduced);
    return reduced;
  }
  function apply(){
    var item=findWallpaper(selected);
    if(item.src){
      layer.style.setProperty('--haldo-wallpaper-image','url("'+item.src+'")');
    }else{
      layer.style.setProperty('--haldo-wallpaper-image','none');
    }
    layer.setAttribute('data-wallpaper',item.id);
    layer.setAttribute('aria-label',item.name);
    syncMotionClasses();
    trigger.setAttribute('aria-expanded',panel?'true':'false');
    trigger.title='Kosmischen Hintergrund auswählen · aktuell: '+item.name;
  }
  function setWallpaper(id,options){
    options=options||{};
    var item=WALLPAPERS.find(function(entry){return entry.id===id;});
    if(!item)return false;
    selected=item.id;
    if(options.persist!==false)storageSet(WALLPAPER_KEY,selected);
    apply();
    renderSelection();
    if(options.announce!==false)notify('Hintergrund: '+item.name);
    try{
      window.dispatchEvent(new CustomEvent('haldo:wallpaperchange',{detail:{id:item.id,name:item.name,src:item.src}}));
    }catch(_){}
    return true;
  }
  function setMotion(enabled,options){
    options=options||{};
    motionEnabled=!!enabled;
    if(options.persist!==false)storageSet(MOTION_KEY,motionEnabled?'1':'0');
    apply();
    renderMotion();
    return motionEnabled;
  }
  function renderSelection(){
    if(!panel)return;
    panel.querySelectorAll('[data-hw-select]').forEach(function(button){
      var active=button.getAttribute('data-hw-select')===selected;
      button.classList.toggle('active',active);
      button.setAttribute('aria-pressed',active?'true':'false');
      var mark=button.querySelector('.hlw-selected');
      if(mark)mark.textContent=active?'✓':'';
    });
    var current=findWallpaper(selected);
    var status=panel.querySelector('[data-hw-current]');
    if(status)status.textContent='Aktiv: '+current.name;
  }
  function renderMotion(){
    if(!panel)return;
    var button=panel.querySelector('[data-hw-motion]');
    var note=panel.querySelector('[data-hw-motion-note]');
    if(button){
      var systemReduced=isReducedMotion();
      button.setAttribute('aria-pressed',motionEnabled&&!systemReduced?'true':'false');
      button.textContent=systemReduced?'Bewegung: SYSTEM AUS':(motionEnabled?'Bewegung: AN':'Bewegung: AUS');
      button.disabled=isReducedMotion();
    }
    if(note){
      note.textContent=isReducedMotion()
        ?'Die Systemeinstellung „Bewegung reduzieren“ ist aktiv. Bewegte Effekte bleiben deshalb ausgeschaltet.'
        :'Schaltet das animierte 3D-Sonnensystem und die sanfte Hintergrundbewegung gemeinsam ein oder aus.';
    }
  }
  function close(){
    if(!panel)return;
    panel.remove();
    panel=null;
    trigger.setAttribute('aria-expanded','false');
    if(lastFocus&&typeof lastFocus.focus==='function')lastFocus.focus();
    lastFocus=null;
  }
  function open(){
    if(panel){close();return;}
    lastFocus=document.activeElement;
    panel=document.createElement('div');
    panel.id='haldoWallpaperPanel';
    panel.className='hlw-overlay';
    panel.setAttribute('role','dialog');
    panel.setAttribute('aria-modal','true');
    panel.setAttribute('aria-labelledby','hlw-title');
    var cards=WALLPAPERS.map(function(item){
      var preview=item.src
        ?'background-image:linear-gradient(180deg,rgba(0,0,0,.02),rgba(0,0,0,.28)),url("'+item.src+'")'
        :'background-image:radial-gradient(circle at 50% 45%,#ffb84d 0 5%,transparent 21%),radial-gradient(circle at 68% 48%,#377edb 0 8%,transparent 28%),radial-gradient(circle at 30% 20%,#7553c7 0 1px,transparent 2px),linear-gradient(135deg,#020817,#10254c 60%,#030611)';
      return '<button type="button" class="hlw-card" data-hw-select="'+item.id+'" aria-pressed="false">'
        +'<span class="hlw-preview" style="'+preview+'"><span class="hlw-selected" aria-hidden="true"></span></span>'
        +'<span class="hlw-card-copy"><strong>'+item.name+'</strong><small>'+item.description+'</small></span>'
        +'</button>';
    }).join('');
    panel.innerHTML='<div class="hlw-dialog">'
      +'<header class="hlw-head"><div><div class="hlw-eyebrow">HALDO · LIVE COSMOS</div><h2 id="hlw-title">Kosmischen Hintergrund wählen</h2><p>Bildwelten mit dem animierten HalDo-3D-Sonnensystem kombinieren</p></div>'
      +'<button type="button" class="hlw-close" data-hw-close aria-label="Hintergrundauswahl schließen">×</button></header>'
      +'<div class="hlw-grid">'+cards+'</div>'
      +'<footer class="hlw-footer"><div><strong data-hw-current></strong><small data-hw-motion-note></small></div>'
      +'<button type="button" class="hlw-motion" data-hw-motion aria-pressed="true">Bewegung: AN</button>'
      +'<button type="button" class="hlw-done" data-hw-close>Fertig</button></footer>'
      +'<p class="hlw-accessibility">Die Motive sind Hintergrundbilder ohne Text. App-Fenster und Bedienelemente bleiben darüber. Die Auswahl wird auf diesem Gerät gespeichert.</p>'
      +'</div>';
    document.body.appendChild(panel);
    panel.addEventListener('click',function(event){
      if(event.target===panel||event.target.closest('[data-hw-close]')){close();return;}
      var choice=event.target.closest('[data-hw-select]');
      if(choice){setWallpaper(choice.getAttribute('data-hw-select'));return;}
      if(event.target.closest('[data-hw-motion]'))setMotion(!motionEnabled);
    });
    renderSelection();
    renderMotion();
    trigger.setAttribute('aria-expanded','true');
    var first=panel.querySelector('[data-hw-select="'+selected+'"]')||panel.querySelector('[data-hw-select]');
    if(first)first.focus();
  }

  selected=findWallpaper(storageGet(WALLPAPER_KEY)||'original').id;
  motionEnabled=storageGet(MOTION_KEY)!=='0';
  apply();
  trigger.addEventListener('click',open);
  document.addEventListener('keydown',function(event){
    if(event.key==='Escape'&&panel){event.preventDefault();close();}
  });
  if(media){
    var onMotionPreference=function(){apply();renderMotion();};
    if(typeof media.addEventListener==='function')media.addEventListener('change',onMotionPreference);
    else if(typeof media.addListener==='function')media.addListener(onMotionPreference);
  }
  window.addEventListener('storage',function(event){
    if(event.key===WALLPAPER_KEY&&event.newValue)setWallpaper(event.newValue,{persist:false,announce:false});
    if(event.key===MOTION_KEY)setMotion(event.newValue!=='0',{persist:false});
  });

  H.LiveWallpaper={
    list:function(){return WALLPAPERS.map(function(item){return {id:item.id,name:item.name,description:item.description,src:item.src};});},
    get:function(){return selected;},
    set:setWallpaper,
    open:open,
    close:close,
    isMotionEnabled:function(){syncMotionClasses();return motionEnabled&&!isReducedMotion();},
    setMotion:setMotion
  };
  console.info('[HalDo Live Wallpaper] '+WALLPAPERS.length+' selectable cosmic backgrounds registered.');
})();