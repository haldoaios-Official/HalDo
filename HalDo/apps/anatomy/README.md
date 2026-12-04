# HalDo 3D Anatomie Pro Max

## Kanonische Laufzeitquelle

- Einzige aktive Implementierung: `haldo-anatomy.js`.
- Die Haupt-Shell `index.html` lädt diese Datei genau einmal synchron als klassisches Script am bisherigen Runtime-Slot. Das erhält Boot-Reihenfolge und globale HalDo-Abhängigkeiten.
- Der OS-Launcher verwendet `H.Anatomy3D.open3D()`; das bestehende Arztbuch behält den Kompatibilitätseinstieg `H.Arztbuch.open = H.Anatomy3D.open`. Das ist ein Übergang, keine Behauptung, Arztbuch sei bereits als separates App-Modul migriert.
- Die Modellpfade bleiben relativ zur Repository-/Pages-Wurzel unter `models/`; GLB-Dateien werden nicht dupliziert oder verschoben.

## Schädel, Atlas (C1) und Axis (C2) im Chromium-Browser abgenommen – 04.12.2026

- Ein lokaler Modellkatalog mit 12 ausgewählten Knochen-GLBs; alle 12 Pfade werden im Katalogtest gegen echte Dateien geprüft.
- Der Schädel `models/adult_male/adult_female/skull.glb` ist der erste Viewer-Eintrag.
- Der originale männliche Atlas `models/adult_male/c1_atlas.glb` ist als separates Strukturmodell im Viewer-Katalog enthalten; die UI benennt ihn „Atlas (C1) · 1. Halswirbel“.
- Der originale männliche Axis `models/adult_male/c2.glb` ist ebenfalls als separates Strukturmodell enthalten; die UI benennt ihn „Axis (C2) · 2. Halswirbel“.
- Der aktive Viewer lädt GLB über den vorhandenen `THREE.GLTFLoader`, richtet jeweils das einzelne Mesh im Sichtfeld aus und zeigt erst nach Prüfung nicht-leerer Dreiecksgeometrie einen Erfolgsstatus. Schädel, Atlas (C1) und Axis (C2) werden unabhängig geladen und derzeit nicht zu einer vermeintlich korrekt ausgerichteten Baugruppe zusammengesetzt.
- Die Laufzeit meldet Mesh-, Vertex- und Dreieckszahlen aus der tatsächlich geladenen Three.js-Szene.
- Raycaster-Picking wählt jedes der drei abgenommenen Meshes per Klick und markiert es mit einer Bounding-Box. Die technischen GLB-Mesh-Namen `Atlas_(C1)` und `Axis_(C2)` werden in der Oberfläche als anatomische Namen „Atlas (C1)“ bzw. „Axis (C2)“ ausgegeben.
- Modellwechsel, ungültige lokale GLB-Dateien und anschließende Wiederherstellung werden im Browser-Test behandelt.
- Der Status-Overlay blockiert keine Mesh-Klicks mehr. Maus-/Touch-Bedienung sowie Reset-/Vollbild-Steuerungen sind vorhanden; mobile und barrierefreie Abnahme bleibt separat offen.
- Der kosmische Sonnen-Klick ist auf die eigentliche Cosmos-Canvas begrenzt; Pointer-Ereignisse in anderen App-Fenstern dürfen nicht mehr versehentlich den KI-Chat öffnen und den 3D-Viewer überdecken.

