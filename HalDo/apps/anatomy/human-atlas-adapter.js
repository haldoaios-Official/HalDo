/**
 * HalDo-owned adapter for Human-Atlas packed geometry.
 *
 * The source atlas stores Float32 positions, normalized Int16 normals and
 * Uint32 triangle indices in independently-addressed binary chunks. This
 * module deliberately does not import Three.js or a second viewer: the
 * renderer is injected by the existing HalDo Anatomy runtime.
 */
export const HUMAN_ATLAS_SOURCE_REVISION = '5bb5713aab18d7fe9380c3339eb09f173491ea06';
export const HUMAN_ATLAS_DEFAULT_BOUNDS_TOLERANCE = 0.0001;

const BODY_PARTS_3D_V4_COORDINATE_MATRIX = Object.freeze([
  0.001, 0, 0, 0,
  0, 0, 0.001, 0.0781112,
  0, -0.001, 0, -0.1,
  0, 0, 0, 1
]);
const BODY_PARTS_3D_V4_CONVERTER_EXPRESSION = '[x_mm * 0.001, z_mm * 0.001 + 0.0781112, -y_mm * 0.001 - 0.1]';

const ALIGNMENT = Object.freeze({ positions: 4, normals: 2, indices: 4 });
const BYTES_PER_VERTEX = Object.freeze({ positions: 12, normals: 6 });

// Source-edition taxonomies are intentionally separate. The female source
// contains provenance-specific groups that must never be silently folded
// into the male edition's 15-system taxonomy.
export const HUMAN_ATLAS_EDITIONS = Object.freeze({
  male: Object.freeze({
    version: 'BodyParts3D 4.0',
    source: 'BodyParts3D',
    systems: Object.freeze([
      'arterial', 'cardiac', 'connective', 'digestive', 'endocrine',
      'integumentary', 'lymphatic', 'muscular', 'nervous', 'reproductive',
      'respiratory', 'sensory', 'skeletal', 'urinary', 'venous'
    ])
  }),
  female: Object.freeze({
    version: 'Human Reference Atlas female v1.10',
    source: 'https://lod.humanatlas.io/ref-organ/united-female/v1.10',
    systems: Object.freeze([
      'arterial', 'borrowed', 'brain', 'cardiac', 'connective', 'digestive',
      'donor-muscle', 'integumentary', 'lymphatic', 'muscular', 'nervous',
      'pregnancy', 'reproductive', 'respiratory', 'sensory', 'skeletal',
      'urinary', 'venous'
    ])
  })
});


