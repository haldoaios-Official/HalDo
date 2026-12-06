(function(){
'use strict';
var H=window.HalDo=window.HalDo||{};
if(!H.Win||!H.Anatomy3D||H.AnatomySkeleton)return;

var CATALOG_URL='./models/skeleton-catalog.json';
var SOURCE_URL='https://github.com/yamz8/human-body-simulator/blob/main/public/models/overview-skeleton.glb';
var LICENSE_URL='https://creativecommons.org/licenses/by-sa/4.0/legalcode';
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
function notify(message,type){
 try{H.Toast&&H.Toast.show&&H.Toast.show(message,3200,type||'info');}catch(_){console.info('[HalDo Anatomy]',message);}
}
function open(){
 if(!H.Win||typeof H.Win.open!=='function'){
  notify('HalDo Fensterverwaltung ist nicht verfügbar.','error');
  return false;
 }
 var rootId=uid();
 var markup='<div id="'+rootId+'" class="hsa-root"><div class="hsa-loading">HalDo Knochenskelett wird vorbereitet …</div></div>';
 H.Win.open('🦴 HalDo 3D Anatomie Pro Max Professionell · Knochenskelett',markup,{w:1240,h:840});
 window.setTimeout(function(){
  var root=document.getElementById(rootId);
  if(root&&root.isConnected)mount(root);
 },100);
 return true;
}
function mount(root){
 var state={
  disposed:false,renderer:null,scene:null,camera:null,controls:null,loader:null,draco:null,
  frame:0,resizeObserver:null,resizeHandler:null,mutationObserver:null,requests:new Set(),
  assembly:null,regionGroups:{},localSkullGroup:null,localFrameActive:false,regionVisibilityBeforeLocal:null,
  meshes:[],meshesByPart:new Map(),entries:[],catalog:null,
  selectedId:null,isolatedId:null,loaded:0,failed:[],rendererReady:false
 };
 var style='<style>'+
 '.hsa-root{height:100%;min-height:570px;display:flex;flex-direction:column;gap:9px;color:var(--text,#eaf7ff);font:12px/1.45 system-ui,sans-serif;box-sizing:border-box;overflow:hidden}'+
 '.hsa-root *{box-sizing:border-box}.hsa-hero{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:12px 14px;border:1px solid rgba(0,229,255,.25);border-radius:13px;background:linear-gradient(110deg,rgba(0,229,255,.1),rgba(180,120,255,.1))}.hsa-hero strong{font-size:15px}.hsa-muted{font-size:10px;opacity:.7}.hsa-status{padding:5px 8px;border:1px solid rgba(255,200,90,.32);background:rgba(255,190,70,.1);border-radius:9px;font-size:10px;white-space:normal}.hsa-status.ok{color:#8ef5bd;border-color:rgba(60,220,140,.35);background:rgba(50,200,130,.09)}.hsa-status.bad{color:#ffabb2;border-color:rgba(255,90,110,.4);background:rgba(255,60,90,.09)}'+
 '.hsa-toolbar{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.hsa-toolbar input{flex:1;min-width:170px}.hsa-root input[type=search],.hsa-root input[type=text]{min-height:36px;padding:8px 10px;background:rgba(0,10,25,.75);border:1px solid rgba(0,229,255,.25);border-radius:9px;color:inherit;font:inherit}.hsa-btn{min-height:35px;padding:7px 10px;border-radius:9px;border:1px solid rgba(0,229,255,.3);background:rgba(0,229,255,.08);color:inherit;cursor:pointer;font:inherit}.hsa-btn.primary{background:linear-gradient(120deg,rgba(0,180,220,.3),rgba(140,90,220,.27));border-color:rgba(0,229,255,.5)}.hsa-btn:disabled{opacity:.45;cursor:not-allowed}'+
 '.hsa-layout{display:grid;grid-template-columns:270px minmax(0,1fr);gap:10px;flex:1;min-height:0}.hsa-side{display:flex;flex-direction:column;gap:8px;min-height:0;overflow:hidden}.hsa-panel{border:1px solid rgba(0,229,255,.18);background:rgba(0,16,36,.42);border-radius:11px;padding:10px;min-height:0}.hsa-panel h3{margin:0 0 7px;font-size:11px}.hsa-regions{display:grid;grid-template-columns:1fr 1fr;gap:4px}.hsa-region{display:flex;align-items:center;gap:5px;font-size:10px;padding:4px;border-radius:7px;background:rgba(255,255,255,.035)}.hsa-region input{margin:0;accent-color:#00d9ff}.hsa-parts{overflow:auto;flex:1;min-height:100px}.hsa-part{display:flex;width:100%;flex-direction:column;gap:1px;text-align:left;padding:6px 7px;margin:2px 0;border-radius:7px;border:1px solid transparent;background:transparent;color:inherit;cursor:pointer}.hsa-part:hover,.hsa-part.active{background:rgba(0,210,255,.1);border-color:rgba(0,210,255,.3)}.hsa-part small{opacity:.63;font-size:9px}.hsa-stage{position:relative;min-width:0;min-height:0;border:1px solid rgba(0,229,255,.24);border-radius:12px;overflow:hidden;background:radial-gradient(ellipse at 50% 45%,rgba(0,75,120,.2),rgba(0,4,16,.96) 68%)}.hsa-stage-source-toggle{position:absolute;z-index:8;top:10px;right:10px;display:flex;align-items:center;gap:7px;max-width:calc(100% - 20px);padding:8px 10px;border:1px solid rgba(0,229,255,.35);border-radius:9px;background:rgba(0,8,18,.88);color:var(--text,#eaf7ff);font-size:10px;cursor:pointer;backdrop-filter:blur(8px);pointer-events:auto}.hsa-stage-source-toggle input{margin:0;accent-color:#00d9ff;flex:0 0 auto}.hsa-stage-source-toggle span{line-height:1.35}.hsa-stage canvas{display:block;width:100%;height:100%}.hsa-progress{position:absolute;left:10px;right:10px;bottom:10px;padding:7px 9px;border-radius:8px;background:rgba(0,0,0,.72);border:1px solid rgba(0,229,255,.2);font-size:10px;pointer-events:none}.hsa-selection{display:flex;gap:9px;justify-content:space-between;align-items:center;flex-wrap:wrap;border:1px solid rgba(0,229,255,.18);background:rgba(0,16,36,.42);border-radius:10px;padding:8px 10px}.hsa-selection b{font-size:11px}.hsa-local-source{margin-top:9px;padding-top:8px;border-top:1px solid rgba(255,255,255,.1)}.hsa-local-toggle{margin-top:5px}.hsa-credit{font-size:9px;opacity:.72}.hsa-credit a{color:#76eaff}.hsa-disclaimer{padding:8px 10px;border:1px solid rgba(255,190,70,.2);background:rgba(255,180,50,.05);border-radius:9px;font-size:9px;opacity:.85}'+
 '@media(max-width:850px){.hsa-layout{grid-template-columns:210px minmax(0,1fr)}.hsa-regions{grid-template-columns:1fr}}@media(max-width:650px){.hsa-root{min-height:680px}.hsa-layout{grid-template-columns:1fr;grid-template-rows:auto minmax(280px,1fr)}.hsa-side{max-height:210px}.hsa-parts{max-height:100px}.hsa-regions{grid-template-columns:repeat(3,1fr)}.hsa-stage{min-height:300px}.hsa-hero{flex-direction:column}}'+
 '</style>';
 root.innerHTML=style+
 '<div class="hsa-hero"><div><strong>🦴 HalDo 3D Anatomie Pro Max Professionell</strong><div class="hsa-muted">Zusammengesetzte 3D-Knochenreferenz · 178 GLB-Teile im Körperreferenzrahmen · 1 separate Schädelquelle</div><div class="hsa-credit">Quelle: <a href="'+SOURCE_URL+'" target="_blank" rel="noopener noreferrer">Open3Dmodel · overview-skeleton.glb</a> · <a href="'+ATTRIBUTION_URL+'" target="_blank" rel="noopener noreferrer">Attribution / AnatomyTool</a> · Lizenz: <a href="'+LICENSE_URL+'" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a></div></div><span class="hsa-status" data-hsa-status>Prüfe Modellkatalog …</span></div>'+
 '<div class="hsa-toolbar"><input type="search" data-hsa-search placeholder="Knochen suchen, z. B. Femur, Rippe, Atlas …" aria-label="Knochen suchen"><button type="button" class="hsa-btn" data-hsa-reset>Ansicht zurücksetzen</button><button type="button" class="hsa-btn" data-hsa-show-all>Alle Teile zeigen</button><button type="button" class="hsa-btn" data-hsa-fullscreen>Vollbild</button><button type="button" class="hsa-btn primary" data-hsa-single>Einzelmodell-Viewer</button></div>'+
 '<div class="hsa-layout"><aside class="hsa-side"><section class="hsa-panel"><h3>Körperrahmen-Regionen sichtbar</h3><div class="hsa-regions" data-hsa-regions></div><div class="hsa-local-source"><h3>Separater Quellraum</h3><div class="hsa-muted">Der Schädel-Schalter sitzt oben rechts im 3D-Feld. Der lokale Quellrahmen wird nicht mit dem Körper überlagert.</div></div></section><section class="hsa-panel hsa-parts"><h3>Einzelne Knochen / Mesh-Teile <span class="hsa-muted" data-hsa-count></span></h3><div data-hsa-parts><div class="hsa-muted">Katalog wird geladen …</div></div></section></aside>'+
 '<div class="hsa-stage" data-hsa-stage><label class="hsa-stage-source-toggle"><input type="checkbox" data-hsa-local-skull aria-label="Schädel im nicht registrierten lokalen Quellraum anzeigen" disabled><span>Schädel-GLB allein anzeigen · nicht registriert</span></label><div class="hsa-progress" data-hsa-progress role="status" aria-live="polite">Der 3D-Viewer wird vorbereitet …</div></div></div>'+
 '<div class="hsa-selection"><div><b data-hsa-selected>Kein Knochen ausgewählt</b><div class="hsa-muted" data-hsa-region-selected>Wähle einen Knochen in der Liste oder direkt im 3D-Modell.</div></div><div class="hsa-toolbar"><button type="button" class="hsa-btn" data-hsa-isolate disabled>Nur Auswahl zeigen</button><button type="button" class="hsa-btn" data-hsa-clear>Auswahl aufheben</button></div></div>'+
 '<div class="hsa-disclaimer"><b>Abdeckungsgrenze:</b> Dies ist ein zusammengesetztes Knochen-Referenzmodell eines erwachsenen männlichen Datensatzes. Es enthält keine vollständige Haut-, Muskel-, Organ-, Gefäß-, Nerven- oder Weichteilanatomie. Weibliche, kindliche, Säuglings- und Neugeborenenprofile sind damit nicht freigegeben. Anatomische Gelenkpassung und klinische Verwendung sind nicht zertifiziert.</div>';

 var statusEl=root.querySelector('[data-hsa-status]');
 var progressEl=root.querySelector('[data-hsa-progress]');
 var partsEl=root.querySelector('[data-hsa-parts]');
 var searchEl=root.querySelector('[data-hsa-search]');
 var selectedEl=root.querySelector('[data-hsa-selected]');
 var selectedRegionEl=root.querySelector('[data-hsa-region-selected]');
 var isolateButton=root.querySelector('[data-hsa-isolate]');
 var localSkullInput=root.querySelector('[data-hsa-local-skull]');
 var stage=root.querySelector('[data-hsa-stage]');

 function setStatus(message,type){
  if(!statusEl)return;
  statusEl.textContent=message;
  statusEl.className='hsa-status'+(type==='ok'?' ok':type==='bad'?' bad':'');
 }
 function setProgress(message){if(progressEl)progressEl.textContent=message;}
 function regionLabel(id){return REGIONS[id]&&REGIONS[id].label||id;}
 function fitCamera(){
  if(!state.assembly||!state.camera)return;
  var roots=[];
  if(state.localFrameActive&&state.localSkullGroup){
   roots=[state.localSkullGroup];
  }else{
   Object.keys(state.regionGroups).forEach(function(region){
    if(state.regionGroups[region].visible)roots.push(state.regionGroups[region]);
   });
  }
  if(!roots.length)throw new Error('Keine sichtbare Quellraum-Gruppe für den Kamera-Fit ausgewählt.');
  var bounds=new THREE.Box3();
  bounds.makeEmpty();
  roots.forEach(function(group){
   group.updateMatrixWorld(true);
   bounds.expandByObject(group);
  });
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
  state.baseCamera={position:state.camera.position.clone(),target:center.clone()};
 }
 function originalMaterial(mesh){
  if(mesh.userData.hsaOriginalMaterial)return;
  mesh.userData.hsaOriginalMaterial=mesh.material;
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
  Object.keys(state.regionGroups).forEach(function(region){
   var control=root.querySelector('[data-hsa-region="'+region+'"]');
   state.regionGroups[region].visible=!state.localFrameActive&&(control?control.checked:true);
  });
  if(state.localSkullGroup)state.localSkullGroup.visible=state.localFrameActive;
  state.meshes.forEach(function(mesh){
   var isLocal=mesh.userData.hsaCoordinateFrame==='local-unregistered';
   var region=mesh.userData.hsaRegion;
   var regionVisible=state.regionGroups[region]?state.regionGroups[region].visible:true;
   if(isLocal){
    mesh.visible=state.localFrameActive&&(!state.isolatedId||mesh.userData.hsaPartId===state.isolatedId);
   }else{
    mesh.visible=!state.localFrameActive&&regionVisible&&(!state.isolatedId||mesh.userData.hsaPartId===state.isolatedId);
   }
  });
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
     selectedEl.textContent='Kein Knochen ausgewählt';
     selectedRegionEl.textContent='Wähle einen Knochen in der Liste oder direkt im 3D-Modell.';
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
 function setSelected(id){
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
   selectedEl.textContent='Kein Knochen ausgewählt';
   selectedRegionEl.textContent='Wähle einen Knochen in der Liste oder direkt im 3D-Modell.';
   isolateButton.disabled=true;
  }
  renderParts();
  applyVisibility();
 }
 function isolateSelected(){
  if(!state.selectedId)return;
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
   var animate=function(){
    if(state.disposed||!root.isConnected){cleanup();return;}
    state.frame=requestAnimationFrame(animate);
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
   state.renderer.domElement.addEventListener('click',function(event){
    if(!state.assembly)return;
    var rect=state.renderer.domElement.getBoundingClientRect();
    var pointer=new THREE.Vector2(
     ((event.clientX-rect.left)/rect.width)*2-1,
     -((event.clientY-rect.top)/rect.height)*2+1
    );
    var raycaster=new THREE.Raycaster();
    raycaster.setFromCamera(pointer,state.camera);
    var pickRoots=state.localFrameActive?[state.localSkullGroup]:state.assembly.children;
    var hits=raycaster.intersectObjects(pickRoots,true);
    if(hits.length){
     var mesh=hits[0].object;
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
  renderRegions();
  renderParts();
  setStatus('Katalog geprüft · '+state.entries.length+' GLB-Teile · Datenumfang: Teilbestand','');
  initRenderer();
  if(!state.rendererReady)return;
  await loadAllModels();
 }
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
      var mats=Array.isArray(node.material)?node.material:[node.material];
      mats.forEach(function(mat){if(mat){mat.side=THREE.DoubleSide;mat.needsUpdate=true;}});
      state.meshes.push(node);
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
 }
 function cleanup(){
  if(state.disposed)return;
  state.disposed=true;
  if(state.frame)cancelAnimationFrame(state.frame);
  if(state.resizeObserver)state.resizeObserver.disconnect();
  if(state.resizeHandler)window.removeEventListener('resize',state.resizeHandler);
  if(state.mutationObserver)state.mutationObserver.disconnect();
  state.requests.forEach(function(request){try{request.abort&&request.abort();}catch(_){}});
  state.requests.clear();
  try{state.controls&&state.controls.dispose();}catch(_){}
  if(state.selectedId)restoreHighlight(state.selectedId);
  if(state.assembly)disposeObject(state.assembly);
  try{state.renderer&&state.renderer.dispose();state.renderer&&state.renderer.forceContextLoss();}catch(_){}
  if(state.draco&&state.draco.dispose)try{state.draco.dispose();}catch(_){}
  if(state.renderer&&state.renderer.domElement)state.renderer.domElement.remove();
  state.renderer=null;
 }
 root.addEventListener('click',function(event){
  var button=event.target.closest('button');
  if(!button)return;
  if(button.hasAttribute('data-hsa-part')){
   setSelected(button.getAttribute('data-hsa-part'));return;
  }
  if(button.hasAttribute('data-hsa-isolate')){isolateSelected();return;}
  if(button.hasAttribute('data-hsa-clear')){
   if(state.selectedId)restoreHighlight(state.selectedId);
   state.selectedId=null;state.isolatedId=null;
   selectedEl.textContent='Kein Knochen ausgewählt';
   selectedRegionEl.textContent='Wähle einen Knochen in der Liste oder direkt im 3D-Modell.';
   isolateButton.disabled=true;isolateButton.textContent='Nur Auswahl zeigen';
   renderParts();applyVisibility();return;
  }
  if(button.hasAttribute('data-hsa-show-all')){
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
   H.Anatomy3D.open('anatomy');return;
  }
 });
 root.addEventListener('change',function(event){
  var input=event.target;
  if(input&&input.matches('[data-hsa-local-skull]')){
   setLocalFrameActive(input.checked);
   return;
  }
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
 state.mutationObserver.observe(document.body,{childList:true,subtree:true});
 loadCatalogAndModels();
}

H.AnatomySkeleton={
 version:'1.0.0',
 catalogUrl:CATALOG_URL,
 open:open,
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
