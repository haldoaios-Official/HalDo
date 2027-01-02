/* ============================================================
   HALDO WELCOME MOTION — v163
   Ergänzt das bestehende v161-Welcome:
   - lebendige goldene Sonne und Lichtkranz
   - sanft driftende Sternen-/Lichtpartikel
   - dynamische Flügelbewegung
   - respektiert prefers-reduced-motion
   - verändert oder ersetzt logo.png NICHT
   ============================================================ */
(function(window,document){
  "use strict";
  if(window.HalDoWelcomeMotionLoaded) return;
  window.HalDoWelcomeMotionLoaded=true;

  var STYLE_ID="haldo-v163-welcome-motion-style";
  var OVERLAY_ID="haldo-v161-welcome";
  var active=null;
  var presenceBinding=null;

  var PERSONA_PHOTO_KEY='haldo_welcome_persona_photos_v1';
  var DEFAULT_PERSONA_PHOTOS={
    ai:'portrait',
    ki:'side-profile',
    jarvis:'selfie',
    cyborg:'three-quarter-profile',
    robot:'three-quarter-profile',
    hologram:'portrait'
  };
  var PERSONA_NAMES={
    ai:'HalDo AI',
    ki:'HalDo KI',
    jarvis:'HalDo Jarvis',
    cyborg:'HalDo Cyborg',
    robot:'HalDo Roboter',
    hologram:'HalDo Hologramm'
  };
  var PERSONA_PRESENCE={
    ai:{name:'HalDo AI',role:'DEIN DIGITALER BEGLEITER',accent:'gold'},
    ki:{name:'HalDo KI',role:'INTELLIGENTE ASSISTENZ',accent:'gold'},
    jarvis:{name:'HalDo Jarvis',role:'VOICE & APP-ASSISTENZ',accent:'blue'},
    cyborg:{name:'HalDo Cyborg',role:'MENSCH & TECHNOLOGIE',accent:'cyan'},
    robot:{name:'HalDo Roboter',role:'ROBOTISCHE IDENTITÄT',accent:'steel'},
    hologram:{name:'HalDo Hologramm',role:'HOLOGRAFISCHE IDENTITÄT',accent:'cyan'}
  };
  var PRESENCE_STATES={
    idle:'BEREIT',
    listening:'HÖRT ZU',
    thinking:'DENKT NACH',
    speaking:'SPRICHT',
    performing:'KREIERT',
    error:'PRÜFT VERBINDUNG'
  };

  function readPersonaPhotoMap(){
    var result=Object.assign({},DEFAULT_PERSONA_PHOTOS);
    try{
      var saved=JSON.parse(window.localStorage.getItem(PERSONA_PHOTO_KEY)||'{}');
      Object.keys(PERSONA_NAMES).forEach(function(persona){
        var id=saved&&saved[persona];
        if(typeof id==='string'&&window.HalDo.PersonalPhotoLibrary.getAsset(id))result[persona]=id;
      });
    }catch(error){
      console.warn('[HalDo Welcome Motion] Persona-Fotozuordnung konnte nicht gelesen werden:',error);
    }
    return result;
  }

  function savePersonaPhotoMap(map){
    try{window.localStorage.setItem(PERSONA_PHOTO_KEY,JSON.stringify(map));}
    catch(error){console.warn('[HalDo Welcome Motion] Persona-Fotozuordnung bleibt nur in dieser Sitzung aktiv:',error);}
  }

  function hasSavedPersonaPhoto(persona,library){
    try{
      var saved=JSON.parse(window.localStorage.getItem(PERSONA_PHOTO_KEY)||'{}');
      return !!(saved&&typeof saved[persona]==='string'&&library.getAsset(saved[persona]));
    }catch(_){return false;}
  }

  function installPersonaPhotoBindings(root){
    var library=window.HalDo&&window.HalDo.PersonalPhotoLibrary;
    if(!root||!library||root.dataset.h163PersonaPhotoMap==='1')return;
    root.dataset.h163PersonaPhotoMap='1';
    var assignments=readPersonaPhotoMap();
    var activePersona=root.dataset.haldoPersona||'ai';
    // A saved persona-specific choice wins. Otherwise keep the user's current
    // global photo selection instead of silently resetting it to the AI default.
    if(!hasSavedPersonaPhoto(activePersona,library)){
      var selectedPhoto=library.getSelected();
      if(selectedPhoto&&library.getAsset(selectedPhoto.id)){
        assignments[activePersona]=selectedPhoto.id;
        savePersonaPhotoMap(assignments);
      }
    }
    var pickerLabel=root.querySelector('.h161-photo-picker-label');
    var status=root.querySelector('[data-h163-photo-status]');
    if(pickerLabel&&!status){
      status=document.createElement('span');
      status.className='h163-persona-photo-status';
      status.setAttribute('data-h163-photo-status','');
      status.setAttribute('aria-live','polite');
      pickerLabel.parentNode.insertBefore(status,pickerLabel.nextSibling);
    }

    function refresh(){
      var persona=root.dataset.haldoPersona||'ai';
      var photoId=assignments[persona]||DEFAULT_PERSONA_PHOTOS[persona]||'portrait';
      var photo=library.getAsset(photoId)||library.getSelected();
      if(pickerLabel)pickerLabel.textContent='FOTO FÜR '+(PERSONA_NAMES[persona]||'HALDO AI').toUpperCase();
      if(status)status.textContent=(PERSONA_NAMES[persona]||'HalDo AI')+' · '+(photo&&photo.label||'Originalporträt')+' · persönliche Ansicht für Welcome und App-Start';
      root.querySelectorAll('[data-haldo-persona-choice]').forEach(function(button){
        var id=button.getAttribute('data-haldo-persona-choice');
        if(!PERSONA_NAMES[id])return;
        var assigned=assignments[id]||DEFAULT_PERSONA_PHOTOS[id]||'portrait';
        var asset=library.getAsset(assigned);
        if(!asset)return;
        var thumb=button.querySelector('[data-h163-persona-photo-thumb]');
        if(!thumb){
          thumb=document.createElement('img');
          thumb.setAttribute('data-h163-persona-photo-thumb','');
          thumb.alt='';
          thumb.setAttribute('aria-hidden','true');
          thumb.className='h163-persona-photo-thumb';
          button.insertBefore(thumb,button.firstChild);
        }
        thumb.src=asset.src;
        thumb.dataset.personaPhotoId=assigned;
      });
      root.dataset.h163ActivePhotoPersona=persona;
      root.dataset.h163ActivePhotoId=photoId;
    }

    function selectPersonaPhoto(persona){
      if(!PERSONA_NAMES[persona])return;
      var photoId=assignments[persona]||DEFAULT_PERSONA_PHOTOS[persona]||'portrait';
      if(library.getAsset(photoId))library.select(photoId);
      refresh();
    }

    root.addEventListener('click',function(event){
      var target=event.target;
      var personaChoice=target&&target.closest?target.closest('[data-haldo-persona-choice]'):null;
      if(personaChoice&&root.contains(personaChoice)){
        selectPersonaPhoto(personaChoice.getAttribute('data-haldo-persona-choice'));
        return;
      }
      var photoChoice=target&&target.closest?target.closest('[data-personal-photo-choice]'):null;
      if(photoChoice&&root.contains(photoChoice)){
        var persona=root.dataset.haldoPersona||'ai';
        var photoId=photoChoice.getAttribute('data-personal-photo-choice');
        if(!PERSONA_NAMES[persona]||!library.getAsset(photoId))return;
        assignments[persona]=photoId;
        savePersonaPhotoMap(assignments);
        refresh();
      }
    });

    selectPersonaPhoto(activePersona);
  }

  function addStyles(){
    if(document.getElementById(STYLE_ID)) return;
    var style=document.createElement("style");
    style.id=STYLE_ID;
    style.textContent=`
      /* Modern HalDo Welcome: a cinematic portrait stage and a readable control column. */
      #${OVERLAY_ID} .h161-shell{
        box-sizing:border-box;min-width:0;
        width:min(1320px,calc(100vw - 40px));
        max-height:calc(100dvh - 32px);
        display:grid;
        grid-template-columns:minmax(0,.92fr) minmax(0,1.08fr);
        grid-template-areas:
          "brand brand"
          "portrait tawusi"
          "portrait title"
          "portrait copy"
          "portrait photos"
          "portrait personas"
          "portrait persona-note"
          "portrait meta"
          "portrait actions"
          "portrait skip"
          "portrait small";
        column-gap:clamp(22px,4vw,60px);
        row-gap:clamp(4px,.9vh,10px);
        align-items:center;
        text-align:left;
        padding:clamp(18px,3vw,34px);
        background:
          radial-gradient(ellipse at 24% 48%,rgba(255,199,97,.16),transparent 42%),
          radial-gradient(ellipse at 78% 12%,rgba(87,147,255,.14),transparent 36%),
          linear-gradient(145deg,rgba(5,13,34,.91),rgba(17,12,34,.88));
        border-color:rgba(255,223,157,.42);
        box-shadow:0 28px 110px rgba(0,0,0,.62),0 0 70px rgba(245,181,83,.15),inset 0 1px 0 rgba(255,255,255,.10);
      }
      #${OVERLAY_ID} .h161-brand{grid-area:brand;justify-content:flex-start;margin:0 0 4px;max-width:none}
      #${OVERLAY_ID} .h161-stage{
        box-sizing:border-box;min-width:0;
        grid-area:portrait;width:100%;height:auto;min-height:clamp(480px,65vh,620px);
        margin:0;align-self:stretch;display:grid;place-items:center;
        border:1px solid rgba(255,222,151,.14);border-radius:28px;
        background:radial-gradient(ellipse at 50% 48%,rgba(255,210,133,.10),rgba(10,18,42,.14) 47%,transparent 72%);
        box-shadow:inset 0 0 48px rgba(255,218,155,.055),0 18px 48px rgba(0,0,0,.18);
      }
      #${OVERLAY_ID} .h161-stage:after{
        content:"HALDO · DEINE PERSÖNLICHE IDENTITÄT";
        position:absolute;left:12px;right:12px;bottom:15px;z-index:5;
        color:rgba(255,231,184,.66);font:800 9px/1.3 system-ui,sans-serif;
        letter-spacing:.18em;text-align:center;text-shadow:0 2px 10px rgba(0,0,0,.8);
        pointer-events:none;
      }
      #${OVERLAY_ID} .h161-portrait{width:clamp(220px,25vw,310px);height:clamp(220px,25vw,310px)}
      #${OVERLAY_ID} .h161-stage .h164-emblem{width:clamp(230px,27vw,320px)!important}
      #${OVERLAY_ID} .h164-peacock-fan{width:clamp(360px,43vw,540px);max-width:112%}
      #${OVERLAY_ID} .h163-sun{width:clamp(210px,27vw,350px)}
      #${OVERLAY_ID} .h161-tawusi{grid-area:tawusi;margin:0;text-align:left}
      #${OVERLAY_ID} .h161-title{
        grid-area:title;margin:0;text-align:left;
        font-size:clamp(32px,3.8vw,52px);line-height:1.08;max-width:760px
      }
      #${OVERLAY_ID} .h161-copy{
        grid-area:copy;max-width:760px;margin:0;text-align:left;
        font-size:clamp(14px,1.25vw,17px);line-height:1.65
      }
      #${OVERLAY_ID} .h161-photo-picker{grid-area:photos;width:100%;max-width:none;margin:7px 0 0}
      #${OVERLAY_ID} .h161-photo-grid{grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
      #${OVERLAY_ID} .h161-photo-choice{min-height:62px;padding:7px 6px;font-size:10px}
      #${OVERLAY_ID} .h161-personas{
        grid-area:personas;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));
        gap:7px;max-width:none;margin:7px 0 0;justify-content:stretch
      }
      #${OVERLAY_ID} .h161-persona{
        display:flex;align-items:center;justify-content:flex-start;gap:7px;
        min-width:0;min-height:48px;padding:7px 9px;border-radius:12px;
        font-size:11px;line-height:1.25;text-align:left;white-space:normal
      }
      #${OVERLAY_ID} .h163-persona-photo-thumb{width:30px;height:30px;flex:0 0 30px}
      #${OVERLAY_ID} .h161-persona-note{grid-area:persona-note;margin:0;text-align:left}
      #${OVERLAY_ID} .h161-meta{grid-area:meta;margin:0;text-align:left}
      #${OVERLAY_ID} .h161-actions{grid-area:actions;justify-self:start;justify-content:flex-start;margin:5px 0 0}
      #${OVERLAY_ID} .h161-actions .h161-button{justify-self:start;margin:0;min-height:50px;padding:14px 30px}
      #${OVERLAY_ID} .h161-skip{grid-area:skip;justify-self:start;margin:0}
      #${OVERLAY_ID} .h161-small{grid-area:small;margin:0;text-align:left}
      @media(max-width:920px){
        /* The legacy root starfield used inset:-20%, widening the overlay scroll box. */
        #${OVERLAY_ID}::before{inset:0!important;animation:none!important}
        #${OVERLAY_ID} .h161-shell{
          width:min(100%,760px);max-height:calc(100dvh - 24px);
          grid-template-columns:minmax(0,1fr);
          grid-template-areas:
            "brand"
            "portrait"
            "tawusi"
            "title"
            "copy"
            "photos"
            "personas"
            "persona-note"
            "meta"
            "actions"
            "skip"
            "small";
          row-gap:8px;padding:clamp(14px,3vw,22px);text-align:center
        }
        #${OVERLAY_ID} .h161-brand{justify-content:center;margin:0 auto 2px}
        #${OVERLAY_ID} .h161-stage{
          width:100%;height:clamp(240px,36vh,340px);min-height:240px;
          margin:0 auto;border-radius:22px;overflow:hidden
        }
        /* Keep the decorative atmosphere inside the phone-sized portrait stage. */
        #${OVERLAY_ID} .h163-stars{inset:0!important;width:100%!important;height:100%!important}
        #${OVERLAY_ID} .h163-galaxy{inset:0!important;transform:none!important}
        #${OVERLAY_ID} .h161-portrait{width:clamp(170px,42vw,240px);height:clamp(170px,42vw,240px)}
        #${OVERLAY_ID} .h161-stage .h164-emblem{width:clamp(180px,46vw,250px)!important}
        #${OVERLAY_ID} .h164-peacock-fan{width:min(95vw,450px);max-width:100%}
        #${OVERLAY_ID} .h163-sun{width:clamp(180px,48vw,280px)}
        #${OVERLAY_ID} .h161-tawusi,#${OVERLAY_ID} .h161-title,#${OVERLAY_ID} .h161-copy,
        #${OVERLAY_ID} .h161-persona-note,#${OVERLAY_ID} .h161-meta,#${OVERLAY_ID} .h161-small{text-align:center}
        #${OVERLAY_ID} .h161-title{font-size:clamp(27px,6.2vw,38px)}
        #${OVERLAY_ID} .h161-copy{margin:0 auto}
        #${OVERLAY_ID} .h161-photo-picker{margin:4px 0 0}
        #${OVERLAY_ID} .h161-photo-grid{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px}
        #${OVERLAY_ID} .h161-photo-choice{min-height:56px;flex-direction:row;gap:7px;padding:7px 8px;font-size:10px}
        #${OVERLAY_ID} .h161-photo-choice img{width:36px;height:36px;flex-basis:36px}
        #${OVERLAY_ID} .h161-personas{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px;margin:4px 0 0}
        #${OVERLAY_ID} .h161-persona{min-height:48px;font-size:11px}
        #${OVERLAY_ID} .h161-persona-note{margin-top:0}
        #${OVERLAY_ID} .h161-actions{justify-self:stretch;justify-content:center;flex-wrap:wrap;margin:5px auto 0}
        #${OVERLAY_ID} .h161-actions .h161-button,#${OVERLAY_ID} .h161-speak{justify-self:center}
        #${OVERLAY_ID} .h161-actions .h161-button{width:min(100%,380px);margin:0}
        #${OVERLAY_ID} .h161-skip{justify-self:center;margin:0 auto}
      }
      @media(max-width:360px){
        #${OVERLAY_ID} .h161-shell{padding:12px}
        #${OVERLAY_ID} .h161-stage{height:240px;min-height:240px}
        #${OVERLAY_ID} .h161-persona{padding:6px;font-size:10px}
        #${OVERLAY_ID} .h161-photo-choice{padding:6px;font-size:9px}
      }
      @media(prefers-reduced-motion:reduce){
        #${OVERLAY_ID} .h161-stage:after{transition:none}
      }
      #${OVERLAY_ID} .h161-stage{isolation:isolate}
      #${OVERLAY_ID} .h163-stars{
        position:absolute;inset:-5% -3%;width:106%;height:110%;
        z-index:0;pointer-events:none;opacity:.95
      }
      #${OVERLAY_ID} .h163-galaxy{
        position:absolute;inset:-18% -12%;z-index:0;pointer-events:none;
        opacity:.34;mix-blend-mode:screen;transform:rotate(-18deg);
        background:
          radial-gradient(ellipse at 50% 50%,rgba(255,244,208,.42) 0%,rgba(255,214,145,.18) 8%,transparent 23%),
          conic-gradient(from 18deg at 50% 50%,
            transparent 0deg,rgba(137,174,255,.02) 22deg,
            rgba(255,218,153,.28) 42deg,rgba(164,191,255,.12) 58deg,
            transparent 83deg,transparent 112deg,
            rgba(255,220,165,.23) 139deg,rgba(158,183,255,.1) 158deg,
            transparent 184deg,transparent 220deg,
            rgba(255,224,172,.2) 247deg,rgba(157,181,255,.09) 268deg,
            transparent 294deg,transparent 330deg,rgba(255,220,153,.22) 350deg);
        -webkit-mask:radial-gradient(ellipse at center,transparent 0 10%,#000 19% 46%,transparent 67%);
        mask:radial-gradient(ellipse at center,transparent 0 10%,#000 19% 46%,transparent 67%);
        filter:blur(13px) drop-shadow(0 0 24px rgba(255,207,135,.22))
      }
      #${OVERLAY_ID} .h163-galaxy:before,
      #${OVERLAY_ID} .h163-galaxy:after{
        content:"";position:absolute;inset:12% 18%;border-radius:50%;
        border:1px solid rgba(255,226,175,.12);transform:rotate(-24deg) scaleY(.32);
        box-shadow:0 0 22px rgba(255,213,154,.13),inset 0 0 22px rgba(168,195,255,.08)
      }
      #${OVERLAY_ID} .h163-galaxy:after{
        inset:20% 24%;transform:rotate(32deg) scaleY(.24);
        border-color:rgba(178,203,255,.14)
      }
      #${OVERLAY_ID} .h163-sun{
        position:absolute;z-index:1;left:50%;top:50%;
        width:clamp(170px,23vw,260px);aspect-ratio:1;
        transform:translate(-50%,-50%);border-radius:50%;
        background:radial-gradient(circle at 48% 45%,
          #fffde8 0%,#fff0ad 12%,#ffd56e 27%,
          rgba(255,166,56,.72) 43%,rgba(255,130,35,.22) 61%,transparent 72%);
        filter:drop-shadow(0 0 22px rgba(255,211,112,.7))
               drop-shadow(0 0 55px rgba(255,151,53,.38));
        animation:h163-sun-pulse 4.8s ease-in-out infinite;
        pointer-events:none
      }
      #${OVERLAY_ID} .h163-sun:before{
        content:"";position:absolute;inset:-20%;border-radius:50%;
        background:repeating-conic-gradient(from 0deg,
          rgba(255,229,160,0) 0deg 7deg,
          rgba(255,220,140,.22) 8deg 9deg,
          rgba(255,229,160,0) 10deg 15deg);
        -webkit-mask:radial-gradient(circle,transparent 43%,#000 55%,transparent 76%);
        mask:radial-gradient(circle,transparent 43%,#000 55%,transparent 76%);
        animation:h163-rays 42s linear infinite
      }
      #${OVERLAY_ID} .h163-sun:after{
        content:"";position:absolute;inset:12%;border-radius:50%;
        border:1px solid rgba(255,246,205,.52);
        box-shadow:0 0 24px rgba(255,220,145,.34),inset 0 0 24px rgba(255,246,205,.18)
      }
      #${OVERLAY_ID} .h161-wings{
        z-index:2;transform-origin:50% 58%;
        filter:drop-shadow(0 0 17px rgba(255,205,112,.48));
        animation:h163-wings-alive 5.4s ease-in-out infinite!important
      }
      #${OVERLAY_ID} .h161-personas .h161-persona{display:inline-flex;align-items:center;justify-content:center;gap:7px;min-width:0}
      #${OVERLAY_ID} .h163-persona-photo-thumb{width:28px;height:28px;flex:0 0 28px;border:1px solid rgba(255,225,153,.65);border-radius:50%;object-fit:cover;box-shadow:0 0 10px rgba(255,201,105,.2)}
      #${OVERLAY_ID} .h163-persona-photo-status{display:block;margin:5px auto 0;color:rgba(255,239,203,.82);font:650 10px/1.45 system-ui,sans-serif;letter-spacing:.025em;text-align:center}
      #${OVERLAY_ID} .h161-halo{z-index:1}
      #${OVERLAY_ID} .h161-portrait{z-index:3;animation:h163-portrait-float 5s ease-in-out infinite}
      #${OVERLAY_ID} .h161-title{position:relative;animation:h163-title-arrive 1.25s cubic-bezier(.2,.8,.2,1) both}
      #${OVERLAY_ID} .h161-copy{animation:h163-copy-arrive 1.5s .18s both}
      @keyframes h163-sun-pulse{
        0%,100%{filter:brightness(.96) drop-shadow(0 0 22px rgba(255,211,112,.62)) drop-shadow(0 0 48px rgba(255,151,53,.32));}
        50%{filter:brightness(1.13) drop-shadow(0 0 34px rgba(255,232,160,.86)) drop-shadow(0 0 76px rgba(255,151,53,.5));}
      }
      @keyframes h163-rays{to{transform:rotate(360deg)}}
      @keyframes h163-wings-alive{
        0%,100%{transform:translateY(3px) scaleY(.96) scaleX(.985)}
        25%{transform:translateY(-5px) scaleY(1.035) scaleX(1.015)}
        52%{transform:translateY(-1px) scaleY(1.01) scaleX(1)}
        76%{transform:translateY(2px) scaleY(.985) scaleX(.99)}
      }
      @keyframes h163-portrait-float{
        0%,100%{transform:translateY(0)}
        50%{transform:translateY(-5px)}
      }
      @keyframes h163-title-arrive{
        from{opacity:0;transform:translateY(18px);filter:blur(5px)}
        to{opacity:1;transform:translateY(0);filter:blur(0)}
      }
      @keyframes h163-copy-arrive{
        from{opacity:0;transform:translateY(12px)}
        to{opacity:1;transform:translateY(0)}
      }
      @media(max-width:620px){
        #${OVERLAY_ID} .h163-sun{width:clamp(150px,48vw,210px)}
      }
      @media(prefers-reduced-motion:reduce){
        #${OVERLAY_ID} .h163-sun,
        #${OVERLAY_ID} .h163-sun:before,
        #${OVERLAY_ID} .h161-wings,
        #${OVERLAY_ID} .h161-portrait,
        #${OVERLAY_ID} .h161-title,
        #${OVERLAY_ID} .h161-copy{animation:none!important}
        #${OVERLAY_ID} .h163-stars{display:none!important}
      }

      /* v168: a stronger living presence layer on the existing personal-photo stage. */
      #${OVERLAY_ID} .h168-orbit{
        position:absolute;left:50%;top:50%;z-index:2;display:block;
        width:clamp(290px,33vw,395px);aspect-ratio:1;border:1px solid rgba(255,224,158,.34);
        border-radius:50%;pointer-events:none;transform-style:preserve-3d;
        filter:drop-shadow(0 0 10px rgba(255,205,118,.2));opacity:.86
      }
      #${OVERLAY_ID} .h168-orbit:after{
        content:"";position:absolute;left:50%;top:-4px;width:8px;height:8px;border-radius:50%;
        background:#fff0bd;box-shadow:0 0 8px 3px rgba(255,218,139,.78)
      }
      #${OVERLAY_ID} .h168-orbit-one{
        animation:h168-orbit-one 23s linear infinite
      }
      #${OVERLAY_ID} .h168-orbit-two{
        width:clamp(320px,37vw,435px);border-color:rgba(153,196,255,.22);
        transform:translate(-50%,-50%) rotateX(68deg) rotateZ(52deg);
        animation:h168-orbit-two 31s linear infinite reverse;opacity:.62
      }
      #${OVERLAY_ID} .h168-orbit-two:after{
        width:5px;height:5px;top:50%;left:-3px;background:#a9d8ff;
        box-shadow:0 0 9px 3px rgba(126,196,255,.78)
      }
      #${OVERLAY_ID} .h168-presence{
        position:absolute;left:12px;right:12px;top:11px;z-index:9;
        display:flex;align-items:center;gap:8px;min-width:0;max-width:calc(100% - 24px);
        padding:8px 11px;border:1px solid rgba(255,224,164,.35);border-radius:999px;
        background:linear-gradient(100deg,rgba(5,14,32,.88),rgba(12,28,49,.68));
        box-shadow:0 7px 22px rgba(0,0,0,.24),inset 0 1px 0 rgba(255,255,255,.08);
        color:#fff1ca;text-align:left;backdrop-filter:blur(12px);pointer-events:none
      }
      #${OVERLAY_ID} .h168-presence-led{
        display:block;flex:0 0 8px;width:8px;height:8px;border-radius:50%;
        background:#76e3bd;box-shadow:0 0 0 3px rgba(118,227,189,.13),0 0 13px rgba(118,227,189,.7);
        animation:h168-presence-pulse 2.4s ease-in-out infinite
      }
      #${OVERLAY_ID} .h168-presence-copy{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}
      #${OVERLAY_ID} .h168-presence-name{
        color:#fff1ca;font:850 10px/1.2 system-ui,sans-serif;letter-spacing:.13em;text-transform:uppercase
      }
      #${OVERLAY_ID} .h168-presence-role{
        color:rgba(222,232,248,.72);font:700 8px/1.25 system-ui,sans-serif;letter-spacing:.11em
      }
      #${OVERLAY_ID} .h168-presence-state{
        flex:0 0 auto;padding:4px 7px;border:1px solid rgba(255,224,164,.24);
        border-radius:999px;color:#ffe7ac;background:rgba(255,205,118,.09);
        font:800 8px/1.2 system-ui,sans-serif;letter-spacing:.1em
      }
      #${OVERLAY_ID} .h161-stage[data-h168-accent="cyan"] .h168-orbit{
        border-color:rgba(116,225,255,.54);filter:drop-shadow(0 0 12px rgba(65,205,255,.34))
      }
      #${OVERLAY_ID} .h161-stage[data-h168-accent="cyan"] .h168-orbit:after{
        background:#a7efff;box-shadow:0 0 8px 3px rgba(81,216,255,.8)
      }
      #${OVERLAY_ID} .h161-stage[data-h168-accent="cyan"] .h168-presence{
        border-color:rgba(116,225,255,.45);box-shadow:0 7px 22px rgba(0,0,0,.24),0 0 22px rgba(65,205,255,.12)
      }
      #${OVERLAY_ID} .h161-stage[data-h168-accent="blue"] .h168-orbit{
        border-color:rgba(145,190,255,.52)
      }
      #${OVERLAY_ID} .h161-stage[data-h168-accent="steel"] .h168-orbit{
        border-color:rgba(190,205,220,.45)
      }
      #${OVERLAY_ID} .h161-stage .h164-emblem{
        transform-style:preserve-3d;will-change:transform,filter;
        animation:h168-avatar-breathe 7.2s ease-in-out infinite,h164-emblem-glow 4.6s ease-in-out infinite
      }
      #${OVERLAY_ID} .h161-stage[data-avatar-state="listening"] .h164-emblem{
        animation-duration:5.2s,4.6s
      }
      #${OVERLAY_ID} .h161-stage[data-avatar-state="thinking"] .h164-emblem{
        animation-duration:5.8s,4.6s
      }
      #${OVERLAY_ID} .h161-stage[data-avatar-state="speaking"] .h164-emblem{
        animation-duration:3.6s,4.6s
      }
      #${OVERLAY_ID} .h161-stage[data-avatar-state="speaking"] .h168-orbit-one{
        animation-duration:9s
      }
      #${OVERLAY_ID} .h161-stage[data-avatar-state="listening"] .h168-presence-led{
        background:#7be2ff;box-shadow:0 0 0 3px rgba(123,226,255,.15),0 0 14px rgba(123,226,255,.8)
      }
      #${OVERLAY_ID} .h161-stage[data-avatar-state="speaking"] .h168-presence-led{
        background:#ffe5a0;box-shadow:0 0 0 3px rgba(255,229,160,.17),0 0 15px rgba(255,229,160,.9)
      }
      @keyframes h168-avatar-breathe{
        0%,100%{transform:translateY(1px) translateZ(22px) rotateY(-1deg) scale(.992)}
        24%{transform:translateY(-1px) translateZ(22px) rotateY(.4deg) scale(1)}
        52%{transform:translateY(-5px) translateZ(22px) rotateY(1.7deg) scale(1.018)}
        78%{transform:translateY(-2px) translateZ(22px) rotateY(.3deg) scale(1.004)}
      }
      @keyframes h168-orbit-one{
        from{transform:translate(-50%,-50%) rotateX(70deg) rotateZ(0deg)}
        to{transform:translate(-50%,-50%) rotateX(70deg) rotateZ(360deg)}
      }
      @keyframes h168-orbit-two{
        from{transform:translate(-50%,-50%) rotateX(48deg) rotateZ(0deg)}
        to{transform:translate(-50%,-50%) rotateX(48deg) rotateZ(360deg)}
      }
      @keyframes h168-presence-pulse{
        0%,100%{opacity:.68;transform:scale(.88)}
        50%{opacity:1;transform:scale(1.15)}
      }
      @media(max-width:620px){
        #${OVERLAY_ID} .h168-orbit{width:min(60vw,calc(100% - 24px))}
        #${OVERLAY_ID} .h168-orbit-two{width:min(62vw,calc(100% - 12px))}
        #${OVERLAY_ID} .h168-presence{left:8px;right:8px;top:8px;max-width:calc(100% - 16px);padding:6px 8px;gap:6px}
        #${OVERLAY_ID} .h168-presence-name{font-size:9px}
        #${OVERLAY_ID} .h168-presence-role{font-size:7px;letter-spacing:.07em}
        #${OVERLAY_ID} .h168-presence-state{font-size:7px;padding:4px 6px}
      }
      @media(max-width:360px){
        #${OVERLAY_ID} .h168-presence-role{display:none}
      }
      @media(prefers-reduced-motion:reduce){
        #${OVERLAY_ID} .h168-orbit,
        #${OVERLAY_ID} .h168-presence-led,
        #${OVERLAY_ID} .h161-stage .h164-emblem{animation:none!important}
      }

      /* 2027-01-02: reduce welcome clutter without removing user controls. */
      #${OVERLAY_ID} .h161-stage{min-height:clamp(360px,52vh,520px)}
      #${OVERLAY_ID} details.h161-photo-settings{
        grid-area:photos;align-self:start;min-width:0;width:100%;margin:2px 0 0
      }
      #${OVERLAY_ID} details.h161-photo-settings>summary{
        list-style:none;display:flex;align-items:center;justify-content:space-between;gap:12px;
        min-height:40px;padding:9px 13px;border:1px solid rgba(255,225,153,.22);
        border-radius:13px;background:rgba(7,18,40,.52);color:rgba(255,239,203,.88);
        font:750 10px/1.3 system-ui,sans-serif;letter-spacing:.11em;text-transform:uppercase;
        cursor:pointer;transition:background .18s,border-color .18s
      }
      #${OVERLAY_ID} details.h161-photo-settings>summary::-webkit-details-marker{display:none}
      #${OVERLAY_ID} details.h161-photo-settings>summary:after{
        content:"＋";flex:0 0 auto;color:#ffe4a3;font-size:15px;line-height:1
      }
      #${OVERLAY_ID} details.h161-photo-settings[open]>summary:after{content:"−"}
      #${OVERLAY_ID} details.h161-photo-settings>summary:hover{
        border-color:rgba(255,225,153,.52);background:rgba(25,35,58,.72)
      }
      #${OVERLAY_ID} details.h161-photo-settings>summary:focus-visible{
        outline:2px solid #fff0bd;outline-offset:3px
      }
      #${OVERLAY_ID} .h161-photo-picker{
        grid-area:auto;width:100%;max-width:none;margin:10px 0 0
      }
      #${OVERLAY_ID} .h161-personas{
        grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;margin:6px 0 0
      }
      #${OVERLAY_ID} .h161-personas:before{
        content:"AKTIVE HALDO-ROLLE";grid-column:1/-1;
        color:rgba(255,235,190,.7);font:800 9px/1.3 system-ui,sans-serif;
        letter-spacing:.15em;text-align:left
      }
      #${OVERLAY_ID} .h161-persona{
        min-height:42px;padding:7px 9px;border-radius:13px;gap:7px;
        justify-content:flex-start;font-size:11px;line-height:1.2;text-align:left;
        white-space:normal;overflow-wrap:anywhere
      }
      #${OVERLAY_ID} .h161-persona-name{font-weight:850;letter-spacing:.015em}
      #${OVERLAY_ID} .h161-persona[aria-pressed="true"]{
        border-color:#ffe3a0;background:linear-gradient(110deg,rgba(139,91,26,.8),rgba(227,185,92,.42));
        box-shadow:0 0 16px rgba(255,196,91,.16)
      }
      #${OVERLAY_ID} .h161-persona-note{font-size:9px;line-height:1.4;margin-top:3px}
      @media(max-width:920px){
        #${OVERLAY_ID} .h161-stage{min-height:240px;height:clamp(240px,36vh,340px)}
        #${OVERLAY_ID} details.h161-photo-settings{margin:2px 0 0}
        #${OVERLAY_ID} .h161-personas:before{text-align:center}
      }
      @media(prefers-reduced-motion:reduce){
        #${OVERLAY_ID} details.h161-photo-settings>summary{transition:none}
      }
    `;
    document.head.appendChild(style);
  }

  function syncChoiceGridLayout(root){
    if(!root)return;
    var compact=window.matchMedia("(max-width:920px)").matches;
    var photoGrid=root.querySelector(".h161-photo-grid");
    var personas=root.querySelector(".h161-personas");
    if(photoGrid){
      photoGrid.style.setProperty("display","grid","important");
      photoGrid.style.setProperty("grid-template-columns",
        compact?"repeat(2,minmax(0,1fr))":"repeat(4,minmax(0,1fr))");
    }
    if(personas){
      personas.style.setProperty("display","grid","important");
      personas.style.setProperty("grid-template-columns",
        compact?"repeat(2,minmax(0,1fr))":"repeat(3,minmax(0,1fr))");
    }
  }
  function syncVisibleWelcomeChoiceGrid(){
    var root=document.getElementById(OVERLAY_ID);
    if(root)syncChoiceGridLayout(root);
  }
  window.addEventListener("resize",syncVisibleWelcomeChoiceGrid,{passive:true});

  function decorate(root){
    if(!root||root.dataset.h163Decorated==="1") return;
    var stage=root.querySelector(".h161-stage");
    if(!stage) return;
    root.dataset.h163Decorated="1";
    addStyles();
    syncChoiceGridLayout(root);
    installPersonaPhotoBindings(root);

    var galaxy=document.createElement("div");
    galaxy.className="h163-galaxy";
    galaxy.setAttribute("aria-hidden","true");
    galaxy.setAttribute("data-h163-galaxy","");
    stage.insertBefore(galaxy,stage.firstChild);

    var sun=document.createElement("div");
    sun.className="h163-sun";
    sun.setAttribute("aria-hidden","true");
    stage.insertBefore(sun,stage.firstChild);

    var canvas=document.createElement("canvas");
    canvas.className="h163-stars";
    canvas.setAttribute("aria-hidden","true");
    stage.insertBefore(canvas,stage.firstChild);

    var orbitOne=document.createElement("span");
    orbitOne.className="h168-orbit h168-orbit-one";
    orbitOne.setAttribute("data-h168-orbit","");
    orbitOne.setAttribute("aria-hidden","true");
    stage.appendChild(orbitOne);
    var orbitTwo=document.createElement("span");
    orbitTwo.className="h168-orbit h168-orbit-two";
    orbitTwo.setAttribute("data-h168-orbit","");
    orbitTwo.setAttribute("aria-hidden","true");
    stage.appendChild(orbitTwo);

    var presence=document.createElement("div");
    presence.className="h168-presence";
    presence.setAttribute("data-h168-presence","");
    presence.setAttribute("role","status");
    presence.setAttribute("aria-live","polite");
    var led=document.createElement("span");
    led.className="h168-presence-led";
    led.setAttribute("aria-hidden","true");
    var presenceCopy=document.createElement("span");
    presenceCopy.className="h168-presence-copy";
    var presenceName=document.createElement("span");
    presenceName.className="h168-presence-name";
    presenceName.setAttribute("data-h168-presence-name","");
    var presenceRole=document.createElement("span");
    presenceRole.className="h168-presence-role";
    presenceRole.setAttribute("data-h168-presence-role","");
    presenceCopy.appendChild(presenceName);
    presenceCopy.appendChild(presenceRole);
    var presenceState=document.createElement("span");
    presenceState.className="h168-presence-state";
    presenceState.setAttribute("data-h168-presence-state","");
    presence.appendChild(led);
    presence.appendChild(presenceCopy);
    presence.appendChild(presenceState);
    stage.appendChild(presence);

    function syncPresence(){
      var persona=root.dataset.haldoPersona||'ai';
      var info=PERSONA_PRESENCE[persona]||PERSONA_PRESENCE.ai;
      var state=stage.getAttribute('data-avatar-state')||'idle';
      stage.dataset.h168Accent=info.accent;
      stage.dataset.h168Persona=persona;
      presence.dataset.h168PresencePersona=persona;
      presence.dataset.h168PresenceState=state;
      presenceName.textContent=info.name;
      presenceRole.textContent=info.role;
      presenceState.textContent=PRESENCE_STATES[state]||PRESENCE_STATES.idle;
    }
    function onWelcomeClick(event){
      var target=event.target;
      var choice=target&&target.closest?target.closest('[data-haldo-persona-choice]'):null;
      if(choice&&root.contains(choice))window.setTimeout(syncPresence,0);
    }
    function onIdentityActivity(event){
      var activity=event.detail&&event.detail.activity;
      if(['idle','listening','thinking','speaking','performing','error'].indexOf(activity)!==-1){
        stage.dataset.avatarState=activity;
      }else syncPresence();
    }
    function onVoiceState(payload){
      var state=String(payload&&payload.state||'');
      if(['idle','listening','thinking','speaking','error'].indexOf(state)!==-1){
        stage.dataset.avatarState=state;
      }else syncPresence();
    }
    root.addEventListener('click',onWelcomeClick);
    document.addEventListener('haldo:identity:activity',onIdentityActivity);
    var stageObserver=new MutationObserver(syncPresence);
    stageObserver.observe(root,{attributes:true,attributeFilter:['data-haldo-persona']});
    stageObserver.observe(stage,{attributes:true,attributeFilter:['data-avatar-state']});
    var voiceUnsubscribe=null;
    var voice=window.HalDo&&window.HalDo.VoiceHub;
    if(voice&&typeof voice.on==='function'){
      try{
        var unsubscribe=voice.on('state',onVoiceState);
        if(typeof unsubscribe==='function')voiceUnsubscribe=unsubscribe;
      }catch(error){console.warn('[HalDo Welcome Motion] Voice Hub state binding failed:',error);}
    }
    syncPresence();
    presenceBinding={
      root:root,
      stop:function(){
        stageObserver.disconnect();
        root.removeEventListener('click',onWelcomeClick);
        document.removeEventListener('haldo:identity:activity',onIdentityActivity);
        if(typeof voiceUnsubscribe==='function'){try{voiceUnsubscribe();}catch(error){}}
      }
    };

    var ctx=canvas.getContext&&canvas.getContext("2d");
    if(!ctx||window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    var rect,ratio= Math.min(window.devicePixelRatio||1,2),particles=[],frame=0,stopped=false;
    function resize(){
      rect=stage.getBoundingClientRect();
      var stageWidth=stage.clientWidth||rect.width;
      var stageHeight=stage.clientHeight||rect.height;
      canvas.width=Math.max(1,Math.floor(stageWidth*ratio));
      canvas.height=Math.max(1,Math.floor(stageHeight*ratio));
      canvas.style.width=stageWidth+"px";
      canvas.style.height=stageHeight+"px";
      ctx.setTransform(ratio,0,0,ratio,0,0);
      var count=Math.max(34,Math.min(88,Math.round(stageWidth/8)));
      particles=Array.from({length:count},function(){
        return {x:Math.random()*stageWidth,y:Math.random()*stageHeight,
          r:.45+Math.random()*1.55,a:.18+Math.random()*.65,
          v:.08+Math.random()*.32,phase:Math.random()*Math.PI*2,
          gold:Math.random()>.42};
      });
    }
    function draw(){
      if(stopped||!root.isConnected){stopped=true;cancelAnimationFrame(frame);window.removeEventListener("resize",resize);return;}
      var w=stage.clientWidth||rect.width,h=stage.clientHeight||rect.height;
      ctx.clearRect(0,0,w,h);
      var t=performance.now()/1000;
      particles.forEach(function(p){
        p.y-=p.v;
        p.x+=Math.sin(t*.45+p.phase)*.12;
        if(p.y<-4){p.y=h+4;p.x=Math.random()*w;}
        var alpha=p.a*(.55+.45*Math.sin(t*1.8+p.phase));
        ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
        ctx.fillStyle=p.gold?"rgba(255,220,145,"+alpha+")":"rgba(205,225,255,"+alpha+")";
        ctx.shadowBlur=p.r*5;
        ctx.shadowColor=p.gold?"rgba(255,198,90,.75)":"rgba(170,210,255,.7)";
        ctx.fill();
      });
      ctx.shadowBlur=0;
      frame=requestAnimationFrame(draw);
    }
    resize();
    window.addEventListener("resize",resize,{passive:true});
    active={root:root,stop:function(){stopped=true;cancelAnimationFrame(frame);window.removeEventListener("resize",resize);}};
    frame=requestAnimationFrame(draw);
  }

  function scan(){
    var root=document.getElementById(OVERLAY_ID);
    if(presenceBinding&&(!root||presenceBinding.root!==root)){
      var previous=presenceBinding;
      presenceBinding=null;
      previous.stop();
    }
    if(root) decorate(root);
  }
  if(document.body){
    var observer=new MutationObserver(scan);
    observer.observe(document.body,{childList:true,subtree:true});
    scan();
  }else{
    document.addEventListener("DOMContentLoaded",function(){
      var observer=new MutationObserver(scan);
      observer.observe(document.body,{childList:true,subtree:true});
      scan();
    },{once:true});
  }
  console.info("[HalDo v163] Welcome Motion bereit; Original logo.png bleibt erhalten.");
})(window,document);
