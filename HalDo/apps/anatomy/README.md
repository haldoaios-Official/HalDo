# HalDo 3D Anatomie Pro Max

## Kanonische Laufzeitquelle

- Einzige aktive Implementierung: `haldo-anatomy.js`.
- Die Haupt-Shell `index.html` lädt diese Datei genau einmal synchron als klassisches Script am bisherigen Runtime-Slot. Das erhält Boot-Reihenfolge und globale HalDo-Abhängigkeiten.
- Der OS-Launcher verwendet `H.Anatomy3D.open3D()`; das bestehende Arztbuch behält den Kompatibilitätseinstieg `H.Arztbuch.open = H.Anatomy3D.open`. Das ist ein Übergang, keine Behauptung, Arztbuch sei bereits als separates App-Modul migriert.
- Die Modellpfade bleiben relativ zur Repository-/Pages-Wurzel unter `models/`; GLB-Dateien werden nicht dupliziert oder verschoben.

## Schädel und Halswirbel C1–C7 im Chromium-Browser abgenommen – 04.12.2026

- Der lokale Viewer-Katalog enthält 16 ausgewählte Knochen-GLB-Pfade. Der Katalogtest prüft, dass alle 16 referenzierten Dateien lokal vorhanden sind.
- Der erste Viewer-Eintrag ist der Schädel `models/adult_male/adult_female/skull.glb`.
- Für den männlichen Halswirbelabschnitt sind sieben einzelne GLBs aufgenommen: `models/adult_male/c1_atlas.glb` und `models/adult_male/c2.glb` bis `models/adult_male/c7.glb`.
- Die Auswahl zeigt sprechende Produktnamen: „Atlas (C1) · 1. Halswirbel“, „Axis (C2) · 2. Halswirbel“ und „C3“ bis „C7“ mit jeweiliger Halswirbelnummer.
- Der aktive Viewer lädt jedes ausgewählte GLB über den vorhandenen `THREE.GLTFLoader`, richtet die jeweilige Geometrie im Sichtfeld aus und meldet Erfolg erst nach Prüfung nicht-leerer Dreiecksgeometrie.
- Schädel sowie Atlas (C1) und Axis/C3/C4/C5/C6/C7 werden als einzelne Modelle geladen. Sie sind noch keine zusammengesetzte oder anatomisch registrierte 3D-Wirbelsäule.
- Die Laufzeit meldet Mesh-, Vertex- und Dreieckszahlen aus der tatsächlich geladenen Three.js-Szene.
- Raycaster-Picking wählt jedes der acht abgenommenen Meshes per echtem Mausklick aus und markiert es mit einer Bounding-Box. Die technischen GLB-Mesh-Namen der Wirbel werden aus den tatsächlichen GLTF-Knoten übernommen.
- Modellwechsel, ungültige lokale GLB-Dateien und anschließende Wiederherstellung werden im Browser-Test behandelt.
- Der Status-Overlay blockiert keine Mesh-Klicks mehr. Maus-/Touch-Bedienung sowie Reset-/Vollbild-Steuerungen sind vorhanden; mobile und barrierefreie Abnahme bleibt separat offen.
- Der kosmische Sonnen-Klick ist auf die eigentliche Cosmos-Canvas begrenzt; Pointer-Ereignisse in anderen App-Fenstern dürfen nicht mehr versehentlich den KI-Chat öffnen und den 3D-Viewer überdecken.

