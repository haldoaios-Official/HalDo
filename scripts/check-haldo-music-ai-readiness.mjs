#!/usr/bin/env node
import { pathToFileURL } from 'node:url';

const DEFAULT_BRIDGE_URL = 'http://127.0.0.1:8787';
const DEFAULT_ORIGIN = 'https://haldoaios-official.github.io';
const MAX_RESPONSE_BYTES = 128 * 1024;
const DEFAULT_TIMEOUT_MS = 7000;

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

function isLoopback(url) {
  return LOOPBACK_HOSTS.has(String(url.hostname || '').toLowerCase());
}

async function cancelResponseBody(response) {
  try {
    if (response && response.body && typeof response.body.cancel === 'function') {
      await response.body.cancel();
    }
  } catch {}
}

async function readBoundedHealthResponseText(response) {
  const contentLengthHeader = response.headers && response.headers.get('content-length');
  const contentLength = Number(contentLengthHeader);
  if (contentLengthHeader !== null && contentLengthHeader !== undefined &&
      String(contentLengthHeader).trim() !== '' &&
      Number.isFinite(contentLength) && contentLength > MAX_RESPONSE_BYTES) {
    await cancelResponseBody(response);
    throw Object.assign(new Error('health_response_too_large'), { code: 'health_response_too_large' });
  }

  if (!response.body || typeof response.body.getReader !== 'function') {
    await cancelResponseBody(response);
    throw Object.assign(new Error('health_response_stream_unavailable'), { code: 'health_response_stream_unavailable' });
  }

  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      const chunk = part.value instanceof Uint8Array ? part.value : new Uint8Array(part.value);
      size += chunk.byteLength;
      if (size > MAX_RESPONSE_BYTES) {
        try { await reader.cancel(); } catch {}
        throw Object.assign(new Error('health_response_too_large'), { code: 'health_response_too_large' });
      }
      chunks.push(Buffer.from(chunk));
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
  return Buffer.concat(chunks, size).toString('utf8');
}

export function normalizeBridgeHealthUrl(value = DEFAULT_BRIDGE_URL) {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    throw new Error('invalid_bridge_url');
  }
  if (url.protocol !== 'http:' || !isLoopback(url) ||
      url.username || url.password || url.search || url.hash ||
      (url.pathname !== '/' && url.pathname !== '/health')) {
    throw new Error('bridge_url_must_be_loopback_http');
  }
  return url.origin + '/health';
}

export function normalizeDiagnosticOrigin(value = DEFAULT_ORIGIN) {
  let url;
  try {
    url = new URL(String(value));
  } catch {
    throw new Error('invalid_diagnostic_origin');
  }
  const secure = url.protocol === 'https:';
  const localHttp = url.protocol === 'http:' && isLoopback(url);
  if ((!secure && !localHttp) || url.username || url.password ||
      url.search || url.hash || (url.pathname !== '/' && url.pathname !== '')) {
    throw new Error('diagnostic_origin_must_be_an_origin');
  }
  return url.origin;
}

function safeText(value, fallback = 'unknown') {
  if (typeof value !== 'string') return fallback;
  const normalized = value.trim().replace(/[\r\n\t]/g, ' ').slice(0, 120);
  return normalized || fallback;
}

function safeNames(value) {
  if (!Array.isArray(value)) return [];
  return value
    .filter(item => typeof item === 'string')
    .map(item => safeText(item, ''))
    .filter(Boolean)
    .slice(0, 20);
}

