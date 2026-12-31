#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { access, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { constants as fsConstants } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import {
  normalizeBridgeHealthUrl,
  normalizeDiagnosticOrigin,
  runReadinessCheck
} from './check-haldo-music-ai-readiness.mjs';

const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const MAX_PROVIDER_ERROR_BYTES = 64 * 1024;
const DEFAULT_TIMEOUT_MS = 15 * 60 * 1000;
const DEFAULT_PROMPT = 'An original calm cinematic instrumental with warm piano, gentle strings and a clear uplifting melody. No vocals.';
const DEFAULT_OUTPUT = 'haldo-music-ai-smoke-test.mp3';

function safeCode(value, fallback = 'generation_failed') {
  if (typeof value !== 'string') return fallback;
  const normalized = value.trim().slice(0, 100);
  return /^[a-z0-9._-]+$/i.test(normalized) ? normalized : fallback;
}

function isMp3Audio(bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length < 4) return false;

  // Skip a bounded ID3v2 tag if present, but still require an actual MPEG
  // audio frame. An ID3-only file is metadata, not a playable song.
  let scanStart = 0;
  if (bytes.length >= 10 && bytes.subarray(0, 3).toString('ascii') === 'ID3') {
    const tagSize = ((bytes[6] & 0x7f) * 0x200000) +
      ((bytes[7] & 0x7f) * 0x4000) +
      ((bytes[8] & 0x7f) * 0x80) +
      (bytes[9] & 0x7f);
    scanStart = 10 + tagSize + ((bytes[5] & 0x10) ? 10 : 0);
    if (!Number.isSafeInteger(scanStart) || scanStart > bytes.length - 4) return false;
  }

  const scanEnd = Math.min(bytes.length - 4, scanStart + 4096);
  for (let index = scanStart; index <= scanEnd; index += 1) {
    const first = bytes[index];
    const second = bytes[index + 1];
    const third = bytes[index + 2];
    if (first !== 0xff || (second & 0xe0) !== 0xe0) continue;
    const mpegVersion = (second >> 3) & 0x03;
    const layer = (second >> 1) & 0x03;
    const bitrateIndex = (third >> 4) & 0x0f;
    const sampleRateIndex = (third >> 2) & 0x03;
    if (mpegVersion !== 0x01 && layer !== 0 && bitrateIndex !== 0 && bitrateIndex !== 0x0f && sampleRateIndex !== 0x03) {
      return true;
    }
  }
  return false;
}

async function pathExists(filePath) {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch (error) {
    if (error && error.code === 'ENOENT') return false;
    throw error;
  }
}

async function readBoundedAudio(response) {
  const contentLengthHeader = response.headers && response.headers.get('content-length');
  const contentLength = Number(contentLengthHeader);
  if (contentLengthHeader && Number.isFinite(contentLength) && contentLength > MAX_AUDIO_BYTES) {
    try {
      if (response.body && typeof response.body.cancel === 'function') {
        await response.body.cancel();
      }
    } catch {}
    throw new Error('audio_response_too_large');
  }

  if (!response.body || typeof response.body.getReader !== 'function') {
    try {
      if (response.body && typeof response.body.cancel === 'function') {
        await response.body.cancel();
      }
    } catch {}
    throw new Error('audio_response_stream_unavailable');
  }

  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      const chunk = Buffer.from(item.value);
      size += chunk.length;
      if (size > MAX_AUDIO_BYTES) {
        await reader.cancel().catch(() => {});
        throw new Error('audio_response_too_large');
      }
      chunks.push(chunk);
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
  if (!size) throw new Error('audio_response_empty');
  return Buffer.concat(chunks, size);
}


async function cancelResponseBody(response) {
  try {
    if (response && response.body && typeof response.body.cancel === 'function') {
      await response.body.cancel();
    }
  } catch {}
}

