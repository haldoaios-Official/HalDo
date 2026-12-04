import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { validateHumanAtlasManifest } from '../HalDo/apps/anatomy/human-atlas-adapter.js';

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
const digestReport = [];

for (const edition of EDITIONS) {
  const manifestBytes = await fetchBytes(ROOT + edition.manifest, edition.sex + ' manifest');
  const manifest = JSON.parse(manifestBytes.toString('utf8'));
  const validation = validateHumanAtlasManifest(manifest, { edition: edition.sex });
  assert.equal(validation.valid, true, edition.sex + ' manifest invalid: ' + validation.errors.slice(0, 20).join('; '));
  assert.equal(manifest.chunks.length, 15, edition.sex + ' must contain 15 source chunks');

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

assert.equal(totalChunks, 30, 'Exactly 30 raw/gzip chunk pairs must be audited');
assert.equal(integrityManifest.verification.rawChunkCount, 30);
assert.equal(integrityManifest.verification.gzipChunkCount, 30);
assert.equal(integrityManifest.verification.rawTotalBytes, totalRawBytes);
assert.equal(integrityManifest.verification.gzipTotalBytes, totalGzipBytes);
console.log('Human-Atlas source chunk integrity audit: PASS');
console.log('Raw chunks: ' + totalChunks + ' / ' + totalRawBytes + ' bytes');
console.log('Gzip chunks: ' + totalChunks + ' / ' + totalGzipBytes + ' bytes');
console.log('Every gzip chunk expands byte-for-byte to its raw source counterpart.');
console.log('SHA-256 DIGEST REPORT BEGIN');
console.log(JSON.stringify(digestReport, null, 2));
console.log('SHA-256 DIGEST REPORT END');
