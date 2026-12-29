/*
 * HalDo ACE-Step 1.5 asynchronous music provider adapter.
 *
 * The adapter is deliberately split into submit -> query -> download so a
 * durable Queue consumer can persist the provider task reference and resume
 * polling in later invocations. A task ID/queued state is never a finished song.
 *
 * This module never accepts provider URLs or secrets from browser payloads.
 * Configure ACE_STEP_API_URL and ACE_STEP_API_KEY as server-side Worker secrets.
 */

const DEFAULT_MAX_AUDIO_BYTES = 20 * 1024 * 1024;
const DEFAULT_MAX_JSON_RESPONSE_BYTES = 512 * 1024;
const DEFAULT_POLL_AFTER_MS = 2500;
const MAX_PROMPT_CHARS = 8000;
const MAX_LYRICS_CHARS = 30000;
const TASK_ID_PATTERN = /^[A-Za-z0-9._:-]{1,160}$/;
const SUPPORTED_CREATION_MODES = new Set([
  "auto", "description-to-song", "lyrics-to-song", "instrumental-first", "with-vocals"
]);
const SUPPORTED_PROFILES = new Set([
  "auto", "ezidi-fusion", "pop-vocal", "cinematic", "electronic", "custom"
]);
const STRUCTURE_LABELS = Object.freeze({
  "verse-chorus": "verse and chorus",
  "verse-chorus-bridge": "verse, chorus and bridge",
  "instrumental-build": "instrumental build",
  "cinematic-journey": "cinematic progression",
  "ambient-evolving": "evolving ambient structure"
});
const EDIT_SECTION_LABELS = Object.freeze({
  intro: "intro",
  verse: "verse",
  "pre-chorus": "pre-chorus",
  chorus: "chorus",
  bridge: "bridge",
  solo: "solo",
  break: "break",
  outro: "outro"
});
const PROFILE_LABELS = Object.freeze({
  "ezidi-fusion": "Êzîdî / Kurdish Fusion",
  "pop-vocal": "Pop / Vocal",
  cinematic: "Cinematic",
  electronic: "Electronic"
});

const PROTECTED_CULTURAL_FORMS = new Map([
  ["qewl", "Qewl / Qawl · sakrale Hymne"],
  ["beyt", "Beyt · sakrale poetische Form"],
  ["semah", "Semah"],
  ["gnawa", "Gnawa"]
]);

const LANGUAGES = Object.freeze({
  de: { code: "de", label: "German" },
  en: { code: "en", label: "English" },
  "ku-kmr": { code: "unknown", label: "Kurdish (Kurmanji)" },
  "ku-sor": { code: "unknown", label: "Kurdish (Sorani)" },
  bad: { code: "unknown", label: "Kurdish (Badini)" },
  gor: { code: "unknown", label: "Kurdish (Gorani/Hawrami)" },
  he: { code: "he", label: "Hebrew" },
  ar: { code: "ar", label: "Arabic" },
  fr: { code: "fr", label: "French" },
  tr: { code: "tr", label: "Turkish" },
  es: { code: "es", label: "Spanish" },
  it: { code: "it", label: "Italian" },
  la: { code: "la", label: "Latin" },
  ru: { code: "ru", label: "Russian" }
});

const AUDIO_MIME_EXTENSIONS = Object.freeze({
  "audio/mpeg": "mp3",
  "audio/mp3": "mp3",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "audio/ogg": "ogg",
  "audio/flac": "flac",
  "audio/aac": "aac",
  "audio/mp4": "m4a",
  "audio/webm": "webm",
  "audio/opus": "opus"
});

function aceError(code, status) {
  const error = new Error(code);
  error.code = code;
  if (Number.isInteger(status)) error.status = status;
  return error;
}

function throwIfAborted(signal) {
  if (signal && signal.aborted) {
    const error = new Error("ace_step_request_aborted");
    error.name = "AbortError";
    error.code = "ace_step_request_aborted";
    throw error;
  }
}

