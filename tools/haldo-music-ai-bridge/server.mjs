import http from 'node:http';
import { URL, fileURLToPath } from 'node:url';

const MAX_JSON_BYTES = 128 * 1024;
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const DEFAULT_POLL_MS = 4000;
const DEFAULT_TIMEOUT_MS = 15 * 60 * 1000;

function safeString(value, maxLength, fallback = '') {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : fallback;
}

function readPositiveInteger(value, fallback, min, max) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, Math.floor(number))) : fallback;
}

function normalizeBaseUrl(value, label) {
  const url = new URL(value);
  if (url.protocol !== 'https:' && url.hostname !== 'localhost' &&
      url.hostname !== '127.0.0.1' && url.hostname !== '[::1]') {
    throw new Error(label + '_must_use_https_or_loopback');
  }
  if (url.username || url.password) throw new Error(label + '_must_not_embed_credentials');
  url.hash = '';
  url.search = '';
  return url.toString().replace(/\/+$/, '');
}

function parseOrigins(value) {
  const defaults = [
    'https://haldoaios-official.github.io',
    'http://localhost:4173',
    'http://127.0.0.1:4173'
  ];
  const entries = Array.isArray(value) ? value : String(value || '').split(/[;,]/);
  const normalized = entries.map(item => String(item || '').trim()).filter(Boolean);
  return new Set((normalized.length ? normalized : defaults).map(origin => {
    const url = new URL(origin);
    if (url.origin !== origin.replace(/\/$/, '')) throw new Error('allowed_origin_must_be_an_origin');
    return url.origin;
  }));
}

function json(response, status, value, headers = {}) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...headers
  });
  response.end(JSON.stringify(value));
}

function sendCors(response, origin, allowedOrigins) {
  if (!origin || !allowedOrigins.has(origin)) return false;
  response.setHeader('Access-Control-Allow-Origin', origin);
  response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  response.setHeader('Access-Control-Max-Age', '600');
  response.setHeader('Vary', 'Origin');
  return true;
}

async function readJsonBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_JSON_BYTES) throw Object.assign(new Error('request_body_too_large'), { status: 413 });
    chunks.push(chunk);
  }
  try {
    const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('invalid_json_object');
    }
    return parsed;
  } catch {
    throw Object.assign(new Error('invalid_json'), { status: 400 });
  }
}

