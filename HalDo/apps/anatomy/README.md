# HalDo 3D Anatomie Pro Max

## Kanonische Laufzeit

- Eine aktive Implementierung: `HalDo/apps/anatomy/haldo-anatomy.js`.
- `index.html` bindet diese Runtime einmalig als klassisches Script ein. Der Launcher öffnet den eigenständigen 3D-Anatomie-Tab; der vorhandene Arztbuch-Einstieg bleibt kompatibel.
- Die GLB-Assets bleiben an ihren vorhandenen Pfaden unter `models/`; keine Kopien und keine erfundenen Modellpfade.
- Der Viewer verwendet den vorhandenen `THREE.GLTFLoader` einschließlich Draco-Decoder, prüft reale Mesh-Geometrie und erlaubt Raycaster-Auswahl.

## Nachgewiesene Einzelmodelle

Der Katalog im Viewer enthält 19 Einträge. Elf Originaldateien sind durch GLB-Binärprüfung und Chromium-Browserabnahme gelaufen:

| Struktur | Datei | Vertices | Dreiecke |
|---|---|---:|---:|
| Schädel | `models/adult_male/adult_female/skull.glb` | 97.880 | 188.871 |
| Atlas (C1) | `models/adult_male/c1_atlas.glb` | 1.011 | 1.434 |
| Axis (C2) | `models/adult_male/c2.glb` | 1.793 | 2.754 |
| C3 | `models/adult_male/c3.glb` | 1.589 | 2.382 |
| C4 | `models/adult_male/c4.glb` | 1.708 | 2.474 |
| C5 | `models/adult_male/c5.glb` | 1.603 | 2.402 |
| C6 | `models/adult_male/c6.glb` | 1.449 | 2.196 |
| C7 | `models/adult_male/c7.glb` | 1.268 | 1.904 |
| T1 | `models/adult_male/t1.glb` | 1.104 | 1.670 |
| T2 | `models/adult_male/t2.glb` | 1.279 | 1.946 |
| T3 | `models/adult_male/t3.glb` | 1.301 | 1.964 |

Jedes dieser Modelle wird als echte GLB-Geometrie geladen und per Mausklick über den Raycaster ausgewählt. Der Browser-Test prüft die konkreten Laufzeit-Zahlen, nicht nur Dateinamen oder Katalogeinträge.

Die übrigen acht Auswahlpfade (die separat abgelegten weiblichen C1–C7-Dateien und Coccyx) sind bislang nur auf lokales Vorhandensein geprüft. Sie gelten nicht als browser-abgenommen.

## C1–T3: gemeinsame Quellraum-Vorschau

Die Anwendung besitzt jetzt eine Schaltfläche **„C1–T3 Segment gemeinsam laden“**. Sie lädt zehn originale GLB-Dateien als zehn einzelne Meshes in eine gemeinsame Three.js-Gruppe.

- Es werden keine individuellen Verschiebungen, Drehungen oder Skalierungen für einzelne Wirbel erfunden.
- Die GLB-Knoten der zehn Quelldateien besitzen keine lokalen Matrix-/Translation-/Rotation-/Scale-Transforms.
- Alle zehn Dateien haben denselben GLB-Generator (`Osteo3D Open3Dmodel extractor`) und passende `bone_id`-Metadaten.
- Die Position-Accessor-Bounds sind nicht leer, um dieselbe laterale Mittelebene zentriert und folgen entlang der Y-Achse der Reihenfolge C1 → T3.
- Die Gruppe enthält zehn Meshes, insgesamt **14.105 Vertices und 21.126 Dreiecke**. Die Ansicht wird mit genau einer globalen Kamerapassung skaliert und zentriert; die Relationen innerhalb der Gruppe bleiben erhalten.
- Auch in der gemeinsamen Vorschau kann ein tatsächliches Mesh per Raycaster angeklickt und markiert werden.

**Grenze des Nachweises:** Der Quellraum-Audit belegt kompatible Koordinaten- und Transform-Konventionen der zehn Dateien. Er beweist weder korrekten Gelenkflächenkontakt noch anatomische oder klinische Validität. Die Vorschau ist ein partielles C1–T3-Modell, keine komplette Wirbelsäule. T4–T12, L1–L5, Sacrum und ein vollständiger Becken-/Ganzkörperverbund sind nicht enthalten.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: genau eine Script-Einbindung, eine Runtime-Implementierung, Launcher- und Kompatibilitätswege.
- `scripts/test-anatomy-model-catalog-paths.mjs`: 19 lokale Viewer-Pfade und ehrliche Profilgrenzen.
- `scripts/test-anatomy-glb-asset.mjs`: elf GLB-Dateien; GLB-2.0-Header, Chunk-Grenzen, eingebettete Buffer, Mesh-Knoten, Position-Accessoren, Bone-IDs sowie exakte Vertex-/Dreieckszahlen.
- `scripts/test-anatomy-spatial-registration.mjs`: gemeinsame Exportpipeline, Identitätstransforms, Bone-IDs, nicht-degenerierte Bounds, gemeinsame laterale Mittelebene und monotone C1–T3-Reihenfolge.
- `scripts/test-anatomy-app-browser.mjs`: Haupt-Shell/Launcher, WebGL-Ladevorgang, sichtbare und einzeln auswählbare Schädel-/C1–C7-/T1–T3-Meshes, gemeinsamer C1–T3-Aufbau, Modellwechsel, ungültiger GLB-Import und Wiederherstellung.
- `.github/workflows/validate-anatomy-viewer.yml`: führt alle statischen Prüfungen und den echten Chromium-/WebGL-Browsertest aus und stellt die geprüfte C1–T3-Vorschau als CI-Artefakt bereit.

## Bewusste Produktgrenzen

- Die 19 Katalogeinträge sind keine 19 fertig abgenommenen Körperprofile.
- Organkarten sind aktuell Lerntexte, keine 3D-Organmodelle.
- Vollständige Organe, Weichteile, Haut-/Muskelschichten, Blutgefäße, Nerven, vollständige erwachsene männliche/weibliche Körperprofile und altersgerechte Kinder-/Säuglingsmodelle sind nicht freigegeben.
- `models/manifest.json` und `models/sources.json` fehlen weiterhin. Die Hilfsmodule unter `models/` sind deshalb noch kein nachgewiesener vollständiger Atlas-Loader. Datenursprung, Lizenz/Attribution, Mesh-Zuordnung, Gelenkbezüge und klinische Eignung müssen asset- und profilgenau geprüft werden.

## Human Atlas und Binäradapter

Der aktive Viewer bleibt beim vorhandenen GLB-Pfad über `THREE.GLTFLoader`. Das gepackte Datenformat des externen Projekts `slorksmo/Human-Atlas` ist davon getrennt. Dessen tatsächliches Manifest-/Chunk-Schema wurde nicht als HalDo-Format ausgegeben. Ein vorheriger, nicht anhand des Original-Decoders verifizierter Binäradapter wurde entfernt.

**Aktueller Freigabestatus:** Die elf Einzelmodelle und die C1–T3-Quellraum-Vorschau sind auf dem Feature-Branch technisch abnehmbar, sobald der vollständige aktuelle CI-Lauf einschließlich Screenshot-Artefakt grün ist. Das ist keine Freigabe einer vollständigen Anatomie-Anwendung. Diese Arbeit ist nicht nach `main` übernommen und nicht auf dem Live-Auftritt freigegeben.
