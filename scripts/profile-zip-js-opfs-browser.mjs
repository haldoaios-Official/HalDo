import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const packageRoot = path.resolve(ROOT, 'node_modules/@zip.js/zip.js');
const packageInfo = JSON.parse(await fs.readFile(path.join(packageRoot, 'package.json'), 'utf8'));
assert.equal(packageInfo.version, '2.25.1', 'OPFS profile must use @zip.js/zip.js@2.25.1.');

const workerFile = path.resolve(ROOT, 'scripts/zip-js-opfs-worker.mjs');
const scenarios = [
  { name: 'single-10MiB', sizes: [10 * 1024 * 1024] },
  { name: 'single-20MiB', sizes: [20 * 1024 * 1024] },
  { name: 'multi-80MiB', sizes: [20 * 1024 * 1024, 20 * 1024 * 1024, 20 * 1024 * 1024, 20 * 1024 * 1024] }
];

const server = http.createServer(async (req, res) => {
  try {
    const pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname;
    if (pathname === '/') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><meta charset="utf-8"><title>HalDo zip.js OPFS profile</title>');
      return;
    }
    if (pathname === '/worker/zip-js-opfs-worker.mjs') {
      res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(await fs.readFile(workerFile));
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

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function rssSumBytes(ids) {
  if (!ids.length) return 0;
  const output = execFileSync('ps', ['-o', 'rss=', '-p', ids.join(',')], { encoding: 'utf8' });
  const values = output.trim().split(/\s+/).map(Number).filter(value => Number.isFinite(value) && value >= 0);
  return values.length ? values.reduce((sum, value) => sum + value, 0) * 1024 : 0;
}

async function chromiumRss(cdp) {
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
  const processes = processInfo || [];
  const allIds = processes.map(item => Number(item.id)).filter(Number.isInteger);
  const rendererIds = processes.filter(item => item.type === 'renderer')
    .map(item => Number(item.id)).filter(Number.isInteger);
  if (!allIds.length || !rendererIds.length) throw new Error('Chromium process/renderer IDs unavailable.');
  const totalBytes = rssSumBytes(allIds);
  const rendererBytes = rssSumBytes(rendererIds);
  if (!totalBytes || !rendererBytes) throw new Error('Chromium RSS could not be sampled.');
  return { totalBytes, rendererBytes, processCount: allIds.length, rendererCount: rendererIds.length };
}

let address;
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
address = server.address();

const results = [];
try {
  for (const scenario of scenarios) {
    let browser;
    let cdp;
    try {
      browser = await chromium.launch({
        headless: true,
        args: ['--use-gl=angle', '--use-angle=swiftshader']
      });
      const page = await browser.newPage();
      page.setDefaultTimeout(180000);
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      await page.goto('http://127.0.0.1:' + address.port + '/', { waitUntil: 'domcontentloaded' });

      // Create source Blob assets in the browser realm; never attempt to create Worker
      // or transfer browser Blob objects from this Node.js runner.
      const sourceInfo = await page.evaluate(sizes => {
        const hash = data => {
          let value = 2166136261;
          for (let i = 0; i < data.length; i++) {
            value ^= data[i];
            value = Math.imul(value, 16777619) >>> 0;
          }
          return value >>> 0;
        };
        const assets = [];
        for (let index = 0; index < sizes.length; index++) {
          const data = new Uint8Array(sizes[index]);
          for (let offset = 0; offset < data.length; offset += 65536) {
            crypto.getRandomValues(data.subarray(offset, Math.min(offset + 65536, data.length)));
          }
          assets.push({
            path: 'media/audio-' + String(index + 1).padStart(2, '0') + '.wav',
            blob: new Blob([data], { type: 'audio/wav' }),
            bytes: data.byteLength,
            checksum: hash(data)
          });
        }
        window.__haldoOpfsAssets = assets;
        return {
          totalSourceBytes: sizes.reduce((sum, size) => sum + size, 0),
          assetCount: assets.length
        };
      }, scenario.sizes);

      cdp = await browser.newBrowserCDPSession();
      const baseline = await chromiumRss(cdp);
      let peakTotalBytes = baseline.totalBytes;
      let peakRendererBytes = baseline.rendererBytes;
      let maxProcessCount = baseline.processCount;
      let maxRendererCount = baseline.rendererCount;
      let sampleCount = 0;
      let sampling = true;
      const sampler = (async () => {
        while (sampling) {
          try {
            const sample = await chromiumRss(cdp);
            peakTotalBytes = Math.max(peakTotalBytes, sample.totalBytes);
            peakRendererBytes = Math.max(peakRendererBytes, sample.rendererBytes);
            maxProcessCount = Math.max(maxProcessCount, sample.processCount);
            maxRendererCount = Math.max(maxRendererCount, sample.rendererCount);
            sampleCount++;
          } catch {
            // Retry on a Chromium process transition.
          }
          await delay(30);
        }
      })();

      let response;
      try {
        // Worker is constructed and used inside Chromium's page context. This is a
        // real dedicated worker, not a Node.js Worker shim.
        response = await page.evaluate(async () => {
          const worker = new Worker('/worker/zip-js-opfs-worker.mjs', { type: 'module' });
          try {
            const message = await new Promise((resolve, reject) => {
              const timeout = setTimeout(() => reject(new Error('OPFS worker timed out.')), 120000);
              worker.onmessage = event => {
                clearTimeout(timeout);
                resolve(event.data);
              };
              worker.onerror = event => {
                clearTimeout(timeout);
                reject(new Error(event.message || 'OPFS worker failed.'));
              };
              worker.postMessage({
                assets: window.__haldoOpfsAssets,
                totalSourceBytes: window.__haldoOpfsAssets.reduce((sum, asset) => sum + asset.bytes, 0)
              });
            });

            if (!message?.success) {
              return {
                success: false,
                error: message?.error || 'Unknown OPFS worker error.',
                opfsAvailable: message?.opfsAvailable,
                syncAccessHandleAvailable: message?.syncAccessHandleAvailable,
                tempStreamsCreated: message?.tempStreamsCreated
              };
            }
            const archive = message.archive;
            if (!(archive instanceof Blob)) throw new Error('Worker returned no ZIP Blob.');
            const signature = new Uint8Array(await archive.slice(0, 4).arrayBuffer());
            return {
              success: true,
              report: message.report,
              archiveBytes: archive.size,
              signature: Array.from(signature)
            };
          } finally {
            worker.terminate();
          }
        });
      } finally {
        sampling = false;
        await sampler;
      }

      if (!response?.success) {
        throw new Error('OPFS worker failed: ' + (response?.error || 'unknown error') +
          '; OPFS=' + response?.opfsAvailable + '; SyncAccessHandle=' + response?.syncAccessHandleAvailable +
          '; tempStreams=' + response?.tempStreamsCreated);
      }
      const opfsCleanup = await page.evaluate(async () => {
        const directoryName = '.haldo-zip-js-opfs-test';
        const root = await navigator.storage.getDirectory();
        let leftovers = [];
        try {
          const tempDirectory = await root.getDirectoryHandle(directoryName);
          for await (const [name] of tempDirectory.entries()) leftovers.push(name);
          // Clean up any leftovers even when the assertion below reports a leak.
          for (const name of leftovers) {
            await tempDirectory.removeEntry(name, { recursive: true });
          }
          await root.removeEntry(directoryName, { recursive: true });
        } catch (error) {
          if (error?.name !== 'NotFoundError') throw error;
        }
        return { directoryName, leftoverEntriesBeforeCleanup: leftovers };
      });
      assert.deepEqual(opfsCleanup.leftoverEntriesBeforeCleanup, [],
        'OPFS temp files must be removed after the ZIP writer is closed.');

      assert.ok(response.report.tempStreamsCreated > 0, 'OPFS temporary stream factory must be used at least once.');
      assert.equal(response.report.opfsAvailable, true);
      assert.equal(response.archiveBytes, response.report.archiveBytes);
      assert.deepEqual(response.signature, [0x50, 0x4b, 0x03, 0x04], 'Worker output must have a ZIP local-header signature.');
      assert.equal(response.report.restoredBytes, response.report.totalSourceBytes);
      assert.deepEqual(pageErrors, [], 'OPFS worker run must not produce browser page errors.');
      assert.ok(sampleCount > 0, 'At least one Chromium RSS sample is required.');

      const final = await chromiumRss(cdp);
      results.push({
        scenario: scenario.name,
        ...response.report,
        sourceAssetCount: sourceInfo.assetCount,
        rendererRssBaselineMiB: Number((baseline.rendererBytes / 1024 / 1024).toFixed(1)),
        rendererRssPeakMiB: Number((peakRendererBytes / 1024 / 1024).toFixed(1)),
        rendererRssPeakDeltaMiB: Number(((peakRendererBytes - baseline.rendererBytes) / 1024 / 1024).toFixed(1)),
        rendererRssFinalMiB: Number((final.rendererBytes / 1024 / 1024).toFixed(1)),
        chromiumProcessRssPeakDeltaMiB: Number(((peakTotalBytes - baseline.totalBytes) / 1024 / 1024).toFixed(1)),
        maxChromeProcessCount: maxProcessCount,
        maxRendererProcessCount: maxRendererCount,
        rssSamples: sampleCount
      });

      await page.evaluate(() => { delete window.__haldoOpfsAssets; });
    } finally {
      if (cdp) await cdp.detach().catch(() => {});
      if (browser) await browser.close();
    }
  }
} finally {
  await new Promise(resolve => server.close(resolve));
}

console.log('zip.js OPFS dedicated-worker memory profile (measurement only; no production limit asserted): ' + JSON.stringify(results));