**Nachweis:** Der GitHub-Actions-Lauf [#59](https://github.com/haldoaios-Official/HalDo/actions/runs/47438752341) ist erfolgreich. Die GLB-Integritätsprüfung bestätigte acht Originaldateien: Schädel und C1–C7. Chromium lud und renderte jedes dieser acht Modelle, prüfte die tatsächlichen Geometriezahlen und wählte jedes Mesh über den Raycaster aus. Zusätzlich wurden Modellwechsel, ungültiger GLB-Import und Wiederherstellung geprüft. Ergebnis: 15/15 Browserprüfungen bestanden; keine ungefangenen Browserfehler.

## Verifizierte Geometrie der acht Dateien

| Struktur | GLB-Mesh-Knoten | Vertices | Dreiecke |
|---|---|---:|---:|
| Schädel | `skull` | 97.880 | 188.871 |
| Atlas (C1) | `Atlas (C1)` | 1.011 | 1.434 |
| Axis (C2) | `Axis (C2)` | 1.793 | 2.754 |
| C3 | `Cervical vertebrae (C3)` | 1.589 | 2.382 |
| C4 | `Cervical vertebrae (C4)` | 1.708 | 2.474 |
| C5 | `Cervical vertebrae (C5)` | 1.603 | 2.402 |
| C6 | `Cervical vertebrae (C6)` | 1.449 | 2.196 |
| C7 | `Cervical vertebrae (C7)` | 1.268 | 1.904 |

Diese Zahlen stammen aus den jeweiligen GLB-Position-Accessoren und Indexdaten. Sie belegen vorhandene Dreiecksgeometrie, nicht eine klinische, morphometrische oder medizinisch-fachliche Validierung.

## Bewusste Produktgrenzen

Die 16 ausgewählten Katalogeinträge verweisen auf einzelne Knochen-GLBs, nicht auf einen zusammenhängenden menschlichen Ganzkörper. Acht Modelle – Schädel und C1 bis C7 – sind einzeln im Browser abgenommen. Die übrigen acht Katalogdateien wurden bislang nur auf Dateivorhandensein geprüft, nicht auf vollständiges Rendern und Mesh-Auswahl in Chromium.

Die C1–C7-Modelle sind unabhängig ladbare Einzeldateien. Ein Zusammenfügen zu einer anatomisch korrekten Wirbelsäule benötigt eine zusätzliche Prüfung der Koordinatenräume, Orientierung, Maßstäbe und Gelenkbezüge; diese Registrierung ist noch nicht implementiert oder freigegeben. Die Organ-Karten sind Lerntexte und keine 3D-Organmodelle. Vollständige Organe, Weichteile, Haut-/Muskelschichten, Blutgefäße, Nerven, vollständige erwachsene männliche/weibliche Profile und altersgerechte Kinder-/Säuglingsmodelle sind nicht freigegeben.

`models/manifest.json` und `models/sources.json` fehlen weiterhin. Die kanonischen Hilfsmodule unter `models/` sind deshalb noch kein nachgewiesener vollständiger Atlas-Loader. Datenursprung, Lizenz/Attribution, Mesh-Zuordnung, Koordinaten, Speicherverhalten und fachliche Inhalte müssen vor einer weiteren Freigabe asset- und profilgenau geprüft werden.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: genau eine Script-Einbindung, eine Runtime-Implementierung, Modellpfade und Arztbuch-Kompatibilität.
- `scripts/test-anatomy-model-catalog-paths.mjs`: alle 16 im Viewer angebotenen lokalen Pfade und ehrliche Profilgrenzen.
- `scripts/test-anatomy-glb-asset.mjs`: Schädel und C1–C7; GLB-2.0-Header, Chunk-Grenzen, eingebettete Buffer, Mesh-Knoten, Position-Accessoren, Bone-IDs sowie exakte Vertex-/Dreieckszahlen.
- `scripts/test-anatomy-app-browser.mjs`: Start in der HalDo-Haupt-Shell, sichtbare Schädel- und C1–C7-Meshes, nicht-leere Laufzeit-Geometriezahlen, echte Raycaster-Auswahl aller acht Strukturen, Modellwechsel, ungültiger GLB-Import und Wiederherstellung.
- `.github/workflows/validate-anatomy-viewer.yml`: führt die statischen Prüfungen und den Chromium-Browsertest auf dem Arbeits-Branch sowie bei einem späteren Pull Request aus.

## Human Atlas und Binäradapter

Der aktive Viewer bleibt beim bestehenden GLB-Pfad über `THREE.GLTFLoader`. Das ist bewusst getrennt vom gepackten Human-Atlas-Datenformat des externen Projekts `slorksmo/Human-Atlas`. Dessen Manifest-/Chunk-Schema wurde nicht als HalDo-Format ausgegeben und wird nicht vom GLB-Viewer verwendet. Ein zuvor angelegter, nicht anhand des Original-Decoders verifizierter Binäradapter wurde deshalb wieder entfernt.

**Aktueller Abnahmestatus:** Schädel und Halswirbel C1–C7 sind auf dem Feature-Branch erfolgreich geladen, in WebGL sichtbar und als reale Meshes per Mausklick auswählbar. Das ist die begrenzte technische Abnahme von acht einzelnen Knochenmodellen, keine Freigabe einer vollständigen Anatomie-Anwendung oder einer zusammengesetzten Wirbelsäule. Die übrigen acht Katalogmodelle und die räumliche Registrierung bleiben offen. Die Änderungen wurden nicht nach `main` übernommen und sind nicht auf dem Live-Auftritt freigegeben.
