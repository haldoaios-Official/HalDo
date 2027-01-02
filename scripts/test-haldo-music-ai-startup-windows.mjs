import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const launcher = path.join(root, 'start-haldo-music-studio.bat');
const bridgeLauncher = path.join(root, 'start-haldo-music-ai.bat');
const readinessLauncher = path.join(root, 'check-haldo-music-ai-readiness.bat');
const commandProcessor = process.env.ComSpec || 'cmd.exe';
const major = Number(process.versions.node.split('.')[0]);
assert.ok(major >= 22, 'The Windows starter requires Node.js 22 or newer.');

function pass(message) {
  console.log('PASS ' + message);
}

const studioLauncherSource = readFileSync(launcher, 'utf8');
const aceStepLauncherSource = readFileSync(path.join(root, 'start-acestep-ai.bat'), 'utf8');
const cpuApiBootstrapSource = readFileSync(path.join(root, 'tools', 'haldo-music-ai-bridge', 'haldo-acestep-cpu-dionly-api.py'), 'utf8');
const cpuModelDownloaderSource = readFileSync(path.join(root, 'scripts', 'download-haldo-acestep-cpu-core-models.py'), 'utf8');
assert.match(studioLauncherSource, /Backend \[cuda\/rocm\/cpu\]/);
assert.match(aceStepLauncherSource, /ACESTEP_DEVICE=cpu/);
assert.match(aceStepLauncherSource, /ACESTEP_LM_BACKEND=pt/);
assert.match(aceStepLauncherSource, /ACESTEP_INIT_LLM=false/);
assert.match(aceStepLauncherSource, /haldo-acestep-cpu-dionly-api\.py/);
assert.match(cpuApiBootstrapSource, /MAIN_MODEL_COMPONENTS = \[/);
assert.match(cpuApiBootstrapSource, /Qwen3-Embedding-0\.6B/);
assert.match(cpuApiBootstrapSource, /ACESTEP_INIT_LLM.*false/);
assert.match(cpuApiBootstrapSource, /ACESTEP_COMPILE_MODEL.*false/);
assert.match(cpuApiBootstrapSource, /ACESTEP_NO_INIT.*false/);
assert.match(cpuApiBootstrapSource, /No automatic download was attempted/);
assert.ok(studioLauncherSource.indexOf('ACE_STEP_BACKEND') < studioLauncherSource.indexOf('start "ACE-Step 1.5 API"'));
assert.ok(studioLauncherSource.indexOf('ACE_STEP_BACKEND') < studioLauncherSource.indexOf('start "HalDo Music AI Bridge"'));
assert.match(cpuModelDownloaderSource, /allow_patterns=/);
assert.match(cpuModelDownloaderSource, /acestep-v15-turbo\/\*/);
assert.match(cpuModelDownloaderSource, /vae\/\*/);
assert.match(cpuModelDownloaderSource, /Qwen3-Embedding-0\.6B\/\*/);
assert.doesNotMatch(cpuModelDownloaderSource, /acestep-5Hz-lm-1\.7B/);
pass('CPU starter: allow-listed DiT/VAE/text-encoder download skips the optional 1.7B LM and startup cannot auto-download missing core files.');
assert.match(studioLauncherSource, /check-haldo-acestep-local-environment\.mjs/);
assert.match(studioLauncherSource, /--local-start-preflight/);
assert.match(studioLauncherSource, /--backend/);
assert.ok(studioLauncherSource.indexOf('--local-start-preflight') < studioLauncherSource.indexOf('Starte ACE-Step mit Backend'),
  'Local model preflight must complete before either service console is opened.');
pass('Studio launcher: read-only local model preflight is wired before service startup.');

function run(overrides) {
  return spawnSync(commandProcessor, ['/d', '/c', 'call', launcher], {
    cwd: root,
    env: { ...process.env, ...overrides },
    encoding: 'utf8',
    windowsHide: true,
    timeout: 15_000
  });
}

function runBridge(overrides = {}) {
  return spawnSync(commandProcessor, ['/d', '/c', 'call', bridgeLauncher], {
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

  const bridgePortable = runBridge({
    HALDO_NODE_EXE: portableNode,
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1',
    ACE_STEP_API_KEY: fakeKey
  });
  assert.equal(bridgePortable.error, undefined, bridgePortable.error && bridgePortable.error.message);
  assert.equal(bridgePortable.status, 0, bridgePortable.stdout + '\n' + bridgePortable.stderr);
  assert.ok(bridgePortable.stdout.includes(portableNode), 'The standalone Bridge launcher must use portable node.exe from a path with spaces.');
  assert.match(bridgePortable.stdout, /Bridge-Starter-Vorpruefung erfolgreich/);
  assert.doesNotMatch(bridgePortable.stdout + bridgePortable.stderr, new RegExp(fakeKey));
  pass('Standalone Music AI Bridge launcher: portable Node path with spaces, Node >=22 and secret-safe preflight.');

  const bridgeMissingNode = runBridge({
    HALDO_NODE_EXE: path.join(tempRoot, 'missing portable Node', 'node.exe'),
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(bridgeMissingNode.status, 1, bridgeMissingNode.stdout + '\n' + bridgeMissingNode.stderr);
  assert.ok((bridgeMissingNode.stdout + bridgeMissingNode.stderr).includes('portable Node.js-Datei wurde nicht gefunden'));
  pass('Standalone Music AI Bridge launcher: missing portable runtime fails before service startup.');

  const bridgeWrongName = runBridge({
    HALDO_NODE_EXE: wrongNameNode,
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(bridgeWrongName.status, 1, bridgeWrongName.stdout + '\n' + bridgeWrongName.stderr);
  assert.ok((bridgeWrongName.stdout + bridgeWrongName.stderr).includes('HALDO_NODE_EXE muss auf eine node.exe-Datei zeigen'));
  pass('Standalone Music AI Bridge launcher: non-node executable names are rejected.');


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
let readinessServerReady = true;
let readinessRequestCount = 0;
let readinessOrigin = '';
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

function runReadiness(overrides = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(commandProcessor, ['/d', '/c', 'call', readinessLauncher, '--json'], {
      cwd: root,
      env: {
        ...process.env,
        HALDO_NODE_EXE: portableNode,
        HALDO_MUSIC_BRIDGE_URL: readinessBridgeUrl,
        HALDO_MUSIC_DIAGNOSTIC_ORIGIN: 'https://haldoaios-official.github.io',
        ...overrides
      },
      windowsHide: true
    });
    let stdout = '';
    let stderr = '';
    let settled = false;
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error('Windows readiness launcher timed out before exiting.'));
    }, 30_000);
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.once('error', error => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(error);
    });
    child.once('close', (status, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve({ error: undefined, status, signal, stdout, stderr });
    });
  });
}

try {
  const readinessReady = await runReadiness();
  assert.equal(readinessReady.error, undefined, readinessReady.error && readinessReady.error.message);
  assert.equal(readinessReady.status, 0, readinessReady.stdout + '\\n' + readinessReady.stderr);
  assert.ok(readinessReady.stdout.includes(portableNode), 'The Windows wrapper must use the portable Node.js executable even when its path contains spaces.');
  const readyJsonStart = readinessReady.stdout.indexOf('{');
  assert.notEqual(readyJsonStart, -1, readinessReady.stdout);
  const readyReport = JSON.parse(readinessReady.stdout.slice(readyJsonStart));
  assert.equal(readyReport.bridge.status, 'reachable');
  assert.equal(readyReport.audio.ready, true);
  assert.equal(readyReport.audio.status, 'ready');
  assert.equal(readinessOrigin, 'https://haldoaios-official.github.io');
  assert.equal(readinessRequestCount, 1, 'The Windows wrapper must perform one local health request.');
  pass('Windows readiness launcher: portable Node path, loopback-only health check and confirmed loaded DiT status.');

  readinessServerReady = false;
  const readinessNotReady = await runReadiness();
  assert.equal(readinessNotReady.status, 1, readinessNotReady.stdout + '\\n' + readinessNotReady.stderr);
  const notReadyJsonStart = readinessNotReady.stdout.indexOf('{');
  assert.notEqual(notReadyJsonStart, -1, readinessNotReady.stdout);
  const notReadyReport = JSON.parse(readinessNotReady.stdout.slice(notReadyJsonStart));
  assert.equal(notReadyReport.bridge.status, 'reachable');
  assert.equal(notReadyReport.audio.ready, false);
  assert.equal(notReadyReport.audio.status, 'model_not_loaded');
  assert.equal(readinessRequestCount, 2, 'The second wrapper run must re-check the updated local model readiness.');
  pass('Windows readiness launcher: reachable Bridge with unloaded DiT returns exit code 1 without a false-ready result.');

  const missingPortable = await runReadiness({ HALDO_NODE_EXE: path.join(tempRoot, 'missing portable Node', 'node.exe') });
  assert.equal(missingPortable.status, 1, missingPortable.stdout + '\\n' + missingPortable.stderr);
  assert.match(missingPortable.stdout + missingPortable.stderr, /portable Node\.js-Datei wurde nicht gefunden/);
  assert.equal(readinessRequestCount, 2, 'A missing portable runtime must fail before contacting the Bridge.');
  pass('Windows readiness launcher: missing portable runtime fails closed before any network request.');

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

  const validRocm = run({
    ACE_STEP_HOME: fakeAceHome,
    ACE_STEP_BACKEND: 'rocm',
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(validRocm.status, 0, validRocm.stdout + '\n' + validRocm.stderr);

  const validCpu = run({
    ACE_STEP_HOME: fakeAceHome,
    ACE_STEP_BACKEND: 'cpu',
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(validCpu.status, 0, validCpu.stdout + '\n' + validCpu.stderr);

  const invalidBackend = run({
    ACE_STEP_HOME: fakeAceHome,
    ACE_STEP_BACKEND: 'vulkan',
    HALDO_MUSIC_STARTER_VALIDATE_ONLY: '1'
  });
  assert.equal(invalidBackend.status, 3, invalidBackend.stdout + '\n' + invalidBackend.stderr);
  assert.match(invalidBackend.stdout, /cuda, rocm oder cpu/);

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

console.log('PASS Windows Music AI startup: Node version, paths with spaces, CUDA, ROCm, CPU-only route, invalid backend, missing install folder, secret-safe preflight and local readiness diagnostics.');
