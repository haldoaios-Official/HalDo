import assert from 'node:assert/strict';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const launcher = path.join(root, 'start-haldo-music-studio.bat');
const readinessLauncher = path.join(root, 'check-haldo-music-ai-readiness.bat');
const commandProcessor = process.env.ComSpec || 'cmd.exe';
const major = Number(process.versions.node.split('.')[0]);
assert.ok(major >= 22, 'The Windows starter requires Node.js 22 or newer.');

function run(overrides) {
  return spawnSync(commandProcessor, ['/d', '/c', 'call', launcher], {
    cwd: root,
    env: { ...process.env, ...overrides },
    encoding: 'utf8',
    windowsHide: true,
    timeout: 15_000
  });
}

const tempRoot = mkdtempSync(path.join(os.tmpdir(), 'HalDo Music AI Windows '));
const fakeAceHome = path.join(tempRoot, 'ACE Step Test Install');
mkdirSync(fakeAceHome, { recursive: true });
const fakeKey = 'HALDO-WINDOWS-STARTER-TEST-KEY-NOT-REAL';
const portableNode = path.join(tempRoot, 'portable node runtime', 'node.exe');
mkdirSync(path.dirname(portableNode), { recursive: true });
copyFileSync(process.execPath, portableNode);
const wrongNameNode = path.join(tempRoot, 'portable node runtime', 'not-node.exe');
copyFileSync(process.execPath, wrongNameNode);


const readinessPayload = {
  ok: true,
  audioReady: true,
  model: 'acestep-v15-turbo',
  llmReady: false,
  llmModelStatus: 'not_initialized',
  availableLmModels: ['acestep-5Hz-lm-0.6B'],
  supportedLmModels: ['acestep-5Hz-lm-0.6B'],
  lyricsReady: false,
  lyricsConfigured: false,
  lyricsModelStatus: 'not_configured',
  aceStep: {
    modelStatus: 'ready',
    availableModels: ['acestep-v15-turbo'],
    loadedModels: ['acestep-v15-turbo']
  }
};
let readinessRequestCount = 0;
let readinessOrigin = '';
let readinessServerReady = true;
const readinessServer = http.createServer((request, response) => {
  readinessRequestCount += 1;
  readinessOrigin = request.headers.origin || '';
  const payload = readinessServerReady
    ? readinessPayload
    : {
        ...readinessPayload,
        ok: false,
        audioReady: false,
        aceStep: {
          ...readinessPayload.aceStep,
          modelStatus: 'model_not_loaded',
          loadedModels: []
        }
      };
  response.writeHead(readinessServerReady ? 200 : 503, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': readinessOrigin,
    'Vary': 'Origin',
    'Cache-Control': 'no-store'
  });
  response.end(JSON.stringify(payload));
});
await new Promise((resolve, reject) => {
  readinessServer.once('error', reject);
  readinessServer.listen(0, '127.0.0.1', resolve);
});
const readinessAddress = readinessServer.address();
const readinessBridgeUrl = 'http://127.0.0.1:' + readinessAddress.port;

function runReadiness(overrides) {
  return spawnSync(commandProcessor, ['/d', '/c', 'call', readinessLauncher], {
    cwd: root,
    env: {
      ...process.env,
      HALDO_NODE_EXE: portableNode,
      HALDO_MUSIC_BRIDGE_URL: readinessBridgeUrl,
      HALDO_MUSIC_DIAGNOSTIC_ORIGIN: 'https://haldoaios-official.github.io',
      ...overrides
    },
    encoding: 'utf8',
    windowsHide: true,
    timeout: 15_000
  });
}

