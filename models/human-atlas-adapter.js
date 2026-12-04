/**
 * Strict decoder for the Human-Atlas binary layout.
 *
 * Source layout verified against slorksmo/Human-Atlas:
 * app/scene.tsx and scripts/validate-atlas.mjs.
 * Offsets are byte offsets into the uncompressed chunk:
 * positions = Float32LE[vertexCount * 3]
 * normals   = Int16LE[vertexCount * 3], normalized to [-1, 1]
 * indices   = Uint32LE[indexCount]
 *
 * This module deliberately decodes one part at a time. It does not claim
 * whole-body completeness and does not convert or relabel source assets.
 */

const SYSTEMS = new Set([
  'skeletal', 'muscular', 'arterial', 'venous', 'nervous', 'digestive',
  'respiratory', 'urinary', 'reproductive', 'lymphatic', 'endocrine',
  'integumentary', 'connective', 'sensory', 'cardiac', 'brain',
  'pregnancy', 'borrowed', 'donor-muscle'
]);

function fail(message) {
  throw new Error(`Human-Atlas: ${message}`);
}

function isSafeCount(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function checkRange(offset, count, bytesPerElement, byteLength, label) {
  if (!Number.isSafeInteger(offset) || offset < 0) fail(`${label}: ungültiger Byte-Offset.`);
  if (!isSafeCount(count)) fail(`${label}: ungültige Elementanzahl.`);
  if (offset % 4 !== 0) fail(`${label}: Offset ist nicht 4-Byte-ausgerichtet.`);
  const byteCount = count * bytesPerElement;
  if (!Number.isSafeInteger(byteCount) || offset + byteCount > byteLength) {
    fail(`${label}: Datenbereich liegt außerhalb des Binär-Chunks.`);
  }
}

function assertLittleEndianRuntime() {
  const probe = new Uint16Array([0x0102]);
  if (new Uint8Array(probe.buffer)[0] !== 0x02) {
    fail('diese Laufzeit verwendet keine Little-Endian-Typed-Arrays.');
  }
}

/** Validate the exact fields consumed by the original Human-Atlas viewer. */
export function validateHumanAtlasManifest(manifest) {
  if (!manifest || typeof manifest !== 'object') fail('Manifest fehlt oder ist ungültig.');
  if (typeof manifest.version !== 'string' || !manifest.version.trim()) fail('Manifest-Version fehlt.');
  if (!Array.isArray(manifest.parts) || manifest.parts.length === 0) fail('parts fehlt oder ist leer.');
  if (!Array.isArray(manifest.chunks) || manifest.chunks.length === 0) fail('chunks fehlt oder ist leer.');
  if (!Array.isArray(manifest.concepts)) fail('concepts muss ein Array sein.');

  const chunkRecords = manifest.chunks.map((chunk, index) => {
    if (!chunk || typeof chunk.url !== 'string' || !chunk.url.trim()) fail(`chunks[${index}].url fehlt.`);
    if (!isSafeCount(chunk.bytes)) fail(`chunks[${index}].bytes ist ungültig.`);
    if (chunk.gzip != null && (typeof chunk.gzip !== 'string' || !chunk.gzip.trim())) fail(`chunks[${index}].gzip ist ungültig.`);
    if (chunk.gzipBytes != null && !isSafeCount(chunk.gzipBytes)) fail(`chunks[${index}].gzipBytes ist ungültig.`);
    return chunk;
  });

  const ids = new Set();
  for (const [index, part] of manifest.parts.entries()) {
    if (!part || typeof part.id !== 'string' || !part.id.trim()) fail(`parts[${index}].id fehlt.`);
    if (ids.has(part.id)) fail(`doppelte Part-ID: ${part.id}.`);
    ids.add(part.id);
    for (const field of ['name', 'conceptId', 'system']) {
      if (typeof part[field] !== 'string' || !part[field].trim()) fail(`${part.id}: ${field} fehlt.`);
    }
    if (!SYSTEMS.has(part.system)) fail(`${part.id}: unbekanntes System "${part.system}".`);
    if (!Number.isSafeInteger(part.chunk) || part.chunk < 0 || part.chunk >= chunkRecords.length) fail(`${part.id}: ungültiger Chunk-Verweis.`);
    if (!isSafeCount(part.vertexCount) || !isSafeCount(part.indexCount) || part.indexCount % 3 !== 0) fail(`${part.id}: ungültige Vertex-/Indexanzahl.`);
    if (!Array.isArray(part.bounds) || part.bounds.length !== 2 ||
        part.bounds.some(point => !Array.isArray(point) || point.length !== 3 || point.some(v => !Number.isFinite(v)))) {
      fail(`${part.id}: bounds muss zwei endliche 3D-Punkte enthalten.`);
    }
  }

  const conceptIds = new Set();
  for (const concept of manifest.concepts) {
    if (!concept || typeof concept.id !== 'string' || !concept.id.trim() || conceptIds.has(concept.id)) {
      fail('Concept-ID fehlt oder ist doppelt.');
    }
    conceptIds.add(concept.id);
    if (!Array.isArray(concept.elements) || concept.elements.length === 0) fail(`${concept.id}: elements fehlt.`);
    for (const partId of concept.elements) if (!ids.has(partId)) fail(`${concept.id}: unbekannte Part-ID ${partId}.`);
  }

  for (const part of manifest.parts) if (!conceptIds.has(part.conceptId)) {
    fail(`${part.id}: Concept ${part.conceptId} fehlt im Manifest.`);
  }
  return { partCount: ids.size, conceptCount: conceptIds.size, chunkCount: chunkRecords.length };
}

/**
 * Decode exactly one mesh from an already-uncompressed ArrayBuffer.
 * Returned arrays are zero-copy views into the supplied chunk buffer.
 */
export function decodeHumanAtlasPart(manifest, partId, chunkBuffer) {
  validateHumanAtlasManifest(manifest);
  if (!(chunkBuffer instanceof ArrayBuffer)) fail('Chunk muss ein ArrayBuffer sein.');

  const part = manifest.parts.find(item => item.id === partId);
  if (!part) fail(`Part "${partId}" wurde im Manifest nicht gefunden.`);
  const expectedBytes = manifest.chunks[part.chunk].bytes;
  if (chunkBuffer.byteLength !== expectedBytes) {
    fail(`Chunk-Größe stimmt nicht: erwartet ${expectedBytes}, erhalten ${chunkBuffer.byteLength} Bytes.`);
  }

  assertLittleEndianRuntime();
  const vertexScalars = part.vertexCount * 3;
  checkRange(part.positions, vertexScalars, 4, chunkBuffer.byteLength, `${part.id}.positions`);
  checkRange(part.normals, vertexScalars, 2, chunkBuffer.byteLength, `${part.id}.normals`);
  checkRange(part.indices, part.indexCount, 4, chunkBuffer.byteLength, `${part.id}.indices`);

  const ranges = [
    [part.positions, part.positions + vertexScalars * 4, 'positions'],
    [part.normals, part.normals + vertexScalars * 2, 'normals'],
    [part.indices, part.indices + part.indexCount * 4, 'indices']
  ].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < ranges.length; i++) {
    if (ranges[i][0] < ranges[i - 1][1]) fail(`${part.id}: Datenbereiche ${ranges[i - 1][2]} und ${ranges[i][2]} überlappen.`);
  }
  const positions = new Float32Array(chunkBuffer, part.positions, vertexScalars);
  const normals = new Int16Array(chunkBuffer, part.normals, vertexScalars);
  const indices = new Uint32Array(chunkBuffer, part.indices, part.indexCount);

  for (let i = 0; i < positions.length; i++) {
    if (!Number.isFinite(positions[i])) fail(`${part.id}: Position ${i} ist nicht endlich.`);
  }
  for (let i = 0; i < indices.length; i++) {
    if (indices[i] >= part.vertexCount) fail(`${part.id}: Index ${indices[i]} liegt außerhalb der Vertex-Daten.`);
  }

  return {
    id: part.id,
    name: part.name,
    conceptId: part.conceptId,
    system: part.system,
    bounds: part.bounds.map(point => [...point]),
    vertexCount: part.vertexCount,
    indexCount: part.indexCount,
    triangleCount: part.indexCount / 3,
    positions,
    normals,
    indices
  };
}

