# HalDo Control – Current Capability Audit

**Audited branch:** `work/jarvis-secure-approval-phase2-20261203`  
**Implementation baseline:** `js/haldo-control.js` v1.0.0, loaded by the active `index.html` shell.  
**Scope:** Active shell, shared Control event contract, Voice Hub bridge and sensor-adapter lifecycle.  
**Status:** Shared event-contract foundation implemented; app-specific subscriptions and all real gaze/face/head/hand detector adapters remain unimplemented and unaccepted.

## Findings

### Existing partial speech functions

- The inline HalDo AI window uses browser `speechSynthesis` for spoken replies (`index.html`, approximately lines 1118–1128). The inline assistant sets the language to `de-DE`.
- Its microphone button starts browser `SpeechRecognition` / `webkitSpeechRecognition` (`index.html`, approximately lines 1173–1186). This path sets `rec.lang = 'de-DE'`, uses a one-shot recognition request and passes the resulting transcript directly to the chat handler.
- The page includes further speech-related functions and a Universal Voice Hub section. Browser API availability is detected at runtime; it does not prove that every browser or language provides equivalent recognition/voice quality.
- A separate `voice.js` module exists and wraps browser `speechSynthesis` voices, but the inspected active `index.html` does not reference `voice.js` in its script list or anywhere in its source.

**Interpretation:** Basic browser TTS and button-initiated speech recognition exist in parts of the shell. That is not yet a complete OS-wide voice/dictation system or proof of the requested multilingual AI singing/voice-generation capabilities.

### Existing camera and microphone capture

The shell invokes `getUserMedia` for specific functions such as a camera test, Camera Pro, voice memo recording and media/video features (examples around `index.html` lines 3708, 5185, 5263 and 9952). These calls request camera/microphone streams for capture or recording.

**Interpretation:** Camera/microphone capture is present. In the inspected active shell, these capture paths do not implement gaze estimation, facial landmark interpretation, head-pose controls or hand-gesture recognition.

### Avatar blinking is an animation, not user input

`avatar.js` starts a timer-driven `startBlinking()` animation (approximately lines 197–221). It adds and removes a CSS class on the HalDo avatar at random intervals. It does not read the user's eyes or detect the user's blinks.

The capability report in `index.html` reports browser TTS/recognition availability and explicitly reports `realistic3DModel: false` and `phonemeLipSync: false` for that avatar profile (approximately lines 10473–10484).

**Interpretation:** Animated avatar blinking must not be presented as gaze/blink control or as a live, phoneme-synchronised 3D human avatar.

## Implemented first shared-Control baseline

The active page now loads `js/haldo-control.js` after the Jarvis modules. The module:

- Registers a shared Control profile for the current live Registry apps and keeps each stable app ID separate.
- Exposes a versioned `H.Control` API with app registration, per-app subscriptions and a sensor-adapter lifecycle.
- Normalizes native pointer movement, interactive clicks, focus changes, Escape/cancel, Alt+Left navigation and scrolling into a shared event schema.
- Bridges Voice Hub transcripts to the active app as `voice.command` or `text.dictation` events.
- Adds a common Control Center entry to the Voice Hub panel.
- Defines explicit adapter contracts for gaze, blink, face, head and hands. A sensor adapter is not treated as available until real code registers it.
- Requires a separate visible, session-only consent for each active app and sensor mode; consent cannot be granted through the public app API.
- Requires a genuine browser user activation for camera access, requests video only (no microphone), shares one camera stream across enabled modes and releases the final stream when the last mode stops.
- Rejects low-confidence sensor events below 0.75. Sensor select/cancel events must be explicitly intentional; blink selection must be labelled as an intentional double blink.
- Stops active modes when the user switches to an app without its own session consent. Pauses sensor modes when the page becomes hidden and retains keyboard/mouse/touch as the manual fallback.

**Important boundary:** This is the common event bus and lifecycle, not the requested complete hands-free system. The live shell contains no production gaze, blink, face-expression, head-pose or hand-landmark detector modules, and the existing apps have not yet been individually wired to subscribe to the shared events. Therefore no real gaze cursor, intentional user-blink control, head tracking or hand gestures may be advertised as working. The Control Center correctly displays those five sensor modes as **not integrated** until adapters exist.

The module also does not execute app commands or authorize destructive actions. It only forwards normalized input events; each app must implement and test its own mapping and keep a separate deliberate confirmation for high-impact actions.

## Requested capabilities not found in the inspected active shell

The following tracking/detection identifiers were not found in the active `index.html`: MediaPipe, HandLandmarker, handpose, FaceLandmarker, FaceMesh, WebGazer, gazeTracker and detectForVideo. The top-level page script list also contains no dedicated gaze/hand-tracking engine.

This is a scoped source audit, not a proof that no experimental code exists anywhere in every archived file. Until a real end-to-end implementation and test evidence exist, the following remain **not implemented / not accepted**:

| Capability | Current evidence | Acceptance status |
|---|---|---|
| Gaze cursor/focus control | No active gaze tracker found | Not accepted |
| Intentional user blink control | Avatar timer animation only | Not accepted |
| Face-expression commands | Camera capture exists; no active face-control pipeline found | Not accepted |
| Head-pose / nod / shake control | No active head-pose tracker found | Not accepted |
| Hand gesture / pinch / two-hand zoom | No active hand-landmark tracker found | Not accepted |
| Shared Control contract | v1.0 event bus and per-app profiles are loaded; native input and Voice Hub events are normalized | Partial foundation only; app subscriptions remain open |
| Browser TTS / speech recognition | Browser APIs used in parts of the shell | Partial only |
| Camera/microphone capture | Several app-specific capture flows | Partial only |

## Required next implementation sequence

1. Extend the v1 `HalDo.Control` contract with app-specific event mappings and a visible per-app integration status; do not mark profiles as fully integrated just because they are registered.
2. Wire one real A–Z app at a time to subscribe to focus, navigation, selection, cancel and dictation/voice events. Preserve the app's native keyboard/mouse/touch behavior.
3. Add one real sensor adapter at a time (gaze, intentional blink, face, head, hands), with a local model, explicit permission, visible active state, calibration and cleanup.
4. Process camera frames and landmarks locally by default. Do not persist or upload raw frames, facial landmarks, biometric templates or voice samples by default.
5. Debounce and confidence-gate gestures; require deliberate second confirmation for sending, deleting, exporting, purchasing and security-sensitive actions.
6. Test supported desktop/mobile browsers and real hardware, including permission denial, missing devices, poor lighting, occlusion, false positives, calibration, interruption and fallback.

## Related specification

The full user-approved product scope and acceptance requirements are in `docs/HALDO-OS-INPUT-AND-APP-INTEGRATION-SPEC.md`.

**No sensor feature or individual app integration is promoted to “complete” based on a UI animation, API-presence check, registered profile or source-file existence alone.**
