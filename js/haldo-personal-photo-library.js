/* HalDo Personal Photo Library
 * Shared, local-only photo selection for Welcome, Living Avatar and app companions.
 * Source photos are user-authorized references; these are optimized display derivatives.
 * The original logo.png remains unchanged as a fallback.
 */
(function(window, document){
  'use strict';
  var H=window.HalDo=window.HalDo||{};
  if(H.PersonalPhotoLibrary)return;

  var STORAGE_KEY='haldo_personal_photo_v1';
  var APP_OVERRIDE_STORAGE_KEY='haldo_personal_photo_app_overrides_v1';
  var appPhotoOverrides=null;
  var FALLBACK=Object.freeze({
    id:'logo',
    label:'HalDo Logo-Porträt',
    alt:'HalDo Logo mit Originalporträt',
    src:'logo.png'
  });
  var PHOTOS=[
    {id:'portrait',label:'Originalporträt',alt:'HalDo – persönliches Originalporträt, frontal',src:'assets/avatars/personal/haldo-portrait.webp',source:'IMG-001'},
    {id:'side-profile',label:'Seitenprofil',alt:'HalDo – persönliches Seitenprofil',src:'assets/avatars/personal/haldo-side-profile.webp',source:'IMG-002'},
    {id:'selfie',label:'Selfie',alt:'HalDo – persönliches Selfie, frontal',src:'assets/avatars/personal/haldo-selfie.webp',source:'IMG-003'},
    {id:'three-quarter-profile',label:'Dreiviertelprofil',alt:'HalDo – persönliches Dreiviertelprofil',src:'assets/avatars/personal/haldo-three-quarter-profile.webp',source:'IMG-004'}
  ];
  var APP_PHOTO_PROFILE_IDS={
    anatomy:'portrait',avatar:'portrait',dashboard:'portrait',
    arztbuch:'selfie',health:'selfie',medical:'selfie',doctor:'selfie',
    notes:'selfie',sticky:'selfie',journal:'selfie',calendar:'selfie',
    meeting:'selfie',report:'selfie',habits:'selfie',
    chat:'three-quarter-profile','chat-pro':'three-quarter-profile',
    assistant:'three-quarter-profile',ai:'three-quarter-profile',
    'ai-memory':'three-quarter-profile','ai-voice-core':'three-quarter-profile',
    'ai-context-hub':'three-quarter-profile',jarvis:'three-quarter-profile',
    fahrschule:'three-quarter-profile',navigation:'three-quarter-profile',
    traffic:'three-quarter-profile',goals:'three-quarter-profile',
    tasks:'three-quarter-profile',ezidi:'portrait','ezidi-wissen':'portrait',
    cyborg:'side-profile','car-kitt-ai-pro':'side-profile',
    fitness:'side-profile',workout:'side-profile',music:'side-profile',
    'music-studio':'side-profile','video-studio':'side-profile',
    video:'side-profile','router-ai-pro':'side-profile',
    'security-camera-ai-pro':'side-profile','network-info':'side-profile','documents':'selfie',
    'app-registry':'portrait',
    'reminders':'selfie',
    'weather':'three-quarter-profile',
    'contacts':'selfie',
    'finance':'side-profile',
    'calculator':'side-profile',
    'recipes':'selfie',
    'shopping':'side-profile',
    'timer':'three-quarter-profile',
    'translator':'three-quarter-profile',
    'utilities':'side-profile',
    'qr':'side-profile',
    'password':'side-profile',
    'analyzer':'three-quarter-profile',
    'datecalc':'three-quarter-profile',
    'clipboard':'selfie',
    'pomodoro':'side-profile',
    'water':'selfie',
    'breathing':'selfie',
    'stats':'three-quarter-profile',
    'scientific':'side-profile',
    'unitconv':'three-quarter-profile',
    'currency':'three-quarter-profile',
    'healthcalc':'selfie',
    'emergency':'selfie',
    'worldclock':'three-quarter-profile',
    'voicememo':'three-quarter-profile',
    'camera':'side-profile',
    'filemanager':'side-profile',
    'heatmap':'selfie',
    'qr-sticker':'side-profile',
    'device-info':'side-profile',
    'loan':'side-profile',
    'science-lab':'portrait',
    'sleep':'selfie',
    'mood':'selfie',
    'bookmarks':'three-quarter-profile',
    'reading':'portrait',
    'vocab':'portrait',
    'flashcards':'portrait',
    'ptable':'portrait',
    'mathsolver':'portrait',
    'stats2':'three-quarter-profile',
    'geo-quiz':'portrait',
    'recipe-scaler':'selfie',
    'api-keys':'side-profile',
    'settings':'side-profile',
    'wlan-bt':'side-profile',
    'email':'three-quarter-profile',
    'phone':'three-quarter-profile',
    'videocall':'three-quarter-profile',
    'language-voice':'three-quarter-profile',
    'system-diagnostics':'side-profile',
    'dokumente':'selfie'
  };
  var selectedId='portrait';
  var PERSONA_PHOTO_KEY='haldo_welcome_persona_photos_v1';
  var DEFAULT_PERSONA_PHOTOS={
    ai:'portrait',
    ki:'side-profile',
    jarvis:'selfie',
    cyborg:'three-quarter-profile',
    robot:'three-quarter-profile',
    hologram:'portrait'
  };

  function readStoredId(){
    try{
      var value=window.localStorage.getItem(STORAGE_KEY);
      return PHOTOS.some(function(photo){return photo.id===value;})?value:'portrait';
    }catch(_){return selectedId;}
  }
  function getAsset(id){
    if(id==='logo')return Object.assign({},FALLBACK);
    var photo=PHOTOS.find(function(item){return item.id===id;});
    return photo?Object.assign({},photo):null;
  }
  function getSelected(){
    selectedId=readStoredId();
    return getAsset(selectedId)||getAsset('portrait');
  }
  function list(){
    return PHOTOS.map(function(photo){return Object.assign({},photo);});
  }
  function normalizeAppId(appId){
    return String(appId||'').toLowerCase().trim().replace(/^window:/,'').slice(0,96);
  }
  function readAppOverrides(){
    if(appPhotoOverrides)return appPhotoOverrides;
    appPhotoOverrides=Object.create(null);
    try{
      var saved=JSON.parse(window.localStorage.getItem(APP_OVERRIDE_STORAGE_KEY)||'{}');
      if(saved&&typeof saved==='object'&&!Array.isArray(saved)){
        Object.keys(saved).forEach(function(key){
          var normalized=normalizeAppId(key),photoId=saved[key];
          if(normalized&&PHOTOS.some(function(photo){return photo.id===photoId;})){
            appPhotoOverrides[normalized]=photoId;
          }
        });
      }
    }catch(error){
      console.warn('[HalDo Personal Photo] App-Fotoeinstellungen konnten nicht gelesen werden.',error);
    }
    return appPhotoOverrides;
  }
  function persistAppOverrides(next){
    try{
      window.localStorage.setItem(APP_OVERRIDE_STORAGE_KEY,JSON.stringify(next));
      appPhotoOverrides=next;
      return true;
    }catch(error){
      console.warn('[HalDo Personal Photo] App-Fotoeinstellung konnte nicht gespeichert werden.',error);
      return false;
    }
  }
  function inferProfileForApp(key){
    if(key.indexOf('anatom')>=0||key.indexOf('3d')>=0||key.indexOf('ezidi')>=0||key.indexOf('êzîdî')>=0)return 'portrait';
    if(/arzt|health|medical|doctor|contact|document|dokument|reminder|note|journal|calendar|meeting|report|habit|water|breathing|sleep|mood|recipe|bibliothek|reading/.test(key))return 'selfie';
    if(/chat|assistant|jarvis|(^|-)ai($|-)|voice|language|translator|timer|date|stats|email|phone|video|worldclock|browser|search|social|news|trip|packing|phrasebook|vocab|flashcards|math|science|quiz/.test(key))return 'three-quarter-profile';
    if(/cyborg|robot|music|studio|fitness|workout|router|network|security|camera|file|device|finance|calculator|shopping|qr|password|settings|wlan|backup|converter|keyboard|haushalt|inventar|mindmap|update/.test(key))return 'side-profile';
    return 'portrait';
  }
  function registerApps(apps){
    if(!Array.isArray(apps))return [];
    return apps.map(function(app){
      var key=normalizeAppId(app&&app.id);
      if(key&&!Object.prototype.hasOwnProperty.call(APP_PHOTO_PROFILE_IDS,key)){
        APP_PHOTO_PROFILE_IDS[key]=inferProfileForApp(key);
      }
      return key?{appId:key,photoId:APP_PHOTO_PROFILE_IDS[key]}:null;
    }).filter(Boolean);
  }
  function getAppProfiles(){
    return Object.assign({},APP_PHOTO_PROFILE_IDS);
  }
  function getForApp(appId){
    var key=normalizeAppId(appId);
    var overrides=readAppOverrides();
    var overrideId=key&&overrides[key];
    if(overrideId)return getAsset(overrideId)||getSelected();
    var photoId=APP_PHOTO_PROFILE_IDS[key];
    // Registry apps use their curated default. A deliberate per-app override
    // always wins; transient windows inherit the global user selection.
    return photoId?(getAsset(photoId)||getSelected()):getSelected();
  }
  function getForPersona(persona){
    var key=String(persona||'ai').toLowerCase().trim();
    var photoId=DEFAULT_PERSONA_PHOTOS[key]||'portrait';
    try{
      var saved=JSON.parse(window.localStorage.getItem(PERSONA_PHOTO_KEY)||'{}');
      if(saved&&typeof saved==='object'&&!Array.isArray(saved)&&
          typeof saved[key]==='string'&&getAsset(saved[key]))photoId=saved[key];
    }catch(error){
      console.warn('[HalDo Personal Photo] Persona-Fotozuordnung konnte nicht gelesen werden.',error);
    }
    return getAsset(photoId)||getSelected();
  }
  function getAppPhotoOverrides(){
    return Object.assign({},readAppOverrides());
  }
  function selectForApp(appId,id){
    var key=normalizeAppId(appId),photo=getAsset(id);
    if(!key||!photo||photo.id==='logo')return null;
    var current=readAppOverrides(),next=Object.assign(Object.create(null),current);
    next[key]=photo.id;
    if(!persistAppOverrides(next))return null;
    sync(document);
    try{
      document.dispatchEvent(new CustomEvent('haldo:personal-photo:changed',{
        detail:{appId:key,photo:getAsset(photo.id),scope:'app'}
      }));
    }catch(_){}
    return getAsset(photo.id);
  }
  function resetForApp(appId){
    var key=normalizeAppId(appId);
    if(!key)return false;
    var current=readAppOverrides();
    if(!Object.prototype.hasOwnProperty.call(current,key))return true;
    var next=Object.assign(Object.create(null),current);
    delete next[key];
    if(!persistAppOverrides(next))return false;
    sync(document);
    try{
      document.dispatchEvent(new CustomEvent('haldo:personal-photo:changed',{
        detail:{appId:key,photo:getForApp(key),scope:'app-reset'}
      }));
    }catch(_){}
    return true;
  }
  function resolveImagePhoto(image,selected,appId){
    var imageApp=image&&image.getAttribute?image.getAttribute('data-avatar-app'):'';
    var inheritedApp=appId||imageApp||(image&&image.closest&&image.closest('[data-haldo-app-id]')?.dataset.haldoAppId)||'';
    return inheritedApp?getForApp(inheritedApp):selected;
  }
  function applyImage(image,photo){
    if(!image||!photo)return;
    image.removeAttribute('data-personal-photo-fallback');
    image.src=photo.src;
    image.dataset.personalPhotoId=photo.id;
    if(image.hasAttribute('data-personal-photo-decorative'))image.alt='';
    else image.alt=photo.alt;
  }
  function sync(root,appId){
    root=root&&root.querySelectorAll?root:document;
    var selected=getSelected();
    document.documentElement.style.setProperty('--haldo-personal-photo-image','url("'+selected.src.replace(/"/g,'')+'")');
    if(root.matches&&root.matches('img[data-personal-photo],img[data-avatar-photo]'))applyImage(root,resolveImagePhoto(root,selected,appId));
    root.querySelectorAll('img[data-personal-photo],img[data-avatar-photo]').forEach(function(image){applyImage(image,resolveImagePhoto(image,selected,appId));});
    root.querySelectorAll('[data-avatar-photo-choice],[data-personal-photo-choice]').forEach(function(button){
      var id=button.getAttribute('data-avatar-photo-choice')||button.getAttribute('data-personal-photo-choice');
      var avatarRoot=button.closest('[data-avatar-app-id]');
      var effectivePhoto=avatarRoot?getForApp(avatarRoot.getAttribute('data-avatar-app-id')):selected;
      var active=id===effectivePhoto.id;
      button.setAttribute('aria-pressed',String(active));
      button.classList.toggle('primary',active);
    });
    return selected;
  }
  function select(id){
    var photo=getAsset(id);
    if(!photo||photo.id==='logo')return null;
    selectedId=photo.id;
    try{window.localStorage.setItem(STORAGE_KEY,selectedId);}
    catch(error){console.warn('[HalDo Personal Photo] Auswahl bleibt nur für diese Sitzung aktiv:',error);}
    sync(document);
    try{
      document.dispatchEvent(new CustomEvent('haldo:personal-photo:changed',{detail:{photo:getAsset(selectedId)}}));
    }catch(_){}
    return getAsset(selectedId);
  }
  document.addEventListener('error',function(event){
    var image=event.target;
    if(!image||image.tagName!=='IMG'||(!image.hasAttribute('data-personal-photo')&&!image.hasAttribute('data-avatar-photo')))return;
    if(image.src===new URL(FALLBACK.src,document.baseURI).href||image.dataset.personalPhotoFallback==='1')return;
    image.dataset.personalPhotoFallback='1';
    image.dataset.personalPhotoId='logo';
    image.src=FALLBACK.src;
    if(!image.hasAttribute('data-personal-photo-decorative'))image.alt=FALLBACK.alt;
    console.warn('[HalDo Personal Photo] Originalfoto konnte nicht geladen werden; logo.png wird als Rückfallbild verwendet.');
  },true);
  H.PersonalPhotoLibrary=Object.freeze({
    version:'1.1.0',
    storageKey:STORAGE_KEY,
    appOverridesStorageKey:APP_OVERRIDE_STORAGE_KEY,
    fallback:Object.assign({},FALLBACK),
    list:list,
    getAsset:getAsset,
    getSelected:getSelected,
    getForApp:getForApp,
    getForPersona:getForPersona,
    registerApps:registerApps,
    getAppProfiles:getAppProfiles,
    getAppPhotoOverrides:getAppPhotoOverrides,
    appProfiles:Object.assign({},APP_PHOTO_PROFILE_IDS),
    select:select,
    selectForApp:selectForApp,
    resetForApp:resetForApp,
    sync:sync
  });
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){sync(document);},{once:true});
  else sync(document);
  console.info('[HalDo Personal Photo] Vier freigegebene Originalansichten bereit; lokale Fotoauswahl aktiv.');
})(window,document);