function isRecord(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function safeAssetName(path) {
  if (typeof path !== 'string' || !path.trim()) throw new Error('Human-Atlas chunk URL is missing.');
  const name = path.split('/').pop();
  if (!name || name === '.' || name === '..' || name.includes('..') || !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(name)) {
    throw new Error('Human-Atlas chunk URL contains an unsafe filename.');
  }
  return name;
}

function toUint8Array(value) {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  throw new TypeError('Expected an ArrayBuffer or an ArrayBuffer view.');
}

function asStandaloneArrayBuffer(bytes) {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

function isGzip(bytes) {
  return bytes.byteLength >= 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
}

function validateCoordinateFrame(frame) {
  if (!isRecord(frame)) return ['coordinateFrame must be an object'];
  const errors = [];
  if (frame.schema !== 'haldo-coordinate-frame/v1') errors.push('coordinateFrame.schema is unsupported');
  if (frame.status !== 'source-prepared-not-cross-registered') errors.push('coordinateFrame.status must not imply cross-source registration');
  if (frame.unit !== 'm') errors.push('coordinateFrame.unit must be metres for this prepared package');
  if (frame.upAxis !== '+Y') errors.push('coordinateFrame.upAxis must match the prepared Y-up coordinates');
  if (frame.sourceUnit !== 'mm') errors.push('coordinateFrame.sourceUnit must identify the original millimetre source');
  if (frame.sourceUpAxis !== '+Z') errors.push('coordinateFrame.sourceUpAxis must match the pinned BodyParts3D converter');
  if (frame.handedness !== 'not-independently-verified') errors.push('coordinateFrame.handedness must retain the unverified source declaration');
  if (frame.transformApplied !== true) errors.push('coordinateFrame.transformApplied must state that conversion is already baked into positions');
  if (frame.transformConvention !== 'row-major; column-vector; p_prepared = M * p_source') errors.push('coordinateFrame.transformConvention is missing or unsupported');
  if (!Array.isArray(frame.sourceToPreparedMatrix) || frame.sourceToPreparedMatrix.length !== 16 ||
      !frame.sourceToPreparedMatrix.every(Number.isFinite)) {
    errors.push('coordinateFrame.sourceToPreparedMatrix must contain 16 finite row-major values');
  } else {
    if (frame.sourceToPreparedMatrix.slice(12).some((value, index) => value !== [0, 0, 0, 1][index])) {
      errors.push('coordinateFrame.sourceToPreparedMatrix must use an affine homogeneous final row');
    }
    if (frame.sourceToPreparedMatrix.some((value, index) => value !== BODY_PARTS_3D_V4_COORDINATE_MATRIX[index])) {
      errors.push('coordinateFrame.sourceToPreparedMatrix does not match the pinned BodyParts3D 4.0 converter');
    }
  }
  if (frame.sourceRevision !== HUMAN_ATLAS_SOURCE_REVISION) {
    errors.push('coordinateFrame.sourceRevision does not match the pinned Human-Atlas source revision');
  }
  if (frame.converterExpression !== BODY_PARTS_3D_V4_CONVERTER_EXPRESSION) {
    errors.push('coordinateFrame.converterExpression does not match the pinned BodyParts3D 4.0 converter');
  }
  return errors;
}

function checkBounds(bounds) {
  if (!Array.isArray(bounds) || bounds.length !== 2) return false;
  return bounds.every(axis => Array.isArray(axis) && axis.length === 3 && axis.every(Number.isFinite)) &&
    bounds[0].every((min, index) => min <= bounds[1][index]);
}

function validatePart(part, index, chunks, errors, ids, conceptIds, currentEdition, currentEditionSystems) {
  const prefix = 'parts[' + index + ']';
  if (!isRecord(part)) {
    errors.push(prefix + ' must be an object');
    return;
  }
  if (typeof part.id !== 'string' || !part.id.trim()) errors.push(prefix + '.id is missing');
  else if (ids.has(part.id)) errors.push(prefix + '.id is duplicated: ' + part.id);
  else ids.add(part.id);
  if (typeof part.name !== 'string' || !part.name.trim()) errors.push(prefix + '.name is missing');
  if (typeof part.conceptId !== 'string' || !part.conceptId.trim()) errors.push(prefix + '.conceptId is missing');
  if (typeof part.system !== 'string' || !part.system.trim()) {
    errors.push(prefix + '.system is missing');
  } else if (part.system && currentEditionSystems && !currentEditionSystems.has(part.system)) {
    errors.push(prefix + '.system is not allowed for the ' + currentEdition + ' edition: ' + part.system);
  }
  if (!Number.isInteger(part.chunk) || part.chunk < 0 || part.chunk >= chunks.length) {
    errors.push(prefix + '.chunk is outside the chunk list');
    return;
  }
  if (!Number.isInteger(part.vertexCount) || part.vertexCount < 1) errors.push(prefix + '.vertexCount must be positive');
  if (!Number.isInteger(part.indexCount) || part.indexCount < 3 || part.indexCount % 3 !== 0) errors.push(prefix + '.indexCount must be a positive triangle-index count');
  if (!checkBounds(part.bounds)) errors.push(prefix + '.bounds must contain finite min/max XYZ triples');

  const chunk = chunks[part.chunk];
  if (!isRecord(chunk) || !Number.isSafeInteger(chunk.bytes) || chunk.bytes < 1) {
    errors.push(prefix + '.chunk does not reference a valid chunk descriptor');
    return;
  }
  for (const field of ['positions', 'normals', 'indices']) {
    const offset = part[field];
    const count = field === 'indices' ? part.indexCount : part.vertexCount;
    const stride = field === 'positions' ? BYTES_PER_VERTEX.positions : field === 'normals' ? BYTES_PER_VERTEX.normals : 4;
    if (!Number.isSafeInteger(offset) || offset < 0) {
      errors.push(prefix + '.' + field + ' offset must be a non-negative safe integer');
      continue;
    }
    if (offset % ALIGNMENT[field] !== 0) errors.push(prefix + '.' + field + ' offset is not aligned');
    if (!Number.isInteger(count) || count < 0) continue;
    if (offset + count * stride > chunk.bytes) errors.push(prefix + '.' + field + ' buffer exceeds chunk.bytes');
  }

  if (Number.isInteger(part.positions) && Number.isInteger(part.vertexCount) &&
      Number.isInteger(part.normals) && part.positions + part.vertexCount * 12 > part.normals) {
    errors.push(prefix + ' positions overlap normals');
  }
  if (Number.isInteger(part.normals) && Number.isInteger(part.vertexCount) &&
      Number.isInteger(part.indices) && part.normals + part.vertexCount * 6 > part.indices) {
    errors.push(prefix + ' normals overlap indices');
  }
  if (typeof part.conceptId === 'string' && conceptIds.size && !conceptIds.has(part.conceptId)) {
    errors.push(prefix + '.conceptId is not present in the concepts list');
  }
}

export function validateHumanAtlasManifest(atlas, options = {}) {
  const errors = [];
  if (!isRecord(atlas)) return { valid: false, errors: ['manifest must be an object'], partCount: 0, chunkCount: 0, conceptCount: 0 };
  if (typeof atlas.version !== 'string' || !atlas.version.trim()) errors.push('manifest.version is missing');

  const edition = options.edition || atlas.sex || null;
  const editionContract = edition ? HUMAN_ATLAS_EDITIONS[edition] : null;
  if (edition && !editionContract) {
    errors.push('manifest.sex is unsupported: ' + edition);
  } else if (editionContract) {
    if (atlas.sex !== edition) errors.push('manifest.sex does not match the selected edition: ' + edition);
    if (atlas.version !== editionContract.version) errors.push('manifest.version does not match the ' + edition + ' source edition');
    if (atlas.source !== editionContract.source) errors.push('manifest.source does not match the ' + edition + ' source edition');
  }
  if (atlas.coordinateFrame != null) errors.push(...validateCoordinateFrame(atlas.coordinateFrame));
  if (!Array.isArray(atlas.parts) || atlas.parts.length === 0) errors.push('manifest.parts must be a non-empty array');
  if (!Array.isArray(atlas.chunks) || atlas.chunks.length === 0) errors.push('manifest.chunks must be a non-empty array');
  if (!Array.isArray(atlas.concepts) || atlas.concepts.length === 0) errors.push('manifest.concepts must be a non-empty array');

  const chunks = Array.isArray(atlas.chunks) ? atlas.chunks : [];
  chunks.forEach((chunk, index) => {
    if (!isRecord(chunk)) {
      errors.push('chunks[' + index + '] must be an object');
      return;
    }
    if (!Number.isSafeInteger(chunk.bytes) || chunk.bytes < 1) errors.push('chunks[' + index + '].bytes must be positive');
    try { safeAssetName(chunk.url); } catch (error) { errors.push('chunks[' + index + '].url: ' + error.message); }
    if (chunk.gzip != null) {
      try { safeAssetName(chunk.gzip); } catch (error) { errors.push('chunks[' + index + '].gzip: ' + error.message); }
    }
  });

  const conceptIds = new Set();
  const concepts = Array.isArray(atlas.concepts) ? atlas.concepts : [];
  concepts.forEach((concept, index) => {
    if (!isRecord(concept) || typeof concept.id !== 'string' || !concept.id.trim()) {
      errors.push('concepts[' + index + '] must have a non-empty id');
      return;
    }
    if (conceptIds.has(concept.id)) errors.push('concepts[' + index + '].id is duplicated: ' + concept.id);
    conceptIds.add(concept.id);
    if (!Array.isArray(concept.elements) || concept.elements.length === 0) errors.push('concepts[' + index + '].elements must be non-empty');
  });

  const ids = new Set();
  const parts = Array.isArray(atlas.parts) ? atlas.parts : [];
  parts.forEach((part, index) => validatePart(part, index, chunks, errors, ids, conceptIds, edition, editionContract ? new Set(editionContract.systems) : null));
  const conceptById = new Map(concepts.filter(concept => isRecord(concept) && typeof concept.id === 'string').map(concept => [concept.id, concept]));
  for (const [index, part] of parts.entries()) {
    if (!isRecord(part) || typeof part.id !== 'string' || typeof part.conceptId !== 'string') continue;
    const concept = conceptById.get(part.conceptId);
    if (concept && Array.isArray(concept.elements) && !concept.elements.includes(part.id)) {
      errors.push('parts[' + index + '] is missing from its concept.elements reverse reference');
    }
  }

  for (const [index, concept] of concepts.entries()) {
    if (!Array.isArray(concept?.elements)) continue;
    for (const partId of concept.elements) {
      if (!ids.has(partId)) errors.push('concepts[' + index + '] references missing part ' + partId);
    }
  }
  if (Number.isInteger(atlas.triangles)) {
    const triangles = parts.reduce((sum, part) => sum + (Number.isInteger(part?.indexCount) ? part.indexCount / 3 : 0), 0);
    if (triangles !== atlas.triangles) errors.push('manifest.triangles does not match the part index counts');
  }
  return {
    valid: errors.length === 0,
    errors,
    partCount: parts.length,
    chunkCount: chunks.length,
    conceptCount: concepts.length
  };
}

export function getHumanAtlasPart(atlas, partId) {
  if (typeof partId !== 'string' || !partId) throw new TypeError('A Human-Atlas part id is required.');
  const part = atlas?.parts?.find(item => item?.id === partId);
  if (!part) throw new Error('Human-Atlas part not found: ' + partId);
  return part;
}

export function createHumanAtlasPartData(atlas, partId, chunkPayload, options = {}) {
  const validation = validateHumanAtlasManifest(atlas);
  if (!validation.valid) throw new Error('Invalid Human-Atlas manifest: ' + validation.errors.join('; '));
  const part = getHumanAtlasPart(atlas, partId);
  const chunk = atlas.chunks[part.chunk];
  const bytes = toUint8Array(chunkPayload);
  if (bytes.byteLength !== chunk.bytes) {
    throw new Error('Human-Atlas chunk length mismatch: expected ' + chunk.bytes + ', received ' + bytes.byteLength + '.');
  }
  const absolute = offset => bytes.byteOffset + offset;
  if (absolute(part.positions) % 4 || absolute(part.normals) % 2 || absolute(part.indices) % 4) {
    throw new Error('Human-Atlas typed-array offsets are not aligned in the supplied buffer.');
  }

  const positions = new Float32Array(bytes.buffer, absolute(part.positions), part.vertexCount * 3);
  const normals = new Int16Array(bytes.buffer, absolute(part.normals), part.vertexCount * 3);
  const indices = new Uint32Array(bytes.buffer, absolute(part.indices), part.indexCount);
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];

  for (let index = 0; index < positions.length; index += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = positions[index + axis];
      if (!Number.isFinite(value)) throw new Error('Human-Atlas part contains a non-finite position: ' + part.id);
      if (value < min[axis]) min[axis] = value;
      if (value > max[axis]) max[axis] = value;
    }
  }
  for (let index = 0; index < indices.length; index += 1) {
    if (indices[index] >= part.vertexCount) {
      throw new Error('Human-Atlas part contains an out-of-range vertex index: ' + part.id);
    }
  }

  const tolerance = Number.isFinite(options.boundsTolerance)
    ? Math.max(0, options.boundsTolerance)
    : HUMAN_ATLAS_DEFAULT_BOUNDS_TOLERANCE;
  for (let axis = 0; axis < 3; axis += 1) {
    // Source bounds are conservative extents, not a promise that an optimized
    // mesh touches every min/max face. Require the decoded geometry to remain
    // inside the declared box; only small float-rounding overshoot is tolerated.
    if (min[axis] < part.bounds[0][axis] - tolerance ||
        max[axis] > part.bounds[1][axis] + tolerance) {
      throw new Error('Human-Atlas position data exceeds its declared source bounds: ' + part.id);
    }
  }

  return {
    id: part.id,
    name: part.name,
    conceptId: part.conceptId,
    system: part.system,
    vertexCount: part.vertexCount,
    indexCount: part.indexCount,
    triangleCount: part.indexCount / 3,
    positions,
    normals,
    indices,
    bounds: { min, max },
    sourceBounds: part.bounds,
    coordinateFrame: atlas.coordinateFrame || null
  };
}

