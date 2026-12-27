import assert from 'node:assert/strict';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {
  mkdtemp,
  readFile,
  rm,
  writeFile
} from 'node:fs/promises';
import {
  parseArguments,
  runGenerationSmokeTest
} from './check-haldo-music-ai-generation.mjs';

const origin = 'http://127.0.0.1:4173';
const audioBytes = Buffer.alloc(512, 0x5a);
audioBytes.set([0xff, 0xfb, 0x90, 0x64], 0);
const state = {
  audioReady: true,
  responseMode: 'valid',
  generationCount: 0,
  lastRequest: null
};

const server = http.createServer(async (request, response) => {
  const requestOrigin = request.headers.origin || '';
  if (request.method === 'GET' && request.url === '/health') {
    const ready = state.audioReady;
    response.writeHead(ready ? 200 : 503, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': requestOrigin,
      'Vary': 'Origin',
      'Cache-Control': 'no-store'
    });
    response.end(JSON.stringify({
      ok: ready,
      audioReady: ready,
      model: 'acestep-v15-turbo',
      llmReady: false,
      lyricsReady: false,
      aceStep: {
        modelStatus: ready ? 'ready' : 'model_not_loaded',
        availableModels: ['acestep-v15-turbo'],
        loadedModels: ready ? ['acestep-v15-turbo'] : []
      }
    }));
    return;
  }

  if (request.method === 'POST' && request.url === '/api/music/songs') {
    state.generationCount += 1;
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    state.lastRequest = JSON.parse(Buffer.concat(chunks).toString('utf8'));

    if (state.responseMode === 'provider-error') {
      response.writeHead(503, {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': requestOrigin,
        'Vary': 'Origin'
      });
      response.end(JSON.stringify({ ok: false, code: 'model_not_loaded', detail: 'secret must not be shown' }));
      return;
    }

    const headers = {
      'Content-Type': state.responseMode === 'bad-type' ? 'application/json' : 'audio/mpeg',
      'Access-Control-Allow-Origin': state.responseMode === 'bad-origin' ? 'https://wrong.example' : requestOrigin,
      'Content-Disposition': 'attachment; filename="HalDo-KI-Song.mp3"',
      'X-HalDo-Audio-Provider': state.responseMode === 'bad-provider' ? 'Unknown Provider' : 'ACE-Step 1.5',
      'X-HalDo-Audio-Duration': '30',
      'Cache-Control': 'no-store',
      'Vary': 'Origin'
    };
    response.writeHead(200, headers);
    const id3Only = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
    const body = state.responseMode === 'bad-audio'
      ? Buffer.from('not an audio file')
      : state.responseMode === 'id3-only'
        ? id3Only
        : audioBytes;
    response.end(body);
    return;
  }

  response.writeHead(404, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify({ ok: false, code: 'not_found' }));
});

await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});

const address = server.address();
const bridgeUrl = 'http://127.0.0.1:' + address.port;
const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'haldo-music-ai-generation-'));

function options(extra = {}) {
  return {
    bridgeUrl,
    origin,
    fetchImpl: fetch,
    probeCommand: false,
    durationSeconds: 30,
    ...extra
  };
}

