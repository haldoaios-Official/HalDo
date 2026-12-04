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
      'models/adult_male/adult_female/skull.glb',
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
      'models/adult_male/c3.glb',
      'models/adult_male/c4.glb',
      'models/adult_male/c5.glb',
      'models/adult_male/c6.glb',
      'models/adult_male/c7.glb',
      'models/adult_male/t1.glb',
      'models/adult_male/t2.glb',
      'models/adult_male/t3.glb',
      'models/adult_male/t4.glb',
      'models/adult_male/t5.glb',
      'models/adult_male/t6.glb',
      'models/adult_male/t7.glb',
      'models/adult_male/t8.glb',
      'models/adult_male/t9.glb',
      'models/adult_male/t10.glb',
      'models/adult_male/t11.glb',
      'models/adult_male/t12.glb',
      'models/adult_male/l1.glb',
      'models/adult_male/l2.glb',
      'models/adult_male/l3.glb',
      'models/adult_male/l4.glb',
      'models/adult_male/l5.glb',
      'models/adult_male/sacrum.glb',
      'models/adult_male/coccyx.glb'
    ];
    const modelLabels={
      'models/adult_male/adult_female/skull.glb':'Schädel',
      'models/adult_male/c1_atlas.glb':'Atlas (C1) · 1. Halswirbel',
      'models/adult_male/c2.glb':'Axis (C2) · 2. Halswirbel',
      'models/adult_male/c3.glb':'C3 · 3. Halswirbel',
      'models/adult_male/c4.glb':'C4 · 4. Halswirbel',
      'models/adult_male/c5.glb':'C5 · 5. Halswirbel',
      'models/adult_male/c6.glb':'C6 · 6. Halswirbel',
      'models/adult_male/c7.glb':'C7 · 7. Halswirbel',
      'models/adult_male/t1.glb':'T1 · 1. Brustwirbel',
      'models/adult_male/t2.glb':'T2 · 2. Brustwirbel',
      'models/adult_male/t3.glb':'T3 · 3. Brustwirbel',
      'models/adult_male/t4.glb':'T4 · 4. Brustwirbel',
      'models/adult_male/t5.glb':'T5 · 5. Brustwirbel',
      'models/adult_male/t6.glb':'T6 · 6. Brustwirbel',
      'models/adult_male/t7.glb':'T7 · 7. Brustwirbel',
      'models/adult_male/t8.glb':'T8 · 8. Brustwirbel',
      'models/adult_male/t9.glb':'T9 · 9. Brustwirbel',
      'models/adult_male/t10.glb':'T10 · 10. Brustwirbel',
      'models/adult_male/t11.glb':'T11 · 11. Brustwirbel',
      'models/adult_male/t12.glb':'T12 · 12. Brustwirbel',
      'models/adult_male/l1.glb':'L1 · 1. Lendenwirbel',
      'models/adult_male/l2.glb':'L2 · 2. Lendenwirbel',
      'models/adult_male/l3.glb':'L3 · 3. Lendenwirbel',
      'models/adult_male/l4.glb':'L4 · 4. Lendenwirbel',
      'models/adult_male/l5.glb':'L5 · 5. Lendenwirbel',
      'models/adult_male/sacrum.glb':'Kreuzbein (Sacrum)',
      'models/adult_male/coccyx.glb':'Steißbein (Coccyx)'
    };
    const modelLabel=path=>modelLabels[path]||path.split('/').pop();
    const spineSegmentModels=[
      {id:'c1_atlas',label:'Atlas (C1)',path:'models/adult_male/c1_atlas.glb'},
      {id:'c2',label:'Axis (C2)',path:'models/adult_male/c2.glb'},
      {id:'c3',label:'C3',path:'models/adult_male/c3.glb'},
      {id:'c4',label:'C4',path:'models/adult_male/c4.glb'},
      {id:'c5',label:'C5',path:'models/adult_male/c5.glb'},
      {id:'c6',label:'C6',path:'models/adult_male/c6.glb'},
      {id:'c7',label:'C7',path:'models/adult_male/c7.glb'},
      {id:'t1',label:'T1',path:'models/adult_male/t1.glb'},
      {id:'t2',label:'T2',path:'models/adult_male/t2.glb'},
      {id:'t3',label:'T3',path:'models/adult_male/t3.glb'},
      {id:'t4',label:'T4',path:'models/adult_male/t4.glb'},
      {id:'t5',label:'T5',path:'models/adult_male/t5.glb'},
      {id:'t6',label:'T6',path:'models/adult_male/t6.glb'},
      {id:'t7',label:'T7',path:'models/adult_male/t7.glb'},
      {id:'t8',label:'T8',path:'models/adult_male/t8.glb'},
      {id:'t9',label:'T9',path:'models/adult_male/t9.glb'},
      {id:'t10',label:'T10',path:'models/adult_male/t10.glb'},
      {id:'t11',label:'T11',path:'models/adult_male/t11.glb'},
      {id:'t12',label:'T12',path:'models/adult_male/t12.glb'},
      {id:'l1',label:'L1',path:'models/adult_male/l1.glb'},
      {id:'l2',label:'L2',path:'models/adult_male/l2.glb'},
      {id:'l3',label:'L3',path:'models/adult_male/l3.glb'},
      {id:'l4',label:'L4',path:'models/adult_male/l4.glb'},
      {id:'l5',label:'L5',path:'models/adult_male/l5.glb'},
      {id:'sacrum',label:'Sacrum',path:'models/adult_male/sacrum.glb'},
      {id:'coccyx',label:'Coccyx',path:'models/adult_male/coccyx.glb'}
    ];
    const thoraxModels=[
      {id:'right_rib_1',label:'Rippe rechts 1',path:'models/adult_male/right_rib_1.glb'},
      {id:'left_rib_1',label:'Rippe links 1',path:'models/adult_male/left_rib_1.glb'},
      {id:'right_rib_2',label:'Rippe rechts 2',path:'models/adult_male/right_rib_2.glb'},
      {id:'left_rib_2',label:'Rippe links 2',path:'models/adult_male/left_rib_2.glb'},
      {id:'right_rib_3',label:'Rippe rechts 3',path:'models/adult_male/right_rib_3.glb'},
      {id:'left_rib_3',label:'Rippe links 3',path:'models/adult_male/left_rib_3.glb'},
      {id:'right_rib_4',label:'Rippe rechts 4',path:'models/adult_male/right_rib_4.glb'},
      {id:'left_rib_4',label:'Rippe links 4',path:'models/adult_male/left_rib_4.glb'},
      {id:'right_rib_5',label:'Rippe rechts 5',path:'models/adult_male/right_rib_5.glb'},
      {id:'left_rib_5',label:'Rippe links 5',path:'models/adult_male/left_rib_5.glb'},
      {id:'right_rib_6',label:'Rippe rechts 6',path:'models/adult_male/right_rib_6.glb'},
      {id:'left_rib_6',label:'Rippe links 6',path:'models/adult_male/left_rib_6.glb'},
      {id:'right_rib_7',label:'Rippe rechts 7',path:'models/adult_male/right_rib_7.glb'},
      {id:'left_rib_7',label:'Rippe links 7',path:'models/adult_male/left_rib_7.glb'},
      {id:'right_rib_8',label:'Rippe rechts 8',path:'models/adult_male/right_rib_8.glb'},
      {id:'left_rib_8',label:'Rippe links 8',path:'models/adult_male/left_rib_8.glb'},
      {id:'right_rib_9',label:'Rippe rechts 9',path:'models/adult_male/right_rib_9.glb'},
      {id:'left_rib_9',label:'Rippe links 9',path:'models/adult_male/left_rib_9.glb'},
      {id:'right_rib_10',label:'Rippe rechts 10',path:'models/adult_male/right_rib_10.glb'},
      {id:'left_rib_10',label:'Rippe links 10',path:'models/adult_male/left_rib_10.glb'},
      {id:'right_rib_11',label:'Rippe rechts 11',path:'models/adult_male/right_rib_11.glb'},
      {id:'left_rib_11',label:'Rippe links 11',path:'models/adult_male/left_rib_11.glb'},
      {id:'right_rib_12',label:'Rippe rechts 12',path:'models/adult_male/right_rib_12.glb'},
      {id:'left_rib_12',label:'Rippe links 12',path:'models/adult_male/left_rib_12.glb'},
      {id:'sternum',label:'Brustbein',path:'models/adult_male/sternum.glb'}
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

      function cleanupViewer(){
        if(!viewer)return;
        viewer.disposed=true;
        if(viewer.frame)cancelAnimationFrame(viewer.frame);
        if(viewer.resizeObserver)viewer.resizeObserver.disconnect();
        if(viewer.resizeHandler)window.removeEventListener('resize',viewer.resizeHandler);
        if(viewer.request && viewer.request.abort){try{viewer.request.abort();}catch(_){}}
        if(viewer.loadTimeout)clearTimeout(viewer.loadTimeout);
        if(viewer.requests)for(const request of viewer.requests){try{request?.abort?.();}catch(_){}}
        try{viewer.controls?.dispose();}catch(_){}
        if(viewer.selectionHelper){try{viewer.scene?.remove(viewer.selectionHelper);viewer.selectionHelper.geometry?.dispose?.();viewer.selectionHelper.material?.dispose?.();}catch(_){}}
        if(viewer.currentObject){          viewer.currentObject.traverse(obj=>{
            if(obj.geometry)obj.geometry.dispose();
            if(obj.material){
              const materials=Array.isArray(obj.material)?obj.material:[obj.material];
              materials.forEach(mat=>{
                if(!mat)return;
                for(const key of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap']){
                  if(mat[key])mat[key].dispose?.();
                }
                mat.dispose?.();
              });
            }
          });
        }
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
            <select class="hdx-field" data-model-select aria-label="3D-Modell auswählen">${modelPaths.map((p,i)=>`<option value="${esc151(p)}" ${i===0?'selected':''}>${esc151(modelLabel(p))}</option>`).join('')}</select>
            <button class="hdx-btn primary" data-model-load>Modell laden</button>
            <button class="hdx-btn" data-spine-segment-load>🦴 Wirbelsäule C1–Coccyx gemeinsam laden</button>
            <button class="hdx-btn" data-thorax-load>🫁 Brustkorb: 24 Rippen + Brustbein laden</button>
            <button class="hdx-btn" data-torso-skeleton-load>🦴 Wirbelsäule + Brustkorb gemeinsam laden (52 Meshes)</button>
            <button class="hdx-btn" data-model-reset>Ansicht zurücksetzen</button>
            <button class="hdx-btn" data-model-fullscreen>Vollbild</button>
          </div>
          <div class="hdx-anatomy-view" data-anatomy-view><div class="hdx-anatomy-status" data-anatomy-status role="status" aria-live="polite">3D-Viewer wird vorbereitet …</div></div>
          <div class="hdx-row" style="margin-top:8px"><label class="hdx-btn">Eigenes GLB-Modell wählen<input type="file" accept=".glb,model/gltf-binary" data-model-file hidden></label><span class="hdx-muted">Touch/Maus: drehen · Pinch/Rad: zoomen · rechte Taste/Zwei Finger: verschieben</span></div>
          <p class="hdx-muted" data-model-info>Ausgewählte Einzelmodelle aus Schädel und Wirbelsäule. Keine vollständige Ganzkörper-, Organ- oder Weichteilanatomie.</p>`;
          requestAnimationFrame(()=>initViewer());
        }else if(tab==='systems'){
          panel.innerHTML=`<div class="hdx-grid">${organInfo.map(o=>`<div class="hdx-card"><h3>${o[0]} ${o[1]}</h3><p class="hdx-muted">${o[2]}</p></div>`).join('')}</div><div class="hdx-banner"><strong>Hinweis</strong><br><span class="hdx-muted">Diese Organ-Karten sind derzeit Lerntexte, keine 3D-Organmodelle. Der 3D-Bestand enthält ausgewählte Einzelmodelle, darunter Schädel und Atlas (C1); eine vollständige Ganzkörper-, Organ- oder Weichteilanatomie ist noch nicht integriert.</span></div>`;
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
            const state={scene:null,camera:null,renderer:null,controls:null,loader:null,draco:null,frame:0,resizeObserver:null,resizeHandler:null,request:null,requests:[],loadToken:0,loadTimeout:null,currentObject:null,disposed:false,baseCamera:null,geometryStats:null,host};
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
            const pickRaycaster=new THREE.Raycaster();
            const pickPointer=new THREE.Vector2();
            let pickStart=null,selectionHelper=null,selectedMesh=null;
            const canvas=state.renderer.domElement;
            canvas.dataset.pickAttempts='0';
            canvas.dataset.lastRayHitCount='not-run';
            canvas.addEventListener('pointerdown',event=>{canvas.dataset.lastPointerDown='yes';pickStart={x:event.clientX,y:event.clientY,id:event.pointerId};});
            canvas.addEventListener('pointerup',event=>{
              if(!pickStart||pickStart.id!==event.pointerId)return;
              canvas.dataset.pickAttempts=String(Number(canvas.dataset.pickAttempts||0)+1);
              const moved=Math.hypot(event.clientX-pickStart.x,event.clientY-pickStart.y);
              pickStart=null;
              if(moved>5||!state.currentObject||!canvas.isConnected)return;
              const rect=canvas.getBoundingClientRect();
              if(!rect.width||!rect.height)return;
              pickPointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
              pickRaycaster.setFromCamera(pickPointer,state.camera);
              const hits=pickRaycaster.intersectObject(state.currentObject,true).filter(hit=>hit.object&&hit.object.isMesh);
              canvas.dataset.lastRayHitCount=String(hits.length);
              if(!hits.length){
                if(selectionHelper){state.scene.remove(selectionHelper);selectionHelper.geometry?.dispose?.();selectionHelper.material?.dispose?.();selectionHelper=null;}
                selectedMesh=null;
                state.selectionHelper=null;
                setStatus('Keine anatomische Mesh-Fläche getroffen.','info');
                return;
              }
              selectedMesh=hits[0].object;
              if(selectionHelper){state.scene.remove(selectionHelper);selectionHelper.geometry?.dispose?.();selectionHelper.material?.dispose?.();selectionHelper=null;state.selectionHelper=null;}
              selectionHelper=new THREE.BoxHelper(selectedMesh,0xffc857);
              state.selectionHelper=selectionHelper;
              state.scene.add(selectionHelper);
              const geometry=selectedMesh.geometry;
              const position=geometry?.attributes?.position;
              const triangles=geometry?.index?Math.floor(geometry.index.count/3):(position?Math.floor(position.count/3):0);
              const meshName=anatomicalMeshLabel(selectedMesh);
              setStatus('Ausgewählt: '+meshName+' · '+(position?.count||0).toLocaleString('de-DE')+' Vertices · '+triangles.toLocaleString('de-DE')+' Dreiecke','success');
              const info=root.querySelector('[data-model-info]');
              if(info)info.textContent='Ausgewähltes Mesh: '+meshName+'. Geometrie: '+(position?.count||0)+' Vertices, '+triangles+' Dreiecke. Diese Auswahl ist eine Mesh-Auswahl, keine medizinische Diagnose.';
            });
            canvas.addEventListener('pointercancel',()=>{pickStart=null;});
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
      function disposeModelObject(object){
        if(!object)return;
        object.traverse(child=>{
          child.geometry?.dispose?.();
          if(child.material){
            const materials=Array.isArray(child.material)?child.material:[child.material];
            materials.forEach(material=>{
              if(!material)return;
              for(const key of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap','aoMap'])material[key]?.dispose?.();
              material.dispose?.();
            });
          }
        });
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
      function anatomicalMeshLabel(mesh){
        let node=mesh;
        while(node&&node!==viewer?.currentObject){
          const name=String(node.name||'').trim();
          const displayName=name.replace(/_/g,' ').replace(/\s+/g,' ').trim();
          if(displayName&&!/^mesh(?:\.\d+)?$/i.test(displayName)&&!/^group\d+(?:_.*)?$/i.test(displayName)&&!/^object(?:_?\d+)?$/i.test(displayName))return displayName;
          node=node.parent;
        }
        return mesh?.name||'Unbenanntes Mesh';
      }
      function inspectGeometry(object){
        const stats={meshCount:0,vertexCount:0,triangleCount:0};
        object.traverse(child=>{
          if(!child.isMesh)return;
          const geometry=child.geometry;
          const position=geometry?.attributes?.position;
          if(!position||!Number.isFinite(position.count)||position.count<3)return;
          const triangleCount=geometry.index
            ?Math.floor(geometry.index.count/3)
            :Math.floor(position.count/3);
          if(triangleCount<1)return;
          stats.meshCount+=1;
          stats.vertexCount+=position.count;
          stats.triangleCount+=triangleCount;
        });
        return stats;
      }
      function loadModel(url,objectUrl=false){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const v=viewer;
        const token=++v.loadToken;
        if(v.loadTimeout)clearTimeout(v.loadTimeout);
        v.loadTimeout=null;
        if(v.request&&v.request.abort){try{v.request.abort();}catch(_){}}
        if(v.requests)for(const request of v.requests){try{request?.abort?.();}catch(_){}}
        v.requests=[];
        setStatus('⏳ Lade 3D-Modell: '+(objectUrl?'lokale Datei':url)+' …');
        const info=root.querySelector('[data-model-info]');if(info){info.textContent='Ladevorgang läuft. Bei einem Fehler wird die konkrete Ursache angezeigt.';delete info.dataset.meshCount;delete info.dataset.vertexCount;delete info.dataset.triangleCount;}
        let settled=false;
        const timeout=setTimeout(()=>{if(!settled&&viewer===v&&!v.disposed&&token===v.loadToken)setStatus('Zeitüberschreitung beim Laden. Bitte Modellpfad/CDN und Netzwerk prüfen.','error');},30000);
        v.loadTimeout=timeout;
        v.request=v.loader.load(url,gltf=>{
          settled=true;clearTimeout(timeout);
          if(v.loadTimeout===timeout)v.loadTimeout=null;
          if(viewer!==v||v.disposed||token!==v.loadToken||!root.isConnected){disposeModelObject(gltf.scene);if(objectUrl)URL.revokeObjectURL(url);return;}
          v.requests=[];v.request=null;
          try{
            const object=gltf.scene;
            object.traverse(child=>{
              if(!child.isMesh)return;
              child.frustumCulled=false;
              const materials=Array.isArray(child.material)?child.material:[child.material];
              materials.forEach(mat=>{if(mat){mat.side=THREE.DoubleSide;mat.needsUpdate=true;}});
            });
            const geometryStats=inspectGeometry(object);
            if(!geometryStats.meshCount||!geometryStats.vertexCount||!geometryStats.triangleCount){
              throw new Error('Das GLB enthält keine auswählbare Mesh-Dreiecksgeometrie.');
            }
            if(v.selectionHelper){v.scene.remove(v.selectionHelper);v.selectionHelper.geometry?.dispose?.();v.selectionHelper.material?.dispose?.();v.selectionHelper=null;}
            if(v.currentObject){v.scene.remove(v.currentObject);v.currentObject.traverse(child=>{child.geometry?.dispose?.();if(child.material){(Array.isArray(child.material)?child.material:[child.material]).forEach(m=>m?.dispose?.());}});}
            fitModel(object);
            const canvas=v.renderer?.domElement;
            if(canvas){
              const loadedMeshNames=[];
              object.traverse(child=>{if(child.isMesh)loadedMeshNames.push(child.name||'Unbenanntes Mesh');});
              canvas.dataset.modelMeshNames=JSON.stringify(loadedMeshNames);
              const loadedBounds=new THREE.Box3().setFromObject(object);
              canvas.dataset.modelBounds=JSON.stringify({
                min:loadedBounds.min.toArray(),
                max:loadedBounds.max.toArray(),
                size:loadedBounds.getSize(new THREE.Vector3()).toArray()
              });
            }
            v.currentObject=object;v.geometryStats=geometryStats;v.scene.add(object);
            setStatus('✅ 3D-Modell sichtbar: '+(objectUrl?'lokales GLB':modelLabel(url))+' · '+geometryStats.meshCount.toLocaleString('de-DE')+' Meshes · '+geometryStats.vertexCount.toLocaleString('de-DE')+' Vertices · '+geometryStats.triangleCount.toLocaleString('de-DE')+' Dreiecke.','success');
            if(info){
              info.textContent='Geladen: '+(objectUrl?'lokale GLB-Datei':url)+'. '+geometryStats.meshCount+' Meshes, '+geometryStats.vertexCount+' Vertices, '+geometryStats.triangleCount+' Dreiecke. Drehen, zoomen und verschieben ist aktiviert.';
              info.dataset.meshCount=String(geometryStats.meshCount);
              info.dataset.vertexCount=String(geometryStats.vertexCount);
              info.dataset.triangleCount=String(geometryStats.triangleCount);
            }
            if(objectUrl)URL.revokeObjectURL(url);
          }catch(err){if(objectUrl)URL.revokeObjectURL(url);setStatus('Modell konnte nicht dargestellt werden: '+(err.message||err),'error');if(info)info.textContent='Darstellung fehlgeschlagen: '+(err.message||err);console.error('HalDo v151 model fit:',err);}
        },xhr=>{
          if(viewer!==v||v.disposed)return;
          if(xhr&&xhr.lengthComputable&&xhr.total>0)setStatus('⏳ Lade 3D-Modell … '+Math.round(xhr.loaded/xhr.total*100)+'%');
        },err=>{
          settled=true;clearTimeout(timeout);
          if(v.loadTimeout===timeout)v.loadTimeout=null;
          if(viewer!==v||v.disposed||token!==v.loadToken)return;
          const detail=err?.message||'Netzwerk-/GLB-Fehler';
          setStatus('❌ Modell konnte nicht geladen werden: '+detail,'error');
          if(info)info.textContent='Prüfe, ob die Datei im Repository unter exakt diesem Pfad vorhanden und öffentlich abrufbar ist.';
          if(objectUrl)URL.revokeObjectURL(url);
          console.error('HalDo v151 GLB error:',url,err);
        });
      }

      async function loadSpineSegment(){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const v=viewer;
        const token=++v.loadToken;
        if(v.loadTimeout)clearTimeout(v.loadTimeout);
        v.loadTimeout=null;
        if(v.request&&v.request.abort){try{v.request.abort();}catch(_){}}
        if(v.requests)for(const request of v.requests){try{request?.abort?.();}catch(_){}}
        v.request=null;v.requests=[];
        const info=root.querySelector('[data-model-info]');
        if(info){info.textContent='Lade 26 originale GLB-Knochen der Wirbelsäule im gemeinsamen Quell-Koordinatenraum …';delete info.dataset.meshCount;delete info.dataset.vertexCount;delete info.dataset.triangleCount;delete info.dataset.boneCount;}
        setStatus('⏳ Lade Wirbelsäule C1–Coccyx: 26 originale GLB-Dateien …');
        const loaded=[];
        let group=null;
        try{
          const results=await Promise.all(spineSegmentModels.map(spec=>new Promise((resolve,reject)=>{
            const request=v.loader.load(spec.path,gltf=>{
              if(viewer!==v||v.disposed||token!==v.loadToken){disposeModelObject(gltf.scene);return;}
              loaded.push(gltf.scene);
              resolve({spec,scene:gltf.scene});
            },undefined,error=>reject(new Error(spec.label+': '+(error?.message||'GLB-Ladevorgang fehlgeschlagen'))));
            if(request)v.requests.push(request);
          })));
          if(viewer!==v||v.disposed||token!==v.loadToken){loaded.forEach(disposeModelObject);return;}
          group=new THREE.Group();
          group.name='HalDo full spine C1-Coccyx source-space assembly';
          for(const result of results){
            const part=result.scene;
            part.name=result.spec.label;
            part.userData.anatomyLabel=result.spec.label;
            part.userData.boneId=result.spec.id;
            part.userData.sourcePath=result.spec.path;
            part.traverse(child=>{
              if(!child.isMesh)return;
              child.frustumCulled=false;
              child.userData.boneId=result.spec.id;
              child.userData.anatomyLabel=result.spec.label;
              const materials=Array.isArray(child.material)?child.material:[child.material];
              materials.forEach(material=>{if(material){material.side=THREE.DoubleSide;material.needsUpdate=true;}});
            });
            group.add(part); // No per-bone translation, rotation or scale is invented here.
          }
          const geometryStats=inspectGeometry(group);
          if(results.length!==26||geometryStats.meshCount!==26||geometryStats.vertexCount!==37269||geometryStats.triangleCount!==56396){
            throw new Error('Die Wirbelsäule ist unvollständig: erwartet 26 Meshes, 37.269 Vertices und 56.396 Dreiecke; erhalten '+geometryStats.meshCount+' Meshes, '+geometryStats.vertexCount+' Vertices und '+geometryStats.triangleCount+' Dreiecke.');
          }
          if(v.selectionHelper){v.scene.remove(v.selectionHelper);v.selectionHelper.geometry?.dispose?.();v.selectionHelper.material?.dispose?.();v.selectionHelper=null;}
          if(v.currentObject){v.scene.remove(v.currentObject);disposeModelObject(v.currentObject);}
          fitModel(group);
          v.currentObject=group;v.geometryStats=geometryStats;v.scene.add(group);
          const canvas=v.renderer?.domElement;
          const bounds=new THREE.Box3().setFromObject(group);
          if(canvas){
            canvas.dataset.modelMeshNames=JSON.stringify(results.map(item=>item.spec.label));
            canvas.dataset.loadedBoneIds=JSON.stringify(results.map(item=>item.spec.id));
            canvas.dataset.modelBounds=JSON.stringify({min:bounds.min.toArray(),max:bounds.max.toArray(),size:bounds.getSize(new THREE.Vector3()).toArray()});
          }
          setStatus('✅ Wirbelsäule C1–Coccyx sichtbar: 26 originale Knochen-Meshes · 37.269 Vertices · 56.396 Dreiecke. Quell-Transforms unverändert.','success');
          if(info){
            info.textContent='Gemeinsame Quellraum-Vorschau der knöchernen Wirbelsäule C1–Coccyx: 26 separat auswählbare GLB-Meshes. Keine zusätzlichen Einzel-Transforms angewendet. Bandscheiben, Bänder, Gelenkflächenkontakt und klinische Validierung sind nicht enthalten.';
            info.dataset.meshCount=String(geometryStats.meshCount);
            info.dataset.vertexCount=String(geometryStats.vertexCount);
            info.dataset.triangleCount=String(geometryStats.triangleCount);
            info.dataset.boneCount=String(results.length);
          }
        }catch(error){
          if(token===v.loadToken)v.loadToken+=1;
          if(v.requests)for(const request of v.requests){try{request?.abort?.();}catch(_){}}
          if(group)disposeModelObject(group);else loaded.forEach(disposeModelObject);
          if(viewer===v&&!v.disposed){setStatus('Die Wirbelsäule C1–Coccyx konnte nicht vollständig geladen werden: '+(error.message||error),'error');if(info)info.textContent='Das Segment blieb unverändert. Ursache: '+(error.message||error);}
          console.error('HalDo full-spine source-space assembly:',error);
        }finally{
          if(viewer===v&&token===v.loadToken){v.requests=[];v.request=null;}
        }
      }

      async function loadThorax(){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const v=viewer;
        const token=++v.loadToken;
        if(v.loadTimeout)clearTimeout(v.loadTimeout);
        v.loadTimeout=null;
        if(v.request&&v.request.abort){try{v.request.abort();}catch(_){}}
        if(v.requests)for(const request of v.requests){try{request?.abort?.();}catch(_){}}
        v.request=null;v.requests=[];
        const info=root.querySelector('[data-model-info]');
        if(info){info.textContent='Lade 24 Original-Rippen und das zweigeteilte Brustbein. Linke GLBs behalten ihre native X-Spiegelung …';delete info.dataset.meshCount;delete info.dataset.vertexCount;delete info.dataset.triangleCount;delete info.dataset.boneCount;}
        setStatus('⏳ Lade 24 Rippen-GLBs plus Brustbein …');
        const loaded=[];
        let group=null;
        try{
          const results=await Promise.all(thoraxModels.map(spec=>new Promise((resolve,reject)=>{
            const request=v.loader.load(spec.path,gltf=>{
              if(viewer!==v||v.disposed||token!==v.loadToken){disposeModelObject(gltf.scene);return;}
              loaded.push(gltf.scene);
              resolve({spec,scene:gltf.scene});
            },undefined,error=>reject(new Error(spec.label+': '+(error?.message||'GLB-Ladevorgang fehlgeschlagen'))));
            if(request)v.requests.push(request);
          })));
          if(viewer!==v||v.disposed||token!==v.loadToken){loaded.forEach(disposeModelObject);return;}
          group=new THREE.Group();
          group.name='HalDo thoracic cage – original rib and sternum GLBs';
          for(const result of results){
            const part=result.scene;
            part.name=result.spec.label;
            part.userData.anatomyLabel=result.spec.label;
            part.userData.boneId=result.spec.id;
            part.userData.sourcePath=result.spec.path;
            part.traverse(child=>{
              if(!child.isMesh)return;
              child.frustumCulled=false;
              const originalMeshName=String(child.name||'').toLowerCase();
              if(result.spec.id==='sternum'){
                child.name=originalMeshName.includes('manubrium')?'Brustbein – Handgriff':'Brustbein – Körper';
                child.userData.anatomyLabel=child.name;
              }else{
                child.name=result.spec.label;
                child.userData.anatomyLabel=result.spec.label;
              }
              child.userData.boneId=result.spec.id;
              child.userData.sourcePath=result.spec.path;
              const materials=Array.isArray(child.material)?child.material:[child.material];
              materials.forEach(material=>{if(material){material.side=THREE.DoubleSide;material.needsUpdate=true;}});
            });
            group.add(part); // Preserve each original GLTF scene, including the native left-rib X mirror.
          }
          const geometryStats=inspectGeometry(group);
          if(results.length!==25||geometryStats.meshCount!==26||geometryStats.vertexCount!==9768||geometryStats.triangleCount!==15130){
            throw new Error('Der Brustkorb ist unvollständig: erwartet 25 Dateien, 26 Meshes, 9.768 Vertices und 15.130 Dreiecke; erhalten '+results.length+' Dateien, '+geometryStats.meshCount+' Meshes, '+geometryStats.vertexCount+' Vertices und '+geometryStats.triangleCount+' Dreiecke.');
          }
          if(v.selectionHelper){v.scene.remove(v.selectionHelper);v.selectionHelper.geometry?.dispose?.();v.selectionHelper.material?.dispose?.();v.selectionHelper=null;}
          if(v.currentObject){v.scene.remove(v.currentObject);disposeModelObject(v.currentObject);}
          fitModel(group);
          v.currentObject=group;v.geometryStats=geometryStats;v.scene.add(group);
          const canvas=v.renderer?.domElement;
          const bounds=new THREE.Box3().setFromObject(group);
          const meshNames=[];
          group.traverse(child=>{if(child.isMesh)meshNames.push(child.name);});
          const leftRibMirrorScales=results.filter(item=>item.spec.id.startsWith('left_rib_')).map(item=>{
            let scale=null;
            item.scene.traverse(child=>{if(child.isMesh)scale=child.scale.toArray();});
            return {id:item.spec.id,scale};
          });
          if(canvas){
            canvas.dataset.modelMeshNames=JSON.stringify(meshNames);
            canvas.dataset.loadedBoneIds=JSON.stringify(results.map(item=>item.spec.id));
            canvas.dataset.modelBounds=JSON.stringify({min:bounds.min.toArray(),max:bounds.max.toArray(),size:bounds.getSize(new THREE.Vector3()).toArray()});
            canvas.dataset.leftRibMirrorScales=JSON.stringify(leftRibMirrorScales);
          }
          setStatus('✅ Brustkorb sichtbar: 24 originale Rippen + Brustbein · 26 Meshes · 9.768 Vertices · 15.130 Dreiecke. Native Spiegel-Transforms erhalten.','success');
          if(info){
            info.textContent='Gemeinsame Quellraum-Vorschau des knöchernen Brustkorbs. Alle 12 Rippenpaare bleiben einzeln auswählbar; das Brustbein besteht aus Körper und Handgriff. Die 12 linken Rippen verwenden die originale X-Spiegelung aus ihren GLBs. Knorpel, Gelenkflächenkontakt und klinische Validierung sind nicht enthalten.';
            info.dataset.meshCount=String(geometryStats.meshCount);
            info.dataset.vertexCount=String(geometryStats.vertexCount);
            info.dataset.triangleCount=String(geometryStats.triangleCount);
            info.dataset.boneCount=String(results.length);
            info.dataset.fileCount=String(results.length);
          }
        }catch(error){
          if(token===v.loadToken)v.loadToken+=1;
          if(v.requests)for(const request of v.requests){try{request?.abort?.();}catch(_){}}
          if(group)disposeModelObject(group);else loaded.forEach(disposeModelObject);
          if(viewer===v&&!v.disposed){setStatus('Der Brustkorb konnte nicht vollständig geladen werden: '+(error.message||error),'error');if(info)info.textContent='Die Brustkorb-Vorschau blieb unverändert. Ursache: '+(error.message||error);}
          console.error('HalDo thorax source-space assembly:',error);
        }finally{
          if(viewer===v&&token===v.loadToken){v.requests=[];v.request=null;}
        }
      }

      async function loadTorsoSkeleton(){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const v=viewer;
        const token=++v.loadToken;
        if(v.loadTimeout)clearTimeout(v.loadTimeout);
        v.loadTimeout=null;
        if(v.request&&v.request.abort){try{v.request.abort();}catch(_){}}
        if(v.requests)for(const request of v.requests){try{request?.abort?.();}catch(_){}}
        v.request=null;v.requests=[];
        const specs=[...spineSegmentModels,...thoraxModels];
        const info=root.querySelector('[data-model-info]');
        if(info){
          info.textContent='Lade 26 Wirbelsäulen-Knochen und 24 Rippen plus zweigeteiltes Brustbein im gemeinsamen Quell-Koordinatenraum …';
          for(const key of ['meshCount','vertexCount','triangleCount','boneCount','fileCount'])delete info.dataset[key];
        }
        setStatus('⏳ Lade Oberkörper-Knochengerüst: 51 originale GLB-Dateien …');
        const loaded=[];
        let group=null;
        try{
          const results=await Promise.all(specs.map(spec=>new Promise((resolve,reject)=>{
            const request=v.loader.load(spec.path,gltf=>{
              if(viewer!==v||v.disposed||token!==v.loadToken){disposeModelObject(gltf.scene);return;}
              loaded.push(gltf.scene);
              resolve({spec,scene:gltf.scene});
            },undefined,error=>reject(new Error(spec.label+': '+(error?.message||'GLB-Ladevorgang fehlgeschlagen'))));
            if(request)v.requests.push(request);
          })));
          if(viewer!==v||v.disposed||token!==v.loadToken){loaded.forEach(disposeModelObject);return;}
          group=new THREE.Group();
          group.name='HalDo torso skeleton – original spine, ribs and sternum source-space GLBs';
          for(const result of results){
            const part=result.scene;
            part.name=result.spec.label;
            part.userData.anatomyLabel=result.spec.label;
            part.userData.boneId=result.spec.id;
            part.userData.sourcePath=result.spec.path;
            part.traverse(child=>{
              if(!child.isMesh)return;
              child.frustumCulled=false;
              const originalMeshName=String(child.name||'').toLowerCase();
              if(result.spec.id==='sternum'){
                child.name=originalMeshName.includes('manubrium')?'Brustbein – Handgriff':'Brustbein – Körper';
                child.userData.anatomyLabel=child.name;
              }else{
                child.name=result.spec.label;
                child.userData.anatomyLabel=result.spec.label;
              }
              child.userData.boneId=result.spec.id;
              child.userData.sourcePath=result.spec.path;
              const materials=Array.isArray(child.material)?child.material:[child.material];
              materials.forEach(material=>{if(material){material.side=THREE.DoubleSide;material.needsUpdate=true;}});
            });
            group.add(part); // Source transforms stay inside each original GLB scene.
          }
          const geometryStats=inspectGeometry(group);
          if(results.length!==51||geometryStats.meshCount!==52||geometryStats.vertexCount!==47037||geometryStats.triangleCount!==71526){
            throw new Error('Das Oberkörper-Knochengerüst ist unvollständig: erwartet 51 GLB-Dateien, 52 Meshes, 47.037 Vertices und 71.526 Dreiecke; erhalten '+results.length+' Dateien, '+geometryStats.meshCount+' Meshes, '+geometryStats.vertexCount+' Vertices und '+geometryStats.triangleCount+' Dreiecke.');
          }
          const spineIds=spineSegmentModels.map(spec=>spec.id);
          const thoraxIds=thoraxModels.map(spec=>spec.id);
          const loadedIds=results.map(result=>result.spec.id);
          if(spineIds.some((id,index)=>loadedIds[index]!==id)||
             thoraxIds.some((id,index)=>loadedIds[spineIds.length+index]!==id)){
            throw new Error('Die anatomische Quellreihenfolge der Wirbelsäule oder Rippen wurde verändert.');
          }
          const leftRibMirrorScales=results.filter(item=>item.spec.id.startsWith('left_rib_')).map(item=>{
            let scale=null;
            item.scene.traverse(child=>{if(child.isMesh)scale=child.scale.toArray();});
            return {id:item.spec.id,scale};
          });
          if(leftRibMirrorScales.length!==12||leftRibMirrorScales.some(item=>!item.scale||item.scale[0]!==-1||item.scale[1]!==1||item.scale[2]!==1)){
            throw new Error('Mindestens eine originale X-Spiegelung der linken Rippen fehlt.');
          }
          if(v.selectionHelper){v.scene.remove(v.selectionHelper);v.selectionHelper.geometry?.dispose?.();v.selectionHelper.material?.dispose?.();v.selectionHelper=null;}
          if(v.currentObject){v.scene.remove(v.currentObject);disposeModelObject(v.currentObject);}
          fitModel(group);
          v.currentObject=group;v.geometryStats=geometryStats;v.scene.add(group);
          const canvas=v.renderer?.domElement;
          const bounds=new THREE.Box3().setFromObject(group);
          const meshNames=[];
          group.traverse(child=>{if(child.isMesh)meshNames.push(child.name);});
          if(canvas){
            canvas.dataset.modelMeshNames=JSON.stringify(meshNames);
            canvas.dataset.loadedBoneIds=JSON.stringify(loadedIds);
            canvas.dataset.modelBounds=JSON.stringify({min:bounds.min.toArray(),max:bounds.max.toArray(),size:bounds.getSize(new THREE.Vector3()).toArray()});
            canvas.dataset.leftRibMirrorScales=JSON.stringify(leftRibMirrorScales);
          }
          setStatus('✅ Oberkörper-Knochengerüst sichtbar: Wirbelsäule C1–Coccyx + 24 Rippen + Brustbein · 52 Meshes · 47.037 Vertices · 71.526 Dreiecke. Originale Quell-Transforms erhalten.','success');
          if(info){
            info.textContent='Gemeinsame Quellraum-Vorschau aus 51 Original-GLB-Dateien. Die 26 Wirbelsäulen-Meshes und 26 Thorax-Meshes bleiben einzeln auswählbar. Alle 12 linken Rippen behalten die native X-Spiegelung. Der Schädel bleibt vorerst separat: Seine GLB-Datei hat eine andere Export-/Koordinatenkonvention und wird nicht mit einer erfundenen Kopfverschiebung angefügt. Gelenkflächenkontakt, Rippenknorpel und klinische Validierung sind nicht enthalten.';
            info.dataset.meshCount=String(geometryStats.meshCount);
            info.dataset.vertexCount=String(geometryStats.vertexCount);
            info.dataset.triangleCount=String(geometryStats.triangleCount);
            info.dataset.boneCount=String(results.length);
            info.dataset.fileCount=String(results.length);
          }
        }catch(error){
          if(token===v.loadToken)v.loadToken+=1;
          if(v.requests)for(const request of v.requests){try{request?.abort?.();}catch(_){}}
          if(group)disposeModelObject(group);else loaded.forEach(disposeModelObject);
          if(viewer===v&&!v.disposed){
            setStatus('Das Oberkörper-Knochengerüst konnte nicht vollständig geladen werden: '+(error.message||error),'error');
            if(info)info.textContent='Die bisherige Darstellung blieb unverändert. Ursache: '+(error.message||error);
          }
          console.error('HalDo torso source-space assembly:',error);
        }finally{
          if(viewer===v&&token===v.loadToken){v.requests=[];v.request=null;}
        }
      }

      root.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.dataset.arztTab){tab=b.dataset.arztTab;renderTab();return;}
        if(b.hasAttribute('data-legacy-arztbuch')&&H.ArztbuchLegacyOpen){H.ArztbuchLegacyOpen();return;}
        if(b.hasAttribute('data-model-load')){const select=root.querySelector('[data-model-select]');if(select)loadModel(select.value);return;}
        if(b.hasAttribute('data-spine-segment-load')){loadSpineSegment();return;}
        if(b.hasAttribute('data-thorax-load')){loadThorax();return;}
        if(b.hasAttribute('data-torso-skeleton-load')){loadTorsoSkeleton();return;}
        if(b.hasAttribute('data-model-reset')){if(viewer?.currentObject)fitModel(viewer.currentObject);return;}
        if(b.hasAttribute('data-model-fullscreen')){const host=root.querySelector('[data-anatomy-view]');if(host?.requestFullscreen)host.requestFullscreen().catch(err=>toast151('Vollbild nicht möglich: '+err.message,'warning'));else toast151('Vollbild wird in diesem Browser nicht unterstützt.','warning');return;}
      });
      root.addEventListener('change',e=>{
        if(e.target.matches('[data-model-select]'))loadModel(e.target.value);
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
    return {open,open3D,modelPaths};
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

