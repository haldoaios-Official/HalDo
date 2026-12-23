/* HalDo Music Studio project portability worker.
 * ZIP parsing/writing happens off the UI thread. The ZIP reader is never treated
 * as the sole security boundary: manifest, paths, counts, byte limits and hashes
 * are checked by this application protocol.
 */
importScripts(new URL('../../../assets/vendor/zipjs/zip-fs-native.min.js', self.location.href).href);

const APP_ID = 'HalDoMusicStudioPro';
const FORMAT_VERSION = 1;
const MAX_ARCHIVE_BYTES = 96 * 1024 * 1024;
const MAX_PROJECT_BYTES = 2 * 1024 * 1024;
const MAX_MANIFEST_BYTES = 128 * 1024;
const MAX_ASSET_BYTES = 20 * 1024 * 1024;
const MAX_ASSET_DURATION_SECONDS = 600;
const MAX_TOTAL_MEDIA_BYTES = 80 * 1024 * 1024;
const MAX_ASSETS = 200;
const cancelledRequests = new Set();

function fail(message) {
  throw new Error(message);
}

function abortError() {
  const error = new Error('ZIP-Verarbeitung wurde abgebrochen.');
  error.name = 'AbortError';
  return error;
}

function checkCancelled(requestId) {
  if (cancelledRequests.has(requestId)) throw abortError();
}

async function progressAndYield(requestId, phase, current, total, label) {
  if (requestId) self.postMessage({requestId, progress:{phase, current, total, label}});
  await new Promise(resolve => setTimeout(resolve, 0));
  checkCancelled(requestId);
}

function asString(value, label, max) {
  if (typeof value !== 'string' || !value || value.length > max) {
    fail(label + ' ist ungültig.');
  }
  return value;
}

function safeId(value) {
  return typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 100 &&
    /^[a-zA-Z0-9_-]+$/.test(value);
}

function normalizePortablePath(value) {
  return value.normalize('NFC').toLocaleLowerCase('en-US');
}

function validateProjectPayload(payload) {
  if (!payload || payload.app !== APP_ID || payload.formatVersion !== FORMAT_VERSION ||
      !payload.project || typeof payload.project !== 'object' || Array.isArray(payload.project)) {
    fail('Projektdatei hat ein unbekanntes HalDo-Format.');
  }
  const assets = payload.project.audioAssets;
  const clips = payload.project.audioClips;
  if (!Array.isArray(assets) || !Array.isArray(clips) ||
      assets.length > MAX_ASSETS || clips.length > 64) {
    fail('Projekt enthält ungültige Audio-Listen.');
  }
  const ids = new Set();
  for (const asset of assets) {
    if (!asset || !safeId(asset.id)) fail('Projekt enthält eine ungültige Audio-ID.');
    if (ids.has(asset.id)) fail('Projekt enthält doppelte Audio-IDs.');
    ids.add(asset.id);
  }
  for (const clip of clips) {
    if (!clip || typeof clip.id !== 'string' || !ids.has(clip.assetId)) {
      fail('Ein Audio-Clip verweist auf eine nicht vorhandene Audio-Datei.');
    }
  }
  return assets;
}

