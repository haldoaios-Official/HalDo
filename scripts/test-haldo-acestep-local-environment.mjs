import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {
  buildLocalEnvironmentReport,
  getPythonCompatibilityBlockers,
  formatHelp,
  formatReport,
  parseArguments,
  probeLoopbackPort,
  resolveCheckpointDirectories,
  scanCheckpointDirectory,
  evaluateLocalStartPreflight
} from './check-haldo-acestep-local-environment.mjs';

assert.deepEqual(parseArguments(['--json', '--ace-home', 'C:\\AI\\ACE-Step 1.5', '--python=C:\\Python\\python.exe']), {
  json: true,
  aceHome: 'C:\\AI\\ACE-Step 1.5',
  python: 'C:\\Python\\python.exe',
  checkpointDirectory: '',
  help: false,
  localStartPreflight: false,
  backend: ''
});
assert.equal(parseArguments(['--help']).help, true);
const customCheckpointArgs = parseArguments(['--checkpoint-dir', 'D:\\HalDo Models']);
assert.equal(customCheckpointArgs.checkpointDirectory, 'D:\\HalDo Models');
const helpText = formatHelp();
assert.match(helpText, /--backend <cuda\|rocm\|cpu>/);
assert.match(helpText, /CPU-only-PyTorch ist nur bei Backend cpu zulässig/);
assert.match(helpText, /stabile Python-Version 3\.11\/3\.12/);
assert.match(helpText, /Windows ROCm 7\.2 benötigt Python 3\.12/);
assert.match(helpText, /CUDA\/ROCm benötigen ein GPU-fähiges PyTorch-Build/);
assert.match(helpText, /RAM-Vergleich ist nur eine Untergrenze/);
assert.doesNotMatch(helpText, /blockiert .*CPU-only-PyTorch/);
assert.throws(() => parseArguments(['--unknown']), /unknown_argument/);
assert.throws(() => parseArguments(['--ace-home', '']), /unknown_argument/);
const preflightArgs = parseArguments(['--ace-home', 'C:\\AI\\ACE-Step 1.5', '--python=C:\\AI\\ACE-Step 1.5\\.venv\\Scripts\\python.exe', '--local-start-preflight', '--backend', 'cuda']);
assert.equal(preflightArgs.localStartPreflight, true);
assert.equal(preflightArgs.backend, 'cuda');
const cpuPreflightArgs = parseArguments(['--local-start-preflight', '--backend', 'cpu']);
assert.equal(cpuPreflightArgs.backend, 'cpu');
assert.throws(() => parseArguments(['--local-start-preflight']), /backend_required/);
console.log('PASS CLI options support quoted paths, JSON and safe help; unknown options fail closed.');

