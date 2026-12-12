import assert from 'node:assert/strict';
import fs from 'node:fs';
import { readFileSync } from 'node:fs';

const root=new URL('../',import.meta.url);
const catalog=JSON.parse(readFileSync(new URL('../models/skeleton-catalog.json',import.meta.url),'utf8'));
const runtime=readFileSync(new URL('../HalDo/apps/anatomy/skeleton-atlas.js',import.meta.url),'utf8');
const anatomyRuntime=readFileSync(new URL('../HalDo/apps/anatomy/haldo-anatomy.js',import.meta.url),'utf8');

assert.equal(catalog.schemaVersion,1);
assert.equal(catalog.status,'partial');
assert.equal(catalog.profile.id,'adult_male_bone_reference');
assert.equal(catalog.profile.status,'partial');
assert.ok(catalog.profile.unit.startsWith('m under Khronos glTF 2.0 §3.4 for all 179'));
assert.match(catalog.profile.unitEvidence,/All 179 .*GLB container version 2/);
assert.ok(catalog.profile.unitEvidenceUrl.includes('registry.khronos.org/glTF/specs/2.0'));
assert.equal(catalog.entries.length,179,'The catalog must list all 179 direct adult-male GLB files.');
assert.equal(new Set(catalog.entries.map(x=>x.id)).size,179,'Anatomy model IDs must be unique.');
const unregisteredFrames=catalog.entries.filter(x=>x.coordinateFrame==='local-unregistered');
assert.deepEqual(unregisteredFrames.map(x=>x.id),['skull'],'Only the skull is catalog-tagged as a separate source frame; the pelvis preview loads duplicate copies into an isolated runtime group without changing the 179 body-frame catalog entries.');
assert.equal(catalog.entries.find(x=>x.id==='mandible').coordinateFrame,undefined,'The mandible remains in the adult-male body reference frame.');
assert.equal(catalog.source.license,'CC BY-SA 4.0');
assert.match(catalog.source.sourceFile,/human-body-simulator\/blob\/main\/public\/models\/overview-skeleton\.glb/);
assert.equal(catalog.source.originalAttribution,'Open3Dmodel');
assert.match(catalog.source.attributionSource,/anatomytool\.org\/open3dmodel-create/);
assert.match(catalog.source.licenseUrl,/creativecommons\.org\/licenses\/by-sa\/4\.0/);
assert.match(catalog.source.embeddedMetadataNote,/does not resolve/);
assert.match(catalog.source.metadataSourceSha256,/^[a-f0-9]{64}$/);

