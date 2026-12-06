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
  var galleryWallpapers=[];
  var galleryObjectUrls=new Map();
  var galleryRefreshPromise=null;
  var galleryRefreshError=null;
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
  function allWallpapers(){
    return WALLPAPERS.concat(galleryWallpapers);
  }
  function getWallpaper(id){
    return allWallpapers().find(function(item){return item.id===id;})||null;
  }
  function findWallpaper(id){
    return getWallpaper(id)||WALLPAPERS[0];
  }
  function escapeHtml(value){
    return String(value==null?'':value).replace(/[&<>"']/g,function(char){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char];
    });
  }
  function refreshGalleryWallpapers(){
    if(!H.Gallery||typeof H.Gallery.list!=='function')return Promise.resolve([]);
    if(galleryRefreshPromise)return galleryRefreshPromise;
    galleryRefreshPromise=H.Gallery.list().then(function(records){
      var next=[];
      var activeIds=new Set();
      var allowedTypes=['image/jpeg','image/png','image/webp','image/gif','image/avif'];
      (Array.isArray(records)?records:[]).forEach(function(record){
        if(!record||typeof record.id!=='string'||!record.blob||
           allowedTypes.indexOf(String(record.type||''))===-1)return;
        var id='gallery:'+record.id;
        var objectUrl=galleryObjectUrls.get(id);
        if(!objectUrl){
          try{objectUrl=URL.createObjectURL(record.blob);}
          catch(error){console.warn('[HalDo Live Wallpaper] Could not create a local image URL.',error);return;}
          galleryObjectUrls.set(id,objectUrl);
        }
        activeIds.add(id);
        next.push({
          id:id,
          name:String(record.name||'Eigenes Bild').slice(0,120),
          description:'Eigenes Bild · HalDo Foto-Galerie Pro',
          src:objectUrl,
          source:'gallery'
        });
      });
      galleryObjectUrls.forEach(function(url,id){
        if(!activeIds.has(id)){
          try{URL.revokeObjectURL(url);}catch(_){}
          galleryObjectUrls.delete(id);
        }
      });
      galleryWallpapers=next;
      if(selected.indexOf('gallery:')===0&&!getWallpaper(selected)){
        selected='original';
        storageSet(WALLPAPER_KEY,selected);
      }
      galleryRefreshError=null;
      apply();
      renderCards();
      renderSelection();
      return galleryWallpapers.slice();
    }).catch(function(error){
      galleryRefreshError=error;
      console.warn('[HalDo Live Wallpaper] Local gallery images could not be loaded.',error);
      renderCards();
      return [];
    }).finally(function(){
      galleryRefreshPromise=null;
    });
    return galleryRefreshPromise;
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
    var item=getWallpaper(id);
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
  function renderCards(){
    if(!panel)return;
    var grid=panel.querySelector('[data-hw-grid]');
    if(!grid)return;
    grid.innerHTML=allWallpapers().map(function(item){
      var preview=item.src
        ?'background-image:linear-gradient(180deg,rgba(0,0,0,.02),rgba(0,0,0,.28)),url("' + item.src + '")'
        :'background-image:radial-gradient(circle at 50% 45%,#ffb84d 0 5%,transparent 21%),radial-gradient(circle at 68% 48%,#377edb 0 8%,transparent 28%),radial-gradient(circle at 30% 20%,#7553c7 0 1px,transparent 2px),linear-gradient(135deg,#020817,#10254c 60%,#030611)';
      return '<button type="button" class="hlw-card" data-hw-select="'+escapeHtml(item.id)+'" aria-pressed="false">'
        +'<span class="hlw-preview" style="'+preview+'"><span class="hlw-selected" aria-hidden="true"></span></span>'
        +'<span class="hlw-card-copy"><strong>'+escapeHtml(item.name)+'</strong><small>'+escapeHtml(item.description)+'</small></span>'
        +'</button>';
    }).join('');
    var galleryStatus=panel.querySelector('[data-hw-gallery-status]');
    if(galleryStatus){
      galleryStatus.textContent=galleryRefreshError
        ?'Die lokale Galerie ist momentan nicht lesbar. Öffne HalDo Foto-Galerie Pro und prüfe den Speicherzugriff.'
        :(galleryWallpapers.length
          ?galleryWallpapers.length+' eigene Bilder sind als Hintergrund verfügbar.'
          :'Chat-Bild herunterladen → hier über Foto-Galerie importieren → danach hier auswählen. Bilder bleiben auf diesem Gerät.');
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
    panel.innerHTML='<div class="hlw-dialog">'
      +'<header class="hlw-head"><div><div class="hlw-eyebrow">HALDO · LIVE COSMOS</div><h2 id="hlw-title">Kosmischen Hintergrund wählen</h2><p>Bildwelten mit dem animierten HalDo-3D-Sonnensystem kombinieren</p></div>'
      +'<button type="button" class="hlw-close" data-hw-close aria-label="Hintergrundauswahl schließen">×</button></header>'
      +'<style>.hlw-gallery-actions{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}.hlw-gallery-open{min-height:39px;padding:8px 13px;border-radius:10px;border:1px solid rgba(125,220,255,.3);background:rgba(0,180,230,.12);color:#eaf8ff;font-size:11px;font-weight:800;cursor:pointer}.hlw-gallery-actions small{flex:1;min-width:180px;font-size:9px;line-height:1.45;opacity:.68}</style>'
      +'<div class="hlw-grid" data-hw-grid></div>'
      +'<div class="hlw-gallery-actions"><button type="button" class="hlw-gallery-open" data-hw-gallery-open>🖼️ Eigene Bilder importieren / verwalten</button><small data-hw-gallery-status></small></div>'
      +'<footer class="hlw-footer"><div><strong data-hw-current></strong><small data-hw-motion-note></small></div>'
      +'<button type="button" class="hlw-motion" data-hw-motion aria-pressed="true">Bewegung: AN</button>'
      +'<button type="button" class="hlw-done" data-hw-close>Fertig</button></footer>'
      +'<p class="hlw-accessibility">Eigene Chat-Bilder: erst im Chat speichern, dann in HalDo Foto-Galerie Pro importieren. Sie erscheinen anschließend hier. Eigene Bilder bleiben lokal auf diesem Gerät. Die App-Bedienelemente liegen weiterhin über dem Hintergrund.</p>'
      +'</div>';
    document.body.appendChild(panel);
    renderCards();
    panel.addEventListener('click',function(event){
      if(event.target===panel||event.target.closest('[data-hw-close]')){close();return;}
      if(event.target.closest('[data-hw-gallery-open]')){
        close();
        if(H.Gallery&&typeof H.Gallery.open==='function')H.Gallery.open();
        else notify('HalDo Foto-Galerie Pro ist noch nicht verfügbar.');
        return;
      }
      var choice=event.target.closest('[data-hw-select]');
      if(choice){setWallpaper(choice.getAttribute('data-hw-select'));return;}
      if(event.target.closest('[data-hw-motion]'))setMotion(!motionEnabled);
    });
    renderSelection();
    renderMotion();
    refreshGalleryWallpapers();
    trigger.setAttribute('aria-expanded','true');
    var first=panel.querySelector('[data-hw-select="'+selected+'"]')||panel.querySelector('[data-hw-select]');
    if(first)first.focus();
  }

  selected=storageGet(WALLPAPER_KEY)||'original';
  motionEnabled=storageGet(MOTION_KEY)!=='0';
  apply();
  refreshGalleryWallpapers().then(function(){
    if(!getWallpaper(selected)){
      selected='original';
      storageSet(WALLPAPER_KEY,selected);
    }
    apply();
  });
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

  window.addEventListener('pagehide',function(){
    galleryObjectUrls.forEach(function(url){try{URL.revokeObjectURL(url);}catch(_){}});
    galleryObjectUrls.clear();
  });
  H.LiveWallpaper={
    list:function(){return allWallpapers().map(function(item){return {id:item.id,name:item.name,description:item.description,src:item.src,source:item.source||'built-in'};});},
    get:function(){return selected;},
    set:setWallpaper,
    open:open,
    close:close,
    refresh:refreshGalleryWallpapers,
    isMotionEnabled:function(){syncMotionClasses();return motionEnabled&&!isReducedMotion();},
    setMotion:setMotion
  };
  console.info('[HalDo Live Wallpaper] '+WALLPAPERS.length+' built-in cosmic backgrounds plus local Gallery images are available.');
})();