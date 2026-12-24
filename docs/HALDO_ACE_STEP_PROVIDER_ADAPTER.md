# HalDo ACE-Step 1.5 – asynchronous AI song provider adapter

**Code:** worker/providers/ace-step.js  
**Contract test:** scripts/test-ace-step-provider.mjs  
**Status:** Implemented adapter contract and tests; no production endpoint, provider secret, model server or D1 job consumer is configured.

## What this adapter does

The adapter is a server-side provider module for the existing shared Music/Video media-job architecture. It does not create its own user store, job queue, media library, or project format.

It exposes three separate operations:

1. submit(request) calls POST /release_task and returns only the opaque provider task reference plus a suggested poll interval.
2. query(taskRef) calls POST /query_result and maps provider status 0 to running, 2 to failed, and 1 to a validated same-origin audio result reference.
3. download(fileUrl) calls GET /v1/audio and returns bounded, MIME-checked, magic-byte-checked audio bytes.

The split is intentional: a future D1/Queue consumer persists the provider task reference and resumes polling in later queue invocations. There is no request held open for several minutes. A task ID or queued/running result is never a completed song.

## HalDo Song Composer mapping

- Song idea / production description → provider prompt.
- Existing lyrics → provider lyrics.
- Language and dialect → provider vocal_language mapping. Kurdish dialects (Kurmanji, Sorani, Badini, Gorani/Hawrami) are currently all mapped to the broad provider language label ku; dialect quality is not certified by that mapping alone.
- Requested genre, regional form, mood, style, instruments, vocal arrangement, tone and delivery → additional descriptive prompt context. These are creative requests, not guaranteed provider capabilities.
- Tempo → bpm, restricted to the documented 30–300 range.
- Key → key_scale.
- Time signature → time_signature (supported numerator values 2, 3, 4 and 6).
- Duration → audio_duration, limited to 30–600 seconds by the HalDo UI/adapter.
- Output → MP3.
- Instrumental requests set empty lyrics and explicit no-vocals guidance.
- If the user has only supplied a song idea and no lyrics, sample_mode is enabled so the model's sample workflow can draft its own song data and return an actual audio task. This is not a separate Lyrics Writer endpoint. A text-only Lyrics Writer is still not implemented.

Protected cultural forms require exact per-form approval before the adapter will build a provider request.

## Credentials and network boundary

Only server-side environment values are read:

- ACE_STEP_API_URL: HTTPS origin only; embedded path, query, credentials and fragment are rejected.
- ACE_STEP_API_KEY: server-side bearer key. It is never returned in adapter results or placed in browser code.
- ACE_STEP_MODEL: optional server-side model selector.
- ACE_STEP_MAX_AUDIO_BYTES: optional size control; output may not exceed 20 MiB in HalDo's current audio-asset import path.

The audio result URL must remain on the configured provider origin and exactly the /v1/audio path. Redirects are rejected. MIME type, file signature, response size and audio duration metadata are checked before the consumer is permitted to import the bytes.

## Cancellation and failure

Every operation accepts an AbortSignal. An aborted fetch is not treated as a completed job. Provider HTTP errors, malformed task IDs, invalid JSON, missing result files, unknown status, external URLs, unexpected MIME, invalid audio bytes, oversized output and invalid duration all remain explicit errors.

The current adapter does not implement a provider cancellation route, queue retries, D1 persistence, private R2 storage, quota accounting, model provisioning or a production auth/session flow. Those remain the responsibility of the reviewed shared media-job consumer and service deployment.

## Security / release boundary

**Code contract only. This is not a connected provider.**

The Worker has no ACE-Step model endpoint or secret configured in production. No database or Queue is provisioned. The Music Studio buttons remain disabled until a separately reviewed, authenticated media-job API is wired to this provider and the result bytes have passed the existing HalDo IndexedDB/audio-decoder/Arrangement import path.

No API key is stored in this repository. No prompt or lyric is submitted to a provider by CI. The tests use deterministic fetch mocks and synthetic audio bytes only. No live model call or deployment occurs.

Official upstream references:
- https://github.com/ACE-Music/ACE-Step-1.5
- https://github.com/ACE-Music/ACE-Step-1.5/blob/main/docs/en/API.md
- https://github.com/ACE-Music/ACE-Step-1.5/blob/main/acestep/api_server.py

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**
