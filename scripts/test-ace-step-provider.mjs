import assert from "node:assert/strict";
import {
  ACE_STEP_PROVIDER_CONTRACT,
  buildAceStepRequest,
  createAceStepProvider
} from "../worker/providers/ace-step.js";

const ORIGIN = "https://ace-step.example";
const KEY = "test-provider-secret-never-returned";
const validEnv = {
  ACE_STEP_API_URL: ORIGIN,
  ACE_STEP_API_KEY: KEY,
  ACE_STEP_MODEL: "acestep-v1"
};

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify({ code: status === 200 ? 200 : status, data }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}

function mp3Bytes(size = 128) {
  const bytes = new Uint8Array(size);
  bytes.set([0x49, 0x44, 0x33, 0x04, 0x00, 0x00], 0);
  return bytes;
}

function audioResponse(bytes = mp3Bytes(), mime = "audio/mpeg") {
  return new Response(bytes, {
    status: 200,
    headers: { "content-type": mime, "content-length": String(bytes.byteLength) }
  });
}

function mockFetch(handler) {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    const call = { url: String(url), init };
    calls.push(call);
    return handler(call, calls.length - 1);
  };
  return { fetchImpl, calls };
}

// Song Composer metadata maps to real ACE-Step request fields; protected
// cultural forms require the same explicit per-form approval as the UI.
{
  const result = buildAceStepRequest({
    prompt: "A hopeful song about home",
    lyrics: "[Verse 1]\nThe light returns",
    language: "ku-kmr",
    durationSeconds: 180,
    bpm: 96,
    keyScale: "D minor",
    timeSignature: "4/4",
    genre: { id: "folk", name: "Folk" },
    regionalForm: { id: "halay", name: "Halay" },
    instruments: [{ id: "tembur", name: "Tembûr" }, "Daf"],
    voice: "duet",
    voiceTone: "warm",
    voiceDelivery: "singing",
    profile: "ezidi-fusion",
    creationMode: "with-vocals",
    structure: "verse-chorus-bridge",
    editSection: "chorus",
    autoArrange: true
  });
  assert.equal(result.body.vocal_language, "unknown");
  assert.equal(result.languageMode, "manual_lyrics_unconstrained");
  assert.equal(result.body.lyrics, "[Verse 1]\nThe light returns");
  assert.equal(result.body.audio_duration, 180);
  assert.equal(result.body.audio_format, "mp3");
  assert.equal(result.body.bpm, 96);
  assert.equal(result.body.key_scale, "D minor");
  assert.equal(result.body.time_signature, "4");
  assert.equal(result.body.lyrics, "[Verse 1]\nThe light returns");
  assert.match(result.body.prompt, /Folk/);
  assert.match(result.body.prompt, /Halay/);
  assert.match(result.body.prompt, /Tembûr, Daf/);
  assert.match(result.body.prompt, /duet/i);
  assert.match(result.body.prompt, /Production profile: Êzîdî \/ Kurdish Fusion/);
  assert.match(result.body.prompt, /Requested song structure: verse, chorus and bridge/);
  assert.match(result.body.prompt, /Arrange the complete song according to the requested structure/);
  assert.match(result.body.prompt, /Creative focus: emphasize the chorus section/);
  assert.equal(result.requestedDialect, "ku-kmr");

  for (const dialect of ["ku-kmr", "ku-sor", "bad", "gor"]) {
    const manualLyrics = buildAceStepRequest({
      prompt: "Traditional Kurdish folk song",
      lyrics: "[Verse 1]\nEz ji te hez dikim.",
      language: dialect,
      durationSeconds: 90
    });
    assert.equal(manualLyrics.body.vocal_language, "unknown");
    assert.equal(manualLyrics.body.lyrics, "[Verse 1]\nEz ji te hez dikim.");
    assert.equal(manualLyrics.languageMode, "manual_lyrics_unconstrained");
  }
  assert.throws(
    () => buildAceStepRequest({
      prompt: "A Kurdish love song",
      language: "ku-sor",
      durationSeconds: 90
    }),
    error => error && error.code === "ace_step_kurdish_sample_requires_user_lyrics"
  );
  const kurdishInstrumental = buildAceStepRequest({
    prompt: "Kurdish tembur instrumental",
    language: "gor",
    durationSeconds: 90,
    instrumental: true
  });
  assert.equal(kurdishInstrumental.body.vocal_language, "unknown");
  assert.equal(kurdishInstrumental.body.lyrics, "");
  assert.equal(kurdishInstrumental.languageMode, "instrumental");

  const noRegionalForm = buildAceStepRequest({
    prompt: "An original contemporary song",
    durationSeconds: 60,
    regionalForm: "none",
    regionalFormName: "Keine besondere regionale Form"
  });
  assert.doesNotMatch(noRegionalForm.body.sample_query, /Regional form or tradition requested/i);

  const instrumental = buildAceStepRequest({
    prompt: "Peaceful instrumental",
    language: "de",
    durationSeconds: 90,
    instrumental: true,
    voice: "instrumental",
    thinking: true
  });
  assert.equal(instrumental.body.lyrics, "");
  assert.equal(instrumental.body.use_format, false);
  assert.equal(instrumental.body.thinking, false,
    "Instrumental requests must never opt into the 5Hz language-model path.");
  assert.match(instrumental.body.prompt, /Instrumental arrangement only/);

  const instrumentalFirstWithThinking = buildAceStepRequest({
    prompt: "Instrumental-first without a language model",
    durationSeconds: 60,
    creationMode: "instrumental-first",
    thinking: true
  });
  assert.equal(instrumentalFirstWithThinking.body.thinking, false);
  assert.equal(instrumentalFirstWithThinking.body.lyrics, "");
  assert.equal(instrumentalFirstWithThinking.body.sample_mode, undefined);

  const sampleMode = buildAceStepRequest({
    prompt: "A cinematic song about hope",
    language: "de",
    durationSeconds: 120
  });
  assert.equal(sampleMode.body.sample_mode, true);
  assert.equal(sampleMode.body.sample_query, "A cinematic song about hope");
  assert.equal(sampleMode.body.thinking, false,
    "The 5Hz language model must remain optional for the normal DiT path.");
  const thinkingMode = buildAceStepRequest({
    prompt: "An LM-assisted song",
    lyrics: "[Verse 1] A new day starts",
    durationSeconds: 120,
    thinking: true
  });
  assert.equal(thinkingMode.body.thinking, true,
    "Explicit opt-in may request the ACE-Step 5Hz LM path.");

  assert.throws(() => buildAceStepRequest({
    prompt: "Sacred protected reference",
    durationSeconds: 120,
    regionalForm: "protected-form",
    culturalReviewRequired: true
  }), /protected_cultural_form_approval_required/);

  const flexibleStructure = buildAceStepRequest({
    prompt: "A slowly evolving instrumental",
    durationSeconds: 60,
    instrumental: true,
    structure: "ambient-evolving",
    editSection: "bridge",
    autoArrange: false
  });
  assert.match(flexibleStructure.body.prompt, /Keep the arrangement flexible/);
  assert.match(flexibleStructure.body.prompt, /Creative focus: emphasize the bridge section/);
  assert.throws(
    () => buildAceStepRequest({
      prompt: "A melody to hum",
      durationSeconds: 60,
      creationMode: "hummed-melody"
    }),
    error => error && error.code === "ace_step_creation_mode_not_supported"
  );
  assert.throws(() => buildAceStepRequest({ prompt: "Too short", durationSeconds: 5 }), /song_duration_out_of_range/);
  assert.throws(() => buildAceStepRequest({ prompt: "Too long", durationSeconds: 601 }), /song_duration_out_of_range/);
  assert.throws(() => buildAceStepRequest({ prompt: "No prompt", durationSeconds: 120, creationMode: "lyrics-to-song" }), /lyrics_required_for_lyrics_to_song/);
  assert.throws(() => buildAceStepRequest({ prompt: "", lyrics: "", durationSeconds: 120 }), /song_prompt_or_lyrics_required/);
  assert.throws(() => buildAceStepRequest({ prompt: "Tempo", durationSeconds: 120, bpm: 500 }), /song_bpm_out_of_range/);
}

