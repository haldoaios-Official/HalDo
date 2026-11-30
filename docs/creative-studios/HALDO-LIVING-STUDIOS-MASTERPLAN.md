# HalDo Living Studios — A–Z Product Masterplan

**Product family:** HalDo AI OS Pro Max  
**Applications:** HalDo Musik Studio Pro Professional; HalDo Video Studio Pro Professional  
**Shared experience:** HalDo Live Production World and HalDo Living Identity  
**Status:** Product specification — not a claim that every feature is implemented.

## 1. Product vision

Build two independent, professional creative applications that share a secure HalDo AI foundation and media library. The studios should feel like real production spaces inhabited by believable virtual people and helpful android/cyborg assistants.

The user must be able to create, edit, arrange, record, mix, master, render, save, reopen, and export projects. AI features must produce usable project assets where supported, not only a flattened preview.

## 2. Living studio experience

The visual experience should show a believable production environment:

- Human singers, musicians, producers, composers, directors, actors, camera operators, editors, and sound engineers.
- A recognizable HalDo AI identity that can appear in human-inspired, android, cyborg, and holographic forms.
- Natural idle behavior: breathing, blinking, subtle posture shifts, gaze, gestures, and facial expression.
- Task-linked behavior: a singer performs only during a vocal-generation/recording task; musicians animate in time with their assigned parts; a producer works at the console during mixing; a director and camera operator act during scene production.
- Production state is visible and accessible: preparing, composing, recording, editing, mixing, rendering, completed, failed, paused.
- Accessibility controls: reduce motion, disable character animation, captions, keyboard navigation, and clear status text.

Characters are an interface and storytelling layer. They must never misrepresent actual AI work: show a clear task state, progress, provider status, and errors. Do not animate a character as if it were recording or rendering when no such job is running.

## 3. HalDo Living Identity

### Modes
1. **HalDo Human** — warm, realistic human-like presentation.
2. **HalDo Android** — clearly synthetic humanoid robot.
3. **HalDo Cyborg** — human/technology hybrid.
4. **HalDo Hologram** — translucent digital assistant.

### Identity and logo rules
- Preserve the original user-provided `logo.png` byte-for-byte.
- The logo emblem remains recognizable in wardrobe badges, studio signage, avatar interface elements, and loading/intro sequences.
- Any humanized interpretation is a separate derivative asset, not a replacement for the source logo.
- Do not infer the user's face or likeness from a logo. A personal likeness requires a user-supplied reference image and explicit direction.
- Store asset provenance, generation/edit history, license, and consent status.

### Realism and motion
Use a rigged 3D character with facial blendshapes or equivalent expression controls, eye gaze, blink, breathing, body animation, and phoneme/viseme lip sync. Use LODs, texture budgets, reduced-motion mode, and a static fallback for mobile or low-power devices.

## 4. HalDo Musik Studio Pro Professional

### Song creation and composition
- Text-to-music and prompt-assisted composition through configured providers.
- Lyrics editor with sections: intro, verse, pre-chorus, chorus, bridge, outro.
- Melody, harmony, chord, rhythm, tempo, meter, key, and arrangement tools.
- Alternative takes and version comparison.
- Editable arrangement, stems, MIDI, notation, and metadata whenever the generation provider supports them.
- Explicit distinction between generated audio, editable MIDI, notation, and derived stems.

### Voice and vocal production
- Synthetic voice catalogue with gender presentation, range, timbre, language, accent, and style filters.
- Solo, duet, ensemble, choir, spoken word, rap, and narration workflows.
- Recording, comping, take lanes, tuning, timing correction, de-essing, EQ, compression, reverb, delay, and vocal bus.
- Pronunciation preview and phoneme/lyric alignment for supported languages.
- Real-person voice cloning only with documented, revocable authorization. Child-related voice features require heightened safeguards and must not imitate identifiable children.

### Languages and cultural coverage
Initial priority coverage requested:
- Ezidi/Ezidic repertoire and locally validated language variants.
- Kurdish: Kurmanji, Sorani, Gorani and further documented varieties.
- Hebrew, German, English, French, Latin, Italian, Turkish, Russian.
- Expansion: Arabic, Persian, Armenian, Aramaic, Spanish, Portuguese, Greek, Polish, Ukrainian, Chinese, Japanese, Korean, Hindi, Urdu, African and Indigenous languages.

