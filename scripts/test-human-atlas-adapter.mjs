import assert from 'node:assert/strict';
import { createHash, webcrypto } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import {
  createHumanAtlasBufferGeometry,
  createHumanAtlasPartData,
  decodeHumanAtlasChunkBytes,
  fetchHumanAtlasManifest,
  fetchHumanAtlasChunk,
  getHumanAtlasConcept,
  getHumanAtlasConcepts,
  loadHumanAtlasConcept,
  loadHumanAtlasPart,
  loadHumanAtlasSystem,
  validateHumanAtlasManifest,
  verifyHumanAtlasChunkIntegrity
} from '../HalDo/apps/anatomy/human-atlas-adapter.js';

const fixture = JSON.parse(await readFile(new URL('./fixtures/human-atlas-atlas-part.json', import.meta.url), 'utf8'));
assert.equal(fixture.source.repository, 'slorksmo/Human-Atlas');
assert.equal(fixture.source.revision, '5bb5713aab18d7fe9380c3339eb09f173491ea06');
assert.equal(fixture.source.license, 'CC BY 4.0');

const isolatedManifest = JSON.parse(await readFile(
  new URL('../HalDo/apps/anatomy/models/human-atlas/atlas.json', import.meta.url),
  'utf8'
));
assert.equal(isolatedManifest.version, 'BodyParts3D 4.0');
assert.equal(isolatedManifest.sex, 'male');
assert.equal(isolatedManifest.source, 'BodyParts3D');
assert.equal(isolatedManifest.sourceMetadata.revision, fixture.source.revision);
assert.deepEqual(isolatedManifest.coordinateFrame.sourceToPreparedMatrix, [
  0.001, 0, 0, 0,
  0, 0, 0.001, 0.0781112,
  0, -0.001, 0, -0.1,
  0, 0, 0, 1
], 'The pinned BodyParts3D v4 conversion must be recorded as a row-major affine matrix');
assert.equal(isolatedManifest.coordinateFrame.transformApplied, true);
assert.equal(isolatedManifest.coordinateFrame.status, 'source-prepared-not-cross-registered');
assert.equal(validateHumanAtlasManifest(isolatedManifest, { edition: 'male' }).valid, true,
  'The staged isolated C1 package must satisfy the exact male edition contract');
const alteredFrameMatrix = structuredClone(isolatedManifest);
alteredFrameMatrix.coordinateFrame.sourceToPreparedMatrix[0] = 0.002;
assert.equal(validateHumanAtlasManifest(alteredFrameMatrix, { edition: 'male' }).valid, false,
  'A mathematically affine but source-inconsistent conversion matrix must fail closed');
const alteredConverter = structuredClone(isolatedManifest);
alteredConverter.coordinateFrame.converterExpression = '[x, y, z]';
assert.equal(validateHumanAtlasManifest(alteredConverter, { edition: 'male' }).valid, false,
  'A converter expression that disagrees with the pinned source contract must fail closed');
const alteredRevision = structuredClone(isolatedManifest);
alteredRevision.coordinateFrame.sourceRevision = '0'.repeat(40);
assert.equal(validateHumanAtlasManifest(alteredRevision, { edition: 'male' }).valid, false,
  'A coordinate frame from a different source revision must fail closed');
const unsafeFrame = structuredClone(isolatedManifest);
unsafeFrame.coordinateFrame.status = 'registered-to-179-glb';
assert.equal(validateHumanAtlasManifest(unsafeFrame, { edition: 'male' }).valid, false,
  'The Human-Atlas source frame must not claim an unproven 179-GLB registration');
const missingFrameMatrix = structuredClone(isolatedManifest);
missingFrameMatrix.coordinateFrame.sourceToPreparedMatrix = [1, 2, 3];
assert.equal(validateHumanAtlasManifest(missingFrameMatrix, { edition: 'male' }).valid, false,
  'Malformed source conversion matrices must fail closed');
assert.equal(validateHumanAtlasManifest(isolatedManifest, { edition: 'male' }).valid, true,
  'The staged isolated C1 package must satisfy the exact male edition contract');

assert.equal(fixture.part.id, 'FJ3176');
assert.equal(fixture.part.name, 'Atlas');
assert.equal(fixture.part.conceptId, 'FMA12519');