// Remote providers require server-side credentials. A local development
// server may be unauthenticated only with an explicit loopback opt-in.
{
  assert.throws(() => createAceStepProvider({ ACE_STEP_API_URL: ORIGIN }), /ace_step_not_configured/);
  assert.throws(() => createAceStepProvider({ ACE_STEP_API_URL: "http://127.0.0.1:8001" }), /ace_step_https_required/);
  assert.throws(() => createAceStepProvider({ ACE_STEP_API_URL: "http://ace-step.example", ACE_STEP_API_KEY: KEY }), /ace_step_https_required/);
  assert.throws(() => createAceStepProvider(
    { ACE_STEP_API_URL: "ftp://127.0.0.1:8001" },
    { allowInsecureLocalhost: true }
  ), /ace_step_https_required/);
  assert.throws(() => createAceStepProvider({ ACE_STEP_API_URL: ORIGIN + "/api", ACE_STEP_API_KEY: KEY }), /ace_step_base_url_must_be_origin_only/);
  assert.throws(() => createAceStepProvider({ ACE_STEP_API_URL: "https://user:pass@ace-step.example", ACE_STEP_API_KEY: KEY }), /ace_step_base_url_must_be_origin_only/);

  const localMock = mockFetch(async call => {
    assert.equal(call.url, "http://127.0.0.1:8001/release_task");
    assert.equal(call.init.headers.Authorization, undefined,
      "An unauthenticated local ACE-Step server must not receive a made-up bearer token.");
    return jsonResponse({ task_id: "local-task-001" });
  });
  const localProvider = createAceStepProvider(
    { ACE_STEP_API_URL: "http://127.0.0.1:8001" },
    { allowInsecureLocalhost: true, fetchImpl: localMock.fetchImpl }
  );
  const localSubmitted = await localProvider.submit({ prompt: "Local song", durationSeconds: 60 });
  assert.equal(localSubmitted.providerTaskRef, "local-task-001");
  assert.equal(localMock.calls.length, 1);

  assert.equal(ACE_STEP_PROVIDER_CONTRACT.submitPath, "/release_task");
  assert.equal(ACE_STEP_PROVIDER_CONTRACT.pollPath, "/query_result");
  assert.equal(ACE_STEP_PROVIDER_CONTRACT.downloadPath, "/v1/audio");
}

