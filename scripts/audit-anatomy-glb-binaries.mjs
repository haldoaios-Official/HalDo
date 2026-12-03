import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const inventory = JSON.parse(await readFile(new URL("../models/asset-inventory.json", import.meta.url), "utf8"));
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;
const decoder = new TextDecoder("utf-8", { fatal: true });

function fail(path, message) {
  throw new Error(path + ": " + message);
}

function parseGlb(path, bytes, asset) {
  if (bytes.length < 20) fail(path, "Datei ist kürzer als ein GLB-Header plus JSON-Chunk.");
  if (bytes.toString("ascii", 0, 4) !== "glTF") fail(path, "GLB-Magic fehlt.");
  const version = bytes.readUInt32LE(4);
  const declaredLength = bytes.readUInt32LE(8);
  if (version !== 2) fail(path, "GLB-Version ist " + version + ", erwartet wird 2.");
  if (declaredLength !== bytes.length) fail(path, "GLB-Längenfeld stimmt nicht mit der Dateigröße überein.");

  let offset = 12;
  let json = null;
  let jsonChunkCount = 0;
  let binChunkCount = 0;
  let binBytes = 0;
  const chunkTypes = [];

  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) fail(path, "Unvollständiger Chunk-Header.");
    const chunkLength = bytes.readUInt32LE(offset);
    const chunkType = bytes.readUInt32LE(offset + 4);
    offset += 8;
    if (chunkLength % 4 !== 0) fail(path, "Chunk-Länge ist nicht 4-Byte-ausgerichtet.");
    if (chunkLength === 0 || offset + chunkLength > bytes.length) fail(path, "Chunk-Länge überschreitet die Datei.");
    chunkTypes.push(chunkType.toString(16).padStart(8, "0"));

    if (chunkTypes.length === 1 && chunkType !== JSON_CHUNK) fail(path, "Der erste GLB-Chunk ist nicht JSON.");
    if (chunkType === JSON_CHUNK) {
      jsonChunkCount += 1;
      if (jsonChunkCount !== 1) fail(path, "Mehr als ein JSON-Chunk.");
      try {
        const jsonText = decoder.decode(bytes.subarray(offset, offset + chunkLength)).replace(/[\u0000\u0020]+$/g, "");
        json = JSON.parse(jsonText);
      } catch (error) {
        fail(path, "JSON-Chunk ist nicht lesbar: " + error.message);
      }
    } else if (chunkType === BIN_CHUNK) {
      binChunkCount += 1;
      binBytes += chunkLength;
    }
    offset += chunkLength;
  }

  if (offset !== bytes.length) fail(path, "Chunk-Grenzen enden nicht an der Dateigrenze.");
  if (!json || jsonChunkCount !== 1) fail(path, "Genau ein lesbarer JSON-Chunk ist erforderlich.");
  if (!json.asset || json.asset.version !== "2.0") fail(path, "glTF asset.version muss 2.0 sein.");

  const nodes = Array.isArray(json.nodes) ? json.nodes : [];
  const meshes = Array.isArray(json.meshes) ? json.meshes : [];
  const materials = Array.isArray(json.materials) ? json.materials : [];
  const accessors = Array.isArray(json.accessors) ? json.accessors : [];
  const bufferViews = Array.isArray(json.bufferViews) ? json.bufferViews : [];
  const buffers = Array.isArray(json.buffers) ? json.buffers : [];

  if (meshes.length === 0) fail(path, "Kein Mesh vorhanden.");
  if (nodes.length === 0) fail(path, "Keine Nodes vorhanden.");

  for (let i = 0; i < nodes.length; i += 1) {
    const node = nodes[i];
    if (node.mesh !== undefined && (!Number.isInteger(node.mesh) || node.mesh < 0 || node.mesh >= meshes.length)) {
      fail(path, "Node " + i + " verweist auf ein ungültiges Mesh.");
    }
    if (node.children !== undefined) {
      if (!Array.isArray(node.children)) fail(path, "Node " + i + " hat eine ungültige children-Liste.");
      for (const child of node.children) {
        if (!Number.isInteger(child) || child < 0 || child >= nodes.length) fail(path, "Node " + i + " verweist auf einen ungültigen Child-Index.");
      }
    }
  }

  for (let i = 0; i < meshes.length; i += 1) {
    const primitives = meshes[i]?.primitives;
    if (!Array.isArray(primitives) || primitives.length === 0) fail(path, "Mesh " + i + " enthält keine Primitives.");
  }

  for (let i = 0; i < bufferViews.length; i += 1) {
    const view = bufferViews[i];
    if (!Number.isInteger(view.buffer) || view.buffer < 0 || view.buffer >= buffers.length) fail(path, "bufferView " + i + " verweist auf einen ungültigen Buffer.");
    if (!Number.isInteger(view.byteLength) || view.byteLength <= 0) fail(path, "bufferView " + i + " hat eine ungültige byteLength.");
  }

  if (buffers.length > 0) {
    const embeddedBuffer = buffers.find(buffer => !buffer.uri);
    if (embeddedBuffer && binBytes === 0) fail(path, "GLB referenziert einen internen Buffer, aber ein BIN-Chunk fehlt.");
    if (embeddedBuffer && Number.isInteger(embeddedBuffer.byteLength) && embeddedBuffer.byteLength > binBytes) {
      fail(path, "Eingebetteter Buffer ist größer als der vorhandene BIN-Chunk.");
    }
  }

  const nodeNames = nodes.map(node => node?.name).filter(name => typeof name === "string" && name.length > 0);
  const exactNodeNameMatch = asset.profileCandidate !== "unassigned" && nodeNames.includes(asset.logicalIdCandidate);
  return {
    path,
    sizeBytes: bytes.length,
    glbVersion: version,
    gltfAssetVersion: json.asset.version,
    generator: json.asset.generator || null,
    sceneCount: Array.isArray(json.scenes) ? json.scenes.length : 0,
    nodeCount: nodes.length,
    meshCount: meshes.length,
    materialCount: materials.length,
    accessorCount: accessors.length,
    bufferViewCount: bufferViews.length,
    bufferCount: buffers.length,
    binaryChunkCount: binChunkCount,
    binaryChunkBytes: binBytes,
    skinCount: Array.isArray(json.skins) ? json.skins.length : 0,
    animationCount: Array.isArray(json.animations) ? json.animations.length : 0,
    extensionNames: Array.isArray(json.extensionsUsed) ? json.extensionsUsed : [],
    nodeNames,
    logicalIdCandidate: asset.logicalIdCandidate,
    exactNodeNameMatch
  };
}

