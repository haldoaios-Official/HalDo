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
- Experimenteller Becken-Quellraum-Inspektor: lädt linkes/rechtes Hüftbein, Kreuzbein und Steißbein aus dem adult-male GLB-Bestand gemeinsam. Die importierten Szenen bleiben in ihren vorhandenen Quelltransforms; nur die Kamera wird auf die gemeinsame Bounding-Box ausgerichtet. Das ist eine Sicht-/Quellraumprüfung, **keine anatomische Registrierung und keine Freigabe**. Landmarken, Gelenkflächen, Artikulation und unabhängige Vertex-Bounds bleiben offen.
- Experimentelles Landmarken-Werkzeug: zeigt zehn Arbeitskandidaten, aber aktuell ist ausschließlich die linke ASIS für die manuelle Aufnahme freigegeben. Der Export enthält echte Raycast-, Dreiecks-, baryzentrische und Kamera-/Viewport-Belege sowie Quell-Provenienz. Die linke Coxal-Datei ist laut ihrem GLB-eigenen JSON spiegelbildlich vom rechten Hüftbein abgeleitet und kein unabhängig beobachtetes linkes Präparat. Jeder Punkt bleibt `unreviewed`; es gibt keine anatomische Bestätigung und keine Registrierungsberechnung.

## Bewusste Produktgrenzen

Die 11 ausgewählten Dateien sind einzelne Wirbelsäulen-Knochenmodelle, kein zusammenhängender menschlicher Ganzkörper. Die Organ-Karten sind Lerntexte und keine 3D-Organmodelle. Vollständige Organe, Weichteile, Haut-/Muskelschichten, Blutgefäße, Nerven, vollständige erwachsene männliche/weibliche Profile und altersgerechte Kinder-/Säuglingsmodelle sind nicht freigegeben.

`models/manifest.json` und `models/sources.json` fehlen weiterhin. Die kanonischen Hilfsmodule unter `models/` sind deshalb noch kein nachgewiesener vollständiger Atlas-Loader. Vor einer Erweiterung sind Datenursprung, Lizenz/Attribution, Mesh-Zuordnung, Koordinaten, Speicherverhalten und fachliche Inhalte asset- und profilgenau zu prüfen.

## Verbindliche Tests

- `scripts/test-anatomy-app-launch.mjs`: genau eine Script-Einbindung, eine Runtime-Implementierung, Modellpfade und Arztbuch-Kompatibilität.
- `scripts/test-anatomy-model-catalog-paths.mjs`: kanonische Modellpfade und ehrliche Profilgrenzen.
- `scripts/test-anatomy-app-browser.mjs`: Start, Teilumfang-Hinweise, Modellwechsel, ungültiger GLB-Import und Wiederherstellung.
- `scripts/test-anatomy-source-space-region.mjs`: Quellpfade, Git-Blob-Referenzen, Quellraumstatus und Verbot individueller Mesh-Transformationen im Region-Inspektor.
  Der Test prüft außerdem die zehn manuell zuordenbaren Landmarkenkandidaten, die tatsächlichen Mesh-Raycasts und die ungeprüften Exportgrenzen.


## Landmarken-Export unabhängig prüfen

Ein späterer JSON-Entwurf aus einem **tatsächlich ausgeführten Mesh-Raycast** kann lokal geprüft werden:

`node scripts/validate-anatomy-landmark-export.mjs <echter-landmarken-export.json>`

Der Validator kontrolliert:
- die vier originalen GLB-Quelldateien gegen ihre gepinnten Git-Blob-SHA-IDs,
- Kandidat-zu-Mesh-Zuordnung und Spiegel-Provenienz,
- endliche Quell-/Meshkoordinaten, Meshmatrix, tatsächliche Dreiecksecken und baryzentrische Gewichte,
- Ray-Ursprung/-Richtung, Kamera-Pose und Viewport-Klick, 
- die numerische Konsistenz `meshMatrixWorld × meshLocalPosition = sourcePosition`,
- unverändert `unreviewed`, `not-registered`, `anatomicalApproval: false` und `transformComputed: false`.

Die numerische Matrixprüfung ist ausschließlich eine Datenkonsistenzprüfung; sie ist **keine anatomische Toleranz, keine Landmarkenbestätigung und keine Registrierung**. Der Validator erzeugt oder korrigiert keine Koordinaten. Ohne einen echten Export mit realen Mesh-Treffern gibt es keinen positiven Export-Nachweis. Die CI prüft daher nur die Ablehnungsgrenzen und verwendet ausdrücklich keine erfundenen Koordinaten-Fixtures.


## Fachliche Landmarken-Vorauswahl