function buildRecommendations(report) {
  const advice = [];
  if (!report.audio.ready) {
    const status = report.audio.status;
    if (status === 'server_unavailable') {
      advice.push('ACE-Step-API-Server ist nicht erreichbar. Für einen lokalen Start verwende start-haldo-music-studio.bat; der Starter prüft vorher Checkpoints, PyTorch-Build und RAM. Wenn die Vorprüfung blockiert, verwende einen kompatiblen HTTPS-GPU-Endpunkt.');
    } else if (status === 'model_not_loaded') {
      advice.push('Das DiT-Modell ist noch nicht geladen. Im ACE-Step-Fenster das gewünschte Modell initialisieren und danach erneut prüfen.');
    } else if (status === 'requested_model_unavailable') {
      advice.push('ACE_STEP_MODEL stimmt nicht mit einem Modell aus /v1/models überein. Modellnamen in der lokalen Umgebung kontrollieren.');
    } else if (status === 'no_models_available' || status === 'model_list_unavailable') {
      advice.push('ACE-Step ist erreichbar, liefert aber kein verwendbares Modellinventar. /v1/models und den ACE-Step-Server-Log prüfen.');
    } else if (status === 'model_load_state_unavailable') {
      advice.push('ACE-Step meldet keinen belegten Ladezustand. Die Audio-KI bleibt absichtlich gesperrt, bis der geladene DiT-Zustand nachweisbar ist.');
    } else {
      advice.push('ACE-Step-Server, /v1/models und den tatsächlich geladenen DiT-Checkpoint prüfen.');
    }
  } else {
    advice.push('Der Healthcheck meldet das DiT-Audiomodell als bereit. Dieser Check startet noch keine Musikgenerierung.');
  }

  if (!report.languageModel.ready) {
    advice.push('Das 5Hz-Language-Model ist optional: Es wird für Songideen ohne eigenen Liedtext (Sample-Modus) benötigt, nicht für eigene Lyrics oder Instrumentalstücke.');
  }
  if (!report.lyrics.ready) {
    advice.push(report.lyrics.configured
      ? 'Der konfigurierte Lyrics-Dienst ist noch nicht mit dem gewünschten Modell bereit. Basis-URL und Modellnamen prüfen.'
      : 'Automatische KI-Lyrics benötigen einen separat konfigurierten Lyrics-Dienst. Eigene Liedtexte kannst du direkt eingeben.');
  }
  return advice;
}

function emptyReport(bridgeStatus, endpoint = null, errorCode = null) {
  return {
    bridge: { status: bridgeStatus, endpoint, httpStatus: null, errorCode },
    audio: { ready: false, status: 'not_checked', model: null, availableModels: [], loadedModels: [] },
    languageModel: { ready: false, status: 'not_checked', loadedModel: null, availableModels: [], supportedModels: [] },
    lyrics: { configured: false, ready: false, status: 'not_checked', model: null, availableModels: [] },
    recommendations: []
  };
}

export function buildReadinessReport(payload, endpoint, httpStatus = 200) {
  const ace = payload && payload.aceStep && typeof payload.aceStep === 'object'
    ? payload.aceStep
    : {};
  const audioReady = payload?.audioReady === true;
  const languageReady = payload?.llmReady === true || ace.llmReady === true;
  const lyricsReady = payload?.lyricsReady === true;
  const aceServerUnavailable = payload?.code === 'providers_unavailable' ||
    (payload?.provider === 'ACE-Step 1.5' && payload?.aceStep === null);
  const audioStatus = safeText(
    ace.modelStatus,
    audioReady ? 'ready' : aceServerUnavailable ? 'server_unavailable' : 'unknown'
  );
  const languageStatus = safeText(payload?.llmModelStatus || ace.llmModelStatus, languageReady ? 'ready' : 'not_initialized');
  const lyricsStatus = safeText(payload?.lyricsModelStatus, lyricsReady ? 'ready' : 'not_configured');

  const report = {
    bridge: { status: 'reachable', endpoint, httpStatus, errorCode: null },
    audio: {
      ready: audioReady,
      status: audioStatus,
      model: safeText(payload?.model || ace.loadedModel || ace.defaultModel, 'not_reported'),
      availableModels: safeNames(ace.availableModels),
      loadedModels: safeNames(ace.loadedModels)
    },
    languageModel: {
      ready: languageReady,
      status: languageStatus,
      loadedModel: safeText(payload?.loadedLmModel || ace.loadedLmModel, 'not_loaded'),
      availableModels: safeNames(payload?.availableLmModels || ace.availableLmModels),
      supportedModels: safeNames(payload?.supportedLmModels)
    },
    lyrics: {
      configured: payload?.lyricsConfigured === true,
      ready: lyricsReady,
      status: lyricsStatus,
      model: safeText(payload?.lyricsModel, 'not_configured'),
      availableModels: safeNames(payload?.availableLyricsModels)
    },
    recommendations: []
  };
  report.recommendations = buildRecommendations(report);
  return report;
}

