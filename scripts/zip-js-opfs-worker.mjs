import {
  BlobReader,
  BlobWriter,
  ZipReader,
  ZipWriter,
  createSyncAccessHandleTempStream
} from '/vendor/index-native.js';

self.addEventListener('message', async event => {
  const { assets, totalSourceBytes } = event.data || {};
  let tempStreamsCreated = 0;
  let reader;
  try {
    if (typeof navigator.storage?.getDirectory !== 'function') {
      throw new Error('OPFS navigator.storage.getDirectory() is unavailable in this worker.');
    }
    if (typeof FileSystemSyncAccessHandle === 'undefined') {
      throw new Error('FileSystemSyncAccessHandle is unavailable in this dedicated worker.');
    }
    if (!Array.isArray(assets) || !assets.length) {
      throw new Error('Worker received no media assets.');
    }

    const createOpfsTempStream = createSyncAccessHandleTempStream({
      thresholdBytes: 1024 * 1024,
      directoryName: '.haldo-zip-js-opfs-test'
    });
    const output = new BlobWriter('application/zip');
    const writer = new ZipWriter(output, {
      useWebWorkers: false,
      zip64: true,
      level: 0,
      bufferedWrite: true,
      createTempStream() {
        tempStreamsCreated++;
        return createOpfsTempStream();
      }
    });

    const manifest = new Blob([
      JSON.stringify({
        formatVersion: 1,
        totalSourceBytes,
        assets: assets.map(asset => ({
          path: asset.path,
          bytes: asset.bytes,
          checksum: asset.checksum
        }))
      })
    ], { type: 'application/json' });

    // Queue entries concurrently so zip.js uses bufferedWrite and the configured
    // OPFS temp-stream factory is actually exercised for larger entry payloads.
    await Promise.all([
      ...assets.map(asset => writer.add(asset.path, new BlobReader(asset.blob))),
      writer.add('project/manifest.json', new BlobReader(manifest))
    ]);
    const archive = await writer.close();

    reader = new ZipReader(new BlobReader(archive), {
      useWebWorkers: false,
      strictness: 'strict',
      checkCrc32: true,
      checkOverlappingEntry: true
    });
    const entries = await reader.getEntries();
    const seen = new Set();
    const portable = new Set();
    for (const entry of entries) {
      const name = entry.filename;
      if (!name || name.startsWith('/') || /^[a-zA-Z]:/.test(name) ||
          name.includes('\\') || name.split('/').some(part => part === '..' || part === '.')) {
        throw new Error('Unsafe path in generated archive: ' + name);
      }
      const folded = name.normalize('NFC').toLocaleLowerCase('en-US');
      if (seen.has(name) || portable.has(folded)) {
        throw new Error('Duplicate or normalization collision in generated archive: ' + name);
      }
      seen.add(name);
      portable.add(folded);
    }

    let restoredBytes = 0;
    for (const asset of assets) {
      const entry = entries.find(item => item.filename === asset.path);
      if (!entry || entry.uncompressedSize !== asset.bytes) {
        throw new Error('Media entry metadata mismatch: ' + asset.path);
      }
      let count = 0;
      let hash = 2166136261;
      const sink = new WritableStream({
        write(chunk) {
          count += chunk.byteLength;
          if (count > asset.bytes) {
            throw new RangeError('Actual decompressed byte cap exceeded: ' + asset.path);
          }
          for (let i = 0; i < chunk.length; i++) {
            hash ^= chunk[i];
            hash = Math.imul(hash, 16777619) >>> 0;
          }
        }
      });
      await entry.getData(sink, { checkCrc32: true });
      if (count !== asset.bytes || (hash >>> 0) !== asset.checksum) {
        throw new Error('Restored payload checksum mismatch: ' + asset.path);
      }
      restoredBytes += count;
    }

    const manifestEntry = entries.find(item => item.filename === 'project/manifest.json');
    if (!manifestEntry || manifestEntry.uncompressedSize > 128 * 1024) {
      throw new Error('Manifest missing or exceeds limit.');
    }
    let text = '';
    await manifestEntry.getData(new WritableStream({
      write(chunk) { text += new TextDecoder().decode(chunk, { stream: true }); }
    }), { checkCrc32: true });
    const parsed = JSON.parse(text);
    if (parsed.formatVersion !== 1 || parsed.totalSourceBytes !== totalSourceBytes ||
        parsed.assets.length !== assets.length) {
      throw new Error('Manifest data does not match the project.');
    }

    self.postMessage({
      success: true,
      archive,
      report: {
        archiveBytes: archive.size,
        totalSourceBytes,
        restoredBytes,
        assetCount: assets.length,
        tempStreamsCreated,
        opfsAvailable: true,
        workerType: 'dedicated'
      }
    });
  } catch (error) {
    self.postMessage({
      success: false,
      error: String(error?.stack || error),
      tempStreamsCreated,
      opfsAvailable: typeof navigator.storage?.getDirectory === 'function',
      syncAccessHandleAvailable: typeof FileSystemSyncAccessHandle !== 'undefined'
    });
  } finally {
    if (reader) {
      try { await reader.close(); } catch {}
    }
  }
});
