import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const path = new URL('../models/adult_male/adult_female/skull.glb', import.meta.url);
const bytes = readFileSync(path);
const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const magic = bytes.toString('ascii', 0, 4);

assert.equal(magic, 'glTF', 'Skull asset must use the GLB binary glTF container');
assert.ok(bytes.length >= 20, 'GLB must contain a header and at least one chunk header');
assert.equal(view.getUint32(4, true), 2, 'Skull asset must use glTF 2.0');
assert.equal(view.getUint32(8, true), bytes.length, 'GLB declared length must match the actual file length');

let offset = 12;
let json = null;
let binaryChunkLength = 0;
while (offset < bytes.length) {
  assert.ok(offset + 8 <= bytes.length, 'GLB chunk header must fit inside the file');
  const chunkLength = view.getUint32(offset, true);
  const chunkType = view.getUint32(offset + 4, true);
  offset += 8;
  assert.ok(offset + chunkLength <= bytes.length, 'GLB chunk must not exceed the file boundary');
  if (chunkType === 0x4E4F534A) {
    assert.equal(json, null, 'GLB must contain only one JSON chunk');
    json = JSON.parse(bytes.toString('utf8', offset, offset + chunkLength).trim());
  } else if (chunkType === 0x004E4942) {
    binaryChunkLength += chunkLength;
  }
  offset += chunkLength;
}
assert.ok(json, 'GLB must contain a JSON metadata chunk');
assert.equal(json.asset?.version, '2.0', 'GLB metadata must declare glTF 2.0');
assert.ok(Array.isArray(json.meshes) && json.meshes.length > 0, 'Skull GLB must declare at least one mesh');
assert.ok(Array.isArray(json.accessors) && json.accessors.length > 0, 'Skull GLB must declare geometry accessors');
assert.ok(Array.isArray(json.buffers) && json.buffers.length > 0, 'Skull GLB must declare a binary buffer');
assert.ok(binaryChunkLength >= json.buffers[0].byteLength, 'Embedded binary chunk must contain the declared buffer bytes');

let primitiveCount = 0;
let vertexCount = 0;
let triangleCount = 0;
for (const mesh of json.meshes) {
  for (const primitive of mesh.primitives || []) {
    const positionAccessorIndex = primitive.attributes?.POSITION;
    assert.ok(Number.isInteger(positionAccessorIndex), 'Every skull primitive must reference a POSITION accessor');
    const position = json.accessors[positionAccessorIndex];
    assert.ok(position && position.type === 'VEC3' && position.count > 0, 'POSITION accessor must contain non-empty VEC3 vertices');
    const indexAccessor = Number.isInteger(primitive.indices) ? json.accessors[primitive.indices] : null;
    const elementCount = indexAccessor ? indexAccessor.count : position.count;
    const mode = primitive.mode ?? 4;
    let triangles = 0;
    if (mode === 4) triangles = Math.floor(elementCount / 3);
    else if (mode === 5 || mode === 6) triangles = Math.max(0, elementCount - 2);
    if (triangles === 0) continue;
    primitiveCount += 1;
    vertexCount += position.count;
    triangleCount += triangles;
  }
}
assert.ok(primitiveCount > 0, 'Skull GLB must contain at least one triangle primitive');
assert.ok(vertexCount > 0, 'Skull GLB triangle primitives must contain vertices');
assert.ok(triangleCount > 0, 'Skull GLB must contain real triangle counts');

console.log('HalDo skull GLB container: PASS');
console.log('GLB 2.0 container, bounded chunks, embedded buffer and non-empty triangle primitives verified.');
console.log('Meshes:', json.meshes.length, 'triangle primitives:', primitiveCount, 'vertices:', vertexCount, 'triangles:', triangleCount);
