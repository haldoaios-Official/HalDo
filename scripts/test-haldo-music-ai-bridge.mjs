import assert from 'node:assert/strict';
import http from 'node:http';
import { Buffer } from 'node:buffer';
import { readFile } from 'node:fs/promises';
import { createHalDoMusicBridgeServer } from '../tools/haldo-music-ai-bridge/server.mjs';

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const address = server.address();
  return 'http://127.0.0.1:' + address.port;
}

async function close(server) {
  if (!server.listening) return;
  await new Promise(resolve => server.close(resolve));
}

function json(response, value, status = 200) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(value));
}

const audioBytes = Buffer.alloc(96);
audioBytes.write('ID3', 0, 'ascii');
audioBytes.write('HALDO-ACE-STEP-MOCK-AUDIO', 3, 'ascii');

let aceReleaseCount = 0;
let aceQueryCount = 0;
let lastAcePayload = null;
let aceModelIsLoaded = true;
let aceLlmInitialized = true;
let aceInitCount = 0;
let lastAceInitPayload = null;
let aceInitShouldSucceed = true;
let aceInitDelayMs = 0;
let aceInitResponseMode = 'valid';
let aceReleaseDelayMs = 0;
let llmRequest = null;
let aceApiKeySeen = false;
let lyricsApiKeySeen = false;
let lyricsRequestCount = 0;
let lyricsDelayMs = 0;
let lyricsShouldFailNext = false;
let lyricsResponseMode = 'valid';
const MAX_TEST_LYRICS_RESPONSE_BYTES = 512 * 1024;
let oversizedAceHealthMetadata = false;
let oversizedAceModelsMetadata = false;
let oversizedLyricsModelsMetadata = false;
let streamedOversizedAceHealthMetadata = false;
let streamedOversizedAceModelsMetadata = false;
let streamedOversizedLyricsModelsMetadata = false;

function sendOversizedMetadataResponse(response) {
  const payload = JSON.stringify({
    data: { padding: 'x'.repeat(MAX_TEST_LYRICS_RESPONSE_BYTES + 1) }
  });
  response.writeHead(200, {
    'Content-Type': 'application/json',
    'Content-Length': String(Buffer.byteLength(payload))
  });
  response.end(payload);
}

function sendStreamedOversizedMetadataResponse(response) {
  // Deliberately omit Content-Length so the bridge must enforce the
  // 512-KiB boundary by counting bytes while consuming the stream.
  response.writeHead(200, { 'Content-Type': 'application/json' });
  response.write('{"data":{"padding":"');
  const chunk = 'x'.repeat(64 * 1024);
  for (let index = 0; index < 9; index += 1) response.write(chunk);
  response.end('"}}');
}
let simulateUnstreamableLyricsResponse = false;
let unstreamableArrayBufferCalled = false;
let unstreamableBodyCancelled = false;
const bridgeFetch = async (input, init) => {
  const endpoint = new URL(typeof input === 'string' ? input : input.url);
  if (simulateUnstreamableLyricsResponse && endpoint.pathname.endsWith('/chat/completions')) {
    return {
      ok: true,
      status: 200,
      headers: { get: () => null },
      body: {
        cancel: async () => { unstreamableBodyCancelled = true; }
      },
      arrayBuffer: async () => {
        unstreamableArrayBufferCalled = true;
        return new ArrayBuffer(0);
      }
    };
  }
  return fetch(input, init);
};

const aceServer = http.createServer(async (request, response) => {
  const url = new URL(request.url || '/', 'http://127.0.0.1');
  if (request.headers.authorization === 'Bearer ace-test-key') aceApiKeySeen = true;

  if (url.pathname === '/health' && request.method === 'GET') {
    if (streamedOversizedAceHealthMetadata) return sendStreamedOversizedMetadataResponse(response);
    if (oversizedAceHealthMetadata) return sendOversizedMetadataResponse(response);
    return json(response, {
      code: 200,
      data: {
        status: 'ok',
        version: 'mock',
        models_initialized: aceModelIsLoaded,
        loaded_model: aceModelIsLoaded ? 'acestep-v15-turbo' : null,
        llm_initialized: aceLlmInitialized,
        loaded_lm_model: aceLlmInitialized ? 'acestep-5Hz-lm-0.6B' : null
      },
      error: null
    });
  }
  if (url.pathname === '/v1/models' && request.method === 'GET') {
    if (streamedOversizedAceModelsMetadata) return sendStreamedOversizedMetadataResponse(response);
    if (oversizedAceModelsMetadata) return sendOversizedMetadataResponse(response);
    return json(response, {
      code: 200,
      data: {
        models: [{ name: 'acestep-v15-turbo', is_default: true, is_loaded: aceModelIsLoaded }],
        default_model: 'acestep-v15-turbo',
        lm_models: [{ name: 'acestep-5Hz-lm-0.6B', is_loaded: aceLlmInitialized }],
        loaded_lm_model: aceLlmInitialized ? 'acestep-5Hz-lm-0.6B' : null,
        llm_initialized: aceLlmInitialized
      },
      error: null
    });
  }
  if (url.pathname === '/v1/init' && request.method === 'POST') {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    lastAceInitPayload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    aceInitCount += 1;
    if (aceInitResponseMode === 'valid' && aceInitShouldSucceed &&
        lastAceInitPayload.init_llm === true &&
        lastAceInitPayload.lm_model_path === 'acestep-5Hz-lm-0.6B' &&
        lastAceInitPayload.model === 'acestep-v15-turbo') {
      aceLlmInitialized = true;
    }
    if (aceInitDelayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, aceInitDelayMs));
    }
    if (aceInitResponseMode === 'oversized') {
      return sendOversizedMetadataResponse(response);
    }
    if (aceInitResponseMode === 'streamed-oversized') {
      return sendStreamedOversizedMetadataResponse(response);
    }
    if (aceInitResponseMode === 'invalid-json') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end('{"code":200,"data":');
      return;
    }
    if (aceInitResponseMode === 'invalid-mime') {
      response.writeHead(200, { 'Content-Type': 'text/html' });
      response.end('<html>not JSON</html>');
      return;
    }
    if (aceInitResponseMode === 'http-error') {
      response.writeHead(503, { 'Content-Type': 'application/json' });
      response.end(JSON.stringify({ error: 'provider unavailable' }));
      return;
    }
    return json(response, {
      code: 200,
      data: {
        message: 'Model initialization completed',
        loaded_model: 'acestep-v15-turbo',
        loaded_lm_model: aceLlmInitialized ? 'acestep-5Hz-lm-0.6B' : null,
        llm_initialized: aceLlmInitialized
      },
      error: null
    });
  }
  if (url.pathname === '/release_task' && request.method === 'POST') {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    lastAcePayload = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    aceReleaseCount += 1;
    if (aceReleaseDelayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, aceReleaseDelayMs));
    }
    return json(response, { code: 200, data: { task_id: 'task-001', status: 'queued' }, error: null });
  }
  if (url.pathname === '/query_result' && request.method === 'POST') {
    aceQueryCount += 1;
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const query = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    assert.deepEqual(query.task_id_list, ['task-001']);
    return json(response, {
      code: 200,
      data: [{
        task_id: 'task-001',
        status: 1,
        result: JSON.stringify([{
          file: '/v1/audio?path=generated.mp3',
          status: 1,
          metas: { duration: 42, bpm: 120 }
        }])
      }],
      error: null
    });
  }
  if (url.pathname === '/v1/audio' && request.method === 'GET') {
    response.writeHead(200, {
      'Content-Type': 'audio/mpeg',
      'Content-Length': String(audioBytes.length),
      'Cache-Control': 'no-store'
    });
    response.end(audioBytes);
    return;
  }
  json(response, { error: 'not_found' }, 404);
});

