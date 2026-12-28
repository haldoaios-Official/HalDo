import http from 'node:http';
import { URL, pathToFileURL } from 'node:url';
import { buildAceStepRequest, createAceStepProvider } from '../../worker/providers/ace-step.js';

const MAX_JSON_BYTES = 128 * 1024;
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const MAX_UPSTREAM_JSON_RESPONSE_BYTES = 512 * 1024;
const DEFAULT_POLL_MS = 4000;
const DEFAULT_TIMEOUT_MS = 15 * 60 * 1000;
const SUPPORTED_LM_MODELS = Object.freeze([
  'acestep-5Hz-lm-0.6B',
  'acestep-5Hz-lm-1.7B',
  'acestep-5Hz-lm-4B'
]);

function safeString(value, maxLength, fallback = '') {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : fallback;
}

function readPositiveInteger(value, fallback, min, max) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(min, Math.min(max, Math.floor(number))) : fallback;
}

function normalizeBaseUrl(value, label) {
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname);
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && loopback)) {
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

async function readBoundedResponseText(response, maxBytes, errorCode, streamUnavailableErrorCode = errorCode) {
  const contentLengthHeader = response.headers && response.headers.get('content-length');
  const contentLength = Number(contentLengthHeader);
  if (contentLengthHeader && Number.isFinite(contentLength) && contentLength > maxBytes) {
    try { if (response.body) await response.body.cancel(); } catch {}
    throw Object.assign(new Error(errorCode), { status: 502 });
  }

  if (!response.body || typeof response.body.getReader !== 'function') {
    try {
      if (response.body && typeof response.body.cancel === 'function') {
        await response.body.cancel();
      }
    } catch {}
    throw Object.assign(new Error(streamUnavailableErrorCode), { status: 502 });
  }

  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const item = await reader.read();
      if (item.done) break;
      const chunk = Buffer.from(item.value);
      size += chunk.byteLength;
      if (size > maxBytes) {
        try { await reader.cancel(); } catch {}
        throw Object.assign(new Error(errorCode), { status: 502 });
      }
      chunks.push(chunk);
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }
  return Buffer.concat(chunks, size).toString('utf8');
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

export function createHalDoMusicBridgeServer(options = {}) {
  const env = options.env || process.env;
  const aceStepBase = normalizeBaseUrl(
    options.aceStepBaseUrl || env.ACE_STEP_API_URL || env.HALDO_ACESTEP_BASE_URL || 'http://127.0.0.1:8001',
    'ACE_STEP_API_URL'
  );
  const aceStepApiKey = String(options.aceStepApiKey || env.ACE_STEP_API_KEY || env.ACESTEP_API_KEY || '');
  const model = safeString(options.model || env.ACE_STEP_MODEL || env.HALDO_ACESTEP_MODEL, 120);
  const lyricsBase = safeString(options.lyricsBaseUrl || env.HALDO_LYRICS_BASE_URL, 500);
  const lyricsModel = safeString(options.lyricsModel || env.HALDO_LYRICS_MODEL, 120);
  const lyricsApiKey = String(options.lyricsApiKey || env.HALDO_LYRICS_API_KEY || '');
  const allowedOrigins = parseOrigins(options.allowedOrigins || env.HALDO_ALLOWED_ORIGINS);
  const pollMs = readPositiveInteger(options.pollMs || env.HALDO_ACESTEP_POLL_MS, DEFAULT_POLL_MS, 750, 30_000);
  const timeoutMs = readPositiveInteger(options.timeoutMs || env.HALDO_ACESTEP_TIMEOUT_MS, DEFAULT_TIMEOUT_MS, 30_000, 30 * 60 * 1000);
  const fetchImpl = options.fetchImpl || fetch;
  // One local model job at a time across every tab/window. The UI guard is
  // not a resource boundary because other tabs can call this loopback API.
  let songGenerationActive = false;
  // A separate Lyrics provider may also be a constrained local model server.
  // Bound requests across tabs before reading another request body.
  let lyricsGenerationActive = false;
  // Loading a 5Hz model can download large weights and consume substantial
  // RAM/VRAM. Enforce one initialization across all local browser windows.
  let languageModelInitializationActive = false;
  const aceStepProvider = createAceStepProvider({
    ACE_STEP_API_URL: aceStepBase,
    ACE_STEP_API_KEY: aceStepApiKey,
    ACE_STEP_MODEL: model
  }, {
    allowInsecureLocalhost: true,
    maxAudioBytes: MAX_AUDIO_BYTES,
    fetchImpl
  });

  async function health() {
    let serverHealthy = false;
    let audioReady = false;
    let aceStep = null;
    const aceHeaders = { ...(aceStepApiKey ? { Authorization: 'Bearer ' + aceStepApiKey } : {}) };
    try {
      const response = await fetchImpl(aceStepBase + '/health', {
        headers: aceHeaders,
        signal: AbortSignal.timeout(6000),
        redirect: 'error'
      });
      if (response.ok) {
        const payload = JSON.parse(await readBoundedResponseText(
          response,
          MAX_UPSTREAM_JSON_RESPONSE_BYTES,
          'provider_metadata_response_too_large',
          'provider_metadata_response_stream_unavailable'
        ));
        if (payload && (payload.code === undefined || Number(payload.code) === 200) && !payload.error) {
          const detail = payload.data && typeof payload.data === 'object' ? payload.data : payload;
          serverHealthy = true;
          aceStep = {
            status: safeString(detail.status, 80, 'available'),
            version: safeString(detail.version, 80),
            modelsInitialized: typeof detail.models_initialized === 'boolean' ? detail.models_initialized : null,
            loadedModel: safeString(detail.loaded_model, 120),
            llmInitialized: detail.llm_initialized === true,
            loadedLmModel: safeString(detail.loaded_lm_model, 120)
          };
        }
      }
    } catch {}

    // A successful HTTP health response is not enough: a DiT checkpoint may
    // exist on disk but not be loaded into the active handler.
    let modelStatus = serverHealthy ? 'model_list_unavailable' : 'server_unavailable';
    let availableModels = [];
    let loadedModels = [];
    let defaultModel = '';
    let modelListHasLoadState = false;
    let llmReady = !!(aceStep && aceStep.llmInitialized);
    let llmModelStatus = llmReady ? 'ready' : 'not_initialized';
    let availableLmModels = [];
    let loadedLmModel = aceStep ? aceStep.loadedLmModel : '';
    if (serverHealthy) {
      try {
        const response = await fetchImpl(aceStepBase + '/v1/models', {
          method: 'GET',
          headers: aceHeaders,
          signal: AbortSignal.timeout(6000),
          redirect: 'error'
        });
        if (response.ok) {
          const payload = JSON.parse(await readBoundedResponseText(
          response,
          MAX_UPSTREAM_JSON_RESPONSE_BYTES,
          'provider_metadata_response_too_large',
          'provider_metadata_response_stream_unavailable'
        ));
          if (payload && (payload.code === undefined || Number(payload.code) === 200) && !payload.error) {
            const detail = payload.data && typeof payload.data === 'object' ? payload.data : payload;
            const models = Array.isArray(detail.models) ? detail.models : [];
            availableModels = models.map(item => typeof item === 'string'
              ? safeString(item, 120)
              : safeString(item && (item.name || item.id), 120)).filter(Boolean);
            modelListHasLoadState = models.some(item => item && typeof item === 'object' && typeof item.is_loaded === 'boolean');
            loadedModels = models.filter(item => item && typeof item === 'object' && item.is_loaded === true)
              .map(item => safeString(item.name || item.id, 120)).filter(Boolean);
            defaultModel = safeString(detail.default_model || detail.defaultModel, 120);

            const selectedModel = model || defaultModel || (aceStep && aceStep.loadedModel) || loadedModels[0] || '';
            if (!availableModels.length) {
              modelStatus = 'no_models_available';
            } else if (model && !availableModels.includes(model)) {
              modelStatus = 'requested_model_unavailable';
            } else if (modelListHasLoadState) {
              if (selectedModel && loadedModels.includes(selectedModel)) {
                modelStatus = 'ready';
                audioReady = true;
              } else {
                modelStatus = 'model_not_loaded';
              }
            } else if (aceStep && aceStep.modelsInitialized === true &&
                       aceStep.loadedModel && (!model || aceStep.loadedModel === model)) {
              modelStatus = 'ready';
              audioReady = true;
              loadedModels = [aceStep.loadedModel];
            } else if (aceStep && aceStep.modelsInitialized === false) {
              modelStatus = 'model_not_loaded';
            } else {
              modelStatus = 'model_load_state_unavailable';
            }

            const lmModels = Array.isArray(detail.lm_models) ? detail.lm_models : [];
            availableLmModels = lmModels.map(item => typeof item === 'string'
              ? safeString(item, 120)
              : safeString(item && (item.name || item.id), 120)).filter(Boolean);
            const loadedLmModels = lmModels.filter(item => item && typeof item === 'object' && item.is_loaded === true)
              .map(item => safeString(item.name || item.id, 120)).filter(Boolean);
            loadedLmModel = safeString(detail.loaded_lm_model, 120) || loadedLmModel ||
              loadedLmModels[0] || '';
            llmReady = detail.llm_initialized === true || !!(aceStep && aceStep.llmInitialized);
            if (loadedLmModels.length && !loadedLmModel) loadedLmModel = loadedLmModels[0];
            llmModelStatus = llmReady ? 'ready' : availableLmModels.length ? 'not_initialized' : 'no_lm_model_available';
          }
        }
      } catch {}
    }
    if (aceStep) {
      aceStep.modelStatus = modelStatus;
      aceStep.availableModels = availableModels.slice(0, 20);
      aceStep.loadedModels = loadedModels.slice(0, 20);
      aceStep.defaultModel = defaultModel || null;
      aceStep.llmModelStatus = llmModelStatus;
      aceStep.availableLmModels = availableLmModels.slice(0, 20);
      aceStep.llmReady = llmReady;
      aceStep.loadedLmModel = loadedLmModel || null;
    }

    const lyricsConfigured = !!(lyricsBase && lyricsModel);
    let lyricsReady = false;
    let lyricsModelStatus = lyricsConfigured ? 'model_list_unavailable' : 'not_configured';
    let availableLyricsModels = [];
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
          const payload = JSON.parse(await readBoundedResponseText(
          response,
          MAX_UPSTREAM_JSON_RESPONSE_BYTES,
          'provider_metadata_response_too_large',
          'provider_metadata_response_stream_unavailable'
        ));
          if (payload && !payload.error && (payload.code === undefined || Number(payload.code) === 200)) {
            const models = Array.isArray(payload.data) ? payload.data : [];
            availableLyricsModels = models.map(item => typeof item === 'string'
              ? safeString(item, 120)
              : safeString(item && (item.id || item.name), 120)).filter(Boolean);
            lyricsReady = availableLyricsModels.includes(lyricsModel);
            lyricsModelStatus = lyricsReady ? 'ready' : availableLyricsModels.length ? 'requested_model_unavailable' : 'no_models_available';
          }
        }
      } catch {}
    }
    return {
      ok: audioReady || lyricsReady,
      code: audioReady && lyricsReady ? 'connected' : audioReady ? 'audio_connected' : lyricsReady ? 'lyrics_connected' : serverHealthy ? 'model_unavailable' : 'providers_unavailable',
      provider: 'ACE-Step 1.5',
      audioReady,
      llmReady,
      llmModelStatus,
      availableLmModels: availableLmModels.slice(0, 20),
      supportedLmModels: SUPPORTED_LM_MODELS.slice(),
      loadedLmModel: loadedLmModel || null,
      lyricsReady,
      lyricsConfigured,
      lyricsModelStatus,
      availableLyricsModels: availableLyricsModels.slice(0, 20),
      lyricsModel: lyricsModel || null,
      lyricsProvider: lyricsReady ? 'OpenAI-kompatibler Lyrics-Dienst' : null,
      model: model || null,
      aceStep
    };
  }


  async function initializeLanguageModel(input, signal) {
    const requestedModel = safeString(input && input.lmModel, 120);
    if (!/^acestep-5Hz-lm-[A-Za-z0-9._-]{1,80}$/.test(requestedModel)) {
      throw Object.assign(new Error('invalid_lm_model_name'), { status: 400 });
    }

    const readiness = await health();
    if (!readiness.audioReady) {
      throw Object.assign(new Error('acestep_dit_model_not_ready'), { status: 503 });
    }
    const availableModels = Array.isArray(readiness.availableLmModels) ? readiness.availableLmModels : [];
    if (!availableModels.includes(requestedModel) && !SUPPORTED_LM_MODELS.includes(requestedModel)) {
      throw Object.assign(new Error('acestep_lm_model_unavailable'), { status: 404 });
    }
    if (readiness.llmReady && readiness.loadedLmModel === requestedModel) {
      return {
        ok: true,
        code: 'acestep_lm_already_ready',
        llmReady: true,
        llmModelStatus: 'ready',
        loadedLmModel: requestedModel,
        availableLmModels: availableModels.slice(0, 20),
        supportedLmModels: SUPPORTED_LM_MODELS.slice(),
        audioReady: true,
        model: readiness.model
      };
    }

    const modelName = safeString(
      readiness.model || (readiness.aceStep && (readiness.aceStep.loadedModel || readiness.aceStep.defaultModel)),
      120
    );
    if (!modelName || modelName.includes('/') || modelName.includes('\\\\')) {
      throw Object.assign(new Error('acestep_dit_model_not_ready'), { status: 503 });
    }

    const controller = new AbortController();
    const abort = () => controller.abort(signal && signal.reason || new Error('aborted'));
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort(new Error('acestep_lm_initialization_timeout'));
    }, timeoutMs);
    if (signal && signal.aborted) abort();
    else signal && signal.addEventListener('abort', abort, { once: true });

    try {
      const response = await fetchImpl(aceStepBase + '/v1/init', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...aceHeadersForLocalInit()
        },
        body: JSON.stringify({
          model: modelName,
          init_llm: true,
          lm_model_path: requestedModel
        }),
        signal: controller.signal,
        redirect: 'error'
      });
      if (!response.ok) {
        try { if (response.body) await response.body.cancel(); } catch {}
        throw Object.assign(new Error('acestep_lm_initialization_failed'), { status: 502 });
      }
      const initContentType = safeString(response.headers && response.headers.get('content-type'), 160).toLowerCase();
      if (!initContentType.includes('application/json') && !initContentType.includes('+json')) {
        try { if (response.body) await response.body.cancel(); } catch {}
        throw Object.assign(new Error('acestep_lm_initialization_content_type_invalid'), { status: 502 });
      }
      const initResponseText = await readBoundedResponseText(
        response,
        MAX_UPSTREAM_JSON_RESPONSE_BYTES,
        'acestep_lm_initialization_response_too_large',
        'acestep_lm_initialization_response_stream_unavailable'
      );
      let payload;
      try {
        payload = JSON.parse(initResponseText);
      } catch {
        throw Object.assign(new Error('acestep_lm_initialization_invalid_json'), { status: 502 });
      }
      if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
          payload.error || (payload.code !== undefined && Number(payload.code) !== 200)) {
        throw Object.assign(new Error('acestep_lm_initialization_failed'), { status: 502 });
      }
      const verified = await health();
      if (!verified.llmReady || verified.loadedLmModel !== requestedModel) {
        throw Object.assign(new Error('acestep_lm_initialization_unverified'), { status: 502 });
      }
      return {
        ok: true,
        code: 'acestep_lm_initialized',
        llmReady: true,
        llmModelStatus: 'ready',
        loadedLmModel: verified.loadedLmModel,
        availableLmModels: verified.availableLmModels.slice(0, 20),
        supportedLmModels: SUPPORTED_LM_MODELS.slice(),
        audioReady: verified.audioReady,
        model: verified.model,
        aceStep: verified.aceStep
      };
    } catch (error) {
      if (timedOut) {
        throw Object.assign(new Error('acestep_lm_initialization_timeout'), { status: 504 });
      }
      if (signal && signal.aborted) {
        throw Object.assign(new Error('acestep_lm_initialization_aborted'), { status: 499 });
      }
      if (error && error.status) throw error;
      throw Object.assign(new Error('acestep_lm_initialization_failed'), { status: 502 });
    } finally {
      clearTimeout(timer);
      signal && signal.removeEventListener('abort', abort);
    }
  }

  function aceHeadersForLocalInit() {
    return aceStepApiKey ? { Authorization: 'Bearer ' + aceStepApiKey } : {};
  }

  async function generateLyrics(input, signal) {
    if (!lyricsBase || !lyricsModel) {
      throw Object.assign(new Error('lyrics_provider_not_configured'), { status: 503 });
    }
    const base = normalizeBaseUrl(lyricsBase, 'HALDO_LYRICS_BASE_URL');
    const endpoint = base.endsWith('/chat/completions') ? base : base + '/chat/completions';
    const prompt = makePromptForLyrics(input);
    const controller = new AbortController();
    const abort = () => controller.abort(signal && signal.reason || new Error('aborted'));
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      controller.abort(new Error('lyrics_generation_timeout'));
    }, timeoutMs);
    if (signal && signal.aborted) abort();
    else signal && signal.addEventListener('abort', abort, { once: true });
    try {
      const response = await fetchImpl(endpoint, {
        method: 'POST',
        signal: controller.signal,
        redirect: 'error',
        headers: {
          Accept: 'application/json',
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
      const responseText = await readBoundedResponseText(
        response,
        MAX_UPSTREAM_JSON_RESPONSE_BYTES,
        'lyrics_provider_response_too_large',
        'lyrics_provider_response_stream_unavailable'
      );
      let data;
      try {
        data = JSON.parse(responseText);
      } catch {
        throw Object.assign(new Error('lyrics_provider_response_invalid_json'), { status: 502 });
      }
      const lyrics = data?.choices?.[0]?.message?.content;
      if (typeof lyrics !== 'string' || !lyrics.trim()) throw new Error('lyrics_provider_empty_response');
      return { lyrics: lyrics.trim().slice(0, 30_000) };
    } catch (error) {
      if (timedOut) {
        throw Object.assign(new Error('lyrics_generation_timeout'), { status: 504 });
      }
      if (signal && signal.aborted) {
        throw Object.assign(new Error('lyrics_generation_aborted'), { status: 499 });
      }
      if (error && error.status) throw error;
      throw Object.assign(error instanceof Error ? error : new Error('lyrics_provider_failed'), { status: 502 });
    } finally {
      clearTimeout(timer);
      signal && signal.removeEventListener('abort', abort);
    }
  }

  async function generateSong(input, signal) {
    const requestController = new AbortController();
    const abort = () => requestController.abort(signal?.reason || new Error('aborted'));
    if (signal?.aborted) abort();
    else signal?.addEventListener('abort', abort, { once: true });
    const timer = setTimeout(() => requestController.abort(new Error('ace_step_generation_timeout')), timeoutMs);
    try {
      // Validate user selections and protected cultural approvals before any
      // model-readiness checks or provider request can be triggered.
      buildAceStepRequest(input || {});
      const readiness = await health();
      if (!readiness.audioReady) {
        throw Object.assign(new Error('acestep_dit_model_not_ready'), { status: 503 });
      }
      const hasLyrics = !!safeString(input && input.lyrics, 30_000);
      const instrumental = !!(input && (
        input.instrumental === true || input.voice === 'instrumental' ||
        input.creationMode === 'instrumental-first'
      ));
      const needsLanguageModel = !instrumental &&
        (!!(input && input.thinking === true) || !hasLyrics);
      if (needsLanguageModel && !readiness.llmReady) {
        throw Object.assign(new Error('acestep_5hz_lm_not_initialized'), { status: 503 });
      }
      // The local bridge reuses the same asynchronous ACE-Step adapter as the
      // Worker Queue consumer: submit -> persistable task ref -> poll -> verify -> download.
      // User-provided lyrics and instrumental tracks use the normal DiT path;
      // sample mode / explicit thinking requires ACE-Step's initialized 5Hz LM.
      const submitted = await aceStepProvider.submit(input, { signal: requestController.signal });
      const deadline = Date.now() + timeoutMs;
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
        const status = await aceStepProvider.query(submitted.providerTaskRef, {
          signal: requestController.signal
        });
        if (status.status === 'failed') {
          throw new Error(status.failureCode || 'acestep_generation_failed');
        }
        if (status.status === 'running') continue;
        if (status.status !== 'succeeded' || !status.fileUrl) {
          throw new Error('acestep_task_result_invalid');
        }
        const audio = await aceStepProvider.download(status.fileUrl, {
          signal: requestController.signal
        });
        return {
          bytes: audio.bytes,
          mimeType: audio.mimeType,
          extension: audio.fileName.split('.').pop() || 'mp3',
          durationSeconds: Number(status.durationSeconds || input.durationSeconds || input.duration || 0),
          provider: 'ACE-Step 1.5',
          taskId: submitted.providerTaskRef
        };
      }
      throw new Error('acestep_generation_timeout');
    } finally {
      clearTimeout(timer);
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
    if (path === '/api/music/language-model/init' && request.method === 'POST') {
      if (languageModelInitializationActive) {
        return json(response, 429, { ok: false, code: 'acestep_lm_initialization_in_progress' }, {
          'Retry-After': '10',
          'Access-Control-Allow-Origin': origin,
          'Vary': 'Origin'
        });
      }
      languageModelInitializationActive = true;
      try {
        const input = await readJsonBody(request);
        const abortController = new AbortController();
        request.on('aborted', () => abortController.abort());
        response.on('close', () => {
          if (!response.writableEnded) abortController.abort();
        });
        try {
          const initialized = await initializeLanguageModel(input, abortController.signal);
          return json(response, 200, initialized, { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' });
        } catch (error) {
          if (response.writableEnded || response.destroyed) return;
          const status = Number(error?.status) || 502;
          return json(response, status, {
            ok: false,
            code: safeString(error?.message, 120, 'acestep_lm_initialization_failed')
          }, { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' });
        }
      } finally {
        languageModelInitializationActive = false;
      }
    }
    if (path === '/api/music/lyrics' && request.method === 'POST') {
      if (lyricsGenerationActive) {
        return json(response, 429, { ok: false, code: 'lyrics_generation_in_progress' }, {
          'Retry-After': '5',
          'Access-Control-Allow-Origin': origin,
          'Vary': 'Origin'
        });
      }
      lyricsGenerationActive = true;
      try {
        const input = await readJsonBody(request);
        const abortController = new AbortController();
        request.on('aborted', () => abortController.abort());
        response.on('close', () => {
          if (!response.writableEnded) abortController.abort();
        });
        try {
          const result = await generateLyrics(input, abortController.signal);
          if (response.writableEnded || response.destroyed) return;
          return json(response, 200, { ok: true, ...result }, { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' });
        } catch (error) {
          if (response.writableEnded || response.destroyed) return;
          const status = Number(error?.status) || 502;
          return json(response, status, { ok: false, code: safeString(error?.message, 120, 'lyrics_provider_failed') },
            { 'Access-Control-Allow-Origin': origin, 'Vary': 'Origin' });
        }
      } finally {
        lyricsGenerationActive = false;
      }
    }
    if (path === '/api/music/songs' && request.method === 'POST') {
      if (songGenerationActive) {
        return json(response, 429, { ok: false, code: 'song_generation_in_progress' }, {
          'Retry-After': '5',
          'Access-Control-Allow-Origin': origin,
          'Vary': 'Origin'
        });
      }
      songGenerationActive = true;
      try {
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
            'Access-Control-Allow-Origin': origin,
            'Access-Control-Expose-Headers': 'Content-Disposition, X-HalDo-Audio-Provider, X-HalDo-Audio-Duration',
            'Vary': 'Origin',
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
      } finally {
        songGenerationActive = false;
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

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const service = createHalDoMusicBridgeServer();
  const port = readPositiveInteger(process.env.HALDO_MUSIC_BRIDGE_PORT, 8787, 1024, 65535);
  service.server.listen(port, '127.0.0.1', () => {
    console.log('HalDo Music AI Bridge hört nur lokal auf http://127.0.0.1:' + port);
    console.log('ACE-Step:', process.env.ACE_STEP_API_URL || process.env.HALDO_ACESTEP_BASE_URL || 'http://127.0.0.1:8001');
    console.log('Lyrics:', process.env.HALDO_LYRICS_BASE_URL ? 'konfiguriert' : 'nicht konfiguriert');
    console.log('Provider-Schlüssel verbleiben auf diesem Rechner in Umgebungsvariablen.');
  });
}
