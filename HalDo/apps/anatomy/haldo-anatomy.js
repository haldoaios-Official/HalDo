(function(){
  'use strict';
  const H=window.HalDo;
  if(!H || H.__stabilization151) return;
  H.__stabilization151=true;

  // Resolve every anatomy asset from the real script URL, not document.baseURI.
  // The host may add a GitHub Pages /HalDo/ <base> after the shell has loaded;
  // using document.baseURI would then produce inconsistent /HalDo/HalDo paths.
  const anatomyRuntimeScript=document.getElementById('haldo-v151-stabilization-runtime')||document.currentScript;
  const anatomyRuntimeScriptPath=anatomyRuntimeScript?.getAttribute?.('src');
  const anatomyRuntimeScriptUrl=anatomyRuntimeScriptPath
    ?new URL(anatomyRuntimeScriptPath,window.location.href)
    :(anatomyRuntimeScript?.src?new URL(anatomyRuntimeScript.src):null);
  const anatomyRuntimeDirectory=anatomyRuntimeScriptUrl?new URL('.',anatomyRuntimeScriptUrl):null;
  const anatomyAssetUrl=path=>{
    if(!anatomyRuntimeDirectory)throw new Error('Die URL des HalDo-Anatomie-Runtimes ist nicht verfügbar.');
    return new URL(path,anatomyRuntimeDirectory).href;
  };
  const anatomyRepositoryAssetUrl=path=>{
    if(!anatomyRuntimeDirectory)throw new Error('Die URL des HalDo-Anatomie-Runtimes ist nicht verfügbar.');
    return new URL('../../'+path,anatomyRuntimeDirectory).href;
  };
  // Root-repository assets (e.g. models/adult_male/*.glb) live one level
  // above the nested HalDo/ project directory used by the Anatomy runtime.
  const anatomyRootAssetUrl=path=>{
    if(!anatomyRuntimeDirectory)throw new Error('Die URL des HalDo-Anatomie-Runtimes ist nicht verfügbar.');
    return new URL('../../../'+path,anatomyRuntimeDirectory).href;
  };

  const esc151=value=>String(value==null?'':value)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const makeId151=()=> 'hd151-'+Math.random().toString(36).slice(2,10);

  // Both anatomy viewers share this pinned Three.js r128 loader. A failed
  // first CDN must not permanently disable 3D in a fresh browser context.
  const threeRuntimeSources151={
    core:[
      'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
      'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js',
      'https://unpkg.com/three@0.128.0/build/three.min.js'
    ],
    controls:[
      'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js',
      'https://unpkg.com/three@0.128.0/examples/js/controls/OrbitControls.js'
    ],
    gltf:[
      'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js',
      'https://unpkg.com/three@0.128.0/examples/js/loaders/GLTFLoader.js'
    ],
    draco:[
      'https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/DRACOLoader.js',
      'https://unpkg.com/three@0.128.0/examples/js/loaders/DRACOLoader.js'
    ]
  };
  let threeRuntimePromise151=null;
  async function loadThreeScript151(urls,ready,label){
    const failures=[];
    for(const url of urls){
      try{
        await new Promise((resolve,reject)=>{
          const script=document.createElement('script');
          let settled=false;
          const finish=(error)=>{
            if(settled)return;
            settled=true;
            clearTimeout(timer);
            if(error){script.remove();reject(error);}
            else resolve();
          };
          const timer=setTimeout(()=>finish(new Error(label+' Zeitüberschreitung: '+url)),18000);
          script.async=false;
          script.crossOrigin='anonymous';
          script.dataset.haldoThreeRuntime='true';
          script.src=url;
          script.onload=()=>finish(ready()?null:new Error(label+' geladen, aber API fehlt: '+url));
          script.onerror=()=>finish(new Error(label+' nicht erreichbar: '+url));
          document.head.appendChild(script);
        });
        if(ready())return;
        throw new Error(label+' wurde ohne erwartete API geladen: '+url);
      }catch(error){
        failures.push(error?.message||String(error));
      }
    }
    throw new Error(label+' konnte über keine geprüfte CDN-Quelle geladen werden. '+failures.join(' | '));
  }
  function ensureThreeRuntime151(){
    const ready=()=>!!(window.THREE&&String(window.THREE.REVISION)==='128'&&
      window.THREE.WebGLRenderer&&window.THREE.OrbitControls&&
      window.THREE.GLTFLoader&&window.THREE.DRACOLoader);
    if(ready())return Promise.resolve(window.THREE);
    if(!threeRuntimePromise151){
      threeRuntimePromise151=(async()=>{
        if(!window.THREE||String(window.THREE.REVISION)!=='128'){
          await loadThreeScript151(threeRuntimeSources151.core,
            ()=>!!(window.THREE&&String(window.THREE.REVISION)==='128'&&window.THREE.WebGLRenderer),
            'Three.js r128');
        }
        await loadThreeScript151(threeRuntimeSources151.controls,
          ()=>!!window.THREE?.OrbitControls,'OrbitControls r128');
        await loadThreeScript151(threeRuntimeSources151.gltf,
          ()=>!!window.THREE?.GLTFLoader,'GLTFLoader r128');
        await loadThreeScript151(threeRuntimeSources151.draco,
          ()=>!!window.THREE?.DRACOLoader,'DRACOLoader r128');
        if(!ready())throw new Error('Three.js r128 ist unvollständig; WebGLRenderer, OrbitControls, GLTFLoader und DRACOLoader sind erforderlich.');
        // The shell can boot without Three.js when its first CDN is offline.
        // Once Anatomy has recovered the complete runtime, restore the Cosmos
        // background without letting a background-only failure block Anatomy.
        try{
          if(typeof H.Cosmos?.init==='function'&&H.Cosmos.isInitialized?.()!==true){
            H.Cosmos.init();
          }
        }catch(error){
          console.warn('[HalDo] 3D-Kosmos bleibt ohne Hintergrund; Anatomie-Runtime ist verfügbar.',error);
        }
        return window.THREE;
      })().catch(error=>{
        threeRuntimePromise151=null;
        throw error;
      });
    }
    return threeRuntimePromise151;
  }

  const toast151=(message,type='info',duration=3500)=>{
    try{H.Toast?.show?.(message,duration,type);}catch(_){console.info('[HalDo v151]',message);}
  };

  /* 3D ANATOMY – one renderer per open viewer, automatic first model,
     visible progress/errors, cleanup when the OS window closes. */
  H.Anatomy3D=(function(){
    const femaleBodyRigPath='female-base-mesh-base_female.glb';
    const modelPaths=[
      'models/adult_male/c1_atlas.glb',
      'models/adult_male/c2.glb',
      'models/adult_male/c3.glb',
      'models/adult_male/adult_female/c1_atlas.glb',
      'models/adult_male/adult_female/c2.glb',
      'models/adult_male/adult_female/c3.glb',
      'models/adult_male/adult_female/c4.glb',
      'models/adult_male/adult_female/c5.glb',
      'models/adult_male/adult_female/c6.glb',
      'models/adult_male/adult_female/c7.glb',
      'models/adult_male/adult_female/coccyx.glb',
      femaleBodyRigPath
    ];
    const modelOptionLabel151=(modelPath)=>{
      const fileName=modelPath.split('/').pop()||modelPath;
      if(modelPath===femaleBodyRigPath){
        return 'Weiblicher Körper · Haut & Rig (separate Referenz; nicht mit den Einzelknochen registriert)';
      }
      if(modelPath.startsWith('models/adult_male/adult_female/')){
        return fileName+' · weiblich benanntes Einzelknochen-GLB · visuell aus adult_male adaptiert · nicht unabhängig validiert';
      }
      if(modelPath.startsWith('models/adult_male/')){
        return fileName+' · männliches Referenz-Knochen-GLB';
      }
      return fileName+' · separates GLB-Modell';
    };
const sourceSpaceRegions={
      adult_male_pelvis:{
        id:'adult_male_pelvis',
        label:'Becken · Quellraumprüfung',
        profileId:'adult_male',
        registrationStatus:'not-registered',
        parts:[
          {id:'left_coxal',label:'Linkes Hüftbein',path:'models/adult_male/left_coxal.glb',gitBlobSha:'6174d3c4ecab542eb42f4e592d0b3f787cc853c5',provenance:{status:'mirrored-from-right',mirroredFrom:'right_coxal',assetExtraMirroredFromRight:true,sourceChildNodeName:'Hip bone.r',sourceNodeScale:[-1,1,1],independentLeftSpecimen:false}},
          {id:'right_coxal',label:'Rechtes Hüftbein',path:'models/adult_male/right_coxal.glb',gitBlobSha:'09f98d17cda56e589b6bc0af65699cb15f7d1b4e'},
          {id:'sacrum',label:'Kreuzbein',path:'models/adult_male/sacrum.glb',gitBlobSha:'9ecb33dffcfb2f22234db1350ac7a9ca5f4f932f'},
          {id:'coccyx',label:'Steißbein',path:'models/adult_male/coccyx.glb',gitBlobSha:'33f39f67b3b465d124801123fbe77dd6490797c0'}
        ]
      }
    };
    // One-point-at-a-time work queue. Only the left ASIS is currently capture-enabled.
    // The source asset is a mirror-derived left geometry, not an independently observed left specimen.
    const landmarkProtocolId='haldo-pelvis-point-protocol-2026-12-05-v1';
    const landmarkCandidates=[
      {id:'left_asis',label:'Linke ASIS · Left Iliospinale, Summum (201–203)',sourcePartId:'left_coxal',candidateType:'point',captureEnabled:true,definitionId:'FAA-AM-82-09-LEFT-ILIOSPINALE-SUMMUM',operationalDefinition:'FAA AM-82-09 (1982), Appendix A: Punkt am vorderen Rand des Darmbeinkamms, der bei standardisierter osteometrischer Positionierung die vertikale Messplatte berührt; bei breiter Kontaktzone deren Mittelpunkt. Der manuelle Mesh-Klick bleibt eine vorläufige visuelle Annotation und beweist den Plattenkontakt nicht.'},
      {id:'right_asis',label:'Rechte ASIS · nächster Arbeitsschritt',sourcePartId:'right_coxal',candidateType:'point',captureEnabled:false,definitionId:'FAA-AM-82-09-RIGHT-ILIOSPINALE-SUMMUM',operationalDefinition:'Zurückgestellt: erst nach dokumentierter Prüfung der linken ASIS. Die menschliche Referenz definiert den entsprechenden rechten Iliospinale-Summum am vorderen Rand des Darmbeinkamms.'},
      {id:'left_psis',label:'Linke PSIS · späterer Arbeitsschritt',sourcePartId:'left_coxal',candidateType:'point',captureEnabled:false,definitionId:'FAA-AM-82-09-ILIOCRISTALE-POSTERIOR',operationalDefinition:'Zurückgestellt: erst nach Abschluss der ASIS-Prüfung. Die menschliche Referenz definiert die posteriore Iliocristale am hinteren Rand des Darmbeinkamms; bei breiter Kontaktzone wird deren Mittelpunkt verwendet.'},
      {id:'right_psis',label:'Rechte PSIS · späterer Arbeitsschritt',sourcePartId:'right_coxal',candidateType:'point',captureEnabled:false,definitionId:'FAA-AM-82-09-ILIOCRISTALE-POSTERIOR',operationalDefinition:'Zurückgestellt: erst nach Abschluss der ASIS-Prüfung. Die menschliche Referenz definiert die posteriore Iliocristale am hinteren Rand des Darmbeinkamms; bei breiter Kontaktzone wird deren Mittelpunkt verwendet.'},
      {id:'left_pubis_symphyseal',label:'Linke Symphysenregion · gesperrt',sourcePartId:'left_coxal',candidateType:'surface-region',captureEnabled:false,definitionId:null,operationalDefinition:'Gesperrt: die Symphysenfläche ist eine Region. Ein reproduzierbarer Einzelpunkt ist noch nicht Teil des aktuellen Arbeitsschritts.'},
      {id:'right_pubis_symphyseal',label:'Rechte Symphysenregion · gesperrt',sourcePartId:'right_coxal',candidateType:'surface-region',captureEnabled:false,definitionId:null,operationalDefinition:'Gesperrt: die Symphysenfläche ist eine Region. Ein reproduzierbarer Einzelpunkt ist noch nicht Teil des aktuellen Arbeitsschritts.'},
      {id:'left_iliac_auricular',label:'Linke aurikuläre Fläche des Darmbeins · gesperrt',sourcePartId:'left_coxal',candidateType:'surface-region',captureEnabled:false,definitionId:null,operationalDefinition:'Gesperrt: eine ausgedehnte Gelenkfläche ist kein einzelner Punkt. Ein eigenes Messverfahren fehlt.'},
      {id:'right_iliac_auricular',label:'Rechte aurikuläre Fläche des Darmbeins · gesperrt',sourcePartId:'right_coxal',candidateType:'surface-region',captureEnabled:false,definitionId:null,operationalDefinition:'Gesperrt: eine ausgedehnte Gelenkfläche ist kein einzelner Punkt. Ein eigenes Messverfahren fehlt.'},
      {id:'left_sacral_auricular',label:'Linke aurikuläre Fläche des Kreuzbeins · gesperrt',sourcePartId:'sacrum',candidateType:'surface-region',captureEnabled:false,definitionId:null,operationalDefinition:'Gesperrt: die sakrale Gegenfläche benötigt eine eigenständige Punktdefinition und Gegenflächen-Zuordnung.'},
      {id:'right_sacral_auricular',label:'Rechte aurikuläre Fläche des Kreuzbeins · gesperrt',sourcePartId:'sacrum',candidateType:'surface-region',captureEnabled:false,definitionId:null,operationalDefinition:'Gesperrt: die sakrale Gegenfläche benötigt eine eigenständige Punktdefinition und Gegenflächen-Zuordnung.'}
    ];
            // Every card retains its broad source-system route. Selected organs also
    // have separately verified parent-concept mappings below.
    const organInfo=[
      ['🧠','Gehirn','Zentrales Nervensystem und Steuerung','female','brain','Weibliche Referenz · brain'],
      ['🫀','Herz','Kreislauf und Pumpfunktion','male','cardiac','Männliche Referenz · cardiac'],
      ['🫁','Lunge','Atmung und Gasaustausch','male','respiratory','Männliche Referenz · respiratory'],
      ['🧬','Leber','Stoffwechsel und Entgiftung','male','digestive','Männliche Referenz · digestive'],
      ['💧','Niere','Filtration und Flüssigkeitshaushalt','female','urinary','Weibliche Referenz · urinary'],
      ['🥼','Magen und Darm','Verdauung und Nährstoffaufnahme','male','digestive','Männliche Referenz · digestive'],
      ['🦴','Skelett','Knochen, Gelenke und Stabilität','male','skeletal','Männliche Referenz · skeletal'],
      ['💪','Muskulatur','Bewegung und Kraft','male','muscular','Männliche Referenz · muscular']
    ];
    // These concept IDs are verified against the pinned source manifests.
    // A concept may span several source systems; the adapter preserves and loads all of them.
    const organConcepts={
      'Gehirn':{edition:'female',ids:['HRA:brain']},
      'Herz':{edition:'male',ids:['FMA7088']},
      'Lunge':{edition:'male',ids:['FMA7309','FMA7310']},
      'Leber':{edition:'male',ids:['FMA7197']},
      'Niere':{edition:'female',ids:['HRA:kidney']},
      'Magen und Darm':{edition:'male',ids:['FMA7148','FMA7200','FMA7201']}
    };

    function open(initialTab='overview',existingRoot=null){
      const startTab=initialTab==='anatomy'?'anatomy':'overview';
      if(existingRoot&&existingRoot.nodeType===1&&existingRoot.isConnected){
        if(H.AnatomySkeleton&&typeof H.AnatomySkeleton.unmount==='function')H.AnatomySkeleton.unmount(existingRoot);
        mount(existingRoot,startTab);
        return true;
      }
      const id=makeId151();
      const title=startTab==='anatomy'?'🎨 Farbige Anatomie Pro Max Professionell':'🩺 HalDo Arztbuch Pro Max Professionell';
      // Open the anatomy workspace near the usable screen bounds instead
      // of the old fixed 790×760 window. The canvas needs room for its two
      // side rails plus the complete body; CSS then caps the window to the
      // browser viewport and remains responsive when the viewport is resized.
      const viewportWidth=Math.max(360,window.innerWidth||1366);
      const viewportHeight=Math.max(420,window.innerHeight||768);
      const windowWidth=Math.min(1760,Math.max(360,viewportWidth-28));
      const windowHeight=Math.min(1320,Math.max(420,viewportHeight-92));
      H.Win.open(title,`<div class="hdx-root" id="${id}"></div>`,{w:windowWidth,h:windowHeight});
      requestAnimationFrame(()=>{
        const appRoot=document.getElementById(id);
        if(!appRoot)return;
        appRoot.dataset.haldoAnatomyMode=startTab==='anatomy'?'human-atlas':'arztbuch';
        const appWindow=appRoot.closest('.win-pro');
        // Apply the shared per-app display settings. Anatomy defaults to the
        // full usable workspace, while a saved explicit choice (roomy or
        // balanced) remains respected for users who chose a smaller window.
        if(appWindow&&H.Experience&&typeof H.Experience.bindWindow==='function'){
          H.Experience.bindWindow(appWindow,'anatomy');
          const appSettings=typeof H.Experience.getAppSettings==='function'
            ?H.Experience.getAppSettings('anatomy'):null;
          if(appSettings&&appSettings.windowFill==='global'&&typeof H.Experience.setAppSettings==='function'){
            H.Experience.setAppSettings('anatomy',{windowFill:'focus'});
          }
        }
        // Keep the new Anatomy/Arztbuch window above the other open app windows.
        // A fixed z-index (9999) can move a freshly focused viewer behind a
        // previously focused skeleton window with a higher inline z-index.
        if(appWindow&&H.Win&&typeof H.Win.focus==='function'){
          H.Win.focus(appWindow);
        }
        mount(id,startTab);
      });
      return true;
    }

    function open3D(){open('anatomy');}

    function mount(id,initialTab='overview'){
      const root=typeof id==='string'?document.getElementById(id):id;
      if(!root)return;
      if(typeof root.__haldoAnatomyTeardown==='function')root.__haldoAnatomyTeardown();
      root.classList.remove('hsa-root');
      root.classList.add('hdx-anatomy-host');
      const rootEventHandlers=[];
      const addRootListener=(type,handler)=>{root.addEventListener(type,handler);rootEventHandlers.push([type,handler]);};
      let tab=initialTab==='anatomy'?'anatomy':'overview',viewer=null,pendingAtlasSelection=null,pendingAtlasConceptFocus=null,atlasCoverageRequest=null;
      const appTitle=tab==='anatomy'?'Farbige Anatomie Pro Max Professionell':'HalDo Arztbuch Pro Max Professionell';
      const appSubtitle=tab==='anatomy'?'Interaktive 3D-Anatomie · medizinisches Lernwerkzeug':'Medizinisches Lern- und Informationswerkzeug · keine Diagnose';
      root.innerHTML=`<div class="hdx-root">
        <div class="hdx-banner hdx-spread"><div><strong>${appTitle}</strong><div class="hdx-muted">${appSubtitle}</div></div><span class="hdx-status" title="Lernzugriff für Neugeborene, Babys, Kleinkinder und Kinder ist geöffnet; altersgerechte 3D-Referenzmodelle sind noch nicht freigegeben.">Quellviewer · Einzelmodelle &amp; Human-Atlas</span></div>
        <div class="hdx-tabs">
          <button class="hdx-tab active" data-arzt-tab="overview">Übersicht</button>
          <button class="hdx-tab" data-arzt-tab="anatomy">Farbige Anatomie</button>
          <button class="hdx-tab" data-arzt-tab="systems">Organsysteme</button>
          <button class="hdx-tab" data-arzt-tab="emergency">Notfall</button>
        </div><div data-arzt-panel></div></div>`;
      const panel=root.querySelector('[data-arzt-panel]');

      function cleanupViewer(){
        if(atlasCoverageRequest){try{atlasCoverageRequest.abort();}catch(_){}atlasCoverageRequest=null;}
        if(!viewer)return;
        // Switching tabs or closing the viewer must invalidate any in-flight
        // profile builder before its request controller is aborted. This keeps
        // an asynchronous build from continuing against a disposed scene.
        if(viewer.atlasProfileBuild?.active){
          viewer.atlasProfileBuild.cancelled=true;
          viewer.atlasProfileBuildToken=(viewer.atlasProfileBuildToken||0)+1;
        }
        viewer.atlasLoadToken=(viewer.atlasLoadToken||0)+1;
        viewer.loadToken=(viewer.loadToken||0)+1;
        (viewer.regionRequests||[]).forEach(request=>{try{request?.abort?.();}catch(_){}});
        viewer.regionRequests=[];
        clearLandmarkMarkers(viewer);
        if(viewer.landmarkClickHandler&&viewer.renderer?.domElement){
          viewer.renderer.domElement.removeEventListener('click',viewer.landmarkClickHandler);
        }
        viewer.disposed=true;
        if(viewer.frame)cancelAnimationFrame(viewer.frame);
        if(viewer.resizeObserver)viewer.resizeObserver.disconnect();
        if(viewer.resizeHandler)window.removeEventListener('resize',viewer.resizeHandler);
        if(viewer.request && viewer.request.abort){try{viewer.request.abort();}catch(_){}}
        try{viewer.controls?.dispose();}catch(_){}
        if(viewer.currentObject)disposeObjectTree(viewer.currentObject);
        try{viewer.renderer?.dispose();viewer.renderer?.forceContextLoss?.();}catch(_){}
        viewer.renderer?.domElement?.remove();
        viewer=null;
      }

      function renderTab(){
        cleanupViewer();
        root.dataset.haldoAnatomyMode=tab==='anatomy'?'human-atlas':'arztbuch';
        root.querySelectorAll('[data-arzt-tab]').forEach(b=>b.classList.toggle('active',b.dataset.arztTab===tab));
        if(tab==='overview'){
          panel.innerHTML=`<div class="hdx-grid">${[
            ['🎨','Farbige Anatomie','Persönliches 2D-Porträt und interaktive 3D-Referenzen mit getrennten Körper- und Human-Atlas-Quelllayern'],
            ['🧬','Organsysteme','Lernübersicht zu wichtigen Körperstrukturen'],
            ['🧪','Laborwerte','Einordnung mit Referenzbereich und Quellen erforderlich'],
            ['🚨','Notfall','Erste-Hilfe-Informationen und Notrufhinweise']
          ].map(x=>`<div class="hdx-card"><h3>${x[0]} ${x[1]}</h3><p class="hdx-muted">${x[2]}</p></div>`).join('')}</div>
          <div class="hdx-banner"><strong>3D-Referenzen</strong><br><span class="hdx-muted">Die 179 lokalen Knochen-GLBs und die quellengetrennten Human-Atlas-Systeme werden nur bei Bedarf geladen. Unterschiedliche Quellrahmen bleiben getrennt; eine vollständige Ganzkörperintegration ist noch offen.</span></div>
          <button class="hdx-btn primary" data-arzt-tab="anatomy">🎨 Farbige Anatomie öffnen</button>
          ${H.ArztbuchLegacyOpen?'<button class="hdx-btn" data-legacy-arztbuch>Vorhandene Wissensmodule öffnen</button>':''}`;
        }else if(tab==='anatomy'){
          panel.innerHTML=`<div class="hdx-anatomy-toolbar">
            <select class="hdx-field" data-model-select aria-label="3D-Modell auswählen">${modelPaths.map((p,i)=>`<option value="${esc151(p)}" ${i===0?'selected':''}>${esc151(modelOptionLabel151(p))}</option>`).join('')}</select>
            <button class="hdx-btn primary" data-model-load>Modell laden</button>
            <button class="hdx-btn" data-human-atlas-sample>Human-Atlas: einzelne C1-Struktur laden</button>
            <button class="hdx-btn" data-model-reset>Ansicht zurücksetzen</button>
            <button class="hdx-btn" data-model-fullscreen>Vollbild</button>
          </div>
          <div class="hdx-anatomy-toolbar" aria-label="Human-Atlas Organsystem laden">
            <select class="hdx-field" data-human-atlas-edition aria-label="Human-Atlas Edition">
              <option value="male" selected>BodyParts3D · männliche Referenz</option>
              <option value="female">Human Reference Atlas · weibliche Referenz</option>
            </select>
            <select class="hdx-field" data-human-atlas-system aria-label="Human-Atlas Organsystem">
              <option value="skeletal">skeletal</option>
            </select>
            <button class="hdx-btn primary" data-human-atlas-system-load>Human-Atlas-System laden</button>
          </div>
          <p class="hdx-muted">Jedes geladene System bleibt als eigener 3D-Layer im gemeinsamen Koordinatenrahmen dieser Referenz erhalten. Weitere Systeme derselben Edition können ergänzt und einzeln ein-/ausgeblendet werden. Die weiblichen Gruppen „borrowed“, „donor-muscle“ und „pregnancy“ bleiben getrennt. Daten werden chunkweise mit SHA-256-Prüfung geladen; eine Kreuzregistrierung zwischen verschiedenen Referenzen wird nicht behauptet.</p>
          <div class="hdx-profile-toolbar" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;margin:8px 0 10px" aria-label="Human-Atlas-Referenzprofile">
            <button class="hdx-btn primary" type="button" data-human-atlas-build-male>Erwachsener Mann · 15 Quellsysteme laden</button>
            <button class="hdx-btn primary" type="button" data-human-atlas-build-female>Erwachsene Frau · 17 Basisgruppen laden</button>
            <button class="hdx-btn" type="button" data-human-atlas-coverage>Quellabdeckung der Edition prüfen</button>
            <div class="hdx-workspace-card" data-atlas-coverage-panel hidden style="grid-column:1/-1;min-width:0;max-height:300px;overflow:auto">
              <strong>Quellabdeckung · Manifest und 3D-Laufzeit getrennt</strong>
              <p class="hdx-muted" data-atlas-coverage-status role="status" aria-live="polite">Noch nicht geprüft. Die Abfrage liest nur das gepinnte Quellenmanifest; es werden keine Mesh-Chunks geladen.</p>
              <div data-atlas-coverage-summary class="hdx-muted"></div>
              <div data-atlas-coverage-rows style="display:grid;gap:5px;margin-top:8px"></div>
              <p class="hdx-muted">„Quellmanifest vorhanden“ bedeutet nicht, dass die Struktur bereits im 3D-Viewer geladen, vollständig oder fachlich freigegeben ist. Meshes werden beim separaten Systemladen chunkweise per SHA-256 geprüft.</p>
            </div>
            <button class="hdx-btn" type="button" data-human-atlas-load-pregnancy>Schwangerschafts-Quellgruppe laden · 8 Meshes</button>
            <a class="hdx-btn" data-fetal-atlas-link href="https://hdbratlas.org/fetal-stages.html" target="_blank" rel="noopener noreferrer">Externer HDBR-Fetalatlas öffnen</a>
            <p class="hdx-muted" data-pregnancy-source-boundary>HDBR-Fetalstadien: externes Embryo-/Fetal-Lernmaterial unter CC BY-NC-SA 4.0, Modelldaten nur nach Anfrage. Kein vollständiges schwangeres Körpermodell, keine integrierte Fetus-Geometrie und keine Freigabe zur Übernahme in HalDo.</p>
            <a class="hdx-btn" data-nci-pregnant-phantom-link href="https://ncidose.github.io/manuals/phantom/" target="_blank" rel="noopener noreferrer">NCI PHANTOM · 8 Schwangerschafts-Referenzalter</a>
            <a class="hdx-btn" data-nci-pregnant-portal-link href="https://portal.ncidosetools.com/#/portal/downloads?tool=PHANTOM" target="_blank" rel="noopener noreferrer">NCI PHANTOM · zugelassenes Downloadportal</a>
            <p class="hdx-muted" data-nci-pregnant-source-boundary>NCI-UF-Phantome: vollständige mütterliche NIfTI-Labelmaps mit separaten Fetus-Fineboxes, 64 Dateien und acht Schwangerschafts-Referenzaltern. Zugang über das zugelassene NCI-Portal; nichtkommerzielle Forschung per STA, kommerzielle Nutzung separat klären. Forschungs-/Dosimetrie-Referenzen, nicht klinische Patientenmodelle; noch keine GLBs und keine Übernahmefreigabe für öffentliche HalDo-Weitergabe.</p>
            <button class="hdx-btn" type="button" data-human-atlas-profile-preview="neonate">👶 Neugeborene · Lernzugriff</button>
            <button class="hdx-btn" type="button" data-human-atlas-profile-preview="infant">🍼 Baby / Säugling · Lernzugriff</button>
            <button class="hdx-btn" type="button" data-human-atlas-profile-preview="toddler">🧒 Kleinkinder · Lernzugriff</button>
            <button class="hdx-btn" type="button" data-human-atlas-profile-preview="child">🧑 Kinder · Lernzugriff</button>
            <button class="hdx-btn" type="button" data-human-atlas-cancel-profile hidden disabled>Aufbau abbrechen</button>
            <progress data-atlas-profile-progress max="15" value="0" hidden aria-label="Fortschritt des Referenzprofil-Aufbaus" style="grid-column:1/-1;width:100%"></progress>
            <span class="hdx-muted" data-atlas-profile-status data-state="idle" role="status" aria-live="polite" style="grid-column:1/-1;min-width:0;overflow-wrap:anywhere">Der Profilaufbau startet erst auf Klick. Die Schwangerschaftsgruppe bleibt separat und optional.</span>
          </div>
          <div class="hdx-anatomy-toolbar" aria-label="Becken-Quellraum und Landmarken" style="display:flex;flex-wrap:wrap;align-items:center;gap:7px">
            <button class="hdx-btn" data-source-region="adult_male_pelvis" style="flex:1 1 260px;min-width:0;white-space:normal">Becken-Quellraum prüfen · 4 Originaldateien</button>
            <button class="hdx-btn" data-landmark-toggle style="flex:1 1 220px;min-width:0;white-space:normal">Landmarken-Werkzeug öffnen</button>
            <span class="hdx-muted" style="flex-basis:100%">Quellachsenansicht · mathematische GLB-Achsen; Kamera bewegt sich, Original-Meshes bleiben unverändert.</span>
            <button class="hdx-btn" data-source-axis="+X" disabled>+X</button>
            <button class="hdx-btn" data-source-axis="-X" disabled>−X</button>
            <button class="hdx-btn" data-source-axis="+Y" disabled>+Y</button>
            <button class="hdx-btn" data-source-axis="-Y" disabled>−Y</button>
            <button class="hdx-btn" data-source-axis="+Z" disabled>+Z</button>
            <button class="hdx-btn" data-source-axis="-Z" disabled>−Z</button>
          </div>
          <div class="hdx-anatomy-view" data-anatomy-view><div class="hdx-anatomy-status" data-anatomy-status role="status" aria-live="polite">3D-Viewer wird vorbereitet …</div></div>
          <div class="hdx-banner" data-landmark-panel hidden>
            <strong>Landmarken-Extraktion · manuelle Quellmesh-Auswahl</strong>
            <p class="hdx-muted">Protokoll ${landmarkProtocolId}: Aktueller Arbeitsschritt ist ausschließlich die linke ASIS. Rechte ASIS, beide PSIS und alle Regionskandidaten bleiben bis zur jeweiligen Prüfung gesperrt. Der Klick speichert nur einen tatsächlichen Oberflächen-Ray-Treffer; er bestätigt die Anatomie nicht.</p>
            <div class="hdx-row">
              <select class="hdx-field" data-landmark-select aria-label="Landmarkenkandidat auswählen">
                ${landmarkCandidates.map(item=>`<option value="${esc151(item.id)}" ${item.captureEnabled?'':'disabled'}>${esc151(item.label)}${item.captureEnabled?' · Punktkandidat':' · gesperrt'}</option>`).join('')}
              </select>
              <button class="hdx-btn primary" data-landmark-arm>Oberflächenpunkt erfassen</button>
              <button class="hdx-btn" data-landmark-export disabled>Entwurf als JSON exportieren</button>
            </div>
            <p class="hdx-muted" data-landmark-definition>FAA AM-82-09 (1982): Left Iliospinale, Summum (201–203) – vorderer Rand des Darmbeinkamms an der definierten Messplatten-Kontaktstelle; bei breitem Kontakt dessen Mittelpunkt.</p>
            <p class="hdx-muted" data-landmark-source-warning>Quellenhinweis: Das linke Hüftbein ist laut GLB-Extras spiegelbildlich vom rechten abgeleitet. Jeder Punkt bleibt ein spiegelbildlicher Mesh-Kandidat, kein unabhängig beobachtetes linkes Präparat.</p>
            <div class="hdx-muted" data-landmark-status role="status" aria-live="polite">Noch keine Landmarken erfasst. Die Auswahl ist kein anatomischer Nachweis.</div>
            <pre class="hdx-muted" data-landmark-summary>0 ungeprüfte Landmarken</pre>
          </div>

          <div class="hdx-row" style="margin-top:8px"><label class="hdx-btn">Eigenes GLB-Modell wählen<input type="file" accept=".glb,model/gltf-binary" data-model-file hidden></label><span class="hdx-muted">Touch/Maus: drehen · Pinch/Rad: zoomen · rechte Taste/Zwei Finger: verschieben</span></div>
          <p class="hdx-muted" data-model-info>Einzelmodell-Auswahl: 3 männliche Referenz-Knochen-GLBs, 8 weiblich benannte und visuell aus adult_male adaptierte Einzelknochen-GLBs (nicht unabhängig validiert) sowie 1 separate weibliche Körper-/Haut-Rig-Referenz. Das Rig ist nicht mit den Einzelknochen registriert und enthält keine integrierten Organe oder Muskeln. Die Human-Atlas-Frauenreferenz ist davon getrennt. Keine vollständige Ganzkörper-Anatomie.</p>
          <section class="hdx-card" data-atlas-layer-panel hidden aria-label="Geladene Human-Atlas-System-Layer">
            <h3>Geladene 3D-System-Layer</h3>
            <label style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:7px;align-items:center;padding:8px 0;border-bottom:1px solid rgba(160,180,210,.16)">
              <span class="hdx-muted">Alle geladenen Layer gemeinsam</span>
              <output data-atlas-all-layer-opacity-value>100%</output>
              <input style="grid-column:1 / -1;width:100%" type="range" min="0" max="1" step="0.05" value="1" data-atlas-all-layer-opacity aria-label="Durchsichtigkeit aller geladenen Human-Atlas-Layer">
            </label>
            <div data-atlas-layer-list></div>
            <p class="hdx-muted" data-atlas-layer-summary aria-live="polite">Noch keine Human-Atlas-System-Layer geladen.</p>
          </section>
          <section class="hdx-card" data-hdx-assistant-panel aria-label="Gemeinsame HalDo AI und Jarvis Integration">
            <h3>🤖 HalDo AI · KI · Cyborg · Jarvis</h3>
            <p class="hdx-muted">Gemeinsame HalDo-AssistantCore-, Voice-Hub-, Jarvis- und Living-Avatar-Schnittstellen. Fragen erhalten – sofern verfügbar – den Kontext der aktuell ausgewählten Anatomiestruktur. Keine Diagnose und keine erfundenen Mesh-Daten.</p>
            <div class="hdx-row" style="align-items:stretch;gap:7px">
              <input class="hdx-field" type="text" data-hdx-assistant-question placeholder="Frage zur Anatomie oder ausgewählten Struktur …" aria-label="Frage an HalDo AI und Jarvis">
              <button class="hdx-btn primary" type="button" data-hdx-assistant-ask>Fragen</button>
            </div>
            <div class="hdx-row" style="gap:6px;flex-wrap:wrap;margin-top:7px">
              <button class="hdx-btn" type="button" data-hdx-assistant-persona="ai">HalDo AI</button>
              <button class="hdx-btn" type="button" data-hdx-assistant-persona="ki">HalDo KI</button>
              <button class="hdx-btn" type="button" data-hdx-assistant-persona="cyborg">Cyborg</button>
              <button class="hdx-btn" type="button" data-hdx-assistant-persona="jarvis">Jarvis</button>
              <button class="hdx-btn" type="button" data-hdx-assistant-open-jarvis>Jarvis öffnen</button>
              <button class="hdx-btn" type="button" data-hdx-assistant-listen>🎙️ Sprachbefehl</button>
              <button class="hdx-btn" type="button" data-hdx-assistant-stop>Stopp</button>
            </div>
            <p class="hdx-muted" data-hdx-assistant-status role="status" aria-live="polite">Gemeinsame HalDo-Dienste werden geprüft.</p>
          </section>
          <section class="hdx-card" data-atlas-structure-tools hidden aria-label="Human-Atlas Einzelstrukturen">
            <h3>Einzelstrukturen im geladenen Organsystem</h3>
            <div class="hdx-anatomy-toolbar">
              <input class="hdx-field" type="search" data-atlas-structure-search placeholder="Strukturname, Quell-ID oder FMA-ID suchen" aria-label="Human-Atlas-Strukturen suchen">
              <button class="hdx-btn" data-atlas-show-all>Alle Strukturen anzeigen</button>
            </div>
            <p class="hdx-muted" data-atlas-structure-count aria-live="polite">Noch kein Human-Atlas-System geladen.</p>
            <p class="hdx-muted" data-atlas-selected-structure aria-live="polite">Keine Einzelstruktur ausgewählt.</p>
            <div class="hdx-card" data-atlas-concept-members hidden aria-label="Quellkonzept Mesh-Mitgliedschaften"><strong data-atlas-concept-title></strong><div data-atlas-concept-member-list></div></div>
            <div data-atlas-structure-list></div>
          </section>`;
          mountAnatomyWorkspace(panel);
          const preferred=pendingAtlasSelection;
          const preferredConcept=pendingAtlasConceptFocus;
          pendingAtlasSelection=null;
          pendingAtlasConceptFocus=null;
          populateHumanAtlasSystems(preferredConcept?.edition||preferred?.edition||'male',preferred?.system||null);
          requestAnimationFrame(()=>initViewer(preferredConcept));
        }else if(tab==='systems'){
          panel.innerHTML=`<div class="hdx-grid">${organInfo.map(o=>{
            const concept=organConcepts[o[1]];
            const conceptButton=concept
              ? '<button class="hdx-btn primary" data-atlas-open-concept data-edition="'+esc151(concept.edition)+'" data-concept-ids="'+esc151(concept.ids.join(','))+'" data-organ-label="'+esc151(o[1])+'">3D-Quellkonzept laden</button>'
              : '';
            return `<div class="hdx-card"><h3>${o[0]} ${o[1]}</h3><p class="hdx-muted">${o[2]}</p><p class="hdx-muted">Quellgruppe: ${o[5]}</p>${conceptButton}<button class="hdx-btn" data-atlas-open-system data-edition="${o[3]}" data-system="${o[4]}">Quellsystem auswählen</button></div>`;
          }).join('')}</div><div class="hdx-banner"><strong>Quellengebundene Organansicht</strong><br><span class="hdx-muted">Die Karten bleiben Lerntexte und keine einzelnen 3D-Organmodelle. Für Gehirn, Herz, Lunge, Leber, Niere und Magen/Darm lädt „3D-Quellkonzept laden“ die im gepinnten Originalmanifest zugeordneten Mesh-Mitglieder – bei Bedarf aus mehreren Quellsystemen, dedupliziert nach echter Quell-ID und mit SHA-256-Prüfung. Das ist ein 3D-Mesh-Verbund des jeweiligen Quellkonzepts, kein einzelnes vereinfachtes Mesh und keine klinische Vollständigkeitszusage. Skelett und Muskulatur öffnen weiterhin ihre getrennten Quellsysteme. Die Ganzkörper- und Weichteilanatomie ist noch nicht vollständig integriert.</span></div>`;
        }else{
          panel.innerHTML=`<div class="hdx-card"><h3>🚨 Notfall</h3><p>Bei akuter Lebensgefahr in Deutschland/EU: <strong>112</strong>.</p><p>Bei Bewusstlosigkeit und fehlender normaler Atmung: Notruf absetzen, Wiederbelebung beginnen und den Anweisungen der Leitstelle folgen.</p><p class="hdx-muted">Diese Übersicht ersetzt keine Erste-Hilfe-Ausbildung oder professionelle medizinische Versorgung.</p></div>`;
        }
      }

      function mountAnatomyWorkspace(target){
        if(!target||target.querySelector('.hdx-workspace-layout'))return;
        const appShell=target.parentElement;
        const appRoot=appShell?.parentElement;
        for(const node of [appRoot,appShell]){
          if(!node)continue;
          node.style.height='100%';
          node.style.minHeight='0';
          node.style.display='flex';
          node.style.flexDirection='column';
          node.style.overflow='hidden';
        }
        const banner=appShell?.querySelector(':scope > .hdx-banner');
        const tabs=appShell?.querySelector(':scope > .hdx-tabs');
        if(banner)banner.style.flex='0 0 auto';
        if(tabs)tabs.style.flex='0 0 auto';
        target.style.flex='1 1 auto';
        target.style.minHeight='0';
        target.style.display='flex';
        target.style.flexDirection='column';
        target.style.overflow='hidden';
        const topBars=Array.from(target.querySelectorAll(':scope > .hdx-anatomy-toolbar'));
        const profileBar=target.querySelector(':scope > .hdx-profile-toolbar');
        const landmarkPanel=target.querySelector(':scope > [data-landmark-panel]');
        const viewerHost=target.querySelector(':scope > [data-anatomy-view]');
        const modelInfo=target.querySelector(':scope > [data-model-info]');
        const atlasDescription=target.querySelector(':scope > p.hdx-muted:not([data-model-info])');
        const localFileRow=target.querySelector(':scope > .hdx-row');
        const layerPanel=target.querySelector(':scope > [data-atlas-layer-panel]');
        const structureTools=target.querySelector(':scope > [data-atlas-structure-tools]');
        if(topBars.length<3||!profileBar||!landmarkPanel||!viewerHost||!modelInfo||!layerPanel||!structureTools)return;

        const style=document.createElement('style');
        style.dataset.hdxAnatomyWorkspaceStyle='true';
        style.textContent=[
          '.hdx-workspace{display:flex;flex-direction:column;gap:8px;width:100%;height:100%;min-height:0;overflow:hidden;container-type:inline-size}',
          '.hdx-workspace-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex:0 0 auto;min-width:0;padding:7px 10px;border:1px solid rgba(0,229,255,.23);border-radius:11px;background:linear-gradient(110deg,rgba(0,229,255,.09),rgba(176,115,255,.08))}',
          '.hdx-workspace-tools>.hdx-workspace-bar{flex-direction:column;align-items:stretch;gap:8px;padding:9px}',
          '.hdx-workspace-tools>.hdx-workspace-bar strong{line-height:1.35;overflow-wrap:anywhere}',
          '.hdx-workspace-tools>.hdx-workspace-bar .hdx-workspace-bar-actions{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}',
          '.hdx-workspace-tools>.hdx-workspace-bar .hdx-btn{width:100%;min-width:0;white-space:normal}',
          '.hdx-workspace-bar strong{font-size:12px;letter-spacing:.02em}',
          '.hdx-workspace-bar-actions{display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}',
          '.hdx-workspace-layout{display:grid;grid-template-columns:minmax(215px,255px) minmax(0,1fr) minmax(250px,315px);grid-template-areas:"tools stage info";gap:9px;flex:1;min-height:0;overflow:hidden}',
          '.hdx-workspace-tools,.hdx-workspace-info{display:flex;flex-direction:column;gap:8px;min-width:0;min-height:0;max-height:100%;overflow:auto;padding:2px}',
          '.hdx-workspace-tools{grid-area:tools}.hdx-workspace-info{grid-area:info}',
          '.hdx-workspace-tools>h3,.hdx-workspace-info>h3{margin:2px 0 0;font-size:12px;letter-spacing:.02em}',
          '.hdx-workspace-card{padding:9px;border:1px solid rgba(0,229,255,.2);border-radius:11px;background:linear-gradient(145deg,rgba(0,18,42,.76),rgba(17,14,39,.62));min-width:0}',
          '.hdx-workspace-card>strong{display:block;font-size:11px;margin-bottom:5px}',
          '.hdx-workspace-card p{margin:5px 0;font-size:10px;line-height:1.45;opacity:.82}',
          '.hdx-workspace-card .hdx-muted{font-size:9px}',
          '.hdx-workspace-stage{grid-area:stage;position:relative;display:flex;min-width:0;min-height:320px;overflow:hidden;border:1px solid rgba(0,229,255,.25);border-radius:14px;background:radial-gradient(ellipse at 50% 40%,rgba(0,88,135,.19),rgba(0,5,20,.96) 70%)}',
          '.hdx-workspace-stage>.hdx-anatomy-view{width:100%;height:100%;min-height:320px;flex:1;border:0;border-radius:0;background:transparent}',
          '.hdx-workspace-stage>.hdx-anatomy-view canvas{width:100%;height:100%;display:block}',
          '.hdx-workspace-rail-toggle{position:absolute;z-index:8;top:50%;transform:translateY(-50%);writing-mode:vertical-rl;min-height:82px;padding:9px 5px;border:1px solid rgba(0,229,255,.55);border-radius:8px;background:rgba(0,12,28,.88);color:var(--text,#eaf7ff);font:10px/1.2 system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(8px)}',
          '.hdx-workspace-rail-toggle.left{left:5px}.hdx-workspace-rail-toggle.right{right:5px}',
          '.hdx-workspace-layout.tools-collapsed{grid-template-columns:0 minmax(0,1fr) minmax(250px,315px)}.hdx-workspace-layout.tools-collapsed>.hdx-workspace-tools{display:none}',
          '.hdx-workspace-layout.info-collapsed{grid-template-columns:minmax(215px,255px) minmax(0,1fr) 0}.hdx-workspace-layout.info-collapsed>.hdx-workspace-info{display:none}',
          '.hdx-workspace-layout.tools-collapsed.info-collapsed{grid-template-columns:0 minmax(0,1fr) 0}',
          '.hdx-workspace-layout.panels-swapped{grid-template-areas:"info stage tools"}',
          '.hdx-workspace-layout.panels-swapped.tools-collapsed{grid-template-columns:minmax(250px,315px) minmax(0,1fr) 0}',
          '.hdx-workspace-layout.panels-swapped.info-collapsed{grid-template-columns:0 minmax(0,1fr) minmax(215px,255px)}',
          '.hdx-workspace-tools>.hdx-anatomy-toolbar{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;margin:0}',
          '.hdx-workspace-tools>.hdx-anatomy-toolbar .hdx-field,.hdx-workspace-tools>.hdx-anatomy-toolbar .hdx-btn{width:100%;min-width:0;white-space:normal}',
          '.hdx-workspace-tools>.hdx-profile-toolbar{display:grid!important;grid-template-columns:minmax(0,1fr)!important;gap:6px!important;margin:0!important}',
          '.hdx-workspace-tools>.hdx-profile-toolbar>*{grid-column:1!important;min-width:0;width:100%}',
          '.hdx-workspace-tools>.hdx-row{display:flex;flex-direction:column;align-items:stretch;gap:6px}',
          '.hdx-workspace-tools>.hdx-row>.hdx-btn{width:100%}',
          '.hdx-workspace-tools>[data-landmark-panel]{max-height:260px;overflow:auto}',
          '.hdx-anatomy-palette{display:flex;flex-direction:column;gap:5px;font-size:10px;font-weight:700}',
          '.hdx-anatomy-palette select{width:100%;min-height:35px;padding:7px 9px;border:1px solid rgba(0,229,255,.3);border-radius:9px;background:rgba(0,10,25,.82);color:inherit;font:inherit}',
          '.hdx-anatomy-palette option{background:#071526;color:#eaf7ff}',
          '.hdx-workspace-info>[data-model-info]{margin:0;padding:9px;border:1px solid rgba(0,229,255,.18);border-radius:10px;background:rgba(0,15,34,.5);font-size:10px;line-height:1.5;overflow-wrap:anywhere}',
          '.hdx-workspace-info>[data-atlas-layer-panel],.hdx-workspace-info>[data-atlas-structure-tools]{margin:0;min-width:0;max-height:48%;overflow:auto}',
          '.hdx-workspace-info>[data-hdx-assistant-panel]{margin:0;min-width:0;max-height:38%;overflow:auto}',
          '.hdx-workspace-info>[data-atlas-structure-tools] .hdx-anatomy-toolbar{display:grid;grid-template-columns:minmax(0,1fr);gap:6px}',
          '.hdx-workspace-info>[data-atlas-structure-tools] .hdx-field,.hdx-workspace-info>[data-atlas-structure-tools] .hdx-btn{width:100%;min-width:0}',
          '.hdx-workspace-info [data-atlas-structure-list]{max-height:260px;overflow:auto}',
          '.hdx-layer-label{display:flex;align-items:center;gap:7px;min-width:0}',
          '.hdx-system-color-dot{display:inline-block;flex:0 0 10px;width:10px;height:10px;border-radius:50%;box-shadow:0 0 8px currentColor;border:1px solid rgba(255,255,255,.28)}',
          '.hdx-workspace-layout [hidden]{display:none!important}',
          '@container (max-width:980px){.hdx-workspace-info>[data-hdx-assistant-panel]{max-height:145px}.hdx-workspace-layout{grid-template-columns:minmax(185px,205px) minmax(0,1fr);grid-template-areas:"tools stage" "info info";grid-template-rows:minmax(0,1fr) auto}.hdx-workspace-info{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));max-height:170px}.hdx-workspace-info>h3{grid-column:1/-1}.hdx-workspace-info>[data-atlas-layer-panel],.hdx-workspace-info>[data-atlas-structure-tools]{max-height:145px}.hdx-workspace-layout.tools-collapsed{grid-template-columns:0 minmax(0,1fr)}.hdx-workspace-layout.info-collapsed{grid-template-columns:minmax(185px,205px) minmax(0,1fr)}.hdx-workspace-layout.info-collapsed>.hdx-workspace-info{display:none}.hdx-workspace-layout.panels-swapped{grid-template-areas:"stage tools" "info info"}}',
          '@container (max-width:720px){.hdx-workspace-layout,.hdx-workspace-layout.tools-collapsed,.hdx-workspace-layout.info-collapsed,.hdx-workspace-layout.tools-collapsed.info-collapsed{grid-template-columns:minmax(0,1fr);grid-template-areas:"stage" "tools" "info";grid-template-rows:minmax(320px,1fr) auto auto;overflow:auto}.hdx-workspace-stage{min-height:320px}.hdx-workspace-tools{max-height:270px}.hdx-workspace-info{display:flex;max-height:270px}.hdx-workspace-info>[data-atlas-layer-panel],.hdx-workspace-info>[data-atlas-structure-tools]{max-height:220px}.hdx-workspace-layout.panels-swapped{grid-template-areas:"stage" "info" "tools"}.hdx-workspace-rail-toggle{min-height:66px}}',
          '@media(prefers-reduced-motion:reduce){.hdx-workspace-rail-toggle{scroll-behavior:auto}}'
        ].join('');

        const workspace=document.createElement('div');
        workspace.className='hdx-workspace';
        const bar=document.createElement('div');
        bar.className='hdx-workspace-bar';
        bar.innerHTML='<strong>3D-Arbeitsplatz · Profile, Gewebe und Strukturen</strong><div class="hdx-workspace-bar-actions">'+(tab==='anatomy'?'<button type="button" class="hdx-btn" data-hdx-open-skeleton>Zur 179-Teile-Skelettansicht</button>':'')+'<button type="button" class="hdx-btn" data-hdx-swap-panels aria-pressed="false">Seiten tauschen</button></div>';
        const layout=document.createElement('div');
        layout.className='hdx-workspace-layout';
        const tools=document.createElement('aside');
        tools.className='hdx-workspace-tools';
        tools.setAttribute('aria-label','Anatomie-Werkzeuge und Profile');
        tools.innerHTML='<h3>Werkzeuge & Profile</h3>';
        const stage=document.createElement('main');
        stage.className='hdx-workspace-stage';
        stage.setAttribute('aria-label','Interaktive 3D-Anatomie');
        const info=document.createElement('aside');
        info.className='hdx-workspace-info';
        info.setAttribute('aria-label','Strukturinformationen und Gewebe-Layer');
        info.innerHTML='<h3>Informationen & Layer</h3>';

        // Keep the male/female edition selectors near the top of the scrollable left rail.
        if(profileBar)tools.appendChild(profileBar);
        if(topBars[0])tools.appendChild(topBars[0]);
        if(topBars[1])tools.appendChild(topBars[1]);
        if(atlasDescription){
          const coverage=document.createElement('section');
          coverage.className='hdx-workspace-card hdx-profile-availability';
          coverage.innerHTML='<strong>Profilabdeckung · ehrlich getrennt</strong>'+
            '<p><b>Erwachsene Referenzen:</b> männliche 15-System-Quelle und weibliche 17-Basisgruppen-Quelle; beide mit dokumentierten Herkunftsgrenzen.</p>'+
            '<p><b>Schwangerschaft:</b> separat ladbare 8 Quell-Meshes aus der Schwangerschaftsgruppe (Plazenta-/Nabelschnur-Bezug), kein vollständiges schwangeres Körper- oder Fetusmodell.</p>'+
            '<p><b>Neugeborene, Babys, Kleinkinder und Kinder:</b> Der Lernzugriff ist geöffnet. Altersgerechte 3D-Körpermodelle sind derzeit noch nicht quellen- und altersmedizinisch freigegeben.</p>'+
            '<p>Die Auswahl öffnet einen transparent gekennzeichneten Lernmodus und behauptet kein vorhandenes pädiatrisches 3D-Mesh. Erwachsenenmodelle werden nicht als Kinderkörper ausgegeben.</p>'+
            '<p data-pediatric-asset-provenance><b>Abgeschlossener Geometrie-Audit:</b> Alle 178/178 Einzeldateien im Verzeichnis „baby.glb“ haben dieselbe lokale POSITION-Punktwolke und Dreiecksflächen-Signatur wie das jeweils gleichnamige adult_male-GLB (Koordinatenquantisierung 1e-6 m). Nach Anwendung der gespeicherten glTF-Node-Transformationen unterscheiden sich 178/178 Welt-Geometrien. Diese Transformationen sind kein Alters- oder Präparatnachweis: Alle 178 Einträge bleiben <code>not_age_verified</code> und werden nicht als pädiatrische 3D-Modelle freigegeben.</p>';
          tools.appendChild(coverage);
          info.appendChild(atlasDescription);
        }
        const palette=document.createElement('label');
        palette.className='hdx-anatomy-palette hdx-workspace-card';
        palette.innerHTML='<span>Farbansicht der geladenen Human-Atlas-Layer</span><select data-hdx-anatomy-palette aria-label="Farbpalette der geladenen anatomischen Quell-Layer"><option value="system">Organsysteme · farbig</option><option value="pastel">Pastell · weich</option><option value="contrast">Kontrast · kräftig</option><option value="neutral">Neutral · ursprüngliche HalDo-Darstellung</option></select><p>Arterien: Rot · Venen: Blau · Muskulatur: Rosa · Nerven: Gold · Lymphgefäße: Grün · Skelett: Elfenbein · Haut: Hauttöne. Die Profile ändern nur HalDo-Anzeigematerialien, nie Quelldateien, Meshes oder Koordinaten.</p>';
        tools.appendChild(palette);

        if(topBars[2])tools.appendChild(topBars[2]);
        if(landmarkPanel)tools.appendChild(landmarkPanel);
        if(localFileRow)tools.appendChild(localFileRow);
        if(viewerHost)stage.appendChild(viewerHost);
        const toggleTools=document.createElement('button');
        toggleTools.type='button';toggleTools.className='hdx-workspace-rail-toggle left';
        toggleTools.setAttribute('data-hdx-toggle-tools','');
        toggleTools.setAttribute('aria-label','Werkzeugleiste ein- oder ausblenden');
        toggleTools.setAttribute('aria-pressed','false');
        toggleTools.textContent='Werkzeuge';
        const toggleInfo=document.createElement('button');
        toggleInfo.type='button';toggleInfo.className='hdx-workspace-rail-toggle right';
        toggleInfo.setAttribute('data-hdx-toggle-info','');
        toggleInfo.setAttribute('aria-label','Informationsleiste ein- oder ausblenden');
        toggleInfo.setAttribute('aria-pressed','false');
        toggleInfo.textContent='Information';
        stage.append(toggleTools,toggleInfo);
        if(modelInfo)info.appendChild(modelInfo);
        if(layerPanel)info.appendChild(layerPanel);
        if(structureTools)info.appendChild(structureTools);
        const assistantPanel=target.querySelector(':scope > [data-hdx-assistant-panel]');
        if(assistantPanel){
          info.appendChild(assistantPanel);
          const assistantStatus=assistantPanel.querySelector('[data-hdx-assistant-status]');
          const assistantCore=H.AssistantCore;
          const snapshot=assistantCore&&typeof assistantCore.getSnapshot==='function'?assistantCore.getSnapshot():null;
          const integrations=snapshot?.integrations||{};
          const labels={voiceHub:'Voice Hub',jarvis:'Jarvis',livingAvatar:'Living Avatar',livingIdentity:'Living Identity',identityBridge:'Identity Bridge'};
          const available=Object.keys(labels).filter(key=>integrations[key]).map(key=>labels[key]);
          const missing=Object.keys(labels).filter(key=>!integrations[key]).map(key=>labels[key]);
          if(assistantStatus){
            assistantStatus.textContent='Verfügbar: '+(available.join(', ')||'keine gemeinsame Schnittstelle')+'. Nicht verfügbar: '+(missing.join(', ')||'keine')+'. KI-Backend: '+(snapshot?.backend||'Status unbekannt')+'.';
          }
        }
        layout.append(tools,stage,info);
        tools.insertBefore(bar,tools.firstChild);
        workspace.append(layout);
        target.innerHTML='';
        target.append(style,workspace);

        const setPressed=(button,pressed)=>button.setAttribute('aria-pressed',String(pressed));
        toggleTools.addEventListener('click',()=>{
          const collapsed=layout.classList.toggle('tools-collapsed');
          setPressed(toggleTools,collapsed);
          if(viewer?.requestRender)viewer.requestRender();
        });
        toggleInfo.addEventListener('click',()=>{
          const collapsed=layout.classList.toggle('info-collapsed');
          setPressed(toggleInfo,collapsed);
          if(viewer?.requestRender)viewer.requestRender();
        });
        const swap=bar.querySelector('[data-hdx-swap-panels]');
        swap?.addEventListener('click',()=>{
          const swapped=layout.classList.toggle('panels-swapped');
          setPressed(swap,swapped);
          if(viewer?.requestRender)viewer.requestRender();
        });
      }

      function initViewer(conceptFocus=null){
        const host=root.querySelector('[data-anatomy-view]');
        if(!host||!root.isConnected||viewer)return;
        const start=()=>{
          if(!host.isConnected||viewer)return;
          const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
          try{
            const state={scene:null,camera:null,renderer:null,controls:null,loader:null,draco:null,frame:0,requestRender:null,resizeObserver:null,resizeHandler:null,request:null,currentObject:null,atlasLayers:new Map(),atlasAssembly:null,atlasEdition:null,atlasSourceFrameKey:null,atlasActiveLayer:null,atlasParts:[],atlasPalette:'system',loadToken:0,regionRequests:[],currentMode:'single-model',landmarkDrafts:[],landmarkMarkers:[],landmarkPicking:false,activeLandmarkId:null,landmarkClickHandler:null,disposed:false,baseCamera:null,host};
            viewer=state;
            state.scene=new THREE.Scene();
            state.scene.background=new THREE.Color(0x030b18);
            state.camera=new THREE.PerspectiveCamera(42,w/h,.01,10000);
            state.camera.position.set(0,.12,4.2);
            state.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
            state.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));
            state.renderer.setSize(w,h,false);
            state.renderer.outputEncoding=THREE.sRGBEncoding;
            host.insertBefore(state.renderer.domElement,host.firstChild);
            state.landmarkClickHandler=event=>captureLandmarkFromCanvas(event,state);
            state.renderer.domElement.addEventListener('click',state.landmarkClickHandler);
            state.scene.add(new THREE.HemisphereLight(0xd8f4ff,0x1b2740,1.65));
            const key=new THREE.DirectionalLight(0xffffff,2.0);key.position.set(3,5,6);state.scene.add(key);
            const fill=new THREE.DirectionalLight(0x55bbff,.8);fill.position.set(-4,1,-3);state.scene.add(fill);
            const rim=new THREE.DirectionalLight(0x8b6cff,.55);rim.position.set(0,2,-5);state.scene.add(rim);
            if(THREE.OrbitControls){
              state.controls=new THREE.OrbitControls(state.camera,state.renderer.domElement);
              state.controls.enableDamping=true;state.controls.dampingFactor=.065;
              state.controls.screenSpacePanning=true;state.controls.minDistance=.35;state.controls.maxDistance=80;
            }
            if(!THREE.GLTFLoader)throw new Error('GLTFLoader fehlt.');
            state.loader=new THREE.GLTFLoader();
            if(THREE.DRACOLoader){
              state.draco=new THREE.DRACOLoader();
              state.draco.setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/libs/draco/');
              state.draco.setWorkerLimit(2);
              state.loader.setDRACOLoader(state.draco);
            }
            const resize=()=>{
              if(!state.renderer||!state.camera||!host.isConnected)return;
              const rw=Math.max(1,host.clientWidth),rh=Math.max(1,host.clientHeight);
              state.camera.aspect=rw/rh;state.camera.updateProjectionMatrix();
              state.renderer.setSize(rw,rh,false);
              state.requestRender?.();
            };
            if('ResizeObserver'in window){state.resizeObserver=new ResizeObserver(resize);state.resizeObserver.observe(host);}
            else{state.resizeHandler=resize;window.addEventListener('resize',resize);}
            const renderFrame=()=>{
              state.frame=0;
              if(state.disposed||!host.isConnected){cleanupViewer();return;}
              state.controls?.update();
              state.renderer.render(state.scene,state.camera);
              // Publish read-only renderer counters for the anatomy acceptance
              // audit. These are workload measurements, not performance claims.
              const layerRoot=atlasLayerStateElement();
              if(layerRoot){
                const info=state.renderer.info;
                layerRoot.dataset.atlasRenderCalls=String(info.render.calls||0);
                layerRoot.dataset.atlasRenderTriangles=String(info.render.triangles||0);
                layerRoot.dataset.atlasGpuGeometries=String(info.memory.geometries||0);
              }
            };
            const requestRender=()=>{
              if(state.disposed||state.frame)return;
              state.frame=requestAnimationFrame(renderFrame);
            };
            state.requestRender=requestRender;
            state.controls?.addEventListener?.('change',requestRender);
            requestRender();
            const select=root.querySelector('[data-model-select]');
            if(conceptFocus)loadAtlasConceptFocus(conceptFocus);
            else if(select)loadModel(select.value);
          }catch(err){
            const el=host.querySelector('[data-anatomy-status]');
            if(el){el.textContent='3D-Initialisierung fehlgeschlagen: '+(err.message||err);el.classList.add('bad');}
            console.error('HalDo v151 Anatomy init:',err);
          }
        };
        const waitForSize=(attempt=0)=>{
          if(!host.isConnected)return;
          if(host.clientWidth>40&&host.clientHeight>80){start();return;}
          if(attempt<12)requestAnimationFrame(()=>waitForSize(attempt+1));
          else start();
        };
        setStatus('3D-Bibliothek wird geprüft und bei Bedarf nachgeladen …');
        ensureThreeRuntime151().then(()=>{
          if(!host.isConnected||viewer)return;
          requestAnimationFrame(()=>waitForSize());
        }).catch(error=>{
          if(!host.isConnected)return;
          const el=host.querySelector('[data-anatomy-status]');
          if(el){
            el.textContent='3D-Bibliothek konnte nicht initialisiert werden: '+(error?.message||error);
            el.classList.add('bad');
          }
          console.error('HalDo Three.js runtime:',error);
        });
      }

      function setStatus(message,type='info'){
        const el=root.querySelector('[data-anatomy-status]');
        if(el){el.textContent=message;el.classList.toggle('bad',type==='error');el.classList.toggle('ok',type==='success');}
      }
      function disposeObjectTree(object){
        if(!object)return;
        const geometries=new Set();
        const materials=new Set();
        const textures=new Set();
        object.traverse(child=>{
          if(child.geometry&&!geometries.has(child.geometry)){
            geometries.add(child.geometry);
            child.geometry.dispose?.();
          }
          if(child.material){
            (Array.isArray(child.material)?child.material:[child.material]).forEach(material=>{
              if(!material||materials.has(material))return;
              materials.add(material);
              for(const key of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap']){
                const texture=material[key];
                if(texture&&!textures.has(texture)){
                  textures.add(texture);
                  texture.dispose?.();
                }
              }
              material.dispose?.();
            });
          }
        });
      }
      function disposeCurrentObject(state){
        if(!state?.currentObject)return;
        state.scene.remove(state.currentObject);
        disposeObjectTree(state.currentObject);
        state.currentObject=null;
      }
      function atlasLayerStateElement(){return root.querySelector('.hdx-root')||root;}
      function resetAtlasLayerState(state){
        if(!state)return;
        clearAtlasPartSelection(state);
        state.atlasLayers=new Map();
        state.atlasAssembly=null;
        state.atlasEdition=null;
        state.atlasSourceFrameKey=null;
        state.atlasActiveLayer=null;
        state.atlasParts=[];
        state.atlasConcepts=new Map();
        state.atlasPartMetadata=new Map();
        const panel=root.querySelector('[data-atlas-layer-panel]');
        const list=root.querySelector('[data-atlas-layer-list]');
        const summary=root.querySelector('[data-atlas-layer-summary]');
        if(panel)panel.hidden=true;
        if(list)list.innerHTML='';
        if(summary)summary.textContent='Noch keine Human-Atlas-System-Layer geladen.';
        const layerRoot=atlasLayerStateElement();
        layerRoot.dataset.atlasLayerCount='0';
        layerRoot.dataset.atlasLayerVisibleCount='0';
      }
      async function loadHumanAtlasSample(){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const state=viewer;
        if(state.atlasProfileBuild?.active){state.atlasProfileBuild.cancelled=true;state.atlasProfileBuildToken=(state.atlasProfileBuildToken||0)+1;}
        beginModelLoad(state);
        if(state.request?.abort){try{state.request.abort();}catch(_){}}
        const requestId=(state.atlasLoadToken||0)+1;
        state.atlasLoadToken=requestId;
        const controller=new AbortController();
        state.request=controller;
        setStatus('⏳ Lade die einzelne Human-Atlas-C1-Struktur …');
        const info=root.querySelector('[data-model-info]');
        if(info)info.textContent='Lade eine einzelne, quellengebundene C1-Teststruktur aus BodyParts3D 4.0. Das ist kein Ganzkörpermodell.';
        try{
          const base=new URL('models/human-atlas/',anatomyRuntimeDirectory);
          const adapterUrl=anatomyAssetUrl('human-atlas-adapter.js');
          const adapter=await import(adapterUrl);
          const result=await adapter.loadHumanAtlasPart({
            manifestUrl:new URL('atlas.json',base).href,
            assetBaseUrl:base.href,
            partId:'FJ3176',
            signal:controller.signal,
            onProgress:event=>{
              if(viewer!==state||state.disposed||state.atlasLoadToken!==requestId)return;
              setStatus(event.stage==='manifest-ready'?'Manifest geprüft – lade C1-Geometrie …':'C1-Geometrie dekodiert – bereite Darstellung vor …');
            }
          });
          if(viewer!==state||state.disposed||state.atlasLoadToken!==requestId)return;
          const geometry=adapter.createHumanAtlasBufferGeometry(THREE,result.data,0);
          const material=new THREE.MeshStandardMaterial({color:0xc9a66b,metalness:.12,roughness:.48,side:THREE.DoubleSide});
          const object=new THREE.Mesh(geometry,material);
          object.name='Human-Atlas BodyParts3D C1 — FJ3176';
          object.userData={
            source:'Human-Atlas / BodyParts3D 4.0',
            sourceRevision:adapter.HUMAN_ATLAS_SOURCE_REVISION,
            sourcePartId:result.part.id,
            conceptId:result.part.conceptId,
            system:result.part.system,
            vertexCount:result.data.vertexCount,
            triangleCount:result.data.triangleCount,
            isolatedStructure:true
          };
          resetAtlasLayerState(state);
          disposeCurrentObject(state);
          state.atlasParts=[{part:result.part,mesh:object,baseMaterial:material}];
          state.currentObject=object;
          state.scene.add(object);
          applyAtlasDisplayPalette(state,state.atlasPalette||'system');
          fitModel(object);
          state.currentMode='human-atlas';
          updateSourceAxisButtons(state);
          state.request=null;
          setStatus('✅ Human-Atlas-Einzelstruktur sichtbar und interaktiv geladen.','success');
          if(info)info.textContent='Geladen: Atlas/C1 · FJ3176 · FMA12519 · '+result.data.vertexCount.toLocaleString('de-DE')+' Vertices · '+result.data.triangleCount.toLocaleString('de-DE')+' Dreiecke · BodyParts3D 4.0 · CC BY 4.0. Einzelstruktur, kein Ganzkörper.';
        }catch(error){
          if(viewer!==state||state.disposed||state.atlasLoadToken!==requestId)return;
          state.request=null;
          const detail=error?.message||'Unbekannter Human-Atlas-Ladefehler';
          setStatus('❌ Human-Atlas-Struktur konnte nicht geladen werden: '+detail,'error');
          if(info)info.textContent='Die bisherige GLB-Auswahl bleibt verfügbar. Prüfe Manifest, lokale Testdaten und Netzwerkpfad.';
          console.error('HalDo Human-Atlas C1 load:',error);
        }
      }
      const HUMAN_ATLAS_SYSTEM_LABELS=Object.freeze({
        arterial:'Arterien',cardiac:'Herz / Kreislauf',connective:'Bindegewebe',digestive:'Verdauung',
        endocrine:'Endokrines System',integumentary:'Haut / Integument',lymphatic:'Lymphgefäße',
        muscular:'Muskulatur',nervous:'Nervensystem',reproductive:'Fortpflanzung',
        respiratory:'Atmungssystem',sensory:'Sinnesorgane',skeletal:'Skelett',urinary:'Harnsystem',
        venous:'Venen',borrowed:'Abgeleitete Knochen (Herkunft getrennt)',brain:'Gehirn (separate Quellgruppe)',
        'donor-muscle':'Spender-Muskulatur (Herkunft getrennt)',pregnancy:'Schwangerschaft (optionale Quellgruppe)'
      });
      async function loadHumanAtlasCoverage(){
        const button=root.querySelector('[data-human-atlas-coverage]');
        const panel=root.querySelector('[data-atlas-coverage-panel]');
        const status=panel?.querySelector('[data-atlas-coverage-status]');
        const summary=panel?.querySelector('[data-atlas-coverage-summary]');
        const rows=panel?.querySelector('[data-atlas-coverage-rows]');
        const edition=root.querySelector('[data-human-atlas-edition]')?.value||'male';
        if(!button||!panel||!status||!summary||!rows){
          setStatus('Die Human-Atlas-Abdeckungsansicht ist nicht verfügbar.','error');
          return false;
        }
        if(atlasCoverageRequest){try{atlasCoverageRequest.abort();}catch(_){}}
        const controller=new AbortController();
        atlasCoverageRequest=controller;
        panel.hidden=false;
        button.disabled=true;
        status.textContent='Lade und prüfe das gepinnte '+(edition==='female'?'weibliche HRA':'männliche BodyParts3D')+'-Quellmanifest …';
        summary.textContent='';
        rows.textContent='';
        try{
          const adapterUrl=anatomyAssetUrl('human-atlas-adapter.js');
          const adapter=await import(adapterUrl);
          const editionConfig=adapter.HUMAN_ATLAS_EDITIONS[edition];
          if(!editionConfig||!Array.isArray(editionConfig.systems)||!editionConfig.systems.length){
            throw new Error('Für diese Edition ist keine gültige Systemliste registriert.');
          }
          const sourceBase='https://raw.githubusercontent.com/slorksmo/Human-Atlas/'+adapter.HUMAN_ATLAS_SOURCE_REVISION+'/public/models/';
          const manifestUrl=new URL(edition==='female'?'atlas-female.json':'atlas.json',sourceBase).href;
          const atlas=await adapter.fetchHumanAtlasManifest(manifestUrl,{signal:controller.signal});
          if(!root.isConnected||atlasCoverageRequest!==controller||controller.signal.aborted)return false;
          const counts=new Map();
          for(const part of atlas.parts||[]){
            const record=counts.get(part.system)||{parts:0,concepts:new Set(),triangles:0};
            record.parts++;
            if(part.conceptId)record.concepts.add(part.conceptId);
            record.triangles+=Number.isInteger(part.indexCount)?part.indexCount/3:0;
            counts.set(part.system,record);
          }
          const rowsData=editionConfig.systems.map(system=>{
            const record=counts.get(system)||{parts:0,concepts:new Set(),triangles:0};
            const layer=viewer?.atlasEdition===edition?viewer.atlasLayers?.get(system):null;
            const loaded=layer&&layer.sourceFrameKey===viewer.atlasSourceFrameKey?Math.max(0,layer.parts?.length||0):0;
            const full=record.parts>0&&layer&&layer.sourceFrameKey===viewer.atlasSourceFrameKey&&
              Number.isInteger(layer.partCount)&&layer.partCount===record.parts&&loaded===record.parts;
            const state=full?'loaded':loaded>0?'partial':record.parts>0?'manifest':'missing';
            return {system,label:HUMAN_ATLAS_SYSTEM_LABELS[system]||system,parts:record.parts,
              concepts:record.concepts.size,triangles:record.triangles,loaded,state};
          });
          const totalParts=atlas.parts.length;
          const loadedParts=rowsData.reduce((sum,row)=>sum+row.loaded,0);
          const fullSystems=rowsData.filter(row=>row.state==='loaded').length;
          summary.textContent=editionConfig.version+' · '+rowsData.length+' Quellsysteme/Gruppen · '+
            totalParts.toLocaleString('de-DE')+' Quell-Meshes · '+(atlas.concepts?.length||0).toLocaleString('de-DE')+
            ' Konzepte · '+(atlas.chunks?.length||0)+' Chunks · '+loadedParts.toLocaleString('de-DE')+
            ' Meshes im aktuellen Viewer-Lauf · '+fullSystems+'/'+rowsData.length+' vollständige System-Layer geladen.';
          const stateLabel={loaded:'Im 3D-Viewer geladen',partial:'Teilweise im 3D-Viewer',manifest:'Quellmanifest vorhanden · noch nicht im 3D-Viewer',missing:'Keine Meshes im Manifest'};
          rows.innerHTML=rowsData.map(row=>{
            const color=row.state==='loaded'?'#65d6a5':row.state==='partial'?'#f4c46d':row.state==='manifest'?'#82bce8':'#e98d96';
            return '<div data-atlas-coverage-row data-atlas-coverage-system="'+esc151(row.system)+'" data-source-count="'+row.parts+'" data-loaded-count="'+row.loaded+'" data-state="'+row.state+'" style="display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:8px;align-items:center;border-bottom:1px solid rgba(160,180,210,.12);padding:5px 0">'+
              '<span style="min-width:0;overflow-wrap:anywhere"><strong>'+esc151(row.label)+'</strong><span class="hdx-muted"> · '+row.parts.toLocaleString('de-DE')+' Quell-Meshes · '+row.concepts+' Konzepte</span></span>'+
              '<span style="color:'+color+';font-size:10px;text-align:right">'+esc151(stateLabel[row.state])+'</span>'+
              '<button type="button" class="hdx-btn" data-atlas-coverage-load="'+esc151(row.system)+'" data-atlas-coverage-edition="'+esc151(edition)+'" '+(row.parts===0||row.state==='loaded'?'disabled':'')+' aria-label="'+esc151((row.parts===0?'Keine Quell-Meshes für ':'3D-Layer laden: ')+row.label)+'">'+(row.state==='loaded'?'Geladen':row.parts===0?'Nicht verfügbar':'3D-Layer laden')+'</button></div>';
          }).join('');
          status.textContent='Quellmanifest erfolgreich geladen und edition-geprüft. Geometrie-/Chunk-SHA-Prüfung erfolgt erst beim tatsächlichen Systemladen.';
          return true;
        }catch(error){
          if(controller.signal.aborted)return false;
          status.textContent='Quellabdeckung konnte nicht geprüft werden: '+(error?.message||String(error));
          rows.textContent='';
          setStatus('Human-Atlas-Quellabdeckung konnte nicht geladen werden.','error');
          return false;
        }finally{
          if(atlasCoverageRequest===controller)atlasCoverageRequest=null;
          if(button.isConnected)button.disabled=false;
        }
      }

      async function populateHumanAtlasSystems(edition='male',preferredSystem=null){
        const select=root.querySelector('[data-human-atlas-system]');
        if(!select)return;
        try{
          const adapterUrl=anatomyAssetUrl('human-atlas-adapter.js');
          const adapter=await import(adapterUrl);
          const systems=adapter.HUMAN_ATLAS_EDITIONS[edition]?.systems||[];
          select.innerHTML=systems.map(system=>'<option value="'+esc151(system)+'">'+esc151(system)+'</option>').join('');
          select.value=preferredSystem&&systems.includes(preferredSystem)
            ?preferredSystem
            :(systems.includes('skeletal')?'skeletal':(systems[0]||''));
          const editionSelect=root.querySelector('[data-human-atlas-edition]');
          if(editionSelect)editionSelect.value=edition;
        }catch(error){
          setStatus('Human-Atlas-Systemliste konnte nicht geladen werden: '+(error.message||error),'error');
        }
      }

      const ATLAS_SYSTEM_DISPLAY_COLORS=Object.freeze({
        arterial:0xd85858,cardiac:0xc94f69,connective:0xc5a17e,digestive:0xd49a4e,
        endocrine:0x9a85d1,integumentary:0xe7b89b,lymphatic:0x55b98c,muscular:0xc76576,
        nervous:0xe0c14f,reproductive:0xd47eac,respiratory:0x62b9cb,sensory:0x9ebfe0,
        skeletal:0xe4ddc6,urinary:0x6da6cc,venous:0x527ec2,borrowed:0xb1a48e,
        brain:0xa48ad0,'donor-muscle':0xd98b9c,pregnancy:0xf0a9c7
      });
      function cloneAtlasMaterial(material){
        if(Array.isArray(material))return material.map(entry=>entry?.clone?.()||entry);
        return material?.clone?.()||material;
      }
      function atlasMaterialEntries(material){
        return Array.isArray(material)?material.filter(Boolean):(material?[material]:[]);
      }
      function getAtlasDisplayMaterial(item){
        if(!item?.mesh)return null;
        const source=item.baseMaterial||item.mesh.userData?.hdxBaseMaterial||item.mesh.material;
        if(!item.displayMaterial)item.displayMaterial=cloneAtlasMaterial(source);
        item.mesh.material=item.displayMaterial;
        return item.displayMaterial;
      }
      function applyAtlasLayerOpacity(state,system,opacity){
        const layer=state?.atlasLayers?.get(system);
        if(!layer)return false;
        const value=Math.max(0,Math.min(1,Number(opacity)));
        if(!Number.isFinite(value))return false;
        layer.opacity=value;
        const appliedMaterials=[];
        for(const item of layer.parts||[]){
          const display=getAtlasDisplayMaterial(item);
          for(const material of atlasMaterialEntries(display)){
            if(!material||!('opacity' in material))continue;
            material.opacity=value;
            material.transparent=value<.999;
            material.depthWrite=value>=.999;
            material.needsUpdate=true;
            appliedMaterials.push(material.opacity);
          }
        }
        const layerRoot=atlasLayerStateElement();
        layerRoot.dataset.atlasLayerOpacityState=JSON.stringify(Object.fromEntries(
          [...state.atlasLayers.entries()].map(([key,value])=>[key,Number((value.opacity??1).toFixed(2))])
        ));
        layerRoot.dataset.atlasLayerOpacityAudit=JSON.stringify({
          system,requestedOpacity:value,materialCount:appliedMaterials.length,
          minMaterialOpacity:appliedMaterials.length?Math.min(...appliedMaterials):null,
          maxMaterialOpacity:appliedMaterials.length?Math.max(...appliedMaterials):null
        });
        const slider=root.querySelector('[data-atlas-layer-opacity="'+CSS.escape(system)+'"]');
        const output=root.querySelector('[data-atlas-layer-opacity-value="'+CSS.escape(system)+'"]');
        if(slider)slider.value=String(value);
        if(output)output.textContent=Math.round(value*100)+'%';
        syncAtlasGlobalOpacityControl(state);
        state.requestRender?.();
        return true;
      }
      function syncAtlasGlobalOpacityControl(state){
        const layers=[...(state?.atlasLayers?.values?.()||[])];
        const slider=root.querySelector('[data-atlas-all-layer-opacity]');
        const output=root.querySelector('[data-atlas-all-layer-opacity-value]');
        if(!slider||!output)return;
        if(!layers.length){slider.value='1';output.textContent='100%';return;}
        const values=layers.map(layer=>Number.isFinite(layer.opacity)?layer.opacity:1);
        const first=values[0];
        const uniform=values.every(value=>Math.abs(value-first)<0.001);
        slider.value=String(first);
        output.textContent=uniform?Math.round(first*100)+'%':'Gemischt';
        slider.setAttribute('aria-valuetext',uniform?Math.round(first*100)+' Prozent':'Individuelle Layerwerte');
      }
      function applyAtlasAllLayerOpacity(state,opacity){
        if(!state?.atlasLayers?.size)return false;
        const value=Math.max(0,Math.min(1,Number(opacity)));
        if(!Number.isFinite(value))return false;
        for(const system of state.atlasLayers.keys())applyAtlasLayerOpacity(state,system,value);
        syncAtlasGlobalOpacityControl(state);
        const layerRoot=atlasLayerStateElement();
        layerRoot.dataset.atlasAllLayerOpacity=String(value);
        return true;
      }
      function applyAtlasDisplayPalette(state,mode='system'){
        if(!state)return false;
        if(!['system','pastel','contrast','neutral'].includes(mode))mode='system';
        clearAtlasPartSelection(state);
        const entries=new Map();
        for(const layer of state.atlasLayers?.values?.()||[]){
          for(const item of layer.parts||[])if(item?.mesh)entries.set(item.mesh.uuid,item);
        }
        for(const item of state.atlasParts||[])if(item?.mesh)entries.set(item.mesh.uuid,item);
        const usedSystems=new Set();
        for(const item of entries.values()){
          const mesh=item.mesh;
          const material=getAtlasDisplayMaterial(item);
          if(!material)continue;
          const system=String(item.part?.system||mesh.userData?.system||'other');
          const sourceColor=ATLAS_SYSTEM_DISPLAY_COLORS[system]||0xb5b9c4;
          const color=new THREE.Color(mode==='neutral'?0xc9a66b:sourceColor);
          if(mode==='pastel')color.lerp(new THREE.Color(0xffffff),.38);
          if(mode==='contrast')color.lerp(new THREE.Color(0x101827),.12);
          for(const entry of atlasMaterialEntries(material)){
            if(!entry?.color)continue;
            entry.color.copy(color);
            const opacity=state.atlasLayers?.get(system)?.opacity??1;
            if('opacity' in entry){
              entry.opacity=opacity;
              entry.transparent=opacity<.999;
              entry.depthWrite=opacity>=.999;
            }
            entry.needsUpdate=true;
          }
          mesh.userData.hdxDisplaySystem=system;
          usedSystems.add(system);
        }
        state.atlasPalette=mode;
        const layerRoot=atlasLayerStateElement();
        layerRoot.dataset.hdxAnatomyPalette=mode;
        layerRoot.dataset.hdxPaletteSystems=Array.from(usedSystems).sort().join(',');
        const picker=root.querySelector('[data-hdx-anatomy-palette]');
        if(picker)picker.value=mode;
        state.requestRender?.();
        return true;
      }

      function clearAtlasPartSelection(state){
        if(state?.atlasSelectedMesh){
          const selectedMaterial=state.atlasSelectedMesh.material;
          state.atlasSelectedMesh.material=state.atlasSelectedDisplayMaterial||state.atlasBaseMaterial;
          if(selectedMaterial&&selectedMaterial!==state.atlasSelectedDisplayMaterial&&selectedMaterial!==state.atlasBaseMaterial){
            selectedMaterial.dispose?.();
          }
          state.atlasSelectedMesh=null;
          state.atlasSelectedDisplayMaterial=null;
        }
        if(state)state.selectedAtlasPart=null;
      }
      function renderAtlasLayerPanel(state){
        const panel=root.querySelector('[data-atlas-layer-panel]');
        const list=root.querySelector('[data-atlas-layer-list]');
        const summary=root.querySelector('[data-atlas-layer-summary]');
        if(!panel||!list)return;
        const layers=[...(state?.atlasLayers||new Map()).entries()];
        const visibleCount=layers.filter(([,layer])=>layer.group.visible).length;
        panel.hidden=layers.length===0;
        list.innerHTML=layers.map(([system,layer])=>{
          const label=system.replace(/-/g,' ');
          const numericColor=ATLAS_SYSTEM_DISPLAY_COLORS[system]||0xb5b9c4;
          const colorHex='#'+numericColor.toString(16).padStart(6,'0');
          const opacity=Number.isFinite(layer.opacity)?layer.opacity:1;
          const provenance=state?.atlasEdition==='female'
            ?({
              borrowed:'Männliche BodyParts3D-Ergänzung · kein weiblicher Originalknochen',
              'donor-muscle':'Weibliche Visible-Human-Spenderquelle · separate Person',
              integumentary:'Weibliche HRA-Referenz · Körperoberfläche',
              pregnancy:'Plazenta-/Nabelschnur-Referenz · kein vollständiger Fetus',
            }[system]||'Weibliche Human-Reference-Atlas-Quelle · CC BY 4.0')
            :'Männliche BodyParts3D-Referenz · CC BY 4.0';
          return '<div class="hdx-row" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:7px 0;border-bottom:1px solid rgba(160,180,210,.12)"><label class="hdx-layer-label"><span class="hdx-system-color-dot" aria-hidden="true" style="background:'+colorHex+';color:'+colorHex+'"></span><span><strong>'+esc151(label)+' · '+layer.parts.length+' Meshes</strong><small class="hdx-muted" data-atlas-layer-provenance="'+esc151(system)+'" style="display:block;margin-top:3px;line-height:1.35">'+esc151(provenance)+'</small></span></label><input type="checkbox" data-atlas-layer-toggle="'+esc151(system)+'" '+(layer.group.visible?'checked':'')+' aria-label="'+esc151(label)+' Layer einblenden"><label style="grid-column:1 / -1;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;align-items:center"><span class="hdx-muted">Durchsichtigkeit</span><output data-atlas-layer-opacity-value="'+esc151(system)+'">'+Math.round(opacity*100)+'%</output><input style="grid-column:1 / -1;width:100%" type="range" min="0" max="1" step="0.05" value="'+opacity+'" data-atlas-layer-opacity="'+esc151(system)+'" aria-label="'+esc151(label)+' Durchsichtigkeit"></label></div>';
        }).join('');
        if(summary)summary.textContent=visibleCount+' von '+layers.length+' geladenen System-Layern sichtbar · Referenz: '+(state?.atlasEdition||'unbekannt')+' · gemeinsamer Quellstand: '+(state?.atlasSourceFrameKey||'nicht bestimmt')+'.';
        const layerRoot=atlasLayerStateElement();
        const geometryAudit=Object.fromEntries(layers.map(([system,layer])=>[system,{
          partCount:layer.partCount,
          vertexCount:layer.parts.reduce((sum,item)=>sum+(item.mesh.userData.vertexCount||0),0),
          triangleCount:layer.parts.reduce((sum,item)=>sum+(item.mesh.userData.triangleCount||0),0),
          bounds:layer.sourceBounds,
          transform:layer.sourceTransform
        }]));
        layerRoot.dataset.atlasLayerCount=String(layers.length);
        layerRoot.dataset.atlasLayerVisibleCount=String(visibleCount);
        layerRoot.dataset.atlasLayerSystems=layers.map(([system])=>system).sort().join(',');
        layerRoot.dataset.atlasSourceFrameKey=state?.atlasSourceFrameKey||'';
        layerRoot.dataset.atlasLayerGeometryAudit=JSON.stringify(geometryAudit);
        syncAtlasGlobalOpacityControl(state);
      }
      function setAtlasLayerVisibility(system,visible){
        const state=viewer;
        const layer=state?.atlasLayers?.get(system);
        if(!layer)return;
        layer.group.visible=!!visible;
        renderAtlasLayerPanel(state);
        setStatus((visible?'Eingeblendet: ':'Ausgeblendet: ')+system+' · '+state.atlasLayers.size+' geladene System-Layer.');
        state.requestRender?.();
      }
      function renderAtlasStructureList(query=''){
        const state=viewer;
        const tools=root.querySelector('[data-atlas-structure-tools]');
        const list=root.querySelector('[data-atlas-structure-list]');
        const count=root.querySelector('[data-atlas-structure-count]');
        const search=root.querySelector('[data-atlas-structure-search]');
        if(!tools||!list||!count||!state?.atlasParts?.length)return;
        tools.hidden=false;
        const conceptFor=part=>state.atlasConcepts?.get(part.conceptId)||null;
        const needle=String(query??search?.value??'').trim().toLocaleLowerCase();
        const matches=state.atlasParts.filter(entry=>{
          const p=entry.part, concept=conceptFor(p);
          return !needle||[p.name,p.id,p.conceptId,p.system,concept?.name].some(value=>String(value??'').toLocaleLowerCase().includes(needle));
        });
        const shown=matches.slice(0,100);
        count.textContent=matches.length+' Treffer von '+state.atlasParts.length+' Strukturen'+(matches.length>100?' (erste 100 angezeigt)':'');
        list.innerHTML=shown.map(entry=>{
          const concept=conceptFor(entry.part);
          const conceptLabel=concept?.name||'Quellkonzept ohne Namen';
          const conceptParts=Array.isArray(concept?.elements)?concept.elements.length:0;
          return '<div class="hdx-row" style="justify-content:space-between;gap:8px;margin:5px 0;padding:6px;border-bottom:1px solid rgba(160,180,210,.16)"><span class="hdx-muted" style="min-width:0;overflow-wrap:anywhere">'+esc151(entry.part.name)+' · Quell-ID: '+esc151(entry.part.id)+' · Quellkonzept-ID: '+esc151(entry.part.conceptId)+' · Konzept: '+esc151(conceptLabel)+' · Meshes im Konzept: '+conceptParts+'</span><span style="display:flex;gap:5px;flex-shrink:0"><button class="hdx-btn" data-atlas-part-select="'+esc151(entry.part.id)+'">Auswählen</button><button class="hdx-btn" data-atlas-part-isolate="'+esc151(entry.part.id)+'">Isolieren</button></span></div>';
        }).join('');
        if(!shown.length)list.innerHTML='<p class="hdx-muted">Keine passende Struktur im aktuellen 3D-Ladeverbund gefunden.</p>';
      }
      function renderAtlasConceptMembers(part,concept){
        const state=viewer;
        const panel=root.querySelector('[data-atlas-concept-members]');
        const title=root.querySelector('[data-atlas-concept-title]');
        const list=root.querySelector('[data-atlas-concept-member-list]');
        if(!panel||!title||!list)return;
        const elements=Array.isArray(concept?.elements)?concept.elements:[];
        if(!elements.length){panel.hidden=true;list.textContent='';return;}
        const metadata=state?.atlasPartMetadata||new Map();
        const loadedIds=new Set((state?.atlasParts||[]).map(item=>item.part.id));
        title.textContent='Quellkonzept-ID: '+part.conceptId+' · '+(concept.name||'Quellkonzept ohne Namen')+' · '+elements.length+' Meshes im Quellkonzept';
        list.innerHTML=elements.map(id=>{
          const member=metadata.get(id);
          const label=member?.name||'Name nicht im Manifest gefunden';
          const system=member?.system||'System nicht angegeben';
          const isLoaded=loadedIds.has(id);
          const status=isLoaded?'Im aktuellen 3D-Ladeverbund geladen':'Nicht im aktuellen 3D-Ladeverbund';
          const action=isLoaded
            ? '<button class="hdx-btn" data-atlas-member-select="'+esc151(id)+'">Mesh auswählen</button>'
            : '<button class="hdx-btn" data-atlas-member-load="'+esc151(id)+'" data-atlas-member-system="'+esc151(system)+'">Quellsystem laden & auswählen</button>';
          return '<div class="hdx-row" data-atlas-concept-member="'+esc151(id)+'" style="justify-content:space-between;gap:8px;padding:5px 0;border-bottom:1px solid rgba(160,180,210,.12)"><span class="hdx-muted" style="min-width:0;overflow-wrap:anywhere">'+esc151(label)+' · Quell-ID: '+esc151(id)+' · System: '+esc151(system)+' · '+status+'</span>'+action+'</div>';
        }).join('');
        panel.hidden=false;
      }
      function selectAtlasPart(partId,isolate=false){
        const state=viewer;
        const entry=state?.atlasParts?.find(item=>item.part.id===partId);
        if(!entry)return;
        clearAtlasPartSelection(state);
        state.selectedAtlasPart=partId;
        state.atlasSelectedMesh=entry.mesh;
        state.atlasSelectedDisplayMaterial=getAtlasDisplayMaterial(entry);
        state.atlasBaseMaterial=state.atlasSelectedDisplayMaterial;
        entry.mesh.material=cloneAtlasMaterial(state.atlasSelectedDisplayMaterial);
        const selectedMaterials=atlasMaterialEntries(entry.mesh.material);
        for(const material of selectedMaterials){
          if(material.emissive?.setHex){
            material.emissive.setHex(0x8a5a16);
            material.emissiveIntensity=.9;
          }
        }
        if(isolate){
          for(const [system,layer] of state.atlasLayers||[])layer.group.visible=system===state.atlasActiveLayer;
          state.atlasParts.forEach(item=>{item.mesh.visible=item.part.id===partId;});
          renderAtlasLayerPanel(state);
        }
        const selected=root.querySelector('[data-atlas-selected-structure]');
        const concept=state.atlasConcepts?.get(entry.part.conceptId);
        const conceptName=concept?.name||'Quellkonzept ohne Namen';
        const conceptParts=Array.isArray(concept?.elements)?concept.elements.length:0;
        if(selected)selected.textContent=(isolate?'Isoliert: ':'Ausgewählt: ')+entry.part.name+' · Quell-ID: '+entry.part.id+' · Quellkonzept-ID: '+entry.part.conceptId+' · Konzept: '+conceptName+' · Meshes im Konzept: '+conceptParts;
        renderAtlasConceptMembers(entry.part,concept);
        state.requestRender?.();
      }
      function showAllAtlasParts(){
        const state=viewer;
        if(!state?.atlasParts?.length)return;
        clearAtlasPartSelection(state);
        for(const layer of state.atlasLayers?.values()||[])layer.group.visible=true;
        state.atlasParts.forEach(item=>{item.mesh.visible=true;});
        renderAtlasLayerPanel(state);
        const search=root.querySelector('[data-atlas-structure-search]');
        if(search)search.value='';
        const selected=root.querySelector('[data-atlas-selected-structure]');
        if(selected)selected.textContent='Alle '+state.atlasParts.length+' Strukturen sind wieder eingeblendet. Keine Einzelstruktur ausgewählt.';
        const conceptPanel=root.querySelector('[data-atlas-concept-members]');
        if(conceptPanel)conceptPanel.hidden=true;
        renderAtlasStructureList('');
        state.requestRender?.();
      }

      async function loadAtlasConceptFocus(focus){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const state=viewer;
        if(state.atlasProfileBuild?.active){state.atlasProfileBuild.cancelled=true;state.atlasProfileBuildToken=(state.atlasProfileBuildToken||0)+1;}
        beginModelLoad(state);
        const edition=focus?.edition==='female'?'female':'male';
        const conceptIds=Array.isArray(focus?.conceptIds)?focus.conceptIds.filter(id=>typeof id==='string'&&id.trim()):[];
        if(!conceptIds.length){setStatus('Für diese Organansicht sind keine gültigen Quellkonzepte hinterlegt.','error');return;}
        if(state.request?.abort){try{state.request.abort();}catch(_){}}
        const requestId=(state.atlasLoadToken||0)+1;
        state.atlasLoadToken=requestId;
        const controller=new AbortController();
        state.request=controller;
        setStatus('⏳ Prüfe '+edition+' Human-Atlas und lade Quellkonzept '+conceptIds.join(', ')+' …');
        const info=root.querySelector('[data-model-info]');
        if(info)info.textContent='Das gepinnte Quellmanifest wird geprüft. Alle Mesh-Mitglieder des Organ-Konzepts werden über ihre tatsächlichen Quellsysteme geladen.';
        try{
          const adapterUrl=anatomyAssetUrl('human-atlas-adapter.js');
          const adapter=await import(adapterUrl);
          const integrityUrl=anatomyRepositoryAssetUrl('models/human-atlas/source-chunk-sha256.json');
          const integrityResponse=await fetch(integrityUrl,{cache:'no-cache',signal:controller.signal});
          if(!integrityResponse.ok)throw new Error('SHA-256-Prüfmanifest konnte nicht geladen werden ('+integrityResponse.status+').');
          const integrityManifest=await integrityResponse.json();
          const sourceBase='https://raw.githubusercontent.com/slorksmo/Human-Atlas/'+adapter.HUMAN_ATLAS_SOURCE_REVISION+'/public/models/';
          const manifestUrl=new URL(edition==='female'?'atlas-female.json':'atlas.json',sourceBase).href;
          const result=await adapter.loadHumanAtlasConcept({
            manifestUrl,assetBaseUrl:sourceBase,conceptIds,edition,integrityManifest,
            requireIntegrity:true,signal:controller.signal,
            onProgress:event=>{
              if(viewer!==state||state.disposed||state.atlasLoadToken!==requestId)return;
              if(event.stage==='manifest-ready')setStatus('Quellkonzept geprüft · '+event.partsTotal+' Mesh-Mitglieder · '+event.systems.length+' Quellsysteme.');
              else if(event.stage==='chunk-start')setStatus('⏳ Lade SHA-256-geprüften Chunk '+(event.chunksLoaded+1)+'/'+event.chunksTotal+' …');
              else if(event.stage==='part-ready'&&(event.partsLoaded===event.partsTotal||event.partsLoaded%25===0))setStatus('⏳ Dekodiere Organ-Meshes '+event.partsLoaded+'/'+event.partsTotal+' …');
            }
          });
          if(viewer!==state||state.disposed||state.atlasLoadToken!==requestId)return;
          const group=new THREE.Group();
          const conceptNames=result.concepts.map(concept=>concept.name).filter(Boolean);
          group.name='Human-Atlas '+edition+' · '+conceptNames.join(' + ');
          const systemMaterials=new Map();
          const atlasParts=[];
          for(const [index,item] of result.parts.entries()){
            const system=item.part.system||'other';
            let material=systemMaterials.get(system);
            if(!material){
              material=new THREE.MeshStandardMaterial({color:0xc9a66b,metalness:.1,roughness:.5,side:THREE.DoubleSide});
              systemMaterials.set(system,material);
            }
            const geometry=adapter.createHumanAtlasBufferGeometry(THREE,item.data,index);
            const mesh=new THREE.Mesh(geometry,material);
            mesh.name=item.part.name;
            mesh.userData={
              source:'Human-Atlas',
              sourceRevision:adapter.HUMAN_ATLAS_SOURCE_REVISION,
              edition:result.edition,
              partId:item.part.id,
              conceptId:item.part.conceptId,
              conceptFocusIds:result.conceptIds,
              system:item.part.system,
              triangleCount:item.data.triangleCount
            };
            group.add(mesh);
            atlasParts.push({part:item.part,mesh,baseMaterial:material});
          }
          resetAtlasLayerState(state);
          disposeCurrentObject(state);
          clearAtlasPartSelection(state);
          state.atlasParts=atlasParts;
          applyAtlasDisplayPalette(state,state.atlasPalette||'system');
          state.atlasConcepts=new Map((result.atlas?.concepts||[]).map(concept=>[concept.id,concept]));
          state.atlasPartMetadata=new Map((result.atlas?.parts||[]).map(part=>[part.id,part]));
          state.atlasFocusConceptIds=new Set(result.conceptIds);
          const conceptPanel=root.querySelector('[data-atlas-concept-members]');
          if(conceptPanel)conceptPanel.hidden=true;
          const tools=root.querySelector('[data-atlas-structure-tools]');
          if(tools)tools.hidden=false;
          const search=root.querySelector('[data-atlas-structure-search]');
          if(search)search.value='';
          const selected=root.querySelector('[data-atlas-selected-structure]');
          if(selected)selected.textContent='Organverbund geladen · '+result.parts.length+' Quell-Meshes · '+result.systems.length+' Systeme.';
          renderAtlasStructureList('');
          state.currentObject=group;
          state.scene.add(group);
          fitModel(group);
          state.currentMode='human-atlas';
          updateSourceAxisButtons(state);
          state.request=null;
          setStatus('✅ Quellengebundener Organ-Mesh-Verbund sichtbar und interaktiv geladen.','success');
          if(info){
            const overlapText=result.overlapPartIds?.length
              ?' · '+result.overlapPartIds.length+' überlappende Konzeptreferenz(en) dedupliziert'
              :'';
            info.textContent='Geladen: '+(focus.label||'Organverbund')+' · '+result.concepts.map(concept=>concept.name+' ('+concept.id+')').join(' + ')+' · '+result.partCount+' eindeutige Quell-Meshes · '+result.triangleCount.toLocaleString('de-DE')+' Dreiecke · '+result.chunkCount+' SHA-256-geprüfte Chunks · Quellsysteme: '+result.systems.join(', ')+overlapText+'. Quellrevision '+adapter.HUMAN_ATLAS_SOURCE_REVISION+'. Nicht mit der separaten 179-GLB-Knochenreferenz kreuzregistriert.';
          }
        }catch(error){
          if(viewer!==state||state.disposed||state.atlasLoadToken!==requestId)return;
          state.request=null;
          const detail=error?.message||'Unbekannter Human-Atlas-Konzeptfehler';
          setStatus('❌ Organ-Quellkonzept konnte nicht geladen werden: '+detail,'error');
          if(info)info.textContent='Es wurde kein unvollständiges Organmodell als erfolgreich angezeigt. Prüfe Quellmanifest, Konzeptmitgliedschaften und SHA-256-Prüfmanifest.';
          console.error('HalDo Human-Atlas concept load:',error);
        }
      }

      function updateAtlasProfileBuildUi({active=false,completed=0,total=15,message='',state='idle'}={}){
        const progress=root.querySelector('[data-atlas-profile-progress]');
        const status=root.querySelector('[data-atlas-profile-status]');
        const buildButtons=root.querySelectorAll('[data-human-atlas-build-male],[data-human-atlas-build-female]');
        const cancelButton=root.querySelector('[data-human-atlas-cancel-profile]');
        const editionSelect=root.querySelector('[data-human-atlas-edition]');
        const systemSelect=root.querySelector('[data-human-atlas-system]');
        const systemLoadButton=root.querySelector('[data-human-atlas-system-load]');
        if(progress){
          progress.hidden=state==='idle';
          progress.max=total;
          progress.value=completed;
        }
        if(status){
          status.textContent=message;
          status.dataset.state=state;
        }
        buildButtons.forEach(button=>{button.disabled=active;});
        if(cancelButton){
          cancelButton.hidden=!active;
          cancelButton.disabled=!active;
          cancelButton.textContent='Aufbau abbrechen';
        }
        if(editionSelect)editionSelect.disabled=active;
        if(systemSelect)systemSelect.disabled=active;
        if(systemLoadButton)systemLoadButton.disabled=active;
      }

      async function buildHumanAtlasProfile(edition='male'){
        const state=viewer;
        if(!state||!state.loader){
          setStatus('3D-Viewer ist noch nicht bereit.','error');
          return false;
        }
        if(state.atlasProfileBuild?.active)return false;
        beginModelLoad(state);
        const build={id:(state.atlasProfileBuildToken||0)+1,edition,active:true,cancelled:false,completed:0,total:0};
        state.atlasProfileBuildToken=build.id;
        state.atlasProfileBuild=build;
        updateAtlasProfileBuildUi({active:true,completed:0,total:15,message:'Prüfe die gepinnte Systemliste …',state:'running'});
        try{
          const adapterUrl=anatomyAssetUrl('human-atlas-adapter.js');
          const adapter=await import(adapterUrl);
          const editionConfig=adapter.HUMAN_ATLAS_EDITIONS[edition];
          if(!editionConfig||!Array.isArray(editionConfig.systems)||!editionConfig.systems.length){
            throw new Error('Für diese Referenz-Edition ist keine vollständige Systemliste verfügbar.');
          }
          const allEditionSystems=[...editionConfig.systems];
          const optionalSystems=edition==='female'?['pregnancy']:[];
          const systems=allEditionSystems.filter(system=>!optionalSystems.includes(system));
          if(edition==='male'&&allEditionSystems.length!==15){
            throw new Error('Das männliche Manifest muss exakt 15 Quellsysteme enthalten; gefunden: '+allEditionSystems.length+'.');
          }
          if(edition==='female'&&(
            allEditionSystems.length!==18||systems.length!==17||!allEditionSystems.includes('pregnancy')
          )){
            throw new Error('Die weibliche Referenz muss 18 Herkunftsgruppen mit 17 Basisgruppen und einer getrennten Schwangerschaftsgruppe enthalten.');
          }
          build.total=systems.length;
          // Skin is deliberately last so the full-body surface is searchable
          // after a successful profile build in either source edition.
          if(systems.includes('integumentary')){
            systems.splice(systems.indexOf('integumentary'),1);
            systems.push('integumentary');
          }
          // The female pregnancy reference is intentionally optional. If it
          // was loaded manually before this base-profile build, remove that
          // separate layer rather than misreport it as part of the 17 groups.
          if(state.atlasAssembly&&state.atlasEdition===edition){
            for(const optionalSystem of optionalSystems){
              const optionalLayer=state.atlasLayers.get(optionalSystem);
              if(optionalLayer){
                state.atlasAssembly.remove(optionalLayer.group);
                disposeObjectTree(optionalLayer.group);
                state.atlasLayers.delete(optionalSystem);
              }
            }
            renderAtlasLayerPanel(state);
          }
          await populateHumanAtlasSystems(edition);
          const systemSelect=root.querySelector('[data-human-atlas-system]');
          if(!systemSelect)throw new Error('Die Systemauswahl des Human-Atlas fehlt.');
          if(build.cancelled||state.atlasProfileBuildToken!==build.id)throw new Error('Profilaufbau abgebrochen.');
          for(const system of systems){
            if(build.cancelled||state.atlasProfileBuildToken!==build.id)throw new Error('Profilaufbau abgebrochen.');
            const existing=state.atlasLayers.get(system);
            if(existing&&state.atlasEdition===edition&&existing.sourceFrameKey===state.atlasSourceFrameKey){
              if(!Number.isInteger(existing.partCount)||existing.partCount<=0||existing.parts.length!==existing.partCount){
                throw new Error('Der vorhandene Layer '+system+' besitzt keine vollständige Mesh-Mitgliedschaft.');
              }
              build.completed++;
              updateAtlasProfileBuildUi({
                active:true,completed:build.completed,total:build.total,
                message:'Bereits geprüft: '+system+' · '+build.completed+'/'+build.total+' Systeme.',
                state:'running'
              });
              continue;
            }
            systemSelect.value=system;
            updateAtlasProfileBuildUi({
              active:true,completed:build.completed,total:build.total,
              message:'Lade '+system+' · System '+(build.completed+1)+'/'+build.total+' …',
              state:'running'
            });
            const loaded=await loadAtlasSystem();
            if(build.cancelled||state.atlasProfileBuildToken!==build.id)throw new Error('Profilaufbau abgebrochen.');
            const layer=state.atlasLayers.get(system);
            if(!loaded||!layer||layer.sourceFrameKey!==state.atlasSourceFrameKey||
              !Number.isInteger(layer.partCount)||layer.partCount<=0||layer.parts.length!==layer.partCount){
              throw new Error('Das System '+system+' wurde nicht vollständig und quellgebunden in die Körper-Assembly übernommen.');
            }
            build.completed++;
            updateAtlasProfileBuildUi({
              active:true,completed:build.completed,total:build.total,
              message:'Geprüft geladen: '+system+' · '+build.completed+'/'+build.total+' Systeme.',
              state:'running'
            });
          }
          const missing=systems.filter(system=>{
            const layer=state.atlasLayers.get(system);
            return !layer||layer.sourceFrameKey!==state.atlasSourceFrameKey||
              !Number.isInteger(layer.partCount)||layer.parts.length!==layer.partCount;
          });
          if(missing.length||state.atlasEdition!==edition||state.atlasLayers.size!==systems.length){
            throw new Error('Profilprüfung unvollständig. Fehlend oder inkonsistent: '+(missing.join(', ')||'Layer-Anzahl stimmt nicht')+'.');
          }
          // Reused layers do not change the active structure list while loading.
          // Make the full-body skin the final active layer in either edition,
          // even when that skin layer was already present before this build.
          const surfaceLayer=state.atlasLayers.get('integumentary');
          if(surfaceLayer){
            state.atlasActiveLayer='integumentary';
            state.atlasParts=surfaceLayer.parts;
          }
          showAllAtlasParts();
          const totalParts=systems.reduce((sum,system)=>sum+state.atlasLayers.get(system).partCount,0);
          const profileLabel=edition==='male'?'Männliches Referenzprofil':'Weibliches Referenz-Basisprofil';
          const groupLabel=edition==='male'?'Systeme':'Basisgruppen';
          const infoGroupLabel=edition==='male'?'Quellsysteme':'Basisgruppen';
          const provenanceNote=edition==='female'
            ?' Schwangerschaft (8 Meshes) bleibt eine optionale, separat ladbare Gruppe; borrowed (180 männlich abgeleitete Knochen) und donor-muscle (76 separate weibliche Spender-Meshes) bleiben getrennt.'
            :'';
          updateAtlasProfileBuildUi({
            active:false,completed:build.total,total:build.total,
            message:profileLabel+' geprüft · '+build.total+'/'+build.total+' '+groupLabel+' · '+totalParts.toLocaleString('de-DE')+' Quell-Meshes.'+provenanceNote,
            state:'complete'
          });
          setStatus('✅ '+profileLabel+' aufgebaut · '+build.total+'/'+build.total+' '+groupLabel+' · '+totalParts.toLocaleString('de-DE')+' Quell-Meshes.','success');
          const info=root.querySelector('[data-model-info]');
          if(info)info.textContent=profileLabel+' · '+build.total+' von '+build.total+' '+infoGroupLabel+' · '+totalParts.toLocaleString('de-DE')+' quellgebundene Meshes · gepinnte Revision '+adapter.HUMAN_ATLAS_SOURCE_REVISION+' · SHA-256 beim Laden geprüft. Layer bleiben im jeweiligen Editions-Quellrahmen; keine Kreuzregistrierung zum separaten 179-GLB-Skelett und keine klinische Vollständigkeitsfreigabe.'+provenanceNote;
          return true;
        }catch(error){
          const cancelled=build.cancelled||state.atlasProfileBuildToken!==build.id;
          const message=cancelled
            ?'Profilaufbau abgebrochen · '+build.completed+'/'+build.total+' Systeme geladen; der Teilstand bleibt sichtbar.'
            :'Profil unvollständig · '+build.completed+'/'+build.total+' Systeme abgeschlossen · '+(error?.message||'unbekannter Fehler');
          updateAtlasProfileBuildUi({
            active:false,completed:build.completed,total:build.total||15,
            message,state:cancelled?'cancelled':'failed'
          });
          if(viewer===state&&!state.disposed){
            setStatus((cancelled?'⚠️ ':'❌ ')+message,cancelled?'warning':'error');
            const info=root.querySelector('[data-model-info]');
            if(info)info.textContent=message+' Es wird kein vollständiges Profil gemeldet.';
          }
          console.error('HalDo Human-Atlas profile build:',error);
          return false;
        }finally{
          build.active=false;
          if(state.atlasProfileBuild===build)state.atlasProfileBuild=null;
        }
      }

      function cancelAtlasProfileBuild(){
        const state=viewer;
        const build=state?.atlasProfileBuild;
        if(!state||!build?.active)return false;
        build.cancelled=true;
        state.atlasLoadToken=(state.atlasLoadToken||0)+1;
        if(state.request?.abort){
          try{state.request.abort();}catch(_){}
        }
        const cancelButton=root.querySelector('[data-human-atlas-cancel-profile]');
        if(cancelButton){
          cancelButton.disabled=true;
          cancelButton.textContent='Abbruch läuft …';
        }
        setStatus('⚠️ Abbruch des Profilaufbaus angefordert …','warning');
        return true;
      }

      async function loadAtlasSystem(focusPartId=null){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return false;}
        const state=viewer;
        beginModelLoad(state);
        const edition=root.querySelector('[data-human-atlas-edition]')?.value||'male';
        const system=root.querySelector('[data-human-atlas-system]')?.value||'skeletal';
        if(state.request?.abort){try{state.request.abort();}catch(_){}}
        const requestId=(state.atlasLoadToken||0)+1;
        state.atlasLoadToken=requestId;
        const controller=new AbortController();
        state.request=controller;
        setStatus('⏳ Prüfe '+edition+' Human-Atlas und lade Organsystem '+system+' …');
        const info=root.querySelector('[data-model-info]');
        if(info)info.textContent='Manifest, Quellrevision und SHA-256-Prüfsummen werden geprüft. Das ausgewählte System wird chunkweise geladen.';
        try{
          const adapterUrl=anatomyAssetUrl('human-atlas-adapter.js');
          const adapter=await import(adapterUrl);
          const integrityUrl=anatomyRepositoryAssetUrl('models/human-atlas/source-chunk-sha256.json');
          const integrityResponse=await fetch(integrityUrl,{cache:'no-cache',signal:controller.signal});
          if(!integrityResponse.ok)throw new Error('SHA-256-Prüfmanifest konnte nicht geladen werden ('+integrityResponse.status+').');
          const integrityManifest=await integrityResponse.json();
          const sourceBase='https://raw.githubusercontent.com/slorksmo/Human-Atlas/'+adapter.HUMAN_ATLAS_SOURCE_REVISION+'/public/models/';
          const manifestUrl=new URL(edition==='female'?'atlas-female.json':'atlas.json',sourceBase).href;
          const result=await adapter.loadHumanAtlasSystem({
            manifestUrl,
            assetBaseUrl:sourceBase,
            system,
            integrityManifest,
            requireIntegrity:true,
            signal:controller.signal,
            onProgress:event=>{
              if(viewer!==state||state.disposed||state.atlasLoadToken!==requestId)return;
              if(event.stage==='manifest-ready')setStatus('Manifest geprüft · '+event.partsTotal+' Strukturen in '+event.chunksTotal+' Chunks.');
              else if(event.stage==='chunk-start')setStatus('⏳ Lade Chunk '+(event.chunkIndex+1)+' · '+event.chunksLoaded+'/'+event.chunksTotal+' …');
              else if(event.stage==='part-ready')setStatus('⏳ Dekodiere '+event.partsLoaded+'/'+event.partsTotal+' Strukturen …');
            }
          });
          if(viewer!==state||state.disposed||state.atlasLoadToken!==requestId)return false;
          const sourceFrameKey=[result.edition,adapter.HUMAN_ATLAS_SOURCE_REVISION,manifestUrl].join('|');
          if(state.atlasAssembly&&state.atlasEdition===result.edition&&state.atlasSourceFrameKey!==sourceFrameKey){
            throw new Error('Das neue System stammt nicht aus demselben gepinnten Quellmanifest/Koordinatenrahmen wie die bereits geladene Körper-Assembly.');
          }
          const group=new THREE.Group();
          group.name='Human-Atlas '+edition+' · '+system;
          group.userData={source:'Human-Atlas',edition:result.edition,sourceRevision:adapter.HUMAN_ATLAS_SOURCE_REVISION,sourceFrameKey,system};
          const material=new THREE.MeshStandardMaterial({color:0xc9a66b,metalness:.1,roughness:.5,side:THREE.DoubleSide});
          const atlasParts=[];
          for(const [index,item] of result.parts.entries()){
            const geometry=adapter.createHumanAtlasBufferGeometry(THREE,item.data,index);
            const mesh=new THREE.Mesh(geometry,material);
            mesh.name=item.part.name;
            mesh.userData={
              source:'Human-Atlas',
              sourceRevision:adapter.HUMAN_ATLAS_SOURCE_REVISION,
              edition:result.edition,
              partId:item.part.id,
              conceptId:item.part.conceptId,
              system:item.part.system,
              vertexCount:item.data.vertexCount,
              triangleCount:item.data.triangleCount
            };
            group.add(mesh);
            atlasParts.push({part:item.part,mesh,baseMaterial:material});
          }
          // Capture each layer's untransformed decoded-geometry bounds before it
          // enters the shared assembly. These are geometric source-frame diagnostics,
          // not an anatomical registration or fit claim.
          group.updateMatrixWorld(true);
          const sourceBox=new THREE.Box3().setFromObject(group);
          if(sourceBox.isEmpty())throw new Error('Das geladene Quellsystem enthält keine messbare 3D-Geometrie.');
          const sourceBounds={min:sourceBox.min.toArray(),max:sourceBox.max.toArray()};
          const sourceTransform={position:group.position.toArray(),rotation:[group.rotation.x,group.rotation.y,group.rotation.z],scale:group.scale.toArray()};
          // Keep all systems of one source edition inside a single assembly. The
          // source atlas already defines one prepared coordinate frame per edition;
          // independently fitting each system would destroy anatomical alignment.
          if(!state.atlasAssembly||state.atlasEdition!==result.edition){
            resetAtlasLayerState(state);
            disposeCurrentObject(state);
            state.atlasAssembly=new THREE.Group();
            state.atlasAssembly.name='Human-Atlas '+result.edition+' · gemeinsame Körperreferenz';
            state.atlasEdition=result.edition;
            state.atlasSourceFrameKey=sourceFrameKey;
            state.currentObject=state.atlasAssembly;
            state.scene.add(state.atlasAssembly);
          }
          const previousLayer=state.atlasLayers.get(system);
          if(previousLayer){
            state.atlasAssembly.remove(previousLayer.group);
            disposeObjectTree(previousLayer.group);
          }
          state.atlasAssembly.add(group);
          state.atlasLayers.set(system,{group,parts:atlasParts,partCount:result.partCount,sourceBounds,sourceTransform,sourceFrameKey,opacity:1});
          state.atlasActiveLayer=system;
          clearAtlasPartSelection(state);
          state.atlasParts=atlasParts;
          applyAtlasDisplayPalette(state,state.atlasPalette||'system');
          state.atlasConcepts=new Map((result.atlas?.concepts||[]).map(concept=>[concept.id,concept]));
          state.atlasPartMetadata=new Map((result.atlas?.parts||[]).map(part=>[part.id,part]));
          const conceptPanel=root.querySelector('[data-atlas-concept-members]');
          if(conceptPanel)conceptPanel.hidden=true;
          const tools=root.querySelector('[data-atlas-structure-tools]');
          if(tools)tools.hidden=false;
          const search=root.querySelector('[data-atlas-structure-search]');
          if(search)search.value='';
          const selected=root.querySelector('[data-atlas-selected-structure]');
          if(selected)selected.textContent='Keine Einzelstruktur ausgewählt.';
          renderAtlasLayerPanel(state);
          renderAtlasStructureList('');
          state.currentObject=state.atlasAssembly;
          state.currentMode='human-atlas';
          updateSourceAxisButtons(state);
          // Recompute the display transform from the raw shared source frame;
          // never accumulate per-layer fitting transforms.
          state.atlasAssembly.scale.set(1,1,1);
          state.atlasAssembly.position.set(0,0,0);
          state.atlasAssembly.updateMatrixWorld(true);
          fitModel(state.atlasAssembly);
          state.request=null;
          setStatus('✅ Human-Atlas-System sichtbar und interaktiv geladen · '+state.atlasLayers.size+' Layer im gemeinsamen Körper.','success');
          if(info)info.textContent='Human-Atlas '+edition+' · '+system+' · '+result.partCount+' Strukturen · '+result.triangleCount.toLocaleString('de-DE')+' Dreiecke · '+result.chunkCount+' geprüfte Chunks · SHA-256 verifiziert · '+state.atlasLayers.size+' System-Layer im gemeinsamen Körper · gemeinsamer Quellstand '+sourceFrameKey+'. Layer-Bounds und lokale Identitätstransforms sind separat protokolliert.';
          if(focusPartId){
            if(state.atlasParts.some(item=>item.part.id===focusPartId))selectAtlasPart(focusPartId,false);
            else setStatus('Quellmesh '+focusPartId+' wurde im geprüften System '+system+' nicht gefunden.','error');
          }
          return true;
        }catch(error){
          if(viewer!==state||state.disposed||state.atlasLoadToken!==requestId)return false;
          state.request=null;
          const detail=error?.message||'Unbekannter Human-Atlas-Systemfehler';
          setStatus('❌ Human-Atlas-System konnte nicht geladen werden: '+detail,'error');
          if(info)info.textContent='Die bisherige GLB-Auswahl bleibt verfügbar. Prüfe Quellzugriff, SHA-256-Prüfmanifest und Chunk-Pfade.';
          console.error('HalDo Human-Atlas system load:',error);
          return false;
        }
      }

      function fitModel(object){
        const v=viewer;if(!v)return;
        const box=new THREE.Box3().setFromObject(object);
        const size=box.getSize(new THREE.Vector3());
        const center=box.getCenter(new THREE.Vector3());
        const maxDim=Math.max(size.x,size.y,size.z);
        if(!Number.isFinite(maxDim)||maxDim<=0)throw new Error('Das GLB enthält keine sichtbare Geometrie.');
        const scale=2.65/maxDim;
        object.scale.setScalar(scale);
        object.position.set(-center.x*scale,-center.y*scale,-center.z*scale);
        const fittedMax=2.65;
        const distance=fittedMax/(2*Math.tan(THREE.MathUtils.degToRad(v.camera.fov/2)))*1.65;
        v.camera.position.set(0,.12,distance);
        v.camera.near=Math.max(.001,distance/300);v.camera.far=Math.max(100,distance*100);
        v.camera.updateProjectionMatrix();
        if(v.controls){v.controls.target.set(0,0,0);v.controls.minDistance=Math.max(.2,distance*.18);v.controls.maxDistance=Math.max(20,distance*15);v.controls.update();}
        v.baseCamera={position:v.camera.position.clone(),target:v.controls?v.controls.target.clone():new THREE.Vector3()};
        v.requestRender?.();
      }
function fitCameraOnly(object){
        const v=viewer;if(!v)return;
        const box=new THREE.Box3().setFromObject(object);
        const size=box.getSize(new THREE.Vector3());
        const center=box.getCenter(new THREE.Vector3());
        const maxDim=Math.max(size.x,size.y,size.z);
        if(!Number.isFinite(maxDim)||maxDim<=0)throw new Error('Die Quell-Meshes enthalten keine sichtbare Geometrie.');
        v.camera.up.set(0,1,0);
        const distance=(maxDim/(2*Math.tan(THREE.MathUtils.degToRad(v.camera.fov/2))))*1.65;
        v.camera.position.set(center.x,center.y,center.z+distance);
        v.camera.near=Math.max(.001,distance/300);
        v.camera.far=Math.max(100,distance*100);
        v.camera.lookAt(center);
        v.camera.updateProjectionMatrix();
        if(v.controls){
          v.controls.target.copy(center);
          v.controls.minDistance=Math.max(.2,distance*.18);
          v.controls.maxDistance=Math.max(20,distance*15);
          v.controls.update();
        }
        v.baseCamera={position:v.camera.position.clone(),target:v.controls?v.controls.target.clone():center.clone()};
        v.requestRender?.();
        return {min:box.min.toArray(),max:box.max.toArray(),center:center.toArray(),size:size.toArray()};
      }

      // Camera-only inspection directions in unchanged GLB source axes (not anatomical labels).
      function updateSourceAxisButtons(v){
        const enabled=!!v&&v.currentMode==='source-space-region'&&!!v.currentObject;
        root.querySelectorAll('[data-source-axis]').forEach(button=>{button.disabled=!enabled;});
      }

      function viewSourceAxis(axis){
        const v=viewer;
        if(!v||v.currentMode!=='source-space-region'||!v.currentObject){
          setStatus('Quellachsenansichten sind nur im unveränderten Becken-Quellraum verfügbar.','error');
          return;
        }
        const views={
          '+X':{direction:[1,0,0],up:[0,1,0]},
          '-X':{direction:[-1,0,0],up:[0,1,0]},
          '+Y':{direction:[0,1,0],up:[0,0,1]},
          '-Y':{direction:[0,-1,0],up:[0,0,1]},
          '+Z':{direction:[0,0,1],up:[0,1,0]},
          '-Z':{direction:[0,0,-1],up:[0,1,0]}
        };
        const view=views[axis];
        if(!view){setStatus('Unbekannte Quellachsenansicht: '+axis,'error');return;}
        const bounds=new THREE.Box3().setFromObject(v.currentObject);
        const size=bounds.getSize(new THREE.Vector3());
        const center=bounds.getCenter(new THREE.Vector3());
        const maxDim=Math.max(size.x,size.y,size.z);
        if(!Number.isFinite(maxDim)||maxDim<=0){setStatus('Quell-Meshes besitzen keine messbare Geometrie.','error');return;}
        const distance=(maxDim/(2*Math.tan(THREE.MathUtils.degToRad(v.camera.fov/2))))*1.65;
        const direction=new THREE.Vector3(...view.direction).normalize();
        v.camera.up.set(...view.up).normalize();
        v.camera.position.copy(center).addScaledVector(direction,distance);
        v.camera.near=Math.max(.001,distance/300);
        v.camera.far=Math.max(100,distance*100);
        v.camera.lookAt(center);
        v.camera.updateProjectionMatrix();
        v.camera.updateMatrixWorld(true);
        if(v.controls){
          v.controls.target.copy(center);
          v.controls.minDistance=Math.max(.2,distance*.18);
          v.controls.maxDistance=Math.max(20,distance*15);
          v.controls.update();
        }
        v.baseCamera={position:v.camera.position.clone(),target:v.controls?v.controls.target.clone():center.clone()};
        const host=v.host&&v.host.isConnected?v.host:root.querySelector('[data-anatomy-view]');
        if(host){
          host.dataset.haldoSourceView=axis;
          host.dataset.haldoCameraOnly='true';
        }
        v.requestRender?.();
        setStatus('Kameraansicht Quellachse '+axis+' · Original-Meshes und Quelltransforms unverändert.');
      }

      function beginModelLoad(v){
        if(!v)return 0;
        const token=(v.loadToken||0)+1;
        v.loadToken=token;
        if(v.request?.abort){try{v.request.abort();}catch(_){}}
        v.request=null;
        (v.regionRequests||[]).forEach(request=>{try{request?.abort?.();}catch(_){}});
        v.regionRequests=[];
        if(v.currentMode==='source-space-region')v.currentMode='loading';
        clearLandmarkMarkers(v);
        v.landmarkDrafts=[];
        v.landmarkPicking=false;
        v.activeLandmarkId=null;
        updateLandmarkPanel(v);
        const landmarkPanel=root.querySelector('[data-landmark-panel]');
        if(landmarkPanel)landmarkPanel.hidden=true;
        updateSourceAxisButtons(v);
        return token;
      }

      async function loadSourceSpaceRegion(regionId){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const v=viewer;
        const region=sourceSpaceRegions[regionId];
        if(!region){setStatus('Unbekannte Quellraum-Prüfung.','error');return;}
        const token=beginModelLoad(v);
        v.atlasLoadToken=(v.atlasLoadToken||0)+1;
        if(v.atlasProfileBuild?.active){v.atlasProfileBuild.cancelled=true;v.atlasProfileBuildToken=(v.atlasProfileBuildToken||0)+1;}
        clearLandmarkMarkers(v);
        v.landmarkDrafts=[];
        v.landmarkPicking=false;
        v.activeLandmarkId=null;
        updateLandmarkPanel(v);
        const info=root.querySelector('[data-model-info]');
        const host=root.querySelector('[data-anatomy-view]');
        const landmarkPanel=root.querySelector('[data-landmark-panel]');
        if(landmarkPanel)landmarkPanel.hidden=true;
        updateSourceAxisButtons(v);
        setStatus('⏳ Lade originale Becken-GLBs in ihren vorhandenen Quellkoordinaten …');
        if(info)info.textContent='Die vier Quelldateien werden ohne individuelles Zentrieren, Skalieren oder Verschieben geladen.';
        const settled=await Promise.allSettled(region.parts.map(part=>new Promise((resolve,reject)=>{
          const request=v.loader.load(anatomyRootAssetUrl(part.path),gltf=>resolve({part,gltf}),undefined,reject);
          if(request?.abort)v.regionRequests.push(request);
        })));
        const fulfilled=settled.filter(result=>result.status==='fulfilled').map(result=>result.value);
        if(viewer!==v||v.disposed||token!==v.loadToken||!root.isConnected){
          fulfilled.forEach(item=>disposeObjectTree(item.gltf.scene));
          return;
        }
        v.regionRequests=[];
        const rejected=settled.filter(result=>result.status==='rejected');
        if(rejected.length){
          fulfilled.forEach(item=>disposeObjectTree(item.gltf.scene));
          const reasons=rejected.map(result=>result.reason?.message||'GLB-Ladefehler').join('; ');
          setStatus('❌ Quellraum-Prüfung unvollständig: '+rejected.length+' Datei(en) konnten nicht geladen werden. '+reasons,'error');
          if(info)info.textContent='Es wurde keine Teilgruppe angezeigt. Prüfe Dateipfade, Netzwerk und Draco-Unterstützung.';
          return;
        }
        const group=new THREE.Group();
        group.name=region.label;
        group.userData.haldoSourceSpaceEvidence={
          regionId:region.id,
          profileId:region.profileId,
          registrationStatus:region.registrationStatus,
          anatomicalApproval:false,
          transformComputed:false,
          parts:[]
        };
        fulfilled.forEach(({part,gltf})=>{
          const object=gltf.scene;
          object.name=part.label;
          object.userData=object.userData||{};
          object.userData.haldoSourcePath=part.path;
          object.userData.haldoSourcePartId=part.id;
          object.traverse(child=>{
            if(!child.isMesh)return;
            child.frustumCulled=false;
            const materials=Array.isArray(child.material)?child.material:[child.material];
            materials.forEach(mat=>{if(mat){mat.side=THREE.DoubleSide;mat.needsUpdate=true;}});
          });
          // Preserve and publish every original node-local transform before adding the scene
          // to an identity group. No anatomy or registration transform is applied here.
          const nodeTransforms=[];
          object.traverse(node=>{
            node.updateMatrix();
            // GLTFLoader normalizes display names (for example "Hip bone.r"
            // becomes "Hip_boner"). Keep the actual glTF node index and the
            // original JSON name so source provenance is not inferred from a
            // presentation-only Object3D.name value.
            // GLTFLoader can associate a source node with a parent Object3D
            // rather than the descendant mesh currently visited by traverse().
            // Walk upward to the nearest mapped glTF node and read its original
            // JSON definition; never infer provenance from normalized display names.
            let sourceNodeObject=node;
            let sourceNodeAssociation=null;
            while(sourceNodeObject){
              sourceNodeAssociation=gltf.parser?.associations?.get(sourceNodeObject)||null;
              if(sourceNodeAssociation?.type==='nodes'&&Number.isInteger(sourceNodeAssociation.index))break;
              if(sourceNodeObject===object)break;
              sourceNodeObject=sourceNodeObject.parent;
            }
            const sourceNodeIndex=sourceNodeAssociation?.type==='nodes'&&Number.isInteger(sourceNodeAssociation.index)
              ?sourceNodeAssociation.index:null;
            const sourceNodeDefinition=sourceNodeIndex!==null?gltf.parser?.json?.nodes?.[sourceNodeIndex]||null:null;
            // Bind the published TRS/matrix to the actual source-node Object3D,
            // not an arbitrary descendant mesh. This keeps the original node
            // transform (including mirrored source nodes) auditable.
            const sourceTransformObject=sourceNodeIndex!==null?sourceNodeObject:node;
            sourceTransformObject.updateMatrix();
            nodeTransforms.push({
              name:node.name||'unnamed-node',
              sourceNodeIndex,
              sourceNodeName:sourceNodeDefinition?.name||null,
              position:sourceTransformObject.position.toArray(),
              quaternion:sourceTransformObject.quaternion.toArray(),
              scale:sourceTransformObject.scale.toArray(),
              matrix:sourceTransformObject.matrix.toArray()
            });
          });
          group.userData.haldoSourceSpaceEvidence.parts.push({
            id:part.id,path:part.path,gitBlobSha:part.gitBlobSha,
            provenance:part.provenance||null,nodeTransforms
          });
          // Adding to an identity group preserves each imported scene's source-space transforms.
          group.add(object);
        });
        disposeCurrentObject(v);
        resetAtlasLayerState(v);
        v.currentObject=group;
        v.currentMode='source-space-region';
        v.scene.add(group);
        if(host){
          host.dataset.haldoSourceMode='source-space-region';
          host.dataset.haldoSourcePartCount=String(region.parts.length);
          host.dataset.haldoSourceView='camera-fit';
          host.dataset.haldoCameraOnly='true';
          host.dataset.haldoSourceRegistrationStatus='not-registered';
          host.dataset.haldoSourceAnatomicalApproval='false';
          host.dataset.haldoSourceTransformSnapshot=JSON.stringify(group.userData.haldoSourceSpaceEvidence.parts);
          host.dataset.haldoAnnotationMarkerCount='0';
        }
        try{
          const bounds=fitCameraOnly(group);
          updateSourceAxisButtons(v);
          setStatus('Quellraum-Vorschau geladen: '+region.parts.length+' originale GLB-Dateien; Mesh-Transforms unverändert. NICHT REGISTRIERT · KEINE ANATOMISCHE FREIGABE.','success');
          if(info)info.textContent='Becken-Quellraum · '+region.parts.map(part=>part.label).join(' · ')+'. Kamera-Fit nur für die Gesamtansicht; keine Mesh-Position, Rotation oder Skalierung wurde geändert. Bounding-Box (Quellkoordinaten): min '+bounds.min.map(n=>n.toFixed(4)).join(', ')+' · max '+bounds.max.map(n=>n.toFixed(4)).join(', ')+'. Landmarken, Gelenkflächen und Artikulation sind noch nicht geprüft.';
        }catch(err){
          setStatus('❌ Quell-Meshes geladen, aber Kamera-Fit fehlgeschlagen: '+(err.message||err),'error');
          updateSourceAxisButtons(v);
          if(info)info.textContent='Die Quell-Meshes blieben unverändert. Kamera-Fit konnte nicht abgeschlossen werden.';
        }
      }

      // Annotation markers are scene overlays at the exact Raycast point; source GLBs are untouched.
      function clearLandmarkMarkers(v,landmarkId=null){
        if(!v)return;
        const keep=[];
        for(const marker of v.landmarkMarkers||[]){
          if(landmarkId&&marker.userData?.haldoLandmarkId!==landmarkId){keep.push(marker);continue;}
          v.scene?.remove(marker);
          marker.geometry?.dispose?.();
          marker.material?.dispose?.();
        }
        v.landmarkMarkers=keep;
        const host=root.querySelector('[data-anatomy-view]');
        if(host)host.dataset.haldoAnnotationMarkerCount=String(keep.length);
      }

      function addLandmarkMarker(v,record){
        clearLandmarkMarkers(v,record.landmarkId);
        const bounds=new THREE.Box3().setFromObject(v.currentObject);
        const extent=bounds.getSize(new THREE.Vector3()).length();
        const radius=Math.max(extent*.003,.0005);
        const marker=new THREE.Mesh(
          new THREE.SphereGeometry(radius,12,10),
          new THREE.MeshBasicMaterial({color:0xffd45c,depthTest:true,depthWrite:false})
        );
        marker.name='HalDo unreviewed landmark annotation marker';
        marker.position.fromArray(record.sourcePosition);
        marker.userData.haldoAnnotationOnly=true;
        marker.userData.haldoLandmarkId=record.landmarkId;
        marker.renderOrder=10;
        v.scene.add(marker);
        v.landmarkMarkers.push(marker);
        const host=root.querySelector('[data-anatomy-view]');
        if(host)host.dataset.haldoAnnotationMarkerCount=String(v.landmarkMarkers.length);
        v.requestRender?.();
      }

      function updateLandmarkPanel(v){
        const status=root.querySelector('[data-landmark-status]');
        const summary=root.querySelector('[data-landmark-summary]');
        const exportButton=root.querySelector('[data-landmark-export]');
        const drafts=v?.landmarkDrafts||[];
        if(exportButton)exportButton.disabled=drafts.length===0;
        if(summary){
          summary.textContent=drafts.length
            ?drafts.map(item=>item.landmarkId+' · '+item.sourcePartId+' · ['+item.sourcePosition.map(n=>Number(n).toPrecision(8)).join(', ')+'] · ungeprüft').join('\n')
            :'0 ungeprüfte Landmarken';
        }
        if(status&&!v?.landmarkPicking&&drafts.length===0)status.textContent='Noch keine Landmarken erfasst. Die Auswahl ist kein anatomischer Nachweis.';
      }

      function setLandmarkStatus(message){
        const status=root.querySelector('[data-landmark-status]');
        if(status)status.textContent=message;
      }

      function captureLandmarkFromCanvas(event,v){
        if(!v||v.disposed||v.currentMode!=='source-space-region'||!v.landmarkPicking||!v.activeLandmarkId)return;
        const candidate=landmarkCandidates.find(item=>item.id===v.activeLandmarkId);
        if(!candidate)return;
        if(!candidate.captureEnabled){setLandmarkStatus('Dieser Eintrag ist eine Oberflächenregion ohne freigegebene Einzelpunktdefinition. Es wurde nichts erfasst.');return;}
        const canvas=v.renderer?.domElement;
        if(!canvas||!v.currentObject)return;
        const rect=canvas.getBoundingClientRect();
        if(rect.width<=0||rect.height<=0)return;
        const pointer=new THREE.Vector2(
          ((event.clientX-rect.left)/rect.width)*2-1,
          -((event.clientY-rect.top)/rect.height)*2+1
        );
        v.currentObject.updateMatrixWorld(true);
        const raycaster=new THREE.Raycaster();
        raycaster.setFromCamera(pointer,v.camera);
        const hit=raycaster.intersectObject(v.currentObject,true).find(item=>item.object?.isMesh);
        if(!hit){
          setLandmarkStatus('Kein Mesh an dieser Stelle getroffen. Bitte direkt auf die sichtbare Oberfläche klicken; die Erfassung bleibt scharfgestellt.');
          return;
        }
        const face=hit.face||null;
        const positionAttribute=hit.object.geometry?.getAttribute('position');
        if(!face||!positionAttribute||![face.a,face.b,face.c].every(index=>Number.isInteger(index)&&index>=0&&index<positionAttribute.count)){
          setLandmarkStatus('Der Treffer enthält kein vollständig nachvollziehbares Dreieck. Es wurde nichts gespeichert.');
          return;
        }
        let sourceNode=hit.object;
        while(sourceNode&&!sourceNode.userData?.haldoSourcePartId)sourceNode=sourceNode.parent;
        const sourcePartId=sourceNode?.userData?.haldoSourcePartId;
        if(sourcePartId!==candidate.sourcePartId){
          const expected=sourceSpaceRegions.adult_male_pelvis.parts.find(part=>part.id===candidate.sourcePartId);
          setLandmarkStatus('Falsches Quell-Mesh: Dieser Kandidat muss am '+(expected?.label||candidate.sourcePartId)+' erfasst werden. Es wurde nichts gespeichert.');
          return;
        }
        const sourcePart=sourceSpaceRegions.adult_male_pelvis.parts.find(part=>part.id===sourcePartId);
        if(!sourcePart){
          setLandmarkStatus('Quellzuordnung fehlt. Es wurde nichts gespeichert.');
          return;
        }
        hit.object.updateMatrixWorld(true);
        v.camera.updateMatrixWorld(true);
        const sourcePosition=hit.point.toArray();
        const meshLocalVector=hit.object.worldToLocal(hit.point.clone());
        const meshLocalPosition=meshLocalVector.toArray();
        const vertexVector=index=>new THREE.Vector3().fromBufferAttribute(positionAttribute,index);
        const triangleVectors=[vertexVector(face.a),vertexVector(face.b),vertexVector(face.c)];
        const triangleVertexPositionsLocal=triangleVectors.map(vertex=>vertex.toArray());
        const [va,vb,vc]=triangleVectors;
        // Keep barycentric weights in the exact stored vertex order [a,b,c].
        const edgeAB=vb.clone().sub(va);
        const edgeAC=vc.clone().sub(va);
        const offset=meshLocalVector.clone().sub(va);
        const dot00=edgeAB.dot(edgeAB),dot01=edgeAB.dot(edgeAC),dot02=edgeAB.dot(offset);
        const dot11=edgeAC.dot(edgeAC),dot12=edgeAC.dot(offset);
        const denominator=dot00*dot11-dot01*dot01;
        if(!Number.isFinite(denominator)||Math.abs(denominator)<1e-14){
          setLandmarkStatus('Der getroffene Dreiecksbereich ist degeneriert. Es wurde kein Punkt gespeichert.');
          return;
        }
        const baryB=(dot00*dot12-dot01*dot02)/denominator;
        const baryC=(dot11*dot02-dot01*dot12)/denominator;
        const triangleBarycentric=[1-baryB-baryC,baryB,baryC];
        if(!triangleBarycentric.every(Number.isFinite)){
          setLandmarkStatus('Die baryzentrische Dreieckszuordnung ist nicht endlich. Es wurde nichts gespeichert.');
          return;
        }
        const worldNormal=face.normal.clone().applyMatrix3(new THREE.Matrix3().getNormalMatrix(hit.object.matrixWorld)).normalize().toArray();
        const cameraPositionWorld=v.camera.getWorldPosition(new THREE.Vector3()).toArray();
        const cameraQuaternionWorld=v.camera.getWorldQuaternion(new THREE.Quaternion()).toArray();
        const controlsTargetWorld=v.controls?v.controls.target.toArray():null;
        const pickEvidence={
          pointerNdc:[pointer.x,pointer.y],
          pointerOffsetPx:[event.clientX-rect.left,event.clientY-rect.top],
          viewportSizePx:[rect.width,rect.height],
          rayOriginWorld:raycaster.ray.origin.toArray(),
          rayDirectionWorld:raycaster.ray.direction.toArray(),
          cameraPositionWorld,
          cameraQuaternionWorld,
          cameraProjectionMatrix:v.camera.projectionMatrix.toArray(),
          controlsTargetWorld
        };
        const record={
          landmarkId:candidate.id,
          label:candidate.label,
          landmarkProtocolId,
          definitionId:candidate.definitionId,
          candidateType:candidate.candidateType,
          operationalDefinition:candidate.operationalDefinition,
          sourcePartId:sourcePart.id,
          sourceProvenance:sourcePart.provenance||null,
          geometryProvenanceStatus:sourcePart.provenance?.status||'not-explicitly-mirrored-in-glb-extras',
          sourcePath:sourcePart.path,
          gitBlobSha:sourcePart.gitBlobSha,
          coordinateFrame:'adult_male_glb_source_space_after_original_node_hierarchy',
          sourcePosition,
          meshLocalPosition,
          meshMatrixWorld:hit.object.matrixWorld.toArray(),
          meshName:hit.object.name||'unnamed-mesh',
          triangleIndex:Number.isInteger(hit.faceIndex)?hit.faceIndex:null,
          triangleVertexIndices:[face.a,face.b,face.c],
          triangleVertexPositionsLocal,
          triangleBarycentric,
          geometryPositionCount:positionAttribute.count,
          geometryIndexCount:hit.object.geometry.index?.count||0,
          pickEvidence,
          hitDistance:hit.distance,
          surfaceNormalSource:worldNormal,
          capturedAt:new Date().toISOString(),
          reviewStatus:'unreviewed',
          anatomicalConfirmation:false
        };
        v.landmarkDrafts=(v.landmarkDrafts||[]).filter(item=>item.landmarkId!==candidate.id);
        v.landmarkDrafts.push(record);
        addLandmarkMarker(v,record);
        v.landmarkPicking=false;
        v.activeLandmarkId=null;
        updateLandmarkPanel(v);
        setLandmarkStatus('Quellpunkt erfasst: '+candidate.label+'. Die Koordinate ist unverändert aus dem Raycast übernommen und bleibt UNGEPRÜFT. Noch keine anatomische Bestätigung.');
      }

      function exportLandmarkDrafts(v){
        if(!v||!v.landmarkDrafts?.length)return;
        const region=sourceSpaceRegions.adult_male_pelvis;
        const payload={
          schemaVersion:1,
          landmarkProtocolId,
          createdAt:new Date().toISOString(),
          profileId:region.profileId,
          regionId:region.id,
          coordinateFrame:'adult_male_glb_source_space_after_original_node_hierarchy',
          registrationStatus:'not-registered',
          anatomicalApproval:false,
          transformComputed:false,
          reviewStatus:'unreviewed',
          sources:region.parts.map(part=>({id:part.id,path:part.path,gitBlobSha:part.gitBlobSha,provenance:part.provenance||null})),
          points:v.landmarkDrafts
        };
        const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
        const url=URL.createObjectURL(blob);
        const link=document.createElement('a');
        link.href=url;
        link.download='HalDo-Becken-Landmarken-Entwurf-ungeprueft.json';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),1000);
        setLandmarkStatus('JSON-Entwurf exportiert. Alle Punkte bleiben ungeprüft; es wurde keine Registrierung berechnet.');
      }

            function loadModel(url,objectUrl=false){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const v=viewer;
        if(v.atlasProfileBuild?.active){v.atlasProfileBuild.cancelled=true;v.atlasProfileBuildToken=(v.atlasProfileBuildToken||0)+1;}
        beginModelLoad(v);
        v.currentMode='loading';
        v.atlasLoadToken=(v.atlasLoadToken||0)+1;
        v.atlasParts=[];
        clearAtlasPartSelection(v);
        const atlasTools=root.querySelector('[data-atlas-structure-tools]');
        if(atlasTools)atlasTools.hidden=true;
        if(v.request&&v.request.abort){try{v.request.abort();}catch(_){}}
        setStatus('⏳ Lade 3D-Modell: '+(objectUrl?'lokale Datei':url)+' …');
        const info=root.querySelector('[data-model-info]');
        const modelHost=root.querySelector('[data-anatomy-view]');
        if(modelHost){
          delete modelHost.dataset.haldoModelSource;
          delete modelHost.dataset.haldoModelMeshCount;
          delete modelHost.dataset.haldoModelSkinnedMeshCount;
          delete modelHost.dataset.haldoModelSkinJointCount;
          modelHost.dataset.haldoModelLoadState='loading';
        }
        if(info)info.textContent='Ladevorgang läuft. Bei einem Fehler wird die konkrete Ursache angezeigt.';
        let settled=false;
        const timeout=setTimeout(()=>{if(!settled&&viewer===v&&!v.disposed)setStatus('Zeitüberschreitung beim Laden. Bitte Modellpfad/CDN und Netzwerk prüfen.','error');},30000);
        v.request=v.loader.load(url,gltf=>{
          settled=true;clearTimeout(timeout);
          if(viewer!==v||v.disposed||!root.isConnected){if(objectUrl)URL.revokeObjectURL(url);return;}
          try{
            const object=gltf.scene;
            let meshCount=0,skinnedMeshCount=0,skinJointCount=0;
            object.traverse(child=>{
              if(!child.isMesh)return;
              meshCount++;
              if(child.isSkinnedMesh){
                skinnedMeshCount++;
                skinJointCount=Math.max(skinJointCount,child.skeleton?.bones?.length||0);
              }
              child.frustumCulled=false;
              const materials=Array.isArray(child.material)?child.material:[child.material];
              materials.forEach(mat=>{if(mat){mat.side=THREE.DoubleSide;mat.needsUpdate=true;}});
            });
            if(!meshCount)throw new Error('Das GLB enthält kein sichtbares Mesh.');
            resetAtlasLayerState(v);
            disposeCurrentObject(v);
            v.currentObject=object;v.scene.add(object);fitModel(object);
            v.currentMode='single-model';
            updateSourceAxisButtons(v);
            if(modelHost){
              modelHost.dataset.haldoModelSource=objectUrl?'local-file':url;
              modelHost.dataset.haldoModelMeshCount=String(meshCount);
              modelHost.dataset.haldoModelSkinnedMeshCount=String(skinnedMeshCount);
              modelHost.dataset.haldoModelSkinJointCount=String(skinJointCount);
              modelHost.dataset.haldoModelLoadState='loaded';
            }
            setStatus('✅ 3D-Modell sichtbar und interaktiv geladen.','success');
            if(info)info.textContent=!objectUrl&&url===femaleBodyRigPath
              ?'Weibliche Körper-/Hautreferenz · Innerscene Corp · CC0 1.0 · '+meshCount+' Meshes · '+skinJointCount+' Rig-Gelenke. Separate Rig-Quelle; nicht mit den 179 weiblich bezeichneten Knochen-GLBs registriert; keine integrierten Organe oder Muskeln.'
              :'Geladen: '+(objectUrl?'lokale GLB-Datei':url)+'. Drehen, zoomen und verschieben ist aktiviert.';
            if(objectUrl)URL.revokeObjectURL(url);
          }catch(err){
            if(modelHost)modelHost.dataset.haldoModelLoadState='failed';
            setStatus('Modell konnte nicht dargestellt werden: '+(err.message||err),'error');
            console.error('HalDo v151 model fit:',err);
          }
        },xhr=>{
          if(viewer!==v||v.disposed)return;
          if(xhr&&xhr.lengthComputable&&xhr.total>0)setStatus('⏳ Lade 3D-Modell … '+Math.round(xhr.loaded/xhr.total*100)+'%');
        },err=>{
          settled=true;clearTimeout(timeout);
          if(viewer!==v||v.disposed)return;
          const detail=err?.message||'Netzwerk-/GLB-Fehler';
          const modelHost=root.querySelector('[data-anatomy-view]');
          if(modelHost)modelHost.dataset.haldoModelLoadState='failed';
          setStatus('❌ Modell konnte nicht geladen werden: '+detail,'error');
          if(info)info.textContent='Prüfe, ob die Datei im Repository unter exakt diesem Pfad vorhanden und öffentlich abrufbar ist.';
          if(objectUrl)URL.revokeObjectURL(url);
          console.error('HalDo v151 GLB error:',url,err);
        });
      }

      async function loadAtlasConceptMember(partId,system){
        const state=viewer;
        const edition=root.querySelector('[data-human-atlas-edition]')?.value||'male';
        const metadata=state?.atlasPartMetadata?.get(partId);
        const select=root.querySelector('[data-human-atlas-system]');
        if(!metadata||!select){setStatus('Quellmesh-Metadaten oder Systemauswahl fehlen.','error');return;}
        const allowed=Array.from(select.options).map(option=>option.value);
        if(!allowed.includes(system)){setStatus('Das Quellsystem '+system+' gehört nicht zur ausgewählten '+edition+'-Referenz.','error');return;}
        select.value=system;
        const search=root.querySelector('[data-atlas-structure-search]');
        if(search)search.value='';
        await loadAtlasSystem(partId);
      }

      addRootListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.hasAttribute('data-hdx-assistant-persona')){
          const persona=b.getAttribute('data-hdx-assistant-persona');
          const core=H.AssistantCore;
          const status=root.querySelector('[data-hdx-assistant-status]');
          if(!core||typeof core.openPersona!=='function'){if(status)status.textContent='Gemeinsamer HalDo AssistantCore oder Living Avatar ist nicht verfügbar.';return;}
          const opened=core.openPersona(persona);
          if(status)status.textContent=opened===false?'Die Identität '+persona+' konnte nicht geöffnet werden.':'HalDo-Identität angefordert: '+persona+'.';
          return;
        }
        if(b.hasAttribute('data-hdx-assistant-open-jarvis')){
          const core=H.AssistantCore;
          const status=root.querySelector('[data-hdx-assistant-status]');
          if(!core||typeof core.openJarvis!=='function'){if(status)status.textContent='Gemeinsamer HalDo AssistantCore/Jarvis ist nicht verfügbar.';return;}
          const opened=core.openJarvis();
          if(status)status.textContent=opened===false?'Jarvis ist derzeit nicht verfügbar.':'Jarvis-Fenster wurde angefordert.';
          return;
        }
        if(b.hasAttribute('data-hdx-assistant-listen')){
          const core=H.AssistantCore;
          const status=root.querySelector('[data-hdx-assistant-status]');
          if(!core||typeof core.listen!=='function'){if(status)status.textContent='Gemeinsamer HalDo Voice Hub ist nicht verfügbar.';return;}
          const started=core.listen();
          if(status)status.textContent=started===false?'Sprachsteuerung konnte nicht gestartet werden.':'Sprachsteuerung angefordert. Das Mikrofon wird nur nach deinem Klick und mit Browserberechtigung aktiviert.';
          return;
        }
        if(b.hasAttribute('data-hdx-assistant-stop')){
          const stopped=H.VoiceHub&&typeof H.VoiceHub.stop==='function'?H.VoiceHub.stop():false;
          const status=root.querySelector('[data-hdx-assistant-status]');
          if(status)status.textContent=stopped===false?'Voice Hub konnte nicht gestoppt werden oder ist nicht verfügbar.':'Sprachsteuerung gestoppt.';
          return;
        }
        if(b.hasAttribute('data-hdx-assistant-ask')){
          const core=H.AssistantCore;
          const input=root.querySelector('[data-hdx-assistant-question]');
          const status=root.querySelector('[data-hdx-assistant-status]');
          const question=String(input?.value||'').trim();
          if(!question){if(status)status.textContent='Bitte zuerst eine Frage eingeben.';return;}
          if(!core||typeof core.process!=='function'){if(status)status.textContent='Gemeinsamer HalDo AssistantCore/Voice Hub ist nicht verfügbar.';return;}
          const selected=viewer?.atlasParts?.find(item=>item.part.id===viewer.selectedAtlasPart);
          const context=selected
            ?' Aktueller Anatomiekontext: '+selected.part.name+'; Quell-ID: '+selected.part.id+'; Quellkonzept-ID: '+selected.part.conceptId+'; System: '+selected.part.system+'. Bitte nur belegte Quelldaten verwenden und Unsicherheiten kennzeichnen.'
            :' Aktueller Anatomiekontext: '+(viewer?.atlasEdition?'Human-Atlas '+viewer.atlasEdition:'kein Human-Atlas-Mesh ausgewählt')+'. Bitte keine nicht geladenen Strukturen als vorhanden behaupten.';
          b.disabled=true;
          if(status)status.textContent='Frage wird an den gemeinsamen HalDo Voice Hub / Jarvis weitergegeben. Freie KI-Antworten benötigen ein erreichbares, sicher konfiguriertes Backend.';
          Promise.resolve().then(()=>core.process(question+context)).then(result=>{
            if(!status||!status.isConnected)return;
            if(typeof result==='string'&&result.trim())status.textContent=result;
            else if(result&&typeof result.message==='string')status.textContent=result.message;
            else status.textContent='Der gemeinsame HalDo-Assistent hat den Auftrag verarbeitet. Details erscheinen im Jarvis-/Voice-Hub-Fenster.';
          }).catch(error=>{
            if(status&&status.isConnected)status.textContent='HalDo-Assistent nicht verfügbar: '+(error?.message||String(error));
          }).finally(()=>{if(b.isConnected)b.disabled=false;});
          return;
        }
        if(b.hasAttribute('data-atlas-open-concept')){
          pendingAtlasConceptFocus={
            edition:b.getAttribute('data-edition')||'male',
            conceptIds:(b.getAttribute('data-concept-ids')||'').split(',').map(value=>value.trim()).filter(Boolean),
            label:b.getAttribute('data-organ-label')||'Organverbund'
          };
          tab='anatomy';renderTab();return;
        }
        if(b.hasAttribute('data-atlas-open-system')){
          pendingAtlasSelection={edition:b.getAttribute('data-edition'),system:b.getAttribute('data-system')};
          tab='anatomy';renderTab();return;
        }
        if(b.hasAttribute('data-hdx-open-skeleton')){
          cleanupViewer();
          if(H.AnatomySkeleton&&typeof H.AnatomySkeleton.open==='function')H.AnatomySkeleton.open(root);
          else if(H.Toast&&typeof H.Toast.show==='function')H.Toast.show('Der Skelett-Arbeitsplatz ist derzeit nicht verfügbar.',3200,'error');
          return;
        }
        if(b.dataset.arztTab){tab=b.dataset.arztTab;renderTab();return;}
        if(b.hasAttribute('data-legacy-arztbuch')&&H.ArztbuchLegacyOpen){H.ArztbuchLegacyOpen();return;}
        if(b.hasAttribute('data-model-load')){const select=root.querySelector('[data-model-select]');if(select)loadModel(select.value);return;}
        if(b.hasAttribute('data-source-region')){loadSourceSpaceRegion(b.dataset.sourceRegion);return;}
        if(b.hasAttribute('data-source-axis')){viewSourceAxis(b.dataset.sourceAxis);return;}
        if(b.hasAttribute('data-landmark-toggle')){
          const landmarkPanel=root.querySelector('[data-landmark-panel]');
          if(landmarkPanel){
            landmarkPanel.hidden=!landmarkPanel.hidden;
            if(landmarkPanel.hidden&&viewer){viewer.landmarkPicking=false;viewer.activeLandmarkId=null;}
            else if(viewer?.currentMode!=='source-space-region')setLandmarkStatus('Zuerst den Becken-Quellraum laden. Im Einzelmodell- oder Human-Atlas-Modus ist die Landmarken-Erfassung gesperrt.');
            else setLandmarkStatus('Kandidat auswählen, „Oberflächenpunkt erfassen“ drücken und dann die passende Original-Mesh-Oberfläche anklicken.');
          }
          return;
        }
        if(b.hasAttribute('data-landmark-arm')){
          const select=root.querySelector('[data-landmark-select]');
          const candidate=landmarkCandidates.find(item=>item.id===select?.value);
          if(!viewer||viewer.currentMode!=='source-space-region'){
            setLandmarkStatus('Erfassung gesperrt: Bitte zuerst die vier Original-Becken-Meshes im Quellraum-Modus laden.');
            return;
          }
          if(!candidate)return;
          if(!candidate.captureEnabled){setLandmarkStatus('Erfassung gesperrt: Dieser Eintrag beschreibt eine Oberfläche/Region, keinen eindeutig definierten Einzelpunkt. Bitte zuerst die Landmarken-Methode fachlich festlegen.');return;}
          viewer.activeLandmarkId=candidate.id;
          viewer.landmarkPicking=true;
          setLandmarkStatus('Erfassung scharfgestellt für '+candidate.label+'. Bitte die anatomisch identifizierte ASIS-Stelle am vorderen Rand des Darmbeinkamms anklicken. Die linke Quelle ist spiegelbildlich abgeleitet; der Treffer bleibt ein ungeprüfter Kandidat.');
          return;
        }
        if(b.hasAttribute('data-landmark-export')){exportLandmarkDrafts(viewer);return;}
        if(b.hasAttribute('data-atlas-coverage-load')){
          const edition=b.getAttribute('data-atlas-coverage-edition')||'male';
          const system=b.getAttribute('data-atlas-coverage-load')||'';
          b.disabled=true;
          populateHumanAtlasSystems(edition,system).then(async()=>{
            if(!viewer||viewer.disposed)return false;
            const editionSelect=root.querySelector('[data-human-atlas-edition]');
            const systemSelect=root.querySelector('[data-human-atlas-system]');
            if(editionSelect)editionSelect.value=edition;
            if(!systemSelect||systemSelect.value!==system){
              throw new Error('Das Quellsystem gehört nicht zur ausgewählten Referenz-Edition: '+system);
            }
            setStatus('Lade den Quell-Layer '+system+' aus '+edition+' …');
            const loaded=await loadAtlasSystem();
            if(loaded&&root.isConnected)await loadHumanAtlasCoverage();
            return loaded;
          }).catch(error=>{
            setStatus('Quell-Layer konnte nicht geladen werden: '+(error?.message||String(error)),'error');
          }).finally(()=>{if(b.isConnected)b.disabled=false;});
          return;
        }
        if(b.hasAttribute('data-human-atlas-coverage')){loadHumanAtlasCoverage();return;}
        if(b.hasAttribute('data-human-atlas-profile-preview')){
          const profile=b.getAttribute('data-human-atlas-profile-preview');
          const labels={neonate:'Neugeborene',infant:'Babys / Säuglinge',toddler:'Kleinkinder',child:'Kinder'};
          const label=labels[profile];
          if(!label)return;
          setStatus(label+' ausgewählt. Lernzugriff ist geöffnet. Ein altersgerechtes 3D-Referenzmodell ist noch nicht freigegeben; es wird kein Erwachsenenmodell als Kinderanatomie ausgegeben.');
          const info=root.querySelector('.hdx-workspace-info');
          if(info){
            let card=info.querySelector('[data-pediatric-learning-card]');
            if(!card){
              card=document.createElement('section');
              card.className='hdx-workspace-card';
              card.setAttribute('data-pediatric-learning-card','');
              info.appendChild(card);
            }
            const pediatricSources={
              neonate:'<li><a data-pediatric-source-link href="https://cvit.duke.edu/resource/xcat-anatomy-files/" target="_blank" rel="noopener noreferrer">Duke XCAT: männliche und weibliche Neugeborenen-Referenzmodelle</a><p class="hdx-muted">Zugang nur per Ressourcenanfrage; öffentliche Einbettungs- und Weitergaberechte sind noch nicht geklärt.</p></li><li><a data-pediatric-source-link href="https://nncceducation-cpu.github.io/brain-atlas-3d/" target="_blank" rel="noopener noreferrer">Newborn Brain 3D: 40-Wochen-Neugeborenen-Gehirnatlas mit 3D und MRT-Schnitten</a><p class="hdx-muted">Externer Gehirn-Lehratlas (CC BY-SA 4.0 für die kombinierte Veröffentlichung; dHCP-Volumen CC BY 4.0). Gehirn-only, kein Neugeborenen-Ganzkörpermodell; Drittanbieter-Lizenzen bleiben getrennt.</p></li>',
              infant:'<li><a data-pediatric-source-link href="https://itis.swiss/virtual-population/virtual-population/hosted-models/thalia" target="_blank" rel="noopener noreferrer">IT’IS THALIA: 10 Monate, weiblich · 442 Gewebe-Kompartimente</a><p class="hdx-muted">Forschungsmodell; die Lizenz untersagt die Weitergabe der Modelldaten und abgeleiteter Werke.</p></li>',
              toddler:'<li><a data-pediatric-source-link href="https://itis.swiss/virtual-population/virtual-population/hosted-models/martin" target="_blank" rel="noopener noreferrer">IT’IS MARTIN: 29 Monate, männlich · 86 Gewebe-Kompartimente</a><p class="hdx-muted">Forschungsmodell; keine Weitergabe. Die Speicher-/GPU-Klausel muss vor jeder Browsernutzung geklärt werden.</p></li><li><a data-pediatric-source-link href="https://itis.swiss/virtual-population/virtual-population/hosted-models/athena" target="_blank" rel="noopener noreferrer">IT’IS ATHENA: 3,5 Jahre, weiblich · 267/268 Strukturen laut Quellenangaben</a><p class="hdx-muted">Forschungsmodell; keine Weitergabe. Die abweichende Strukturzahl muss vor einer Nutzung geklärt werden.</p></li>',
              child:'<li><a data-pediatric-source-link href="https://cvit.duke.edu/resource/xcat-anatomy-files/" target="_blank" rel="noopener noreferrer">Duke XCAT: 5-, 10- und 15-jährige männliche/weibliche Modelle</a><p class="hdx-muted">Zugang nur per Ressourcenanfrage; Lizenz- und öffentliche Einbettungsrechte sind noch zu klären.</p></li><li><a data-pediatric-source-link href="https://zenodo.org/records/22688904" target="_blank" rel="noopener noreferrer">TotalSegmentator CT v3: 291 pädiatrische CT-Fälle · 117 Strukturen</a><p class="hdx-muted">CC BY 4.0 im Zenodo-Eintrag, 37,4 GB NIfTI. Klinische Routinefälle mit möglichen Pathologien; Einzelalter, Scanabdeckung, Anonymisierung und Maskenqualität müssen geprüft werden. Keine fertigen GLBs.</p></li><li><a data-pediatric-source-link href="https://zenodo.org/records/22688334" target="_blank" rel="noopener noreferrer">TotalSegmentator MRT v3: 249 pädiatrische MR-Fälle · 50 Strukturen</a><p class="hdx-muted">CC BY 4.0 im Zenodo-Eintrag, 15,2 GB NIfTI. Klinische Routinefälle; individuelle Alters-/Körperabdeckung und Anonymisierung müssen geprüft werden. Keine fertigen GLBs.</p></li>'
            };
            const pediatricAssetEvidence=profile==='neonate'
              ? '<p data-pediatric-asset-provenance><b>Lokaler Bestandsaudit:</b> Das Verzeichnis „baby.glb“ enthält 178 Einzeldateien und kein Ganzkörper-GLB. Bei 178/178 stimmen lokale POSITION-Punktwolke und Dreiecksflächen-Signatur mit dem gleichnamigen adult_male-GLB überein (1e-6-m-Quantisierung); 178/178 Welt-Geometrien unterscheiden sich nur nach gespeicherten glTF-Node-Transformationen. Das bestätigt keine Neugeborenenanatomie. Alle 178 Dateien bleiben <code>not_age_verified</code> und sind nicht als Neugeborenenmodell freigegeben.</p>'
              : '';
            card.innerHTML='<strong>'+label+' · Lernmodus geöffnet</strong><p class="hdx-muted">Hier ist der Zugang zu diesem Altersbereich freigeschaltet. Altersgerechte 3D-Modelle, Gewebe-Layer und Organ-Meshes erscheinen erst nach Prüfung einer passenden Quelle. Bis dahin wird kein ungeprüftes Erwachsenenmodell als pädiatrische Anatomie dargestellt.</p>'+pediatricAssetEvidence+'<div data-pediatric-source-candidates><strong>Externe Forschungsquellen · nicht in HalDo geladen</strong><ul>'+pediatricSources[profile]+'</ul><p class="hdx-muted">Diese Links sind Quellenhinweise, keine Freigabe zur Übernahme. Es wird kein externes Modell automatisch heruntergeladen oder geladen.</p></div>';
          }
          root.querySelectorAll('[data-human-atlas-profile-preview]').forEach(button=>button.classList.toggle('primary',button===b));
          return;
        }
        if(b.hasAttribute('data-human-atlas-sample')){loadHumanAtlasSample();return;}
        if(b.hasAttribute('data-human-atlas-build-male')){buildHumanAtlasProfile('male');return;}
        if(b.hasAttribute('data-human-atlas-build-female')){buildHumanAtlasProfile('female');return;}
        if(b.hasAttribute('data-human-atlas-cancel-profile')){cancelAtlasProfileBuild();return;}
        if(b.hasAttribute('data-human-atlas-load-pregnancy')){
          populateHumanAtlasSystems('female','pregnancy').then(()=>{
            if(viewer&&!viewer.disposed){
              setStatus('Lade die separate Schwangerschafts-Quellgruppe: Plazenta-/Nabelschnur-Strukturen. Dies ist kein vollständiges schwangeres Körper- oder Fetusmodell.');
              loadAtlasSystem();
            }
          });
          return;
        }
        if(b.hasAttribute('data-human-atlas-system-load')){loadAtlasSystem();return;}
        if(b.hasAttribute('data-atlas-part-select')){selectAtlasPart(b.getAttribute('data-atlas-part-select'),false);return;}
        if(b.hasAttribute('data-atlas-part-isolate')){selectAtlasPart(b.getAttribute('data-atlas-part-isolate'),true);return;}
        if(b.hasAttribute('data-atlas-member-select')){selectAtlasPart(b.getAttribute('data-atlas-member-select'),false);return;}
        if(b.hasAttribute('data-atlas-member-load')){loadAtlasConceptMember(b.getAttribute('data-atlas-member-load'),b.getAttribute('data-atlas-member-system'));return;}
        if(b.hasAttribute('data-atlas-show-all')){showAllAtlasParts();return;}
        if(b.hasAttribute('data-model-reset')){
          if(viewer?.currentObject){
            if(viewer.currentMode==='source-space-region'){
              fitCameraOnly(viewer.currentObject);
              const host=root.querySelector('[data-anatomy-view]');
              if(host){host.dataset.haldoSourceView='camera-fit';host.dataset.haldoCameraOnly='true';}
            }else fitModel(viewer.currentObject);
          }
          return;
        }
        if(b.hasAttribute('data-model-fullscreen')){const host=root.querySelector('[data-anatomy-view]');if(host?.requestFullscreen)host.requestFullscreen().catch(err=>toast151('Vollbild nicht möglich: '+err.message,'warning'));else toast151('Vollbild wird in diesem Browser nicht unterstützt.','warning');return;}
      });
      addRootListener('input',e=>{
        if(e.target.matches('[data-atlas-structure-search]'))renderAtlasStructureList(e.target.value);
        if(e.target.matches('[data-atlas-layer-opacity]'))applyAtlasLayerOpacity(viewer,e.target.getAttribute('data-atlas-layer-opacity'),e.target.value);
        if(e.target.matches('[data-atlas-all-layer-opacity]'))applyAtlasAllLayerOpacity(viewer,e.target.value);
      });
      addRootListener('change',e=>{
        if(e.target.matches('[data-hdx-anatomy-palette]'))applyAtlasDisplayPalette(viewer,e.target.value);
        if(e.target.matches('[data-atlas-layer-toggle]'))setAtlasLayerVisibility(e.target.getAttribute('data-atlas-layer-toggle'),e.target.checked);
        if(e.target.matches('[data-atlas-layer-opacity]'))applyAtlasLayerOpacity(viewer,e.target.getAttribute('data-atlas-layer-opacity'),e.target.value);
        if(e.target.matches('[data-human-atlas-edition]'))populateHumanAtlasSystems(e.target.value);
        if(e.target.matches('[data-model-select]'))loadModel(e.target.value);
        if(e.target.matches('[data-landmark-select]')&&viewer){
          viewer.landmarkPicking=false;
          viewer.activeLandmarkId=null;
          const candidate=landmarkCandidates.find(item=>item.id===e.target.value);
          const expected=sourceSpaceRegions.adult_male_pelvis.parts.find(part=>part.id===candidate?.sourcePartId);
          const definition=root.querySelector('[data-landmark-definition]');
          if(definition)definition.textContent=candidate?.operationalDefinition||'Für diesen Eintrag ist noch keine Punktdefinition freigegeben.';
          const sourceWarning=root.querySelector('[data-landmark-source-warning]');
          if(sourceWarning){
            sourceWarning.textContent=candidate?.sourcePartId==='left_coxal'
              ?'Wichtige Quellenbegrenzung: left_coxal.glb enthält mirrored_from_right=true; der Knoten „Hip bone.r“ trägt die Quellskalierung [-1, 1, 1]. Die linke Geometrie ist spiegelbildlich vom rechten Hüftbein abgeleitet und kein unabhängig beobachtetes linkes Präparat.'
              :'Quellhinweis: Für dieses Mesh wird in diesem Arbeitsschritt keine unabhängige Präparat- oder Spiegelungsbestätigung behauptet.';
          }
          setLandmarkStatus(candidate?.captureEnabled
            ?'Ausgewählt: '+candidate.label+'. Erwartetes Quell-Mesh: '+(expected?.label||'unbekannt')+'. Manueller Raycast-Kandidat; fachlich nicht bestätigt.'
            :'Gesperrt: '+(candidate?.label||'kein Kandidat')+'. Dieser Punkt wird erst nach Abschluss und Prüfung des linken ASIS-Arbeitsschritts freigeschaltet.');
        }
        if(e.target.matches('[data-model-file]')){
          const file=e.target.files?.[0];if(!file)return;
          if(file.size>250*1024*1024){toast151('Datei größer als 250 MB – bitte ein kleineres GLB wählen.','warning');e.target.value='';return;}
          const objectUrl=URL.createObjectURL(file);loadModel(objectUrl,true);
        }
      });
      const observer=new MutationObserver(()=>{if(!root.isConnected)disposeRoot();});
      function disposeRoot(){
        observer.disconnect();
        rootEventHandlers.forEach(([type,handler])=>root.removeEventListener(type,handler));
        rootEventHandlers.length=0;
        cleanupViewer();
        if(root.__haldoAnatomyTeardown===disposeRoot)delete root.__haldoAnatomyTeardown;
      }
      root.__haldoAnatomyTeardown=disposeRoot;
      observer.observe(document.body,{childList:true,subtree:true});
      renderTab();
    }
    return {open,open3D,modelPaths,ensureThreeRuntime:ensureThreeRuntime151};
  })();
  H.Arztbuch=H.Arztbuch||{};
  H.Arztbuch.open=H.Anatomy3D.open;

  /* Explicitly expose a capability report without claiming backend services. */
  H.Master=H.Master||{};
  H.Master.version='151.0.0';
  H.getCapabilityReport=function(){
    const services=window.HalDoServices||{};
    return {
      build:'151.0.0',
      plannedAppSlots:375,
      namedRegistryEntries:H.Registry?.featured?.length||0,
      anatomy:{three:!!window.THREE,orbitControls:!!window.THREE?.OrbitControls,gltfLoader:!!window.THREE?.GLTFLoader,dracoLoader:!!window.THREE?.DRACOLoader,modelCount:H.Anatomy3D.modelPaths.length},
      avatar:{tts:'speechSynthesis'in window,recognition:!!(window.SpeechRecognition||window.webkitSpeechRecognition),realistic3DModel:false,phonemeLipSync:false},
      communications:{emailBackend:!!services.email,chatBackend:!!services.chat,videoSignaling:!!services.video,phoneProvider:!!services.phone}
    };
  };
  console.info('🦚 HalDo AI OS Pro Max v151 Stabilisierung geladen.',H.getCapabilityReport());
})();

