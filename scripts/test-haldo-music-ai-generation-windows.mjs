import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const launcher = path.join(root, 'check-haldo-music-ai-generation.bat');
const commandProcessor = process.env.ComSpec || 'cmd.exe';
const major = Number(process.versions.node.split('.')[0]);
assert.ok(major >= 22, 'The Windows generation launcher requires Node.js 22 or newer.');

const tempRoot = mkdtempSync(path.join(os.tmpdir(), 'HalDo Music AI Generation CMD '));
const portableNode = path.join(tempRoot, 'portable node runtime', 'node.exe');
const wrongNameNode = path.join(tempRoot, 'portable node runtime', 'not-node.exe');
mkdirSync(path.dirname(portableNode), { recursive: true });
copyFileSync(process.execPath, portableNode);
copyFileSync(process.execPath, wrongNameNode);

function run(args, overrides = {}) {
  return spawnSync(commandProcessor, ['/d', '/c', 'call', launcher, ...args], {
    cwd: root,
    env: { ...process.env, ...overrides },
    encoding: 'utf8',
    windowsHide: true,
    timeout: 15_000
  });
}

function pass(message) {
  console.log('PASS ' + message);
}

try {
  const help = run(['--help'], { HALDO_NODE_EXE: portableNode });
  assert.equal(help.error, undefined, help.error && help.error.message);
  assert.equal(help.status, 0, help.stdout + '\n' + help.stderr);
  assert.ok(help.stdout.includes(portableNode), 'The wrapper must preserve portable Node paths containing spaces.');
  assert.match(help.stdout, /HalDo lokale KI-Musik-Generierungsprüfung/);
  assert.match(help.stdout, /--confirm-generation/);
  pass('Generation launcher: portable node.exe path with spaces and safe help/read-only default.');

  const forwardedArgument = run(['--not-a-real-option'], { HALDO_NODE_EXE: portableNode });
  assert.equal(forwardedArgument.error, undefined, forwardedArgument.error && forwardedArgument.error.message);
  assert.equal(forwardedArgument.status, 2, forwardedArgument.stdout + '\n' + forwardedArgument.stderr);
  assert.match(forwardedArgument.stderr, /Ungültige Option/);
  pass('Generation launcher: CLI arguments and non-zero exit codes are forwarded unchanged.');

  const missingPortable = run(['--help'], {
    HALDO_NODE_EXE: path.join(tempRoot, 'missing portable Node', 'node.exe')
  });
  assert.equal(missingPortable.status, 1, missingPortable.stdout + '\n' + missingPortable.stderr);
  assert.match(missingPortable.stdout + missingPortable.stderr, /portable Node\.js-Datei wurde nicht gefunden/);
  pass('Generation launcher: a missing portable runtime fails before the Node script starts.');

  const wrongName = run(['--help'], { HALDO_NODE_EXE: wrongNameNode });
  assert.equal(wrongName.status, 1, wrongName.stdout + '\n' + wrongName.stderr);
  assert.match(wrongName.stdout + wrongName.stderr, /HALDO_NODE_EXE muss auf eine node\.exe-Datei zeigen/);
  pass('Generation launcher: a non-node.exe executable name is rejected.');
} finally {
  rmSync(tempRoot, { recursive: true, force: true });
}

console.log('PASS Windows Music AI generation launcher: 4 native CMD scenarios passed.');
