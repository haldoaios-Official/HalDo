# HalDo 3D Anatomie Pro Max

## Kanonische Laufzeit

- Eine aktive Implementierung: `HalDo/apps/anatomy/haldo-anatomy.js`.
- `index.html` bindet diese Runtime genau einmal als klassisches Script ein. Der Launcher öffnet den eigenständigen 3D-Anatomie-Tab; der vorhandene Arztbuch-Einstieg bleibt kompatibel.
- Die GLB-Assets bleiben an ihren vorhandenen Pfaden unter `models/`; keine Kopien und keine erfundenen Modellpfade.
- Der Viewer verwendet den vorhandenen `THREE.GLTFLoader` einschließlich Draco-Decoder, prüft reale Mesh-Geometrie und erlaubt Raycaster-Auswahl.

## Nachgewiesene Originaldateien

Der Viewer-Katalog enthält 35 vorhandene GLB-Pfade: den Schädel, acht weibliche Einzeldateien (C1–C7 und Coccyx) sowie die 26 männlichen Knochen der Wirbelsäule. Die 26 männlichen Wirbel-/Sakraldateien sind durch GLB-Binärprüfung und Quellraum-Audit geprüft; der Schädel ist ebenfalls binär geprüft. Die acht weiblichen Einzeldateien sind bisher nur auf Pfadvorhandensein geprüft und nicht als browser-abgenommene Modelle zu verstehen.

### 26 Knochen der männlichen Wirbelsäule

| Abschnitt | Strukturen |
|---|---|
| Halswirbelsäule | Atlas (C1), Axis (C2), C3–C7 |
| Brustwirbelsäule | T1–T12 |
| Lendenwirbelsäule | L1–L5 |
| Unteres Ende | Sacrum und Coccyx |

Die Einzeldateien sind über den Modellwähler ladbar. Chromium prüft gezielt reale Einzelmodelle aus der Hals-, Brust- und Lendenregion sowie Sacrum und Coccyx mit den exakten Laufzeit-Vertex-/Dreieckszahlen und tatsächlicher Raycaster-Auswahl.

## Gemeinsame C1–Coccyx-Quellraum-Vorschau

Die Anwendung besitzt die Aktion **„Wirbelsäule C1–Coccyx gemeinsam laden“**. Sie lädt 26 originale GLB-Dateien als 26 separat benannte Meshes in eine gemeinsame Three.js-Gruppe.

- C1–C7, T1–T12, L1–L5, Sacrum und Coccyx werden exakt einmal und in dieser Reihenfolge geladen.
- Alle 26 GLBs haben denselben Generator (`Osteo3D Open3Dmodel extractor`), passende `bone_id`-Metadaten und keine individuellen Matrix-/Translation-/Rotation-/Scale-Node-Transforms.
- Die Positions-Accessor-Bounds sind nicht leer, um dieselbe laterale Mittelebene zentriert und folgen entlang der Y-Achse streng absteigend von C1 nach Coccyx.
- Die gemeinsame Gruppe enthält **26 Meshes, 37.269 Vertices und 56.396 Dreiecke**. Die Ansicht wird mit genau einer globalen Kamerapassung skaliert und zentriert. Es werden keine individuellen Knochenverschiebungen oder -drehungen erfunden.
- Raycaster-Picking prüft die reale Auswahl innerhalb der gemeinsamen Gruppe. Der Browser-Test prüft außerdem einzelne Originalmodelle aus den oberen und unteren Abschnitten.

**Fachliche Grenze:** Der Quellraum-Audit belegt kompatible Export-, Koordinaten- und Transform-Konventionen der 26 Dateien. Er beweist weder korrekten Gelenkflächenkontakt noch anatomische Passform, Bandscheiben-/Bandgeometrie oder klinische Validität. Die Vorschau enthält knöcherne Einzel-Meshes; Bandscheiben, Bänder, Gelenkknorpel, Nerven, Gefäße, Organe und Weichteile sind nicht enthalten. Sie ist daher keine vollständige medizinische Wirbelsäulen-Simulation und keine vollständige menschliche Anatomie.

## Geometrieinventar der Wirbelsäule

Die tatsächlichen Laufzeit-Zahlen werden aus den GLB-Position-Accessoren und Indexdaten geprüft. Die statischen Integritätsprüfungen lesen die GLB-Header, JSON-/BIN-Chunks, Buffergrenzen, Mesh-Knoten, Bone-IDs, Vertex-Accessoren und Dreiecksprimitive. Die Browser-Abnahme prüft zusätzlich WebGL-Rendering und reale Klick-Auswahl.