const lyricsServer = http.createServer(async (request, response) => {
  const url = new URL(request.url || '/', 'http://127.0.0.1');
  if (request.headers.authorization === 'Bearer lyrics-test-key') lyricsApiKeySeen = true;
  if (url.pathname === '/v1/models' && request.method === 'GET') {
    if (streamedOversizedLyricsModelsMetadata) return sendStreamedOversizedMetadataResponse(response);
    if (oversizedLyricsModelsMetadata) return sendOversizedMetadataResponse(response);
    return json(response, { data: [{ id: 'haldo-test-writer' }] });
  }
  if (url.pathname === '/v1/chat/completions' && request.method === 'POST') {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    llmRequest = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    lyricsRequestCount += 1;
    if (lyricsDelayMs > 0) {
      await new Promise(resolve => setTimeout(resolve, lyricsDelayMs));
    }
    if (lyricsShouldFailNext) {
      lyricsShouldFailNext = false;
      return json(response, { error: 'synthetic_provider_failure' }, 500);
    }
    if (lyricsResponseMode === 'oversized-content-length') {
      const payload = JSON.stringify({
        choices: [{ message: { content: 'x'.repeat(MAX_TEST_LYRICS_RESPONSE_BYTES + 1) } }]
      });
      response.writeHead(200, {
        'Content-Type': 'application/json',
        'Content-Length': String(Buffer.byteLength(payload))
      });
      response.end(payload);
      return;
    }
    if (lyricsResponseMode === 'oversized-stream') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.write('{"choices":[{"message":{"content":"');
      const chunk = 'x'.repeat(64 * 1024);
      for (let index = 0; index < 9; index += 1) response.write(chunk);
      response.end('"}}]}');
      return;
    }
    if (lyricsResponseMode === 'invalid-json') {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.end('{"choices":[{"message":');
      return;
    }
    return json(response, {
      choices: [{ message: { content: '[Strophe 1]\nEin neues Lied beginnt.\n[Refrain]\nWir gehen weiter im Licht.' } }]
    });
  }
  json(response, { error: 'not_found' }, 404);
});

let aceBase = '';
let lyricsBase = '';
let bridge;
let bridgeBase = '';
const checks = [];
function pass(label) {
  checks.push(label);
  console.log('PASS ' + label);
}

