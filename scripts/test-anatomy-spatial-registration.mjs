import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
 * Coordinate compatibility audit for the 26 original adult-male spine GLBs,
 * from C1 through coccyx. Reads only the actual GLB JSON chunk and POSITION
 * accessor bounds; Draco payloads are not fabricated or rewritten.
 */
const assets = [
  { id:'c1_atlas', label:'Atlas (C1)', path:'../models/adult_male/c1_atlas.glb', node:'Atlas (C1)', vertices:1011 },
  { id:'c2', label:'Axis (C2)', path:'../models/adult_male/c2.glb', node:'Axis (C2)', vertices:1793 },
  { id:'c3', label:'C3', path:'../models/adult_male/c3.glb', node:'Cervical vertebrae (C3)', vertices:1589 },
  { id:'c4', label:'C4', path:'../models/adult_male/c4.glb', node:'Cervical vertebrae (C4)', vertices:1708 },
  { id:'c5', label:'C5', path:'../models/adult_male/c5.glb', node:'Cervical vertebrae (C5)', vertices:1603 },
  { id:'c6', label:'C6', path:'../models/adult_male/c6.glb', node:'Cervical vertebrae (C6)', vertices:1449 },
  { id:'c7', label:'C7', path:'../models/adult_male/c7.glb', node:'Cervical vertebrae (C7)', vertices:1268 },
  { id:'t1', label:'T1', path:'../models/adult_male/t1.glb', node:'Thoracic vertebrae (T1)', vertices:1104 },
  { id:'t2', label:'T2', path:'../models/adult_male/t2.glb', node:'Thoracic vertebrae (T2)', vertices:1279 },
  { id:'t3', label:'T3', path:'../models/adult_male/t3.glb', node:'Thoracic vertebrae (T3)', vertices:1301 },
  { id:'t4', label:'T4', path:'../models/adult_male/t4.glb', node:'Thoracic vertebrae (T4)', vertices:1307 },
  { id:'t5', label:'T5', path:'../models/adult_male/t5.glb', node:'Thoracic vertebrae (T5)', vertices:1308 },
  { id:'t6', label:'T6', path:'../models/adult_male/t6.glb', node:'Thoracic vertebrae (T6)', vertices:1376 },
  { id:'t7', label:'T7', path:'../models/adult_male/t7.glb', node:'Thoracic vertebrae (T7)', vertices:1362 },
  { id:'t8', label:'T8', path:'../models/adult_male/t8.glb', node:'Thoracic vertebrae (T8)', vertices:1394 },
  { id:'t9', label:'T9', path:'../models/adult_male/t9.glb', node:'Thoracic vertebrae (T9)', vertices:1475 },
  { id:'t10', label:'T10', path:'../models/adult_male/t10.glb', node:'Thoracic vertebrae (T10)', vertices:1468 },
  { id:'t11', label:'T11', path:'../models/adult_male/t11.glb', node:'Thoracic vertebrae (T11)', vertices:1492 },
  { id:'t12', label:'T12', path:'../models/adult_male/t12.glb', node:'Thoracic vertebrae (T12)', vertices:1397 },
  { id:'l1', label:'L1', path:'../models/adult_male/l1.glb', node:'Lumbar vertebrae (L1)', vertices:1381 },
  { id:'l2', label:'L2', path:'../models/adult_male/l2.glb', node:'Lumbar vertebrae (L2)', vertices:1423 },
  { id:'l3', label:'L3', path:'../models/adult_male/l3.glb', node:'Lumbar vertebrae (L3)', vertices:1624 },
  { id:'l4', label:'L4', path:'../models/adult_male/l4.glb', node:'Lumbar vertebrae (L4)', vertices:1584 },
  { id:'l5', label:'L5', path:'../models/adult_male/l5.glb', node:'Lumbar vertebrae (L5)', vertices:1279 },
  { id:'sacrum', label:'Sacrum', path:'../models/adult_male/sacrum.glb', node:'Sacrum', vertices:2899 },
  { id:'coccyx', label:'Coccyx', path:'../models/adult_male/coccyx.glb', node:'Coccyx', vertices:395 }
];

function parseGlb(path, label) {
  const bytes = readFileSync(new URL(path, import.meta.url));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF', label + ': GLB signature required');
  assert.equal(view.getUint32(4, true), 2, label + ': glTF 2.0 required');
  assert.equal(view.getUint32(8, true), bytes.byteLength, label + ': declared file length must match');
  let offset = 12;
  let json = null;
  while (offset < bytes.byteLength) {
    assert.ok(offset + 8 <= bytes.byteLength, label + ': chunk header must be in file bounds');
    const length = view.getUint32(offset, true);
    const type = view.getUint32(offset + 4, true);
    offset += 8;
    assert.ok(offset + length <= bytes.byteLength, label + ': chunk must be in file bounds');
    if (type === 0x4E4F534A) {
      assert.equal(json, null, label + ': exactly one JSON chunk expected');
      json = JSON.parse(bytes.toString('utf8', offset, offset + length).trim());
    }
    offset += length;
  }
  assert.ok(json, label + ': JSON chunk required');
  return json;
}

