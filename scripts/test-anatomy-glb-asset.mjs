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
  },
  {
    path: '../models/adult_male/t4.glb',
    label: 'Thoracic vertebrae (T4)',
    meshNode: 'Thoracic vertebrae (T4)',
    vertices: 1307,
    triangles: 1942,
    boneId: 't4'
  },
  {
    path: '../models/adult_male/t5.glb',
    label: 'Thoracic vertebrae (T5)',
    meshNode: 'Thoracic vertebrae (T5)',
    vertices: 1308,
    triangles: 2014,
    boneId: 't5'
  },
  {
    path: '../models/adult_male/t6.glb',
    label: 'Thoracic vertebrae (T6)',
    meshNode: 'Thoracic vertebrae (T6)',
    vertices: 1376,
    triangles: 2112,
    boneId: 't6'
  },
  {
    path: '../models/adult_male/t7.glb',
    label: 'Thoracic vertebrae (T7)',
    meshNode: 'Thoracic vertebrae (T7)',
    vertices: 1362,
    triangles: 2134,
    boneId: 't7'
  },
  {
    path: '../models/adult_male/t8.glb',
    label: 'Thoracic vertebrae (T8)',
    meshNode: 'Thoracic vertebrae (T8)',
    vertices: 1394,
    triangles: 2064,
    boneId: 't8'
  },
  {
    path: '../models/adult_male/t9.glb',
    label: 'Thoracic vertebrae (T9)',
    meshNode: 'Thoracic vertebrae (T9)',
    vertices: 1475,
    triangles: 2314,
    boneId: 't9'
  },
  {
    path: '../models/adult_male/t10.glb',
    label: 'Thoracic vertebrae (T10)',
    meshNode: 'Thoracic vertebrae (T10)',
    vertices: 1468,
    triangles: 2232,
    boneId: 't10'
  },
  {
    path: '../models/adult_male/t11.glb',
    label: 'Thoracic vertebrae (T11)',
    meshNode: 'Thoracic vertebrae (T11)',
    vertices: 1492,
    triangles: 2194,
    boneId: 't11'
  },
  {
    path: '../models/adult_male/t12.glb',
    label: 'Thoracic vertebrae (T12)',
    meshNode: 'Thoracic vertebrae (T12)',
    vertices: 1397,
    triangles: 2126,
    boneId: 't12'
  },
  {
    path: '../models/adult_male/l1.glb',
    label: 'Lumbar vertebrae (L1)',
    meshNode: 'Lumbar vertebrae (L1)',
    vertices: 1381,
    triangles: 2116,
    boneId: 'l1'
  },
  {
    path: '../models/adult_male/l2.glb',
    label: 'Lumbar vertebrae (L2)',
    meshNode: 'Lumbar vertebrae (L2)',
    vertices: 1423,
    triangles: 2130,
    boneId: 'l2'
  },
  {
    path: '../models/adult_male/l3.glb',
    label: 'Lumbar vertebrae (L3)',
    meshNode: 'Lumbar vertebrae (L3)',
    vertices: 1624,
    triangles: 2466,
    boneId: 'l3'
  },
  {
    path: '../models/adult_male/l4.glb',
    label: 'Lumbar vertebrae (L4)',
    meshNode: 'Lumbar vertebrae (L4)',
    vertices: 1584,
    triangles: 2464,
    boneId: 'l4'
  },
  {
    path: '../models/adult_male/l5.glb',
    label: 'Lumbar vertebrae (L5)',
    meshNode: 'Lumbar vertebrae (L5)',
    vertices: 1279,
    triangles: 1988,
    boneId: 'l5'
  },
  {
    path: '../models/adult_male/sacrum.glb',
    label: 'Sacrum',
    meshNode: 'Sacrum',
    vertices: 2899,
    triangles: 4346,
    boneId: 'sacrum'
  },
  {
    path: '../models/adult_male/coccyx.glb',
    label: 'Coccyx',
    meshNode: 'Coccyx',
    vertices: 395,
    triangles: 628,
    boneId: 'coccyx'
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
console.log('HalDo anatomy asset integrity: 27/27 real GLB assets verified (skull + 26 spine bones).');
