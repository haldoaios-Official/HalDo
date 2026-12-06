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

console.log('PASS skull.glb and c1_atlas.glb are GLB 2.0 containers with glTF asset.version 2.0 and exact template-pinned Git blob SHAs.');
console.log('PASS Khronos glTF 2.0 §3.4 establishes meters for linear coordinates in both exact assets.');
console.log('PASS Format units do not certify anatomical size calibration, landmark meaning, registration or clinical validity.');
console.log('PASS All real landmark coordinates and anatomical correspondences remain empty; transformation application stays disabled.');
console.log('Verified assets:',JSON.stringify([source,target]));