const payload = Uint8Array.from(Buffer.from(fixture.dataBase64, 'base64'));
assert.equal(payload.byteLength, fixture.chunk.bytes);
const part = { ...fixture.part, chunk: 0 };
const atlas = {
  version: 'BodyParts3D 4.0',
  triangles: part.indexCount / 3,
  chunks: [{ url: '/models/body-12.bin', bytes: fixture.chunk.bytes }],
  parts: [part],
  concepts: [{ id: part.conceptId, name: part.name, elements: [part.id] }]
};

const valid = validateHumanAtlasManifest(atlas);
assert.equal(valid.valid, true, valid.errors.join('; '));

const maleEdition = {
  ...atlas,
  sex: 'male',
  source: 'BodyParts3D',
  version: 'BodyParts3D 4.0'
};
const femaleEdition = {
  ...atlas,
  sex: 'female',
  source: 'https://lod.humanatlas.io/ref-organ/united-female/v1.10',
  version: 'Human Reference Atlas female v1.10',
  parts: [{ ...part, system: 'donor-muscle' }]
};
assert.equal(validateHumanAtlasManifest(maleEdition).valid, true, 'Male edition taxonomy must accept a valid skeletal part');
assert.equal(validateHumanAtlasManifest(femaleEdition).valid, true, 'Female edition taxonomy must preserve donor-muscle as a distinct source group');

const wrongMaleSystem = structuredClone(maleEdition);
wrongMaleSystem.parts[0].system = 'pregnancy';
assert.equal(validateHumanAtlasManifest(wrongMaleSystem).valid, false, 'Male edition must reject female-only system groups');

const wrongFemaleSystem = structuredClone(femaleEdition);
wrongFemaleSystem.parts[0].system = 'endocrine';
assert.equal(validateHumanAtlasManifest(wrongFemaleSystem).valid, false, 'Female edition must reject systems absent from its source taxonomy');

const wrongSourceEdition = { ...maleEdition, source: 'not-the-pinned-source' };
assert.equal(validateHumanAtlasManifest(wrongSourceEdition).valid, false, 'Edition metadata must match its pinned source');

const missingReverseConceptLink = structuredClone(atlas);
missingReverseConceptLink.parts.push({ ...missingReverseConceptLink.parts[0], id: 'FJ3177' });
missingReverseConceptLink.concepts[0].elements = ['FJ3177'];
assert.equal(validateHumanAtlasManifest(missingReverseConceptLink).valid, false, 'Every part must appear in its referenced concept.elements list');

assert.deepEqual(
  { parts: valid.partCount, chunks: valid.chunkCount, concepts: valid.conceptCount },
  { parts: 1, chunks: 1, concepts: 1 }
);

const misaligned = structuredClone(atlas);
misaligned.parts[0].positions += 1;
assert.equal(validateHumanAtlasManifest(misaligned).valid, false, 'Misaligned position offsets must fail closed');

const outOfRange = structuredClone(atlas);
outOfRange.parts[0].indices = fixture.chunk.bytes;
assert.equal(validateHumanAtlasManifest(outOfRange).valid, false, 'Out-of-range index buffers must fail closed');

const brokenConcept = structuredClone(atlas);
brokenConcept.concepts[0].elements = ['NOT_A_REAL_PART'];
assert.equal(validateHumanAtlasManifest(brokenConcept).valid, false, 'Concepts must not reference missing parts');

const duplicate = structuredClone(atlas);
duplicate.parts.push({ ...duplicate.parts[0] });
assert.equal(validateHumanAtlasManifest(duplicate).valid, false, 'Duplicate part ids must fail closed');

const stagedAtlas = { ...atlas, coordinateFrame: isolatedManifest.coordinateFrame };
const data = createHumanAtlasPartData(stagedAtlas, part.id, payload);
assert.deepEqual(data.coordinateFrame, isolatedManifest.coordinateFrame,
  'Decoded mesh data must retain its validated source coordinate-frame contract');