async function readBoundedProviderErrorCode(response, fallback) {
  const contentLengthHeader = response.headers && response.headers.get('content-length');
  const contentLength = Number(contentLengthHeader);
  if (contentLengthHeader && Number.isFinite(contentLength) && contentLength > MAX_PROVIDER_ERROR_BYTES) {
    await cancelResponseBody(response);
    return fallback;
  }

  if (!response.body || typeof response.body.getReader !== 'function') {
    await cancelResponseBody(response);
    return fallback;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      const chunk = Buffer.from(item.value);
      size += chunk.length;
      if (size > MAX_PROVIDER_ERROR_BYTES) {
        await reader.cancel().catch(() => {});
        return fallback;
      }
      chunks.push(chunk);
    }
  } catch {
    return fallback;
  } finally {
    try { reader.releaseLock(); } catch {}
  }

  if (!size) return fallback;
  try {
    const payload = JSON.parse(Buffer.concat(chunks, size).toString('utf8'));
    return safeCode(payload && payload.code, fallback);
  } catch {
    return fallback;
  }
}

function verifyAudioFile(filePath, decoderCommand = 'ffmpeg', probeCommand = 'ffprobe') {
  if (!decoderCommand || !probeCommand) {
    return { status: 'unavailable', durationSeconds: null, reason: 'audio_decoder_tools_required' };
  }

  // FFprobe inspects stream/container metadata; FFmpeg performs the actual
  // full-file decode. Both must succeed before the output path is written.
  const decoded = spawnSync(decoderCommand, [
    '-nostdin',
    '-hide_banner',
    '-v', 'error',
    '-xerror',
    '-err_detect', 'explode',
    '-i', filePath,
    '-f', 'null',
    '-'
  ], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 120_000,
    maxBuffer: 128 * 1024
  });
  if (decoded.error && decoded.error.code === 'ENOENT') {
    return { status: 'unavailable', durationSeconds: null, reason: 'ffmpeg_decoder_not_found' };
  }
  if (decoded.error || decoded.status !== 0) {
    return { status: 'failed', durationSeconds: null, reason: 'ffmpeg_full_decode_failed' };
  }

  const probed = spawnSync(probeCommand, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath
  ], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 20_000,
    maxBuffer: 128 * 1024
  });
  if (probed.error && probed.error.code === 'ENOENT') {
    return { status: 'unavailable', durationSeconds: null, reason: 'ffprobe_not_found' };
  }
  if (probed.error || probed.status !== 0) {
    return { status: 'failed', durationSeconds: null, reason: 'ffprobe_duration_check_failed' };
  }
  const durationSeconds = Number(String(probed.stdout || '').trim());
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return { status: 'failed', durationSeconds: null, reason: 'ffprobe_duration_invalid' };
  }
  return { status: 'passed', durationSeconds, decoder: 'ffmpeg', durationProbe: 'ffprobe', reason: null };
}

