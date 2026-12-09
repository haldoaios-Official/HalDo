import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { createHumanAtlasPartData, validateHumanAtlasManifest } from '../HalDo/apps/anatomy/human-atlas-adapter.js';

const REVISION = '5bb5713aab18d7fe9380c3339eb09f173491ea06';
const ROOT = `https://raw.githubusercontent.com/slorksmo/Human-Atlas/${REVISION}/`;
const EDITIONS = [
  { sex: 'male', manifest: 'public/models/atlas.json' },
  { sex: 'female', manifest: 'public/models/atlas-female.json' }
];

async function fetchBytes(url, label) {
  const response = await fetch(url, { headers: { accept: 'application/octet-stream' } });
  assert.equal(response.ok, true, label + ' request failed: HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

const integrityManifest = JSON.parse(await readFile(
  new URL('../HalDo/models/human-atlas/source-chunk-sha256.json', import.meta.url),
  'utf8'
));
assert.equal(integrityManifest.source.repository, 'slorksmo/Human-Atlas');
assert.equal(integrityManifest.source.revision, REVISION);

let totalRawBytes = 0;
let totalGzipBytes = 0;
let totalChunks = 0;
let boundsPartsChecked = 0;
let decodedParts = 0;
let decodedVertices = 0;
let decodedTriangles = 0;
let boundsOutsideCount = 0;
let maxBoundsOvershoot = 0;
let worstBoundsPart = null;
const BOUNDS_TOLERANCE = 0.0001;
const digestReport = [];
const manifestByEdition = new Map();
const maleCricoidDuplicateCandidates = new Map();

for (const edition of EDITIONS) {
  const manifestBytes = await fetchBytes(ROOT + edition.manifest, edition.sex + ' manifest');
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  const validation = validateHumanAtlasManifest(manifest, { edition: edition.sex });
  assert.equal(validation.valid, true, edition.sex + ' manifest invalid: ' + validation.errors.slice(0, 20).join('; '));
  assert.equal(manifest.chunks.length, 15, edition.sex + ' must contain 15 source chunks');
  manifestByEdition.set(edition.sex, manifest);

  const editionReport = { edition: edition.sex, revision: REVISION, chunks: [] };
  const expectedEdition = integrityManifest.editions[edition.sex];
  assert.ok(expectedEdition, edition.sex + ' checksum sidecar entry is missing');
  assert.equal(expectedEdition.chunks.length, manifest.chunks.length, edition.sex + ' checksum count mismatch');
  for (let index = 0; index < manifest.chunks.length; index += 1) {
    const chunk = manifest.chunks[index];
    const rawPath = 'public' + chunk.url;
    const gzipPath = 'public' + chunk.gzip;
    const raw = await fetchBytes(ROOT + rawPath, edition.sex + ' raw chunk ' + index);
    const gzip = await fetchBytes(ROOT + gzipPath, edition.sex + ' gzip chunk ' + index);

    assert.equal(raw.byteLength, chunk.bytes, edition.sex + ' raw chunk ' + index + ' byte length mismatch');
    assert.equal(gzip.byteLength, chunk.gzipBytes, edition.sex + ' gzip chunk ' + index + ' byte length mismatch');
    const inflated = gunzipSync(gzip);
    assert.equal(inflated.byteLength, raw.byteLength, edition.sex + ' gzip chunk ' + index + ' inflated length mismatch');
    assert.equal(inflated.equals(raw), true, edition.sex + ' gzip chunk ' + index + ' is not byte-identical to its raw counterpart');

    const item = {
      index,
      rawPath,
      rawBytes: raw.byteLength,
      rawSha256: sha256(raw),
      gzipPath,
      gzipBytes: gzip.byteLength,
      gzipSha256: sha256(gzip),
      gzipEquivalentToRaw: true
    };
    const partsInChunk = manifest.parts.filter(part => part.chunk === index);
    for (const part of partsInChunk) {
      const decoded = createHumanAtlasPartData(manifest, part.id, raw);
      assert.equal(decoded.vertexCount, part.vertexCount, edition.sex + ' decoded vertex count mismatch for ' + part.id);
      assert.equal(decoded.indexCount, part.indexCount, edition.sex + ' decoded index count mismatch for ' + part.id);
      assert.equal(decoded.positions.length, part.vertexCount * 3);
      assert.equal(decoded.normals.length, part.vertexCount * 3);
      assert.equal(decoded.indices.length, part.indexCount);
      assert.equal(decoded.positions.every(Number.isFinite), true, edition.sex + ' non-finite decoded positions in ' + part.id);
      assert.equal(decoded.normals.every(Number.isFinite), true, edition.sex + ' non-finite decoded normals in ' + part.id);
      assert.equal(decoded.indices.every(index => index < part.vertexCount), true, edition.sex + ' out-of-range decoded index in ' + part.id);
      decodedParts += 1;
      decodedVertices += decoded.vertexCount;
      decodedTriangles += decoded.triangleCount;

      // Preserve exact decoded component hashes for two male cricoid-cartilage
      // manifest entries that share name/concept/bounds. This determines
      // whether they are byte-identical as decoded geometry without deleting
      // either source ID or assuming same metadata means same mesh.
      if (edition.sex === 'male' && (part.id === 'FJ2440' || part.id === 'FJ2769')) {
        const viewHash = view => sha256(Buffer.from(view.buffer, view.byteOffset, view.byteLength));
        maleCricoidDuplicateCandidates.set(part.id, {
          name: part.name,
          conceptId: part.conceptId,
          vertexCount: decoded.vertexCount,
          indexCount: decoded.indexCount,
          positionsSha256: viewHash(decoded.positions),
          normalsSha256: viewHash(decoded.normals),
          indicesSha256: viewHash(decoded.indices)
        });
      }

      const min = [Infinity, Infinity, Infinity];
      const max = [-Infinity, -Infinity, -Infinity];
      for (let vertex = 0; vertex < part.vertexCount; vertex += 1) {
        for (let axis = 0; axis < 3; axis += 1) {
          const value = raw.readFloatLE(part.positions + vertex * 12 + axis * 4);
          assert.equal(Number.isFinite(value), true, edition.sex + ' part ' + part.id + ' contains a non-finite position');
          if (value < min[axis]) min[axis] = value;
          if (value > max[axis]) max[axis] = value;
        }
      }
      boundsPartsChecked += 1;
      for (let axis = 0; axis < 3; axis += 1) {
        const lowerOvershoot = part.bounds[0][axis] - min[axis];
        const upperOvershoot = max[axis] - part.bounds[1][axis];
        const overshoot = Math.max(0, lowerOvershoot, upperOvershoot);
        if (overshoot > maxBoundsOvershoot) {
          maxBoundsOvershoot = overshoot;
          worstBoundsPart = { edition: edition.sex, partId: part.id, axis, overshoot };
        }
        if (overshoot > BOUNDS_TOLERANCE) boundsOutsideCount += 1;
      }
    }

    const expected = expectedEdition.chunks[index];
    assert.equal(expected.index, index, edition.sex + ' checksum index mismatch at chunk ' + index);
    assert.equal(item.rawPath, expected.rawPath, edition.sex + ' raw path differs from pinned checksum sidecar at chunk ' + index);
    assert.equal(item.rawBytes, expected.rawBytes, edition.sex + ' raw byte count differs from pinned checksum sidecar at chunk ' + index);
    assert.equal(item.rawSha256, expected.rawSha256, edition.sex + ' raw SHA-256 mismatch at chunk ' + index);
    assert.equal(item.gzipPath, expected.gzipPath, edition.sex + ' gzip path differs from pinned checksum sidecar at chunk ' + index);
    assert.equal(item.gzipBytes, expected.gzipBytes, edition.sex + ' gzip byte count differs from pinned checksum sidecar at chunk ' + index);
    assert.equal(item.gzipSha256, expected.gzipSha256, edition.sex + ' gzip SHA-256 mismatch at chunk ' + index);
    editionReport.chunks.push(item);
    totalRawBytes += raw.byteLength;
    totalGzipBytes += gzip.byteLength;
    totalChunks += 1;
  }
  digestReport.push(editionReport);
}

// Compare the two male cricoid-cartilage entries that share a manifest
// name and FMA concept. Report exact decoded-buffer equality; never auto-delete.
const maleCricoidA = maleCricoidDuplicateCandidates.get('FJ2440');
const maleCricoidB = maleCricoidDuplicateCandidates.get('FJ2769');
assert.ok(maleCricoidA, 'Male cricoid cartilage source ID FJ2440 must be decoded.');
assert.ok(maleCricoidB, 'Male cricoid cartilage source ID FJ2769 must be decoded.');
assert.equal(maleCricoidA.name, 'Cricoid cartilage');
assert.equal(maleCricoidB.name, 'Cricoid cartilage');
assert.equal(maleCricoidA.conceptId, 'FMA9615');
assert.equal(maleCricoidB.conceptId, 'FMA9615');
const maleCricoidGeometryComparison = {
  sourceIds: ['FJ2440', 'FJ2769'],
  positionsIdentical: maleCricoidA.positionsSha256 === maleCricoidB.positionsSha256,
  normalsIdentical: maleCricoidA.normalsSha256 === maleCricoidB.normalsSha256,
  indicesIdentical: maleCricoidA.indicesSha256 === maleCricoidB.indicesSha256,
  exactDecodedGeometryIdentical:
    maleCricoidA.positionsSha256 === maleCricoidB.positionsSha256 &&
    maleCricoidA.normalsSha256 === maleCricoidB.normalsSha256 &&
    maleCricoidA.indicesSha256 === maleCricoidB.indicesSha256
};
console.log('Male cricoid cartilage duplicate-candidate comparison: ' + JSON.stringify(maleCricoidGeometryComparison));
console.log('LIMIT: even exact duplicate geometry is not automatically removed; original source IDs and provenance remain preserved until a separately reviewed deduplication decision.');

// Coarse female knee laterality/source-frame screen. These AABBs are useful
// for rejecting gross side/coordinate mistakes, but intersection of bounding
// boxes is NOT proof that the actual triangle surfaces contact or articulate.
const femaleManifest = manifestByEdition.get('female');
assert.ok(femaleManifest, 'The female manifest must be available for the knee bounds screen.');
const femalePartsById = new Map(femaleManifest.parts.map(part => [part.id, part]));
function sourceBoundsIntersect(a, b) {
  for (let axis = 0; axis < 3; axis += 1) {
    if (Math.min(a.bounds[1][axis], b.bounds[1][axis]) <=
        Math.max(a.bounds[0][axis], b.bounds[0][axis])) return false;
  }
  return true;
}
const femaleKneeBoundsGroups = [
  {
    side: 'right',
    softIds: [
      'HRAF0904','HRAF0905','HRAF0906','HRAF0907','HRAF0908','HRAF0909',
      'HRAF0910','HRAF0913','HRAF0914','HRAF0922','HRAF0923','HRAF0924',
      'HRAF0925','HRAF0926'
    ],
    boneIds: ['HRAF0911','HRAF0927','HRAF0928','HRAF0929'],
    oppositeBoneIds: ['HRAF0937','HRAF0953','HRAF0954','HRAF0955']
  },
  {
    side: 'left',
    softIds: [
      'HRAF0930','HRAF0931','HRAF0932','HRAF0933','HRAF0934','HRAF0935',
      'HRAF0936','HRAF0939','HRAF0940','HRAF0941','HRAF0942','HRAF0943',
      'HRAF0945','HRAF0946'
    ],
    boneIds: ['HRAF0937','HRAF0953','HRAF0954','HRAF0955'],
    oppositeBoneIds: ['HRAF0911','HRAF0927','HRAF0928','HRAF0929']
  }
];
let femaleKneeBoundsPartsChecked = 0;
const femaleKneeBoundsReport = [];
for (const group of femaleKneeBoundsGroups) {
  const bones = group.boneIds.map(id => {
    const part = femalePartsById.get(id);
    assert.ok(part, 'Female ' + group.side + ' knee bone source ID missing: ' + id);
    assert.equal(part.system, 'skeletal', 'Female knee bone ' + id + ' must come from the skeletal system.');
    return part;
  });
  const oppositeBones = group.oppositeBoneIds.map(id => {
    const part = femalePartsById.get(id);
    assert.ok(part, 'Opposite-side female knee bone source ID missing: ' + id);
    return part;
  });
  for (const id of group.softIds) {
    const softPart = femalePartsById.get(id);
    assert.ok(softPart, 'Female ' + group.side + ' knee soft-tissue source ID missing: ' + id);
    assert.equal(softPart.system, 'connective', 'Female knee part ' + id + ' must come from the connective system.');
    const sameSideHits = bones.filter(bone => sourceBoundsIntersect(softPart, bone)).map(bone => bone.id);
    const oppositeSideHits = oppositeBones.filter(bone => sourceBoundsIntersect(softPart, bone)).map(bone => bone.id);
    assert.ok(sameSideHits.length > 0,
      'Female ' + group.side + ' knee part ' + id + ' must overlap at least one same-side knee-bone source bounds envelope.');
    assert.deepEqual(oppositeSideHits, [],
      'Female ' + group.side + ' knee part ' + id + ' must not overlap opposite-side knee-bone source bounds envelopes.');
    femaleKneeBoundsReport.push({ side: group.side, partId: id, sameSideBoneBounds: sameSideHits, oppositeSideBoneBounds: oppositeSideHits });
    femaleKneeBoundsPartsChecked += 1;
  }
}
assert.equal(femaleKneeBoundsPartsChecked, 28, 'All 28 female knee connective parts must pass the same/opposite-side bounds screen.');
console.log('Female knee source-bounds screen: PASS (' + femaleKneeBoundsPartsChecked + '/28 connective parts overlap one or more ipsilateral femur/tibia/fibula/patella bounds and none overlap contralateral bone bounds).');
console.log('LIMIT: AABB overlap is only a coarse source-frame laterality screen; it does not prove triangle-surface contact, articulation, or clinical anatomical validity.');

assert.equal(totalChunks, 30, 'Exactly 30 raw/gzip chunk pairs must be audited');
assert.equal(integrityManifest.verification.rawChunkCount, 30);
assert.equal(integrityManifest.verification.gzipChunkCount, 30);
assert.equal(integrityManifest.verification.rawTotalBytes, totalRawBytes);
assert.equal(integrityManifest.verification.gzipTotalBytes, totalGzipBytes);
assert.equal(decodedParts, 3454, 'Every source mesh part must be decoded through the HalDo adapter');
assert.equal(decodedVertices, 3202918, 'Decoded vertex count must match the pinned source audit');
assert.equal(decodedTriangles, 5053756, 'Decoded triangle count must match the pinned source audit');
console.log('Full source mesh decode: PASS (' + decodedParts + ' parts, ' + decodedVertices + ' vertices, ' + decodedTriangles + ' triangles).');
assert.equal(boundsPartsChecked, 3454, 'All source mesh parts must have their decoded bounds recomputed');
assert.equal(boundsOutsideCount, 0, 'No decoded mesh may exceed its declared source bounds beyond tolerance');
console.log('Decoded geometry bounds: PASS (' + boundsPartsChecked + ' parts; maximum overshoot ' + maxBoundsOvershoot + '; tolerance ' + BOUNDS_TOLERANCE + ').');
if (worstBoundsPart) console.log('Largest source-bound overshoot record: ' + JSON.stringify(worstBoundsPart));
console.log('Human-Atlas source chunk integrity audit: PASS');
console.log('Raw chunks: ' + totalChunks + ' / ' + totalRawBytes + ' bytes');
console.log('Gzip chunks: ' + totalChunks + ' / ' + totalGzipBytes + ' bytes');
console.log('Every gzip chunk expands byte-for-byte to its raw source counterpart.');
console.log('SHA-256 DIGEST REPORT BEGIN');
console.log(JSON.stringify(digestReport, null, 2));
console.log('SHA-256 DIGEST REPORT END');
