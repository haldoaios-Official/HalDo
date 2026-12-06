import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=fs.readFileSync(path.join(root,'HalDo/apps/anatomy/human-atlas-adapter.js'),'utf8');
const remoteFetch=async(url,init={})=>{
  const response=await fetch(url,{signal:init.signal,redirect:'follow'});
  return response;
};
const windowShim={
  HalDo:{},fetch:remoteFetch,
  DecompressionStream,Blob,Response
};
const sandbox={
  window:windowShim,ArrayBuffer,Float32Array,Int16Array,Uint32Array,Set,Map,Number,Math,
  RangeError,TypeError,Error,Blob,Response,DecompressionStream
};
vm.runInNewContext(source,sandbox,{filename:'human-atlas-adapter.js'});
const adapter=windowShim.HalDo.HumanAtlasAdapter;
const result=await adapter.loadPart('male','FJ3259');
assert.equal(result.sourceRevision,'5bb5713aab18d7fe9380c3339eb09f173491ea06');
assert.equal(result.dataset,'BodyParts3D 4.0');
assert.equal(result.part.id,'FJ3259');
assert.equal(result.part.name,'Left femur');
assert.equal(result.part.system,'skeletal');
assert.equal(result.part.chunk,12);
assert.equal(result.part.vertexCount,459);
assert.equal(result.part.indexCount,2652);
assert.equal(result.decoded.positions.length,459*3);
assert.equal(result.decoded.normals.length,459*3);
assert.equal(result.decoded.indices.length,2652);
assert.equal(result.decoded.indices.length/3,884);
assert.equal(result.chunkBytes,4000292);
assert.equal(result.decoded.bounds.length,2);
assert.ok(result.decoded.positions.every(Number.isFinite));
assert.ok(result.decoded.indices.every(index=>index<459));
assert.equal(result.licence,'CC BY 4.0');
assert.equal(result.licenceUrl,'https://creativecommons.org/licenses/by/4.0/');
assert.equal(result.sourceCreditUrl,'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html');
assert.match(result.attribution,/Database Center for Life Science/);
assert.deepEqual(
  result.decoded.bounds.map(axis=>axis.map(v=>Number(v.toFixed(5)))),
  result.part.bounds.map(axis=>axis.map(v=>Number(v.toFixed(5))))
);
const femaleManifest=await adapter.fetchManifest('female');
assert.equal(femaleManifest.version,'Human Reference Atlas female v1.10');
assert.equal(femaleManifest.sex,'female');
assert.equal(femaleManifest.parts.length,1220);
assert.equal(femaleManifest.concepts.length,1439);
assert.equal(femaleManifest.triangles,2765488);
const femaleSystems=new Set(femaleManifest.parts.map(part=>part.system));
assert.ok(femaleSystems.has('borrowed'),'Female edition must preserve the separate male-derived borrowed-bone system.');
assert.ok(femaleSystems.has('donor-muscle'),'Female edition must preserve the separate donor-leg-muscle system.');
assert.equal(adapter.editions.female.licenceUrl,'https://creativecommons.org/licenses/by/4.0/');
assert.match(adapter.editions.female.limits,/180 male-derived borrowed bones and 76 donor lower-limb muscles/);
console.log('Human Atlas real source integration: PASS');
console.log('BodyParts3D 4.0 · FJ3259 Left femur · 459 vertices · 884 triangles · source revision pinned · source bounds verified.');
