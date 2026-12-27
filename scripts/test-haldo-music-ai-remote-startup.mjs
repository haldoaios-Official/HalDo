import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

if (process.platform !== 'win32') {
  console.log('SKIP: Remote ACE-Step launcher tests require Windows PowerShell.');
  process.exit(0);
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const launcher = join(root, 'start-haldo-music-ai-remote.ps1');
const powerShell = process.env.HALDO_POWERSHELL || 'powershell.exe';
const secret = 'haldo-remote-test-secret-must-not-leak';

function run(envOverrides = {}) {
  const env = { ...process.env, ...envOverrides };
  return spawnSync(powerShell, [
    '-NoLogo',
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy',
    'Bypass',
    '-File',
    launcher,
    '-ValidateOnly'
  ], {
    cwd: root,
    env,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 30_000,
    maxBuffer: 128 * 1024
  });
}

function combined(result) {
  return String(result.stdout || '') + String(result.stderr || '');
}

const valid = run({
  HALDO_NODE_EXE: process.execPath,
  ACE_STEP_API_URL: 'https://music-gpu.example.net',
  ACE_STEP_API_KEY: secret,
  HALDO_MUSIC_BRIDGE_PORT: ''
});
assert.equal(valid.error, undefined, valid.error?.message);
assert.equal(valid.status, 0, combined(valid));
assert.match(combined(valid), /PASS: Remote-HTTPS-Origin, Node\.js .* und Bridge-Port 8787 sind gueltig\./i);
assert.doesNotMatch(combined(valid), new RegExp(secret, 'u'));
console.log('PASS: Gültiger Remote-HTTPS-Endpunkt und portable Node-Runtime werden geprüft, ohne den Schlüssel auszugeben.');

const customPort = run({
  HALDO_NODE_EXE: process.execPath,
  ACE_STEP_API_URL: 'https://music-gpu.example.net',
  ACE_STEP_API_KEY: secret,
  HALDO_MUSIC_BRIDGE_PORT: '9021'
});
assert.equal(customPort.error, undefined, customPort.error?.message);
assert.equal(customPort.status, 0, combined(customPort));
assert.match(combined(customPort), /Bridge-Port 9021 sind gueltig\./i);
assert.doesNotMatch(combined(customPort), new RegExp(secret, 'u'));
console.log('PASS: Ein benutzerdefinierter gültiger Bridge-Port wird exakt übernommen.');

for (const invalidPort of ['80', '65536', 'not-a-port']) {
  const invalid = run({
    HALDO_NODE_EXE: process.execPath,
    ACE_STEP_API_URL: 'https://music-gpu.example.net',
    ACE_STEP_API_KEY: secret,
    HALDO_MUSIC_BRIDGE_PORT: invalidPort
  });
  assert.equal(invalid.error, undefined, invalid.error?.message);
  assert.notEqual(invalid.status, 0, 'Ungültiger Bridge-Port muss abgewiesen werden: ' + invalidPort);
  assert.match(combined(invalid), /HALDO_MUSIC_BRIDGE_PORT.*1024.*65535/i);
  assert.doesNotMatch(combined(invalid), new RegExp(secret, 'u'));
}
const invalidPortWithoutKey = run({
  HALDO_NODE_EXE: process.execPath,
  ACE_STEP_API_URL: 'https://music-gpu.example.net',
  ACE_STEP_API_KEY: '',
  ACESTEP_API_KEY: '',
  HALDO_MUSIC_BRIDGE_PORT: '80'
});
assert.equal(invalidPortWithoutKey.error, undefined, invalidPortWithoutKey.error?.message);
assert.notEqual(invalidPortWithoutKey.status, 0);
assert.match(combined(invalidPortWithoutKey), /HALDO_MUSIC_BRIDGE_PORT.*1024.*65535/i);
assert.doesNotMatch(combined(invalidPortWithoutKey), /API-Schluessel/i);
console.log('PASS: Ungültige Ports werden vor jeder API-Key-Abfrage zurückgewiesen.');

console.log('PASS: Ports außerhalb 1024–65535 und nichtnumerische Werte werden vor dem Start abgewiesen.');

const insecure = run({
  HALDO_NODE_EXE: process.execPath,
  ACE_STEP_API_URL: 'http://music-gpu.example.net',
  ACE_STEP_API_KEY: secret
});
assert.equal(insecure.error, undefined, insecure.error?.message);
assert.notEqual(insecure.status, 0, 'Unverschlüsseltes HTTP muss abgewiesen werden.');
assert.match(combined(insecure), /HTTPS/i);
assert.doesNotMatch(combined(insecure), new RegExp(secret, 'u'));
console.log('PASS: Entfernte HTTP-Endpunkte werden abgewiesen; der Schlüssel erscheint nicht in der Fehlermeldung.');

const pathEndpoint = run({
  HALDO_NODE_EXE: process.execPath,
  ACE_STEP_API_URL: 'https://music-gpu.example.net/api',
  ACE_STEP_API_KEY: secret
});
assert.equal(pathEndpoint.error, undefined, pathEndpoint.error?.message);
assert.notEqual(pathEndpoint.status, 0, 'API-Pfade müssen abgewiesen werden.');
assert.match(combined(pathEndpoint), /Origin ohne Benutzername/i);
assert.doesNotMatch(combined(pathEndpoint), new RegExp(secret, 'u'));
console.log('PASS: Endpunkt-Pfade werden abgewiesen; nur eine HTTPS-Origin wird akzeptiert.');

const missingKey = run({
  HALDO_NODE_EXE: process.execPath,
  ACE_STEP_API_URL: 'https://music-gpu.example.net',
  ACE_STEP_API_KEY: '',
  ACESTEP_API_KEY: ''
});
assert.equal(missingKey.error, undefined, missingKey.error?.message);
assert.notEqual(missingKey.status, 0, 'Ein Remote-Provider ohne API-Schlüssel muss abgewiesen werden.');
assert.match(combined(missingKey), /ACE_STEP_API_KEY/i);
assert.doesNotMatch(combined(missingKey), new RegExp(secret, 'u'));
console.log('PASS: Remote-Konfiguration ohne serverseitigen API-Schlüssel wird fail-closed abgewiesen.');

console.log('Remote ACE-Step Windows-Launcher: 6/6 Testgruppen bestanden (inklusive 3 ungültiger Portwerte).');