export function createHumanAtlasBufferGeometry(THREE, partData, partIndex = 0) {
  if (!THREE?.BufferGeometry || !THREE?.BufferAttribute || !THREE?.Box3 || !THREE?.Vector3) {
    throw new TypeError('A compatible Three.js namespace must be supplied by the HalDo viewer.');
  }
  if (!partData?.positions || !partData?.normals || !partData?.indices) {
    throw new TypeError('Decoded Human-Atlas part data is required.');
  }
  const geometry = new THREE.BufferGeometry();
  try {
    geometry.setAttribute('position', new THREE.BufferAttribute(partData.positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(partData.normals, 3, true));
    geometry.setIndex(new THREE.BufferAttribute(partData.indices, 1));
    if (Number.isInteger(partIndex) && partIndex >= 0) {
      geometry.setAttribute('partIndex', new THREE.BufferAttribute(new Float32Array(partData.vertexCount).fill(partIndex), 1));
    }
    geometry.boundingBox = new THREE.Box3(
      new THREE.Vector3(partData.bounds.min[0], partData.bounds.min[1], partData.bounds.min[2]),
      new THREE.Vector3(partData.bounds.max[0], partData.bounds.max[1], partData.bounds.max[2])
    );
    geometry.computeBoundingSphere();
    geometry.userData = {
      source: 'Human-Atlas',
      partId: partData.id,
      conceptId: partData.conceptId,
      system: partData.system,
      coordinateFrame: partData.coordinateFrame
    };
    return geometry;
  } catch (error) {
    geometry.dispose?.();
    throw error;
  }
}

export async function verifyHumanAtlasChunkIntegrity(payload, expectedSha256, options = {}) {
  const expected = typeof expectedSha256 === 'string'
    ? expectedSha256
    : expectedSha256?.sha256;
  if (typeof expected !== 'string' || !/^[a-f0-9]{64}$/i.test(expected)) {
    throw new TypeError('A trusted 64-character SHA-256 digest is required for Human-Atlas integrity verification.');
  }
  const cryptoImpl = options.cryptoImpl === undefined ? globalThis.crypto : options.cryptoImpl;
  if (!cryptoImpl?.subtle || typeof cryptoImpl.subtle.digest !== 'function') {
    throw new Error('Web Crypto SHA-256 is unavailable; refusing to load an unverified Human-Atlas chunk.');
  }
  const bytes = toUint8Array(payload);
  const digest = await cryptoImpl.subtle.digest('SHA-256', asStandaloneArrayBuffer(bytes));
  const actual = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
  if (actual !== expected.toLowerCase()) {
    throw new Error('Human-Atlas SHA-256 mismatch: expected ' + expected.toLowerCase() + ', received ' + actual + '.');
  }
  return actual;
}

export async function decodeHumanAtlasChunkBytes(payload, chunk, options = {}) {
  const bytes = toUint8Array(payload);
  let decoded = bytes;
  if (isGzip(bytes)) {
    const DecompressionStreamImpl = options.DecompressionStreamImpl === undefined
      ? globalThis.DecompressionStream
      : options.DecompressionStreamImpl;
    if (typeof DecompressionStreamImpl !== 'function' || typeof Blob !== 'function' || typeof Response !== 'function') {
      throw new Error('This browser cannot decompress the Human-Atlas gzip chunk; load its raw .bin file instead.');
    }
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStreamImpl('gzip'));
    const buffer = await new Response(stream).arrayBuffer();
    decoded = new Uint8Array(buffer);
  }
  if (!Number.isSafeInteger(chunk?.bytes) || decoded.byteLength !== chunk.bytes) {
    throw new Error('Human-Atlas chunk length mismatch: expected ' + chunk?.bytes + ', received ' + decoded.byteLength + '.');
  }
  return asStandaloneArrayBuffer(decoded);
}

