import assert from 'node:assert/strict';
import {
  buildReadinessReport,
  formatReadinessReport,
  normalizeBridgeHealthUrl,
  normalizeDiagnosticOrigin,
  runReadinessCheck
} from './check-haldo-music-ai-readiness.mjs';

const checks = [];
function pass(message) {
  checks.push(message);
  console.log('PASS ' + message);
}
function response(payload, status = 200) {
  const body = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'application/json' }
  });
}

assert.equal(
  normalizeBridgeHealthUrl('http://127.0.0.1:8787'),
  'http://127.0.0.1:8787/health'
);
assert.equal(
  normalizeBridgeHealthUrl('http://localhost:9000/health'),
  'http://localhost:9000/health'
);
assert.equal(
  normalizeDiagnosticOrigin('http://127.0.0.1:4173/'),
  'http://127.0.0.1:4173'
);
pass('Lokale Bridge-URL und erlaubte Website-Origin werden kanonisch normalisiert.');

for (const value of [
  'https://example.com',
  'http://192.168.1.10:8787',
  'http://user:password@127.0.0.1:8787',
  'http://127.0.0.1:8787/other',
  'http://127.0.0.1:8787?token=secret'
]) {
  assert.throws(() => normalizeBridgeHealthUrl(value));
}
assert.throws(() => normalizeDiagnosticOrigin('https://example.com/path'));
pass('Remote Hosts, Zugangsdaten, fremde Pfade und Query-Parameter werden vor jedem Request abgewiesen.');

const readyPayload = {
  ok: true,
  audioReady: true,
  model: 'acestep-v15-turbo',
  llmReady: false,
  llmModelStatus: 'not_initialized',
  availableLmModels: ['acestep-5Hz-lm-0.6B'],
  supportedLmModels: ['acestep-5Hz-lm-0.6B', 'acestep-5Hz-lm-1.7B'],
  loadedLmModel: null,
  lyricsReady: false,
  lyricsConfigured: false,
  lyricsModelStatus: 'not_configured',
  lyricsModel: null,
  aceStep: {
    modelStatus: 'ready',
    availableModels: ['acestep-v15-turbo'],
    loadedModels: ['acestep-v15-turbo']
  }
};
let requestOptions;
const ready = await runReadinessCheck({
  fetchImpl: async (url, options) => {
    assert.equal(url, 'http://127.0.0.1:8787/health');
    requestOptions = options;
    return response(readyPayload, 200);
  }
});
assert.equal(ready.exitCode, 0);
assert.equal(ready.report.audio.ready, true);
assert.equal(ready.report.languageModel.ready, false);
assert.equal(ready.report.lyrics.ready, false);
assert.equal(requestOptions.headers.Origin, 'https://haldoaios-official.github.io');
assert.equal(requestOptions.redirect, 'error');
pass('Geladenes DiT wird als audio-bereit erkannt; optionale 5Hz- und Lyrics-Dienste bleiben separat.');

const missingModelPayload = {
  ok: false,
  audioReady: false,
  model: 'acestep-v15-turbo',
  llmReady: false,
  llmModelStatus: 'not_initialized',
  lyricsReady: false,
  lyricsConfigured: false,
  aceStep: {
    status: 'available',
    modelStatus: 'model_not_loaded',
    availableModels: ['acestep-v15-turbo'],
    loadedModels: []
  }
};
const missingModel = await runReadinessCheck({
  fetchImpl: async () => response(missingModelPayload, 503)
});
assert.equal(missingModel.exitCode, 1);
assert.equal(missingModel.report.bridge.status, 'reachable');
assert.equal(missingModel.report.audio.status, 'model_not_loaded');
assert.match(missingModel.report.recommendations.join(' '), /DiT-Modell/);
pass('HTTP 503 mit gültigem Health-JSON wird als erreichbare Bridge mit nicht geladenem DiT ausgewertet.');

const serverUnavailable = buildReadinessReport({
  ok: false,
  code: 'providers_unavailable',
  provider: 'ACE-Step 1.5',
  audioReady: false,
  lyricsReady: false,
  aceStep: null
}, 'http://127.0.0.1:8787/health', 503);
assert.equal(serverUnavailable.audio.status, 'server_unavailable');
assert.ok(serverUnavailable.recommendations.some(item => /start-haldo-music-studio\.bat.*Checkpoints, PyTorch-Build und RAM/.test(item)));
pass('Ein nicht erreichbarer ACE-Step-API-Server wird als server_unavailable erkannt und löst nur nach vorheriger Checkpoint-/GPU-/RAM-Prüfung eine lokale Startempfehlung aus.');

