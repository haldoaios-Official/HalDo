# HalDo Musik Studio Pro Max Professional

Kanonischer Quellordner der eigenständigen Musikstudio-App im HalDo-Projekt.

## Laufzeitdateien

- \`music-studio-pro.js\` – aktive Musikstudio-Oberfläche und Browser-DAW-Grundkern
- \`music-studio-portability.js\` – Projekt-JSON-/ZIP-Portabilität
- \`workers/music-studio-portability-worker.js\` – ZIP-Verarbeitung im Dedicated Worker

Die Haupt-Shell bleibt die Repository-Root-Datei \`index.html\`. Auf GitHub Pages im Projektpfad \`/HalDo/\` lädt sie die Module relativ über \`./HalDo/apps/music-studio-pro/...\`; die Dateien liegen im Repository unter \`HalDo/apps/music-studio-pro/\`. Die ZIP-Bibliothek wird lokal aus dem Repository geladen, nicht von einem CDN.

## Tatsächlich vorhandener Funktionsumfang auf main

- Acht Synth-/Drum-Spuren: Kick, Snare, Hi-Hat, Bass, Chords, Lead, Vocal Synth und Piano Roll.
- 16-Step-Sequencer mit Pattern-Verwaltung.
- Piano Roll mit Noten, Velocity und Dauer.
- Acht-Takt-Arrangement und Pattern-Zuordnung.
- Web Audio Wiedergabe mit programmierter Oszillator-/Drum-Synthese.
- Track-Mixer mit Volume, Pan, Mute, Solo und Effekt-Sends.
- Master-Routing mit Delay und Convolution-Reverb.
- Import einzelner Audio-Dateien bis zu den UI-Grenzen von 20 MB und 180 Sekunden; lokale IndexedDB-Speicherung, Vorschau und Arrangement-Clips mit Trim/Gain/Pan.
- Browser-Mikrofonaufnahme über getUserMedia/MediaRecorder mit manueller Start-/Stop-/Verwerfen-Steuerung; Aufnahmen werden nach dem Stoppen decodiert und lokal als Audio-Asset gespeichert (kein Upload).
- WAV-Export des aktuell unterstützten 8-Takt-Arrangements.
- MIDI-Export der vorhandenen Piano-Roll-/Pattern-Daten.
- Projekt-JSON, Autosave und ZIP-Projekttransfer mit tatsächlichen Audio-Binärdateien, SHA-256, Importvalidierung und Rollback.

**Projekttransfer:** Im Audio-Dateien-Tab liegen Medien lokal in IndexedDB. Der Befehl „Projekt + Audio (ZIP)“ exportiert Projekt und referenzierte Audiodateien zusammen und stellt sie über den ZIP-Import wieder her. JSON allein enthält weiterhin keine Audio-Binärdaten.

## Text → Song Creator (Feature-Branch-Erweiterung vom 17.12.2026)

Im separaten Feature-Branch gibt es zusätzlich einen eigenen Tab „Text → Song“:
- Songbeschreibung und eigene Lyrics mit Genre, Sprache, Stimmung, Gesangswunsch, Instrumenten, BPM und KI-Song-Wunschlänge (30–180 Sekunden) werden im Projekt gespeichert. Die Wunschlänge wird an einen verbundenen KI-Audiodienst übergeben; sie steuert nicht den lokalen Instrumental-Entwurf.
- Der lokale Weg baut einen echten, editierbaren Instrumental-Entwurf aus vier Patterns (Intro, Strophe, Refrain, Bridge), Piano-Roll-Noten und einem Acht-Takt-Arrangement. Der bestehende WAV-/MIDI-Export verwendet diese Noten.
- Dieser lokale Weg erzeugt **keinen** KI-Gesang. Die „Vocal Synth“-Spur bleibt ein Synthesizer.
- Die KI-Schaltflächen bleiben deaktiviert, solange kein `window.HalDoServices.music`-Adapter verbunden ist.
- Der erwartete sichere Adaptervertrag ist in [HALDO_MUSIC_AI_ADAPTER.md](../../../docs/HALDO_MUSIC_AI_ADAPTER.md) dokumentiert. API-Schlüssel dürfen nicht in den Browsercode.

**Wichtig:** Diese Erweiterung befindet sich zunächst in `feat/haldo-music-text-to-song-20261217`. Sie ist nicht Bestandteil von `main`, bis der Pull Request und alle CI-/Browserprüfungen erfolgreich abgeschlossen wurden.

## Was noch nicht implementiert ist

- Ein tatsächlich verbundener KI-Song-/Audio-Provider oder lokales Modell; das Text→Song-UI und der lokale Instrumental-Entwurf sind zunächst Feature-Branch-Code.
- Line-/Audiointerface-Aufnahme, Mehrfach-Takes, Comping, Monitoring und latenzarmes Vocal-Recording.
- Echte Vocal-Spuren, KI-Gesang, Duette, Gruppen/Chöre und persönliche Stimmgenerierung.
- MIDI-Import und echtes externes MIDI-Hardware-I/O.
- Vollständige Instrumenten-/Sample-/Soundfont-Bibliothek.
- Mehrspurige Audio-/MIDI-Timeline ohne starres 8-Takt-Limit.
- EQ, Kompressor, Gate, Limiter, Automation, umfassende Mastering-Kette und Undo/Redo.
- Individuelle Sprach-/Dialektabnahme für Kurmanji, Sorani, Badini, Gorani, Hebräisch, Latein und weitere Sprachen.

Der bestehende „Vocal Synth“-Kanal ist eine programmierte Synth-Spur, keine echte oder KI-generierte menschliche Gesangsstimme. Die vorhandene MIDI-Funktion ist Export, kein Import.

## Vollständiger Produktplan

Die fachlichen Anforderungen, Sprachen-/Voice-Matrix, KI-Modellrecherche, Umsetzungsetappen und Release-Kriterien stehen in [HALDO_MUSIC_STUDIO_MASTERPLAN.md](../../../docs/HALDO_MUSIC_STUDIO_MASTERPLAN.md) und [HALDO_PRODUCT_ROADMAP_BACKLOG.md](../../../docs/HALDO_PRODUCT_ROADMAP_BACKLOG.md).

**Regel:** Das Musikstudio darf erst als vollständige professionelle DAW oder KI-Musikstudio bezeichnet werden, wenn Aufnahme, MIDI, Instrumente, KI-Generierung, Voice/Vocal und Export auf echten End-to-End-Abläufen getestet sind. Musik und Videostudio bleiben zwei eigenständige Apps.