export async function decodeHumanAtlasChunkResponse(response, chunk, options = {}) {
  if (!response?.ok) throw new Error('Human-Atlas chunk request failed' + (response?.status ? ' (' + response.status + ')' : '') + '.');
  return decodeHumanAtlasChunkBytes(await response.arrayBuffer(), chunk, options);
}

function chunkUrl(chunk, assetBaseUrl, compressed) {
  const sourcePath = compressed ? chunk.gzip : chunk.url;
  if (!sourcePath) throw new Error('Requested Human-Atlas chunk variant is unavailable.');
  const filename = safeAssetName(sourcePath);
  const baseHref = globalThis.document?.baseURI || import.meta.url;
  const base = new URL(String(assetBaseUrl).endsWith('/') ? assetBaseUrl : assetBaseUrl + '/', baseHref);
  return new URL(filename, base).href;
}

export async function fetchHumanAtlasManifest(url, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') throw new Error('Fetch is unavailable; the Human-Atlas manifest cannot be loaded.');
  const signal = options.signal;
  const retries = Number.isInteger(options.retries)
    ? Math.max(0, Math.min(3, options.retries))
    : 2;
  const retryDelayMs = Number.isFinite(options.retryDelayMs)
    ? Math.max(0, Math.min(2000, options.retryDelayMs))
    : 250;
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (signal?.aborted) {
      const error = new Error('The Human-Atlas manifest request was aborted.');
      error.name = 'AbortError';
      throw error;
    }

    try {
      const response = await fetchImpl(url, { cache: 'no-cache', signal });
      if (!response?.ok) {
        const status = Number(response?.status) || 0;
        const retryable = status === 408 || status === 429 || status === 500 ||
          status === 502 || status === 503 || status === 504;
        const error = new Error('Human-Atlas manifest request failed' + (status ? ' (' + status + ')' : '') + '.');
        if (!retryable || attempt >= retries) throw error;
        lastError = error;
      } else {
        const atlas = await response.json();
        const validation = validateHumanAtlasManifest(atlas);
        if (!validation.valid) throw new Error('Invalid Human-Atlas manifest: ' + validation.errors.join('; '));
        return atlas;
      }
    } catch (error) {
      if (signal?.aborted || error?.name === 'AbortError') throw error;
      // Only transient network exceptions are retried. Schema, provenance and
      // source-coordinate validation errors must remain hard failures.
      const transientNetworkError = error instanceof TypeError;
      if (!transientNetworkError || attempt >= retries) throw error;
      lastError = error;
    }

    if (attempt < retries) {
      await new Promise(resolve => setTimeout(resolve, retryDelayMs * (attempt + 1)));
    }
  }

  throw lastError || new Error('Human-Atlas manifest request failed.');
}

