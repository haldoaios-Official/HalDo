import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';

const ROOT = process.cwd();
const MODEL_ROOT = path.join(ROOT, 'models');
const decoder = await draco3d.createDecoderModule();
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'draco3d.decoder': decoder });

function hash(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}
function rounded(value) {
  return Math.round(Number(value) * 1e6) / 1e6;
}
function vectorBounds(array) {
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i + 2 < array.length; i += 3) {
    for (let axis = 0; axis < 3; axis += 1) {
      const value = Number(array[i + axis]);
      if (!Number.isFinite(value)) continue;
      min[axis] = Math.min(min[axis], value);
      max[axis] = Math.max(max[axis], value);
    }
  }
  return { min: min.map(rounded), max: max.map(rounded) };
}
function auditNormals(position, normal, indices, mode) {
  if (mode !== 4) return { mode, checked: false, reason: 'Only TRIANGLES mode is audited.' };
  if (!normal) return { mode, checked: false, reason: 'NORMAL attribute missing.' };
  const vertexCount = Math.floor(position.length / 3);
  const normalCount = Math.floor(normal.length / 3);
  const indexAt = (i) => indices ? Number(indices[i]) : i;
  const elementCount = indices ? indices.length : vertexCount;
  const triangleCount = Math.floor(elementCount / 3);
  let finiteNormals = 0, nonUnitNormals = 0;
  for (let i = 0; i + 2 < normal.length; i += 3) {
    const x = Number(normal[i]), y = Number(normal[i + 1]), z = Number(normal[i + 2]);
    if (![x, y, z].every(Number.isFinite)) continue;
    finiteNormals += 1;
    const length = Math.hypot(x, y, z);
    if (Math.abs(length - 1) > 0.02) nonUnitNormals += 1;
  }
  let positive = 0, negative = 0, nearZero = 0, degenerate = 0, invalidIndex = 0;
  for (let t = 0; t < triangleCount; t += 1) {
    const ia = indexAt(t * 3), ib = indexAt(t * 3 + 1), ic = indexAt(t * 3 + 2);
    if (![ia, ib, ic].every(i => Number.isInteger(i) && i >= 0 && i < vertexCount && i < normalCount)) {
      invalidIndex += 1; continue;
    }
    const ax = position[ia*3], ay = position[ia*3+1], az = position[ia*3+2];
    const bx = position[ib*3], by = position[ib*3+1], bz = position[ib*3+2];
    const cx = position[ic*3], cy = position[ic*3+1], cz = position[ic*3+2];
    const ux = bx-ax, uy = by-ay, uz = bz-az;
    const vx = cx-ax, vy = cy-ay, vz = cz-az;
    const gx = uy*vz-uz*vy, gy = uz*vx-ux*vz, gz = ux*vy-uy*vx;
    const gl = Math.hypot(gx, gy, gz);
    if (!Number.isFinite(gl) || gl <= 1e-12) { degenerate += 1; continue; }
    const nx = Number(normal[ia*3])+Number(normal[ib*3])+Number(normal[ic*3]);
    const ny = Number(normal[ia*3+1])+Number(normal[ib*3+1])+Number(normal[ic*3+1]);
    const nz = Number(normal[ia*3+2])+Number(normal[ib*3+2])+Number(normal[ic*3+2]);
    const nl = Math.hypot(nx, ny, nz);
    if (!Number.isFinite(nl) || nl <= 1e-12) { nearZero += 1; continue; }
    const dot = (gx*nx + gy*ny + gz*nz) / (gl*nl);
    if (dot > 0.05) positive += 1;
    else if (dot < -0.05) negative += 1;
    else nearZero += 1;
  }
  return {
    mode, checked: true, vertexCount, normalCount, finiteNormals, nonUnitNormals,
    triangles: triangleCount, windingNormalAgreement: positive,
    windingNormalDisagreement: negative, ambiguousNormalAgreement: nearZero,
    degenerateTriangles: degenerate, invalidIndexTriangles: invalidIndex
  };
}
function matrixDeterminant3(matrix) {
  if (!Array.isArray(matrix) || matrix.length !== 16) return null;
  const [a,b,c,,d,e,f,,g,h,i] = matrix;
  return rounded(a*(e*i-f*h)-d*(b*i-c*h)+g*(b*f-c*e));
}
function nodeTransform(node) {
  return {
    name: node.getName() || null,
    translation: node.getTranslation().map(rounded),
    rotation: node.getRotation().map(rounded),
    scale: node.getScale().map(rounded),
    matrix: node.getMatrix().map(rounded),
    matrixDeterminant3: matrixDeterminant3(node.getMatrix()),
    mirroredLocalTransform: matrixDeterminant3(node.getMatrix()) !== null && matrixDeterminant3(node.getMatrix()) < 0
  };
}
function parseGlbJson(bytes, assetId) {
  assertGlb(bytes, assetId);
  let offset = 12;
  let json = null;
  let chunkIndex = 0;
  while (offset + 8 <= bytes.length) {
    const length = bytes.readUInt32LE(offset);
    const type = bytes.readUInt32LE(offset + 4);
    const start = offset + 8;
    const end = start + length;
    if (end > bytes.length) throw new Error(assetId + ' GLB chunk exceeds the declared file length.');
    if (chunkIndex === 0 && type !== 0x4e4f534a) throw new Error(assetId + ' first GLB chunk must be JSON.');
    if (type === 0x4e4f534a) {
      if (json !== null) throw new Error(assetId + ' contains duplicate JSON chunks.');
      json = bytes.subarray(start, end);
    }
    offset = end;
    chunkIndex += 1;
  }
  if (offset !== bytes.length || !json) throw new Error(assetId + ' GLB chunks must exactly consume the file and include JSON.');
  const gltf = JSON.parse(json.toString('utf8').replace(/\u0000+$/,'').trim());
  if (gltf.asset?.version !== '2.0') throw new Error(assetId + ' must declare glTF asset.version 2.0.');
  return gltf;
}
function assertGlb(bytes, assetId) {
  if (bytes.length < 20) throw new Error(assetId + ' GLB is shorter than its minimum header and JSON chunk.');
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(assetId + ' GLB magic mismatch.');
  if (bytes.readUInt32LE(4) !== 2) throw new Error(assetId + ' GLB container version must be 2.');
  if (bytes.readUInt32LE(8) !== bytes.length) throw new Error(assetId + ' declared GLB length mismatch.');
}
function multiplyMatrix4(a, b) {
  const out = Array(16).fill(0);
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      for (let k = 0; k < 4; k += 1) out[column * 4 + row] += a[k * 4 + row] * b[column * 4 + k];
    }
  }
  return out;
}
function localNodeMatrix(node, nodeIndex, assetId) {
  if (node.matrix !== undefined) {
    if (node.translation !== undefined || node.rotation !== undefined || node.scale !== undefined) {
      throw new Error(assetId + ' node ' + nodeIndex + ' cannot combine matrix with TRS fields.');
    }
    if (!Array.isArray(node.matrix) || node.matrix.length !== 16 || !node.matrix.every(Number.isFinite)) {
      throw new Error(assetId + ' node ' + nodeIndex + ' matrix must contain 16 finite column-major values.');
    }
    const m = node.matrix;
    if (Math.abs(m[3]) > 1e-8 || Math.abs(m[7]) > 1e-8 || Math.abs(m[11]) > 1e-8 || Math.abs(m[15] - 1) > 1e-8) {
      throw new Error(assetId + ' node ' + nodeIndex + ' matrix must be affine.');
    }
    return [...m];
  }
  const t = node.translation ?? [0, 0, 0];
  const q = node.rotation ?? [0, 0, 0, 1];
  const s = node.scale ?? [1, 1, 1];
  if (!Array.isArray(t) || t.length !== 3 || !t.every(Number.isFinite)) throw new Error(assetId + ' node translation must contain three finite values.');
  if (!Array.isArray(q) || q.length !== 4 || !q.every(Number.isFinite)) throw new Error(assetId + ' node rotation must contain four finite quaternion values.');
  if (!Array.isArray(s) || s.length !== 3 || !s.every(Number.isFinite)) throw new Error(assetId + ' node scale must contain three finite values.');
  const qLength = Math.hypot(...q);
  if (!(qLength > 0) || Math.abs(qLength - 1) > 1e-4) throw new Error(assetId + ' node rotation quaternion must be normalized.');
  const [x, y, z, w] = q;
  const [sx, sy, sz] = s;
  const [tx, ty, tz] = t;
  const xx=x*x, yy=y*y, zz=z*z, xy=x*y, xz=x*z, yz=y*z, wx=w*x, wy=w*y, wz=w*z;
  return [
    (1-2*(yy+zz))*sx, 2*(xy+wz)*sx, 2*(xz-wy)*sx, 0,
    2*(xy-wz)*sy, (1-2*(xx+zz))*sy, 2*(yz+wx)*sy, 0,
    2*(xz+wy)*sz, 2*(yz-wx)*sz, (1-2*(xx+yy))*sz, 0,
    tx, ty, tz, 1
  ];
}
function composedWorldDeterminant3(matrix) {
  return matrix[0]*(matrix[5]*matrix[10]-matrix[9]*matrix[6])
    - matrix[4]*(matrix[1]*matrix[10]-matrix[9]*matrix[2])
    + matrix[8]*(matrix[1]*matrix[6]-matrix[5]*matrix[2]);
}
function inspectWorldHierarchy(gltf, assetId) {
  const nodes = gltf.nodes ?? [];
  const meshes = gltf.meshes ?? [];
  const parents = Array(nodes.length).fill(-1);
  for (let parent = 0; parent < nodes.length; parent += 1) {
    const children = nodes[parent].children ?? [];
    if (!Array.isArray(children)) throw new Error(assetId + ' node children must be an array.');
    const seen = new Set();
    for (const child of children) {
      if (!Number.isInteger(child) || child < 0 || child >= nodes.length || child === parent) {
        throw new Error(assetId + ' contains an invalid child-node reference.');
      }
      if (seen.has(child)) throw new Error(assetId + ' contains a duplicate child-node reference.');
      seen.add(child);
      if (parents[child] !== -1) throw new Error(assetId + ' node has more than one parent.');
      parents[child] = parent;
    }
  }
  const locals = nodes.map((node, index) => localNodeMatrix(node, index, assetId));
  const worlds = Array(nodes.length);
  const visiting = new Set();
  const resolve = index => {
    if (worlds[index]) return worlds[index];
    if (visiting.has(index)) throw new Error(assetId + ' node hierarchy contains a cycle.');
    visiting.add(index);
    worlds[index] = parents[index] === -1 ? locals[index] : multiplyMatrix4(resolve(parents[index]), locals[index]);
    visiting.delete(index);
    if (!worlds[index].every(Number.isFinite)) throw new Error(assetId + ' composed world matrix contains non-finite values.');
    return worlds[index];
  };
  for (let i = 0; i < nodes.length; i += 1) resolve(i);
  const sceneIndex = gltf.scene ?? 0;
  const scenes = gltf.scenes ?? [];
  if (scenes.length && (!Number.isInteger(sceneIndex) || sceneIndex < 0 || sceneIndex >= scenes.length)) {
    throw new Error(assetId + ' default scene index is invalid.');
  }
  const roots = scenes.length ? (scenes[sceneIndex].nodes ?? []) : nodes.map((_, i) => i).filter(i => parents[i] === -1);
  const active = new Set();
  const walk = index => {
    if (!Number.isInteger(index) || index < 0 || index >= nodes.length) throw new Error(assetId + ' scene root is out of range.');
    if (active.has(index)) return;
    active.add(index);
    for (const child of nodes[index].children ?? []) walk(child);
  };
  for (const root of roots) {
    if (parents[root] !== -1) throw new Error(assetId + ' scene root must not have a parent.');
    walk(root);
  }
  const meshNodes = [];
  for (let index = 0; index < nodes.length; index += 1) {
    const node = nodes[index];
    if (node.mesh === undefined) continue;
    if (!Number.isInteger(node.mesh) || node.mesh < 0 || node.mesh >= meshes.length) throw new Error(assetId + ' mesh-node reference is invalid.');
    if (!active.has(index)) throw new Error(assetId + ' mesh node is outside the default scene.');
    const world = worlds[index];
    const determinant = composedWorldDeterminant3(world);
    const scale = [
      Math.hypot(world[0], world[1], world[2]),
      Math.hypot(world[4], world[5], world[6]),
      Math.hypot(world[8], world[9], world[10])
    ];
    meshNodes.push({
      nodeIndex: index,
      nodeName: node.name ?? null,
      meshIndex: node.mesh,
      worldMatrix: world,
      determinant,
      scale,
      translation: [world[12], world[13], world[14]],
      negativeDeterminant: determinant < -1e-8,
      singular: Math.abs(determinant) <= 1e-8
    });
  }
  if (!meshNodes.length) throw new Error(assetId + ' has no active mesh nodes in the default scene.');
  return { nodeCount: nodes.length, meshNodes };
}
const hierarchyFixture = inspectWorldHierarchy({
  nodes: [
    { translation: [1, 2, 3], children: [1] },
    { mesh: 0, translation: [4, 0, 0], scale: [-1, 2, 1] }
  ],
  meshes: [{}],
  scenes: [{ nodes: [0] }],
  scene: 0
}, 'synthetic-parent-transform-fixture');
if (hierarchyFixture.meshNodes.length !== 1) throw new Error('Synthetic hierarchy must expose exactly one mesh instance.');
const hierarchyFixtureNode = hierarchyFixture.meshNodes[0];
const hierarchyFixtureOrigin = transformPoint(hierarchyFixtureNode.worldMatrix, [0, 0, 0]);
if (JSON.stringify(hierarchyFixtureOrigin) !== JSON.stringify([5, 2, 3])) {
  throw new Error('Synthetic parent/child matrix composition produced the wrong world translation.');
}
if (Math.abs(hierarchyFixtureNode.determinant + 2) > 1e-10 || !hierarchyFixtureNode.negativeDeterminant) {
  throw new Error('Synthetic reflected/non-uniform hierarchy must preserve its negative world determinant.');
}
function transformPoint(matrix, point) {
  const [x, y, z] = point;
  const w = matrix[3]*x + matrix[7]*y + matrix[11]*z + matrix[15];
  if (!Number.isFinite(w) || Math.abs(w - 1) > 1e-8) throw new Error('Mesh transform must preserve affine homogeneous w=1.');
  return [
    matrix[0]*x + matrix[4]*y + matrix[8]*z + matrix[12],
    matrix[1]*x + matrix[5]*y + matrix[9]*z + matrix[13],
    matrix[2]*x + matrix[6]*y + matrix[10]*z + matrix[14]
  ];
}
function pointKey(point) {
  return point.map(value => {
    const q = rounded(value);
    return Object.is(q, -0) || q === 0 ? '0' : String(q);
  }).join(',');
}
function buildWorldGeometry(meshList, hierarchy, assetId) {
  const localVertexKeys = [];
  const worldVertexKeys = [];
  const localFaceKeys = [];
  const worldFaceKeys = [];
  const worldBounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  let vertexCount = 0;
  let triangleCount = 0;
  let primitiveCount = 0;
  for (const meshNode of hierarchy.meshNodes) {
    const mesh = meshList[meshNode.meshIndex];
    if (!mesh) throw new Error(assetId + ' mesh node cannot resolve its decoded mesh.');
    for (const primitive of mesh.listPrimitives()) {
      const position = primitive.getAttribute('POSITION');
      if (!position) throw new Error(assetId + ' mesh primitive is missing POSITION.');
      const positions = position.getArray();
      const count = position.getCount();
      if (!count || positions.length !== count * 3) throw new Error(assetId + ' decoded POSITION array has an invalid VEC3 count.');
      const pointsLocal = new Array(count);
      const pointsWorld = new Array(count);
      for (let index = 0; index < count; index += 1) {
        const point = [Number(positions[index*3]), Number(positions[index*3+1]), Number(positions[index*3+2])];
        if (!point.every(Number.isFinite)) throw new Error(assetId + ' decoded POSITION contains non-finite coordinates.');
        pointsLocal[index] = point;
        const worldPoint = transformPoint(meshNode.worldMatrix, point);
        pointsWorld[index] = worldPoint;
        localVertexKeys.push(pointKey(point));
        worldVertexKeys.push(pointKey(worldPoint));
        for (let axis = 0; axis < 3; axis += 1) {
          worldBounds.min[axis] = Math.min(worldBounds.min[axis], worldPoint[axis]);
          worldBounds.max[axis] = Math.max(worldBounds.max[axis], worldPoint[axis]);
        }
      }
      const mode = primitive.getMode();
      if (mode === 4) {
        const rawIndices = primitive.getIndices()?.getArray();
        const indices = rawIndices ? Array.from(rawIndices, Number) : Array.from({length: count}, (_, i) => i);
        if (indices.length % 3 !== 0) throw new Error(assetId + ' TRIANGLES index population is not divisible by three.');
        for (let face = 0; face < indices.length; face += 3) {
          const ids = indices.slice(face, face + 3);
          if (!ids.every(id => Number.isInteger(id) && id >= 0 && id < count)) throw new Error(assetId + ' triangle index is outside the POSITION population.');
          const localFace = ids.map(id => pointKey(pointsLocal[id])).sort().join('|');
          const worldFace = ids.map(id => pointKey(pointsWorld[id])).sort().join('|');
          localFaceKeys.push(localFace);
          worldFaceKeys.push(worldFace);
          triangleCount += 1;
        }
      }
      vertexCount += count;
      primitiveCount += 1;
    }
  }
  const extent = worldBounds.min.map((value, axis) => rounded(worldBounds.max[axis] - value));
  const localVertexSignature = localVertexKeys.sort().join(';');
  const worldVertexSignature = worldVertexKeys.sort().join(';');
  const localTopologySignature = localFaceKeys.sort().join(';');
  const worldTopologySignature = worldFaceKeys.sort().join(';');
  return {
    primitiveCount,
    vertexCount,
    triangleCount,
    localGeometrySetSha256: hash(localVertexSignature),
    worldGeometrySetSha256: hash(worldVertexSignature),
    localTopologySha256: hash(localTopologySignature),
    worldTopologySha256: hash(worldTopologySignature),
    worldBounds: {
      min: worldBounds.min.map(rounded),
      max: worldBounds.max.map(rounded),
      extent
    }
  };
}
function profileForPath(relativePath) {
  if (relativePath.startsWith('models/adult_male/adult_female/baby.glb/')) return 'baby_named_directory';
  if (relativePath.startsWith('models/adult_male/adult_female/')) return 'adult_female_named_folder';
  if (relativePath.startsWith('models/adult_male/')) return 'adult_male_reference';
  return null;
}
function boundsDelta(a, b) {
  return {
    min: a.min.map((value, axis) => rounded(b.min[axis] - value)),
    max: a.max.map((value, axis) => rounded(b.max[axis] - value)),
    extent: a.extent.map((value, axis) => rounded(b.extent[axis] - value))
  };
}