try {
  const dryRun = await runGenerationSmokeTest(options());
  assert.equal(dryRun.exitCode, 0);
  assert.equal(dryRun.stage, 'ready');
  assert.equal(dryRun.generationRequested, false);
  assert.equal(state.generationCount, 0);
  console.log('PASS Standardlauf prüft nur Bridge/DiT und sendet keinen Songauftrag.');

  state.audioReady = false;
  const notReady = await runGenerationSmokeTest(options({ confirmGeneration: true }));
  assert.equal(notReady.exitCode, 1);
  assert.equal(notReady.stage, 'readiness');
  assert.equal(state.generationCount, 0);
  state.audioReady = true;
  console.log('PASS Nicht geladenes DiT-Modell blockiert die Generierung vor dem POST.');

  let remoteRequestCount = 0;
  const remote = await runGenerationSmokeTest(options({
    bridgeUrl: 'https://music-provider.example',
    confirmGeneration: true,
    fetchImpl: async () => {
      remoteRequestCount += 1;
      throw new Error('Remote request must never be attempted.');
    }
  }));
  assert.equal(remote.exitCode, 2);
  assert.equal(remote.stage, 'configuration');
  assert.equal(remoteRequestCount, 0);
  console.log('PASS Remote-Bridge-URLs werden vor jedem Netzwerkaufruf abgewiesen.');

  const invalidDuration = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    durationSeconds: 29
  }));
  assert.equal(invalidDuration.exitCode, 2);
  assert.equal(invalidDuration.code, 'duration_must_be_30_to_600_seconds');
  assert.equal(state.generationCount, 0);
  console.log('PASS Unzulässige Songdauer wird vor einem Modellauftrag zurückgewiesen.');

  const existingOutput = path.join(tempRoot, 'existing.mp3');
  await writeFile(existingOutput, Buffer.from('keep this existing user file'));
  const protectedOutput = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: existingOutput
  }));
  assert.equal(protectedOutput.exitCode, 2);
  assert.equal(protectedOutput.code, 'output_file_exists_use_overwrite');
  assert.equal(state.generationCount, 0);
  assert.equal((await readFile(existingOutput)).toString(), 'keep this existing user file');
  console.log('PASS Vorhandene MP3-Dateien bleiben ohne ausdrückliches --overwrite unverändert.');

  const outputPath = path.join(tempRoot, 'real-local-generation.mp3');
  const generated = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath,
    prompt: 'An original calm instrumental test with warm piano and gentle strings.'
  }));
  assert.equal(generated.exitCode, 0);
  assert.equal(generated.stage, 'completed');
  assert.equal(generated.audioSaved, true);
  assert.equal(generated.provider, 'ACE-Step 1.5');
  assert.equal(generated.durationSeconds, 30);
  assert.equal(generated.decode.status, 'skipped');
  assert.deepEqual(await readFile(outputPath), audioBytes);
  assert.equal(state.generationCount, 1);
  assert.equal(state.lastRequest.instrumental, true);
  assert.equal(state.lastRequest.voice, 'instrumental');
  assert.equal(state.lastRequest.creationMode, 'instrumental-first');
  assert.equal(state.lastRequest.durationSeconds, 30);
  assert.equal(state.lastRequest.thinking, false);
  assert.equal(Object.hasOwn(state.lastRequest, 'lyrics'), false);
  console.log('PASS Bestätigter Instrumentaltest sendet DiT-only-Parameter und speichert echte MP3-Bytes aus der lokalen Bridge.');

  const overwriteRun = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    overwrite: true,
    outputPath: existingOutput
  }));
  assert.equal(overwriteRun.exitCode, 0);
  assert.deepEqual(await readFile(existingOutput), audioBytes);
  console.log('PASS --overwrite ersetzt eine vorhandene Ausgabedatei nur nach ausdrücklicher Auswahl.');

  for (const [mode, expectedCode] of [
    ['bad-type', 'audio_content_type_invalid'],
    ['bad-origin', 'audio_origin_header_mismatch'],
    ['bad-provider', 'audio_provider_header_invalid'],
    ['bad-audio', 'audio_mp3_signature_invalid'],
    ['id3-only', 'audio_mp3_signature_invalid']
  ]) {
    state.responseMode = mode;
    const badPath = path.join(tempRoot, mode + '.mp3');
    const invalid = await runGenerationSmokeTest(options({
      confirmGeneration: true,
      outputPath: badPath
    }));
    assert.equal(invalid.exitCode, 1);
    assert.equal(invalid.code, expectedCode);
    await assert.rejects(readFile(badPath), error => error && error.code === 'ENOENT');
    console.log('PASS Ungültige Providerantwort (' + mode + ') wird abgewiesen und nicht als MP3 gespeichert.');
  }

  state.responseMode = 'provider-error';
  const providerError = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: path.join(tempRoot, 'provider-error.mp3')
  }));
  assert.equal(providerError.exitCode, 1);
  assert.equal(providerError.code, 'model_not_loaded');
  assert.equal(JSON.stringify(providerError).includes('secret must not be shown'), false);
  console.log('PASS Providerfehler werden als stabiler Diagnosecode ausgegeben; Antwortdetails/Secrets werden nicht übernommen.');

  assert.deepEqual(parseArguments(['--confirm-generation', '--duration-seconds', '45', '--overwrite']), {
    help: false,
    confirmGeneration: true,
    overwrite: true,
    bridgeUrl: undefined,
    origin: undefined,
    prompt: undefined,
    durationSeconds: 45,
    timeoutMs: 15 * 60 * 1000,
    outputPath: 'haldo-music-ai-smoke-test.mp3'
  });
  assert.throws(() => parseArguments(['--unknown-option']));
  console.log('PASS CLI-Argumente akzeptieren explizite Generierung und lehnen unbekannte Optionen ab.');

  console.log('HalDo local Music AI generation smoke utility: 14/14 scenarios passed.');
} finally {
  await new Promise(resolve => server.close(resolve));
  await rm(tempRoot, { recursive: true, force: true });
}