export async function fetchHumanAtlasChunk(atlas, chunkIndex, options = {}) {
  const chunk = atlas?.chunks?.[chunkIndex];
  if (!chunk) throw new RangeError('Human-Atlas chunk index is outside the manifest.');
  if (!options.assetBaseUrl) throw new TypeError('assetBaseUrl is required to resolve the local Human-Atlas package.');
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  if (typeof fetchImpl !== 'function') throw new Error('Fetch is unavailable; the Human-Atlas chunk cannot be loaded.');
  const DecompressionStreamImpl = options.DecompressionStreamImpl === undefined
    ? globalThis.DecompressionStream
    : options.DecompressionStreamImpl;
  const canDecompress = typeof DecompressionStreamImpl === 'function';
  const integrity = options.integrity || null;
  if (options.requireIntegrity && !integrity) {
    throw new Error('A pinned Human-Atlas chunk integrity entry is required.');
  }
  const variants = [];
  if (options.preferGzip !== false && chunk.gzip && canDecompress) {
    variants.push({ url: chunkUrl(chunk, options.assetBaseUrl, true), compressed: true });
  }
  variants.push({ url: chunkUrl(chunk, options.assetBaseUrl, false), compressed: false });

  let lastError;
  for (const variant of variants) {
    try {
      const response = await fetchImpl(variant.url, { cache: 'force-cache', signal: options.signal });
      if (!response?.ok) {
        throw new Error('Human-Atlas chunk request failed' + (response?.status ? ' (' + response.status + ')' : '') + '.');
      }
      const payload = await response.arrayBuffer();
      if (integrity) {
        const expectedVariantSha = variant.compressed ? integrity.gzipSha256 : integrity.rawSha256;
        if (!expectedVariantSha) {
          throw new Error('Pinned SHA-256 is missing for the requested Human-Atlas chunk variant.');
        }
        await verifyHumanAtlasChunkIntegrity(payload, expectedVariantSha, options);
      }
      const decoded = await decodeHumanAtlasChunkBytes(payload, chunk, { DecompressionStreamImpl });
      if (integrity && variant.compressed) {
        if (!integrity.rawSha256) throw new Error('Pinned raw SHA-256 is missing for the decompressed Human-Atlas chunk.');
        await verifyHumanAtlasChunkIntegrity(decoded, integrity.rawSha256, options);
      }
      return decoded;
    } catch (error) {
      if (options.signal?.aborted) throw error;
      lastError = error;
    }
  }
  throw lastError || new Error('Human-Atlas chunk could not be loaded.');
}


