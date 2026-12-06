# HalDo 3D Anatomie Pro Max

## Kanonische Laufzeitquelle

- Einzige aktive Implementierung: `haldo-anatomy.js`.
- Die Haupt-Shell `index.html` lädt diese Datei genau einmal synchron als klassisches Script am bisherigen Runtime-Slot. Das erhält Boot-Reihenfolge und globale HalDo-Abhängigkeiten.
- Der OS-Launcher verwendet `H.Anatomy3D.open3D()`; das bestehende Arztbuch behält den Kompatibilitätseinstieg `H.Arztbuch.open = H.Anatomy3D.open`. Das ist ein Übergang, keine Behauptung, Arztbuch sei bereits als separates App-Modul migriert.
- Die Modellpfade bleiben relativ zur Repository-/Pages-Wurzel unter `models/`; GLB-Dateien werden nicht dupliziert oder verschoben.

## Derzeit nachgewiesene Funktionen

- Direkter Start über den HalDo-Launcher und Öffnen des 3D-Anatomie-Tabs.
- Lokaler Modellkatalog mit 11 ausgewählten Halswirbel-/Wirbelsäulen-Knochenmodellen.
- GLB laden und im WebGL-Canvas darstellen; zwischen zwei lokalen Modellen wechseln.
- Ungültige lokale GLB-Dateien sichtbar ablehnen und anschließend ein gültiges Modell erneut laden.
- Maus-/Touch-basierte Viewer-Bedienung sowie Reset-/Vollbild-Steuerungen sind vorhanden; mobile und barrierefreie Abnahme bleibt offen.

## Bewusste Produktgrenzen

Die 11 ausgewählten Dateien sind einzelne Wirbelsäulen-Knochenmodelle, kein zusammenhängender menschlicher Ganzkörper. Die Organ-Karten sind Lerntexte und keine 3D-Organmodelle. Vollständige Organe, Weichteile, Haut-/Muskelschichten, Blutgefäße, Nerven, vollständige erwachsene männliche/weibliche Profile und altersgerechte Kinder-/Säuglingsmodelle sind nicht freigegeben.

`models/manifest.json` und `models/sources.json` fehlen weiterhin. Die kanonischen Hilfsmodule unter `models/` sind deshalb noch kein nachgewiesener vollständiger Atlas-Loader. Vor einer Erweiterung sind Datenursprung, Lizenz/Attribution, Mesh-Zuordnung, Koordinaten, Speicherverhalten und fachliche Inhalte asset- und profilgenau zu prüfen.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: genau eine Script-Einbindung, eine Runtime-Implementierung, Modellpfade und Arztbuch-Kompatibilität.
- `scripts/test-anatomy-model-catalog-paths.mjs`: kanonische Modellpfade und ehrliche Profilgrenzen.
- `scripts/test-anatomy-app-browser.mjs`: Start, Teilumfang-Hinweise, Modellwechsel, ungültiger GLB-Import und Wiederherstellung.

## Human-Atlas adapter — first vertical slice (04.12.2026)

A HalDo-owned packed-binary adapter now exists at `human-atlas-adapter.js`. It is deliberately separate from the existing GLB/Meshopt loader and does not create a second viewer or launcher.

The adapter currently provides:
- manifest validation for part IDs, concept references, chunk indices, typed-array alignment, byte ranges, triangle counts, and finite XYZ bounds;
- raw/gzip chunk response decoding with exact decompressed byte-length checks;
- local asset URL resolution, manifest/chunk fetching, and loading of one selected anatomical part;
- zero-copy `Float32Array` positions, normalized `Int16Array` normals, `Uint32Array` indices, and an injected Three.js `BufferGeometry` factory;
- runtime checks for finite positions, in-range indices, and agreement between measured geometry bounds and manifest bounds.

The first pinned source fixture is BodyParts3D 4.0 part `FJ3176` / `FMA12519` (“Atlas”), extracted from source chunk 12 at source revision `5bb5713aab18d7fe9380c3339eb09f173491ea06`. It contains 1,114 vertices and 1,514 triangles. Its source attribution and CC BY 4.0 status travel with the fixture metadata.

The test `scripts/test-human-atlas-adapter.mjs` is wired into the inventory/anatomy GitHub Actions workflow. Until that CI run passes, the adapter is **implemented but not yet CI-verified**.

**Not yet integrated:** the main Anatomy runtime does not call this adapter; no complete atlas manifest or binary chunk set is copied into HalDo's production assets; no Three.js visual/browser/mobile acceptance has been performed. The fixture proves only one real mesh's decoding contract, not whole-body coverage or anatomical placement.

## Isolierte Human-Atlas-Struktur im bestehenden Viewer

Der Feature-Branch enthält inzwischen zusätzlich ein kleines lokales Testpaket unter `models/human-atlas/`: ein 38,220-Byte-Binärdatenausschnitt, ein Ein-Struktur-Manifest und eine Attribution direkt neben dem Asset. Es enthält ausschließlich den Atlas/C1-Wirbel `FJ3176` / `FMA12519`.

Die Schaltfläche **„Human-Atlas: einzelne C1-Struktur laden“** nutzt einen dynamischen Import des Adapters und lädt die Struktur in denselben bestehenden Three.js-Viewer. Beim Wechsel zurück auf ein GLB wird die Atlas-Geometrie freigegeben und durch das gewählte GLB ersetzt. Der bisherige GLB-Viewer bleibt der Standard und Fallback.

Der Browserregressionstest prüft nun den echten Datenweg bis in den sichtbaren vorhandenen WebGL-Canvas und kontrolliert die Mesh-ID, FMA-ID, Vertex-/Dreieckszahl sowie den deutlichen Einzelstruktur-Hinweis. **Dieser neue Browsernachweis ist noch ausstehend, bis GitHub Actions den aktualisierten Lauf abschließt.**
