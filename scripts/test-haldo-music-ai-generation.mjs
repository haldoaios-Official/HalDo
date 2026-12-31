import assert from 'node:assert/strict';
import http from 'node:http';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import {
  mkdtemp,
  readFile,
  rm,
  writeFile
} from 'node:fs/promises';
import {
  formatSuccessResult,
  parseArguments,
  runGenerationSmokeTest
} from './check-haldo-music-ai-generation.mjs';

const origin = 'http://127.0.0.1:4173';
const tempRoot = await mkdtemp(path.join(os.tmpdir(), 'haldo-music-ai-generation-'));
const fixturePath = path.join(tempRoot, 'valid-decodable-fixture.mp3');
const fixture = spawnSync('ffmpeg', [
  '-hide_banner', '-loglevel', 'error',
  '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
  '-t', '30',
  '-c:a', 'libmp3lame', '-b:a', '64k',
  '-y', fixturePath
], {
  encoding: 'utf8',
  windowsHide: true,
  timeout: 60_000,
  maxBuffer: 128 * 1024
});
if (fixture.error || fixture.status !== 0) {
  await rm(tempRoot, { recursive: true, force: true });
  throw new Error('A real FFmpeg MP3 fixture is required for the decoder regression.');
}
const audioBytes = await readFile(fixturePath);
const shortFixturePath = path.join(tempRoot, 'valid-decodable-short-fixture.mp3');
const shortFixture = spawnSync('ffmpeg', [
  '-hide_banner', '-loglevel', 'error',
  '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo',
  '-t', '10',
  '-c:a', 'libmp3lame', '-b:a', '64k',
  '-y', shortFixturePath
], {
  encoding: 'utf8',
  windowsHide: true,
  timeout: 60_000,
  maxBuffer: 128 * 1024
});
if (shortFixture.error || shortFixture.status !== 0) {
  await rm(tempRoot, { recursive: true, force: true });
  throw new Error('A real ten-second FFmpeg MP3 fixture is required for the requested-duration regression.');
}
const shortAudioBytes = await readFile(shortFixturePath);
const truncatedMpegFrame = Buffer.alloc(512, 0x5a);
truncatedMpegFrame.set([0xff, 0xfb, 0x90, 0x64], 0);
const state = {
  audioReady: true,
  responseMode: 'valid',
  reportedDurationSeconds: 30,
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
      'X-HalDo-Audio-Duration': String(state.reportedDurationSeconds),
      'Cache-Control': 'no-store',
      'Vary': 'Origin'
    };
    response.writeHead(200, headers);
    const id3Only = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]);
    const body = state.responseMode === 'bad-audio'
      ? Buffer.from('not an audio file')
      : state.responseMode === 'bad-decode'
        ? truncatedMpegFrame
        : state.responseMode === 'id3-only'
          ? id3Only
          : state.responseMode === 'short-audio'
            ? shortAudioBytes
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