assert.equal(data.vertexCount, 1114);
assert.equal(data.indexCount, 4542);
assert.equal(data.triangleCount, 1514);
assert.equal(data.positions.length, 1114 * 3);
assert.equal(data.normals.length, 1114 * 3);
assert.equal(data.indices.length, 4542);
assert.ok(data.positions.every(Number.isFinite));
assert.ok(data.indices.every(index => index < data.vertexCount));
for (let axis = 0; axis < 3; axis += 1) {
  assert.ok(Math.abs(data.bounds.min[axis] - part.bounds[0][axis]) < 0.0001);
  assert.ok(Math.abs(data.bounds.max[axis] - part.bounds[1][axis]) < 0.0001);
}
assert.equal(data.positions.buffer, data.normals.buffer, 'Typed-array views should reuse the decoded chunk buffer');
assert.equal(data.indices.buffer, data.positions.buffer, 'Index and vertex data should reuse the decoded chunk buffer');

const conservativeBounds = structuredClone(atlas);
conservativeBounds.parts[0].bounds[0][0] -= 0.1;
conservativeBounds.parts[0].bounds[1][1] += 0.1;
assert.doesNotThrow(
  () => createHumanAtlasPartData(conservativeBounds, part.id, payload),
  'Conservative source bounds may be larger than the decoded mesh bounds'
);

const wrongBounds = structuredClone(atlas);
wrongBounds.parts[0].bounds[0][0] += 0.01;
assert.throws(
  () => createHumanAtlasPartData(wrongBounds, part.id, payload),
  /exceeds its declared source bounds/,
  'Geometry outside the declared source bounds must be rejected'
);

class FakeBufferAttribute {
  constructor(array, itemSize, normalized = false) {
    this.array = array;
    this.itemSize = itemSize;
    this.normalized = normalized;
  }
}
class FakeVector3 {
  constructor(x, y, z) { this.x = x; this.y = y; this.z = z; }
}
class FakeBox3 {
  constructor(min, max) { this.min = min; this.max = max; }
}
class FakeBufferGeometry {
  constructor() { this.attributes = {}; this.disposed = false; }
  setAttribute(name, attribute) { this.attributes[name] = attribute; }
  setIndex(attribute) { this.index = attribute; }
  computeBoundingSphere() { this.boundingSphereComputed = true; }
  dispose() { this.disposed = true; }
}
const THREE = {
  BufferGeometry: FakeBufferGeometry,
  BufferAttribute: FakeBufferAttribute,
  Box3: FakeBox3,
  Vector3: FakeVector3
};
const geometry = createHumanAtlasBufferGeometry(THREE, data, 7);
assert.equal(geometry.attributes.position.array, data.positions);
assert.equal(geometry.attributes.normal.array, data.normals);
assert.equal(geometry.attributes.normal.normalized, true, 'Int16 normals must use normalized GPU attributes');
assert.equal(geometry.index.array, data.indices);
assert.equal(geometry.attributes.partIndex.array.length, data.vertexCount);
assert.equal(geometry.boundingBox.min.x, data.bounds.min[0]);
assert.equal(geometry.boundingBox.max.y, data.bounds.max[1]);
assert.equal(geometry.boundingSphereComputed, true);
assert.equal(geometry.userData.partId, 'FJ3176');
assert.deepEqual(geometry.userData.coordinateFrame, isolatedManifest.coordinateFrame,
  'Three.js geometry metadata must retain the validated coordinate-frame contract');

const rawSha256 = createHash('sha256').update(payload).digest('hex');
assert.equal(
  await verifyHumanAtlasChunkIntegrity(payload, rawSha256, { cryptoImpl: webcrypto }),
  rawSha256,
  'The pinned raw SHA-256 must verify'
);
await assert.rejects(
  () => verifyHumanAtlasChunkIntegrity(payload, '0'.repeat(64), { cryptoImpl: webcrypto }),
  /SHA-256 mismatch/,
  'A modified or incorrectly pinned chunk must fail closed'
);
await assert.rejects(
  () => fetchHumanAtlasChunk(atlas, 0, {
    assetBaseUrl: 'https://haldo.test/anatomy/male/chunks/',
    fetchImpl: async () => new Response(payload, { status: 200 }),
    preferGzip: false,
    requireIntegrity: true
  }),
  /pinned Human-Atlas chunk integrity entry is required/,
  'Integrity-required loading must reject a missing digest entry'
);