try {
  const validCuda = run({
    HALDO_NODE_EXE: portableNode,
    ACE_STEP_HOME: fakeAceHome,
    ACE_STEP_BACKEND: 'cuda',
    ACE_STEP_API_KEY: fakeKey,
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(validCuda.error, undefined, validCuda.error && validCuda.error.message);
  assert.equal(validCuda.status, 0, validCuda.stdout + '\n' + validCuda.stderr);
  assert.match(validCuda.stdout, /Windows-Starter-Vorpruefung erfolgreich/);
  assert.ok(validCuda.stdout.includes(portableNode), 'The explicit portable Node.js executable in a path with spaces must be selected and reported.');
  assert.doesNotMatch(validCuda.stdout + validCuda.stderr, new RegExp(fakeKey));

  const invalidNode = run({
    HALDO_NODE_EXE: path.join(tempRoot, 'missing portable Node', 'node.exe'),
    ACE_STEP_HOME: fakeAceHome,
    ACE_STEP_BACKEND: 'cuda',
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(invalidNode.status, 1, invalidNode.stdout + '\\n' + invalidNode.stderr);
  assert.match(invalidNode.stdout, /angegebene Node\.js-Datei wurde nicht gefunden/);

  const wrongName = run({
    HALDO_NODE_EXE: wrongNameNode,
    ACE_STEP_HOME: fakeAceHome,
    ACE_STEP_BACKEND: 'cuda',
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(wrongName.status, 1, wrongName.stdout + '\\n' + wrongName.stderr);
  assert.match(wrongName.stdout, /HALDO_NODE_EXE muss auf eine node\.exe-Datei zeigen/);


  const readinessReady = runReadiness({});
  assert.equal(readinessReady.error, undefined, readinessReady.error && readinessReady.error.message);
  assert.equal(readinessReady.status, 0, readinessReady.stdout + '\n' + readinessReady.stderr);
  assert.match(readinessReady.stdout, /Bridge: erreichbar/);
  assert.match(readinessReady.stdout, /ACE-Step \/ DiT: bereit/);
  assert.match(readinessReady.stdout, /HalDo-Musik-KI/);
  assert.equal(readinessOrigin, 'https://haldoaios-official.github.io');
  assert.equal(readinessRequestCount, 1, 'The Windows wrapper must perform one local health request.');
  assert.ok(readinessReady.stdout.includes(portableNode), 'The wrapper must use the portable Node.js executable even when its path contains spaces.');

  readinessServerReady = false;
  const readinessNotReady = runReadiness({});
  assert.equal(readinessNotReady.status, 1, readinessNotReady.stdout + '\n' + readinessNotReady.stderr);
  assert.match(readinessNotReady.stdout, /Bridge: erreichbar/);
  assert.match(readinessNotReady.stdout, /ACE-Step \/ DiT: nicht bereit/);
  assert.match(readinessNotReady.stdout, /model_not_loaded/);
  assert.equal(readinessRequestCount, 2, 'The second wrapper run must re-check the updated local model readiness.');
  pass('Windows readiness launcher: portable Node path, loopback-only health check and honest ready/not-ready exit codes.');

  const missingPortableNode = spawnSync(commandProcessor, ['/d', '/c', 'call', readinessLauncher], {
    cwd: root,
    env: {
      ...process.env,
      HALDO_NODE_EXE: path.join(tempRoot, 'missing portable Node', 'node.exe'),
      HALDO_MUSIC_BRIDGE_URL: readinessBridgeUrl
    },
    encoding: 'utf8',
    windowsHide: true,
    timeout: 15_000
  });
  assert.equal(missingPortableNode.status, 1, missingPortableNode.stdout + '\n' + missingPortableNode.stderr);
  assert.match(missingPortableNode.stdout, /portable Node\.js-Datei wurde nicht gefunden/);
  assert.equal(readinessRequestCount, 2, 'A missing portable runtime must fail before making any network request.');
  pass('Windows readiness launcher: missing portable runtime fails closed before contacting the Bridge.');

  const validRocm = run({
    ACE_STEP_HOME: fakeAceHome,
    ACE_STEP_BACKEND: 'rocm',
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(validRocm.status, 0, validRocm.stdout + '\n' + validRocm.stderr);

  const invalidBackend = run({
    ACE_STEP_HOME: fakeAceHome,
    ACE_STEP_BACKEND: 'vulkan',
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(invalidBackend.status, 3, invalidBackend.stdout + '\n' + invalidBackend.stderr);
  assert.match(invalidBackend.stdout, /cuda oder rocm/);

  const missingHome = run({
    ACE_STEP_HOME: path.join(tempRoot, 'missing ACE Step'),
    ACE_STEP_BACKEND: 'cuda',
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(missingHome.status, 2, missingHome.stdout + '\n' + missingHome.stderr);
  assert.match(missingHome.stdout, /ACE-Step-Ordner nicht gefunden/);
} finally {
  await new Promise(resolve => readinessServer.close(resolve));
  rmSync(tempRoot, { recursive: true, force: true });
}

console.log('PASS Windows Music AI startup: Node version, paths with spaces, CUDA, ROCm, invalid backend, missing install folder, secret-safe preflight and local readiness diagnostics.');