Das versionierte Arbeitsprotokoll liegt unter `models/PELVIS_LANDMARK_PROTOCOL_2026-12-05.md`. Es trennt vier vorläufig definierte ASIS-/PSIS-Punktkandidaten von sechs Oberflächen-/Regionskandidaten, die noch keine reproduzierbare Einzelpunktdefinition besitzen und deshalb in der UI gesperrt sind. Die ASIS-/PSIS-Definitionen sind ausdrücklich vorläufig und müssen am konkreten menschlichen Original-Mesh fachlich bestätigt werden.

Der Export trägt jetzt die Protokoll-ID und je Punkt die Definitions-ID. Der unabhängige Validator akzeptiert nur die vier aktuell freigeschalteten Punktkandidaten und weist gesperrte Oberflächenregionen zurück. Das erzeugt weiterhin keine Koordinaten, keine anatomische Bestätigung und keine Registrierung.


## Aktueller Arbeitsschritt: linke ASIS

- Der aktive Kandidat ist ausschließlich `left_asis`; rechte ASIS, beide PSIS und die Flächenkandidaten bleiben bis zur Prüfung gesperrt.
- Die Punktdefinition folgt Reynolds, Snow & Young (1982), FAA AM-82-09, Appendix A: "Left Iliospinale, Summum 201–203". Der manuelle Klick ist eine vorläufige visuelle Annotation und kein automatischer Nachweis des osteometrischen Kontaktpunkts.
- **Wichtige Asset-Grenze:** `left_coxal.glb` enthält `mirrored_from_right: true`, den Kindknoten `Hip bone.r` und die Originalskalierung `[-1, 1, 1]`. Jeder Punkt aus diesem Mesh muss deshalb als spiegelbildlich vom rechten Hüftbein abgeleitet markiert bleiben. Es ist kein unabhängig beobachtetes linkes Präparat.
- Der Raycast-Export dokumentiert jetzt auch echte Dreieck-Vertexpositionen, baryzentrische Gewichte und Kamera-/Ray-/Viewport-Bezug. Der Validator prüft die Dreieckskonsistenz sowie die unveränderte Quell-Provenienz. Er erzeugt keine Koordinaten und bestätigt keine Anatomie.

Details und Quellen: `models/PELVIS_LANDMARK_PROTOCOL_2026-12-05.md`.


## Quellachsenprüfung und manuelle Sichtkontrolle

Der Becken-Quellraum bietet sechs Kameraansichten `+X/-X/+Y/-Y/+Z/-Z`. Diese Namen bezeichnen ausschließlich mathematische Achsen der ursprünglichen GLB-Quellkoordinaten; sie behaupten keine Zuordnung zu anterior/posterior, links/rechts oder superior/inferior. Die Ansichten ändern nur Kamera-Position und Kamera-Orientierung. Die Quell-Meshes und ihre Hierarchietransforms werden nicht bewegt.

Ein tatsächlich erfasster Raycast-Punkt kann als separater gelber Prüfmarker am exakten Trefferpunkt eingeblendet werden. Dieser Marker ist ein temporäres Szenen-Overlay, kein Bestandteil des GLB-Meshes und keine anatomische Bestätigung. Beim Modellwechsel bzw. beim Schließen des Viewers werden solche Overlay-Marker entfernt. Vor einer tatsächlichen Benutzererfassung bleibt der Markercount null; CI erzeugt keine Landmarkenpunkte.


## Separater fachlicher Review nach echter Erfassung

Der technische Mesh-Raycast und die fachliche Prüfung sind jetzt strikt getrennt. Der neue Review-Validator liegt in `scripts/validate-anatomy-landmark-review.mjs`; das Verfahren ist in `models/PELVIS_LANDMARK_REVIEW_PROTOCOL_2026-12-05.md` festgelegt.

Nach einem **echten** linken-ASIS-Klick wird zuerst der unveränderte Erfassungsexport geprüft:

```bash
node scripts/validate-anatomy-landmark-export.mjs <echter-export.json>
```

Danach kann ausschließlich aus diesem gültigen Export eine Review-Vorlage erzeugt werden. Der Generator übernimmt den echten Dateinamen, Capture-Zeitpunkt, Quell-Blob und SHA-256-Hash; ohne gültigen Export erzeugt er keine Vorlage:

```bash
node scripts/validate-anatomy-landmark-review.mjs --template <echter-export.json> <review-vorlage.json>
```

Eine fachkundige Person ergänzt Name und Qualifikation, beantwortet alle sechs Prüffragen, dokumentiert mindestens drei unterschiedliche Quellachsen und verweist auf mindestens drei echte PNG-/JPEG-/WebP-Screenshots mit ihren SHA-256-Hashes. Anschließend wird das Review-Paket lokal geprüft:

```bash
node scripts/validate-anatomy-landmark-review.mjs <echter-export.json> <review.json> <evidence-verzeichnis>
```

