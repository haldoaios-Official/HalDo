import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const bundlePath = path.resolve(ROOT, 'assets/vendor/zipjs/zip-fs-native.min.js');
const licensePath = path.resolve(ROOT, 'assets/vendor/zipjs/LICENSE');
const workerPath = path.resolve(ROOT, 'scripts/zip-js-vendored-opfs-worker.js');
const bundle = await fs.readFile(bundlePath);
const license = await fs.readFile(licensePath);

function gitBlobSha(bytes) {
  return createHash('sha1')
    .update(Buffer.from('blob ' + bytes.length + '\0', 'utf8'))
    .update(bytes)
    .digest('hex');
}

assert.equal(
  gitBlobSha(bundle),
  'a07474037f36dda19c7361442c3dd8ac890e4924',
  'Vendored zip.js bundle differs from the upstream v2.25.1 source blob.'
);
assert.equal(
  gitBlobSha(license),
  'c4fd485e3d1084008e5dbdd540a05384525c9858',
  'Vendored LICENSE differs from the upstream v2.25.1 license file.'
);
assert.match(license.toString('utf8'), /BSD 3-Clause License/);

const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
    if (pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><meta charset="utf-8"><title>HalDo vendored ZIP smoke test</title><script src="/assets/vendor/zipjs/zip-fs-native.min.js"></script>');
      return;
    }
    if (pathname === '/assets/vendor/zipjs/zip-fs-native.min.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(bundle);
      return;
    }
    if (pathname === '/scripts/zip-js-vendored-opfs-worker.js') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(await fs.readFile(workerPath));
      return;
    }
    res.writeHead(404).end();
  } catch {
    res.writeHead(500).end();
  }
});

let address;
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
address = server.address();

let browser;
try {
  browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader']
  });
  const page = await browser.newPage();
  const pageErrors = [];
  const requestOrigins = new Set();
  page.on('pageerror', error => pageErrors.push(error.message));
  page.on('request', request => {
    try { requestOrigins.add(new URL(request.url()).origin); } catch {}
  });

  await page.goto('http://127.0.0.1:' + address.port + '/', { waitUntil: 'load' });
  const pageApi = await page.evaluate(() => ({
    exists: !!window.zip,
    zipWriter: typeof window.zip?.ZipWriter,
    zipReader: typeof window.zip?.ZipReader,
    blobReader: typeof window.zip?.BlobReader,
    blobWriter: typeof window.zip?.BlobWriter,
    opfsSyncHelper: typeof window.zip?.createSyncAccessHandleTempStream
  }));
  assert.deepEqual(pageApi, {
    exists: true,
    zipWriter: 'function',
    zipReader: 'function',
    blobReader: 'function',
    blobWriter: 'function',
    opfsSyncHelper: 'function'
  }, 'Vendored UMD bundle must expose the expected ZIP and OPFS helper APIs.');

  const outcome = await page.evaluate(async () => {
    const hash = data => {
      let value = 2166136261;
      for (let i = 0; i < data.length; i++) {
        value ^= data[i];
        value = Math.imul(value, 16777619) >>> 0;
      }
      return value >>> 0;
    };
    const sources = [];
    for (let index = 0; index < 3; index++) {
      const data = new Uint8Array(256 * 1024);
      for (let offset = 0; offset < data.length; offset += 65536) {
        crypto.getRandomValues(data.subarray(offset, Math.min(offset + 65536, data.length)));
      }
      sources.push({
        path: 'media/vendor-audio-' + (index + 1) + '.wav',
        blob: new Blob([data], { type: 'audio/wav' }),
        bytes: data.byteLength,
        checksum: hash(data)
      });
    }
    window.__haldoVendoredZipSources = sources;
    const totalSourceBytes = sources.reduce((sum, item) => sum + item.bytes, 0);
    const worker = new Worker('/scripts/zip-js-vendored-opfs-worker.js');
    try {
      const result = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Vendored ZIP worker timed out.')), 60000);
        worker.onmessage = event => {
          clearTimeout(timeout);
          resolve(event.data);
        };
        worker.onerror = event => {
          clearTimeout(timeout);
          reject(new Error(event.message || 'Vendored ZIP worker failed.'));
        };
        worker.postMessage({ assets: sources, totalSourceBytes });
      });
      if (!result?.success) {
        throw new Error('Vendored ZIP worker rejected: ' + (result?.error || 'unknown error') +
          '; OPFS=' + result?.opfsAvailable +
          '; SyncAccessHandle=' + result?.syncAccessHandleAvailable +
          '; bundleAPI=' + result?.bundleApiAvailable);
      }
      if (!(result.archive instanceof Blob) || result.archive.size !== result.report.archiveBytes) {
        throw new Error('Vendored worker did not return the archive Blob.');
      }
      const signature = Array.from(new Uint8Array(await result.archive.slice(0, 4).arrayBuffer()));
      if (signature.join(',') !== '80,75,3,4') throw new Error('Vendored ZIP signature mismatch.');
      if (result.report.restoredBytes !== totalSourceBytes) throw new Error('Vendored ZIP readback byte count mismatch.');
      return {
        report: result.report,
        signature,
        sourceBytes: totalSourceBytes,
        archiveBytes: result.archive.size
      };
    } finally {
      worker.terminate();
    }
  });

  const cleanup = await page.evaluate(async () => {
    const root = await navigator.storage.getDirectory();
    const directoryName = '.haldo-zipjs-vendor-test';
    let remaining = [];
    try {
      const directory = await root.getDirectoryHandle(directoryName);
      for await (const [name] of directory.entries()) remaining.push(name);
      for (const name of remaining) await directory.removeEntry(name, { recursive: true });
      await root.removeEntry(directoryName, { recursive: true });
    } catch (error) {
      if (error?.name !== 'NotFoundError') throw error;
    }
    delete window.__haldoVendoredZipSources;
    return { remainingBeforeCleanup: remaining };
  });

  assert.ok(outcome.report.tempStreamsCreated > 0, 'Vendored bundle did not exercise OPFS temp streams.');
  assert.equal(outcome.report.workerType, 'classic-dedicated');
  assert.equal(outcome.report.bundleVersion, '2.25.1');
  assert.deepEqual(outcome.signature, [0x50, 0x4b, 0x03, 0x04]);
  assert.deepEqual(cleanup.remainingBeforeCleanup, [], 'Vendored OPFS temporary files were not cleaned up.');
  assert.deepEqual(pageErrors, [], 'Vendored bundle/worker produced browser page errors.');
  assert.deepEqual(Array.from(requestOrigins), ['http://127.0.0.1:' + address.port],
    'Vendored ZIP test must not load a CDN or any external-origin asset.');

  console.log('HalDo vendored zip.js browser test: 7 assertion groups passed (upstream Git blob SHA, BSD license, UMD API, classic dedicated worker, local OPFS staging, byte-exact archive readback, OPFS cleanup and no CDN). Details: ' + JSON.stringify({
    ...outcome,
    cleanup,
    requestOrigins: Array.from(requestOrigins)
  }));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
