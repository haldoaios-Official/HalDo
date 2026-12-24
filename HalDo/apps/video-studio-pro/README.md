# HalDo Video Studio Pro

Kanonischer Quellordner der eigenständigen Videostudio-App im HalDo-Projekt.

## Laufzeitdatei

- `video-studio-pro.js` – aktive Video-Studio-Oberfläche und Browser-Editor

Die Haupt-Shell bleibt die Repository-Root-Datei `index.html` und lädt das Modul über `./HalDo/apps/video-studio-pro/video-studio-pro.js`.

## Nachgewiesener Funktionsumfang

Browserkompatible Clips importieren, Clip-Reihenfolge und In-/Out-Trim bearbeiten, Einzelclip-/Playlist-Vorschau, Titel-Overlay, WebM-Export über Canvas Capture/MediaRecorder und Projekt-JSON. Die Quelldateien werden nicht in das Projekt eingebettet und müssen beim späteren Öffnen erneut importiert werden.

## Noch nicht als fertig freigegeben

Mehrspur-Timeline, Übergänge, Titel-/Untertitelspuren, Effekte/Keyframes, Crop/Transform, Farbkorrektur, Audio-Mixer/Wellenformen, Proxy/Relink und Ausgabeprofile benötigen weitere Umsetzung und Abnahme.

**Regel:** Diese Datei ist die einzige aktive Quelle für dieses Modul. Keine zweite Kopie im Repository anlegen.
## HALDO LIVE PRODUCTION WORLD – gemeinsame Crew (23.12.2026)

Das Videostudio verwendet die zentrale `H.LiveProductionWorld.publish()`-API. Das gemeinsame Modul fügt dem dynamisch geöffneten Videostudio-Fenster eine Crew-Ansicht hinzu: Regie, Darsteller im Quellmaterial, Kamera, Schnitt/Postproduktion und HalDo Cyborg. Die Statusanzeige folgt tatsächlichem Clip-Import, Vorschau, WebM-Export und Fehlern.

Die Darstellerrolle bezieht sich nur auf Personen im importierten Quellvideo. Es gibt noch keine KI-Schauspieler, autonome Regie oder KI-Schnittaktionen. Das persönliche HalDo-Porträt kommt aus der bestehenden Foto-Bibliothek; `logo.png` bleibt als separates Original-Logo unverändert.

**Abgrenzung:** Die Crew ist eine funktionale 2D-Statusansicht. Realistische 3D-Schauspieler, Regie- und Kameraleute, Szenen-Rigs, Motion Capture, phonemgenaue Lippen-Synchronisation, automatischer KI-Schnitt und produktive KI-Filmproduktion sind weitere Ausbaustufen. Details stehen im [gemeinsamen Live-Production-Masterplan](../../../docs/HALDO_LIVE_PRODUCTION_WORLD_MASTERPLAN.md).