Gesamtbestand der 26 Knochen: **37.269 Vertices und 56.396 Dreiecke**. Die Werte werden gegen die originalen GLB-Dateien getestet; sie sind keine geschätzten Modellnamen oder Platzhalter.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: genau eine Script-Einbindung, eine Runtime-Implementierung, Launcher- und Kompatibilitätswege.
- `scripts/test-anatomy-model-catalog-paths.mjs`: alle 35 im Viewer angebotenen lokalen Pfade und ehrliche Profilgrenzen.
- `scripts/test-anatomy-glb-asset.mjs`: Schädel plus alle 26 Wirbelsäulen-Dateien; GLB-2.0-Header, Chunk-Grenzen, eingebettete Buffer, Mesh-Knoten, Position-Accessoren, Bone-IDs und exakte Vertex-/Dreieckszahlen.
- `scripts/test-anatomy-spatial-registration.mjs`: gemeinsame Exportpipeline, Identitätstransforms, Bone-IDs, nicht-degenerierte Bounds, gemeinsame laterale Mittelebene und monotone C1–Coccyx-Reihenfolge.
- `scripts/test-anatomy-app-browser.mjs`: Haupt-Shell/Launcher, Schädel und einzelne Wirbel aus oberen und unteren Abschnitten, WebGL-Rendering, Raycaster-Auswahl, gemeinsame 26-Mesh-Wirbelsäule, Modellwechsel, ungültiger GLB-Import und Wiederherstellung.
- `.github/workflows/validate-anatomy-viewer.yml`: führt alle statischen Prüfungen und den echten Chromium-/WebGL-Browsertest aus und stellt die geprüfte C1–Coccyx-Vorschau als CI-Artefakt bereit.

## Bewusste Produktgrenzen

- Die 35 Katalogeinträge sind keine 35 fertig abgenommenen Körperprofile.
- Die 26 männlichen Wirbelsäulen-Knochen sind ein zusammenhängender Quellraum-Bestand einzelner Meshes; Gelenkflächenkontakt und klinische Passform sind nicht freigegeben.
- Die acht weiblichen Einzeldateien sind bisher nicht browser-abgenommen.
- Organkarten sind aktuell Lerntexte, keine 3D-Organmodelle.
- Vollständige Organe, Weichteile, Haut-/Muskelschichten, Blutgefäße, Nerven, vollständige erwachsene männliche/weibliche Körperprofile und altersgerechte Kinder-/Säuglingsmodelle sind nicht freigegeben.
- `models/manifest.json` und `models/sources.json` fehlen weiterhin. Die Hilfsmodule unter `models/` sind deshalb noch kein nachgewiesener vollständiger Atlas-Loader. Datenursprung, Lizenz/Attribution, Mesh-Zuordnung, Gelenkbezüge und klinische Eignung müssen asset- und profilgenau geprüft werden.

## Human Atlas und Binäradapter

Der aktive Viewer bleibt beim vorhandenen GLB-Pfad über `THREE.GLTFLoader`. Das gepackte Datenformat des externen Projekts `slorksmo/Human-Atlas` ist davon getrennt. Dessen tatsächliches Manifest-/Chunk-Schema wurde nicht als HalDo-Format ausgegeben. Ein vorheriger, nicht anhand des Original-Decoders verifizierter Binäradapter wurde entfernt.

**Aktueller Freigabestatus:** Die 26 Wirbelsäulen-GLBs haben den Quellraum-Audit bestanden. [GitHub Actions #92](https://github.com/haldoaios-Official/HalDo/actions/runs/47443560479) ist erfolgreich: Die 26-Mesh-Gruppe wurde in Chromium geladen, sichtbar dargestellt und per Raycaster-Auswahl geprüft; T4, L1, Sacrum und Coccyx wurden zusätzlich einzeln geladen und ausgewählt. Die statischen 27/27 GLB-Prüfungen, der 26er Quellraum-Audit, Launcher-/Katalogprüfungen und der Browserlauf sind durchgelaufen. Das ist eine technische Abnahme der knöchernen Quellraum-Vorschau, keine klinische Gelenkvalidierung und keine Freigabe der vollständigen Anatomie-Anwendung. Diese Arbeit liegt auf `feature/human-atlas-packed-adapter`, nicht auf `main`, und ist noch nicht auf dem Live-Auftritt freigegeben.