export async function runGenerationSmokeTest(options = {}) {
  const fetchImpl = options.fetchImpl || fetch;
  const confirmGeneration = options.confirmGeneration === true;
  let bridgeHealthUrl;
  let origin;
  try {
    bridgeHealthUrl = normalizeBridgeHealthUrl(
      options.bridgeUrl || process.env.HALDO_MUSIC_BRIDGE_URL || 'http://127.0.0.1:8787'
    );
    origin = normalizeDiagnosticOrigin(
      options.origin || process.env.HALDO_MUSIC_DIAGNOSTIC_ORIGIN || 'https://haldoaios-official.github.io'
    );
  } catch (error) {
    return {
      exitCode: 2,
      stage: 'configuration',
      code: safeCode(error && error.message, 'invalid_configuration'),
      generationRequested: false
    };
  }

  const prompt = typeof options.prompt === 'string' ? options.prompt.trim() : DEFAULT_PROMPT;
  const durationSeconds = Number(options.durationSeconds ?? 30);
  const timeoutMs = Number(options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const outputPath = resolve(String(options.outputPath || DEFAULT_OUTPUT));

  if (!Number.isInteger(durationSeconds) || durationSeconds < 30 || durationSeconds > 600) {
    return { exitCode: 2, stage: 'configuration', code: 'duration_must_be_30_to_600_seconds', generationRequested: false };
  }
  if (!Number.isFinite(timeoutMs) || timeoutMs < 30_000 || timeoutMs > 30 * 60 * 1000) {
    return { exitCode: 2, stage: 'configuration', code: 'timeout_must_be_30000_to_1800000_ms', generationRequested: false };
  }
  if (!prompt || prompt.length > 4000) {
    return { exitCode: 2, stage: 'configuration', code: 'prompt_must_be_1_to_4000_characters', generationRequested: false };
  }
  if (confirmGeneration && extname(outputPath).toLowerCase() !== '.mp3') {
    return { exitCode: 2, stage: 'configuration', code: 'output_must_use_mp3_extension', generationRequested: false };
  }
  if (confirmGeneration && await pathExists(outputPath) && options.overwrite !== true) {
    return {
      exitCode: 2,
      stage: 'output',
      code: 'output_file_exists_use_overwrite',
      outputPath,
      generationRequested: false
    };
  }

  // This preflight is deliberately read-only. By default the script never
  // sends a song-generation request; generation requires the explicit flag.
  const readiness = await runReadinessCheck({
    bridgeUrl: bridgeHealthUrl,
    origin,
    fetchImpl
  });
  if (readiness.exitCode !== 0) {
    return {
      exitCode: readiness.exitCode,
      stage: 'readiness',
      readiness: readiness.report,
      generationRequested: false
    };
  }

  if (!confirmGeneration) {
    return {
      exitCode: 0,
      stage: 'ready',
      readiness: readiness.report,
      generationRequested: false,
      instruction: 'Run again with --confirm-generation to create a real local instrumental test file.'
    };
  }

  const songUrl = new URL('/api/music/songs', bridgeHealthUrl).href;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new Error('generation_timeout')), timeoutMs);
  let audioSaved = false;
  let verificationDirectory = null;
  try {
    const response = await fetchImpl(songUrl, {
      method: 'POST',
      headers: {
        Accept: 'audio/mpeg',
        'Content-Type': 'application/json',
        Origin: origin
      },
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal,
      body: JSON.stringify({
        prompt,
        language: 'en',
        genre: 'ambient',
        mood: 'calm',
        creationMode: 'instrumental-first',
        instrumental: true,
        voice: 'instrumental',
        durationSeconds,
        thinking: false
      })
    });

    if (response.status !== 200 || !response.ok) {
      const fallbackProviderCode = 'music_provider_http_' + Number(response.status || 0);
      const providerCode = await readBoundedProviderErrorCode(response, fallbackProviderCode);
      return {
        exitCode: 1,
        stage: 'provider',
        code: providerCode,
        readiness: readiness.report,
        generationRequested: true
      };
    }

    const contentType = String(response.headers.get('content-type') || '').toLowerCase().split(';')[0].trim();
    if (contentType !== 'audio/mpeg' && contentType !== 'audio/mp3') {
      await cancelResponseBody(response);
      return {
        exitCode: 1,
        stage: 'response',
        code: 'audio_content_type_invalid',
        generationRequested: true
      };
    }
    if (response.headers.get('access-control-allow-origin') !== origin) {
      await cancelResponseBody(response);
      return {
        exitCode: 1,
        stage: 'response',
        code: 'audio_origin_header_mismatch',
        generationRequested: true
      };
    }
    const provider = response.headers.get('x-haldo-audio-provider') || '';
    if (provider !== 'ACE-Step 1.5') {
      await cancelResponseBody(response);
      return {
        exitCode: 1,
        stage: 'response',
        code: 'audio_provider_header_invalid',
        generationRequested: true
      };
    }
    const actualDurationSeconds = Number(response.headers.get('x-haldo-audio-duration'));
    if (!Number.isFinite(actualDurationSeconds) || actualDurationSeconds <= 0 || actualDurationSeconds > 600) {
      await cancelResponseBody(response);
      return {
        exitCode: 1,
        stage: 'response',
        code: 'audio_duration_header_invalid',
        generationRequested: true
      };
    }

    const bytes = await readBoundedAudio(response);
    if (!isMp3Audio(bytes)) {
      return {
        exitCode: 1,
        stage: 'response',
        code: 'audio_mp3_signature_invalid',
        generationRequested: true
      };
    }

    // Decode the response in a private temporary directory before writing the
    // requested output path. A frame-sync signature alone is not proof of a
    // playable MP3; FFprobe must successfully decode the complete file.
    verificationDirectory = await mkdtemp(join(tmpdir(), 'haldo-music-ai-verify-'));
    const verificationPath = join(verificationDirectory, 'response.mp3');
    await writeFile(verificationPath, bytes, { flag: 'wx' });
    const probe = verifyAudioFile(
      verificationPath,
      options.decoderCommand === undefined ? 'ffmpeg' : options.decoderCommand,
      options.probeCommand === undefined ? 'ffprobe' : options.probeCommand
    );
    if (probe.status !== 'passed') {
      return {
        exitCode: 1,
        stage: 'decode',
        code: safeCode(probe.reason, probe.status === 'unavailable'
          ? 'audio_decoder_tools_required'
          : 'audio_full_decode_failed'),
        byteLength: bytes.length,
        provider,
        durationSeconds: actualDurationSeconds,
        decode: probe,
        audioSaved: false,
        generationRequested: true
      };
    }

    const durationToleranceSeconds = Math.max(2, actualDurationSeconds * 0.1);
    if (probe.durationSeconds > 600 ||
        Math.abs(probe.durationSeconds - actualDurationSeconds) > durationToleranceSeconds) {
      return {
        exitCode: 1,
        stage: 'decode',
        code: 'audio_duration_mismatch',
        byteLength: bytes.length,
        provider,
        durationSeconds: actualDurationSeconds,
        decodedDurationSeconds: probe.durationSeconds,
        decode: probe,
        audioSaved: false,
        generationRequested: true
      };
    }

    // The provider header can agree with a valid MP3 even when the model
    // ignored the user's requested length. Require the decoded artifact to
    // honor the original request as a separate success condition.
    const requestedDurationToleranceSeconds = Math.max(2, durationSeconds * 0.1);
    if (Math.abs(probe.durationSeconds - durationSeconds) > requestedDurationToleranceSeconds) {
      return {
        exitCode: 1,
        stage: 'decode',
        code: 'audio_requested_duration_mismatch',
        byteLength: bytes.length,
        provider,
        durationSeconds: probe.durationSeconds,
        requestedDurationSeconds: durationSeconds,
        reportedDurationSeconds: actualDurationSeconds,
        decode: probe,
        audioSaved: false,
        generationRequested: true
      };
    }

    await mkdir(dirname(outputPath), { recursive: true });
    try {
      await writeFile(outputPath, bytes, { flag: options.overwrite === true ? 'w' : 'wx' });
      audioSaved = true;
    } catch (error) {
      if (error && error.code === 'EEXIST') {
        return {
          exitCode: 2,
          stage: 'output',
          code: 'output_file_exists_use_overwrite',
          outputPath,
          generationRequested: true
        };
      }
      throw error;
    }

    return {
      exitCode: 0,
      stage: 'completed',
      outputPath,
      byteLength: bytes.length,
      provider,
      durationSeconds: probe.durationSeconds,
      requestedDurationSeconds: durationSeconds,
      reportedDurationSeconds: actualDurationSeconds,
      decode: probe,
      audioSaved: true,
      generationRequested: true
    };
  } catch (error) {
    return {
      exitCode: 1,
      stage: 'generation',
      code: controller.signal.aborted
        ? 'generation_timeout'
        : safeCode(error && error.message, 'generation_request_failed'),
      outputPath: audioSaved ? outputPath : null,
      audioSaved,
      generationRequested: true
    };
  } finally {
    clearTimeout(timer);
    if (verificationDirectory) {
      await rm(verificationDirectory, { recursive: true, force: true }).catch(() => {});
    }
  }
}

