import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const assets = [
  {
    path: '../models/adult_male/adult_female/skull.glb',
    label: 'Schädel',
    meshNode: 'skull',
    vertices: 97880,
    triangles: 188871
  },
  {
    path: '../models/adult_male/c1_atlas.glb',
    label: 'Atlas (C1)',
    meshNode: 'Atlas (C1)',
    vertices: 1011,
    triangles: 1434,
    boneId: 'c1_atlas'
  },
  {
    path: '../models/adult_male/c2.glb',
    label: 'Axis (C2)',
    meshNode: 'Axis (C2)',
    vertices: 1793,
    triangles: 2754,
    boneId: 'c2'
  },
  {
    path: '../models/adult_male/c3.glb',
    label: 'Cervical vertebrae (C3)',
    meshNode: 'Cervical vertebrae (C3)',
    vertices: 1589,
    triangles: 2382,
    boneId: 'c3'
  },
  {
    path: '../models/adult_male/c4.glb',
    label: 'Cervical vertebrae (C4)',
    meshNode: 'Cervical vertebrae (C4)',
    vertices: 1708,
    triangles: 2474,
    boneId: 'c4'
  },
  {
    path: '../models/adult_male/c5.glb',
    label: 'Cervical vertebrae (C5)',
    meshNode: 'Cervical vertebrae (C5)',
    vertices: 1603,
    triangles: 2402,
    boneId: 'c5'
  },
  {
    path: '../models/adult_male/c6.glb',
    label: 'Cervical vertebrae (C6)',
    meshNode: 'Cervical vertebrae (C6)',
    vertices: 1449,
    triangles: 2196,
    boneId: 'c6'
  },
  {
    path: '../models/adult_male/c7.glb',
    label: 'Cervical vertebrae (C7)',
    meshNode: 'Cervical vertebrae (C7)',
    vertices: 1268,
    triangles: 1904,
    boneId: 'c7'
  },
  {
    path: '../models/adult_male/t1.glb',
    label: 'Thoracic vertebrae (T1)',
    meshNode: 'Thoracic vertebrae (T1)',
    vertices: 1104,
    triangles: 1670,
    boneId: 't1'
  },
  {
    path: '../models/adult_male/t2.glb',
    label: 'Thoracic vertebrae (T2)',
    meshNode: 'Thoracic vertebrae (T2)',
    vertices: 1279,
    triangles: 1946,
    boneId: 't2'
  },
  {
    path: '../models/adult_male/t3.glb',
    label: 'Thoracic vertebrae (T3)',
    meshNode: 'Thoracic vertebrae (T3)',
    vertices: 1301,
    triangles: 1964,
    boneId: 't3'
  }
];

function inspectAsset(asset) {
  const bytes = readFileSync(new URL(asset.path, import.meta.url));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF', asset.label + ': GLB binary glTF container required');
  assert.ok(bytes.length >= 20, asset.label + ': GLB header/chunk header required');
  assert.equal(view.getUint32(4, true), 2, asset.label + ': glTF 2.0 required');
  assert.equal(view.getUint32(8, true), bytes.length, asset.label + ': declared length must match file');

  let offset = 12;
  let json = null;
  let binaryChunkLength = 0;
  while (offset < bytes.length) {
    assert.ok(offset + 8 <= bytes.length, asset.label + ': chunk header must fit inside the file');
    const chunkLength = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    offset += 8;
    assert.ok(offset + chunkLength <= bytes.length, asset.label + ': chunk must remain inside the file');
    if (chunkType === 0x4E4F534A) {
      assert.equal(json, null, asset.label + ': only one JSON chunk is expected');
      json = JSON.parse(bytes.toString('utf8', offset, offset + chunkLength).trim());
    } else if (chunkType === 0x004E4942) {
      binaryChunkLength += chunkLength;
    }
    offset += chunkLength;
  }

  assert.ok(json, asset.label + ': JSON metadata chunk required');
  assert.equal(json.asset?.version, '2.0', asset.label + ': asset metadata must declare glTF 2.0');
  assert.ok(Array.isArray(json.meshes) && json.meshes.length > 0, asset.label + ': at least one mesh required');
  assert.ok(Array.isArray(json.accessors) && json.accessors.length > 0, asset.label + ': accessors required');
  assert.ok(Array.isArray(json.buffers) && json.buffers.length > 0, asset.label + ': embedded buffer required');
  assert.ok(binaryChunkLength >= json.buffers[0].byteLength, asset.label + ': binary chunk must contain the declared buffer');

  const meshNode = json.nodes.find(node => node.name === asset.meshNode && Number.isInteger(node.mesh));
  assert.ok(meshNode, asset.label + ': expected mesh node "' + asset.meshNode + '" must exist');

  let primitiveCount = 0;
  let vertexCount = 0;
  let triangleCount = 0;
  for (const mesh of json.meshes) {
    for (const primitive of mesh.primitives || []) {
      const positionIndex = primitive.attributes?.POSITION;
      assert.ok(Number.isInteger(positionIndex), asset.label + ': primitive must reference POSITION');
      const position = json.accessors[positionIndex];
      assert.ok(position && position.type === 'VEC3' && position.count > 0, asset.label + ': POSITION must contain VEC3 vertices');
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

  assert.ok(primitiveCount > 0, asset.label + ': at least one triangle primitive required');
  assert.equal(vertexCount, asset.vertices, asset.label + ': POSITION vertex count changed');
  assert.equal(triangleCount, asset.triangles, asset.label + ': triangle count changed');
  if (asset.boneId) {
    assert.ok(json.nodes.some(node => node.extras?.bone_id === asset.boneId),
      asset.label + ': source metadata bone_id must identify the Atlas asset');
  }

  console.log(asset.label + ': GLB 2.0 PASS · ' + primitiveCount + ' triangle primitive(s) · ' +
    vertexCount.toLocaleString('de-DE') + ' vertices · ' + triangleCount.toLocaleString('de-DE') + ' triangles');
}

for (const asset of assets) inspectAsset(asset);
console.log('HalDo anatomy asset integrity: 11/11 real GLB assets verified.');
