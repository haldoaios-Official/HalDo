import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const packageRoot = path.resolve(ROOT, 'node_modules/web-jszipp');
const packageInfo = JSON.parse(await fs.readFile(path.join(packageRoot, 'package.json'), 'utf8'));
assert.equal(packageInfo.version, '1.0.8', 'Der Browser-Test muss exakt web-jszipp@1.0.8 verwenden.');

const entryPath = fileURLToPath(import.meta.resolve('web-jszipp'));
const relativeEntry = path.relative(packageRoot, entryPath).split(path.sep).join('/');
assert.ok(relativeEntry && !relativeEntry.startsWith('../'), 'ESM-Einstieg muss innerhalb des gepinnten Pakets liegen.');

const mime = file => file.endsWith('.mjs') || file.endsWith('.js')
  ? 'text/javascript; charset=utf-8'
  : file.endsWith('.json') ? 'application/json; charset=utf-8' : 'application/octet-stream';

const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
    if (pathname === '/') {
      res.writeHead(200, {'Content-Type':'text/html; charset=utf-8'});
      res.end('<!doctype html><html><head><meta charset="utf-8"></head><body>HalDo ZIP browser fixture</body></html>');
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
    res.writeHead(200, {'Content-Type':mime(requested), 'Cache-Control':'no-store'});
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
  await page.goto('http://127.0.0.1:' + address.port + '/', {waitUntil:'domcontentloaded'});

  const outcome = await page.evaluate(async moduleUrl => {
    const { ZipWriter, openZip } = await import(moduleUrl);
    const source = Uint8Array.from({length: 32768}, (_, i) => (i * 17 + 29) & 0xff);
    const writer = new ZipWriter({outputAs:'blob'});
    await writer.add({path:'media/Êzîdî-音声.wav', data:source});
    await writer.add({path:'project/manifest.json', data:JSON.stringify({formatVersion:1, assetId:'browser-audio-001'})});
    const archive = await writer.close();
    if (!(archive instanceof Blob) || archive.size < 22) throw new Error('Browser writer did not return a non-empty ZIP Blob.');
    const signature = new Uint8Array(await archive.slice(0, 4).arrayBuffer());
    if (signature[0] !== 0x50 || signature[1] !== 0x4b || signature[2] !== 0x03 || signature[3] !== 0x04) {
      throw new Error('ZIP local-file signature is invalid.');
    }

    const zip = await openZip(archive, {
      pathMode:'strict-package',
      maxArchiveSize:1024 * 1024,
      maxEntrySize:64 * 1024
    });
    let restored;
    let manifest;
    try {
      const audio = zip.get('media/Êzîdî-音声.wav');
      if (!audio) throw new Error('Unicode audio entry is missing.');
      restored = await audio.bytes();
      const manifestEntry = zip.get('project/manifest.json');
      if (!manifestEntry) throw new Error('Manifest entry is missing.');
      manifest = JSON.parse(await manifestEntry.text());
    } finally {
      await zip.close();
    }
    if (restored.byteLength !== source.byteLength) throw new Error('Audio byte length changed.');
    for (let i = 0; i < source.length; i++) {
      if (source[i] !== restored[i]) throw new Error('Audio payload differs at byte ' + i);
    }
    if (manifest.formatVersion !== 1 || manifest.assetId !== 'browser-audio-001') {
      throw new Error('Manifest content changed.');
    }

    let invalidRejected = false;
    try {
      await openZip(new Blob([new Uint8Array([0,1,2,3,4])]), {
        pathMode:'strict-package', maxArchiveSize:1024, maxEntrySize:512
      });
    } catch { invalidRejected = true; }
    if (!invalidRejected) throw new Error('Invalid ZIP data was accepted.');

    const capped = await openZip(archive, {
      pathMode:'strict-package', maxArchiveSize:1024 * 1024, maxEntrySize:512
    });
    let capRejected = false;
    try {
      await capped.get('media/Êzîdî-音声.wav').bytes();
    } catch { capRejected = true; }
    finally { await capped.close(); }
    if (!capRejected) throw new Error('Entry decompression limit was not enforced.');

    const unsafeWriter = new ZipWriter({outputAs:'blob', pathMode:'unsafe'});
    await unsafeWriter.add({path:'../outside.txt', data:'must not escape'});
    const unsafeArchive = await unsafeWriter.close();
    let traversalRejected = false;
    try {
      await openZip(unsafeArchive, {
        pathMode:'strict-package', maxArchiveSize:1024 * 1024, maxEntrySize:1024
      });
    } catch { traversalRejected = true; }
    if (!traversalRejected) throw new Error('Strict package reader accepted a traversal path.');

    return {
      archiveBytes:archive.size,
      sourceBytes:source.byteLength,
      unicodePath:'media/Êzîdî-音声.wav',
      manifest:manifest.assetId,
      invalidRejected,
      capRejected,
      traversalRejected,
      browserApis:{
        blob:typeof Blob === 'function',
        streams:typeof ReadableStream === 'function',
        decompression:typeof DecompressionStream === 'function'
      }
    };
  }, '/vendor/' + relativeEntry);

  assert.deepEqual(outcome.browserApis, {blob:true, streams:true, decompression:true});
  assert.equal(outcome.sourceBytes, 32768);
  assert.equal(outcome.manifest, 'browser-audio-001');
  assert.equal(outcome.invalidRejected, true);
  assert.equal(outcome.capRejected, true);
  assert.equal(outcome.traversalRejected, true);
  assert.deepEqual(pageErrors, [], 'Browser ESM import must not produce page errors.');

  console.log('JSZipp Chromium browser test: 8 assertions passed; ESM import, Blob write/read, deflate roundtrip, Unicode path, manifest, byte-exact audio, invalid archive, entry-size cap and traversal rejection. Details: ' + JSON.stringify(outcome));
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
