# HalDo AI OS Pro Max Professional – Shared Control and App Integration Specification

**Status:** User-approved product requirements; the first shared Control event-contract baseline is implemented, while sensor detectors and app-specific integration remain open.  
**Applies to:** HalDo AI OS Pro Max Professional and every named A–Z app in the registry.  
**Core rule:** Funktion vor Optik. Qualität vor Quantität. Nachweis vor Freigabe.

## Current technical baseline (03.12.2026)

The active HalDo page now loads `js/haldo-control.js` v1.0.0. It registers live Registry app profiles, normalizes native pointer/focus/click/cancel/scroll input and connects the existing Voice Hub transcript events to the shared per-app contract. The Voice Hub now exposes a Control Center entry.

This baseline is **not** a completed gaze/gesture system:
- No production detector for gaze, intentional user blinks, face expressions, head pose or hand landmarks is installed.
- The current live app modules have not yet been individually wired to subscribe to the shared Control events.
- The Control Center reports the five sensor modes as not integrated until an actual adapter registers.
- Camera activation requires a user action; the adapter lifecycle requests camera video only, shares a stream among explicitly enabled modes and releases it after the last mode stops.
- All existing apps retain keyboard/mouse/touch fallbacks. Each app still needs its own mapping and end-to-end tests before its shared-control acceptance gate can pass.

The browser regression for this baseline is `scripts/test-hal-do-control-browser.mjs`, run in the App Inventory Audit workflow. A successful mock-adapter test verifies the adapter contract and privacy lifecycle; it does not prove that the missing detector models are available or accurate on a real device.

## Product direction

HalDo AI OS must be operable through ordinary touch/mouse/keyboard as well as optional gaze, blink, face, head, hand-gesture and voice input. The controls must be available to every app in the A–Z registry—not a one-off demo and not a disconnected feature implemented only in selected apps. Every app must register a control profile, support the shared minimum navigation/focus/selection/cancel/text-input contract, and map applicable gestures to its own context. Specialized actions may differ by app, but no app is exempt from the common control integration.

Every app remains a distinct application with its own data, navigation and acceptance evidence. Shared HalDo AI, KI, Jarvis and Cyborg services may cooperate through a permission-aware interface, but must not merge the apps into one opaque implementation.

## 1. Shared HalDo Control layer

### Input modes

- **Gaze / Blick:** point the cursor or focus target by gaze direction; dwell-to-select with user-adjustable delay; visual focus ring; calibration and pause.
- **Blink:** configurable intentional blink or double-blink as a confirm action. Ordinary blinking must not accidentally click, submit, delete or purchase.
- **Face:** optional facial movement/expressions as configurable controls (for example, deliberate smile or mouth movement), never as identity proof by default.
- **Head:** nod, shake, tilt and directional head movement for navigation, scrolling, selection and camera/model orientation.
- **Hands:** open palm, pinch, point, fist and two-hand gestures for pointer, select, drag, scroll, zoom in/out, rotate and move objects.
- **Voice:** speech commands and dictation, editable transcript, language selection, push-to-talk and clear recording state. Voice input must not silently submit sensitive messages or irreversible actions.
- **Standard input:** keyboard, mouse, touch, switch controls and accessible focus navigation remain available as fallbacks.

### One shared event contract

A shared `HalDo.Control`/input service should normalize raw device/model output into events such as:

- `pointer.move`, `focus.enter`, `focus.leave`
- `action.select`, `action.confirm`, `action.cancel`
- `navigation.scroll`, `navigation.back`
- `view.zoom.in`, `view.zoom.out`, `view.rotate`, `view.pan`
- `text.dictation`, `voice.command`

Apps subscribe only to supported events and declare their required capabilities. A versioned contract, permission checks, source confidence, debouncing, cooldowns and app-specific action maps prevent a gesture from meaning something dangerous in one app by accident.

### Consent and privacy requirements

- Camera and microphone permissions are requested only after a clear user action, with a persistent visible indicator while active.
- Processing is local/on-device by default where technically feasible. Raw camera frames, face landmarks, voice samples or biometric templates are not uploaded or persisted by default.
- Any optional cloud processing, storage, voice cloning or model training requires a separate, purpose-specific, revocable opt-in.
- Gaze, blink, face and head movement are interaction signals, not proof of identity and not a replacement for login/MFA.
- A global pause/disable control and per-app permissions are mandatory.
- No hidden recording, background camera access, continuous face recognition or biometric login is implied by these requirements.

### Accessibility and safety

- Users can adjust dwell time, sensitivity, handedness, gesture mapping, blink behavior, dead zones, smoothing and calibration.
- Provide visual and optional audio feedback for focus, selection, confirmation and cancellation.
- High-impact actions (send, share, delete, export, pay, account/security changes, emergency actions) require explicit confirmation through a separate deliberate input. A blink or noisy gesture alone is insufficient.
- Device unavailable, permission denied, poor lighting, hand occlusion, camera loss or low confidence must degrade gracefully to touch/mouse/keyboard.
- Never claim gaze/gesture control works on hardware until tested on that hardware and browser.

## 2. HalDo 3D Anatomie Pro Max Professional

This must become a dedicated, fully navigable 3D anatomy application, not a skeleton-only preview.

### Required anatomical scope

- Complete skeletal system with individual bones and joints.
- Muscular system, tendons, ligaments, cartilage and major connective tissues.
- Brain, spinal cord, peripheral nerves and sensory structures.
- Heart, arteries, veins, microcirculation and lymphatic system.
- Respiratory, digestive, urinary, reproductive, endocrine and immune systems.
- Skin, hair, nails, eyes, ears and other sensory organs.
- Organs, vessels, ducts, cavities, layers and clinically relevant cross-sections.
- Clearly labelled adult male and female anatomy; age/size variants (child and infant) only when actual validated models and metadata exist.