function trimString(value, maxLength) {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function labelOf(value) {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object") {
    return trimString(value.name || value.label || value.title || value.id, 180);
  }
  return "";
}

function culturalFormId(value) {
  return value && typeof value === "object"
    ? trimString(value.id, 120)
    : trimString(value, 120);
}

function protectedFormIdForName(value) {
  const candidate = trimString(value, 180).toLocaleLowerCase();
  if (!candidate) return "";
  for (const [id, name] of PROTECTED_CULTURAL_FORMS) {
    if (candidate === id || candidate === name.toLocaleLowerCase()) return id;
  }
  return "";
}

export function isProtectedCulturalForm(value) {
  return PROTECTED_CULTURAL_FORMS.has(culturalFormId(value));
}

export function getProtectedCulturalFormName(value) {
  return PROTECTED_CULTURAL_FORMS.get(culturalFormId(value)) || "";
}

function normalizeInstruments(value) {
  if (!Array.isArray(value)) return [];
  return value.map(labelOf).filter(Boolean).slice(0, 24);
}

function normalizeTimeSignature(value) {
  const text = trimString(String(value || ""), 16);
  if (!text || text.toLowerCase() === "auto") return "";
  const match = text.match(/^([2364])(?:\s*\/\s*[248])?$/);
  if (match) return match[1];
  const common = { "2/4": "2", "3/4": "3", "4/4": "4", "6/8": "6" };
  return common[text] || "";
}

function buildAceStepPrompt(request) {
  const parts = [];
  const original = trimString(request.prompt, MAX_PROMPT_CHARS);
  if (original) parts.push(original);

  const genre = labelOf(request.musicGenreProfile || request.genre);
  const mood = labelOf(request.mood);
  const style = labelOf(request.style);
  const regionalFormId = request.regionalForm && typeof request.regionalForm === "object"
    ? trimString(request.regionalForm.id, 120)
    : trimString(request.regionalForm, 120);
  const regional = labelOf(request.regionalFormName || request.regionalForm || request.regionalFormProfile);
  const customStyle = trimString(request.customStyle, 500);
  const profileKey = trimString(request.profile || "auto", 48).toLowerCase();
  const profileLabel = PROFILE_LABELS[profileKey] || "";
  const structureKey = trimString(request.structure || "auto", 48).toLowerCase();
  const structureLabel = STRUCTURE_LABELS[structureKey] || "";
  const editSectionKey = trimString(request.editSection || "full-song", 48).toLowerCase();
  const editSectionLabel = EDIT_SECTION_LABELS[editSectionKey] || "";
  const instruments = normalizeInstruments(request.instrumentNames || request.instruments || request.instrumentProfiles);
  const voice = trimString(request.voice, 80);
  const voiceTone = trimString(request.voiceTone, 80);
  const voiceDelivery = trimString(request.voiceDelivery, 80);
  const voiceRange = trimString(request.voiceRange, 80);
  const voiceCount = Number(request.voiceCount);
  const instrumental = request.instrumental === true ||
    voice === "instrumental" || request.creationMode === "instrumental-first";

  if (genre) parts.push("Genre: " + genre + ".");
  if (profileLabel) parts.push("Production profile: " + profileLabel + ".");
  if (style && style.toLowerCase() !== "auto") parts.push("Musical style: " + style + ".");
  if (regional && regional.toLowerCase() !== "none" && regionalFormId.toLowerCase() !== "none") parts.push("Regional form or tradition requested: " + regional + ".");
  if (mood) parts.push("Mood: " + mood + ".");
  if (structureLabel) parts.push("Requested song structure: " + structureLabel + ".");
  if (request.autoArrange === false) {
    parts.push("Keep the arrangement flexible; do not force a fixed sequence of sections.");
  } else if (structureLabel) {
    parts.push("Arrange the complete song according to the requested structure.");
  }
  if (editSectionLabel) {
    parts.push("Creative focus: emphasize the " + editSectionLabel +
      " section while still generating a complete track; this is not a request to replace an existing audio clip.");
  }
  if (customStyle) parts.push("Additional creative direction: " + customStyle + ".");
  if (instruments.length) parts.push("Requested instruments: " + instruments.join(", ") + ".");
  if (instrumental) {
    parts.push("Instrumental arrangement only, no vocals.");
  } else {
    if (voice) parts.push("Requested vocal arrangement: " + voice + ".");
    if (voiceTone) parts.push("Requested vocal tone: " + voiceTone + ".");
    if (voiceDelivery) parts.push("Requested vocal delivery: " + voiceDelivery + ".");
    if (voiceRange) parts.push("Requested vocal range: " + voiceRange + ".");
    if (Number.isInteger(voiceCount) && voiceCount >= 1 && voiceCount <= 16) {
      parts.push("Requested number of vocal parts: " + voiceCount + ".");
    }
  }

  return parts.join("\n").slice(0, MAX_PROMPT_CHARS);
}

