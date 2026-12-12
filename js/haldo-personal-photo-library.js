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
  function applyImage(image,photo){
    if(!image||!photo)return;
    image.removeAttribute('data-personal-photo-fallback');
    image.src=photo.src;
    image.dataset.personalPhotoId=photo.id;
    if(image.hasAttribute('data-personal-photo-decorative'))image.alt='';
    else image.alt=photo.alt;
  }
  function sync(root){
    root=root&&root.querySelectorAll?root:document;
    var selected=getSelected();
    document.documentElement.style.setProperty('--haldo-personal-photo-image','url("'+selected.src.replace(/"/g,'')+'")');
    if(root.matches&&root.matches('img[data-personal-photo],img[data-avatar-photo]'))applyImage(root,selected);
    root.querySelectorAll('img[data-personal-photo],img[data-avatar-photo]').forEach(function(image){applyImage(image,selected);});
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
    select:select,
    sync:sync
  });
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){sync(document);},{once:true});
  else sync(document);
  console.info('[HalDo Personal Photo] Vier freigegebene Originalansichten bereit; lokale Fotoauswahl aktiv.');
})(window,document);
