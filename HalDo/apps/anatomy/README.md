# HalDo 3D Anatomie Pro Max

## Kanonische Laufzeitquelle

- Einzige aktive Implementierung: `haldo-anatomy.js`.
- Die Haupt-Shell `index.html` lädt diese Datei genau einmal synchron als klassisches Script am bisherigen Runtime-Slot. Das erhält Boot-Reihenfolge und globale HalDo-Abhängigkeiten.
- Der OS-Launcher verwendet `H.Anatomy3D.open3D()`; das bestehende Arztbuch behält den Kompatibilitätseinstieg `H.Arztbuch.open = H.Anatomy3D.open`. Das ist ein Übergang, keine Behauptung, Arztbuch sei bereits als separates App-Modul migriert.
- Die Modellpfade bleiben relativ zur Repository-/Pages-Wurzel unter `models/`; GLB-Dateien werden nicht dupliziert oder verschoben.

## Derzeit nachgewiesene Funktionen

- Direkter Start über den HalDo-Launcher und Öffnen des 3D-Anatomie-Tabs.
- Lokaler Modellkatalog mit 12 ausgewählten Knochenmodellen (einschließlich Schädel und Wirbelsäule).
- GLB laden und im WebGL-Canvas darstellen; zwischen lokalen Modellen wechseln.
- Das lokale Schädelmodell `models/adult_male/adult_female/skull.glb` ist als erster Viewer-Eintrag ergänzt (Datei im Repository vorhanden; tatsächlicher Browser-Ladevorgang noch abzunehmen).
- Raycaster-basierte Mesh-Auswahl per Klick mit Bounding-Box-Markierung und Anzeige von Mesh-Name, Vertex- und Dreieckszahl ist implementiert; echter Browser-Klicktest steht noch aus.
- Ungültige lokale GLB-Dateien sichtbar ablehnen und anschließend ein gültiges Modell erneut laden.
- Maus-/Touch-basierte Viewer-Bedienung sowie Reset-/Vollbild-Steuerungen sind vorhanden; mobile und barrierefreie Abnahme bleibt offen.

## Bewusste Produktgrenzen

Die 12 ausgewählten Dateien sind einzelne Knochenmodelle (der Schädel und ausgewählte Wirbelsäulen-/Skelettknochen), kein zusammenhängender menschlicher Ganzkörper. Die Organ-Karten sind Lerntexte und keine 3D-Organmodelle. Vollständige Organe, Weichteile, Haut-/Muskelschichten, Blutgefäße, Nerven, vollständige erwachsene männliche/weibliche Profile und altersgerechte Kinder-/Säuglingsmodelle sind nicht freigegeben.

`models/manifest.json` und `models/sources.json` fehlen weiterhin. Die kanonischen Hilfsmodule unter `models/` sind deshalb noch kein nachgewiesener vollständiger Atlas-Loader. Vor einer Erweiterung sind Datenursprung, Lizenz/Attribution, Mesh-Zuordnung, Koordinaten, Speicherverhalten und fachliche Inhalte asset- und profilgenau zu prüfen.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: genau eine Script-Einbindung, eine Runtime-Implementierung, Modellpfade und Arztbuch-Kompatibilität.
- `scripts/test-anatomy-model-catalog-paths.mjs`: kanonische Modellpfade und ehrliche Profilgrenzen.
- `scripts/test-anatomy-app-browser.mjs`: Start, Teilumfang-Hinweise, Modellwechsel, ungültiger GLB-Import und Wiederherstellung.


## Aktueller Integrationsschritt – Mesh-Auswahl

Der aktive Viewer bleibt bei seinem vorhandenen GLB-Pfad über `THREE.GLTFLoader`.
Das ist bewusst getrennt vom gepackten Human-Atlas-Datenformat des externen
Projekts `slorksmo/Human-Atlas`. Dessen Manifest-/Chunk-Schema wurde in dieser
Änderung **nicht** als HalDo-Format ausgegeben und wird nicht vom GLB-Viewer
verwendet. Ein zuvor angelegter, nicht anhand des Original-Decoders verifizierter
Binäradapter wurde deshalb wieder entfernt.

Die aktuelle Änderung ergänzt:
- den im Repository nachweislich vorhandenen Schädel-GLB-Pfad als erste Auswahl,
- Raycaster-Picking für echte Meshes der geladenen GLB-Szene,
- eine sichtbare Bounding-Box am ausgewählten Mesh,
- eine Statusanzeige mit Mesh-Namen sowie Vertex-/Dreieckszahl,
- Aufräumen der Auswahl-Hilfsgeometrie beim Modellwechsel und Schließen.

**Abnahme offen:** GitHub-Dateiexistenz ist geprüft; der Browser-Ladevorgang, sichtbare Darstellung, Klicktreffer und die tatsächliche Mesh-Zählung sind noch nicht durch einen ausgeführten Browser-Test belegt.