try {
  const aceStepWindowsStarter = await readFile(new URL('../start-acestep-ai.bat', import.meta.url), 'utf8');
  assert.match(aceStepWindowsStarter, /ACE_STEP_HOME/);
  assert.match(aceStepWindowsStarter, /call "start_api_server\.bat"/);
  assert.match(aceStepWindowsStarter, /if exist "start_api_server_rocm\.bat" goto :run_official_rocm/);
  assert.match(aceStepWindowsStarter, /if \/i "%ACE_STEP_BACKEND%"=="rocm" goto :run_rocm/);
  assert.match(aceStepWindowsStarter, /if \/i not "%ACE_STEP_BACKEND%"=="cuda" goto :invalid_backend/);
  assert.match(aceStepWindowsStarter, /AMD ROCm was selected/);
  assert.match(aceStepWindowsStarter, /ACE_STEP_BACKEND/);
  assert.match(aceStepWindowsStarter, /uv run acestep-api/);
  assert.match(aceStepWindowsStarter, /python "acestep\\api_server\.py"/);
  assert.doesNotMatch(aceStepWindowsStarter, /python -m acestep\.api_server/);
  pass('Windows-Starter wählt den passenden offiziellen CUDA-/ROCm-API-Launcher, weist ungültige Backends ab und schützt die dokumentierten CUDA-Fallbacks.');

  const oneClickStudioStarter = await readFile(new URL('../start-haldo-music-studio.bat', import.meta.url), 'utf8');
  assert.match(oneClickStudioStarter, /where node/);
  assert.match(oneClickStudioStarter, /NODE_MAJOR/);
  assert.match(oneClickStudioStarter, /if %NODE_MAJOR% LSS 22/);
  assert.match(oneClickStudioStarter, /ACE_STEP_HOME/);
  assert.match(oneClickStudioStarter, /ACE_STEP_BACKEND/);
  assert.match(oneClickStudioStarter, /start "ACE-Step 1\.5 API"/);
  assert.match(oneClickStudioStarter, /start-acestep-ai\.bat/);
  assert.match(oneClickStudioStarter, /start "HalDo Music AI Bridge"/);
  assert.match(oneClickStudioStarter, /start-haldo-music-ai\.bat/);
  assert.match(oneClickStudioStarter, /ACE_STEP_API_URL=http:\/\/127\.0\.0\.1:8001/);
  assert.match(oneClickStudioStarter, /HALDO_MUSIC_BRIDGE_PORT=8787/);
  assert.match(oneClickStudioStarter, /HALDO_MUSIC_STARTER_VALIDATE_ONLY/);
  assert.match(oneClickStudioStarter, /ACESTEP_API_KEY=%ACE_STEP_API_KEY%/);
  assert.match(oneClickStudioStarter, /ACE_STEP_API_KEY=%ACESTEP_API_KEY%/);
  assert.match(oneClickStudioStarter, /Nur ein erfolgreicher Healthcheck schaltet die KI-Song-Audiofunktion frei/);
  assert.doesNotMatch(oneClickStudioStarter, /setx\s+/i);
  assert.doesNotMatch(oneClickStudioStarter, /(?:sk-[A-Za-z0-9]{12,}|Bearer\s+[A-Za-z0-9._-]{16,})/i);
  pass('Windows-Einmalstarter prueft Voraussetzungen, startet ACE-Step und die Loopback-Bridge in getrennten Konsolen, synchronisiert optionale lokale Key-Variablen und verlangt weiterhin den Modell-Healthcheck.');

  const bridgeReadme = (await readFile(new URL('../tools/haldo-music-ai-bridge/README.md', import.meta.url), 'utf8')).replace(/\r\n?/g, '\n');
  const bashFence = String.fromCharCode(96).repeat(3) + 'bash\n';
  const lmInitStart = bridgeReadme.indexOf(bashFence + 'curl -X POST');
  const lmInitEnd = bridgeReadme.indexOf('\n' + String.fromCharCode(96).repeat(3), lmInitStart);
  assert.match(bridgeReadme, /start-haldo-music-studio\.bat/);
  assert.match(bridgeReadme, /set ACE_STEP_HOME=C:\\AI\\ACE-Step-1\.5/);
  assert.match(bridgeReadme, /Nur der Healthcheck der Bridge/);
  assert.ok(lmInitStart >= 0 && lmInitEnd > lmInitStart, 'The optional ACE-Step 5Hz LM initialization example must remain documented.');
  const lmInitLines = bridgeReadme.slice(lmInitStart + bashFence.length, lmInitEnd).split(String.fromCharCode(10));
  const hasSingleTrailingBackslash = (line) => line.endsWith('\\') && !line.endsWith('\\\\');
  assert.ok(hasSingleTrailingBackslash(lmInitLines[0] || ''), 'The curl command must use exactly one shell line-continuation backslash.');
  assert.ok(hasSingleTrailingBackslash(lmInitLines[1] || ''), 'The Content-Type line must use exactly one shell line-continuation backslash.');
  pass('Die optionale 5Hz-LM-Installationsanleitung enthält gültige Bash-Zeilenfortsetzungen für den curl-Aufruf.');

  assert.throws(() => createHalDoMusicBridgeServer({
    aceStepBaseUrl: 'ftp://127.0.0.1:8001',
    allowedOrigins: ['https://haldoaios-official.github.io']
  }), /ACE_STEP_API_URL_must_use_https_or_loopback/);
  pass('Lokale Providerziele akzeptieren nur HTTPS oder explizites HTTP-Loopback, keine fremden Protokolle.');

  aceBase = await listen(aceServer);
  lyricsBase = await listen(lyricsServer);
  bridge = createHalDoMusicBridgeServer({
    aceStepBaseUrl: aceBase,
    aceStepApiKey: 'ace-test-key',
    lyricsBaseUrl: lyricsBase + '/v1',
    lyricsModel: 'haldo-test-writer',
    lyricsApiKey: 'lyrics-test-key',
    allowedOrigins: ['https://haldoaios-official.github.io', 'http://localhost:4173'],
    pollMs: 750,
    timeoutMs: 10_000,
    fetchImpl: bridgeFetch
  });
  bridgeBase = await listen(bridge.server);

  const origin = 'https://haldoaios-official.github.io';
  const healthResponse = await fetch(bridgeBase + '/health', { headers: { Origin: origin } });
  assert.equal(healthResponse.status, 200);
  assert.equal(healthResponse.headers.get('access-control-allow-origin'), origin);
  const health = await healthResponse.json();
  assert.equal(health.audioReady, true);
  assert.equal(health.lyricsReady, true);
  assert.equal(health.provider, 'ACE-Step 1.5');
  assert.equal(health.aceStep.modelStatus, 'ready');
  assert.deepEqual(health.supportedLmModels, ['acestep-5Hz-lm-0.6B','acestep-5Hz-lm-1.7B','acestep-5Hz-lm-4B']);
  assert.deepEqual(health.aceStep.availableModels, ['acestep-v15-turbo']);
  assert.deepEqual(health.aceStep.loadedModels, ['acestep-v15-turbo']);
  assert.equal(health.aceStep.defaultModel, 'acestep-v15-turbo');
  assert.equal(health.llmReady, true);
  assert.equal(health.aceStep.llmModelStatus, 'ready');
  assert.equal(health.loadedLmModel, 'acestep-5Hz-lm-0.6B');
  pass('Health prüft geladenes DiT-Modell und initialisiertes 5Hz-LM; kein Schlüssel wird zurückgegeben.');

  oversizedAceHealthMetadata = true;
  const oversizedAceHealthResponse = await fetch(bridgeBase + '/health', { headers: { Origin: origin } });
  assert.equal(oversizedAceHealthResponse.status, 200);
  const oversizedAceHealth = await oversizedAceHealthResponse.json();
  assert.equal(oversizedAceHealth.audioReady, false);
  assert.equal(oversizedAceHealth.lyricsReady, true);
  assert.equal(oversizedAceHealth.aceStep, null);
  oversizedAceHealthMetadata = false;
  pass('ACE-Step /health-Metadaten über 512 KiB werden vor JSON-Parsing abgewiesen; unabhängige Lyrics-Funktion bleibt verfügbar.');

  oversizedAceModelsMetadata = true;
  const oversizedAceModelsResponse = await fetch(bridgeBase + '/health', { headers: { Origin: origin } });
  assert.equal(oversizedAceModelsResponse.status, 200);
  const oversizedAceModels = await oversizedAceModelsResponse.json();
  assert.equal(oversizedAceModels.audioReady, false);
  assert.equal(oversizedAceModels.lyricsReady, true);
  assert.equal(oversizedAceModels.aceStep.modelStatus, 'model_list_unavailable');
  oversizedAceModelsMetadata = false;
  pass('ACE-Step /v1/models-Metadaten über 512 KiB werden fail-closed behandelt, ohne Lyrics-Readiness zu beeinträchtigen.');

  oversizedLyricsModelsMetadata = true;
  const oversizedLyricsModelsResponse = await fetch(bridgeBase + '/health', { headers: { Origin: origin } });
  assert.equal(oversizedLyricsModelsResponse.status, 200);
  const oversizedLyricsModels = await oversizedLyricsModelsResponse.json();
  assert.equal(oversizedLyricsModels.audioReady, true);
  assert.equal(oversizedLyricsModels.lyricsReady, false);
  assert.equal(oversizedLyricsModels.lyricsModelStatus, 'model_list_unavailable');
  oversizedLyricsModelsMetadata = false;
  pass('Lyrics-/models-Metadaten über 512 KiB werden abgewiesen, während das geladene ACE-Step-Audiomodell bereit bleibt.');

  streamedOversizedAceHealthMetadata = true;
  const streamedOversizedAceHealthResponse = await fetch(bridgeBase + '/health', { headers: { Origin: origin } });
  assert.equal(streamedOversizedAceHealthResponse.status, 200);
  const streamedOversizedAceHealth = await streamedOversizedAceHealthResponse.json();
  assert.equal(streamedOversizedAceHealth.audioReady, false);
  assert.equal(streamedOversizedAceHealth.lyricsReady, true);
  assert.equal(streamedOversizedAceHealth.aceStep, null);
  streamedOversizedAceHealthMetadata = false;
  pass('ACE-Step /health-Metadaten über 512 KiB ohne Content-Length werden beim Stream-Lesen abgebrochen; Lyrics bleiben verfügbar.');

  streamedOversizedAceModelsMetadata = true;
  const streamedOversizedAceModelsResponse = await fetch(bridgeBase + '/health', { headers: { Origin: origin } });
  assert.equal(streamedOversizedAceModelsResponse.status, 200);
  const streamedOversizedAceModels = await streamedOversizedAceModelsResponse.json();
  assert.equal(streamedOversizedAceModels.audioReady, false);
  assert.equal(streamedOversizedAceModels.lyricsReady, true);
  assert.equal(streamedOversizedAceModels.aceStep.modelStatus, 'model_list_unavailable');
  streamedOversizedAceModelsMetadata = false;
  pass('ACE-Step /v1/models-Metadaten über 512 KiB ohne Content-Length werden fail-closed abgewiesen; Lyrics bleiben verfügbar.');

  streamedOversizedLyricsModelsMetadata = true;
  const streamedOversizedLyricsModelsResponse = await fetch(bridgeBase + '/health', { headers: { Origin: origin } });
  assert.equal(streamedOversizedLyricsModelsResponse.status, 200);
  const streamedOversizedLyricsModels = await streamedOversizedLyricsModelsResponse.json();
  assert.equal(streamedOversizedLyricsModels.audioReady, true);
  assert.equal(streamedOversizedLyricsModels.lyricsReady, false);
  assert.equal(streamedOversizedLyricsModels.lyricsModelStatus, 'model_list_unavailable');
  streamedOversizedLyricsModelsMetadata = false;
  pass('Lyrics-/models-Metadaten über 512 KiB ohne Content-Length werden beim Stream-Lesen abgebrochen; ACE-Step-Audio bleibt bereit.');

  aceModelIsLoaded = false;
  const downloadedOnlyHealthResponse = await fetch(bridgeBase + '/health', { headers: { Origin: origin } });
  assert.equal(downloadedOnlyHealthResponse.status, 200,
    'The optional Lyrics service may still be ready while the DiT model is not loaded.');
  const downloadedOnlyHealth = await downloadedOnlyHealthResponse.json();
  assert.equal(downloadedOnlyHealth.audioReady, false);
  assert.equal(downloadedOnlyHealth.lyricsReady, true);
  assert.equal(downloadedOnlyHealth.aceStep.modelStatus, 'model_not_loaded');
  const blockedDiTSong = await fetch(bridgeBase + '/api/music/songs', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'A song with own lyrics',
      lyrics: '[Verse 1] A new morning',
      durationSeconds: 42
    })
  });
  assert.equal(blockedDiTSong.status, 503);
  assert.deepEqual(await blockedDiTSong.json(), { ok: false, code: 'acestep_dit_model_not_ready' });
  assert.equal(aceReleaseCount, 0);
  aceModelIsLoaded = true;
  pass('Ein nur vorhandenes, aber nicht geladenes DiT-Checkpoint wird trotz erreichbarer Lyrics-KI nicht als Audio-bereit freigegeben.');

  const preflight = await fetch(bridgeBase + '/api/music/songs', {
    method: 'OPTIONS',
    headers: {
      Origin: origin,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type'
    }
  });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-private-network'), 'true');
  pass('CORS und Private-Network-Preflight erlauben nur die exakt freigegebenen HalDo-Origins.');

  const rejectedOrigin = await fetch(bridgeBase + '/api/music/songs', {
    method: 'POST',
    headers: { Origin: 'https://attacker.example', 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'must not be forwarded' })
  });
  assert.equal(rejectedOrigin.status, 403);
  assert.equal(aceReleaseCount, 0);
  assert.equal(rejectedOrigin.headers.get('access-control-allow-origin'), null);
  pass('Fremde Origins werden abgewiesen, bevor ein Musikauftrag an ACE-Step geht.');

  const lyricsResponse = await fetch(bridgeBase + '/api/music/lyrics', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'Ein Lied über Hoffnung und Zusammenhalt',
      language: 'de',
      genre: 'pop',
      mood: 'hopeful',
      structure: 'verse-chorus',
      culturalReviewRequired: false
    })
  });
  assert.equal(lyricsResponse.status, 200);
  const lyrics = await lyricsResponse.json();
  assert.match(lyrics.lyrics, /Ein neues Lied beginnt/);
  assert.equal(llmRequest.model, 'haldo-test-writer');
  assert.equal(llmRequest.messages[1].content.includes('Ein Lied über Hoffnung'), true);
  assert.equal(lyricsApiKeySeen, true);
  pass('KI-Lyrics werden über einen separaten OpenAI-kompatiblen Dienst erzeugt; dessen Schlüssel bleibt im lokalen Server.');

  // The local Lyrics provider is shared by all browser windows. A slow first
  // request must reserve the process slot before a second body is accepted.
  lyricsDelayMs = 1200;
  const lyricsCountBeforeParallel = lyricsRequestCount;
  let firstParallelLyrics;
  try {
    firstParallelLyrics = fetch(bridgeBase + '/api/music/lyrics', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Ein weiterer Song über Zusammenhalt' })
    });
    const lyricsDeadline = Date.now() + 3000;
    while (lyricsRequestCount === lyricsCountBeforeParallel && Date.now() < lyricsDeadline) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.equal(lyricsRequestCount, lyricsCountBeforeParallel + 1,
      'The first Lyrics request must reach the provider and hold the process slot.');
    const duplicateLyrics = await fetch(bridgeBase + '/api/music/lyrics', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'A second simultaneous lyrics request' })
    });
    assert.equal(duplicateLyrics.status, 429);
    assert.deepEqual(await duplicateLyrics.json(), {
      ok: false, code: 'lyrics_generation_in_progress'
    });
    assert.equal(duplicateLyrics.headers.get('retry-after'), '5');
    assert.equal(lyricsRequestCount, lyricsCountBeforeParallel + 1,
      'A parallel Lyrics request must not reach the provider.');
    const firstLyricsResponse = await firstParallelLyrics;
    assert.equal(firstLyricsResponse.status, 200);
    assert.match((await firstLyricsResponse.json()).lyrics, /Ein neues Lied beginnt/);
    assert.equal(lyricsRequestCount, lyricsCountBeforeParallel + 1);
    pass('Die lokale Bridge begrenzt parallele Lyrics-Anfragen pro Prozess: zweiter Request erhält 429 ohne zusätzlichen Provideraufruf.');
  } finally {
    lyricsDelayMs = 0;
    if (firstParallelLyrics) await firstParallelLyrics;
  }

  // A provider error must also release the slot so the user can retry.
  lyricsShouldFailNext = true;
  const failedLyricsResponse = await fetch(bridgeBase + '/api/music/lyrics', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'Ein Lied nach einem Providerfehler erneut versuchen' })
  });
  assert.equal(failedLyricsResponse.status, 502);
  assert.deepEqual(await failedLyricsResponse.json(), { ok: false, code: 'lyrics_provider_http_500' });
  const retryLyricsResponse = await fetch(bridgeBase + '/api/music/lyrics', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'Wiederholung nach Providerfehler' })
  });
  assert.equal(retryLyricsResponse.status, 200);
  assert.match((await retryLyricsResponse.json()).lyrics, /Ein neues Lied beginnt/);
  pass('Ein Lyrics-Providerfehler gibt den Slot frei; der nächste Auftrag kann sofort erneut erfolgreich ausgeführt werden.');

  // Declared and streamed oversized upstream replies must both be rejected.
  // The rejection is generic and the single-request slot must be released.
  for (const mode of ['oversized-content-length', 'oversized-stream']) {
    lyricsResponseMode = mode;
    const oversizedLyrics = await fetch(bridgeBase + '/api/music/lyrics', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Ein Lied mit begrenzter Providerantwort' })
    });
    assert.equal(oversizedLyrics.status, 502);
    assert.deepEqual(await oversizedLyrics.json(), {
      ok: false,
      code: 'lyrics_provider_response_too_large'
    });
    lyricsResponseMode = 'valid';
    const retryAfterOversize = await fetch(bridgeBase + '/api/music/lyrics', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Erneuter Versuch nach zu großer Antwort' })
    });
    assert.equal(retryAfterOversize.status, 200);
    assert.match((await retryAfterOversize.json()).lyrics, /Ein neues Lied beginnt/);
    pass('Lyrics-Antworten über 512 KiB (' + mode + ') werden vor JSON-Parsing begrenzt; Retry bleibt nach Fehler möglich.');
  }

  // A provider returning malformed JSON must produce a stable error and release the retry slot.
  lyricsResponseMode = 'invalid-json';
  const invalidLyricsJson = await fetch(bridgeBase + '/api/music/lyrics', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'Ein Lied nach einer fehlerhaften JSON-Antwort erneut versuchen' })
  });
  assert.equal(invalidLyricsJson.status, 502);
  assert.deepEqual(await invalidLyricsJson.json(), {
    ok: false,
    code: 'lyrics_provider_response_invalid_json'
  });
  lyricsResponseMode = 'valid';
  const retryAfterInvalidJson = await fetch(bridgeBase + '/api/music/lyrics', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'Erneuter Versuch nach fehlerhaftem JSON' })
  });
  assert.equal(retryAfterInvalidJson.status, 200);
  assert.match((await retryAfterInvalidJson.json()).lyrics, /Ein neues Lied beginnt/);
  pass('Ungültiges Lyrics-Provider-JSON liefert HTTP 502 mit stabilem Fehlercode; der nächste Auftrag kann sofort erneut erfolgreich ausgeführt werden.');

  // A non-streaming provider body must fail closed instead of buffering via arrayBuffer().
  unstreamableArrayBufferCalled = false;
  unstreamableBodyCancelled = false;
  simulateUnstreamableLyricsResponse = true;
  let unstreamableLyricsResponse;
  try {
    unstreamableLyricsResponse = await fetch(bridgeBase + '/api/music/lyrics', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Ein Lied mit nicht lesbarem Provider-Stream' })
    });
  } finally {
    simulateUnstreamableLyricsResponse = false;
  }
  assert.equal(unstreamableLyricsResponse.status, 502);
  assert.deepEqual(await unstreamableLyricsResponse.json(), {
    ok: false,
    code: 'lyrics_provider_response_stream_unavailable'
  });
  assert.equal(unstreamableBodyCancelled, true);
  assert.equal(unstreamableArrayBufferCalled, false);
  const retryAfterUnstreamable = await fetch(bridgeBase + '/api/music/lyrics', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'Erneuter Versuch nach nicht lesbarem Stream' })
  });
  assert.equal(retryAfterUnstreamable.status, 200);
  assert.match((await retryAfterUnstreamable.json()).lyrics, /Ein neues Lied beginnt/);
  pass('Lyrics-Antworten ohne lesbaren Stream werden vor jeder Vollpufferung fail-closed abgewiesen; Body wird abgebrochen, arrayBuffer bleibt ungenutzt und Retry funktioniert.');

  aceLlmInitialized = false;
  const noLmHealthResponse = await fetch(bridgeBase + '/health', { headers: { Origin: origin } });
  assert.equal(noLmHealthResponse.status, 200);
  const noLmHealth = await noLmHealthResponse.json();
  assert.equal(noLmHealth.audioReady, true);
  assert.equal(noLmHealth.llmReady, false);
  assert.equal(noLmHealth.aceStep.llmModelStatus, 'not_initialized');
  pass('DiT-Audio bleibt bereit, während der optionale 5Hz-LM-Status separat als nicht initialisiert erkannt wird.');

  const missingLmSong = await fetch(bridgeBase + '/api/music/songs', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'A song idea without lyrics', durationSeconds: 42 })
  });
  assert.equal(missingLmSong.status, 503);
  assert.deepEqual(await missingLmSong.json(), {
    ok: false,
    code: 'acestep_5hz_lm_not_initialized'
  });
  assert.equal(aceReleaseCount, 0,
    'Sample mode must be blocked before submitting a task when the 5Hz LM is unavailable.');

  const explicitThinkingSong = await fetch(bridgeBase + '/api/music/songs', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'A song with explicit LM codes',
      lyrics: '[Verse 1] A new morning',
      durationSeconds: 42,
      thinking: true
    })
  });
  assert.equal(explicitThinkingSong.status, 503);
  assert.deepEqual(await explicitThinkingSong.json(), {
    ok: false,
    code: 'acestep_5hz_lm_not_initialized'
  });
  assert.equal(aceReleaseCount, 0);
  pass('Songideen ohne Lyrics und expliziter LM-Modus werden ohne initialisiertes 5Hz-LM vor dem Submit abgewiesen.');

  const instrumentalFirstWithoutLm = await fetch(bridgeBase + '/api/music/songs', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'A slow instrumental with daf and strings',
      durationSeconds: 42,
      creationMode: 'instrumental-first',
      thinking: true
    })
  });
  assert.equal(instrumentalFirstWithoutLm.status, 200);
  assert.equal(instrumentalFirstWithoutLm.headers.get('content-type'), 'audio/mpeg');
  assert.deepEqual(Buffer.from(await instrumentalFirstWithoutLm.arrayBuffer()), audioBytes);
  assert.equal(aceReleaseCount, 1);
  assert.equal(lastAcePayload.thinking, false,
    'Instrumental-first must stay on the DiT path even when a stale thinking flag is present.');
  assert.equal(lastAcePayload.lyrics, '');
  pass('Instrumental-first generiert ohne 5Hz-Zusatzmodell, auch wenn thinking=true mitgesendet wird.');

  // Reset the counters so the following submit/poll fixtures stay independent.
  aceReleaseCount = 0;
  aceQueryCount = 0;

  const invalidLmModel = await fetch(bridgeBase + '/api/music/language-model/init', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ lmModel: '../outside-model' })
  });
  assert.equal(invalidLmModel.status, 400);
  assert.deepEqual(await invalidLmModel.json(), { ok: false, code: 'invalid_lm_model_name' });
  assert.equal(aceInitCount, 0, 'Invalid model paths must never reach ACE-Step /v1/init.');

  const unknownLmModel = await fetch(bridgeBase + '/api/music/language-model/init', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ lmModel: 'acestep-5Hz-lm-99B' })
  });
  assert.equal(unknownLmModel.status, 404);
  assert.deepEqual(await unknownLmModel.json(), { ok: false, code: 'acestep_lm_model_unavailable' });
  assert.equal(aceInitCount, 0);
  pass('5Hz-Modellinitialisierung akzeptiert nur sichere, bekannte ACE-Step-Modellnamen und blockiert Pfadmanipulationen.');

  aceModelIsLoaded = false;
  const blockedLmInit = await fetch(bridgeBase + '/api/music/language-model/init', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ lmModel: 'acestep-5Hz-lm-0.6B' })
  });
  assert.equal(blockedLmInit.status, 503);
  assert.deepEqual(await blockedLmInit.json(), { ok: false, code: 'acestep_dit_model_not_ready' });
  assert.equal(aceInitCount, 0, 'The 5Hz LM must not load before the DiT model is ready.');
  aceModelIsLoaded = true;

  const loadLmResponse = await fetch(bridgeBase + '/api/music/language-model/init', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ lmModel: 'acestep-5Hz-lm-0.6B' })
  });
  assert.equal(loadLmResponse.status, 200);
  const loadedLm = await loadLmResponse.json();
  assert.equal(loadedLm.ok, true);
  assert.equal(loadedLm.code, 'acestep_lm_initialized');
  assert.equal(loadedLm.llmReady, true);
  assert.equal(loadedLm.loadedLmModel, 'acestep-5Hz-lm-0.6B');
  assert.deepEqual(lastAceInitPayload, {
    model: 'acestep-v15-turbo',
    init_llm: true,
    lm_model_path: 'acestep-5Hz-lm-0.6B'
  });
  assert.equal(aceInitCount, 1);
  assert.equal(aceApiKeySeen, true, 'ACE-Step API keys must stay server-side during model initialization.');
  const alreadyReadyLm = await fetch(bridgeBase + '/api/music/language-model/init', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ lmModel: 'acestep-5Hz-lm-0.6B' })
  });
  assert.equal(alreadyReadyLm.status, 200);
  assert.equal((await alreadyReadyLm.json()).code, 'acestep_lm_already_ready');
  assert.equal(aceInitCount, 1, 'Loading an already initialized 5Hz model must not trigger another expensive initialization.');
  pass('5Hz-Modell wird über den offiziellen /v1/init-Endpunkt geladen, mit serverseitigem Schlüssel geschützt und anschließend per Healthcheck verifiziert.');

  // Simulate a slow model download/init. A second browser window must be
  // rejected before it can start another expensive /v1/init request.
  aceLlmInitialized = false;
  aceInitDelayMs = 1200;
  const initCountBeforeParallel = aceInitCount;
  let firstParallelInit;
  try {
    firstParallelInit = fetch(bridgeBase + '/api/music/language-model/init', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ lmModel: 'acestep-5Hz-lm-0.6B' })
    });
    const deadline = Date.now() + 3000;
    while (aceInitCount === initCountBeforeParallel && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.equal(aceInitCount, initCountBeforeParallel + 1,
      'The first 5Hz request must reach ACE-Step and hold the initialization slot.');
    const duplicateInit = await fetch(bridgeBase + '/api/music/language-model/init', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ lmModel: 'acestep-5Hz-lm-0.6B' })
    });
    assert.equal(duplicateInit.status, 429);
    assert.deepEqual(await duplicateInit.json(), {
      ok: false, code: 'acestep_lm_initialization_in_progress'
    });
    assert.equal(duplicateInit.headers.get('retry-after'), '10');
    assert.equal(aceInitCount, initCountBeforeParallel + 1,
      'A parallel request must not reach ACE-Step /v1/init.');
    const firstInitResponse = await firstParallelInit;
    assert.equal(firstInitResponse.status, 200);
    const firstInitResult = await firstInitResponse.json();
    assert.equal(firstInitResult.ok, true);
    assert.equal(firstInitResult.loadedLmModel, 'acestep-5Hz-lm-0.6B');
    assert.equal(aceInitCount, initCountBeforeParallel + 1);
    pass('Die lokale Bridge verhindert parallele 5Hz-Modellinitialisierung; ein zweiter Browser-Request erhält 429 ohne zusätzlichen /v1/init-Aufruf.');
  } finally {
    aceInitDelayMs = 0;
    if (firstParallelInit) await firstParallelInit;
  }

  aceLlmInitialized = false;
  aceInitShouldSucceed = false;
  const initCountBeforeUnverified = aceInitCount;
  const unverifiedLmResponse = await fetch(bridgeBase + '/api/music/language-model/init', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ lmModel: 'acestep-5Hz-lm-0.6B' })
  });
  assert.equal(unverifiedLmResponse.status, 502);
  assert.deepEqual(await unverifiedLmResponse.json(), { ok: false, code: 'acestep_lm_initialization_unverified' });
  assert.equal(aceInitCount, initCountBeforeUnverified + 1);
  pass('Ein HTTP-200-Init ohne bestätigtes geladenes Language-Model wird niemals als Erfolg gemeldet.');

  // A failed verification must release the per-process initialization slot.
  // Retry the same model immediately and require a real second provider call.
  aceLlmInitialized = false;
  aceInitShouldSucceed = true;
  const initCountBeforeFailureRetry = aceInitCount;
  const retriedLmResponse = await fetch(bridgeBase + '/api/music/language-model/init', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ lmModel: 'acestep-5Hz-lm-0.6B' })
  });
  assert.equal(retriedLmResponse.status, 200);
  const retriedLm = await retriedLmResponse.json();
  assert.equal(retriedLm.ok, true);
  assert.equal(retriedLm.code, 'acestep_lm_initialized');
  assert.equal(retriedLm.loadedLmModel, 'acestep-5Hz-lm-0.6B');
  assert.equal(aceInitCount, initCountBeforeFailureRetry + 1,
    'A failed initialization must not leave the slot locked; retry must reach ACE-Step exactly once.');
  pass('Nach einem nicht verifizierten Provider-Init wird die 5Hz-Sperre freigegeben; ein erneuter Init kann das Modell erfolgreich laden.');

  // The optional 5Hz /v1/init response is treated as untrusted upstream
  // JSON: enforce the declared and streamed byte limits before parsing it.
  for (const [mode, expectedCode] of [
    ['oversized', 'acestep_lm_initialization_response_too_large'],
    ['streamed-oversized', 'acestep_lm_initialization_response_too_large'],
    ['invalid-json', 'acestep_lm_initialization_invalid_json'],
    ['invalid-mime', 'acestep_lm_initialization_content_type_invalid'],
    ['http-error', 'acestep_lm_initialization_failed']
  ]) {
    aceLlmInitialized = false;
    aceInitShouldSucceed = true;
    aceInitResponseMode = mode;
    const initCountBeforeRejectedResponse = aceInitCount;
    const rejectedInit = await fetch(bridgeBase + '/api/music/language-model/init', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ lmModel: 'acestep-5Hz-lm-0.6B' })
    });
    assert.equal(rejectedInit.status, 502, mode);
    assert.deepEqual(await rejectedInit.json(), { ok: false, code: expectedCode }, mode);
    assert.equal(aceInitCount, initCountBeforeRejectedResponse + 1, mode);
    assert.equal(aceLlmInitialized, false, mode);
  }
  aceInitResponseMode = 'valid';
  aceLlmInitialized = false;
  aceInitShouldSucceed = true;
  const initCountBeforeBoundedRetry = aceInitCount;
  const boundedRetry = await fetch(bridgeBase + '/api/music/language-model/init', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ lmModel: 'acestep-5Hz-lm-0.6B' })
  });
  assert.equal(boundedRetry.status, 200);
  assert.equal((await boundedRetry.json()).code, 'acestep_lm_initialized');
  assert.equal(aceInitCount, initCountBeforeBoundedRetry + 1);
  pass('5Hz /v1/init verwirft deklarierte und chunked Antworten über 512 KiB, fehlerhaftes JSON, falschen MIME-Typ und HTTP-Fehler; ein sauberer Retry bleibt möglich.');

  aceLlmInitialized = true;
  aceInitShouldSucceed = true;

  const releasesBeforeUnsupportedMode = aceReleaseCount;
  const unsupportedModeResponse = await fetch(bridgeBase + '/api/music/songs', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'A melody hummed into the microphone',
      durationSeconds: 42,
      creationMode: 'hummed-melody'
    })
  });
  assert.equal(unsupportedModeResponse.status, 422);
  assert.deepEqual(await unsupportedModeResponse.json(), {
    ok: false, code: 'ace_step_creation_mode_not_supported'
  });
  assert.equal(aceReleaseCount, releasesBeforeUnsupportedMode,
    'An unsupported creation mode must be rejected before the ACE-Step provider receives a job.');
  pass('Noch nicht implementierte Audio-/MIDI-/Edit-Modi werden vor dem ACE-Step-Aufruf klar abgewiesen.');

  const songResponse = await fetch(bridgeBase + '/api/music/songs', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'Emotionaler moderner Song über Licht und Hoffnung',
      lyrics: '[Verse 1] Wir gehen weiter',
      language: 'de',
      genre: 'pop',
      mood: 'hopeful',
      style: 'modern',
      regionalForm: 'none',
      instrumentNames: ['Piano', 'Streicher'],
      voice: 'female',
      voiceTone: 'warm',
      voiceDelivery: 'singing',
      voiceCount: 1,
      durationSeconds: 42,
      bpm: 120,
      keyScale: 'D minor',
      timeSignature: '4/4'
    })
  });
  assert.equal(songResponse.status, 200);
  assert.equal(songResponse.headers.get('access-control-allow-origin'), origin,
    'A successful browser audio response must carry the exact allowed CORS origin.');
  assert.equal(songResponse.headers.get('vary'), 'Origin');
  assert.equal(songResponse.headers.get('access-control-expose-headers'),
    'Content-Disposition, X-HalDo-Audio-Provider, X-HalDo-Audio-Duration',
    'The browser must be able to read the original filename, provider and duration metadata.');
  assert.equal(songResponse.headers.get('content-type'), 'audio/mpeg');
  assert.equal(songResponse.headers.get('x-haldo-audio-provider'), 'ACE-Step 1.5');
  assert.equal(Number(songResponse.headers.get('x-haldo-audio-duration')), 42);
  assert.deepEqual(Buffer.from(await songResponse.arrayBuffer()), audioBytes);
  assert.equal(aceReleaseCount, 1);
  assert.equal(aceQueryCount, 1);
  assert.equal(aceApiKeySeen, true);
  assert.equal(lastAcePayload.audio_duration, 42);
  assert.equal(lastAcePayload.bpm, 120);
  assert.equal(lastAcePayload.key_scale, 'D minor');
  assert.equal(lastAcePayload.time_signature, '4');
  assert.equal(lastAcePayload.vocal_language, 'de');
  assert.equal(lastAcePayload.audio_format, 'mp3');
  assert.equal(lastAcePayload.task_type, 'text2music');
  assert.equal(lastAcePayload.thinking, false,
    'User-provided lyrics must use the normal DiT path without requiring the optional 5Hz LM.');
  pass('Songgenerierung sendet echte Parameter, wartet auf Providerstatus 1 und liefert erst danach dekodierbare Audio-Bytes.');

  const instrumentalResponse = await fetch(bridgeBase + '/api/music/songs', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'A peaceful instrumental piano and strings piece',
      durationSeconds: 42,
      instrumental: true,
      voice: 'instrumental'
    })
  });
  assert.equal(instrumentalResponse.status, 200);
  assert.deepEqual(Buffer.from(await instrumentalResponse.arrayBuffer()), audioBytes);
  assert.equal(aceReleaseCount, 2);
  assert.equal(aceQueryCount, 2);
  assert.equal(lastAcePayload.thinking, false);
  assert.equal(lastAcePayload.lyrics, '');
  assert.equal(lastAcePayload.sample_mode, undefined);
  pass('Instrumentalproduktion verwendet den DiT-Pfad auch ohne 5Hz-LM und ohne Liedtext.');

  aceLlmInitialized = true;
  const sampleResponse = await fetch(bridgeBase + '/api/music/songs', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: 'A cinematic song about hope', durationSeconds: 42 })
  });
  assert.equal(sampleResponse.status, 200);
  assert.deepEqual(Buffer.from(await sampleResponse.arrayBuffer()), audioBytes);
  assert.equal(aceReleaseCount, 3);
  assert.equal(aceQueryCount, 3);
  assert.equal(lastAcePayload.sample_mode, true);
  assert.equal(lastAcePayload.sample_query, 'A cinematic song about hope');
  pass('Sample-Modus wird wieder freigegeben, sobald das ACE-Step-5Hz-LM tatsächlich initialisiert ist.');

  const releaseCountBeforeParallel = aceReleaseCount;
  aceReleaseDelayMs = 1500;
  let firstParallelSong;
  try {
    firstParallelSong = fetch(bridgeBase + '/api/music/songs', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'A controlled single-flight concurrency test',
        lyrics: '[Verse 1] A quiet morning rises',
        durationSeconds: 42
      })
    });
    const deadline = Date.now() + 3000;
    while (aceReleaseCount === releaseCountBeforeParallel && Date.now() < deadline) {
      await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.equal(aceReleaseCount, releaseCountBeforeParallel + 1,
      'The first local song must hold the server-side generation slot.');
    const duplicateSong = await fetch(bridgeBase + '/api/music/songs', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt: 'A second tab must not start another expensive model job',
        lyrics: '[Verse 1] Duplicate request',
        durationSeconds: 42
      })
    });
    assert.equal(duplicateSong.status, 429);
    assert.deepEqual(await duplicateSong.json(), {
      ok: false, code: 'song_generation_in_progress'
    });
    assert.equal(duplicateSong.headers.get('retry-after'), '5');
    assert.equal(aceReleaseCount, releaseCountBeforeParallel + 1,
      'A parallel request must not reach ACE-Step.');
    const firstResponse = await firstParallelSong;
    assert.equal(firstResponse.status, 200);
    assert.deepEqual(Buffer.from(await firstResponse.arrayBuffer()), audioBytes);
    assert.equal(aceReleaseCount, releaseCountBeforeParallel + 1);
    pass('Die lokale Bridge erzwingt tabübergreifend genau einen laufenden Songjob; parallele Requests erhalten 429 ohne Provider-Aufruf.');
  } finally {
    aceReleaseDelayMs = 0;
    if (firstParallelSong) {
      const completed = await firstParallelSong;
      if (!completed.bodyUsed) await completed.arrayBuffer();
    }
  }

  const releaseCountBeforeProtectedForm = aceReleaseCount;
  const protectedForm = await fetch(bridgeBase + '/api/music/songs', {
    method: 'POST',
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt: 'Cultural test',
      regionalForm: 'qewl',
      culturalReviewRequired: true,
      culturalApprovalForm: ''
    })
  });
  assert.equal(protectedForm.status, 403);
  assert.equal(aceReleaseCount, releaseCountBeforeProtectedForm,
    'Geschützte Form muss vor dem Provideraufruf gestoppt werden.');
  pass('Geschützte kulturelle Formen werden vor dem Provideraufruf ohne ausdrückliche Bestätigung blockiert.');

  const unavailableModelBridge = createHalDoMusicBridgeServer({
    aceStepBaseUrl: aceBase,
    model: 'acestep-v15-model-not-loaded',
    allowedOrigins: [origin],
    timeoutMs: 5000
  });
  const unavailableModelBase = await listen(unavailableModelBridge.server);
  try {
    const unavailableModelResponse = await fetch(unavailableModelBase + '/health', { headers: { Origin: origin } });
    assert.equal(unavailableModelResponse.status, 503);
    const unavailableModelHealth = await unavailableModelResponse.json();
    assert.equal(unavailableModelHealth.audioReady, false);
    assert.equal(unavailableModelHealth.code, 'model_unavailable');
    assert.equal(unavailableModelHealth.aceStep.modelStatus, 'requested_model_unavailable');
    pass('ACE-Step wird nicht als bereit gemeldet, wenn das konfigurierte Modell in /v1/models fehlt.');
  } finally {
    await unavailableModelBridge.close();
  }

  const lyricsOnlyBridge = createHalDoMusicBridgeServer({
    aceStepBaseUrl: aceBase,
    aceStepApiKey: 'ace-test-key',
    model: 'acestep-v15-model-not-loaded',
    lyricsBaseUrl: lyricsBase + '/v1',
    lyricsModel: 'haldo-test-writer',
    lyricsApiKey: 'lyrics-test-key',
    allowedOrigins: [origin],
    timeoutMs: 5000
  });
  const lyricsOnlyBase = await listen(lyricsOnlyBridge.server);
  try {
    const lyricsOnlyResponse = await fetch(lyricsOnlyBase + '/health', { headers: { Origin: origin } });
    assert.equal(lyricsOnlyResponse.status, 200);
    const lyricsOnlyHealth = await lyricsOnlyResponse.json();
    assert.equal(lyricsOnlyHealth.audioReady, false);
    assert.equal(lyricsOnlyHealth.lyricsReady, true);
    assert.equal(lyricsOnlyHealth.code, 'lyrics_connected');
    assert.equal(lyricsOnlyHealth.aceStep.modelStatus, 'requested_model_unavailable');
    pass('Lyrics-Dienst bleibt nutzbar, auch wenn das ACE-Step-Audiomodell nicht geladen ist.');
  } finally {
    await lyricsOnlyBridge.close();
  }

  const unavailableLyricsBridge = createHalDoMusicBridgeServer({
    aceStepBaseUrl: aceBase,
    aceStepApiKey: 'ace-test-key',
    lyricsBaseUrl: lyricsBase + '/v1',
    lyricsModel: 'haldo-model-that-is-not-loaded',
    lyricsApiKey: 'lyrics-test-key',
    allowedOrigins: [origin],
    timeoutMs: 5000
  });
  const unavailableLyricsBase = await listen(unavailableLyricsBridge.server);
  try {
    const unavailableLyricsResponse = await fetch(unavailableLyricsBase + '/health', { headers: { Origin: origin } });
    assert.equal(unavailableLyricsResponse.status, 200);
    const unavailableLyricsHealth = await unavailableLyricsResponse.json();
    assert.equal(unavailableLyricsHealth.audioReady, true);
    assert.equal(unavailableLyricsHealth.lyricsReady, false);
    assert.equal(unavailableLyricsHealth.lyricsModelStatus, 'requested_model_unavailable');
    assert.deepEqual(unavailableLyricsHealth.availableLyricsModels, ['haldo-test-writer']);
    pass('Lyrics-Dienst wird nur freigegeben, wenn das konfigurierte Modell in /models vorhanden ist; Audio bleibt davon unabhängig.');
  } finally {
    await unavailableLyricsBridge.close();
  }

  const unconfigured = createHalDoMusicBridgeServer({
    aceStepBaseUrl: aceBase,
    allowedOrigins: [origin],
    timeoutMs: 5000
  });
  const unconfiguredBase = await listen(unconfigured.server);
  try {
    const noLyrics = await fetch(unconfiguredBase + '/api/music/lyrics', {
      method: 'POST',
      headers: { Origin: origin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: 'Test' })
    });
    assert.equal(noLyrics.status, 503);
    assert.deepEqual(await noLyrics.json(), { ok: false, code: 'lyrics_provider_not_configured' });
    pass('Ohne getrennten Lyrics-Dienst wird kein zufälliger oder erfundener KI-Liedtext ausgegeben.');
  } finally {
    await unconfigured.close();
  }

  const notFound = await fetch(bridgeBase + '/api/music/not-a-route', { headers: { Origin: origin } });
  assert.equal(notFound.status, 404);
  assert.equal(aceApiKeySeen, true);
  pass('Unbekannte Bridge-Routen bleiben geschlossen; Anbieterzugangsdaten werden nur serverseitig gesendet.');

  console.log('HalDo local Music AI bridge: ' + checks.length + '/' + checks.length + ' contract groups passed.');
} finally {
  if (bridge) await bridge.close();
  await close(aceServer);
  await close(lyricsServer);
}