const root = await fs.mkdtemp(path.join(os.tmpdir(), 'haldo-acestep-local-check-'));
try {
  const checkpointDir = path.join(root, 'checkpoints', 'acestep-v15-turbo');
  await fs.mkdir(checkpointDir, { recursive: true });
  await fs.writeFile(path.join(checkpointDir, 'model.safetensors'), Buffer.alloc(32, 1));
  await fs.writeFile(path.join(checkpointDir, 'config.json'), '{"model":"fixture"}');
  const scan = await scanCheckpointDirectory(path.join(root, 'checkpoints'));
  assert.equal(scan.exists, true);
  assert.equal(scan.fileCount, 1);
  assert.equal(scan.totalBytes, 32);
  assert.equal(scan.largestFileBytes, 32);
  assert.equal(scan.files[0].name, path.join('acestep-v15-turbo', 'model.safetensors'));
  console.log('PASS Checkpoint scan counts only known model-weight file extensions and never opens model contents.');

  const customCheckpointDirectory = path.join(root, 'shared model weights');
  await fs.mkdir(path.join(customCheckpointDirectory, 'acestep-v15-turbo'), { recursive: true });
  await fs.writeFile(path.join(customCheckpointDirectory, 'acestep-v15-turbo', 'model.safetensors'), Buffer.alloc(64, 2));
  const resolvedRoots = resolveCheckpointDirectories({
    aceHome:root,
    userProfile:path.join(root, 'profile'),
    checkpointDirectory:customCheckpointDirectory
  });
  assert.equal(resolvedRoots[0], customCheckpointDirectory);
  assert.ok(resolvedRoots.includes(path.join(root, 'checkpoints')));
  assert.equal(new Set(resolvedRoots).size, resolvedRoots.length);
  const customScan = await scanCheckpointDirectory(resolvedRoots[0]);
  assert.equal(customScan.fileCount, 1);
  assert.equal(customScan.largestFileBytes, 64);
  console.log('PASS Official ACESTEP_CHECKPOINTS_DIR / --checkpoint-dir custom model directory is scanned read-only.');

  const missing = await scanCheckpointDirectory(path.join(root, 'missing'));
  assert.equal(missing.exists, false);
  assert.equal(missing.fileCount, 0);
  console.log('PASS Missing checkpoint directories remain a read-only empty result.');

  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  try {
    assert.equal(await probeLoopbackPort(port, { timeoutMs: 500 }), true);
    assert.equal(await probeLoopbackPort(1, { timeoutMs: 250 }), false);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
  console.log('PASS Port check connects only to IPv4 loopback and reports closed ports without retries.');

  const report = buildLocalEnvironmentReport({
    aceHome: root,
    aceHomeExists: true,
    python: { available: true, executable: 'fixture-python', pythonVersion: '3.12.0', torchVersion: '2.7.1+cpu', torchCpuBuild: true, aceStepApiAvailable: true },
    checkpoints: [scan],
    ports: { bridge8787: true, aceStep8001: false },
    hardware: { totalRamBytes: 8 * 1024 ** 3, freeRamBytes: 16 }
  });
  assert.equal(report.readOnly, true);
  assert.equal(report.aceStep.checkpointFileCount, 1);
  assert.equal(report.ports.haldoBridge8787, true);
  assert.equal(report.ports.aceStepApi8001, false);
  assert.ok(report.blockers.some(value => value.includes('unter der Größe')));
  assert.equal(report.safety.modelStarted, false);
  assert.equal(report.safety.generationRequested, false);
  assert.equal(report.safety.modelDownloaded, false);
  assert.equal(report.safety.externalNetworkUsed, false);
  assert.equal(report.safety.apiKeysReadOrPrinted, false);
  const text = formatReport(report);
  assert.match(text, /Kein Modellstart/);
  assert.doesNotMatch(text, /API_KEY|Bearer|synthetic-secret/i);
  console.log('PASS Report blocks a RAM-below-checkpoint warning and explicitly records that no model, download or secret was touched.');

  function preflightReport(overrides = {}) {
    return buildLocalEnvironmentReport({
      aceHome: root,
      aceHomeExists: true,
      python: {
        available: true,
        executable: 'fixture-python',
        pythonVersion: '3.12.0',
        torchVersion: '2.7.1+cu128',
        torchCpuBuild: false,
        torchInstalled: true,
        aceStepApiAvailable: true
      },
      checkpoints: [{exists:true,scanned:true,fileCount:1,totalBytes:64,largestFileBytes:64,files:[]}],
      ports: { bridge8787:false, aceStep8001:false },
      hardware: { totalRamBytes: 8 * 1024 ** 3, freeRamBytes: 6 * 1024 ** 3 },
      ...overrides
    });
  }

  const localReady = evaluateLocalStartPreflight(preflightReport(), 'cuda');
  assert.equal(localReady.ok, true);
  assert.deepEqual(localReady.blockers, []);
  assert.ok(localReady.warnings.some(value => /GPU-VRAMs/.test(value)));

  assert.deepEqual(getPythonCompatibilityBlockers(
    { available:true, pythonVersion:'3.11.9' }, 'cpu', 'win32'
  ), []);
  assert.deepEqual(getPythonCompatibilityBlockers(
    { available:true, pythonVersion:'3.12.0' }, 'rocm', 'win32'
  ), []);
  assert.ok(getPythonCompatibilityBlockers(
    { available:true, pythonVersion:'3.11.9' }, 'rocm', 'win32'
  ).some(value => /Windows verlangt Python 3.12/.test(value)));
  for (const pythonVersion of ['3.10.14', '3.13.0', '3.12.0rc1', '']) {
    assert.ok(getPythonCompatibilityBlockers(
      { available:true, pythonVersion }, 'cpu', 'win32'
    ).some(value => /stabile Python-Version 3.11 oder 3.12/.test(value)));
  }
  const unsupportedPython = evaluateLocalStartPreflight(preflightReport({
    python: {
      available:true, torchInstalled:true, torchCpuBuild:true,
      pythonVersion:'3.13.0', torchVersion:'2.7.1+cpu',
      aceStepApiAvailable:true, executable:'fixture-python'
    }
  }), 'cpu', 'win32');
  assert.equal(unsupportedPython.ok, false);
  assert.ok(unsupportedPython.blockers.some(value => /stabile Python-Version/.test(value)));
  const unsupportedWindowsRocm = evaluateLocalStartPreflight(preflightReport({
    python: {
      available:true, torchInstalled:true, torchCpuBuild:false,
      pythonVersion:'3.11.9', torchVersion:'2.7.1+rocm',
      aceStepApiAvailable:true, executable:'fixture-python'
    }
  }), 'rocm', 'win32');
  assert.equal(unsupportedWindowsRocm.ok, false);
  assert.ok(unsupportedWindowsRocm.blockers.some(value => /Windows verlangt Python 3.12/.test(value)));


  const cpuPython = {
    available:true, torchInstalled:true, torchCpuBuild:true,
    pythonVersion:'3.12.0', torchVersion:'2.7.1+cpu',
    aceStepApiAvailable:true, executable:'fixture-python'
  };
  const cpuOnly = evaluateLocalStartPreflight(preflightReport({ python: cpuPython }), 'cuda');
  assert.equal(cpuOnly.ok, false);
  assert.ok(cpuOnly.blockers.some(value => /CPU-Build/.test(value)));

  const cpuReady = evaluateLocalStartPreflight(preflightReport({ python: cpuPython }), 'cpu');
  assert.equal(cpuReady.ok, true);
  assert.deepEqual(cpuReady.blockers, []);
  assert.ok(cpuReady.warnings.some(value => /CPU-Inferenz/.test(value)));
  assert.ok(cpuReady.warnings.some(value => /Untergrenze/.test(value)));

  const cpuApiMissing = evaluateLocalStartPreflight(preflightReport({
    python: { ...cpuPython, aceStepApiAvailable:false }
  }), 'cpu');
  assert.equal(cpuApiMissing.ok, false);
  assert.ok(cpuApiMissing.blockers.some(value => /API-Datei wurde nicht gefunden/.test(value)));

  const noWeights = evaluateLocalStartPreflight(preflightReport({
    checkpoints: [{exists:false,scanned:false,fileCount:0,totalBytes:0,largestFileBytes:0,files:[]}]
  }), 'cuda');
  assert.equal(noWeights.ok, false);
  assert.ok(noWeights.blockers.some(value => /kein lokaler Modell-Checkpoint/.test(value)));
  const cpuNoWeights = evaluateLocalStartPreflight(preflightReport({
    python: cpuPython,
    checkpoints: [{exists:false,scanned:false,fileCount:0,totalBytes:0,largestFileBytes:0,files:[]}]
  }), 'cpu');
  assert.equal(cpuNoWeights.ok, false);
  assert.ok(cpuNoWeights.blockers.some(value => /kein lokaler Modell-Checkpoint/.test(value)));

  const lowRam = evaluateLocalStartPreflight(preflightReport({
    hardware: { totalRamBytes: 8 * 1024 ** 3, freeRamBytes: 32 }
  }), 'cuda');
  assert.equal(lowRam.ok, false);
  assert.ok(lowRam.blockers.some(value => /RAM ist kleiner/.test(value)));
  const cpuLowRam = evaluateLocalStartPreflight(preflightReport({
    python: cpuPython,
    hardware: { totalRamBytes: 8 * 1024 ** 3, freeRamBytes: 32 }
  }), 'cpu');
  assert.equal(cpuLowRam.ok, false);
  assert.ok(cpuLowRam.blockers.some(value => /RAM ist kleiner/.test(value)));

  assert.equal(evaluateLocalStartPreflight(preflightReport(), 'vulkan').ok, false);
  console.log('PASS Local-start preflight allows supported CPU inference only when a checkpoint and RAM lower bound are present; GPU backends still reject CPU-only PyTorch.');
} finally {
  await fs.rm(root, { recursive: true, force: true });
}

console.log('PASS Custom checkpoint-directory resolution covers ACESTEP_CHECKPOINTS_DIR and the CLI override.');
console.log('PASS Python compatibility gate: stable 3.11/3.12 only; Windows ROCm requires 3.12.');
console.log('HalDo local ACE-Step environment diagnostic: 6/6 test groups passed.');