export function buildAceStepRequest(input) {
  const rawRequest = input && typeof input === "object" ? input : {};
  const creationMode = trimString(rawRequest.creationMode || "auto", 48).toLowerCase();
  const profile = trimString(rawRequest.profile || "auto", 48).toLowerCase();
  const structure = trimString(rawRequest.structure || "auto", 48).toLowerCase();
  const editSection = trimString(rawRequest.editSection || "full-song", 48).toLowerCase();
  if (!SUPPORTED_CREATION_MODES.has(creationMode)) {
    throw aceError("ace_step_creation_mode_not_supported", 422);
  }
  if (!SUPPORTED_PROFILES.has(profile) ||
      !(structure === "auto" || Object.prototype.hasOwnProperty.call(STRUCTURE_LABELS, structure)) ||
      !(editSection === "full-song" || Object.prototype.hasOwnProperty.call(EDIT_SECTION_LABELS, editSection))) {
    throw aceError("music_composition_option_invalid", 400);
  }
  if (rawRequest.autoArrange !== undefined && typeof rawRequest.autoArrange !== "boolean") {
    throw aceError("music_auto_arrange_flag_invalid", 400);
  }
  const formId = culturalFormId(rawRequest.regionalForm);
  const profileFormId = culturalFormId(rawRequest.regionalFormProfile);
  const requestedProtectedName = protectedFormIdForName(rawRequest.regionalFormName);
  const profileProtectedName = protectedFormIdForName(
    rawRequest.regionalFormProfile && rawRequest.regionalFormProfile.name
  );

  if (profileFormId && profileFormId !== formId) {
    throw aceError("regional_form_profile_mismatch", 403);
  }
  if ((requestedProtectedName && requestedProtectedName !== formId) ||
      (profileProtectedName && profileProtectedName !== formId)) {
    throw aceError("protected_cultural_form_mismatch", 403);
  }

  const protectedName = getProtectedCulturalFormName(formId);
  const normalizedRequest = {
    ...rawRequest,
    creationMode,
    profile,
    structure,
    editSection,
    autoArrange: rawRequest.autoArrange !== false
  };
  const request = protectedName
    ? {
        ...normalizedRequest,
        regionalFormName: protectedName,
        regionalFormProfile: { id: formId, name: protectedName }
      }
    : normalizedRequest;
  const prompt = buildAceStepPrompt(request);
  const lyrics = trimString(request.lyrics, MAX_LYRICS_CHARS);
  const languageKey = trimString(request.language || "en", 32).toLowerCase();
  const language = LANGUAGES[languageKey] || { code: languageKey.slice(0, 12) || "en", label: languageKey };
  const instrumental = request.instrumental === true ||
    request.voice === "instrumental" || creationMode === "instrumental-first";
  const manualLyricsOnlyLanguage = ["ku-kmr", "ku-sor", "bad", "gor"].includes(languageKey);
  const durationSeconds = Number(request.durationSeconds || request.duration || 180);
  const bpm = Number(request.bpm);
  const keyScale = trimString(request.keyScale || request.key_scale || "", 32);
  const timeSignature = normalizeTimeSignature(request.timeSignature || request.time_signature);
  const clientApprovalRequired = request.culturalReviewRequired === true;
  const approvedForm = trimString(request.culturalApprovalForm, 120);
  const approvalRequired = clientApprovalRequired || isProtectedCulturalForm(formId);

  if (approvalRequired && (!formId || approvedForm !== formId)) {
    throw aceError("protected_cultural_form_approval_required", 403);
  }
  if (!prompt && !lyrics) throw aceError("song_prompt_or_lyrics_required");
  if (!Number.isFinite(durationSeconds) || durationSeconds < 30 || durationSeconds > 600) {
    throw aceError("song_duration_out_of_range");
  }
  if (request.creationMode === "lyrics-to-song" && !lyrics) {
    throw aceError("lyrics_required_for_lyrics_to_song");
  }
  if (manualLyricsOnlyLanguage && !lyrics && !instrumental) {
    throw aceError("ace_step_kurdish_sample_requires_user_lyrics", 400);
  }
  if (Number.isFinite(bpm) && bpm !== 0 && (bpm < 30 || bpm > 300)) {
    throw aceError("song_bpm_out_of_range");
  }
  if (keyScale && keyScale.toLowerCase() !== "auto" && keyScale.length > 32) {
    throw aceError("song_key_scale_invalid");
  }
  if (timeSignature && !["2", "3", "4", "6"].includes(timeSignature)) {
    throw aceError("song_time_signature_invalid");
  }

  const body = {
    // Use the DiT text2music path by default; 5Hz LM usage is opt-in.
    thinking: request.thinking === true && !instrumental,
    // ACE-Step 1.5 does not list Kurdish among its constrained vocal-language
    // codes. For Kurdish text, preserve the lyrics but use its documented
    // "unknown" fallback instead of sending the unsupported "ku" code.
    vocal_language: manualLyricsOnlyLanguage ? "unknown" : language.code,
    audio_format: "mp3",
    audio_duration: durationSeconds,
    task_type: "text2music",
    batch_size: 1
  };

  if (Number.isInteger(bpm) && bpm >= 30 && bpm <= 300) body.bpm = bpm;
  if (keyScale && keyScale.toLowerCase() !== "auto") body.key_scale = keyScale;
  if (timeSignature) body.time_signature = timeSignature;

  if (instrumental) {
    body.prompt = prompt || "Instrumental music";
    body.lyrics = "";
    body.use_format = false;
  } else if (!lyrics) {
    // ACE-Step sample mode asks its own LM to draft song metadata and lyrics.
    // The returned finished audio remains the success artifact; no text-only
    // Lyrics Writer is inferred from this mode.
    body.sample_mode = true;
    body.sample_query = prompt;
  } else {
    body.prompt = prompt;
    body.lyrics = lyrics;
    body.use_format = request.useFormat === true;
  }

  return {
    body,
    requestedLanguage: language.label,
    requestedDialect: languageKey,
    languageMode: instrumental ? "instrumental" : manualLyricsOnlyLanguage ? "manual_lyrics_unconstrained" : "officially_supported",
    durationSeconds,
    audioFormat: "mp3"
  };
}