const pelvisSources=[
 {id:'left_coxal',path:'./models/adult_male/left_coxal.glb',bytes:10264,fileSha:'6174d3c4ecab542eb42f4e592d0b3f787cc853c5'},
 {id:'right_coxal',path:'./models/adult_male/right_coxal.glb',bytes:10248,fileSha:'09f98d17cda56e589b6bc0af65699cb15f7d1b4e'},
 {id:'sacrum',path:'./models/adult_male/sacrum.glb',bytes:23036,fileSha:'9ecb33dffcfb2f22234db1350ac7a9ca5f4f932f'},
 {id:'coccyx',path:'./models/adult_male/coccyx.glb',bytes:5104,fileSha:'33f39f67b3b465d124801123fbe77dd6490797c0'}
];
for(const expected of pelvisSources){
 const entry=catalog.entries.find(x=>x.id===expected.id);
 assert.ok(entry,'Pelvis preview source is present in the 179-part catalog: '+expected.id);
 assert.equal(entry.path,expected.path,'Pinned source path for '+expected.id);
 assert.equal(entry.bytes,expected.bytes,'Pinned source byte size for '+expected.id);
 assert.equal(entry.fileSha,expected.fileSha,'Pinned Git blob identity for '+expected.id);
 const bytes=readFileSync(new URL('../'+expected.path.replace(/^\.\//,''),import.meta.url));
 assert.equal(bytes.length,expected.bytes,'Actual GLB file size for '+expected.id);
 assert.equal(bytes.toString('ascii',0,4),'glTF','GLB magic for '+expected.id);
 assert.equal(bytes.readUInt32LE(4),2,'GLB version for '+expected.id);
 assert.equal(bytes.readUInt32LE(8),bytes.length,'GLB declared file length for '+expected.id);
 assert.equal(bytes.readUInt32LE(16),0x4e4f534a,'First GLB chunk must be JSON for '+expected.id);
 const jsonLength=bytes.readUInt32LE(12);
 const json=JSON.parse(bytes.toString('utf8',20,20+jsonLength));
 assert.ok(Array.isArray(json.nodes)&&json.nodes.length>0,'GLB node hierarchy for '+expected.id);
 assert.ok(Array.isArray(json.meshes)&&json.meshes.length>0,'GLB mesh geometry for '+expected.id);
 if(expected.id==='left_coxal'){
  const rootNode=(json.nodes||[]).find(node=>node.extras&&node.extras.bone_id==='left_coxal');
  assert.ok(rootNode,'Left coxal GLB root provenance metadata.');
  assert.equal(rootNode.extras.mirrored_from_right,true,'Left coxal GLB must disclose mirrored_from_right=true.');
  const mirroredNode=(json.nodes||[]).find(node=>node.name==='Hip bone.r');
  assert.ok(mirroredNode,'Mirror source node is named in the original GLB.');
  assert.deepEqual(mirroredNode.scale,[-1,1,1],'Original left-hip GLB uses its own source mirror transform.');
 }else{
  assert.notEqual(json.nodes[0]?.extras?.mirrored_from_right,true,'Only the left coxal source may be mirror-derived.');
 }
}
assert.match(catalog.source.modifications,/mirrored/i);

const expectedRegions=['skull','spine','thorax','shoulder','arm','hand','pelvis','leg','foot'];
const regionCounts=Object.fromEntries(expectedRegions.map(region=>[region,catalog.entries.filter(x=>x.region===region).length]));
for(const region of expectedRegions)assert.ok(regionCounts[region]>0,'Missing model region: '+region);
assert.equal(catalog.entries.filter(x=>!expectedRegions.includes(x.region)).length,0);
for(const entry of catalog.entries){
 assert.ok(entry.id&&entry.path,'Each model needs an ID and local path.');
 assert.ok(fs.existsSync(new URL('../'+entry.path.replace(/^\.\//,''),import.meta.url)),
  'Missing local GLB: '+entry.path);
 assert.ok(entry.bytes>0,'Missing file-size evidence for '+entry.id);
 assert.ok(entry.fileSha,'Missing Git blob identity for '+entry.id);
}
for(const missing of ['muscles','organs','skin','blood_vessels','nerves','connective_tissue']){
 assert.ok(catalog.coverage.missingSystems.includes(missing),'Missing-system disclosure required: '+missing);
}
assert.match(runtime,/state\.regionGroups\[entry\.region\]\.add\(gltf\.scene\)/,
 'Body-frame bone scenes must be assembled without changing their source transforms.');
assert.match(runtime,/state\.localSkullGroup\.add\(gltf\.scene\)/,'The skull GLB must remain in a separate source-frame group.');
assert.match(runtime,/data-hsa-local-skull/,'The viewer must expose an explicit control for the unregistered skull source frame.');
assert.match(runtime,/roots=\[state\.localSkullGroup\]/,'Camera fitting must isolate the selected local source frame rather than combine coordinate spaces.');
assert.match(runtime,/Keine geschätzte Transformation wurde angewendet/,'The viewer must disclose that no guessed skull transform is applied.');
assert.match(runtime,/data-hsa-local-pelvis/,'The viewer must expose an explicit control for the four unregistered pelvis source files.');
assert.ok(runtime.includes('const PELVIS_SOURCE_PARTS=['),'The isolated pelvis preview must pin its four original GLB sources.');
assert.ok(runtime.includes('state.localPelvisGroup.add(gltf.scene)'),'Each original pelvis GLB must enter a separate source-frame group without editing local transforms.');
assert.ok(runtime.includes('roots=[state.localPelvisGroup]'),'Camera fitting must isolate the pelvis source frame from the body reference frame.');
assert.ok(runtime.includes('hsaPelvisSourceTransformSignature'),'The viewer must preserve and expose the loaded pelvis source-transform signature.');
assert.ok(runtime.includes('KEINE ANATOMISCHE FREIGABE'),'The separate pelvis preview must not imply anatomical registration or approval.');
assert.ok(runtime.includes('left_coxal ist spiegelbildlich aus right_coxal abgeleitet'),'The UI must disclose that the left coxal GLB is mirrored from the right source.');
assert.ok(runtime.includes('state.localPelvisGroup.visible=state.localPelvisActive'),'The preview must display only the separate pelvis scene group.');

assert.doesNotMatch(runtime,/gltf\.scene\.scale\.set|gltf\.scene\.position\.set/,
 'Individual source bones must not be independently centered or scaled.');
assert.match(runtime,/state\.loaded\+'\/'\+total/,'The viewer must expose its live loaded/total part count.');
assert.match(runtime,/H\.Anatomy3D\.open3D=function\(\)\{return H\.AnatomySkeleton\.open\(\);\}/,
 'The main Anatomy launcher must open the assembled skeleton viewer.');
assert.match(runtime,/var mountedInstances=new WeakMap\(\)/,
 'The skeleton viewer must track active renderer instances for explicit same-root teardown.');
assert.match(runtime,/function unmount\(root\)/,
 'The skeleton viewer must expose an explicit unmount path before its host is reused.');
assert.match(runtime,/mountedInstances\.set\(root,cleanup\)/,
 'Each mounted skeleton root must register its real renderer cleanup callback.');
assert.match(anatomyRuntime,/function open\(initialTab='overview',existingRoot=null\)/,
 'The Human-Atlas runtime must accept an existing canonical OS window host.');
assert.match(anatomyRuntime,/H\.AnatomySkeleton\.unmount\(existingRoot\)/,
 'Switching from the skeleton must dispose its renderer before mounting Human-Atlas.');
assert.match(anatomyRuntime,/data-hdx-open-skeleton/,
 'The Human-Atlas workspace must provide a return control to the skeleton mode.');
assert.match(anatomyRuntime,/H\.AnatomySkeleton\.open\(root\)/,
 'Returning to the skeleton must reuse the same existing root rather than creating another window.');
console.log('HalDo source-space skeleton catalog: PASS');
console.log('PASS 179 unique local GLB references; 9 bone regions; all paths exist.');
console.log('PASS source/license metadata and missing-tissue boundaries are present.');
console.log('PASS unregistered skull frame and four pinned pelvis GLBs are isolated from the 179 body-frame catalog entries.');
console.log('PASS pelvis GLB magic, versions, sizes, Git blob SHAs and left-hip mirror provenance are verified.');
console.log('PASS viewer preserves per-bone source transforms and overrides the main Anatomy launch route.');
console.log('PASS skeleton and Human-Atlas share one OS window with explicit renderer teardown and return path.');
console.log('Region counts:',JSON.stringify(regionCounts));