assert.equal(Array.isArray(inventory.assets), true);
const results = [];
for (const asset of inventory.assets) {
  const bytes = await readFile(new URL("../" + asset.path, import.meta.url));
  results.push(parseGlb(asset.path, bytes, asset));
}

const profileAssets = results.filter(result => result.logicalIdCandidate && result.path.startsWith("models/"));
const exactMatches = profileAssets.filter(result => result.exactNodeNameMatch).length;
const exactMismatch = profileAssets.length - exactMatches;
const meshTotal = results.reduce((sum, item) => sum + item.meshCount, 0);
const nodeTotal = results.reduce((sum, item) => sum + item.nodeCount, 0);
const byteTotal = results.reduce((sum, item) => sum + item.sizeBytes, 0);
const extensionCounts = {};
for (const result of results) {
  for (const extension of result.extensionNames) extensionCounts[extension] = (extensionCounts[extension] || 0) + 1;
}

console.log("PASS " + results.length + " GLB-Dateien: Header, Version 2, Länge, JSON-Chunk und Chunk-Grenzen valide.");
console.log("PASS Nodes, Meshes, Mesh-Primitive-Listen, Child- und BufferView-Verweise sind strukturell konsistent.");
console.log("SUMMARY " + JSON.stringify({
  files: results.length,
  totalMiB: Number((byteTotal / 1048576).toFixed(2)),
  totalNodes: nodeTotal,
  totalMeshes: meshTotal,
  exactFilenameNodeMatches: exactMatches,
  exactFilenameNodeMismatches: exactMismatch,
  glbVersions: [...new Set(results.map(item => item.glbVersion))],
  gltfAssetVersions: [...new Set(results.map(item => item.gltfAssetVersion))],
  extensionCounts,
  filesWithSkins: results.filter(item => item.skinCount > 0).length,
  filesWithAnimations: results.filter(item => item.animationCount > 0).length
}));
if (exactMismatch > 0) {
  console.log("WARN " + exactMismatch + " Dateien haben keinen Node-Namen, der exakt der Dateikennung entspricht. Der aktuelle Paketimport prüft diese Übereinstimmung.");
}
console.log("WARN Dieser Dateitest prüft weder medizinische Geometrie, Anatomie, Positionierung, Lizenz noch klinische Richtigkeit.");
console.log("HalDo GLB binary audit: " + results.length + "/" + inventory.assets.length + " files structurally inspected.");
