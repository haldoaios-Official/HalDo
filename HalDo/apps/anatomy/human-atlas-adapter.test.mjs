import test from 'node:test';
import assert from 'node:assert/strict';
import { validateAtlasManifest, decodeAtlasChunk, createAtlasPartGeometry } from './human-atlas-adapter.mjs';

function fixture() {
  const buffer = new ArrayBuffer(72);
  new Float32Array(buffer, 0, 9).set([0,0,0, 1,0,0, 0,1,0]);
  new Int16Array(buffer, 36, 9).set([0,0,32767, 0,0,32767, 0,0,32767]);
  new Uint32Array(buffer, 56, 3).set([0,1,2]);
  return {
    version: 'test',
    parts: [{ id:'part-1', name:'Test mesh', conceptId:'concept-1', system:'skeletal',
      chunk:0, positions:0, normals:36, indices:56, vertexCount:3, indexCount:3,
      bounds:[[0,0,0],[1,1,0]] }],
    concepts: [{ id:'concept-1', name:'Test concept', elements:['part-1'] }],
    chunks: [{ url:'test.bin', bytes:72 }],
    triangles: 1
  };
}

test('validates the documented manifest shape', () => {
  assert.deepEqual(validateAtlasManifest(fixture()), { valid:true, errors:[] });
});

test('rejects duplicate IDs and invalid chunk references', () => {
  const atlas = fixture();
  atlas.parts.push({ ...atlas.parts[0], chunk:4 });
  const result = validateAtlasManifest(atlas);
  assert.equal(result.valid, false);
  assert.ok(result.errors.some(x => x.includes('Duplicate part id')));
  assert.ok(result.errors.some(x => x.includes('missing chunk')));
});

test('decodes position, normalized-normal and uint32 index views', () => {
  const atlas = fixture();
  const decoded = decodeAtlasChunk(atlas, 0, new ArrayBuffer(72));
  assert.equal(decoded.length, 1);
  assert.ok(decoded[0].positions instanceof Float32Array);
  assert.ok(decoded[0].normals instanceof Int16Array);
  assert.ok(decoded[0].indices instanceof Uint32Array);
});

test('rejects wrong chunk length, out-of-range indices and misaligned offsets', () => {
  const atlas = fixture();
  assert.throws(() => decodeAtlasChunk(atlas, 0, new ArrayBuffer(71)), /length mismatch/);
  const badIndex = new ArrayBuffer(72);
  new Uint32Array(badIndex, 56, 3).set([0,1,3]);
  assert.throws(() => decodeAtlasChunk(atlas, 0, badIndex), /exceeds vertex count/);
  const misaligned = fixture();
  misaligned.parts[0].positions = 2;
  assert.throws(() => decodeAtlasChunk(misaligned, 0, new ArrayBuffer(72)), /misaligned/);
});

test('creates Three.js geometry with normalized signed-int16 normals and provenance', () => {
  class BufferAttribute { constructor(array, itemSize, normalized=false) { Object.assign(this,{array,itemSize,normalized}); } }
  class BufferGeometry {
    constructor() { this.attributes={}; this.userData={}; }
    setAttribute(name, value) { this.attributes[name]=value; }
    setIndex(value) { this.index=value; }
  }
  const THREE = { BufferAttribute, BufferGeometry };
  const decoded = decodeAtlasChunk(fixture(), 0, new ArrayBuffer(72))[0];
  const geometry = createAtlasPartGeometry(THREE, decoded);
  assert.equal(geometry.attributes.position.itemSize, 3);
  assert.equal(geometry.attributes.normal.normalized, true);
  assert.equal(geometry.index.array.constructor, Uint32Array);
  assert.equal(geometry.userData.haldoAtlas.partId, 'part-1');
});