### Required 3D interactions

- Orbit/rotate, pan, zoom in/out, reset view, focus selected structure and section/cutaway views.
- Show/hide, isolate, fade, layer, transparency and system combinations.
- Search by common name, medical term, abbreviation and supported languages.
- Select a structure to show a label, location, function, neighboring structures and source metadata.
- Region/system navigation, bookmarks, quizzes and guided learning.
- All available models must load from verified local paths with manifests, licenses/provenance, units, coordinate conventions and validation status.

### Medical accuracy gate

A model or text is not considered anatomically complete merely because a file exists or a 3D mesh renders. Each structure requires a stable identifier, correct anatomical name, region/system mapping, model-to-label mapping, source/licence, quality status and review evidence. Medical content must be reviewed by qualified domain experts before it is represented as clinically authoritative.

## 3. HalDo Arztbuch Pro Max Professional

A separate professional personal health-record and documentation app, connected to the anatomy app without merging into it.

### Required A–Z modules

- Patient profile, emergency contacts and emergency information.
- Allergies, intolerances and user-entered health history.
- Conditions/diagnoses documented with source and date; clearly distinguish self-reported information from clinician-confirmed records.
- Medication catalogue, medication plan, dose schedule, reminders, intake history and change history.
- Laboratory results with units, reference ranges, dates and source documents; no automatic diagnosis from values.
- Vital-value diary (for example, blood pressure, pulse, glucose, temperature, weight and oxygen saturation), clearly marked as documented values and not automated medical evaluation.
- Appointments, referrals, discharge letters, reports, prescriptions and document archive.
- Care and nursing documentation, care plans, treatment agreements and insurance/contact records.
- Emergency card, export/print, backup and restore, access history and retention controls.
- Link-outs to the relevant 3D anatomy structures for educational context.

### Health-data protections

Health data is sensitive. The production app requires authenticated accounts, least-privilege access, encryption in transit and at rest, protected key management, audit trails, secure export/backup, recovery planning and tested deletion/retention rules. Do not store sensitive records or provider secrets in plain `localStorage`. No record should be silently uploaded to AI services. Any AI-assisted summarization or explanation must be opt-in, clearly identify its source material and remain separate from diagnosis or treatment decisions.

## 4. HalDo Musik Studio Pro Max Professional

A full creative production environment, not merely a prompt box or audio visualizer.

### Studio functions

- Multitrack arrangement/timeline, transport, loop, tempo, time signature and metronome.
- MIDI piano roll, note editing, quantization, automation and virtual instruments.
- Audio recording, microphone monitoring, take management, trimming, splitting, comping and multitrack editing.
- Mixer, buses, gain staging, EQ, dynamics, reverb, delay, modulation, mastering chain and non-destructive effects.
- Song structure, chord/scale tools, arrangement assistant, lyric editor, notes and project/version management.
- AI-assisted composition, melody, harmony, rhythm, accompaniment, sound design and production suggestions.
- Export and restore of real project data; supported audio and MIDI formats must be validated, not merely labelled as available.

### Voice, language and AI collaboration

- Record and use the user's own voice with explicit recording consent and clear monitoring.
- Optional voice-model/voice-clone workflows require a separate explicit consent step, proof of rights/permission for every represented voice, revocation/deletion tools and clear synthetic-voice labels.
- Multiple voice types, ensembles, instruments, genres, styles and cultural traditions may be supported only where the actual generation/recording capability and language quality are demonstrated.
- Language requirements include German, English, Êzîdî, Kurdish (including Sorani and Gorani), Hebrew, Turkish, French, Italian, Latin, Russian and further languages as verified voice/model support allows. Language coverage must be measured, not claimed by a dropdown.
- HalDo AI, KI, Jarvis and Cyborg may assist with lyrics, arrangement, translation, voice direction, sound design and production workflows through explicit, permission-aware tool calls.
- User audio, lyrics, voice samples and project content must not be sent to a cloud model without clear per-action consent and a visible destination/provider notice.

## 5. Shared HalDo AI / KI / Jarvis / Cyborg integration

- A common permission-aware capability registry describes which app can invoke which AI/audio/vision/control capability.
- Jarvis is the user-facing orchestrator and must ask before external data transmission or consequential actions.
- HalDo AI/KI provide model-backed and local assistance with honest provider and offline status.
- Cyborg is a controllable interface/persona layer, not a separate authority that bypasses permissions.
- Apps remain independent: each has its own UI, storage namespace, history policy, permissions and acceptance record.
- Tool requests need a typed schema, source app, target capability, data classification, consent state, cancellation and auditable outcome.
- Provider errors, missing permissions, unavailable models and offline operation must be displayed honestly. No simulated feature may be labelled functional.

## 6. Cross-app acceptance gates

Each capability is accepted separately only after tests prove:
1. Registry entry and distinct app launch; no duplicate implementation or dead button.
2. Real end-to-end operation with actual input/output, persistence and restore where applicable.
3. Permission-denied, device-missing, low-confidence, timeout, malformed-data and network-failure handling.
4. Privacy, security, consent, deletion, export and recovery tests appropriate to the data.
5. Browser/device matrix covering desktop and supported mobile hardware.
6. Accessibility and manual fallback.
7. Source/model/license provenance and domain review where required.
8. User-visible acceptance evidence recorded in the A–Z acceptance matrix.

## Current implementation status

This document captures requested scope and acceptance requirements. It does **not** certify these capabilities as implemented. The Cloudflare Worker foundation is only a fail-closed scaffold; gaze/gesture control, complete anatomy, professional Arztbuch features and full DAW/AI music workflows still need individual implementation and evidence.