const gzipPayload = gzipSync(payload);
const gzipSha256 = createHash('sha256').update(gzipPayload).digest('hex');
const gzipAtlas = {
  ...atlas,
  chunks: [{
    url: 'atlas.bin',
    bytes: payload.byteLength,
    gzip: 'atlas.bin.gz',
    gzipBytes: gzipPayload.byteLength
  }]
};
const gzipFetchCalls = [];
const gzipFetchImpl = async url => {
  gzipFetchCalls.push(String(url));
  if (String(url).endsWith('/atlas.bin.gz')) return new Response(gzipPayload, { status: 200 });
  if (String(url).endsWith('/atlas.bin')) return new Response(payload, { status: 200 });
  return new Response('not found', { status: 404 });
};
const verifiedGzip = await fetchHumanAtlasChunk(gzipAtlas, 0, {
  assetBaseUrl: 'https://haldo.test/anatomy/male/chunks/',
  fetchImpl: gzipFetchImpl,
  integrity: { rawSha256, gzipSha256 },
  requireIntegrity: true,
  cryptoImpl: webcrypto
});
assert.deepEqual(Buffer.from(verifiedGzip), Buffer.from(payload));
assert.ok(gzipFetchCalls.some(url => url.endsWith('/atlas.bin.gz')),
  'The integrity pipeline must verify and decompress the gzip source variant');

if (typeof DecompressionStream === 'function') {
  const fallbackCalls = [];
  const fallbackPayload = await fetchHumanAtlasChunk(gzipAtlas, 0, {
    assetBaseUrl: 'https://haldo.test/anatomy/male/chunks/',
    fetchImpl: async (url, init = {}) => {
      fallbackCalls.push({ url: String(url), cache: init.cache });
      if (String(url).endsWith('/atlas.bin.gz')) {
        return new Response('temporary gzip endpoint failure', { status: 503 });
      }
      if (String(url).endsWith('/atlas.bin')) return new Response(payload, { status: 200 });
      return new Response('not found', { status: 404 });
    },
    integrity: { rawSha256, gzipSha256 },
    requireIntegrity: true,
    cryptoImpl: webcrypto
  });
  assert.deepEqual(Buffer.from(fallbackPayload), Buffer.from(payload),
    'A temporary gzip request failure may fall back only to the independently pinned raw chunk.');
  assert.deepEqual(fallbackCalls.map(call => call.url), [
    'https://haldo.test/anatomy/male/chunks/atlas.bin.gz',
    'https://haldo.test/anatomy/male/chunks/atlas.bin'
  ], 'The loader must attempt the pinned raw variant after the gzip variant fails.');
  assert.ok(fallbackCalls.every(call => call.cache === 'force-cache'),
    'Both network variants must allow the browser HTTP cache to serve previously fetched responses.');

  const offlineCalls = [];
  await assert.rejects(
    () => fetchHumanAtlasChunk(gzipAtlas, 0, {
      assetBaseUrl: 'https://haldo.test/anatomy/male/chunks/',
      fetchImpl: async (url, init = {}) => {
        offlineCalls.push({ url: String(url), cache: init.cache });
        throw new TypeError('NetworkError: offline test');
      },
      integrity: { rawSha256, gzipSha256 },
      requireIntegrity: true,
      cryptoImpl: webcrypto
    }),
    /NetworkError: offline test/,
    'When both pinned chunk variants are unreachable, the loader must reject instead of returning partial geometry.'
  );
  assert.equal(offlineCalls.length, 2,
    'An offline gzip failure must be followed by one raw-variant attempt, then a hard failure.');
  assert.ok(offlineCalls.every(call => call.cache === 'force-cache'),
    'Offline retries must still consult the browser HTTP cache.');

  const abortController = new AbortController();
  const abortCalls = [];
  await assert.rejects(
    () => fetchHumanAtlasChunk(gzipAtlas, 0, {
      assetBaseUrl: 'https://haldo.test/anatomy/male/chunks/',
      fetchImpl: async url => {
        abortCalls.push(String(url));
        abortController.abort();
        const error = new Error('The operation was aborted.');
        error.name = 'AbortError';
        throw error;
      },
      integrity: { rawSha256, gzipSha256 },
      requireIntegrity: true,
      cryptoImpl: webcrypto,
      signal: abortController.signal
    }),
    error => error?.name === 'AbortError',
    'An explicit user cancellation must propagate as an abort rather than being converted to a network retry.'
  );
  assert.equal(abortCalls.length, 1,
    'An aborted gzip request must not launch the raw-chunk fallback.');
}

