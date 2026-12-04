# HalDo 3D Anatomie Pro Max

## Kanonische Laufzeitquelle

- Einzige aktive Implementierung: `haldo-anatomy.js`.
- Die Haupt-Shell `index.html` lädt diese Datei genau einmal synchron als klassisches Script am bisherigen Runtime-Slot. Das erhält Boot-Reihenfolge und globale HalDo-Abhängigkeiten.
- Der OS-Launcher verwendet `H.Anatomy3D.open3D()`; das bestehende Arztbuch behält den Kompatibilitätseinstieg `H.Arztbuch.open = H.Anatomy3D.open`. Das ist ein Übergang, keine Behauptung, Arztbuch sei bereits als separates App-Modul migriert.
- Die Modellpfade bleiben relativ zur Repository-/Pages-Wurzel unter `models/`; GLB-Dateien werden nicht dupliziert oder verschoben.

## Technisch implementiert – Abnahme durch CI noch erforderlich

- Ein lokaler Modellkatalog mit 12 ausgewählten Knochen-GLBs; alle 12 Pfade werden im Katalogtest gegen echte Dateien geprüft.
- Der Schädel `models/adult_male/adult_female/skull.glb` ist der erste Viewer-Eintrag.
- Der aktive Viewer lädt GLB über den vorhandenen `THREE.GLTFLoader`, richtet die Geometrie im Sichtfeld aus und zeigt erst nach Prüfung nicht-leerer Dreiecksgeometrie einen Erfolgsstatus.
- Die Laufzeit meldet Mesh-, Vertex- und Dreieckszahlen aus der tatsächlich geladenen Three.js-Szene.
- Raycaster-Picking wählt ein tatsächliches Mesh per Klick und markiert es mit einer Bounding-Box.
- Modellwechsel, ungültige lokale GLB-Dateien und anschließende Wiederherstellung werden im Browser-Test behandelt.
- Der Status-Overlay blockiert keine Mesh-Klicks mehr. Maus-/Touch-Bedienung sowie Reset-/Vollbild-Steuerungen sind vorhanden; mobile und barrierefreie Abnahme bleibt separat offen.
- Der kosmische Sonnen-Klick ist auf die eigentliche Cosmos-Canvas begrenzt; Pointer-Ereignisse in anderen App-Fenstern dürfen nicht mehr versehentlich den KI-Chat öffnen und den 3D-Viewer überdecken.

**Wichtig:** Diese Punkte beschreiben implementierte Prüf- und Laufzeitpfade, nicht bereits bestandene Tests. Erst die erfolgreich ausgeführten GitHub-Actions-Läufe liefern den Abnahmenachweis. Ein bestandener Syntaxcheck allein beweist weder einen GLB-Ladevorgang noch eine sichtbare Darstellung oder einen Mesh-Klicktreffer.

## Bewusste Produktgrenzen

Die 12 ausgewählten Dateien sind einzelne Knochenmodelle (der Schädel und ausgewählte Wirbelsäulen-/Skelettknochen), kein zusammenhängender menschlicher Ganzkörper. Die Organ-Karten sind Lerntexte und keine 3D-Organmodelle. Vollständige Organe, Weichteile, Haut-/Muskelschichten, Blutgefäße, Nerven, vollständige erwachsene männliche/weibliche Profile und altersgerechte Kinder-/Säuglingsmodelle sind nicht freigegeben.

`models/manifest.json` und `models/sources.json` fehlen weiterhin. Die kanonischen Hilfsmodule unter `models/` sind deshalb noch kein nachgewiesener vollständiger Atlas-Loader. Vor einer Erweiterung sind Datenursprung, Lizenz/Attribution, Mesh-Zuordnung, Koordinaten, Speicherverhalten und fachliche Inhalte asset- und profilgenau zu prüfen.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: genau eine Script-Einbindung, eine Runtime-Implementierung, Modellpfade und Arztbuch-Kompatibilität.
- `scripts/test-anatomy-model-catalog-paths.mjs`: alle 12 im Viewer angebotenen lokalen Pfade und ehrliche Profilgrenzen.
- `scripts/test-anatomy-glb-asset.mjs`: tatsächliche Binärdatei, GLB-2.0-Header, Chunk-Grenzen, eingebetteter Buffer, Position-Accessoren und nicht-leere Dreiecksprimitive.
- `scripts/test-anatomy-app-browser.mjs`: Start in der HalDo-Haupt-Shell, echter GLB-Ladevorgang, WebGL-Canvas, nicht-leere Laufzeit-Geometriezahlen, Raster-Klick bis zu einem echten Raycaster-Treffer, Modellwechsel, ungültiger GLB-Import und Wiederherstellung.
- `.github/workflows/validate-anatomy-viewer.yml`: führt die statischen Prüfungen und den Chromium-Browsertest auf dem Arbeits-Branch sowie bei einem späteren Pull Request aus.

## Human Atlas und Binäradapter

Der aktive Viewer bleibt beim bestehenden GLB-Pfad über `THREE.GLTFLoader`. Das ist bewusst getrennt vom gepackten Human-Atlas-Datenformat des externen Projekts `slorksmo/Human-Atlas`. Dessen Manifest-/Chunk-Schema wurde nicht als HalDo-Format ausgegeben und wird nicht vom GLB-Viewer verwendet. Ein zuvor angelegter, nicht anhand des Original-Decoders verifizierter Binäradapter wurde deshalb wieder entfernt.

**Aktueller Abnahmestatus:** Die Schädel-Datei und die 12 Modellpfade sind im Repository vorhanden. Die neuen Tests sind angelegt; ihr erfolgreicher Lauf ist in diesem Commit noch nicht belegt. Es erfolgt keine Übernahme nach `main`, solange der CI-Browserlauf nicht erfolgreich nachgewiesen ist.
