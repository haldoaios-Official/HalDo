# HalDo Control – Current Capability Audit

**Audited branch:** `work/jarvis-secure-approval-phase2-20261203`  
**Audited commit:** `705c9cf3e7ea9f7195e60119ff2f00401cf40dc7`  
**Scope:** Active `index.html` shell, its top-level script references, and the named avatar/voice modules.  
**Status:** Source inspection only; no gaze/face/head/hand sensor implementation has been accepted.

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
| Shared control layer used by every A–Z app | No active common `HalDo.Control` event API found in the inspected shell | Not accepted |
| Browser TTS / speech recognition | Browser APIs used in parts of the shell | Partial only |
| Camera/microphone capture | Several app-specific capture flows | Partial only |

## Required next implementation sequence

1. Build one shared `HalDo.Control` service with a versioned event schema, capability registration and app-specific control profiles.
2. Keep keyboard/mouse/touch operational, then add one sensor modality at a time (voice, gaze, blink, head, hand) behind explicit permissions and calibration.
3. Process camera frames and landmarks locally by default. Do not persist or upload raw frames, facial landmarks, biometric templates or voice samples by default.
4. Debounce and confidence-gate gestures; require deliberate second confirmation for sending, deleting, exporting, purchasing and security-sensitive actions.
5. Connect every app in the A–Z registry to the shared minimum focus, navigation, select, cancel and text-input interface. Add context-specific zoom/rotate/drag functions where appropriate.
6. Test supported desktop/mobile browsers and real hardware, including permission denial, missing devices, poor lighting, occlusion, false positives, calibration, interruption and fallback.

## Related specification

The full user-approved product scope and acceptance requirements are in `docs/HALDO-OS-INPUT-AND-APP-INTEGRATION-SPEC.md`.

**No feature in this audit is promoted to “complete” based on a UI animation, API-presence check or source-file existence alone.**
