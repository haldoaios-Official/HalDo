(function(){
'use strict';
var H=window.HalDo=window.HalDo||{};
if(!H.Win||!H.Anatomy3D||H.AnatomySkeleton)return;

var CATALOG_URL='./models/skeleton-catalog.json';
var SOURCE_URL='https://github.com/yamz8/human-body-simulator/blob/main/public/models/overview-skeleton.glb';
var LICENSE_URL='https://creativecommons.org/licenses/by-sa/4.0/legalcode';
var ANNOTATION_TEMPLATE_URL='./models/registration/skull-c1-landmark-annotations.template.json';
var REGIONAL_LANDMARK_PLAN_URL='./models/registration/adult-male-regional-joint-landmark-plan.json';
var BOUNDARY_COMPONENT_EVIDENCE_URL='./HalDo/apps/anatomy/models/registration/boundary-component-coordinate-evidence.json';
var BOUNDARY_COMPONENT_EVIDENCE_GIT_BLOB_SHA='4bfff0ce3e990dfd0ac47e6bbe58e494eadcfcfd';
var mountedInstances=new WeakMap();
function unmount(root){
 if(!root)return false;
 var cleanup=mountedInstances.get(root);
 if(typeof cleanup!=='function')return false;
 cleanup();
 return true;
}
var MESH_INTERSECTION_WITNESSES=[
 {id:'left-distal-tibia-fibula-region',label:'Links distaler Tibia/Fibula-Bereich · geometrischer Kandidat',assets:[{id:'left_tibia',fileSha:'3553f49a074ab5d7ab63f4ea7d40f14f6d74dca1'},{id:'left_fibula',fileSha:'00ae5b0f862187a81e17e261bab2ae4d98bc1881'}],coordinate:[0.09023130113759043,0.08575364215158157,-0.04946540582480759],edgeTriangleIndex:307,edgeIndex:2,faceTriangleIndex:22,segmentT:0.6306004868702697,faceBarycentric:[0.05257300826242506,0.7834445807453788,0.16398241099219613],edgeTriangleVerticesSourceFrame:[[0.08793152868747711,0.08533255755901337,-0.0555468425154686],[0.08286766707897186,0.0832061767578125,-0.056642916053533554],[0.09415723383426666,0.08647247403860092,-0.0390838086605072]],edgeSegmentVerticesSourceFrame:[[0.09415723383426666,0.08647247403860092,-0.0390838086605072],[0.08793152868747711,0.08533255755901337,-0.0555468425154686]],faceTriangleVerticesSourceFrame:[[0.09547737240791321,0.12088800966739655,-0.044186871498823166],[0.09000486135482788,0.08389912545681,-0.04867037385702133],[0.08963124454021454,0.08334967494010925,-0.054956067353487015]],color:0xffc857},
 {id:'right-distal-tibia-fibula-region',label:'Rechts distaler Tibia/Fibula-Bereich · geometrischer Kandidat',assets:[{id:'right_tibia',fileSha:'4224bd8f69d43a22bddffce4998630d68f73429a'},{id:'right_fibula',fileSha:'21a81f8463e3109e5838d1475d29721f1ef3ff71'}],coordinate:[-0.09023130113759043,0.08575364215158157,-0.04946540582480759],edgeTriangleIndex:307,edgeIndex:2,faceTriangleIndex:22,segmentT:0.6306004868702697,faceBarycentric:[0.05257300826242506,0.7834445807453788,0.16398241099219613],edgeTriangleVerticesSourceFrame:[[-0.08793152868747711,0.08533255755901337,-0.0555468425154686],[-0.08286766707897186,0.0832061767578125,-0.056642916053533554],[-0.09415723383426666,0.08647247403860092,-0.0390838086605072]],edgeSegmentVerticesSourceFrame:[[-0.09415723383426666,0.08647247403860092,-0.0390838086605072],[-0.08793152868747711,0.08533255755901337,-0.0555468425154686]],faceTriangleVerticesSourceFrame:[[-0.09547737240791321,0.12088800966739655,-0.044186871498823166],[-0.09000486135482788,0.08389912545681,-0.04867037385702133],[-0.08963124454021454,0.08334967494010925,-0.054956067353487015]],color:0x65e6ff},
 {id:'left-ankle',label:'Links Sprunggelenkbereich · geometrischer Mesh-Kandidat',assets:[{id:'left_talus',fileSha:'9eccf72db22158a320fb350c2a61cd49ac55d8b4'},{id:'left_tibia',fileSha:'3553f49a074ab5d7ab63f4ea7d40f14f6d74dca1'}],coordinate:[0.08439916930556154,0.08481258037649884,-0.045735047325706754],edgeTriangleIndex:950,edgeIndex:0,faceTriangleIndex:305,segmentT:0.9351089778440446,faceBarycentric:[0.17767555668303875,0.48279618541927005,0.3395282578976912],edgeTriangleVerticesSourceFrame:[[0.07955960929393768,0.08450034260749817,-0.04266589134931564],[0.08473500609397888,0.08483424782752991,-0.045948028564453125],[0.08068917691707611,0.0844506174325943,-0.03993077948689461]],edgeSegmentVerticesSourceFrame:[[0.07955960929393768,0.08450034260749817,-0.04266589134931564],[0.08473500609397888,0.08483424782752991,-0.045948028564453125]],faceTriangleVerticesSourceFrame:[[0.07942599058151245,0.08706435561180115,-0.03820694610476494],[0.09117591381072998,0.08552984893321991,-0.04243779182434082],[0.07736536860466003,0.08261429518461227,-0.054363083094358444]],color:0xff8a65},
 {id:'right-ankle',label:'Rechts Sprunggelenkbereich · geometrischer Mesh-Kandidat',assets:[{id:'right_talus',fileSha:'619f480f1cacf4764c5303ea7e098f7cef9b5608'},{id:'right_tibia',fileSha:'4224bd8f69d43a22bddffce4998630d68f73429a'}],coordinate:[-0.08480648721436093,0.0846346569359897,-0.046328333373369994],edgeTriangleIndex:819,edgeIndex:1,faceTriangleIndex:305,segmentT:0.9128844676966011,faceBarycentric:[0.11194457173320382,0.5220969235761255,0.3659585046906707],edgeTriangleVerticesSourceFrame:[[-0.08330351114273071,0.08371533453464508,-0.04885008931159973],[-0.0855555385351181,0.08254314213991165,-0.050313550978899],[-0.08473500609397888,0.08483424782752991,-0.045948028564453125]],edgeSegmentVerticesSourceFrame:[[-0.0855555385351181,0.08254314213991165,-0.050313550978899],[-0.08473500609397888,0.08483424782752991,-0.045948028564453125]],faceTriangleVerticesSourceFrame:[[-0.07942599058151245,0.08706435561180115,-0.03820694610476494],[-0.09117591381072998,0.08552984893321991,-0.04243779182434082],[-0.07736536860466003,0.08261429518461227,-0.054363083094358444]],color:0xc6a0ff}
];
var ATTRIBUTION_URL='https://anatomytool.org/open3dmodel-create';
var DECODER_URL='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/';
var REGIONS={
  skull:{label:'Unterkiefer · Körperrahmen',icon:'💀'},
  spine:{label:'Wirbelsäule',icon:'🦴'},
  thorax:{label:'Brustkorb',icon:'🫁'},
  shoulder:{label:'Schultergürtel',icon:'🦴'},
  arm:{label:'Arme',icon:'💪'},
  hand:{label:'Hände',icon:'✋'},
  pelvis:{label:'Becken',icon:'🦴'},
  leg:{label:'Beine',icon:'🦵'},
  foot:{label:'Füße',icon:'🦶'}
};
var ANATOMY_COLOR_PALETTES={
 region:{skull:0xffd18a,spine:0x8bc4ff,thorax:0xff9f9f,shoulder:0x7fe3d0,arm:0x94d7a3,hand:0xc49aff,pelvis:0xffc46b,leg:0xff88a8,foot:0x9bafff},
 pastel:{skull:0xf2d9b8,spine:0xb8d9f5,thorax:0xf2c3c3,shoulder:0xb9e8dc,arm:0xc7e6cb,hand:0xd9caf2,pelvis:0xf0d4a0,leg:0xe9bfd0,foot:0xcbd8f5},
 contrast:{skull:0xffa500,spine:0x168cff,thorax:0xe64b4b,shoulder:0x00bfa5,arm:0x16a34a,hand:0x9d4edd,pelvis:0xf59e0b,leg:0xdb2777,foot:0x4f46e5}
};
var BASE_NAMES={
  skull:'Schädel',mandible:'Unterkiefer',sacrum:'Kreuzbein',coccyx:'Steißbein',
  sternum:'Brustbein',left_coxal:'Linkes Hüftbein',right_coxal:'Rechtes Hüftbein',
  left_clavicle:'Linkes Schlüsselbein',right_clavicle:'Rechtes Schlüsselbein',
  left_scapula:'Linkes Schulterblatt',right_scapula:'Rechtes Schulterblatt',
  left_humerus:'Linker Oberarmknochen',right_humerus:'Rechter Oberarmknochen',
  left_radius:'Linke Speiche',right_radius:'Rechte Speiche',
  left_ulna:'Linke Elle',right_ulna:'Rechte Elle',
  left_femur:'Linker Oberschenkelknochen',right_femur:'Rechter Oberschenkelknochen',
  left_tibia:'Linkes Schienbein',right_tibia:'Rechtes Schienbein',
  left_fibula:'Linkes Wadenbein',right_fibula:'Rechtes Wadenbein',
  left_patella:'Linke Kniescheibe',right_patella:'Rechte Kniescheibe',
  left_calcaneus:'Linkes Fersenbein',right_calcaneus:'Rechtes Fersenbein',
  left_talus:'Linkes Sprungbein',right_talus:'Rechtes Sprungbein',
  left_navicular:'Linkes Kahnbein (Fuß)',right_navicular:'Rechtes Kahnbein (Fuß)',
  left_cuboid:'Linkes Würfelbein',right_cuboid:'Rechtes Würfelbein'
};
function escapeHtml(value){
 return String(value==null?'':value).replace(/[&<>"']/g,function(ch){
  return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch];
 });
}
function displayName(entry){
 var id=entry.id;
 if(BASE_NAMES[id])return BASE_NAMES[id];
 var side=id.indexOf('left_')===0?'links':id.indexOf('right_')===0?'rechts':'';
 var clean=id.replace(/^(left|right)_/,'');
 var match;
 if(clean==='c1_atlas')return 'Halswirbel C1 (Atlas)';
 if((match=clean.match(/^c([2-7])$/)))return 'Halswirbel C'+match[1];
 if((match=clean.match(/^t(1[0-2]|[1-9])$/)))return 'Brustwirbel T'+match[1];
 if((match=clean.match(/^l([1-5])$/)))return 'Lendenwirbel L'+match[1];
 if((match=clean.match(/^rib_(1[0-2]|[1-9])$/)))return 'Rippe '+match[1]+' '+side;
 if((match=clean.match(/^(digit|toe)_([1-5])_(proximal|middle|distal)$/))){
  var kind=match[1]==='digit'?'Finger':'Zehe';
  var part={proximal:'Grundglied',middle:'Mittelglied',distal:'Endglied'}[match[3]];
  return kind+' '+match[2]+' · '+part+' '+side;
 }
 if((match=clean.match(/^metacarpal_([1-5])$/)))return 'Mittelhandknochen '+match[1]+' '+side;
 if((match=clean.match(/^metatarsal_([1-5])$/)))return 'Mittelfußknochen '+match[1]+' '+side;
 var words={
  calcaneus:'Fersenbein',capitate:'Kopfbein',clavicle:'Schlüsselbein',coxal:'Hüftbein',
  cuboid:'Würfelbein',femur:'Oberschenkelknochen',fibula:'Wadenbein',hamate:'Hakenbein',
  humerus:'Oberarmknochen',intermediate_cuneiform:'Mittleres Keilbein',lateral_cuneiform:'Laterales Keilbein',
  lunate:'Mondbein',medial_cuneiform:'Mediales Keilbein',navicular:'Kahnbein',patella:'Kniescheibe',
  pisiform:'Erbsenbein',radius:'Speiche',scaphoid:'Kahnbein (Hand)',scapula:'Schulterblatt',
  talus:'Sprungbein',tibia:'Schienbein',trapezium:'Großes Vieleckbein',trapezoid:'Kleines Vieleckbein',
  triquetrum:'Dreiecksbein',ulna:'Elle'
 };
 var translated=words[clean]||clean.replace(/_/g,' ');
 return (translated+(side?' '+side:'')).replace(/\b\w/g,function(ch){return ch.toUpperCase();});
}
function uid(){return 'haldo-skeleton-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);}
function readSavedColorPalette(){
 try{
  var saved=window.localStorage.getItem('haldo_anatomy_color_palette_v2');
  if(saved==='source'||ANATOMY_COLOR_PALETTES[saved])return saved;
  // Preserve a previously chosen color mode, but do not migrate an old
  // Originalmaterial choice into the new colourful default.
  var previous=window.localStorage.getItem('haldo_anatomy_color_palette_v1');
  return previous&&previous!=='source'&&ANATOMY_COLOR_PALETTES[previous]?previous:'region';
 }catch(_){return 'region';}
}
function notify(message,type){
 try{H.Toast&&H.Toast.show&&H.Toast.show(message,3200,type||'info');}catch(_){console.info('[HalDo Anatomy]',message);}
}
function open(existingRoot){
 if(existingRoot&&existingRoot.nodeType===1&&existingRoot.isConnected){
  if(typeof existingRoot.__haldoAnatomyTeardown==='function')existingRoot.__haldoAnatomyTeardown();
  unmount(existingRoot);
  existingRoot.className='hsa-root';
  existingRoot.dataset.haldoAnatomyMode='skeleton';
  existingRoot.innerHTML='<div class="hsa-loading">Farbige Anatomie wird vorbereitet …</div>';
  mount(existingRoot);
  return true;
 }
 if(!H.Win||typeof H.Win.open!=='function'){
  notify('HalDo Fensterverwaltung ist nicht verfügbar.','error');
  return false;
 }
 var rootId=uid();
 var markup='<div id="'+rootId+'" class="hsa-root"><div class="hsa-loading">Farbige Anatomie wird vorbereitet …</div></div>';
 var viewportWidth=Math.max(360,window.innerWidth||1366);
 var viewportHeight=Math.max(420,window.innerHeight||768);
 var windowWidth=Math.min(1760,Math.max(320,viewportWidth-28));
 var windowHeight=Math.min(1320,Math.max(300,viewportHeight-92));
 H.Win.open('🎨 Farbige Anatomie Pro Max Professionell · 3D-Referenzen',markup,{w:windowWidth,h:windowHeight});
 /* Win.open appends the window synchronously. Mount the real viewer immediately
    after the root exists instead of leaving a placeholder behind a timer.
    This also keeps an optional display adapter out of the app's startup path. */
 var root=document.getElementById(rootId);
 if(!root||!root.isConnected){
  notify('Das Anatomie-Fenster wurde geöffnet, aber sein Arbeitsbereich konnte nicht eingebunden werden.','error');
  return false;
 }
 root.dataset.haldoAnatomyMode='skeleton';
 // Give Anatomy the full available workspace by default. The shared
 // Experience settings remain user-editable and saved per-app choices still apply.
 var ownerWindow=root.closest('.win-pro,.window');
 var experience=H.Experience;
 try{
  if(ownerWindow&&experience&&typeof experience.bindWindow==='function'){
   experience.bindWindow(ownerWindow,'anatomy');
   var appSettings=typeof experience.getAppSettings==='function'
    ?experience.getAppSettings('anatomy'):null;
   if(appSettings&&appSettings.windowFill==='global'&&typeof experience.setAppSettings==='function'){
    experience.setAppSettings('anatomy',{windowFill:'focus'});
   }
  }
 }catch(error){
  console.warn('[HalDo Anatomy] Shared window appearance could not be applied; continuing with the real 3D workspace.',error);
 }
 mount(root);
 return true;
}
function mount(root){
 var state={
  disposed:false,renderer:null,scene:null,camera:null,controls:null,loader:null,draco:null,
  frame:0,resizeObserver:null,resizeHandler:null,mutationObserver:null,requests:new Set(),
  assembly:null,regionGroups:{},localSkullGroup:null,localFrameActive:false,localPelvisGroup:null,localPelvisActive:false,localPelvisLoaded:false,localPelvisLoadPromise:null,localPelvisTransformSignature:null,regionVisibilityBeforeLocal:null,
  meshes:[],meshesByPart:new Map(),runtimeSourceAssociations:new WeakMap(),entries:[],catalog:null,rootHandlers:[],
  selectedId:null,isolatedId:null,colorPalette:readSavedColorPalette(),loaded:0,failed:[],rendererReady:false,
  annotationDoc:null,annotationMode:null,annotationLastCapture:null,
  regionalPlan:null,regionalLandmarks:[],regionalObservations:[],regionalAnnotationCaptureLandmarkId:null,regionalPatchCaptureActive:false,regionalImportInProgress:false,
  intersectionWitnessGroup:null,intersectionWitnessVisible:false,intersectionWitnessFocusId:null,
  boundaryComponentGroup:null,boundaryComponentVisible:false,boundaryComponentRecords:[],boundaryComponentEvidence:null,
  boundaryCameraFocused:false,boundaryCameraFocusIds:[]
 };
 function addRootListener(type,handler){root.addEventListener(type,handler);state.rootHandlers.push([type,handler]);}
 var style='<style>'+
 '.hsa-root{height:100%;min-height:570px;display:flex;flex-direction:column;gap:9px;color:var(--text,#eaf7ff);font:12px/1.45 system-ui,sans-serif;box-sizing:border-box;overflow:hidden}'+
 '.hsa-root *{box-sizing:border-box}.hsa-hero{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:12px 14px;border:1px solid rgba(0,229,255,.25);border-radius:13px;background:linear-gradient(110deg,rgba(0,229,255,.1),rgba(180,120,255,.1))}.hsa-hero strong{font-size:15px}.hsa-personal-profile{display:flex;align-items:center;gap:10px;padding:8px;border:1px solid rgba(244,210,138,.34);border-radius:11px;background:linear-gradient(115deg,rgba(0,229,255,.09),rgba(180,120,255,.11),rgba(244,210,138,.09))}.hsa-personal-profile img{width:66px;height:88px;flex:0 0 66px;object-fit:cover;object-position:center 22%;border-radius:9px;border:1px solid rgba(0,229,255,.48);box-shadow:0 0 16px rgba(0,180,255,.16)}.hsa-personal-profile div{display:flex;flex-direction:column;gap:4px;min-width:0}.hsa-personal-profile strong{font-size:11px;color:#ffe4a8}.hsa-personal-profile small{font-size:9px;line-height:1.4;opacity:.72}.hsa-muted{font-size:10px;opacity:.7}.hsa-status{padding:5px 8px;border:1px solid rgba(255,200,90,.32);background:rgba(255,190,70,.1);border-radius:9px;font-size:10px;white-space:normal}.hsa-status.ok{color:#8ef5bd;border-color:rgba(60,220,140,.35);background:rgba(50,200,130,.09)}.hsa-status.bad{color:#ffabb2;border-color:rgba(255,90,110,.4);background:rgba(255,60,90,.09)}'+
 '.hsa-toolbar{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.hsa-toolbar input{flex:1;min-width:170px}.hsa-root input[type=search],.hsa-root input[type=text],.hsa-root select{min-height:36px;padding:8px 10px;background:rgba(0,10,25,.75);border:1px solid rgba(0,229,255,.25);border-radius:9px;color:inherit;font:inherit}.hsa-btn{min-height:35px;padding:7px 10px;border-radius:9px;border:1px solid rgba(0,229,255,.3);background:rgba(0,229,255,.08);color:inherit;cursor:pointer;font:inherit}.hsa-btn.primary{background:linear-gradient(120deg,rgba(0,180,220,.3),rgba(140,90,220,.27));border-color:rgba(0,229,255,.5)}.hsa-btn:disabled{opacity:.45;cursor:not-allowed}'+
 '.hsa-layout{display:grid;grid-template-columns:270px minmax(0,1fr);gap:10px;flex:1;min-height:0}.hsa-layout.hsa-has-boundary-details{grid-template-columns:270px minmax(300px,1fr) minmax(300px,380px)}.hsa-side{display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden}.hsa-panel{border:1px solid rgba(0,229,255,.18);background:rgba(0,16,36,.42);border-radius:11px;padding:10px;min-height:0}.hsa-panel h3{margin:0 0 7px;font-size:11px}.hsa-regions{display:grid;grid-template-columns:1fr 1fr;gap:4px}.hsa-region{display:flex;align-items:center;gap:5px;font-size:10px;padding:4px;border-radius:7px;background:rgba(255,255,255,.035)}.hsa-region input{margin:0;accent-color:#00d9ff}.hsa-parts{overflow:auto;flex:1;min-height:100px}.hsa-part{display:flex;width:100%;flex-direction:column;gap:1px;text-align:left;padding:6px 7px;margin:2px 0;border-radius:7px;border:1px solid transparent;background:transparent;color:inherit;cursor:pointer}.hsa-part:hover,.hsa-part.active{background:rgba(0,210,255,.1);border-color:rgba(0,210,255,.3)}.hsa-part small{opacity:.63;font-size:9px}.hsa-stage{position:relative;min-width:0;min-height:0;border:1px solid rgba(0,229,255,.24);border-radius:12px;overflow:hidden;background:radial-gradient(ellipse at 50% 45%,rgba(0,75,120,.2),rgba(0,4,16,.96) 68%)}.hsa-stage-source-toggle{position:absolute;z-index:8;top:10px;right:10px;display:flex;align-items:center;gap:7px;max-width:calc(100% - 20px);padding:8px 10px;border:1px solid rgba(0,229,255,.35);border-radius:9px;background:rgba(0,8,18,.88);color:var(--text,#eaf7ff);font-size:10px;cursor:pointer;backdrop-filter:blur(8px);pointer-events:auto}.hsa-stage-source-toggle.hsa-pelvis-source-toggle{top:52px}.hsa-stage-source-toggle input{margin:0;accent-color:#00d9ff;flex:0 0 auto}.hsa-stage-source-toggle span{line-height:1.35}.hsa-stage canvas{display:block;width:100%;height:100%}.hsa-progress{position:absolute;left:10px;right:10px;bottom:10px;padding:7px 9px;border-radius:8px;background:rgba(0,0,0,.72);border:1px solid rgba(0,229,255,.2);font-size:10px;pointer-events:none}.hsa-selection{display:flex;gap:9px;justify-content:space-between;align-items:center;flex-wrap:wrap;border:1px solid rgba(0,229,255,.18);background:rgba(0,16,36,.42);border-radius:10px;padding:8px 10px}.hsa-selection b{font-size:11px}.hsa-local-source{margin-top:9px;padding-top:8px;border-top:1px solid rgba(255,255,255,.1)}.hsa-local-toggle{margin-top:5px}.hsa-credit{font-size:9px;opacity:.72}.hsa-credit a{color:#76eaff}.hsa-disclaimer{padding:8px 10px;border:1px solid rgba(255,190,70,.2);background:rgba(255,180,50,.05);border-radius:9px;font-size:9px;opacity:.85}'+
'.hsa-landmark-editor{border:1px solid rgba(0,229,255,.28);background:rgba(0,14,32,.72);border-radius:11px;padding:11px;display:flex;flex-direction:column;gap:8px}.hsa-landmark-editor[hidden]{display:none}.hsa-landmark-editor h3{margin:0;font-size:12px}.hsa-landmark-note{font-size:10px;opacity:.8}.hsa-landmark-grid{display:grid;grid-template-columns:repeat(4,minmax(130px,1fr));gap:7px}.hsa-landmark-field{display:flex;flex-direction:column;gap:3px;min-width:0;font-size:10px}.hsa-landmark-field input,.hsa-landmark-field select{width:100%;min-width:0;min-height:32px;padding:6px 8px;border:1px solid rgba(0,229,255,.25);border-radius:7px;background:rgba(0,7,20,.85);color:inherit;font:inherit}.hsa-landmark-check{display:flex;align-items:center;gap:6px;font-size:10px}.hsa-landmark-check input{margin:0}.hsa-landmark-actions{display:flex;gap:6px;flex-wrap:wrap}.hsa-landmark-status{padding:7px 9px;border-radius:8px;background:rgba(0,180,220,.08);border:1px solid rgba(0,229,255,.18);font-size:10px}.hsa-landmark-status.bad{color:#ffabb2;border-color:rgba(255,90,110,.4);background:rgba(255,60,90,.09)}.hsa-landmark-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;font-size:9px}.hsa-landmark-summary>div{padding:6px;border-radius:7px;background:rgba(255,255,255,.035);overflow-wrap:anywhere}.hsa-landmark-summary code{font-size:9px;white-space:normal;overflow-wrap:anywhere}.hsa-landmark-import{display:none!important}.hsa-landmark-editor:not([hidden]){max-height:210px;overflow:auto;flex:0 1 210px;min-height:0}.hsa-landmark-editor:not([hidden])+.hsa-layout{min-height:280px}.hsa-landmark-editor:not([hidden])+.hsa-layout .hsa-stage{min-height:260px}.hsa-regional-editor:not([hidden])+.hsa-layout{min-height:280px}.hsa-regional-editor:not([hidden])+.hsa-layout .hsa-stage{min-height:260px}.hsa-regional-editor .hsa-landmark-summary{grid-template-columns:repeat(4,minmax(0,1fr))}@media(max-width:900px){.hsa-landmark-grid{grid-template-columns:repeat(2,minmax(130px,1fr))}}@media(max-width:650px){.hsa-landmark-grid,.hsa-landmark-summary{grid-template-columns:1fr}.hsa-regional-editor .hsa-landmark-summary{grid-template-columns:repeat(2,minmax(0,1fr))}}'+
 ' @media(max-width:1100px){.hsa-layout.hsa-has-boundary-details{grid-template-columns:210px minmax(260px,1fr) minmax(250px,.9fr)}}@media(max-width:850px){.hsa-layout{grid-template-columns:210px minmax(0,1fr)}.hsa-layout.hsa-has-boundary-details{grid-template-columns:210px minmax(260px,1fr) minmax(240px,.85fr)}.hsa-regions{grid-template-columns:1fr}}@media(max-width:650px){.hsa-root{min-height:680px}.hsa-layout{grid-template-columns:1fr;grid-template-rows:auto minmax(280px,1fr)}.hsa-layout.hsa-has-boundary-details{grid-template-columns:1fr;grid-template-rows:auto minmax(280px,1fr) auto}.hsa-boundary-details{max-height:220px}.hsa-side{max-height:210px}.hsa-parts{max-height:100px}.hsa-regions{grid-template-columns:repeat(3,1fr)}.hsa-stage{min-height:300px}.hsa-hero{flex-direction:column}}'+
 '.hsa-boundary-details{position:relative;z-index:1;min-width:0;min-height:0;max-height:100%;overflow:auto;align-self:stretch;padding:10px;border:1px solid rgba(255,200,87,.45);border-radius:11px;background:rgba(0,8,20,.94);box-shadow:0 12px 30px rgba(0,0,0,.4);backdrop-filter:blur(10px);font-size:10px}.hsa-boundary-details[hidden]{display:none!important}.hsa-boundary-details-heading{display:flex;align-items:center;justify-content:space-between;gap:8px;position:sticky;top:-10px;padding:2px 0 8px;background:rgba(0,8,20,.97);font-size:11px}.hsa-boundary-details-heading span{opacity:.7}.hsa-boundary-details-list{display:flex;flex-direction:column;gap:7px}.hsa-boundary-detail{padding:7px;border:1px solid rgba(255,200,87,.2);border-radius:8px;background:rgba(255,255,255,.035);overflow-wrap:anywhere}.hsa-boundary-detail-title{font-weight:700;color:#ffd98b;margin-bottom:4px}.hsa-boundary-detail-line{margin-top:3px;opacity:.9}.hsa-boundary-detail-line b{color:#a7eaff;font-weight:600}.hsa-boundary-detail-positions{white-space:normal;overflow-wrap:anywhere;line-height:1.55}.hsa-boundary-details-warning{margin-top:8px;padding-top:7px;border-top:1px solid rgba(255,190,70,.2);font-size:9px;color:#ffd98b;opacity:.9}'+
 '.hsa-root{height:100%;min-height:0;container-type:inline-size}.hsa-layout,.hsa-layout.hsa-has-boundary-details{display:grid;grid-template-columns:minmax(215px,215px) minmax(0,1fr) minmax(250px,250px);grid-template-areas:"tools stage info";gap:9px;flex:1;min-height:0;overflow:hidden}.hsa-side{grid-area:tools;display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0;max-height:100%;overflow:auto}.hsa-stage{grid-area:stage;min-width:0;min-height:0;width:100%;height:100%}.hsa-inspector{grid-area:info;display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0;max-height:100%;overflow:auto}.hsa-inspector>.hsa-hero{display:flex;flex-direction:column;align-items:stretch;gap:7px;padding:9px 10px}.hsa-inspector>.hsa-hero strong{font-size:12px;line-height:1.35;overflow-wrap:anywhere}.hsa-inspector>.hsa-hero .hsa-status{align-self:flex-start;max-width:100%;white-space:normal}.hsa-inspector .hsa-selection{display:flex;flex-direction:column;align-items:stretch;gap:8px}.hsa-inspector .hsa-selection .hsa-toolbar{display:grid;grid-template-columns:1fr 1fr}.hsa-inspector .hsa-disclaimer{margin-top:auto}.hsa-control-panel{display:flex;flex-direction:column;gap:8px;flex:0 0 auto}.hsa-control-panel h3{margin:0;font-size:12px}.hsa-ai-assistant{display:flex;flex-direction:column;gap:6px;min-height:0;flex:0 0 auto}.hsa-ai-assistant h3{margin:0;font-size:12px}.hsa-ai-status{font-size:9px;line-height:1.35;opacity:.82}.hsa-ai-log{display:flex;flex-direction:column;gap:5px;max-height:150px;min-height:58px;overflow:auto;padding:5px;border:1px solid rgba(0,229,255,.15);border-radius:8px;background:rgba(0,5,18,.48)}.hsa-ai-message{padding:6px 7px;border-radius:7px;background:rgba(255,255,255,.045);font-size:10px;line-height:1.4;overflow-wrap:anywhere;white-space:pre-wrap}.hsa-ai-message.user{border-left:2px solid #00d9ff}.hsa-ai-message.assistant{border-left:2px solid #b478ff}.hsa-ai-input{min-width:0;width:100%;min-height:52px;max-height:110px;resize:vertical;padding:7px 8px;border:1px solid rgba(0,229,255,.24);border-radius:8px;background:rgba(0,8,22,.86);color:inherit;font:inherit;font-size:10px}.hsa-ai-actions{display:grid;grid-template-columns:1fr 1fr;gap:5px}.hsa-ai-actions .hsa-btn{min-width:0;padding:6px 5px;font-size:9px;white-space:normal}.hsa-ai-disclaimer{font-size:9px;opacity:.72;line-height:1.35}.hsa-ai-message button{margin-top:5px;min-height:25px;padding:3px 6px;font-size:9px}.hsa-control-panel .hsa-search{width:100%;min-width:0;flex:0 0 auto}.hsa-color-picker{display:flex;flex-direction:column;gap:4px;font-size:10px;font-weight:650}.hsa-color-picker select{width:100%;min-width:0;min-height:32px;padding:5px 7px;font-size:10px}.hsa-color-picker option{background:#071526;color:#eaf7ff}.hsa-tool-primary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}.hsa-tool-primary .hsa-btn{min-width:0;padding:7px 8px;white-space:normal}.hsa-advanced-toolset{border:1px solid rgba(0,229,255,.16);border-radius:9px;background:rgba(0,10,26,.42);padding:7px}.hsa-advanced-toolset summary{cursor:pointer;font-weight:700;font-size:10px;padding:3px 2px}.hsa-advanced-toolset .hsa-toolbar{display:grid;grid-template-columns:1fr;gap:6px;margin-top:7px}.hsa-advanced-toolset .hsa-btn,.hsa-advanced-toolset select{width:100%;min-width:0;white-space:normal}.hsa-workspace-actions{display:grid;grid-template-columns:1fr 1fr;gap:5px}.hsa-workspace-actions .hsa-btn{min-width:0;padding:6px 7px;font-size:10px}.hsa-landmark-editor:not([hidden]),.hsa-regional-editor:not([hidden]){max-height:230px;min-height:0;flex:0 0 auto;overflow:auto}.hsa-boundary-details{grid-area:unset;max-height:45%;flex:0 0 180px;min-height:180px;overflow:auto}.hsa-rail-toggle{position:absolute;z-index:12;top:50%;transform:translateY(-50%);writing-mode:vertical-rl;min-height:88px;padding:10px 6px;border:1px solid rgba(0,229,255,.55);border-radius:9px;background:rgba(0,10,24,.88);color:var(--text,#eaf7ff);font:10px/1.2 system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(8px)}.hsa-rail-toggle-left{left:5px}.hsa-rail-toggle-right{right:5px}.hsa-layout.hsa-panels-swapped{grid-template-areas:"info stage tools"}.hsa-layout.hsa-tools-collapsed{grid-template-columns:0 minmax(0,1fr) minmax(250px,250px)}.hsa-layout.hsa-tools-collapsed>.hsa-side{display:none}.hsa-layout.hsa-info-collapsed{grid-template-columns:minmax(215px,215px) minmax(0,1fr) 0}.hsa-layout.hsa-info-collapsed>.hsa-inspector{display:none}.hsa-layout.hsa-panels-swapped.hsa-tools-collapsed{grid-template-columns:minmax(250px,250px) minmax(0,1fr) 0}.hsa-layout.hsa-panels-swapped.hsa-info-collapsed{grid-template-columns:0 minmax(0,1fr) minmax(215px,215px)}.hsa-layout.hsa-panels-swapped.hsa-tools-collapsed.hsa-info-collapsed{grid-template-columns:0 minmax(0,1fr) 0}.hsa-root .hsa-hero{padding:8px 11px}.hsa-root .hsa-hero strong{font-size:13px}@container (max-width:1050px){.hsa-layout,.hsa-layout.hsa-has-boundary-details{grid-template-columns:minmax(190px,200px) minmax(0,1fr);grid-template-areas:"tools stage" "info info";grid-template-rows:minmax(0,1fr) auto}.hsa-inspector{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));max-height:160px;overflow:auto}.hsa-inspector .hsa-disclaimer{margin-top:0}.hsa-side{max-height:100%}.hsa-layout.hsa-panels-swapped{grid-template-areas:"stage tools" "info info"}}@container (max-width:720px){.hsa-layout,.hsa-layout.hsa-has-boundary-details{grid-template-columns:minmax(0,1fr);grid-template-areas:"stage" "tools" "info";grid-template-rows:minmax(320px,1fr) auto auto;overflow:auto}.hsa-side{max-height:250px}.hsa-parts{max-height:145px}.hsa-inspector{display:flex;max-height:230px}.hsa-stage{min-height:320px}.hsa-rail-toggle{min-height:72px}.hsa-layout.hsa-panels-swapped{grid-template-areas:"stage" "info" "tools"}}@media(max-width:650px){.hsa-root{min-height:0}.hsa-layout,.hsa-layout.hsa-has-boundary-details{grid-template-columns:minmax(0,1fr);grid-template-areas:"stage" "tools" "info";grid-template-rows:minmax(320px,1fr) auto auto}.hsa-side{max-height:250px}.hsa-inspector{display:flex;max-height:230px}.hsa-stage{min-height:320px}.hsa-parts{max-height:145px}}'+
 '</style>';
 root.innerHTML=style+
 '<div class="hsa-hero"><div><strong>🎨 Farbige Anatomie Pro Max Professionell</strong><div class="hsa-muted">Farbige 3D-Anatomie-Referenz · 178 GLB-Teile im Körperreferenzrahmen · 1 separate Schädelquelle · Längeneinheit: m nach glTF 2.0 §3.4 (Formatvertrag, keine Größenkalibrierung)</div><div class="hsa-credit">Quelle: <a href="'+SOURCE_URL+'" target="_blank" rel="noopener noreferrer">Open3Dmodel · overview-skeleton.glb</a> · <a href="'+ATTRIBUTION_URL+'" target="_blank" rel="noopener noreferrer">Attribution / AnatomyTool</a> · Lizenz: <a href="'+LICENSE_URL+'" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></div></div><span class="hsa-status" data-hsa-status>Prüfe Modellkatalog …</span></div>'+
 '<div class="hsa-toolbar"><input type="search" data-hsa-search placeholder="Strukturen suchen, z. B. Femur, Rippe, Atlas …" aria-label="Strukturen suchen"><button type="button" class="hsa-btn" data-hsa-reset>Ansicht zurücksetzen</button><button type="button" class="hsa-btn" data-hsa-show-all>Alle Teile zeigen</button><button type="button" class="hsa-btn" data-hsa-fullscreen>Vollbild</button><button type="button" class="hsa-btn primary" data-hsa-single title="Human-Atlas-Profile mit männlichen 15 Quellsystemen und weiblichen 17 Basisgruppen öffnen">Human-Atlas-Profile öffnen</button><button type="button" class="hsa-btn" data-hsa-landmarks>Schädel–C1 Landmarken</button><button type="button" class="hsa-btn" data-hsa-regional-landmarks disabled>36 regionale Landmarken</button><button type="button" class="hsa-btn" data-hsa-intersection-witnesses aria-pressed="false" title="Vier geometrische Vollmesh-Schnittzeugen; Markierung ist kein anatomischer Gelenkpunkt">Schnittzeugen anzeigen (4)</button><button type="button" class="hsa-btn" data-hsa-boundary-components aria-pressed="false" disabled title="Grenzkomponenten werden erst nach exakter Laufzeit-Koordinatenprüfung freigegeben">Grenzkomponenten prüfen (4)</button><button type="button" class="hsa-btn" data-hsa-boundary-focus aria-pressed="false" disabled title="Kamerafokus auf sichtbare, quellgeprüfte POSITION-Randpunkte; verändert keine Mesh-Koordinaten">Randpunkte fokussieren</button></div>'+
 '<div class="hsa-toolbar" data-hsa-witness-focus-controls><label class="hsa-focus-label">Mesh-Paar <select data-hsa-witness-focus-select aria-label="Geometrisches Mesh-Paar auswählen"><option value="">Mesh-Paar wählen …</option><option value="left-distal-tibia-fibula-region">Links · distal · Tibia / Fibula</option><option value="right-distal-tibia-fibula-region">Rechts · distal · Tibia / Fibula</option><option value="left-ankle">Links · Sprunggelenkbereich · Tibia / Talus</option><option value="right-ankle">Rechts · Sprunggelenkbereich · Tibia / Talus</option></select></label><button type="button" class="hsa-btn primary" data-hsa-witness-focus disabled>Mesh-Paar fokussieren</button><button type="button" class="hsa-btn" data-hsa-witness-focus-clear disabled>Fokus beenden</button><span class="hsa-muted" data-hsa-witness-focus-status>Einzelansicht: beide Original-Meshes · keine Transformation</span></div>'+
 '<section class="hsa-landmark-editor" data-hsa-landmark-editor hidden><div><h3>Manuelle Landmark-Aufnahme · keine automatische Registrierung</h3><div class="hsa-landmark-note">Erfasse echte Raycaster-Treffer direkt auf dem sichtbaren Mesh. Quelle: skull.glb im lokalen Schädelrahmen. Ziel: c1_atlas.glb im Körperreferenzrahmen. Ein Klick speichert nur den getroffenen Mesh-Oberflächenpunkt. Er berechnet kein Zentrum eines Lochs, keinen Flächenschwerpunkt und keinen Landmarkenmittelpunkt. Anatomische Bedeutung und Korrespondenz müssen fachlich geprüft werden; Kandidatenbeschreibungen sind keine bestätigten Landmarken.</div></div><div class="hsa-landmark-grid"><label class="hsa-landmark-field">Landmark-Paar<select data-hsa-landmark-pair disabled></select></label><label class="hsa-landmark-field">Manuelle C1-Ziel-ID<input type="text" data-hsa-target-id placeholder="Fachlich bestätigte Ziel-ID" disabled></label><label class="hsa-landmark-field">Korrespondenz geprüft durch<input type="text" data-hsa-correspondence-reviewer placeholder="Name / Qualifikation dokumentieren" disabled></label><label class="hsa-landmark-field">Annotierende Person<input type="text" data-hsa-annotator placeholder="Name der messenden Person" disabled></label><label class="hsa-landmark-field">Quelleinheit · glTF<input type="text" data-hsa-source-units value="m" readonly disabled></label><label class="hsa-landmark-field">Normbeleg der Quelle<input type="text" data-hsa-source-unit-evidence readonly disabled></label><label class="hsa-landmark-field">Zieleinheit · glTF<input type="text" data-hsa-target-units value="m" readonly disabled></label><label class="hsa-landmark-field">Normbeleg des Ziels<input type="text" data-hsa-target-unit-evidence readonly disabled></label></div><label class="hsa-landmark-check"><input type="checkbox" data-hsa-correspondence-confirmed disabled> Ich bestätige diese anatomische Korrespondenz nach fachlicher Prüfung (wird nur als manuelle Angabe gespeichert).</label><div class="hsa-landmark-actions"><button type="button" class="hsa-btn primary" data-hsa-capture-source disabled>Quell-Oberflächenpunkt erfassen · Schädel</button><button type="button" class="hsa-btn primary" data-hsa-capture-target disabled>Ziel-Oberflächenpunkt erfassen · C1</button><button type="button" class="hsa-btn" data-hsa-capture-cancel disabled>Aufnahmemodus beenden</button><button type="button" class="hsa-btn" data-hsa-annotation-export disabled>Annotation als JSON exportieren</button><button type="button" class="hsa-btn" data-hsa-import-trigger disabled>JSON importieren</button><input class="hsa-landmark-import" type="file" accept="application/json,.json" data-hsa-import-file></div><div class="hsa-landmark-status" data-hsa-landmark-status role="status" aria-live="polite">Landmark-Vorlage wird geladen …</div><div class="hsa-landmark-summary" data-hsa-landmark-summary></div><div class="hsa-landmark-note">Sicherheitsgrenze: Linearwerte werden nach glTF 2.0 §3.4 in Metern (m) interpretiert; die Normeinheit beweist keine anatomische Größenkalibrierung. Exportiert werden nur erfasste Koordinaten und dokumentierte Angaben. Ein Solver-Ergebnis bleibt ein Rechenkandidat; unabhängige anatomische Prüfung bleibt erforderlich. Es wird keine Transformationsmatrix auf GLBs oder den Viewer angewendet.</div></section>'+
 '<section class="hsa-landmark-editor hsa-regional-editor" data-hsa-regional-editor hidden><div><h3>Regionale Mesh-Annotierung · 36 Kandidaten · keine automatische Registrierung</h3><div class="hsa-landmark-note">Wähle einen Kandidaten. HalDo isoliert ausschließlich das dazugehörige, kataloggeprüfte GLB-Mesh. Ein Klick speichert nur einen rohen Raycaster-Oberflächenhit im gemeinsamen Quell-Körperrahmen. Dies ist weder ein anatomisches Zentrum noch ein Flächenschwerpunkt oder eine bestätigte Landmarke. Alle 179 exakt Git-Blob-gepinnten Dateien des Skelettkatalogs wurden einzeln als GLB 2.0 mit glTF asset.version 2.0 geprüft; §3.4 definiert lineare Distanzen in Metern (m). Das ist ein Format-Einheitenbeleg für diese 179 Dateien, keine anatomische Größenkalibrierung oder klinische Validierung.</div></div><div class="hsa-landmark-grid"><label class="hsa-landmark-field">Regionale Landmarke<select data-hsa-regional-landmark disabled></select></label><div class="hsa-landmark-field"><span>Zu prüfendes Mesh</span><strong data-hsa-regional-asset>Plan wird geladen …</strong></div><div class="hsa-landmark-field"><span>Definition / fachlicher Hinweis</span><span data-hsa-regional-definition>Keine Landmarke ausgewählt.</span></div><div class="hsa-landmark-field"><span>Quellrahmen</span><span data-hsa-regional-frame>Im Katalog zu prüfen.</span></div></div><div class="hsa-landmark-actions"><button type="button" class="hsa-btn primary" data-hsa-regional-capture disabled>Einzelnen Oberflächenhit erfassen</button><button type="button" class="hsa-btn primary" data-hsa-regional-patch-capture disabled>Mehrpunkt-Patch erfassen</button><button type="button" class="hsa-btn" data-hsa-regional-cancel disabled>Aufnahme beenden</button><button type="button" class="hsa-btn" data-hsa-regional-export disabled>Beobachtungen als JSON exportieren</button><button type="button" class="hsa-btn" data-hsa-regional-import>Beobachtungen aus JSON importieren</button><input type="file" accept="application/json,.json" data-hsa-regional-import-file hidden></div><div class="hsa-landmark-status" data-hsa-regional-status role="status" aria-live="polite">Regionaler Landmarkenplan wird geprüft …</div><div class="hsa-landmark-summary" data-hsa-regional-summary></div><div class="hsa-landmark-note">Sicherheitsgrenze: Die ursprünglichen Felder coordinate, measurementMethod und meshEvidence im Plan bleiben unverändert null. Rohhits werden ausschließlich als separate Beobachtungen exportiert. Keine Zentren aus Bounding-Boxen, keine automatische Registrierung, keine Änderung an GLB-Quelldateien.</div></section>'+
 '<div class="hsa-layout"><aside class="hsa-side"><section class="hsa-panel"><h3>Körperrahmen-Regionen sichtbar</h3><div class="hsa-regions" data-hsa-regions></div><div class="hsa-local-source"><h3>Separater Quellraum</h3><div class="hsa-muted">Der Schädel-Schalter sitzt oben rechts im 3D-Feld. Der lokale Quellrahmen wird nicht mit dem Körper überlagert.</div></div></section><section class="hsa-panel hsa-parts"><h3>Anatomische 3D-Teile <span class="hsa-muted" data-hsa-count></span></h3><div data-hsa-parts><div class="hsa-muted">Katalog wird geladen …</div></div></section></aside>'+
 '<div class="hsa-stage" data-hsa-stage><button type="button" class="hsa-rail-toggle hsa-rail-toggle-left" data-hsa-toggle-tools aria-pressed="false" aria-label="Werkzeugleiste ein- oder ausblenden" title="Werkzeugleiste ein-/ausblenden">Werkzeuge</button><button type="button" class="hsa-rail-toggle hsa-rail-toggle-right" data-hsa-toggle-info aria-pressed="false" aria-label="Informationsleiste ein- oder ausblenden" title="Informationsleiste ein-/ausblenden">Information</button><label class="hsa-stage-source-toggle"><input type="checkbox" data-hsa-local-skull aria-label="Schädel im nicht registrierten lokalen Quellraum anzeigen" disabled><span>Schädel-GLB allein anzeigen · nicht registriert</span></label><label class="hsa-stage-source-toggle hsa-pelvis-source-toggle"><input type="checkbox" data-hsa-local-pelvis aria-label="Vier originale Becken-GLBs im separaten, nicht registrierten Quellraum anzeigen" disabled><span>Becken-Originale allein anzeigen · nicht registriert</span></label><div class="hsa-progress" data-hsa-progress role="status" aria-live="polite">Der 3D-Viewer wird vorbereitet …</div></div>'+
 '<section class="hsa-boundary-details" data-hsa-boundary-details hidden aria-live="polite"><div class="hsa-boundary-details-heading"><b>Quell-Mesh-Grenzkomponenten · Laufzeit geprüft</b><span data-hsa-boundary-detail-count>0</span></div><div class="hsa-boundary-details-list" data-hsa-boundary-details-list></div><div class="hsa-boundary-details-warning">Unklassifizierte Quell-Mesh-Grenzen. Keine bestätigten Gelenkflächen, Knorpelgrenzen oder klinischen Landmarken.</div></section></div>'+
 '<div class="hsa-selection"><div><b data-hsa-selected>Keine Struktur ausgewählt</b><div class="hsa-muted" data-hsa-region-selected>Wähle eine Struktur in der Liste oder direkt im 3D-Modell.</div></div><div class="hsa-toolbar"><button type="button" class="hsa-btn" data-hsa-isolate disabled>Nur Auswahl zeigen</button><button type="button" class="hsa-btn" data-hsa-clear>Auswahl aufheben</button></div></div>'+
 '<div class="hsa-disclaimer"><b>Abdeckungsgrenze:</b> Dies ist ein zusammengesetztes Knochen-Referenzmodell eines erwachsenen männlichen Datensatzes. Es enthält keine vollständige Haut-, Muskel-, Organ-, Gefäß-, Nerven- oder Weichteilanatomie. Weibliche, kindliche, Säuglings- und Neugeborenenprofile sind damit nicht freigegeben. Anatomische Gelenkpassung und klinische Verwendung sind nicht zertifiziert.</div>';

 // Build a side-docked workspace while keeping every existing data-* control
 // and event listener intact. The 3D stage stays in the central flexible column.
 var layout=root.querySelector('.hsa-layout');
 var leftRail=root.querySelector('.hsa-side');
 var sourceToolbars=Array.from(root.querySelectorAll(':scope > .hsa-toolbar'));
 var mainToolbar=sourceToolbars.find(function(item){return !item.hasAttribute('data-hsa-witness-focus-controls');});
 var witnessToolbar=sourceToolbars.find(function(item){return item.hasAttribute('data-hsa-witness-focus-controls');});
 var controlPanel=document.createElement('section');
 controlPanel.className='hsa-panel hsa-control-panel';
 var profileCard=document.createElement('section');
 profileCard.className='hsa-personal-profile';
 profileCard.innerHTML='<img data-hsa-persona-portrait data-personal-photo data-avatar-app="anatomy" src="assets/avatars/personal/haldo-portrait.webp" alt="HalDo – persönliches Originalporträt, frontal (2D)" loading="eager" decoding="async"><div><strong>HalDo · männliches Anatomie-Profil</strong><small>Persönliches Originalporträt · 2D-Bild; die GLB-Modelle bleiben getrennte 3D-Referenzen mit echten Mesh-Layern.</small></div>';
 controlPanel.appendChild(profileCard);
 var controlHeading=document.createElement('h3');
 controlHeading.textContent='Ansicht & Werkzeuge';
 controlPanel.appendChild(controlHeading);
 var railActions=document.createElement('div');
 railActions.className='hsa-workspace-actions';
 var swapButton=document.createElement('button');
 swapButton.type='button';swapButton.className='hsa-btn';swapButton.setAttribute('data-hsa-swap-panels','');
 swapButton.setAttribute('aria-pressed','false');swapButton.textContent='Seiten tauschen';
 railActions.appendChild(swapButton);
 controlPanel.appendChild(railActions);
 if(mainToolbar){
  var searchControl=mainToolbar.querySelector('[data-hsa-search]');
  if(searchControl){searchControl.classList.add('hsa-search');searchControl.setAttribute('aria-label','Knochen und anatomische Strukturen suchen');controlPanel.appendChild(searchControl);}
  var primaryActions=document.createElement('div');primaryActions.className='hsa-tool-primary';
  var advancedActions=document.createElement('div');advancedActions.className='hsa-tool-primary';
  var primaryNames=['data-hsa-reset','data-hsa-show-all','data-hsa-fullscreen','data-hsa-single'];
  Array.from(mainToolbar.querySelectorAll('button')).forEach(function(button){
   var isPrimary=primaryNames.some(function(name){return button.hasAttribute(name);});
   (isPrimary?primaryActions:advancedActions).appendChild(button);
  });
  controlPanel.appendChild(primaryActions);
  var paletteLabel=document.createElement('label');
  paletteLabel.className='hsa-color-picker';
  paletteLabel.textContent='Farbmodus der 3D-Anatomie';
  var paletteSelect=document.createElement('select');
  paletteSelect.setAttribute('data-hsa-color-palette','');
  paletteSelect.setAttribute('aria-label','Farbschema der geladenen Knochen');
  paletteSelect.innerHTML='<option value="region">Körperregionen · kräftig und farbig</option><option value="pastel">Pastell · weich</option><option value="contrast">Kontrast · kräftig</option><option value="source">Originalmaterial</option>';
  paletteSelect.value=state.colorPalette;
  root.dataset.hsaColorPalette=state.colorPalette;
  // Delegate from the persistent viewer root so palette changes keep working
  // if the responsive rail relocates or rebuilds its select control.
  addRootListener('change',function(event){
   var target=event.target;
   if(target&&target.matches&&target.matches('[data-hsa-color-palette]'))applyColorPalette(target.value);
  });
  paletteLabel.appendChild(paletteSelect);
  controlPanel.appendChild(paletteLabel);
  var advancedDetails=document.createElement('details');
  advancedDetails.className='hsa-advanced-toolset';
  advancedDetails.open=true;
  var advancedSummary=document.createElement('summary');advancedSummary.textContent='Geometrie, Landmarken & Prüfwerkzeuge';
  advancedDetails.appendChild(advancedSummary);
  if(advancedActions.children.length)advancedDetails.appendChild(advancedActions);
  if(witnessToolbar)advancedDetails.appendChild(witnessToolbar);
  controlPanel.appendChild(advancedDetails);
  mainToolbar.remove();

 }
 if(leftRail){
  leftRail.insertBefore(controlPanel,leftRail.firstChild);
  Array.from(root.querySelectorAll(':scope > .hsa-landmark-editor')).forEach(function(editor){
   leftRail.insertBefore(editor,controlPanel.nextSibling);
  });
 }
 var assistantPanel=document.createElement('section');
 assistantPanel.className='hsa-panel hsa-ai-assistant';
 assistantPanel.innerHTML='<h3>🤖 HalDo AI · KI · Jarvis</h3>'+
  '<div class="hsa-ai-status" data-hsa-ai-status role="status" aria-live="polite">Prüfe gemeinsamen HalDo Voice Hub …</div>'+
  '<div class="hsa-ai-log" data-hsa-ai-log aria-live="polite"><div class="hsa-ai-message assistant">Stelle Fragen zu einer ausgewählten Struktur, ihrer Funktion oder Anatomie. Für freie KI-Antworten ist ein erreichbarer, sicherer HalDo-Backend-Dienst erforderlich.</div></div>'+
  '<textarea class="hsa-ai-input" data-hsa-ai-input rows="2" placeholder="Frage zu Anatomie oder Gesundheit …" aria-label="Frage an HalDo AI"></textarea>'+
  '<div class="hsa-ai-actions"><button type="button" class="hsa-btn primary" data-hsa-ai-send>Frage senden</button><button type="button" class="hsa-btn" data-hsa-ai-cyborg>HalDo Cyborg öffnen</button></div>'+
  '<div class="hsa-ai-disclaimer">Lernhilfe, keine Diagnose oder Verordnung. Keine persönlichen Gesundheitsdaten eingeben. Antworten können an den eingerichteten KI-Dienst übertragen werden.</div>';
 var assistantStatus=assistantPanel.querySelector('[data-hsa-ai-status]');
 var assistantLog=assistantPanel.querySelector('[data-hsa-ai-log]');
 var assistantInput=assistantPanel.querySelector('[data-hsa-ai-input]');
 var assistantSend=assistantPanel.querySelector('[data-hsa-ai-send]');
 var assistantCyborg=assistantPanel.querySelector('[data-hsa-ai-cyborg]');
 var assistantHistory=[];
 function refreshAssistantStatus(){
  var voiceReady=!!(H.VoiceHub&&typeof H.VoiceHub.process==='function');
  var jarvisInfo=null;
  try{jarvisInfo=H.Jarvis&&typeof H.Jarvis.status==='function'?H.Jarvis.status():null;}catch(_){}
  if(!voiceReady){assistantStatus.textContent='Gemeinsamer HalDo Voice Hub nicht verfügbar.';return;}
  if(jarvisInfo&&jarvisInfo.backendConfigured){
   assistantStatus.textContent='Voice Hub verfügbar · KI-Backend konfiguriert; Erreichbarkeit wird erst beim Senden geprüft.';
  }else{
   assistantStatus.textContent='Voice Hub verfügbar · freier KI-Dialog benötigt einen sicheren Backend-Endpunkt.';
  }
 }
 function appendAssistantMessage(role,text){
  var item=document.createElement('div');
  item.className='hsa-ai-message '+(role==='user'?'user':'assistant');
  item.textContent=String(text||'');
  assistantLog.appendChild(item);
  while(assistantLog.children.length>14)assistantLog.removeChild(assistantLog.firstChild);
  assistantLog.scrollTop=assistantLog.scrollHeight;
  return item;
 }
 async function sendAssistantMessage(){
  var question=String(assistantInput.value||'').trim();
  if(!question||!assistantSend)return;
  if(!H.VoiceHub||typeof H.VoiceHub.process!=='function'){
   appendAssistantMessage('assistant','Der gemeinsame HalDo Voice Hub ist nicht verfügbar. Die Frage wurde nicht gesendet.');
   refreshAssistantStatus();return;
  }
  var selectedEntry=state.selectedId?state.entries.find(function(entry){return entry.id===state.selectedId;}):null;
  var selectedContext=selectedEntry
   ?displayName(selectedEntry)+' · Quell-ID '+selectedEntry.id+' · '+(selectedEntry.coordinateFrame==='local-unregistered'?'separater, nicht registrierter Quellraum':regionLabel(selectedEntry.region))
   :'Keine anatomische Struktur ausgewählt.';
  var conversation=assistantHistory.slice(-6).map(function(item){return (item.role==='user'?'Nutzer':'Assistent')+': '+item.text;}).join('\n');
  var prompt='Du bist der lernorientierte HalDo AI Anatomie-Assistent im Farbige Anatomie Pro Max Professionell.\n'+
   'Aktiver Anatomie-Kontext: '+selectedContext+'\n'+
   'Sprache: Deutsch, sofern der Nutzer keine andere Sprache verlangt.\n'+
   'Antworte verständlich, unterscheide gesicherte Fakten von Unsicherheit und erfinde keine Quell-IDs oder medizinischen Daten. Stelle keine Diagnose, verordne keine Medikamente und empfehle keine eigenständige Therapieänderung. Bei akuten Warnzeichen weise auf medizinische Hilfe hin.\n'+
   (conversation?'Bisheriger Dialog:\n'+conversation+'\n':'')+
   'Neue Nutzerfrage: '+question;
  assistantInput.value='';
  assistantSend.disabled=true;
  assistantSend.textContent='Denkt nach …';
  appendAssistantMessage('user',question);
  var pending=appendAssistantMessage('assistant','Anfrage wird über den gemeinsamen HalDo Voice Hub verarbeitet …');
  try{
   var result=await H.VoiceHub.process(prompt);
   var answer=typeof result==='string'?result:(result&&result.message)||'Der gemeinsame Voice Hub hat keine Textantwort geliefert.';
   pending.textContent=answer;
   assistantHistory.push({role:'user',text:question},{role:'assistant',text:answer});
   if(assistantHistory.length>12)assistantHistory=assistantHistory.slice(-12);
   var readButton=document.createElement('button');
   readButton.type='button';readButton.className='hsa-btn';readButton.textContent='Antwort vorlesen';
   readButton.addEventListener('click',function(){
    if(H.VoiceHub&&typeof H.VoiceHub.speak==='function')H.VoiceHub.speak(answer);
    else assistantStatus.textContent='Sprachausgabe des gemeinsamen Voice Hub nicht verfügbar.';
   });
   pending.appendChild(document.createElement('br'));
   pending.appendChild(readButton);
   refreshAssistantStatus();
  }catch(error){
   pending.textContent='Die Anfrage ist fehlgeschlagen: '+(error&&error.message||error);
   assistantStatus.textContent='KI-Anfrage fehlgeschlagen. Backend und Verbindung prüfen.';
  }finally{
   assistantSend.disabled=false;
   assistantSend.textContent='Frage senden';
  }
 }
 assistantSend.addEventListener('click',sendAssistantMessage);
 assistantInput.addEventListener('keydown',function(event){
  if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();sendAssistantMessage();}
 });
 assistantCyborg.addEventListener('click',function(){
  if(H.LivingAvatar&&typeof H.LivingAvatar.open==='function')H.LivingAvatar.open('cyborg');
  else assistantStatus.textContent='Die HalDo-Cyborg-Avatar-Funktion ist aktuell nicht verfügbar.';
 });
 refreshAssistantStatus();
 var inspector=document.createElement('aside');
 inspector.className='hsa-inspector';
 inspector.setAttribute('aria-label','Auswahl und Anatomieinformationen');
 var heroPanel=root.querySelector(':scope > .hsa-hero');
 if(heroPanel)inspector.appendChild(heroPanel);
 inspector.appendChild(assistantPanel);
 var selectionPanel=root.querySelector(':scope > .hsa-selection');
 var disclaimerPanel=root.querySelector(':scope > .hsa-disclaimer');
 var boundaryPanel=root.querySelector('.hsa-boundary-details');
 if(selectionPanel)inspector.appendChild(selectionPanel);
 if(boundaryPanel)inspector.appendChild(boundaryPanel);
 if(disclaimerPanel)inspector.appendChild(disclaimerPanel);
 if(layout)layout.appendChild(inspector);
 var statusEl=root.querySelector('[data-hsa-status]');
 var progressEl=root.querySelector('[data-hsa-progress]');
 var partsEl=root.querySelector('[data-hsa-parts]');
 var searchEl=root.querySelector('[data-hsa-search]');
 var selectedEl=root.querySelector('[data-hsa-selected]');
 var selectedRegionEl=root.querySelector('[data-hsa-region-selected]');
 var isolateButton=root.querySelector('[data-hsa-isolate]');
 var localSkullInput=root.querySelector('[data-hsa-local-skull]');
 var localPelvisInput=root.querySelector('[data-hsa-local-pelvis]');
 var stage=root.querySelector('[data-hsa-stage]');
 var landmarkEditor=root.querySelector('[data-hsa-landmark-editor]');
 var landmarkPairSelect=root.querySelector('[data-hsa-landmark-pair]');
 var landmarkStatus=root.querySelector('[data-hsa-landmark-status]');
 var landmarkSummary=root.querySelector('[data-hsa-landmark-summary]');
 var landmarkTargetId=root.querySelector('[data-hsa-target-id]');
 var landmarkReviewer=root.querySelector('[data-hsa-correspondence-reviewer]');
 var landmarkConfirmed=root.querySelector('[data-hsa-correspondence-confirmed]');
 var landmarkAnnotator=root.querySelector('[data-hsa-annotator]');
 var sourceUnits=root.querySelector('[data-hsa-source-units]');
 var sourceUnitEvidence=root.querySelector('[data-hsa-source-unit-evidence]');
 var targetUnits=root.querySelector('[data-hsa-target-units]');
 var targetUnitEvidence=root.querySelector('[data-hsa-target-unit-evidence]');
 var annotationImportInput=root.querySelector('[data-hsa-import-file]');
 var regionalLandmarkEditor=root.querySelector('[data-hsa-regional-editor]');
 var regionalLandmarkSelect=root.querySelector('[data-hsa-regional-landmark]');
 var regionalAssetLabel=root.querySelector('[data-hsa-regional-asset]');
 var regionalDefinitionLabel=root.querySelector('[data-hsa-regional-definition]');
 var regionalFrameLabel=root.querySelector('[data-hsa-regional-frame]');
 var regionalLandmarkStatus=root.querySelector('[data-hsa-regional-status]');
 var regionalLandmarkSummary=root.querySelector('[data-hsa-regional-summary]');
 var regionalCaptureButton=root.querySelector('[data-hsa-regional-capture]');
 var regionalPatchCaptureButton=root.querySelector('[data-hsa-regional-patch-capture]');
 var regionalCancelButton=root.querySelector('[data-hsa-regional-cancel]');
 var regionalExportButton=root.querySelector('[data-hsa-regional-export]');
 var regionalImportButton=root.querySelector('[data-hsa-regional-import]');
 var regionalImportInput=root.querySelector('[data-hsa-regional-import-file]');
 var regionalLandmarkToggle=root.querySelector('[data-hsa-regional-landmarks]');
 var intersectionWitnessToggle=root.querySelector('[data-hsa-intersection-witnesses]');
 var boundaryComponentToggle=root.querySelector('[data-hsa-boundary-components]');
 var boundaryFocusButton=root.querySelector('[data-hsa-boundary-focus]');
 var boundaryDetails=root.querySelector('[data-hsa-boundary-details]');
 var boundaryDetailsList=root.querySelector('[data-hsa-boundary-details-list]');
 var boundaryDetailCount=root.querySelector('[data-hsa-boundary-detail-count]');
 var witnessFocusSelect=root.querySelector('[data-hsa-witness-focus-select]');
 var witnessFocusButton=root.querySelector('[data-hsa-witness-focus]');
 var witnessFocusClearButton=root.querySelector('[data-hsa-witness-focus-clear]');
 var witnessFocusStatus=root.querySelector('[data-hsa-witness-focus-status]');

 function setStatus(message,type){
  if(!statusEl)return;
  statusEl.textContent=message;
  statusEl.className='hsa-status'+(type==='ok'?' ok':type==='bad'?' bad':'');
 }
 function setProgress(message){if(progressEl)progressEl.textContent=message;}
 function renderBoundaryComponentDetails(visibleIds){
  if(!boundaryDetails||!boundaryDetailsList)return;
  var visibleSet=new Set(visibleIds||[]);
  var records=state.boundaryComponentEvidence&&Array.isArray(state.boundaryComponentEvidence.records)
   ?state.boundaryComponentEvidence.records:[];
  var visibleRecords=records.filter(function(record){return visibleSet.has(record.candidateId);});
  boundaryDetailsList.textContent='';
  visibleRecords.forEach(function(record){
   var card=document.createElement('article');card.className='hsa-boundary-detail';
   var title=document.createElement('div');title.className='hsa-boundary-detail-title';title.textContent=String(record.candidateId||'Unbekannte Komponente');card.appendChild(title);
   function addLine(label,value,extraClass){
    var line=document.createElement('div');line.className='hsa-boundary-detail-line'+(extraClass?' '+extraClass:'');
    var strong=document.createElement('b');strong.textContent=label+' ';line.appendChild(strong);
    line.appendChild(document.createTextNode(String(value)));card.appendChild(line);
   }
   addLine('GLB-Asset:',record.sourceAssetId+' · Node '+record.sourceNodeIndex+' · Mesh '+record.sourceMeshIndex+' · Primitive '+record.sourcePrimitiveIndex);
   addLine('Fokus:', 'Dreieck '+record.focusTriangleIndex+' · Kante '+record.focusEdgeIndex+' · Klassifikation '+record.classification);
   addLine('Topologie:',record.vertexCount+' POSITION-Indizes · '+record.edgeCount+' Grenzkanten · '+record.incidentTriangleCount+' inzidente Dreiecke · '+record.boundaryLengthM+' m');
   addLine('Inzidente Dreieck-Indizes:',Array.isArray(record.incidentTriangleIndices)?record.incidentTriangleIndices.join(', '):'nicht verfügbar');
   var positionLines=Array.isArray(record.boundaryVertexCoordinates)?record.boundaryVertexCoordinates.map(function(vertex){
    var coordinate=Array.isArray(vertex.sourceFrameCoordinate)?vertex.sourceFrameCoordinate.map(function(value){return String(value);}).join(', '):'Koordinate fehlt';
    return '#'+String(vertex.sourcePositionIndex)+' ['+coordinate+']';
   }):[];
   addLine('POSITION-Indizes und Quellkoordinaten (m):',positionLines.join(' · '),'hsa-boundary-detail-positions');
   boundaryDetailsList.appendChild(card);
  });
  var visible=state.boundaryComponentVisible&&!state.localFrameActive&&visibleRecords.length>0;
  boundaryDetails.hidden=!visible;
  var layout=root.querySelector('.hsa-layout');
  if(layout)layout.classList.toggle('hsa-has-boundary-details',visible);
  if(boundaryDetailCount)boundaryDetailCount.textContent=String(visibleRecords.length)+' / 4 sichtbar';
  root.dataset.hsaBoundaryComponentDetailCount=String(visibleRecords.length);
  root.dataset.hsaBoundaryComponentDetailsVisible=visible?'true':'false';
 }
 function updateBoundaryComponentOverlay(){
  if(!state.boundaryComponentGroup)return;
  var visibleCount=0,visibleIds=[],visibleMarkerCount=0;
  state.boundaryComponentGroup.children.forEach(function(component){
   var assetId=component.userData.hsaBoundarySourceAssetId;
   var entry=state.entries.find(function(candidate){return candidate.id===assetId;});
   var regionGroup=entry&&state.regionGroups[entry.region];
   var visible=state.boundaryComponentVisible&&!state.localFrameActive&&!!entry&&!!regionGroup&&regionGroup.visible&&(!state.isolatedId||state.isolatedId===assetId);
   component.visible=visible;
   if(visible){visibleCount++;visibleIds.push(component.userData.hsaBoundaryCandidateId);visibleMarkerCount+=Number(component.userData.hsaBoundaryMarkerCount)||0;}
  });
  root.dataset.hsaBoundaryComponentRenderedCount=String(visibleCount);
  root.dataset.hsaBoundaryComponentRenderedIds=JSON.stringify(visibleIds);
  root.dataset.hsaBoundaryComponentRenderedMarkerCount=String(visibleMarkerCount);
  if(state.boundaryCameraFocused&&visibleIds.join('|')!==state.boundaryCameraFocusIds.join('|')){
   try{fitCamera();}catch(error){setProgress('Randpunkt-Kamerafokus wurde zurückgesetzt: '+(error.message||String(error)));}
  }
  if(boundaryFocusButton){
   boundaryFocusButton.disabled=visibleMarkerCount===0;
   if(!state.boundaryCameraFocused){boundaryFocusButton.textContent='Randpunkte fokussieren';boundaryFocusButton.setAttribute('aria-pressed','false');}
  }
  renderBoundaryComponentDetails(visibleIds);
 }
 function resetBoundaryCameraFocusState(){
  state.boundaryCameraFocused=false;state.boundaryCameraFocusIds=[];
  root.dataset.hsaBoundaryCameraFocused='false';
  root.dataset.hsaBoundaryCameraFocusMarkerCount='0';
  root.dataset.hsaBoundaryCameraFocusIds='[]';
  root.dataset.hsaBoundaryCameraFocusTarget='';
  root.dataset.hsaBoundaryCameraPlaneNormal='';
  root.dataset.hsaBoundaryCameraPlaneMaxResidual='0';
  root.dataset.hsaBoundaryCameraPlaneRmsResidual='0';
  root.dataset.hsaBoundaryCameraProjectedMarkerPositions='[]';
  root.dataset.hsaBoundaryCameraFocusDirection='';
  root.dataset.hsaBoundaryCameraPlaneNormalAlignment='0';
  root.dataset.hsaBoundaryCameraOutwardAlignment='0';
  if(boundaryFocusButton){
   boundaryFocusButton.textContent='Randpunkte fokussieren';
   boundaryFocusButton.setAttribute('aria-pressed','false');
   boundaryFocusButton.disabled=Number(root.dataset.hsaBoundaryComponentRenderedMarkerCount||0)===0;
  }
 }
 function toggleBoundaryCameraFocus(){
  if(state.boundaryCameraFocused){
   try{fitCamera();setProgress('Randpunkt-Zoom beendet. Die ausgewählte Knochenansicht ist wiederhergestellt; Quell-Meshes und Koordinaten blieben unverändert.');}
   catch(error){setProgress('Knochenansicht konnte nicht wiederhergestellt werden: '+(error.message||String(error)));}
   return;
  }
  if(!state.camera||!state.boundaryComponentGroup||!state.boundaryComponentVisible){setProgress('Randpunkt-Fokus nicht verfügbar: zuerst die geprüften Grenzkomponenten anzeigen.');return;}
  var bounds=new THREE.Box3();bounds.makeEmpty();
  var focusIds=[],focusPoints=[],markerCount=0;
  state.boundaryComponentGroup.children.forEach(function(component){
   if(!component.visible)return;
   var markers=component.children.find(function(child){return child.type==='Points';});
   var position=markers&&markers.geometry&&markers.geometry.getAttribute('position');
   if(!position)return;
   focusIds.push(component.userData.hsaBoundaryCandidateId);
   component.updateWorldMatrix(true,false);
   for(var index=0;index<position.count;index++){
    var point=new THREE.Vector3(position.getX(index),position.getY(index),position.getZ(index));
    component.localToWorld(point);
    bounds.expandByPoint(point);focusPoints.push(point.clone());markerCount++;
   }
  });
  if(!markerCount||bounds.isEmpty()){setProgress('Randpunkt-Fokus gesperrt: keine sichtbaren, geprüften POSITION-Punkte vorhanden.');return;}
  var size=bounds.getSize(new THREE.Vector3());
  var center=bounds.getCenter(new THREE.Vector3());
  var maxDim=Math.max(size.x,size.y,size.z,0.008);
  var distance=(maxDim*.5)/Math.tan(THREE.MathUtils.degToRad(state.camera.fov*.5))*2.4;
  var previousTarget=state.controls?state.controls.target.clone():new THREE.Vector3();
  var direction=state.camera.position.clone().sub(previousTarget);
  if(direction.lengthSq()<1e-8)direction.set(0,0,1);else direction.normalize();
  var planeNormal=null,planeMaxResidual=0,planeRmsResidual=0;
  if(focusIds.length===1&&focusPoints.length>=3){
   var markerCentroid=new THREE.Vector3();
   focusPoints.forEach(function(point){markerCentroid.add(point);});
   markerCentroid.multiplyScalar(1/focusPoints.length);
   var covariance=[[0,0,0],[0,0,0],[0,0,0]];
   focusPoints.forEach(function(point){
    var delta=point.clone().sub(markerCentroid),values=[delta.x,delta.y,delta.z];
    for(var row=0;row<3;row++)for(var column=row;column<3;column++)
     covariance[row][column]+=values[row]*values[column];
   });
   covariance[1][0]=covariance[0][1];covariance[2][0]=covariance[0][2];covariance[2][1]=covariance[1][2];
   var eigenvectors=[[1,0,0],[0,1,0],[0,0,1]];
   for(var sweep=0;sweep<32;sweep++){
    var pivotP=0,pivotQ=1,maxOffDiagonal=Math.abs(covariance[0][1]);
    [[0,2],[1,2]].forEach(function(pair){
     var magnitude=Math.abs(covariance[pair[0]][pair[1]]);
     if(magnitude>maxOffDiagonal){maxOffDiagonal=magnitude;pivotP=pair[0];pivotQ=pair[1];}
    });
    if(maxOffDiagonal<1e-18)break;
    var pp=covariance[pivotP][pivotP],qq=covariance[pivotQ][pivotQ],pq=covariance[pivotP][pivotQ];
    if(Math.abs(pq)<1e-24)break;
    var tau=(qq-pp)/(2*pq);
    var tangent=(tau>=0?1:-1)/(Math.abs(tau)+Math.sqrt(1+tau*tau));
    var cosine=1/Math.sqrt(1+tangent*tangent),sine=tangent*cosine;
    covariance[pivotP][pivotP]=pp-tangent*pq;
    covariance[pivotQ][pivotQ]=qq+tangent*pq;
    covariance[pivotP][pivotQ]=0;covariance[pivotQ][pivotP]=0;
    for(var axis=0;axis<3;axis++)if(axis!==pivotP&&axis!==pivotQ){
     var axisP=covariance[axis][pivotP],axisQ=covariance[axis][pivotQ];
     covariance[axis][pivotP]=cosine*axisP-sine*axisQ;
     covariance[pivotP][axis]=covariance[axis][pivotP];
     covariance[axis][pivotQ]=sine*axisP+cosine*axisQ;
     covariance[pivotQ][axis]=covariance[axis][pivotQ];
    }
    for(var eigenRow=0;eigenRow<3;eigenRow++){
     var vectorP=eigenvectors[eigenRow][pivotP],vectorQ=eigenvectors[eigenRow][pivotQ];
     eigenvectors[eigenRow][pivotP]=cosine*vectorP-sine*vectorQ;
     eigenvectors[eigenRow][pivotQ]=sine*vectorP+cosine*vectorQ;
    }
   }
   var smallestEigenAxis=0;
   for(var eigenAxis=1;eigenAxis<3;eigenAxis++)
    if(covariance[eigenAxis][eigenAxis]<covariance[smallestEigenAxis][smallestEigenAxis])smallestEigenAxis=eigenAxis;
   planeNormal=new THREE.Vector3(eigenvectors[0][smallestEigenAxis],eigenvectors[1][smallestEigenAxis],eigenvectors[2][smallestEigenAxis]);
   if(planeNormal.lengthSq()>1e-12){
    planeNormal.normalize();
    var sourceAssetId=state.boundaryComponentGroup.children.find(function(component){
     return component.visible&&component.userData.hsaBoundaryCandidateId===focusIds[0];
    })?.userData.hsaBoundarySourceAssetId;
    var sourceMeshes=sourceAssetId?state.meshesByPart.get(sourceAssetId)||[]:[];
    var sourceBounds=new THREE.Box3();sourceBounds.makeEmpty();
    sourceMeshes.forEach(function(mesh){
     mesh.updateWorldMatrix(true,false);
     sourceBounds.expandByObject(mesh);
    });
    if(sourceBounds.isEmpty())throw new Error('Das Original-Mesh zur sichtbaren Randkomponente fehlt; ein nach außen gerichteter Kamerafokus ist nicht sicher bestimmbar.');
    var sourceCenter=sourceBounds.getCenter(new THREE.Vector3());
    var outwardDirection=markerCentroid.clone().sub(sourceCenter);
    if(outwardDirection.lengthSq()<1e-12)throw new Error('Die Randpunkte liegen zu nahe am Mesh-Mittelpunkt für eine sichere Außenansicht.');
    outwardDirection.normalize();
    if(planeNormal.dot(outwardDirection)<0)planeNormal.negate();
    var outwardAlignment=planeNormal.dot(outwardDirection);
    if(!Number.isFinite(outwardAlignment)||outwardAlignment<=0)throw new Error('Der Randebenen-Normalenvektor zeigt nicht von der Original-Meshmitte nach außen.');
    var residualSquareSum=0;
    focusPoints.forEach(function(point){
     var residual=point.clone().sub(markerCentroid).dot(planeNormal);
     planeMaxResidual=Math.max(planeMaxResidual,Math.abs(residual));
     residualSquareSum+=residual*residual;
    });
    planeRmsResidual=Math.sqrt(residualSquareSum/focusPoints.length);
    direction.copy(planeNormal);
   }else planeNormal=null;
  }
  var cameraDirection=direction.clone().normalize();
  var cameraUp=state.camera.up.clone();
  cameraUp.addScaledVector(cameraDirection,-cameraUp.dot(cameraDirection));
  if(cameraUp.lengthSq()<1e-8){
   cameraUp.set(0,0,1);cameraUp.addScaledVector(cameraDirection,-cameraUp.dot(cameraDirection));
  }
  if(cameraUp.lengthSq()<1e-8){
   cameraUp.set(1,0,0);cameraUp.addScaledVector(cameraDirection,-cameraUp.dot(cameraDirection));
  }
  cameraUp.normalize();state.camera.up.copy(cameraUp);
  state.camera.position.copy(center).add(cameraDirection.clone().multiplyScalar(distance));
  state.camera.near=Math.max(0.0001,distance/500);
  state.camera.far=Math.max(100,distance*100);
  state.camera.updateProjectionMatrix();
  if(state.controls){
   state.controls.target.copy(center);
   state.controls.minDistance=Math.max(0.001,distance*.05);
   state.controls.update();
  }else state.camera.lookAt(center);
  state.camera.updateMatrixWorld(true);
  var projectedMarkerPositions=focusPoints.map(function(point){
   var projected=point.clone().project(state.camera);
   return {x:projected.x,y:projected.y,z:projected.z};
  });
  root.dataset.hsaBoundaryCameraProjectedMarkerPositions=JSON.stringify(projectedMarkerPositions);
  state.boundaryCameraFocused=true;state.boundaryCameraFocusIds=focusIds.slice();
  var appliedDirection=state.camera.position.clone().sub(state.controls?state.controls.target:center).normalize();
  root.dataset.hsaBoundaryCameraFocused='true';
  root.dataset.hsaBoundaryCameraFocusMarkerCount=String(markerCount);
  root.dataset.hsaBoundaryCameraFocusIds=JSON.stringify(focusIds);
  root.dataset.hsaBoundaryCameraFocusTarget=JSON.stringify(center.toArray());
  root.dataset.hsaBoundaryCameraPlaneNormal=planeNormal?JSON.stringify(planeNormal.toArray()):'';
  root.dataset.hsaBoundaryCameraPlaneMaxResidual=String(planeMaxResidual);
  root.dataset.hsaBoundaryCameraPlaneRmsResidual=String(planeRmsResidual);
  root.dataset.hsaBoundaryCameraFocusDirection=JSON.stringify(appliedDirection.toArray());
  root.dataset.hsaBoundaryCameraPlaneNormalAlignment=planeNormal?String(appliedDirection.dot(planeNormal)):'0';
  root.dataset.hsaBoundaryCameraOutwardAlignment=planeNormal?String(appliedDirection.dot(outwardDirection)):'0';
  root.dataset.hsaCameraDistance=String(state.camera.position.distanceTo(state.controls?state.controls.target:center));
  root.dataset.hsaCameraUp=JSON.stringify(state.camera.up.toArray());
  if(boundaryFocusButton){boundaryFocusButton.disabled=false;boundaryFocusButton.textContent='Zoom zurücksetzen';boundaryFocusButton.setAttribute('aria-pressed','true');}
  setProgress('Kamera-Nahansicht auf '+markerCount+' geprüfte POSITION-Randpunkte ('+focusIds.join(', ')+'). Nur die Kamera wurde bewegt; GLB-Meshes, Originaltransforms und Quellkoordinaten blieben unverändert.');
 }
 function setBoundaryComponentOverlayEnabled(enabled){
  state.boundaryComponentVisible=!!enabled;updateBoundaryComponentOverlay();
  if(boundaryComponentToggle){boundaryComponentToggle.setAttribute('aria-pressed',state.boundaryComponentVisible?'true':'false');boundaryComponentToggle.textContent=state.boundaryComponentVisible?'Grenzkomponenten ausblenden':'Grenzkomponenten anzeigen (4)';}
  root.dataset.hsaBoundaryComponentVisible=state.boundaryComponentVisible?'true':'false';
  setProgress(state.boundaryComponentVisible?'Vier quellgeprüfte Mesh-Grenzkomponenten angezeigt. Alle 123 POSITION-Punkte und 123 Kanten wurden gegen die geladenen GLB-Meshes und den gemeinsamen Viewer-Körperrahmen geprüft. Topologische Grenzen sind keine bestätigten Gelenkflächen.':'Grenzkomponenten ausgeblendet. Quell-Meshes und Originaltransformationen bleiben unverändert.');
 }
 function updateIntersectionWitnessOverlay(){
  if(!state.intersectionWitnessGroup)return;
  var visibleCount=0;
  var visibleIds=[];
  state.intersectionWitnessGroup.children.forEach(function(marker){
   var assets=marker.userData.hsaWitnessAssetIds||[];
   var focusMatches=!state.intersectionWitnessFocusId||marker.userData.hsaGeometricWitnessId===state.intersectionWitnessFocusId;
   var visible=state.intersectionWitnessVisible&&!state.localFrameActive&&focusMatches&&assets.length===2&&assets.every(function(assetId){
    var entry=state.entries.find(function(candidate){return candidate.id===assetId;});
    var regionGroup=entry&&state.regionGroups[entry.region];
    var isolationMatches=!!state.intersectionWitnessFocusId||!state.isolatedId||state.isolatedId===assetId;
    return !!entry&&!!regionGroup&&regionGroup.visible&&isolationMatches;
   });
   marker.visible=visible;
   if(visible){visibleCount++;visibleIds.push(marker.userData.hsaGeometricWitnessId);}
  });
  root.dataset.hsaIntersectionWitnessRenderedCount=String(visibleCount);
  root.dataset.hsaIntersectionWitnessRenderedIds=JSON.stringify(visibleIds);
 }
 function setIntersectionWitnessOverlayEnabled(enabled){
  state.intersectionWitnessVisible=!!enabled;
  updateIntersectionWitnessOverlay();
  if(intersectionWitnessToggle){
   intersectionWitnessToggle.setAttribute('aria-pressed',state.intersectionWitnessVisible?'true':'false');
   intersectionWitnessToggle.textContent=state.intersectionWitnessVisible?'Schnittzeugen ausblenden':'Schnittzeugen anzeigen (4)';
  }
  root.dataset.hsaIntersectionWitnessVisible=state.intersectionWitnessVisible?'true':'false';
  setProgress(state.intersectionWitnessVisible
   ?'Vier echte Quell-Dreieckkonturen, die jeweilige Schnittkante und ein bildschirmfester Kollisions-Locator sind eingeblendet. Konturen folgen der 3D-Tiefe; der Locator ist nur ein Bildschirm-Symbol. Keine bestätigte Gelenkfläche, Landmarke oder Gelenkzentrum.'
   :'Quell-Dreieckkonturen und Kollisions-Locator ausgeblendet. Es wurden keine Mesh-Transformationen oder anatomischen Korrekturen angewendet.');
 }
 function updateWitnessFocusControls(){
  var available=0;
  MESH_INTERSECTION_WITNESSES.forEach(function(witness){
   var ready=witness.assets.length===2&&witness.assets.every(function(pin){
    var entry=state.entries.find(function(candidate){return candidate.id===pin.id;});
    return !!entry&&entry.fileSha===pin.fileSha&&entry.coordinateFrame!=='local-unregistered'&&(state.meshesByPart.get(pin.id)||[]).length>0;
   });
   if(ready)available++;
  });
  var selected=witnessFocusSelect&&witnessFocusSelect.value;
  var selectedWitness=MESH_INTERSECTION_WITNESSES.find(function(witness){return witness.id===selected;});
  var selectedReady=!!selectedWitness&&selectedWitness.assets.every(function(pin){
   var entry=state.entries.find(function(candidate){return candidate.id===pin.id;});
   return !!entry&&entry.fileSha===pin.fileSha&&entry.coordinateFrame!=='local-unregistered'&&(state.meshesByPart.get(pin.id)||[]).length>0;
  });
  if(witnessFocusButton)witnessFocusButton.disabled=state.localFrameActive||!selectedReady;
  if(witnessFocusClearButton)witnessFocusClearButton.disabled=!state.intersectionWitnessFocusId;
  if(witnessFocusSelect)witnessFocusSelect.disabled=state.localFrameActive||available===0;
  if(witnessFocusStatus)witnessFocusStatus.textContent=state.intersectionWitnessFocusId
   ?'Fokus aktiv · '+(selectedWitness?selectedWitness.label:state.intersectionWitnessFocusId)+' · 2 Original-Meshes'
   :'Verfügbar: '+available+'/4 · beide Original-Meshes · keine Transformation';
  root.dataset.hsaIntersectionWitnessFocusAvailableCount=String(available);
  root.dataset.hsaIntersectionWitnessFocusId=state.intersectionWitnessFocusId||'';
 }
 function focusIntersectionWitness(id){
  var witness=MESH_INTERSECTION_WITNESSES.find(function(candidate){return candidate.id===id;});
  if(!witness){setProgress('Kein gültiges geometrisches Mesh-Paar ausgewählt.');return false;}
  if(state.localFrameActive)setLocalFrameActive(false);
  var ready=witness.assets.length===2&&witness.assets.every(function(pin){
   var entry=state.entries.find(function(candidate){return candidate.id===pin.id;});
   return !!entry&&entry.fileSha===pin.fileSha&&entry.coordinateFrame!=='local-unregistered'&&(state.meshesByPart.get(pin.id)||[]).length>0;
  });
  if(!ready){setProgress('Mesh-Paar-Fokus abgelehnt: Mindestens ein exakt SHA-geprüftes Quell-Mesh ist nicht vollständig geladen.');return false;}
  state.intersectionWitnessFocusId=witness.id;
  if(witnessFocusSelect)witnessFocusSelect.value=witness.id;
  if(localSkullInput)localSkullInput.disabled=true;
  if(isolateButton)isolateButton.disabled=true;
  root.querySelectorAll('[data-hsa-region]').forEach(function(input){input.disabled=true;});
  if(!state.intersectionWitnessVisible)setIntersectionWitnessOverlayEnabled(true);
  applyVisibility();
  try{fitCamera();}catch(error){
   clearIntersectionWitnessFocus(false);
   setProgress('Mesh-Paar-Fokus konnte nicht auf die Original-Meshes gerahmt werden: '+(error.message||String(error)));
   return false;
  }
  updateWitnessFocusControls();
  setProgress('Geometrischer Mesh-Paar-Fokus: '+witness.label+' · genau 2 SHA-geprüfte Original-Meshes und der zugehörige Quell-Dreieckzeuge. Keine Zentrierung, Skalierung, Spiegelung oder anatomische Freigabe.');
  return true;
 }
 function clearIntersectionWitnessFocus(refit){
  state.intersectionWitnessFocusId=null;
  if(witnessFocusSelect)witnessFocusSelect.value='';
  root.querySelectorAll('[data-hsa-region]').forEach(function(input){input.disabled=!!state.localFrameActive;});
  if(localSkullInput)localSkullInput.disabled=(state.meshesByPart.get('skull')||[]).length===0||!!state.localFrameActive;
  if(isolateButton)isolateButton.disabled=!state.selectedId;
  applyVisibility();
  updateWitnessFocusControls();
  if(refit!==false){try{fitCamera();}catch(error){setProgress(error.message||String(error));}}
 }
 function isValidBarycentric(weights){
  return Array.isArray(weights)&&weights.length===3&&
   weights.every(function(value){return Number.isFinite(value)&&value>=0&&value<=1;})&&
   Math.abs(weights.reduce(function(sum,value){return sum+value;},0)-1)<=1e-10;
 }
 function resolveRuntimeSourceTriangle(assetId,triangleIndex,expectedVertices){
  var fail=function(reason){root.dataset.hsaIntersectionWitnessRuntimeFailure=reason;return null;};
  var meshes=(state.meshesByPart.get(assetId)||[]).slice();
  if(!meshes.length)return fail('missing-runtime-mesh:'+assetId);
  if(!Number.isInteger(triangleIndex)||triangleIndex<0)return fail('invalid-global-triangle-index:'+assetId);
  if(!Array.isArray(expectedVertices)||expectedVertices.length!==3||
     !expectedVertices.every(function(point){return Array.isArray(point)&&point.length===3&&point.every(Number.isFinite);}))
   return fail('invalid-expected-triangle-vertices:'+assetId);
  var trustedAssociation=function(mesh){return state.runtimeSourceAssociations.get(mesh)||null;};
  var seenSourcePrimitives=new Set();
  for(var associationIndex=0;associationIndex<meshes.length;associationIndex++){
   var trusted=trustedAssociation(meshes[associationIndex]),reported=meshes[associationIndex].userData||{};
   if(!trusted)return fail('missing-trusted-source-association:'+assetId+':mesh:'+associationIndex);
   if(reported.hsaSourceNodeIndex!==trusted.nodeIndex||reported.hsaSourceMeshIndex!==trusted.meshIndex||
      reported.hsaSourcePrimitiveIndex!==trusted.primitiveIndex||reported.hsaSourceNodePath!==trusted.nodePath)
    return fail('runtime-source-association-mismatch:'+assetId+':mesh:'+associationIndex);
   var sourcePrimitiveKey=[trusted.nodeIndex,trusted.meshIndex,trusted.primitiveIndex].join(':');
   if(seenSourcePrimitives.has(sourcePrimitiveKey))
    return fail('duplicate-runtime-source-association:'+assetId+':'+sourcePrimitiveKey);
   seenSourcePrimitives.add(sourcePrimitiveKey);
  }
  meshes.sort(function(a,b){
   var left=trustedAssociation(a),right=trustedAssociation(b);
   return left.nodeIndex-right.nodeIndex||left.meshIndex-right.meshIndex||
    left.primitiveIndex-right.primitiveIndex;
  });
  var cursor=0,match=null;
  state.assembly.updateMatrixWorld(true);
  for(var meshIndex=0;meshIndex<meshes.length;meshIndex++){
   var mesh=meshes[meshIndex],geometry=mesh.geometry;
   var position=geometry&&geometry.getAttribute&&geometry.getAttribute('position');
   var index=geometry&&geometry.getIndex&&geometry.getIndex();
   var association=trustedAssociation(mesh);
   if(!position||!Number.isInteger(association.nodeIndex)||
      !Number.isInteger(association.meshIndex)||
      !Number.isInteger(association.primitiveIndex))return fail('missing-source-association:'+assetId+':mesh:'+meshIndex);
   var elementCount=index?index.count:position.count;
   if(!Number.isInteger(elementCount)||elementCount<=0||elementCount%3!==0)return fail('invalid-runtime-element-count:'+assetId+':mesh:'+meshIndex+':count:'+elementCount);
   var triangleCount=elementCount/3;
   if(triangleIndex>=cursor&&triangleIndex<cursor+triangleCount){
    var localTriangleIndex=triangleIndex-cursor;
    var actual=[],elementIndices=[],positionIndices=[];
    mesh.updateWorldMatrix(true,false);
    for(var vertex=0;vertex<3;vertex++){
     var element=localTriangleIndex*3+vertex;
     var positionIndex=index?index.getX(element):element;
     if(!Number.isInteger(positionIndex)||positionIndex<0||positionIndex>=position.count)return fail('invalid-runtime-position-index:'+assetId+':triangle:'+triangleIndex);
     elementIndices.push(element);
     positionIndices.push(positionIndex);
     var point=new THREE.Vector3(position.getX(positionIndex),position.getY(positionIndex),position.getZ(positionIndex));
     mesh.localToWorld(point);
     state.assembly.worldToLocal(point);
     actual.push(point.toArray());
    }
    var toleranceM=1e-6;
    var residuals=actual.map(function(point,index){
     return Math.hypot(point[0]-expectedVertices[index][0],point[1]-expectedVertices[index][1],point[2]-expectedVertices[index][2]);
    });
    if(residuals.some(function(value){return !Number.isFinite(value)||value>toleranceM;}))return fail('runtime-coordinate-mismatch:'+assetId+':global:'+triangleIndex+':node:'+association.hsaSourceNodeIndex+':mesh:'+association.hsaSourceMeshIndex+':primitive:'+association.hsaSourcePrimitiveIndex+':local:'+localTriangleIndex+':maxResidualM:'+Math.max.apply(Math,residuals));
    match={
     assetId:assetId,globalTriangleIndex:triangleIndex,localTriangleIndex:localTriangleIndex,
     nodeIndex:association.nodeIndex,meshIndex:association.meshIndex,
     primitiveIndex:association.primitiveIndex,nodePath:association.nodePath,
     meshName:String(mesh.name||''),primitiveElementCount:elementCount,positionVertexCount:position.count,
     elementIndices:elementIndices,positionIndices:positionIndices,
     vertexCoordinatesSourceFrame:actual,residualsM:residuals,maxResidualM:Math.max.apply(Math,residuals)
    };
    return match;
   }
   cursor+=triangleCount;
  }
  return fail('global-triangle-not-found:'+assetId+':'+triangleIndex+':runtimeTriangleCount:'+cursor);
 }
 function validateRuntimeWitnessBinding(witness){
  var fail=function(reason){root.dataset.hsaIntersectionWitnessRuntimeFailure=reason;return null;};
  var toleranceM=1e-6;
  if(!Array.isArray(witness.coordinate)||witness.coordinate.length!==3||!witness.coordinate.every(Number.isFinite))
   return fail('invalid-witness-coordinate:'+witness.id);
  if(!Number.isFinite(witness.segmentT)||witness.segmentT<0||witness.segmentT>1)
   return fail('invalid-segment-parameter:'+witness.id);
  if(!isValidBarycentric(witness.faceBarycentric))
   return fail('invalid-face-barycentric:'+witness.id);
  var edgeAsset=witness.assets[0]&&witness.assets[0].id;
  var faceAsset=witness.assets[1]&&witness.assets[1].id;
  var edge=resolveRuntimeSourceTriangle(edgeAsset,witness.edgeTriangleIndex,witness.edgeTriangleVerticesSourceFrame);
  var face=resolveRuntimeSourceTriangle(faceAsset,witness.faceTriangleIndex,witness.faceTriangleVerticesSourceFrame);
  if(!edge||!face||!edge.nodePath||!face.nodePath)return null;
  var edgeVertices=edge.vertexCoordinatesSourceFrame;
  var selectedEdge=[[0,1],[1,2],[2,0]][witness.edgeIndex];
  if(!selectedEdge)return fail('invalid-edge-index:'+witness.id);
  var segment=witness.edgeSegmentVerticesSourceFrame;
  if(!Array.isArray(segment)||segment.length!==2||
     !segment.every(function(point){return Array.isArray(point)&&point.length===3&&point.every(Number.isFinite);}))
   return fail('invalid-edge-segment:'+witness.id);
  var edgeResidual=Math.max(
   Math.hypot(...edgeVertices[selectedEdge[0]].map(function(value,axis){return value-segment[0][axis];})),
   Math.hypot(...edgeVertices[selectedEdge[1]].map(function(value,axis){return value-segment[1][axis];}))
  );
  if(!Number.isFinite(edgeResidual)||edgeResidual>toleranceM){return fail('edge-segment-mismatch:'+witness.id+':residualM:'+edgeResidual);}
  var edgeIntersectionPoint=[0,1,2].map(function(axis){
   return edgeVertices[selectedEdge[0]][axis]+witness.segmentT*(edgeVertices[selectedEdge[1]][axis]-edgeVertices[selectedEdge[0]][axis]);
  });
  var faceIntersectionPoint=[0,1,2].map(function(axis){
   return witness.faceBarycentric[0]*face.vertexCoordinatesSourceFrame[0][axis]+
    witness.faceBarycentric[1]*face.vertexCoordinatesSourceFrame[1][axis]+
    witness.faceBarycentric[2]*face.vertexCoordinatesSourceFrame[2][axis];
  });
  var edgeIntersectionResidual=Math.hypot(...edgeIntersectionPoint.map(function(value,axis){return value-witness.coordinate[axis];}));
  var faceIntersectionResidual=Math.hypot(...faceIntersectionPoint.map(function(value,axis){return value-witness.coordinate[axis];}));
  if(!Number.isFinite(edgeIntersectionResidual)||edgeIntersectionResidual>toleranceM)
   return fail('runtime-edge-intersection-mismatch:'+witness.id+':residualM:'+edgeIntersectionResidual);
  if(!Number.isFinite(faceIntersectionResidual)||faceIntersectionResidual>toleranceM)
   return fail('runtime-face-intersection-mismatch:'+witness.id+':residualM:'+faceIntersectionResidual);
  return {
   edge:edge,face:face,edgeIndex:witness.edgeIndex,edgeSegmentResidualM:edgeResidual,
   edgeIntersectionResidualM:edgeIntersectionResidual,faceIntersectionResidualM:faceIntersectionResidual,
   toleranceM:toleranceM
  };
 }
 if(window.__HALDO_ANATOMY_TEST_HOOKS__===true){
  window.__HALDO_ANATOMY_TEST_API__={
   runWitnessBindingNegativeChecks:function(){
    var witness=MESH_INTERSECTION_WITNESSES[0],assetId=witness.assets[0].id;
    var meshes=state.meshesByPart.get(assetId)||[];
    var mesh=meshes.find(function(candidate){return state.runtimeSourceAssociations.has(candidate);});
    if(!mesh)throw new Error('No trusted runtime source mesh available for negative regression.');
    var checkAssociationField=function(field,mutatedValue){
     var original=mesh.userData[field],result=null,failure='';
     try{
      mesh.userData[field]=mutatedValue;
      result=resolveRuntimeSourceTriangle(assetId,witness.edgeTriangleIndex,witness.edgeTriangleVerticesSourceFrame);
      failure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
     }finally{
      mesh.userData[field]=original;
     }
     return {rejected:result===null,failure:failure};
    };
    var nodeCheck=checkAssociationField('hsaSourceNodeIndex',mesh.userData.hsaSourceNodeIndex+1);
    var meshCheck=checkAssociationField('hsaSourceMeshIndex',mesh.userData.hsaSourceMeshIndex+1);
    var primitiveCheck=checkAssociationField('hsaSourcePrimitiveIndex',mesh.userData.hsaSourcePrimitiveIndex+1);
    var pathCheck=checkAssociationField('hsaSourceNodePath',String(mesh.userData.hsaSourceNodePath)+'#tampered');
    var originalMeshList=meshes;
    var duplicateAssociationResult=null,duplicateAssociationFailure='';
    state.meshesByPart.set(assetId,originalMeshList.concat([mesh]));
    try{
     duplicateAssociationResult=resolveRuntimeSourceTriangle(assetId,witness.edgeTriangleIndex,witness.edgeTriangleVerticesSourceFrame);
     duplicateAssociationFailure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
    }finally{
     state.meshesByPart.set(assetId,originalMeshList);
    }
    var trustedMeshAssociation=state.runtimeSourceAssociations.get(mesh);
    state.runtimeSourceAssociations.delete(mesh);
    var missingTrustedAssociationResult=resolveRuntimeSourceTriangle(assetId,witness.edgeTriangleIndex,witness.edgeTriangleVerticesSourceFrame);
    var missingTrustedAssociationFailure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
    state.runtimeSourceAssociations.set(mesh,trustedMeshAssociation);
    var alteredVertices=witness.edgeTriangleVerticesSourceFrame.map(function(point){return point.slice();});
    alteredVertices[0][0]+=1e-4;
    var coordinateResult=resolveRuntimeSourceTriangle(assetId,witness.edgeTriangleIndex,alteredVertices);
    var coordinateFailure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
    var wrongPositiveTriangleResult=resolveRuntimeSourceTriangle(assetId,witness.edgeTriangleIndex+1,witness.edgeTriangleVerticesSourceFrame);
    var wrongPositiveTriangleFailure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
    var wrongEdgeIndexWitness=Object.assign({},witness,{edgeIndex:(witness.edgeIndex+1)%3});
    var wrongEdgeIndexResult=validateRuntimeWitnessBinding(wrongEdgeIndexWitness);
    var wrongEdgeIndexFailure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
    var alteredSegment=witness.edgeSegmentVerticesSourceFrame.map(function(point){return point.slice();});
    alteredSegment[0][0]+=1e-4;
    var wrongSegmentWitness=Object.assign({},witness,{edgeSegmentVerticesSourceFrame:alteredSegment});
    var wrongSegmentResult=validateRuntimeWitnessBinding(wrongSegmentWitness);
    var wrongSegmentFailure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
    var invalidBarycentricWitness=Object.assign({},witness,{faceBarycentric:[-0.001,0.5,0.501]});
    var invalidBarycentricResult=validateRuntimeWitnessBinding(invalidBarycentricWitness);
    var invalidBarycentricFailure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
    var invalidSegmentParameterWitness=Object.assign({},witness,{segmentT:1.001});
    var invalidSegmentParameterResult=validateRuntimeWitnessBinding(invalidSegmentParameterWitness);
    var invalidSegmentParameterFailure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
    var invalidIndexResult=resolveRuntimeSourceTriangle(assetId,-1,witness.edgeTriangleVerticesSourceFrame);
    var invalidIndexFailure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
    var knownBinding=resolveRuntimeSourceTriangle(assetId,witness.edgeTriangleIndex,witness.edgeTriangleVerticesSourceFrame);
    var indexedMesh=meshes.find(function(candidate){
     var trusted=state.runtimeSourceAssociations.get(candidate)||null;
     return knownBinding&&trusted&&trusted.nodeIndex===knownBinding.nodeIndex&&
      trusted.meshIndex===knownBinding.meshIndex&&trusted.primitiveIndex===knownBinding.primitiveIndex;
    });
    var positionIndexMutationRejected=false,positionIndexMutationFailure='';
    if(!knownBinding||!indexedMesh||!indexedMesh.geometry||!indexedMesh.geometry.getIndex||!indexedMesh.geometry.getIndex()){
     throw new Error('The audited source witness must resolve to an indexed runtime primitive for vertex-index tamper testing.');
    }
    var runtimeIndex=indexedMesh.geometry.getIndex();
    var elementToMutate=knownBinding.elementIndices[0];
    var originalPositionIndex=runtimeIndex.getX(elementToMutate),alternatePositionIndex=-1;
    var positionAttribute=indexedMesh.geometry.getAttribute('position');
    for(var candidateIndex=0;candidateIndex<positionAttribute.count;candidateIndex++){
     if(candidateIndex===originalPositionIndex)continue;
     var deltaX=positionAttribute.getX(candidateIndex)-positionAttribute.getX(originalPositionIndex);
     var deltaY=positionAttribute.getY(candidateIndex)-positionAttribute.getY(originalPositionIndex);
     var deltaZ=positionAttribute.getZ(candidateIndex)-positionAttribute.getZ(originalPositionIndex);
     if(Math.hypot(deltaX,deltaY,deltaZ)>1e-6){alternatePositionIndex=candidateIndex;break;}
    }
    if(alternatePositionIndex<0)throw new Error('No distinct runtime POSITION vertex exists for tamper testing.');
    try{
     runtimeIndex.setX(elementToMutate,alternatePositionIndex);
     runtimeIndex.needsUpdate=true;
     var positionIndexResult=resolveRuntimeSourceTriangle(assetId,witness.edgeTriangleIndex,witness.edgeTriangleVerticesSourceFrame);
     positionIndexMutationRejected=positionIndexResult===null;
     positionIndexMutationFailure=root.dataset.hsaIntersectionWitnessRuntimeFailure||'';
    }finally{
     runtimeIndex.setX(elementToMutate,originalPositionIndex);
     runtimeIndex.needsUpdate=true;
    }
    var barycentricCases={
     vertexA:isValidBarycentric([1,0,0]),
     vertexB:isValidBarycentric([0,1,0]),
     vertexC:isValidBarycentric([0,0,1]),
     edgeMidpoint:isValidBarycentric([0.5,0.5,0]),
     negativeWeightRejected:!isValidBarycentric([-0.001,0.5,0.501]),
     overOneWeightRejected:!isValidBarycentric([1.001,-0.001,0]),
     sumMismatchRejected:!isValidBarycentric([0.2,0.3,0.49]),
     nonFiniteRejected:!isValidBarycentric([0.5,NaN,0.5])
    };
    return {
     nodeRejected:nodeCheck.rejected,nodeFailure:nodeCheck.failure,
     meshRejected:meshCheck.rejected,meshFailure:meshCheck.failure,
     primitiveRejected:primitiveCheck.rejected,primitiveFailure:primitiveCheck.failure,
     pathRejected:pathCheck.rejected,pathFailure:pathCheck.failure,
     duplicateAssociationRejected:duplicateAssociationResult===null,duplicateAssociationFailure:duplicateAssociationFailure,
     missingTrustedAssociationRejected:missingTrustedAssociationResult===null,missingTrustedAssociationFailure:missingTrustedAssociationFailure,
     coordinateRejected:coordinateResult===null,coordinateFailure:coordinateFailure,
     wrongPositiveTriangleRejected:wrongPositiveTriangleResult===null,wrongPositiveTriangleFailure:wrongPositiveTriangleFailure,
     wrongEdgeIndexRejected:wrongEdgeIndexResult===null,wrongEdgeIndexFailure:wrongEdgeIndexFailure,
     wrongSegmentRejected:wrongSegmentResult===null,wrongSegmentFailure:wrongSegmentFailure,
     invalidBarycentricRejected:invalidBarycentricResult===null,invalidBarycentricFailure:invalidBarycentricFailure,
     invalidSegmentParameterRejected:invalidSegmentParameterResult===null,invalidSegmentParameterFailure:invalidSegmentParameterFailure,
     invalidIndexRejected:invalidIndexResult===null,invalidIndexFailure:invalidIndexFailure,
     positionIndexMutationRejected:positionIndexMutationRejected,positionIndexMutationFailure:positionIndexMutationFailure,
     barycentricCases:barycentricCases
    };
   },
   runBoundaryComponentTopologyNegativeChecks:function(){
    var evidence=state.boundaryComponentEvidence;
    if(!evidence||!Array.isArray(evidence.records)||evidence.records.length!==4)
     throw new Error('Boundary component evidence is not loaded for topology regression.');
    var validRecordCount=0,mutations={};
    var firstRecord=evidence.records[0];
    var sourceMeshes=state.meshesByPart.get(firstRecord.sourceAssetId)||[];
    var sourceMesh=sourceMeshes.find(function(candidate){
     var association=state.runtimeSourceAssociations.get(candidate)||null;
     return association&&association.nodeIndex===firstRecord.sourceNodeIndex&&
      association.meshIndex===firstRecord.sourceMeshIndex&&association.primitiveIndex===firstRecord.sourcePrimitiveIndex;
    });
    if(!sourceMesh)throw new Error('No exact runtime primitive found for boundary topology negative checks.');
    evidence.records.forEach(function(record){
     var meshes=state.meshesByPart.get(record.sourceAssetId)||[];
     var exact=meshes.filter(function(candidate){
      var association=state.runtimeSourceAssociations.get(candidate)||null;
      return association&&association.nodeIndex===record.sourceNodeIndex&&
       association.meshIndex===record.sourceMeshIndex&&association.primitiveIndex===record.sourcePrimitiveIndex;
     });
     if(exact.length!==1)throw new Error('Boundary topology record must resolve to one runtime primitive: '+record.sourceAssetId);
     var result=verifyBoundaryComponentRuntimeTopology(record,exact[0]);
     if(!result.valid)throw new Error('Valid boundary topology record rejected: '+record.sourceAssetId+':'+result.reason);
     validRecordCount++;
    });
    var clone=function(value){return JSON.parse(JSON.stringify(value));};
    var changed=clone(firstRecord);
    changed.boundaryEdges.pop();
    mutations.missingEdgeRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);
    changed.boundaryEdges[0].incidentTriangleIndices=[999999999];
    mutations.wrongIncidentTriangleRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);
    changed.boundaryEdges.push(clone(changed.boundaryEdges[0]));
    mutations.duplicateEdgeRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);
    changed.incidentTriangleIndices.pop();
    mutations.incompleteTriangleUnionRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);
    changed.boundaryEdges[0].sourcePositionIndices[0]=sourceMesh.geometry.getAttribute('position').count+10;
    mutations.outOfRangePositionRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);changed.sourceNodeIndex+=1;
    mutations.wrongNodeAssociationRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);changed.sourceMeshIndex+=1;
    mutations.wrongMeshAssociationRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);changed.sourcePrimitiveIndex+=1;
    mutations.wrongPrimitiveAssociationRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);changed.focusTriangleIndex=Number.MAX_SAFE_INTEGER;
    mutations.outOfRangeFocusTriangleRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);changed.focusEdgeIndex=3;
    mutations.outOfRangeFocusEdgeRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);changed.boundaryVertexCoordinates.pop();
    mutations.missingVertexRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    changed=clone(firstRecord);changed.classification='branched';
    mutations.wrongComponentClassificationRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    var positionCount=sourceMesh.geometry.getAttribute('position').count;
    var existingEdgeKeys=new Set(firstRecord.boundaryEdges.map(function(edge){
     return [Math.min(edge.sourcePositionIndices[0],edge.sourcePositionIndices[1]),
      Math.max(edge.sourcePositionIndices[0],edge.sourcePositionIndices[1])].join(':');
    }));
    var firstEdge=firstRecord.boundaryEdges[0],replacementVertex=null;
    for(var vertexRecordIndex=0;vertexRecordIndex<firstRecord.boundaryVertexCoordinates.length;vertexRecordIndex++){
     var candidateVertex=firstRecord.boundaryVertexCoordinates[vertexRecordIndex].sourcePositionIndex;
     var candidateKey=[Math.min(firstEdge.sourcePositionIndices[0],candidateVertex),
      Math.max(firstEdge.sourcePositionIndices[0],candidateVertex)].join(':');
     if(candidateVertex!==firstEdge.sourcePositionIndices[0]&&candidateVertex!==firstEdge.sourcePositionIndices[1]&&
        candidateVertex<positionCount&&!existingEdgeKeys.has(candidateKey)){replacementVertex=candidateVertex;break;}
    }
    if(replacementVertex===null)throw new Error('No unused in-range boundary vertex pair exists for topology negative testing.');
    changed=clone(firstRecord);changed.boundaryEdges[0].sourcePositionIndices[1]=replacementVertex;
    mutations.nonBoundaryEdgeRejected=!verifyBoundaryComponentRuntimeTopology(changed,sourceMesh).valid;
    return {validRecordCount:validRecordCount,allFourRecordsValid:validRecordCount===4,mutations:mutations};
   },
   runBoundaryComponentRenderAudit:function(){
    var group=state.boundaryComponentGroup;
    if(!group||group.children.length!==4)throw new Error('Four verified boundary component groups are required for render audit.');
    var components=group.children.map(function(component){
     var lines=component.children.find(function(child){return child.type==='LineSegments';});
     var markers=component.children.find(function(child){return child.type==='Points';});
     var linePosition=lines&&lines.geometry&&lines.geometry.getAttribute('position');
     var markerPosition=markers&&markers.geometry&&markers.geometry.getAttribute('position');
     if(!lines||!markers||!linePosition||!markerPosition||!lines.material||!markers.material)
      throw new Error('Boundary component requires source lines and vertex markers: '+component.name);
     return {
      candidateId:component.userData.hsaBoundaryCandidateId,
      sourceAssetId:component.userData.hsaBoundarySourceAssetId,
      markerCount:component.userData.hsaBoundaryMarkerCount,
      lineVertexCount:linePosition.count,
      markerVertexCount:markerPosition.count,
      lineColorHex:lines.material.color.getHex(),
      markerColorHex:markers.material.color.getHex(),
      markerSize:markers.material.size,
      markerDepthTest:markers.material.depthTest
     };
    });
    return {
     componentCount:components.length,
     lineVertexCount:components.reduce(function(sum,item){return sum+item.lineVertexCount;},0),
     markerVertexCount:components.reduce(function(sum,item){return sum+item.markerVertexCount;},0),
     components:components
    };
   },
   runBoundaryFaceAdjacencyAudit:function(){
    var evidence=state.boundaryComponentEvidence;
    if(!evidence||!Array.isArray(evidence.records)||evidence.records.length!==4)
     throw new Error('Boundary face audit requires exactly four loaded evidence records.');
    if(!state.assembly)throw new Error('The common source-frame assembly is unavailable.');
    var summarize=function(values){
     if(!values.length)return {count:0,min:null,median:null,mean:null,max:null};
     var sorted=values.slice().sort(function(a,b){return a-b;});
     return {count:sorted.length,min:sorted[0],median:sorted[Math.floor(sorted.length/2)],
      mean:sorted.reduce(function(sum,value){return sum+value;},0)/sorted.length,max:sorted[sorted.length-1]};
    };
    var records=[];
    evidence.records.forEach(function(record){
     var matches=(state.meshesByPart.get(record.sourceAssetId)||[]).filter(function(candidate){
      var association=state.runtimeSourceAssociations.get(candidate)||null;
      return association&&association.nodeIndex===record.sourceNodeIndex&&
       association.meshIndex===record.sourceMeshIndex&&association.primitiveIndex===record.sourcePrimitiveIndex;
     });
     if(matches.length!==1)throw new Error('Boundary face audit source primitive count mismatch: '+record.sourceAssetId);
     var mesh=matches[0],topology=verifyBoundaryComponentRuntimeTopology(record,mesh);
     if(!topology.valid)throw new Error('Boundary face audit topology rejected: '+record.sourceAssetId+':'+topology.reason);
     var geometry=mesh.geometry,position=geometry.getAttribute('position'),index=geometry.getIndex&&geometry.getIndex();
     if(!position)throw new Error('Boundary face audit POSITION data missing: '+record.sourceAssetId);
     mesh.updateWorldMatrix(true,false);state.assembly.updateMatrixWorld(true);
     var vertexCache=new Map();
     var pointAt=function(positionIndex){
      if(!Number.isInteger(positionIndex)||positionIndex<0||positionIndex>=position.count)
       throw new Error('Boundary face audit POSITION index out of range: '+record.sourceAssetId+':'+positionIndex);
      if(!vertexCache.has(positionIndex)){
       var point=new THREE.Vector3(position.getX(positionIndex),position.getY(positionIndex),position.getZ(positionIndex));
       mesh.localToWorld(point);state.assembly.worldToLocal(point);
       vertexCache.set(positionIndex,point);
      }
      return vertexCache.get(positionIndex);
     };
     var triangleIds=function(globalTriangleIndex){
      var localTriangleIndex=globalTriangleIndex-topology.globalTriangleOffset;
      if(!Number.isInteger(localTriangleIndex)||localTriangleIndex<0||localTriangleIndex>=topology.triangleCount)
       throw new Error('Boundary face audit triangle index out of selected primitive: '+record.sourceAssetId+':'+globalTriangleIndex);
      var ids=[];
      for(var corner=0;corner<3;corner++){
       var element=localTriangleIndex*3+corner;
       ids.push(index?index.getX(element):element);
      }
      return ids;
     };
     var faceForTriangle=function(globalTriangleIndex){
      var ids=triangleIds(globalTriangleIndex),a=pointAt(ids[0]),b=pointAt(ids[1]),c=pointAt(ids[2]);
      var ab=b.clone().sub(a),ac=c.clone().sub(a),bc=c.clone().sub(b);
      var cross=ab.clone().cross(ac),twiceArea=cross.length(),area=twiceArea*.5;
      var edgeLengths=[ab.length(),bc.length(),c.distanceTo(a)];
      var longest=Math.max.apply(Math,edgeLengths),shortest=Math.min.apply(Math,edgeLengths);
      var normal=twiceArea>1e-14?cross.multiplyScalar(1/twiceArea):null;
      return {triangleIndex:globalTriangleIndex,positionIndices:ids,areaM2:area,
       normal:normal?normal.toArray():null,minEdgeM:shortest,maxEdgeM:longest,
       minAltitudeM:longest>0?twiceArea/longest:0,degenerate:!(twiceArea>1e-14)};
     };
     var boundaryVertices=new Set(record.boundaryVertexCoordinates.map(function(vertex){return vertex.sourcePositionIndex;}));
     var edgeKey=function(a,b){return Math.min(a,b)+':'+Math.max(a,b);};
     var edgeIncidence=new Map(),oneRingFaces=[],vertexTriangleCounts=new Map();
     for(var localTriangle=0;localTriangle<topology.triangleCount;localTriangle++){
      var globalTriangle=topology.globalTriangleOffset+localTriangle,ids=triangleIds(globalTriangle);
      var touchesBoundary=ids.some(function(id){return boundaryVertices.has(id);});
      if(touchesBoundary){
       var face=faceForTriangle(globalTriangle);oneRingFaces.push(face);
       ids.forEach(function(id){if(boundaryVertices.has(id))vertexTriangleCounts.set(id,(vertexTriangleCounts.get(id)||0)+1);});
      }
      [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]].forEach(function(pair){
       var key=edgeKey(pair[0],pair[1]);
       if(!edgeIncidence.has(key))edgeIncidence.set(key,{indices:[Math.min(pair[0],pair[1]),Math.max(pair[0],pair[1])],triangles:[]});
       edgeIncidence.get(key).triangles.push(globalTriangle);
      });
     }
     var edgeFaces=record.boundaryEdges.map(function(edge,edgeIndex){
      var incident=Array.isArray(edge.incidentTriangleIndices)?edge.incidentTriangleIndices:[];
      var expectedKey=edgeKey(edge.sourcePositionIndices[0],edge.sourcePositionIndices[1]);
      var incidence=edgeIncidence.get(expectedKey);
      var faceRecords=incident.map(faceForTriangle);
      var ids=faceRecords.length?faceRecords[0].positionIndices:[];
      var contains=ids.indexOf(edge.sourcePositionIndices[0])>=0&&ids.indexOf(edge.sourcePositionIndices[1])>=0;
      var a=pointAt(edge.sourcePositionIndices[0]),b=pointAt(edge.sourcePositionIndices[1]);
      return {boundaryEdgeIndex:edgeIndex,positionIndices:edge.sourcePositionIndices.slice(),
       incidentTriangleIndices:incident.slice(),runtimeIncidentTriangleIndices:incidence?incidence.triangles.slice():[],
       runtimeIncidentFaceCount:incidence?incidence.triangles.length:0,
       edgeLengthM:a.distanceTo(b),faceContainsBothEdgeVertices:contains,
       incidentFaces:faceRecords};
     });
     var orderedEdgeIndices=[],usedEdges=new Set(),firstEdge=record.boundaryEdges[0];
     var loopStart=firstEdge.sourcePositionIndices[0],loopCurrent=firstEdge.sourcePositionIndices[1];
     orderedEdgeIndices.push(0);usedEdges.add(0);
     while(orderedEdgeIndices.length<record.boundaryEdges.length){
      var nextIndex=-1,nextVertex=null;
      for(var candidateIndex=0;candidateIndex<record.boundaryEdges.length;candidateIndex++){
       if(usedEdges.has(candidateIndex))continue;
       var pair=record.boundaryEdges[candidateIndex].sourcePositionIndices;
       if(pair[0]===loopCurrent){nextIndex=candidateIndex;nextVertex=pair[1];break;}
       if(pair[1]===loopCurrent){nextIndex=candidateIndex;nextVertex=pair[0];break;}
      }
      if(nextIndex<0)break;
      orderedEdgeIndices.push(nextIndex);usedEdges.add(nextIndex);loopCurrent=nextVertex;
     }
     var loopClosed=orderedEdgeIndices.length===record.boundaryEdges.length&&loopCurrent===loopStart;
     var orderedNormals=orderedEdgeIndices.map(function(edgeIndex){
      var faces=edgeFaces[edgeIndex].incidentFaces;
      return faces.length?faces[0].normal:null;
     });
     var normalTurns=[];
     for(var normalIndex=0;normalIndex<orderedNormals.length;normalIndex++){
      var left=orderedNormals[normalIndex],right=orderedNormals[(normalIndex+1)%orderedNormals.length];
      if(!left||!right)continue;
      var cosine=left.reduce(function(sum,value,axis){return sum+value*right[axis];},0);
      normalTurns.push(Math.acos(Math.max(-1,Math.min(1,cosine)))*180/Math.PI);
     }
     var oneRingEdgeKeys=new Set();
     oneRingFaces.forEach(function(face){
      var ids=face.positionIndices;
      [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]].forEach(function(pair){
       if(boundaryVertices.has(pair[0])||boundaryVertices.has(pair[1]))oneRingEdgeKeys.add(edgeKey(pair[0],pair[1]));
      });
     });
     var oneRingIncidenceCounts=Array.from(oneRingEdgeKeys).map(function(key){
      var item=edgeIncidence.get(key);return item?item.triangles.length:0;
     });
     var oneRingAreas=oneRingFaces.map(function(face){return face.areaM2;});
     var oneRingTriangleSet=new Set(oneRingFaces.map(function(face){return face.triangleIndex;}));
     var oneRingFaceMap=new Map(oneRingFaces.map(function(face){return [face.triangleIndex,face];}));
     var oneRingSharedEdgeNormalTurns=[];
     edgeIncidence.forEach(function(item){
      if(item.triangles.length!==2||!oneRingTriangleSet.has(item.triangles[0])||!oneRingTriangleSet.has(item.triangles[1]))return;
      var left=oneRingFaceMap.get(item.triangles[0]),right=oneRingFaceMap.get(item.triangles[1]);
      if(!left||!right||!left.normal||!right.normal)return;
      var cosine=left.normal.reduce(function(sum,value,axis){return sum+value*right.normal[axis];},0);
      oneRingSharedEdgeNormalTurns.push(Math.acos(Math.max(-1,Math.min(1,cosine)))*180/Math.PI);
     });
     records.push({
      candidateId:record.candidateId,sourceAssetId:record.sourceAssetId,
      sourceAssetGitBlobSha:record.sourceAssetGitBlobSha,
      primitiveTriangleCount:topology.triangleCount,sourcePositionCount:position.count,
      boundaryVertexCount:boundaryVertices.size,boundaryEdgeCount:edgeFaces.length,
      boundaryIncidentTriangleIndexCount:record.incidentTriangleCount,
      boundaryFacesAllContainTheirEdge:edgeFaces.every(function(edge){return edge.faceContainsBothEdgeVertices;}),
      boundaryEdgesHaveExactlyOneRuntimeIncidentFace:edgeFaces.every(function(edge){return edge.runtimeIncidentFaceCount===1;}),
      boundaryLoopClosed:loopClosed,orderedBoundaryEdgeIndices:orderedEdgeIndices,
      boundaryFaceAreaM2:summarize(edgeFaces.map(function(edge){return edge.incidentFaces[0]?edge.incidentFaces[0].areaM2:0;})),
      boundaryEdgeLengthM:summarize(edgeFaces.map(function(edge){return edge.edgeLengthM;})),
      boundaryFaceMinAltitudeM:summarize(edgeFaces.map(function(edge){return edge.incidentFaces[0]?edge.incidentFaces[0].minAltitudeM:0;})),
      boundaryFaceNormalTurnDegrees:summarize(normalTurns),
      boundaryFaceNormalTurnValuesDegrees:normalTurns,
      degenerateBoundaryFaceCount:edgeFaces.filter(function(edge){return edge.incidentFaces.some(function(face){return face.degenerate;});}).length,
      oneRingTriangleCount:oneRingFaces.length,
      oneRingFaceAreaM2:summarize(oneRingAreas),
      oneRingSharedEdgeAdjacencyCount:oneRingSharedEdgeNormalTurns.length,
      oneRingSharedEdgeNormalTurnDegrees:summarize(oneRingSharedEdgeNormalTurns),
      oneRingTriangles:oneRingFaces,
      oneRingDegenerateTriangleCount:oneRingFaces.filter(function(face){return face.degenerate;}).length,
      boundaryVertexIncidentTriangleCounts:summarize(Array.from(vertexTriangleCounts.values())),
      oneRingBoundaryAdjacentEdgeCount:oneRingEdgeKeys.size,
      oneRingBoundaryAdjacentEdgeIncidence:{open:oneRingIncidenceCounts.filter(function(count){return count===1;}).length,
       manifold:oneRingIncidenceCounts.filter(function(count){return count===2;}).length,
       nonManifold:oneRingIncidenceCounts.filter(function(count){return count>2;}).length,
       missing:oneRingIncidenceCounts.filter(function(count){return count===0;}).length},
      boundaryEdges:edgeFaces.map(function(edge){return {boundaryEdgeIndex:edge.boundaryEdgeIndex,
       positionIndices:edge.positionIndices,incidentTriangleIndices:edge.incidentTriangleIndices,
       runtimeIncidentTriangleIndices:edge.runtimeIncidentTriangleIndices,
       runtimeIncidentFaceCount:edge.runtimeIncidentFaceCount,edgeLengthM:edge.edgeLengthM,
       faceContainsBothEdgeVertices:edge.faceContainsBothEdgeVertices,
       incidentFaces:edge.incidentFaces};})
     });
    });
    return {method:'decoded Three.js runtime geometry; mesh-local vertices transformed into common viewer source frame',
     classification:'geometric diagnostics only; no anatomical surface or joint classification',
     recordCount:records.length,totalBoundaryVertices:records.reduce(function(sum,item){return sum+item.boundaryVertexCount;},0),
     totalBoundaryEdges:records.reduce(function(sum,item){return sum+item.boundaryEdgeCount;},0),
     records:records};
    },
    runBilateralBoundaryComponentAudit:function(){
     var evidence=state.boundaryComponentEvidence;
     if(!evidence||!Array.isArray(evidence.records)||evidence.records.length!==4)
      throw new Error('Bilateral boundary audit requires the four SHA-pinned candidate records.');
     if(!state.assembly)throw new Error('The common viewer source frame is unavailable.');
     var pairs=[{side:'left_tibia',right:'right_tibia'},{side:'left_talus',right:'right_talus'}];
     var distance=function(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);};
     var reflectSagittal=function(point){return [-point[0],point[1],point[2]];};
     var summarize=function(values){
      if(!values.length)return {count:0,min:null,median:null,mean:null,max:null};
      var sorted=values.slice().sort(function(a,b){return a-b;});
      return {count:sorted.length,min:sorted[0],median:sorted[Math.floor(sorted.length/2)],
       mean:sorted.reduce(function(sum,value){return sum+value;},0)/sorted.length,max:sorted[sorted.length-1]};
     };
     var resolve=function(assetId){
      var record=evidence.records.find(function(item){return item.sourceAssetId===assetId;});
      if(!record)throw new Error('Missing bilateral source record: '+assetId);
      var entry=state.entries.find(function(item){return item.id===assetId;});
      if(!entry||entry.fileSha!==record.sourceAssetGitBlobSha||entry.coordinateFrame==='local-unregistered')
       throw new Error('Bilateral source asset SHA/frame mismatch: '+assetId);
      var matches=(state.meshesByPart.get(assetId)||[]).filter(function(mesh){
       var association=state.runtimeSourceAssociations.get(mesh);
       return association&&association.nodeIndex===record.sourceNodeIndex&&
        association.meshIndex===record.sourceMeshIndex&&association.primitiveIndex===record.sourcePrimitiveIndex;
      });
      if(matches.length!==1)throw new Error('Bilateral exact runtime primitive count mismatch: '+assetId+':'+matches.length);
      var mesh=matches[0],topology=verifyBoundaryComponentRuntimeTopology(record,mesh);
      if(!topology.valid)throw new Error('Bilateral source topology rejected: '+assetId+':'+topology.reason);
      var geometry=mesh.geometry,position=geometry.getAttribute('position'),index=geometry.getIndex&&geometry.getIndex();
      mesh.updateWorldMatrix(true,false);state.assembly.updateMatrixWorld(true);
      var vertices=Array.from({length:position.count},function(_,i){
       var point=new THREE.Vector3(position.getX(i),position.getY(i),position.getZ(i));
       mesh.localToWorld(point);state.assembly.worldToLocal(point);return point.toArray();
      });
      var sourceFrameBoundsM={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
      vertices.forEach(function(point){
       point.forEach(function(value,axis){
        sourceFrameBoundsM.min[axis]=Math.min(sourceFrameBoundsM.min[axis],value);
        sourceFrameBoundsM.max[axis]=Math.max(sourceFrameBoundsM.max[axis],value);
       });
      });
      sourceFrameBoundsM.extent=sourceFrameBoundsM.max.map(function(value,axis){return value-sourceFrameBoundsM.min[axis];});
      var edgeIncidence=new Map(),triangleRecords=[],edgeKey=function(a,b){return Math.min(a,b)+':'+Math.max(a,b);};
      var elementCount=index?index.count:position.count;
      if(elementCount%3!==0)throw new Error('Bilateral primitive index count is not triangular: '+assetId);
      for(var tri=0;tri<elementCount/3;tri++){
       var ids=[];
       for(var corner=0;corner<3;corner++)ids.push(index?index.getX(tri*3+corner):tri*3+corner);
       if(ids.some(function(positionIndex){return !Number.isInteger(positionIndex)||positionIndex<0||positionIndex>=vertices.length;}))
        throw new Error('Bilateral triangle POSITION index is invalid: '+assetId+':'+tri);
       triangleRecords.push({triangleIndex:tri,positionIndices:ids});
       [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]].forEach(function(pair){
        var key=edgeKey(pair[0],pair[1]);
        if(!edgeIncidence.has(key))edgeIncidence.set(key,{indices:[Math.min(pair[0],pair[1]),Math.max(pair[0],pair[1])],triangles:[]});
        edgeIncidence.get(key).triangles.push(tri);
       });
      }
      var vectorSubtract=function(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]];};
      var vectorCross=function(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];};
      var vectorLength=function(a){return Math.hypot(a[0],a[1],a[2]);};
      var triangleGeometryEvidence=function(triangle){
       var coords=triangle.positionIndices.map(function(positionIndex){return vertices[positionIndex].slice();});
       var ab=vectorSubtract(coords[1],coords[0]),ac=vectorSubtract(coords[2],coords[0]),bc=vectorSubtract(coords[2],coords[1]);
       var cross=vectorCross(ab,ac),twiceArea=vectorLength(cross),areaM2=twiceArea*.5;
       return {
        triangleIndex:triangle.triangleIndex,positionIndices:triangle.positionIndices.slice(),
        sourceFrameCoordinates:coords,areaM2:areaM2,
        normalSourceFrame:twiceArea>1e-14?cross.map(function(value){return value/twiceArea;}):null,
        centroidSourceFrame:coords[0].map(function(value,axis){return (value+coords[1][axis]+coords[2][axis])/3;}),
        edgeLengthsM:[vectorLength(ab),vectorLength(bc),vectorLength(ac)],
        degenerate:!(twiceArea>1e-14)
       };
      };
      var boundaryEdges=Array.from(edgeIncidence.values()).filter(function(item){return item.triangles.length===1;});
      var nonManifoldEdgeCount=Array.from(edgeIncidence.values()).filter(function(item){return item.triangles.length>2;}).length;
      var adjacency=new Map();
      boundaryEdges.forEach(function(edge,edgeIndex){
       edge.indices.forEach(function(vertex){
        if(!adjacency.has(vertex))adjacency.set(vertex,[]);
        adjacency.get(vertex).push(edgeIndex);
       });
      });
      var unused=new Set(adjacency.keys()),components=[];
      while(unused.size){
       var start=unused.values().next().value,stack=[start],verticesInComponent=new Set(),edgesInComponent=new Set();
       unused.delete(start);
       while(stack.length){
        var vertex=stack.pop();verticesInComponent.add(vertex);
        (adjacency.get(vertex)||[]).forEach(function(edgeIndex){
         edgesInComponent.add(edgeIndex);
         var pair=boundaryEdges[edgeIndex].indices;
         var other=pair[0]===vertex?pair[1]:pair[0];
         if(unused.has(other)){unused.delete(other);stack.push(other);}
        });
       }
       var degreeValues=Array.from(verticesInComponent).map(function(vertex){return (adjacency.get(vertex)||[]).length;});
       var edgeIndices=Array.from(edgesInComponent).sort(function(a,b){return a-b;});
       var componentCoordinates=Array.from(verticesInComponent).map(function(vertex){return vertices[vertex];});
       var perimeter=edgeIndices.reduce(function(sum,edgeIndex){
        var pair=boundaryEdges[edgeIndex].indices;return sum+distance(vertices[pair[0]],vertices[pair[1]]);
       },0);
       components.push({edgeIndices:edgeIndices,vertexIndices:Array.from(verticesInComponent).sort(function(a,b){return a-b;}),
        edgeCount:edgesInComponent.size,vertexCount:verticesInComponent.size,
        degreeMin:Math.min.apply(Math,degreeValues),degreeMax:Math.max.apply(Math,degreeValues),
        closedLoop:degreeValues.length>0&&degreeValues.every(function(value){return value===2;}),
        perimeterM:perimeter,coordinates:componentCoordinates});
      }
      components.sort(function(a,b){return b.edgeCount-a.edgeCount||a.vertexCount-b.vertexCount;});
      var candidateEdges=new Set(record.boundaryEdges.map(function(edge){return edgeKey(edge.sourcePositionIndices[0],edge.sourcePositionIndices[1]);}));
      var candidateComponentIndices=[];
      components.forEach(function(component,componentIndex){
       var keys=new Set(component.edgeIndices.map(function(edgeIndex){var pair=boundaryEdges[edgeIndex].indices;return edgeKey(pair[0],pair[1]);}));
       if(keys.size===candidateEdges.size&&Array.from(candidateEdges).every(function(key){return keys.has(key);}))
        candidateComponentIndices.push(componentIndex);
      });
      return {assetId:assetId,assetBlobSha:entry.fileSha,nodeIndex:record.sourceNodeIndex,
       meshIndex:record.sourceMeshIndex,primitiveIndex:record.sourcePrimitiveIndex,
       positionCount:position.count,triangleCount:elementCount/3,
       boundaryEdgeCount:boundaryEdges.length,nonManifoldEdgeCount:nonManifoldEdgeCount,
       boundaryComponentCount:components.length,candidateComponentIndices:candidateComponentIndices,
       sourceFrameBoundsM:sourceFrameBoundsM,
       components:components.map(function(component,componentIndex){
        var boundaryPositionVertices=component.vertexIndices.map(function(positionIndex){
         return {sourcePositionIndex:positionIndex,sourceFrameCoordinate:vertices[positionIndex].slice()};
        });
        var bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
        boundaryPositionVertices.forEach(function(vertex){
         vertex.sourceFrameCoordinate.forEach(function(value,axis){
          bounds.min[axis]=Math.min(bounds.min[axis],value);
          bounds.max[axis]=Math.max(bounds.max[axis],value);
         });
        });
        bounds.extent=bounds.max.map(function(value,axis){return value-bounds.min[axis];});
        var componentBoundaryEdges=component.edgeIndices.map(function(edgeIndex){
         var edge=boundaryEdges[edgeIndex],a=edge.indices[0],b=edge.indices[1];
         var incidentFaces=edge.triangles.map(function(triangleIndex){
          var triangle=triangleRecords[triangleIndex];
          if(!triangle)throw new Error('Boundary edge incident triangle is missing: '+assetId+':'+triangleIndex);
          return triangleGeometryEvidence(triangle);
         });
         return {
          sourceEdgeIndex:edgeIndex,sourcePositionIndices:[a,b],
          sourceFrameEndpoints:[vertices[a].slice(),vertices[b].slice()],
          incidentTriangleIndices:edge.triangles.slice(),runtimeIncidentFaceCount:edge.triangles.length,
          edgeLengthM:distance(vertices[a],vertices[b]),incidentFaces:incidentFaces
         };
        });
        var componentVertexSet=new Set(component.vertexIndices);
        var oneRingTriangles=triangleRecords.filter(function(triangle){
         return triangle.positionIndices.some(function(positionIndex){return componentVertexSet.has(positionIndex);});
        }).map(triangleGeometryEvidence);
        var boundaryIncidentTriangleIds=Array.from(new Set(componentBoundaryEdges.flatMap(function(edge){
         return edge.incidentTriangleIndices;
        }))).sort(function(a,b){return a-b;});
        var boundaryIncidentTriangleRecords=boundaryIncidentTriangleIds.map(function(triangleIndex){
         var triangle=triangleRecords[triangleIndex];
         if(!triangle)throw new Error('Boundary component incident triangle record is missing: '+assetId+':'+triangleIndex);
         return triangleGeometryEvidence(triangle);
        });
        return {
         componentIndex:componentIndex,edgeCount:component.edgeCount,vertexCount:component.vertexCount,
         degreeMin:component.degreeMin,degreeMax:component.degreeMax,closedLoop:component.closedLoop,
         perimeterM:component.perimeterM,boundsSourceFrameM:bounds,
         boundaryPositionVertices:boundaryPositionVertices,boundaryEdges:componentBoundaryEdges,
         boundaryIncidentTriangleCount:boundaryIncidentTriangleRecords.length,
         boundaryIncidentTriangleRecords:boundaryIncidentTriangleRecords,
         oneRingTriangleCount:oneRingTriangles.length,oneRingTriangles:oneRingTriangles,
         oneRingDegenerateTriangleCount:oneRingTriangles.filter(function(triangle){return triangle.degenerate;}).length,
         vertexIndices:component.vertexIndices.slice(),
         coordinates:boundaryPositionVertices.map(function(vertex){return vertex.sourceFrameCoordinate;})
        };
       }),
       vertices:vertices,
       triangles:triangleRecords.map(function(triangle){return {
        triangleIndex:triangle.triangleIndex,positionIndices:triangle.positionIndices.slice()
       };})};
     };
     var nearest=function(source,target){
      var distances=source.map(function(point){
       var minimum=Infinity;
       target.forEach(function(candidate){var d=distance(point,candidate);if(d<minimum)minimum=d;});
       return minimum;
      });
      return {distances:distances,summary:summarize(distances),
       within1um:distances.filter(function(value){return value<=1e-6;}).length,
       within01mm:distances.filter(function(value){return value<=1e-4;}).length,
       within1mm:distances.filter(function(value){return value<=1e-3;}).length};
     };
     var compareSets=function(leftPoints,rightPoints){
      var reflectedLeft=leftPoints.map(reflectSagittal);
      var forward=nearest(reflectedLeft,rightPoints),reverse=nearest(rightPoints,reflectedLeft);
      return {leftToRight:forward.summary,rightToLeft:reverse.summary,
       leftToRightWithin1um:forward.within1um,leftToRightWithin01mm:forward.within01mm,
       leftToRightWithin1mm:forward.within1mm,rightToLeftWithin1um:reverse.within1um,
       rightToLeftWithin01mm:reverse.within01mm,rightToLeftWithin1mm:reverse.within1mm};
     };
     var output=pairs.map(function(pair){
      var left=resolve(pair.side),right=resolve(pair.right);
      var fullMeshMirror=compareSets(left.vertices,right.vertices);
      var componentPairs=[];
      left.components.forEach(function(leftComponent,leftIndex){
       right.components.forEach(function(rightComponent,rightIndex){
        var comparison=compareSets(leftComponent.coordinates,rightComponent.coordinates);
        componentPairs.push({leftComponentIndex:leftIndex,rightComponentIndex:rightIndex,
         leftEdgeCount:leftComponent.edgeCount,rightEdgeCount:rightComponent.edgeCount,
         leftPerimeterM:leftComponent.perimeterM,rightPerimeterM:rightComponent.perimeterM,
         comparison:comparison});
       });
      });
      componentPairs.sort(function(a,b){
       return Math.max(a.comparison.leftToRight.max,a.comparison.rightToLeft.max)-
        Math.max(b.comparison.leftToRight.max,b.comparison.rightToLeft.max);
      });
      var recordLeft=evidence.records.find(function(item){return item.sourceAssetId===pair.side;});
      var recordRight=evidence.records.find(function(item){return item.sourceAssetId===pair.right;});
      return {leftAssetId:pair.side,rightAssetId:pair.right,
       leftBoundaryComponents:left.boundaryComponentCount,rightBoundaryComponents:right.boundaryComponentCount,
       leftBoundaryEdges:left.boundaryEdgeCount,rightBoundaryEdges:right.boundaryEdgeCount,
       leftNonManifoldEdgeCount:left.nonManifoldEdgeCount,rightNonManifoldEdgeCount:right.nonManifoldEdgeCount,
       leftCandidateComponentIndices:left.candidateComponentIndices,
       rightCandidateComponentIndices:right.candidateComponentIndices,
       leftCandidateEdgeCount:recordLeft.edgeCount,rightCandidateEdgeCount:recordRight.edgeCount,
       leftCandidateVertexCount:recordLeft.vertexCount,rightCandidateVertexCount:recordRight.vertexCount,
       fullMeshMirror:fullMeshMirror,
       leftSourceFrameBoundsM:left.sourceFrameBoundsM,
       rightSourceFrameBoundsM:right.sourceFrameBoundsM,
       leftSourceFrameVertices:left.vertices,
       rightSourceFrameVertices:right.vertices,
       leftSourceTriangles:left.triangles,
       rightSourceTriangles:right.triangles,
       leftComponents:left.components.map(function(component){return {
        componentIndex:component.componentIndex,edgeCount:component.edgeCount,vertexCount:component.vertexCount,
        closedLoop:component.closedLoop,perimeterM:component.perimeterM,
        degreeMin:component.degreeMin,degreeMax:component.degreeMax,
        boundsSourceFrameM:component.boundsSourceFrameM,
        boundaryPositionVertices:component.boundaryPositionVertices,
        boundaryEdges:component.boundaryEdges,
        boundaryIncidentTriangleCount:component.boundaryIncidentTriangleCount,
        boundaryIncidentTriangleRecords:component.boundaryIncidentTriangleRecords,
        oneRingTriangleCount:component.oneRingTriangleCount,
        oneRingTriangles:component.oneRingTriangles,
        oneRingDegenerateTriangleCount:component.oneRingDegenerateTriangleCount};}),
       rightComponents:right.components.map(function(component){return {
        componentIndex:component.componentIndex,edgeCount:component.edgeCount,vertexCount:component.vertexCount,
        closedLoop:component.closedLoop,perimeterM:component.perimeterM,
        degreeMin:component.degreeMin,degreeMax:component.degreeMax,
        boundsSourceFrameM:component.boundsSourceFrameM,
        boundaryPositionVertices:component.boundaryPositionVertices,
        boundaryEdges:component.boundaryEdges,
        boundaryIncidentTriangleCount:component.boundaryIncidentTriangleCount,
        boundaryIncidentTriangleRecords:component.boundaryIncidentTriangleRecords,
        oneRingTriangleCount:component.oneRingTriangleCount,
        oneRingTriangles:component.oneRingTriangles,
        oneRingDegenerateTriangleCount:component.oneRingDegenerateTriangleCount};}),
       componentPairMirrorScores:componentPairs.slice(0,12)};
     });
     return {method:'decoded runtime GLB primitive; composed scene transforms; left points reflected across viewer sagittal x=0 plane',
      classification:'asset provenance and geometric correspondence diagnostics only; not anatomical validation',
      pairCount:output.length,pairs:output};
    },
    runBilateralWholeAssetGeometryAudit:function(){
     if(!state.assembly)throw new Error('The common viewer source frame is unavailable.');
     var expected=[
      {id:'left_fibula',path:'./models/adult_male/left_fibula.glb',sha:'00ae5b0f862187a81e17e261bab2ae4d98bc1881',bytes:3248,nodeIndex:1,meshIndex:0,primitiveIndex:0,positions:181,indices:708},
      {id:'right_fibula',path:'./models/adult_male/right_fibula.glb',sha:'21a81f8463e3109e5838d1475d29721f1ef3ff71',bytes:3236,nodeIndex:1,meshIndex:0,primitiveIndex:0,positions:181,indices:708}
     ];
     var resolve=function(spec){
      var entry=state.entries.find(function(item){return item.id===spec.id;});
      if(!entry||entry.path!==spec.path||entry.fileSha!==spec.sha||entry.bytes!==spec.bytes||entry.coordinateFrame==='local-unregistered')
       throw new Error('Fibula source catalogue identity mismatch: '+spec.id);
      var matches=(state.meshesByPart.get(spec.id)||[]).filter(function(mesh){
       var association=state.runtimeSourceAssociations.get(mesh);
       return association&&association.nodeIndex===spec.nodeIndex&&
        association.meshIndex===spec.meshIndex&&association.primitiveIndex===spec.primitiveIndex;
      });
      if(matches.length!==1)throw new Error('Fibula exact runtime primitive count mismatch: '+spec.id+':'+matches.length);
      var mesh=matches[0],geometry=mesh.geometry;
      if(!geometry)throw new Error('Fibula runtime geometry is unavailable: '+spec.id);
      var position=geometry.getAttribute&&geometry.getAttribute('position'),index=geometry.getIndex&&geometry.getIndex();
      if(!position||position.count!==spec.positions)throw new Error('Fibula POSITION count mismatch: '+spec.id);
      var elementCount=index?index.count:position.count;
      if(elementCount!==spec.indices||elementCount%3!==0)
       throw new Error('Fibula triangle index count mismatch: '+spec.id);
      mesh.updateWorldMatrix(true,false);state.assembly.updateMatrixWorld(true);
      var vertices=Array.from({length:position.count},function(_,i){
       var point=new THREE.Vector3(position.getX(i),position.getY(i),position.getZ(i));
       mesh.localToWorld(point);state.assembly.worldToLocal(point);return point.toArray();
      });
      if(vertices.some(function(point){return point.length!==3||!point.every(Number.isFinite);}))
       throw new Error('Fibula source-frame POSITION contains a non-finite value: '+spec.id);
      var triangles=[];
      for(var triangleIndex=0;triangleIndex<elementCount/3;triangleIndex++){
       var ids=[];
       for(var corner=0;corner<3;corner++)ids.push(index?index.getX(triangleIndex*3+corner):triangleIndex*3+corner);
       if(ids.some(function(positionIndex){return !Number.isInteger(positionIndex)||positionIndex<0||positionIndex>=vertices.length;}))
        throw new Error('Fibula triangle POSITION index is invalid: '+spec.id+':'+triangleIndex);
       triangles.push({triangleIndex:triangleIndex,positionIndices:ids});
      }
      var bounds={min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]};
      vertices.forEach(function(point){point.forEach(function(value,axis){
       bounds.min[axis]=Math.min(bounds.min[axis],value);bounds.max[axis]=Math.max(bounds.max[axis],value);
      });});
      bounds.extent=bounds.max.map(function(value,axis){return value-bounds.min[axis];});
      return {assetId:spec.id,assetGitBlobSha:entry.fileSha,assetBytes:entry.bytes,
       sourceNodeIndex:spec.nodeIndex,sourceMeshIndex:spec.meshIndex,sourcePrimitiveIndex:spec.primitiveIndex,
       positionCount:position.count,triangleCount:triangles.length,sourceFrameBoundsM:bounds,
       sourceFrameVertices:vertices,sourceTriangles:triangles};
     };
     var output=expected.map(resolve);
     return {method:'decoded SHA-pinned runtime GLB primitive; mesh and assembly transforms applied into the common viewer source frame',
      classification:'source asset identity and geometric topology diagnostics only; no anatomical surface or clinical classification',
      pairs:[{leftAsset:output[0],rightAsset:output[1]}]};
    }
   };
 }

 function verifyBoundaryComponentRuntimeTopology(record,mesh){
  var fail=function(reason){return {valid:false,reason:reason};};
  if(!record||!mesh||!mesh.geometry)return fail('runtime-geometry-missing');
  var geometry=mesh.geometry,position=geometry.getAttribute&&geometry.getAttribute('position');
  var index=geometry.getIndex&&geometry.getIndex();
  if(!position||!Number.isInteger(position.count)||position.count<3)return fail('runtime-position-invalid');
  var meshes=(state.meshesByPart.get(record.sourceAssetId)||[]).slice();
  if(!meshes.length)return fail('runtime-source-meshes-missing');
  meshes.sort(function(a,b){
   var left=state.runtimeSourceAssociations.get(a)||{},right=state.runtimeSourceAssociations.get(b)||{};
   return left.nodeIndex-right.nodeIndex||left.meshIndex-right.meshIndex||left.primitiveIndex-right.primitiveIndex;
  });
  var triangleOffset=0,selectedOffset=-1,selectedTriangleCount=0;
  for(var meshIndex=0;meshIndex<meshes.length;meshIndex++){
   var candidate=meshes[meshIndex],candidateAssociation=state.runtimeSourceAssociations.get(candidate)||null;
   var candidatePosition=candidate.geometry&&candidate.geometry.getAttribute&&candidate.geometry.getAttribute('position');
   var candidateIndex=candidate.geometry&&candidate.geometry.getIndex&&candidate.geometry.getIndex();
   if(!candidateAssociation||!candidatePosition)return fail('runtime-topology-association-missing');
   var candidateElementCount=candidateIndex?candidateIndex.count:candidatePosition.count;
   if(!Number.isInteger(candidateElementCount)||candidateElementCount<=0||candidateElementCount%3!==0)
    return fail('runtime-topology-element-count-invalid');
   var candidateTriangleCount=candidateElementCount/3;
   if(candidate===mesh){
    if(candidateAssociation.nodeIndex!==record.sourceNodeIndex||
       candidateAssociation.meshIndex!==record.sourceMeshIndex||
       candidateAssociation.primitiveIndex!==record.sourcePrimitiveIndex)
     return fail('runtime-topology-source-primitive-mismatch');
    selectedOffset=triangleOffset;selectedTriangleCount=candidateTriangleCount;
   }
   triangleOffset+=candidateTriangleCount;
  }
  if(selectedOffset<0)return fail('runtime-topology-selected-primitive-not-found');
  if(!Number.isInteger(record.focusTriangleIndex)||record.focusTriangleIndex<selectedOffset||
     record.focusTriangleIndex>=selectedOffset+selectedTriangleCount||
     !Number.isInteger(record.focusEdgeIndex)||record.focusEdgeIndex<0||record.focusEdgeIndex>2)
   return fail('runtime-topology-focus-triangle-out-of-range');
  var elementCount=index?index.count:position.count;
  if(!Number.isInteger(elementCount)||elementCount<=0||elementCount%3!==0)
   return fail('runtime-topology-element-count-invalid');
  var triangleCount=elementCount/3,incidence=new Map();
  var edgeKey=function(a,b){return Math.min(a,b)+':'+Math.max(a,b);};
  for(var triangle=0;triangle<triangleCount;triangle++){
   var ids=[];
   for(var vertex=0;vertex<3;vertex++){
    var element=triangle*3+vertex,positionIndex=index?index.getX(element):element;
    if(!Number.isInteger(positionIndex)||positionIndex<0||positionIndex>=position.count)
     return fail('runtime-topology-position-index-invalid:'+triangle+':'+vertex);
    ids.push(positionIndex);
   }
   var pairs=[[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]];
   for(var edgeIndex=0;edgeIndex<3;edgeIndex++){
    var pair=pairs[edgeIndex];
    if(pair[0]===pair[1])return fail('runtime-topology-degenerate-edge:'+triangle+':'+edgeIndex);
    var key=edgeKey(pair[0],pair[1]);
    if(!incidence.has(key))incidence.set(key,{indices:[Math.min(pair[0],pair[1]),Math.max(pair[0],pair[1])],triangles:[]});
    incidence.get(key).triangles.push(selectedOffset+triangle);
   }
  }
  if(!Array.isArray(record.boundaryEdges)||record.boundaryEdges.length!==record.edgeCount||
     !Array.isArray(record.boundaryVertexCoordinates)||record.boundaryVertexCoordinates.length!==record.vertexCount||
     !Array.isArray(record.incidentTriangleIndices))
   return fail('runtime-topology-evidence-count-invalid');
  var expectedEdgeKeys=new Set(),expectedVertices=new Set(),expectedTriangles=new Set();
  for(var v=0;v<record.boundaryVertexCoordinates.length;v++){
   var vertexRecord=record.boundaryVertexCoordinates[v];
   if(!vertexRecord||!Number.isInteger(vertexRecord.sourcePositionIndex)||
      vertexRecord.sourcePositionIndex<0||vertexRecord.sourcePositionIndex>=position.count)
    return fail('runtime-topology-evidence-vertex-invalid:'+v);
   if(expectedVertices.has(vertexRecord.sourcePositionIndex))
    return fail('runtime-topology-evidence-vertex-duplicate:'+vertexRecord.sourcePositionIndex);
   expectedVertices.add(vertexRecord.sourcePositionIndex);
  }
  for(var e=0;e<record.boundaryEdges.length;e++){
   var evidenceEdge=record.boundaryEdges[e],edgeIndices=evidenceEdge&&evidenceEdge.sourcePositionIndices;
   if(!Array.isArray(edgeIndices)||edgeIndices.length!==2||
      !edgeIndices.every(function(value){return Number.isInteger(value)&&value>=0&&value<position.count;})||
      edgeIndices[0]===edgeIndices[1])return fail('runtime-topology-evidence-edge-invalid:'+e);
   var key=edgeKey(edgeIndices[0],edgeIndices[1]);
   if(expectedEdgeKeys.has(key))return fail('runtime-topology-evidence-edge-duplicate:'+key);
   expectedEdgeKeys.add(key);
   if(!expectedVertices.has(edgeIndices[0])||!expectedVertices.has(edgeIndices[1]))
    return fail('runtime-topology-evidence-edge-vertex-missing:'+key);
   var actualEdge=incidence.get(key);
   var expectedIncident=evidenceEdge.incidentTriangleIndices;
   if(!actualEdge||actualEdge.triangles.length!==1||
      !Array.isArray(expectedIncident)||expectedIncident.length!==1||
      actualEdge.triangles[0]!==expectedIncident[0])
    return fail('runtime-topology-boundary-edge-incidence-mismatch:'+key);
   expectedTriangles.add(actualEdge.triangles[0]);
  }
  if(expectedEdgeKeys.size!==record.edgeCount||expectedVertices.size!==record.vertexCount)
   return fail('runtime-topology-evidence-unique-count-mismatch');
  var expectedIncidentList=record.incidentTriangleIndices.slice().sort(function(a,b){return a-b;});
  var actualIncidentList=[...expectedTriangles].sort(function(a,b){return a-b;});
  if(expectedIncidentList.length!==actualIncidentList.length||
     expectedIncidentList.some(function(value,idx){return value!==actualIncidentList[idx];}))
   return fail('runtime-topology-component-triangle-union-mismatch');
  if(actualIncidentList.length!==record.incidentTriangleCount)
   return fail('runtime-topology-component-triangle-count-mismatch');
  var boundaryAdjacency=new Map();
  incidence.forEach(function(value,key){
   if(value.triangles.length!==1)return;
   for(var endpoint=0;endpoint<2;endpoint++){
    var vertexId=value.indices[endpoint];
    if(!boundaryAdjacency.has(vertexId))boundaryAdjacency.set(vertexId,new Set());
    boundaryAdjacency.get(vertexId).add(key);
   }
  });
  var seed=record.boundaryEdges[0];
  if(!seed)return fail('runtime-topology-empty-component');
  var queue=[edgeKey(seed.sourcePositionIndices[0],seed.sourcePositionIndices[1])];
  var visited=new Set(queue);
  while(queue.length){
   var currentKey=queue.shift(),currentEdge=incidence.get(currentKey);
   if(!currentEdge||currentEdge.triangles.length!==1)return fail('runtime-topology-boundary-loop-edge-invalid:'+currentKey);
   currentEdge.indices.forEach(function(vertexId){
    (boundaryAdjacency.get(vertexId)||new Set()).forEach(function(neighbourKey){
     if(!visited.has(neighbourKey)){visited.add(neighbourKey);queue.push(neighbourKey);}
    });
   });
  }
  if(visited.size!==expectedEdgeKeys.size||
     [...visited].some(function(key){return !expectedEdgeKeys.has(key);}))
   return fail('runtime-topology-boundary-component-not-closed-or-connected');
  var degreeMap=new Map([...expectedVertices].map(function(vertexId){return [vertexId,0];}));
  record.boundaryEdges.forEach(function(edge){
   degreeMap.set(edge.sourcePositionIndices[0],degreeMap.get(edge.sourcePositionIndices[0])+1);
   degreeMap.set(edge.sourcePositionIndices[1],degreeMap.get(edge.sourcePositionIndices[1])+1);
  });
  if([...degreeMap.values()].some(function(degree){return degree!==2;}))
   return fail('runtime-topology-boundary-loop-degree-invalid');
  if(record.classification!=='closed-loop')return fail('runtime-topology-component-not-classified-closed-loop');
  return {valid:true,reason:'',globalTriangleOffset:selectedOffset,triangleCount:selectedTriangleCount,
   edgeCount:expectedEdgeKeys.size,vertexCount:expectedVertices.size,incidentTriangleCount:actualIncidentList.length};
 }
 async function createBoundaryComponentOverlay(){
  if(!state.assembly||!THREE.Group||!THREE.BufferGeometry||!THREE.Float32BufferAttribute||!THREE.LineSegments||!THREE.LineBasicMaterial||!THREE.Points||!THREE.PointsMaterial){root.dataset.hsaBoundaryComponentRuntimeFailure='required-threejs-line-components-missing';return false;}
  root.dataset.hsaBoundaryComponentRuntimeFailure='';
  try{
   var response=await fetch(BOUNDARY_COMPONENT_EVIDENCE_URL,{cache:'no-cache'});
   if(!response.ok)throw new Error('evidence-http-'+response.status);
   var bytes=await response.arrayBuffer();
   var prefix=new TextEncoder().encode('blob '+bytes.byteLength+String.fromCharCode(0));
   var payload=new Uint8Array(prefix.length+bytes.byteLength);payload.set(prefix);payload.set(new Uint8Array(bytes),prefix.length);
   if(!window.crypto||!crypto.subtle)throw new Error('webcrypto-subtle-unavailable');
   var digest=await crypto.subtle.digest('SHA-1',payload);
   var actualSha=Array.from(new Uint8Array(digest)).map(function(value){return value.toString(16).padStart(2,'0');}).join('');
   if(actualSha!==BOUNDARY_COMPONENT_EVIDENCE_GIT_BLOB_SHA)throw new Error('evidence-git-blob-sha-mismatch:'+actualSha);
   var evidence=JSON.parse(new TextDecoder().decode(bytes));
   if(evidence.schemaVersion!==1||evidence.units!=='meters'||!Array.isArray(evidence.records)||evidence.records.length!==4)throw new Error('evidence-schema-or-record-count-invalid');
   state.assembly.updateMatrixWorld(true);
   var verified=[],totalVertices=0,totalEdges=0;
   var distance=function(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);};
   var finitePoint=function(point){return Array.isArray(point)&&point.length===3&&point.every(Number.isFinite);};
   for(var recordIndex=0;recordIndex<evidence.records.length;recordIndex++){
    var record=evidence.records[recordIndex];
    var entry=state.entries.find(function(candidate){return candidate.id===record.sourceAssetId;});
    if(!entry||entry.fileSha!==record.sourceAssetGitBlobSha||entry.coordinateFrame==='local-unregistered')throw new Error('source-asset-pin-or-frame-mismatch:'+record.sourceAssetId);
    var candidates=(state.meshesByPart.get(record.sourceAssetId)||[]).filter(function(mesh){var association=state.runtimeSourceAssociations.get(mesh);return !!association&&association.nodeIndex===record.sourceNodeIndex&&association.meshIndex===record.sourceMeshIndex&&association.primitiveIndex===record.sourcePrimitiveIndex;});
    if(candidates.length!==1)throw new Error('runtime-source-primitive-resolution-count:'+record.sourceAssetId+':'+candidates.length);
    var mesh=candidates[0];
    var topologyCheck=verifyBoundaryComponentRuntimeTopology(record,mesh);
    if(!topologyCheck.valid)throw new Error('boundary-runtime-topology-'+topologyCheck.reason+':'+record.sourceAssetId);
    var position=mesh.geometry&&mesh.geometry.getAttribute&&mesh.geometry.getAttribute('position');
    if(!position)throw new Error('runtime-position-attribute-missing:'+record.sourceAssetId);
    mesh.updateWorldMatrix(true,false);
    var mapped=new Map();
    if(!Array.isArray(record.boundaryVertexCoordinates)||record.boundaryVertexCoordinates.length!==record.vertexCount||!Array.isArray(record.boundaryEdges)||record.boundaryEdges.length!==record.edgeCount)throw new Error('boundary-evidence-count-mismatch:'+record.sourceAssetId);
    record.boundaryVertexCoordinates.forEach(function(vertex){
     var index=vertex.sourcePositionIndex,expected=vertex.sourceFrameCoordinate;
     if(!Number.isInteger(index)||index<0||index>=position.count||!finitePoint(expected))throw new Error('boundary-source-position-invalid:'+record.sourceAssetId);
     var point=new THREE.Vector3(position.getX(index),position.getY(index),position.getZ(index));mesh.localToWorld(point);state.assembly.worldToLocal(point);
     var actual=point.toArray(),residual=distance(actual,expected);
     if(!Number.isFinite(residual)||residual>1e-6)throw new Error('boundary-runtime-coordinate-mismatch:'+record.sourceAssetId+':position:'+index+':residualM:'+residual);
     if(mapped.has(index))throw new Error('duplicate-boundary-position-index:'+record.sourceAssetId+':'+index);
     mapped.set(index,actual);
    });
    var linePositions=[],markerPositions=[];
    record.boundaryVertexCoordinates.forEach(function(vertex){
     var actual=mapped.get(vertex.sourcePositionIndex);
     if(!actual)throw new Error('boundary-marker-position-not-mapped:'+record.sourceAssetId+':'+vertex.sourcePositionIndex);
     markerPositions.push(actual[0],actual[1],actual[2]);
    });
    record.boundaryEdges.forEach(function(edge){
     var indices=edge.sourcePositionIndices,expected=edge.sourceFrameEndpoints;
     if(!Array.isArray(indices)||indices.length!==2||!Array.isArray(expected)||expected.length!==2||!expected.every(finitePoint))throw new Error('boundary-edge-evidence-invalid:'+record.sourceAssetId);
     var a=mapped.get(indices[0]),b=mapped.get(indices[1]);
     if(!a||!b)throw new Error('boundary-edge-endpoint-not-in-component:'+record.sourceAssetId);
     if(distance(a,expected[0])>1e-6||distance(b,expected[1])>1e-6)throw new Error('boundary-edge-coordinate-mismatch:'+record.sourceAssetId);
     linePositions.push(a[0],a[1],a[2],b[0],b[1],b[2]);
    });
    if(mapped.size!==record.vertexCount||record.boundaryEdges.length!==record.edgeCount)throw new Error('boundary-runtime-topology-count-mismatch:'+record.sourceAssetId);
    verified.push({record:record,positions:linePositions,markerPositions:markerPositions});totalVertices+=mapped.size;totalEdges+=record.boundaryEdges.length;
   }
   if(totalVertices!==123||totalEdges!==123)throw new Error('boundary-runtime-total-mismatch:'+totalVertices+':'+totalEdges);
   var group=new THREE.Group();group.name='SHA-pinned source boundary components · runtime-coordinate verified';
   verified.forEach(function(item){
    var component=new THREE.Group();component.name='Verified source boundary · '+item.record.candidateId;
    component.userData.hsaBoundaryCandidateId=item.record.candidateId;
    component.userData.hsaBoundarySourceAssetId=item.record.sourceAssetId;
    component.userData.hsaBoundaryMarkerCount=item.record.vertexCount;
    var geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(item.positions,3));geometry.computeBoundingSphere();
    var material=new THREE.LineBasicMaterial({color:0x00dfff,transparent:true,opacity:1,depthTest:true,depthWrite:false});
    var lines=new THREE.LineSegments(geometry,material);lines.name='Verified source boundary edges · '+item.record.candidateId;lines.renderOrder=22;component.add(lines);
    var markerGeometry=new THREE.BufferGeometry();markerGeometry.setAttribute('position',new THREE.Float32BufferAttribute(item.markerPositions,3));markerGeometry.computeBoundingSphere();
    var markerMaterial=new THREE.PointsMaterial({color:0xff2d95,size:7,sizeAttenuation:false,transparent:true,opacity:1,depthTest:true,depthWrite:false});
    var markers=new THREE.Points(markerGeometry,markerMaterial);markers.name='Verified source boundary vertices · '+item.record.candidateId;markers.renderOrder=23;component.add(markers);
    group.add(component);
   });
   state.boundaryComponentEvidence=evidence;
   state.boundaryComponentGroup=group;state.boundaryComponentRecords=verified.map(function(item){return item.record.candidateId;});state.assembly.add(group);
   root.dataset.hsaBoundaryComponentEvidenceSha=actualSha;root.dataset.hsaBoundaryComponentVerifiedCount=String(verified.length);root.dataset.hsaBoundaryComponentVerifiedVertices=String(totalVertices);root.dataset.hsaBoundaryComponentVerifiedEdges=String(totalEdges);root.dataset.hsaBoundaryComponentMarkerStyle='cyan-edges+pink-vertex-markers';root.dataset.hsaBoundaryComponentMarkerSize='7';root.dataset.hsaBoundaryComponentTotalMarkers=String(totalVertices);root.dataset.hsaBoundaryComponentRenderedMarkerCount='0';root.dataset.hsaBoundaryComponentRuntimeFailure='';root.dataset.hsaBoundaryComponentVisible='false';root.dataset.hsaBoundaryComponentRenderedCount='0';
   if(boundaryComponentToggle){boundaryComponentToggle.disabled=false;boundaryComponentToggle.setAttribute('aria-pressed','false');boundaryComponentToggle.textContent='Grenzkomponenten anzeigen (4)';}
   updateBoundaryComponentOverlay();return true;
  }catch(error){
   root.dataset.hsaBoundaryComponentRuntimeFailure=error&&error.message?error.message:String(error);root.dataset.hsaBoundaryComponentVerifiedCount='0';root.dataset.hsaBoundaryComponentVerifiedVertices='0';root.dataset.hsaBoundaryComponentVerifiedEdges='0';
   if(boundaryComponentToggle){boundaryComponentToggle.disabled=true;boundaryComponentToggle.title='Grenzkomponenten gesperrt: Laufzeit-Koordinatenprüfung fehlgeschlagen.';}
   setProgress('Grenzkomponenten bleiben gesperrt: '+root.dataset.hsaBoundaryComponentRuntimeFailure);return false;
  }
 }
 function createIntersectionWitnessOverlay(){
  if(!state.assembly||!THREE.Points||!THREE.PointsMaterial||!THREE.BufferGeometry||!THREE.Float32BufferAttribute||!THREE.LineLoop||!THREE.Line||!THREE.LineBasicMaterial)return false;
  var verified=[];
  root.dataset.hsaIntersectionWitnessRuntimeFailure='';
  var distance=function(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);};
  var finitePoints=function(points,count){return Array.isArray(points)&&points.length===count&&points.every(function(point){return Array.isArray(point)&&point.length===3&&point.every(Number.isFinite);});};
  for(var i=0;i<MESH_INTERSECTION_WITNESSES.length;i++){
   var witness=MESH_INTERSECTION_WITNESSES[i];
   var pinned=witness.assets.length===2&&witness.assets.every(function(pin){
    var entry=state.entries.find(function(candidate){return candidate.id===pin.id;});
    return !!entry&&entry.fileSha===pin.fileSha&&entry.coordinateFrame!=='local-unregistered';
   });
   var edgePoint=finitePoints(witness.edgeSegmentVerticesSourceFrame,2)?witness.edgeSegmentVerticesSourceFrame[0].map(function(value,axis){
    return value+witness.segmentT*(witness.edgeSegmentVerticesSourceFrame[1][axis]-value);
   }):null;
   var facePoint=finitePoints(witness.faceTriangleVerticesSourceFrame,3)&&Array.isArray(witness.faceBarycentric)&&witness.faceBarycentric.length===3
    ?[0,1,2].map(function(axis){return witness.faceBarycentric[0]*witness.faceTriangleVerticesSourceFrame[0][axis]+witness.faceBarycentric[1]*witness.faceTriangleVerticesSourceFrame[1][axis]+witness.faceBarycentric[2]*witness.faceTriangleVerticesSourceFrame[2][axis];})
    :null;
   var valid=pinned&&Array.isArray(witness.coordinate)&&witness.coordinate.length===3&&witness.coordinate.every(Number.isFinite)&&
    finitePoints(witness.edgeTriangleVerticesSourceFrame,3)&&finitePoints(witness.edgeSegmentVerticesSourceFrame,2)&&finitePoints(witness.faceTriangleVerticesSourceFrame,3)&&
    Number.isFinite(witness.segmentT)&&witness.segmentT>=0&&witness.segmentT<=1&&isValidBarycentric(witness.faceBarycentric)&&
    edgePoint&&facePoint&&distance(edgePoint,witness.coordinate)<=1e-9&&distance(facePoint,witness.coordinate)<=1e-9&&
    witness.edgeSegmentVerticesSourceFrame.every(function(segmentPoint){return witness.edgeTriangleVerticesSourceFrame.some(function(trianglePoint){return distance(segmentPoint,trianglePoint)<=1e-12;});});
   var runtimeBinding=valid?validateRuntimeWitnessBinding(witness):null;
   if(!runtimeBinding)valid=false;
   if(!valid){
    if(intersectionWitnessToggle){intersectionWitnessToggle.disabled=true;intersectionWitnessToggle.title='Schnittzeugen deaktiviert: SHA-Pin, Dreiecksgeometrie oder Rückrechnung stimmt nicht überein.';}
    root.dataset.hsaIntersectionWitnessCount='0';
    setProgress('Geometrische Schnittzeugen bleiben deaktiviert: SHA-Pin, Quell-Dreieck oder baryzentrische Rückrechnung ist inkonsistent. '+(root.dataset.hsaIntersectionWitnessRuntimeFailure||'unbekannter Laufzeitfehler'));
    return false;
   }
   verified.push({
    id:witness.id,label:witness.label,assets:witness.assets.map(function(pin){return {id:pin.id,fileSha:pin.fileSha};}),
    coordinate:witness.coordinate.slice(),coordinateFrame:state.catalog.profile.coordinateFrame,
    edgeTriangleIndex:witness.edgeTriangleIndex,edgeIndex:witness.edgeIndex,faceTriangleIndex:witness.faceTriangleIndex,
    segmentT:witness.segmentT,faceBarycentric:witness.faceBarycentric.slice(),
    edgeTriangleVerticesSourceFrame:witness.edgeTriangleVerticesSourceFrame.map(function(point){return point.slice();}),
    edgeSegmentVerticesSourceFrame:witness.edgeSegmentVerticesSourceFrame.map(function(point){return point.slice();}),
    faceTriangleVerticesSourceFrame:witness.faceTriangleVerticesSourceFrame.map(function(point){return point.slice();}),
    runtimeBinding:runtimeBinding
   });
  }
  var group=new THREE.Group();
  group.name='Exact source-triangle intersection witnesses · visual audit only';
  group.visible=true;
  verified.forEach(function(witness,index){
   var source=MESH_INTERSECTION_WITNESSES[index];
   var marker=new THREE.Group();
   marker.name='Geometric collision witness · '+witness.id;
   marker.userData.hsaGeometricWitnessId=witness.id;
   marker.userData.hsaWitnessAssetIds=witness.assets.map(function(pin){return pin.id;});
   var edgeTriangleGeometry=new THREE.BufferGeometry();
   edgeTriangleGeometry.setAttribute('position',new THREE.Float32BufferAttribute(witness.edgeTriangleVerticesSourceFrame.flat(),3));
   edgeTriangleGeometry.computeBoundingSphere();
   var edgeTriangleMaterial=new THREE.LineBasicMaterial({color:source.color,transparent:true,opacity:.92,depthTest:true,depthWrite:false});
   var edgeTriangleOutline=new THREE.LineLoop(edgeTriangleGeometry,edgeTriangleMaterial);
   edgeTriangleOutline.name='Exact intersecting source triangle outline · '+witness.id;
   edgeTriangleOutline.renderOrder=20;
   edgeTriangleOutline.userData.hsaGeometricWitnessId=witness.id;
   var faceTriangleGeometry=new THREE.BufferGeometry();
   faceTriangleGeometry.setAttribute('position',new THREE.Float32BufferAttribute(witness.faceTriangleVerticesSourceFrame.flat(),3));
   faceTriangleGeometry.computeBoundingSphere();
   var faceTriangleMaterial=new THREE.LineBasicMaterial({color:source.color,transparent:true,opacity:.58,depthTest:true,depthWrite:false});
   var faceTriangleOutline=new THREE.LineLoop(faceTriangleGeometry,faceTriangleMaterial);
   faceTriangleOutline.name='Exact opposing source face outline · '+witness.id;
   faceTriangleOutline.renderOrder=19;
   faceTriangleOutline.userData.hsaGeometricWitnessId=witness.id;
   var edgeGeometry=new THREE.BufferGeometry();
   edgeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(witness.edgeSegmentVerticesSourceFrame.flat(),3));
   edgeGeometry.computeBoundingSphere();
   var edgeMaterial=new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:1,depthTest:true,depthWrite:false});
   var intersectingEdge=new THREE.Line(edgeGeometry,edgeMaterial);
   intersectingEdge.name='Exact intersecting source edge · '+witness.id;
   intersectingEdge.renderOrder=21;
   intersectingEdge.userData.hsaGeometricWitnessId=witness.id;
   var pointGeometry=new THREE.BufferGeometry();
   pointGeometry.setAttribute('position',new THREE.Float32BufferAttribute(witness.coordinate,3));
   pointGeometry.computeBoundingSphere();
   var pointMaterial=new THREE.PointsMaterial({color:source.color,size:12,sizeAttenuation:false,transparent:true,opacity:.98,depthTest:false,depthWrite:false});
   var pointMarker=new THREE.Points(pointGeometry,pointMaterial);
   pointMarker.name='Screen-space collision locator · '+witness.id;
   pointMarker.renderOrder=999;
   pointMarker.userData.hsaGeometricWitnessId=witness.id;
   marker.add(edgeTriangleOutline,faceTriangleOutline,intersectingEdge,pointMarker);
   group.add(marker);
  });
  state.intersectionWitnessGroup=group;
  state.assembly.add(group);
  root.dataset.hsaIntersectionWitnessRuntimeBoundCount=String(verified.length*2);
  root.dataset.hsaIntersectionWitnessCount=String(verified.length);
  root.dataset.hsaIntersectionWitnessManifest=JSON.stringify(verified);
  root.dataset.hsaIntersectionWitnessPrimitiveCount=String(verified.length*4);
  root.dataset.hsaIntersectionWitnessGeometry='edge-triangle-outline+opposing-face-outline+intersecting-edge+screen-space-point';
  root.dataset.hsaIntersectionWitnessVisible='false';
  root.dataset.hsaIntersectionWitnessRenderedCount='0';
  if(intersectionWitnessToggle){intersectionWitnessToggle.disabled=false;intersectionWitnessToggle.setAttribute('aria-pressed','false');intersectionWitnessToggle.textContent='Schnittflächen-Zeugen (4)';}
  updateIntersectionWitnessOverlay();
  return true;
 }
 function setLandmarkStatus(message,isBad){if(!landmarkStatus)return;landmarkStatus.textContent=message;landmarkStatus.className='hsa-landmark-status'+(isBad?' bad':'');}
 function setRegionalLandmarkStatus(message,isBad){if(!regionalLandmarkStatus)return;regionalLandmarkStatus.textContent=message;regionalLandmarkStatus.className='hsa-landmark-status'+(isBad?' bad':'');}
 function updateRegionalImportControls(){
  var loaded=!!state.regionalPlan&&state.regionalPlan.assets.every(function(asset){return (state.meshesByPart.get(asset.id)||[]).length>0;});
  var item=selectedRegionalLandmark();
  var targetLoaded=!!item&&(state.meshesByPart.get(item.assetId)||[]).length>0;
  if(regionalImportButton)regionalImportButton.disabled=state.regionalImportInProgress;
  if(regionalLandmarkSelect)regionalLandmarkSelect.disabled=state.regionalImportInProgress||!loaded;
  if(regionalLandmarkToggle)regionalLandmarkToggle.disabled=state.regionalImportInProgress||!loaded;
  if(regionalCaptureButton)regionalCaptureButton.disabled=state.regionalImportInProgress||!targetLoaded||!!state.regionalAnnotationCaptureLandmarkId;
  if(regionalPatchCaptureButton)regionalPatchCaptureButton.disabled=state.regionalImportInProgress||!targetLoaded||!!state.regionalAnnotationCaptureLandmarkId;
  if(regionalExportButton)regionalExportButton.disabled=state.regionalImportInProgress||!state.regionalPlan;
  root.dataset.hsaRegionalImportInProgress=state.regionalImportInProgress?'true':'false';
 }
 function setRegionalImportInProgress(active){state.regionalImportInProgress=!!active;updateRegionalImportControls();}
 function selectedAnnotationLandmark(){if(!state.annotationDoc||!Array.isArray(state.annotationDoc.landmarks))return null;var id=landmarkPairSelect&&landmarkPairSelect.value;return state.annotationDoc.landmarks.find(function(item){return item.id===id;})||null;}
 function pointLabel(point){return Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)?'['+point.map(function(value){return Number(value).toPrecision(9);}).join(', ')+']':'nicht erfasst';}
 function renderAnnotationSummary(){if(!landmarkSummary||!state.annotationDoc)return;landmarkSummary.innerHTML=state.annotationDoc.landmarks.map(function(item){return '<div><b>'+escapeHtml(item.id)+'</b><br><span>Solver-Quelle: <code>'+escapeHtml(pointLabel(item.sourceCoordinate))+'</code></span><br><span>Roh-Quellhit: <code>'+escapeHtml(pointLabel(item.sourceSurfaceHitCoordinate))+'</code></span><br><span>Solver-Ziel: <code>'+escapeHtml(pointLabel(item.targetCoordinate))+'</code></span><br><span>Roh-Zielhit: <code>'+escapeHtml(pointLabel(item.targetSurfaceHitCoordinate))+'</code></span><br><span>Ziel-ID: '+escapeHtml(item.targetLandmarkId||'offen')+'</span></div>';}).join('');}
 function renderAnnotationEditor(){
  if(!state.annotationDoc){setLandmarkStatus('Die leere Landmark-Vorlage konnte nicht geladen werden. Die Aufnahme bleibt gesperrt.',true);return;}
  var previousId=landmarkPairSelect&&landmarkPairSelect.value;
  landmarkPairSelect.innerHTML=state.annotationDoc.landmarks.map(function(item){return '<option value="'+escapeHtml(item.id)+'">'+escapeHtml(item.id)+' · '+escapeHtml(item.candidateTargetDescription||'Ziel manuell definieren')+'</option>';}).join('');
  if(previousId&&state.annotationDoc.landmarks.some(function(item){return item.id===previousId;}))landmarkPairSelect.value=previousId;
  var item=selectedAnnotationLandmark();
  if(item){landmarkTargetId.value=item.targetLandmarkId||'';landmarkReviewer.value=item.correspondenceReviewedBy||'';landmarkConfirmed.checked=item.correspondenceStatus==='expert_confirmed';}
  sourceUnits.value=state.annotationDoc.source.units||'';sourceUnitEvidence.value=state.annotationDoc.source.unitEvidence||'';targetUnits.value=state.annotationDoc.target.units||'';targetUnitEvidence.value=state.annotationDoc.target.unitEvidence||'';landmarkAnnotator.value=state.annotationDoc.annotation.annotator||'';
  [landmarkPairSelect,landmarkTargetId,landmarkReviewer,landmarkConfirmed,landmarkAnnotator,sourceUnits,sourceUnitEvidence,targetUnits,targetUnitEvidence].forEach(function(control){if(control)control.disabled=false;});
  root.querySelectorAll('[data-hsa-capture-source],[data-hsa-capture-target],[data-hsa-annotation-export],[data-hsa-import-trigger]').forEach(function(button){button.disabled=false;});
  sourceUnits.readOnly=true;sourceUnitEvidence.readOnly=true;targetUnits.readOnly=true;targetUnitEvidence.readOnly=true;
  renderAnnotationSummary();setLandmarkStatus('Vorlage geladen · 3 Landmark-Paare · lineare Einheiten nach glTF 2.0 §3.4: m · Anatomische Landmark-Korrespondenzen weiterhin offen.',false);
 }
 function refreshAnnotationMetadata(){
  if(!state.annotationDoc)return;var doc=state.annotationDoc;var item=selectedAnnotationLandmark();
  if(item){item.targetLandmarkId=String(landmarkTargetId.value||'').trim()||null;item.correspondenceReviewedBy=String(landmarkReviewer.value||'').trim()||null;item.correspondenceStatus=landmarkConfirmed.checked&&item.correspondenceReviewedBy?'expert_confirmed':'pending_expert_confirmation';}
  doc.source.units=String(sourceUnits.value||'').trim()||null;doc.source.unitEvidence=String(sourceUnitEvidence.value||'').trim()||null;doc.target.units=String(targetUnits.value||'').trim()||null;doc.target.unitEvidence=String(targetUnitEvidence.value||'').trim()||null;doc.annotation.annotator=String(landmarkAnnotator.value||'').trim()||null;
  var hasAnyPoint=doc.landmarks.some(function(entry){return Array.isArray(entry.sourceCoordinate)||Array.isArray(entry.targetCoordinate);});if(hasAnyPoint&&doc.annotation.annotator&&!doc.annotation.annotatedAt)doc.annotation.annotatedAt=new Date().toISOString();
  var targetIds=doc.landmarks.map(function(entry){return entry.targetLandmarkId;}).filter(Boolean);var uniqueTargets=new Set(targetIds);
  var allPairsComplete=doc.landmarks.length>=3&&doc.landmarks.every(function(entry){return Array.isArray(entry.sourceCoordinate)&&entry.sourceCoordinate.length===3&&entry.sourceCoordinate.every(Number.isFinite)&&Array.isArray(entry.targetCoordinate)&&entry.targetCoordinate.length===3&&entry.targetCoordinate.every(Number.isFinite)&&entry.sourceMeasurementType==='expert_derived_landmark_coordinate'&&entry.targetMeasurementType==='expert_derived_landmark_coordinate'&&!!entry.targetLandmarkId&&entry.correspondenceStatus==='expert_confirmed'&&!!entry.correspondenceReviewedBy&&!!entry.sourceMethod&&!!entry.sourceEvidence&&!!entry.targetMethod&&!!entry.targetEvidence;});
  var unitsDocumented=!!doc.source.units&&!!doc.source.unitEvidence&&!!doc.target.units&&!!doc.target.unitEvidence&&doc.source.units===doc.target.units;
  doc.annotation.status=allPairsComplete&&uniqueTargets.size===doc.landmarks.length&&unitsDocumented&&!!doc.annotation.annotator&&!!doc.annotation.annotatedAt?'manually_annotated':'pending';doc.application=doc.application||{};doc.application.allowed=false;if(doc.review){doc.review.status='pending';doc.review.independentReviewer=null;}
 }
 function setAnnotationCaptureMode(mode){
  if(!state.annotationDoc){setLandmarkStatus('Vorlage fehlt; Mesh-Aufnahme nicht verfügbar.',true);return;}
  if(mode!=='source'&&mode!=='target'){state.annotationMode=null;delete root.dataset.hsaAnnotationMode;setLandmarkStatus('Aufnahmemodus beendet. Bisherige Messpunkte bleiben erhalten.',false);return;}
  var partId=mode==='source'?'skull':'c1_atlas';if(!(state.meshesByPart.get(partId)||[]).length){setLandmarkStatus('Das benötigte GLB-Mesh '+partId+' ist nicht geladen; keine Aufnahme möglich.',true);return;}
  state.isolatedId=null;if(mode==='source'){setLocalFrameActive(true);setSelected('skull');}else{setLocalFrameActive(false);setSelected('c1_atlas');}
  state.isolatedId=partId;state.annotationMode=mode;root.dataset.hsaAnnotationMode=mode;if(isolateButton)isolateButton.textContent='Alle anderen Teile wieder zeigen';applyVisibility();
  try{fitCamera();}catch(error){setLandmarkStatus(error.message||String(error),true);}
  setLandmarkStatus(mode==='source'?'QUELLE aktiv: Klicke direkt auf skull.glb. Koordinaten werden im lokalen Schädelrahmen gespeichert.':'ZIEL aktiv: Klicke direkt auf c1_atlas.glb. Koordinaten werden im Körperreferenzrahmen gespeichert.',false);
 }
 function captureLandmarkIntersection(mesh,hit){
  var mode=state.annotationMode;var item=selectedAnnotationLandmark();if(!item){setLandmarkStatus('Bitte zuerst ein Landmark-Paar auswählen.',true);return;}
  var expectedPart=mode==='source'?'skull':'c1_atlas';if(!mesh||!mesh.userData||mesh.userData.hsaPartId!==expectedPart){setLandmarkStatus('Falsches Mesh getroffen. Für '+(mode==='source'?'die Quelle':'das Ziel')+' ist ausschließlich '+expectedPart+' zulässig; Messung nicht gespeichert.',true);return;}
  var coordinateRoot=mode==='source'?state.localSkullGroup:state.assembly;if(!coordinateRoot){setLandmarkStatus('Koordinatenrahmen fehlt; Messung nicht gespeichert.',true);return;}coordinateRoot.updateMatrixWorld(true);
  var coordinate=coordinateRoot.worldToLocal(hit.point.clone()).toArray();if(coordinate.length!==3||!coordinate.every(Number.isFinite)){setLandmarkStatus('Raycaster lieferte keine endlichen 3D-Koordinaten; Messung nicht gespeichert.',true);return;}
  var stamp=new Date().toISOString();var evidence='Interactive Three.js Raycaster single surface hit; measurement semantics=single_surface_hit_not_center_or_centroid; not a computed hole center or articular surface centroid; part='+expectedPart+'; meshUuid='+String(mesh.uuid||'unknown')+'; meshName='+String(mesh.name||'unnamed')+'; coordinates converted with '+(mode==='source'?'localSkullGroup.worldToLocal':'assembly.worldToLocal')+'; frame='+(mode==='source'?'skull-local-unregistered':'adult-male-body-reference')+'.';
  if(mode==='source'){item.sourceSurfaceHitCoordinate=coordinate;item.sourceSurfaceHitType='single_surface_hit_not_center_or_centroid';item.sourceSurfaceHitEvidence=evidence;item.sourceSurfaceHitMeshUuid=String(mesh.uuid||'');item.sourceSurfaceHitMeshName=String(mesh.name||'unnamed');item.sourceSurfaceHitCapturedAt=stamp;}
  else{item.targetSurfaceHitCoordinate=coordinate;item.targetSurfaceHitType='single_surface_hit_not_center_or_centroid';item.targetSurfaceHitEvidence=evidence;item.targetSurfaceHitMeshUuid=String(mesh.uuid||'');item.targetSurfaceHitMeshName=String(mesh.name||'unnamed');item.targetSurfaceHitCapturedAt=stamp;}
  state.annotationLastCapture={mode:mode,landmarkId:item.id,coordinate:coordinate.slice(),capturedAt:stamp};refreshAnnotationMetadata();renderAnnotationSummary();
  setLandmarkStatus((mode==='source'?'Roh-Quell-Oberflächenhit':'Roh-Ziel-Oberflächenhit')+' für '+item.id+' gespeichert: '+pointLabel(coordinate)+'. Der Rohhit ist ausdrücklich keine Solver-Landmarkenkoordinate; kein berechnetes Zentrum oder Flächenschwerpunkt.',false);
 }
 function validateImportedAnnotation(doc){
  if(!doc||typeof doc!=='object'||doc.schemaVersion!==1||!Array.isArray(doc.landmarks))throw new Error('Ungültiges Landmark-JSON oder nicht unterstützte schemaVersion.');var reference=state.annotationDoc;
  ['source','target'].forEach(function(role){['assetPath','gitBlobSha','coordinateFrame','units','unitEvidence'].forEach(function(key){if(!doc[role]||doc[role][key]!==reference[role][key])throw new Error('Import abgelehnt: '+role+'.'+key+' stimmt nicht mit dem geladenen GLB-Template überein.');});});
  if(doc.application&&doc.application.allowed===true)throw new Error('Import abgelehnt: application.allowed darf niemals true sein.');if(doc.landmarks.length!==reference.landmarks.length)throw new Error('Import abgelehnt: Die Landmark-Anzahl stimmt nicht mit der Vorlage überein.');
  reference.landmarks.forEach(function(expected){var item=doc.landmarks.find(function(candidate){return candidate&&candidate.id===expected.id;});if(!item)throw new Error('Import abgelehnt: Landmark-ID fehlt: '+expected.id);
   ['sourceCoordinate','targetCoordinate','sourceSurfaceHitCoordinate','targetSurfaceHitCoordinate'].forEach(function(key){var value=item[key];if(value!==null&&(!Array.isArray(value)||value.length!==3||!value.every(function(n){return typeof n==='number'&&Number.isFinite(n);})) )throw new Error('Import abgelehnt: '+expected.id+'.'+key+' ist ungültig.');});
   if(Array.isArray(item.sourceCoordinate)&&(item.sourceMeasurementType!=='expert_derived_landmark_coordinate'||!item.sourceMethod||!item.sourceEvidence))throw new Error('Import abgelehnt: Solver-Quellkoordinate benötigt eine separat abgeleitete, fachlich geprüfte Landmarke mit Messmethode und Evidenz.');
   if(Array.isArray(item.targetCoordinate)&&(item.targetMeasurementType!=='expert_derived_landmark_coordinate'||!item.targetMethod||!item.targetEvidence))throw new Error('Import abgelehnt: Solver-Zielkoordinate benötigt eine separat abgeleitete, fachlich geprüfte Landmarke mit Messmethode und Evidenz.');
   if(item.sourceCoordinate===null&&(item.sourceMeasurementType!==null||item.sourceMethod!==null||item.sourceEvidence!==null))throw new Error('Import abgelehnt: Solver-Quellmetadaten ohne Solver-Koordinate.');
   if(item.targetCoordinate===null&&(item.targetMeasurementType!==null||item.targetMethod!==null||item.targetEvidence!==null))throw new Error('Import abgelehnt: Solver-Zielmetadaten ohne Solver-Koordinate.');
   if(Array.isArray(item.sourceSurfaceHitCoordinate)&&(item.sourceSurfaceHitType!=='single_surface_hit_not_center_or_centroid'||!item.sourceSurfaceHitEvidence||!item.sourceSurfaceHitMeshUuid||!item.sourceSurfaceHitMeshName||!item.sourceSurfaceHitCapturedAt))throw new Error('Import abgelehnt: Roh-Quellhit benötigt Typ, Provenienz, Mesh-ID, Mesh-Name und Zeitstempel.');
   if(Array.isArray(item.targetSurfaceHitCoordinate)&&(item.targetSurfaceHitType!=='single_surface_hit_not_center_or_centroid'||!item.targetSurfaceHitEvidence||!item.targetSurfaceHitMeshUuid||!item.targetSurfaceHitMeshName||!item.targetSurfaceHitCapturedAt))throw new Error('Import abgelehnt: Roh-Zielhit benötigt Typ, Provenienz, Mesh-ID, Mesh-Name und Zeitstempel.');
   if(item.sourceSurfaceHitCoordinate===null&&[item.sourceSurfaceHitType,item.sourceSurfaceHitEvidence,item.sourceSurfaceHitMeshUuid,item.sourceSurfaceHitMeshName,item.sourceSurfaceHitCapturedAt].some(function(value){return value!==null;}))throw new Error('Import abgelehnt: Quell-Oberflächenhit-Metadaten ohne Rohhit.');
   if(item.targetSurfaceHitCoordinate===null&&[item.targetSurfaceHitType,item.targetSurfaceHitEvidence,item.targetSurfaceHitMeshUuid,item.targetSurfaceHitMeshName,item.targetSurfaceHitCapturedAt].some(function(value){return value!==null;}))throw new Error('Import abgelehnt: Ziel-Oberflächenhit-Metadaten ohne Rohhit.');
  });
  doc.application=doc.application||{};doc.application.allowed=false;return doc;
 }
 function exportAnnotationDocument(){if(!state.annotationDoc)return;refreshAnnotationMetadata();var payload=JSON.stringify(state.annotationDoc,null,2)+'\n';var blob=new Blob([payload],{type:'application/json'});var url=URL.createObjectURL(blob);var anchor=document.createElement('a');anchor.href=url;anchor.download='haldo-skull-c1-landmark-annotations-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';document.body.appendChild(anchor);anchor.click();anchor.remove();window.setTimeout(function(){URL.revokeObjectURL(url);},1000);setLandmarkStatus('JSON exportiert. Prüfe Messpunkte, Koordinatenrahmen, Einheitenbelege und fachliche Korrespondenzen vor jeder Solver-Nutzung.',false);}
 function importAnnotationFile(file){if(!file||!state.annotationDoc)return;file.text().then(function(raw){var imported=validateImportedAnnotation(JSON.parse(raw));state.annotationDoc=imported;renderAnnotationEditor();refreshAnnotationMetadata();renderAnnotationEditor();setLandmarkStatus('Annotation importiert. Keine Transformation wurde angewendet; unabhängige Prüfung bleibt offen.',false);}).catch(function(error){setLandmarkStatus('JSON-Import abgelehnt: '+(error.message||String(error)),true);});}

 function selectedRegionalLandmark(){return state.regionalLandmarks.find(function(item){return regionalLandmarkSelect&&item.id===regionalLandmarkSelect.value;})||null;}
 function regionalObservationFor(id){return state.regionalObservations.find(function(item){return item.landmarkId===id;})||null;}
 function renderRegionalLandmarkSummary(){
  if(!regionalLandmarkSummary)return;
  regionalLandmarkSummary.innerHTML=state.regionalLandmarks.map(function(item){
   var observation=regionalObservationFor(item.id);
   var point=observation&&observation.rawSurfaceHitCoordinate;
   var sampleCount=observation&&Array.isArray(observation.surfaceSamples)?observation.surfaceSamples.length:0;
   var triangle=observation&&observation.triangleWitness;
   var triangleLabel=triangle?'Face '+triangle.faceIndex+' · '+triangle.meshNodePath:'Dreiecksbezug nicht erfasst';
   return '<div><b>'+escapeHtml(item.id)+'</b><br><span>'+escapeHtml(item.assetId)+'</span><br><span>Rohhit: <code>'+escapeHtml(pointLabel(point))+'</code></span><br><span>Patch-Rohpunkte: '+sampleCount+'</span><br><span>'+escapeHtml(observation&&observation.rawSurfaceHitCoordinate?'Oberflächenhit erfasst · kein Landmarkenzentrum':'Noch nicht erfasst')+'</span><br><span>Quell-Dreieck: '+escapeHtml(triangleLabel)+'</span></div>';
  }).join('');
 }
 function renderRegionalLandmarkEditor(){
  if(!state.regionalPlan||!regionalLandmarkSelect){
   if(regionalLandmarkToggle)regionalLandmarkToggle.disabled=true;
   return;
  }
  var previousId=regionalLandmarkSelect.value;
  var html='';
  state.regionalPlan.regions.forEach(function(region){
   html+='<optgroup label="'+escapeHtml(region.id)+'">';
   region.landmarks.forEach(function(item){
    html+='<option value="'+escapeHtml(item.id)+'">'+escapeHtml(item.id)+' · '+escapeHtml(item.assetId)+'</option>';
   });
   html+='</optgroup>';
  });
  regionalLandmarkSelect.innerHTML=html;
  if(previousId&&state.regionalLandmarks.some(function(item){return item.id===previousId;}))regionalLandmarkSelect.value=previousId;
  else if(state.regionalLandmarks.length)regionalLandmarkSelect.value=state.regionalLandmarks[0].id;
  var loaded=state.regionalPlan.assets.every(function(asset){return (state.meshesByPart.get(asset.id)||[]).length>0;});
  regionalLandmarkSelect.disabled=!loaded;
  if(regionalLandmarkToggle)regionalLandmarkToggle.disabled=!loaded;
  if(regionalExportButton)regionalExportButton.disabled=false;
  var item=selectedRegionalLandmark();
  if(item){
   var asset=state.regionalPlan.assets.find(function(entry){return entry.id===item.assetId;});
   var observation=regionalObservationFor(item.id);
   regionalAssetLabel.textContent=item.assetId+' · '+(asset?asset.path:'Pfad fehlt');
   regionalDefinitionLabel.textContent=item.definition;
   regionalFrameLabel.textContent=item.coordinateFrame||state.catalog.profile.coordinateFrame;
   if(regionalCaptureButton)regionalCaptureButton.disabled=!loaded||(state.meshesByPart.get(item.assetId)||[]).length===0;
   if(regionalPatchCaptureButton)regionalPatchCaptureButton.disabled=!loaded||(state.meshesByPart.get(item.assetId)||[]).length===0;
   if(regionalCancelButton)regionalCancelButton.disabled=!state.regionalAnnotationCaptureLandmarkId;
   if(regionalCaptureButton)regionalCaptureButton.textContent=observation&&observation.rawSurfaceHitCoordinate?'Oberflächenpunkt erneut erfassen':'Oberflächenpunkt am ausgewählten Mesh erfassen';
  }
  renderRegionalLandmarkSummary();
  if(loaded)setRegionalLandmarkStatus('Regionaler Plan validiert · 36 Kandidaten · 20 kataloggeprüfte GLBs geladen. Koordinaten bleiben rohe Oberflächenhits; glTF-2.0-Format-Einheit m ist für alle 179 Katalogdateien belegt, nicht als anatomische Größenkalibrierung; keine Registrierung freigegeben.',false);
  else setRegionalLandmarkStatus('Plan geprüft, aber mindestens ein benötigtes GLB ist nicht geladen. Aufnahmen bleiben gesperrt.',true);
  updateRegionalImportControls();
 }
 function loadRegionalLandmarkPlan(){
  return fetch(REGIONAL_LANDMARK_PLAN_URL,{cache:'no-cache'}).then(function(response){
   if(!response.ok)throw new Error('Regionaler Plan konnte nicht geladen werden ('+response.status+').');
   return response.json();
  }).then(function(plan){
   if(!state.catalog||!plan||plan.schemaVersion!==1||plan.planId!=='adult-male-regional-joint-landmark-observation-plan')throw new Error('Regionaler Plan oder Katalog ist ungültig.');
   if(plan.status!=='annotation_pending_no_coordinates_or_registration'||!Array.isArray(plan.assets)||plan.assets.length!==20||!Array.isArray(plan.regions)||plan.regions.length!==3)throw new Error('Regionaler Plan hat einen unerwarteten Umfang oder Status.');
   var profile=state.catalog.profile;
   if(plan.sourceSnapshot.profileId!==profile.id||plan.sourceSnapshot.coordinateFrame!==profile.coordinateFrame)throw new Error('Der Plan-Koordinatenrahmen passt nicht zum aktiven Skeleton-Katalog.');
   if(plan.sourceSnapshot.unitStatement!==profile.unit||plan.sourceSnapshot.unitEvidenceUrl!==profile.unitEvidenceUrl||!String(profile.unit||'').includes('all 179 individually Git-Blob-pinned GLB 2.0 assets')||!String(profile.unitEvidence||'').includes('All 179')||!String(profile.unitEvidenceUrl||'').includes('registry.khronos.org/glTF/specs/2.0'))throw new Error('Der glTF-2.0-Einheitenbeleg für alle 179 kataloggeprüften Assets fehlt oder stimmt nicht mit dem Regionalplan überein.');
   var assetIds=new Set();
   plan.assets.forEach(function(asset){
    if(assetIds.has(asset.id))throw new Error('Doppelte regionale Asset-ID: '+asset.id);
    assetIds.add(asset.id);
    var catalogEntry=state.entries.find(function(entry){return entry.id===asset.id;});
    if(!catalogEntry)throw new Error('Regionales Asset fehlt im Skeleton-Katalog: '+asset.id);
    if(asset.path!==catalogEntry.path.replace(/^\.\//,'')||asset.bytes!==catalogEntry.bytes||asset.gitBlobSha!==catalogEntry.fileSha)throw new Error('Quellpfad, Länge oder SHA stimmen nicht für '+asset.id+'.');
    if(asset.coordinateFrame!==(catalogEntry.coordinateFrame||profile.coordinateFrame))throw new Error('Koordinatenrahmen stimmt nicht für '+asset.id+'.');
   });
   var ids=new Set(),landmarks=[];
   plan.regions.forEach(function(region){
    if(!Array.isArray(region.landmarks))throw new Error('Landmarkenliste fehlt in '+region.id+'.');
    region.landmarks.forEach(function(item){
     if(ids.has(item.id))throw new Error('Doppelte Landmark-ID: '+item.id);
     ids.add(item.id);
     if(!assetIds.has(item.assetId))throw new Error('Landmarke verweist auf nicht freigegebenes Asset: '+item.assetId);
     if(item.coordinate!==null||item.measurementMethod!==null||item.meshEvidence!==null||item.reviewer!==null||item.reviewStatus!=='pending_expert_confirmation')throw new Error('Regionaler Plan enthält bereits eine unerwartete Messung oder Freigabe: '+item.id);
     var asset=plan.assets.find(function(entry){return entry.id===item.assetId;});
     landmarks.push({id:item.id,assetId:item.assetId,definition:item.definition,regionId:region.id,coordinateFrame:asset.coordinateFrame});
    });
   });
   if(landmarks.length!==36)throw new Error('Erwartet werden genau 36 regionale Landmark-Kandidaten; gefunden: '+landmarks.length+'.');
   if(plan.safeguards.allCoordinatesMustRemainNullUntilMeasured!==true||plan.safeguards.rawSingleSurfaceHitsAreNotLandmarkCenters!==true||plan.safeguards.noBoundingBoxCenterSubstitution!==true||plan.safeguards.noPerBoneCenteringScalingOrReflection!==true||plan.safeguards.noTransformMayBeSolvedOrAppliedFromThisPlan!==true||plan.safeguards.expertReviewRequired!==true||plan.safeguards.applicationAllowed!==false)throw new Error('Die regionalen Sicherheitsgrenzen sind unvollständig oder verändert.');
   state.regionalPlan=plan;
   state.regionalLandmarks=landmarks;
   state.regionalObservations=landmarks.map(function(item){
    var asset=plan.assets.find(function(entry){return entry.id===item.assetId;});
    return {landmarkId:item.id,assetId:item.assetId,assetPath:asset.path,assetGitBlobSha:asset.gitBlobSha,coordinateFrame:asset.coordinateFrame,unitStatement:plan.sourceSnapshot.unitStatement,unitEvidenceUrl:plan.sourceSnapshot.unitEvidenceUrl,rawSurfaceHitCoordinate:null,measurementType:null,meshUuid:null,meshName:null,capturedAt:null,triangleWitness:null,surfaceSamples:[],evidence:null};
   });
   renderRegionalLandmarkEditor();
   return true;
  });
 }
 function focusRegionalLandmark(item){
  if(state.regionalImportInProgress){setRegionalLandmarkStatus('Mesh-Fokus gesperrt: Ein JSON-Import wird noch geprüft.',true);return false;}
  if(!item||!state.regionalPlan)return false;
  if(state.annotationMode)setAnnotationCaptureMode(null);
  state.regionalAnnotationCaptureLandmarkId=null;
  state.regionalPatchCaptureActive=false;
  delete root.dataset.hsaRegionalAnnotationMode;
  var entry=state.entries.find(function(candidate){return candidate.id===item.assetId;});
  if(!entry||(state.meshesByPart.get(item.assetId)||[]).length===0){
   setRegionalLandmarkStatus('Das zugeordnete GLB '+item.assetId+' ist nicht geladen; keine Aufnahme möglich.',true);
   return false;
  }
  if(state.localFrameActive)setLocalFrameActive(false);
  var regionalEntry=state.entries.find(function(candidate){return candidate.id===item.assetId;});
  var regionalVisibility=regionalEntry&&root.querySelector('[data-hsa-region="'+regionalEntry.region+'"]');
  if(regionalVisibility)regionalVisibility.checked=true;
  state.isolatedId=null;
  setSelected(item.assetId);
  state.isolatedId=item.assetId;
  if(isolateButton)isolateButton.textContent='Alle anderen Teile wieder zeigen';
  applyVisibility();
  try{fitCamera();}catch(error){setRegionalLandmarkStatus(error.message||String(error),true);return false;}
  if(regionalCaptureButton)regionalCaptureButton.disabled=false;
  if(regionalPatchCaptureButton)regionalPatchCaptureButton.disabled=false;
  if(regionalCancelButton)regionalCancelButton.disabled=true;
  var observation=regionalObservationFor(item.id);
  setRegionalLandmarkStatus('Mesh isoliert: '+item.assetId+'. '+item.definition+' Klicke anschließend auf das sichtbare Mesh, um nur einen rohen Oberflächenhit zu erfassen.',false);
  if(observation&&observation.rawSurfaceHitCoordinate)setRegionalLandmarkStatus('Vorhandene Rohhits: '+(Array.isArray(observation.surfaceSamples)?observation.surfaceSamples.length:1)+'. Neue Patch-Aufnahmen ergänzen nur rohe Mesh-Beobachtungen; Solver-Koordinaten bleiben unberührt.',false);
  return true;
 }
 function startRegionalLandmarkCapture(){
  if(state.regionalImportInProgress){setRegionalLandmarkStatus('Aufnahme gesperrt: Der regionale JSON-Import wird noch geprüft.',true);return;}
  var item=selectedRegionalLandmark();
  if(!item){setRegionalLandmarkStatus('Bitte zuerst eine regionale Landmarke auswählen.',true);return;}
  if(!focusRegionalLandmark(item))return;
  state.regionalPatchCaptureActive=false;
  state.regionalAnnotationCaptureLandmarkId=item.id;
  root.dataset.hsaRegionalAnnotationMode=item.id;
  if(regionalCaptureButton)regionalCaptureButton.disabled=true;
  if(regionalPatchCaptureButton)regionalPatchCaptureButton.disabled=true;
  if(regionalCancelButton)regionalCancelButton.disabled=false;
  setRegionalLandmarkStatus('EINZELHIT-AUFNAHME AKTIV · nur '+item.assetId+' wird akzeptiert. Klicke einmal auf die Mesh-Oberfläche. Der Treffer ist kein anatomisches Zentrum.',false);
 }
 function startRegionalSurfacePatchCapture(){
  if(state.regionalImportInProgress){setRegionalLandmarkStatus('Patch-Aufnahme gesperrt: Der regionale JSON-Import wird noch geprüft.',true);return;}
  var item=selectedRegionalLandmark();
  if(!item){setRegionalLandmarkStatus('Bitte zuerst eine regionale Landmarke auswählen.',true);return;}
  if(!focusRegionalLandmark(item))return;
  var observation=regionalObservationFor(item.id);
  if(!observation){setRegionalLandmarkStatus('Beobachtungsdatensatz fehlt; Patch-Aufnahme bleibt gesperrt.',true);return;}
  if(!Array.isArray(observation.surfaceSamples))observation.surfaceSamples=[];
  state.regionalPatchCaptureActive=true;
  state.regionalAnnotationCaptureLandmarkId=item.id;
  root.dataset.hsaRegionalAnnotationMode=item.id;
  if(regionalCaptureButton)regionalCaptureButton.disabled=true;
  if(regionalPatchCaptureButton)regionalPatchCaptureButton.disabled=true;
  if(regionalCancelButton)regionalCancelButton.disabled=false;
  setRegionalLandmarkStatus('MEHRPUNKT-PATCH-AUFNAHME AKTIV · nur '+item.assetId+' wird akzeptiert. Jeder Klick speichert einen eigenen Roh-Oberflächenpunkt samt Dreiecksbeleg. Beenden über „Aufnahme beenden“. Es wird kein Zentrum berechnet.',false);
 }
 function cancelRegionalLandmarkCapture(){
  state.regionalAnnotationCaptureLandmarkId=null;
  state.regionalPatchCaptureActive=false;
  delete root.dataset.hsaRegionalAnnotationMode;
  if(regionalCancelButton)regionalCancelButton.disabled=true;
  if(regionalCaptureButton)regionalCaptureButton.disabled=false;
  if(regionalPatchCaptureButton)regionalPatchCaptureButton.disabled=false;
  setRegionalLandmarkStatus('Aufnahmemodus beendet. Bereits erfasste Patch-Rohpunkte bleiben als Beobachtungen erhalten.',false);
 }
 function triangleBarycentricCoordinates(point,a,b,c){
  var ab=b.clone().sub(a),ac=c.clone().sub(a),ap=point.clone().sub(a);
  var d00=ab.dot(ab),d01=ab.dot(ac),d11=ac.dot(ac);
  var d20=ap.dot(ab),d21=ap.dot(ac);
  var denominator=d00*d11-d01*d01;
  var scale=d00*d11;
  if(!Number.isFinite(denominator)||!Number.isFinite(scale)||scale<=0||
   Math.abs(denominator)<=Number.EPSILON*64*scale)return null;
  var v=(d11*d20-d01*d21)/denominator;
  var w=(d00*d21-d01*d20)/denominator;
  var result=[1-v-w,v,w];
  if(!result.every(function(value){return Number.isFinite(value)&&value>=-1e-6&&value<=1+1e-6;}))return null;
  return result;
 }
 function captureRegionalLandmarkIntersection(mesh,hit){
  if(state.regionalImportInProgress){setRegionalLandmarkStatus('Oberflächenhit verworfen: Der regionale JSON-Import wird noch geprüft.',true);return;}
  var item=selectedRegionalLandmark();
  var activeId=state.regionalAnnotationCaptureLandmarkId;
  if(!item||!activeId||item.id!==activeId){setRegionalLandmarkStatus('Ausgewählte Landmarke und aktiver Aufnahmemodus stimmen nicht überein; Treffer verworfen.',true);return;}
  if(!mesh||!mesh.userData||mesh.userData.hsaPartId!==item.assetId){setRegionalLandmarkStatus('Falsches Mesh getroffen. Erwartet wird ausschließlich '+item.assetId+'; Treffer verworfen.',true);return;}
  if(mesh.userData.hsaCoordinateFrame==='local-unregistered'||!state.assembly){setRegionalLandmarkStatus('Der gemeinsame Körper-Quellrahmen ist nicht aktiv; Treffer verworfen.',true);return;}
  if(!hit||!hit.point||!hit.face||!Number.isInteger(hit.faceIndex)){setRegionalLandmarkStatus('Raycaster lieferte keine reproduzierbare Dreiecksidentität; Treffer verworfen.',true);return;}
  var positionAttribute=mesh.geometry&&mesh.geometry.attributes&&mesh.geometry.attributes.position;
  var face=hit.face;
  var vertexIndices=[face.a,face.b,face.c];
  if(!positionAttribute||!vertexIndices.every(function(index){return Number.isInteger(index)&&index>=0&&index<positionAttribute.count;})){
   setRegionalLandmarkStatus('Das getroffene Mesh-Dreieck kann nicht auf seine Positionsvertices zurückgeführt werden; Treffer verworfen.',true);return;
  }
  var asset=state.regionalPlan.assets.find(function(entry){return entry.id===item.assetId;});
  var nodePath=mesh.userData.hsaSourceNodePath;
  if(!asset||! /^[0-9a-f]{40}$/.test(asset.gitBlobSha)||typeof nodePath!=='string'||!nodePath){
   setRegionalLandmarkStatus('Exakte GLB-SHA oder stabile Quell-Node-Pfadidentität fehlt; Treffer verworfen.',true);return;
  }
  state.assembly.updateMatrixWorld(true);
  mesh.updateMatrixWorld(true);
  var coordinate=state.assembly.worldToLocal(hit.point.clone()).toArray();
  if(coordinate.length!==3||!coordinate.every(Number.isFinite)){setRegionalLandmarkStatus('Raycaster lieferte keine endlichen Koordinaten; Treffer verworfen.',true);return;}
  var triangleSourceCoordinates=vertexIndices.map(function(index){
   var vertex=new THREE.Vector3().fromBufferAttribute(positionAttribute,index);
   mesh.localToWorld(vertex);
   return state.assembly.worldToLocal(vertex).toArray();
  });
  if(!triangleSourceCoordinates.every(function(point){return point.length===3&&point.every(Number.isFinite);})){
   setRegionalLandmarkStatus('Quell-Dreiecksvertices sind nicht endlich; Treffer verworfen.',true);return;
  }
  var coordinateVector=new THREE.Vector3().fromArray(coordinate);
  var triangleVectors=triangleSourceCoordinates.map(function(point){return new THREE.Vector3().fromArray(point);});
  var barycentric=triangleBarycentricCoordinates(coordinateVector,triangleVectors[0],triangleVectors[1],triangleVectors[2]);
  if(!barycentric){setRegionalLandmarkStatus('Baryzentrische Rückrechnung des getroffenen Dreiecks ist degeneriert oder inkonsistent; Treffer verworfen.',true);return;}
  var reconstructedCoordinate=coordinate.map(function(_,axis){
   return barycentric[0]*triangleSourceCoordinates[0][axis]+
    barycentric[1]*triangleSourceCoordinates[1][axis]+
    barycentric[2]*triangleSourceCoordinates[2][axis];
  });
  var reconstructionResidualM=Math.hypot.apply(null,coordinate.map(function(value,axis){return value-reconstructedCoordinate[axis];}));
  if(!Number.isFinite(reconstructionResidualM)||reconstructionResidualM>1e-7){
   setRegionalLandmarkStatus('Dreiecks-Rückrechnung überschreitet 1e-7 m; Treffer verworfen.',true);return;
  }
  var observation=regionalObservationFor(item.id);
  if(!observation){setRegionalLandmarkStatus('Beobachtungsdatensatz fehlt; Treffer verworfen.',true);return;}
  var stamp=new Date().toISOString();
  var triangleWitness={
   schemaVersion:1,
   meshNodePath:nodePath,
   faceIndex:hit.faceIndex,
   vertexIndices:vertexIndices,
   vertexCoordinatesSourceFrame:triangleSourceCoordinates,
   barycentricCoordinates:barycentric,
   reconstructedCoordinate:reconstructedCoordinate,
   reconstructionResidualM:reconstructionResidualM
  };
  var sampleEvidence='Interactive Three.js Raycaster triangle-surface intersection; asset='+item.assetId+'; assetGitBlobSha='+asset.gitBlobSha+'; sourceNodePath='+nodePath+'; faceIndex='+hit.faceIndex+'; vertexIndices='+JSON.stringify(vertexIndices)+'; meshUuid='+String(mesh.uuid||'')+'; meshName='+String(mesh.name||'unnamed')+'; coordinate conversion=state.assembly.worldToLocal; barycentric reconstruction residual='+reconstructionResidualM+' m; coordinateFrame='+state.catalog.profile.coordinateFrame+'; unitStatement='+state.regionalPlan.sourceSnapshot.unitStatement+'; unitEvidenceUrl='+state.regionalPlan.sourceSnapshot.unitEvidenceUrl+'; raw surface hit only, not a landmark centre, surface centroid or joint centre.';
  if(!Array.isArray(observation.surfaceSamples))observation.surfaceSamples=[];
  var sample={
   ordinal:observation.surfaceSamples.length+1,
   coordinate:coordinate,
   measurementType:'single_surface_hit_not_center_or_centroid',
   meshUuid:String(mesh.uuid||''),
   meshName:String(mesh.name||'unnamed'),
   capturedAt:stamp,
   triangleWitness:triangleWitness,
   evidence:sampleEvidence
  };
  observation.surfaceSamples.push(sample);
  observation.rawSurfaceHitCoordinate=coordinate;
  observation.measurementType=observation.surfaceSamples.length>1?
   'multi_point_surface_sampling_not_patch_center_or_centroid':
   'single_surface_hit_not_center_or_centroid';
  observation.meshUuid=String(mesh.uuid||'');
  observation.meshName=String(mesh.name||'unnamed');
  observation.capturedAt=stamp;
  observation.triangleWitness=triangleWitness;
  observation.evidence=sampleEvidence;
  renderRegionalLandmarkSummary();
  if(state.regionalPatchCaptureActive){
   setRegionalLandmarkStatus('Patch-Rohpunkt '+sample.ordinal+' gespeichert · '+item.id+' · Face '+hit.faceIndex+' · '+pointLabel(coordinate)+'. Weitere tatsächliche Oberflächenpunkte können einzeln erfasst werden. Kein Zentrum, kein Flächenschwerpunkt, keine Registrierung.',false);
   return;
  }
  state.regionalAnnotationCaptureLandmarkId=null;
  delete root.dataset.hsaRegionalAnnotationMode;
  if(regionalCancelButton)regionalCancelButton.disabled=true;
  if(regionalCaptureButton)regionalCaptureButton.disabled=false;
  if(regionalPatchCaptureButton)regionalPatchCaptureButton.disabled=false;
  if(regionalCaptureButton)regionalCaptureButton.textContent='Einzelnen Oberflächenhit erneut erfassen';
  setRegionalLandmarkStatus('Einzelner Rohhit gespeichert: '+item.id+' · Face '+hit.faceIndex+' · '+pointLabel(coordinate)+'. Dreiecksbeleg rückgerechnet; kein Landmarkenzentrum und keine Registrierung.',false);
 }
 function validateRegionalSurfaceObservationsForExport(observations){
  var observationsToValidate=Array.isArray(observations)?observations:state.regionalObservations;
  if(!state.regionalPlan||!state.catalog||!Array.isArray(observationsToValidate)||
   observationsToValidate.length!==state.regionalLandmarks.length||
   observationsToValidate.length!==36||
   state.regionalPlan.status!=='annotation_pending_no_coordinates_or_registration'||
   !state.regionalPlan.safeguards||
   state.regionalPlan.safeguards.applicationAllowed!==false||
   state.regionalPlan.safeguards.allCoordinatesMustRemainNullUntilMeasured!==true||
   state.regionalPlan.safeguards.rawSingleSurfaceHitsAreNotLandmarkCenters!==true||
   state.regionalPlan.safeguards.noBoundingBoxCenterSubstitution!==true||
   state.regionalPlan.safeguards.noPerBoneCenteringScalingOrReflection!==true||
   state.regionalPlan.safeguards.noTransformMayBeSolvedOrAppliedFromThisPlan!==true||
   state.regionalPlan.safeguards.expertReviewRequired!==true){
   throw new Error('Regionaler Beobachtungsumfang oder Freigabegrenzen sind unvollständig.');
  }
  var epsilon=1e-7;
  observationsToValidate.forEach(function(observation,index){
   var landmark=state.regionalLandmarks[index];
   if(!landmark||observation.landmarkId!==landmark.id||observation.assetId!==landmark.assetId){
    throw new Error('Beobachtungs-ID oder Asset-Zuordnung stimmt nicht an Position '+index+'.');
   }
   var asset=state.regionalPlan.assets.find(function(item){return item.id===landmark.assetId;});
   if(!asset||observation.assetPath!==asset.path||observation.assetGitBlobSha!==asset.gitBlobSha||
    observation.coordinateFrame!==asset.coordinateFrame||
    observation.coordinateFrame!==state.catalog.profile.coordinateFrame||
    observation.unitStatement!==state.regionalPlan.sourceSnapshot.unitStatement||
    observation.unitEvidenceUrl!==state.regionalPlan.sourceSnapshot.unitEvidenceUrl){
    throw new Error('Quellasset, SHA oder Koordinatenrahmen stimmt nicht für '+landmark.id+'.');
   }
   if(!Array.isArray(observation.surfaceSamples))throw new Error('Oberflächen-Punkthistorie fehlt für '+landmark.id+'.');
   observation.surfaceSamples.forEach(function(sample,sampleIndex){
    if(!sample||sample.ordinal!==sampleIndex+1||
     sample.measurementType!=='single_surface_hit_not_center_or_centroid'||
     !Array.isArray(sample.coordinate)||sample.coordinate.length!==3||
     !sample.coordinate.every(Number.isFinite)||
     typeof sample.meshUuid!=='string'||!sample.meshUuid||
     typeof sample.meshName!=='string'||!sample.meshName||
     typeof sample.capturedAt!=='string'||!sample.capturedAt||
     typeof sample.evidence!=='string'||!sample.evidence.includes('assetGitBlobSha='+asset.gitBlobSha)){
     throw new Error('Rohpunkt-Metadaten oder Reihenfolge sind ungültig für '+landmark.id+' #'+(sampleIndex+1)+'.');
    }
    var witness=sample.triangleWitness;
    if(!witness||witness.schemaVersion!==1||typeof witness.meshNodePath!=='string'||!witness.meshNodePath||
     !Number.isInteger(witness.faceIndex)||witness.faceIndex<0||
     !Array.isArray(witness.vertexIndices)||witness.vertexIndices.length!==3||
     !witness.vertexIndices.every(function(value){return Number.isInteger(value)&&value>=0;})||
     !Array.isArray(witness.vertexCoordinatesSourceFrame)||witness.vertexCoordinatesSourceFrame.length!==3||
     !witness.vertexCoordinatesSourceFrame.every(function(point){return Array.isArray(point)&&point.length===3&&point.every(Number.isFinite);})||
     !Array.isArray(witness.barycentricCoordinates)||witness.barycentricCoordinates.length!==3||
     !witness.barycentricCoordinates.every(function(value){return Number.isFinite(value)&&value>=-1e-6&&value<=1+1e-6;})||
     Math.abs(witness.barycentricCoordinates.reduce(function(sum,value){return sum+value;},0)-1)>1e-10||
     !Array.isArray(witness.reconstructedCoordinate)||witness.reconstructedCoordinate.length!==3||
     !witness.reconstructedCoordinate.every(Number.isFinite)||
     !Number.isFinite(witness.reconstructionResidualM)||witness.reconstructionResidualM<0||
     witness.reconstructionResidualM>epsilon){
     throw new Error('Dreiecks-Provenienz ist unvollständig für '+landmark.id+' #'+(sampleIndex+1)+'.');
    }
    var reconstructed=sample.coordinate.map(function(_,axis){
     return witness.barycentricCoordinates[0]*witness.vertexCoordinatesSourceFrame[0][axis]+
      witness.barycentricCoordinates[1]*witness.vertexCoordinatesSourceFrame[1][axis]+
      witness.barycentricCoordinates[2]*witness.vertexCoordinatesSourceFrame[2][axis];
    });
    var residual=Math.hypot.apply(null,sample.coordinate.map(function(value,axis){return value-reconstructed[axis];}));
    var declaredResidual=Math.hypot.apply(null,witness.reconstructedCoordinate.map(function(value,axis){return value-reconstructed[axis];}));
    if(!Number.isFinite(residual)||residual>epsilon||!Number.isFinite(declaredResidual)||declaredResidual>epsilon||
     Math.abs(residual-witness.reconstructionResidualM)>epsilon||
     !sample.coordinate.every(function(value,axis){return Math.abs(value-witness.reconstructedCoordinate[axis])<=epsilon;})){
     throw new Error('Dreiecks-Rückrechnung überschreitet die Toleranz für '+landmark.id+' #'+(sampleIndex+1)+'.');
    }
   });
   if(observation.surfaceSamples.length){
    var latest=observation.surfaceSamples[observation.surfaceSamples.length-1];
    if(!Array.isArray(observation.rawSurfaceHitCoordinate)||observation.rawSurfaceHitCoordinate.length!==3||
     !observation.rawSurfaceHitCoordinate.every(function(value,axis){return Number.isFinite(value)&&Math.abs(value-latest.coordinate[axis])<=1e-12;})||
     !observation.triangleWitness||JSON.stringify(observation.triangleWitness)!==JSON.stringify(latest.triangleWitness)||
     observation.meshUuid!==latest.meshUuid||observation.meshName!==latest.meshName||observation.capturedAt!==latest.capturedAt||
     observation.evidence!==latest.evidence||
     observation.measurementType!==(observation.surfaceSamples.length>1?
      'multi_point_surface_sampling_not_patch_center_or_centroid':'single_surface_hit_not_center_or_centroid')){
     throw new Error('Letzter Rohhit und Punkthistorie stimmen nicht überein für '+landmark.id+'.');
    }
   }else if(observation.rawSurfaceHitCoordinate!==null||observation.triangleWitness!==null||
    observation.measurementType!==null||observation.meshUuid!==null||observation.meshName!==null||
    observation.capturedAt!==null||observation.evidence!==null){
    throw new Error('Metadaten ohne tatsächlich erfassten Rohpunkt für '+landmark.id+'.');
   }
  });
  return true;
 }
 function validateImportedRegionalTriangle(landmark,observation,sample,asset){
  var witness=sample&&sample.triangleWitness;
  if(!witness)throw new Error('Dreiecksbeleg fehlt für '+landmark.id+'.');
  var meshes=state.meshesByPart.get(landmark.assetId)||[];
  var mesh=meshes.find(function(candidate){
   return candidate&&candidate.userData&&candidate.userData.hsaPartId===landmark.assetId&&
    candidate.userData.hsaSourceNodePath===witness.meshNodePath;
  });
  if(!mesh)throw new Error('Quell-Node-Pfad ist im aktuell geladenen GLB nicht vorhanden: '+landmark.id+' · '+witness.meshNodePath);
  if(mesh.userData.hsaCoordinateFrame==='local-unregistered'||!state.assembly){
   throw new Error('Der importierte Treffer liegt nicht im aktiven gemeinsamen Körperrahmen: '+landmark.id+'.');
  }
  var geometry=mesh.geometry;
  var positionAttribute=geometry&&geometry.attributes&&geometry.attributes.position;
  if(!positionAttribute)throw new Error('Quell-Positionsattribute fehlen für '+landmark.id+'.');
  var offset=witness.faceIndex*3;
  var indexAttribute=geometry.index;
  var elementCount=indexAttribute?indexAttribute.count:positionAttribute.count;
  if(!Number.isInteger(witness.faceIndex)||witness.faceIndex<0||offset+2>=elementCount){
   throw new Error('Dreiecksindex liegt außerhalb des aktuellen GLB-Meshes: '+landmark.id+' · Face '+witness.faceIndex+'.');
  }
  var actualIndices=indexAttribute
   ?[indexAttribute.getX(offset),indexAttribute.getX(offset+1),indexAttribute.getX(offset+2)]
   :[offset,offset+1,offset+2];
  if(actualIndices.some(function(value,index){return value!==witness.vertexIndices[index];})){
   throw new Error('POSITION-Indizes stimmen nicht mehr mit dem gespeicherten GLB-Dreieck überein: '+landmark.id+' · Face '+witness.faceIndex+'.');
  }
  if(sample.meshName!==String(mesh.name||'unnamed')||
   !sample.evidence.includes('assetGitBlobSha='+asset.gitBlobSha)||
   !sample.evidence.includes('sourceNodePath='+witness.meshNodePath)||
   !sample.evidence.includes('faceIndex='+witness.faceIndex)||
   !sample.evidence.includes('meshUuid='+sample.meshUuid)){
   throw new Error('Mesh-, SHA- oder Dreiecksprovenienz stimmt nicht für '+landmark.id+'.');
  }
  state.assembly.updateMatrixWorld(true);
  mesh.updateMatrixWorld(true);
  var maxVertexResidual=0;
  witness.vertexIndices.forEach(function(vertexIndex,index){
   if(!Number.isInteger(vertexIndex)||vertexIndex<0||vertexIndex>=positionAttribute.count){
    throw new Error('POSITION-Index liegt außerhalb des aktuellen GLB-Meshes: '+landmark.id+'.');
   }
   var vertex=new THREE.Vector3().fromBufferAttribute(positionAttribute,vertexIndex);
   mesh.localToWorld(vertex);
   state.assembly.worldToLocal(vertex);
   var actual=vertex.toArray();
   var declared=witness.vertexCoordinatesSourceFrame[index];
   var residual=Math.hypot(actual[0]-declared[0],actual[1]-declared[1],actual[2]-declared[2]);
   if(!Number.isFinite(residual))throw new Error('Quellvertex ist nicht endlich: '+landmark.id+'.');
   maxVertexResidual=Math.max(maxVertexResidual,residual);
  });
  if(maxVertexResidual>1e-7){
   throw new Error('Quellvertex-Koordinaten weichen vom aktuell geladenen GLB ab: '+landmark.id+' · '+maxVertexResidual+' m.');
  }
 }
 function validateImportedRegionalObservationDocument(payload){
  if(!state.regionalPlan||!state.catalog)throw new Error('Der aktuelle Regionalplan oder GLB-Katalog ist nicht geladen.');
  if(!payload||typeof payload!=='object'||Array.isArray(payload)||
   payload.schemaVersion!==3||payload.documentType!=='haldo-regional-landmark-surface-observations'){
   throw new Error('Nicht unterstütztes Regional-Beobachtungsformat; erwartet wird Schema 3.');
  }
  if(typeof payload.exportedAt!=='string'||!Number.isFinite(Date.parse(payload.exportedAt))){
   throw new Error('Exportzeitpunkt fehlt oder ist ungültig.');
  }
  var expectedPlan=state.regionalPlan,importedPlan=payload.plan;
  if(!importedPlan||importedPlan.schemaVersion!==expectedPlan.schemaVersion||
   importedPlan.planId!==expectedPlan.planId||importedPlan.status!==expectedPlan.status){
   throw new Error('Der importierte Plan gehört nicht zur aktuell geladenen Anatomie-Kandidatenliste.');
  }
  var planSafeguards=importedPlan.safeguards;
  if(!planSafeguards||planSafeguards.allCoordinatesMustRemainNullUntilMeasured!==true||
   planSafeguards.rawSingleSurfaceHitsAreNotLandmarkCenters!==true||
   planSafeguards.noBoundingBoxCenterSubstitution!==true||
   planSafeguards.noPerBoneCenteringScalingOrReflection!==true||
   planSafeguards.noTransformMayBeSolvedOrAppliedFromThisPlan!==true||
   planSafeguards.expertReviewRequired!==true||planSafeguards.applicationAllowed!==false){
   throw new Error('Die Sicherheitsgrenzen des importierten Regionalplans fehlen oder wurden verändert.');
  }
  var snapshotKeys=['mainCommit','catalogPath','catalogGitBlobSha','profileId','coordinateFrame','unitStatement','unitEvidenceUrl'];
  snapshotKeys.forEach(function(key){
   if(!importedPlan.sourceSnapshot||importedPlan.sourceSnapshot[key]!==expectedPlan.sourceSnapshot[key]){
    throw new Error('Der Quell-Snapshot stimmt nicht überein: '+key+'.');
   }
  });
  if(payload.sourceCoordinateFrame!==state.catalog.profile.coordinateFrame||
   payload.unitStatement!==expectedPlan.sourceSnapshot.unitStatement||
   payload.unitEvidenceUrl!==expectedPlan.sourceSnapshot.unitEvidenceUrl){
   throw new Error('Quellrahmen oder glTF-Einheitenbeleg weicht vom aktuellen Katalog ab.');
  }
  if(!Array.isArray(importedPlan.assets)||importedPlan.assets.length!==expectedPlan.assets.length){
   throw new Error('Die Anzahl der SHA-gepinnten Plan-Assets stimmt nicht.');
  }
  var importedAssets=new Map();
  importedPlan.assets.forEach(function(asset){
   if(!asset||typeof asset.id!=='string'||importedAssets.has(asset.id)){
    throw new Error('Doppelte oder ungültige Asset-ID im importierten Plan.');
   }
   importedAssets.set(asset.id,asset);
  });
  expectedPlan.assets.forEach(function(expected){
   var actual=importedAssets.get(expected.id);
   if(!actual||actual.path!==expected.path||actual.bytes!==expected.bytes||
    actual.gitBlobSha!==expected.gitBlobSha||actual.coordinateFrame!==expected.coordinateFrame){
    throw new Error('Asset-Pfad, Größe, SHA oder Quellrahmen stimmt nicht: '+expected.id+'.');
   }
  });
  if(!Array.isArray(importedPlan.regions)||importedPlan.regions.length!==expectedPlan.regions.length){
   throw new Error('Die regionalen Kandidatengruppen stimmen nicht überein.');
  }
  var importedRegions=new Map();
  importedPlan.regions.forEach(function(region){
   if(!region||typeof region.id!=='string'||importedRegions.has(region.id)){
    throw new Error('Doppelte oder ungültige Region im importierten Plan.');
   }
   importedRegions.set(region.id,region);
  });
  expectedPlan.regions.forEach(function(expectedRegion){
   var actualRegion=importedRegions.get(expectedRegion.id);
   if(!actualRegion||actualRegion.status!==expectedRegion.status||
    actualRegion.candidateOnly!==true||!Array.isArray(actualRegion.landmarks)||
    actualRegion.landmarks.length!==expectedRegion.landmarks.length){
    throw new Error('Region oder Kandidatenumfang stimmt nicht: '+expectedRegion.id+'.');
   }
   var actualLandmarks=new Map();
   actualRegion.landmarks.forEach(function(candidate){
    if(!candidate||typeof candidate.id!=='string'||actualLandmarks.has(candidate.id)){
     throw new Error('Doppelte oder ungültige Kandidaten-ID in '+expectedRegion.id+'.');
    }
    actualLandmarks.set(candidate.id,candidate);
   });
   expectedRegion.landmarks.forEach(function(expected){
    var actual=actualLandmarks.get(expected.id);
    if(!actual||actual.assetId!==expected.assetId||actual.definition!==expected.definition||
     actual.coordinate!==null||actual.measurementMethod!==null||actual.meshEvidence!==null||
     actual.reviewer!==null||actual.reviewStatus!=='pending_expert_confirmation'){
     throw new Error('Kandidatendefinition oder gesperrter Solver-Status stimmt nicht: '+expected.id+'.');
    }
   });
  });
  var safeguards=payload.safeguards;
  if(!safeguards||safeguards.rawSurfaceHitsAreNotLandmarkCenters!==true||
   safeguards.originalPlanCoordinatesModified!==false||
   safeguards.noBoundingBoxCenterSubstitution!==true||
   safeguards.noPerBoneCenteringScalingOrReflection!==true||
   safeguards.noTransformMayBeSolvedOrApplied!==true||
   safeguards.expertReviewRequired!==true||safeguards.applicationAllowed!==false){
   throw new Error('Die Sicherheitsgrenzen des importierten Beobachtungsdokuments fehlen oder wurden verändert.');
  }
  if(!Array.isArray(payload.observations)||payload.observations.length!==36){
   throw new Error('Es müssen exakt 36 Beobachtungsdatensätze vorhanden sein.');
  }
  var observationsById=new Map();
  payload.observations.forEach(function(observation){
   if(!observation||typeof observation.landmarkId!=='string'||observationsById.has(observation.landmarkId)){
    throw new Error('Beobachtungs-IDs fehlen oder sind doppelt.');
   }
   observationsById.set(observation.landmarkId,observation);
  });
  var ordered=state.regionalLandmarks.map(function(landmark){
   var imported=observationsById.get(landmark.id);
   if(!imported)throw new Error('Beobachtung fehlt für '+landmark.id+'.');
   return JSON.parse(JSON.stringify(imported));
  });
  validateRegionalSurfaceObservationsForExport(ordered);
  ordered.forEach(function(observation,index){
   var landmark=state.regionalLandmarks[index];
   var asset=expectedPlan.assets.find(function(item){return item.id===landmark.assetId;});
   observation.surfaceSamples.forEach(function(sample){
    validateImportedRegionalTriangle(landmark,observation,sample,asset);
   });
  });
  return ordered;
 }
 function importRegionalLandmarkObservations(file){
  if(!file||!state.regionalPlan)return;
  if(state.regionalImportInProgress){setRegionalLandmarkStatus('Import gesperrt: Ein anderer regionaler JSON-Import wird bereits geprüft.',true);return;}
  if(state.regionalAnnotationCaptureLandmarkId||state.regionalPatchCaptureActive){
   setRegionalLandmarkStatus('Import gesperrt: zuerst die laufende Mesh-Aufnahme beenden.',true);return;
  }
  if(file.size>10*1024*1024){
   setRegionalLandmarkStatus('Import abgelehnt: JSON-Datei überschreitet 10 MB.',true);return;
  }
  setRegionalImportInProgress(true);
  setRegionalLandmarkStatus('JSON-Import läuft · Aufnahmen, Kandidatenwahl, Export und weitere Importe sind bis zur vollständigen Prüfung gesperrt.',false);
  Promise.resolve().then(function(){return file.text();}).then(function(raw){
   var payload=JSON.parse(raw);
   var observations=validateImportedRegionalObservationDocument(payload);
   state.regionalObservations=observations;
   renderRegionalLandmarkSummary();
   renderRegionalLandmarkEditor();
   var recorded=observations.filter(function(item){return Array.isArray(item.rawSurfaceHitCoordinate);}).length;
   var sampleCount=observations.reduce(function(total,item){return total+item.surfaceSamples.length;},0);
   setRegionalLandmarkStatus('Importiert · '+recorded+'/36 Kandidaten mit '+sampleCount+' verifizierten Roh-Patchpunkten. GLB-SHA, Node-Pfade, Dreiecke und Quellkoordinaten stimmen; keine Solver-Koordinaten oder Registrierung wurden verändert.',false);
  }).catch(function(error){
   setRegionalLandmarkStatus('JSON-Import abgelehnt: '+(error&&error.message||String(error)),true);
  }).finally(function(){
   setRegionalImportInProgress(false);
  });
 }

 function exportRegionalLandmarkObservations(){
  if(state.regionalImportInProgress){setRegionalLandmarkStatus('Export gesperrt: Der regionale JSON-Import wird noch geprüft.',true);return;}
  if(!state.regionalPlan)return;
  try{validateRegionalSurfaceObservationsForExport();}
  catch(error){setRegionalLandmarkStatus('JSON-Export abgelehnt: '+(error.message||String(error)),true);return;}
  var payload={
   schemaVersion:3,
   documentType:'haldo-regional-landmark-surface-observations',
   exportedAt:new Date().toISOString(),
   plan:JSON.parse(JSON.stringify(state.regionalPlan)),
   sourceCoordinateFrame:state.catalog.profile.coordinateFrame,
   unitStatement:state.regionalPlan.sourceSnapshot.unitStatement,
   unitEvidenceUrl:state.regionalPlan.sourceSnapshot.unitEvidenceUrl,
   observations:JSON.parse(JSON.stringify(state.regionalObservations)),
   safeguards:{rawSurfaceHitsAreNotLandmarkCenters:true,originalPlanCoordinatesModified:false,noBoundingBoxCenterSubstitution:true,noPerBoneCenteringScalingOrReflection:true,noTransformMayBeSolvedOrApplied:true,expertReviewRequired:true,applicationAllowed:false}
  };
  var blob=new Blob([JSON.stringify(payload,null,2)+'\n'],{type:'application/json'});
  var url=URL.createObjectURL(blob);
  var anchor=document.createElement('a');anchor.href=url;anchor.download='haldo-regional-landmark-surface-observations-'+new Date().toISOString().replace(/[:.]/g,'-')+'.json';document.body.appendChild(anchor);anchor.click();anchor.remove();
  window.setTimeout(function(){URL.revokeObjectURL(url);},1000);
  setRegionalLandmarkStatus('JSON exportiert · '+state.regionalObservations.filter(function(item){return Array.isArray(item.rawSurfaceHitCoordinate);}).length+'/'+state.regionalObservations.length+' rohe Oberflächenbeobachtungen. Der Regionalplan selbst wurde nicht verändert.',false);
 }

 function regionLabel(id){return REGIONS[id]&&REGIONS[id].label||id;}
 function fitCamera(){
  if(!state.assembly||!state.camera)return;
  if(state.localPelvisActive)verifyPelvisTransformsUnchanged();
  resetBoundaryCameraFocusState();
  if(state.baseCamera&&state.baseCamera.up)state.camera.up.copy(state.baseCamera.up);
  var roots=[];
  if(state.localPelvisActive&&state.localPelvisGroup){
   roots=[state.localPelvisGroup];
  }else if(state.localFrameActive&&state.localSkullGroup){
   roots=[state.localSkullGroup];
  }else{
   Object.keys(state.regionGroups).forEach(function(region){
    if(state.regionGroups[region].visible)roots.push(state.regionGroups[region]);
   });
  }
  var bounds=new THREE.Box3();
  bounds.makeEmpty();
  if(state.intersectionWitnessFocusId){
   var focusedWitness=MESH_INTERSECTION_WITNESSES.find(function(witness){return witness.id===state.intersectionWitnessFocusId;});
   if(!focusedWitness)throw new Error('Der ausgewählte Quellzeugen-Datensatz fehlt.');
   focusedWitness.assets.forEach(function(pin){
    var pairMeshes=state.meshesByPart.get(pin.id)||[];
    if(!pairMeshes.length)throw new Error('Das Original-Mesh '+pin.id+' ist nicht geladen.');
    pairMeshes.forEach(function(mesh){mesh.updateMatrixWorld(true);bounds.expandByObject(mesh);});
   });
   if(bounds.isEmpty())throw new Error('Die beiden Original-Meshes besitzen keine messbare Geometrie.');
  }else if(state.isolatedId){
   var isolatedMeshes=state.meshesByPart.get(state.isolatedId)||[];
   isolatedMeshes.forEach(function(mesh){mesh.updateMatrixWorld(true);bounds.expandByObject(mesh);});
  }
  if(bounds.isEmpty()){
   if(!roots.length)throw new Error('Keine sichtbare Quellraum-Gruppe für den Kamera-Fit ausgewählt.');
   roots.forEach(function(group){group.updateMatrixWorld(true);bounds.expandByObject(group);});
  }
  var size=bounds.getSize(new THREE.Vector3());
  var center=bounds.getCenter(new THREE.Vector3());
  var maxDim=Math.max(size.x,size.y,size.z);
  if(!Number.isFinite(maxDim)||maxDim<=0)throw new Error('Das zusammengesetzte Skelett enthält keine messbare Geometrie.');
  var distance=(maxDim*.5)/Math.tan(THREE.MathUtils.degToRad(state.camera.fov*.5))*1.55;
  state.camera.position.set(center.x+maxDim*.12,center.y+maxDim*.035,center.z+distance);
  state.camera.near=Math.max(.001,distance/500);
  state.camera.far=Math.max(100,distance*100);
  state.camera.updateProjectionMatrix();
  if(state.controls){
   state.controls.target.copy(center);
   state.controls.minDistance=Math.max(.08,distance*.06);
   state.controls.maxDistance=Math.max(30,distance*18);
   state.controls.update();
  }else state.camera.lookAt(center);
  state.baseCamera={position:state.camera.position.clone(),target:center.clone(),up:state.camera.up.clone()};
  root.dataset.hsaCameraDistance=String(state.camera.position.distanceTo(state.controls?state.controls.target:center));
  root.dataset.hsaCameraUp=JSON.stringify(state.camera.up.toArray());
 }
 function originalMaterial(mesh){
  if(mesh.userData.hsaOriginalMaterial)return;
  mesh.userData.hsaOriginalMaterial=mesh.material;
 }
 function disposeMaterialValue(value){
  var materials=Array.isArray(value)?value:[value];
  materials.forEach(function(material){if(material&&typeof material.dispose==='function')material.dispose();});
 }
 function applyPaletteToMesh(mesh,mode){
  var source=mesh.userData.hsaSourceMaterial||mesh.material;
  mesh.userData.hsaSourceMaterial=source;
  var previous=mesh.userData.hsaPaletteMaterial;
  if(previous&&previous!==source)disposeMaterialValue(previous);
  delete mesh.userData.hsaPaletteMaterial;
  if(mode==='source'){mesh.material=source;return;}
  var palette=ANATOMY_COLOR_PALETTES[mode]||ANATOMY_COLOR_PALETTES.region;
  var colorHex=palette[mesh.userData.hsaRegion]||0xe6d7bd;
  var THREE=window.THREE;
  var tint=function(material){
   if(!material||typeof material.clone!=='function')return material;
   var clone=material.clone();
   if(clone.color&&THREE&&THREE.Color){
    var displayColor=new THREE.Color(colorHex);
    if(mode==='pastel')displayColor.lerp(new THREE.Color(0xffffff),.18);
    if(mode==='contrast')displayColor.lerp(new THREE.Color(0x101827),.06);
    clone.color.copy(displayColor);
   }
   return clone;
  };
  var tinted=Array.isArray(source)?source.map(tint):tint(source);
  mesh.material=tinted;
  mesh.userData.hsaPaletteMaterial=tinted;
 }
 function applyColorPalette(mode){
  if(mode!=='source'&&!ANATOMY_COLOR_PALETTES[mode])mode='region';
  if(state.selectedId)restoreHighlight(state.selectedId);
  state.meshes.forEach(function(mesh){applyPaletteToMesh(mesh,mode);});
  state.colorPalette=mode;
  try{window.localStorage.setItem('haldo_anatomy_color_palette_v2',mode);}catch(_){notify('Farbschema gilt nur für dieses Fenster; Browserspeicher ist nicht verfügbar.','warning');}
  root.dataset.hsaColorPalette=mode;
  root.dataset.hsaPaletteMeshCount=String(state.meshes.filter(function(mesh){return !!mesh.userData.hsaPaletteMaterial;}).length);
  var renderedColors=new Set();
  state.meshes.forEach(function(mesh){
   var materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];
   materials.forEach(function(material){if(material&&material.color&&typeof material.color.getHexString==='function')renderedColors.add(material.color.getHexString());});
  });
  root.dataset.hsaPaletteDistinctColorCount=String(renderedColors.size);
  var picker=root.querySelector('[data-hsa-color-palette]');
  if(picker)picker.value=mode;
  if(state.selectedId)highlight(state.selectedId);
 }
 function restoreHighlight(id){
  if(!id)return;
  var meshes=state.meshesByPart.get(id)||[];
  meshes.forEach(function(mesh){
   if(mesh.userData.hsaOriginalMaterial){
    if(mesh.material&&mesh.material!==mesh.userData.hsaOriginalMaterial){
     var mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];
     mats.forEach(function(m){if(m&&m.dispose)m.dispose();});
    }
    mesh.material=mesh.userData.hsaOriginalMaterial;
    delete mesh.userData.hsaOriginalMaterial;
   }
  });
 }
 function highlight(id){
  var meshes=state.meshesByPart.get(id)||[];
  meshes.forEach(function(mesh){
   originalMaterial(mesh);
   var source=mesh.userData.hsaOriginalMaterial;
   var apply=function(mat){
    var clone=mat&&mat.clone?mat.clone():mat;
    if(clone&&clone.emissive&&clone.emissive.setHex){
     clone.emissive.setHex(0x159dca);
     clone.emissiveIntensity=Math.max(0.35,Number(clone.emissiveIntensity)||0);
    }
    return clone;
   };
   mesh.material=Array.isArray(source)?source.map(apply):apply(source);
  });
 }
 function applyVisibility(){
  if(state.localPelvisActive){
   try{verifyPelvisTransformsUnchanged();}
   catch(error){
    setLocalPelvisFrameActive(false);
    setStatus('Becken-Quellraum wegen veränderter Originaltransforms gestoppt.','bad');
    setProgress(error.message||String(error));
   }
  }
  var focusedWitness=state.intersectionWitnessFocusId?MESH_INTERSECTION_WITNESSES.find(function(witness){return witness.id===state.intersectionWitnessFocusId;}):null;
  var focusedAssetIds=focusedWitness?focusedWitness.assets.map(function(pin){return pin.id;}):null;
  Object.keys(state.regionGroups).forEach(function(region){
   var control=root.querySelector('[data-hsa-region="'+region+'"]');
   var focusUsesRegion=!!focusedAssetIds&&state.entries.some(function(entry){return focusedAssetIds.indexOf(entry.id)>=0&&entry.region===region;});
   state.regionGroups[region].visible=!state.localFrameActive&&!state.localPelvisActive&&(focusedAssetIds?focusUsesRegion:(control?control.checked:true));
  });
  if(state.localSkullGroup)state.localSkullGroup.visible=state.localFrameActive;
  if(state.localPelvisGroup)state.localPelvisGroup.visible=state.localPelvisActive;
  state.meshes.forEach(function(mesh){
   var isLocal=mesh.userData.hsaCoordinateFrame==='local-unregistered';
   var region=mesh.userData.hsaRegion;
   var partId=mesh.userData.hsaPartId;
   var regionVisible=state.regionGroups[region]?state.regionGroups[region].visible:true;
   if(isLocal){
    mesh.visible=state.localFrameActive&&(!state.isolatedId||partId===state.isolatedId);
   }else if(focusedAssetIds){
    mesh.visible=!state.localFrameActive&&!state.localPelvisActive&&regionVisible&&focusedAssetIds.indexOf(partId)>=0;
   }else{
    mesh.visible=!state.localFrameActive&&!state.localPelvisActive&&regionVisible&&(!state.isolatedId||partId===state.isolatedId);
   }
  });
  root.dataset.hsaIntersectionWitnessFocusedPartIds=JSON.stringify(focusedAssetIds||[]);
  root.dataset.hsaIntersectionWitnessFocusedPartCount=String(focusedAssetIds?focusedAssetIds.length:0);
  var actuallyVisiblePartIds=Array.from(new Set(state.meshes.filter(function(mesh){return mesh.visible&&mesh.userData.hsaCoordinateFrame!=='local-unregistered';}).map(function(mesh){return mesh.userData.hsaPartId;}))).sort();
  root.dataset.hsaVisibleBodySourcePartIds=JSON.stringify(actuallyVisiblePartIds);
  root.dataset.hsaVisibleBodySourcePartCount=String(actuallyVisiblePartIds.length);
  updateIntersectionWitnessOverlay();
  updateBoundaryComponentOverlay();
 }
 function renderParts(){
  if(!partsEl)return;
  var q=String(searchEl&&searchEl.value||'').trim().toLowerCase();
  var filtered=state.entries.filter(function(entry){
   var label=displayName(entry);
   var frameLabel=entry.coordinateFrame==='local-unregistered'?'separater Quellraum nicht registriert':regionLabel(entry.region);
   return !q||(entry.id+' '+label+' '+frameLabel).toLowerCase().includes(q);
  });
  root.querySelector('[data-hsa-count]').textContent='('+filtered.length+'/'+state.entries.length+')';
  partsEl.innerHTML=filtered.slice(0,250).map(function(entry){
   var active=entry.id===state.selectedId?' active':'';
   var partFrame=entry.coordinateFrame==='local-unregistered'?'Separater Quellraum · nicht registriert':regionLabel(entry.region);
   return '<button type="button" class="hsa-part'+active+'" data-hsa-part="'+escapeHtml(entry.id)+'"><span>'+escapeHtml(displayName(entry))+'</span><small>'+escapeHtml(partFrame)+' · '+escapeHtml(entry.id)+'</small></button>';
  }).join('')||'<div class="hsa-muted">Kein Knochen passt zur Suche.</div>';
 }
 function setLocalFrameActive(enabled){
  if(!state.localSkullGroup||!localSkullInput)return;
  enabled=!!enabled;
  if(enabled&&state.localPelvisActive)setLocalPelvisFrameActive(false);
  if(enabled&&state.intersectionWitnessFocusId)clearIntersectionWitnessFocus(false);
  if(enabled===state.localFrameActive){
   localSkullInput.checked=enabled;
   return;
  }
  if(enabled){
   state.regionVisibilityBeforeLocal={};
   Object.keys(state.regionGroups).forEach(function(region){
    var control=root.querySelector('[data-hsa-region="'+region+'"]');
    state.regionVisibilityBeforeLocal[region]=control?!!control.checked:true;
    if(control)control.disabled=true;
   });
   state.localFrameActive=true;
   state.isolatedId=null;
  }else{
   state.localFrameActive=false;
   Object.keys(state.regionGroups).forEach(function(region){
    var control=root.querySelector('[data-hsa-region="'+region+'"]');
    if(control){
     control.disabled=false;
     if(state.regionVisibilityBeforeLocal&&Object.prototype.hasOwnProperty.call(state.regionVisibilityBeforeLocal,region)){
      control.checked=state.regionVisibilityBeforeLocal[region];
     }
    }
   });
   state.regionVisibilityBeforeLocal=null;
   if(state.selectedId){
    var selectedEntry=state.entries.find(function(x){return x.id===state.selectedId;});
    if(selectedEntry&&selectedEntry.coordinateFrame==='local-unregistered'){
     restoreHighlight(state.selectedId);
     state.selectedId=null;
     selectedEl.textContent='Keine Struktur ausgewählt';
     selectedRegionEl.textContent='Wähle eine Struktur in der Liste oder direkt im 3D-Modell.';
     isolateButton.disabled=true;
    }
   }
  }
  localSkullInput.checked=enabled;
  applyVisibility();
  try{fitCamera();}catch(error){setProgress(error.message||String(error));}
  if(enabled){
   setStatus('Separater Schädel-Quellraum aktiv · nicht registriert','');
   setProgress('Nur skull.glb wird im eigenen Original-Quellraum angezeigt. Keine Überlagerung mit dem Körper. Keine geschätzte Transformation wurde angewendet.');
  }else{
   setStatus('Körperrahmen aktiv · Schädelquelle getrennt','');
   setProgress('Die gemeinsame Körperrahmen-Ansicht ist aktiv. Die separate Schädelquelle bleibt im eigenen Quellraum ausgeblendet.');
  }
 }
 function setLocalPelvisFrameActive(enabled){
  if(!state.localPelvisGroup||!localPelvisInput)return;
  enabled=!!enabled;
  if(enabled&&!state.localPelvisLoaded)throw new Error('Der Becken-Quellraum ist noch nicht vollständig geladen.');
  if(enabled&&state.localPelvisLoaded)verifyPelvisTransformsUnchanged();
  if(enabled&&state.localFrameActive)setLocalFrameActive(false);
  if(enabled&&state.intersectionWitnessFocusId)clearIntersectionWitnessFocus(false);
  if(enabled===state.localPelvisActive){localPelvisInput.checked=enabled;return;}
  if(enabled){
   state.regionVisibilityBeforeLocal={};
   Object.keys(state.regionGroups).forEach(function(region){
    var control=root.querySelector('[data-hsa-region="'+region+'"]');
    state.regionVisibilityBeforeLocal[region]=control?!!control.checked:true;
    if(control)control.disabled=true;
   });
   if(state.selectedId)restoreHighlight(state.selectedId);
   state.selectedId=null;
   state.isolatedId=null;
   selectedEl.textContent='Keine Struktur ausgewählt';
   selectedRegionEl.textContent='Separater Becken-Quellraum · nicht mit dem Körper registriert.';
   isolateButton.disabled=true;
   state.localPelvisActive=true;
  }else{
   state.localPelvisActive=false;
   state.isolatedId=null;
   Object.keys(state.regionGroups).forEach(function(region){
    var control=root.querySelector('[data-hsa-region="'+region+'"]');
    if(control){
     control.disabled=false;
     if(state.regionVisibilityBeforeLocal&&Object.prototype.hasOwnProperty.call(state.regionVisibilityBeforeLocal,region))control.checked=state.regionVisibilityBeforeLocal[region];
    }
   });
   state.regionVisibilityBeforeLocal=null;
   selectedRegionEl.textContent='Wähle eine Struktur in der Liste oder direkt im 3D-Modell.';
  }
  localPelvisInput.checked=enabled;
  stage.dataset.hsaPelvisSourceVisible=String(enabled);
  applyVisibility();
  try{fitCamera();}catch(error){setProgress(error.message||String(error));}
  if(enabled){
   setStatus('Becken-Quellraum aktiv · NICHT REGISTRIERT · KEINE ANATOMISCHE FREIGABE','');
   setProgress('Vier originale Becken-GLBs werden allein in ihrem unveränderten Quellraum gezeigt. left_coxal ist spiegelbildlich aus right_coxal abgeleitet; kein unabhängiges linkes Präparat. Keine Landmarke, Registrierung oder Gelenkprüfung ist bestätigt.');
  }else{
   setStatus('Körperrahmen aktiv · Becken-Quellraum getrennt','');
   setProgress('Die 178 Körperrahmen-GLBs sind wieder sichtbar, soweit ihre Regionen aktiviert sind. Die separate Schädel- und Beckenquelle bleiben ausgeblendet; Originaltransforms sind unverändert.');
  }
 }

 function setSelected(id){
  if(state.localPelvisActive)setLocalPelvisFrameActive(false);
  if(state.intersectionWitnessFocusId)clearIntersectionWitnessFocus(false);
  var nextId=id||null;
  var nextEntry=nextId?state.entries.find(function(x){return x.id===nextId;}):null;
  if(nextEntry&&nextEntry.coordinateFrame==='local-unregistered'&&!state.localFrameActive){
   setLocalFrameActive(true);
  }else if(nextEntry&&nextEntry.coordinateFrame!=='local-unregistered'&&state.localFrameActive){
   setLocalFrameActive(false);
  }
  if(state.selectedId)restoreHighlight(state.selectedId);
  state.selectedId=nextId;
  if(state.selectedId){
   highlight(state.selectedId);
   selectedEl.textContent=nextEntry?displayName(nextEntry):state.selectedId;
   selectedRegionEl.textContent=nextEntry?(nextEntry.coordinateFrame==='local-unregistered'?'Separater Quellraum · nicht mit dem Körper registriert':regionLabel(nextEntry.region)+' · '+nextEntry.id):'Ausgewähltes Mesh';
   isolateButton.disabled=false;
  }else{
   selectedEl.textContent='Keine Struktur ausgewählt';
   selectedRegionEl.textContent='Wähle eine Struktur in der Liste oder direkt im 3D-Modell.';
   isolateButton.disabled=true;
  }
  if(isolateButton)isolateButton.disabled=!state.selectedId||!!state.intersectionWitnessFocusId;
  renderParts();
  applyVisibility();
 }
 function isolateSelected(){
  if(!state.selectedId||state.intersectionWitnessFocusId)return;
  state.isolatedId=state.isolatedId===state.selectedId?null:state.selectedId;
  isolateButton.textContent=state.isolatedId?'Alle anderen Teile wieder zeigen':'Nur Auswahl zeigen';
  applyVisibility();
  setProgress(state.isolatedId?'Isoliert: '+state.isolatedId:'Alle Teile sichtbar, soweit die Region-Layer aktiviert sind.');
 }
 function loadOne(entry){
  return new Promise(function(resolve,reject){
   var request=state.loader.load(entry.path,function(gltf){
    state.requests.delete(request);
    resolve(gltf);
   },undefined,function(error){
    state.requests.delete(request);
    reject(error instanceof Error?error:new Error('GLB konnte nicht geladen werden: '+entry.path));
   });
   if(request)state.requests.add(request);
  });
 }
 function disposeObject(object){
  if(!object)return;
  object.traverse(function(node){
   if(node.geometry&&node.geometry.dispose)node.geometry.dispose();
   if(node.material){
    var mats=Array.isArray(node.material)?node.material:[node.material];
    mats.forEach(function(mat){if(mat&&mat.dispose)mat.dispose();});
   }
  });
 }
 function initRenderer(){
  if(state.rendererReady||state.disposed||!stage||!stage.isConnected)return;
  if(!window.THREE||!THREE.WebGLRenderer){
   setStatus('Three.js/WebGL ist in diesem Browser nicht verfügbar.','bad');
   setProgress('3D-Ansicht konnte nicht initialisiert werden.');
   return;
  }
  try{
   var w=Math.max(1,stage.clientWidth),h=Math.max(1,stage.clientHeight);
   state.scene=new THREE.Scene();
   state.scene.background=new THREE.Color(0x030b18);
   state.camera=new THREE.PerspectiveCamera(42,w/h,.001,10000);
   state.camera.up.set(0,1,0);
   state.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
   state.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.35));
   state.renderer.setSize(w,h,false);
   state.renderer.outputEncoding=THREE.sRGBEncoding;
   stage.insertBefore(state.renderer.domElement,progressEl);
   state.scene.add(new THREE.HemisphereLight(0xdff6ff,0x263148,1.7));
   var key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(3,5,7);state.scene.add(key);
   var fill=new THREE.DirectionalLight(0x55bbff,.85);fill.position.set(-4,1,-3);state.scene.add(fill);
   var rim=new THREE.DirectionalLight(0x8b6cff,.55);rim.position.set(0,2,-5);state.scene.add(rim);
   if(THREE.OrbitControls){
    state.controls=new THREE.OrbitControls(state.camera,state.renderer.domElement);
    state.controls.enableDamping=true;
    state.controls.dampingFactor=.065;
    state.controls.screenSpacePanning=true;
   }
   if(!THREE.GLTFLoader)throw new Error('GLTFLoader fehlt.');
   state.loader=new THREE.GLTFLoader();
   if(THREE.DRACOLoader){
    state.draco=new THREE.DRACOLoader();
    state.draco.setDecoderPath(DECODER_URL);
    state.draco.setWorkerLimit(2);
    state.loader.setDRACOLoader(state.draco);
   }
   var resize=function(){
    if(state.disposed||!state.renderer||!state.camera||!stage.isConnected)return;
    var rw=Math.max(1,stage.clientWidth),rh=Math.max(1,stage.clientHeight);
    state.camera.aspect=rw/rh;state.camera.updateProjectionMatrix();
    state.renderer.setSize(rw,rh,false);
   };
   if('ResizeObserver'in window){state.resizeObserver=new ResizeObserver(resize);state.resizeObserver.observe(stage);}
   else{state.resizeHandler=resize;window.addEventListener('resize',resize);}
   // Keep an inactive anatomy window from continuously rendering 179 GLB
   // parts while another HalDo viewer is in front. Rendering resumes on the
   // next animation frame as soon as this window becomes active again.
   var ownerWindow=root.closest('.win-pro');
   var animate=function(){
    if(state.disposed||!root.isConnected){cleanup();return;}
    state.frame=requestAnimationFrame(animate);
    if(ownerWindow&&!ownerWindow.classList.contains('active'))return;
    if(state.controls)state.controls.update();
    state.renderer.render(state.scene,state.camera);
   };
   state.rendererReady=true;
   animate();
   state.assembly=new THREE.Group();
   state.assembly.name='HalDo adult male bone reference · source-space preserved';
   state.scene.add(state.assembly);
   Object.keys(REGIONS).forEach(function(region){
    var group=new THREE.Group();
    group.name=region;
    state.regionGroups[region]=group;
    state.assembly.add(group);
   });
   state.localSkullGroup=new THREE.Group();
   state.localSkullGroup.name='Skull source frame · unregistered from body reference';
   state.localSkullGroup.visible=false;
   state.scene.add(state.localSkullGroup);
   state.localPelvisGroup=new THREE.Group();
   state.localPelvisGroup.name='Adult male pelvis source frame · four original GLBs · not registered';
   state.localPelvisGroup.visible=false;
   state.scene.add(state.localPelvisGroup);
   stage.dataset.hsaPelvisRegistrationStatus='not-registered';
   stage.dataset.hsaPelvisAnatomicalApproval='false';
   stage.dataset.hsaPelvisSourceVisible='false';
   state.renderer.domElement.addEventListener('click',function(event){
    if(!state.assembly)return;
    var rect=state.renderer.domElement.getBoundingClientRect();
    var pointer=new THREE.Vector2(
     ((event.clientX-rect.left)/rect.width)*2-1,
     -((event.clientY-rect.top)/rect.height)*2+1
    );
    var raycaster=new THREE.Raycaster();
    raycaster.setFromCamera(pointer,state.camera);
    var pickRoots;
    if(state.localPelvisActive){
     pickRoots=[state.localPelvisGroup];
    }else if(state.regionalAnnotationCaptureLandmarkId){
     var regionalItem=state.regionalLandmarks.find(function(item){return item.id===state.regionalAnnotationCaptureLandmarkId;});
     pickRoots=regionalItem?(state.meshesByPart.get(regionalItem.assetId)||[]):[];
    }else if(state.annotationMode){
     var annotationPart=state.annotationMode==='source'?'skull':'c1_atlas';
     pickRoots=state.meshesByPart.get(annotationPart)||[];
    }else{
     pickRoots=state.localFrameActive?[state.localSkullGroup]:state.assembly.children.filter(function(child){return child!==state.intersectionWitnessGroup&&child!==state.boundaryComponentGroup;});
    }
    var hits=raycaster.intersectObjects(pickRoots,true);
    if(hits.length){
     var mesh=hits[0].object;
     if(state.localPelvisActive){
      setProgress('Becken-Quellmesh ausgewählt: '+(mesh.userData&&mesh.userData.hsaPelvisSourceId||'unbekannte Quelle')+'. Dieser Treffer ist keine Landmarkenannotation.');
      return;
     }
     if(state.regionalAnnotationCaptureLandmarkId){captureRegionalLandmarkIntersection(mesh,hits[0]);return;}
     if(state.annotationMode){captureLandmarkIntersection(mesh,hits[0]);return;}
     if(mesh.userData&&mesh.userData.hsaPartId)setSelected(mesh.userData.hsaPartId);
    }
   });
  }catch(error){
   state.rendererReady=false;
   setStatus('3D-Viewer-Initialisierung fehlgeschlagen: '+(error.message||error),'bad');
   setProgress('Bitte Browser-WebGL und die HalDo Three.js-Komponenten prüfen.');
   console.error('[HalDo Skeleton] renderer init:',error);
  }
 }
 const PELVIS_SOURCE_PARTS=[
  {id:'left_coxal',path:'./models/adult_male/left_coxal.glb',fileSha:'6174d3c4ecab542eb42f4e592d0b3f787cc853c5',bytes:10264},
  {id:'right_coxal',path:'./models/adult_male/right_coxal.glb',fileSha:'09f98d17cda56e589b6bc0af65699cb15f7d1b4e',bytes:10248},
  {id:'sacrum',path:'./models/adult_male/sacrum.glb',fileSha:'9ecb33dffcfb2f22234db1350ac7a9ca5f4f932f',bytes:23036},
  {id:'coccyx',path:'./models/adult_male/coccyx.glb',fileSha:'33f39f67b3b465d124801123fbe77dd6490797c0',bytes:5104}
 ];
 function pelvisTransformSignature(){
  if(!state.localPelvisGroup)return '';
  var result=[];
  state.localPelvisGroup.traverse(function(node){
   result.push({name:node.name,position:node.position.toArray(),quaternion:node.quaternion.toArray(),scale:node.scale.toArray(),matrix:node.matrix.toArray()});
  });
  return JSON.stringify(result);
 }
 function verifyPelvisTransformsUnchanged(){
  if(!state.localPelvisLoaded)return true;
  if(pelvisTransformSignature()!==state.localPelvisTransformSignature)throw new Error('Ein Becken-Originaltransform hat sich seit dem Laden verändert. Die Quellraumvorschau wird gestoppt.');
  return true;
 }
 async function loadPelvisSourceGroup(){
  if(state.localPelvisLoaded){verifyPelvisTransformsUnchanged();return true;}
  if(state.localPelvisLoadPromise)return state.localPelvisLoadPromise;
  if(!state.catalog||!state.loader||!state.localPelvisGroup)throw new Error('Der 179-Teil-Viewer ist noch nicht bereit.');
  state.localPelvisLoadPromise=(async function(){
   try{
    var loaded=[];
    for(var i=0;i<PELVIS_SOURCE_PARTS.length;i++){
     var expected=PELVIS_SOURCE_PARTS[i];
     var entry=state.catalog.entries.find(function(item){return item.id===expected.id;});
     if(!entry||entry.path!==expected.path||entry.fileSha!==expected.fileSha||entry.bytes!==expected.bytes)throw new Error('Quellkatalog stimmt nicht mit der gepinnten Originaldatei überein: '+expected.id);
     var gltf=await loadOne(entry);
     if(state.disposed){disposeObject(gltf.scene);throw new Error('Viewer wurde während des Quellraum-Ladevorgangs geschlossen.');}
     var meshCount=0;
     gltf.scene.traverse(function(node){
      if(!node.isMesh)return;
      meshCount++;
      node.frustumCulled=false;
      node.userData.hsaPelvisSourceId=expected.id;
      node.userData.hsaPelvisSourcePath=expected.path;
     });
     if(meshCount===0){disposeObject(gltf.scene);throw new Error('Originaldatei enthält keine Mesh-Geometrie: '+expected.id);}
     state.localPelvisGroup.add(gltf.scene);
     loaded.push({id:expected.id,meshCount:meshCount});
    }
    state.localPelvisLoaded=true;
    state.localPelvisTransformSignature=pelvisTransformSignature();
    stage.dataset.hsaPelvisSourceLoaded='true';
    stage.dataset.hsaPelvisSourcePartCount=String(loaded.length);
    stage.dataset.hsaPelvisSourceIds=loaded.map(function(x){return x.id;}).join(',');
    stage.dataset.hsaPelvisSourceTransformSignature=state.localPelvisTransformSignature;
    stage.dataset.hsaPelvisMirroredLeftCoxal='true';
    stage.dataset.hsaPelvisMeshCount=String(loaded.reduce(function(sum,x){return sum+x.meshCount;},0));
    stage.dataset.hsaPelvisSourceFrame='separate-local-unregistered';
    return true;
   }catch(error){
    while(state.localPelvisGroup.children.length){
     var child=state.localPelvisGroup.children[0];
     state.localPelvisGroup.remove(child);disposeObject(child);
    }
    state.localPelvisLoaded=false;state.localPelvisTransformSignature=null;
    ['hsaPelvisSourceLoaded','hsaPelvisSourcePartCount','hsaPelvisSourceIds','hsaPelvisSourceTransformSignature','hsaPelvisMirroredLeftCoxal','hsaPelvisMeshCount','hsaPelvisSourceFrame'].forEach(function(key){delete stage.dataset[key];});
    throw error;
   }
  })();
  try{return await state.localPelvisLoadPromise;}
  finally{state.localPelvisLoadPromise=null;}
 }

 async function loadCatalogAndModels(){
  setProgress('Lade den lokalen Katalog und prüfe 179 GLB-Referenzen …');
  var response;
  try{
   response=await fetch(CATALOG_URL,{cache:'no-cache'});
   if(!response.ok)throw new Error('Katalog konnte nicht geladen werden ('+response.status+').');
   var catalog=await response.json();
   if(catalog.schemaVersion!==1||!Array.isArray(catalog.entries)||catalog.entries.length!==179)throw new Error('Der Knochenkatalog hat eine unerwartete Struktur oder Teilezahl.');
   var ids=new Set();
   catalog.entries.forEach(function(entry){
    if(!entry.id||!entry.path||!REGIONS[entry.region]||ids.has(entry.id))throw new Error('Ungültiger oder doppelter Katalogeintrag: '+(entry.id||'(ohne ID)'));
    ids.add(entry.id);
   });
   var localFrameEntries=catalog.entries.filter(function(entry){return entry.coordinateFrame==='local-unregistered';});
   if(localFrameEntries.length!==1||localFrameEntries[0].id!=='skull')throw new Error('Der lokale Schädel-Quellraum muss als genau ein unregistriertes skull.glb gekennzeichnet sein.');
   state.catalog=catalog;
   state.entries=catalog.entries;
  }catch(error){
   setStatus('Katalogfehler','bad');
   setProgress('Das Skelett kann nicht geladen werden: '+(error.message||error));
   console.error('[HalDo Skeleton] catalog:',error);
   return;
  }
  try{await loadAnnotationTemplate();}catch(error){setLandmarkStatus('Landmark-Vorlage nicht verfügbar: '+(error.message||String(error)),true);}
  try{await loadRegionalLandmarkPlan();}catch(error){setRegionalLandmarkStatus('Regionaler Landmarkenplan nicht verfügbar: '+(error.message||String(error)),true);}
  renderRegions();
  renderParts();
  setStatus('Katalog geprüft · '+state.entries.length+' GLB-Teile · Datenumfang: Teilbestand','');
  // The dedicated skeleton viewer uses the same pinned runtime and CDN
  // fallback as the single-model/Human-Atlas viewer. Do not initialize once
  // against a missing global and leave the 179-part window permanently blank.
  try{
   if(typeof H.Anatomy3D?.ensureThreeRuntime!=='function')throw new Error('Der gemeinsame HalDo Three.js-Lader ist nicht verfügbar.');
   setProgress('Prüfe Three.js r128, OrbitControls, GLTFLoader und DRACOLoader …');
   await H.Anatomy3D.ensureThreeRuntime();
  }catch(error){
   setStatus('Three.js nicht verfügbar','bad');
   setProgress('3D-Ansicht konnte nicht initialisiert werden: '+(error.message||String(error)));
   console.error('[HalDo Skeleton] shared Three.js runtime:',error);
   return;
  }
  if(state.disposed||!root.isConnected)return;
  initRenderer();
  if(!state.rendererReady)return;
  await loadAllModels();
  if(!state.disposed&&localPelvisInput)localPelvisInput.disabled=false;
 }
 async function loadAnnotationTemplate(){var response=await fetch(ANNOTATION_TEMPLATE_URL,{cache:'no-cache'});if(!response.ok)throw new Error('Vorlage konnte nicht geladen werden ('+response.status+').');var template=await response.json();if(template.schemaVersion!==1||!Array.isArray(template.landmarks)||template.landmarks.length!==3)throw new Error('Landmark-Vorlage hat eine unerwartete Struktur.');if(template.source.assetPath!=='models/adult_male/skull.glb'||template.target.assetPath!=='models/adult_male/c1_atlas.glb')throw new Error('Landmark-Vorlage verweist nicht auf die erwarteten Quell-GLBs.');if(template.source.units!=='m'||template.target.units!=='m'||!template.source.unitEvidence||template.source.unitEvidence!==template.target.unitEvidence||!template.source.unitEvidence.includes('Khronos glTF 2.0 Specification §3.4'))throw new Error('Meter-Einheitennachweis nach glTF 2.0 §3.4 fehlt oder ist inkonsistent.');state.annotationDoc=JSON.parse(JSON.stringify(template));state.annotationMode=null;renderAnnotationEditor();}
 function renderRegions(){
  var host=root.querySelector('[data-hsa-regions]');
  host.innerHTML=Object.keys(REGIONS).map(function(region){
   var count=state.entries.filter(function(entry){return entry.region===region&&entry.coordinateFrame!=='local-unregistered';}).length;
   return '<label class="hsa-region"><input type="checkbox" data-hsa-region="'+region+'" checked><span>'+REGIONS[region].icon+' '+REGIONS[region].label+' ('+count+')</span></label>';
  }).join('');
 }
 async function loadAllModels(){
  var total=state.entries.length;
  var cursor=0;
  var workers=Math.min(4,total);
  state.loaded=0;
  state.failed=[];
  setProgress('Lade 0/'+total+' Knochen-GLBs … Die Originalpositionen der Einzelknochen bleiben unverändert.');
  async function worker(){
   while(!state.disposed){
    var index=cursor++;
    if(index>=total)return;
    var entry=state.entries[index];
    try{
     var gltf=await loadOne(entry);
     if(state.disposed){disposeObject(gltf.scene);return;}
     var meshCount=0;
     gltf.scene.traverse(function(node){
      if(!node.isMesh)return;
      meshCount++;
      node.frustumCulled=false;
      node.userData.hsaPartId=entry.id;
      node.userData.hsaRegion=entry.region;
      node.userData.hsaCoordinateFrame=entry.coordinateFrame||'adult_male_body_reference';
      node.userData.hsaDisplayName=displayName(entry);
      var sourcePathSegments=[],sourcePathNode=node;
      while(sourcePathNode&&sourcePathNode!==gltf.scene){
       var sourcePathParent=sourcePathNode.parent;
       if(!sourcePathParent)break;
       sourcePathSegments.unshift(String(sourcePathParent.children.indexOf(sourcePathNode))+':'+String(sourcePathNode.name||sourcePathNode.type||'node'));
       sourcePathNode=sourcePathParent;
      }
      var parser=gltf.parser;
      var associations=parser&&parser.associations;
      var sourceNodeObject=node,sourceNodeAssociation=associations&&associations.get(sourceNodeObject);
      while(sourceNodeObject&&sourceNodeObject!==gltf.scene&&
       !(sourceNodeAssociation&&sourceNodeAssociation.type==='nodes'&&Number.isInteger(sourceNodeAssociation.index))){
       sourceNodeObject=sourceNodeObject.parent;
       sourceNodeAssociation=sourceNodeObject&&associations&&associations.get(sourceNodeObject);
      }
      var sourceNodeIndex=sourceNodeAssociation&&sourceNodeAssociation.type==='nodes'&&Number.isInteger(sourceNodeAssociation.index)
       ?sourceNodeAssociation.index:null;
      var sourceNodeDefinition=Number.isInteger(sourceNodeIndex)&&parser&&parser.json&&Array.isArray(parser.json.nodes)
       ?parser.json.nodes[sourceNodeIndex]:null;
      var sourceMeshIndex=sourceNodeDefinition&&Number.isInteger(sourceNodeDefinition.mesh)?sourceNodeDefinition.mesh:null;
      var sourcePrimitiveIndex=null;
      if(Number.isInteger(sourceMeshIndex)&&parser.json.meshes&&parser.json.meshes[sourceMeshIndex]&&Array.isArray(parser.json.meshes[sourceMeshIndex].primitives)){
       if(sourceNodeObject===node&&parser.json.meshes[sourceMeshIndex].primitives.length===1)sourcePrimitiveIndex=0;
       else if(sourceNodeObject&&Array.isArray(sourceNodeObject.children)){
        var primitiveChildIndex=sourceNodeObject.children.indexOf(node);
        if(primitiveChildIndex>=0&&primitiveChildIndex<parser.json.meshes[sourceMeshIndex].primitives.length)sourcePrimitiveIndex=primitiveChildIndex;
       }
      }
      node.userData.hsaSourceNodeIndex=Number.isInteger(sourceNodeIndex)?sourceNodeIndex:null;
      node.userData.hsaSourceMeshIndex=Number.isInteger(sourceMeshIndex)?sourceMeshIndex:null;
      node.userData.hsaSourcePrimitiveIndex=Number.isInteger(sourcePrimitiveIndex)?sourcePrimitiveIndex:null;
      node.userData.hsaSourceNodePath=sourcePathNode===gltf.scene?'scene/'+sourcePathSegments.join('/'):'';
      state.runtimeSourceAssociations.set(node,{
       nodeIndex:node.userData.hsaSourceNodeIndex,meshIndex:node.userData.hsaSourceMeshIndex,
       primitiveIndex:node.userData.hsaSourcePrimitiveIndex,nodePath:node.userData.hsaSourceNodePath
      });
      var mats=Array.isArray(node.material)?node.material:[node.material];
      mats.forEach(function(mat){if(mat){mat.side=THREE.DoubleSide;mat.needsUpdate=true;}});
      node.userData.hsaSourceMaterial=node.material;
      applyPaletteToMesh(node,state.colorPalette);
      state.meshes.push(node);
      root.dataset.hsaPaletteMeshCount=String(state.meshes.filter(function(mesh){return !!mesh.userData.hsaPaletteMaterial;}).length);
      var list=state.meshesByPart.get(entry.id)||[];
      list.push(node);state.meshesByPart.set(entry.id,list);
     });
     if(meshCount===0)throw new Error('Keine Mesh-Geometrie in '+entry.id);
     if(entry.coordinateFrame==='local-unregistered'){
      state.localSkullGroup.add(gltf.scene);
      if(localSkullInput)localSkullInput.disabled=false;
     }else{
      state.regionGroups[entry.region].add(gltf.scene);
     }
     state.loaded++;
    }catch(error){
     state.failed.push({id:entry.id,path:entry.path,message:error&&error.message?error.message:String(error)});
    }
    if(state.loaded%8===0||state.loaded+state.failed.length===total){
     setProgress('Geladen '+state.loaded+'/'+total+' · Fehler '+state.failed.length+' · '+(state.loaded+state.failed.length)+'/'+total+' geprüft');
    }
   }
  }
  await Promise.all(Array.from({length:workers},worker));
  if(state.disposed)return;
  var witnessReady=createIntersectionWitnessOverlay();
  if(!witnessReady){
   if(intersectionWitnessToggle){intersectionWitnessToggle.disabled=true;intersectionWitnessToggle.title='Schnittzeugen deaktiviert: Laufzeit-Meshbindung konnte nicht unabhängig bestätigt werden.';}
   root.dataset.hsaIntersectionWitnessCount='0';
   root.dataset.hsaIntersectionWitnessRuntimeBoundCount='0';
  }
  await createBoundaryComponentOverlay();
  applyVisibility();
  if(state.loaded>0){
   try{fitCamera();}catch(error){state.failed.push({id:'assembly',path:'',message:error.message||String(error)});}
  }
  if(state.failed.length===0&&state.loaded===total){
   var localCount=state.entries.filter(function(entry){return entry.coordinateFrame==='local-unregistered';}).length;
   var bodyFrameCount=total-localCount;
   setStatus('Knochenskelett sichtbar · '+state.loaded+'/'+total+' GLB-Teile geladen · Schädel separat','ok');
   setProgress('✅ '+state.loaded+'/'+total+' GLBs geladen: '+bodyFrameCount+' im gemeinsamen Körperrahmen; '+localCount+' separater Schädel-Quellraum, standardmäßig ausgeblendet. Originaltransforms bleiben unverändert.');
  }else{
   setStatus('Teilweise geladen · '+state.loaded+'/'+total+' · '+state.failed.length+' Fehler','bad');
   setProgress('⚠️ Teilansicht: '+state.loaded+'/'+total+' geladen. Fehler: '+state.failed.slice(0,8).map(function(x){return x.id;}).join(', '));
  }
  renderParts();
  renderRegionalLandmarkEditor();
  updateWitnessFocusControls();
 }
 function cleanup(){
  if(state.disposed)return;
  state.disposed=true;
  if(mountedInstances.get(root)===cleanup)mountedInstances.delete(root);
  state.rootHandlers.forEach(function(binding){root.removeEventListener(binding[0],binding[1]);});
  state.rootHandlers.length=0;
  if(state.frame)cancelAnimationFrame(state.frame);
  if(state.resizeObserver)state.resizeObserver.disconnect();
  if(state.resizeHandler)window.removeEventListener('resize',state.resizeHandler);
  if(state.mutationObserver)state.mutationObserver.disconnect();
  state.requests.forEach(function(request){try{request.abort&&request.abort();}catch(_){}});
  state.requests.clear();
  try{state.controls&&state.controls.dispose();}catch(_){}
  if(state.selectedId)restoreHighlight(state.selectedId);
  var activeMaterials=new Set(),detachedSourceMaterials=new Set();
  state.meshes.forEach(function(mesh){
   var current=Array.isArray(mesh.material)?mesh.material:[mesh.material];
   current.forEach(function(material){if(material)activeMaterials.add(material);});
  });
  state.meshes.forEach(function(mesh){
   var source=mesh.userData.hsaSourceMaterial;
   (Array.isArray(source)?source:[source]).forEach(function(material){if(material&&!activeMaterials.has(material))detachedSourceMaterials.add(material);});
  });
  if(state.assembly)disposeObject(state.assembly);
  if(state.localSkullGroup)disposeObject(state.localSkullGroup);
  if(state.localPelvisGroup)disposeObject(state.localPelvisGroup);
  detachedSourceMaterials.forEach(function(material){if(material&&typeof material.dispose==='function')material.dispose();});
  try{state.renderer&&state.renderer.dispose();state.renderer&&state.renderer.forceContextLoss();}catch(_){}
  if(state.draco&&state.draco.dispose)try{state.draco.dispose();}catch(_){}
  if(state.renderer&&state.renderer.domElement)state.renderer.domElement.remove();
  state.renderer=null;
 }
 addRootListener('click',function(event){
  var button=event.target.closest('button');
  if(!button)return;
  if(button.hasAttribute('data-hsa-swap-panels')){var swapLayout=root.querySelector('.hsa-layout');if(swapLayout){var swapped=swapLayout.classList.toggle('hsa-panels-swapped');button.setAttribute('aria-pressed',swapped?'true':'false');button.textContent=swapped?'Seiten zurücktauschen':'Seiten tauschen';}return;}
  if(button.hasAttribute('data-hsa-toggle-tools')){var toolsLayout=root.querySelector('.hsa-layout');if(toolsLayout){var hiddenTools=toolsLayout.classList.toggle('hsa-tools-collapsed');button.setAttribute('aria-pressed',hiddenTools?'true':'false');button.textContent=hiddenTools?'Werkzeuge öffnen':'Werkzeuge';}return;}
  if(button.hasAttribute('data-hsa-toggle-info')){var infoLayout=root.querySelector('.hsa-layout');if(infoLayout){var hiddenInfo=infoLayout.classList.toggle('hsa-info-collapsed');button.setAttribute('aria-pressed',hiddenInfo?'true':'false');button.textContent=hiddenInfo?'Information öffnen':'Information';}return;}
  if(button.hasAttribute('data-hsa-intersection-witnesses')){setIntersectionWitnessOverlayEnabled(!state.intersectionWitnessVisible);return;}
  if(button.hasAttribute('data-hsa-boundary-components')){setBoundaryComponentOverlayEnabled(!state.boundaryComponentVisible);return;}
  if(button.hasAttribute('data-hsa-boundary-focus')){toggleBoundaryCameraFocus();return;}
  if(button.hasAttribute('data-hsa-witness-focus')){focusIntersectionWitness(witnessFocusSelect&&witnessFocusSelect.value);return;}
  if(button.hasAttribute('data-hsa-witness-focus-clear')){clearIntersectionWitnessFocus(true);setProgress('Paarfokus beendet. Die vorherigen Region-Layer und die vollständige Körperrahmen-Ansicht sind wieder aktiv.');return;}
  if(button.hasAttribute('data-hsa-landmarks')){landmarkEditor.hidden=!landmarkEditor.hidden;if(!landmarkEditor.hidden)regionalLandmarkEditor.hidden=true;return;}
  if(button.hasAttribute('data-hsa-regional-landmarks')){regionalLandmarkEditor.hidden=!regionalLandmarkEditor.hidden;if(!regionalLandmarkEditor.hidden){landmarkEditor.hidden=true;renderRegionalLandmarkEditor();}else if(state.regionalAnnotationCaptureLandmarkId){cancelRegionalLandmarkCapture();}return;}
  if(button.hasAttribute('data-hsa-regional-capture')){startRegionalLandmarkCapture();return;}
  if(button.hasAttribute('data-hsa-regional-patch-capture')){startRegionalSurfacePatchCapture();return;}
  if(button.hasAttribute('data-hsa-regional-cancel')){cancelRegionalLandmarkCapture();return;}
  if(button.hasAttribute('data-hsa-regional-export')){exportRegionalLandmarkObservations();return;}
  if(button.hasAttribute('data-hsa-regional-import')){if(regionalImportInput)regionalImportInput.click();return;}
  if(button.hasAttribute('data-hsa-capture-source')){refreshAnnotationMetadata();setAnnotationCaptureMode('source');return;}
  if(button.hasAttribute('data-hsa-capture-target')){refreshAnnotationMetadata();setAnnotationCaptureMode('target');return;}
  if(button.hasAttribute('data-hsa-capture-cancel')){setAnnotationCaptureMode(null);state.isolatedId=null;applyVisibility();return;}
  if(button.hasAttribute('data-hsa-annotation-export')){exportAnnotationDocument();return;}
  if(button.hasAttribute('data-hsa-import-trigger')){if(annotationImportInput)annotationImportInput.click();return;}
  if(button.hasAttribute('data-hsa-part')){
   setSelected(button.getAttribute('data-hsa-part'));return;
  }
  if(button.hasAttribute('data-hsa-isolate')){isolateSelected();return;}
  if(button.hasAttribute('data-hsa-clear')){
   if(state.selectedId)restoreHighlight(state.selectedId);
   state.selectedId=null;state.isolatedId=null;
   selectedEl.textContent='Keine Struktur ausgewählt';
   selectedRegionEl.textContent='Wähle eine Struktur in der Liste oder direkt im 3D-Modell.';
   isolateButton.disabled=true;isolateButton.textContent='Nur Auswahl zeigen';
   renderParts();applyVisibility();return;
  }
  if(button.hasAttribute('data-hsa-show-all')){
   if(state.intersectionWitnessFocusId)clearIntersectionWitnessFocus(false);
   if(state.localPelvisActive)setLocalPelvisFrameActive(false);
   if(state.localFrameActive)setLocalFrameActive(false);
   state.isolatedId=null;
   root.querySelectorAll('[data-hsa-region]').forEach(function(input){input.checked=true;});
   isolateButton.textContent='Nur Auswahl zeigen';
   applyVisibility();
   try{fitCamera();}catch(error){setProgress(error.message||String(error));}
   setProgress('Alle Körperrahmen-Teile sind zur Anzeige freigeschaltet. Die separate Schädelquelle bleibt ausgeblendet.');return;
  }
  if(button.hasAttribute('data-hsa-reset')){try{fitCamera();}catch(error){setProgress(error.message||String(error));}return;}
  if(button.hasAttribute('data-hsa-fullscreen')){
   if(stage.requestFullscreen)stage.requestFullscreen().catch(function(error){notify('Vollbild nicht möglich: '+error.message,'warning');});
   else notify('Vollbild wird von diesem Browser nicht unterstützt.','warning');
   return;
  }
  if(button.hasAttribute('data-hsa-single')){
   if(typeof H.Anatomy3D.open==='function')H.Anatomy3D.open('anatomy',root);
   else setProgress('Der Human-Atlas-Arbeitsplatz ist derzeit nicht verfügbar.');
   return;
  }
 });
 addRootListener('input',function(event){
  var input=event.target;
  if(input&&input.matches('[data-hsa-target-id],[data-hsa-correspondence-reviewer],[data-hsa-annotator],[data-hsa-source-units],[data-hsa-source-unit-evidence],[data-hsa-target-units],[data-hsa-target-unit-evidence]')){refreshAnnotationMetadata();renderAnnotationSummary();}
 });
 addRootListener('change',function(event){
  var input=event.target;
  if(input&&input.matches('[data-hsa-import-file]')){importAnnotationFile(input.files&&input.files[0]);input.value='';return;}
  if(input&&input.matches('[data-hsa-regional-import-file]')){importRegionalLandmarkObservations(input.files&&input.files[0]);input.value='';return;}
  if(input&&input.matches('[data-hsa-landmark-pair]')){renderAnnotationEditor();return;}
  if(input&&input.matches('[data-hsa-regional-landmark]')){if(state.regionalImportInProgress){setRegionalLandmarkStatus('Kandidatenwechsel gesperrt: Der regionale JSON-Import wird noch geprüft.',true);return;}cancelRegionalLandmarkCapture();focusRegionalLandmark(selectedRegionalLandmark());renderRegionalLandmarkEditor();return;}
  if(input&&input.matches('[data-hsa-correspondence-confirmed]')){refreshAnnotationMetadata();renderAnnotationSummary();return;}
  if(input&&input.matches('[data-hsa-local-skull]')){
   setLocalFrameActive(input.checked);
   return;
  }
  if(input&&input.matches('[data-hsa-local-pelvis]')){
   if(!input.checked){setLocalPelvisFrameActive(false);return;}
   input.disabled=true;
   loadPelvisSourceGroup().then(function(){
    input.disabled=false;
    if(state.disposed)return;
    setLocalPelvisFrameActive(true);
   }).catch(function(error){
    input.checked=false;input.disabled=false;
    setStatus('Becken-Quellraum konnte nicht geladen werden.','bad');
    setProgress('Vier Originaldateien wurden nicht gemeinsam geladen: '+(error&&error.message||String(error)));
   });
   return;
  }
  if(input&&input.matches('[data-hsa-witness-focus-select]')){updateWitnessFocusControls();return;}
  if(input&&input.matches('[data-hsa-region]')){
   applyVisibility();
   var region=input.getAttribute('data-hsa-region');
   setProgress(regionLabel(region)+': '+(input.checked?'sichtbar':'ausgeblendet')+'.');
  }
 });
 searchEl.addEventListener('input',renderParts);
 state.mutationObserver=new MutationObserver(function(){
  if(!root.isConnected)cleanup();
 });
 mountedInstances.set(root,cleanup);
 state.mutationObserver.observe(document.body,{childList:true,subtree:true});
 loadCatalogAndModels();
}

H.AnatomySkeleton={
 version:'1.0.0',
 catalogUrl:CATALOG_URL,
 open:open,
 unmount:unmount,
 catalogSummary:function(){
  return {status:'partial',catalogUrl:CATALOG_URL,expectedParts:179,regions:Object.keys(REGIONS)};
 }
};
H.Anatomy3D.openSingleModel=H.Anatomy3D.open;
H.Anatomy3D.open3D=function(){return H.AnatomySkeleton.open();};
var previousCapabilityReport=H.getCapabilityReport;
H.getCapabilityReport=function(){
 var report=typeof previousCapabilityReport==='function'?previousCapabilityReport():{};
 report.anatomy=report.anatomy||{};
 report.anatomy.assembledSkeleton={
  status:'partial',
  expectedGlbParts:179,
  regionCount:Object.keys(REGIONS).length,
  runtime:'source-space grouped GLB parts; no per-bone recentering',
  missingSystems:['muscles','organs','skin','blood_vessels','nerves','connective_tissue']
 };
 return report;
};
console.info('[HalDo Anatomy] Source-space skeleton viewer registered; 179-part catalog is partial and is not a full-body tissue atlas.');
})();