function unwrapAceStep(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('acestep_invalid_response');
  if (payload.code !== undefined && Number(payload.code) !== 200) {
    throw new Error('acestep_request_failed');
  }
  if (payload.error) throw new Error('acestep_provider_error');
  return payload.data;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 20_000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(new Error('provider_timeout')), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: options.signal || controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

function buildAceStepPayload(input, config) {
  const prompt = safeString(input.prompt, 4000);
  const lyrics = safeString(input.lyrics, 30_000);
  if (!prompt && !lyrics) throw Object.assign(new Error('song_idea_or_lyrics_required'), { status: 400 });
  if (input.culturalReviewRequired && input.culturalApprovalForm !== input.regionalForm) {
    throw Object.assign(new Error('protected_cultural_form_requires_explicit_approval'), { status: 403 });
  }

  const tags = [
    safeString(input.genre, 100),
    safeString(input.mood, 80),
    safeString(input.style, 100),
    safeString(input.regionalFormName || input.regionalForm, 160),
    safeString(input.customStyle, 500),
    safeString(input.profile, 100),
    safeString(input.creationMode, 100),
    safeString(input.structure, 100),
    safeString(input.editSection, 100),
    safeString(input.voiceRange, 60),
    input.instrumental ? 'Instrumental ohne Gesang' : ''
  ].filter(Boolean);
  const instrumentNames = Array.isArray(input.instrumentNames)
    ? input.instrumentNames.slice(0, 40).map(value => safeString(value, 80)).filter(Boolean)
    : [];
  const voice = safeString(input.voice, 60);
  const voiceTone = safeString(input.voiceTone, 60);
  const voiceDelivery = safeString(input.voiceDelivery, 60);
  const voiceCount = readPositiveInteger(input.voiceCount, 1, 1, 16);
  const productionPrompt = [
    prompt,
    tags.length ? 'Musikalische Richtung: ' + tags.join(', ') : '',
    instrumentNames.length ? 'Gewünschte Instrumente: ' + instrumentNames.join(', ') : '',
    voice ? 'Gesangsbesetzung: ' + voice : '',
    voiceTone ? 'Stimmklang: ' + voiceTone : '',
    voiceDelivery ? 'Gesangstechnik: ' + voiceDelivery : '',
    'Gewünschte Stimmenzahl: ' + voiceCount
  ].filter(Boolean).join('\n');

  const duration = readPositiveInteger(input.durationSeconds, 180, 10, 600);
  const bpm = readPositiveInteger(input.bpm, null, 30, 300);
  const keyScale = safeString(input.keyScale, 40);
  const requestedTimeSignature = safeString(input.timeSignature, 8);
  const timeSignatureMap = { '2/4': '2', '3/4': '3', '4/4': '4', '6/8': '6' };
  const timeSignature = timeSignatureMap[requestedTimeSignature] || '';
  const language = safeString(input.language, 24, 'de');

  const payload = {
    prompt: productionPrompt,
    lyrics,
    task_type: 'text2music',
    vocal_language: language,
    audio_format: 'mp3',
    audio_duration: duration,
    thinking: config.thinking,
    use_format: false,
    batch_size: 1,
    inference_steps: 8,
    use_random_seed: true
  };
  if (bpm) payload.bpm = bpm;
  if (keyScale && keyScale !== 'auto') payload.key_scale = keyScale;
  if (timeSignature) payload.time_signature = timeSignature;
  if (config.model) payload.model = config.model;
  return payload;
}

function parseAceStepTaskResult(resultValue) {
  if (typeof resultValue === 'string') {
    try { return JSON.parse(resultValue); }
    catch { throw new Error('acestep_result_json_invalid'); }
  }
  return resultValue;
}

function detectAudio(bytes, declaredType) {
  if (bytes.length < 44) throw new Error('generated_audio_too_small');
  const ascii = (start, length) => bytes.subarray(start, start + length).toString('ascii');
  if (ascii(0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0)) {
    return { mimeType: 'audio/mpeg', extension: 'mp3' };
  }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WAVE') {
    return { mimeType: 'audio/wav', extension: 'wav' };
  }
  if (ascii(0, 4) === 'OggS') return { mimeType: 'audio/ogg', extension: 'ogg' };
  if (ascii(0, 4) === 'fLaC') return { mimeType: 'audio/flac', extension: 'flac' };
  if (ascii(4, 4) === 'ftyp') return { mimeType: 'audio/mp4', extension: 'm4a' };
  if (String(declaredType || '').toLowerCase().startsWith('audio/')) {
    return { mimeType: declaredType.split(';')[0], extension: 'audio' };
  }
  throw new Error('provider_output_is_not_recognized_audio');
}

function makePromptForLyrics(input) {
  const prompt = safeString(input.prompt, 4000);
  if (!prompt) throw Object.assign(new Error('song_idea_required'), { status: 400 });
  if (input.culturalReviewRequired && input.culturalApprovalForm !== input.regionalForm) {
    throw Object.assign(new Error('protected_cultural_form_requires_explicit_approval'), { status: 403 });
  }
  const fields = [
    ['Sprache / Dialekt', safeString(input.language, 24, 'de')],
    ['Genre', safeString(input.genre, 100)],
    ['Stimmung', safeString(input.mood, 80)],
    ['Stil', safeString(input.style, 100)],
    ['Regionale Form', safeString(input.regionalFormName || input.regionalForm, 160)],
    ['Songstruktur', safeString(input.structure, 80)],
    ['Künstlerische Richtung', safeString(input.customStyle, 500)]
  ].filter(item => item[1]);
  return [
    'Schreibe einen vollständig neuen, singbaren Liedtext für diese Songidee.',
    'Antworte ausschließlich mit dem Liedtext, ohne Vorrede, ohne Analyse und ohne Markdown-Codeblock.',
    'Verwende klare Abschnitte wie [Intro], [Strophe 1], [Refrain], [Strophe 2], [Bridge] und [Outro], soweit passend.',
    'Erfinde keine historischen oder religiösen Tatsachen. Behandle kulturelle und sakrale Themen respektvoll; nutze keine geschützten Texte oder konkreten Liedvorlagen.',
    'Songidee: ' + prompt,
    ...fields.map(item => item[0] + ': ' + item[1])
  ].join('\n\n');
}