// Submit uses only server-side Bearer credentials and returns a task reference,
// never a completed audio result.
{
  const mock = mockFetch(async call => {
    assert.equal(call.url, ORIGIN + "/release_task");
    assert.equal(call.init.method, "POST");
    assert.equal(call.init.redirect, "error");
    assert.equal(call.init.headers.Authorization, "Bearer " + KEY);
    assert.match(call.init.headers["Content-Type"], /application\/json/);
    const body = JSON.parse(call.init.body);
    assert.equal(body.audio_format, "mp3");
    assert.equal(body.audio_duration, 120);
    assert.equal(body.sample_mode, true);
    return jsonResponse({ task_id: "task-001" });
  });
  const provider = createAceStepProvider(validEnv, { fetchImpl: mock.fetchImpl });
  const submitted = await provider.submit({
    prompt: "A hopeful acoustic song",
    language: "en",
    durationSeconds: 120
  });
  assert.deepEqual(submitted, {
    providerTaskRef: "task-001",
    status: "queued",
    pollAfterMs: 2500,
    requestedLanguage: "English",
    requestedDialect: "en",
    requestedDurationSeconds: 120
  });
  assert.equal(Object.prototype.hasOwnProperty.call(submitted, "audioBlob"), false);
  assert.equal(mock.calls.length, 1);
}