For each language and dialect, maintain a capability matrix: UI localization, lyric writing, translation, pronunciation, speech synthesis, singing synthesis, transcription, subtitles. Do not claim support until evaluated by fluent speakers and native-language test sets. Respect dialect names, scripts, orthography, and cultural context; do not treat Kurdish varieties as interchangeable.

### Genres and cultural styles
Support discoverable categories including classical, orchestral, opera, soundtrack, pop, rock, metal, indie, hip-hop, rap, trap, R&B, jazz, blues, soul, funk, electronic, house, techno, trance, ambient, folk, world music, Kurdish and Ezidi traditions, Turkish and Middle Eastern traditions, spiritual/religious, children's music, dance, wedding, memorial, experimental, and user-defined styles.

Style presets must describe musical attributes (rhythm, instrumentation, scale, arrangement, production) rather than promise imitation of a living artist.

### Instrument library
Organize instruments by family and cultural tradition:
- Keys: piano, grand piano, electric piano, organ, harpsichord.
- Strings: acoustic/electric guitar, bass, harp, mandolin.
- Kurdish/oriental: saz, bağlama, tembûr, tanbur, oud, qanun.
- Winds: ney, duduk, flute, clarinet, oboe.
- Brass: trumpet, trombone, horn, tuba.
- Orchestral strings: violin, viola, cello, double bass.
- Percussion: daf, dohol, darbuka, tabla, congas.
- Drums: acoustic kit, electronic drums, cymbals.
- Electronic: synthesizers, samplers, drum machines.
- Other: accordion, harmonica, jaw harp and additional instruments.

Each instrument entry should document sample provenance/license, playable range, tuning, articulations, velocity layers, round robins, MIDI mapping, latency, and supported microtonal behavior. A catalogue entry is not a playable instrument until licensed sound content and interaction tests exist.

### DAW production workspace
- Multitrack arrangement with hardware-aware track limits.
- Audio clips, waveform editing, fades, splits, trims, looping, snapping, markers.
- Piano roll, MIDI editing, velocity, quantization, swing, controller lanes.
- Step sequencer, drum machine, metronome, tempo and meter maps.
- Audio input selection, microphone/instrument recording, monitoring, take lanes, comping.
- Mixer channels, groups, buses, sends, inserts, routing, sidechain.
- Automation for volume, pan, sends, plugin parameters, and instrument controls.
- EQ, compressor, limiter, gate, de-esser, reverb, delay, chorus, flanger, phaser, distortion.
- Spectrum, phase, peak, loudness, clipping and true-peak analysis.
- Undo/redo, autosave, crash recovery, project versioning and backups.

### Notation and theory
- Staff notation, clefs, key/time signatures, rests, tuplets, dynamics, articulations.
- Chords, scales, harmony and composition assistance.
- Multi-part scores and transposing instruments.
- MIDI-to-notation and notation-to-MIDI where mapping is valid.
- MusicXML import/export.
- Microtonal tuning and culturally appropriate notation workflows.

### Projects and delivery
- Non-destructive project format with schema versioning.
- WAV, MP3, FLAC, OGG and MIDI where encoders are available.
- Stem and track export, instrumental and karaoke mixes.
- Export presets, loudness targets, metadata, artwork, credits and license records.
- Import/export validation and recoverable render queue.

## 5. HalDo Video Studio Pro Professional

### AI-assisted creation
- Text-to-video, image-to-video, and video-to-video via configured providers.
- Script, storyboard, shot list, scene breakdown, character and environment planning.
- Camera framing, lens/look presets, movement, continuity references.
- Character animation and virtual performers.
- Multilingual voice-over, dubbing, captions, and lip sync.
- Scene extension and alternate takes where provider capabilities permit.

