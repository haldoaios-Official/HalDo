import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const template=JSON.parse(fs.readFileSync(
  path.join(ROOT,'models/registration/skull-c1-landmark-annotations.template.json'),
  'utf8'
));

assert.equal(template.schemaVersion,1);
assert.equal(template.source.units,'m');
assert.equal(template.target.units,'m');
assert.equal(template.source.unitEvidence,template.target.unitEvidence);
assert.match(template.source.unitEvidence,/Khronos glTF 2\.0 Specification §3\.4/);
assert.match(template.source.unitEvidence,/all linear distances are meters/i);
assert.match(template.source.unitEvidence,/not anatomical size calibration/i);

function inspectGlb(role){
  const asset=template[role];
  const file=path.join(ROOT,asset.assetPath);
  const bytes=fs.readFileSync(file);
  assert.ok(bytes.length>=20,role+' GLB must contain a complete header and JSON chunk.');
  assert.equal(bytes.readUInt32LE(0),0x46546c67,role+' GLB magic must be glTF.');
  assert.equal(bytes.readUInt32LE(4),2,role+' GLB container version must be 2.');
  assert.equal(bytes.readUInt32LE(8),bytes.length,role+' GLB declared length must match actual bytes.');
  const chunkLength=bytes.readUInt32LE(12);
  assert.equal(bytes.readUInt32LE(16),0x4e4f534a,role+' first GLB chunk must be JSON.');
  assert.ok(chunkLength>0&&20+chunkLength<=bytes.length,role+' JSON chunk length must fit the file.');
  const gltf=JSON.parse(bytes.subarray(20,20+chunkLength).toString('utf8').replace(/\u0000+$/,'').trim());
  assert.equal(gltf.asset?.version,'2.0',role+' glTF asset.version must be 2.0.');
  const gitBlobSha=crypto.createHash('sha1')
    .update(Buffer.from('blob '+bytes.length+'\0'))
    .update(bytes)
    .digest('hex');
  assert.equal(gitBlobSha,asset.gitBlobSha,role+' bytes must match the exact template-pinned Git blob SHA.');
  return {role,path:asset.assetPath,bytes:bytes.length,gitBlobSha,containerVersion:2,assetVersion:gltf.asset.version,generator:gltf.asset.generator||null};
}

const source=inspectGlb('source');
const target=inspectGlb('target');
assert.notEqual(source.gitBlobSha,target.gitBlobSha);
assert.equal(template.landmarks.length,3);
assert.ok(template.landmarks.every(item=>item.sourceCoordinate===null&&item.targetCoordinate===null));
assert.ok(template.landmarks.every(item=>item.sourceMeasurementType===null&&item.targetMeasurementType===null));
assert.ok(template.landmarks.every(item=>item.sourceSurfaceHitCoordinate===null&&item.targetSurfaceHitCoordinate===null));
assert.ok(template.landmarks.every(item=>item.sourceSurfaceHitType===null&&item.targetSurfaceHitType===null));
assert.ok(template.landmarks.every(item=>item.correspondenceStatus==='pending_expert_confirmation'));
assert.equal(template.annotation.status,'pending');
assert.equal(template.application.allowed,false);


const regionalPlanPath=path.join(ROOT,'models/registration/adult-male-regional-joint-landmark-plan.json');
const regionalPlan=JSON.parse(fs.readFileSync(regionalPlanPath,'utf8'));
const catalogPath=path.join(ROOT,'models/skeleton-catalog.json');
const catalogBytes=fs.readFileSync(catalogPath);
const catalogGitBlobSha=crypto.createHash('sha1')
  .update(Buffer.from('blob '+catalogBytes.length+'\0'))
  .update(catalogBytes)
  .digest('hex');