const audited = assets.map(asset => {
  const json = parseGlb(asset.path, asset.label);
  assert.equal(json.asset?.version, '2.0', asset.label + ': GLB asset version mismatch');
  assert.equal(json.asset?.generator, 'Osteo3D Open3Dmodel extractor',
    asset.label + ': generator must match the verified Open3Dmodel export set');
  assert.ok(json.extensionsRequired?.includes('KHR_draco_mesh_compression'),
    asset.label + ': expected Draco-compressed source mesh');

  const sourceNode = (json.nodes || []).find(node => node.extras?.bone_id === asset.id);
  assert.ok(sourceNode, asset.label + ': source bone_id metadata must match its file');
  const meshNode = (json.nodes || []).find(node => node.name === asset.node && Number.isInteger(node.mesh));
  assert.ok(meshNode, asset.label + ': expected named mesh node is missing');
  assert.ok((sourceNode.children || []).includes(json.nodes.indexOf(meshNode)),
    asset.label + ': source bone node must parent its named mesh node');

  // Shared scene coordinate convention: no per-file node transform is allowed.
  for (const [index, node] of (json.nodes || []).entries()) {
    for (const field of ['matrix', 'translation', 'rotation', 'scale']) {
      assert.equal(node[field], undefined,
        asset.label + ': node ' + index + ' has a local ' + field + ' transform; registration needs review');
    }
  }
  assert.equal(meshNode.mesh, 0, asset.label + ': unexpected mesh index');
  const mesh = json.meshes?.[meshNode.mesh];
  assert.ok(mesh, asset.label + ': mesh definition is missing');
  assert.equal(mesh.primitives?.length, 1, asset.label + ': expected one mesh primitive');
  const accessorIndex = mesh.primitives[0].attributes?.POSITION;
  const position = json.accessors?.[accessorIndex];
  assert.ok(position && position.type === 'VEC3' && position.componentType === 5126,
    asset.label + ': POSITION must be float VEC3');
  assert.equal(position.count, asset.vertices, asset.label + ': POSITION vertex count changed');
  assert.ok(Array.isArray(position.min) && position.min.length === 3, asset.label + ': POSITION minimum missing');
  assert.ok(Array.isArray(position.max) && position.max.length === 3, asset.label + ': POSITION maximum missing');

  const size = position.max.map((value, axis) => value - position.min[axis]);
  assert.ok(size.every(value => Number.isFinite(value) && value > 0),
    asset.label + ': non-degenerate position bounds required');
  const center = position.min.map((value, axis) => (value + position.max[axis]) / 2);
  assert.ok(Math.abs(center[0]) <= 0.0001,
    asset.label + ': lateral center deviates from the common sagittal mid-plane');
  return { ...asset, generator:json.asset.generator, center, min:position.min, max:position.max, size };
});

assert.equal(audited.length, 26, 'The assembled spine source inventory must contain all 26 original bones');
assert.equal(new Set(audited.map(asset => asset.generator)).size, 1,
  'All vertebra assets must come from the same GLB export pipeline');
for (let index = 1; index < audited.length; index += 1) {
  assert.ok(audited[index - 1].center[1] > audited[index].center[1],
    audited[index].label + ': inferior/superior order does not follow the source Y coordinate');
}

const totalVertices = audited.reduce((sum, item) => sum + item.vertices, 0);
assert.equal(totalVertices, 37269, 'All 26 original spine meshes must contain the audited vertex total');
console.log('HalDo full-spine source-space registration audit: PASS');
console.log('26 original GLB assets · common generator · identity node transforms · matching bone_id metadata.');
console.log('All 26 POSITION bounds are non-degenerate, centered on the same lateral plane, and ordered C1 → Coccyx along Y.');
for (const item of audited) {
  console.log(item.label + ': center=(' + item.center.map(v => v.toFixed(6)).join(', ') +
    ') size=(' + item.size.map(v => v.toFixed(6)).join(', ') + ')');
}
console.log('Combined source-space inventory: ' + totalVertices.toLocaleString('de-DE') + ' vertices across 26 separate meshes.');
console.log('LIMIT: coordinate compatibility is not proof of anatomical joint fit, contact, clinical validity or intervertebral-disc coverage.');
