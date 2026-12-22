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
  var APP_PHOTO_PROFILE_IDS=Object.freeze({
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
  
  });
  var selectedId='portrait';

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
  function getForApp(appId){
    var key=String(appId||'').toLowerCase().trim().replace(/^window:/,'');
    var photoId=APP_PHOTO_PROFILE_IDS[key];
    if(!photoId){
      if(key.indexOf('anatom')>=0||key.indexOf('3d')>=0)photoId='portrait';
      else if(key.indexOf('arztbuch')>=0||key.indexOf('health')>=0||key.indexOf('medical')>=0||key.indexOf('doctor')>=0)photoId='selfie';
      else if(key.indexOf('chat')>=0||key.indexOf('assistant')>=0||key.indexOf('jarvis')>=0||key==='ai')photoId='three-quarter-profile';
      else if(key.indexOf('cyborg')>=0||key.indexOf('robot')>=0||key.indexOf('music')>=0||key.indexOf('studio')>=0||key.indexOf('fitness')>=0||key.indexOf('workout')>=0)photoId='side-profile';
      else if(key.indexOf('ezidi')>=0||key.indexOf('êzîdî')>=0)photoId='portrait';
    }
    return getAsset(photoId)||getSelected();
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
      var active=id===selected.id;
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
    version:'1.0.0',
    storageKey:STORAGE_KEY,
    fallback:Object.assign({},FALLBACK),
    list:list,
    getAsset:getAsset,
    getSelected:getSelected,
    getForApp:getForApp,
    appProfiles:Object.assign({},APP_PHOTO_PROFILE_IDS),
    select:select,
    sync:sync
  });
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){sync(document);},{once:true});
  else sync(document);
  console.info('[HalDo Personal Photo] Vier freigegebene Originalansichten bereit; lokale Fotoauswahl aktiv.');
})(window,document);