function resolveProviderConfig(env, options = {}) {
  const source = env || {};
  const rawUrl = trimString(source.ACE_STEP_API_URL, 2048);
  const apiKey = trimString(source.ACE_STEP_API_KEY, 4096);
  if (!rawUrl) throw aceError("ace_step_not_configured");

  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw aceError("ace_step_url_invalid");
  }

  const localHost = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(url.hostname);
  const explicitlyLocal = localHost && url.protocol === "http:" && options.allowInsecureLocalhost === true;
  if (url.protocol !== "https:" && !explicitlyLocal) {
    throw aceError("ace_step_https_required");
  }
  // A local development model can run without authentication, but only when
  // the caller explicitly opts into loopback. Any remote provider must have a
  // server-side API key; browser payloads can never override it.
  if (!apiKey && !explicitlyLocal) throw aceError("ace_step_not_configured");
  if (url.username || url.password || url.search || url.hash || url.pathname !== "/") {
    throw aceError("ace_step_base_url_must_be_origin_only");
  }
  if (/[\r\n]/.test(apiKey)) throw aceError("ace_step_api_key_invalid");

  return {
    origin: url.origin,
    apiKey,
    model: trimString(source.ACE_STEP_MODEL, 120),
    maxAudioBytes: Math.max(1024, Math.min(
      DEFAULT_MAX_AUDIO_BYTES,
      Number(options.maxAudioBytes || source.ACE_STEP_MAX_AUDIO_BYTES || DEFAULT_MAX_AUDIO_BYTES)
    )),
    maxJsonResponseBytes: Math.max(1024, Math.min(
      DEFAULT_MAX_JSON_RESPONSE_BYTES,
      Number(options.maxJsonResponseBytes || DEFAULT_MAX_JSON_RESPONSE_BYTES)
    )),
    fetchImpl: options.fetchImpl || globalThis.fetch
  };
}