**Nachweis:** Der GitHub-Actions-Lauf [#34](https://github.com/haldoaios-Official/HalDo/actions/runs/47437423981) ist erfolgreich. Die GLB-Binärprüfung bestätigte alle drei Dateien. Chromium lud und rendert den Schädel, Atlas (C1) und Axis (C2), wählte jedes Mesh per echtem Raycaster-Klick aus, prüfte Modellwechsel, wies ein ungültiges GLB sichtbar ab und stellte danach den Schädel wieder her. Ergebnis: 10/10 Browserprüfungen bestanden; keine ungefangenen Browserfehler.

## Bewusste Produktgrenzen

Die 12 ausgewählten Katalogeinträge verweisen auf einzelne Knochen-GLBs (Schädel und ausgewählte Wirbelsäulen-/Skelettknochen), nicht auf einen zusammenhängenden menschlichen Ganzkörper. Der Atlas-C1-Datensatz enthält im GLB den Mesh-Knoten „Atlas (C1)“, `bone_id: c1_atlas`, 1.011 Positionsvertices und 1.434 Dreiecke. Der Axis-C2-Datensatz enthält den Mesh-Knoten „Axis (C2)“, `bone_id: c2`, 1.793 Positionsvertices und 2.754 Dreiecke. Diese Zahlen beschreiben die Dateigeometrie, nicht eine klinische oder morphometrische Validierung. Die Organ-Karten sind Lerntexte und keine 3D-Organmodelle. Vollständige Organe, Weichteile, Haut-/Muskelschichten, Blutgefäße, Nerven, vollständige erwachsene männliche/weibliche Profile und altersgerechte Kinder-/Säuglingsmodelle sind nicht freigegeben.

`models/manifest.json` und `models/sources.json` fehlen weiterhin. Die kanonischen Hilfsmodule unter `models/` sind deshalb noch kein nachgewiesener vollständiger Atlas-Loader. Vor einer Erweiterung sind Datenursprung, Lizenz/Attribution, Mesh-Zuordnung, Koordinaten, Speicherverhalten und fachliche Inhalte asset- und profilgenau zu prüfen.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: genau eine Script-Einbindung, eine Runtime-Implementierung, Modellpfade und Arztbuch-Kompatibilität.
- `scripts/test-anatomy-model-catalog-paths.mjs`: alle 12 im Viewer angebotenen lokalen Pfade und ehrliche Profilgrenzen.
- `scripts/test-anatomy-glb-asset.mjs`: Schädel, Atlas (C1) und Axis (C2), tatsächliche Binärdateien, GLB-2.0-Header, Chunk-Grenzen, eingebettete Buffer, Mesh-Knoten, Position-Accessoren und exakte Vertex-/Dreieckszahlen.
- `scripts/test-anatomy-app-browser.mjs`: Start in der HalDo-Haupt-Shell, sichtbare Schädel-, Atlas-(C1)- und Axis-(C2)-Meshes, nicht-leere Laufzeit-Geometriezahlen, echte Raycaster-Auswahl aller drei Strukturen, Modellwechsel, ungültiger GLB-Import und Wiederherstellung.
- `.github/workflows/validate-anatomy-viewer.yml`: führt die statischen Prüfungen und den Chromium-Browsertest auf dem Arbeits-Branch sowie bei einem späteren Pull Request aus.

## Human Atlas und Binäradapter

Der aktive Viewer bleibt beim bestehenden GLB-Pfad über `THREE.GLTFLoader`. Das ist bewusst getrennt vom gepackten Human-Atlas-Datenformat des externen Projekts `slorksmo/Human-Atlas`. Dessen Manifest-/Chunk-Schema wurde nicht als HalDo-Format ausgegeben und wird nicht vom GLB-Viewer verwendet. Ein zuvor angelegter, nicht anhand des Original-Decoders verifizierter Binäradapter wurde deshalb wieder entfernt.

**Aktueller Abnahmestatus:** Schädel, Atlas (C1) und Axis (C2) sind auf dem Feature-Branch erfolgreich geladen, in WebGL sichtbar und als reale Meshes per Mausklick auswählbar. Das ist die begrenzte technische Abnahme dreier einzeln geladener Knochen, keine Freigabe einer vollständigen Anatomie-Anwendung. Die restlichen Katalogeinträge sowie die räumliche Registrierung und Zusammensetzung einer vollständigen Wirbelsäule sind noch nicht abgenommen. Die Änderung bleibt auf dem Feature-Branch und wurde nicht nach `main` übernommen.
