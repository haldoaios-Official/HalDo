/**
 * HalDo Human Atlas binary adapter.
 *
 * Pure data decoder: no Three.js, DOM, fetch, or renderer dependencies.
 * Source contract pinned to slorksmo/Human-Atlas@5bb5713aab18d7fe9380c3339eb09f173491ea06.
 */
const SYSTEM_IDS = new Set([
  'skeletal', 'muscular', 'arterial', 'venous', 'nervous', 'digestive',
  'respiratory', 'urinary', 'reproductive', 'lymphatic', 'endocrine',
  'integumentary', 'connective', 'sensory', 'cardiac', 'pregnancy',
  'brain', 'borrowed', 'donor-muscle'
]);

function isFiniteVector3(value) {
  return Array.isArray(value) && value.length === 3 && value.every(Number.isFinite);
}

function asByteView(input) {
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  throw new TypeError('Chunk data must be an ArrayBuffer or an ArrayBuffer view.');
}

export function validateHumanAtlasManifest(manifest) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object') {
    return { valid: false, errors: ['Manifest must be an object.'] };
  }
  if (typeof manifest.version !== 'string' || !manifest.version.trim()) errors.push('Missing manifest version.');
  if (!Array.isArray(manifest.parts) || manifest.parts.length === 0) errors.push('Manifest parts must be a non-empty array.');
  if (!Array.isArray(manifest.chunks) || manifest.chunks.length === 0) errors.push('Manifest chunks must be a non-empty array.');
  if (!Array.isArray(manifest.concepts)) errors.push('Manifest concepts must be an array.');

  const chunks = Array.isArray(manifest.chunks) ? manifest.chunks : [];
  chunks.forEach((chunk, index) => {
    if (!chunk || typeof chunk.url !== 'string' || !chunk.url.trim()) errors.push(`Chunk ${index}: missing URL.`);
    if (!Number.isSafeInteger(chunk?.bytes) || chunk.bytes <= 0) errors.push(`Chunk ${index}: invalid byte length.`);
  });

  const concepts = new Set();
  for (const concept of Array.isArray(manifest.concepts) ? manifest.concepts : []) {
    if (!concept || typeof concept.id !== 'string' || !concept.id.trim()) {
      errors.push('Concept has a missing or invalid ID.');
      continue;
    }
    if (concepts.has(concept.id)) errors.push(`Duplicate concept ID: ${concept.id}.`);
    concepts.add(concept.id);
    if (!Array.isArray(concept.elements)) errors.push(`Concept ${concept.id}: elements must be an array.`);
  }

  const partIds = new Set();
  for (const part of Array.isArray(manifest.parts) ? manifest.parts : []) {
    if (!part || typeof part.id !== 'string' || !part.id.trim()) {
      errors.push('Part has a missing or invalid ID.');
      continue;
    }
    if (partIds.has(part.id)) errors.push(`Duplicate part ID: ${part.id}.`);
    partIds.add(part.id);
    if (typeof part.name !== 'string' || !part.name.trim()) errors.push(`Part ${part.id}: missing name.`);
    if (typeof part.conceptId !== 'string' || !concepts.has(part.conceptId)) errors.push(`Part ${part.id}: unknown concept ID.`);
    if (typeof part.system !== 'string' || !SYSTEM_IDS.has(part.system)) errors.push(`Part ${part.id}: unknown anatomical system.`);
    if (!Number.isInteger(part.chunk) || part.chunk < 0 || part.chunk >= chunks.length) errors.push(`Part ${part.id}: invalid chunk index.`);
    for (const field of ['positions', 'normals', 'indices', 'vertexCount', 'indexCount']) {
      if (!Number.isSafeInteger(part[field]) || part[field] < 0) errors.push(`Part ${part.id}: invalid ${field}.`);
    }
    if (Number.isInteger(part.vertexCount) && part.vertexCount < 1) errors.push(`Part ${part.id}: vertexCount must be positive.`);
    if (Number.isInteger(part.indexCount) && (part.indexCount < 3 || part.indexCount % 3 !== 0)) errors.push(`Part ${part.id}: indexCount must describe triangles.`);
    if (Number.isInteger(part.positions) && part.positions % 4 !== 0) errors.push(`Part ${part.id}: position offset is not Float32-aligned.`);
    if (Number.isInteger(part.normals) && part.normals % 2 !== 0) errors.push(`Part ${part.id}: normal offset is not Int16-aligned.`);
    if (Number.isInteger(part.indices) && part.indices % 4 !== 0) errors.push(`Part ${part.id}: index offset is not Uint32-aligned.`);
    if (!Array.isArray(part.bounds) || part.bounds.length !== 2 ||
        !isFiniteVector3(part.bounds[0]) || !isFiniteVector3(part.bounds[1])) {
      errors.push(`Part ${part.id}: invalid bounds.`);
    } else if (part.bounds[0].some((v, i) => v > part.bounds[1][i])) {
      errors.push(`Part ${part.id}: bounds minimum exceeds maximum.`);
    }
    if (chunks[part.chunk] && Number.isSafeInteger(part.vertexCount) && Number.isSafeInteger(part.indexCount)) {
      const chunkBytes = chunks[part.chunk].bytes;
      const ranges = [
        ['positions', part.positions, part.vertexCount * 3 * 4],
        ['normals', part.normals, part.vertexCount * 3 * 2],
        ['indices', part.indices, part.indexCount * 4]
      ];
      for (const [label, offset, length] of ranges) {
        if (Number.isSafeInteger(offset) && offset + length > chunkBytes) {
          errors.push(`Part ${part.id}: ${label} range exceeds chunk ${part.chunk}.`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    stats: {
      parts: Array.isArray(manifest.parts) ? manifest.parts.length : 0,
      concepts: Array.isArray(manifest.concepts) ? manifest.concepts.length : 0,
      chunks: chunks.length,
      triangles: Number.isSafeInteger(manifest.triangles) ? manifest.triangles : null
    }
  };
}

export function getHumanAtlasPart(manifest, partId) {
  const validation = validateHumanAtlasManifest(manifest);
  if (!validation.valid) throw new Error(`Invalid Human Atlas manifest: ${validation.errors.join('; ')}`);
  const part = manifest.parts.find(item => item.id === partId);
  if (!part) throw new Error(`Unknown Human Atlas part: ${partId}`);
  return part;
}

/**
 * Decode exactly one mesh from its original chunk without copying its buffers.
 * Normals intentionally remain normalized Int16 attributes, matching the source viewer.
 */
export function decodeHumanAtlasPart(manifest, partId, chunkInput) {
  const part = getHumanAtlasPart(manifest, partId);
  const chunk = manifest.chunks[part.chunk];
  const bytes = asByteView(chunkInput);
  if (bytes.byteLength !== chunk.bytes) {
    throw new Error(`Chunk ${part.chunk} has ${bytes.byteLength} bytes; expected ${chunk.bytes}.`);
  }

  const buffer = bytes.buffer;
  const base = bytes.byteOffset;
  if ((base + part.positions) % 4 !== 0 || (base + part.indices) % 4 !== 0 || (base + part.normals) % 2 !== 0) {
    throw new Error('Chunk view is not aligned for the Human Atlas typed buffers.');
  }
  const positionsLength = part.vertexCount * 3;
  const normalsLength = part.vertexCount * 3;
  const indicesLength = part.indexCount;

  const positions = new Float32Array(buffer, base + part.positions, positionsLength);
  const normals = new Int16Array(buffer, base + part.normals, normalsLength);
  const indices = new Uint32Array(buffer, base + part.indices, indicesLength);

  for (let i = 0; i < positions.length; i++) {
    if (!Number.isFinite(positions[i])) throw new Error(`Part ${part.id}: non-finite position at component ${i}.`);
  }
  for (let i = 0; i < indices.length; i++) {
    if (indices[i] >= part.vertexCount) throw new Error(`Part ${part.id}: index ${indices[i]} exceeds vertex count.`);
  }

  return {
    id: part.id,
    name: part.name,
    conceptId: part.conceptId,
    system: part.system,
    vertexCount: part.vertexCount,
    indexCount: part.indexCount,
    bounds: part.bounds,
    positions,
    normals,
    indices
  };
}
