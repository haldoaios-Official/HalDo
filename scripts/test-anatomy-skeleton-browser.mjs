import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { createReadStream } from 'node:fs';
import { chromium } from 'playwright';

const ROOT=process.cwd();
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.glb':'model/gltf-binary'};
const server=http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url||'/', 'http://127.0.0.1');
  const pathname=decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname);
  const routePath=pathname.startsWith('/apps/')?'/HalDo'+pathname:pathname;
  const file=path.resolve(ROOT,'.'+routePath);
  if(!file.startsWith(ROOT+path.sep))return res.writeHead(403).end();
  const stat=await fs.stat(file);
  if(!stat.isFile())return res.writeHead(404).end();
  res.writeHead(200,{'Content-Type':MIME[path.extname(file).toLowerCase()]||'application/octet-stream','Cache-Control':'no-store'});
  if(req.method==='HEAD')return res.end();
  createReadStream(file).pipe(res);
 }catch{return res.writeHead(404).end();}
});

let browser;
let page;
const pageErrors=[];
const consoleErrors=[];
const lifecycleEvents=[];
try{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const port=server.address().port;
 browser=await chromium.launch({headless:true,args:['--use-gl=angle','--use-angle=swiftshader']});
 browser.on('disconnected',()=>lifecycleEvents.push('browser disconnected'));
 page=await browser.newPage({viewport:{width:1600,height:1100},acceptDownloads:true});
 await page.addInitScript(()=>{window.__HALDO_ANATOMY_TEST_HOOKS__=true;});
 page.on('close',()=>lifecycleEvents.push('page closed'));
 page.on('crash',error=>lifecycleEvents.push('page crashed: '+(error&&error.message||String(error))));
 page.on('pageerror',error=>pageErrors.push(error.message));
 page.on('console',message=>{if(message.type()==='error')consoleErrors.push(message.text());});
 await page.goto('http://127.0.0.1:'+port+'/index.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>!!(window.HalDo&&window.HalDo.AnatomySkeleton&&
  typeof window.HalDo.AnatomySkeleton.open==='function'&&
  typeof window.HalDo.Anatomy3D.open3D==='function'),null,{timeout:30000});

 const globalWelcome=page.locator('#haldo-v161-welcome .h161-button');
 await globalWelcome.waitFor({state:'visible',timeout:10000});
 await globalWelcome.click();
 await page.locator('#haldo-v161-welcome').waitFor({state:'detached',timeout:10000});

 const pinned=page.locator('[data-haldo-pinned-app="anatomy"]');
 await pinned.waitFor({state:'visible',timeout:10000});
 const pinnedLabel=await pinned.innerText();
 assert.match(pinnedLabel,/Farbige Anatomie Pro Max Professionell/,
  'The fixed main-sidebar launch must use the requested colorful-anatomy product name.');
 assert.match(pinnedLabel,/Persönliches Porträt · 3D-Referenzen/,
  'The fixed main-sidebar launch must describe the personal portrait and 3D references without claiming the navigation label is the model catalog.');
 await pinned.click();
 const anatomyWelcome=page.locator('#haldo-v161-welcome');
 await page.waitForFunction(()=>{
  const node=document.getElementById('haldo-v161-welcome');
  return !!node&&node.dataset.haldoAppWelcome==='true'&&node.dataset.haldoWelcomeAppId==='anatomy';
 },null,{timeout:10000});
 const anatomySkip=anatomyWelcome.locator('.h161-skip');
 await anatomySkip.focus();
 await anatomySkip.press('Enter');
 await anatomyWelcome.waitFor({state:'detached',timeout:5000});
 // The direct app route opens the actual viewer; the root assertion below verifies the real workspace.
 const root=page.locator('.hsa-root').last();
 await root.waitFor({state:'visible',timeout:20000});
 const personalPortrait=root.locator('img[data-hsa-persona-portrait]');
 await personalPortrait.waitFor({state:'visible',timeout:10000});
 await personalPortrait.evaluate(image=>image.decode());
 const portraitEvidence=await personalPortrait.evaluate(image=>({
  pathname:new URL(image.currentSrc).pathname,
  alt:image.alt,
  width:image.naturalWidth,
  height:image.naturalHeight,
  libraryConnected:image.hasAttribute('data-personal-photo'),
  appId:image.getAttribute('data-avatar-app')
 }));
 assert.equal(portraitEvidence.pathname,'/assets/avatars/personal/haldo-portrait.webp',
  'The Anatomy profile must use the documented, approved PersonalPhotoLibrary portrait.');
 assert.equal(portraitEvidence.libraryConnected,true,
  'The Anatomy portrait must remain connected to the shared PersonalPhotoLibrary.');
 assert.equal(portraitEvidence.appId,'anatomy',
  'The Anatomy portrait must resolve through the Anatomy app profile.');
 assert.match(portraitEvidence.alt,/Originalporträt.*2D/i,
  'The personal photo must be identified as a 2D portrait, not a claimed 3D face mesh.');
 assert.ok(portraitEvidence.width>0&&portraitEvidence.height>0,
  'The approved Anatomy portrait must decode to a real image with nonzero dimensions.');
 console.log('PASS Approved Anatomy PersonalPhotoLibrary portrait decoded: '+portraitEvidence.width+'×'+portraitEvidence.height+'.');
 const headerInfoRail=root.locator('.hsa-inspector > .hsa-hero');
 await headerInfoRail.waitFor({state:'visible',timeout:10000});
 assert.equal(await root.locator(':scope > .hsa-hero').count(),0,
  'The skeleton viewer must not keep a separate horizontal header row above the 3D workspace.');
 assert.ok((await headerInfoRail.boundingBox())?.width<=270,
  'The title, model provenance and load status must be placed inside the right information rail.');
 await root.locator('[data-hsa-regions] input[data-hsa-region="skull"]').waitFor({state:'visible',timeout:10000});
 assert.equal(await root.locator('[data-hsa-part]').count(),179,
  'All 179 individual GLB parts must be available in the selectable catalog list.');
 await page.waitForFunction(()=>{
  const status=document.querySelector('.hsa-root [data-hsa-status]');
  return status&&/Knochenskelett sichtbar · 179\/179 GLB-Teile geladen/.test(status.textContent||'');
 },null,{timeout:180000});
 assert.ok(await root.locator('[data-hsa-stage] canvas').count()>=1,
  'An assembled skeleton must be rendered in a WebGL canvas.');
 const progress=await root.locator('[data-hsa-progress]').innerText();
 assert.match(progress,/178 im gemeinsamen Körperrahmen; 1 separater Schädel-Quellraum/,
  'The viewer must disclose the 178 body-frame GLBs and the separate local skull GLB.');
 assert.match(progress,/Originaltransforms bleiben unverändert/,
  'The app must report that original source transforms are preserved.');
 const pelvisToggle=root.locator('[data-hsa-local-pelvis]');
 assert.equal(await pelvisToggle.isVisible(),true,'The separate pelvis source-space toggle must be visible in the canonical skeleton viewer.');
 await page.waitForFunction(()=>!document.querySelector('.hsa-root [data-hsa-local-pelvis]')?.disabled,null,{timeout:10000});
 assert.equal(await pelvisToggle.isDisabled(),false,'The pelvis preview must unlock only after the 179-part viewer has initialized.');
 await pelvisToggle.check();
 await page.waitForFunction(()=>{
  const stage=document.querySelectorAll('.hsa-root [data-hsa-stage]');
  const active=stage[stage.length-1];
  return active&&active.dataset.hsaPelvisSourceLoaded==='true'&&active.dataset.hsaPelvisSourceVisible==='true';
 },null,{timeout:60000});
 const pelvisStage=root.locator('[data-hsa-stage]');
 assert.equal(await pelvisStage.getAttribute('data-hsa-pelvis-registration-status'),'not-registered');
 assert.equal(await pelvisStage.getAttribute('data-hsa-pelvis-anatomical-approval'),'false');
 assert.equal(await pelvisStage.getAttribute('data-hsa-pelvis-source-frame'),'separate-local-unregistered');
 assert.equal(await pelvisStage.getAttribute('data-hsa-pelvis-source-part-count'),'4',
  'Exactly four original pelvis GLBs must be loaded into the isolated source group.');
 assert.equal(await pelvisStage.getAttribute('data-hsa-pelvis-source-ids'),'left_coxal,right_coxal,sacrum,coccyx',
  'The separate preview must retain the four exact pinned source identities.');
 assert.equal(await pelvisStage.getAttribute('data-hsa-pelvis-mirrored-left-coxal'),'true',
  'The preview must disclose the mirror-derived left coxal source.');
 assert.ok(Number(await pelvisStage.getAttribute('data-hsa-pelvis-mesh-count'))>0,
  'The four isolated GLBs must contribute actual mesh geometry.');
 const pelvisTransformSignature=await pelvisStage.getAttribute('data-hsa-pelvis-source-transform-signature');
 assert.ok(pelvisTransformSignature&&JSON.parse(pelvisTransformSignature).length>4,
  'The runtime must capture the original node transforms for all loaded pelvis source scenes.');
 assert.equal(await root.getAttribute('data-hsa-visible-body-source-part-count'),'0',
  'The isolated pelvis view must hide all body-frame parts instead of mixing coordinate spaces.');
 assert.match(await root.locator('[data-hsa-status]').innerText(),/NICHT REGISTRIERT · KEINE ANATOMISCHE FREIGABE/);
 assert.match(await root.locator('[data-hsa-progress]').innerText(),/left_coxal ist spiegelbildlich aus right_coxal abgeleitet/);
 const regions=root.locator('[data-hsa-region]');
 for(let i=0;i<await regions.count();i++)assert.equal(await regions.nth(i).isDisabled(),true,
  'Body-frame region controls must lock while the separate pelvis frame is active.');
 assert.equal(await root.locator('[data-hsa-part]').count(),179,
  'The pelvis preview must not add duplicate entries to the 179-part body-frame catalog.');
 await pelvisToggle.uncheck();
 await page.waitForFunction(()=>{
  const stage=document.querySelectorAll('.hsa-root [data-hsa-stage]');
  const active=stage[stage.length-1];
  return active&&active.dataset.hsaPelvisSourceVisible==='false';
 },null,{timeout:10000});
 assert.equal(await pelvisStage.getAttribute('data-hsa-pelvis-source-transform-signature'),pelvisTransformSignature,
  'Toggling and camera fitting must not change any original pelvis node transform.');
 assert.ok(Number(await root.getAttribute('data-hsa-visible-body-source-part-count'))>0,
  'Disabling the pelvis preview must restore the shared body-frame parts.');
 for(let i=0;i<await regions.count();i++)assert.equal(await regions.nth(i).isDisabled(),false,
  'Body-frame region controls must be restored after leaving the separate pelvis frame.');
 assert.equal(await pelvisToggle.isChecked(),false);
 const witnessToggle=root.locator('[data-hsa-intersection-witnesses]');
 assert.equal(await witnessToggle.isDisabled(),false,'The intersection witness overlay must be enabled only after exact source SHA validation. Runtime diagnostic: '+(await root.getAttribute('data-hsa-intersection-witness-runtime-failure')||'none'));
 assert.equal(await root.getAttribute('data-hsa-intersection-witness-count'),'4',
  'Exactly four previously verified full-mesh intersection witnesses must be available.');
 assert.equal(await root.getAttribute('data-hsa-intersection-witness-rendered-count'),'0',
  'Geometric collision markers must be hidden by default.');
 const witnessManifest=JSON.parse(await root.getAttribute('data-hsa-intersection-witness-manifest'));
 assert.equal(witnessManifest.length,4,'The marker manifest must preserve exactly four geometric witnesses.');
 assert.equal(await root.getAttribute('data-hsa-intersection-witness-runtime-bound-count'),'8',
  'Every witness edge and opposing face must be independently resolved against the loaded GLTF primitives.');
 const negativeBindingChecks=await page.evaluate(()=>window.__HALDO_ANATOMY_TEST_API__&&window.__HALDO_ANATOMY_TEST_API__.runWitnessBindingNegativeChecks());
 assert.ok(negativeBindingChecks,'Test-only runtime witness regression hook must be available.');
 for(const [field] of [['node'],['mesh'],['primitive'],['path']]){
  assert.equal(negativeBindingChecks[field+'Rejected'],true,'A mutated runtime '+field+' association must fail closed.');
  assert.match(negativeBindingChecks[field+'Failure'],/^runtime-source-association-mismatch:/);
 }
 assert.equal(negativeBindingChecks.duplicateAssociationRejected,true,'Duplicate runtime GLB primitive associations must fail closed.');
 assert.match(negativeBindingChecks.duplicateAssociationFailure,/^duplicate-runtime-source-association:/);
 assert.equal(negativeBindingChecks.missingTrustedAssociationRejected,true,'A missing immutable source association must fail closed.');
 assert.match(negativeBindingChecks.missingTrustedAssociationFailure,/^missing-trusted-source-association:/);
 assert.equal(negativeBindingChecks.coordinateRejected,true,'A source triangle with altered coordinates must fail closed.');
 assert.match(negativeBindingChecks.coordinateFailure,/^runtime-coordinate-mismatch:/);
 assert.equal(negativeBindingChecks.wrongPositiveTriangleRejected,true,'A different but valid global triangle index must fail closed when it does not identify the audited source triangle.');
 assert.match(negativeBindingChecks.wrongPositiveTriangleFailure,/^runtime-coordinate-mismatch:/);
 assert.equal(negativeBindingChecks.wrongEdgeIndexRejected,true,'A different edge index must not bind to the audited source segment.');
 assert.match(negativeBindingChecks.wrongEdgeIndexFailure,/^edge-segment-mismatch:/);
 assert.equal(negativeBindingChecks.wrongSegmentRejected,true,'Mutated source edge endpoints must fail closed.');
 assert.match(negativeBindingChecks.wrongSegmentFailure,/^edge-segment-mismatch:/);
 assert.equal(negativeBindingChecks.invalidBarycentricRejected,true,'A negative barycentric weight must fail closed at witness binding.');
 assert.match(negativeBindingChecks.invalidBarycentricFailure,/^invalid-face-barycentric:/);
 assert.equal(negativeBindingChecks.invalidSegmentParameterRejected,true,'A segment parameter outside [0,1] must fail closed.');
 assert.match(negativeBindingChecks.invalidSegmentParameterFailure,/^invalid-segment-parameter:/);
 assert.equal(negativeBindingChecks.invalidIndexRejected,true,'A negative global triangle index must fail closed.');
 assert.match(negativeBindingChecks.invalidIndexFailure,/^invalid-global-triangle-index:/);
 assert.equal(negativeBindingChecks.positionIndexMutationRejected,true,'A mutated runtime POSITION vertex index must fail closed.');
 assert.match(negativeBindingChecks.positionIndexMutationFailure,/^runtime-coordinate-mismatch:/);
 const barycentricCases=negativeBindingChecks.barycentricCases;
 for(const boundary of ['vertexA','vertexB','vertexC','edgeMidpoint'])assert.equal(barycentricCases[boundary],true,'The closed barycentric simplex must allow valid boundary locations: '+boundary);
 for(const invalid of ['negativeWeightRejected','overOneWeightRejected','sumMismatchRejected','nonFiniteRejected'])assert.equal(barycentricCases[invalid],true,'Barycentric validation must reject invalid weights: '+invalid);
 for(const witness of witnessManifest){
  const binding=witness.runtimeBinding;
  assert.ok(binding&&binding.edge&&binding.face,'Every witness must expose both runtime triangle bindings.');
  for(const [role,triangleIndex] of [['edge',witness.edgeTriangleIndex],['face',witness.faceTriangleIndex]]){
   const resolved=binding[role];
   assert.equal(resolved.globalTriangleIndex,triangleIndex,'Runtime binding must preserve the audited global source triangle index.');
   assert.ok(Number.isInteger(resolved.nodeIndex)&&resolved.nodeIndex>=0,'Runtime binding must identify the exact source GLTF node index.');
   assert.ok(Number.isInteger(resolved.meshIndex)&&resolved.meshIndex>=0,'Runtime binding must identify the exact source GLTF mesh index.');
   assert.ok(Number.isInteger(resolved.primitiveIndex)&&resolved.primitiveIndex>=0,'Runtime binding must identify the exact source GLTF primitive index.');
   assert.ok(Number.isInteger(resolved.localTriangleIndex)&&resolved.localTriangleIndex>=0,'Runtime binding must identify the primitive-local triangle index.');
   assert.ok(Number.isInteger(resolved.primitiveElementCount)&&resolved.primitiveElementCount>=3,'Runtime binding must report the primitive element count.');
   assert.ok(Number.isInteger(resolved.positionVertexCount)&&resolved.positionVertexCount>=3,'Runtime binding must report the decoded POSITION vertex count.');
   assert.equal(resolved.elementIndices.length,3,'Runtime binding must preserve all three primitive-local element positions.');
   assert.deepEqual(resolved.elementIndices,[resolved.localTriangleIndex*3,resolved.localTriangleIndex*3+1,resolved.localTriangleIndex*3+2],'Triangle element offsets must be exact and contiguous in the indexed primitive.');
   assert.equal(resolved.positionIndices.length,3,'Runtime binding must preserve all three decoded POSITION indices.');
   assert.ok(resolved.elementIndices.every(value=>Number.isInteger(value)&&value>=0&&value<resolved.primitiveElementCount),'Every runtime element index must be within its primitive.');
   assert.ok(resolved.positionIndices.every(value=>Number.isInteger(value)&&value>=0&&value<resolved.positionVertexCount),'Every runtime POSITION index must be within its decoded vertex attribute.');
   assert.ok(typeof resolved.nodePath==='string'&&resolved.nodePath.startsWith('scene/'),'Runtime binding must preserve the loaded source node path.');
   assert.ok(resolved.maxResidualM<=binding.toleranceM,'Runtime triangle vertices must match the pinned source-frame witness within the declared tolerance.');
  }
  assert.ok(binding.edgeSegmentResidualM<=binding.toleranceM,'The selected runtime source edge must match the stored edge endpoints.');
  assert.ok(binding.edgeIntersectionResidualM<=binding.toleranceM,'The selected runtime edge and segment parameter must reconstruct the witness coordinate.');
  assert.ok(binding.faceIntersectionResidualM<=binding.toleranceM,'The loaded runtime face and barycentric weights must reconstruct the witness coordinate.');
  assert.equal(witness.faceBarycentric.length,3,'Every face witness must contain three barycentric weights.');
  assert.ok(witness.faceBarycentric.every(value=>Number.isFinite(value)&&value>=0&&value<=1),'Every recorded face barycentric weight must remain within the closed unit interval.');
  assert.ok(Math.abs(witness.faceBarycentric.reduce((sum,value)=>sum+value,0)-1)<=1e-10,'Every recorded barycentric triple must sum to one.');
 }
 assert.equal(await root.getAttribute('data-hsa-intersection-witness-primitive-count'),'16',
  'Each of four witnesses must draw two exact triangle outlines, one source edge and one locator.');
 assert.equal(await root.getAttribute('data-hsa-intersection-witness-geometry'),
  'edge-triangle-outline+opposing-face-outline+intersecting-edge+screen-space-point');
 const expectedWitnesses=[
  {id:'left-distal-tibia-fibula-region',assets:[['left_tibia','3553f49a074ab5d7ab63f4ea7d40f14f6d74dca1'],['left_fibula','00ae5b0f862187a81e17e261bab2ae4d98bc1881']],coordinate:[0.09023130113759043,0.08575364215158157,-0.04946540582480759],edgeTriangleIndex:307,edgeIndex:2,faceTriangleIndex:22,segmentT:0.6306004868702697,faceBarycentric:[0.05257300826242506,0.7834445807453788,0.16398241099219613],edgeTriangleVerticesSourceFrame:[[0.08793152868747711,0.08533255755901337,-0.0555468425154686],[0.08286766707897186,0.0832061767578125,-0.056642916053533554],[0.09415723383426666,0.08647247403860092,-0.0390838086605072]],edgeSegmentVerticesSourceFrame:[[0.09415723383426666,0.08647247403860092,-0.0390838086605072],[0.08793152868747711,0.08533255755901337,-0.0555468425154686]],faceTriangleVerticesSourceFrame:[[0.09547737240791321,0.12088800966739655,-0.044186871498823166],[0.09000486135482788,0.08389912545681,-0.04867037385702133],[0.08963124454021454,0.08334967494010925,-0.054956067353487015]]},
  {id:'right-distal-tibia-fibula-region',assets:[['right_tibia','4224bd8f69d43a22bddffce4998630d68f73429a'],['right_fibula','21a81f8463e3109e5838d1475d29721f1ef3ff71']],coordinate:[-0.09023130113759043,0.08575364215158157,-0.04946540582480759],edgeTriangleIndex:307,edgeIndex:2,faceTriangleIndex:22,segmentT:0.6306004868702697,faceBarycentric:[0.05257300826242506,0.7834445807453788,0.16398241099219613],edgeTriangleVerticesSourceFrame:[[-0.08793152868747711,0.08533255755901337,-0.0555468425154686],[-0.08286766707897186,0.0832061767578125,-0.056642916053533554],[-0.09415723383426666,0.08647247403860092,-0.0390838086605072]],edgeSegmentVerticesSourceFrame:[[-0.09415723383426666,0.08647247403860092,-0.0390838086605072],[-0.08793152868747711,0.08533255755901337,-0.0555468425154686]],faceTriangleVerticesSourceFrame:[[-0.09547737240791321,0.12088800966739655,-0.044186871498823166],[-0.09000486135482788,0.08389912545681,-0.04867037385702133],[-0.08963124454021454,0.08334967494010925,-0.054956067353487015]]},
  {id:'left-ankle',assets:[['left_talus','9eccf72db22158a320fb350c2a61cd49ac55d8b4'],['left_tibia','3553f49a074ab5d7ab63f4ea7d40f14f6d74dca1']],coordinate:[0.08439916930556154,0.08481258037649884,-0.045735047325706754],edgeTriangleIndex:950,edgeIndex:0,faceTriangleIndex:305,segmentT:0.9351089778440446,faceBarycentric:[0.17767555668303875,0.48279618541927005,0.3395282578976912],edgeTriangleVerticesSourceFrame:[[0.07955960929393768,0.08450034260749817,-0.04266589134931564],[0.08473500609397888,0.08483424782752991,-0.045948028564453125],[0.08068917691707611,0.0844506174325943,-0.03993077948689461]],edgeSegmentVerticesSourceFrame:[[0.07955960929393768,0.08450034260749817,-0.04266589134931564],[0.08473500609397888,0.08483424782752991,-0.045948028564453125]],faceTriangleVerticesSourceFrame:[[0.07942599058151245,0.08706435561180115,-0.03820694610476494],[0.09117591381072998,0.08552984893321991,-0.04243779182434082],[0.07736536860466003,0.08261429518461227,-0.054363083094358444]]},
  {id:'right-ankle',assets:[['right_talus','619f480f1cacf4764c5303ea7e098f7cef9b5608'],['right_tibia','4224bd8f69d43a22bddffce4998630d68f73429a']],coordinate:[-0.08480648721436093,0.0846346569359897,-0.046328333373369994],edgeTriangleIndex:819,edgeIndex:1,faceTriangleIndex:305,segmentT:0.9128844676966011,faceBarycentric:[0.11194457173320382,0.5220969235761255,0.3659585046906707],edgeTriangleVerticesSourceFrame:[[-0.08330351114273071,0.08371533453464508,-0.04885008931159973],[-0.0855555385351181,0.08254314213991165,-0.050313550978899],[-0.08473500609397888,0.08483424782752991,-0.045948028564453125]],edgeSegmentVerticesSourceFrame:[[-0.0855555385351181,0.08254314213991165,-0.050313550978899],[-0.08473500609397888,0.08483424782752991,-0.045948028564453125]],faceTriangleVerticesSourceFrame:[[-0.07942599058151245,0.08706435561180115,-0.03820694610476494],[-0.09117591381072998,0.08552984893321991,-0.04243779182434082],[-0.07736536860466003,0.08261429518461227,-0.054363083094358444]]}
 ];
 for(let i=0;i<expectedWitnesses.length;i++){
  const actual=witnessManifest[i],expected=expectedWitnesses[i];
  assert.equal(actual.id,expected.id,'The overlay must retain the exact collision witness identity.');
  assert.deepEqual(actual.assets.map(asset=>[asset.id,asset.fileSha]),expected.assets,
   'Every displayed witness must remain pinned to the exact source GLB blob SHAs.');
  assert.deepEqual(actual.coordinate,expected.coordinate,'The overlay coordinate must match the verified body-frame intersection witness.');
  assert.equal(actual.coordinateFrame,'shared source-body coordinates; do not center/scale individual bones');
  assert.equal(actual.edgeTriangleIndex,expected.edgeTriangleIndex);
  assert.equal(actual.edgeIndex,expected.edgeIndex);
  assert.equal(actual.faceTriangleIndex,expected.faceTriangleIndex);
  assert.equal(actual.segmentT,expected.segmentT);
  assert.deepEqual(actual.faceBarycentric,expected.faceBarycentric);
  assert.deepEqual(actual.edgeTriangleVerticesSourceFrame,expected.edgeTriangleVerticesSourceFrame);
  assert.deepEqual(actual.edgeSegmentVerticesSourceFrame,expected.edgeSegmentVerticesSourceFrame);
  assert.deepEqual(actual.faceTriangleVerticesSourceFrame,expected.faceTriangleVerticesSourceFrame);
  const edgePoint=actual.edgeSegmentVerticesSourceFrame[0].map((value,axis)=>
   value+actual.segmentT*(actual.edgeSegmentVerticesSourceFrame[1][axis]-value));
  const facePoint=[0,1,2].map(axis=>
   actual.faceBarycentric[0]*actual.faceTriangleVerticesSourceFrame[0][axis]+
   actual.faceBarycentric[1]*actual.faceTriangleVerticesSourceFrame[1][axis]+
   actual.faceBarycentric[2]*actual.faceTriangleVerticesSourceFrame[2][axis]);
  const distance=(left,right)=>Math.hypot(...left.map((value,axis)=>value-right[axis]));
  assert.ok(distance(edgePoint,actual.coordinate)<=1e-9,
   'Every displayed collision point must reconstruct from its exact source edge segment.');
  assert.ok(distance(facePoint,actual.coordinate)<=1e-9,
   'Every displayed collision point must reconstruct from its exact opposing source triangle.');
 }
 const boundaryToggle=root.locator('[data-hsa-boundary-components]');
 assert.equal(await boundaryToggle.isDisabled(),false,
  'The boundary overlay must unlock only after the runtime GLB coordinate verifier succeeds. Runtime diagnostic: '+(await root.getAttribute('data-hsa-boundary-component-runtime-failure')||'none'));
 assert.equal(await root.getAttribute('data-hsa-boundary-component-evidence-sha'),'4bfff0ce3e990dfd0ac47e6bbe58e494eadcfcfd',
  'The runtime overlay must verify the exact Git-blob-pinned coordinate evidence manifest.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-verified-count'),'4');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-verified-vertices'),'123');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-verified-edges'),'123');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-visible'),'false');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-marker-count'),'0');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-total-markers'),'123');
 const boundaryTopologyChecks=await page.evaluate(()=>window.__HALDO_ANATOMY_TEST_API__&&
  window.__HALDO_ANATOMY_TEST_API__.runBoundaryComponentTopologyNegativeChecks());
 assert.ok(boundaryTopologyChecks,'Runtime boundary topology regression hook must be available.');
 assert.equal(boundaryTopologyChecks.validRecordCount,4,'All four exact source boundary loops must revalidate against loaded GLB triangle indices.');
 assert.equal(boundaryTopologyChecks.allFourRecordsValid,true);
 for(const mutation of ['missingEdgeRejected','wrongIncidentTriangleRejected','duplicateEdgeRejected',
  'incompleteTriangleUnionRejected','outOfRangePositionRejected','wrongNodeAssociationRejected',
  'wrongMeshAssociationRejected','wrongPrimitiveAssociationRejected','outOfRangeFocusTriangleRejected',
  'outOfRangeFocusEdgeRejected','missingVertexRejected','wrongComponentClassificationRejected',
  'nonBoundaryEdgeRejected']){
  assert.equal(boundaryTopologyChecks.mutations[mutation],true,
   'Tampered boundary topology evidence must fail closed: '+mutation);
 }
 console.log('PASS Runtime boundary topology: 4/4 source components independently matched runtime GLB indices; 13 tampered records rejected fail-closed.');
 const boundaryRenderAudit=await page.evaluate(()=>window.__HALDO_ANATOMY_TEST_API__&&
  window.__HALDO_ANATOMY_TEST_API__.runBoundaryComponentRenderAudit());
 assert.ok(boundaryRenderAudit,'Runtime boundary marker render audit hook must be available.');
 assert.equal(boundaryRenderAudit.componentCount,4,'The marker overlay must preserve one component group per verified source boundary.');
 assert.equal(boundaryRenderAudit.lineVertexCount,246,'All 123 verified source boundary edges must remain connected as 246 line endpoints.');
 assert.equal(boundaryRenderAudit.markerVertexCount,123,'Every unique verified source POSITION vertex must have one visible marker.');
 assert.deepEqual(boundaryRenderAudit.components.map(item=>item.markerVertexCount),[17,17,50,39]);
 assert.ok(boundaryRenderAudit.components.every(item=>item.markerCount===item.markerVertexCount&&item.lineVertexCount===item.markerCount*2),
  'Every boundary group must expose exactly its evidence vertices and twice as many line endpoints as vertices.');
 assert.ok(boundaryRenderAudit.components.every(item=>item.lineColorHex===0x00dfff&&item.markerColorHex===0xff2d95&&item.markerSize===7&&item.markerDepthTest===true),
  'Boundary edges and vertex markers must use the tested high-contrast, depth-tested diagnostic style.');

 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-count'),'0',
  'Verified boundary components must remain hidden until explicitly enabled.');
 const boundaryDetails=root.locator('[data-hsa-boundary-details]');
 assert.equal(await boundaryDetails.isVisible(),false,
  'The source-coordinate detail panel must remain hidden before the overlay is enabled.');
 assert.equal(await root.locator('.hsa-layout').evaluate(element=>element.classList.contains('hsa-has-boundary-details')),false,
  'The evidence side column must not reserve space while its detail panel is hidden.');
 await boundaryToggle.click();
 assert.equal(await boundaryToggle.getAttribute('aria-pressed'),'true');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-visible'),'true');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-count'),'4',
  'All four runtime-coordinate-verified boundary components must render when explicitly enabled.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-marker-count'),'123',
  'All 123 verified source POSITION vertices must be marked when all boundary components are visible.');
 assert.equal(await boundaryDetails.isVisible(),true,
  'The verified source detail panel must appear with the boundary overlay.');
 assert.equal(await root.locator('.hsa-layout').evaluate(element=>element.classList.contains('hsa-has-boundary-details')),true,
  'The right information rail must switch to the detailed evidence state when source details are visible.');
 assert.equal(await boundaryDetails.evaluate(element=>element.parentElement===element.closest('.hsa-inspector')),true,
  'Boundary coordinate evidence must live in the right information rail of the responsive workspace.');
 assert.equal(await boundaryDetails.evaluate(element=>element.closest('[data-hsa-stage]')===null),true,
  'The boundary evidence panel must never occlude the 3D canvas.');
 const stageEvidenceBox=await root.locator('[data-hsa-stage]').boundingBox();
 const detailEvidenceBox=await boundaryDetails.boundingBox();
 assert.ok(stageEvidenceBox&&stageEvidenceBox.width>=300&&stageEvidenceBox.height>=220,
  'The visible 3D stage must retain usable dimensions beside the evidence column.');
 assert.ok(detailEvidenceBox&&detailEvidenceBox.width>=240&&detailEvidenceBox.height>=180,
  'The source-coordinate evidence column must remain independently readable and scrollable.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-detail-count'),'4');
 const boundaryDetailsText=await boundaryDetails.textContent();
 const detailCardCount=await boundaryDetails.locator('.hsa-boundary-detail').count();
 assert.equal(detailCardCount,4,'The detail pane must render one card for each visible verified component.');
 const positionIndexCount=(boundaryDetailsText.match(/#\d+ \[/g)||[]).length;
 const positionCoordinateCount=(boundaryDetailsText.match(/\[-?\d+(?:\.\d+)?, -?\d+(?:\.\d+)?, -?\d+(?:\.\d+)?\]/g)||[]).length;
 assert.equal(positionIndexCount,123,'All 123 verified source POSITION indices must be displayed.');
 assert.equal(positionCoordinateCount,123,'All 123 corresponding source-frame coordinates must be displayed.');
 assert.ok(boundaryDetailsText.includes('258, 264, 277, 278, 292, 294, 295, 298, 299, 300, 307, 310, 372, 373, 374, 376, 378'),
  'The complete incident triangle-index list for the left tibia boundary component must be shown.');
 for(const expected of ['left-distal-tibia-fibula-region-candidate','right-distal-tibia-fibula-region-candidate',
  'left-ankle-candidate','right-ankle-candidate','GLB-Asset: left_tibia · Node 1 · Mesh 0 · Primitive 0',
  'Fokus: Dreieck 950 · Kante 0 · Klassifikation closed-loop',
  'Inzidente Dreieck-Indizes:','POSITION-Indizes und Quellkoordinaten (m):','#295 [0.07199009507894516, 0.06817492097616196, -0.06057199835777283]']){
  assert.ok(boundaryDetailsText.includes(expected),
   'The diagnostic panel must expose verified source identity, triangle evidence and raw POSITION coordinates: '+expected);
 }
 assert.deepEqual(JSON.parse(await root.getAttribute('data-hsa-boundary-component-rendered-ids')).sort(),
  ['left-ankle-candidate','left-distal-tibia-fibula-region-candidate','right-ankle-candidate','right-distal-tibia-fibula-region-candidate'].sort());
 const boundaryFaceAudit=await page.evaluate(()=>window.__HALDO_ANATOMY_TEST_API__&&
  window.__HALDO_ANATOMY_TEST_API__.runBoundaryFaceAdjacencyAudit());
 assert.ok(boundaryFaceAudit,'Decoded source-mesh boundary face audit hook must be available.');
 assert.equal(boundaryFaceAudit.recordCount,4,'The geometry audit must preserve all four source boundary components.');
 assert.equal(boundaryFaceAudit.totalBoundaryVertices,123,'The geometry audit must cover all 123 source POSITION vertices.');
 assert.equal(boundaryFaceAudit.totalBoundaryEdges,123,'The geometry audit must cover all 123 source boundary edges.');
 assert.ok(boundaryFaceAudit.records.every(item=>item.boundaryLoopClosed),
  'Each audited boundary component must remain one closed edge loop.');
 assert.ok(boundaryFaceAudit.records.every(item=>item.boundaryFacesAllContainTheirEdge),
  'Every incident source triangle must contain both endpoints of its audited boundary edge.');
 assert.ok(boundaryFaceAudit.records.every(item=>item.boundaryEdgesHaveExactlyOneRuntimeIncidentFace),
  'Every source boundary edge must have exactly one incident face in the decoded runtime mesh.');
 assert.ok(boundaryFaceAudit.records.every(item=>item.boundaryFaceAreaM2.min>0&&item.boundaryFaceNormalTurnDegrees.count>0),
  'Boundary face normals and areas must be computable from non-degenerate decoded source triangles.');
 const bilateralBoundaryAudit=await page.evaluate(()=>window.__HALDO_ANATOMY_TEST_API__&&
  window.__HALDO_ANATOMY_TEST_API__.runBilateralBoundaryComponentAudit());
 assert.ok(bilateralBoundaryAudit,'Bilateral full-mesh and boundary-component audit hook must be available.');
 assert.equal(bilateralBoundaryAudit.pairCount,2,'Tibia and talus bilateral source pairs must both be audited.');

 const bilateralFibulaGeometry=await page.evaluate(()=>window.__HALDO_ANATOMY_TEST_API__&&
  window.__HALDO_ANATOMY_TEST_API__.runBilateralWholeAssetGeometryAudit());
 assert.ok(bilateralFibulaGeometry,'SHA-pinned bilateral fibula full-primitive audit hook must be available.');
 const fibulaPair=bilateralFibulaGeometry.pairs[0];
 assert.ok(fibulaPair&&fibulaPair.leftAsset&&fibulaPair.rightAsset);
 assert.equal(fibulaPair.leftAsset.assetId,'left_fibula');
 assert.equal(fibulaPair.leftAsset.assetGitBlobSha,'00ae5b0f862187a81e17e261bab2ae4d98bc1881');
 assert.equal(fibulaPair.leftAsset.assetBytes,3248);
 assert.equal(fibulaPair.rightAsset.assetId,'right_fibula');
 assert.equal(fibulaPair.rightAsset.assetGitBlobSha,'21a81f8463e3109e5838d1475d29721f1ef3ff71');
 assert.equal(fibulaPair.rightAsset.assetBytes,3236);

 const fibulaRightCoordinateKeys=new Set(fibulaPair.rightAsset.sourceFrameVertices.map(point=>
  point.map(value=>Math.round(value*1e8)).join(',')));
 const fibulaLeftMirrorKeys=fibulaPair.leftAsset.sourceFrameVertices.map(point=>
  [-point[0],point[1],point[2]].map(value=>Math.round(value*1e8)).join(','));
 assert.ok(fibulaLeftMirrorKeys.every(key=>fibulaRightCoordinateKeys.has(key)),
  'All 181 left fibula source-frame vertices must have exact reflected counterparts in the right fibula within 1e-8 m.');
 const fibulaMirrorComparison={
  leftVertexCount:fibulaPair.leftAsset.sourceFrameVertices.length,
  rightVertexCount:fibulaPair.rightAsset.sourceFrameVertices.length,
  uniqueReflectedLeftVertices:new Set(fibulaLeftMirrorKeys).size,
  exactReflectedMatches:fibulaLeftMirrorKeys.filter(key=>fibulaRightCoordinateKeys.has(key)).length,
  coordinateQuantizationM:1e-8
 };

 function auditFibulaSourceTopology(asset,side){
  const vertices=asset.sourceFrameVertices,triangles=asset.sourceTriangles;
  assert.equal(vertices.length,181,'The exact pinned '+side+' fibula must expose 181 decoded POSITION vertices.');
  assert.equal(triangles.length,236,'The exact pinned '+side+' fibula must expose 236 decoded source triangles.');
  const edgeKey=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
  const edgeToFaces=new Map(),faceKeys=new Set();
  for(const triangle of triangles){
   assert.equal(triangle.positionIndices.length,3);
   assert.equal(new Set(triangle.positionIndices).size,3);
   for(const id of triangle.positionIndices)assert.ok(Number.isInteger(id)&&id>=0&&id<vertices.length);
   const faceKey=[...triangle.positionIndices].sort((a,b)=>a-b).join(':');
   assert.ok(!faceKeys.has(faceKey),'The decoded '+side+' fibula must not contain duplicate source-index triangles.');
   faceKeys.add(faceKey);
   const ids=triangle.positionIndices;
   for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
    const key=edgeKey(a,b);
    if(!edgeToFaces.has(key))edgeToFaces.set(key,[]);
    edgeToFaces.get(key).push(triangle.triangleIndex);
   }
  }
  assert.ok([...edgeToFaces.values()].every(faceIds=>faceIds.length===1||faceIds.length===2),
   'The complete '+side+' fibula source primitive must not contain non-manifold POSITION-index edges.');
  const triangleById=new Map(triangles.map(triangle=>[triangle.triangleIndex,triangle]));
  const adjacency=new Map(triangles.map(triangle=>[triangle.triangleIndex,new Set()]));
  for(const faceIds of edgeToFaces.values())if(faceIds.length===2){
   adjacency.get(faceIds[0]).add(faceIds[1]);adjacency.get(faceIds[1]).add(faceIds[0]);
  }
  const unseen=new Set(triangleById.keys()),shells=[];
  while(unseen.size){
   const start=unseen.values().next().value,stack=[start],faceIds=new Set([start]);
   unseen.delete(start);
   while(stack.length){
    const current=stack.pop();
    for(const neighbour of adjacency.get(current)){
     if(unseen.has(neighbour)){unseen.delete(neighbour);faceIds.add(neighbour);stack.push(neighbour);}
    }
   }
   const edgeIncidence=new Map();
   for(const triangleId of faceIds){
    const ids=triangleById.get(triangleId).positionIndices;
    for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
     const key=edgeKey(a,b);edgeIncidence.set(key,(edgeIncidence.get(key)||0)+1);
    }
   }
   const boundaryEdgeKeys=[...edgeIncidence.entries()].filter(([,count])=>count===1).map(([key])=>key);
   shells.push({faceIds:faceIds,faceCount:faceIds.size,boundaryEdgeKeys:boundaryEdgeKeys});
  }
  const shellSizes=shells.map(shell=>shell.faceCount).sort((a,b)=>b-a);
  const boundaryEdges=shells.flatMap(shell=>shell.boundaryEdgeKeys.map(key=>({shell:shell,key:key})));
  const boundaryAdjacency=new Map();
  for(const entry of boundaryEdges){
   const [a,b]=entry.key.split(':').map(Number);
   if(!boundaryAdjacency.has(a))boundaryAdjacency.set(a,new Set());
   if(!boundaryAdjacency.has(b))boundaryAdjacency.set(b,new Set());
   boundaryAdjacency.get(a).add(b);boundaryAdjacency.get(b).add(a);
  }
  const boundaryDegreeCounts={};
  for(const neighbours of boundaryAdjacency.values()){
   const degree=neighbours.size;
   boundaryDegreeCounts[degree]=(boundaryDegreeCounts[degree]||0)+1;
  }
  const boundaryLoops=[];
  const unseenBoundary=new Set(boundaryAdjacency.keys());
  while(unseenBoundary.size){
   const start=unseenBoundary.values().next().value,stack=[start];
   unseenBoundary.delete(start);let count=0;
   while(stack.length){
    const current=stack.pop();count++;
    for(const neighbour of boundaryAdjacency.get(current)){
     if(unseenBoundary.has(neighbour)){unseenBoundary.delete(neighbour);stack.push(neighbour);}
    }
   }
   boundaryLoops.push(count);
  }
  const coordKey=index=>vertices[index].map(value=>Math.round(value*1e8)).join(',');
  const geomEdgeKey=key=>{
   const ids=key.split(':').map(Number);
   return [coordKey(ids[0]),coordKey(ids[1])].sort().join('|');
  };
  const geometricBoundaryLookup=new Map();
  for(const entry of boundaryEdges){
   const signature=geomEdgeKey(entry.key);
   if(!geometricBoundaryLookup.has(signature))geometricBoundaryLookup.set(signature,[]);
   geometricBoundaryLookup.get(signature).push(entry);
  }
  const seamShellPairs=new Map(),residuals=[];
  let unpairedGeometricBoundaryEdges=0,sameShellGeometricPairs=0;
  for(const [signature,entries] of geometricBoundaryLookup){
   assert.ok(entries.length===1||entries.length===2,
    'A '+side+' fibula geometric boundary signature may occur only once or twice: '+signature);
   if(entries.length===1){unpairedGeometricBoundaryEdges++;continue;}
   if(entries[0].shell===entries[1].shell)sameShellGeometricPairs++;
   const idsA=entries[0].key.split(':').map(Number),idsB=entries[1].key.split(':').map(Number);
   assert.ok(idsA.every(id=>!idsB.includes(id)),
    'A duplicated '+side+' fibula seam must retain separate source POSITION indices.');
   const pointsA=idsA.map(id=>vertices[id]),pointsB=idsB.map(id=>vertices[id]);
   const direct=Math.max(
    Math.hypot(...pointsA[0].map((value,axis)=>value-pointsB[0][axis])),
    Math.hypot(...pointsA[1].map((value,axis)=>value-pointsB[1][axis])));
   const reverse=Math.max(
    Math.hypot(...pointsA[0].map((value,axis)=>value-pointsB[1][axis])),
    Math.hypot(...pointsA[1].map((value,axis)=>value-pointsB[0][axis])));
   residuals.push(Math.min(direct,reverse));
   const pairKey=[entries[0].shell.faceCount,entries[1].shell.faceCount].sort((a,b)=>a-b).join(':');
   seamShellPairs.set(pairKey,(seamShellPairs.get(pairKey)||0)+1);
  }
  assert.ok(residuals.every(value=>value<=1e-7),
   'Every duplicated geometric '+side+' fibula seam endpoint must coincide within 0.1 micrometre.');
  const sourceToWelded=[],weldedVertexByCoordinate=new Map();
  for(const point of vertices){
   const key=point.map(value=>Math.round(value*1e8)).join(',');
   if(!weldedVertexByCoordinate.has(key))weldedVertexByCoordinate.set(key,weldedVertexByCoordinate.size);
   sourceToWelded.push(weldedVertexByCoordinate.get(key));
  }
  const weldedEdgeIncidence=new Map(),weldedAdjacency=new Map();
  const vertexLinks=Array.from({length:weldedVertexByCoordinate.size},()=>new Map());
  const addLink=(vertex,from,to)=>{
   if(!vertexLinks[vertex].has(from))vertexLinks[vertex].set(from,new Set());
   vertexLinks[vertex].get(from).add(to);
  };
  for(const triangle of triangles){
   const ids=triangle.positionIndices.map(index=>sourceToWelded[index]);
   weldedAdjacency.set(triangle.triangleIndex,new Set());
   for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
    const key=edgeKey(a,b);
    if(!weldedEdgeIncidence.has(key))weldedEdgeIncidence.set(key,[]);
    weldedEdgeIncidence.get(key).push({triangleIndex:triangle.triangleIndex,from:a,to:b});
   }
   addLink(ids[0],ids[1],ids[2]);addLink(ids[0],ids[2],ids[1]);
   addLink(ids[1],ids[0],ids[2]);addLink(ids[1],ids[2],ids[0]);
   addLink(ids[2],ids[0],ids[1]);addLink(ids[2],ids[1],ids[0]);
  }
  const valenceCounts={};let orientationConflicts=0;
  for(const [key,uses] of weldedEdgeIncidence){
   assert.ok(uses.length===1||uses.length===2,
    'The coordinate-welded '+side+' fibula must not create non-manifold edges: '+key);
   valenceCounts[uses.length]=(valenceCounts[uses.length]||0)+1;
   if(uses.length===2){
    if(uses[0].from!==uses[1].to||uses[0].to!==uses[1].from)orientationConflicts++;
    weldedAdjacency.get(uses[0].triangleIndex).add(uses[1].triangleIndex);
    weldedAdjacency.get(uses[1].triangleIndex).add(uses[0].triangleIndex);
   }
  }
  assert.equal(orientationConflicts,0,'The coordinate-welded '+side+' fibula must have consistent orientation across shared edges.');
  const unseenFaces=new Set(weldedAdjacency.keys()),weldedFaceComponents=[];
  while(unseenFaces.size){
   const start=unseenFaces.values().next().value,stack=[start];
   unseenFaces.delete(start);let count=0;
   while(stack.length){
    const current=stack.pop();count++;
    for(const neighbour of weldedAdjacency.get(current)){
     if(unseenFaces.has(neighbour)){unseenFaces.delete(neighbour);stack.push(neighbour);}
    }
   }
   weldedFaceComponents.push(count);
  }
  assert.equal(weldedFaceComponents.reduce((sum,value)=>sum+value,0),236);
  const vertexLinkTypes={cycle:0,path:0,other:0};
  for(let vertexId=0;vertexId<vertexLinks.length;vertexId++){
   const link=vertexLinks[vertexId];
   assert.ok(link.size>0);
   const degreeValues=[...link.values()].map(neighbours=>neighbours.size);
   assert.ok(degreeValues.every(degree=>degree===1||degree===2),
    'Every coordinate-welded '+side+' fibula vertex link must be a path or cycle, never a branch.');
   const unseen=new Set(link.keys());let components=0;
   while(unseen.size){
    components++;
    const start=unseen.values().next().value,stack=[start];unseen.delete(start);
    while(stack.length){
     const current=stack.pop();
     for(const neighbour of link.get(current)||[]){
      if(unseen.has(neighbour)){unseen.delete(neighbour);stack.push(neighbour);}
     }
    }
   }
   assert.equal(components,1,'Every coordinate-welded '+side+' fibula vertex link must be one connected path or cycle.');
   const endpoints=degreeValues.filter(degree=>degree===1).length;
   if(endpoints===0)vertexLinkTypes.cycle++;
   else if(endpoints===2)vertexLinkTypes.path++;
   else vertexLinkTypes.other++;
  }
  assert.equal(vertexLinkTypes.other,0);
  const eulerCharacteristic=weldedVertexByCoordinate.size-weldedEdgeIncidence.size+triangles.length;
  return {
   assetId:asset.assetId,assetGitBlobSha:asset.assetGitBlobSha,positionCount:vertices.length,
   triangleCount:triangles.length,sourceEdgeCount:edgeToFaces.size,sourceShellSizes:shellSizes,
   sourceBoundaryGraphComponentVertexCounts:boundaryLoops.sort((a,b)=>b-a),sourceBoundaryDegreeCounts:boundaryDegreeCounts,
   sourceBoundaryEdgeEntries:boundaryEdges.length,geometricBoundarySignatures:geometricBoundaryLookup.size,
   geometricSeamPairs:residuals.length,unpairedGeometricBoundaryEdges:unpairedGeometricBoundaryEdges,
   sameShellGeometricPairs:sameShellGeometricPairs,
   seamShellPairDistribution:Object.fromEntries([...seamShellPairs.entries()].sort((a,b)=>a[0].localeCompare(b[0]))),
   maxSeamEndpointResidualM:residuals.length?Math.max(...residuals):null,
   coordinateWelded:{
    vertices:weldedVertexByCoordinate.size,edges:weldedEdgeIncidence.size,triangles:triangles.length,
    edgeValenceCounts:valenceCounts,faceComponents:weldedFaceComponents,
    eulerCharacteristic:eulerCharacteristic,vertexLinkTypes:vertexLinkTypes,orientationConflicts:orientationConflicts
   },
   sourceFrameBoundsM:asset.sourceFrameBoundsM
  };
 }
 const fibulaTopologySummary=[
  auditFibulaSourceTopology(fibulaPair.leftAsset,'left'),
  auditFibulaSourceTopology(fibulaPair.rightAsset,'right')
 ];
 assert.equal(fibulaTopologySummary[0].sourceShellSizes.join(','),fibulaTopologySummary[1].sourceShellSizes.join(','),
  'Bilateral source fibulae must retain matching edge-connected face-shell counts.');
 assert.deepEqual(fibulaTopologySummary[0].sourceBoundaryGraphComponentVertexCounts,fibulaTopologySummary[1].sourceBoundaryGraphComponentVertexCounts,
  'Bilateral source fibulae must retain matching boundary-loop cardinalities.');
 console.log('PASS Fibula bilateral source topology and seam audit: '+JSON.stringify(fibulaTopologySummary));
 console.log('PASS Fibula bilateral mirrored vertex correspondence: '+JSON.stringify(fibulaMirrorComparison));

 assert.ok(bilateralBoundaryAudit.pairs.every(item=>item.leftCandidateComponentIndices.length===1&&item.rightCandidateComponentIndices.length===1),
  'Each selected candidate boundary loop must resolve to exactly one connected component in its complete source primitive.');
 assert.ok(bilateralBoundaryAudit.pairs.every(item=>item.fullMeshMirror.leftToRight.count>0&&item.fullMeshMirror.rightToLeft.count>0),
  'Both full-mesh vertex clouds must be compared after sagittal reflection.');
 assert.ok(bilateralBoundaryAudit.pairs.every(item=>item.leftBoundaryComponents>0&&item.rightBoundaryComponents>0),
  'Both source primitives must expose enumerated boundary components.');
 const tibiaBoundaryPair=bilateralBoundaryAudit.pairs.find(item=>
  item.leftAssetId==='left_tibia'&&item.rightAssetId==='right_tibia');
 assert.ok(tibiaBoundaryPair,'The exact pinned left/right tibia pair must be present in the full boundary audit.');
 assert.equal(tibiaBoundaryPair.leftBoundaryComponents,7,
  'The left tibia source primitive must retain all seven independently connected boundary components.');
 assert.equal(tibiaBoundaryPair.rightBoundaryComponents,7,
  'The right tibia source primitive must retain all seven independently connected boundary components.');
 assert.equal(tibiaBoundaryPair.leftBoundaryEdges,160);
 assert.equal(tibiaBoundaryPair.rightBoundaryEdges,160);
 const talusBoundaryPair=bilateralBoundaryAudit.pairs.find(item=>
  item.leftAssetId==='left_talus'&&item.rightAssetId==='right_talus');
 assert.ok(talusBoundaryPair,'The exact pinned left/right talus pair must be present in the full boundary audit.');
 assert.equal(talusBoundaryPair.leftBoundaryComponents,10);
 assert.equal(talusBoundaryPair.rightBoundaryComponents,10);
 assert.equal(talusBoundaryPair.leftBoundaryEdges,356);
 assert.equal(talusBoundaryPair.rightBoundaryEdges,356);

 for(const side of ['leftComponents','rightComponents']){
  const components=tibiaBoundaryPair[side];
  assert.equal(components.length,7);
  assert.equal(components.reduce((sum,component)=>sum+component.edgeCount,0),160,
   'Every edge in the complete tibia boundary inventory must belong to exactly one connected component.');
  for(let componentIndex=0;componentIndex<components.length;componentIndex++){
   const component=components[componentIndex];
   assert.equal(component.componentIndex,componentIndex,
    'The component index must retain the deterministic descending-edge-count source audit order.');
   assert.equal(component.closedLoop,true,
    'Every reported tibia boundary component must be a connected closed loop.');
   assert.equal(component.degreeMin,2);
   assert.equal(component.degreeMax,2);
   assert.equal(component.boundaryPositionVertices.length,component.vertexCount);
   assert.equal(component.boundaryEdges.length,component.edgeCount);
   const vertexByIndex=new Map(component.boundaryPositionVertices.map(vertex=>
    [vertex.sourcePositionIndex,vertex.sourceFrameCoordinate]));
   assert.equal(vertexByIndex.size,component.vertexCount,
    'Every boundary POSITION index must be unique within its component.');
   assert.ok(component.boundaryPositionVertices.every(vertex=>
    Number.isInteger(vertex.sourcePositionIndex)&&vertex.sourcePositionIndex>=0&&
    Array.isArray(vertex.sourceFrameCoordinate)&&vertex.sourceFrameCoordinate.length===3&&
    vertex.sourceFrameCoordinate.every(Number.isFinite)),
    'Every boundary vertex must retain its exact finite source-frame XYZ coordinate.');
   const computedMin=[Infinity,Infinity,Infinity],computedMax=[-Infinity,-Infinity,-Infinity];
   for(const vertex of component.boundaryPositionVertices){
    vertex.sourceFrameCoordinate.forEach((value,axis)=>{
     computedMin[axis]=Math.min(computedMin[axis],value);
     computedMax[axis]=Math.max(computedMax[axis],value);
    });
   }
   assert.deepEqual(component.boundsSourceFrameM.min,computedMin);
   assert.deepEqual(component.boundsSourceFrameM.max,computedMax);
   assert.deepEqual(component.boundsSourceFrameM.extent,computedMax.map((value,axis)=>value-computedMin[axis]));
   const componentTriangleVertices=new Set();
   for(const edge of component.boundaryEdges){
    assert.equal(edge.sourcePositionIndices.length,2);
    assert.ok(edge.sourcePositionIndices.every(index=>vertexByIndex.has(index)),
     'Every boundary edge endpoint must belong to the same exported connected component.');
    assert.equal(edge.incidentTriangleIndices.length,1,
     'Every source boundary edge must retain exactly one incident triangle witness.');
    assert.equal(edge.runtimeIncidentFaceCount,1);
    assert.ok(edge.sourceFrameEndpoints.every(point=>
     Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)));
    assert.deepEqual(edge.sourceFrameEndpoints[0],vertexByIndex.get(edge.sourcePositionIndices[0]));
    assert.deepEqual(edge.sourceFrameEndpoints[1],vertexByIndex.get(edge.sourcePositionIndices[1]));
    assert.equal(edge.incidentFaces.length,1);
    const face=edge.incidentFaces[0];
    assert.equal(face.triangleIndex,edge.incidentTriangleIndices[0]);
    assert.equal(face.positionIndices.length,3);
    assert.equal(face.sourceFrameCoordinates.length,3);
    assert.ok(face.sourceFrameCoordinates.every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)));
    assert.ok(Number.isFinite(face.areaM2)&&face.areaM2>0&&!face.degenerate);
    assert.ok(Array.isArray(face.normalSourceFrame)&&face.normalSourceFrame.length===3&&face.normalSourceFrame.every(Number.isFinite));
    assert.ok(Math.abs(Math.hypot(...face.normalSourceFrame)-1)<1e-9);
    assert.ok(face.centroidSourceFrame.every(Number.isFinite));
    assert.ok(face.edgeLengthsM.length===3&&face.edgeLengthsM.every(value=>Number.isFinite(value)&&value>0));
    for(const id of face.positionIndices)componentTriangleVertices.add(id);
   }
   assert.equal(component.boundaryIncidentTriangleCount,component.boundaryIncidentTriangleRecords.length);
   assert.equal(component.boundaryIncidentTriangleRecords.length,
    new Set(component.boundaryEdges.flatMap(edge=>edge.incidentTriangleIndices)).size);
   for(const face of component.boundaryIncidentTriangleRecords){
    assert.ok(component.boundaryEdges.some(edge=>edge.incidentTriangleIndices.includes(face.triangleIndex)),
     'Every boundary incident face must be attached to a verified boundary edge.');
   }
   assert.equal(component.oneRingTriangleCount,component.oneRingTriangles.length);
   assert.ok(component.oneRingTriangleCount>=component.boundaryIncidentTriangleCount);
   assert.equal(component.oneRingDegenerateTriangleCount,0,
    'The complete component one-ring must not contain degenerate source triangles.');
   const oneRingIds=new Set(component.oneRingTriangles.map(face=>face.triangleIndex));
   assert.equal(oneRingIds.size,component.oneRingTriangleCount,
    'The one-ring triangle export must not contain duplicate triangle IDs.');
   for(const face of component.oneRingTriangles){
    assert.equal(face.positionIndices.length,3);
    assert.equal(face.sourceFrameCoordinates.length,3);
    assert.ok(face.sourceFrameCoordinates.every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)));
    assert.ok(Number.isFinite(face.areaM2)&&face.areaM2>0&&!face.degenerate);
    assert.ok(face.normalSourceFrame&&face.normalSourceFrame.every(Number.isFinite));
    assert.ok(face.positionIndices.some(index=>vertexByIndex.has(index)),
     'Every one-ring face must touch at least one exact component POSITION vertex.');
   }
  } }
 assert.equal(tibiaBoundaryPair.leftCandidateComponentIndices.length,1);
 assert.equal(tibiaBoundaryPair.rightCandidateComponentIndices.length,1);
 const component3Left=tibiaBoundaryPair.leftComponents[3];
 const component3Right=tibiaBoundaryPair.rightComponents[3];
 for(const [side,component] of [['left',component3Left],['right',component3Right]]){
  assert.ok(component,'The targeted proximal-end component 3 must exist on '+side+'.');
  const wholeMeshBounds=side==='left'?tibiaBoundaryPair.leftSourceFrameBoundsM:tibiaBoundaryPair.rightSourceFrameBoundsM;
  assert.ok(wholeMeshBounds&&wholeMeshBounds.min.length===3&&wholeMeshBounds.max.length===3,
   'The full decoded tibia must expose finite common-source-frame bounds on '+side+'.');
  assert.ok(wholeMeshBounds.min.every(Number.isFinite)&&wholeMeshBounds.max.every(Number.isFinite));
  const wholeMeshVertices=side==='left'?tibiaBoundaryPair.leftSourceFrameVertices:tibiaBoundaryPair.rightSourceFrameVertices;
  const wholeMeshTriangles=side==='left'?tibiaBoundaryPair.leftSourceTriangles:tibiaBoundaryPair.rightSourceTriangles;
  assert.ok(Array.isArray(wholeMeshVertices)&&wholeMeshVertices.length===337,
   'The complete decoded tibia POSITION cloud must be retained for contextual review on '+side+'.');
  assert.ok(Array.isArray(wholeMeshTriangles)&&wholeMeshTriangles.length>0,
   'The complete decoded tibia triangle index list must be retained on '+side+'.');
  assert.ok(wholeMeshVertices.every(point=>Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)));
  assert.ok(wholeMeshTriangles.every(triangle=>Number.isInteger(triangle.triangleIndex)&&
   Array.isArray(triangle.positionIndices)&&triangle.positionIndices.length===3&&
   triangle.positionIndices.every(index=>Number.isInteger(index)&&index>=0&&index<wholeMeshVertices.length)));
  const decodedMin=[Infinity,Infinity,Infinity],decodedMax=[-Infinity,-Infinity,-Infinity];
  wholeMeshVertices.forEach(point=>point.forEach((value,axis)=>{
   decodedMin[axis]=Math.min(decodedMin[axis],value);decodedMax[axis]=Math.max(decodedMax[axis],value);
  }));
  assert.deepEqual(wholeMeshBounds.min,decodedMin,
   'The exported whole-tibia minimum bounds must be independently recomputed from all 337 runtime vertices on '+side+'.');
  assert.deepEqual(wholeMeshBounds.max,decodedMax,
   'The exported whole-tibia maximum bounds must be independently recomputed from all 337 runtime vertices on '+side+'.');
  const wholeMeshHeight=wholeMeshBounds.max[1]-wholeMeshBounds.min[1];
  const componentLowFraction=(component.boundsSourceFrameM.min[1]-wholeMeshBounds.min[1])/wholeMeshHeight;
  const componentHighFraction=(component.boundsSourceFrameM.max[1]-wholeMeshBounds.min[1])/wholeMeshHeight;
  const ringTopInsetM=wholeMeshBounds.max[1]-component.boundsSourceFrameM.max[1];
  assert.ok(wholeMeshHeight>0.3&&componentLowFraction>0.9&&componentHighFraction<1,
   'Component 3 must be located in the upper proximal portion of the actual decoded tibia mesh on '+side+'.');
  assert.ok(ringTopInsetM>0.005&&ringTopInsetM<0.03,
   'The ring-to-maximum-mesh-Y inset must be measured and retained rather than assumed to be the very top surface on '+side+'.');
  assert.equal(component.componentIndex,3);
  assert.equal(component.edgeCount,20,'Component 3 must retain the 20-edge ring on '+side+'.');
  assert.equal(component.vertexCount,20,'Component 3 must retain 20 unique POSITION vertices on '+side+'.');
  assert.equal(component.closedLoop,true);
  assert.equal(component.boundaryPositionVertices.length,20);
  assert.equal(component.boundaryEdges.length,20);
  assert.ok(Math.abs(component.boundsSourceFrameM.min[1]-0.410626)<0.000005,
   'Component 3 lower Y bound must remain in the measured proximal-end range on '+side+'.');
  assert.ok(Math.abs(component.boundsSourceFrameM.max[1]-0.424195)<0.000005,
   'Component 3 upper Y bound must remain at the measured proximal end on '+side+'.');
  assert.ok(component.boundaryIncidentTriangleCount>0);
  assert.equal(component.boundaryIncidentTriangleCount,component.boundaryIncidentTriangleRecords.length);
  assert.ok(component.oneRingTriangleCount>=component.boundaryIncidentTriangleCount);
  assert.equal(component.oneRingTriangleCount,component.oneRingTriangles.length);
 }
 const component3MirrorDistances=component3Left.boundaryPositionVertices.map(vertex=>{
  const reflected=[-vertex.sourceFrameCoordinate[0],vertex.sourceFrameCoordinate[1],vertex.sourceFrameCoordinate[2]];
  return Math.min(...component3Right.boundaryPositionVertices.map(other=>
   Math.hypot(reflected[0]-other.sourceFrameCoordinate[0],
    reflected[1]-other.sourceFrameCoordinate[1],reflected[2]-other.sourceFrameCoordinate[2])));
 });
 assert.ok(component3MirrorDistances.every(value=>value<=1e-9),
  'The exact component-3 ring must have a separately measured mirror correspondence on the opposite tibia.');
 function auditComponent3OneRing(component,side){
  const ringPositionIds=new Set(component.boundaryPositionVertices.map(vertex=>vertex.sourcePositionIndex));
  const edgeIncidence=new Map(),faceAdjacency=new Map(),faceById=new Map();
  for(const face of component.oneRingTriangles){
   faceById.set(face.triangleIndex,face);
   faceAdjacency.set(face.triangleIndex,new Set());
   for(const positionIndex of face.positionIndices){
    assert.ok(Number.isInteger(positionIndex)&&positionIndex>=0,
     'Every component-3 one-ring face must retain exact POSITION indices on '+side+'.');
   }
   assert.ok(Math.abs(Math.hypot(...face.normalSourceFrame)-1)<1e-9,
    'Every component-3 one-ring normal must be a unit vector on '+side+'.');
   for(const [a,b] of [[face.positionIndices[0],face.positionIndices[1]],
                       [face.positionIndices[1],face.positionIndices[2]],
                       [face.positionIndices[2],face.positionIndices[0]]]){
    const key=Math.min(a,b)+':'+Math.max(a,b);
    if(!edgeIncidence.has(key))edgeIncidence.set(key,[]);
    edgeIncidence.get(key).push({triangleIndex:face.triangleIndex,from:a,to:b});
   }
  }
  const valenceCounts=new Map(),sharedEdgeAngles=[];
  for(const [edgeKey,incidences] of edgeIncidence){
   valenceCounts.set(incidences.length,(valenceCounts.get(incidences.length)||0)+1);
   if(incidences.length===2){
    const [a,b]=incidences;
    assert.equal(a.from,b.to,
     'Adjacent component-3 faces must traverse each shared edge in opposite directions on '+side+': '+edgeKey);
    assert.equal(a.to,b.from,
     'Adjacent component-3 faces must traverse each shared edge in opposite directions on '+side+': '+edgeKey);
    faceAdjacency.get(a.triangleIndex).add(b.triangleIndex);
    faceAdjacency.get(b.triangleIndex).add(a.triangleIndex);
    const faceA=faceById.get(a.triangleIndex),faceB=faceById.get(b.triangleIndex);
    const dot=faceA.normalSourceFrame.reduce((sum,value,axis)=>sum+value*faceB.normalSourceFrame[axis],0);
    sharedEdgeAngles.push(Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI);
   }
  }
  assert.equal(valenceCounts.get(1),38,
   'The component-3 one-ring must have exactly 38 boundary/frontier edges on '+side+'.');
  assert.equal(valenceCounts.get(2),38,
   'The component-3 one-ring must have exactly 38 two-face manifold edges on '+side+'.');
  assert.equal(edgeIncidence.size,76,
   'The component-3 one-ring must contain 76 unique undirected edges on '+side+'.');
  assert.equal([...valenceCounts.keys()].filter(value=>value>2).length,0,
   'The component-3 one-ring must not introduce non-manifold edges on '+side+'.');
  const sourceRingEdgeKeys=new Set(component.boundaryEdges.map(edge=>
   Math.min(...edge.sourcePositionIndices)+':'+Math.max(...edge.sourcePositionIndices)));
  assert.equal(sourceRingEdgeKeys.size,20);
  const oneRingBoundaryEdges=[...edgeIncidence.entries()].filter(([,incidences])=>incidences.length===1).map(([key])=>key);
  assert.ok([...sourceRingEdgeKeys].every(key=>oneRingBoundaryEdges.includes(key)),
   'All 20 original component-3 edges must remain on the one-ring boundary on '+side+'.');
  const secondaryFrontierEdges=oneRingBoundaryEdges.filter(key=>!sourceRingEdgeKeys.has(key));
  assert.equal(secondaryFrontierEdges.length,18,
   'The one-ring must expose a separate 18-edge outer frontier on '+side+'.');
  function boundaryLoopSizes(edgeKeys){
   const adjacency=new Map();
   for(const key of edgeKeys){
    const [a,b]=key.split(':').map(Number);
    if(!adjacency.has(a))adjacency.set(a,[]);
    if(!adjacency.has(b))adjacency.set(b,[]);
    adjacency.get(a).push(b);adjacency.get(b).push(a);
   }
   assert.ok([...adjacency.values()].every(neighbours=>neighbours.length===2),
    'Each component-3 one-ring boundary frontier must be a closed degree-2 loop on '+side+'.');
   const unseen=new Set(adjacency.keys()),sizes=[];
   while(unseen.size){
    const start=unseen.values().next().value,stack=[start];
    unseen.delete(start);let vertexCount=0;
    while(stack.length){
     const vertex=stack.pop();vertexCount++;
     for(const neighbour of adjacency.get(vertex)||[]){
      if(unseen.has(neighbour)){unseen.delete(neighbour);stack.push(neighbour);}
     }
    }
    sizes.push(vertexCount);
   }
   return sizes.sort((a,b)=>a-b);
  }
  assert.deepEqual(boundaryLoopSizes(oneRingBoundaryEdges),[18,20],
   'The component-3 one-ring must resolve into the original 20-edge loop and a separate 18-edge frontier loop on '+side+'.');
  const unseenFaces=new Set(faceById.keys()),faceComponentSizes=[];
  while(unseenFaces.size){
   const start=unseenFaces.values().next().value,stack=[start];
   unseenFaces.delete(start);let count=0;
   while(stack.length){
    const faceId=stack.pop();count++;
    for(const neighbour of faceAdjacency.get(faceId)||[]){
     if(unseenFaces.has(neighbour)){unseenFaces.delete(neighbour);stack.push(neighbour);}
    }
   }
   faceComponentSizes.push(count);
  }
  assert.deepEqual(faceComponentSizes,[38],
   'All 38 component-3 one-ring triangles must form one edge-connected surface patch on '+side+'.');
  const uniquePositions=new Set(component.oneRingTriangles.flatMap(face=>face.positionIndices));
  assert.equal(uniquePositions.size,38);
  const oneRingBoundaryPositionIds=new Set(oneRingBoundaryEdges.flatMap(key=>key.split(':').map(Number)));
  assert.equal(oneRingBoundaryPositionIds.size,38,
   'Every POSITION vertex of the local component-3 patch must lie on one of its two measured boundary loops on '+side+'.');
  assert.deepEqual([...oneRingBoundaryPositionIds].sort((a,b)=>a-b),[...uniquePositions].sort((a,b)=>a-b));
  for(const vertexId of uniquePositions){
   const link=new Map(),incidentFaces=component.oneRingTriangles.filter(face=>face.positionIndices.includes(vertexId));
   for(const face of incidentFaces){
    const others=face.positionIndices.filter(index=>index!==vertexId);
    assert.equal(others.length,2);
    for(const [a,b] of [[others[0],others[1]],[others[1],others[0]]]){
     if(!link.has(a))link.set(a,new Set());
     link.get(a).add(b);
    }
   }
   const linkAdjacency=new Map([...link.keys()].map(index=>[index,new Set()]));
   for(const [a,neighbours] of link){
    for(const b of neighbours){
     linkAdjacency.get(a).add(b);
     linkAdjacency.get(b).add(a);
    }
   }
   assert.ok([...linkAdjacency.values()].every(neighbours=>neighbours.size>=1&&neighbours.size<=2),
    'Every component-3 vertex link must be a non-branching path on '+side+': POSITION '+vertexId);
   assert.equal([...linkAdjacency.values()].filter(neighbours=>neighbours.size===1).length,2,
    'Every component-3 boundary vertex link must have exactly two endpoints on '+side+': POSITION '+vertexId);
   const unseen=new Set(linkAdjacency.keys()),stack=[unseen.values().next().value];
   unseen.delete(stack[0]);let linked=0;
   while(stack.length){
    const current=stack.pop();linked++;
    for(const neighbour of linkAdjacency.get(current)){
     if(unseen.has(neighbour)){unseen.delete(neighbour);stack.push(neighbour);}
    }
   }
   assert.equal(linked,linkAdjacency.size,
    'Every component-3 vertex link must be one connected path on '+side+': POSITION '+vertexId);
  }
  assert.equal(uniquePositions.size-edgeIncidence.size+component.oneRingTriangleCount,0,
   'The connected two-boundary one-ring must have Euler characteristic zero on '+side+'.');
  assert.equal(sharedEdgeAngles.length,38);
  assert.ok(sharedEdgeAngles.every(Number.isFinite));
  assert.ok(Math.max(...sharedEdgeAngles)<60,
   'The local one-ring shared-edge normal turns must remain below 60 degrees on '+side+'.');
  const membershipCounts=component.oneRingTriangles.map(face=>
   face.positionIndices.filter(index=>ringPositionIds.has(index)).length);
  assert.deepEqual(membershipCounts.reduce((counts,value)=>
   (counts[value]=(counts[value]||0)+1,counts),{}),{1:18,2:19,3:1},
   'The 38 component-3 faces must retain the measured 18/19/1 ring-vertex membership distribution on '+side+'.');
  const areaSum=component.oneRingTriangles.reduce((sum,face)=>sum+face.areaM2,0);
  assert.ok(Math.abs(areaSum-0.001146167690953949)<1e-12,
   'The source-face area sum for component 3 must match its pinned geometry on '+side+'.');
  return {
   side,faceCount:component.oneRingTriangleCount,uniquePositionCount:uniquePositions.size,
   uniqueEdgeCount:edgeIncidence.size,edgeValence:{boundary:valenceCounts.get(1),manifold:valenceCounts.get(2)},
   boundaryLoopSizes:boundaryLoopSizes(oneRingBoundaryEdges),
   connectedFaceComponents:faceComponentSizes,eulerCharacteristic:0,
   sharedEdgeNormalTurnDegrees:{count:sharedEdgeAngles.length,
    min:Math.min(...sharedEdgeAngles),median:sharedEdgeAngles.slice().sort((a,b)=>a-b)[Math.floor(sharedEdgeAngles.length/2)],
    max:Math.max(...sharedEdgeAngles)},
   ringVertexMembership:membershipCounts.reduce((counts,value)=>(counts[value]=(counts[value]||0)+1,counts),{}),
   oneRingAreaM2:areaSum
  };
 }
 const component3TopologySummary=[
  auditComponent3OneRing(component3Left,'left'),
  auditComponent3OneRing(component3Right,'right')
 ];
 console.log('PASS Component 3 one-ring topology: '+JSON.stringify(component3TopologySummary));
 function auditComponent3FullShell(side,component){
  const vertices=side==='left'?tibiaBoundaryPair.leftSourceFrameVertices:tibiaBoundaryPair.rightSourceFrameVertices;
  const triangles=side==='left'?tibiaBoundaryPair.leftSourceTriangles:tibiaBoundaryPair.rightSourceTriangles;
  assert.equal(vertices.length,337);
  assert.equal(triangles.length,500);
  const triangleById=new Map(triangles.map(triangle=>[triangle.triangleIndex,triangle]));
  assert.equal(triangleById.size,500);
  const edgeKey=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
  const edgeToTriangles=new Map();
  for(const triangle of triangles){
   const ids=triangle.positionIndices;
   for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
    const key=edgeKey(a,b);
    if(!edgeToTriangles.has(key))edgeToTriangles.set(key,[]);
    edgeToTriangles.get(key).push(triangle.triangleIndex);
   }
  }
  assert.ok([...edgeToTriangles.values()].every(ids=>ids.length===1||ids.length===2),
   'The full tibia primitive must not contain edges with more than two incident triangles on '+side+'.');
  const faceAdjacency=new Map(triangles.map(triangle=>[triangle.triangleIndex,new Set()]));
  for(const ids of edgeToTriangles.values())if(ids.length===2){
   faceAdjacency.get(ids[0]).add(ids[1]);faceAdjacency.get(ids[1]).add(ids[0]);
  }
  const unseenFaces=new Set(triangleById.keys()),faceComponents=[];
  while(unseenFaces.size){
   const start=unseenFaces.values().next().value,stack=[start],faceIds=new Set([start]);
   unseenFaces.delete(start);
   while(stack.length){
    const current=stack.pop();
    for(const neighbour of faceAdjacency.get(current)){
     if(unseenFaces.has(neighbour)){unseenFaces.delete(neighbour);faceIds.add(neighbour);stack.push(neighbour);}
    }
   }
   const vertexIds=new Set(),edgeIncidence=new Map();
   for(const triangleId of faceIds){
    const ids=triangleById.get(triangleId).positionIndices;
    ids.forEach(index=>vertexIds.add(index));
    for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
     const key=edgeKey(a,b);edgeIncidence.set(key,(edgeIncidence.get(key)||0)+1);
    }
   }
   const boundaryEdgeKeys=[...edgeIncidence.entries()].filter(([,count])=>count===1).map(([key])=>key);
   faceComponents.push({faceIds:faceIds,vertexIds:vertexIds,edgeIncidence:edgeIncidence,
    boundaryEdgeKeys:boundaryEdgeKeys,faceCount:faceIds.size,edgeCount:edgeIncidence.size,
    eulerCharacteristic:vertexIds.size-edgeIncidence.size+faceIds.size});
  }
  const faceComponentSizes=faceComponents.map(item=>item.faceCount).sort((a,b)=>b-a);
  assert.deepEqual(faceComponentSizes,[121,109,98,90,43,21,18],
   'The complete decoded tibia must partition into the seven pinned edge-connected face shells on '+side+'.');
  const seedTriangleIds=new Set(component.oneRingTriangles.map(face=>face.triangleIndex));
  const shellMatches=faceComponents.filter(shell=>[...seedTriangleIds].every(id=>shell.faceIds.has(id)));
  assert.equal(shellMatches.length,1,
   'Every component-3 one-ring triangle must belong to one and the same full-mesh edge-connected shell on '+side+'.');
  const shell=shellMatches[0];
  assert.equal(shell.faceCount,98,
   'The proximal component-3 shell must contain exactly 98 edge-connected source triangles on '+side+'.');
  assert.equal(shell.vertexIds.size,60);
  assert.equal(shell.edgeCount,157);
  assert.equal(shell.eulerCharacteristic,1);
  assert.equal(shell.boundaryEdgeKeys.length,20,
   'The full 98-triangle component-3 shell must have one 20-edge source boundary on '+side+'.');
  const shellBoundaryPositionIds=new Set(shell.boundaryEdgeKeys.flatMap(key=>key.split(':').map(Number)));
  assert.equal(shellBoundaryPositionIds.size,20);
  const shellBoundaryKeySet=new Set(shell.boundaryEdgeKeys);
  const componentRingEdgeKeys=new Set(component.boundaryEdges.map(edge=>
   edgeKey(edge.sourcePositionIndices[0],edge.sourcePositionIndices[1])));
  assert.deepEqual([...shellBoundaryKeySet].sort(),[...componentRingEdgeKeys].sort(),
   'The full-shell boundary must be exactly the original component-3 20-edge ring on '+side+'.');
  for(const key of shell.boundaryEdgeKeys){
   assert.equal(edgeToTriangles.get(key).length,1,
    'Every component-3 shell boundary edge must remain singly incident in the original POSITION-index topology on '+side+'.');
  }
  const coordinateKey=index=>vertices[index].map(value=>Math.round(value*1e8)).join(',');
  const geometricEdgeKey=key=>{
   const ids=key.split(':').map(Number);
   return [coordinateKey(ids[0]),coordinateKey(ids[1])].sort().join('|');
  };
  const otherShellBoundaryLookup=new Map();
  for(const other of faceComponents){
   if(other===shell)continue;
   for(const key of other.boundaryEdgeKeys){
    const geometricKey=geometricEdgeKey(key);
    if(!otherShellBoundaryLookup.has(geometricKey))otherShellBoundaryLookup.set(geometricKey,[]);
    otherShellBoundaryLookup.get(geometricKey).push({shell:other,key:key});
   }
  }
  const seamCounts=new Map(),matchedCounterpartKeys=new Set(),residuals=[];
  for(const targetKey of shell.boundaryEdgeKeys){
   const geometricKey=geometricEdgeKey(targetKey);
   const matches=otherShellBoundaryLookup.get(geometricKey)||[];
   assert.equal(matches.length,1,
    'Each component-3 boundary edge must have exactly one coordinate-coincident counterpart in a different edge-connected source shell on '+side+': '+targetKey);
   const match=matches[0];
   assert.ok(!matchedCounterpartKeys.has(match.shell.faceCount+':'+match.key),
    'No counterpart boundary edge may be reused for two component-3 ring edges on '+side+'.');
   matchedCounterpartKeys.add(match.shell.faceCount+':'+match.key);
   seamCounts.set(match.shell.faceCount,(seamCounts.get(match.shell.faceCount)||0)+1);
   const targetIds=targetKey.split(':').map(Number),otherIds=match.key.split(':').map(Number);
   assert.ok(targetIds.every(id=>!otherIds.includes(id)),
    'The coordinate-coincident seam must retain duplicated, non-welded POSITION indices on '+side+'.');
   const targetPoints=targetIds.map(id=>vertices[id]),otherPoints=otherIds.map(id=>vertices[id]);
   const direct=Math.max(
    Math.hypot(...targetPoints[0].map((value,axis)=>value-otherPoints[0][axis])),
    Math.hypot(...targetPoints[1].map((value,axis)=>value-otherPoints[1][axis])));
   const reverse=Math.max(
    Math.hypot(...targetPoints[0].map((value,axis)=>value-otherPoints[1][axis])),
    Math.hypot(...targetPoints[1].map((value,axis)=>value-otherPoints[0][axis])));
   const residual=Math.min(direct,reverse);
   assert.ok(residual<=1e-7,
    'Every seam counterpart endpoint must coincide within 0.1 micrometre on '+side+': '+targetKey);
   residuals.push(residual);
  }
  const seamDistribution=Object.fromEntries([...seamCounts.entries()].sort((a,b)=>a[0]-b[0]).map(([count,edges])=>[String(count),edges]));
  assert.deepEqual(seamDistribution,{'90':7,'109':6,'121':7},
   'The 20 component-3 seam edges must map as 7/6/7 onto the three neighboring proximal edge-connected shells on '+side+'.');
  assert.equal(matchedCounterpartKeys.size,20);
  assert.equal(residuals.length,20);
  return {
   side,fullMeshTriangleCount:triangles.length,edgeConnectedShellCount:faceComponents.length,
   edgeConnectedShellSizes:faceComponentSizes,
   component3Shell:{triangles:shell.faceCount,vertices:shell.vertexIds.size,edges:shell.edgeCount,
    eulerCharacteristic:shell.eulerCharacteristic,boundaryEdges:shell.boundaryEdgeKeys.length,
    boundaryLoopVertices:shellBoundaryPositionIds.size},
   geometricSeam:{ringEdges:20,matchedCounterpartEdges:matchedCounterpartKeys.size,
    duplicatedPositionIndices:true,maxEndpointResidualM:Math.max(...residuals),
    counterpartShellTriangleCounts:seamDistribution}
  };
 }
 const component3FullShellSummary=[
  auditComponent3FullShell('left',component3Left),
  auditComponent3FullShell('right',component3Right)
 ];
 console.log('PASS Component 3 full-shell seam topology: '+JSON.stringify(component3FullShellSummary));
 function auditCompleteTibiaSeamNetwork(side){
  const vertices=side==='left'?tibiaBoundaryPair.leftSourceFrameVertices:tibiaBoundaryPair.rightSourceFrameVertices;
  const triangles=side==='left'?tibiaBoundaryPair.leftSourceTriangles:tibiaBoundaryPair.rightSourceTriangles;
  const boundaryComponents=side==='left'?tibiaBoundaryPair.leftComponents:tibiaBoundaryPair.rightComponents;
  assert.equal(vertices.length,337);assert.equal(triangles.length,500);assert.equal(boundaryComponents.length,7);
  const edgeKey=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
  const coordinateKey=index=>vertices[index].map(value=>Math.round(value*1e8)).join(',');
  const geometricEdgeKey=key=>{
   const ids=key.split(':').map(Number);
   return [coordinateKey(ids[0]),coordinateKey(ids[1])].sort().join('|');
  };
  const edgeToTriangles=new Map();
  for(const triangle of triangles){
   const ids=triangle.positionIndices;
   for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
    const key=edgeKey(a,b);
    if(!edgeToTriangles.has(key))edgeToTriangles.set(key,[]);
    edgeToTriangles.get(key).push(triangle.triangleIndex);
   }
  }
  assert.ok([...edgeToTriangles.values()].every(ids=>ids.length===1||ids.length===2),
   'The complete tibia source must not contain non-manifold POSITION-index edges on '+side+'.');
  const faceAdjacency=new Map(triangles.map(triangle=>[triangle.triangleIndex,new Set()]));
  for(const ids of edgeToTriangles.values())if(ids.length===2){
   faceAdjacency.get(ids[0]).add(ids[1]);faceAdjacency.get(ids[1]).add(ids[0]);
  }
  const triangleById=new Map(triangles.map(triangle=>[triangle.triangleIndex,triangle]));
  const unseenFaces=new Set(triangleById.keys()),faceComponents=[];
  while(unseenFaces.size){
   const start=unseenFaces.values().next().value,stack=[start],faceIds=new Set([start]);
   unseenFaces.delete(start);
   while(stack.length){
    const current=stack.pop();
    for(const neighbour of faceAdjacency.get(current)){
     if(unseenFaces.has(neighbour)){unseenFaces.delete(neighbour);faceIds.add(neighbour);stack.push(neighbour);}
    }
   }
   const edgeIncidence=new Map();
   for(const triangleId of faceIds){
    const ids=triangleById.get(triangleId).positionIndices;
    for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
     const key=edgeKey(a,b);edgeIncidence.set(key,(edgeIncidence.get(key)||0)+1);
    }
   }
   faceComponents.push({faceIds:faceIds,faceCount:faceIds.size,
    boundaryEdgeKeys:[...edgeIncidence.entries()].filter(([,count])=>count===1).map(([key])=>key)});
  }
  const faceComponentSizes=faceComponents.map(shell=>shell.faceCount).sort((a,b)=>b-a);
  assert.deepEqual(faceComponentSizes,[121,109,98,90,43,21,18],
   'Both tibiae must retain the seven independently edge-connected source shells on '+side+'.');
  assert.deepEqual(boundaryComponents.map(component=>component.boundaryEdges.length).sort((a,b)=>b-a),
   [36,35,31,20,17,11,10],
   'All seven tibial source boundary loops must retain their measured edge counts on '+side+'.');
  const componentShells=boundaryComponents.map((component,index)=>{
   const componentKeys=new Set(component.boundaryEdges.map(edge=>
    edgeKey(edge.sourcePositionIndices[0],edge.sourcePositionIndices[1])));
   const matches=faceComponents.filter(shell=>shell.boundaryEdgeKeys.length===componentKeys.size&&
    shell.boundaryEdgeKeys.every(key=>componentKeys.has(key)));
   assert.equal(matches.length,1,
    'Each of the seven source boundary loops must be the complete boundary of exactly one edge-connected face shell on '+side+' (component '+index+').');
   return matches[0];
  });
  assert.equal(new Set(componentShells).size,7,
   'The seven original boundary loops must map to seven different full-mesh face shells on '+side+'.');
  const geometricBoundaryLookup=new Map();
  let sourceBoundaryEntryCount=0;
  for(const shell of faceComponents){
   for(const key of shell.boundaryEdgeKeys){
    sourceBoundaryEntryCount++;
    const signature=geometricEdgeKey(key);
    if(!geometricBoundaryLookup.has(signature))geometricBoundaryLookup.set(signature,[]);
    geometricBoundaryLookup.get(signature).push({shell:shell,key:key});
   }
  }
  assert.equal(sourceBoundaryEntryCount,160,
   'The seven complete tibial shells must expose exactly 160 source boundary-edge entries on '+side+'.');
  assert.equal(geometricBoundaryLookup.size,80,
   'The 160 source boundary-edge entries must collapse into exactly 80 geometric seam-edge pairs on '+side+'.');
  const seamShellPairCounts=new Map(),residuals=[];
  for(const [signature,entries] of geometricBoundaryLookup){
   assert.equal(entries.length,2,
    'Every geometric boundary edge must have exactly two source-shell copies and no free or multiply-overlapped edge on '+side+': '+signature);
   const [first,second]=entries;
   assert.notEqual(first.shell,second.shell,
    'A geometric seam pair must connect two different edge-connected source shells on '+side+'.');
   const firstIds=first.key.split(':').map(Number),secondIds=second.key.split(':').map(Number);
   assert.ok(firstIds.every(id=>!secondIds.includes(id)),
    'Each geometric seam pair must preserve separate POSITION indices rather than an already welded edge on '+side+'.');
   const firstPoints=firstIds.map(id=>vertices[id]),secondPoints=secondIds.map(id=>vertices[id]);
   const direct=Math.max(
    Math.hypot(...firstPoints[0].map((value,axis)=>value-secondPoints[0][axis])),
    Math.hypot(...firstPoints[1].map((value,axis)=>value-secondPoints[1][axis])));
   const reverse=Math.max(
    Math.hypot(...firstPoints[0].map((value,axis)=>value-secondPoints[1][axis])),
    Math.hypot(...firstPoints[1].map((value,axis)=>value-secondPoints[0][axis])));
   const residual=Math.min(direct,reverse);
   assert.ok(residual<=1e-7,
    'Every paired source-shell boundary endpoint must coincide within 0.1 micrometre on '+side+'.');
   residuals.push(residual);
   const pairKey=[first.shell.faceCount,second.shell.faceCount].sort((a,b)=>a-b).join(':');
   seamShellPairCounts.set(pairKey,(seamShellPairCounts.get(pairKey)||0)+1);
  }
  const seamShellPairDistribution=Object.fromEntries([...seamShellPairCounts.entries()].sort((a,b)=>a[0].localeCompare(b[0])));
  assert.deepEqual(seamShellPairDistribution,{
   '18:121':3,'18:21':3,'18:43':4,'21:43':3,'21:90':5,'43:109':5,
   '43:90':1,'43:121':4,'90:98':7,'90:109':15,'90:121':8,
   '98:109':6,'98:121':7,'109:121':9
  },'The full tibia seam network must preserve its 80 measured shell-to-shell edge pairings on '+side+'.');

  const weldedVertexByCoordinate=new Map();
  const sourceToWeldedVertex=vertices.map(vertex=>{
   const key=vertex.map(value=>Math.round(value*1e8)).join(',');
   if(!weldedVertexByCoordinate.has(key))weldedVertexByCoordinate.set(key,weldedVertexByCoordinate.size);
   return weldedVertexByCoordinate.get(key);
  });
  assert.equal(weldedVertexByCoordinate.size,252,
   'Coordinate-only seam welding must produce the 252 measured unique tibial vertices on '+side+'.');
  const weldedEdgeIncidence=new Map(),weldedFaceAdjacency=new Map();
  const vertexLinks=Array.from({length:weldedVertexByCoordinate.size},()=>new Map());
  const addLink=(vertex,from,to)=>{
   const link=vertexLinks[vertex];
   if(!link.has(from))link.set(from,new Set());
   link.get(from).add(to);
  };
  for(const triangle of triangles){
   const ids=triangle.positionIndices.map(index=>sourceToWeldedVertex[index]);
   weldedFaceAdjacency.set(triangle.triangleIndex,new Set());
   for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
    const key=edgeKey(a,b);
    if(!weldedEdgeIncidence.has(key))weldedEdgeIncidence.set(key,[]);
    weldedEdgeIncidence.get(key).push({triangleIndex:triangle.triangleIndex,from:a,to:b});
   }
   addLink(ids[0],ids[1],ids[2]);addLink(ids[0],ids[2],ids[1]);
   addLink(ids[1],ids[0],ids[2]);addLink(ids[1],ids[2],ids[0]);
   addLink(ids[2],ids[0],ids[1]);addLink(ids[2],ids[1],ids[0]);
  }
  let orientationConflicts=0;
  for(const [key,uses] of weldedEdgeIncidence){
   assert.equal(uses.length,2,
    'The coordinate-welded tibia must be closed and have exactly two incident faces per edge on '+side+': '+key);
   if(uses[0].from!==uses[1].to||uses[0].to!==uses[1].from)orientationConflicts++;
   weldedFaceAdjacency.get(uses[0].triangleIndex).add(uses[1].triangleIndex);
   weldedFaceAdjacency.get(uses[1].triangleIndex).add(uses[0].triangleIndex);
  }
  assert.equal(orientationConflicts,0,
   'All faces of the coordinate-welded tibia must retain one globally coherent edge winding on '+side+'.');
  const unseenWeldedFaces=new Set(weldedFaceAdjacency.keys()),weldedFaceComponentSizes=[];
  while(unseenWeldedFaces.size){
   const start=unseenWeldedFaces.values().next().value,stack=[start];
   unseenWeldedFaces.delete(start);let count=0;
   while(stack.length){
    const current=stack.pop();count++;
    for(const neighbour of weldedFaceAdjacency.get(current)){
     if(unseenWeldedFaces.has(neighbour)){unseenWeldedFaces.delete(neighbour);stack.push(neighbour);}
    }
   }
   weldedFaceComponentSizes.push(count);
  }
  assert.deepEqual(weldedFaceComponentSizes,[500],
   'Coordinate-only seam welding must connect all 500 tibial triangles into one surface component on '+side+'.');
  for(let vertexId=0;vertexId<vertexLinks.length;vertexId++){
   const link=vertexLinks[vertexId];
   assert.ok(link.size>0,'Every coordinate-welded tibial vertex must have an incident link on '+side+'.');
   assert.ok([...link.values()].every(neighbours=>neighbours.size===2),
    'Every coordinate-welded tibial vertex link must have degree two on '+side+' (vertex '+vertexId+').');
   const unseen=new Set(link.keys());
   let linkComponents=0;
   while(unseen.size){
    linkComponents++;
    const start=unseen.values().next().value,stack=[start];
    unseen.delete(start);
    while(stack.length){
     const current=stack.pop();
     for(const neighbour of link.get(current)||[]){
      if(unseen.has(neighbour)){unseen.delete(neighbour);stack.push(neighbour);}
     }
    }
   }
   assert.equal(linkComponents,1,
    'Every coordinate-welded tibial vertex link must be one closed cycle, with no pinch or split fan, on '+side+' (vertex '+vertexId+').');
  }
  const eulerCharacteristic=weldedVertexByCoordinate.size-weldedEdgeIncidence.size+triangles.length;
  assert.equal(weldedEdgeIncidence.size,750);
  assert.equal(eulerCharacteristic,2,
   'The coordinate-welded closed tibial surface must have Euler characteristic 2 on '+side+'.');
  return {
   side,fullMeshTriangleCount:triangles.length,sourcePositionCount:vertices.length,
   edgeConnectedShellSizes:faceComponentSizes,
   sourceBoundaryLoops:boundaryComponents.map(component=>component.boundaryEdges.length),
   sourceBoundaryEdgeEntries:sourceBoundaryEntryCount,geometricSeamPairs:geometricBoundaryLookup.size,
   maxEndpointResidualM:Math.max(...residuals),seamShellPairDistribution,
   coordinateWeldedClosedSurface:{
    vertices:weldedVertexByCoordinate.size,edges:weldedEdgeIncidence.size,triangles:triangles.length,
    edgeValence:2,faceComponents:weldedFaceComponentSizes.length,eulerCharacteristic:eulerCharacteristic,
    vertexLinks:'one connected cycle each',orientationConflicts:orientationConflicts
   }
  };
 }
 const completeTibiaSeamNetworkSummary=[
  auditCompleteTibiaSeamNetwork('left'),
  auditCompleteTibiaSeamNetwork('right')
 ];
 console.log('PASS Complete tibia seven-shell seam network and coordinate-welded closed surface: '+JSON.stringify(completeTibiaSeamNetworkSummary));

 function auditCompleteTalusSeamNetwork(side){
  const vertices=side==='left'?talusBoundaryPair.leftSourceFrameVertices:talusBoundaryPair.rightSourceFrameVertices;
  const triangles=side==='left'?talusBoundaryPair.leftSourceTriangles:talusBoundaryPair.rightSourceTriangles;
  const boundaryComponents=side==='left'?talusBoundaryPair.leftComponents:talusBoundaryPair.rightComponents;
  assert.equal(vertices.length,890);
  assert.equal(triangles.length,1404);
  assert.equal(boundaryComponents.length,10);
  const edgeKey=(a,b)=>Math.min(a,b)+':'+Math.max(a,b);
  const coordinateKey=index=>vertices[index].map(value=>Math.round(value*1e8)).join(',');
  const geometricEdgeKey=key=>{
   const ids=key.split(':').map(Number);
   return [coordinateKey(ids[0]),coordinateKey(ids[1])].sort().join('|');
  };
  const triangleById=new Map(triangles.map(triangle=>[triangle.triangleIndex,triangle]));
  assert.equal(triangleById.size,1404);
  const edgeToTriangles=new Map();
  for(const triangle of triangles){
   const ids=triangle.positionIndices;
   for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
    const key=edgeKey(a,b);
    if(!edgeToTriangles.has(key))edgeToTriangles.set(key,[]);
    edgeToTriangles.get(key).push(triangle.triangleIndex);
   }
  }
  assert.ok([...edgeToTriangles.values()].every(ids=>ids.length===1||ids.length===2),
   'The full talus POSITION-index topology must have no non-manifold edge on '+side+'.');
  assert.equal([...edgeToTriangles.values()].filter(ids=>ids.length===1).length,356);
  assert.equal([...edgeToTriangles.values()].filter(ids=>ids.length===2).length,1928);
  const sourceFaceAdjacency=new Map(triangles.map(triangle=>[triangle.triangleIndex,new Set()]));
  for(const ids of edgeToTriangles.values())if(ids.length===2){
   sourceFaceAdjacency.get(ids[0]).add(ids[1]);sourceFaceAdjacency.get(ids[1]).add(ids[0]);
  }
  const unseenSourceFaces=new Set(triangleById.keys()),faceComponents=[];
  while(unseenSourceFaces.size){
   const start=unseenSourceFaces.values().next().value,stack=[start],faceIds=new Set([start]);
   unseenSourceFaces.delete(start);
   while(stack.length){
    const current=stack.pop();
    for(const neighbour of sourceFaceAdjacency.get(current)){
     if(unseenSourceFaces.has(neighbour)){unseenSourceFaces.delete(neighbour);faceIds.add(neighbour);stack.push(neighbour);}
    }
   }
   const edgeIncidence=new Map();
   for(const triangleId of faceIds){
    const ids=triangleById.get(triangleId).positionIndices;
    for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
     const key=edgeKey(a,b);edgeIncidence.set(key,(edgeIncidence.get(key)||0)+1);
    }
   }
   faceComponents.push({faceIds:faceIds,faceCount:faceIds.size,
    boundaryEdgeKeys:[...edgeIncidence.entries()].filter(([,count])=>count===1).map(([key])=>key)});
  }
  const faceComponentSizes=faceComponents.map(shell=>shell.faceCount).sort((a,b)=>b-a);
  assert.deepEqual(faceComponentSizes,[264,181,164,156,153,152,130,77,69,58],
   'The complete talus must partition into ten pinned edge-connected source shells on '+side+'.');
  assert.deepEqual(boundaryComponents.map(component=>component.edgeCount).sort((a,b)=>b-a),
   [50,46,43,40,39,34,28,27,25,24],
   'All ten talus source boundary loops must retain their measured edge counts on '+side+'.');
  const matchedShells=boundaryComponents.map((component,index)=>{
   assert.equal(component.closedLoop,true);
   assert.equal(component.degreeMin,2);
   assert.equal(component.degreeMax,2);
   assert.equal(component.boundaryEdges.length,component.edgeCount);
   const componentKeys=new Set(component.boundaryEdges.map(edge=>
    edgeKey(edge.sourcePositionIndices[0],edge.sourcePositionIndices[1])));
   const matches=faceComponents.filter(shell=>shell.boundaryEdgeKeys.length===componentKeys.size&&
    shell.boundaryEdgeKeys.every(key=>componentKeys.has(key)));
   assert.equal(matches.length,1,
    'Each talus inventory loop must match exactly one complete shell boundary on '+side+' component '+index+'.');
   return matches[0];
  });
  assert.equal(new Set(matchedShells).size,10,
   'The ten talus boundary loops must belong to ten distinct source shells on '+side+'.');
  const shellBoundaryLookup=new Map();let boundaryEntryCount=0;
  for(const shell of faceComponents){
   for(const key of shell.boundaryEdgeKeys){
    boundaryEntryCount++;
    const signature=geometricEdgeKey(key);
    if(!shellBoundaryLookup.has(signature))shellBoundaryLookup.set(signature,[]);
    shellBoundaryLookup.get(signature).push({shell:shell,key:key});
   }
  }
  assert.equal(boundaryEntryCount,356);
  assert.equal(shellBoundaryLookup.size,178,
   'The 356 talus shell-boundary entries must form exactly 178 geometric seam pairs on '+side+'.');
  const seamShellPairCounts=new Map(),residuals=[];
  for(const [signature,entries] of shellBoundaryLookup){
   assert.equal(entries.length,2,
    'Every talus geometric boundary edge must have exactly two source-shell copies on '+side+': '+signature);
   const [first,second]=entries;
   assert.notEqual(first.shell,second.shell,
    'Every talus seam pair must connect two different source shells on '+side+'.');
   const firstIds=first.key.split(':').map(Number),secondIds=second.key.split(':').map(Number);
   assert.ok(firstIds.every(id=>!secondIds.includes(id)),
    'Paired talus seams must preserve duplicated POSITION indices on '+side+'.');
   const firstPoints=firstIds.map(id=>vertices[id]),secondPoints=secondIds.map(id=>vertices[id]);
   const direct=Math.max(
    Math.hypot(...firstPoints[0].map((value,axis)=>value-secondPoints[0][axis])),
    Math.hypot(...firstPoints[1].map((value,axis)=>value-secondPoints[1][axis])));
   const reverse=Math.max(
    Math.hypot(...firstPoints[0].map((value,axis)=>value-secondPoints[1][axis])),
    Math.hypot(...firstPoints[1].map((value,axis)=>value-secondPoints[0][axis])));
   const residual=Math.min(direct,reverse);
   assert.ok(residual<=1e-7,
    'Every paired talus seam endpoint must coincide within 0.1 micrometre on '+side+'.');
   residuals.push(residual);
   const pairKey=[first.shell.faceCount,second.shell.faceCount].sort((a,b)=>a-b).join(':');
   seamShellPairCounts.set(pairKey,(seamShellPairCounts.get(pairKey)||0)+1);
  }
  const seamShellPairDistribution=Object.fromEntries([...seamShellPairCounts.entries()].sort((a,b)=>a[0].localeCompare(b[0])));
  assert.deepEqual(seamShellPairDistribution,{
   '130:153':7,'130:156':9,'130:164':5,'130:264':5,
   '152:153':6,'152:156':6,'152:181':10,'153:156':10,'153:164':12,
   '164:181':5,'164:264':21,'181:264':14,
   '58:130':2,'58:156':4,'58:181':4,'58:264':6,'58:77':8,
   '69:152':8,'69:153':4,'69:164':7,'69:181':6,
   '77:152':10,'77:156':5,'77:181':4
  },'The talus must preserve all 178 measured shell-to-shell seam pairings on '+side+'.');

  const weldedVertexByCoordinate=new Map();
  const sourceToWelded=vertices.map(vertex=>{
   const key=vertex.map(value=>Math.round(value*1e8)).join(',');
   if(!weldedVertexByCoordinate.has(key))weldedVertexByCoordinate.set(key,weldedVertexByCoordinate.size);
   return weldedVertexByCoordinate.get(key);
  });
  assert.equal(weldedVertexByCoordinate.size,704,
   'Coordinate-only talus seam welding must produce the 704 measured unique vertices on '+side+'.');
  const weldedEdgeIncidence=new Map(),weldedFaceAdjacency=new Map();
  const vertexLinks=Array.from({length:704},()=>new Map());
  const addLink=(vertex,from,to)=>{
   const link=vertexLinks[vertex];
   if(!link.has(from))link.set(from,new Set());
   link.get(from).add(to);
  };
  for(const triangle of triangles){
   const ids=triangle.positionIndices.map(index=>sourceToWelded[index]);
   weldedFaceAdjacency.set(triangle.triangleIndex,new Set());
   for(const [a,b] of [[ids[0],ids[1]],[ids[1],ids[2]],[ids[2],ids[0]]]){
    const key=edgeKey(a,b);
    if(!weldedEdgeIncidence.has(key))weldedEdgeIncidence.set(key,[]);
    weldedEdgeIncidence.get(key).push({triangleIndex:triangle.triangleIndex,from:a,to:b});
   }
   addLink(ids[0],ids[1],ids[2]);addLink(ids[0],ids[2],ids[1]);
   addLink(ids[1],ids[0],ids[2]);addLink(ids[1],ids[2],ids[0]);
   addLink(ids[2],ids[0],ids[1]);addLink(ids[2],ids[1],ids[0]);
  }
  let orientationConflicts=0;
  for(const [key,uses] of weldedEdgeIncidence){
   assert.equal(uses.length,2,
    'The coordinate-welded talus must be closed and have two incident faces per edge on '+side+': '+key);
   if(uses[0].from!==uses[1].to||uses[0].to!==uses[1].from)orientationConflicts++;
   weldedFaceAdjacency.get(uses[0].triangleIndex).add(uses[1].triangleIndex);
   weldedFaceAdjacency.get(uses[1].triangleIndex).add(uses[0].triangleIndex);
  }
  assert.equal(orientationConflicts,0,
   'The coordinate-welded talus must have consistent triangle winding on '+side+'.');
  const unseenWeldedFaces=new Set(weldedFaceAdjacency.keys()),weldedFaceComponentSizes=[];
  while(unseenWeldedFaces.size){
   const start=unseenWeldedFaces.values().next().value,stack=[start];
   unseenWeldedFaces.delete(start);let count=0;
   while(stack.length){
    const current=stack.pop();count++;
    for(const neighbour of weldedFaceAdjacency.get(current)){
     if(unseenWeldedFaces.has(neighbour)){unseenWeldedFaces.delete(neighbour);stack.push(neighbour);}
    }
   }
   weldedFaceComponentSizes.push(count);
  }
  assert.deepEqual(weldedFaceComponentSizes,[1404],
   'Coordinate-only seam welding must connect all 1,404 talus triangles on '+side+'.');
  for(let vertexId=0;vertexId<vertexLinks.length;vertexId++){
   const link=vertexLinks[vertexId];
   assert.ok(link.size>0);
   assert.ok([...link.values()].every(neighbours=>neighbours.size===2),
    'Every coordinate-welded talus vertex link must have degree two on '+side+' vertex '+vertexId+'.');
   const unseen=new Set(link.keys());let linkComponents=0;
   while(unseen.size){
    linkComponents++;
    const start=unseen.values().next().value,stack=[start];unseen.delete(start);
    while(stack.length){
     const current=stack.pop();
     for(const neighbour of link.get(current)||[]){
      if(unseen.has(neighbour)){unseen.delete(neighbour);stack.push(neighbour);}
     }
    }
   }
   assert.equal(linkComponents,1,
    'Every coordinate-welded talus vertex link must be one closed cycle on '+side+' vertex '+vertexId+'.');
  }
  assert.equal(weldedEdgeIncidence.size,2106);
  const eulerCharacteristic=weldedVertexByCoordinate.size-weldedEdgeIncidence.size+triangles.length;
  assert.equal(eulerCharacteristic,2);
  return {
   side,sourcePositionCount:vertices.length,sourceEdgeCount:edgeToTriangles.size,
   sourceBoundaryEdgeValence:{boundary:356,manifold:1928,nonManifold:0},
   edgeConnectedShellSizes:faceComponentSizes,
   sourceBoundaryLoops:boundaryComponents.map(component=>component.edgeCount),
   sourceBoundaryEdgeEntries:boundaryEntryCount,geometricSeamPairs:shellBoundaryLookup.size,
   maxEndpointResidualM:Math.max(...residuals),seamShellPairDistribution,
   coordinateWeldedClosedSurface:{
    vertices:weldedVertexByCoordinate.size,edges:weldedEdgeIncidence.size,triangles:triangles.length,
    edgeValence:2,faceComponents:weldedFaceComponentSizes.length,eulerCharacteristic:eulerCharacteristic,
    vertexLinks:'one connected cycle each',orientationConflicts:orientationConflicts
   }
  };
 }
 const completeTalusSeamNetworkSummary=[
  auditCompleteTalusSeamNetwork('left'),
  auditCompleteTalusSeamNetwork('right')
 ];
 console.log('PASS Complete talus ten-shell seam network and coordinate-welded closed surface: '+JSON.stringify(completeTalusSeamNetworkSummary));

 function auditTalusSurfaceQuality(side){
  const sourceVertices=side==='left'?talusBoundaryPair.leftSourceFrameVertices:talusBoundaryPair.rightSourceFrameVertices;
  const sourceTriangles=side==='left'?talusBoundaryPair.leftSourceTriangles:talusBoundaryPair.rightSourceTriangles;
  const coordinateToVertex=new Map(),vertices=[],sourceToWelded=[];
  for(const point of sourceVertices){
   const key=point.map(value=>Math.round(value*1e8)).join(',');
   if(!coordinateToVertex.has(key)){
    coordinateToVertex.set(key,vertices.length);
    vertices.push(key.split(',').map(value=>Number(value)*1e-8));
   }
   sourceToWelded.push(coordinateToVertex.get(key));
  }
  const faces=sourceTriangles.map(face=>face.positionIndices.map(index=>sourceToWelded[index]));
  assert.equal(vertices.length,704,
   'The talus surface-quality audit must use the exact 704 coordinate-welded vertices on '+side+'.');
  const surfaceSub=(a,b)=>a.map((value,axis)=>value-b[axis]);
  const surfaceCross=(a,b)=>[
   a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]
  ];
  const surfaceDot=(a,b)=>a.reduce((sum,value,axis)=>sum+value*b[axis],0);
  const surfaceNorm=value=>Math.hypot(...value);
  const areas=[],minimumAngles=[],edgeLengthRatios=[],signedTerms=[],uniqueFaces=new Set();
  const triangles=faces.map((face,triangleIndex)=>{
   assert.equal(new Set(face).size,3,
    'No talus triangle may collapse during coordinate welding on '+side+' #'+triangleIndex+'.');
   const faceKey=[...face].sort((a,b)=>a-b).join(':');
   assert.ok(!uniqueFaces.has(faceKey),
    'No duplicate coordinate-welded talus triangle is allowed on '+side+' #'+triangleIndex+'.');
   uniqueFaces.add(faceKey);
   const points=face.map(index=>vertices[index]);
   const lengths=[
    surfaceNorm(surfaceSub(points[1],points[2])),
    surfaceNorm(surfaceSub(points[2],points[0])),
    surfaceNorm(surfaceSub(points[0],points[1]))
   ];
   const area=surfaceNorm(surfaceCross(surfaceSub(points[1],points[0]),surfaceSub(points[2],points[0])))*0.5;
   assert.ok(Number.isFinite(area)&&area>1e-14,
    'Every coordinate-welded talus triangle must have positive non-degenerate area on '+side+' #'+triangleIndex+'.');
   areas.push(area);
   const angleDegrees=(a,b,opposite)=>Math.acos(Math.max(-1,Math.min(1,
    (a*a+b*b-opposite*opposite)/(2*a*b))))*180/Math.PI;
   const angles=[
    angleDegrees(lengths[1],lengths[2],lengths[0]),
    angleDegrees(lengths[2],lengths[0],lengths[1]),
    angleDegrees(lengths[0],lengths[1],lengths[2])
   ];
   minimumAngles.push(Math.min(...angles));
   edgeLengthRatios.push(Math.max(...lengths)/Math.min(...lengths));
   signedTerms.push(surfaceDot(points[0],surfaceCross(points[1],points[2]))/6);
   return {triangleIndex:triangleIndex,points:points,
    min:[0,1,2].map(axis=>Math.min(...points.map(point=>point[axis]))),
    max:[0,1,2].map(axis=>Math.max(...points.map(point=>point[axis])))};
  });
  const signedVolume=signedTerms.reduce((sum,value)=>sum+value,0);
  const trianglePairMayIntersect=(first,second,tolerance=1e-10)=>{
   const edgeA=[
    surfaceSub(first.points[1],first.points[0]),
    surfaceSub(first.points[2],first.points[1]),
    surfaceSub(first.points[0],first.points[2])
   ];
   const edgeB=[
    surfaceSub(second.points[1],second.points[0]),
    surfaceSub(second.points[2],second.points[1]),
    surfaceSub(second.points[0],second.points[2])
   ];
   const normalA=surfaceCross(edgeA[0],edgeA[1]),normalB=surfaceCross(edgeB[0],edgeB[1]);
   const axes=[normalA,normalB];
   for(const a of edgeA)for(const b of edgeB)axes.push(surfaceCross(a,b));
   for(const edge of edgeA)axes.push(surfaceCross(normalA,edge));
   for(const edge of edgeB)axes.push(surfaceCross(normalB,edge));
   for(const rawAxis of axes){
    const axisLength=surfaceNorm(rawAxis);
    if(axisLength<1e-14)continue;
    const axis=rawAxis.map(value=>value/axisLength);
    const projectionA=first.points.map(point=>surfaceDot(point,axis));
    const projectionB=second.points.map(point=>surfaceDot(point,axis));
    if(Math.max(...projectionA)<Math.min(...projectionB)-tolerance||
       Math.max(...projectionB)<Math.min(...projectionA)-tolerance)return false;
   }
   return true;
  };
  let nonAdjacentFacePairs=0,aabbCandidatePairs=0,nonAdjacentIntersections=0;
  const intersectionWitnesses=[];
  for(let i=0;i<triangles.length;i++){
   for(let j=i+1;j<triangles.length;j++){
    const faceA=faces[i],faceB=faces[j];
    if(faceA.some(vertexId=>faceB.includes(vertexId)))continue;
    nonAdjacentFacePairs++;
    const first=triangles[i],second=triangles[j];
    if([0,1,2].some(axis=>first.max[axis]<second.min[axis]-1e-10||
      second.max[axis]<first.min[axis]-1e-10))continue;
    aabbCandidatePairs++;
    if(trianglePairMayIntersect(first,second)){
     nonAdjacentIntersections++;
     intersectionWitnesses.push([i,j]);
    }
   }
  }
  assert.equal(uniqueFaces.size,1404,
   'All 1,404 talus source triangles must remain unique after coordinate welding on '+side+'.');
  assert.equal(nonAdjacentFacePairs,975925,
   'All 975,925 non-vertex-adjacent talus triangle pairs must be evaluated on '+side+'.');
  assert.equal(aabbCandidatePairs,639,
   'The pinned talus geometry must retain the 639 broad-phase intersection candidates on '+side+'.');
  assert.equal(nonAdjacentIntersections,0,
   'No non-vertex-adjacent talus triangle pair may intersect on '+side+'. Witnesses: '+JSON.stringify(intersectionWitnesses));
  assert.ok(Math.abs(signedVolume)>3e-5&&Math.abs(signedVolume)<3.3e-5,
   'The coordinate-welded closed talus must enclose a finite source-frame volume on '+side+'.');
  return {
   side,vertices:vertices.length,triangles:faces.length,duplicateFaces:faces.length-uniqueFaces.size,
   degenerateTriangles:0,minTriangleAreaM2:Math.min(...areas),
   surfaceAreaM2:areas.reduce((sum,value)=>sum+value,0),
   minimumTriangleAngleDegrees:Math.min(...minimumAngles),
   maximumEdgeLengthRatio:Math.max(...edgeLengthRatios),
   signedVolumeM3:signedVolume,absoluteVolumeM3:Math.abs(signedVolume),
   nonAdjacentFacePairs,axisAlignedBoxCandidates:aabbCandidatePairs,
   nonAdjacentTriangleIntersections:nonAdjacentIntersections,
   intersectionTest:'3D separating-axis projections; triangle vertex-sharing pairs excluded'
  };
 }
 const talusSurfaceQualitySummary=[
  auditTalusSurfaceQuality('left'),
  auditTalusSurfaceQuality('right')
 ];
 assert.ok(talusSurfaceQualitySummary[0].signedVolumeM3*talusSurfaceQualitySummary[1].signedVolumeM3<0,
  'The exact bilateral mirror-derived talus pair must retain opposite signed-volume parity in the common source frame.');
 assert.ok(Math.abs(talusSurfaceQualitySummary[0].absoluteVolumeM3-talusSurfaceQualitySummary[1].absoluteVolumeM3)<=1e-10,
  'The bilateral mirror-derived talus must have matching absolute enclosed volumes.');
 console.log('PASS Talus surface quality and non-adjacent self-intersection audit: '+JSON.stringify(talusSurfaceQualitySummary));


 function auditTibiaSurfaceQuality(side){
  const sourceVertices=side==='left'?tibiaBoundaryPair.leftSourceFrameVertices:tibiaBoundaryPair.rightSourceFrameVertices;
  const sourceTriangles=side==='left'?tibiaBoundaryPair.leftSourceTriangles:tibiaBoundaryPair.rightSourceTriangles;
  const coordinateToVertex=new Map(),vertices=[],sourceToWelded=[];
  for(const point of sourceVertices){
   const key=point.map(value=>Math.round(value*1e8)).join(',');
   if(!coordinateToVertex.has(key)){
    coordinateToVertex.set(key,vertices.length);
    vertices.push(key.split(',').map(value=>Number(value)*1e-8));
   }
   sourceToWelded.push(coordinateToVertex.get(key));
  }
  const faces=sourceTriangles.map(face=>face.positionIndices.map(index=>sourceToWelded[index]));
  assert.equal(vertices.length,252,
   'The surface-quality audit must use the exact 252 coordinate-welded vertices on '+side+'.');
  const surfaceSub=(a,b)=>a.map((value,axis)=>value-b[axis]);
  const surfaceCross=(a,b)=>[
   a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]
  ];
  const surfaceDot=(a,b)=>a.reduce((sum,value,axis)=>sum+value*b[axis],0);
  const surfaceNorm=value=>Math.hypot(...value);
  const areas=[],minimumAngles=[],edgeLengthRatios=[],signedTerms=[],uniqueFaces=new Set();
  const triangles=faces.map((face,triangleIndex)=>{
   assert.equal(new Set(face).size,3,
    'No source triangle may collapse during coordinate welding on '+side+' #'+triangleIndex+'.');
   const faceKey=[...face].sort((a,b)=>a-b).join(':');
   assert.ok(!uniqueFaces.has(faceKey),
    'No duplicate coordinate-welded triangle is allowed on '+side+' #'+triangleIndex+'.');
   uniqueFaces.add(faceKey);
   const points=face.map(index=>vertices[index]);
   const lengths=[
    surfaceNorm(surfaceSub(points[1],points[2])),
    surfaceNorm(surfaceSub(points[2],points[0])),
    surfaceNorm(surfaceSub(points[0],points[1]))
   ];
   const area=surfaceNorm(surfaceCross(surfaceSub(points[1],points[0]),surfaceSub(points[2],points[0])))*0.5;
   assert.ok(Number.isFinite(area)&&area>1e-14,
    'Every coordinate-welded source triangle must have positive non-degenerate area on '+side+' #'+triangleIndex+'.');
   areas.push(area);
   const angleDegrees=(a,b,opposite)=>Math.acos(Math.max(-1,Math.min(1,
    (a*a+b*b-opposite*opposite)/(2*a*b))))*180/Math.PI;
   const angles=[
    angleDegrees(lengths[1],lengths[2],lengths[0]),
    angleDegrees(lengths[2],lengths[0],lengths[1]),
    angleDegrees(lengths[0],lengths[1],lengths[2])
   ];
   minimumAngles.push(Math.min(...angles));
   edgeLengthRatios.push(Math.max(...lengths)/Math.min(...lengths));
   signedTerms.push(surfaceDot(points[0],surfaceCross(points[1],points[2]))/6);
   return {triangleIndex:triangleIndex,points:points,min: [0,1,2].map(axis=>Math.min(...points.map(point=>point[axis]))),
    max:[0,1,2].map(axis=>Math.max(...points.map(point=>point[axis])))};
  });
  const signedVolume=signedTerms.reduce((sum,value)=>sum+value,0);
  const trianglePairMayIntersect=(first,second,tolerance=1e-10)=>{
   const edgeA=[
    surfaceSub(first.points[1],first.points[0]),
    surfaceSub(first.points[2],first.points[1]),
    surfaceSub(first.points[0],first.points[2])
   ];
   const edgeB=[
    surfaceSub(second.points[1],second.points[0]),
    surfaceSub(second.points[2],second.points[1]),
    surfaceSub(second.points[0],second.points[2])
   ];
   const normalA=surfaceCross(edgeA[0],edgeA[1]),normalB=surfaceCross(edgeB[0],edgeB[1]);
   const axes=[normalA,normalB];
   for(const a of edgeA)for(const b of edgeB)axes.push(surfaceCross(a,b));
   for(const edge of edgeA)axes.push(surfaceCross(normalA,edge));
   for(const edge of edgeB)axes.push(surfaceCross(normalB,edge));
   for(const rawAxis of axes){
    const axisLength=surfaceNorm(rawAxis);
    if(axisLength<1e-14)continue;
    const axis=rawAxis.map(value=>value/axisLength);
    const projectionA=first.points.map(point=>surfaceDot(point,axis));
    const projectionB=second.points.map(point=>surfaceDot(point,axis));
    if(Math.max(...projectionA)<Math.min(...projectionB)-tolerance||
       Math.max(...projectionB)<Math.min(...projectionA)-tolerance)return false;
   }
   return true;
  };
  let nonAdjacentFacePairs=0,aabbCandidatePairs=0,nonAdjacentIntersections=0;
  const intersectionWitnesses=[];
  for(let i=0;i<triangles.length;i++){
   for(let j=i+1;j<triangles.length;j++){
    const faceA=faces[i],faceB=faces[j];
    if(faceA.some(vertexId=>faceB.includes(vertexId)))continue;
    nonAdjacentFacePairs++;
    const first=triangles[i],second=triangles[j];
    if([0,1,2].some(axis=>first.max[axis]<second.min[axis]-1e-10||
      second.max[axis]<first.min[axis]-1e-10))continue;
    aabbCandidatePairs++;
    if(trianglePairMayIntersect(first,second)){
     nonAdjacentIntersections++;
     intersectionWitnesses.push([i,j]);
    }
   }
  }
  assert.equal(uniqueFaces.size,500,
   'All 500 source triangles must remain unique after coordinate welding on '+side+'.');
  assert.equal(nonAdjacentFacePairs,121592,
   'All 121,592 non-vertex-adjacent source triangle pairs must be evaluated on '+side+'.');
  assert.equal(aabbCandidatePairs,317,
   'The pinned tibia source geometry must retain the 317 broad-phase intersection candidates on '+side+'.');
  assert.equal(nonAdjacentIntersections,0,
   'No non-vertex-adjacent triangle pair may intersect on '+side+'. Witnesses: '+JSON.stringify(intersectionWitnesses));
  assert.ok(Math.abs(signedVolume)>3e-4&&Math.abs(signedVolume)<3.2e-4,
   'The consistently wound closed tibia must enclose a finite source-frame volume on '+side+'.');
  return {
   side,vertices:vertices.length,triangles:faces.length,duplicateFaces:faces.length-uniqueFaces.size,
   degenerateTriangles:0,minTriangleAreaM2:Math.min(...areas),
   surfaceAreaM2:areas.reduce((sum,value)=>sum+value,0),
   minimumTriangleAngleDegrees:Math.min(...minimumAngles),
   maximumEdgeLengthRatio:Math.max(...edgeLengthRatios),
   signedVolumeM3:signedVolume,absoluteVolumeM3:Math.abs(signedVolume),
   nonAdjacentFacePairs,axisAlignedBoxCandidates:aabbCandidatePairs,
   nonAdjacentTriangleIntersections:nonAdjacentIntersections,
   intersectionTest:'3D separating-axis projections; triangle vertex-sharing pairs excluded'
  };
 }
 const tibiaSurfaceQualitySummary=[
  auditTibiaSurfaceQuality('left'),
  auditTibiaSurfaceQuality('right')
 ];
 assert.ok(tibiaSurfaceQualitySummary[0].signedVolumeM3*tibiaSurfaceQualitySummary[1].signedVolumeM3<0,
  'The exact bilateral mirror-derived tibia pair must retain opposite signed-volume parity in the common source frame.');
 assert.ok(Math.abs(tibiaSurfaceQualitySummary[0].absoluteVolumeM3-tibiaSurfaceQualitySummary[1].absoluteVolumeM3)<=1e-10,
  'The bilateral mirror-derived tibiae must have matching absolute enclosed volumes.');
 console.log('PASS Tibia surface quality and non-adjacent self-intersection audit: '+JSON.stringify(tibiaSurfaceQualitySummary));
 const component3Summary=[['left',component3Left],['right',component3Right]].map(([side,component])=>({
  side,componentIndex:component.componentIndex,edgeCount:component.edgeCount,
  boundaryIncidentTriangleCount:component.boundaryIncidentTriangleCount,
  oneRingTriangleCount:component.oneRingTriangleCount,
  oneRingAreaM2:component.oneRingTriangles.reduce((sum,face)=>sum+face.areaM2,0),
  oneRingDegenerateTriangleCount:component.oneRingDegenerateTriangleCount,
  perimeterM:component.perimeterM,boundsSourceFrameM:component.boundsSourceFrameM,
  wholeMeshBoundsSourceFrameM:side==='left'?tibiaBoundaryPair.leftSourceFrameBoundsM:tibiaBoundaryPair.rightSourceFrameBoundsM,
  componentLowFraction:(component.boundsSourceFrameM.min[1]-(side==='left'?tibiaBoundaryPair.leftSourceFrameBoundsM:tibiaBoundaryPair.rightSourceFrameBoundsM).min[1])/
   ((side==='left'?tibiaBoundaryPair.leftSourceFrameBoundsM:tibiaBoundaryPair.rightSourceFrameBoundsM).max[1]-
    (side==='left'?tibiaBoundaryPair.leftSourceFrameBoundsM:tibiaBoundaryPair.rightSourceFrameBoundsM).min[1]),
  ringTopInsetMm:((side==='left'?tibiaBoundaryPair.leftSourceFrameBoundsM:tibiaBoundaryPair.rightSourceFrameBoundsM).max[1]-
   component.boundsSourceFrameM.max[1])*1000
 }));
 console.log('PASS Focused component 3 geometry contract: '+JSON.stringify(component3Summary));
 console.log('PASS Full tibia boundary inventory: seven closed components per side, 160 edges per tibia, all POSITION coordinates, source-frame bounds and incident-triangle witnesses exported and internally cross-checked.');
 const boundaryVisualEvidenceDirectory=path.join(ROOT,'test-results','anatomy-boundary-audit');
 await fs.mkdir(boundaryVisualEvidenceDirectory,{recursive:true});
 const bilateralBoundaryAuditPath=path.join(boundaryVisualEvidenceDirectory,'bilateral-boundary-component-audit.json');
 await fs.writeFile(bilateralBoundaryAuditPath,JSON.stringify(bilateralBoundaryAudit,null,2)+'\n','utf8');
 const bilateralBoundaryAuditStat=await fs.stat(bilateralBoundaryAuditPath);
 assert.ok(bilateralBoundaryAuditStat.size>1024,'The complete bilateral component comparison must be saved as JSON evidence.');

 const fibulaSourceAuditPath=path.join(ROOT,'test-results','anatomy-boundary-audit','bilateral-fibula-source-topology-audit.json');
 await fs.writeFile(fibulaSourceAuditPath,JSON.stringify({
  method:bilateralFibulaGeometry.method,
  classification:bilateralFibulaGeometry.classification,
  summary:fibulaTopologySummary,
  mirrorComparison:fibulaMirrorComparison,
  leftSource: fibulaPair.leftAsset,
  rightSource: fibulaPair.rightAsset
 },null,2)+'\n','utf8');
 const fibulaSourceAuditStat=await fs.stat(fibulaSourceAuditPath);
 assert.ok(fibulaSourceAuditStat.size>1024,'The decoded bilateral fibula source and topology evidence must be exported as JSON.');

 console.log('PASS Bilateral boundary audit: '+JSON.stringify(bilateralBoundaryAudit.pairs.map(item=>({
  pair:item.leftAssetId+' / '+item.rightAssetId,
  fullMeshMirror:item.fullMeshMirror,
  leftCandidateComponentIndices:item.leftCandidateComponentIndices,
  rightCandidateComponentIndices:item.rightCandidateComponentIndices,
  leftComponents:item.leftComponents.map(c=>({edges:c.edgeCount,vertices:c.vertexCount,closed:c.closedLoop})),
  rightComponents:item.rightComponents.map(c=>({edges:c.edgeCount,vertices:c.vertexCount,closed:c.closedLoop})),
  bestComponentPair:item.componentPairMirrorScores[0]
 }))));
 const boundaryFaceAuditPath=path.join(boundaryVisualEvidenceDirectory,'boundary-face-adjacency-audit.json');
 await fs.writeFile(boundaryFaceAuditPath,JSON.stringify(boundaryFaceAudit,null,2)+'\n','utf8');
 const boundaryFaceAuditStat=await fs.stat(boundaryFaceAuditPath);
 assert.ok(boundaryFaceAuditStat.size>1024,'The complete boundary face and one-ring audit must be saved as a non-empty JSON evidence artifact.');
 console.log('PASS Boundary face audit: '+JSON.stringify(boundaryFaceAudit.records.map(item=>({
  candidateId:item.candidateId,oneRingTriangles:item.oneRingTriangleCount,
  boundaryNormalTurnDegrees:item.boundaryFaceNormalTurnDegrees,
  oneRingSharedEdgeNormalTurnDegrees:item.oneRingSharedEdgeNormalTurnDegrees,
  degenerateBoundaryFaces:item.degenerateBoundaryFaceCount,
  oneRingNonManifoldEdges:item.oneRingBoundaryAdjacentEdgeIncidence.nonManifold
 }))));

 const boundaryOverviewScreenshot=path.join(boundaryVisualEvidenceDirectory,'boundary-components-overview.png');
 const boundaryLayoutScreenshot=path.join(boundaryVisualEvidenceDirectory,'boundary-components-layout.png');
 const boundaryStageScreenshot=path.join(boundaryVisualEvidenceDirectory,'boundary-components-stage.png');
  const leftTibiaLayoutScreenshot=path.join(boundaryVisualEvidenceDirectory,'boundary-components-left-tibia-layout.png');
  const leftTibiaStageScreenshot=path.join(boundaryVisualEvidenceDirectory,'boundary-components-left-tibia-stage.png');
 await root.screenshot({path:boundaryOverviewScreenshot,animations:'disabled'});
 await root.locator('.hsa-layout').screenshot({path:boundaryLayoutScreenshot,animations:'disabled'});
 await root.locator('[data-hsa-stage]').screenshot({path:boundaryStageScreenshot,animations:'disabled'});
 for(const screenshotPath of [boundaryOverviewScreenshot,boundaryLayoutScreenshot,boundaryStageScreenshot]){
  const screenshotStat=await fs.stat(screenshotPath);
  assert.ok(screenshotStat.size>1024,'Boundary visual evidence screenshot must be a non-empty PNG: '+screenshotPath);
 }
 console.log('PASS Visual evidence: overview and 3D-stage screenshots saved with all four verified, unclassified boundary overlays visible.');
 const footToggle=root.locator('label.hsa-region').filter({hasText:'Füße'});
 const legToggle=root.locator('label.hsa-region').filter({hasText:'Beine'});
 const footRegion=footToggle.locator('input[data-hsa-region="foot"]');
 const legRegion=legToggle.locator('input[data-hsa-region="leg"]');
 await footToggle.click();
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-count'),'2',
  'Hiding the foot layer must hide both talus boundary components while retaining the two tibial components.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-detail-count'),'2');
 const filteredBoundaryDetails=await boundaryDetails.textContent();
 assert.equal((filteredBoundaryDetails.match(/#\d+ \[/g)||[]).length,34,
  'The two visible tibial components must expose exactly their 34 source POSITION indices.');
 assert.equal((filteredBoundaryDetails.match(/\[-?\d+(?:\.\d+)?, -?\d+(?:\.\d+)?, -?\d+(?:\.\d+)?\]/g)||[]).length,34,
  'The two visible tibial components must expose all 34 source coordinates.');
 assert.ok(!filteredBoundaryDetails.includes('left-ankle-candidate')&&!filteredBoundaryDetails.includes('right-ankle-candidate'),
  'The diagnostic panel must list only the currently visible source components.');
 assert.deepEqual(JSON.parse(await root.getAttribute('data-hsa-boundary-component-rendered-ids')).sort(),
  ['left-distal-tibia-fibula-region-candidate','right-distal-tibia-fibula-region-candidate'].sort());
 await legToggle.click();
 assert.equal(await legRegion.isChecked(),false,
  'The visible Beine layer label must actually disable the leg source meshes.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-count'),'0',
  'Hiding the leg layer as well must hide every source boundary component.');
 assert.equal(await boundaryDetails.isVisible(),false,
  'The source detail panel must hide when region filters hide all source components.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-detail-count'),'0');
 await footToggle.click();
 await legToggle.click();
 assert.equal(await footRegion.isChecked(),true);
 assert.equal(await legRegion.isChecked(),true);
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-count'),'4',
  'Restoring the foot and leg layers must restore all four boundary components.');

 const leftTibia=root.locator('[data-hsa-part="left_tibia"]');
 await leftTibia.click();
 await root.locator('[data-hsa-isolate]').click();
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-count'),'1',
  'Isolating left_tibia must display only its source boundary component.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-marker-count'),'17',
  'The isolated left tibia must display 17 high-contrast source-coordinate vertex markers.');
 assert.deepEqual(JSON.parse(await root.getAttribute('data-hsa-boundary-component-rendered-ids')),
  ['left-distal-tibia-fibula-region-candidate']);
 assert.equal(await root.getAttribute('data-hsa-boundary-component-detail-count'),'1');
 const isolatedBoundaryDetails=await boundaryDetails.textContent();
 assert.equal((isolatedBoundaryDetails.match(/#\d+ \[/g)||[]).length,17,
  'Isolating left_tibia must display exactly its 17 verified source POSITION indices.');
 assert.equal((isolatedBoundaryDetails.match(/\[-?\d+(?:\.\d+)?, -?\d+(?:\.\d+)?, -?\d+(?:\.\d+)?\]/g)||[]).length,17,
  'Isolating left_tibia must display all 17 matching source coordinates.');
 assert.ok(isolatedBoundaryDetails.includes('left-distal-tibia-fibula-region-candidate'));
 assert.ok(!isolatedBoundaryDetails.includes('right-distal-tibia-fibula-region-candidate')&&!isolatedBoundaryDetails.includes('left-ankle-candidate'),
  'Isolation must filter source diagnostics to the selected source mesh only.');
 await root.locator('[data-hsa-reset]').click();
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 await root.locator('.hsa-layout').screenshot({path:leftTibiaLayoutScreenshot,animations:'disabled'});
 const boundaryFocusButton=root.locator('[data-hsa-boundary-focus]');
 assert.equal(await boundaryFocusButton.isDisabled(),false,
  'The camera-only boundary focus must be available while the verified isolated tibia markers are visible.');
 const tibiaFitDistance=Number(await root.getAttribute('data-hsa-camera-distance'));
 const tibiaFitUp=JSON.parse(await root.getAttribute('data-hsa-camera-up'));
 assert.ok(Number.isFinite(tibiaFitDistance)&&tibiaFitDistance>0,'The isolated tibia camera fit must expose a finite positive camera distance.');
 await boundaryFocusButton.click();
 assert.equal(await root.getAttribute('data-hsa-boundary-camera-focused'),'true',
  'The boundary focus action must enter its explicit close-up camera state.');
 assert.equal(await root.getAttribute('data-hsa-boundary-camera-focus-marker-count'),'17',
  'The close-up must target exactly the 17 verified left-tibia boundary vertices.');
 assert.deepEqual(JSON.parse(await root.getAttribute('data-hsa-boundary-camera-focus-ids')),
  ['left-distal-tibia-fibula-region-candidate']);
 const tibiaFocusDistance=Number(await root.getAttribute('data-hsa-camera-distance'));
 assert.ok(Number.isFinite(tibiaFocusDistance)&&tibiaFocusDistance<tibiaFitDistance*.5,
  'The boundary focus must move the camera materially closer to the 17 source vertices.');
 const tibiaPlaneAlignment=Number(await root.getAttribute('data-hsa-boundary-camera-plane-normal-alignment'));
 assert.ok(Number.isFinite(tibiaPlaneAlignment)&&tibiaPlaneAlignment>=0.98,
  'The isolated tibia camera must look along the fitted plane of its 17 verified boundary vertices.');
 const tibiaOutwardAlignment=Number(await root.getAttribute('data-hsa-boundary-camera-outward-alignment'));
 assert.ok(Number.isFinite(tibiaOutwardAlignment)&&tibiaOutwardAlignment>0,
  'The isolated tibia camera must approach the boundary from the exterior side of the original source mesh, not through the bone shaft.');
 const tibiaPlaneNormal=JSON.parse(await root.getAttribute('data-hsa-boundary-camera-plane-normal'));
 const tibiaCameraDirection=JSON.parse(await root.getAttribute('data-hsa-boundary-camera-focus-direction'));
 const tibiaCameraUp=JSON.parse(await root.getAttribute('data-hsa-camera-up'));
 const tibiaPlaneMaxResidual=Number(await root.getAttribute('data-hsa-boundary-camera-plane-max-residual'));
 const tibiaPlaneRmsResidual=Number(await root.getAttribute('data-hsa-boundary-camera-plane-rms-residual'));
 const dot=(a,b)=>a.reduce((sum,value,index)=>sum+value*b[index],0);
 assert.ok(Math.abs(dot(tibiaPlaneNormal,tibiaCameraDirection))>=0.98,
  'The actual close-up direction must align with the verified boundary least-squares normal.');
 assert.ok(Number.isFinite(tibiaPlaneMaxResidual)&&tibiaPlaneMaxResidual<=0.008,
  'All 17 boundary vertices must remain within 8 mm of their computed geometric camera-reference plane.');
 assert.ok(Number.isFinite(tibiaPlaneRmsResidual)&&tibiaPlaneRmsResidual<=0.003,
  'The root-mean-square boundary plane residual must remain at or below 3 mm.');
 assert.ok(Math.abs(dot(tibiaPlaneNormal,tibiaCameraUp))<=0.02,
  'The close-up camera up vector must remain perpendicular to its view direction.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-marker-count'),'17',
  'Camera focus must preserve all 17 exact runtime boundary markers.');
 assert.match(await root.locator('[data-hsa-progress]').innerText(),/Nur die Kamera wurde bewegt; GLB-Meshes, Originaltransforms und Quellkoordinaten blieben unverändert/);
 await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
 const tibiaProjectedMarkers=JSON.parse(await root.getAttribute('data-hsa-boundary-camera-projected-marker-positions'));
 assert.equal(tibiaProjectedMarkers.length,17,
  'The close-up must project each of the 17 exact source POSITION vertices into the camera frame.');
 assert.ok(tibiaProjectedMarkers.every(point=>Number.isFinite(point.x)&&Number.isFinite(point.y)&&Number.isFinite(point.z)&&point.z>=-1&&point.z<=1),
  'Every source boundary marker must lie inside the camera clipping volume in the focused close-up.');
 const tibiaStage=root.locator('[data-hsa-stage]');
 const tibiaStagePng=await tibiaStage.screenshot({path:leftTibiaStageScreenshot,animations:'disabled'});
 const stageGeometry=await tibiaStage.evaluate(stage=>{
  const stageRect=stage.getBoundingClientRect();
  const canvas=stage.querySelector('canvas');
  if(!canvas)throw new Error('The anatomy WebGL canvas is missing from the boundary evidence stage.');
  const canvasRect=canvas.getBoundingClientRect();
  return {
   stageWidth:stageRect.width,stageHeight:stageRect.height,
   canvasLeft:canvasRect.left-stageRect.left,canvasTop:canvasRect.top-stageRect.top,
   canvasWidth:canvasRect.width,canvasHeight:canvasRect.height
  };
 });
 const markerPixelAudit=await page.evaluate(async({pngBase64,geometry,markers})=>{
  const bytes=Uint8Array.from(atob(pngBase64),character=>character.charCodeAt(0));
  const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
  const imageCanvas=document.createElement('canvas');
  imageCanvas.width=bitmap.width;imageCanvas.height=bitmap.height;
  const context=imageCanvas.getContext('2d',{willReadFrequently:true});
  context.drawImage(bitmap,0,0);
  const image=context.getImageData(0,0,bitmap.width,bitmap.height);
  const scaleX=bitmap.width/geometry.stageWidth,scaleY=bitmap.height/geometry.stageHeight;
  const results=markers.map(marker=>{
   const centerX=(geometry.canvasLeft+(marker.x+1)*.5*geometry.canvasWidth)*scaleX;
   const centerY=(geometry.canvasTop+(1-marker.y)*.5*geometry.canvasHeight)*scaleY;
   let matchingPixels=0;
   for(let dy=-5;dy<=5;dy++)for(let dx=-5;dx<=5;dx++){
    const x=Math.round(centerX)+dx,y=Math.round(centerY)+dy;
    if(x<0||y<0||x>=bitmap.width||y>=bitmap.height)continue;
    const offset=(y*bitmap.width+x)*4;
    const red=image.data[offset],green=image.data[offset+1],blue=image.data[offset+2],alpha=image.data[offset+3];
    if(alpha>200&&red>150&&green<125&&blue>75&&red>green*1.4&&blue>green*1.3)matchingPixels++;
   }
   return {matchingPixels};
  });
  return {imageWidth:bitmap.width,imageHeight:bitmap.height,visibleMarkerCount:results.filter(result=>result.matchingPixels>0).length,
   minimumMarkerPixels:Math.min(...results.map(result=>result.matchingPixels)),totalMatchingPixels:results.reduce((sum,result)=>sum+result.matchingPixels,0)};
 },{pngBase64:tibiaStagePng.toString('base64'),geometry:stageGeometry,markers:tibiaProjectedMarkers});
 assert.equal(markerPixelAudit.visibleMarkerCount,17,
  'The captured close-up PNG must contain magenta pixels at all 17 independently projected source-marker positions; geometric counts alone are insufficient: '+JSON.stringify(markerPixelAudit));
 assert.ok(markerPixelAudit.totalMatchingPixels>=17,
  'The focused stage PNG must contain actual high-contrast marker pixels, not only projected coordinates.');
 await boundaryFocusButton.click();
 assert.equal(await root.getAttribute('data-hsa-boundary-camera-focused'),'false',
  'The focus toggle must restore the selected bone framing.');
 const tibiaRestoredDistance=Number(await root.getAttribute('data-hsa-camera-distance'));
 assert.ok(Math.abs(tibiaRestoredDistance-tibiaFitDistance)<=tibiaFitDistance*.001,
  'Resetting the close-up must restore the original isolated-tibia camera distance.');
 assert.deepEqual(JSON.parse(await root.getAttribute('data-hsa-camera-up')),tibiaFitUp,
  'Resetting the close-up must restore the original camera up-vector as well as its distance.');
 for(const screenshotPath of [leftTibiaLayoutScreenshot,leftTibiaStageScreenshot]){
  const screenshotStat=await fs.stat(screenshotPath);
  assert.ok(screenshotStat.size>1024,'Focused left-tibia boundary evidence must be a non-empty PNG: '+screenshotPath);
 }
 console.log('PASS Focused tibia evidence: 17 verified boundary vertices receive a separate camera-only close-up and restore the isolated bone view without changing source geometry.');
  await root.locator('[data-hsa-show-all]').click();
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-count'),'4',
  'Show-all must restore all four verified boundary components after isolation.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-marker-count'),'123',
  'Show-all must restore all 123 verified source-coordinate vertex markers.');
 const restoredBoundaryDetails=await boundaryDetails.textContent();
 assert.equal((restoredBoundaryDetails.match(/#\d+ \[/g)||[]).length,123,
  'Show-all must restore all 123 source POSITION indices in the detail panel.');
 assert.equal((restoredBoundaryDetails.match(/\[-?\d+(?:\.\d+)?, -?\d+(?:\.\d+)?, -?\d+(?:\.\d+)?\]/g)||[]).length,123,
  'Show-all must restore all 123 source coordinates in the detail panel.');

 await boundaryToggle.click();
 assert.equal(await boundaryToggle.getAttribute('aria-pressed'),'false');
 assert.equal(await boundaryDetails.isVisible(),false,
  'The source detail panel must hide when the boundary overlay is disabled.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-count'),'0',
  'The boundary overlay must hide cleanly without modifying source meshes.');
 assert.equal(await root.getAttribute('data-hsa-boundary-component-rendered-marker-count'),'0',
  'All source boundary vertex markers must hide together with their line components.');
 console.log('PASS Boundary source diagnostics: 4/4 components, 123/123 POSITION indices and coordinates, full incident-triangle lists, region filtering, isolation, show-all and hide lifecycle.');
 await witnessToggle.click();
 assert.equal(await witnessToggle.getAttribute('aria-pressed'),'true');
 assert.equal(await root.getAttribute('data-hsa-intersection-witness-rendered-count'),'4',
  'All four collision markers must render in the body-frame view when explicitly enabled.');
 const localSkull=root.locator('[data-hsa-local-skull]');
 assert.equal(await localSkull.isDisabled(),false,'The local skull preview is enabled only after its GLB loads.');
 assert.equal(await localSkull.isChecked(),false,'The unregistered skull source frame must be hidden by default.');
 await localSkull.check();
 assert.equal(await root.getAttribute('data-hsa-intersection-witness-rendered-count'),'0',
  'Body-frame collision markers must be hidden while the separate unregistered skull frame is active.');
 assert.match(await root.locator('[data-hsa-status]').innerText(),/Separater Schädel-Quellraum aktiv · nicht registriert/);
 assert.match(await root.locator('[data-hsa-progress]').innerText(),/Keine geschätzte Transformation wurde angewendet/);
 const bodyRegionInputs=root.locator('[data-hsa-regions] input[data-hsa-region]');
 for(let i=0;i<await bodyRegionInputs.count();i++)assert.equal(await bodyRegionInputs.nth(i).isDisabled(),true,'Body-frame controls must be locked while the separate skull frame is active.');
 await localSkull.uncheck();
 assert.equal(await root.getAttribute('data-hsa-intersection-witness-rendered-count'),'4',
  'The four collision markers must return when the shared body-frame view is restored.');
 await witnessToggle.click();
 assert.equal(await witnessToggle.getAttribute('aria-pressed'),'false');
 assert.equal(await root.getAttribute('data-hsa-intersection-witness-rendered-count'),'0',
  'Collision markers must be hidden again when the overlay is switched off.');
 assert.match(await root.locator('[data-hsa-status]').innerText(),/Körperrahmen aktiv · Schädelquelle getrennt/);
 for(let i=0;i<await bodyRegionInputs.count();i++)assert.equal(await bodyRegionInputs.nth(i).isDisabled(),false,'Body-frame controls must be restored after leaving the skull preview.');
 const fullBodyVisibleIds=JSON.parse(await root.getAttribute('data-hsa-visible-body-source-part-ids'));
 assert.equal(fullBodyVisibleIds.length,178,'The shared body-frame view must expose exactly the 178 non-skull source parts.');
 assert.equal(await root.getAttribute('data-hsa-visible-body-source-part-count'),'178');

 assert.equal(await root.getAttribute('data-hsa-intersection-witness-focus-available-count'),'4',
  'All four pair-focus options must be available only after both SHA-pinned source meshes are loaded.');
 const witnessFocusSelect=root.locator('[data-hsa-witness-focus-select]');
 const meshPairOptionText=await witnessFocusSelect.locator('option').allTextContents();
 assert.deepEqual(meshPairOptionText.slice(1),[
  'Links · distal · Tibia / Fibula',
  'Rechts · distal · Tibia / Fibula',
  'Links · Sprunggelenkbereich · Tibia / Talus',
  'Rechts · Sprunggelenkbereich · Tibia / Talus'
 ],'The visible pair selector must use source-frame region labels, not misclassify distal tibia/fibula candidates as proximal joints.');
 assert.ok(!meshPairOptionText.join(' ').toLowerCase().includes('proximal'),
  'No distal tibia/fibula witness may be presented as a proximal structure.');
 assert.match(await root.locator('[data-hsa-witness-focus-controls]').innerText(),/Mesh-Paar/);

 const witnessFocusButton=root.locator('[data-hsa-witness-focus]');
 const witnessFocusClear=root.locator('[data-hsa-witness-focus-clear]');
 assert.equal(await witnessFocusSelect.isDisabled(),false);
 for(const expected of expectedWitnesses){
  await witnessFocusSelect.selectOption(expected.id);
  assert.equal(await witnessFocusButton.isDisabled(),false,
   'Pair focus must become available for the selected, fully loaded and SHA-pinned witness: '+expected.id);
  await witnessFocusButton.click();
  assert.equal(await root.getAttribute('data-hsa-intersection-witness-focus-id'),expected.id,
   'The viewer must enter the exact selected mesh-pair focus: '+expected.id);
  assert.deepEqual(JSON.parse(await root.getAttribute('data-hsa-intersection-witness-focused-part-ids')),
   expected.assets.map(asset=>asset[0]),
   'Pair focus must expose exactly the two source mesh IDs named by the witness: '+expected.id);
  assert.deepEqual(JSON.parse(await root.getAttribute('data-hsa-visible-body-source-part-ids')),
   expected.assets.map(asset=>asset[0]).sort(),
   'The viewer must actually set visible=true on only the two source mesh IDs in the selected pair: '+expected.id);
  assert.equal(await root.getAttribute('data-hsa-visible-body-source-part-count'),'2',
   'The runtime-visible body mesh set must contain exactly two source parts in pair focus: '+expected.id);
  assert.equal(await root.getAttribute('data-hsa-intersection-witness-focused-part-count'),'2',
   'The focused view must contain exactly two original source parts: '+expected.id);
  assert.equal(await root.getAttribute('data-hsa-intersection-witness-rendered-count'),'1',
   'Only the selected pair collision witness may render in focused mode: '+expected.id);
  assert.deepEqual(JSON.parse(await root.getAttribute('data-hsa-intersection-witness-rendered-ids')),[expected.id],
   'The visible triangle overlays must belong only to the focused witness: '+expected.id);
  assert.equal(await witnessFocusClear.isDisabled(),false);
  assert.equal(await localSkull.isDisabled(),true,
   'The unregistered skull source toggle must be locked while the body-frame pair focus is active.');
  for(let i=0;i<await bodyRegionInputs.count();i++)assert.equal(await bodyRegionInputs.nth(i).isDisabled(),true,
   'Region filters must be locked while the pair focus deliberately shows only its two source assets.');
  assert.match(await root.locator('[data-hsa-progress]').innerText(),/Keine Zentrierung, Skalierung, Spiegelung oder anatomische Freigabe/);
  await witnessFocusClear.click();
  assert.equal(await root.getAttribute('data-hsa-intersection-witness-focus-id'),'',
   'Leaving pair focus must clear the selected witness ID.');
  assert.deepEqual(JSON.parse(await root.getAttribute('data-hsa-intersection-witness-focused-part-ids')),[],
   'Leaving pair focus must remove the two-part visibility restriction.');
  assert.equal(await root.getAttribute('data-hsa-intersection-witness-focused-part-count'),'0');
  assert.deepEqual(JSON.parse(await root.getAttribute('data-hsa-visible-body-source-part-ids')),fullBodyVisibleIds,
   'Leaving pair focus must restore the exact original set of visible body-frame parts.');
  assert.equal(await root.getAttribute('data-hsa-visible-body-source-part-count'),'178');
  assert.equal(await root.getAttribute('data-hsa-intersection-witness-rendered-count'),'4',
   'Leaving pair focus must restore all four enabled geometric witnesses.');
  assert.equal(await localSkull.isDisabled(),false);
  for(let i=0;i<await bodyRegionInputs.count();i++)assert.equal(await bodyRegionInputs.nth(i).isDisabled(),false,
   'Region filters must be restored after leaving pair focus.');
 }
 await witnessToggle.click();
 assert.equal(await witnessToggle.getAttribute('aria-pressed'),'false',
  'The witness overlay must remain independently switchable after pair-focus inspection.');
 assert.equal(await root.getAttribute('data-hsa-intersection-witness-rendered-count'),'0');

 const search=root.locator('[data-hsa-search]');
 await search.fill('left_femur');
 const femur=root.locator('[data-hsa-part="left_femur"]');
 await femur.waitFor({state:'visible',timeout:10000});
 await femur.click();
 assert.match(await root.locator('[data-hsa-selected]').innerText(),/Oberschenkelknochen/);
 await root.locator('[data-hsa-isolate]').click();
 assert.match(await root.locator('[data-hsa-progress]').innerText(),/Isoliert: left_femur/);
 await root.locator('[data-hsa-show-all]').click();
 assert.match(await root.locator('[data-hsa-progress]').innerText(),/Alle Körperrahmen-Teile sind zur Anzeige freigeschaltet/);

 const armToggle=root.locator('label.hsa-region').filter({hasText:'Arme'});
 await armToggle.waitFor({state:'visible',timeout:10000});
 await armToggle.click();
 const armInput=armToggle.locator('input[data-hsa-region="arm"]');
 assert.equal(await armInput.isChecked(),false,'Clicking the visible Arme layer label must hide that region.');
 await armToggle.click();
 assert.equal(await armInput.isChecked(),true,'Clicking the visible Arme layer label again must restore that region.');
 await root.locator('[data-hsa-reset]').click();

 // Exercise actual surface-picking in both coordinate frames and the annotation round-trip.
 await root.locator('[data-hsa-landmarks]').click();
 const landmarkEditor=root.locator('[data-hsa-landmark-editor]');
 await landmarkEditor.waitFor({state:'visible',timeout:10000});
 assert.equal(await root.locator('[data-hsa-landmark-pair] option').count(),3,
  'The editor must expose the three candidate landmark pairs from the template.');
 assert.equal(await root.locator('[data-hsa-source-units]').inputValue(),'m',
  'The source linear unit must follow the glTF 2.0 meter convention.');
 assert.equal(await root.locator('[data-hsa-target-units]').inputValue(),'m',
  'The target linear unit must follow the glTF 2.0 meter convention.');
 assert.equal(await root.locator('[data-hsa-source-units]').isEditable(),false,'The source unit is locked to the normative format evidence.');
 assert.equal(await root.locator('[data-hsa-target-units]').isEditable(),false,'The target unit is locked to the normative format evidence.');
 assert.ok((await root.locator('[data-hsa-source-unit-evidence]').inputValue()).includes('Khronos glTF 2.0 Specification §3.4'));
 assert.equal(await root.locator('[data-hsa-source-unit-evidence]').inputValue(),await root.locator('[data-hsa-target-unit-evidence]').inputValue());

 const firstLandmarkCard=root.locator('[data-hsa-landmark-summary] > div').first();
 const canvas=root.locator('[data-hsa-stage] canvas');
 const canvasBox=await canvas.boundingBox();
 assert.ok(canvasBox&&canvasBox.width>100&&canvasBox.height>100,'The landmark picker needs the visible WebGL canvas.');
 const samplePositions=[
  [0.50,0.50],[0.44,0.50],[0.56,0.50],[0.50,0.42],[0.50,0.58],
  [0.40,0.42],[0.60,0.42],[0.40,0.58],[0.60,0.58],[0.34,0.50],[0.66,0.50]
 ];
 const clickAnatomyCanvasAt=async(canvasLocator,box,x,y,label)=>{
  const point={x:box.x+Math.round(box.width*x),y:box.y+Math.round(box.height*y)};
  const stack=await canvasLocator.evaluate((canvas,point)=>{
   const win=canvas.closest('.win-pro,.window');
   if(!win)throw new Error('The anatomy canvas has no owning HalDo window.');
   if(!window.HalDo?.Win||typeof window.HalDo.Win.focus!=='function') {
    throw new Error('The unified HalDo window focus API is unavailable.');
   }
   window.HalDo.Win.focus(win);
   const windows=Array.from(document.querySelectorAll('.window,.win-pro')).filter(item=>item.isConnected);
   const ownZIndex=Number.parseInt(getComputedStyle(win).zIndex,10)||0;
   const peerZIndices=windows.filter(item=>item!==win)
    .map(item=>Number.parseInt(getComputedStyle(item).zIndex,10)||0);
   const hit=document.elementFromPoint(point.x,point.y);
   return {
    ownZIndex,
    highestPeerZIndex:Math.max(0,...peerZIndices),
    activeCount:document.querySelectorAll('.window.active,.win-pro.active').length,
    hitIsCanvas:hit===canvas||canvas.contains(hit),
    hitTag:hit?.tagName||null,
    hitId:hit?.id||null,
    hitClass:typeof hit?.className==='string'?hit.className:'',
    point
   };
  },point);
  assert.ok(stack.ownZIndex>stack.highestPeerZIndex,
   label+' must be physically above every legacy and Pro window: '+JSON.stringify(stack));
  assert.equal(stack.activeCount,1,
   label+' must leave exactly one active window: '+JSON.stringify(stack));
  assert.equal(stack.hitIsCanvas,true,
   label+' must route the real screen point to the 3D canvas, not an overlapping window: '+JSON.stringify(stack));
  await canvasLocator.click({position:{x:Math.round(box.width*x),y:Math.round(box.height*y)}});
 };
 await root.locator('[data-hsa-capture-source]').click();
 await page.waitForFunction(()=>document.querySelector('.hsa-root')?.dataset.hsaAnnotationMode==='source',null,{timeout:10000});
 let sourceCaptured=false;
 for(const [x,y] of samplePositions){
  await clickAnatomyCanvasAt(canvas,canvasBox,x,y,'Skull surface pick');
  await page.waitForTimeout(80);
  if(!(await firstLandmarkCard.innerText()).includes('Roh-Quellhit: nicht erfasst')){sourceCaptured=true;break;}
 }
 assert.ok(sourceCaptured,'A real canvas Raycaster hit on skull.glb must record a source point.');
 assert.match(await firstLandmarkCard.innerText(),/Roh-Quellhit: \[[^\]]+\]/,
  'The source hit must be serialized as three finite coordinates.');

 await root.locator('[data-hsa-capture-target]').click();
 await page.waitForFunction(()=>document.querySelector('.hsa-root')?.dataset.hsaAnnotationMode==='target',null,{timeout:10000});
 let targetCaptured=false;
 for(const [x,y] of samplePositions){
  await clickAnatomyCanvasAt(canvas,canvasBox,x,y,'C1 target surface pick');
  await page.waitForTimeout(80);
  if(!(await firstLandmarkCard.innerText()).includes('Roh-Zielhit: nicht erfasst')){targetCaptured=true;break;}
 }
 assert.ok(targetCaptured,'A real canvas Raycaster hit on c1_atlas.glb must record a target point.');
 assert.match(await firstLandmarkCard.innerText(),/Roh-Zielhit: \[[^\]]+\]/,
  'The target hit must be serialized as three finite coordinates.');

 const [annotationDownload]=await Promise.all([
  page.waitForEvent('download'),
  root.locator('[data-hsa-annotation-export]').click()
 ]);
 const annotationPath=await annotationDownload.path();
 assert.ok(annotationPath,'The annotation JSON export must produce a browser download.');
 const exported=JSON.parse(await fs.readFile(annotationPath,'utf8'));
 assert.equal(exported.landmarks[0].sourceCoordinate,null,'A raw mesh hit must not be put into the solver landmark coordinate.');
 assert.equal(exported.landmarks[0].targetCoordinate,null,'A raw mesh hit must not be put into the solver landmark coordinate.');
 assert.ok(Array.isArray(exported.landmarks[0].sourceSurfaceHitCoordinate)&&exported.landmarks[0].sourceSurfaceHitCoordinate.length===3);
 assert.ok(Array.isArray(exported.landmarks[0].targetSurfaceHitCoordinate)&&exported.landmarks[0].targetSurfaceHitCoordinate.length===3);
 assert.equal(exported.source.units,'m','The source unit must be exported using the glTF 2.0 meter convention.');
 assert.equal(exported.target.units,'m','The target unit must be exported using the glTF 2.0 meter convention.');
 assert.ok(exported.source.unitEvidence.includes('Khronos glTF 2.0 Specification §3.4'));
 assert.equal(exported.landmarks[0].sourceMeasurementType,null,'Solver coordinate measurement type stays unset.');
 assert.equal(exported.landmarks[0].targetMeasurementType,null,'Solver coordinate measurement type stays unset.');
 assert.equal(exported.landmarks[0].sourceSurfaceHitType,'single_surface_hit_not_center_or_centroid');
 assert.equal(exported.landmarks[0].targetSurfaceHitType,'single_surface_hit_not_center_or_centroid');
 assert.ok(exported.landmarks[0].sourceSurfaceHitEvidence.includes('not a computed hole center or articular surface centroid'));
 assert.equal(exported.source.unitEvidence,exported.target.unitEvidence,'Both exact GLB assets use the same normative linear unit.');
 assert.equal(exported.annotation.status,'pending','A single pair cannot become a manually complete registration.');
 assert.equal(exported.application.allowed,false,'Export must never authorize transform application.');
 const tamperedAnnotationPath=annotationPath+'.tampered.json';
 const tamperedAnnotation={...exported,source:{...exported.source,units:'mm'},target:{...exported.target,units:'mm'}};
 await fs.writeFile(tamperedAnnotationPath,JSON.stringify(tamperedAnnotation,null,2));
 await root.locator('[data-hsa-import-file]').setInputFiles(tamperedAnnotationPath);
 await page.waitForFunction(()=>/JSON-Import abgelehnt/.test(document.querySelector('.hsa-root [data-hsa-landmark-status]')?.textContent||''),null,{timeout:10000});
 assert.equal(await root.locator('[data-hsa-source-units]').inputValue(),'m',
  'An imported annotation must not override the template-bound normative unit.');
 const tamperedSemantics={...exported,landmarks:exported.landmarks.map((item,index)=>index===0?{...item,sourceSurfaceHitType:null}:item)};
 const tamperedSemanticsPath=annotationPath+'.tampered-semantics.json';
 await fs.writeFile(tamperedSemanticsPath,JSON.stringify(tamperedSemantics,null,2));
 await root.locator('[data-hsa-import-file]').setInputFiles(tamperedSemanticsPath);
 await page.waitForFunction(()=>/JSON-Import abgelehnt/.test(document.querySelector('.hsa-root [data-hsa-landmark-status]')?.textContent||''),null,{timeout:10000});
 await root.locator('[data-hsa-import-file]').setInputFiles(annotationPath);
 await page.waitForFunction(()=>/Annotation importiert/.test(document.querySelector('.hsa-root [data-hsa-landmark-status]')?.textContent||''),null,{timeout:10000});
 assert.match(await firstLandmarkCard.innerText(),/Roh-Quellhit: \[[^\]]+\]/,
  'The JSON import must restore the captured raw source surface hit.');
 assert.match(await firstLandmarkCard.innerText(),/Solver-Quelle: nicht erfasst/,
  'The raw source surface hit must not populate the solver landmark coordinate.');
 assert.match(await firstLandmarkCard.innerText(),/Roh-Zielhit: \[[^\]]+\]/,
  'The JSON import must restore the captured raw target surface hit.');
 assert.match(await firstLandmarkCard.innerText(),/Solver-Ziel: nicht erfasst/,
  'The raw target surface hit must not populate the solver landmark coordinate.');

 // Exercise the 36-candidate regional annotation workflow on exact catalog-pinned GLBs.
 await root.locator('[data-hsa-regional-landmarks]').click();
 const regionalEditor=root.locator('[data-hsa-regional-editor]');
 await regionalEditor.waitFor({state:'visible',timeout:10000});
 const regionalOptions=root.locator('[data-hsa-regional-landmark] option');
 assert.equal(await regionalOptions.count(),36,
  'The regional editor must expose all 36 candidate landmarks from the plan.');
 assert.equal(await regionalOptions.first().getAttribute('value'),'left_ASIS_surface_landmark');
 assert.equal((await root.locator('[data-hsa-regional-asset]').innerText()).split(' · ')[0],'left_coxal',
  'The first pelvis landmark must be bound to the exact left_coxal GLB.');
 const regionalPlanDisk=JSON.parse(await fs.readFile(
  path.join(ROOT,'models/registration/adult-male-regional-joint-landmark-plan.json'),'utf8'
 ));
 const expectedRegionalCandidates=regionalPlanDisk.regions.flatMap(region=>
  region.landmarks.map(item=>({...item,regionId:region.id}))
 );
 assert.equal(expectedRegionalCandidates.length,36);
 const renderedRegionalOptions=await regionalOptions.evaluateAll(nodes=>nodes.map(node=>({
  id:node.value,
  assetId:(node.textContent||'').split(' · ').slice(-1)[0],
  regionId:node.parentElement?.label||''
 })));
 assert.deepEqual(renderedRegionalOptions,expectedRegionalCandidates.map(item=>({
  id:item.id,assetId:item.assetId,regionId:item.regionId
 })), 'Every UI candidate must retain its exact planned landmark ID, region and source asset.');
 for(const candidate of expectedRegionalCandidates){
  const asset=regionalPlanDisk.assets.find(item=>item.id===candidate.assetId);
  assert.ok(asset&&/^[0-9a-f]{40}$/.test(asset.gitBlobSha),
   'Candidate '+candidate.id+' must reference an exact SHA-pinned source GLB.');
  assert.equal(candidate.coordinate,null,'Candidate '+candidate.id+' must not contain a fabricated solver coordinate.');
  assert.equal(candidate.measurementMethod,null,'Candidate '+candidate.id+' must not contain an unverified solver method.');
  assert.equal(candidate.meshEvidence,null,'Candidate '+candidate.id+' must not claim unreviewed mesh evidence.');
  assert.equal(candidate.reviewStatus,'pending_expert_confirmation');
  await root.locator('[data-hsa-regional-landmark]').selectOption(candidate.id);
  assert.equal(await root.locator('[data-hsa-regional-asset]').innerText(),
   candidate.assetId+' · '+asset.path,
   'Candidate '+candidate.id+' must resolve to its exact catalog-pinned GLB path.');
  assert.equal(await root.locator('[data-hsa-regional-definition]').innerText(),candidate.definition,
   'Candidate '+candidate.id+' must retain its qualified anatomical definition.');
  assert.equal(await root.locator('[data-hsa-regional-frame]').innerText(),asset.coordinateFrame,
   'Candidate '+candidate.id+' must retain its asset coordinate frame.');
 }
 await root.locator('[data-hsa-regional-landmark]').selectOption('left_ASIS_surface_landmark');
 assert.match(await root.locator('[data-hsa-regional-frame]').innerText(),/shared source-body coordinates/,
  'The regional capture must use the catalog shared source-body frame.');
 assert.match(await regionalEditor.innerText(),/Alle 179 exakt Git-Blob-gepinnten Dateien.*GLB 2\.0.*§3\.4 definiert lineare Distanzen in Metern \(m\)/,
  'The regional editor must disclose the format-defined unit for all 179 exact Git-Blob-pinned catalogue assets.');
 const firstRegionalCard=root.locator('[data-hsa-regional-summary] > div').first();
 assert.match(await firstRegionalCard.innerText(),/Rohhit: nicht erfasst/,
  'No regional surface observation may be prefilled.');
 // Another HalDo window (for example the global AI chat) may have been
 // opened by the welcome flow after Anatomy. Focus the actual Anatomy window
 // through the shared window manager before physical canvas clicks so a
 // floating chat cannot intercept a mesh pick.
 const anatomyWindowFocus=await root.evaluate(element=>{
  const win=element.closest('.win-pro');
  if(!win)throw new Error('The Anatomy root is not inside a HalDo window.');
  if(!window.HalDo?.Win||typeof window.HalDo.Win.focus!=='function'){
   throw new Error('The shared HalDo window focus API is unavailable.');
  }
  window.HalDo.Win.focus(win);
  const ownZIndex=Number.parseInt(getComputedStyle(win).zIndex,10)||0;
  const peerZIndices=Array.from(document.querySelectorAll('.window,.win-pro'))
   .filter(other=>other!==win&&other.isConnected)
   .map(other=>Number.parseInt(getComputedStyle(other).zIndex,10)||0);
  return {active:win.classList.contains('active'),
   activeCount:document.querySelectorAll('.window.active,.win-pro.active').length,
   ownZIndex,
   highestPeerZIndex:Math.max(0,...peerZIndices)};
 });
 assert.equal(anatomyWindowFocus.active,true,
  'The Anatomy window must be brought to the front before interacting with its 3D canvas.');
 assert.equal(anatomyWindowFocus.activeCount,1,
  'Exactly one HalDo window must be active after focusing Anatomy.');
 assert.ok(anatomyWindowFocus.ownZIndex>anatomyWindowFocus.highestPeerZIndex,
  'The focused Anatomy window must be physically above every overlapping chat/AI window: '+JSON.stringify(anatomyWindowFocus));
 const regionalCanvas=root.locator('[data-hsa-stage] canvas');
 const regionalCanvasBox=await regionalCanvas.boundingBox();
 assert.ok(regionalCanvasBox&&regionalCanvasBox.width>100&&regionalCanvasBox.height>100);
 await root.locator('[data-hsa-regional-patch-capture]').click();
 await page.waitForFunction(()=>!!document.querySelector('.hsa-root')?.dataset.hsaRegionalAnnotationMode,
  null,{timeout:10000});
 assert.match(await root.locator('[data-hsa-regional-status]').innerText(),/nur left_coxal wird akzeptiert/,
  'Regional patch capture must be restricted to the candidate asset.');
 let regionalCaptured=false;
 let regionalFirstPick=null;
 for(const [x,y] of samplePositions){
  await clickAnatomyCanvasAt(regionalCanvas,regionalCanvasBox,x,y,'Regional pelvis surface pick');
  await page.waitForTimeout(80);
  if(!(await firstRegionalCard.innerText()).includes('Rohhit: nicht erfasst')){regionalCaptured=true;regionalFirstPick=[x,y];break;}
 }
 assert.ok(regionalCaptured,'A real canvas Raycaster hit on left_coxal must record a regional surface observation.');
 assert.ok(regionalFirstPick,'The first accepted patch sample must retain its actual canvas pick position.');
 assert.match(await firstRegionalCard.innerText(),/Rohhit: \[[^\]]+\]/,
  'The regional raw surface hit must be three finite coordinates.');
 assert.match(await firstRegionalCard.innerText(),/kein Landmarkenzentrum/,
  'The captured surface hit must not be presented as an anatomical centre.');
 assert.match(await firstRegionalCard.innerText(),/Patch-Rohpunkte: 1/,
  'The first accepted patch point must be counted separately from solver coordinates.');
 let regionalSecondCaptured=false;
 for(const [x,y] of samplePositions){
  if(Math.abs(x-regionalFirstPick[0])<=0.02&&Math.abs(y-regionalFirstPick[1])<=0.02)continue;
  await clickAnatomyCanvasAt(regionalCanvas,regionalCanvasBox,x,y,'Regional pelvis second surface pick');
  await page.waitForTimeout(80);
  if(/Patch-Rohpunkte: 2/.test(await root.locator('[data-hsa-regional-summary]').innerText())){regionalSecondCaptured=true;break;}
 }
 assert.ok(regionalSecondCaptured,'A second distinct real canvas hit must be found on left_coxal while patch mode remains active.');
 assert.ok((await root.locator('[data-hsa-regional-status]').innerText()).includes('Patch-Rohpunkt 2 gespeichert'),
  'Patch mode must remain active and accept a second independently captured surface point.');
 await root.locator('[data-hsa-regional-cancel]').click();
 await page.waitForFunction(()=>!document.querySelector('.hsa-root')?.dataset.hsaRegionalAnnotationMode,null,{timeout:10000});
 const [regionalDownload]=await Promise.all([
  page.waitForEvent('download'),
  root.locator('[data-hsa-regional-export]').click()
 ]);
 const regionalPath=await regionalDownload.path();
 assert.ok(regionalPath,'Regional observations must export as a JSON download.');
 const regionalExport=JSON.parse(await fs.readFile(regionalPath,'utf8'));
 assert.equal(regionalExport.documentType,'haldo-regional-landmark-surface-observations');
 assert.equal(regionalExport.schemaVersion,3,'Multi-point patch sampling and triangle-level provenance must be exported under the expanded observation schema.');
 assert.equal(regionalExport.observations.length,36);
 assert.equal(regionalExport.observations.filter(item=>item.triangleWitness!==null).length,1,
  'Only the actually captured candidate may contain a top-level triangle witness.');
 const exportedCandidates=regionalExport.plan.regions.flatMap(region=>region.landmarks);
 assert.equal(exportedCandidates.length,36,'The export must preserve all 36 original candidate definitions.');
 assert.equal(regionalExport.safeguards.applicationAllowed,false);
 assert.equal(regionalExport.safeguards.originalPlanCoordinatesModified,false);
 for(const candidate of exportedCandidates){
  assert.equal(candidate.coordinate,null,'No regional solver coordinate may be created by surface capture: '+candidate.id);
  assert.equal(candidate.measurementMethod,null,'No solver method may be created by surface capture: '+candidate.id);
  assert.equal(candidate.meshEvidence,null,'No solver mesh evidence may be created by raw surface capture: '+candidate.id);
  assert.equal(candidate.reviewer,null,'No expert review may be inferred: '+candidate.id);
  assert.equal(candidate.reviewStatus,'pending_expert_confirmation');
 }
 const planAssetById=new Map(regionalExport.plan.assets.map(asset=>[asset.id,asset]));
 const candidateById=new Map(exportedCandidates.map(candidate=>[candidate.id,candidate]));
 assert.equal(candidateById.size,36,'Candidate IDs must remain unique in the exported regional plan.');
 const observationIds=new Set();
 for(const observation of regionalExport.observations){
  assert.ok(!observationIds.has(observation.landmarkId),'Observation IDs must be unique.');
  observationIds.add(observation.landmarkId);
  const candidate=candidateById.get(observation.landmarkId);
  assert.ok(candidate,'Every observation must correspond to one exact planned candidate.');
  assert.equal(observation.assetId,candidate.assetId);
  const asset=planAssetById.get(candidate.assetId);
  assert.ok(asset,'Every candidate must map to a pinned source GLB.');
  assert.equal(observation.assetPath,asset.path);
  assert.equal(observation.assetGitBlobSha,asset.gitBlobSha);
  assert.equal(observation.coordinateFrame,asset.coordinateFrame);
  assert.equal(observation.unitStatement,regionalExport.unitStatement);
  assert.equal(observation.unitEvidenceUrl,regionalExport.unitEvidenceUrl);
  assert.ok(Array.isArray(observation.surfaceSamples));
 }
 assert.equal(observationIds.size,36);
 const leftAsisObservation=regionalExport.observations.find(item=>item.landmarkId==='left_ASIS_surface_landmark');
 assert.ok(leftAsisObservation&&Array.isArray(leftAsisObservation.rawSurfaceHitCoordinate));
 assert.equal(leftAsisObservation.rawSurfaceHitCoordinate.length,3);
 assert.ok(leftAsisObservation.rawSurfaceHitCoordinate.every(Number.isFinite));
 assert.equal(leftAsisObservation.assetId,'left_coxal');
 assert.equal(leftAsisObservation.measurementType,'multi_point_surface_sampling_not_patch_center_or_centroid',
  'The aggregate observation type must distinguish multi-point sampling from a single raw hit.');
 assert.equal(leftAsisObservation.unitStatement,regionalExport.unitStatement);
 assert.equal(leftAsisObservation.unitEvidenceUrl,regionalExport.unitEvidenceUrl);
 assert.ok(leftAsisObservation.evidence.includes('Khronos glTF 2.0 §3.4'));
 assert.ok(leftAsisObservation.evidence.includes('not a landmark centre'));
 assert.ok(Array.isArray(leftAsisObservation.surfaceSamples)&&leftAsisObservation.surfaceSamples.length===2,
  'The selected candidate must export both independently captured raw patch points.');
 assert.ok(leftAsisObservation.surfaceSamples.every((sample,index)=>
  sample.ordinal===index+1&&sample.measurementType==='single_surface_hit_not_center_or_centroid'&&
  Array.isArray(sample.coordinate)&&sample.coordinate.length===3&&sample.coordinate.every(Number.isFinite)&&
  sample.triangleWitness&&sample.triangleWitness.schemaVersion===1),
  'Every raw patch point must retain its own finite coordinate, single-hit classification and triangle witness.');
 const sampleDelta=Math.hypot(...leftAsisObservation.surfaceSamples[0].coordinate.map((value,axis)=>
  value-leftAsisObservation.surfaceSamples[1].coordinate[axis]));
 assert.ok(sampleDelta>1e-8,'Two different canvas picks must remain two distinct raw surface observations.');
 assert.deepEqual(leftAsisObservation.rawSurfaceHitCoordinate,
  leftAsisObservation.surfaceSamples.at(-1).coordinate,
  'The legacy top-level raw hit must refer to the latest sample without replacing the full sample history.');
 assert.deepEqual(leftAsisObservation.triangleWitness,
  leftAsisObservation.surfaceSamples.at(-1).triangleWitness,
  'The legacy top-level triangle witness must refer to the latest sample.');
 const triangleWitness=leftAsisObservation.triangleWitness;
 assert.ok(triangleWitness&&triangleWitness.schemaVersion===1,
  'A raw surface hit must retain a versioned triangle-level source witness.');
 assert.ok(typeof triangleWitness.meshNodePath==='string'&&triangleWitness.meshNodePath.length>0,
  'The witness must identify the stable node path inside the exact GLB scene.');
 assert.ok(Number.isInteger(triangleWitness.faceIndex)&&triangleWitness.faceIndex>=0,
  'The witness must retain the actual Raycaster triangle face index.');
 assert.equal(triangleWitness.vertexIndices.length,3);
 assert.ok(triangleWitness.vertexIndices.every(value=>Number.isInteger(value)&&value>=0));
 assert.equal(triangleWitness.vertexCoordinatesSourceFrame.length,3);
 assert.ok(triangleWitness.vertexCoordinatesSourceFrame.every(point=>
  Array.isArray(point)&&point.length===3&&point.every(Number.isFinite)));
 assert.equal(triangleWitness.barycentricCoordinates.length,3);
 assert.ok(triangleWitness.barycentricCoordinates.every(value=>Number.isFinite(value)&&value>=-1e-6&&value<=1+1e-6));
 assert.ok(Math.abs(triangleWitness.barycentricCoordinates.reduce((sum,value)=>sum+value,0)-1)<=1e-10);
 const reconstructedHit=triangleWitness.vertexCoordinatesSourceFrame[0].map((_,axis)=>
  triangleWitness.barycentricCoordinates[0]*triangleWitness.vertexCoordinatesSourceFrame[0][axis]+
  triangleWitness.barycentricCoordinates[1]*triangleWitness.vertexCoordinatesSourceFrame[1][axis]+
  triangleWitness.barycentricCoordinates[2]*triangleWitness.vertexCoordinatesSourceFrame[2][axis]);
 const reconstructedResidual=Math.hypot(...reconstructedHit.map((value,axis)=>value-leftAsisObservation.rawSurfaceHitCoordinate[axis]));
 assert.ok(reconstructedResidual<=1e-7,
  'The captured raw hit must reconstruct from its exact source-frame triangle vertices and barycentric coordinates.');
 assert.ok(Number.isFinite(triangleWitness.reconstructionResidualM)&&triangleWitness.reconstructionResidualM<=1e-7);
 const leftAsisAsset=regionalPlanDisk.assets.find(asset=>asset.id==='left_coxal');
 assert.equal(leftAsisObservation.assetGitBlobSha,leftAsisAsset.gitBlobSha,
  'The triangle witness must remain attached to its exact catalog-pinned GLB source.');
 assert.ok(leftAsisObservation.evidence.includes('faceIndex='+triangleWitness.faceIndex));
 assert.ok(leftAsisObservation.evidence.includes('assetGitBlobSha='+leftAsisAsset.gitBlobSha));
 for(const sample of leftAsisObservation.surfaceSamples){
  const witness=sample.triangleWitness;
  const reconstructed=witness.vertexCoordinatesSourceFrame[0].map((_,axis)=>
   witness.barycentricCoordinates[0]*witness.vertexCoordinatesSourceFrame[0][axis]+
   witness.barycentricCoordinates[1]*witness.vertexCoordinatesSourceFrame[1][axis]+
   witness.barycentricCoordinates[2]*witness.vertexCoordinatesSourceFrame[2][axis]);
  const residual=Math.hypot(...reconstructed.map((value,axis)=>value-sample.coordinate[axis]));
  assert.ok(residual<=1e-7,'Every patch sample must independently reconstruct from its own source triangle.');
  assert.ok(sample.evidence.includes('assetGitBlobSha='+leftAsisAsset.gitBlobSha));
 }
 assert.match(regionalExport.unitStatement,/^m under Khronos glTF 2\.0 §3\.4/);
 assert.match(regionalExport.unitStatement,/format-unit evidence only/);
 assert.equal(regionalExport.unitEvidenceUrl,regionalExport.plan.sourceSnapshot.unitEvidenceUrl);
 assert.equal(regionalExport.plan.safeguards.applicationAllowed,false);
 assert.equal(regionalExport.safeguards.applicationAllowed,false);
 assert.equal(regionalExport.safeguards.originalPlanCoordinatesModified,false);
 const exportedCandidate=regionalExport.plan.regions.flatMap(region=>region.landmarks)
  .find(item=>item.id==='left_ASIS_surface_landmark');
 assert.equal(exportedCandidate.coordinate,null,'Raw surface observations must not change solver coordinates.');
 assert.equal(exportedCandidate.measurementMethod,null,'Raw surface observations must not become solver measurement methods.');
 assert.equal(exportedCandidate.meshEvidence,null,'Raw surface observations must not claim landmark mesh evidence.');

 // A stale or edited face index must be rejected against the currently loaded exact GLB,
 // and a rejected import must not replace the live observation state.
 const tamperedRegionalImport={...regionalExport,observations:regionalExport.observations.map(observation=>
  observation.landmarkId==='left_ASIS_surface_landmark'
   ?{...observation,surfaceSamples:observation.surfaceSamples.map((sample,index)=>index===0
     ?{...sample,triangleWitness:{...sample.triangleWitness,vertexIndices:[99999999,...sample.triangleWitness.vertexIndices.slice(1)]}}
     :sample)}
   :observation)};
 const tamperedRegionalPath=regionalPath+'.tampered-triangle.json';
 await fs.writeFile(tamperedRegionalPath,JSON.stringify(tamperedRegionalImport,null,2));
 await root.locator('[data-hsa-regional-import-file]').setInputFiles(tamperedRegionalPath);
 await page.waitForFunction(()=>/JSON-Import abgelehnt/.test(document.querySelector('.hsa-root [data-hsa-regional-status]')?.textContent||''),
  null,{timeout:10000});
 assert.match(await firstRegionalCard.innerText(),/Patch-Rohpunkte: 2/,
  'A rejected tampered import must not overwrite the already captured two-point observation.');
 assert.match(await root.locator('[data-hsa-regional-status]').innerText(),/POSITION-Indizes stimmen nicht mehr/,
  'An import with edited triangle POSITION indices must fail closed against the loaded GLB.');

 const tamperedRegionalSafeguards={...regionalExport,plan:{...regionalExport.plan,
  safeguards:{...regionalExport.plan.safeguards,applicationAllowed:true}}};
 const tamperedRegionalSafeguardsPath=regionalPath+'.tampered-plan-safeguards.json';
 await fs.writeFile(tamperedRegionalSafeguardsPath,JSON.stringify(tamperedRegionalSafeguards,null,2));
 await root.locator('[data-hsa-regional-import-file]').setInputFiles(tamperedRegionalSafeguardsPath);
 await page.waitForFunction(()=>/JSON-Import abgelehnt/.test(document.querySelector('.hsa-root [data-hsa-regional-status]')?.textContent||''),
  null,{timeout:10000});
 assert.match(await root.locator('[data-hsa-regional-status]').innerText(),/Sicherheitsgrenzen des importierten Regionalplans/,
  'An import with applicationAllowed=true in its plan must be rejected.');
 assert.match(await firstRegionalCard.innerText(),/Patch-Rohpunkte: 2/,
  'A rejected plan-safeguard import must also preserve existing observations.');

 const tamperedRegionalVertex={...regionalExport,observations:regionalExport.observations.map(observation=>
  observation.landmarkId==='left_ASIS_surface_landmark'
   ?{...observation,surfaceSamples:observation.surfaceSamples.map((sample,index)=>{
     if(index!==0)return sample;
     const witness=sample.triangleWitness;
     const vertices=witness.vertexCoordinatesSourceFrame.map(point=>point.slice());
     vertices[0][0]+=0.005;
     const coordinate=vertices[0].map((_,axis)=>
      witness.barycentricCoordinates[0]*vertices[0][axis]+
      witness.barycentricCoordinates[1]*vertices[1][axis]+
      witness.barycentricCoordinates[2]*vertices[2][axis]);
     return {...sample,coordinate,triangleWitness:{...witness,
      vertexCoordinatesSourceFrame:vertices,reconstructedCoordinate:coordinate.slice(),
      reconstructionResidualM:0}};
    })}
   :observation)};
 const tamperedRegionalVertexPath=regionalPath+'.tampered-source-vertex.json';
 await fs.writeFile(tamperedRegionalVertexPath,JSON.stringify(tamperedRegionalVertex,null,2));
 await root.locator('[data-hsa-regional-import-file]').setInputFiles(tamperedRegionalVertexPath);
 await page.waitForFunction(()=>/JSON-Import abgelehnt/.test(document.querySelector('.hsa-root [data-hsa-regional-status]')?.textContent||''),
  null,{timeout:10000});
 assert.match(await root.locator('[data-hsa-regional-status]').innerText(),/Quellvertex-Koordinaten weichen vom aktuell geladenen GLB ab/,
  'An internally consistent but altered source vertex coordinate must be rejected against the current GLB geometry.');
 assert.match(await firstRegionalCard.innerText(),/Patch-Rohpunkte: 2/,
  'A rejected source-vertex import must preserve both original observations.');

 const tamperedRegionalAssetSha={...regionalExport,plan:{...regionalExport.plan,
  assets:regionalExport.plan.assets.map(asset=>asset.id==='left_coxal'
   ?{...asset,gitBlobSha:'0'.repeat(40)}:asset)}};
 const tamperedRegionalAssetShaPath=regionalPath+'.tampered-asset-sha.json';
 await fs.writeFile(tamperedRegionalAssetShaPath,JSON.stringify(tamperedRegionalAssetSha,null,2));
 await root.locator('[data-hsa-regional-import-file]').setInputFiles(tamperedRegionalAssetShaPath);
 await page.waitForFunction(()=>/JSON-Import abgelehnt/.test(document.querySelector('.hsa-root [data-hsa-regional-status]')?.textContent||''),
  null,{timeout:10000});
 assert.match(await root.locator('[data-hsa-regional-status]').innerText(),/Asset-Pfad, Größe, SHA oder Quellrahmen stimmt nicht/,
  'An imported observation with a forged source GLB blob SHA must be rejected against the current pinned plan.');
 assert.match(await firstRegionalCard.innerText(),/Patch-Rohpunkte: 2/,
  'A rejected source-asset SHA import must preserve both original observations.');

 const tamperedRegionalNodePath={...regionalExport,observations:regionalExport.observations.map(observation=>
  observation.landmarkId==='left_ASIS_surface_landmark'
   ?{...observation,surfaceSamples:observation.surfaceSamples.map((sample,index)=>{
     if(index!==0)return sample;
     const witness=sample.triangleWitness;
     const forgedNodePath='scene/forged-node-path';
     return {...sample,triangleWitness:{...witness,meshNodePath:forgedNodePath},
      evidence:sample.evidence.replace('sourceNodePath='+witness.meshNodePath,'sourceNodePath='+forgedNodePath)};
    })}
   :observation)};
 const tamperedRegionalNodePathPath=regionalPath+'.tampered-node-path.json';
 await fs.writeFile(tamperedRegionalNodePathPath,JSON.stringify(tamperedRegionalNodePath,null,2));
 await root.locator('[data-hsa-regional-import-file]').setInputFiles(tamperedRegionalNodePathPath);
 await page.waitForFunction(()=>/JSON-Import abgelehnt/.test(document.querySelector('.hsa-root [data-hsa-regional-status]')?.textContent||''),
  null,{timeout:10000});
 assert.match(await root.locator('[data-hsa-regional-status]').innerText(),/Quell-Node-Pfad ist im aktuell geladenen GLB nicht vorhanden/,
  'A forged but internally consistent GLB node path must be rejected against the actual loaded source scene.');
 assert.match(await firstRegionalCard.innerText(),/Patch-Rohpunkte: 2/,
  'A rejected node-path import must preserve both original observations.');

 const regionalFileName=path.basename(regionalPath);
 await page.evaluate(fileName=>{
  const originalText=Blob.prototype.text;
  window.__haldoOriginalBlobText=originalText;
  window.__haldoRegionalImportReadStarted=false;
  Blob.prototype.text=function(){
   if(this.name!==fileName)return originalText.call(this);
   window.__haldoRegionalImportReadStarted=true;
   return new Promise((resolve,reject)=>{
    window.__haldoReleaseRegionalImportRead=()=>originalText.call(this).then(resolve,reject);
   });
  };
 },regionalFileName);
 await root.locator('[data-hsa-regional-import-file]').setInputFiles(regionalPath);
 await page.waitForFunction(()=>window.__haldoRegionalImportReadStarted===true,null,{timeout:10000});
 assert.equal(await root.getAttribute('data-hsa-regional-import-in-progress'),'true',
  'The regional import must expose its active transaction while the file is being decoded.');
 assert.equal(await root.locator('[data-hsa-regional-import]').isDisabled(),true,
  'A second regional import must be disabled while the first file is pending.');
 assert.equal(await root.locator('[data-hsa-regional-landmark]').isDisabled(),true,
  'Candidate selection must be locked while the import transaction is pending.');
 assert.equal(await root.locator('[data-hsa-regional-capture]').isDisabled(),true);
 assert.equal(await root.locator('[data-hsa-regional-patch-capture]').isDisabled(),true);
 await root.locator('[data-hsa-regional-capture]').evaluate(button=>
  button.dispatchEvent(new MouseEvent('click',{bubbles:true})));
 await root.locator('[data-hsa-regional-patch-capture]').evaluate(button=>
  button.dispatchEvent(new MouseEvent('click',{bubbles:true})));
 await root.locator('[data-hsa-regional-import-file]').setInputFiles(regionalPath);
 await page.waitForTimeout(100);
 assert.equal(await root.getAttribute('data-hsa-regional-import-in-progress'),'true',
  'A parallel file selection must not release or replace the active import transaction.');
 assert.equal(await root.getAttribute('data-hsa-regional-annotation-mode'),null,
  'Synthetic capture clicks must not start a new mesh capture while import is pending.');
 await page.evaluate(()=>window.__haldoReleaseRegionalImportRead());
 await page.waitForFunction(()=>/Importiert · 1\/36 Kandidaten mit 2 verifizierten Roh-Patchpunkten/.test(
  document.querySelector('.hsa-root [data-hsa-regional-status]')?.textContent||''),null,{timeout:10000});
 await page.evaluate(()=>{
  Blob.prototype.text=window.__haldoOriginalBlobText;
  delete window.__haldoOriginalBlobText;
  delete window.__haldoRegionalImportReadStarted;
  delete window.__haldoReleaseRegionalImportRead;
 });
 assert.equal(await root.getAttribute('data-hsa-regional-import-in-progress'),'false',
  'The import lock must be released after validation completes.');
 assert.equal(await root.locator('[data-hsa-regional-import]').isDisabled(),false,
  'The regional import control must be restored after validation.');
 assert.match(await firstRegionalCard.innerText(),/Patch-Rohpunkte: 2/,
  'A valid export must round-trip and restore both source-verified patch observations.');
 assert.match(await root.locator('[data-hsa-regional-status]').innerText(),/keine Solver-Koordinaten oder Registrierung wurden verändert/,
  'The successful import must preserve the raw-only and no-registration release boundary.');

 await root.locator('[data-hsa-regional-landmark]').selectOption('left_sternoclavicular_end_center');
 assert.equal((await root.locator('[data-hsa-regional-asset]').innerText()).split(' · ')[0],'left_clavicle',
  'Selecting a shoulder landmark must isolate its own GLB rather than retain the previous pelvis asset.');


 // The two anatomy modes must reuse the same OS window and dispose the inactive WebGL renderer.
 const anatomyRootId=await root.getAttribute('id');
 assert.ok(anatomyRootId,'The canonical Anatomy root must have a stable host ID for in-place mode switching.');
 const anatomyRoot=page.locator('#'+anatomyRootId);
 const windowCountBeforeModeSwitch=await page.locator('.win-pro').count();
 await anatomyRoot.evaluate(element=>{
  const owner=element.closest('.win-pro');
  if(!owner)throw new Error('The active skeleton viewer has no HalDo OS window.');
  owner.setAttribute('data-haldo-anatomy-window-test','same-window');
 });
 await anatomyRoot.locator('[data-hsa-single]').click();
 await page.waitForFunction(id=>{
  const host=document.getElementById(id);
  return host&&host.dataset.haldoAnatomyMode==='human-atlas'&&host.querySelector('[data-anatomy-view] canvas');
 },anatomyRootId,{timeout:60000});
 assert.equal(await anatomyRoot.locator('canvas').count(),1,
  'Switching to Human-Atlas must remove the old skeleton canvas before mounting its renderer.');
 assert.equal(await page.locator('.win-pro').count(),windowCountBeforeModeSwitch,
  'Switching to Human-Atlas must not create a second OS window.');
 assert.equal(await page.locator('.win-pro[data-haldo-anatomy-window-test="same-window"]').count(),1,
  'The Human-Atlas view must stay inside the exact original HalDo OS window.');
 await anatomyRoot.locator('[data-hdx-open-skeleton]').click();
 await page.waitForFunction(id=>{
  const host=document.getElementById(id);
  const status=host&&host.querySelector('[data-hsa-status]');
  return host&&host.dataset.haldoAnatomyMode==='skeleton'&&host.classList.contains('hsa-root')&&
   status&&/Knochenskelett sichtbar · 179\/179 GLB-Teile geladen/.test(status.textContent||'');
 },anatomyRootId,{timeout:180000});
 assert.equal(await anatomyRoot.locator('canvas').count(),1,
  'Returning to the skeleton must not retain the disposed Human-Atlas WebGL canvas.');
 assert.equal(await page.locator('.win-pro').count(),windowCountBeforeModeSwitch,
  'Returning to the skeleton must not create another OS window.');
 assert.equal(await page.locator('.win-pro[data-haldo-anatomy-window-test="same-window"]').count(),1,
  'The skeleton must return to the exact original HalDo OS window.');

 assert.deepEqual(pageErrors,[],'Browser page errors: '+pageErrors.join(' | '));
 console.log('PASS Main sidebar opens the assembled Anatomy viewer directly without an app-specific full-screen Welcome.');
 console.log('PASS Skelett und Human-Atlas wechseln mit Cleanup im selben OS-Fenster; Renderer und Canvas werden nicht verdoppelt.');
 console.log('PASS All 179 local GLB parts are listed and loaded into the visible WebGL skeleton.');
 console.log('PASS Body-frame transforms and the unregistered skull preview stay isolated.');
 console.log('PASS Four pinned pelvis GLBs load in a separate source group, keep original node transforms and never mix with the body frame.');
 console.log('PASS All 36 regional candidates map to their exact SHA-pinned GLB paths, definitions and source frames; solver fields remain null.');
 console.log('PASS Regional observation JSON re-import verifies the current GLB triangle indices and source-frame vertices; tampered imports are rejected without overwriting prior observations.');
 console.log('PASS Regional observation import rejects forged GLB blob SHAs and non-existent GLB node paths while preserving the previous observation state.');
 console.log('PASS Regional JSON import locks capture, candidate selection and parallel imports during asynchronous file decoding.');
 console.log('PASS Search, selection, isolation, show-all, region visibility and camera reset work.');
 console.log('PASS No uncaught browser page errors.');
 console.log('HalDo assembled skeleton browser: all checks passed (179/179 GLBs).');
 if(consoleErrors.length)console.log('Browser console warnings/errors observed:',JSON.stringify(consoleErrors.slice(-8)));
}catch(error){
 console.error('BROWSER LIFECYCLE DIAGNOSTIC:',JSON.stringify({browserConnected:browser?browser.isConnected():null,pageClosed:page?page.isClosed():null,lifecycleEvents,pageErrors,consoleErrors:consoleErrors.slice(-20),failure:error&&error.stack?error.stack:String(error)}));
 throw error;
}finally{
 if(browser)await browser.close();
 await new Promise(resolve=>server.close(resolve));
}