function options(extra = {}) {
  return {
    bridgeUrl,
    origin,
    fetchImpl: fetch,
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

  // Reject a declared oversized body before the first stream read.
  const oversizedDeclaredBytes = 20 * 1024 * 1024 + 1;
  let declaredBodyCancelled = false;
  let declaredStreamReaderCalls = 0;
  let declaredArrayBufferCalls = 0;
  let declaredAudioRequests = 0;
  const declaredOversizeFetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname === '/api/music/songs') {
      declaredAudioRequests += 1;
      return {
        status: 200,
        ok: true,
        headers: new Headers({
          'Content-Type': 'audio/mpeg',
          'Content-Length': String(oversizedDeclaredBytes),
          'Access-Control-Allow-Origin': origin,
          'X-HalDo-Audio-Provider': 'ACE-Step 1.5',
          'X-HalDo-Audio-Duration': '30'
        }),
        body: {
          cancel: async () => { declaredBodyCancelled = true; },
          getReader: () => {
            declaredStreamReaderCalls += 1;
            return {
              read: async () => ({ done: true }),
              cancel: async () => {},
              releaseLock: () => {}
            };
          }
        },
        arrayBuffer: async () => {
          declaredArrayBufferCalls += 1;
          return new ArrayBuffer(0);
        }
      };
    }
    return fetch(input, init);
  };
  const declaredOversizePath = path.join(tempRoot, 'declared-oversize.mp3');
  const declaredOversize = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: declaredOversizePath,
    fetchImpl: declaredOversizeFetch
  }));
  assert.equal(declaredOversize.exitCode, 1);
  assert.equal(declaredOversize.stage, 'generation');
  assert.equal(declaredOversize.code, 'audio_response_too_large');
  assert.equal(declaredOversize.audioSaved, false);
  assert.equal(declaredAudioRequests, 1);
  assert.equal(declaredBodyCancelled, true);
  assert.equal(declaredStreamReaderCalls, 0);
  assert.equal(declaredArrayBufferCalls, 0);
  await assert.rejects(readFile(declaredOversizePath), error => error && error.code === 'ENOENT');
  console.log('PASS Content-Length über 20 MiB wird vor dem ersten Stream-Read erkannt; Body abgebrochen, keine Datei gespeichert.');

  // When the header is absent, count the actual streamed bytes and cancel as
  // soon as the 20 MiB limit is crossed.
  let streamedBodyCancelled = false;
  let streamedArrayBufferCalls = 0;
  let streamedReadCalls = 0;
  const streamedOversizeFetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname === '/api/music/songs') {
      let delivered = false;
      return {
        status: 200,
        ok: true,
        headers: new Headers({
          'Content-Type': 'audio/mpeg',
          'Access-Control-Allow-Origin': origin,
          'X-HalDo-Audio-Provider': 'ACE-Step 1.5',
          'X-HalDo-Audio-Duration': '30'
        }),
        body: {
          getReader: () => ({
            read: async () => {
              streamedReadCalls += 1;
              if (delivered) return { done: true };
              delivered = true;
              return { done: false, value: Buffer.alloc(oversizedDeclaredBytes) };
            },
            cancel: async () => { streamedBodyCancelled = true; },
            releaseLock: () => {}
          })
        },
        arrayBuffer: async () => {
          streamedArrayBufferCalls += 1;
          return new ArrayBuffer(0);
        }
      };
    }
    return fetch(input, init);
  };
  const streamedOversizePath = path.join(tempRoot, 'streamed-oversize.mp3');
  const streamedOversize = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: streamedOversizePath,
    fetchImpl: streamedOversizeFetch
  }));
  assert.equal(streamedOversize.exitCode, 1);
  assert.equal(streamedOversize.stage, 'generation');
  assert.equal(streamedOversize.code, 'audio_response_too_large');
  assert.equal(streamedOversize.audioSaved, false);
  assert.equal(streamedBodyCancelled, true);
  assert.equal(streamedReadCalls, 1);
  assert.equal(streamedArrayBufferCalls, 0);
  await assert.rejects(readFile(streamedOversizePath), error => error && error.code === 'ENOENT');
  console.log('PASS Tatsächlicher Stream über 20 MiB wird unmittelbar abgebrochen; arrayBuffer bleibt ungenutzt und keine Datei entsteht.');

  // A non-streaming audio body must fail closed instead of buffering the whole
  // response via arrayBuffer() before enforcing the 20 MiB limit.
  let nonStreamingArrayBufferCalled = false;
  let nonStreamingBodyCancelled = false;
  let nonStreamingAudioRequestCount = 0;
  const nonStreamingFetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname === '/api/music/songs') {
      nonStreamingAudioRequestCount += 1;
      return {
        status: 200,
        ok: true,
        headers: new Headers({
          'Content-Type': 'audio/mpeg',
          'Access-Control-Allow-Origin': origin,
          'X-HalDo-Audio-Provider': 'ACE-Step 1.5',
          'X-HalDo-Audio-Duration': '30'
        }),
        body: {
          cancel: async () => { nonStreamingBodyCancelled = true; }
        },
        arrayBuffer: async () => {
          nonStreamingArrayBufferCalled = true;
          return audioBytes.buffer.slice(
            audioBytes.byteOffset,
            audioBytes.byteOffset + audioBytes.byteLength
          );
        }
      };
    }
    return fetch(input, init);
  };
  const nonStreamingOutputPath = path.join(tempRoot, 'non-streaming-audio.mp3');
  const nonStreamingAudio = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: nonStreamingOutputPath,
    fetchImpl: nonStreamingFetch
  }));
  assert.equal(nonStreamingAudio.exitCode, 1);
  assert.equal(nonStreamingAudio.stage, 'generation');
  assert.equal(nonStreamingAudio.code, 'audio_response_stream_unavailable');
  assert.equal(nonStreamingAudio.audioSaved, false);
  assert.equal(nonStreamingAudio.generationRequested, true);
  assert.equal(nonStreamingAudioRequestCount, 1);
  assert.equal(nonStreamingBodyCancelled, true);
  assert.equal(nonStreamingArrayBufferCalled, false);
  await assert.rejects(readFile(nonStreamingOutputPath), error => error && error.code === 'ENOENT');
  console.log('PASS Nicht-streambarer Audio-Body wird ohne arrayBuffer-Vollpufferung abgebrochen; keine MP3 wird gespeichert.');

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
  assert.equal(generated.requestedDurationSeconds, 30);
  assert.equal(generated.reportedDurationSeconds, 30);
  assert.ok(generated.durationSeconds >= 29 && generated.durationSeconds <= 31);
  assert.equal(generated.decode.status, 'passed');
  assert.ok(generated.decode.durationSeconds > 0);
  assert.ok(generated.decode.durationSeconds <= 600);
  assert.deepEqual(await readFile(outputPath), audioBytes);
  const successOutput = formatSuccessResult(generated);
  assert.ok(successOutput.includes('Angeforderte Dauer: 30 Sekunden'));
  assert.ok(successOutput.includes('Dekodierte Dauer: ' + generated.durationSeconds + ' Sekunden'));
  assert.match(successOutput, /FFmpeg: vollständige Audio-Decodierung erfolgreich/);
  assert.match(successOutput, /FFprobe: tatsächliche Dauer \d+\.\d{2} Sekunden/);
  assert.equal(state.generationCount, 1);
  assert.equal(state.lastRequest.instrumental, true);
  assert.equal(state.lastRequest.voice, 'instrumental');
  assert.equal(state.lastRequest.creationMode, 'instrumental-first');
  assert.equal(state.lastRequest.durationSeconds, 30);
  assert.equal(state.lastRequest.thinking, false);
  assert.equal(Object.hasOwn(state.lastRequest, 'lyrics'), false);
  console.log('PASS Erfolgsbericht unterscheidet angeforderte Songlänge und dekodierte MP3-Dauer.');
  console.log('PASS Bestätigter Instrumentaltest sendet DiT-only-Parameter und speichert echte MP3-Bytes aus der lokalen Bridge.');

  // A provider can report an internally consistent ten-second MP3 even
  // though the user requested thirty seconds. That must never pass as success.
  state.responseMode = 'short-audio';
  state.reportedDurationSeconds = 10;
  const requestedDurationMismatchPath = path.join(tempRoot, 'requested-duration-mismatch.mp3');
  const requestedDurationMismatch = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: requestedDurationMismatchPath,
    durationSeconds: 30
  }));
  assert.equal(requestedDurationMismatch.exitCode, 1);
  assert.equal(requestedDurationMismatch.stage, 'decode');
  assert.equal(requestedDurationMismatch.code, 'audio_requested_duration_mismatch');
  assert.equal(requestedDurationMismatch.durationSeconds, 10);
  assert.equal(requestedDurationMismatch.requestedDurationSeconds, 30);
  assert.equal(requestedDurationMismatch.reportedDurationSeconds, 10);
  assert.equal(requestedDurationMismatch.audioSaved, false);
  await assert.rejects(readFile(requestedDurationMismatchPath), error => error && error.code === 'ENOENT');
  state.responseMode = 'valid';
  state.reportedDurationSeconds = 30;
  console.log('PASS Eine MP3, die kürzer als die angeforderte Songdauer ist, wird auch bei passender Provider-Dauer abgewiesen.');

  const noDecoderPath = path.join(tempRoot, 'no-decoder.mp3');
  const noDecoder = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: noDecoderPath,
    decoderCommand: 'haldo-ffmpeg-that-does-not-exist'
  }));
  assert.equal(noDecoder.exitCode, 1);
  assert.equal(noDecoder.stage, 'decode');
  assert.equal(noDecoder.code, 'ffmpeg_decoder_not_found');
  assert.equal(noDecoder.audioSaved, false);
  await assert.rejects(readFile(noDecoderPath), error => error && error.code === 'ENOENT');
  console.log('PASS Fehlender FFmpeg-Decoder verhindert Erfolg und schreibt keine Ausgabedatei.');

  const noProbePath = path.join(tempRoot, 'no-ffprobe.mp3');
  const noProbe = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: noProbePath,
    probeCommand: 'haldo-ffprobe-that-does-not-exist'
  }));
  assert.equal(noProbe.exitCode, 1);
  assert.equal(noProbe.stage, 'decode');
  assert.equal(noProbe.code, 'ffprobe_not_found');
  assert.equal(noProbe.audioSaved, false);
  await assert.rejects(readFile(noProbePath), error => error && error.code === 'ENOENT');
  console.log('PASS Fehlendes FFprobe verhindert den Abschluss und speichert keine MP3.');

  state.reportedDurationSeconds = 10;
  const durationMismatchPath = path.join(tempRoot, 'duration-mismatch.mp3');
  const durationMismatch = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: durationMismatchPath
  }));
  assert.equal(durationMismatch.exitCode, 1);
  assert.equal(durationMismatch.code, 'audio_duration_mismatch');
  assert.equal(durationMismatch.audioSaved, false);
  await assert.rejects(readFile(durationMismatchPath), error => error && error.code === 'ENOENT');
  state.reportedDurationSeconds = 30;
  console.log('PASS Eine vom dekodierten MP3-Inhalt abweichende Providerdauer wird nicht gespeichert.');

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
    ['bad-decode', 'ffmpeg_full_decode_failed'],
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

  let oversizedProviderErrorCancelled = false;
  const oversizedProviderErrorFetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname === '/api/music/songs') {
      return new Response(new ReadableStream({
        start(controller) {
          controller.enqueue(new Uint8Array(64 * 1024 + 1));
        },
        cancel() {
          oversizedProviderErrorCancelled = true;
        }
      }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' }
      });
    }
    return fetch(input, init);
  };
  const oversizedProviderError = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: path.join(tempRoot, 'oversized-provider-error.mp3'),
    fetchImpl: oversizedProviderErrorFetch
  }));
  assert.equal(oversizedProviderError.exitCode, 1);
  assert.equal(oversizedProviderError.stage, 'provider');
  assert.equal(oversizedProviderError.code, 'music_provider_http_503');
  assert.equal(oversizedProviderErrorCancelled, true);
  assert.equal(JSON.stringify(oversizedProviderError).includes('secret'), false);
  console.log('PASS Chunked Provider-Fehlerantworten über 64 KiB werden abgebrochen und liefern nur den sicheren HTTP-Fallbackcode.');

  let declaredProviderErrorCancelled = false;
  let declaredProviderErrorReaderCalls = 0;
  let declaredProviderErrorJsonCalls = 0;
  const declaredProviderErrorFetch = async (input, init) => {
    const url = new URL(typeof input === 'string' ? input : input.url);
    if (url.pathname === '/api/music/songs') {
      return {
        status: 503,
        ok: false,
        headers: new Headers({
          'Content-Type': 'application/json',
          'Content-Length': String(64 * 1024 + 1)
        }),
        body: {
          cancel: async () => { declaredProviderErrorCancelled = true; },
          getReader: () => {
            declaredProviderErrorReaderCalls += 1;
            return {
              read: async () => ({ done: true }),
              cancel: async () => {},
              releaseLock: () => {}
            };
          }
        },
        json: async () => {
          declaredProviderErrorJsonCalls += 1;
          throw new Error('Unbounded JSON parser must not be used.');
        }
      };
    }
    return fetch(input, init);
  };
  const declaredProviderError = await runGenerationSmokeTest(options({
    confirmGeneration: true,
    outputPath: path.join(tempRoot, 'declared-oversized-provider-error.mp3'),
    fetchImpl: declaredProviderErrorFetch
  }));
  assert.equal(declaredProviderError.exitCode, 1);
  assert.equal(declaredProviderError.stage, 'provider');
  assert.equal(declaredProviderError.code, 'music_provider_http_503');
  assert.equal(declaredProviderErrorCancelled, true);
  assert.equal(declaredProviderErrorReaderCalls, 0);
  assert.equal(declaredProviderErrorJsonCalls, 0);
  assert.equal(JSON.stringify(declaredProviderError).includes('secret'), false);
  console.log('PASS Provider-Fehler mit Content-Length über 64 KiB werden vor dem ersten Stream-Read abgebrochen; JSON-Parser bleibt ungenutzt.');

  for (const [label, expectedCode, responseHeaders] of [
    ['content-type', 'audio_content_type_invalid', {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': origin,
      'X-HalDo-Audio-Provider': 'ACE-Step 1.5',
      'X-HalDo-Audio-Duration': '30'
    }],
    ['origin', 'audio_origin_header_mismatch', {
      'Content-Type': 'audio/mpeg',
      'Access-Control-Allow-Origin': 'https://wrong.example',
      'X-HalDo-Audio-Provider': 'ACE-Step 1.5',
      'X-HalDo-Audio-Duration': '30'
    }],
    ['provider', 'audio_provider_header_invalid', {
      'Content-Type': 'audio/mpeg',
      'Access-Control-Allow-Origin': origin,
      'X-HalDo-Audio-Provider': 'Unknown Provider',
      'X-HalDo-Audio-Duration': '30'
    }],
    ['duration', 'audio_duration_header_invalid', {
      'Content-Type': 'audio/mpeg',
      'Access-Control-Allow-Origin': origin,
      'X-HalDo-Audio-Provider': 'ACE-Step 1.5',
      'X-HalDo-Audio-Duration': 'not-a-duration'
    }]
  ]) {
    let bodyCancelled = false;
    let readerCalls = 0;
    let arrayBufferCalls = 0;
    const rejectedHeaderFetch = async (input, init) => {
      const url = new URL(typeof input === 'string' ? input : input.url);
      if (url.pathname === '/api/music/songs') {
        return {
          status: 200,
          ok: true,
          headers: new Headers(responseHeaders),
          body: {
            cancel: async () => { bodyCancelled = true; },
            getReader: () => {
              readerCalls += 1;
              return {
                read: async () => ({ done: true }),
                cancel: async () => {},
                releaseLock: () => {}
              };
            }
          },
          arrayBuffer: async () => {
            arrayBufferCalls += 1;
            return new ArrayBuffer(0);
          }
        };
      }
      return fetch(input, init);
    };
    const rejectedHeader = await runGenerationSmokeTest(options({
      confirmGeneration: true,
      outputPath: path.join(tempRoot, 'rejected-header-' + label + '.mp3'),
      fetchImpl: rejectedHeaderFetch
    }));
    assert.equal(rejectedHeader.exitCode, 1, label);
    assert.equal(rejectedHeader.stage, 'response', label);
    assert.equal(rejectedHeader.code, expectedCode, label);
    assert.equal(bodyCancelled, true, label);
    assert.equal(readerCalls, 0, label);
    assert.equal(arrayBufferCalls, 0, label);
  }
  console.log('PASS Ungültige Audio-Header (MIME, Origin, Provider, Dauer) brechen den Response-Body vor jedem Read ab.');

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

  console.log('HalDo local Music AI generation smoke utility: 29/29 scenarios passed.');
} finally {
  await new Promise(resolve => server.close(resolve));
  await rm(tempRoot, { recursive: true, force: true });
}