export function formatReadinessReport(report) {
  const yesNo = value => value ? 'bereit' : 'nicht bereit';
  const lines = [
    'HalDo Musik-KI · lokale Bereitschaftsprüfung',
    '',
    'Bridge: ' + (report.bridge.status === 'reachable' ? 'erreichbar' : report.bridge.status) +
      (report.bridge.endpoint ? ' · ' + report.bridge.endpoint : ''),
    'ACE-Step / DiT: ' + yesNo(report.audio.ready) + ' · ' + report.audio.status,
    'Modell: ' + report.audio.model,
    'Geladene DiT-Modelle: ' + (report.audio.loadedModels.join(', ') || 'keine ausgewiesen'),
    '5Hz Language-Model: ' + yesNo(report.languageModel.ready) + ' · ' + report.languageModel.status,
    'Geladenes 5Hz-Modell: ' + report.languageModel.loadedModel,
    'Lyrics-Dienst: ' + yesNo(report.lyrics.ready) + ' · ' + report.lyrics.status,
    'Lyrics-Modell: ' + report.lyrics.model,
    '',
    'Hinweise:'
  ];
  if (report.recommendations.length) {
    report.recommendations.forEach((item, index) => lines.push((index + 1) + '. ' + item));
  } else {
    lines.push('Keine zusätzlichen Hinweise.');
  }
  lines.push('', 'API-Schlüssel werden von diesem Bericht weder gelesen noch ausgegeben.');
  return lines.join('\n');
}

export async function runReadinessCheck(options = {}) {
  const bridgeValue = options.bridgeUrl || process.env.HALDO_MUSIC_BRIDGE_URL || DEFAULT_BRIDGE_URL;
  const originValue = options.origin || process.env.HALDO_MUSIC_DIAGNOSTIC_ORIGIN || DEFAULT_ORIGIN;
  const fetchImpl = options.fetchImpl || fetch;
  const timeoutMs = Number.isFinite(options.timeoutMs)
    ? Math.max(250, Math.min(30000, Math.floor(options.timeoutMs)))
    : DEFAULT_TIMEOUT_MS;

  let endpoint;
  let origin;
  try {
    endpoint = normalizeBridgeHealthUrl(bridgeValue);
    origin = normalizeDiagnosticOrigin(originValue);
  } catch (error) {
    const report = emptyReport('invalid_configuration', null, safeText(error?.message, 'invalid_configuration'));
    report.recommendations.push('Nur eine lokale Bridge-Adresse (http://127.0.0.1 oder http://localhost) und eine gültige Website-Origin verwenden.');
    return { report, exitCode: 2 };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(endpoint, {
      method: 'GET',
      headers: { Accept: 'application/json', Origin: origin },
      cache: 'no-store',
      redirect: 'error',
      signal: controller.signal
    });
    let body;
    try {
      body = await readBoundedHealthResponseText(response);
    } catch (error) {
      if (controller.signal.aborted) throw error;
      const code = error?.code === 'health_response_too_large'
        ? 'health_response_too_large'
        : error?.code === 'health_response_stream_unavailable'
          ? 'health_response_stream_unavailable'
          : 'health_response_stream_failed';
      const report = emptyReport('invalid_response', endpoint, code);
      report.recommendations.push(code === 'health_response_too_large'
        ? 'Die Bridge-Health-Antwort überschreitet 128 KiB. Der Antwortstrom wurde vor dem JSON-Parsing abgebrochen.'
        : 'Die Bridge-Health-Antwort konnte nicht als begrenzter Stream gelesen werden; die Diagnose bleibt gesperrt.');
      return { report, exitCode: 2 };
    }

    let payload;
    try {
      payload = JSON.parse(body);
    } catch {
      const report = emptyReport('invalid_response', endpoint, 'health_response_not_json');
      report.recommendations.push('Bridge-Version und /health-Antwort prüfen; erwartet wird ein JSON-Healthcheck.');
      return { report, exitCode: 2 };
    }

    if (response.status === 403 && payload?.code === 'origin_rejected') {
      const report = emptyReport('origin_rejected', endpoint, 'origin_rejected');
      report.recommendations.push('Die Diagnose-Origin ist nicht in HALDO_ALLOWED_ORIGINS freigegeben. Origin-Einstellung des Bridge-Starters prüfen.');
      return { report, exitCode: 2 };
    }
    if (response.status !== 200 && response.status !== 503) {
      const report = emptyReport('http_error', endpoint, 'bridge_http_' + response.status);
      report.recommendations.push('Bridge-HTTP-Status prüfen; die lokale Health-Route muss 200 (bereit) oder 503 (Provider nicht bereit) liefern.');
      return { report, exitCode: 2 };
    }

    const report = buildReadinessReport(payload, endpoint, response.status);
    return { report, exitCode: report.audio.ready ? 0 : 1 };
  } catch (error) {
    const code = controller.signal.aborted ? 'bridge_timeout' : 'bridge_unreachable';
    const report = emptyReport('unreachable', endpoint, code);
    report.recommendations.push('HalDo-Bridge starten: start-haldo-music-ai.bat. ACE-Step muss separat laufen; danach diesen Check erneut ausführen.');
    return { report, exitCode: 2 };
  } finally {
    clearTimeout(timer);
  }
}