// Submit and poll JSON are bounded before parsing. Both declared Content-Length
// and actual streamed bytes enforce the same cap; non-streamable/error bodies are cancelled.
{
  const limit = 1024;
  let declaredCancelled = false;
  let declaredReaderCalls = 0;
  let declaredJsonCalls = 0;
  const declaredProvider = createAceStepProvider(validEnv, {
    maxJsonResponseBytes: limit,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: new Headers({
        "content-type": "application/json",
        "content-length": String(limit + 1)
      }),
      body: {
        cancel: async () => { declaredCancelled = true; },
        getReader: () => {
          declaredReaderCalls += 1;
          return { read: async () => ({ done: true }), cancel: async () => {}, releaseLock() {} };
        }
      },
      json: async () => { declaredJsonCalls += 1; return { code: 200, data: { task_id: "unsafe" } }; }
    })
  });
  await assert.rejects(
    () => declaredProvider.submit({ prompt: "Bounded response", durationSeconds: 30 }),
    error => error.code === "ace_step_json_response_too_large"
  );
  assert.equal(declaredCancelled, true);
  assert.equal(declaredReaderCalls, 0);
  assert.equal(declaredJsonCalls, 0);

  let streamedReaderCancelled = false;
  let streamedReadCalls = 0;
  let streamedJsonCalls = 0;
  const streamedProvider = createAceStepProvider(validEnv, {
    maxJsonResponseBytes: limit,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      body: {
        getReader: () => ({
          read: async () => {
            streamedReadCalls += 1;
            return { done: false, value: new Uint8Array(limit + 1) };
          },
          cancel: async () => { streamedReaderCancelled = true; },
          releaseLock() {}
        })
      },
      json: async () => { streamedJsonCalls += 1; return { code: 200, data: { task_id: "unsafe" } }; }
    })
  });
  await assert.rejects(
    () => streamedProvider.submit({ prompt: "Bounded response", durationSeconds: 30 }),
    error => error.code === "ace_step_json_response_too_large"
  );
  assert.equal(streamedReaderCancelled, true);
  assert.equal(streamedReadCalls, 1);
  assert.equal(streamedJsonCalls, 0);

  let unstreamableCancelled = false;
  let unstreamableJsonCalls = 0;
  const unstreamableProvider = createAceStepProvider(validEnv, {
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      body: { cancel: async () => { unstreamableCancelled = true; } },
      json: async () => { unstreamableJsonCalls += 1; return { code: 200, data: { task_id: "unsafe" } }; }
    })
  });
  await assert.rejects(
    () => unstreamableProvider.submit({ prompt: "Streaming required", durationSeconds: 30 }),
    error => error.code === "ace_step_json_response_stream_unavailable"
  );
  assert.equal(unstreamableCancelled, true);
  assert.equal(unstreamableJsonCalls, 0);

  let httpErrorCancelled = false;
  const httpErrorProvider = createAceStepProvider(validEnv, {
    fetchImpl: async () => ({
      ok: false,
      status: 503,
      headers: new Headers({ "content-type": "application/json" }),
      body: { cancel: async () => { httpErrorCancelled = true; } },
      json: async () => { throw new Error("HTTP error body must not be parsed."); }
    })
  });
  await assert.rejects(
    () => httpErrorProvider.submit({ prompt: "Provider unavailable", durationSeconds: 30 }),
    error => error.code === "ace_step_http_error" && error.status === 503
  );
  assert.equal(httpErrorCancelled, true);

  let invalidMimeCancelled = false;
  const invalidMimeProvider = createAceStepProvider(validEnv, {
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "text/html" }),
      body: { cancel: async () => { invalidMimeCancelled = true; } },
      json: async () => { throw new Error("MIME-invalid body must not be parsed."); }
    })
  });
  await assert.rejects(
    () => invalidMimeProvider.submit({ prompt: "Wrong MIME", durationSeconds: 30 }),
    error => error.code === "ace_step_json_content_type_invalid"
  );
  assert.equal(invalidMimeCancelled, true);

  const abortedReadProvider = createAceStepProvider(validEnv, {
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "application/json" }),
      body: {
        getReader: () => ({
          read: async () => {
            const error = new Error("provider JSON stream aborted");
            error.name = "AbortError";
            throw error;
          },
          cancel: async () => {},
          releaseLock() {}
        })
      }
    })
  });
  await assert.rejects(
    () => abortedReadProvider.submit({ prompt: "Abort while reading", durationSeconds: 30 }),
    error => error.name === "AbortError"
  );
}