### Editing workspace
- Multitrack video/audio timeline and synchronized playback.
- Trim, split, ripple edits, transitions, overlays, picture-in-picture, split-screen.
- Multicam organization, proxies, markers, keyframes, speed changes, freeze frames.
- Titles, lower thirds, credits, subtitles, transcription and caption editing.
- Masks, chroma key, compositing, tracking and stabilization.
- Color correction, grading, LUT management, exposure, white balance, contrast, skin-tone controls.
- Noise reduction, sharpening, effects, particles, 2D/3D animation.
- Render queue, preview quality, proxies, autosave and crash recovery.

### Formats and export
- MP4, MOV and WebM subject to muxer and codec support.
- 720p, 1080p, 1440p and 4K subject to hardware, source media, and renderer.
- H.264, H.265, AV1 and VP9 only when available in the actual runtime.
- Configurable frame rates, audio mix, separate audio tracks, subtitles, metadata.
- Validate output file readability, duration, dimensions, frame rate, audio sync and playback.

## 6. Shared HalDo Live Production World

### Music stage
- Vocal booth with singer(s), microphone, headphones, lyric display.
- Instrument areas with visible performers and assigned instrument/track.
- Producer desk with mixer, meters, arrangement display.
- Composer desk with score and piano roll.
- HalDo assistant coordinating the job and explaining progress.

### Video stage
- Director with storyboard and shot monitor.
- Camera operator with camera rig and framing monitor.
- Actors/virtual performers in a scene set.
- Editor at a timeline workstation.
- Lighting and sound crew as optional roles.
- HalDo assistant coordinating scenes and render tasks.

### Interaction
- User can choose a studio mode, role visibility, character style, camera view, and animation intensity.
- Character actions are driven by actual application state and job events.
- Provide accessible text status for every visual event.
- Characters must not block editing controls or consume excessive CPU/GPU.

## 7. Shared AI and system architecture

- Shared HalDo AI Creative Core with separate Music and Video task adapters.
- Provider-agnostic interfaces; provider credentials remain server-side.
- Job queue with progress, cancellation, retry policy, idempotency, and error reporting.
- Media asset service with metadata, thumbnails, provenance, rights and consent.
- Shared project library with permissions, backup, versioning and sync.
- Audio engine and video/render engine remain independently testable.
- HalDo OS integration through documented app registry contracts.
- JavaScript extensions must be sandboxed and permission-scoped.
- Offline/local editing should remain possible where features permit; cloud AI generation must clearly show network/provider requirements.

## 8. Privacy, safety, licensing and cultural respect

- Obtain licenses for samples, loops, models, fonts, footage, and plugins.
- Record source, license, attribution, and permitted use for every bundled asset.
- Require explicit authorization for identifiable voice cloning and likeness recreation.
- Provide revocation/deletion pathways for consent-based identity assets.
- Protect child users and child-like voices from impersonation or exploitative use.
- Label synthetic media where appropriate and retain provenance metadata.
- Review lyrics and cultural presets with knowledgeable native speakers and cultural consultants.
- Do not claim a dialect, instrument, or tradition is authentic without validation.

## 9. Development phases

1. Repository and architecture audit; inventory current apps, routes, registry, assets, dependencies, and open PRs.
2. Music Studio core: timeline, clips, MIDI, recording, mixer, automation, save/recovery.
3. World Instruments: licensed sample catalogue, instrument engine, microtonal support.
4. World Voice & Music AI: language capability matrix, provider integration, consent controls.
5. Video Studio core: timeline, preview, audio sync, effects, color, render/export.
6. Video AI: provider adapters, storyboard, generation jobs, character continuity, dubbing.
7. Living Identity and Live Production World: rigged characters, state-driven animations, lip sync, mobile LOD.
8. Shared media center, integration, accessibility, security, and regression testing.

## 10. Definition of done

A feature is **VERIFIED** only when:
- Its implementation is present in the repository.
- It works in a real supported browser/device test.
- Error, empty, loading, cancellation, and recovery states are tested.
- Keyboard/touch and accessibility behavior are checked.
- Performance is measured on desktop and mobile targets.
- Project save/reopen and export round trips are tested where relevant.
- Licensing, privacy, and consent requirements are satisfied.
- Documentation and status registry are updated with evidence.

## 11. Current status

This document is the approved direction for planning. It does not assert that the listed features are implemented. The next engineering task is a source-of-truth audit against the current repository tree and open pull requests before production-code changes.
