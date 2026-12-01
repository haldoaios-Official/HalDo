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
function nodeTransform(node) {
  return {
    name: node.getName() || null,
    translation: node.getTranslation().map(rounded),
    rotation: node.getRotation().map(rounded),
    scale: node.getScale().map(rounded),
    matrix: node.getMatrix().map(rounded)
  };
}
async function inspect(file) {
  const document = await io.read(file);
  const root = document.getRoot();
  const primitives = [];
  for (const mesh of root.listMeshes()) {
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
      primitives.push({
        mesh: mesh.getName() || null,
        vertexCount: position.getCount(),
        triangleCount: indices ? Math.floor(indices.length / 3) : Math.floor(position.getCount() / 3),
        bounds: vectorBounds(array),
        vertexSetSha256: hash(vertexSet),
        indexSha256: indices ? hash(Buffer.from(indices.buffer, indices.byteOffset, indices.byteLength)) : null
      });
    }
  }
  const meshNodes = root.listNodes().filter(node => node.getMesh()).map(nodeTransform);
  const positions = primitives.map(item => item.vertexSetSha256).sort().join('|');
  const summary = {
    path: path.relative(ROOT, file).split(path.sep).join('/'),
    primitiveCount: primitives.length,
    vertexCount: primitives.reduce((sum, item) => sum + item.vertexCount, 0),
    triangleCount: primitives.reduce((sum, item) => sum + item.triangleCount, 0),
    primitives,
    meshNodes,
    nodeNames: root.listNodes().map(node => node.getName()).filter(Boolean),
    geometrySetSha256: hash(positions)
  };
  return summary;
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
const indexSource = await fs.readFile(path.join(ROOT, 'index.html'), 'utf8');
const viewerArrayMatch = indexSource.match(/H\\.Anatomy3D=\\(function\\(\\)\\{\\s*const modelPaths=\\[([\\s\\S]*?)\\];/);
const viewerModelPaths = viewerArrayMatch
  ? [...viewerArrayMatch[1].matchAll(/['"]([^'"]+\\.glb)['"]/g)].map(match => match[1])
  : [];
const viewerUniqueIds = [...new Set(viewerModelPaths.map(modelPath => path.basename(modelPath).replace(/\\.glb$/i, '')))];
const viewerPathChecks = viewerModelPaths.map(modelPath => ({
  path: modelPath,
  exists: inspected.has(path.resolve(ROOT, modelPath))
}));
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
const replicaGroups = new Map();
for (const pair of pairs) {
  const name = path.basename(pair.base).toLowerCase();
  const group = replicaGroups.get(name) || [];
  group.push(pair);
  replicaGroups.set(name, group);
}
const report = {
  generatedAt: new Date().toISOString(),
  method: 'Draco-decoded POSITION vertex-set comparison; vertex order ignored; coordinates rounded to 1e-6; node local TRS/matrix recorded separately.',
  filesFound: files.length,
  filesDecoded: inspected.size,
  decodeErrors: errors.length,
  pairedLeftRight: pairs.length,
  viewerConfiguredModelPaths: viewerModelPaths.length,
  viewerUniqueBoneIds: viewerUniqueIds.length,
  viewerPathsPresent: viewerPathChecks.filter(item => item.exists).length,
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
  errors
};
console.log(JSON.stringify(report, null, 2));
if (errors.length) process.exitCode = 1;