/** Fetch, optionally decompress, and size-check a Human-Atlas chunk. */
export async function fetchHumanAtlasChunk(manifest, chunkIndex, {
  manifestUrl,
  assetBaseUrl,
  fetchImpl = globalThis.fetch
} = {}) {
  validateHumanAtlasManifest(manifest);
  if (!Number.isSafeInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= manifest.chunks.length) {
    fail('Chunk-Index außerhalb des Manifests.');
  }
  if (typeof fetchImpl !== 'function') fail('fetch ist in dieser Laufzeit nicht verfügbar.');
  const chunk = manifest.chunks[chunkIndex];
  const base = assetBaseUrl || manifestUrl;
  if (!base) fail('manifestUrl oder assetBaseUrl muss angegeben werden.');
  const sourcePath = chunk.gzip && typeof DecompressionStream === 'function' ? chunk.gzip : chunk.url;
  const url = assetBaseUrl
    ? new URL(sourcePath.startsWith('/') ? sourcePath.slice(1) : sourcePath, assetBaseUrl)
    : new URL(sourcePath, manifestUrl);
    ? new URL(chunk.url.startsWith('/') ? chunk.url.slice(1) : chunk.url, assetBaseUrl)
    : new URL(chunk.url, manifestUrl);
  const response = await fetchImpl(url);
  if (!response.ok) fail(`Chunk konnte nicht geladen werden (HTTP ${response.status}).`);
  let buffer = await response.arrayBuffer();

  const isGzip = buffer.byteLength >= 2 &&
    new Uint8Array(buffer, 0, 2)[0] === 0x1f &&
    new Uint8Array(buffer, 0, 2)[1] === 0x8b;
  if (isGzip) {
    if (typeof DecompressionStream !== 'function') fail('GZIP-Dekompression wird in diesem Browser nicht unterstützt.');
    buffer = await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  if (buffer.byteLength !== chunk.bytes) {
    fail(`Chunk-Größe stimmt nicht: erwartet ${chunk.bytes}, erhalten ${buffer.byteLength} Bytes.`);
  }
  return buffer;
}

/** Convenience path: fetch the owning chunk and decode one named structure. */
export async function loadHumanAtlasPart(manifest, partId, options = {}) {
  validateHumanAtlasManifest(manifest);
  const part = manifest.parts.find(item => item.id === partId);
  if (!part) fail(`Part "${partId}" wurde im Manifest nicht gefunden.`);
  const chunk = await fetchHumanAtlasChunk(manifest, part.chunk, options);
  return decodeHumanAtlasPart(manifest, partId, chunk);
}
