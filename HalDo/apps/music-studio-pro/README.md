# HalDo Musik Studio Pro

Kanonischer Quellordner der eigenständigen Musikstudio-App im HalDo-Projekt.

## Laufzeitdateien

- `music-studio-pro.js` – aktive Musikstudio-Oberfläche und DAW-Kern
- `music-studio-portability.js` – Projekt-JSON-/ZIP-Portabilität
- `workers/music-studio-portability-worker.js` – ZIP-Verarbeitung im Dedicated Worker

Die Haupt-Shell bleibt die Repository-Root-Datei `index.html`. Auf GitHub Pages im Projektpfad `/HalDo/` lädt sie die Module relativ über `./apps/music-studio-pro/...`; die Dateien liegen im Repository unter `HalDo/apps/music-studio-pro/`. Der Worker lädt die lokal vendorte ZIP-Bibliothek aus `assets/vendor/zipjs/` in der Repository-Wurzel; die relative Auflösung erhält den Pages-Projektpfad. Es wird kein CDN benötigt.

## Nachgewiesener Funktionsumfang

8 Synth-/Drum-Spuren, 16-Step-Sequencer, Piano Roll, Patternverwaltung, 8-Takt-Arrangement, Mixer, Web-Audio-Wiedergabe, WAV-/MIDI-Export, Projekt-JSON und lokales Autosave. Der ZIP-Portabilitätsweg besitzt eigene Browser-/Worker-Regressionen.

## Noch nicht als fertig freigegeben

Audio-/Sample-Import, Mikrofon-/Line-Aufnahme, Audio-Tracks/Wellenformen, MIDI-Import, Automation, Undo/Redo, erweiterte Instrument-/Effektketten sowie Latenz-/Geräteworkflows benötigen weitere app-spezifische Umsetzung und Abnahme.

**Regel:** Diese Dateien sind die einzige aktive Quelle für dieses Modul. Keine zweite Kopie im Repository anlegen.
