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
      const title=startTab==='anatomy'?'🦴 HalDo 3D Anatomie Pro Max Professionell':'🩺 HalDo Arztbuch Pro Max Professionell';
      H.Win.open(title,`<div class="hdx-root" id="${id}"></div>`,{w:790,h:760});
      requestAnimationFrame(()=>mount(id,startTab));
    }

    function open3D(){open('anatomy');}

    function mount(id,initialTab='overview'){
      const root=document.getElementById(id);
      if(!root)return;
      let tab=initialTab==='anatomy'?'anatomy':'overview',viewer=null;
      const appTitle=tab==='anatomy'?'HalDo 3D Anatomie Pro Max Professionell':'HalDo Arztbuch Pro Max Professionell';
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
        if(viewer.humanAtlasAbort){try{viewer.humanAtlasAbort.abort();}catch(_){}}
        viewer.humanAtlasResource=null;
        try{viewer.controls?.dispose();}catch(_){}
        if(viewer.currentObject){
          viewer.currentObject.traverse(obj=>{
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
            <select class="hdx-field" data-model-select aria-label="3D-Modell auswählen">${modelPaths.map((p,i)=>`<option value="${esc151(p)}" ${i===0?'selected':''}>${esc151(p.split('/').pop())} · ${esc151(p.split('/').slice(-2,-1)[0]||'Modell')}</option>`).join('')}</select>
            <button class="hdx-btn primary" data-model-load>Modell laden</button>
            <button class="hdx-btn" data-model-reset>Ansicht zurücksetzen</button>
            <button class="hdx-btn" data-model-fullscreen>Vollbild</button>
          </div>
          <div class="hdx-card" style="margin:8px 0">
            <div class="hdx-muted">Human Atlas · einzelne Originalstruktur</div>
            <div class="hdx-row" style="align-items:center">
              <select class="hdx-field" data-human-atlas-part aria-label="Human Atlas Struktur auswählen">
                <option value="FJ3259">Linker Oberschenkelknochen · FJ3259 (BodyParts3D 4.0)</option>
              </select>
              <button type="button" class="hdx-btn primary" data-human-atlas-load>Original-Mesh laden</button>
            </div>
            <p class="hdx-muted" data-human-atlas-status role="status" aria-live="polite">Nicht geladen. Die Daten werden bei Bedarf aus dem gepinnten Original-Repository geholt. Ein einzelnes Mesh – keine Ganzkörpermontage.</p>
          </div>
          <div class="hdx-anatomy-view" data-anatomy-view><div class="hdx-anatomy-status" data-anatomy-status role="status" aria-live="polite">3D-Viewer wird vorbereitet …</div></div>
          <div class="hdx-row" style="margin-top:8px"><label class="hdx-btn">Eigenes GLB-Modell wählen<input type="file" accept=".glb,model/gltf-binary" data-model-file hidden></label><span class="hdx-muted">Touch/Maus: drehen · Pinch/Rad: zoomen · rechte Taste/Zwei Finger: verschieben</span></div>
          <p class="hdx-muted" data-model-info>Aktueller Auswahlbestand: ${modelPaths.length} einzelne Wirbelsäulen-Knochenmodelle. Keine vollständige Ganzkörper-, Organ- oder Weichteilanatomie.</p>`;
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
            const state={scene:null,camera:null,renderer:null,controls:null,loader:null,draco:null,frame:0,resizeObserver:null,resizeHandler:null,request:null,currentObject:null,currentObjectKind:null,humanAtlasResource:null,humanAtlasAbort:null,disposed:false,baseCamera:null,host};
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
      function fitHumanAtlasCamera(object){
        const v=viewer;if(!v)return;
        // The source mesh stays in its original manifest coordinates.
        // Only the camera target/distance changes for this single-part inspection.
        const box=new THREE.Box3().setFromObject(object);
        if(box.isEmpty())throw new Error('Das Human-Atlas-Mesh besitzt keine sichtbaren Vertices.');
        const sphere=box.getBoundingSphere(new THREE.Sphere());
        const radius=Math.max(sphere.radius,1e-5);
        const halfFov=THREE.MathUtils.degToRad(v.camera.fov/2);
        const distance=Math.max(radius/Math.max(Math.sin(halfFov),1e-4)*1.6,radius*2);
        const target=sphere.center.clone();
        v.camera.position.copy(target).add(new THREE.Vector3(0,0,distance));
        v.camera.near=Math.max(1e-5,distance/1000);
        v.camera.far=Math.max(100,distance*100);
        v.camera.updateProjectionMatrix();
        if(v.controls){
          v.controls.target.copy(target);
          v.controls.minDistance=Math.max(radius*.15,1e-5);
          v.controls.maxDistance=Math.max(20,radius*40);
          v.controls.update();
        }else v.camera.lookAt(target);
        v.baseCamera={position:v.camera.position.clone(),target:target.clone()};
      }
      async function loadHumanAtlasPart(edition,partId){
        const v=viewer;
        const status=root.querySelector('[data-human-atlas-status]');
        const button=root.querySelector('[data-human-atlas-load]');
        if(!v||v.disposed||!v.scene||!window.THREE){
          const message='Der 3D-Viewer ist noch nicht bereit.';
          if(status)status.textContent=message;
          throw new Error(message);
        }
        if(!H.HumanAtlasAdapter||typeof H.HumanAtlasAdapter.loadPart!=='function'){
          const message='Der Human-Atlas-Adapter ist nicht geladen.';
          if(status)status.textContent=message;
          throw new Error(message);
        }
        if(v.humanAtlasAbort){try{v.humanAtlasAbort.abort();}catch(_){}}
        const controller=new AbortController();
        v.humanAtlasAbort=controller;
        if(button)button.disabled=true;
        const originalButton=button?button.textContent:'';
        if(button)button.textContent='Lade Originaldaten …';
        if(status)status.textContent='Lade gepinntes Manifest und den benötigten Geometrie-Chunk …';
        setStatus('Human Atlas: lade '+partId+' aus dem gepinnten Quelldatensatz …');
        try{
          const loaded=await H.HumanAtlasAdapter.loadPart(edition,partId,{THREE:window.THREE,signal:controller.signal});
          if(viewer!==v||v.disposed||!root.isConnected){
            loaded.geometry?.dispose?.();
            return null;
          }
          if(v.request&&v.request.abort){try{v.request.abort();}catch(_){}v.request=null;}
          if(v.currentObject){
            v.scene.remove(v.currentObject);
            v.currentObject.traverse(obj=>{
              obj.geometry?.dispose?.();
              const materials=Array.isArray(obj.material)?obj.material:[obj.material];
              materials.forEach(mat=>mat?.dispose?.());
            });
          }
          const material=new THREE.MeshStandardMaterial({
            color:0xd9d3c3,metalness:.04,roughness:.72,side:THREE.DoubleSide
          });
          const mesh=new THREE.Mesh(loaded.geometry,material);
          mesh.name=loaded.part.name;
          mesh.frustumCulled=false;
          mesh.position.set(0,0,0);mesh.rotation.set(0,0,0);mesh.scale.set(1,1,1);
          mesh.userData.humanAtlas=loaded.geometry.userData.humanAtlas;
          v.currentObject=mesh;
          v.currentObjectKind='human-atlas';
          v.humanAtlasResource=loaded;
          v.scene.add(mesh);
          fitHumanAtlasCamera(mesh);
          const info=root.querySelector('[data-model-info]');
          const report=loaded.part.name+' ('+loaded.part.id+') · '+loaded.part.vertexCount+' Vertices · '+(loaded.part.indexCount/3)+' Dreiecke · Chunk '+loaded.part.chunk+' · '+loaded.dataset+' · Einheiten nicht deklariert · Original-Koordinaten unverändert';
          if(info)info.textContent=report;
          if(status)status.textContent='Geladen: '+report;
          setStatus('Human-Atlas-Originalmesh sichtbar: '+loaded.part.name+' ('+loaded.part.id+'). Original-Koordinaten beibehalten.','success');
          return {
            id:loaded.part.id,name:loaded.part.name,system:loaded.part.system,
            vertexCount:loaded.part.vertexCount,indexCount:loaded.part.indexCount,
            chunk:loaded.part.chunk,dataset:loaded.dataset,
            units:'not_declared',coordinateFrame:'original_source_manifest_coordinates',
            transformApplied:false
          };
        }catch(error){
          if(controller.signal.aborted)return null;
          const message='Human-Atlas-Struktur konnte nicht geladen werden: '+(error&&error.message||error);
          if(status)status.textContent=message;
          setStatus(message,'error');
          throw error;
        }finally{
          if(v.humanAtlasAbort===controller)v.humanAtlasAbort=null;
          if(button&&root.isConnected){button.disabled=false;button.textContent=originalButton;}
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
      }
      function loadModel(url,objectUrl=false){
        if(!viewer||!viewer.loader){setStatus('3D-Viewer ist noch nicht bereit.','error');return;}
        const v=viewer;
        if(v.request&&v.request.abort){try{v.request.abort();}catch(_){}}
        if(v.humanAtlasAbort){try{v.humanAtlasAbort.abort();}catch(_){}}
        setStatus('⏳ Lade 3D-Modell: '+(objectUrl?'lokale Datei':url)+' …');
        const info=root.querySelector('[data-model-info]');if(info)info.textContent='Ladevorgang läuft. Bei einem Fehler wird die konkrete Ursache angezeigt.';
        let settled=false;
        const timeout=setTimeout(()=>{if(!settled&&viewer===v&&!v.disposed)setStatus('Zeitüberschreitung beim Laden. Bitte Modellpfad/CDN und Netzwerk prüfen.','error');},30000);
        v.request=v.loader.load(url,gltf=>{
          settled=true;clearTimeout(timeout);
          if(viewer!==v||v.disposed||!root.isConnected){if(objectUrl)URL.revokeObjectURL(url);return;}
          try{
            const object=gltf.scene;
            object.traverse(child=>{
              if(!child.isMesh)return;
              child.frustumCulled=false;
              const materials=Array.isArray(child.material)?child.material:[child.material];
              materials.forEach(mat=>{if(mat){mat.side=THREE.DoubleSide;mat.needsUpdate=true;}});
            });
            if(v.currentObject){v.scene.remove(v.currentObject);v.currentObject.traverse(child=>{child.geometry?.dispose?.();if(child.material){(Array.isArray(child.material)?child.material:[child.material]).forEach(m=>m?.dispose?.());}});}
            v.currentObject=object;v.currentObjectKind='gltf';v.humanAtlasResource=null;v.scene.add(object);fitModel(object);
            setStatus('✅ 3D-Modell sichtbar und interaktiv geladen.','success');
            if(info)info.textContent='Geladen: '+(objectUrl?'lokale GLB-Datei':url)+'. Drehen, zoomen und verschieben ist aktiviert.';
            if(objectUrl)URL.revokeObjectURL(url);
          }catch(err){setStatus('Modell konnte nicht dargestellt werden: '+(err.message||err),'error');console.error('HalDo v151 model fit:',err);}
        },xhr=>{
          if(viewer!==v||v.disposed)return;
          if(xhr&&xhr.lengthComputable&&xhr.total>0)setStatus('⏳ Lade 3D-Modell … '+Math.round(xhr.loaded/xhr.total*100)+'%');
        },err=>{
          settled=true;clearTimeout(timeout);
          if(viewer!==v||v.disposed)return;
          const detail=err?.message||'Netzwerk-/GLB-Fehler';
          setStatus('❌ Modell konnte nicht geladen werden: '+detail,'error');
          if(info)info.textContent='Prüfe, ob die Datei im Repository unter exakt diesem Pfad vorhanden und öffentlich abrufbar ist.';
          if(objectUrl)URL.revokeObjectURL(url);
          console.error('HalDo v151 GLB error:',url,err);
        });
      }

      root.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.dataset.arztTab){tab=b.dataset.arztTab;renderTab();return;}
        if(b.hasAttribute('data-legacy-arztbuch')&&H.ArztbuchLegacyOpen){H.ArztbuchLegacyOpen();return;}
        if(b.hasAttribute('data-model-load')){const select=root.querySelector('[data-model-select]');if(select)loadModel(select.value);return;}
        if(b.hasAttribute('data-model-reset')){if(viewer?.currentObject){if(viewer.currentObjectKind==='human-atlas')fitHumanAtlasCamera(viewer.currentObject);else fitModel(viewer.currentObject);}return;}
        if(b.hasAttribute('data-human-atlas-load')){const select=root.querySelector('[data-human-atlas-part]');if(select)loadHumanAtlasPart('male',select.value).catch(()=>{});return;}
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
    return {
      open,open3D,modelPaths,
      loadHumanAtlasPart:loadHumanAtlasPart,
      getLoadedHumanAtlasPart:function(){
        const resource=viewer&&viewer.humanAtlasResource;
        const part=resource&&resource.part;
        if(!part)return null;
        const mesh=viewer.currentObject;
        return {
          id:part.id,name:part.name,system:part.system,vertexCount:part.vertexCount,
          indexCount:part.indexCount,chunk:part.chunk,edition:resource.edition,
          dataset:resource.dataset,
          units:'not_declared',
          coordinateFrame:'original_source_manifest_coordinates',
          transformApplied:!!(mesh&&(
            mesh.position.lengthSq()>1e-16||
            mesh.rotation.x!==0||mesh.rotation.y!==0||mesh.rotation.z!==0||
            mesh.scale.x!==1||mesh.scale.y!==1||mesh.scale.z!==1
          )),
          positionAttributeCount:mesh&&mesh.geometry.attributes.position.count,
          normalAttributeCount:mesh&&mesh.geometry.attributes.normal.count,
          indexAttributeCount:mesh&&mesh.geometry.index.count,
          visibleInScene:!!(mesh&&viewer.scene&&viewer.scene.children.includes(mesh)),
          sourceBounds:resource.decoded.bounds
        };
      }
    };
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

