(function(){
  'use strict';
  const H=window.HalDo;
  if(!H || H.__stabilization151) return;
  H.__stabilization151=true;

  const esc151=value=>String(value==null?'':value)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  const makeId151=()=> 'hd151-'+Math.random().toString(36).slice(2,10);
  const toast151=(message,type='info',duration=3500)=>{
    try{H.Toast?.show?.(message,duration,type);}catch(_){console.info('[HalDo v151]',message);}
  };

  /* 3D ANATOMY – one renderer per open viewer, automatic first model,
     visible progress/errors, cleanup when the OS window closes. */
  H.Anatomy3D=(function(){
    const modelPaths=[
      'models/adult_male/adult_female/c1_atlas.glb',
      'models/adult_male/adult_female/c2.glb',
      'models/adult_male/adult_female/c3.glb',
      'models/adult_male/adult_female/c4.glb',
      'models/adult_male/adult_female/c5.glb',
      'models/adult_male/adult_female/c6.glb',
      'models/adult_male/adult_female/c7.glb',
      'models/adult_male/adult_female/coccyx.glb',
      'models/adult_male/c1_atlas.glb',
      'models/adult_male/c2.glb',
      'models/adult_male/c3.glb'
    ];
    // Diagnostic only: these source files are shown in their existing GLB coordinates.
    // The preview does not calculate or apply an anatomical registration transform.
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
        const organInfo=[
      ['🧠','Gehirn','Zentrales Nervensystem und Steuerung'],
      ['🫀','Herz','Kreislauf und Pumpfunktion'],
      ['🫁','Lunge','Atmung und Gasaustausch'],
      ['🧬','Leber','Stoffwechsel und Entgiftung'],
      ['💧','Niere','Filtration und Flüssigkeitshaushalt'],
      ['🥼','Magen und Darm','Verdauung und Nährstoffaufnahme'],
      ['🦴','Skelett','Knochen, Gelenke und Stabilität'],
      ['💪','Muskulatur','Bewegung und Kraft']
    ];

    function open(initialTab='overview'){
      const startTab=initialTab==='anatomy'?'anatomy':'overview';
      const id=makeId151();
      const title=startTab==='anatomy'?'🦴 HalDo 3D Anatomie Pro Max':'🩺 HalDo Arztbuch Pro Max';
      H.Win.open(title,`<div class="hdx-root" id="${id}"></div>`,{w:790,h:760});
      requestAnimationFrame(()=>mount(id,startTab));
    }

    function open3D(){open('anatomy');}

    function mount(id,initialTab='overview'){
      const root=document.getElementById(id);
      if(!root)return;
      let tab=initialTab==='anatomy'?'anatomy':'overview',viewer=null;
      const appTitle=tab==='anatomy'?'HalDo 3D Anatomie Pro Max':'HalDo Arztbuch Pro Max';
      const appSubtitle=tab==='anatomy'?'Interaktive 3D-Anatomie · medizinisches Lernwerkzeug':'Medizinisches Lern- und Informationswerkzeug · keine Diagnose';
      root.innerHTML=`<div class="hdx-root">
        <div class="hdx-banner hdx-spread"><div><strong>${appTitle}</strong><div class="hdx-muted">${appSubtitle}</div></div><span class="hdx-status" title="Der vollständige Anatomieumfang ist noch nicht integriert">Teilansicht · ${modelPaths.length} Knochenmodelle</span></div>
        <div class="hdx-tabs">
          <button class="hdx-tab active" data-arzt-tab="overview">Übersicht</button>
          <button class="hdx-tab" data-arzt-tab="anatomy">3D-Anatomie</button>
          <button class="hdx-tab" data-arzt-tab="systems">Organsysteme</button>
          <button class="hdx-tab" data-arzt-tab="emergency">Notfall</button>
        </div><div data-arzt-panel></div></div>`;
      const panel=root.querySelector('[data-arzt-panel]');

      function disposeObject(object){
        if(!object)return;
        object.traverse?.(obj=>{
          obj.geometry?.dispose?.();
          if(obj.material){
            const materials=Array.isArray(obj.material)?obj.material:[obj.material];
            materials.forEach(mat=>{
              if(!mat)return;
              for(const key of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap']){
                mat[key]?.dispose?.();
              }
              mat.dispose?.();
            });
          }
        });
      }

      function cleanupViewer(){
        if(!viewer)return;
        viewer.disposed=true;
        if(viewer.frame)cancelAnimationFrame(viewer.frame);
        if(viewer.resizeObserver)viewer.resizeObserver.disconnect();
        if(viewer.resizeHandler)window.removeEventListener('resize',viewer.resizeHandler);
        if(viewer.request && viewer.request.abort){try{viewer.request.abort();}catch(_){}}
        try{viewer.controls?.dispose();}catch(_){}
        (viewer.regionRequests||[]).forEach(request=>{try{request?.abort?.();}catch(_){}});
        viewer.regionRequests=[];
        viewer.loadToken=(viewer.loadToken||0)+1;
        if(viewer.landmarkClickHandler)viewer.renderer?.domElement?.removeEventListener('click',viewer.landmarkClickHandler);
        clearLandmarkMarkers(viewer);
        disposeObject(viewer.currentObject);
        try{viewer.renderer?.dispose();viewer.renderer?.forceContextLoss?.();}catch(_){}
        viewer.renderer?.domElement?.remove();
        viewer=null;
      }

      function renderTab(){
        cleanupViewer();
        root.querySelectorAll('[data-arzt-tab]').forEach(b=>b.classList.toggle('active',b.dataset.arztTab===tab));
        if(tab==='overview'){
          panel.innerHTML=`<div class="hdx-grid">${[
            ['🦴','3D-Anatomie','Interaktiver GLB-Viewer mit Drehen, Zoomen und Modellwechsel'],
            ['🧬','Organsysteme','Lernübersicht zu wichtigen Körperstrukturen'],
            ['🧪','Laborwerte','Einordnung mit Referenzbereich und Quellen erforderlich'],
            ['🚨','Notfall','Erste-Hilfe-Informationen und Notrufhinweise']
          ].map(x=>`<div class="hdx-card"><h3>${x[0]} ${x[1]}</h3><p class="hdx-muted">${x[2]}</p></div>`).join('')}</div>
          <div class="hdx-banner"><strong>3D-Modellbestand</strong><br><span class="hdx-muted">Der Viewer lädt ein ausgewähltes GLB-Modell. Dateien werden einzeln und bei Bedarf geladen, nicht alle gleichzeitig.</span></div>
          <button class="hdx-btn primary" data-arzt-tab="anatomy">🦴 3D-Anatomie öffnen</button>
          ${H.ArztbuchLegacyOpen?'<button class="hdx-btn" data-legacy-arztbuch>Vorhandene Wissensmodule öffnen</button>':''}`;
        }else if(tab==='anatomy'){
          panel.innerHTML=`<div class="hdx-anatomy-toolbar">
            <select class="hdx-field" data-model-select aria-label="3D-Modell auswählen">${modelPaths.map((p,i)=>`<option value="${esc151(p)}" ${i===0?'selected':''}>${esc151(p.split('/').pop())} · ${esc151(p.split('/').slice(-2,-1)[0]||'Modell')}</option>`).join('')}</select>
            <button class="hdx-btn primary" data-model-load>Modell laden</button>
            <button class="hdx-btn" data-source-region="adult_male_pelvis">Becken-Quellraum prüfen · 4 Originaldateien</button>
            <button class="hdx-btn" data-landmark-toggle>Landmarken-Werkzeug öffnen</button>
            <span class="hdx-muted" style="flex-basis:100%">Quellachsenansicht · mathematische GLB-Achsen, keine anatomische Richtungszuweisung</span>
            <button class="hdx-btn" data-source-axis="+X" disabled>+X</button>
            <button class="hdx-btn" data-source-axis="-X" disabled>−X</button>
            <button class="hdx-btn" data-source-axis="+Y" disabled>+Y</button>
            <button class="hdx-btn" data-source-axis="-Y" disabled>−Y</button>
            <button class="hdx-btn" data-source-axis="+Z" disabled>+Z</button>
            <button class="hdx-btn" data-source-axis="-Z" disabled>−Z</button>
            <button class="hdx-btn" data-model-reset>Ansicht zurücksetzen</button>
            <button class="hdx-btn" data-model-fullscreen>Vollbild</button>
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
          <p class="hdx-muted" data-model-info>Aktueller Auswahlbestand: ${modelPaths.length} einzelne Wirbelsäulen-Knochenmodelle. Die Becken-Quellraumprüfung zeigt vier Originaldateien ohne Mesh-Transformation; sie ist ausdrücklich nicht registriert und nicht anatomisch freigegeben.</p>`;
          requestAnimationFrame(()=>initViewer());
        }else if(tab==='systems'){
          panel.innerHTML=`<div class="hdx-grid">${organInfo.map(o=>`<div class="hdx-card"><h3>${o[0]} ${o[1]}</h3><p class="hdx-muted">${o[2]}</p></div>`).join('')}</div><div class="hdx-banner"><strong>Hinweis</strong><br><span class="hdx-muted">Diese Organ-Karten sind derzeit Lerntexte, keine 3D-Organmodelle. Der 3D-Bestand umfasst nur ${modelPaths.length} einzelne Wirbelsäulen-Knochenmodelle; eine vollständige Ganzkörper-, Organ- oder Weichteilanatomie ist noch nicht integriert.</span></div>`;
        }else{
          panel.innerHTML=`<div class="hdx-card"><h3>🚨 Notfall</h3><p>Bei akuter Lebensgefahr in Deutschland/EU: <strong>112</strong>.</p><p>Bei Bewusstlosigkeit und fehlender normaler Atmung: Notruf absetzen, Wiederbelebung beginnen und den Anweisungen der Leitstelle folgen.</p><p class="hdx-muted">Diese Übersicht ersetzt keine Erste-Hilfe-Ausbildung oder professionelle medizinische Versorgung.</p></div>`;
        }
      }

      function initViewer(){
        const host=root.querySelector('[data-anatomy-view]');
        if(!host||!root.isConnected||viewer)return;
        if(!window.THREE){const el=host.querySelector('[data-anatomy-status]');if(el){el.textContent='Three.js wurde nicht geladen. Prüfe die Internetverbindung/CDN-Skripte.';el.classList.add('bad');}return;}
        const start=()=>{
          if(!host.isConnected||viewer)return;
          const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
          try{
            const state={scene:null,camera:null,renderer:null,controls:null,loader:null,draco:null,frame:0,resizeObserver:null,resizeHandler:null,request:null,regionRequests:[],loadToken:0,currentObject:null,currentMode:'single-model',landmarkDrafts:[],landmarkMarkers:[],landmarkPicking:false,activeLandmarkId:null,landmarkClickHandler:null,disposed:false,baseCamera:null,host};
            viewer=state;
            state.scene=new THREE.Scene();
            state.scene.background=new THREE.Color(0x030b18);
            state.camera=new THREE.PerspectiveCamera(42,w/h,.01,10000);
            state.camera.position.set(0,.12,4.2);
            state.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
            state.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.8));
            state.renderer.setSize(w,h,false);
            state.renderer.outputEncoding=THREE.sRGBEncoding;
            host.dataset.haldoSourceMode='single-model';
            host.dataset.haldoSourcePartCount='1';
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
            };
            if('ResizeObserver'in window){state.resizeObserver=new ResizeObserver(resize);state.resizeObserver.observe(host);}
            else{state.resizeHandler=resize;window.addEventListener('resize',resize);}
            const animate=()=>{
              if(state.disposed||!host.isConnected){cleanupViewer();return;}
              state.frame=requestAnimationFrame(animate);
              state.controls?.update();
              state.renderer.render(state.scene,state.camera);
            };
            animate();
            const select=root.querySelector('[data-model-select]');
            if(select)loadModel(select.value);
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
        requestAnimationFrame(()=>waitForSize());
      }

      function setStatus(message,type='info'){
        const el=root.querySelector('[data-anatomy-status]');
        if(el){el.textContent=message;el.classList.toggle('bad',type==='error');el.classList.toggle('ok',type==='success');}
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
      }
      // Adjust the camera only. The supplied object and every child keep their source transforms.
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
        const host=root.querySelector('[data-anatomy-view]');
        if(host){
          host.dataset.haldoSourceView=axis;
          host.dataset.haldoCameraOnly='true';
        }
        setStatus('Kameraansicht Quellachse '+axis+' · Original-Meshes und Quelltransforms unverändert.');
      }

      function beginModelLoad(v){
        const token=(v.loadToken||0)+1;
        v.loadToken=token;
        if(v.request?.abort){try{v.request.abort();}catch(_){}}
        v.request=null;
        (v.regionRequests||[]).forEach(request=>{try{request?.abort?.();}catch(_){}});
        v.regionRequests=[];
        return token;
      }

      function loadModel(url,objectUrl=false){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const v=viewer;
        const token=beginModelLoad(v);
        setStatus('⏳ Lade 3D-Modell: '+(objectUrl?'lokale Datei':url)+' …');
        const info=root.querySelector('[data-model-info]');
        if(info)info.textContent='Ladevorgang läuft. Bei einem Fehler wird die konkrete Ursache angezeigt.';
        let settled=false;
        const timeout=setTimeout(()=>{
          if(!settled&&viewer===v&&!v.disposed&&token===v.loadToken)setStatus('Zeitüberschreitung beim Laden. Bitte Modellpfad/CDN und Netzwerk prüfen.','error');
        },30000);
        v.request=v.loader.load(url,gltf=>{
          settled=true;clearTimeout(timeout);
          if(viewer!==v||v.disposed||token!==v.loadToken||!root.isConnected){
            disposeObject(gltf.scene);
            if(objectUrl)URL.revokeObjectURL(url);
            return;
          }
          v.request=null;
          try{
            const object=gltf.scene;
            object.traverse(child=>{
              if(!child.isMesh)return;
              child.frustumCulled=false;
              const materials=Array.isArray(child.material)?child.material:[child.material];
              materials.forEach(mat=>{if(mat){mat.side=THREE.DoubleSide;mat.needsUpdate=true;}});
            });
            if(v.currentObject){v.scene.remove(v.currentObject);disposeObject(v.currentObject);}
            v.currentObject=object;
            v.currentMode='single-model';
            clearLandmarkMarkers(v);
            v.landmarkDrafts=[];
            v.landmarkPicking=false;
            v.activeLandmarkId=null;
            updateLandmarkPanel(v);
            const landmarkPanel=root.querySelector('[data-landmark-panel]');
            if(landmarkPanel)landmarkPanel.hidden=true;
            v.scene.add(object);
            const host=root.querySelector('[data-anatomy-view]');
            if(host){host.dataset.haldoSourceMode='single-model';host.dataset.haldoSourcePartCount='1';host.dataset.haldoSourceView='single-model';host.dataset.haldoCameraOnly='false';}
            updateSourceAxisButtons(v);
            fitModel(object);
            setStatus('✅ 3D-Modell sichtbar und interaktiv geladen.','success');
            if(info)info.textContent='Geladen: '+(objectUrl?'lokale GLB-Datei':url)+'. Drehen, zoomen und verschieben ist aktiviert.';
            if(objectUrl)URL.revokeObjectURL(url);
          }catch(err){
            setStatus('Modell konnte nicht dargestellt werden: '+(err.message||err),'error');
            console.error('HalDo v151 model fit:',err);
          }
        },xhr=>{
          if(viewer!==v||v.disposed||token!==v.loadToken)return;
          if(xhr&&xhr.lengthComputable&&xhr.total>0)setStatus('⏳ Lade 3D-Modell … '+Math.round(xhr.loaded/xhr.total*100)+'%');
        },err=>{
          settled=true;clearTimeout(timeout);
          if(viewer!==v||v.disposed||token!==v.loadToken)return;
          v.request=null;
          const detail=err?.message||'Netzwerk-/GLB-Fehler';
          setStatus('❌ Modell konnte nicht geladen werden: '+detail,'error');
          if(info)info.textContent='Prüfe, ob die Datei im Repository unter exakt diesem Pfad vorhanden und öffentlich abrufbar ist.';
          if(objectUrl)URL.revokeObjectURL(url);
          console.error('HalDo v151 GLB error:',url,err);
        });
      }

      async function loadSourceSpaceRegion(regionId){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const v=viewer;
        const region=sourceSpaceRegions[regionId];
        if(!region){setStatus('Unbekannte Quellraum-Prüfung.','error');return;}
        const token=beginModelLoad(v);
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
          const request=v.loader.load(part.path,gltf=>resolve({part,gltf}),undefined,reject);
          if(request?.abort)v.regionRequests.push(request);
        })));
        const fulfilled=settled.filter(result=>result.status==='fulfilled').map(result=>result.value);
        if(viewer!==v||v.disposed||token!==v.loadToken||!root.isConnected){
          fulfilled.forEach(item=>disposeObject(item.gltf.scene));
          return;
        }
        v.regionRequests=[];
        const rejected=settled.filter(result=>result.status==='rejected');
        if(rejected.length){
          fulfilled.forEach(item=>disposeObject(item.gltf.scene));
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
          parts:region.parts.map(part=>({id:part.id,path:part.path,gitBlobSha:part.gitBlobSha}))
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
          // Adding to an identity group preserves each imported scene's source-space transforms.
          group.add(object);
        });
        if(v.currentObject){v.scene.remove(v.currentObject);disposeObject(v.currentObject);}
        v.currentObject=group;
        v.currentMode='source-space-region';
        v.scene.add(group);
        if(host){
          host.dataset.haldoSourceMode='source-space-region';
          host.dataset.haldoSourcePartCount=String(region.parts.length);
          host.dataset.haldoSourceView='camera-fit';
          host.dataset.haldoCameraOnly='true';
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

      root.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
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
            else if(viewer?.currentMode!=='source-space-region')setLandmarkStatus('Zuerst den Becken-Quellraum laden. Im Einzelmodell-Modus ist die Landmarken-Erfassung gesperrt.');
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
          const expected=sourceSpaceRegions.adult_male_pelvis.parts.find(part=>part.id===candidate.sourcePartId);
          setLandmarkStatus('Erfassung scharfgestellt für '+candidate.label+'. Bitte die anatomisch identifizierte ASIS-Stelle am vorderen Rand des Darmbeinkamms anklicken. Die linke Quelle ist spiegelbildlich abgeleitet; der Treffer bleibt ein ungeprüfter Kandidat.');
          return;
        }
        if(b.hasAttribute('data-landmark-export')){exportLandmarkDrafts(viewer);return;}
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
      root.addEventListener('change',e=>{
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
      const observer=new MutationObserver(()=>{if(!root.isConnected){observer.disconnect();cleanupViewer();}});
      observer.observe(document.body,{childList:true,subtree:true});
      renderTab();
    }
    return {open,open3D,modelPaths,sourceSpaceRegions,landmarkCandidates};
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

