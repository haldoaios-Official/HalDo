# HalDo Human Atlas Adapter – Implementierungsstand

**Quellrevision:** `slorksmo/Human-Atlas@5bb5713aab18d7fe9380c3339eb09f173491ea06`  
**Status:** Decoder-Modul implementiert auf Feature-Branch; noch nicht in `main` integriert und noch kein echter Upstream-Binärchunk im Browser gerendert.

## Geprüfter Originalvertrag

Das Upstream-Manifest `public/models/atlas.json` enthält `version`, `parts`, `chunks`, `triangles`, `concepts` sowie optionale Quellen-/Profilfelder. Jedes Part enthält `id`, `name`, `conceptId`, `system`, `chunk`, Byte-Offsets für `positions`, `normals`, `indices`, Vertex-/Indexzahlen und Bounds. Ein Chunk enthält mindestens `url` und `bytes`; optionale gzip-Felder sind `gzip` und `gzipBytes`.

Die Originalszene interpretiert die drei Datenbereiche als:
- Positionen: `Float32Array(vertexCount * 3)`
- Normalen: `Int16Array(vertexCount * 3)`, als normalisierte Vertexattribute
- Indizes: `Uint32Array(indexCount)`

Es existiert im Originalprojekt kein separater Decoder: die Interpretation erfolgt in `app/scene.tsx`; `app/model-download.ts` behandelt HTTP-Fehler, optionale gzip-Dekompression und die erwartete Chunk-Länge.

## HalDo-Implementierung

Neu:
- `models/human-atlas-decoder.mjs`: frameworkfreier Decoder mit Manifestprüfung, Alignment-/Range-Prüfung, Konzept-/Part-ID-Prüfung, Finite-Positionsprüfung und Indexbereichsprüfung.
- `scripts/test-human-atlas-decoder.mjs`: Regressionstest für Manifestvertrag, Bytebereiche, Typed Arrays, falsche Chunk-Länge, fehlerhafte Offsets und ungültige Indizes.

## Erster Testkandidat

- Part: `FJ1252`
- Name: `Gingiva of upper jaw`
- Concept: `FMA59763`
- Chunk: `0`
- Offsets: Positionen `0`, Normalen `10596`, Indizes `15896`
- Vertices: `883`
- Indizes: `4272`

Der automatisierte Test verwendet die echten Upstream-Metadaten dieses Parts, aber einen synthetischen Testpuffer. Er beweist daher den Decodervertrag und die Extraktion, **nicht** die Echtheit oder visuelle Qualität der Upstream-Geometrie.

## Offene Abnahme vor main

1. Originalchunk `body-0.bin` aus der gepinnten Revision als Binärdatei beziehen und SHA-256 dokumentieren.
2. Decoder gegen den echten Chunk ausführen und Vertex-/Indexdaten prüfen.
3. Part `FJ1252` in einem isolierten Three.js-Testmesh rendern und Bounds/Orientierung kontrollieren.
4. Erst danach den Adapter an den HalDo-Viewer anschließen und Browser-/Fehlerfalltests ausführen.
5. Keine Änderung an der Haupt-Shell und keine Freigabe auf `main`, solange diese Schritte offen sind.
