import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeHumanAtlasPart,
  validateHumanAtlasManifest
} from '../models/human-atlas-adapter.js';

function fixture() {
  const buffer = new ArrayBuffer(68);
  new Float32Array(buffer, 0, 9).set([
    0, 0, 0,
    1, 0, 0,
    0, 1, 0
  ]);
  new Int16Array(buffer, 36, 9).set([
    0, 0, 32767,
    0, 0, 32767,
    0, 0, 32767
  ]);
  new Uint32Array(buffer, 56, 3).set([0, 1, 2]);
  const manifest = {
    version: 'fixture-only',
    chunks: [{ url: 'fixture.bin', bytes: 68 }],
    parts: [{
      id: 'TEST-001',
      name: 'Test triangle',
      conceptId: 'FMA-TEST',
      system: 'skeletal',
      chunk: 0,
      positions: 0,
      normals: 36,
      indices: 56,
      vertexCount: 3,
      indexCount: 3,
      bounds: [[0, 0, 0], [1, 1, 0]]
    }],
    concepts: [{ id: 'FMA-TEST', name: 'Fixture concept', elements: ['TEST-001'] }],
    triangles: 1
  };
  return { manifest, buffer };
}

test('validates manifest fields and decodes one real-format mesh fixture', () => {
  const { manifest, buffer } = fixture();
  assert.deepEqual(validateHumanAtlasManifest(manifest), {
    partCount: 1, conceptCount: 1, chunkCount: 1
  });
  const part = decodeHumanAtlasPart(manifest, 'TEST-001', buffer);
  assert.equal(part.triangleCount, 1);
  assert.deepEqual([...part.positions], [0, 0, 0, 1, 0, 0, 0, 1, 0]);
  assert.deepEqual([...part.indices], [0, 1, 2]);
  assert.equal(part.normals[2], 32767);
});

test('rejects a chunk whose byte length differs from the manifest', () => {
  const { manifest, buffer } = fixture();
  assert.throws(() => decodeHumanAtlasPart(manifest, 'TEST-001', buffer.slice(0, 64)), /Chunk-Größe stimmt nicht/);
});

test('rejects an out-of-range index', () => {
  const { manifest, buffer } = fixture();
  new Uint32Array(buffer, 56, 3).set([0, 1, 3]);
  assert.throws(() => decodeHumanAtlasPart(manifest, 'TEST-001', buffer), /liegt außerhalb der Vertex-Daten/);
});

test('rejects an out-of-range byte offset', () => {
  const { manifest, buffer } = fixture();
  manifest.parts[0].indices = 64;
  assert.throws(() => decodeHumanAtlasPart(manifest, 'TEST-001', buffer), /außerhalb des Binär-Chunks/);
});

test('rejects an unknown structure ID', () => {
  const { manifest, buffer } = fixture();
  assert.throws(() => decodeHumanAtlasPart(manifest, 'NOT-THERE', buffer), /nicht gefunden/);
});

test('rejects overlapping position and normal data regions', () => {
  const { manifest, buffer } = fixture();
  manifest.parts[0].normals = 0;
  assert.throws(() => decodeHumanAtlasPart(manifest, 'TEST-001', buffer), /Datenbereiche .* überlappen/);
});
