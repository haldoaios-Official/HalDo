#!/usr/bin/env node
/**
 * Read-only GLB inventory and structural audit for HalDo.
 * It never modifies assets or assigns medical/anatomical truth to filenames.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = process.cwd();
const SKIP = new Set(['.git', 'node_modules', '.next', 'dist']);
const files = [];

async function walk(dir) {
  let entries;
  try { entries = await fs.readdir(dir, { withFileTypes: true }); }
  catch (error) {
    if (error.code === 'ENOENT') return;
    throw error;
  }
  for (const entry of entries) {
    if (entry.isSymbolicLink() || SKIP.has(entry.name)) continue;
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(absolute);
    else if (entry.isFile() && entry.name.toLowerCase().endsWith('.glb')) files.push(absolute);
  }
}

function inspectGlb(buffer) {
  const issues = [];
  if (buffer.length < 20) return { valid: false, issues: ['file_too_small'] };
  if (buffer.toString('ascii', 0, 4) !== 'glTF') issues.push('bad_magic');
  const version = buffer.readUInt32LE(4);
  const declaredLength = buffer.readUInt32LE(8);
  if (version !== 2) issues.push('unsupported_glb_version');
  if (declaredLength !== buffer.length) issues.push('declared_length_mismatch');
  const jsonLength = buffer.readUInt32LE(12);
  const jsonType = buffer.toString('ascii', 16, 20);
  if (jsonType !== 'JSON') issues.push('missing_json_chunk');
  if (jsonLength < 2 || 20 + jsonLength > buffer.length) issues.push('invalid_json_chunk_length');
  let document = null;
  if (!issues.includes('invalid_json_chunk_length') && jsonType === 'JSON') {
    try { document = JSON.parse(buffer.toString('utf8', 20, 20 + jsonLength).replace(/[\u0000\s]+$/g, '')); }
    catch { issues.push('invalid_json_chunk'); }
  }
  if (document && document.asset?.version !== '2.0') issues.push('asset_version_not_2_0');
  const nodes = Array.isArray(document?.nodes) ? document.nodes : [];
  const meshes = Array.isArray(document?.meshes) ? document.meshes : [];
  const accessors = Array.isArray(document?.accessors) ? document.accessors : [];
  const primitives = meshes.flatMap(mesh => Array.isArray(mesh?.primitives) ? mesh.primitives : []);
  const named = values => values.map(item => item?.name).filter(name => typeof name === 'string' && name.trim());
  return {
    valid: issues.length === 0,
    issues,
    asset: {
      generator: document?.asset?.generator || null,
      copyright: document?.asset?.copyright || null,
      version: document?.asset?.version || null
    },
    extensionsUsed: Array.isArray(document?.extensionsUsed) ? document.extensionsUsed : [],
    extensionsRequired: Array.isArray(document?.extensionsRequired) ? document.extensionsRequired : [],
    nodes: nodes.length,
    meshes: meshes.length,
    scenes: Array.isArray(document?.scenes) ? document.scenes.length : 0,
    skins: Array.isArray(document?.skins) ? document.skins.length : 0,
    animations: Array.isArray(document?.animations) ? document.animations.length : 0,
    hasSkins: Array.isArray(document?.skins) && document.skins.length > 0,
    hasAnimations: Array.isArray(document?.animations) && document.animations.length > 0,
    primitiveCount: primitives.length,
    nodeNames: named(nodes).slice(0, 80),
    nodeNameCount: named(nodes).length,
    meshNames: named(meshes).slice(0, 80),
    meshNameCount: named(meshes).length,
    materialNames: named(Array.isArray(document?.materials) ? document.materials : []).slice(0, 40),
    sceneNames: named(Array.isArray(document?.scenes) ? document.scenes : []).slice(0, 20),
    accessorBounds: accessors.filter(item => Array.isArray(item?.min) || Array.isArray(item?.max)).slice(0, 12).map(item => ({
      type: item.type || null,
      componentType: item.componentType || null,
      min: item.min || null,
      max: item.max || null
    }))
  };
}

function classifyPath(relative) {
  const parts = relative.split('/');
  if (parts[0] !== 'models') return 'repository_root_or_other';
  const profiles = ['adult_male', 'adult_female', 'infant', 'neonate'];
  const found = parts.slice(1).filter(part => profiles.includes(part));
  if (found.length === 1 && parts[1] === found[0]) {
    return parts.length > 2 ? found[0] : 'profile_directory_without_file';
  }
  if (found.length > 1 || (found.length === 1 && parts[1] !== found[0])) return 'ambiguous_nested_profile';
  return 'unassigned_models_directory';
}

await walk(ROOT);
files.sort((a, b) => a.localeCompare(b));
const records = [];
for (const absolute of files) {
  const relative = path.relative(ROOT, absolute).split(path.sep).join('/');
  const buffer = await fs.readFile(absolute);
  records.push({
    path: relative,
    bytes: buffer.length,
    sha256: createHash('sha256').update(buffer).digest('hex'),
    profilePath: classifyPath(relative),
    ...inspectGlb(buffer)
  });
}

const duplicateNames = new Map();
for (const record of records) {
  const name = path.posix.basename(record.path).toLowerCase();
  const list = duplicateNames.get(name) || [];
  list.push(record.path);
  duplicateNames.set(name, list);
}
const duplicates = [...duplicateNames.entries()]
  .filter(([, paths]) => paths.length > 1)
  .map(([name, paths]) => {
    const details = paths.map(filePath => records.find(record => record.path === filePath));
    const hashes = [...new Set(details.map(record => record.sha256))];
    return { name, count: paths.length, distinctContentCount: hashes.length, identicalContent: hashes.length === 1, files: details.map(record => ({ path: record.path, sha256: record.sha256 })) };
  });

let catalogWarnings = [];
try {
  const catalog = await fs.readFile(path.join(ROOT, 'models/catalog.js'), 'utf8');
  const roots = [...catalog.matchAll(/root:\s*['"]([^'"]+)['"]/g)].map(match => match[1]);
  for (const root of roots) {
    const absolute = path.resolve(ROOT, root);
    try {
      if (!(await fs.stat(absolute)).isDirectory()) catalogWarnings.push({ root, issue: 'not_a_directory' });
    } catch { catalogWarnings.push({ root, issue: 'directory_missing' }); }
  }
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  catalogWarnings.push({ issue: 'catalog_missing' });
}

const directAdultMale = new Map(records
  .filter(record => /^models\/adult_male\/[^/]+\.glb$/i.test(record.path))
  .map(record => [path.posix.basename(record.path).toLowerCase(), record]));
const sidePairs = [];
for (const left of records.filter(record => /^models\/adult_male\/left_[^/]+\.glb$/i.test(record.path))) {
  const basename = path.posix.basename(left.path).replace(/^left_/i, 'right_').toLowerCase();
  const right = directAdultMale.get(basename);
  if (!right) continue;
  const leftInternalNames = left.nodeNames.slice(1);
  const rightInternalNames = right.nodeNames.slice(1);
  const sameInternalNames = JSON.stringify(leftInternalNames) === JSON.stringify(rightInternalNames);
  const sameAccessorBounds = JSON.stringify(left.accessorBounds) === JSON.stringify(right.accessorBounds);
  sidePairs.push({
    leftPath: left.path,
    rightPath: right.path,
    sameInternalNames,
    sameAccessorBounds,
    sameSha256: left.sha256 === right.sha256,
    reviewRequired: sameInternalNames && sameAccessorBounds && left.sha256 !== right.sha256
  });
}
const generatorCounts = records.reduce((counts, record) => {
  const generator = record.asset?.generator || '(not declared)';
  counts[generator] = (counts[generator] || 0) + 1;
  return counts;
}, {});
const invalid = records.filter(record => !record.valid);
const summary = {
  generatedAt: new Date().toISOString(),
  readOnly: true,
  totalGlbFiles: records.length,
  totalBytes: records.reduce((sum, record) => sum + record.bytes, 0),
  structurallyValid: records.length - invalid.length,
  invalidCount: invalid.length,
  profilePathCounts: records.reduce((counts, record) => {
    counts[record.profilePath] = (counts[record.profilePath] || 0) + 1;
    return counts;
  }, {}),
  duplicateBasenameGroups: duplicates.length,
  identicalDuplicateGroups: duplicates.filter(group => group.identicalContent).length,
  generatorCounts,
  sidePairAudit: {
    pairedLeftRightModels: sidePairs.length,
    sameInternalNames: sidePairs.filter(pair => pair.sameInternalNames).length,
    sameAccessorBounds: sidePairs.filter(pair => pair.sameAccessorBounds).length,
    reviewRequired: sidePairs.filter(pair => pair.reviewRequired).length,
    pairs: sidePairs
  },
  sameNameDifferentContentGroups: duplicates.filter(group => !group.identicalContent).length,
  duplicateBasenames: duplicates,
  catalogWarnings,
  invalidFiles: invalid,
  files: records
};
console.log(JSON.stringify(summary, null, 2));
if (invalid.length) {
  console.error(`GLB audit failed: ${invalid.length} structurally invalid file(s).`);
  process.exitCode = 1;
} else {
  console.error(`GLB audit passed: ${records.length} file(s) passed structural checks.`);
}
