import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
 * Coordinate compatibility audit for the original adult-male C1–T3 GLBs.
 * This reads metadata from the actual GLB JSON chunks. It does not decode or
 * alter the Draco mesh payloads and does not claim clinical joint validation.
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
  { id:'t3', label:'T3', path:'../models/adult_male/t3.glb', node:'Thoracic vertebrae (T3)', vertices:1301 }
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

  // The source export places geometry in a shared scene coordinate space.
  // Any per-file transform would invalidate a direct source-space assembly.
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

const generatorSet = new Set(audited.map(asset => asset.generator));
assert.equal(generatorSet.size, 1, 'All vertebra assets must come from the same GLB export pipeline');
for (let index = 1; index < audited.length; index += 1) {
  assert.ok(audited[index - 1].center[1] > audited[index].center[1],
    audited[index].label + ': inferior/superior order does not follow the source Y coordinate');
}

const totalVertices = audited.reduce((sum, item) => sum + item.vertices, 0);
console.log('HalDo source-space registration audit: PASS');
console.log('10 original GLB assets · common generator · identity node transforms · matching bone_id metadata.');
console.log('All 10 POSITION bounds are non-degenerate, centered on the same lateral plane, and ordered C1 → T3 along Y.');
for (const item of audited) {
  console.log(item.label + ': center=(' + item.center.map(v => v.toFixed(6)).join(', ') +
    ') size=(' + item.size.map(v => v.toFixed(6)).join(', ') + ')');
}
console.log('Combined source-space inventory: ' + totalVertices.toLocaleString('de-DE') + ' vertices across 10 separate meshes.');
console.log('LIMIT: coordinate compatibility is not proof of anatomical joint fit, contact, clinical validity or a complete spine.');