export async function loadHumanAtlasSystem(options = {}) {
  if (!options.manifestUrl) throw new TypeError('manifestUrl is required.');
  if (!options.assetBaseUrl) throw new TypeError('assetBaseUrl is required.');
  if (typeof options.system !== 'string' || !options.system.trim()) {
    throw new TypeError('A Human-Atlas system id is required.');
  }
  const atlas = await fetchHumanAtlasManifest(options.manifestUrl, options);
  const edition = options.edition || atlas.sex;
  const validation = validateHumanAtlasManifest(atlas, { edition });
  if (!validation.valid) {
    throw new Error('Invalid Human-Atlas edition contract: ' + validation.errors.join('; '));
  }
  const selectedParts = atlas.parts.filter(part => part.system === options.system);
  if (!selectedParts.length) {
    throw new Error('Human-Atlas system has no parts in the selected edition: ' + options.system);
  }

  const partsByChunk = new Map();
  for (const part of selectedParts) {
    if (!partsByChunk.has(part.chunk)) partsByChunk.set(part.chunk, []);
    partsByChunk.get(part.chunk).push(part);
  }

  const loadedParts = [];
  let loadedChunks = 0;
  options.onProgress?.({
    stage: 'manifest-ready',
    edition,
    system: options.system,
    partsTotal: selectedParts.length,
    chunksTotal: partsByChunk.size
  });

  for (const [chunkIndex, chunkParts] of partsByChunk) {
    if (options.signal?.aborted) throw options.signal.reason || new Error('Human-Atlas system load aborted.');
    const integrity = options.integrityManifest?.editions?.[atlas.sex]?.chunks?.[chunkIndex] ||
      (options.integrity?.index === chunkIndex ? options.integrity : null);
    if (options.requireIntegrity && !integrity) {
      throw new Error('Pinned SHA-256 entry is missing for ' + atlas.sex + ' chunk ' + chunkIndex + '.');
    }
    options.onProgress?.({
      stage: 'chunk-start',
      edition,
      system: options.system,
      chunkIndex,
      chunksLoaded: loadedChunks,
      chunksTotal: partsByChunk.size
    });
    const chunkBytes = await fetchHumanAtlasChunk(atlas, chunkIndex, {
      ...options,
      integrity
    });
    loadedChunks += 1;
    for (const part of chunkParts) {
      if (options.signal?.aborted) throw options.signal.reason || new Error('Human-Atlas system load aborted.');
      const data = createHumanAtlasPartData(atlas, part.id, chunkBytes, options);
      loadedParts.push({ part, data });
      options.onProgress?.({
        stage: 'part-ready',
        edition,
        system: options.system,
        partId: part.id,
        partsLoaded: loadedParts.length,
        partsTotal: selectedParts.length,
        chunksLoaded: loadedChunks,
        chunksTotal: partsByChunk.size
      });
    }
    options.onProgress?.({
      stage: 'chunk-ready',
      edition,
      system: options.system,
      chunkIndex,
      chunksLoaded: loadedChunks,
      chunksTotal: partsByChunk.size
    });
  }

  return {
    atlas,
    edition,
    system: options.system,
    partCount: loadedParts.length,
    chunkCount: loadedChunks,
    triangleCount: loadedParts.reduce((sum, item) => sum + item.data.triangleCount, 0),
    parts: loadedParts
  };
}