const rawDecoded = await decodeHumanAtlasChunkBytes(payload, atlas.chunks[0]);
assert.deepEqual(Buffer.from(rawDecoded), Buffer.from(payload));
await assert.rejects(
  () => decodeHumanAtlasChunkBytes(payload.subarray(0, payload.length - 1), atlas.chunks[0]),
  /chunk length mismatch/
);

let gzipTested = false;
if (typeof CompressionStream === 'function' && typeof DecompressionStream === 'function') {
  const compressed = await new Response(
    new Blob([payload]).stream().pipeThrough(new CompressionStream('gzip'))
  ).arrayBuffer();
  const inflated = await decodeHumanAtlasChunkBytes(compressed, atlas.chunks[0]);
  assert.deepEqual(Buffer.from(inflated), Buffer.from(payload));
  gzipTested = true;
}

const manifestUrl = 'https://haldo.test/anatomy/male/atlas.json';
const assetBaseUrl = 'https://haldo.test/anatomy/male/chunks/';
const expectedChunkUrl = assetBaseUrl + 'body-12.bin';
const fetchCalls = [];
const fetchImpl = async (url) => {
  fetchCalls.push(String(url));
  if (String(url) === manifestUrl) {
    return new Response(JSON.stringify(maleEdition), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (String(url) === expectedChunkUrl) return new Response(payload, { status: 200 });
  return new Response('not found', { status: 404 });
};

const loadedManifest = await fetchHumanAtlasManifest(manifestUrl, { fetchImpl });
assert.equal(loadedManifest.parts[0].id, 'FJ3176');

// The production manifest is hosted upstream. Retry only transient network and
// HTTP failures; invalid source/schema data remains a hard error.
{
  let attempts = 0;
  const retried = await fetchHumanAtlasManifest(manifestUrl, {
    retries: 2,
    retryDelayMs: 0,
    fetchImpl: async () => {
      attempts += 1;
      if (attempts === 1) return new Response('temporarily unavailable', { status: 503 });
      return new Response(JSON.stringify(maleEdition), {
        status: 200,
        headers: { 'content-type': 'application/json' }
      });
    }
  });
  assert.equal(attempts, 2, 'A temporary upstream 503 must be retried once.');
  assert.equal(retried.parts[0].id, 'FJ3176');

  let networkAttempts = 0;
  await assert.rejects(() => fetchHumanAtlasManifest(manifestUrl, {
    retries: 2,
    retryDelayMs: 0,
    fetchImpl: async () => {
      networkAttempts += 1;
      throw new TypeError('NetworkError: transient upstream disconnect');
    }
  }), /NetworkError: transient upstream disconnect/);
  assert.equal(networkAttempts, 3, 'A transient network failure gets two bounded retries.');

  let notFoundAttempts = 0;
  await assert.rejects(() => fetchHumanAtlasManifest(manifestUrl, {
    retries: 2,
    retryDelayMs: 0,
    fetchImpl: async () => {
      notFoundAttempts += 1;
      return new Response('not found', { status: 404 });
    }
  }), /manifest request failed \(404\)/);
  assert.equal(notFoundAttempts, 1, 'Permanent HTTP 404 responses must not be retried.');

  const abortController = new AbortController();
  abortController.abort();
  let abortedAttempts = 0;
  await assert.rejects(() => fetchHumanAtlasManifest(manifestUrl, {
    retries: 2,
    retryDelayMs: 0,
    signal: abortController.signal,
    fetchImpl: async () => {
      abortedAttempts += 1;
      throw new TypeError('Should not be reached');
    }
  }), error => error?.name === 'AbortError');
  assert.equal(abortedAttempts, 0, 'An already-aborted manifest request must not fetch or retry.');
}
const loadedChunk = await fetchHumanAtlasChunk(loadedManifest, 0, {
  assetBaseUrl,
  fetchImpl,
  preferGzip: false
});
assert.equal(loadedChunk.byteLength, fixture.chunk.bytes);

const progress = [];
const loaded = await loadHumanAtlasPart({
  manifestUrl,
  assetBaseUrl,
  partId: 'FJ3176',
  fetchImpl,
  preferGzip: false,
  integrityManifest: {
    editions: {
      male: {
        chunks: [{ rawSha256 }]
      }
    }
  },
  requireIntegrity: true,
  cryptoImpl: webcrypto,
  onProgress: event => progress.push(event.stage)
});
assert.equal(loaded.data.triangleCount, 1514);
assert.deepEqual(progress, ['manifest-ready', 'part-ready']);
assert.ok(fetchCalls.includes(manifestUrl));
assert.ok(fetchCalls.includes(expectedChunkUrl));

const systemAtlas = {
  ...maleEdition,
  triangles: 4542,
  parts: [
    { ...part, id: 'FJ3176', name: 'Atlas' },
    { ...part, id: 'FJ3177', name: 'Adjacent atlas structure' },
    { ...part, id: 'FJ3178', name: 'Test nerve structure', system: 'nervous', conceptId: 'FMA55555' }
  ],
  concepts: [
    { id: 'FMA12519', name: 'Atlas concept', elements: ['FJ3176', 'FJ3177'] },
    { id: 'FMA55555', name: 'Nerve concept', elements: ['FJ3178'] }
  ]
};
const systemManifestUrl = 'https://haldo.test/anatomy/male/system-atlas.json';
const systemFetchCalls = [];
const systemFetchImpl = async url => {
  systemFetchCalls.push(String(url));
  if (String(url) === systemManifestUrl) {
    return new Response(JSON.stringify(systemAtlas), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (String(url) === expectedChunkUrl) return new Response(payload, { status: 200 });
  return new Response('not found', { status: 404 });
};
const systemProgress = [];
const systemLoaded = await loadHumanAtlasSystem({
  manifestUrl: systemManifestUrl,
  assetBaseUrl,
  system: 'skeletal',
  fetchImpl: systemFetchImpl,
  preferGzip: false,
  integrityManifest: { editions: { male: { chunks: [{ rawSha256 }] } } },
  requireIntegrity: true,
  cryptoImpl: webcrypto,
  onProgress: event => systemProgress.push(event.stage)
});
assert.equal(systemLoaded.partCount, 2, 'The system loader must return only the selected system parts');
assert.equal(systemLoaded.chunkCount, 1, 'Parts sharing a chunk must cause only one chunk load');
assert.equal(systemLoaded.triangleCount, 3028);
assert.deepEqual(systemLoaded.parts.map(item => item.part.id), ['FJ3176', 'FJ3177']);
assert.equal(systemFetchCalls.filter(url => url === expectedChunkUrl).length, 1,
  'The packed chunk must be fetched exactly once for all selected parts');
assert.deepEqual(systemProgress, ['manifest-ready', 'chunk-start', 'part-ready', 'part-ready', 'chunk-ready']);



const conceptAtlas = {
  ...maleEdition,
  triangles: 3028,
  parts: [
    { ...part, id: 'FJ3176', system: 'cardiac', conceptId: 'FMA77777' },
    { ...part, id: 'FJ3178', system: 'venous', conceptId: 'FMA77777' }
  ],
  concepts: [
    { id: 'FMA77777', name: 'Heart test concept', elements: ['FJ3176', 'FJ3178'] },
    { id: 'FMA88888', name: 'Overlapping parent concept', elements: ['FJ3178'] }
  ]
};
const conceptManifestUrl = 'https://haldo.test/anatomy/male/heart-concept.json';
const conceptFetchCalls = [];
const conceptFetchImpl = async url => {
  conceptFetchCalls.push(String(url));
  if (String(url) === conceptManifestUrl) {
    return new Response(JSON.stringify(conceptAtlas), { status: 200, headers: { 'content-type': 'application/json' } });
  }
  if (String(url) === expectedChunkUrl) return new Response(payload, { status: 200 });
  return new Response('not found', { status: 404 });
};
const conceptProgress = [];
const conceptLoaded = await loadHumanAtlasConcept({
  manifestUrl: conceptManifestUrl,
  assetBaseUrl,
  conceptId: 'FMA77777',
  fetchImpl: conceptFetchImpl,
  preferGzip: false,
  integrityManifest: { editions: { male: { chunks: [{ rawSha256 }] } } },
  requireIntegrity: true,
  cryptoImpl: webcrypto,
  onProgress: event => conceptProgress.push(event.stage)
});
assert.equal(conceptLoaded.concept.name, 'Heart test concept');
assert.equal(conceptLoaded.conceptId, 'FMA77777');
assert.deepEqual(conceptLoaded.systems, ['cardiac', 'venous'],
  'A single anatomy concept must retain every source system represented by its member meshes');
assert.equal(conceptLoaded.partCount, 2);
assert.equal(conceptLoaded.chunkCount, 1,
  'Concept members sharing a packed chunk must trigger one integrity-verified chunk request');
assert.equal(conceptLoaded.triangleCount, 3028);
assert.deepEqual(conceptLoaded.parts.map(item => item.part.id), ['FJ3176', 'FJ3178'],
  'Concept mesh ordering must match the source manifest element ordering');
assert.equal(conceptFetchCalls.filter(url => url === expectedChunkUrl).length, 1);
assert.deepEqual(conceptProgress, [
  'manifest-ready', 'chunk-start', 'part-ready', 'part-ready', 'chunk-ready'
]);
await assert.rejects(
  () => loadHumanAtlasConcept({
    manifestUrl: conceptManifestUrl,
    assetBaseUrl,
    conceptId: 'FMA_DOES_NOT_EXIST',
    fetchImpl: conceptFetchImpl
  }),
  /concept not found/,
  'Unknown concepts must fail closed instead of returning an empty model'
);
const combinedConceptSelection = getHumanAtlasConcepts(conceptAtlas, ['FMA77777', 'FMA88888']);
assert.deepEqual(combinedConceptSelection.systems, ['cardiac', 'venous']);
assert.equal(combinedConceptSelection.parts.length, 2,
  'Overlapping parent concepts must not create duplicate rendered meshes');
assert.deepEqual(combinedConceptSelection.overlapPartIds, ['FJ3178']);
assert.throws(
  () => getHumanAtlasConcepts(conceptAtlas, ['FMA77777', 'FMA77777']),
  /duplicate concept id/,
  'A combined concept selection must reject repeated concept ids'
);
const combinedConceptLoaded = await loadHumanAtlasConcept({
  manifestUrl: conceptManifestUrl,
  assetBaseUrl,
  conceptIds: ['FMA77777', 'FMA88888'],
  fetchImpl: conceptFetchImpl,
  preferGzip: false,
  integrityManifest: { editions: { male: { chunks: [{ rawSha256 }] } } },
  requireIntegrity: true,
  cryptoImpl: webcrypto
});
assert.equal(combinedConceptLoaded.parts.length, 2);
assert.deepEqual(combinedConceptLoaded.conceptIds, ['FMA77777', 'FMA88888']);
assert.deepEqual(combinedConceptLoaded.overlapPartIds, ['FJ3178']);



const sourceRevision = '5bb5713aab18d7fe9380c3339eb09f173491ea06';
const sourceManifestCases = [
  {
    edition: 'male',
    url: `https://raw.githubusercontent.com/slorksmo/Human-Atlas/${sourceRevision}/public/models/atlas.json`,
    expected: { parts: 2234, concepts: 3432, chunks: 15, triangles: 2288268 }
  },
  {
    edition: 'female',
    url: `https://raw.githubusercontent.com/slorksmo/Human-Atlas/${sourceRevision}/public/models/atlas-female.json`,
    expected: { parts: 1220, concepts: 1439, chunks: 15, triangles: 2765488 }
  }
];
for (const sourceCase of sourceManifestCases) {
  const response = await fetch(sourceCase.url, { headers: { accept: 'application/json' } });
  assert.equal(response.ok, true, sourceCase.edition + ' pinned source manifest must be reachable (HTTP ' + response.status + ')');
  const sourceManifest = await response.json();
  const sourceValidation = validateHumanAtlasManifest(sourceManifest, { edition: sourceCase.edition });
  assert.equal(
    sourceValidation.valid,
    true,
    sourceCase.edition + ' full source manifest rejected: ' + sourceValidation.errors.slice(0, 30).join('; ')
  );
  assert.deepEqual(
    {
      parts: sourceValidation.partCount,
      concepts: sourceValidation.conceptCount,
      chunks: sourceValidation.chunkCount,
      triangles: sourceManifest.triangles
    },
    sourceCase.expected,
    sourceCase.edition + ' source manifest counts must match the pinned source audit'
  );
  const realConceptCases = sourceCase.edition === 'male'
    ? [
        { id: 'FMA7088', count: 83, systems: ['arterial', 'cardiac', 'muscular', 'venous'] },
        { id: 'FMA7197', count: 60, systems: ['arterial', 'digestive', 'venous'] },
        { id: 'FMA7309', count: 156, systems: ['arterial', 'respiratory', 'venous'] },
        { id: 'FMA7310', count: 124, systems: ['arterial', 'respiratory', 'venous'] },
        { id: 'FMA7203', count: 2, systems: ['urinary'] },
        { id: 'FMA7148', count: 1, systems: ['digestive'] },
        { id: 'FMA7200', count: 56, systems: ['digestive'] },
        { id: 'FMA7201', count: 8, systems: ['digestive'] }
      ]
    : [
        { id: 'HRA:brain', count: 283, systems: ['brain'] },
        { id: 'HRA:heart', count: 14, systems: ['cardiac'] },
        { id: 'HRA:lungs', count: 27, systems: ['respiratory'] },
        { id: 'HRA:liver', count: 26, systems: ['digestive'] },
        { id: 'HRA:kidney', count: 50, systems: ['urinary'] },
        { id: 'HRA:uterus', count: 10, systems: ['reproductive'] },
        { id: 'HRA:ovary', count: 2, systems: ['reproductive'] }
      ];
  for (const expectedConcept of realConceptCases) {
    const selection = getHumanAtlasConcept(sourceManifest, expectedConcept.id);
    assert.equal(selection.parts.length, expectedConcept.count,
      sourceCase.edition + ' concept ' + expectedConcept.id + ' must retain its manifest member count');
    assert.deepEqual([...selection.systems].sort(), [...expectedConcept.systems].sort(),
      sourceCase.edition + ' concept ' + expectedConcept.id + ' must report exact member source systems');
  }
  if (sourceCase.edition === 'male') {
    const heart = getHumanAtlasConcept(sourceManifest, 'FMA7088');
    assert.ok(heart.systems.length > 1,
      'The real BodyParts3D heart concept must retain its multi-system membership instead of being forced into cardiac only');
    const lungs = getHumanAtlasConcepts(sourceManifest, ['FMA7309', 'FMA7310']);
    assert.equal(lungs.parts.length, 280);
    assert.deepEqual([...lungs.systems].sort(), ['arterial', 'respiratory', 'venous']);
    assert.equal(lungs.overlapPartIds.length, 0);
    const digestive = getHumanAtlasConcepts(sourceManifest, ['FMA7148', 'FMA7200', 'FMA7201']);
    assert.equal(digestive.parts.length, 64,
      'Stomach and intestine concepts must be deduplicated by actual source part id');
    assert.deepEqual(digestive.overlapPartIds, ['FJ2599'],
      'The Ileocecal junction shared by the small/large intestine parent concepts must be rendered only once');
    assert.equal(digestive.overlapPartIds.length, 1);
    assert.deepEqual(digestive.systems, ['digestive']);
  } else {
    const femaleHeart = getHumanAtlasConcepts(sourceManifest, [
      'HRA:heart', 'HRA:arteries_of_heart', 'HRA:veins_of_heart'
    ]);
    assert.equal(femaleHeart.parts.length, 51);
    assert.deepEqual([...femaleHeart.systems].sort(), ['arterial', 'cardiac', 'venous']);
    assert.equal(getHumanAtlasConcept(sourceManifest, 'HRA:brain').parts.length, 283);
    assert.equal(getHumanAtlasConcept(sourceManifest, 'HRA:kidney').parts.length, 50);
  }

  console.log(
    'Pinned source manifest ' + sourceCase.edition + ': PASS (' +
    sourceValidation.partCount + ' parts, ' + sourceValidation.conceptCount +
    ' concepts, ' + sourceValidation.chunkCount + ' chunks, ' +
    sourceManifest.triangles + ' triangles).'
  );
}

console.log('Human-Atlas packed adapter: PASS');
console.log('Real source mesh: FJ3176 / FMA12519 Atlas (1,114 vertices, 1,514 triangles).');
console.log('Checks: manifest contract, offsets/alignment, chunk bounds, typed-array decode, index range, geometry mapping, source bounds, fetch pipeline, gzip-to-raw fallback, offline fail-closed behavior, abort propagation and length rejection.');
console.log('Gzip decode: ' + (gzipTested ? 'PASS' : 'SKIPPED (CompressionStream unavailable)'));
console.log('This test does not certify the full viewer, other chunks, anatomy coverage or visual placement.');