function readArguments(argv) {
  const result = { json: false, bridgeUrl: undefined, origin: undefined, help: false };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--json') result.json = true;
    else if (value === '--help' || value === '-h') result.help = true;
    else if (value === '--bridge-url' && argv[index + 1]) result.bridgeUrl = argv[++index];
    else if (value.startsWith('--bridge-url=')) result.bridgeUrl = value.slice('--bridge-url='.length);
    else if (value === '--origin' && argv[index + 1]) result.origin = argv[++index];
    else if (value.startsWith('--origin=')) result.origin = value.slice('--origin='.length);
    else throw new Error('unknown_argument');
  }
  return result;
}

export async function main(argv = process.argv.slice(2), environment = process.env) {
  let args;
  try {
    args = readArguments(argv);
  } catch {
    process.stderr.write('Unbekannte Option. Hilfe: node scripts/check-haldo-music-ai-readiness.mjs --help\n');
    return 2;
  }
  if (args.help) {
    process.stdout.write([
      'Nutzung:',
      '  node scripts/check-haldo-music-ai-readiness.mjs [--json]',
      '    [--bridge-url http://127.0.0.1:8787] [--origin https://haldoaios-official.github.io]',
      '',
      'Prüft ausschließlich den lokalen Bridge-Healthcheck. Es wird kein Song generiert und kein API-Schlüssel ausgegeben.',
      ''
    ].join('\n'));
    return 0;
  }
  const result = await runReadinessCheck({
    bridgeUrl: args.bridgeUrl || environment.HALDO_MUSIC_BRIDGE_URL,
    origin: args.origin || environment.HALDO_MUSIC_DIAGNOSTIC_ORIGIN
  });
  process.stdout.write(args.json
    ? JSON.stringify(result.report, null, 2) + '\n'
    : formatReadinessReport(result.report) + '\n');
  return result.exitCode;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().then(code => {
    process.exitCode = code;
  }).catch(() => {
    process.stderr.write('Die lokale Bereitschaftsprüfung ist unerwartet fehlgeschlagen.\n');
    process.exitCode = 2;
  });
}