export function getHumanAtlasConcept(atlas, conceptId) {
  if (typeof conceptId !== 'string' || !conceptId.trim()) {
    throw new TypeError('A Human-Atlas concept id is required.');
  }
  const validation = validateHumanAtlasManifest(atlas);
  if (!validation.valid) {
    throw new Error('Invalid Human-Atlas manifest: ' + validation.errors.join('; '));
  }
  const concept = atlas.concepts.find(item => item.id === conceptId);
  if (!concept) throw new Error('Human-Atlas concept not found: ' + conceptId);
  const partsById = new Map(atlas.parts.map(part => [part.id, part]));
  const seen = new Set();
  const parts = concept.elements.map(partId => {
    if (seen.has(partId)) throw new Error('Human-Atlas concept contains a duplicate part reference: ' + partId);
    seen.add(partId);
    const part = partsById.get(partId);
    if (!part) throw new Error('Human-Atlas concept references a missing part: ' + partId);
    return part;
  });
  if (!parts.length) throw new Error('Human-Atlas concept has no source meshes: ' + conceptId);
  return {
    concept,
    parts,
    systems: [...new Set(parts.map(part => part.system))],
    chunkIndices: [...new Set(parts.map(part => part.chunk))]
  };
}

export function getHumanAtlasConcepts(atlas, conceptIds) {
  const ids = Array.isArray(conceptIds) ? conceptIds : [conceptIds];
  if (!ids.length || ids.some(id => typeof id !== 'string' || !id.trim())) {
    throw new TypeError('One or more Human-Atlas concept ids are required.');
  }
  if (new Set(ids).size !== ids.length) {
    throw new Error('Human-Atlas concept selection contains a duplicate concept id.');
  }
  const concepts = ids.map(id => getHumanAtlasConcept(atlas, id).concept);
  const partsById = new Map();
  const overlapPartIds = new Set();
  for (const concept of concepts) {
    const selection = getHumanAtlasConcept(atlas, concept.id);
    for (const part of selection.parts) {
      if (partsById.has(part.id)) {
        overlapPartIds.add(part.id);
        continue;
      }
      partsById.set(part.id, part);
    }
  }
  const parts = [...partsById.values()];
  if (!parts.length) throw new Error('Human-Atlas concept selection has no source meshes.');
  return {
    concepts,
    parts,
    systems: [...new Set(parts.map(part => part.system))],
    chunkIndices: [...new Set(parts.map(part => part.chunk))],
    overlapPartIds: [...overlapPartIds]
  };
}

