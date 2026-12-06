import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const source=fs.readFileSync(path.join(root,'HalDo/apps/anatomy/human-atlas-adapter.js'),'utf8');
const sandbox={
  window:{HalDo:{}},
  ArrayBuffer,Float32Array,Int16Array,Uint32Array,Set,Map,Number,Math,RangeError,TypeError,Error,
  Blob,Response,DecompressionStream
};
vm.runInNewContext(source,sandbox,{filename:'human-atlas-adapter.js'});
const adapter=sandbox.window.HalDo.HumanAtlasAdapter;
assert.ok(adapter,'The Human Atlas adapter must register in the shared HalDo namespace.');

function makeFixture(){
  const buffer=new ArrayBuffer(68);
  new Float32Array(buffer,0,9).set([0,0,0,1,0,0,0,1,0]);
  new Int16Array(buffer,36,9).set([0,0,32767,0,0,32767,0,0,32767]);
  new Uint32Array(buffer,56,3).set([0,1,2]);
  const part={
    id:'TEST1',name:'Test triangle',conceptId:'FMA_TEST',system:'skeletal',chunk:0,
    positions:0,normals:36,indices:56,vertexCount:3,indexCount:3,
    bounds:[[0,0,0],[1,1,0]]
  };
  const manifest={
    version:'BodyParts3D 4.0',sex:'male',source:'BodyParts3D',scope:'single synthetic triangle',
    parts:[part],concepts:[{id:'FMA_TEST',name:'Test concept',elements:['TEST1']}],
    chunks:Array.from({length:15},(_,index)=>({url:'/models/body-'+index+'.bin',bytes:68})),
    triangles:1
  };
  return {buffer,part,manifest};
}
const {buffer,part,manifest}=makeFixture();
const summary=adapter.validateManifest(manifest,'male');
assert.deepEqual(
  {edition:summary.edition,partCount:summary.partCount,conceptCount:summary.conceptCount,chunkCount:summary.chunkCount,triangles:summary.triangles},
  {edition:'male',partCount:1,conceptCount:1,chunkCount:15,triangles:1}
);
const decoded=adapter.decodePart(buffer,part,68);
assert.deepEqual(Array.from(decoded.positions),[0,0,0,1,0,0,0,1,0]);
assert.deepEqual(Array.from(decoded.indices),[0,1,2]);
assert.deepEqual(decoded.bounds,[[0,0,0],[1,1,0]]);
assert.equal(decoded.vertexCount,3);
assert.equal(decoded.indexCount,3);

class FakeBufferAttribute{
  constructor(array,itemSize,normalized=false){this.array=array;this.itemSize=itemSize;this.normalized=normalized;this.count=array.length/itemSize;}
}
class FakeBufferGeometry{
  constructor(){this.attributes={};this.index=null;this.userData={};this.disposed=false;}
  setAttribute(name,value){this.attributes[name]=value;return this;}
  setIndex(value){this.index=value;return this;}
  computeBoundingBox(){this.boundingBox={computed:true};}
  computeBoundingSphere(){this.boundingSphere={computed:true};}
  dispose(){this.disposed=true;}
}
const fakeThree={BufferGeometry:FakeBufferGeometry,BufferAttribute:FakeBufferAttribute};
const loaded=await adapter.loadPart('male','TEST1',{manifest,chunkBuffer:buffer,THREE:fakeThree});
assert.ok(loaded.geometry instanceof FakeBufferGeometry);
assert.equal(loaded.geometry.attributes.position.count,3);
assert.equal(loaded.geometry.attributes.normal.count,3);
assert.equal(loaded.geometry.attributes.normal.normalized,true);
assert.equal(loaded.geometry.index.count,3);
assert.equal(loaded.geometry.userData.humanAtlas.partId,'TEST1');
assert.equal(loaded.geometry.userData.humanAtlas.perPartTransformApplied,false);
assert.equal(loaded.geometry.userData.humanAtlas.units,'not_declared');
assert.equal(loaded.geometry.userData.humanAtlas.licenceUrl,'https://creativecommons.org/licenses/by/4.0/');
assert.equal(loaded.geometry.userData.humanAtlas.scope,'Adult male reference anatomy · 2,234 source meshes and 3,432 concepts.');
assert.match(loaded.geometry.userData.humanAtlas.limits,/physical unit is not supplied/);
assert.match(loaded.geometry.userData.humanAtlas.attribution,/Database Center for Life Science/);