Der Review-Validator prüft Capture-Bindung, Protokollversion, Prüffragen, Screenshot-Dateien, Hashes, Bildsignaturen und sichere Evidence-Pfade einschließlich symbolischer Links. Er prüft **nicht** die Identität, Berufszulassung oder tatsächliche Kompetenz der eingetragenen Person und kann die inhaltliche Wahrheit der Bildbeurteilung nicht feststellen.

Auch bei `candidate-supported` bleibt der ursprüngliche Capture-Export unverändert `unreviewed`; die Spiegelherkunft bleibt sichtbar. Es gibt keine globale anatomische Freigabe, keine Registrierungsberechnung und keine automatische Freischaltung der rechten ASIS oder der PSIS.


## Isolierte Browser-Vorschau des Becken-Quellraums

Der Workflow `.github/workflows/validate-anatomy-source-space.yml` legt zusätzlich ein kurzlebiges GitHub-Actions-Artefakt `haldo-pelvis-source-space-preview` an. Es enthält eine lokal zu öffnende `index.html`-Galerie, sieben echte WebGL-Canvas-Screenshots (Gesamtansicht plus `+X/-X/+Y/-Y/+Z/-Z)) und `preview-manifest.json`. Die Bilder zeigen nur den 3D-Canvas; temporäre Toasts und Statusbeschriftungen werden ausschließlich im Playwright-Screenshot ausgeblendet. Die HalDo-Laufzeit und die Meshes werden dadurch nicht verändert.

Ablauf:
1. Den erfolgreichen Lauf **Validate HalDo Anatomy Source-Space Inspector** auf dem Draft-Zweig öffnen.
2. Unter **Artifacts** das Paket `haldo-pelvis-source-space-preview` herunterladen und entpacken.
3. `index.html` lokal im Browser öffnen; `preview-manifest.json` dokumentiert Commit, vier geladene Originalquellen, Quellachsen und Null Landmarkenmarker.

Das ist ausdrücklich eine **lokale Sichtprüfungsvorschau, keine Veröffentlichung auf GitHub Pages**. Die Vorschau wird aus dem Branch-Checkout im CI erstellt und berührt weder `main` noch die Live-Seite. Sie enthält keine Landmarken-Klicks, keine Koordinaten und keine Registrierung; das linke Hüftbein bleibt als spiegelbildlich abgeleitete Quelle gekennzeichnet. Die Artefakte laufen nach sieben Tagen ab.


## Interaktive manuelle Sichtprüfung des Draft-Branches (Windows)

Die Screenshot-Galerie ist statisch. Für die tatsächliche 3D-Bedienung und einen späteren echten Mesh-Klick muss der Branch lokal über HTTP gestartet werden. **Nicht** `file://` verwenden, weil der Browser die lokalen GLB-Dateien dann nicht zuverlässig als Web-Ressourcen lädt.

In PowerShell:

```powershell
git clone --single-branch --branch anatomy/pelvis-source-space-inspector https://github.com/haldoaios-Official/HalDo.git
Set-Location HalDo
py -m http.server 8000
```

Danach im Browser `http://localhost:8000/` öffnen. Das ist der lokale Draft-Checkout; die öffentliche GitHub-Pages-Seite und `main` werden dadurch nicht verändert. Falls `py` nicht verfügbar ist, kann bei installierter Python-Umgebung stattdessen `python -m http.server 8000` verwendet werden.

Im HalDo-Launcher **HalDo 3D Anatomie Pro Max** öffnen, den Tab **3D-Anatomie** wählen und **Becken-Quellraum laden** betätigen. Erst nach sichtbarem Ladeerfolg die sechs Quellachsen einzeln prüfen. Die Achsennamen sind rein mathematische GLB-Achsen.

Für eine echte linke-ASIS-Erfassung:
1. Zunächst sicherstellen, dass der vordere Rand des Darmbeinkamms in der Ansicht eindeutig identifiziert werden kann. Die FAA-Definition beschreibt den osteometrischen Kontaktpunkt; ein Bildschirmklick simuliert die Messplatten nicht.
2. Im Landmarkenpanel ausschließlich `left_asis` wählen, die Erfassung scharfstellen und nur dann die tatsächlich identifizierte Stelle auf dem linken Coxal-Mesh anklicken.
3. Den ungeprüften JSON-Entwurf exportieren und unverändert aufbewahren. Nicht raten oder bei unklarer Kontur klicken.

Wichtige Grenze: `left_coxal.glb` ist weiterhin spiegelbildlich vom rechten Hüftbein abgeleitet. Ein Treffer ist zunächst nur eine vorläufige visuelle Annotation, kein unabhängig beobachteter linker ASIS-Punkt und keine fachliche Bestätigung. Der JSON-Export bleibt ungeprüft und nicht registriert; rechte ASIS und PSIS bleiben gesperrt. Die getrennte fachliche Prüfung benötigt den Originalexport und echte Screenshots.
