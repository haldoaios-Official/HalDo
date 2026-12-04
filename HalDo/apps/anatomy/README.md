# HalDo 3D Anatomie Pro Max

## Kanonische Laufzeit

- Eine aktive Implementierung: `HalDo/apps/anatomy/haldo-anatomy.js`.
- `index.html` bindet diese Runtime genau einmal als klassisches Script ein. Der Launcher öffnet den eigenständigen 3D-Anatomie-Tab; der vorhandene Arztbuch-Einstieg bleibt kompatibel.
- Die GLB-Assets bleiben an ihren vorhandenen Pfaden unter `models/`; keine Kopien und keine erfundenen Modellpfade.
- Der Viewer verwendet den vorhandenen `THREE.GLTFLoader` einschließlich Draco-Decoder, prüft reale Mesh-Geometrie und erlaubt Raycaster-Auswahl.
- Die Viewer-Toolbar nutzt drei gleich breite Grid-Spalten mit begrenzten Elementbreiten. Damit überlappen „Ansicht zurücksetzen“ und „Vollbild“ nicht; der Browser-Test prüft den tatsächlichen Mittelpunkt-Hit des Reset-Buttons und alle Mesh-Klicks auf dem WebGL-Canvas.

## Nachgewiesene Originaldateien

Der Viewer-Katalog enthält 35 vorhandene GLB-Pfade: den Schädel, acht weibliche Einzeldateien (C1–C7 und Coccyx) sowie die 26 männlichen Knochen der Wirbelsäule. Zusätzlich lädt die Thorax-Aktion 24 Rippen-GLBs und ein Brustbein-GLB mit zwei Meshes. Die Schädel- und 26 männlichen Wirbelsäulen-Dateien bestehen die GLB-Binärprüfung; die Thorax-Dateien bestehen ihre eigene Quelltransform-Prüfung. Die acht weiblichen Einzeldateien sind bisher nur auf Pfadvorhandensein geprüft und nicht als browser-abgenommene Modelle zu verstehen.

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
- Raycaster-Picking wählt reale Meshes innerhalb der gemeinsamen Gruppe. Der Browser-Test bestätigt Treffer in der Hals-, Brust-, Lenden- sowie Sakral-/Steißbeinregion.

**Fachliche Grenze:** Der Quellraum-Audit belegt kompatible Export-, Koordinaten- und Transform-Konventionen der 26 Dateien. Er beweist weder korrekten Gelenkflächenkontakt noch anatomische Passform, Bandscheiben-/Bandgeometrie oder klinische Validität. Die Vorschau enthält knöcherne Einzel-Meshes; Bandscheiben, Bänder, Gelenkknorpel, Nerven, Gefäße, Organe und Weichteile sind nicht enthalten. Sie ist daher keine vollständige medizinische Wirbelsäulen-Simulation und keine vollständige menschliche Anatomie.

## Gemeinsame Thorax-Quellraum-Vorschau

Die Aktion **„Brustkorb: 24 Rippen + Brustbein laden“** lädt 25 originale GLB-Dateien in eine gemeinsame Three.js-Gruppe mit 26 separat auswählbaren Meshes.

- Alle zwölf rechten Rippen bleiben ungespiegelt; alle zwölf linken Rippen behalten die in ihren Original-GLBs gespeicherte X-Spiegelung `[-1, 1, 1]`.
- Die zwölf Rippenpaare bleiben einzeln benannt und auswählbar. Das Brustbein bleibt in zwei Meshes getrennt: **Körper** und **Handgriff (Manubrium)**.
- Der zusammengesetzte Thorax enthält **26 Meshes, 9.768 Vertices und 15.130 Dreiecke**.
- Die statische Prüfung vergleicht die linken und rechten Original-Accessor-Daten vor der Spiegelung, kontrolliert die resultierenden X-Seiten, die Y-Reihenfolge der zwölf Rippenstufen und die Mittellage des Brustbeins.
- Der Browser-Test lädt die Gruppe sichtbar in WebGL und wählt per Raycaster mindestens eine linke Rippe, eine rechte Rippe und ein Brustbein-Mesh getrennt aus.

**Fachliche Grenze:** Der Thorax-Audit bestätigt die originalen Spiegel-Transforms und die Kompatibilität der Quell-Bounds. Er beweist keinen korrekten Rippen-Wirbel-Gelenkkontakt, keine Knorpelverbindung und keine klinische Passform. Rippenknorpel, Bänder und Gelenkflächen sind nicht als vollständige Modelle enthalten.

## Gemeinsames Rumpf-Knochengerüst: Wirbelsäule + Brustkorb

Die Anwendung besitzt die zusätzliche Aktion **„Wirbelsäule + Brustkorb gemeinsam laden (52 Meshes)“**. Sie lädt 51 Original-GLBs in eine gemeinsame Three.js-Gruppe:

- 26 originale Wirbelsäulen-Dateien (C1–C7, T1–T12, L1–L5, Sacrum und Coccyx)
- 24 originale Rippen-Dateien (12 rechte und 12 linke Rippen)
- 1 Sternum-Datei mit zwei getrennten Meshes (Körper und Handgriff)

Die Gruppe enthält **52 einzeln benannte und auswählbare Meshes, 47.037 Vertices und 71.526 Dreiecke**. Die Browser-Abnahme lädt die 51 Dateien in einer Gruppe, kontrolliert die 26er Wirbelsäulen-Reihenfolge, beide Brustbein-Teile, alle zwölf nativen linken X-Spiegelungen und die tatsächliche Raycaster-Auswahl eines Meshes in der Gesamtgruppe. Die Darstellung verwendet nur eine globale Kamerapassung; sie verschiebt oder rotiert keine einzelnen Knochen.

### Quellraum-Abgleich zwischen Rippen und Brustwirbeln

`scripts/test-anatomy-torso-registration.mjs` prüft die zwölf nummerierten Rippenpaare zusammen mit T1–T12:

- Alle 37 Dateien (12 Brustwirbel, 24 Rippen und Sternum) stammen aus demselben `Osteo3D Open3Dmodel extractor`-Exporter.
- Jede rechte Rippe teilt einen nicht-leeren Quell-Y-Bereich mit dem gleich nummerierten Brustwirbel.
- Die Quell-X-Bounds der Brustwirbel und des Sternums bleiben auf der Mittellinie zentriert. Die rechten Rippen bleiben auf ihrer originalen Seite; die linken behalten ihre native Spiegelung `[-1, 1, 1]`.
- Die zwei Sternum-Meshes bleiben getrennt. Ihre Quell-Z-Bounds liegen vor den T1–T12-Wirbelkörper-Bounds.

**Wichtige Grenze:** Diese Tests belegen eine gemeinsame Export- und Quellraum-Konvention, nicht den exakten Kontakt von Rippenköpfchen und Wirbelgelenken, keine Gelenkflächenpassung, keine Knorpel-/Bandverbindungen und keine klinische Validität. Die Baugruppe ist ein überprüftes knöchernes Quellraum-Modell, keine vollständige Thorax-Biomechanik.

### Warum der Schädel separat bleibt

Die beiden Schädel-Dateien im Repository sind noch nicht in derselben nachgewiesenen Quellraum-Registrierung wie die Osteo3D-Wirbelsäulen- und Thoraxdateien:

- `models/adult_male/skull.glb`: Exporter `Adobe Substance 3D Stager`.
- `models/adult_male/adult_female/skull.glb`: Exporter `Khronos glTF Blender I/O v5.2.40` mit eigener Node-Skalierung und -Translation.

Sie sind als eigenständige GLB-Modelle ladbar, werden aber nicht mit einem erfundenen Versatz an C1 angefügt. Für einen gemeinsamen Kopf-Rumpf-Aufbau fehlen noch verifizierte korrespondierende anatomische Landmarken und eine reproduzierbare Transform-Registrierung.

## Geometrieinventar

| Bestand | Meshes | Vertices | Dreiecke |
|---|---:|---:|---:|
| Schädel (einzeln) | 1 | 97.880 | 188.871 |
| Wirbelsäule C1–Coccyx | 26 | 37.269 | 56.396 |
| Thorax: 24 Rippen + Brustbein | 26 | 9.768 | 15.130 |
| Gemeinsame Wirbelsäule + Thorax | 52 | 47.037 | 71.526 |

Die Werte werden aus den tatsächlichen GLB-Position-Accessoren und Indexdaten geprüft. Die statischen Integritätsprüfungen lesen GLB-Header, JSON-/BIN-Chunks, Buffergrenzen, Mesh-Knoten, Bone-IDs, Vertex-Accessoren und Dreiecksprimitive. Die Browser-Abnahme prüft zusätzlich WebGL-Rendering und reale Klick-Auswahl.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: genau eine Script-Einbindung, eine Runtime-Implementierung, Launcher- und Kompatibilitätswege.
- `scripts/test-anatomy-model-catalog-paths.mjs`: alle 35 im Viewer angebotenen lokalen Pfade und ehrliche Profilgrenzen.
- `scripts/test-anatomy-glb-asset.mjs`: Schädel plus alle 26 Wirbelsäulen-Dateien; GLB-2.0-Header, Chunk-Grenzen, eingebettete Buffer, Mesh-Knoten, Position-Accessoren, Bone-IDs und exakte Vertex-/Dreieckszahlen.
- `scripts/test-anatomy-spatial-registration.mjs`: gemeinsame Exportpipeline, Identitätstransforms, Bone-IDs, nicht-degenerierte Bounds, gemeinsame laterale Mittelebene und monotone C1–Coccyx-Reihenfolge.
- `scripts/test-anatomy-thorax-registration.mjs`: 24 Rippen und zwei Brustbein-Meshes; Original-X-Spiegelung, links/rechts Bounds, Y-Reihenfolge und Mittellage.
- `scripts/test-anatomy-torso-registration.mjs`: gemeinsamer Quellraum von T1–T12, 24 Rippen und Sternum; 12/12 passende Y-Intervall-Überlappungen, identischer GLB-Exporter, Mittellinie, Sternum-Z-Lage und native X-Spiegelung.
- `scripts/test-anatomy-app-browser.mjs`: Haupt-Shell/Launcher, Schädel und einzelne Wirbel, WebGL-Rendering, Raycaster-Auswahl, gemeinsame 26-Mesh-Wirbelsäule, 26-Mesh-Thorax, kombinierte 52-Mesh-Rumpfgruppe, Reset-/Toolbar-Treffer, Modellwechsel, ungültiger GLB-Import und Wiederherstellung.
- `.github/workflows/validate-anatomy-viewer.yml`: führt alle statischen Prüfungen und den echten Chromium-/WebGL-Browsertest aus und stellt die geprüften C1–Coccyx-, Thorax- und gemeinsamen Rumpf-Vorschauen als CI-Artefakte bereit.