const catalog=JSON.parse(catalogBytes.toString('utf8'));
assert.equal(regionalPlan.schemaVersion,1);
assert.equal(regionalPlan.status,'annotation_pending_no_coordinates_or_registration');
assert.equal(regionalPlan.sourceSnapshot.catalogGitBlobSha,catalogGitBlobSha);
assert.equal(regionalPlan.sourceSnapshot.profileId,catalog.profile.id);
assert.equal(regionalPlan.sourceSnapshot.coordinateFrame,catalog.profile.coordinateFrame);
assert.equal(regionalPlan.safeguards.applicationAllowed,false);
assert.equal(regionalPlan.assets.length,20);
const plannedAssetIds=new Set();
for(const asset of regionalPlan.assets){
  assert.ok(!plannedAssetIds.has(asset.id),'Regional plan asset IDs must be unique.');
  plannedAssetIds.add(asset.id);
  const catalogEntry=catalog.entries.find(entry=>entry.id===asset.id);
  assert.ok(catalogEntry,'Every regional asset must exist in the source skeleton catalog: '+asset.id);
  assert.equal(asset.path,catalogEntry.path.replace(/^\.\//,''));
  assert.equal(asset.bytes,catalogEntry.bytes);
  assert.equal(asset.gitBlobSha,catalogEntry.fileSha);
  assert.equal(asset.coordinateFrame,catalogEntry.coordinateFrame||catalog.profile.coordinateFrame);
  const bytes=fs.readFileSync(path.join(ROOT,asset.path));
  assert.equal(bytes.length,asset.bytes,asset.id+' byte length must match catalog.');
  assert.equal(bytes.readUInt32LE(0),0x46546c67,asset.id+' must have GLB magic.');
  assert.equal(bytes.readUInt32LE(4),2,asset.id+' must be GLB container v2.');
  assert.equal(bytes.readUInt32LE(8),bytes.length,asset.id+' declared GLB length must match bytes.');
  const chunkLength=bytes.readUInt32LE(12);
  assert.equal(bytes.readUInt32LE(16),0x4e4f534a,asset.id+' first GLB chunk must be JSON.');
  assert.ok(chunkLength>0&&20+chunkLength<=bytes.length,asset.id+' JSON chunk must fit.');
  const gltf=JSON.parse(bytes.subarray(20,20+chunkLength).toString('utf8').replace(/\u0000+$/,'').trim());
  assert.equal(gltf.asset?.version,'2.0',asset.id+' glTF asset.version must be 2.0.');
  const blobSha=crypto.createHash('sha1')
    .update(Buffer.from('blob '+bytes.length+'\0'))
    .update(bytes)
    .digest('hex');
  assert.equal(blobSha,asset.gitBlobSha,asset.id+' exact bytes must match catalog Git blob SHA.');
}
const regionIds=new Set();
let candidateCount=0;
for(const region of regionalPlan.regions){
  assert.ok(!regionIds.has(region.id),'Regional plan IDs must be unique.');
  regionIds.add(region.id);
  assert.equal(region.status,'awaiting_manual_mesh_annotation');
  for(const landmark of region.landmarks){
    candidateCount++;
    assert.ok(plannedAssetIds.has(landmark.assetId),'Landmark asset must be source-pinned.');
    assert.equal(landmark.coordinate,null,'No unmeasured coordinate may be fabricated.');
    assert.equal(landmark.measurementMethod,null);
    assert.equal(landmark.meshEvidence,null);
    assert.equal(landmark.reviewer,null);
    assert.equal(landmark.reviewStatus,'pending_expert_confirmation');
  }
}
assert.deepEqual([...regionIds].sort(),['lower-extremity-joints','pelvis-and-hip','shoulder-girdle']);
assert.equal(candidateCount,36);
assert.equal(regionalPlan.safeguards.allCoordinatesMustRemainNullUntilMeasured,true);
assert.equal(regionalPlan.safeguards.noTransformMayBeSolvedOrAppliedFromThisPlan,true);
assert.equal(regionalPlan.safeguards.expertReviewRequired,true);

console.log('PASS skull.glb and c1_atlas.glb are GLB 2.0 containers with glTF asset.version 2.0 and exact template-pinned Git blob SHAs.');
console.log('PASS Khronos glTF 2.0 §3.4 establishes meters for linear coordinates in both exact assets.');
console.log('PASS Format units do not certify anatomical size calibration, landmark meaning, registration or clinical validity.');
console.log('PASS All real landmark coordinates and anatomical correspondences remain empty; transformation application stays disabled.');
console.log('Verified assets:',JSON.stringify([source,target]));

console.log('PASS regional pelvis, shoulder and lower-extremity plan pins 20 exact catalog GLBs and validates their Git blob SHAs.');
console.log('PASS all 36 candidate landmarks remain coordinate-empty and expert-review-blocked; no registration can be applied.');
