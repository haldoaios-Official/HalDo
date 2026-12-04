# HalDo 3D Anatomie Pro Max

## Kanonische Laufzeitquelle

- Einzige aktive Implementierung: `haldo-anatomy.js`.
- Die Haupt-Shell `index.html` lädt diese Datei genau einmal synchron als klassisches Script am bisherigen Runtime-Slot. Das erhält Boot-Reihenfolge und globale HalDo-Abhängigkeiten.
- Der OS-Launcher verwendet `H.Anatomy3D.open3D()`; das bestehende Arztbuch behält den Kompatibilitätseinstieg `H.Arztbuch.open = H.Anatomy3D.open`. Das ist ein Übergang, keine Behauptung, Arztbuch sei bereits als separates App-Modul migriert.
- Die Modellpfade bleiben relativ zur Repository-/Pages-Wurzel unter `models/`; GLB-Dateien werden nicht dupliziert oder verschoben.

## Schädel abgenommen; Atlas (C1) in Erweiterungsprüfung – 04.12.2026

- Ein lokaler Modellkatalog mit 12 ausgewählten Knochen-GLBs; alle 12 Pfade werden im Katalogtest gegen echte Dateien geprüft.
- Der Schädel `models/adult_male/adult_female/skull.glb` ist der erste Viewer-Eintrag.
- Der originale männliche Atlas `models/adult_male/c1_atlas.glb` ist als separates zweites Strukturmodell im Viewer-Katalog enthalten; die UI benennt ihn „Atlas (C1) · 1. Halswirbel“.
- Der aktive Viewer lädt GLB über den vorhandenen `THREE.GLTFLoader`, richtet jeweils das einzelne Mesh im Sichtfeld aus und zeigt erst nach Prüfung nicht-leerer Dreiecksgeometrie einen Erfolgsstatus. Schädel und Atlas werden unabhängig geladen und derzeit nicht zu einer vermeintlich korrekt ausgerichteten Baugruppe zusammengesetzt.
- Die Laufzeit meldet Mesh-, Vertex- und Dreieckszahlen aus der tatsächlich geladenen Three.js-Szene.
- Raycaster-Picking wählt ein tatsächliches Mesh per Klick und markiert es mit einer Bounding-Box.
- Modellwechsel, ungültige lokale GLB-Dateien und anschließende Wiederherstellung werden im Browser-Test behandelt.
- Der Status-Overlay blockiert keine Mesh-Klicks mehr. Maus-/Touch-Bedienung sowie Reset-/Vollbild-Steuerungen sind vorhanden; mobile und barrierefreie Abnahme bleibt separat offen.
- Der kosmische Sonnen-Klick ist auf die eigentliche Cosmos-Canvas begrenzt; Pointer-Ereignisse in anderen App-Fenstern dürfen nicht mehr versehentlich den KI-Chat öffnen und den 3D-Viewer überdecken.

**Nachweis:** Der GitHub-Actions-Lauf [#11](https://github.com/haldoaios-Official/HalDo/actions/runs/47427842466) ist erfolgreich. Er enthält die Syntax-, Launcher-, Katalog-, GLB-Binär- und Chromium-Prüfungen. Der Browser hat das lokale Schädel-GLB geladen und in WebGL gerendert, einen echten Mesh-Treffer per Raycaster ausgewählt, ein zweites GLB geladen sowie ein ungültiges GLB abgewiesen und danach den gültigen Schädel wiederhergestellt. Ergebnis: 8/8 Browserprüfungen bestanden; keine ungefangenen Browserfehler.

## Bewusste Produktgrenzen

Die 12 ausgewählten Katalogeinträge verweisen auf einzelne Knochen-GLBs (Schädel und ausgewählte Wirbelsäulen-/Skelettknochen), nicht auf einen zusammenhängenden menschlichen Ganzkörper. Der Atlas-C1-Datensatz enthält im GLB den Mesh-Knoten „Atlas (C1)“, `bone_id: c1_atlas`, 1.011 Positionsvertices und 1.434 Dreiecke. Diese Zahlen beschreiben die Dateigeometrie, nicht eine klinische oder morphometrische Validierung. Die Organ-Karten sind Lerntexte und keine 3D-Organmodelle. Vollständige Organe, Weichteile, Haut-/Muskelschichten, Blutgefäße, Nerven, vollständige erwachsene männliche/weibliche Profile und altersgerechte Kinder-/Säuglingsmodelle sind nicht freigegeben.

`models/manifest.json` und `models/sources.json` fehlen weiterhin. Die kanonischen Hilfsmodule unter `models/` sind deshalb noch kein nachgewiesener vollständiger Atlas-Loader. Vor einer Erweiterung sind Datenursprung, Lizenz/Attribution, Mesh-Zuordnung, Koordinaten, Speicherverhalten und fachliche Inhalte asset- und profilgenau zu prüfen.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: genau eine Script-Einbindung, eine Runtime-Implementierung, Modellpfade und Arztbuch-Kompatibilität.
- `scripts/test-anatomy-model-catalog-paths.mjs`: alle 12 im Viewer angebotenen lokalen Pfade und ehrliche Profilgrenzen.
- `scripts/test-anatomy-glb-asset.mjs`: Schädel und Atlas (C1), tatsächliche Binärdateien, GLB-2.0-Header, Chunk-Grenzen, eingebettete Buffer, Mesh-Knoten, Position-Accessoren und exakte Vertex-/Dreieckszahlen.
- `scripts/test-anatomy-app-browser.mjs`: Start in der HalDo-Haupt-Shell, sichtbares Schädel-Mesh, sichtbares Atlas-(C1)-Mesh, nicht-leere Laufzeit-Geometriezahlen, echte Raycaster-Auswahl beider Strukturen, Modellwechsel, ungültiger GLB-Import und Wiederherstellung.
- `.github/workflows/validate-anatomy-viewer.yml`: führt die statischen Prüfungen und den Chromium-Browsertest auf dem Arbeits-Branch sowie bei einem späteren Pull Request aus.

## Human Atlas und Binäradapter

Der aktive Viewer bleibt beim bestehenden GLB-Pfad über `THREE.GLTFLoader`. Das ist bewusst getrennt vom gepackten Human-Atlas-Datenformat des externen Projekts `slorksmo/Human-Atlas`. Dessen Manifest-/Chunk-Schema wurde nicht als HalDo-Format ausgegeben und wird nicht vom GLB-Viewer verwendet. Ein zuvor angelegter, nicht anhand des Original-Decoders verifizierter Binäradapter wurde deshalb wieder entfernt.

**Aktueller Abnahmestatus:** Der Schädel ist im Chromium-Browser erfolgreich abgenommen. Atlas (C1) ist jetzt als zweite echte Struktur mit eigenem GLB-Integritätstest und eigener Klickauswahl im Browser-Test ergänzt. Bis der neue CI-Lauf erfolgreich ist, gilt C1 als implementiert, aber noch nicht abgenommen. Die Erweiterung bleibt auf dem Feature-Branch; sie ist weder nach `main` übernommen noch für den Live-Auftritt freigegeben.