function createHalDoMusicBridgeServer(options = {}) {
  const env = options.env || process.env;
  const aceStepBase = normalizeBaseUrl(
    options.aceStepBaseUrl || env.HALDO_ACESTEP_BASE_URL || 'http://127.0.0.1:8001',
    'HALDO_ACESTEP_BASE_URL'
  );
  const lyricsBase = safeString(options.lyricsBaseUrl || env.HALDO_LYRICS_BASE_URL, 500);
  const lyricsModel = safeString(options.lyricsModel || env.HALDO_LYRICS_MODEL, 120);
  const lyricsApiKey = String(options.lyricsApiKey || env.HALDO_LYRICS_API_KEY || '');
  const aceStepApiKey = String(options.aceStepApiKey || env.ACESTEP_API_KEY || '');
  const model = safeString(options.model || env.HALDO_ACESTEP_MODEL, 120);
  const thinking = String(options.thinking ?? env.HALDO_ACESTEP_THINKING ?? 'false').toLowerCase() === 'true';
  const allowedOrigins = parseOrigins(options.allowedOrigins || env.HALDO_ALLOWED_ORIGINS);
  const pollMs = readPositiveInteger(options.pollMs || env.HALDO_ACESTEP_POLL_MS, DEFAULT_POLL_MS, 750, 30_000);
  const timeoutMs = readPositiveInteger(options.timeoutMs || env.HALDO_ACESTEP_TIMEOUT_MS, DEFAULT_TIMEOUT_MS, 30_000, 30 * 60 * 1000);
  const fetchImpl = options.fetchImpl || fetch;
  const activeRequests = new Set();

  function aceHeaders(extra = {}) {
    return {
      'Content-Type': 'application/json',
      ...(aceStepApiKey ? { Authorization: 'Bearer ' + aceStepApiKey } : {}),
      ...extra
    };
  }

  async function aceJson(path, init = {}, requestSignal) {
    const response = await fetchImpl(aceStepBase + path, {
      ...init,
      signal: requestSignal,
      headers: { ...aceHeaders(), ...(init.headers || {}) },
      redirect: 'error'
    });
    if (!response.ok) throw new Error('acestep_http_' + response.status);
    return response.json();
  }

  async function health() {
    let audioReady = false;
    let aceStep = null;
    try {
      const response = await fetchImpl(aceStepBase + '/health', {
        headers: aceHeaders(),
        signal: AbortSignal.timeout(6000),
        redirect: 'error'
      });
      if (response.ok) {
        const payload = await response.json();
        if (payload && (payload.code === undefined || Number(payload.code) === 200) && !payload.error) {
          const detail = payload.data && typeof payload.data === 'object' ? payload.data : payload;
          audioReady = true;
          aceStep = {
            status: safeString(detail.status, 80, 'available'),
            version: safeString(detail.version, 80)
          };
        }
      }
    } catch {}
    const lyricsConfigured = !!(lyricsBase && lyricsModel);
    let lyricsReady = false;
    if (lyricsConfigured) {
      try {
        const base = normalizeBaseUrl(lyricsBase, 'HALDO_LYRICS_BASE_URL');
        const apiBase = base.endsWith('/chat/completions') ? base.slice(0, -'/chat/completions'.length) : base;
        const response = await fetchImpl(apiBase + '/models', {
          method: 'GET',
          headers: { ...(lyricsApiKey ? { Authorization: 'Bearer ' + lyricsApiKey } : {}) },
          signal: AbortSignal.timeout(6000),
          redirect: 'error'
        });
        if (response.ok) {
          const payload = await response.json();
          lyricsReady = !!(payload && !payload.error &&
            (payload.code === undefined || Number(payload.code) === 200));
        }
      } catch {}
    }
    return {
      ok: audioReady || lyricsReady,
      code: audioReady && lyricsReady ? 'connected' : audioReady ? 'audio_connected' : lyricsReady ? 'lyrics_connected' : 'providers_unavailable',
      provider: 'ACE-Step 1.5',
      audioReady,
      lyricsReady,
      lyricsConfigured,
      lyricsProvider: lyricsReady ? 'OpenAI-kompatibler Lyrics-Dienst' : null,
      model: model || null,
      aceStep
    };
  }

  async function generateLyrics(input, signal) {
    if (!lyricsBase || !lyricsModel) {
      throw Object.assign(new Error('lyrics_provider_not_configured'), { status: 503 });
    }
    const base = normalizeBaseUrl(lyricsBase, 'HALDO_LYRICS_BASE_URL');
    const endpoint = base.endsWith('/chat/completions') ? base : base + '/chat/completions';
    const prompt = makePromptForLyrics(input);
    const response = await fetchImpl(endpoint, {
      method: 'POST',
      signal,
      redirect: 'error',
      headers: {
        'Content-Type': 'application/json',
        ...(lyricsApiKey ? { Authorization: 'Bearer ' + lyricsApiKey } : {})
      },
      body: JSON.stringify({
        model: lyricsModel,
        temperature: 0.8,
        messages: [
          { role: 'system', content: 'Du bist ein professioneller Songwriter. Schreibe originelle, respektvolle und singbare Texte.' },
          { role: 'user', content: prompt }
        ]
      })
    });
    if (!response.ok) throw new Error('lyrics_provider_http_' + response.status);
    const data = await response.json();
    const lyrics = data?.choices?.[0]?.message?.content;
    if (typeof lyrics !== 'string' || !lyrics.trim()) throw new Error('lyrics_provider_empty_response');
    return { lyrics: lyrics.trim().slice(0, 30_000) };
  }

  async function generateSong(input, signal) {
    const requestController = new AbortController();
    const abort = () => requestController.abort(signal?.reason || new Error('aborted'));
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => requestController.abort(new Error('acestep_generation_timeout')), timeoutMs);
    activeRequests.add(requestController);
    try {
      const payload = buildAceStepPayload(input, { model, thinking });
      const submitted = unwrapAceStep(await aceJson('/release_task', {
        method: 'POST',
        body: JSON.stringify(payload)
      }, requestController.signal));
      const taskId = safeString(submitted?.task_id, 160);
      if (!taskId) throw new Error('acestep_task_id_missing');

      const deadline = Date.now() + timeoutMs;
      let completed = null;
      while (Date.now() < deadline) {
        if (requestController.signal.aborted) throw new Error('generation_aborted');
        await new Promise((resolve, reject) => {
          let wait;
          const onAbort = () => {
            clearTimeout(wait);
            requestController.signal.removeEventListener('abort', onAbort);
            reject(new Error('generation_aborted'));
          };
          wait = setTimeout(() => {
            requestController.signal.removeEventListener('abort', onAbort);
            resolve();
          }, pollMs);
          if (requestController.signal.aborted) onAbort();
          else requestController.signal.addEventListener('abort', onAbort, { once: true });
        });
        const polled = unwrapAceStep(await aceJson('/query_result', {
          method: 'POST',
          body: JSON.stringify({ task_id_list: [taskId] })
        }, requestController.signal));
        const first = Array.isArray(polled) ? polled[0] : null;
        if (!first) throw new Error('acestep_task_result_missing');
        const status = Number(first.status);
        if (status === 2) throw new Error('acestep_generation_failed');
        if (status === 1) {
          completed = parseAceStepTaskResult(first.result);
          break;
        }
      }
      if (!completed) throw new Error('acestep_generation_timeout');

      const result = Array.isArray(completed) ? completed[0] : completed;
      const filePath = safeString(result?.file, 2000);
      if (!filePath) throw new Error('acestep_audio_path_missing');
      const audioUrl = new URL(filePath, aceStepBase + '/');
      if (audioUrl.origin !== new URL(aceStepBase).origin) {
        throw new Error('acestep_audio_origin_rejected');
      }
      const audioResponse = await fetchImpl(audioUrl.href, {
        headers: aceHeaders({ Accept: 'audio/*' }),
        signal: requestController.signal,
        redirect: 'error'
      });
      if (!audioResponse.ok) throw new Error('acestep_audio_http_' + audioResponse.status);
      const contentLength = Number(audioResponse.headers.get('content-length') || 0);
      if (contentLength > MAX_AUDIO_BYTES) throw new Error('generated_audio_exceeds_20_mib');
      const reader = audioResponse.body?.getReader();
      if (!reader) throw new Error('audio_stream_unsupported');
      const chunks = [];
      let total = 0;
      while (true) {
        const part = await reader.read();
        if (part.done) break;
        total += part.value.byteLength;
        if (total > MAX_AUDIO_BYTES) {
          await reader.cancel();
          throw new Error('generated_audio_exceeds_20_mib');
        }
        chunks.push(Buffer.from(part.value));
      }
      const bytes = Buffer.concat(chunks, total);
      const detected = detectAudio(bytes, audioResponse.headers.get('content-type'));
      return {
        bytes,
        mimeType: detected.mimeType,
        extension: detected.extension,
        durationSeconds: Number(result?.metas?.duration || input.durationSeconds || 0),
        provider: 'ACE-Step 1.5',
        taskId
      };
    } finally {
      clearTimeout(timer);
      activeRequests.delete(requestController);
      signal?.removeEventListener('abort', abort);
    }
  }

  async function handle(request, response) {
    const origin = request.headers.origin || '';
    const path = new URL(request.url, 'http://127.0.0.1').pathname;
    const cors = sendCors(response, origin, allowedOrigins);

    if (request.method === 'OPTIONS') {
      if (!cors) return json(response, 403, { ok: false, code: 'origin_rejected' });
      response.writeHead(204, {
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Private-Network': 'true',
        'Access-Control-Max-Age': '600',
        'Vary': 'Origin'
      });
      response.end();
      return;
    }
    if (!cors) return json(response, 403, { ok: false, code: 'origin_rejected' });
    if (path === '/health' && request.method === 'GET') {
      const status = await health();
      return json(response, status.ok ? 200 : 503, status, { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' });
    }
    if (path === '/api/music/lyrics' && request.method === 'POST') {
      const input = await readJsonBody(request);
      const abortController = new AbortController();
      request.on('aborted', () => abortController.abort());
      try {
        const result = await generateLyrics(input, abortController.signal);
        return json(response, 200, { ok: true, ...result }, { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' });
      } catch (error) {
        const status = Number(error?.status) || 502;
        return json(response, status, { ok: false, code: safeString(error?.message, 120, 'lyrics_provider_failed') },
          { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' });
      }
    }
    if (path === '/api/music/songs' && request.method === 'POST') {
      const input = await readJsonBody(request);
      const abortController = new AbortController();
      request.on('aborted', () => abortController.abort());
      response.on('close', () => {
        if (!response.writableEnded) abortController.abort();
      });
      try {
        const generated = await generateSong(input, abortController.signal);
        response.writeHead(200, {
          'Content-Type': generated.mimeType,
          'Content-Length': generated.bytes.length,
          'Content-Disposition': 'attachment; filename="HalDo-KI-Song.' + generated.extension + '"',
          'Cache-Control': 'no-store',
          'X-Content-Type-Options': 'nosniff',
          'X-HalDo-Audio-Provider': generated.provider,
          'X-HalDo-Audio-Duration': String(generated.durationSeconds)
        });
        response.end(generated.bytes);
        return;
      } catch (error) {
        if (response.writableEnded || response.destroyed) return;
        const status = Number(error?.status) || 502;
        return json(response, status, { ok: false, code: safeString(error?.message, 120, 'music_provider_failed') },
          { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' });
      }
    }
    return json(response, 404, { ok: false, code: 'not_found' },
      { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' });
  }

  const server = http.createServer((request, response) => {
    handle(request, response).catch(error => {
      if (!response.headersSent) {
        const origin = request.headers.origin || '';
        const corsHeaders = allowedOrigins.has(origin)
          ? { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' }
          : {};
        json(response, Number(error?.status) || 500, {
          ok: false,
          code: safeString(error?.message, 120, 'bridge_error')
        }, corsHeaders);
      }
      else response.destroy();
    });
  });
  server.on('clientError', (_error, socket) => socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n'));
  return { server, handle, health, generateSong, generateLyrics, close: () => server.close() };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const service = createHalDoMusicBridgeServer();
  const port = readPositiveInteger(process.env.HALDO_MUSIC_BRIDGE_PORT, 8787, 1024, 65535);
  service.server.listen(port, '127.0.0.1', () => {
    console.log('HalDo Music AI Bridge hört nur lokal auf http://127.0.0.1:' + port);
    console.log('ACE-Step:', process.env.HALDO_ACESTEP_BASE_URL || 'http://127.0.0.1:8001');
    console.log('Lyrics:', process.env.HALDO_LYRICS_BASE_URL ? 'konfiguriert' : 'nicht konfiguriert');
    console.log('Provider-Schlüssel verbleiben auf diesem Rechner in Umgebungsvariablen.');
  });
}