export function parseArguments(argv = []) {
  const result = {
    help: false,
    confirmGeneration: false,
    overwrite: false,
    bridgeUrl: undefined,
    origin: undefined,
    prompt: undefined,
    durationSeconds: 30,
    timeoutMs: DEFAULT_TIMEOUT_MS,
    outputPath: DEFAULT_OUTPUT
  };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    const readValue = name => {
      if (!argv[index + 1]) throw new Error('missing_' + name);
      index += 1;
      return argv[index];
    };
    if (value === '--help' || value === '-h') result.help = true;
    else if (value === '--confirm-generation') result.confirmGeneration = true;
    else if (value === '--overwrite') result.overwrite = true;
    else if (value === '--bridge-url') result.bridgeUrl = readValue('bridge_url');
    else if (value.startsWith('--bridge-url=')) result.bridgeUrl = value.slice('--bridge-url='.length);
    else if (value === '--origin') result.origin = readValue('origin');
    else if (value.startsWith('--origin=')) result.origin = value.slice('--origin='.length);
    else if (value === '--prompt') result.prompt = readValue('prompt');
    else if (value.startsWith('--prompt=')) result.prompt = value.slice('--prompt='.length);
    else if (value === '--duration-seconds') result.durationSeconds = Number(readValue('duration_seconds'));
    else if (value.startsWith('--duration-seconds=')) result.durationSeconds = Number(value.slice('--duration-seconds='.length));
    else if (value === '--timeout-ms') result.timeoutMs = Number(readValue('timeout_ms'));
    else if (value.startsWith('--timeout-ms=')) result.timeoutMs = Number(value.slice('--timeout-ms='.length));
    else if (value === '--output') result.outputPath = readValue('output');
    else if (value.startsWith('--output=')) result.outputPath = value.slice('--output='.length);
    else throw new Error('unknown_option');
  }
  return result;
}

