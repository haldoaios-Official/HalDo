# HalDo Living Studios — Engineering Plan

## Architecture boundaries

Keep these subsystems independently testable:

- Music project model and DAW engine.
- Video project model and editor/render engine.
- Shared media library and asset metadata.
- AI provider adapters and asynchronous job queue.
- Living Identity renderer and animation state controller.
- App registry, navigation, permissions, and persistence integration.

Do not couple a character animation directly to an unverified assumption. Drive it from explicit application events and job state.

## Suggested contracts

### Creative job
A job should expose: `id`, `kind`, `status`, `progress`, `createdAt`, `updatedAt`, `provider`, `inputAssetIds`, `outputAssetIds`, `errorCode`, `errorMessage`, and cancellation support.

Allowed statuses: `queued`, `preparing`, `running`, `finalizing`, `succeeded`, `failed`, `cancelled`.

### Character action
A character action should be derived from a known job or user interaction: `idle`, `listening`, `speaking`, `performing`, `mixing`, `directing`, `operatingCamera`, `editing`, `rendering`, `success`, `error`.

Every action must have a text equivalent for accessibility and must return to idle when the underlying task ends.

### Media asset provenance
Store asset ID, media type, source/provider, creation time, model/version when applicable, license, attribution, consent reference, and permitted-use scope.

## Browser/platform considerations

- Use Web Audio API and AudioWorklet for browser audio processing where supported; test latency and audio-context lifecycle.
- Use Web MIDI only where browser/device support is present; always provide manual alternatives.
- Use WebCodecs only after feature detection; separately handle demuxing/muxing and container creation.
- Provide server rendering or a documented fallback for formats/codecs unavailable in the browser.
- Use Web Workers for CPU-heavy non-real-time tasks; avoid blocking the UI thread.
- Treat WebGL/WebGPU as optional acceleration, not a universal requirement.
- Test Safari/iOS limitations and mobile memory constraints explicitly.
- Never expose provider API keys in client-side JavaScript.

## Security and reliability

- Validate all imported files and project JSON.
- Enforce size/type limits and safe decoding.
- Use schema versions and migrations for saved projects.
- Make autosave resilient and avoid overwriting the last known-good project.
- Add cancellation, timeout, retry, and duplicate-job protection.
- Restrict extension/plugin permissions.
- Keep voice/likeness consent records auditable and revocable.

## Acceptance test matrix

### Music
- Create, save, close, reopen and recover a multi-track project.
- Record microphone input where permission/device exists; test denied permission path.
- Edit MIDI notes and verify exported MIDI round trip.
- Export audio and validate duration, sample rate, channels, clipping and file readability.
- Verify mixer routing, automation, mute/solo and undo/redo.
- Verify no audio glitches under target track/effect load.
- Test language capability claims against native-speaker reviewed samples.

### Video
- Import supported formats and reject invalid/corrupt files safely.
- Trim, split, reorder, overlay, synchronize audio and save/reopen.
- Render output and verify dimensions, frame rate, duration, audio sync and playback.
- Test cancellation, render failure, retry and recovery.
- Test codec fallback and iOS/Safari behavior.

### Living Identity and Live Stage
- Verify avatar loads with and without GPU acceleration.
- Verify animation follows actual job state and stops on completion/cancellation/failure.
- Verify lip sync against known audio/video test samples.
- Verify reduce-motion and hide-stage controls.
- Verify mobile LOD and memory budgets.
- Verify logo source asset hash remains unchanged.

## Required evidence

Every VERIFIED claim should link to a test report, browser/device, build/commit SHA, and date. Static code inspection alone is not a live browser test.