async function inspect(file) {
  const document = await io.read(file);
  const root = document.getRoot();
  const meshList = root.listMeshes();
  const primitives = [];
  for (const mesh of meshList) {
    for (const primitive of mesh.listPrimitives()) {
      const position = primitive.getAttribute('POSITION');
      if (!position) continue;
      const array = position.getArray();
      const points = [];
      for (let i = 0; i + 2 < array.length; i += 3) {
        points.push([rounded(array[i]), rounded(array[i + 1]), rounded(array[i + 2])]);
      }
      points.sort((a, b) => a[0]-b[0] || a[1]-b[1] || a[2]-b[2]);
      const vertexSet = points.map(point => point.join(',')).join(';');
      const indices = primitive.getIndices()?.getArray();
      const normals = primitive.getAttribute('NORMAL')?.getArray();
      primitives.push({
        mesh: mesh.getName() || null,
        vertexCount: position.getCount(),
        triangleCount: primitive.getMode() === 4
          ? (indices ? Math.floor(indices.length / 3) : Math.floor(position.getCount() / 3))
          : 0,
        bounds: vectorBounds(array),
        vertexSetSha256: hash(vertexSet),
        indexSha256: indices ? hash(Buffer.from(indices.buffer, indices.byteOffset, indices.byteLength)) : null,
        normalAudit: auditNormals(array, normals, indices, primitive.getMode())
      });
    }
  }
  const meshNodes = root.listNodes().filter(node => node.getMesh()).map(nodeTransform);
  const relativePath = path.relative(ROOT, file).split(path.sep).join('/');
  const bytes = await fs.readFile(file);
  const gltf = parseGlbJson(bytes, relativePath);
  const hierarchy = inspectWorldHierarchy(gltf, relativePath);
  if (meshList.length !== (gltf.meshes ?? []).length) throw new Error(relativePath + ' decoded mesh count differs from the GLB JSON mesh count.');
  const worldGeometry = buildWorldGeometry(meshList, hierarchy, relativePath);
  const positions = primitives.map(item => item.vertexSetSha256).sort().join('|');
  return {
    path: relativePath,
    profile: profileForPath(relativePath),
    primitiveCount: primitives.length,
    vertexCount: primitives.reduce((sum, item) => sum + item.vertexCount, 0),
    triangleCount: primitives.reduce((sum, item) => sum + item.triangleCount, 0),
    primitives,
    meshNodes,
    meshNodeWorldTransforms: hierarchy.meshNodes.map(node => ({
      nodeIndex: node.nodeIndex,
      nodeName: node.nodeName,
      meshIndex: node.meshIndex,
      worldMatrix: node.worldMatrix.map(rounded),
      determinant: rounded(node.determinant),
      scale: node.scale.map(rounded),
      translation: node.translation.map(rounded),
      negativeDeterminant: node.negativeDeterminant,
      singular: node.singular
    })),
    nodeCount: hierarchy.nodeCount,
    worldGeometry,
    nodeNames: root.listNodes().map(node => node.getName()).filter(Boolean),
    geometrySetSha256: hash(positions)
  };
}
async function walk(directory) {
  const output = [];
  for (const entry of await fs.readdir(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) output.push(...await walk(full));
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.glb')) output.push(full);
  }
  return output;
}
const files = (await walk(MODEL_ROOT)).sort();
const inspected = new Map();
const errors = [];
for (const file of files) {
  try { inspected.set(file, await inspect(file)); }
  catch (error) { errors.push({ path: path.relative(ROOT, file), error: String(error?.message || error) }); }
}
const byDirectoryAndSide = new Map();
for (const file of files) {
  const base = path.basename(file);
  const match = base.match(/^(left|right)_(.+)\.glb$/i);
  if (!match) continue;
  const key = path.join(path.dirname(file), match[2].toLowerCase());
  const entry = byDirectoryAndSide.get(key) || {};
  entry[match[1].toLowerCase()] = file;
  byDirectoryAndSide.set(key, entry);
}
const pairs = [];
for (const [key, entry] of byDirectoryAndSide) {
  if (!entry.left || !entry.right) continue;
  const left = inspected.get(entry.left), right = inspected.get(entry.right);
  if (!left || !right) continue;
  const leftPrimitives = left.primitives, rightPrimitives = right.primitives;
  const samePrimitiveVertexSets = leftPrimitives.length === rightPrimitives.length &&
    leftPrimitives.every((primitive, index) => primitive.vertexSetSha256 === rightPrimitives[index]?.vertexSetSha256);
  const mirrorX = [-1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  const identity = [1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
  const leftMatrix = left.meshNodes[0]?.matrix || [];
  const rightMatrix = right.meshNodes[0]?.matrix || [];
  pairs.push({
    base: path.relative(ROOT, key).split(path.sep).join('/'),
    leftIsMirrorX: JSON.stringify(leftMatrix) === JSON.stringify(mirrorX),
    rightIsIdentity: JSON.stringify(rightMatrix) === JSON.stringify(identity),
    leftPath: left.path,
    rightPath: right.path,
    sameVertexSet: samePrimitiveVertexSets,
    sameGeometrySetSha256: left.geometrySetSha256 === right.geometrySetSha256,
    samePrimitiveCount: left.primitiveCount === right.primitiveCount,
    sameVertexCount: left.vertexCount === right.vertexCount,
    sameTriangleCount: left.triangleCount === right.triangleCount,
    leftGeometrySetSha256: left.geometrySetSha256,
    rightGeometrySetSha256: right.geometrySetSha256,
    leftMeshNodes: left.meshNodes,
    rightMeshNodes: right.meshNodes
  });
}
const baseBoneSource = await fs.readFile(path.join(ROOT, 'models/base-bones.js'), 'utf8');
const extendedBoneSource = await fs.readFile(path.join(ROOT, 'models/extended-bones.js'), 'utf8');
const baseBoneModule = await import('data:text/javascript;base64,' + Buffer.from(baseBoneSource).toString('base64'));
const extendedBoneModule = await import('data:text/javascript;base64,' + Buffer.from(extendedBoneSource).toString('base64'));
const catalogBones = [...(baseBoneModule.baseBones || []), ...(extendedBoneModule.extendedBones || [])];
const catalogIds = [...new Set(catalogBones.map(bone => bone.id).filter(Boolean))].sort();
const assetsByBasename = new Map();
for (const [file, model] of inspected) {
  const basename = path.basename(file).replace(/\.glb$/i, '');
  const list = assetsByBasename.get(basename) || [];
  list.push({ path: model.path, internalIdPresent: model.nodeNames.includes(basename) });
  assetsByBasename.set(basename, list);
}
const catalogCoverage = catalogIds.map(id => ({
  id,
  files: assetsByBasename.get(id) || [],
  exactFilenameMatch: (assetsByBasename.get(id) || []).length > 0,
  internalIdMatch: (assetsByBasename.get(id) || []).some(file => file.internalIdPresent)
}));
// The single-model selector lives in the extracted canonical Anatomy runtime,
// not in index.html. Resolve the real configured paths there so this audit does
// not silently report zero after the runtime is moved out of the main shell.
const anatomyRuntimeSource = await fs.readFile(path.join(ROOT, 'HalDo/apps/anatomy/haldo-anatomy.js'), 'utf8');
const viewerArrayMatch = anatomyRuntimeSource.match(
  /H\\.Anatomy3D=\\(function\\(\\)\\{\\s*const\\s+femaleBodyRigPath\\s*=\\s*['"]([^'"]+\\.glb)['"];\\s*const\\s+modelPaths\\s*=\\[([\\s\\S]*?)\\];/
);
if (!viewerArrayMatch) {
  throw new Error('Could not locate the canonical Anatomy single-model path list in HalDo/apps/anatomy/haldo-anatomy.js.');
}
const femaleBodyRigPath = viewerArrayMatch[1];
const modelPathsSource = viewerArrayMatch[2];
const viewerModelPaths = [...modelPathsSource.matchAll(/['"]([^'"]+\\.glb)['"]/g)].map(match => match[1]);
if (!modelPathsSource.includes('femaleBodyRigPath')) {
  throw new Error('The canonical Anatomy model path list no longer includes its separately labelled female rig reference.');
}
viewerModelPaths.push(femaleBodyRigPath);
if (new Set(viewerModelPaths).size !== viewerModelPaths.length) {
  throw new Error('The canonical Anatomy single-model path list contains duplicate GLB paths.');
}
const viewerUniqueIds = [...new Set(viewerModelPaths.map(modelPath => path.basename(modelPath).replace(/\\.glb$/i, '')))];
const viewerPathChecks = await Promise.all(viewerModelPaths.map(async modelPath => ({
  path: modelPath,
  exists: await exists(modelPath),
  geometryDecoded: inspected.has(path.resolve(ROOT, modelPath))
})));
async function exists(relativePath) {
  try { await fs.access(path.join(ROOT, relativePath)); return true; }
  catch { return false; }
}
const modelInfrastructure = {
  manifestPresent: await exists('models/manifest.json'),
  sourceRegistryPresent: await exists('models/sources.json'),
  catalogPresent: await exists('models/catalog.js'),
  loaderPresent: await exists('models/loader.js')
};
const profileCopies = new Map();
for (const [file, model] of inspected) {
  const profile = model.profile;
  if (!profile) continue;
  const basename = path.basename(file).toLowerCase();
  const group = profileCopies.get(basename) || {};
  if (group[profile]) throw new Error('Duplicate profile file for ' + basename + ' in ' + profile + '.');
  group[profile] = model;
  profileCopies.set(basename, group);
}
const profileComparisons = [];
for (const [basename, group] of profileCopies) {
  const male = group.adult_male_reference;
  if (!male) continue;
  for (const targetProfile of ['adult_female_named_folder', 'baby_named_directory']) {
    const target = group[targetProfile];
    if (!target) continue;
    const a = male.worldGeometry;
    const b = target.worldGeometry;
    const sameVertexCount = a.vertexCount === b.vertexCount;
    const sameTriangleCount = a.triangleCount === b.triangleCount;
    profileComparisons.push({
      basename,
      sourceProfile: male.profile,
      targetProfile,
      sourcePath: male.path,
      targetPath: target.path,
      sameLocalGeometrySet: a.localGeometrySetSha256 === b.localGeometrySetSha256,
      sameWorldGeometrySet: a.worldGeometrySetSha256 === b.worldGeometrySetSha256,
      sameLocalTopology: a.localTopologySha256 === b.localTopologySha256,
      sameWorldTopology: a.worldTopologySha256 === b.worldTopologySha256,
      sameVertexCount,
      sameTriangleCount,
      source: {
        primitiveCount: a.primitiveCount,
        vertexCount: a.vertexCount,
        triangleCount: a.triangleCount,
        worldBounds: a.worldBounds,
        meshNodeWorldTransforms: male.meshNodeWorldTransforms
      },
      target: {
        primitiveCount: b.primitiveCount,
        vertexCount: b.vertexCount,
        triangleCount: b.triangleCount,
        worldBounds: b.worldBounds,
        meshNodeWorldTransforms: target.meshNodeWorldTransforms
      },
      worldBoundsDelta: boundsDelta(a.worldBounds, b.worldBounds)
    });
  }
}
const profileComparisonSummary = {
  sourceFiles: [...inspected.values()].filter(model => model.profile === 'adult_male_reference').length,
  femaleNamedFiles: [...inspected.values()].filter(model => model.profile === 'adult_female_named_folder').length,
  babyNamedFiles: [...inspected.values()].filter(model => model.profile === 'baby_named_directory').length,
  comparisons: profileComparisons.length,
  maleVsFemaleNamed: profileComparisons.filter(pair => pair.targetProfile === 'adult_female_named_folder').length,
  maleVsBabyNamed: profileComparisons.filter(pair => pair.targetProfile === 'baby_named_directory').length,
  sameLocalGeometrySet: profileComparisons.filter(pair => pair.sameLocalGeometrySet).length,
  sameWorldGeometrySet: profileComparisons.filter(pair => pair.sameWorldGeometrySet).length,
  sameLocalTopology: profileComparisons.filter(pair => pair.sameLocalTopology).length,
  sameWorldTopology: profileComparisons.filter(pair => pair.sameWorldTopology).length,
  sameVertexCount: profileComparisons.filter(pair => pair.sameVertexCount).length,
  sameTriangleCount: profileComparisons.filter(pair => pair.sameTriangleCount).length,
  worldGeometryChangedByStoredTransforms: profileComparisons.filter(pair => pair.sameLocalGeometrySet && !pair.sameWorldGeometrySet).length,
  worldBoundsDifferent: profileComparisons.filter(pair =>
    JSON.stringify(pair.source.worldBounds) !== JSON.stringify(pair.target.worldBounds)
  ).length
};
if (profileComparisonSummary.sourceFiles !== 179) throw new Error('Expected 179 adult-male direct bone files in the profile comparison.');
if (profileComparisonSummary.femaleNamedFiles !== 179) throw new Error('Expected 179 female-named direct bone files in the profile comparison.');
if (profileComparisonSummary.babyNamedFiles !== 178) throw new Error('Expected 178 baby-directory GLB parts in the profile comparison.');
if (profileComparisonSummary.maleVsFemaleNamed !== 179) throw new Error('Every male bone must have one matching female-named comparison.');
if (profileComparisonSummary.maleVsBabyNamed !== 178) throw new Error('Every baby-directory asset must have one matching adult-male source name.');

const replicaGroups = new Map();
for (const pair of pairs) {
  const name = path.basename(pair.base).toLowerCase();
  const group = replicaGroups.get(name) || [];
  group.push(pair);
  replicaGroups.set(name, group);
}
const normalAuditRecords = [...inspected.values()].flatMap(model =>
  model.primitives.map(primitive => ({ path: model.path, ...primitive.normalAudit }))
);
const normalAuditSummary = {
  primitives: normalAuditRecords.length,
  checkedTrianglePrimitives: normalAuditRecords.filter(item => item.checked).length,
  missingNormalAttribute: normalAuditRecords.filter(item => item.reason === 'NORMAL attribute missing.').length,
  nonTrianglePrimitives: normalAuditRecords.filter(item => item.reason === 'Only TRIANGLES mode is audited.').length,
  triangles: normalAuditRecords.reduce((sum, item) => sum + (item.triangles || 0), 0),
  windingNormalAgreement: normalAuditRecords.reduce((sum, item) => sum + (item.windingNormalAgreement || 0), 0),
  windingNormalDisagreement: normalAuditRecords.reduce((sum, item) => sum + (item.windingNormalDisagreement || 0), 0),
  ambiguousNormalAgreement: normalAuditRecords.reduce((sum, item) => sum + (item.ambiguousNormalAgreement || 0), 0),
  degenerateTriangles: normalAuditRecords.reduce((sum, item) => sum + (item.degenerateTriangles || 0), 0),
  invalidIndexTriangles: normalAuditRecords.reduce((sum, item) => sum + (item.invalidIndexTriangles || 0), 0),
  nonUnitNormals: normalAuditRecords.reduce((sum, item) => sum + (item.nonUnitNormals || 0), 0),
  negativeDeterminantMeshNodes: [...inspected.values()].reduce((sum, model) =>
    sum + model.meshNodes.filter(node => node.mirroredLocalTransform).length, 0),
  filesWithNegativeDeterminantMeshNodes: [...inspected.values()].filter(model =>
    model.meshNodes.some(node => node.mirroredLocalTransform)).length,
  perFile: normalAuditRecords.filter(item => item.checked && (
    item.windingNormalDisagreement || item.degenerateTriangles || item.invalidIndexTriangles || item.nonUnitNormals
  )).map(item => ({
    path: item.path,
    windingNormalDisagreement: item.windingNormalDisagreement,
    degenerateTriangles: item.degenerateTriangles,
    invalidIndexTriangles: item.invalidIndexTriangles,
    nonUnitNormals: item.nonUnitNormals
  }))
};
const windingRecords = normalAuditRecords.filter(item => item.checked && item.windingNormalDisagreement);
const windingRecordsByProfile = new Map();
for (const item of windingRecords) {
  const profile = profileForPath(item.path);
  if (!profile) continue;
  const entry = windingRecordsByProfile.get(profile) || { paths: new Set(), basenames: new Map(), disagreements: 0 };
  entry.paths.add(item.path);
  const basename = path.basename(item.path);
  entry.basenames.set(basename, (entry.basenames.get(basename) || 0) + 1);
  entry.disagreements += item.windingNormalDisagreement;
  windingRecordsByProfile.set(profile, entry);
}
const windingProfileSummary = Object.fromEntries([...windingRecordsByProfile.entries()].map(([profile, item]) => [
  profile,
  {
    affectedFiles: item.paths.size,
    affectedBasenames: item.basenames.size,
    disagreementTriangles: item.disagreements
  }
]));
const windingBasenameCounts = new Map();
for (const [profile, item] of windingRecordsByProfile) {
  for (const [basename, count] of item.basenames) {
    const row = windingBasenameCounts.get(basename) || {};
    row[profile] = count;
    windingBasenameCounts.set(basename, row);
  }
}
const windingAffectedBasenames = [...windingBasenameCounts.keys()].sort();
const mirroredCopiesMatchWindingCounts = windingAffectedBasenames.every(basename => {
  const counts = windingBasenameCounts.get(basename);
  return ['adult_male_reference', 'adult_female_named_folder', 'baby_named_directory']
    .every(profile => Number.isInteger(counts?.[profile])) &&
    new Set(['adult_male_reference', 'adult_female_named_folder', 'baby_named_directory']
      .map(profile => counts[profile])).size === 1;
});
normalAuditSummary.filesWithWindingNormalDisagreement = new Set(windingRecords.map(item => item.path)).size;
normalAuditSummary.uniqueWindingNormalDisagreementBasenames = windingAffectedBasenames.length;
normalAuditSummary.windingNormalDisagreementsByProfile = windingProfileSummary;
normalAuditSummary.windingNormalDisagreementBasenames = windingAffectedBasenames;
normalAuditSummary.identicalWindingDisagreementCountsAcrossProfileCopies = mirroredCopiesMatchWindingCounts;
normalAuditSummary.scope = 'Source-local TRIANGLES winding versus the average of each triangle vertices NORMAL attributes. Parent/child node transforms and world-space determinant parity are not applied to this diagnostic. A negative dot product is a review flag, not an automatic mesh repair instruction.';

const expectedNormalAudit = {
  primitives: 539,
  checkedTrianglePrimitives: 539,
  missingNormalAttribute: 0,
  nonTrianglePrimitives: 0,
  triangles: 1027767,
  windingNormalAgreement: 1027491,
  windingNormalDisagreement: 177,
  ambiguousNormalAgreement: 99,
  degenerateTriangles: 0,
  invalidIndexTriangles: 0,
  nonUnitNormals: 0,
  negativeDeterminantMeshNodes: 225,
  filesWithNegativeDeterminantMeshNodes: 225,
  filesWithWindingNormalDisagreement: 96,
  uniqueWindingNormalDisagreementBasenames: 32
};
for (const [field, expected] of Object.entries(expectedNormalAudit)) {
  if (normalAuditSummary[field] !== expected) {
    throw new Error('Normal/winding audit contract mismatch for ' + field + ': expected ' + expected + ', got ' + normalAuditSummary[field]);
  }
}
if (!normalAuditSummary.identicalWindingDisagreementCountsAcrossProfileCopies) {
  throw new Error('Same-named adult-male, female-named and baby-directory files no longer retain identical source-local winding-disagreement counts.');
}
for (const [profile, expected] of Object.entries({
  adult_male_reference: { affectedFiles: 32, affectedBasenames: 32, disagreementTriangles: 59 },
  adult_female_named_folder: { affectedFiles: 32, affectedBasenames: 32, disagreementTriangles: 59 },
  baby_named_directory: { affectedFiles: 32, affectedBasenames: 32, disagreementTriangles: 59 }
})) {
  if (JSON.stringify(normalAuditSummary.windingNormalDisagreementsByProfile[profile]) !== JSON.stringify(expected)) {
    throw new Error('Normal/winding per-profile audit contract mismatch for ' + profile + ': ' +
      JSON.stringify(normalAuditSummary.windingNormalDisagreementsByProfile[profile]));
  }
}


const report = {
  generatedAt: new Date().toISOString(),
  method: 'Draco-decoded POSITION geometry is compared in local coordinates and after composing every active glTF parent/child node transform into world coordinates. Vertex and triangle-position signatures are winding/order independent at 1e-6 coordinate rounding. Bounds and world matrices are retained per file. This is geometric source comparison, not anatomical validation or a cross-profile registration.',
  normalAudit: normalAuditSummary,
  filesFound: files.length,
  filesDecoded: inspected.size,
  decodeErrors: errors.length,
  pairedLeftRight: pairs.length,
  viewerConfiguredModelPaths: viewerModelPaths.length,
  viewerUniqueBoneIds: viewerUniqueIds.length,
  viewerPathsPresent: viewerPathChecks.filter(item => item.exists).length,
  viewerPathsDecodedUnderModels: viewerPathChecks.filter(item => item.geometryDecoded).length,
  viewerPathsMissing: viewerPathChecks.filter(item => !item.exists),
  modelInfrastructure,
  catalogBoneIds: catalogIds.length,
  catalogIdsWithFilenameMatch: catalogCoverage.filter(item => item.exactFilenameMatch).length,
  catalogIdsWithInternalIdMatch: catalogCoverage.filter(item => item.internalIdMatch).length,
  catalogIdsWithoutFilenameMatch: catalogCoverage.filter(item => !item.exactFilenameMatch).map(item => item.id),
  catalogCoverage,
  uniquePairedBoneNames: replicaGroups.size,
  replicaGroupsWithSameGeometryAcrossCopies: [...replicaGroups.values()].filter(group => group.every(pair => pair.sameGeometrySetSha256) && new Set(group.map(pair => pair.leftGeometrySetSha256)).size === 1 && new Set(group.map(pair => pair.rightGeometrySetSha256)).size === 1).length,
  exactVertexSetPairs: pairs.filter(pair => pair.sameVertexSet).length,
  exactGeometrySetPairs: pairs.filter(pair => pair.sameGeometrySetSha256).length,
  leftMirrorXCount: pairs.filter(pair => pair.leftIsMirrorX).length,
  rightIdentityCount: pairs.filter(pair => pair.rightIsIdentity).length,
  pairs,
  profileComparisonSummary,
  profileComparisons,
  errors
};
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