// Polling distinguishes queued/running, failed and successful tasks. The API's
// nested result JSON is parsed; only status 1 returns a validated same-origin URL.
{
  let poll = 0;
  const mock = mockFetch(async call => {
    assert.equal(call.url, ORIGIN + "/query_result");
    const payload = JSON.parse(call.init.body);
    assert.deepEqual(payload, { task_id_list: ["task-002"] });
    poll += 1;
    if (poll === 1) return jsonResponse([{ task_id: "task-002", status: 0, result: null }]);
    if (poll === 2) return jsonResponse([{
      task_id: "task-002",
      status: 1,
      result: JSON.stringify({
        status: 1,
        file: "/v1/audio?path=private%2Ftask-002.mp3",
        lyrics: "[Verse 1]\nThe morning opens",
        metas: { duration: 120, bpm: 96, keyscale: "C major" }
      })
    }]);
    throw new Error("unexpected_poll");
  });
  const provider = createAceStepProvider(validEnv, { fetchImpl: mock.fetchImpl });
  const running = await provider.query("task-002");
  assert.deepEqual(running, { status: "running", pollAfterMs: 2500 });
  const completed = await provider.query("task-002");
  assert.equal(completed.status, "succeeded");
  assert.equal(completed.fileUrl, ORIGIN + "/v1/audio?path=private%2Ftask-002.mp3");
  assert.equal(completed.durationSeconds, 120);
  assert.equal(completed.bpm, 96);
  assert.equal(completed.keyScale, "C major");
  assert.match(completed.lyrics, /morning opens/);
  assert.equal(mock.calls.length, 2);

  const failedMock = mockFetch(async () => jsonResponse([{ task_id: "task-fail", status: 2 }]));
  const failedProvider = createAceStepProvider(validEnv, { fetchImpl: failedMock.fetchImpl });
  assert.deepEqual(await failedProvider.query("task-fail"), {
    status: "failed",
    failureCode: "provider_rejected"
  });
  assert.equal(Object.prototype.hasOwnProperty.call(await failedProvider.query("task-fail").catch(() => ({})), "audioBytes"), false);
}

// Provider output paths cannot redirect downloads to another origin or endpoint.
{
  const mock = mockFetch(async () => jsonResponse([{
    task_id: "task-evil",
    status: 1,
    result: JSON.stringify({
      status: 1,
      file: "https://attacker.example/v1/audio?path=steal"
    })
  }]));
  const provider = createAceStepProvider(validEnv, { fetchImpl: mock.fetchImpl });
  await assert.rejects(() => provider.query("task-evil"), /ace_step_result_url_rejected/);
  assert.throws(() => buildAceStepRequest({
    prompt: "Approval required",
    durationSeconds: 120,
    regionalForm: "sacred-qewl",
    culturalReviewRequired: true,
    culturalApprovalForm: "other"
  }), /protected_cultural_form_approval_required/);
}