const lyricsOnly = buildReadinessReport({
  ok: true,
  code: 'lyrics_connected',
  provider: 'ACE-Step 1.5',
  audioReady: false,
  lyricsReady: true,
  lyricsConfigured: true,
  lyricsModel: 'writer-local',
  lyricsModelStatus: 'ready',
  aceStep: null
}, 'http://127.0.0.1:8787/health', 503);
assert.equal(lyricsOnly.lyrics.ready, true);
assert.equal(lyricsOnly.audio.ready, false);
assert.equal(lyricsOnly.audio.status, 'server_unavailable');
assert.ok(lyricsOnly.recommendations.some(item => /start-haldo-music-studio\.bat.*Checkpoints, PyTorch-Build und RAM/.test(item)));
pass('Ein verbundener Lyrics-Dienst bleibt separat bereit; der nicht erreichbare ACE-Step-Audio-Server wird dennoch korrekt erkannt.');

let remoteRequestCalled = false;
const remote = await runReadinessCheck({
  bridgeUrl: 'https://bridge.example.com',
  fetchImpl: async () => {
    remoteRequestCalled = true;
    return response({}, 200);
  }
});
assert.equal(remote.exitCode, 2);
assert.equal(remoteRequestCalled, false);
pass('Der Diagnose-Client sendet niemals Requests an entfernte Bridge-Hosts.');

const unavailable = await runReadinessCheck({
  fetchImpl: async () => {
    throw new Error('simulated connection failure');
  }
});
assert.equal(unavailable.exitCode, 2);
assert.equal(unavailable.report.bridge.status, 'unreachable');
assert.equal(unavailable.report.bridge.errorCode, 'bridge_unreachable');
pass('Nicht erreichbare lokale Bridge liefert einen stabilen Diagnosecode ohne rohe Fehlermeldung.');

const malformed = await runReadinessCheck({
  fetchImpl: async () => response('<html>not json</html>', 200)
});
assert.equal(malformed.exitCode, 2);
assert.equal(malformed.report.bridge.errorCode, 'health_response_not_json');
pass('HTML- oder beschädigte Health-Antworten werden nicht als erfolgreiche Verbindung interpretiert.');

let declaredBodyCancelled = false;
let declaredReaderCalls = 0;
let declaredTextCalls = 0;
const declaredOversized = await runReadinessCheck({
  fetchImpl: async () => ({
    status: 200,
    headers: new Headers({ 'Content-Length': String(128 * 1024 + 1) }),
    body: {
      cancel: async () => { declaredBodyCancelled = true; },
      getReader: () => {
        declaredReaderCalls += 1;
        throw new Error('Content-Length preflight must cancel before reading.');
      }
    },
    text: async () => {
      declaredTextCalls += 1;
      throw new Error('Unbounded text() must never be used.');
    }
  })
});
assert.equal(declaredOversized.exitCode, 2);
assert.equal(declaredOversized.report.bridge.errorCode, 'health_response_too_large');
assert.equal(declaredOversized.report.bridge.status, 'invalid_response');
assert.equal(declaredBodyCancelled, true);
assert.equal(declaredReaderCalls, 0);
assert.equal(declaredTextCalls, 0);
pass('Ein Health-Content-Length über 128 KiB wird vor dem Stream-Read abgebrochen; weder text() noch JSON-Parsing laufen.');

let streamedBodyCancelled = false;
let streamedTextCalls = 0;
const oversizedHealthStream = new ReadableStream({
  start(controller) {
    controller.enqueue(new Uint8Array(64 * 1024));
    controller.enqueue(new Uint8Array(64 * 1024 + 1));
  },
  cancel() {
    streamedBodyCancelled = true;
  }
});
const streamedOversized = await runReadinessCheck({
  fetchImpl: async () => ({
    status: 200,
    headers: new Headers({ 'Content-Type': 'application/json' }),
    body: oversizedHealthStream,
    text: async () => {
      streamedTextCalls += 1;
      throw new Error('Unbounded text() must never be used.');
    }
  })
});
assert.equal(streamedOversized.exitCode, 2);
assert.equal(streamedOversized.report.bridge.errorCode, 'health_response_too_large');
assert.equal(streamedOversized.report.bridge.status, 'invalid_response');
assert.equal(streamedBodyCancelled, true);
assert.equal(streamedTextCalls, 0);
pass('Chunked Health-Antworten werden anhand der tatsächlich gelesenen Bytes bei über 128 KiB abgebrochen.');

const forbidden = await runReadinessCheck({
  fetchImpl: async () => response({ ok: false, code: 'origin_rejected' }, 403)
});
assert.equal(forbidden.exitCode, 2);
assert.equal(forbidden.report.bridge.status, 'origin_rejected');
pass('Eine nicht freigegebene Origin erhält einen eindeutigen Hinweis statt eines falschen Modellfehlers.');

const secretPayload = {
  ...readyPayload,
  apiKey: 'must-never-appear',
  token: 'must-never-appear'
};
const sanitized = buildReadinessReport(secretPayload, 'http://127.0.0.1:8787/health');
const output = JSON.stringify(sanitized) + formatReadinessReport(sanitized);
assert.equal(output.includes('must-never-appear'), false);
assert.equal(Object.hasOwn(sanitized, 'apiKey'), false);
pass('Bericht und Textausgabe übernehmen keine API-Keys, Tokens oder unbekannten Antwortfelder.');

console.log('HalDo local Music AI readiness diagnostic: ' + checks.length + '/' + checks.length + ' checks passed.');