async function cancelResponseBody(response) {
  try {
    if (response && response.body && typeof response.body.cancel === "function") {
      await response.body.cancel();
    }
  } catch {}
}

async function readBoundedProviderJsonText(response, maxBytes) {
  const contentLengthHeader = response.headers && response.headers.get("content-length");
  const contentLength = Number(contentLengthHeader);
  if (contentLengthHeader !== null && contentLengthHeader !== undefined &&
      Number.isFinite(contentLength) && contentLength > maxBytes) {
    await cancelResponseBody(response);
    throw aceError("ace_step_json_response_too_large");
  }

  if (!response.body || typeof response.body.getReader !== "function") {
    await cancelResponseBody(response);
    throw aceError("ace_step_json_response_stream_unavailable");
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
      if (size > maxBytes) {
        try { await reader.cancel(); } catch {}
        throw aceError("ace_step_json_response_too_large");
      }
      chunks.push(chunk);
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

async function parseProviderJson(response, maxBytes) {
  if (!response || !response.ok) {
    await cancelResponseBody(response);
    throw aceError("ace_step_http_error", response && response.status);
  }
  const contentType = trimString(response.headers && response.headers.get("content-type"), 160).toLowerCase();
  if (!contentType.includes("application/json") && !contentType.includes("+json")) {
    await cancelResponseBody(response);
    throw aceError("ace_step_json_content_type_invalid");
  }
  let body;
  try {
    const text = await readBoundedProviderJsonText(response, maxBytes);
    body = JSON.parse(text);
  } catch (error) {
    if (error && (
      error.code === "ace_step_json_response_too_large" ||
      error.code === "ace_step_json_response_stream_unavailable" ||
      error.code === "ace_step_request_aborted" ||
      error.name === "AbortError"
    )) {
      throw error;
    }
    throw aceError("ace_step_invalid_json");
  }
  if (!body || typeof body !== "object" || Number(body.code) !== 200 || body.error) {
    throw aceError("ace_step_api_rejected_request");
  }
  return body.data;
}

function sameOriginApiUrl(config, candidate, requiredPath) {
  let url;
  try {
    url = new URL(candidate, config.origin);
  } catch {
    throw aceError("ace_step_result_url_invalid");
  }
  if (url.origin !== config.origin || url.username || url.password || url.hash ||
      url.pathname !== requiredPath) {
    throw aceError("ace_step_result_url_rejected");
  }
  return url;
}

function parseTaskResult(resultValue) {
  let parsed = resultValue;
  if (typeof parsed === "string") {
    try { parsed = JSON.parse(parsed); }
    catch { throw aceError("ace_step_task_result_invalid"); }
  }
  const entry = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!entry || typeof entry !== "object" || Number(entry.status) !== 1) {
    throw aceError("ace_step_task_result_invalid");
  }
  if (typeof entry.file !== "string" || !entry.file.trim()) {
    throw aceError("ace_step_audio_reference_missing");
  }
  return entry;
}

function isAudioBytes(bytes, extension) {
  if (!(bytes instanceof Uint8Array) || bytes.byteLength < 44) return false;
  if (extension === "mp3") {
    return (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) ||
      (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0);
  }
  if (extension === "wav") {
    return bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
      bytes[8] === 0x57 && bytes[9] === 0x41 && bytes[10] === 0x56 && bytes[11] === 0x45;
  }
  if (extension === "ogg" || extension === "opus") {
    return bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53;
  }
  if (extension === "flac") {
    return bytes[0] === 0x66 && bytes[1] === 0x4c && bytes[2] === 0x61 && bytes[3] === 0x43;
  }
  if (extension === "m4a") {
    return bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70;
  }
  if (extension === "aac") {
    return bytes[0] === 0xff && (bytes[1] & 0xf6) === 0xf0;
  }
  if (extension === "webm") {
    return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  }
  return false;
}

async function boundedRead(response, maxBytes) {
  const header = response.headers && response.headers.get("content-length");
  if (header !== null && header !== undefined && Number(header) > maxBytes) {
    try { if (response.body) await response.body.cancel(); } catch {}
    throw aceError("ace_step_audio_too_large");
  }
  if (!response.body || typeof response.body.getReader !== "function") {
    await cancelResponseBody(response);
    throw aceError("ace_step_streaming_download_required");
  }

  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > maxBytes) {
        try { await reader.cancel(); } catch {}
        throw aceError("ace_step_audio_too_large");
      }
      chunks.push(part.value);
    }
  } finally {
    try { reader.releaseLock(); } catch {}
  }

  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}