assert.throws(()=>adapter.validateManifest(manifest,'unknown'),/Unbekannte Human-Atlas-Edition/);
assert.throws(()=>adapter.loadPart('male','../TEST1',{manifest,chunkBuffer:buffer}),/Ungültige Human-Atlas-Struktur-ID/);
await assert.rejects(()=>adapter.loadPart('male','MISSING',{manifest,chunkBuffer:buffer}),/existiert nicht/);

const wrongSex=structuredClone(manifest);wrongSex.sex='female';
assert.throws(()=>adapter.validateManifest(wrongSex,'male'),/anderen Referenz-Edition/);
const wrongSource=structuredClone(manifest);wrongSource.source='untrusted source';
assert.throws(()=>adapter.validateManifest(wrongSource,'male'),/Unerwartete Human-Atlas-Quelle/);
const wrongVersion=structuredClone(manifest);wrongVersion.version='BodyParts3D 3.0';
assert.throws(()=>adapter.validateManifest(wrongVersion,'male'),/Unerwartete Human-Atlas-Version/);

const duplicate=structuredClone(manifest);duplicate.parts.push({...part});
assert.throws(()=>adapter.validateManifest(duplicate,'male'),/Doppelte Struktur-ID/);

const misaligned=structuredClone(manifest);misaligned.parts[0].normals=37;
assert.throws(()=>adapter.validateManifest(misaligned,'male'),/Nicht ausgerichteter normals-Offset/);

const outOfRange=structuredClone(manifest);outOfRange.parts[0].indices=64;
assert.throws(()=>adapter.validateManifest(outOfRange,'male'),/überschreitet Chunk-Grenzen/);

const overlap=structuredClone(manifest);overlap.parts[0].normals=32;
assert.throws(()=>adapter.validateManifest(overlap,'male'),/Nicht ausgerichteter normals-Offset|Überlappende Mesh-Attribute/);

const triangles=structuredClone(manifest);triangles.triangles=2;
assert.throws(()=>adapter.validateManifest(triangles,'male'),/Triangle-Zahl stimmt nicht/);

const brokenConcept=structuredClone(manifest);brokenConcept.concepts[0].elements=['UNKNOWN'];
assert.throws(()=>adapter.validateManifest(brokenConcept,'male'),/referenziert den unbekannten Part/);
const orphanPartConcept=structuredClone(manifest);orphanPartConcept.parts[0].conceptId='UNKNOWN_CONCEPT';
assert.throws(()=>adapter.validateManifest(orphanPartConcept,'male'),/referenziert das unbekannte Konzept/);

const invalidBounds=structuredClone(manifest);invalidBounds.parts[0].bounds=[[1,1,0],[0,0,0]];
assert.throws(()=>adapter.validateManifest(invalidBounds,'male'),/Ungültige Manifest-Bounds/);

const outOfBoundsIndex=buffer.slice(0);
new Uint32Array(outOfBoundsIndex,56,3).set([0,1,3]);
assert.throws(()=>adapter.decodePart(outOfBoundsIndex,part,68),/Index außerhalb der Vertex-Anzahl/);

const nanBuffer=buffer.slice(0);
new Float32Array(nanBuffer,0,1)[0]=NaN;
assert.throws(()=>adapter.decodePart(nanBuffer,part,68),/nicht-endlichen Wert/);

const badManifestBounds={...part,bounds:[[0,0,0],[2,2,2]]};
assert.throws(()=>adapter.decodePart(buffer,badManifestBounds,68),/Bounds ab/);

console.log('HalDo Human Atlas adapter unit contract: PASS');
console.log('Manifest validation, packed offsets, Float32 positions, normalized Int16 normals, Uint32 indices, source bounds and failure cases verified.');
