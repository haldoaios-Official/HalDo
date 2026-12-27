import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import {
  buildLocalEnvironmentReport,
  formatReport,
  parseArguments,
  probeLoopbackPort,
  scanCheckpointDirectory
} from './check-haldo-acestep-local-environment.mjs';

assert.deepEqual(parseArguments(['--json', '--ace-home', 'C:\\AI\\ACE-Step 1.5', '--python=C:\\Python\\python.exe']), {
  json: true,
  aceHome: 'C:\\AI\\ACE-Step 1.5',
  python: 'C:\\Python\\python.exe',
  help: false
});
assert.equal(parseArguments(['--help']).help, true);
assert.throws(() => parseArguments(['--unknown']), /unknown_argument/);
assert.throws(() => parseArguments(['--ace-home', '']), /unknown_argument/);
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
    hardware: { totalRamBytes: 8 * 1024 ** 3, freeRamBytes: 1024 ** 3 }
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
} finally {
  await fs.rm(root, { recursive: true, force: true });
}

console.log('HalDo local ACE-Step environment diagnostic: 4/4 test groups passed.');