export function createAceStepProvider(env, options = {}) {
  const config = resolveProviderConfig(env, options);
  if (typeof config.fetchImpl !== "function") throw aceError("ace_step_fetch_unavailable");

  async function jsonRequest(path, body, signal) {
    throwIfAborted(signal);
    const url = new URL(path, config.origin);
    const response = await config.fetchImpl(url.href, {
      method: "POST",
      redirect: "error",
      signal,
      headers: {
        ...(config.apiKey ? { "Authorization": "Bearer " + config.apiKey } : {}),
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(body)
    });
    if (signal && signal.aborted) {
      await cancelResponseBody(response);
      throwIfAborted(signal);
    }
    return parseProviderJson(response, config.maxJsonResponseBytes);
  }

  async function submit(request, { signal } = {}) {
    const prepared = buildAceStepRequest(request);
    if (config.model) prepared.body.model = config.model;
    const data = await jsonRequest("/release_task", prepared.body, signal);
    const taskId = data && (data.task_id || data.taskId);
    if (typeof taskId !== "string" || !TASK_ID_PATTERN.test(taskId)) {
      throw aceError("ace_step_task_id_invalid");
    }
    return {
      providerTaskRef: taskId,
      status: "queued",
      pollAfterMs: DEFAULT_POLL_AFTER_MS,
      requestedLanguage: prepared.requestedLanguage,
      requestedDialect: prepared.requestedDialect,
      requestedDurationSeconds: prepared.durationSeconds
    };
  }

  async function query(providerTaskRef, { signal } = {}) {
    if (typeof providerTaskRef !== "string" || !TASK_ID_PATTERN.test(providerTaskRef)) {
      throw aceError("ace_step_task_id_invalid");
    }
    const data = await jsonRequest("/query_result", { task_id_list: [providerTaskRef] }, signal);
    if (!Array.isArray(data)) throw aceError("ace_step_task_status_invalid");
    const task = data.find(item => item && item.task_id === providerTaskRef);
    if (!task) throw aceError("ace_step_task_not_found");

    const status = Number(task.status);
    if (status === 0) return { status: "running", pollAfterMs: DEFAULT_POLL_AFTER_MS };
    if (status === 2) return { status: "failed", failureCode: "provider_rejected" };
    if (status !== 1) throw aceError("ace_step_task_status_invalid");

    const result = parseTaskResult(task.result);
    const fileUrl = sameOriginApiUrl(config, result.file, "/v1/audio");
    const metadata = result.metas && typeof result.metas === "object" ? result.metas : {};
    const duration = Number(metadata.duration || result.duration || 0);
    if (duration > 600 || (duration > 0 && duration < 10)) {
      throw aceError("ace_step_result_duration_invalid");
    }

    return {
      status: "succeeded",
      fileUrl: fileUrl.href,
      mimeType: "audio/mpeg",
      fileName: "haldo-ace-step-" + providerTaskRef + ".mp3",
      durationSeconds: duration || null,
      bpm: Number(metadata.bpm) || null,
      keyScale: trimString(metadata.keyscale || metadata.key_scale || "", 32),
      lyrics: trimString(result.lyrics, MAX_LYRICS_CHARS),
      model: trimString(result.dit_model || config.model || "", 120)
    };
  }

  async function download(fileUrl, { signal } = {}) {
    const url = sameOriginApiUrl(config, fileUrl, "/v1/audio");
    throwIfAborted(signal);
    const response = await config.fetchImpl(url.href, {
      method: "GET",
      redirect: "error",
      signal,
      headers: {
        ...(config.apiKey ? { "Authorization": "Bearer " + config.apiKey } : {}),
        "Accept": "audio/mpeg"
      }
    });
    if (signal && signal.aborted) {
      await cancelResponseBody(response);
      throwIfAborted(signal);
    }
    if (!response || !response.ok) {
      await cancelResponseBody(response);
      throw aceError("ace_step_audio_download_failed", response && response.status);
    }
    const finalUrl = response.url ? new URL(response.url) : url;
    if (finalUrl.origin !== config.origin || finalUrl.pathname !== "/v1/audio") {
      try { if (response.body) await response.body.cancel(); } catch {}
      throw aceError("ace_step_audio_redirect_rejected");
    }

    const rawMime = trimString(response.headers && response.headers.get("content-type"), 160).toLowerCase().split(";")[0];
    const extension = AUDIO_MIME_EXTENSIONS[rawMime];
    if (!extension) {
      try { if (response.body) await response.body.cancel(); } catch {}
      throw aceError("ace_step_audio_mime_invalid");
    }
    const bytes = await boundedRead(response, config.maxAudioBytes);
    if (!isAudioBytes(bytes, extension)) throw aceError("ace_step_audio_container_invalid");

    return {
      bytes,
      mimeType: rawMime === "audio/mp3" ? "audio/mpeg" : rawMime,
      fileName: "haldo-ace-step-output." + extension,
      byteSize: bytes.byteLength
    };
  }

  return Object.freeze({ submit, query, download });
}

export const ACE_STEP_PROVIDER_CONTRACT = Object.freeze({
  submitPath: "/release_task",
  pollPath: "/query_result",
  downloadPath: "/v1/audio",
  successStatus: 1,
  pendingStatus: 0,
  failedStatus: 2,
  maxAudioBytes: DEFAULT_MAX_AUDIO_BYTES,
  maxJsonResponseBytes: DEFAULT_MAX_JSON_RESPONSE_BYTES,
  maxDurationSeconds: 600
});
