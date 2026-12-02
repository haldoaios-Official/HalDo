import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const packageRoot = path.resolve(ROOT, 'node_modules/web-jszipp');
const packageInfo = JSON.parse(await fs.readFile(path.join(packageRoot, 'package.json'), 'utf8'));
assert.equal(packageInfo.version, '1.0.8', 'Memory profiling must use the pinned web-jszipp@1.0.8 package.');

const entryPath = fileURLToPath(import.meta.resolve('web-jszipp'));
const relativeEntry = path.relative(packageRoot, entryPath).split(path.sep).join('/');
assert.ok(relativeEntry && !relativeEntry.startsWith('../'), 'Resolved package entry must remain inside node_modules/web-jszipp.');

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
      res.end('<!doctype html><meta charset="utf-8"><title>HalDo ZIP memory profile</title>');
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
      : requested.endsWith('.json') ? 'application/json; charset=utf-8' : 'application/octet-stream';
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
  const rssKb = output.trim().split(/\s+/).map(Number).filter(value => Number.isFinite(value) && value >= 0);
  if (!rssKb.length) return 0;
  return rssKb.reduce((sum, value) => sum + value, 0) * 1024;
}

async function chromiumRss(cdp) {
  const { processInfo } = await cdp.send('SystemInfo.getProcessInfo');
  const processes = processInfo || [];
  const allIds = processes.map(item => Number(item.id)).filter(Number.isInteger);
  const rendererIds = processes.filter(item => item.type === 'renderer')
    .map(item => Number(item.id)).filter(Number.isInteger);
  if (!allIds.length || !rendererIds.length) {
    throw new Error('Chromium did not report both browser process IDs and renderer IDs for RSS sampling.');
  }
  const totalBytes = rssSumBytes(allIds);
  const rendererBytes = rssSumBytes(rendererIds);
  if (!totalBytes || !rendererBytes) throw new Error('Could not read Chromium RSS via ps.');
  return {
    totalBytes,
    rendererBytes,
    processCount: allIds.length,
    rendererCount: rendererIds.length
  };
}

let serverAddress;
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
serverAddress = server.address();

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
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      await page.goto('http://127.0.0.1:' + serverAddress.port + '/', { waitUntil: 'domcontentloaded' });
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
            // A process can exit between CDP enumeration and ps sampling; the next sample retries.
          }
          await delay(30);
        }
      })();

      let outcome;
      try {
        outcome = await page.evaluate(async ({ moduleUrl, sizes }) => {
        const { ZipWriter, openZip } = await import(moduleUrl);
        const writer = new ZipWriter({ outputAs: 'blob' });
        const sources = [];
        const totalSourceBytes = sizes.reduce((sum, size) => sum + size, 0);
        const checksum = bytes => {
          let value = 2166136261;
          for (let i = 0; i < bytes.length; i++) {
            value ^= bytes[i];
            value = Math.imul(value, 16777619) >>> 0;
          }
          return value >>> 0;
        };
        const sourceChecksums = [];
        const writeStarted = performance.now();

        for (let index = 0; index < sizes.length; index++) {
          const source = new Uint8Array(sizes[index]);
          for (let offset = 0; offset < source.length; offset += 65536) {
            crypto.getRandomValues(source.subarray(offset, Math.min(offset + 65536, source.length)));
          }
          sources.push(source);
          sourceChecksums.push(checksum(source));
          await writer.add({
            path: 'media/audio-' + String(index + 1).padStart(2, '0') + '.wav',
            data: source,
            method: 'store'
          });
        }
        await writer.add({
          path: 'project/manifest.json',
          data: JSON.stringify({ formatVersion: 1, totalSourceBytes, assetCount: sizes.length }),
          method: 'deflate'
        });
        const archive = await writer.close();
        const writeMs = Math.round(performance.now() - writeStarted);

        const readStarted = performance.now();
        const zip = await openZip(archive, {
          pathMode: 'strict-package',
          maxArchiveSize: totalSourceBytes + 4 * 1024 * 1024,
          maxEntrySize: Math.max(...sizes) + 1
        });
        let restoredBytes = 0;
        try {
          for (let index = 0; index < sizes.length; index++) {
            const entry = zip.get('media/audio-' + String(index + 1).padStart(2, '0') + '.wav');
            if (!entry) throw new Error('Missing media entry ' + (index + 1));
            const restored = await entry.bytes();
            if (restored.byteLength !== sources[index].byteLength) throw new Error('Restored media length mismatch.');
            if (checksum(restored) !== sourceChecksums[index]) throw new Error('Restored media checksum mismatch.');
            restoredBytes += restored.byteLength;
          }
          const manifestEntry = zip.get('project/manifest.json');
          if (!manifestEntry) throw new Error('Manifest is missing.');
          const manifest = JSON.parse(await manifestEntry.text());
          if (manifest.formatVersion !== 1 || manifest.totalSourceBytes !== totalSourceBytes) {
            throw new Error('Manifest metadata mismatch.');
          }
        } finally {
          await zip.close();
        }
        const readMs = Math.round(performance.now() - readStarted);
        if (restoredBytes !== totalSourceBytes) throw new Error('Total restored payload length mismatch.');
        return {
          totalSourceBytes,
          archiveBytes: archive.size,
          restoredBytes,
          assetCount: sizes.length,
          writeMs,
          readMs
        };
        }, { moduleUrl: '/vendor/' + relativeEntry, sizes: scenario.sizes });
      } finally {
        sampling = false;
        await sampler;
      }
      const finalSample = await chromiumRss(cdp);
      assert.deepEqual(pageErrors, [], 'Memory profile must not produce browser page errors.');
      assert.equal(outcome.restoredBytes, outcome.totalSourceBytes, 'Every imported test asset must round-trip byte-exactly by checksum and length.');
      assert.ok(sampleCount > 0, 'At least one Chromium process memory sample must be recorded.');

      results.push({
        scenario: scenario.name,
        ...outcome,
        chromiumProcessRssBaselineMiB: Number((baseline.totalBytes / 1024 / 1024).toFixed(1)),
        chromiumProcessRssPeakMiB: Number((peakTotalBytes / 1024 / 1024).toFixed(1)),
        chromiumProcessRssFinalMiB: Number((finalSample.totalBytes / 1024 / 1024).toFixed(1)),
        chromiumProcessRssPeakDeltaMiB: Number(((peakTotalBytes - baseline.totalBytes) / 1024 / 1024).toFixed(1)),
        rendererRssBaselineMiB: Number((baseline.rendererBytes / 1024 / 1024).toFixed(1)),
        rendererRssPeakMiB: Number((peakRendererBytes / 1024 / 1024).toFixed(1)),
        rendererRssFinalMiB: Number((finalSample.rendererBytes / 1024 / 1024).toFixed(1)),
        rendererRssPeakDeltaMiB: Number(((peakRendererBytes - baseline.rendererBytes) / 1024 / 1024).toFixed(1)),
        maxChromeProcessCount: maxProcessCount,
        maxRendererProcessCount: maxRendererCount,
        rssSamples: sampleCount
      });
    } finally {
      if (cdp) await cdp.detach().catch(() => {});
      if (browser) await browser.close();
    }
  }
} finally {
  await new Promise(resolve => server.close(resolve));
}

console.log('JSZipp Chromium memory profile (measurement only; no production limit asserted): ' + JSON.stringify(results));
