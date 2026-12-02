import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const packageRoot = path.resolve(ROOT, 'node_modules/@zip.js/zip.js');
const packageInfo = JSON.parse(await fs.readFile(path.join(packageRoot, 'package.json'), 'utf8'));
assert.equal(packageInfo.version, '2.25.1', 'Browser comparison must use the exact @zip.js/zip.js@2.25.1 package.');

const entryPath = fileURLToPath(import.meta.resolve('@zip.js/zip.js/index-native.js'));
const relativeEntry = path.relative(packageRoot, entryPath).split(path.sep).join('/');
assert.ok(relativeEntry && !relativeEntry.startsWith('../'), 'Native ESM entry must remain inside the pinned package.');

const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
    if (pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><meta charset="utf-8"><title>HalDo zip.js comparison</title>');
      return;
    }
    if (!pathname.startsWith('/vendor/')) {
      res.writeHead(404).end();
      return;
    }
    const requested = path.resolve(packageRoot, decodeURIComponent(pathname.slice('/vendor/'.length)));
    if (!requested.startsWith(packageRoot + path.sep)) {
      res.writeHead(403).end();
      return;
    }
    const bytes = await fs.readFile(requested);
    const type = requested.endsWith('.mjs') || requested.endsWith('.js')
      ? 'text/javascript; charset=utf-8'
      : requested.endsWith('.json') ? 'application/json; charset=utf-8'
      : requested.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(bytes);
  } catch {
    res.writeHead(404).end();
  }
});

