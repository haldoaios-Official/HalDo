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

## Fenster- und Editoranordnung (13.12.2026)

Die aktive Videooberfläche verwendet einen responsiven Links–Mitte–Rechts-Arbeitsplatz:
- **Links:** Projektname, Videoimport, Projekt-JSON sichern/öffnen und Hinweise zu lokalen Quellen.
- **Mitte:** Videomonitor, Transport/Export, Status und geordnete Clip-Timeline.
- **Rechts:** Eigenschaften des ausgewählten Clips mit Start-/Endschnitt sowie Titeltext und Position.

Die Clip-Auswahl synchronisiert Timeline, Vorschau und rechten Inspector. Die bisherigen Speicher-, Reorder-, Import-, Export- und Object-URL-Aufräumabläufe bleiben erhalten. Auf schmalen Viewports werden Bibliothek, Editor und Inspector untereinander angeordnet. Dies ist weiterhin eine Clip-Reihenfolge-Timeline, keine behauptete Mehrspur-Timeline.