export async function loadHumanAtlasConcept(options = {}) {
  if (!options.manifestUrl) throw new TypeError('manifestUrl is required.');
  if (!options.assetBaseUrl) throw new TypeError('assetBaseUrl is required.');
  const requestedConceptIds = options.conceptIds ?? options.conceptId;
  if (!(typeof requestedConceptIds === 'string' ||
      (Array.isArray(requestedConceptIds) && requestedConceptIds.length)) ||
      (typeof requestedConceptIds === 'string' && !requestedConceptIds.trim())) {
    throw new TypeError('One or more Human-Atlas concept ids are required.');
  }
  const atlas = await fetchHumanAtlasManifest(options.manifestUrl, options);
  const edition = options.edition || atlas.sex;
  const validation = validateHumanAtlasManifest(atlas, { edition });
  if (!validation.valid) {
    throw new Error('Invalid Human-Atlas edition contract: ' + validation.errors.join('; '));
  }
  const selection = getHumanAtlasConcepts(atlas, requestedConceptIds);
  const partsByChunk = new Map();
  for (const part of selection.parts) {
    if (!partsByChunk.has(part.chunk)) partsByChunk.set(part.chunk, []);
    partsByChunk.get(part.chunk).push(part);
  }

  const loadedPartsById = new Map();
  let loadedChunks = 0;
  options.onProgress?.({
    stage: 'manifest-ready',
    edition,
    conceptIds: selection.concepts.map(concept => concept.id),
    conceptNames: selection.concepts.map(concept => concept.name),
    partsTotal: selection.parts.length,
    systems: selection.systems,
    chunksTotal: partsByChunk.size
  });

  for (const [chunkIndex, chunkParts] of partsByChunk) {
    if (options.signal?.aborted) throw options.signal.reason || new Error('Human-Atlas concept load aborted.');
    const integrity = options.integrityManifest?.editions?.[atlas.sex]?.chunks?.[chunkIndex] ||
      (options.integrity?.index === chunkIndex ? options.integrity : null);
    if (options.requireIntegrity && !integrity) {
      throw new Error('Pinned SHA-256 entry is missing for ' + atlas.sex + ' chunk ' + chunkIndex + '.');
    }
    options.onProgress?.({
      stage: 'chunk-start',
      edition,
      conceptIds: selection.concepts.map(concept => concept.id),
      chunkIndex,
      chunksLoaded: loadedChunks,
      chunksTotal: partsByChunk.size
    });
    const chunkBytes = await fetchHumanAtlasChunk(atlas, chunkIndex, {
      ...options,
      integrity
    });
    loadedChunks += 1;
    for (const part of chunkParts) {
      if (options.signal?.aborted) throw options.signal.reason || new Error('Human-Atlas concept load aborted.');
      const data = createHumanAtlasPartData(atlas, part.id, chunkBytes, options);
      loadedPartsById.set(part.id, { part, data });
      options.onProgress?.({
        stage: 'part-ready',
        edition,
        conceptIds: selection.concepts.map(concept => concept.id),
        partId: part.id,
        system: part.system,
        partsLoaded: loadedPartsById.size,
        partsTotal: selection.parts.length,
        chunksLoaded: loadedChunks,
        chunksTotal: partsByChunk.size
      });
    }
    options.onProgress?.({
      stage: 'chunk-ready',
      edition,
      conceptIds: selection.concepts.map(concept => concept.id),
      chunkIndex,
      chunksLoaded: loadedChunks,
      chunksTotal: partsByChunk.size
    });
  }

  const loadedParts = selection.parts.map(part => {
    const loaded = loadedPartsById.get(part.id);
    if (!loaded) throw new Error('Human-Atlas concept mesh was not decoded: ' + part.id);
    return loaded;
  });
  return {
    atlas,
    edition,
    concept: selection.concepts.length === 1 ? selection.concepts[0] : null,
    conceptId: selection.concepts.length === 1 ? selection.concepts[0].id : null,
    concepts: selection.concepts,
    conceptIds: selection.concepts.map(concept => concept.id),
    overlapPartIds: selection.overlapPartIds,
    systems: selection.systems,
    partCount: loadedParts.length,
    chunkCount: loadedChunks,
    triangleCount: loadedParts.reduce((sum, item) => sum + item.data.triangleCount, 0),
    parts: loadedParts
  };
}

export async function loadHumanAtlasPart(options = {}) {
  if (!options.manifestUrl) throw new TypeError('manifestUrl is required.');
  if (!options.assetBaseUrl) throw new TypeError('assetBaseUrl is required.');
  if (!options.partId) throw new TypeError('partId is required.');
  const atlas = await fetchHumanAtlasManifest(options.manifestUrl, options);
  const part = getHumanAtlasPart(atlas, options.partId);
  options.onProgress?.({ stage: 'manifest-ready', partId: part.id });
  const integrity = options.integrity ||
    options.integrityManifest?.editions?.[atlas.sex]?.chunks?.[part.chunk] ||
    null;
  if (options.requireIntegrity && !integrity) {
    throw new Error('Pinned SHA-256 entry is missing for ' + atlas.sex + ' chunk ' + part.chunk + '.');
  }
  const chunkBytes = await fetchHumanAtlasChunk(atlas, part.chunk, { ...options, integrity });
  const data = createHumanAtlasPartData(atlas, part.id, chunkBytes, options);
  options.onProgress?.({ stage: 'part-ready', partId: part.id, triangleCount: data.triangleCount });
  return { atlas, part, data };
}
