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

Das Videostudio verwendet `H.LiveProductionWorld` als gemeinsame statusgebundene Crew-Ansicht. Regisseur/AI Director, Schauspieler, Kamerateam, Cutter und HalDo Cyborg werden bei lokalem Clip-Import, echter Clip-/Filmvorschau, Canvas-/MediaRecorder-Export, erfolgreichem Abschluss und Fehlern aktualisiert. Die Statuswerte folgen tatsächlichen App-Ereignissen; es werden keine autonomen Regie-, Schauspiel- oder Kameraaktionen vorgetäuscht.

Der Cyborg-Eintrag nutzt ein freigegebenes persönliches Porträt und zeigt `logo.png` zusätzlich als unverändertes HalDo-Original-Logo. Das Öffnen des zentralen foto-basierten `H.LivingAvatar` nutzt die gemeinsame Identitäts- und Voice-Architektur.

**Abgrenzung:** Die aktuelle Crew ist eine funktionale 2D-Statusansicht. Realistische 3D-Schauspieler, Regisseure und Kameraleute, Szenen-Rigs, Motion Capture, phonemgenaue Lippen-Synchronisation, automatischer KI-Schnitt und produktive KI-Filmproduktion sind weitere Ausbaustufen.