export function formatSuccessResult(result) {
  return [
    'HalDo Music AI: echte Audioausgabe empfangen und gespeichert.',
    'Provider: ' + result.provider,
    'Angeforderte Dauer: ' + result.requestedDurationSeconds + ' Sekunden',
    'Dekodierte Dauer: ' + result.durationSeconds + ' Sekunden',
    'Dateigröße: ' + result.byteLength + ' Bytes',
    'Datei: ' + result.outputPath,
    'FFmpeg: vollständige Audio-Decodierung erfolgreich.',
    'FFprobe: tatsächliche Dauer ' + result.decode.durationSeconds.toFixed(2) + ' Sekunden.'
  ].join('\n') + '\n';
}

function printResult(result) {
  if (result.stage === 'ready') {
    process.stdout.write('HalDo Music AI: Bridge und geladenes DiT-Modell sind bereit.\n');
    process.stdout.write('Es wurde noch kein Songauftrag gesendet.\n');
    process.stdout.write('Für einen echten lokalen 30-Sekunden-Instrumentaltest: --confirm-generation verwenden.\n');
    return;
  }
  if (result.stage === 'readiness') {
    process.stderr.write('HalDo Music AI: lokaler Provider ist noch nicht bereit.\n');
    const bridgeCode = result.readiness && result.readiness.bridge && result.readiness.bridge.errorCode;
    const audioCode = result.readiness && result.readiness.audio && result.readiness.audio.status;
    process.stderr.write('Diagnosecode: ' + safeCode(bridgeCode || audioCode, 'model_not_ready') + '\n');
    return;
  }
  if (result.exitCode !== 0) {
    process.stderr.write('HalDo Music AI Generationstest fehlgeschlagen.\n');
    process.stderr.write('Phase: ' + safeCode(result.stage, 'unknown') + '\n');
    process.stderr.write('Diagnosecode: ' + safeCode(result.code) + '\n');
    if (result.outputPath) process.stderr.write('Datei: ' + result.outputPath + '\n');
    return;
  }
  process.stdout.write(formatSuccessResult(result));
}

export async function main(argv = process.argv.slice(2)) {
  let options;
  try {
    options = parseArguments(argv);
  } catch {
    process.stderr.write('Ungültige Option. Hilfe: node scripts/check-haldo-music-ai-generation.mjs --help\n');
    return 2;
  }
  if (options.help) {
    process.stdout.write([
      'HalDo lokale KI-Musik-Generierungsprüfung',
      '',
      'Read-only readiness check (Standard, sendet keinen Songauftrag):',
      '  node scripts/check-haldo-music-ai-generation.mjs',
      '',
      'Echten 30-Sekunden-Instrumentaltest ausdrücklich auslösen:',
      '  node scripts/check-haldo-music-ai-generation.mjs --confirm-generation',
      '',
      'Optionen:',
      '  --bridge-url http://127.0.0.1:8787',
      '  --origin https://haldoaios-official.github.io',
      '  --prompt "Eigene lokale Testidee"',
      '  --duration-seconds 30   (30 bis 600 Sekunden)',
      '  --timeout-ms 900000     (30000 bis 1800000 ms)',
      '  --output haldo-test.mp3',
      '  --overwrite             (vorhandene Ausgabedatei ersetzen)',
      '',
      'Der Generator sendet nur an die lokale Loopback-Bridge. API-Schlüssel werden nicht gelesen oder ausgegeben.',
      ''
    ].join('\n'));
    return 0;
  }
  const result = await runGenerationSmokeTest(options);
  printResult(result);
  return result.exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(code => {
    process.exitCode = code;
  }).catch(() => {
    process.stderr.write('Der lokale KI-Musiktest ist unerwartet fehlgeschlagen.\n');
    process.exitCode = 2;
  });
}
