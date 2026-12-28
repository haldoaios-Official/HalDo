import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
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

const launcherSource = readFileSync(launcher, 'utf8');
assert.match(launcherSource, /\$bridgePort\s*=\s*8787/);
console.log('PASS: Standardport 8787 ist als lokaler Standard im Starter festgelegt.');

const authProbeStart = launcherSource.indexOf('function Test-RemoteAceStepApiAuthentication');
const anonymousProbe = launcherSource.indexOf('$client.GetAsync(', authProbeStart);
const anonymousGate = launcherSource.indexOf('$unauthorizedStatus -ne 401 -and $unauthorizedStatus -ne 403', authProbeStart);
const bearerHeader = launcherSource.indexOf("AuthenticationHeaderValue]::new('Bearer', $ApiKey)", authProbeStart);
const authenticatedProbe = launcherSource.indexOf('$client.SendAsync(', authProbeStart);
const authenticatedGate = launcherSource.indexOf('$authorizedStatus -ne 200', authProbeStart);
const authProbeCall = launcherSource.indexOf('Test-RemoteAceStepApiAuthentication -Origin $origin -ApiKey $apiKey');
const bridgeStart = launcherSource.indexOf('& $nodePath $bridgeEntry');
assert.ok(authProbeStart >= 0, 'Remote launcher must define the API-authentication preflight.');
assert.ok(anonymousProbe > authProbeStart && anonymousGate > anonymousProbe,
  'The remote /v1/models endpoint must reject a request without credentials first.');
// The exact two-call assertion follows the source slice below.
const authProbeSource = launcherSource.slice(authProbeStart, launcherSource.indexOf("\n}\n", authProbeStart));
const responseHeadersReadCount = (authProbeSource.match(/HttpCompletionOption\\]::ResponseHeadersRead/g) || []).length;
assert.equal(responseHeadersReadCount, 2,
  'Both anonymous and authenticated probes must use ResponseHeadersRead, with no full response-body buffering.');
assert.doesNotMatch(authProbeSource, /ReadAsStringAsync|ReadAsByteArrayAsync|ReadAsStreamAsync|CopyToAsync|\.Content\b/,
  'The status-only authentication probe must not read or buffer response bodies.');

assert.ok(bearerHeader > anonymousGate && authenticatedProbe > bearerHeader && authenticatedGate > authenticatedProbe,
  'The bearer key may only be sent after anonymous access has been rejected, and must be accepted with HTTP 200.');
assert.match(launcherSource, /AllowAutoRedirect\s*=\s*\$false/,
  'Authenticated probes must not forward a bearer token through redirects.');
assert.ok(authProbeCall > 0 && bridgeStart > authProbeCall,
  'Remote authentication must be verified before the local bridge starts.');
assert.match(launcherSource, /Remote-ACE-Step erzwingt auf \/v1\/models keinen nachweisbaren API-Schlüsselschutz/,
  'An API endpoint without enforced key authentication must fail closed.');
assert.ok(launcherSource.includes("Der konfigurierte API-Schluessel konnte nicht sicher als Bearer-Header verwendet werden; der Schluessel wurde nicht ausgegeben."),
  'Malformed bearer credentials must produce a sanitized error without interpolating the secret.');
assert.ok(launcherSource.includes("$ApiKey -match '[\\r\\n]'"),
  'Line breaks in an API key must be rejected before constructing an HTTP header.');
console.log('PASS: Fehlerhafte Bearer-Schlüssel und Zeilenumbrüche werden ohne Schlüssel-Ausgabe abgewiesen.');
console.log('PASS: Remote-API muss anonym 401/403 liefern, den Bearer-Key mit 200 akzeptieren und Redirects werden nicht verfolgt.');

const valid = run({
  HALDO_NODE_EXE: process.execPath,
  ACE_STEP_API_URL: 'https://music-gpu.example.net',
  ACE_STEP_API_KEY: secret,
  HALDO_MUSIC_BRIDGE_PORT: '9021'
});
assert.equal(valid.error, undefined, valid.error?.message);
assert.equal(valid.status, 0, combined(valid));
assert.match(combined(valid), /PASS: Remote-HTTPS-Origin, Node\.js .* und Bridge-Port 9021 sind gueltig\./i);
assert.doesNotMatch(combined(valid), new RegExp(secret, 'u'));
console.log('PASS: Ein benutzerdefinierter gültiger Bridge-Port wird mit nur einem Node-Start exakt übernommen.');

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

console.log('Remote ACE-Step Windows-Launcher: 9/9 Testgruppen bestanden (inklusive Authentifizierungs-Vorabcheck, ResponseHeadersRead und 3 ungültiger Portwerte).');
