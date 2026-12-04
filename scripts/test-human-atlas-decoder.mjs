import assert from 'node:assert/strict';
import {
  validateHumanAtlasManifest,
  getHumanAtlasPart,
  decodeHumanAtlasPart
} from '../models/human-atlas-decoder.mjs';

// Metadata fixture copied from the pinned upstream manifest for FJ1252.
// The byte payload below is synthetic and tests the decoder contract only;
// it is not represented as the upstream anatomical geometry.
const manifest = {
  version: 'BodyParts3D 4.0',
  triangles: 1424,
  concepts: [{ id: 'FMA59763', name: 'Gingiva of upper jaw', elements: ['FJ1252'] }],
  chunks: [{ url: '/models/body-0.bin', bytes: 4019496 }],
  parts: [{
    id: 'FJ1252',
    name: 'Gingiva of upper jaw',
    conceptId: 'FMA59763',
    system: 'skeletal',
    chunk: 0,
    positions: 0,
    normals: 10596,
    indices: 15896,
    vertexCount: 883,
    indexCount: 4272,
    bounds: [
      [-0.0354293, 1.5395312, 0.027763999999999983],
      [0.034102600000000004, 1.5579112, 0.08164199999999999]
    ]
  }]
};

const validation = validateHumanAtlasManifest(manifest);
assert.equal(validation.valid, true, validation.errors.join('; '));
assert.deepEqual(validation.stats, { parts: 1, concepts: 1, chunks: 1, triangles: 1424 });
assert.equal(getHumanAtlasPart(manifest, 'FJ1252').name, 'Gingiva of upper jaw');

const bytes = new ArrayBuffer(manifest.chunks[0].bytes);
const positions = new Float32Array(bytes, 0, 883 * 3);
for (let i = 0; i < positions.length; i++) positions[i] = i / 1000;
const normals = new Int16Array(bytes, 10596, 883 * 3);
normals.fill(16384);
const indices = new Uint32Array(bytes, 15896, 4272);
for (let i = 0; i < indices.length; i++) indices[i] = i % 883;

const decoded = decodeHumanAtlasPart(manifest, 'FJ1252', bytes);
assert.equal(decoded.positions.length, 2649);
assert.equal(decoded.normals.length, 2649);
assert.equal(decoded.indices.length, 4272);
assert.ok(Math.abs(decoded.positions[12] - 0.012) < 1e-8);
assert.equal(decoded.normals[0], 16384);
assert.equal(decoded.indices[4271], 4271 % 883);

const shortChunk = bytes.slice(0, bytes.byteLength - 1);
assert.throws(() => decodeHumanAtlasPart(manifest, 'FJ1252', shortChunk), /expected 4019496 bytes/);

const badIndexBytes = bytes.slice(0);
new Uint32Array(badIndexBytes, 15896, 1)[0] = 883;
assert.throws(() => decodeHumanAtlasPart(manifest, 'FJ1252', badIndexBytes), /exceeds vertex count/);

const badOffsetManifest = structuredClone(manifest);
badOffsetManifest.parts[0].positions = 2;
assert.equal(validateHumanAtlasManifest(badOffsetManifest).valid, false);

const duplicateManifest = structuredClone(manifest);
duplicateManifest.parts.push({ ...duplicateManifest.parts[0] });
assert.equal(validateHumanAtlasManifest(duplicateManifest).valid, false);

console.log('Human Atlas decoder contract: PASS');
console.log('FJ1252 metadata and typed-buffer extraction: PASS (synthetic payload; upstream binary not yet runtime-tested)');