let browser;
try {
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader']
  });
  const page = await browser.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('http://127.0.0.1:' + address.port + '/', { waitUntil: 'domcontentloaded' });

  const result = await page.evaluate(async moduleUrl => {
    const {
      BlobReader,
      ZipReader,
      ZipWriter
    } = await import(moduleUrl);

    const makeChecksum = () => {
      let value = 2166136261;
      return {
        update(bytes) {
          for (let i = 0; i < bytes.length; i++) {
            value ^= bytes[i];
            value = Math.imul(value, 16777619) >>> 0;
          }
        },
        digest() { return value >>> 0; }
      };
    };

    // Stream source media into a streamed ZIP output; no Uint8ArrayWriter/BlobWriter
    // is used for decompressed entry content.
    const source = new Uint8Array(256 * 1024);
    for (let offset = 0; offset < source.length; offset += 65536) {
      crypto.getRandomValues(source.subarray(offset, Math.min(offset + 65536, source.length)));
    }
    const sourceHash = makeChecksum();
    sourceHash.update(source);

    const zipOutput = new TransformStream();
    const archivePromise = new Response(zipOutput.readable).blob();
    const writer = new ZipWriter(zipOutput.writable, {
      useWebWorkers: false,
      zip64: true,
      level: 6
    });
    await writer.add('media/Êzîdî-音声.wav', new BlobReader(new Blob([source])));
    await writer.add('project/manifest.json', new BlobReader(new Blob([
      JSON.stringify({ formatVersion: 1, assetId: 'zipjs-audio-001', bytes: source.byteLength })
    ], { type: 'application/json' })));
    await writer.close();
    const archive = await archivePromise;
    if (!(archive instanceof Blob) || archive.size < 22) {
      throw new Error('Streamed ZIP writer did not produce a non-empty Blob.');
    }
    const signature = new Uint8Array(await archive.slice(0, 4).arrayBuffer());
    if (signature[0] !== 0x50 || signature[1] !== 0x4b || signature[2] !== 0x03 || signature[3] !== 0x04) {
      throw new Error('ZIP signature is invalid.');
    }

    const zip = new ZipReader(new BlobReader(archive), {
      useWebWorkers: false,
      strictness: 'strict',
      checkCrc32: true,
      checkOverlappingEntry: true
    });
    try {
      const entries = await zip.getEntries();
      const names = new Set();
      const portableNames = new Set();
      for (const entry of entries) {
        const name = entry.filename;
        if (!name || name.startsWith('/') || /^[a-zA-Z]:/.test(name) ||
            name.includes('\\') || name.split('/').some(part => part === '..' || part === '.')) {
          throw new Error('Unsafe package path rejected by HalDo policy: ' + name);
        }
        const portable = name.normalize('NFC').toLocaleLowerCase('en-US');
        if (names.has(name) || portableNames.has(portable)) {
          throw new Error('Duplicate or portable-name collision rejected: ' + name);
        }
        names.add(name);
        portableNames.add(portable);
      }

      const audioEntry = entries.find(entry => entry.filename === 'media/Êzîdî-音声.wav');
      const manifestEntry = entries.find(entry => entry.filename === 'project/manifest.json');
      if (!audioEntry || !manifestEntry) throw new Error('Required package entries are missing.');
      if (audioEntry.uncompressedSize !== source.byteLength) {
        throw new Error('Audio metadata size differs from the original payload.');
      }

      const restoredHash = makeChecksum();
      let restoredBytes = 0;
      const boundedSink = new WritableStream({
        write(chunk) {
          if (!(chunk instanceof Uint8Array)) throw new TypeError('ZIP reader emitted a non-Uint8Array chunk.');
          restoredBytes += chunk.byteLength;
          if (restoredBytes > source.byteLength) {
            throw new RangeError('Actual decompressed byte limit exceeded.');
          }
          restoredHash.update(chunk);
        }
      });
      await audioEntry.getData(boundedSink, { checkCrc32: true });
      if (restoredBytes !== source.byteLength || restoredHash.digest() !== sourceHash.digest()) {
        throw new Error('Audio stream roundtrip was not byte-exact.');
      }

      let manifestText = '';
      const manifestSink = new WritableStream({
        write(chunk) { manifestText += new TextDecoder().decode(chunk, { stream: true }); }
      });
      await manifestEntry.getData(manifestSink, { checkCrc32: true });
      const manifest = JSON.parse(manifestText);
      if (manifest.formatVersion !== 1 || manifest.assetId !== 'zipjs-audio-001' ||
          manifest.bytes !== source.byteLength) {
        throw new Error('Manifest roundtrip failed.');
      }

      // An application-owned actual-byte cap must abort even if no archive metadata
      // is trusted. The stream may emit chunks before the limit rejects the entry.
      let cappedBytes = 0;
      const cappedSink = new WritableStream({
        write(chunk) {
          cappedBytes += chunk.byteLength;
          if (cappedBytes > 1024) throw new RangeError('test decompressed-byte cap');
        }
      });
      let actualCapRejected = false;
      try {
        await audioEntry.getData(cappedSink, { checkCrc32: true });
      } catch {
        actualCapRejected = true;
      }
      if (!actualCapRejected) throw new Error('Actual decompressed-byte cap was not enforced.');

      return {
        archiveBytes: archive.size,
        sourceBytes: source.byteLength,
        restoredBytes,
        checksum: restoredHash.digest(),
        manifest: manifest.assetId,
        actualCapRejected,
        names: entries.map(entry => entry.filename),
        nativeStreams: {
          transform: typeof TransformStream === 'function',
          readable: typeof ReadableStream === 'function',
          writable: typeof WritableStream === 'function',
          compression: typeof CompressionStream === 'function'
        }
      };
    } finally {
      await zip.close();
    }
  }, '/vendor/' + relativeEntry);

  assert.equal(result.sourceBytes, 256 * 1024);
  assert.equal(result.restoredBytes, result.sourceBytes);
  assert.equal(result.manifest, 'zipjs-audio-001');
  assert.equal(result.actualCapRejected, true);
  assert.deepEqual(result.nativeStreams, {
    transform: true, readable: true, writable: true, compression: true
  });
  assert.deepEqual(pageErrors, [], 'Browser ESM import and stream roundtrip must not produce page errors.');

  console.log('zip.js Chromium comparison: 6 assertion groups passed (native ESM, TransformStream ZIP output, strict reader, byte-counted WritableStream extraction, CRC-32, manifest, actual decompression cap). Details: ' + JSON.stringify(result));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