## Bewusste Produktgrenzen

- Die 35 Katalogeinträge sind keine 35 fertig abgenommenen Körperprofile.
- Die 26 männlichen Wirbelsäulen-Knochen sind ein zusammenhängender Quellraum-Bestand einzelner Meshes; Gelenkflächenkontakt und klinische Passform sind nicht freigegeben.
- Die acht weiblichen Einzeldateien sind bisher nicht browser-abgenommen.
- Organkarten sind aktuell Lerntexte, keine 3D-Organmodelle.
- Vollständige Organe, Weichteile, Haut-/Muskelschichten, Blutgefäße, Nerven, vollständige erwachsene männliche/weibliche Körperprofile und altersgerechte Kinder-/Säuglingsmodelle sind nicht freigegeben.
- `models/manifest.json` und `models/sources.json` fehlen weiterhin. Die Hilfsmodule unter `models/` sind deshalb noch kein nachgewiesener vollständiger Atlas-Loader. Datenursprung, Lizenz/Attribution, Mesh-Zuordnung, Gelenkbezüge und klinische Eignung müssen asset- und profilgenau geprüft werden.

## Human Atlas und Binäradapter

Der aktive Viewer bleibt beim vorhandenen GLB-Pfad über `THREE.GLTFLoader`. Das gepackte Datenformat des externen Projekts `slorksmo/Human-Atlas` ist davon getrennt. Dessen tatsächliches Manifest-/Chunk-Schema wurde nicht als HalDo-Format ausgegeben. Ein vorheriger, nicht anhand des Original-Decoders verifizierter Binäradapter wurde entfernt.

**Aktueller Abnahmestatus (05.12.2026):** [GitHub Actions #119](https://github.com/haldoaios-Official/HalDo/actions/runs/47449828085) ist vollständig erfolgreich. Die Launcher-, Katalog-, GLB-Binär-, Wirbelsäulen-, Thorax- und gemeinsame T1–T12/Rippen-Quellraum-Prüfung bestehen. Chromium hat den Schädel sowie einzelne Wirbel (C1, C2, C3–C7, T1–T4, L1, Sacrum und Coccyx) geladen und per Raycaster ausgewählt. Die gemeinsame Wirbelsäule wurde mit 26 Meshes, 37.269 Vertices und 56.396 Dreiecken sichtbar gerendert. Der Thorax wurde mit 26 Meshes, 9.768 Vertices und 15.130 Dreiecken sichtbar gerendert; linke Rippe, rechte Rippe und Brustbein wurden getrennt ausgewählt. **Die neue gemeinsame Rumpfgruppe wurde aus 51 Original-GLB-Dateien als 52 Meshes mit 47.037 Vertices und 71.526 Dreiecken geladen und sichtbar dargestellt; der Browser hat darin ein echtes Mesh per Raycaster ausgewählt.** Fehlerhafter GLB-Import und Wiederherstellung des gültigen Schädels bestanden; keine ungefangenen Browserfehler.

Das ist eine technische Abnahme der geprüften knöchernen Meshes und Quellraum-Vorschauen, **keine klinische Validierung**, keine Gelenkflächenabnahme und keine Freigabe der vollständigen menschlichen Anatomie. Der Schädel bleibt wegen des noch nicht registrierten Quellrahmens separat; Becken, Extremitäten, Gelenkknorpel, Bänder, Organe und Weichteile sind nicht Teil der gemeinsamen Rumpfgruppe. Die Arbeit liegt auf `feature/human-atlas-packed-adapter`, nicht auf `main`; der Live-Auftritt ist dadurch noch nicht verändert.