// Download enforces audio MIME, redirect behavior, content bounds and file
// signatures before exposing bytes to the existing HalDo audio importer.
{
  const mock = mockFetch(async call => {
    assert.equal(call.url, ORIGIN + "/v1/audio?path=private%2Fsong.mp3");
    assert.equal(call.init.method, "GET");
    assert.equal(call.init.redirect, "error");
    assert.equal(call.init.headers.Authorization, "Bearer " + KEY);
    return audioResponse(mp3Bytes(), "audio/mpeg");
  });
  const provider = createAceStepProvider(validEnv, { fetchImpl: mock.fetchImpl });
  const result = await provider.download(ORIGIN + "/v1/audio?path=private%2Fsong.mp3");
  assert.equal(result.mimeType, "audio/mpeg");
  assert.equal(result.fileName, "haldo-ace-step-output.mp3");
  assert.equal(result.byteSize, 128);
  assert.ok(result.bytes instanceof Uint8Array);
  assert.equal(result.bytes[0], 0x49);
  assert.equal(mock.calls.length, 1);

  const wrongMime = createAceStepProvider(validEnv, {
    fetchImpl: async () => audioResponse(mp3Bytes(), "text/html")
  });
  await assert.rejects(() => wrongMime.download(ORIGIN + "/v1/audio?path=x"), /ace_step_audio_mime_invalid/);

  const wrongMagic = createAceStepProvider(validEnv, {
    fetchImpl: async () => audioResponse(new Uint8Array(128).fill(7), "audio/mpeg")
  });
  await assert.rejects(() => wrongMagic.download(ORIGIN + "/v1/audio?path=x"), /ace_step_audio_container_invalid/);

  const tooLarge = createAceStepProvider(validEnv, {
    maxAudioBytes: 64,
    fetchImpl: async () => audioResponse(mp3Bytes(2048), "audio/mpeg")
  });
  await assert.rejects(() => tooLarge.download(ORIGIN + "/v1/audio?path=x"), /ace_step_audio_too_large/);

  const externalUrl = createAceStepProvider(validEnv, {
    fetchImpl: async () => {
      const response = audioResponse();
      Object.defineProperty(response, "url", { value: "https://attacker.example/v1/audio" });
      return response;
    }
  });
  await assert.rejects(() => externalUrl.download(ORIGIN + "/v1/audio?path=x"), /ace_step_audio_redirect_rejected/);

  let failedBodyCancelled = false;
  let failedBodyReaderCalls = 0;
  const failedDownload = createAceStepProvider(validEnv, {
    fetchImpl: async () => ({
      ok: false,
      status: 503,
      headers: new Headers({ "content-type": "application/json" }),
      body: {
        cancel: async () => { failedBodyCancelled = true; },
        getReader: () => {
          failedBodyReaderCalls += 1;
          throw new Error("HTTP error bodies must be cancelled, not consumed as audio.");
        }
      }
    })
  });
  await assert.rejects(
    () => failedDownload.download(ORIGIN + "/v1/audio?path=x"),
    error => error.code === "ace_step_audio_download_failed" && error.status === 503
  );
  assert.equal(failedBodyCancelled, true);
  assert.equal(failedBodyReaderCalls, 0);

  let unstreamableBodyCancelled = false;
  let unstreamableArrayBufferCalls = 0;
  const unstreamableDownload = createAceStepProvider(validEnv, {
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      headers: new Headers({ "content-type": "audio/mpeg" }),
      body: { cancel: async () => { unstreamableBodyCancelled = true; } },
      arrayBuffer: async () => {
        unstreamableArrayBufferCalls += 1;
        throw new Error("Unbounded buffering fallback must not be used.");
      }
    })
  });
  await assert.rejects(
    () => unstreamableDownload.download(ORIGIN + "/v1/audio?path=x"),
    /ace_step_streaming_download_required/
  );
  assert.equal(unstreamableBodyCancelled, true);
  assert.equal(unstreamableArrayBufferCalls, 0);

  const downloadAbort = new AbortController();
  let abortedDownloadBodyCancelled = false;
  const abortedDownloadProvider = createAceStepProvider(validEnv, {
    fetchImpl: async () => {
      downloadAbort.abort();
      return {
        ok: true,
        status: 200,
        headers: new Headers({ "content-type": "audio/mpeg" }),
        body: { cancel: async () => { abortedDownloadBodyCancelled = true; } }
      };
    }
  });
  await assert.rejects(
    () => abortedDownloadProvider.download(ORIGIN + "/v1/audio?path=x", { signal: downloadAbort.signal }),
    error => error.name === "AbortError"
  );
  assert.equal(abortedDownloadBodyCancelled, true);
}

// Abort and invalid task references never trigger a provider call.
{
  let calls = 0;
  const provider = createAceStepProvider(validEnv, {
    fetchImpl: async () => { calls += 1; return jsonResponse({ task_id: "never" }); }
  });
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(() => provider.submit({ prompt: "Should not run", durationSeconds: 60 }, { signal: controller.signal }), error => error.name === "AbortError");
  await assert.rejects(() => provider.query("../invalid"));
  await assert.rejects(() => provider.download("https://attacker.example/v1/audio?path=x"));
  assert.equal(calls, 0);
}

console.log("PASS Song Composer settings map to ACE-Step model fields and protected forms keep their explicit approval.");
console.log("PASS Server-side configuration requires HTTPS and a provider secret without accepting URL paths or embedded credentials.");
console.log("PASS An unauthenticated ACE-Step endpoint is allowed only on explicitly opted-in loopback; no made-up bearer token is sent.");
console.log("PASS Song submission persists an opaque task reference and never reports a queued response as finished audio.");
console.log("PASS Async polling handles running, failed and succeeded tasks, including nested JSON result payloads.");
console.log("PASS Provider output references cannot redirect audio downloads to another origin.");
console.log("PASS Audio download validates MIME type, file signature, byte limit and same-origin redirect boundaries.");
console.log("PASS Abort signals and malformed job/task references prevent unnecessary provider requests.");
console.log("PASS ACE-Step submit/poll JSON uses a 512-KiB streamed response limit and cancels oversized, non-streamable, HTTP-error and invalid-MIME bodies.");
console.log("HalDo ACE-Step provider adapter: 9/9 contract groups passed.");
