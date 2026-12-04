/**
 * HalDo Human Atlas packed-binary adapter.
 * The adapter is deliberately separate from the GLTF/GLB loader: this source
 * format is a manifest plus packed typed-array chunks, not a GLB container.
 */
export function validateAtlasManifest(atlas) {
  const errors = [];
  if (!atlas || typeof atlas !== 'object' || Array.isArray(atlas)) {
    return { valid: false, errors: ['Manifest must be an object.'] };
  }
  if (!Array.isArray(atlas.parts) || !atlas.parts.length) errors.push('Manifest parts must be a non-empty array.');
  if (!Array.isArray(atlas.chunks) || !atlas.chunks.length) errors.push('Manifest chunks must be a non-empty array.');
  if (!Array.isArray(atlas.concepts)) errors.push('Manifest concepts must be an array.');
  if (!Array.isArray(atlas.parts) || !Array.isArray(atlas.chunks)) return { valid: false, errors };

  const ids = new Set();
  for (const [index, part] of atlas.parts.entries()) {
    const prefix = `parts[${index}]`;
    if (!part || typeof part !== 'object') { errors.push(`${prefix} must be an object.`); continue; }
    if (typeof part.id !== 'string' || !part.id.trim()) errors.push(`${prefix}.id is required.`);
    else if (ids.has(part.id)) errors.push(`Duplicate part id: ${part.id}`);
    else ids.add(part.id);
    for (const key of ['name', 'conceptId', 'system']) {
      if (typeof part[key] !== 'string' || !part[key].trim()) errors.push(`${prefix}.${key} is required.`);
    }
    for (const key of ['chunk', 'positions', 'normals', 'indices', 'vertexCount', 'indexCount']) {
      if (!Number.isSafeInteger(part[key]) || part[key] < 0) errors.push(`${prefix}.${key} must be a non-negative safe integer.`);
    }
    if (Number.isSafeInteger(part.chunk) && part.chunk >= atlas.chunks.length) errors.push(`${prefix}.chunk references a missing chunk.`);
    if (part.vertexCount === 0 || part.indexCount === 0 || part.indexCount % 3 !== 0) errors.push(`${prefix} has invalid vertex/index counts.`);
    if (!Array.isArray(part.bounds) || part.bounds.length !== 2 ||
        !part.bounds.every(v => Array.isArray(v) && v.length === 3 && v.every(Number.isFinite))) {
      errors.push(`${prefix}.bounds must contain finite min/max triples.`);
    }
  }
  atlas.chunks.forEach((chunk, index) => {
    if (!chunk || typeof chunk !== 'object' || !Number.isSafeInteger(chunk.bytes) || chunk.bytes <= 0) {
      errors.push(`chunks[${index}] must declare a positive byte length.`);
    }
  });
  const conceptIds = new Set((atlas.concepts || []).map(c => c && c.id).filter(v => typeof v === 'string'));
  for (const part of atlas.parts) {
    if (part && typeof part.conceptId === 'string' && conceptIds.size && !conceptIds.has(part.conceptId)) {
      errors.push(`Part ${part.id} references missing concept ${part.conceptId}.`);
    }
  }
  return { valid: errors.length === 0, errors };
}

function assertRange(name, offset, length, byteLength, alignment) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset % alignment !== 0) {
    throw new Error(`${name} offset is invalid or misaligned.`);
  }
  if (!Number.isSafeInteger(length) || length < 0 || offset + length > byteLength) {
    throw new Error(`${name} range exceeds its binary chunk.`);
  }
}

export function decodeAtlasChunk(atlas, chunkIndex, sourceBuffer) {
  const manifest = validateAtlasManifest(atlas);
  if (!manifest.valid) throw new Error(`Invalid Human Atlas manifest: ${manifest.errors.join('; ')}`);
  if (!Number.isSafeInteger(chunkIndex) || chunkIndex < 0 || chunkIndex >= atlas.chunks.length) {
    throw new Error('Human Atlas chunk index is out of range.');
  }
  const buffer = sourceBuffer instanceof ArrayBuffer
    ? sourceBuffer
    : ArrayBuffer.isView(sourceBuffer)
      ? sourceBuffer.buffer.slice(sourceBuffer.byteOffset, sourceBuffer.byteOffset + sourceBuffer.byteLength)
      : null;
  if (!buffer) throw new Error('Human Atlas chunk must be an ArrayBuffer or typed-array view.');
  const expectedBytes = atlas.chunks[chunkIndex].bytes;
  if (buffer.byteLength !== expectedBytes) throw new Error(`Human Atlas chunk length mismatch: expected ${expectedBytes}, received ${buffer.byteLength}.`);

  const decoded = [];
  for (const part of atlas.parts) {
    if (part.chunk !== chunkIndex) continue;
    const positionLength = part.vertexCount * 3 * Float32Array.BYTES_PER_ELEMENT;
    const normalLength = part.vertexCount * 3 * Int16Array.BYTES_PER_ELEMENT;
    const indexLength = part.indexCount * Uint32Array.BYTES_PER_ELEMENT;
    assertRange(`Part ${part.id} positions`, part.positions, positionLength, buffer.byteLength, 4);
    assertRange(`Part ${part.id} normals`, part.normals, normalLength, buffer.byteLength, 2);
    assertRange(`Part ${part.id} indices`, part.indices, indexLength, buffer.byteLength, 4);
    const positions = new Float32Array(buffer, part.positions, part.vertexCount * 3);
    const normals = new Int16Array(buffer, part.normals, part.vertexCount * 3);
    const indices = new Uint32Array(buffer, part.indices, part.indexCount);
    for (let i = 0; i < positions.length; i++) {
      if (!Number.isFinite(positions[i])) throw new Error(`Part ${part.id} contains a non-finite position.`);
    }
    for (let i = 0; i < indices.length; i++) {
      if (indices[i] >= part.vertexCount) throw new Error(`Part ${part.id} index ${indices[i]} exceeds vertex count ${part.vertexCount}.`);
    }
    decoded.push({ part, positions, normals, indices });
  }
  return decoded;
}

export function createAtlasPartGeometry(THREE, decodedPart) {
  if (!THREE?.BufferGeometry || !THREE?.BufferAttribute) throw new Error('A compatible Three.js namespace is required.');
  const { part, positions, normals, indices } = decodedPart || {};
  if (!part || !(positions instanceof Float32Array) || !(normals instanceof Int16Array) || !(indices instanceof Uint32Array)) {
    throw new Error('Decoded Human Atlas part data is incomplete.');
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  // Signed-int16 normals are normalized in the GPU attribute conversion.
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3, true));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));
  if (THREE.Box3 && THREE.Vector3 && part.bounds) {
    geometry.boundingBox = new THREE.Box3(
      new THREE.Vector3(...part.bounds[0]),
      new THREE.Vector3(...part.bounds[1])
    );
    geometry.computeBoundingSphere?.();
  }
  geometry.userData = {
    ...(geometry.userData || {}),
    haldoAtlas: { partId: part.id, conceptId: part.conceptId, system: part.system, sourceName: part.name }
  };
  return geometry;
}
