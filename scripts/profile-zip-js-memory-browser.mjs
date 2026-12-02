import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = process.cwd();
const packageRoot = path.resolve(ROOT, 'node_modules/@zip.js/zip.js');
const packageInfo = JSON.parse(await fs.readFile(path.join(packageRoot, 'package.json'), 'utf8'));
assert.equal(packageInfo.version, '2.25.1', 'Profile must use the exact @zip.js/zip.js@2.25.1 package.');

const entryPath = fileURLToPath(import.meta.resolve('@zip.js/zip.js/index-native.js'));
const relativeEntry = path.relative(packageRoot, entryPath).split(path.sep).join('/');
assert.ok(relativeEntry && !relativeEntry.startsWith('../'), 'Native ESM entry must stay inside the pinned package.');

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
      res.end('<!doctype html><meta charset="utf-8"><title>HalDo zip.js memory profile</title>');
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
      const pageErrors = [];
      page.on('pageerror', error => pageErrors.push(error.message));
      await page.goto('http://127.0.0.1:' + address.port + '/', { waitUntil: 'domcontentloaded' });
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
            // Retry on a process transition.
          }
          await delay(30);
        }
      })();

      let outcome;
      try {
        outcome = await page.evaluate(async ({ moduleUrl, sizes }) => {
          const { BlobReader, ZipReader, ZipWriter } = await import(moduleUrl);
          const hash = () => {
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

          const sources = [];
          const records = [];
          const totalSourceBytes = sizes.reduce((sum, size) => sum + size, 0);
          for (let index = 0; index < sizes.length; index++) {
            const data = new Uint8Array(sizes[index]);
            const digest = hash();
            for (let offset = 0; offset < data.length; offset += 65536) {
              crypto.getRandomValues(data.subarray(offset, Math.min(offset + 65536, data.length)));
              digest.update(data.subarray(offset, Math.min(offset + 65536, data.length)));
            }
            sources.push(new Blob([data], { type: 'audio/wav' }));
            records.push({ bytes: data.byteLength, checksum: digest.digest() });
            // Do not retain the original Uint8Array; the source remains a Blob/File-like object.
          }

          const output = new TransformStream();
          const archivePromise = new Response(output.readable).blob();
          const writer = new ZipWriter(output.writable, {
            useWebWorkers: false,
            zip64: true,
            level: 0
          });
          const writeStarted = performance.now();
          for (let index = 0; index < sources.length; index++) {
            await writer.add(
              'media/audio-' + String(index + 1).padStart(2, '0') + '.wav',
              new BlobReader(sources[index])
            );
          }
          await writer.add(
            'project/manifest.json',
            new BlobReader(new Blob([
              JSON.stringify({ formatVersion: 1, totalSourceBytes, assets: records })
            ], { type: 'application/json' }))
          );
          await writer.close();
          const archive = await archivePromise;
          const writeMs = Math.round(performance.now() - writeStarted);
          if (!(archive instanceof Blob) || archive.size < 22) {
            throw new Error('Streamed ZIP output Blob is invalid.');
          }

          const readStarted = performance.now();
          const zip = new ZipReader(new BlobReader(archive), {
            useWebWorkers: false,
            strictness: 'strict',
            checkCrc32: true,
            checkOverlappingEntry: true
          });
          let restoredBytes = 0;
          try {
            const entries = await zip.getEntries();
            const names = new Set();
            const portableNames = new Set();
            const maxEntrySize = Math.max(...sizes);
            for (const entry of entries) {
              const name = entry.filename;
              if (!name || name.startsWith('/') || /^[a-zA-Z]:/.test(name) ||
                  name.includes('\\') || name.split('/').some(part => part === '..' || part === '.')) {
                throw new Error('Unsafe path detected: ' + name);
              }
              const portable = name.normalize('NFC').toLocaleLowerCase('en-US');
              if (names.has(name) || portableNames.has(portable)) {
                throw new Error('Duplicate/portable path collision: ' + name);
              }
              names.add(name);
              portableNames.add(portable);
              if (entry.uncompressedSize > (name.endsWith('.wav') ? maxEntrySize : 64 * 1024)) {
                throw new RangeError('Declared entry size exceeds the application limit.');
              }
            }

            for (let index = 0; index < records.length; index++) {
              const name = 'media/audio-' + String(index + 1).padStart(2, '0') + '.wav';
              const entry = entries.find(item => item.filename === name);
              if (!entry || entry.uncompressedSize !== records[index].bytes) {
                throw new Error('Entry metadata size mismatch: ' + name);
              }
              const digest = hash();
              let actualBytes = 0;
              const maxActualBytes = records[index].bytes;
              const sink = new WritableStream({
                write(chunk) {
                  actualBytes += chunk.byteLength;
                  if (actualBytes > maxActualBytes) {
                    throw new RangeError('Actual decompressed entry limit exceeded.');
                  }
                  digest.update(chunk);
                }
              });
              await entry.getData(sink, { checkCrc32: true });
              if (actualBytes !== records[index].bytes || digest.digest() !== records[index].checksum) {
                throw new Error('Streamed media checksum mismatch: ' + name);
              }
              restoredBytes += actualBytes;
            }
            const manifest = entries.find(item => item.filename === 'project/manifest.json');
            if (!manifest || manifest.uncompressedSize > 64 * 1024) {
              throw new Error('Manifest missing or too large.');
            }
            let manifestText = '';
            const manifestSink = new WritableStream({
              write(chunk) { manifestText += new TextDecoder().decode(chunk, { stream: true }); }
            });
            await manifest.getData(manifestSink, { checkCrc32: true });
            const parsed = JSON.parse(manifestText);
            if (parsed.formatVersion !== 1 || parsed.totalSourceBytes !== totalSourceBytes ||
                parsed.assets.length !== records.length) {
              throw new Error('Project manifest did not round-trip.');
            }
          } finally {
            await zip.close();
          }
          const readMs = Math.round(performance.now() - readStarted);
          if (restoredBytes !== totalSourceBytes) throw new Error('Total restored byte count mismatch.');
          return {
            totalSourceBytes,
            archiveBytes: archive.size,
            restoredBytes,
            assetCount: sources.length,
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
      assert.equal(outcome.restoredBytes, outcome.totalSourceBytes, 'Every asset must stream back at its original byte count.');
      assert.ok(sampleCount > 0, 'At least one Chromium RSS sample is required.');

      results.push({
        scenario: scenario.name,
        ...outcome,
        chromiumProcessRssBaselineMiB: Number((baseline.totalBytes / 1024 / 1024).toFixed(1)),
        chromiumProcessRssPeakMiB: Number((peakTotalBytes / 1024 / 1024).toFixed(1)),
        chromiumProcessRssPeakDeltaMiB: Number(((peakTotalBytes - baseline.totalBytes) / 1024 / 1024).toFixed(1)),
        rendererRssBaselineMiB: Number((baseline.rendererBytes / 1024 / 1024).toFixed(1)),
        rendererRssPeakMiB: Number((peakRendererBytes / 1024 / 1024).toFixed(1)),
        rendererRssPeakDeltaMiB: Number(((peakRendererBytes - baseline.rendererBytes) / 1024 / 1024).toFixed(1)),
        rendererRssFinalMiB: Number((finalSample.rendererBytes / 1024 / 1024).toFixed(1)),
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

console.log('zip.js Chromium memory profile (measurement only; no production limit asserted): ' + JSON.stringify(results));