async function sha256(blob) {
  const bytes = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function makeManifestAsset(asset, index, checksum) {
  return {
    id: asset.id,
    path: 'media/' + String(index + 1).padStart(6, '0') + '.bin',
    name: asString(asset.name, 'Audio-Dateiname', 180),
    mimeType: asString(asset.type || 'application/octet-stream', 'Audio-MIME-Typ', 100),
    bytes: asset.size,
    duration: asset.duration,
    channels: asset.channels,
    sampleRate: asset.sampleRate,
    sha256: checksum
  };
}

function validateAssetMetadata(asset) {
  if (!asset || !safeId(asset.id)) fail('Audio-ID ist ungültig.');
  if (typeof asset.size !== 'number' || !Number.isInteger(asset.size) ||
      asset.size < 44 || asset.size > MAX_ASSET_BYTES) {
    fail('Audio-Dateigröße überschreitet das Limit von 20 MiB oder ist ungültig.');
  }
  if (typeof asset.duration !== 'number' || !Number.isFinite(asset.duration) ||
      asset.duration <= 0 || asset.duration > MAX_ASSET_DURATION_SECONDS) {
    fail('Audio-Dauer muss größer 0 und höchstens 600 Sekunden (10 Minuten) sein.');
  }
  if (typeof asset.channels !== 'number' || !Number.isInteger(asset.channels) ||
      asset.channels < 1 || asset.channels > 8) fail('Audio-Kanalanzahl ist ungültig.');
  if (typeof asset.sampleRate !== 'number' || !Number.isFinite(asset.sampleRate) ||
      asset.sampleRate < 8000 || asset.sampleRate > 384000) fail('Audio-Samplerate ist ungültig.');
  asString(asset.name, 'Audio-Dateiname', 180);
  asString(asset.type || 'application/octet-stream', 'Audio-MIME-Typ', 100);
}

async function writeProjectPackage(payload, sourceAssets, requestId) {
  const projectAssets = validateProjectPayload(payload);
  if (!Array.isArray(sourceAssets) || sourceAssets.length !== projectAssets.length ||
      sourceAssets.length > MAX_ASSETS) {
    fail('Die Anzahl der Audio-Dateien passt nicht zum Projekt.');
  }

  let totalBytes = 0;
  const manifestAssets = [];
  const zipAssets = [];
  const seen = new Set();

  for (let index = 0; index < sourceAssets.length; index++) {
    checkCancelled(requestId);
    const source = sourceAssets[index];
    const projectAsset = projectAssets.find(item => item.id === source.id);
    if (!projectAsset || seen.has(source.id)) fail('Audio-ID fehlt oder ist doppelt.');
    seen.add(source.id);
    validateAssetMetadata(source);
    if (projectAsset.name !== source.name || Number(projectAsset.size) !== source.size ||
        String(projectAsset.type || 'application/octet-stream') !== String(source.type || 'application/octet-stream')) {
      fail('Audio-Metadaten stimmen nicht mit dem Projekt überein: ' + source.name);
    }
    if (!(source.blob instanceof Blob) || source.blob.size !== source.size) {
      fail('Audio-Datei fehlt oder hat eine falsche Größe: ' + source.name);
    }
    totalBytes += source.size;
    if (totalBytes > MAX_TOTAL_MEDIA_BYTES) fail('Das Projekt überschreitet 80 MiB Audio-Gesamtgröße.');

    const checksum = await sha256(source.blob);
    checkCancelled(requestId);
    const manifestAsset = makeManifestAsset(source, index, checksum);
    manifestAssets.push(manifestAsset);
    zipAssets.push({
      path: manifestAsset.path,
      blob: source.blob
    });
  }

  const projectBlob = new Blob([JSON.stringify(payload)], {type:'application/json'});
  if (projectBlob.size > MAX_PROJECT_BYTES) fail('Projekt-Metadaten überschreiten 2 MiB.');

  const manifest = {
    formatVersion: FORMAT_VERSION,
    app: APP_ID,
    projectFormatVersion: FORMAT_VERSION,
    projectPath: 'project/project.json',
    mediaCount: manifestAssets.length,
    totalMediaBytes: totalBytes,
    assets: manifestAssets
  };
  const manifestBlob = new Blob([JSON.stringify(manifest)], {type:'application/json'});
  if (manifestBlob.size > MAX_MANIFEST_BYTES) fail('ZIP-Manifest überschreitet 128 KiB.');

  const api = self.zip;
  if (!api || typeof api.ZipWriter !== 'function' ||
      typeof api.createSyncAccessHandleTempStream !== 'function') {
    fail('Lokale ZIP-Bibliothek oder OPFS-Unterstützung ist nicht verfügbar.');
  }
  if (typeof navigator.storage?.getDirectory !== 'function' ||
      typeof FileSystemSyncAccessHandle === 'undefined') {
    fail('OPFS ist in diesem Browser-Worker nicht verfügbar.');
  }

  const tempDirectoryName = '.haldo-music-project-zip-' +
    String(requestId || 'request').replace(/[^a-zA-Z0-9_-]/g, '').slice(-80);
  const tempFactory = api.createSyncAccessHandleTempStream({
    thresholdBytes: 256 * 1024,
    directoryName: tempDirectoryName
  });
  const tempStreams = [];
  const output = new api.BlobWriter('application/zip');
  let tempStreamsCreated = 0;
  const writer = new api.ZipWriter(output, {
    useWebWorkers: false,
    zip64: true,
    level: 0,
    bufferedWrite: true,
    createTempStream() {
      tempStreamsCreated++;
      const stream = tempFactory();
      tempStreams.push(stream);
      return stream;
    }
  });

  let archive;
  let operationError = null;
  let cleanupError = null;
  try {
    checkCancelled(requestId);
    await writer.add('manifest.json', new api.BlobReader(manifestBlob));
    await progressAndYield(requestId, 'export-entry', 1, sourceAssets.length + 2, 'Manifest');
    await writer.add('project/project.json', new api.BlobReader(projectBlob));
    await progressAndYield(requestId, 'export-entry', 2, sourceAssets.length + 2, 'Projektdatei');
    for (let index = 0; index < zipAssets.length; index++) {
      checkCancelled(requestId);
      const asset = zipAssets[index];
      await writer.add(asset.path, new api.BlobReader(asset.blob));
      await progressAndYield(requestId, 'export-media', index + 1, zipAssets.length, asset.path);
    }
    checkCancelled(requestId);
    archive = await writer.close();
    checkCancelled(requestId);
  } catch (error) {
    operationError = error;
    try { await writer.close(); } catch (_) {}
  } finally {
    for (const stream of tempStreams) {
      if (stream && typeof stream.dispose === 'function') {
        try { await stream.dispose(); } catch (error) { cleanupError = cleanupError || error; }
      }
    }
    try {
      const root = await navigator.storage.getDirectory();
      await root.removeEntry(tempDirectoryName, {recursive:true});
    } catch (error) {
      if (!error || error.name !== 'NotFoundError') cleanupError = cleanupError || error;
    }
  }

  if (operationError) {
    if (cleanupError) operationError.message += ' OPFS-Aufräumfehler: ' + String(cleanupError.message || cleanupError);
    throw operationError;
  }
  if (cleanupError) {
    throw new Error('OPFS-Zwischendateien konnten nicht vollständig bereinigt werden: ' +
      String(cleanupError.message || cleanupError));
  }
  if (!(archive instanceof Blob) || archive.size < 22 || archive.size > MAX_ARCHIVE_BYTES) {
    fail('Erstelltes ZIP-Archiv hat eine ungültige Größe.');
  }
  const signature = new Uint8Array(await archive.slice(0, 4).arrayBuffer());
  if (signature[0] !== 0x50 || signature[1] !== 0x4b ||
      signature[2] !== 0x03 || signature[3] !== 0x04) {
    fail('Erstelltes Archiv besitzt keine gültige ZIP-Signatur.');
  }

  return {
    archive,
    report: {
      archiveBytes: archive.size,
      projectBytes: projectBlob.size,
      mediaBytes: totalBytes,
      mediaCount: sourceAssets.length,
      tempStreamsCreated,
      formatVersion: FORMAT_VERSION
    }
  };
}

async function readEntryBlob(entry, maxBytes, label, requestId) {
  if (!entry || !Number.isInteger(entry.uncompressedSize) ||
      entry.uncompressedSize < 0 || entry.uncompressedSize > maxBytes) {
    fail(label + ' überschreitet das erlaubte Größenlimit.');
  }
  let actualBytes = 0;
  const transform = new TransformStream({
    transform(chunk, controller) {
      checkCancelled(requestId);
      actualBytes += chunk.byteLength;
      if (actualBytes > maxBytes) {
        fail(label + ' überschreitet das tatsächliche Dekompressionslimit.');
      }
      controller.enqueue(chunk);
    }
  });
  const blobPromise = new Response(transform.readable).blob();
  const dataPromise = entry.getData(transform.writable, {checkCrc32:true});
  const [, blob] = await Promise.all([dataPromise, blobPromise]);
  checkCancelled(requestId);
  if (actualBytes !== entry.uncompressedSize || blob.size !== actualBytes) {
    fail(label + ' hat eine abweichende entpackte Größe.');
  }
  return blob;
}

function checkManifestAsset(asset, projectAsset, index) {
  if (!asset || !safeId(asset.id)) fail('Manifest enthält eine ungültige Audio-ID.');
  if (!projectAsset || projectAsset.id !== asset.id) fail('Manifest und Projekt haben unterschiedliche Audio-IDs.');
  const expectedPath = 'media/' + String(index + 1).padStart(6, '0') + '.bin';
  if (asset.path !== expectedPath) fail('Audio-Pfad im Manifest ist ungültig.');
  if (typeof asset.bytes !== 'number' || !Number.isInteger(asset.bytes) ||
      asset.bytes < 44 || asset.bytes > MAX_ASSET_BYTES) fail('Audio-Dateigröße im Manifest ist ungültig.');
  if (typeof asset.duration !== 'number' || !Number.isFinite(asset.duration) ||
      asset.duration <= 0 || asset.duration > MAX_ASSET_DURATION_SECONDS) fail('Audio-Dauer im Manifest ist ungültig (maximal 600 Sekunden).');
  if (typeof asset.channels !== 'number' || !Number.isInteger(asset.channels) ||
      asset.channels < 1 || asset.channels > 8) fail('Audio-Kanalanzahl im Manifest ist ungültig.');
  if (typeof asset.sampleRate !== 'number' || !Number.isFinite(asset.sampleRate) ||
      asset.sampleRate < 8000 || asset.sampleRate > 384000) fail('Audio-Samplerate im Manifest ist ungültig.');
  if (!/^[a-f0-9]{64}$/.test(asset.sha256 || '')) fail('Audio-Prüfsumme im Manifest ist ungültig.');
  if (asset.name !== projectAsset.name || asset.bytes !== Number(projectAsset.size) ||
      asset.mimeType !== String(projectAsset.type || 'application/octet-stream')) {
    fail('Audio-Metadaten in ZIP und Projekt stimmen nicht überein.');
  }
}

async function readProjectPackage(file, requestId) {
  if (!(file instanceof Blob) || file.size < 22 || file.size > MAX_ARCHIVE_BYTES) {
    fail('ZIP-Datei fehlt, ist beschädigt oder überschreitet 96 MiB.');
  }
  const api = self.zip;
  if (!api || typeof api.ZipReader !== 'function') fail('Lokale ZIP-Bibliothek ist nicht verfügbar.');

  const reader = new api.ZipReader(new api.BlobReader(file), {
    useWebWorkers: false,
    strictness: 'strict',
    checkCrc32: true,
    checkOverlappingEntry: true
  });

  try {
    const entries = await reader.getEntries();
    checkCancelled(requestId);
    if (entries.length < 2 || entries.length > MAX_ASSETS + 2) {
      fail('ZIP-Archiv hat eine ungültige Anzahl an Einträgen.');
    }
    const byName = new Map();
    const portableNames = new Set();
    for (const entry of entries) {
      const name = entry.filename;
      if (typeof name !== 'string' || !name || name.startsWith('/') ||
          /^[a-zA-Z]:/.test(name) || name.includes('\\') ||
          name.split('/').some(part => part === '..' || part === '.' || part === '')) {
        fail('ZIP enthält einen unsicheren Dateipfad.');
      }
      const portableName = normalizePortablePath(name);
      if (portableNames.has(portableName) || byName.has(name)) {
        fail('ZIP enthält doppelte oder kollidierende Dateinamen.');
      }
      portableNames.add(portableName);
      byName.set(name, entry);
    }

    const manifestEntry = byName.get('manifest.json');
    const projectEntry = byName.get('project/project.json');
    if (!manifestEntry || !projectEntry) fail('ZIP-Manifest oder Projektdatei fehlt.');
    const manifestBlob = await readEntryBlob(manifestEntry, MAX_MANIFEST_BYTES, 'Manifest', requestId);
    checkCancelled(requestId);
    const manifest = JSON.parse(await manifestBlob.text());
    if (!manifest || manifest.app !== APP_ID || manifest.formatVersion !== FORMAT_VERSION ||
        manifest.projectFormatVersion !== FORMAT_VERSION ||
        manifest.projectPath !== 'project/project.json' ||
        !Array.isArray(manifest.assets) || manifest.assets.length > MAX_ASSETS ||
        manifest.mediaCount !== manifest.assets.length) {
      fail('ZIP-Manifest hat ein unbekanntes Format.');
    }
    if (entries.length !== manifest.assets.length + 2) {
      fail('ZIP enthält fehlende oder zusätzliche Dateien.');
    }

    const projectBlob = await readEntryBlob(projectEntry, MAX_PROJECT_BYTES, 'Projektdatei', requestId);
    checkCancelled(requestId);
    const projectPayload = JSON.parse(await projectBlob.text());
    const projectAssets = validateProjectPayload(projectPayload);
    if (projectAssets.length !== manifest.assets.length) {
      fail('Anzahl der Audio-Dateien passt nicht zum Projekt.');
    }

    const uniqueIds = new Set();
    let totalBytes = 0;
    const restoredAssets = [];
    for (let index = 0; index < manifest.assets.length; index++) {
      checkCancelled(requestId);
      const asset = manifest.assets[index];
      const projectAsset = projectAssets.find(item => item.id === asset.id);
      if (uniqueIds.has(asset.id)) fail('Manifest enthält doppelte Audio-IDs.');
      uniqueIds.add(asset.id);
      checkManifestAsset(asset, projectAsset, index);
      totalBytes += asset.bytes;
      if (totalBytes > MAX_TOTAL_MEDIA_BYTES) fail('ZIP überschreitet 80 MiB Audio-Gesamtgröße.');
      const entry = byName.get(asset.path);
      if (!entry) fail('Audio-Datei fehlt im ZIP: ' + asset.name);
      if (entry.uncompressedSize !== asset.bytes) fail('Audio-Eintrag hat eine falsche deklarierte Größe.');
      const blob = await readEntryBlob(entry, MAX_ASSET_BYTES, 'Audio-Datei ' + asset.name, requestId);
      if (blob.size !== asset.bytes) fail('Audio-Datei hat eine falsche tatsächliche Größe.');
      const checksum = await sha256(blob);
      checkCancelled(requestId);
      if (checksum !== asset.sha256) fail('Audio-Prüfsumme stimmt nicht: ' + asset.name);
      restoredAssets.push({
        id: asset.id,
        name: asset.name,
        type: asset.mimeType,
        size: asset.bytes,
        duration: asset.duration,
        channels: asset.channels,
        sampleRate: asset.sampleRate,
        checksum: asset.sha256,
        blob
      });
      await progressAndYield(requestId, 'import-media', index + 1, manifest.assets.length, asset.name);
    }
    checkCancelled(requestId);
    if (totalBytes !== manifest.totalMediaBytes) fail('Gesamtgröße im Manifest stimmt nicht.');
    return {
      projectPayload,
      assets: restoredAssets,
      report: {
        archiveBytes: file.size,
        projectBytes: projectBlob.size,
        mediaBytes: totalBytes,
        mediaCount: restoredAssets.length,
        entryCount: entries.length
      }
    };
  } finally {
    try { await reader.close(); } catch (_) {}
  }
}

self.onmessage = async function(event) {
  const message = event.data || {};
  const requestId = message.requestId;
  if (message.type === 'cancel') {
    if (requestId) cancelledRequests.add(requestId);
    return;
  }
  try {
    let result;
    if (message.type === 'export') {
      result = await writeProjectPackage(message.payload, message.assets, requestId);
    } else if (message.type === 'import') {
      result = await readProjectPackage(message.file, requestId);
    } else {
      fail('Unbekannter ZIP-Worker-Befehl.');
    }
    checkCancelled(requestId);
    self.postMessage({requestId, success:true, result});
  } catch (error) {
    self.postMessage({requestId, success:false, error:String(error && error.message || error), errorName:String(error && error.name || 'Error')});
  } finally {
    cancelledRequests.delete(requestId);
  }
};
