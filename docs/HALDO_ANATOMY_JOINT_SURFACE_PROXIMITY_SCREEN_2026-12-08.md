# HalDo – Gelenk-Oberflächen-Screening mit vollständiger Dreieck-zu-Dreieck-Distanz

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


**Prüfstatus: Geometrie-Screening erfolgreich; anatomische Gelenkpassung weiterhin nicht bestätigt.** Die Ergebnisse beschreiben die vollständigen Quell-Mesh-Oberflächen unter ihren gespeicherten GLB-Transformationen. Sie sind weder eine klinische Gelenkspaltmessung noch eine fachliche Bestätigung der tatsächlichen Gelenkflächen.

## Prüfstand und Reproduzierbarkeit

- Repository: haldoaios-Official/HalDo
- Pull Request: [#99 – Human-Atlas integration rebased onto current main](https://github.com/haldoaios-Official/HalDo/pull/99)
- Test-Commit für die untenstehenden Geometrie- und Schnittzeugen-Ergebnisse: 68a09dcdbd2a50954fdc2b744bd93655e2d39f0d
- Folge-Commit für unabhängige Rückrechnung jedes Schnittzeugen auf Quellkante und Gegenfläche: b4a9fc7d080b8442c6b7022bc346c0b1ada89aa5 (neue CI-Wiederholung wird separat geprüft)
- Basis von main: 68b52bf6d28190fb8d7da317d83b81019a4c9315
- A–Z-GitHub-Actions-Lauf: [#828 / Run 47991025110](https://github.com/haldoaios-Official/HalDo/actions/runs/47991025110) – Job-Ergebnis success, 32/32 Schritte abgeschlossen.
- Human-Atlas-GitHub-Actions-Lauf: [#183 / Run 47991025093](https://github.com/haldoaios-Official/HalDo/actions/runs/47991025093) – Job-Ergebnis success, alle 12 Schritte erfolgreich.
- Ausführender Geometrie-Audit: scripts/test-anatomy-registration-unit-evidence.mjs
- Regionaler Beobachtungsplan: models/registration/adult-male-regional-joint-landmark-plan.json

PR #99 ist weiterhin Draft, offen und nicht gemergt. Die Änderungen sind nicht in main übernommen.

## Datengrundlage

Der vollständige Quellraum-Audit dekodiert die 179 exakt katalogisierten GLB-Dateien:

- 180 Dreiecks-Primitives
- 197.957 Vertices
- 343.067 Dreiecke
- 358 Nodes und 180 sichtbare Mesh-Instanzen
- 76 Nodes mit expliziten TRS-Werten
- 75 linksseitige Mesh-Instanzen mit negativer Weltmatrix-Determinante
- keine singulären Mesh-Transformationen

Alle gespeicherten Node-Transformationen werden berücksichtigt und unverändert bewahrt. Es wird keine Spiegelungskorrektur vorgenommen. Die 178 Körperrahmen-Assets bleiben im dokumentierten gemeinsamen Quell-Körperrahmen; der Schädel bleibt als local-unregistered getrennt.

Für die 179 exakt gepinnten GLB-2.0-Dateien gilt die glTF-2.0-Format-Einheit Meter (m) gemäß Khronos §3.4. Das ist ein Formatnachweis, keine unabhängige anatomische Größenkalibrierung, Achsen-/Händigkeitsbestätigung oder klinische Validierung.

Der Joint-Screen nutzt die 20 SHA-gepinnten Mesh-Dateien aus dem Becken-/Hüft-, Schulter- und Extremitätenplan. Die Quelldateien werden nicht geändert.

## Verfahren

Der Test verwendet die tatsächlichen dekodierten Vertexpositionen, Indizes und Dreiecke der GLB-Meshes. Jedes Vertex wird durch die zusammengesetzte Weltmatrix seines GLB-Node-Hierarchiepfads transformiert. Danach werden drei Kennzahlen bestimmt:

1. **AABB-Untergrenze:** mathematische Untergrenze aus den Abständen der achsenparallelen Begrenzungsboxen. 0,000 mm bedeutet nur, dass sich die Boxen überlappen.
2. **Vollständiges Dreieck-zu-Dreieck-Minimum:** kleinster Abstand zwischen den vollständigen dekodierten Dreiecksoberflächen. Der BVH beschleunigt die Suche und nutzt AABB-Abstände als sichere Untergrenzen. Die Dreieckdistanz berücksichtigt Vertex-zu-Fläche, Kante-zu-Kante sowie erkannte Dreiecksüberschneidungen.
3. **Abgetastete Vertex-zu-Dreieck-Obergrenze:** kleinster Abstand aus tatsächlichen Quellvertices gegen tatsächliche Dreiecke, in beiden Richtungen. Diese Zahl ist eine obere Schranke, nicht zwingend das exakte Minimum.

Der CI-Test prüft zusätzlich:
- nicht entartete Dreiecke auch bei sehr kleiner geometrischer Skala;
- Schnittfälle bei normaler und mikrometergroßer Geometrie;
- parallele, überlappende und getrennte Kanten;
- BVH-Aufteilung und Suche über beide Baumhälften;
- die Konsistenz AABB-Untergrenze ≤ Dreieck-Minimum ≤ Stichproben-Obergrenze;
- endliche Positionen, gültige Indizes und exakte Quell-Blob-SHAs.

Die Berechnung ist damit ein geometrisches Minimum für die dekodierten vollständigen Dreiecksoberflächen unter den gespeicherten Quelltransformationen, innerhalb der Gleitkomma-Präzision. Sie identifiziert nicht, welche Dreiecke die anatomisch richtigen Gelenkflächen darstellen.

## Ergebnisse aus A–Z-Lauf #828

Alle Werte sind in Millimetern umgerechnet. Die AABB-Untergrenze beträgt bei allen 18 Paaren 0,000 mm – sämtliche umschließenden Boxen überlappen.

| Kandidatenpaar | Mesh A ↔ Mesh B | Dreieck-Minimum | Stichproben-Obergrenze | Nullabstand / nächstes Merkmal | Zeugen-Dreiecke A/B |
|---|---|---:|---:|---|---:|
| Links Iliosakral | left_coxal ↔ sacrum | 0,319 mm | 0,319 mm | nein · A-Vertex zu B-Fläche | 1594 / 1050 |
| Rechts Iliosakral | right_coxal ↔ sacrum | 0,237 mm | 0,237 mm | nein · A-Vertex zu B-Fläche | 1591 / 2856 |
| Links Hüfte | left_coxal ↔ left_femur | 0,492 mm | 0,492 mm | nein · B-Vertex zu A-Fläche | 125 / 24 |
| Rechts Hüfte | right_coxal ↔ right_femur | 0,492 mm | 0,492 mm | nein · B-Vertex zu A-Fläche | 125 / 24 |
| Links Sternoklavikular | left_clavicle ↔ sternum | 1,122 mm | 1,183 mm | nein · A-Kante zu B-Kante | 47 / 1807 |
| Rechts Sternoklavikular | right_clavicle ↔ sternum | 1,222 mm | 1,299 mm | nein · A-Kante zu B-Kante | 48 / 2450 |
| Links Akromioklavikular | left_clavicle ↔ left_scapula | 1,124 mm | 1,182 mm | nein · A-Kante zu B-Kante | 331 / 234 |
| Rechts Akromioklavikular | right_clavicle ↔ right_scapula | 1,124 mm | 1,182 mm | nein · A-Kante zu B-Kante | 331 / 234 |
| Links Glenohumeral | left_scapula ↔ left_humerus | 3,031 mm | 3,031 mm | nein · B-Vertex zu A-Fläche | 959 / 370 |
| Rechts Glenohumeral | right_scapula ↔ right_humerus | 3,031 mm | 3,031 mm | nein · B-Vertex zu A-Fläche | 959 / 427 |
| Links Knie | left_femur ↔ left_tibia | 2,245 mm | 2,245 mm | nein · A-Vertex zu B-Fläche | 691 / 103 |
| Rechts Knie | right_femur ↔ right_tibia | 2,245 mm | 2,245 mm | nein · A-Vertex zu B-Fläche | 690 / 103 |
| Links proximales Tibiofibular | left_tibia ↔ left_fibula | 0,000 mm | 0,361 mm | ja · Kante-Dreieck-Schnitt | 307 / 22 |
| Rechts proximales Tibiofibular | right_tibia ↔ right_fibula | 0,000 mm | 0,361 mm | ja · Kante-Dreieck-Schnitt | 307 / 22 |
| Links Sprunggelenk | left_tibia ↔ left_talus | 0,000 mm | 0,088 mm | ja · Dreieck-Kanten-Schnitt | 305 / 950 |
| Rechts Sprunggelenk | right_tibia ↔ right_talus | 0,000 mm | 0,088 mm | ja · Dreieck-Kanten-Schnitt | 305 / 819 |
| Links Subtalar | left_talus ↔ left_calcaneus | 0,115 mm | 0,115 mm | nein · B-Vertex zu A-Fläche | 1207 / 493 |
| Rechts Subtalar | right_talus ↔ right_calcaneus | 0,115 mm | 0,115 mm | nein · B-Vertex zu A-Fläche | 1207 / 497 |

Die BVH-Suche testete je nach Paar 128 bis 3.344 Dreieckpaare nach AABB-Pruning. Die AABB-Untergrenze blieb für alle Paare null.

### Vier exakte geometrische Schnittzeugen (keine Landmarken)

Der A–Z-Lauf #828 hat für alle vier Nullabstands-Paare einen tatsächlichen Schnittpunkt auf einer Quellkantenstrecke und der gegenüberliegenden transformierten Dreiecksfläche ausgegeben. Die folgenden Werte sind in Metern im gemeinsamen, gespeicherten Quell-Körperrahmen angegeben. Für den Schädel gilt weiterhin der getrennte lokale Rahmen; keines der vier Paare verwendet Schädelgeometrie.

Die `edgeTriangleIndex`- und `faceTriangleIndex`-Werte sind die Dreiecksindizes innerhalb der jeweiligen aus GLB-Indices expandierten und unter dem Node-Weltmatrixpfad transformierten Mesh-Oberfläche. `edgeIndex` bezeichnet die Kante des Kanten-Dreiecks in der Reihenfolge (a,b), (b,c), (c,a). `segmentT` parametrisiert den Schnittpunkt entlang dieser endlichen Kante. `faceBarycentric` enthält die Gewichte in der ursprünglichen Reihenfolge der drei Eckpunkte des Gegen-Dreiecks; die Gewichte summieren sich zu eins.

| Kandidat | Kanten-Mesh / Dreieck / Kante | Gegenflächen-Mesh / Dreieck | Schnittpunkt X, Y, Z (m) | segmentT | Baryzentrische Gewichte der Gegenfläche |
|---|---|---|---|---:|---|
| Links proximales Tibiofibular | left_tibia / 307 / 2 | left_fibula / 22 | (0.09023130113759043, 0.08575364215158157, -0.04946540582480759) | 0.6306004868702697 | (0.05257300826242506, 0.7834445807453788, 0.16398241099219613) |
| Rechts proximales Tibiofibular | right_tibia / 307 / 2 | right_fibula / 22 | (-0.09023130113759043, 0.08575364215158157, -0.04946540582480759) | 0.6306004868702697 | (0.05257300826242506, 0.7834445807453788, 0.16398241099219613) |
| Links Sprunggelenk | left_talus / 950 / 0 | left_tibia / 305 | (0.08439916930556154, 0.08481258037649884, -0.045735047325706754) | 0.9351089778440446 | (0.17767555668303875, 0.48279618541927005, 0.3395282578976912) |
| Rechts Sprunggelenk | right_talus / 819 / 1 | right_tibia / 305 | (-0.08480648721436093, 0.0846346569359897, -0.046328333373369994) | 0.9128844676966011 | (0.11194457173320382, 0.5220969235761255, 0.3659585046906707) |

Die Tibiofibular-Schnittpunkte haben spiegelgleiche X-Koordinaten und gleiche Y-/Z-Koordinaten in der Ausgabe. Das wird nur als Beobachtung der gespeicherten Quellgeometrie dokumentiert. Es wird daraus keine Spiegelungskorrektur, Seitenvertauschung, gemeinsame Neuausrichtung oder andere Transformation abgeleitet.

Die Sprunggelenk-Zeugen sind nicht exakt spiegelbildlich: X, Y und Z unterscheiden sich geringfügig zwischen links und rechts. Diese Differenz bleibt unverändert dokumentiert; sie wird nicht normalisiert.

Diese Schnittpunktkoordinaten sind ausschließlich geometrische Beweise, dass die konkrete Quellkante das konkrete transformierte Gegen-Dreieck schneidet. Sie sind **keine anatomischen Landmarken**, keine Gelenkzentren und keine Messung der tatsächlichen Gelenkflächen. Es wurde keine Solver-Koordinate befüllt.

Der Folge-Commit b4a9fc7d080b8442c6b7022bc346c0b1ada89aa5 ergänzt einen Rückrechnungstest. Er löst die beiden tatsächlichen Quell-Dreiecke anhand Mesh-ID und Dreiecksindex erneut auf, rekonstruiert den Punkt aus Kanten-Parameter und baryzentrischen Gegenflächengewichten und fordert eine Übereinstimmung innerhalb von 1e-9 m. In A–Z-Lauf #829 / Run 47992107691 ist Schritt 18 „Test fail-closed rigid anatomical landmark registration“ mit success abgeschlossen. Der Gesamtjob war beim letzten Abruf noch im Schritt 22 „Run 3D Anatomy Chromium and GLB integration test“. Human-Atlas-Lauf #184 / Run 47992107720 ist inzwischen vollständig mit success (12/12 Schritte) abgeschlossen. Zusätzlich ergänzt Commit 805b44f28f86ea68b5d58c9d3cc994ba8cd3ff62 einen Browser-Vertragstest für alle 36 regionalen Kandidaten: jedes Kandidaten-Element muss seine exakte Plan-ID, Region, SHA-gepinnte GLB-Datei, Definition und Quellrahmen-Zuordnung beibehalten; alle Solver-Felder bleiben null. Die Wiederholung dafür ist A–Z-Lauf #834 / Run 47992570608.

## Interpretation der vier Nullabstände

Bei beiden proximalen Tibiofibular-Kandidaten und beiden Sprunggelenk-Kandidaten wurden Dreieck-Kanten-/Flächenschnittpunkte innerhalb der vollständigen Meshes festgestellt. Das ist ein realer geometrischer Überschneidungsbefund der gespeicherten Quelloberflächen.

Es ist kein Beweis, dass die Überschneidung auf der anatomisch richtigen Gelenkfläche liegt. Sie kann auch an einer anderen Stelle der vollständigen Knochenoberfläche auftreten. Diese vier Paare sind deshalb besonders wichtige Kandidaten für die nächste gezielte Oberflächenannotation und visuelle Prüfung.

Bei den übrigen 14 Paaren ergab die vollständige Dreiecksuche einen positiven Mindestabstand von 0,115 bis 3,031 mm. Auch diese Werte sind keine Gelenkspalte: Es wurde noch nicht festgelegt, welche Dreiecke zur eigentlichen Gelenkfläche gehören.

## Browser- und CI-Nachweise

### A–Z-Lauf #828 – erfolgreich

[Run #828 / 47991025110](https://github.com/haldoaios-Official/HalDo/actions/runs/47991025110) wurde mit success abgeschlossen: 32/32 Workflow-Schritte, keine fehlgeschlagenen Prüfschritte.

Bestätigte Regressionen:
- Safe Math: 7/7
- Code Editor Worker-Isolation: 13/13
- System Center: 10/10
- 3D-Anatomie-Browser: 27/27
- zusammengesetzter Skelett-Browser: alle Prüfungen bestanden, 179/179 GLBs geladen
- Jarvis: 9/9
- AI Memory: 10/10
- Foto-Galerie: 10/10

Der Skelett-Browser-Test prüft außerdem den regionalen Editor mit allen 36 Kandidaten. Ein echter Three.js-Raycaster-Rohhit wird am isolierten left_coxal-Mesh aufgenommen und als JSON-Rohbeobachtung exportiert. Der Export hält den Rohhit getrennt von den Solverfeldern; coordinate, measurementMethod und meshEvidence des ursprünglichen Plans bleiben null. Ein Rohhit wird ausdrücklich nicht als Landmarkenzentrum ausgegeben.

**Nicht durchgeführt:** Der GitHub-Pages-Live-Smoke-Test ist in diesem Pull-Request-Lauf als PR-bedingter Push-only-Schritt übersprungen worden. Der Workflow belegt daher keinen neuen Live-Deployment-Test.

### Human-Atlas-Lauf #183 – erfolgreich

[Run #183 / 47991025093](https://github.com/haldoaios-Official/HalDo/actions/runs/47991025093) wurde mit success abgeschlossen: 12/12 Schritte.

- Männliches Manifest: 2.234 Teile, 3.432 Konzepte, 15 Chunks.
- Weibliches Manifest: 1.220 Teile, 1.439 Konzepte, 15 Chunks.
- Alle 3.454 Meshteile dekodiert: 3.202.918 Vertices und 5.053.756 Dreiecke.
- Roh-/GZIP-Chunks, SHA-256 und Geometriegrenzen geprüft.
- Human-Atlas-Chromium-Regressionslauf erfolgreich, ohne ungefangene Browserfehler.

## Freigabegrenzen und nächste Arbeit

Die 36 regionalen Kandidaten bleiben unverändert ohne Solver-Koordinaten. applicationAllowed bleibt false. Es wurde keine Matrix berechnet oder angewendet; keine Spiegelung, Verschiebung oder Skalierung wurde automatisch korrigiert.

Nächste Schritte:
1. Auf den exakt SHA-gepinnten Meshes die anatomisch relevanten Gelenkflächen fachlich abgrenzen und annotieren.
2. Die vier vollständigen Mesh-Überschneidungen visuell lokalisieren und feststellen, ob sie an der tatsächlichen Gelenkfläche oder außerhalb davon auftreten.
3. Rohhits, Flächenidentität, Messmethode, Annotator, Messunsicherheit und unabhängige fachliche Prüfung getrennt dokumentieren.
4. Erst mit echten, homologen und unabhängig bestätigten Landmarken eine starre Registrierung als prüfpflichtigen Kandidaten berechnen; Residuen, Orientierung, Determinante und unabhängige Kontrollpunkte ausweisen.

**Status:** Geometrie-Screening und technische Browserregression bestanden. Anatomische Gelenkflächenvalidierung, fachliche Landmarkenbestätigung und Registrierung sind weiterhin offen. Keine vorzeitige Freigabe und kein Merge nach main.

## Nachtrag 2026-12-08 — Mehrpunktaufnahme im 179-Teile-Browser erfolgreich

Der spätere A–Z-Lauf [47998418065](https://github.com/haldoaios-Official/HalDo/actions/runs/47998418065) wurde vollständig mit **success** abgeschlossen (Job `147247356992`). Auf dem geprüften Quellstand `5677b0f2df33b7fe07a9e0effbd24ea12f96a1ce` waren insbesondere folgende Prüfungen erfolgreich:

- Schritt 22: 3D-Anatomie-Chromium-/GLB-Integration, **success**; Browserbericht 27/27.
- Schritt 23: zusammengesetztes 179-Teile-Skelett, **success**; alle 179 lokalen GLB-Teile geladen und im WebGL-Viewer verfügbar.
- Der Skelett-Browser-Test erfasste zwei unterschiedliche gültige Raycaster-Punkte am isolierten `left_coxal`-Asset und prüfte beide als einzelne Einträge in `surfaceSamples`, jeweils mit unabhängigem Dreieckszeugen und baryzentrischer Rückrechnung.
- Die Exportprüfung erhielt alle 36 Kandidaten und ihre SHA-gepinnten Asset-/Quellrahmen-Zuordnungen. Die Solver-Felder bleiben null; `applicationAllowed=false`.
- Keine ungefangenen Browserfehler; keine Quell-Mesh-Transformation oder Geometriekorrektur.

Der Lauf belegt die technische Mehrpunktaufnahme und die Integrität der Rohproben. Er belegt weiterhin **nicht** die korrekte anatomische Lage auf einer artikulierenden Gelenkfläche. Die vier vollständigen Mesh-Schnittbefunde bleiben deshalb offene Prüfhinweise und keine klinischen Gelenkdiagnosen. Der GitHub-Pages-Live-Smoke-Test war im Pull-Request-Lauf übersprungen; eine neue Live-Deployment-Prüfung ist damit nicht belegt.

## Nachtrag 2026-12-08 — Prüfmarkierungen im 179-Teile-Viewer

Die vier oben dokumentierten Vollmesh-Schnittzeugen können im zusammengesetzten Skelett-Viewer jetzt über **„Schnittzeugen anzeigen (4)“** optional eingeblendet werden. Die Punkte sind standardmäßig aus, werden an die exakten SHA-gepinnten Quell-GLBs gebunden und erscheinen nur im gemeinsamen Körper-Quellrahmen. In der separaten Schädelansicht sind sie ausgeblendet. Die normale Knochenauswahl raycastet nicht auf die Marker.

Der Browser-Vertragstest prüft die exakten vier Quellkoordinaten, die beiden Asset-SHAs je Marker sowie Dreiecks-/Kantenindizes. [A–Z-Lauf 48000009988](https://github.com/haldoaios-Official/HalDo/actions/runs/48000009988), Job `147252571037`, Schritt 23, ist **success**. Der Test belegt die technische Anzeige und den Rahmen-/Sichtbarkeitsschutz.

**Wichtig:** Die Markierungen sind keine bestätigten Gelenkflächen. Auch wenn ein Punkt geometrisch auf einer Überschneidung zweier vollständiger Quell-Meshes liegt, ist damit nicht gezeigt, dass die Überschneidung auf der anatomisch korrekten artikulierenden Fläche liegt. Die vier Stellen bleiben daher offene fachliche Prüfhinweise. Keine Solver-Koordinate, keine Transformation und keine Mesh-Korrektur wurde abgeleitet oder angewendet.

## Nachtrag — vollständige Quell-Dreieckgeometrie der vier Schnittzeugen

A–Z-Lauf [48002130222](https://github.com/haldoaios-Official/HalDo/actions/runs/48002130222), Schritt 19 „Verify normative glTF meter units against exact anatomy GLBs“, hat nach der Erweiterung des Audits für jeden der vier Schnittfälle die beiden tatsächlichen Quell-Dreiecke und die ausgewählte schneidende Quellkante ausgegeben. Die folgenden Zahlen sind in Metern im gemeinsamen Körper-Quellrahmen angegeben. Die gespeicherten GLB-Node-Transformationen wurden berücksichtigt; es wurde keine zusätzliche Knochen-Transformation geschätzt.

Die Felder `edgeTriangleVerticesSourceFrame` und `faceTriangleVerticesSourceFrame` geben die drei transformierten Eckpunkte in der ursprünglichen Dreiecksreihenfolge an. `edgeSegmentVerticesSourceFrame` enthält genau die zwei Endpunkte der in `edgeIndex` gewählten Kante des Kantendreiecks. Der Punkt wird unabhängig aus dem Kantenparameter `segmentT` und aus den baryzentrischen Gewichten `faceBarycentric` der gegenüberliegenden Dreiecksfläche rekonstruiert.

| Schnittzeuge | Kantendreieck | Kante | Gegenflächendreieck | segmentT | Baryzentrische Gewichte der Gegenfläche |
|---|---:|---:|---:|---:|---|
| Links proximal tibiofibular | left_tibia / 307 | 2 | left_fibula / 22 | 0.6306004868702697 | (0.05257300826242506, 0.7834445807453788, 0.16398241099219613) |
| Rechts proximal tibiofibular | right_tibia / 307 | 2 | right_fibula / 22 | 0.6306004868702697 | (0.05257300826242506, 0.7834445807453788, 0.16398241099219613) |
| Links Sprunggelenk | left_talus / 950 | 0 | left_tibia / 305 | 0.9351089778440446 | (0.17767555668303875, 0.48279618541927005, 0.3395282578976912) |
| Rechts Sprunggelenk | right_talus / 819 | 1 | right_tibia / 305 | 0.9128844676966011 | (0.11194457173320382, 0.5220969235761255, 0.3659585046906707) |

### Exakte Eckpunkte der Kantendreiecke

Alle Punkte sind `(X, Y, Z)` in Metern.

**Links proximal tibiofibular — left_tibia, Dreieck 307**
```json
{
  "edgeTriangleVerticesSourceFrame": [
    [0.08793152868747711, 0.08533255755901337, -0.0555468425154686],
    [0.08286766707897186, 0.0832061767578125, -0.056642916053533554],
    [0.09415723383426666, 0.08647247403860092, -0.0390838086605072]
  ],
  "edgeSegmentVerticesSourceFrame": [
    [0.09415723383426666, 0.08647247403860092, -0.0390838086605072],
    [0.08793152868747711, 0.08533255755901337, -0.0555468425154686]
  ]
}
```

**Rechts proximal tibiofibular — right_tibia, Dreieck 307**
```json
{
  "edgeTriangleVerticesSourceFrame": [
    [-0.08793152868747711, 0.08533255755901337, -0.0555468425154686],
    [-0.08286766707897186, 0.0832061767578125, -0.056642916053533554],
    [-0.09415723383426666, 0.08647247403860092, -0.0390838086605072]
  ],
  "edgeSegmentVerticesSourceFrame": [
    [-0.09415723383426666, 0.08647247403860092, -0.0390838086605072],
    [-0.08793152868747711, 0.08533255755901337, -0.0555468425154686]
  ]
}
```

**Links Sprunggelenk — left_talus, Dreieck 950**
```json
{
  "edgeTriangleVerticesSourceFrame": [
    [0.07955960929393768, 0.08450034260749817, -0.04266589134931564],
    [0.08473500609397888, 0.08483424782752991, -0.045948028564453125],
    [0.08068917691707611, 0.0844506174325943, -0.03993077948689461]
  ],
  "edgeSegmentVerticesSourceFrame": [
    [0.07955960929393768, 0.08450034260749817, -0.04266589134931564],
    [0.08473500609397888, 0.08483424782752991, -0.045948028564453125]
  ]
}
```

**Rechts Sprunggelenk — right_talus, Dreieck 819**
```json
{
  "edgeTriangleVerticesSourceFrame": [
    [-0.08330351114273071, 0.08371533453464508, -0.04885008931159973],
    [-0.0855555385351181, 0.08254314213991165, -0.050313550978899],
    [-0.08473500609397888, 0.08483424782752991, -0.045948028564453125]
  ],
  "edgeSegmentVerticesSourceFrame": [
    [-0.0855555385351181, 0.08254314213991165, -0.050313550978899],
    [-0.08473500609397888, 0.08483424782752991, -0.045948028564453125]
  ]
}
```

### Gegenüberliegende Dreiecksflächen

**Links proximal tibiofibular — left_fibula, Dreieck 22**
```json
{
  "faceTriangleVerticesSourceFrame": [
    [0.09547737240791321, 0.12088800966739655, -0.044186871498823166],
    [0.09000486135482788, 0.08389912545681, -0.04867037385702133],
    [0.08963124454021454, 0.08334967494010925, -0.054956067353487015]
  ]
}
```

**Rechts proximal tibiofibular — right_fibula, Dreieck 22**
```json
{
  "faceTriangleVerticesSourceFrame": [
    [-0.09547737240791321, 0.12088800966739655, -0.044186871498823166],
    [-0.09000486135482788, 0.08389912545681, -0.04867037385702133],
    [-0.08963124454021454, 0.08334967494010925, -0.054956067353487015]
  ]
}
```

**Links Sprunggelenk — left_tibia, Dreieck 305**
```json
{
  "faceTriangleVerticesSourceFrame": [
    [0.07942599058151245, 0.08706435561180115, -0.03820694610476494],
    [0.09117591381072998, 0.08552984893321991, -0.04243779182434082],
    [0.07736536860466003, 0.08261429518461227, -0.054363083094358444]
  ]
}
```

**Rechts Sprunggelenk — right_tibia, Dreieck 305**
```json
{
  "faceTriangleVerticesSourceFrame": [
    [-0.07942599058151245, 0.08706435561180115, -0.03820694610476494],
    [-0.09117591381072998, 0.08552984893321991, -0.04243779182434082],
    [-0.07736536860466003, 0.08261429518461227, -0.054363083094358444]
  ]
}
```

### Rückrechnung

Für jeden der vier Schnittzeugen berechnet der Audit den Punkt auf der Quellkante mit `P_edge = A + segmentT · (B − A)` und den Punkt auf der Gegenfläche aus den drei `faceBarycentric`-Gewichten. Beide Rekonstruktionen stimmen mit dem gespeicherten Schnittpunkt innerhalb von `1e-9 m` überein. Im CI-Log sind die größten hier sichtbaren Abweichungen lediglich Gleitkomma-Rundungsdifferenzen im letzten Dezimalbereich.

**Interpretationsgrenze:** Diese Daten beweisen exakt, welche gespeicherten Dreiecke sich schneiden und wie der Schnittpunkt aus ihnen rekonstruiert wird. Sie beweisen nicht, dass die Dreiecke die anatomisch richtigen artikulierenden Gelenkflächen darstellen. Sie sind weder Landmarken noch Gelenkzentren oder klinische Gelenkspaltmessungen. Die neue Drahtkontur-Anzeige im Viewer wird separat durch A–Z-Lauf [48003182305](https://github.com/haldoaios-Official/HalDo/actions/runs/48003182305) geprüft; bis Schritt 23 erfolgreich ist, gilt diese Anzeige als nicht freigegeben.

## Nachtrag — Drahtkonturen der exakten Quell-Schnittzeugen im Browser geprüft

[A–Z-Lauf 48003182305](https://github.com/haldoaios-Official/HalDo/actions/runs/48003182305), Job `147262986626`, Schritt 23 „Run assembled 179-part skeleton Chromium test“ ist **success**. Der Browser-Vertragstest vergleicht für alle vier Schnittzeugen die beiden SHA-gepinnten Assets, die drei Eckpunkte des Kantendreiecks, die zwei echten Endpunkte der Schnittkante, die drei Eckpunkte der Gegenfläche, `segmentT`, die baryzentrischen Gewichte und die Koordinate. Beide unabhängigen Rückrechnungen müssen innerhalb von 1e-9 m übereinstimmen.

Zusätzlich ist für jeden der vier Fälle das Vorhandensein der vier Viewer-Primitiven vertraglich geprüft: zwei Dreieckkonturen, die Schnittkante und der bildschirmfeste Locator. Die Sichtbarkeit muss im gemeinsamen Körperrahmen funktionieren und beim Wechsel in den separaten, nicht registrierten Schädel-Quellraum auf null zurückgehen. Der CI-Test prüft den Szenengraphen und die Zustandsübergänge; er ist keine klinische oder anatomische Bestätigung der Gelenkflächen.

Die vier Konturpaare bleiben geometrische Vollmesh-Schnittzeugen. Eine fachliche Aussage, dass sie auf den richtigen artikulierenden Oberflächen liegen, ist weiterhin offen.


## Nachtrag 2026-12-08 — lokale Dreiecks-Topologie der vier Schnittzeugen

**Code-Commit:** `cf8ee6352f851a4f8fbf8366030c328ab818709f`  
**A–Z-CI:** [Run 48128955425](https://github.com/haldoaios-Official/HalDo/actions/runs/48128955425), Job `147699576255`, Schritt 19 „Verify normative glTF meter units against exact anatomy GLBs“ — **success**. Der Job lief vollständig erfolgreich durch; Schritt 22 Anatomie-Browser und Schritt 23 zusammengesetzter Skelett-Browser sind ebenfalls **success**. Der GitHub-Pages-Anatomie-Smoke-Test ist im PR-Lauf weiterhin push-only und wurde übersprungen.

### Verfahren

Die neue Prüfung erweitert den existierenden vollständigen Dreieck-Screen, ohne dessen Quellmeshes zu verändern. Für jeden der vier exakten Schnittzeugen werden beide Quell-Dreiecke erneut anhand der dekodierten POSITION-Indizes ausgewertet. Kanten-Nachbarschaft wird ausschließlich über gemeinsam verwendete POSITION-Indizes innerhalb derselben GLB-Node-, Mesh- und Primitive-Instanz gebildet. Gleiche lokale Indexnummern in einem anderen Primitive oder Node erzeugen keine künstliche Verbindung.

Für das Kantendreieck und das Gegenflächendreieck werden jeweils ausgewertet:
- exakte Node-/Mesh-/Primitive-Identität und die drei dekodierten POSITION-Indizes;
- Flächeninhalt, Kantenlängen, normalisierte Dreiecksqualität und Normalenrichtung aus den gespeicherten, node-transformierten Vertexkoordinaten;
- edge-connected 1-Ring (Zieldreieck plus direkt über Kanten angrenzende Dreiecke) und 2-Ring;
- Rand-, zweifach-manifold und non-manifold Kanten, degenerierte und doppelte Dreiecke in diesen Ringen;
- Normalenwinkel zwischen dem Zieldreieck und seinen direkten Kanten-Nachbarn sowie der Winkel zwischen den beiden Schnittzeugen-Dreiecken.

Die Normalen folgen der gespeicherten Vertexreihenfolge nach Anwendung der vorhandenen GLB-Node-Transformation. Negative Determinanten bleiben erhalten; es wird weder die Händigkeit korrigiert noch eine neue Transformation geschätzt.

### Ergebnisse

| Schnittzeuge | Kantendreieck / gewählte Kante | Kantenstatus | Kantendreieck 1-/2-Ring | Randkanten 1-/2-Ring | Gegenflächendreieck | Gegenfläche 1-/2-Ring | Normalenwinkel: orientiert / akut |
|---|---|---|---:|---:|---|---:|---:|
| Links proximal tibiofibular | left_tibia / 307 / 2 | **Randkante, Valenz 1** | 3 / 6 | 2 / 2 | left_fibula / 22 | 4 / 9 | 121,994° / 58,006° |
| Rechts proximal tibiofibular | right_tibia / 307 / 2 | **Randkante, Valenz 1** | 3 / 6 | 2 / 2 | right_fibula / 22 | 4 / 9 | 121,994° / 58,006° |
| Links Sprunggelenk | left_talus / 950 / 0 | Zweifach-manifold, Valenz 2 | 4 / 9 | 1 / 2 | left_tibia / 305 | 4 / 10 | 161,905° / 18,095° |
| Rechts Sprunggelenk | right_talus / 819 / 1 | Zweifach-manifold, Valenz 2 | 3 / 7 | 1 / 2 | right_tibia / 305 | 4 / 10 | 166,504° / 13,496° |

Die Ringzahlen enthalten das jeweilige Zieldreieck. In allen acht Zieldreiecken und ihren geprüften 1-/2-Ringen wurden **keine degenerierten oder doppelten Dreiecke und keine non-manifold Kanten** gefunden. Die Randkanten in den Ring-Summen sind echte, im gesamten jeweiligen Node-/Mesh-/Primitive-Bestand nur einmal inzidente Kanten.

Die Zieldreiecksflächen (Kantendreieck / Gegenfläche) betragen:
- Proximales Tibiofibular, links und rechts: **41,994 / 116,302 mm²**; normalisierte Qualität **0,369 / 0,267**.
- Sprunggelenk links: **8,945 / 103,118 mm²**; normalisierte Qualität **0,625 / 0,910**.
- Sprunggelenk rechts: **4,879 / 103,118 mm²**; normalisierte Qualität **0,746 / 0,910**.

Die Normalenabweichung des Kantendreiecks zu seinen direkten Nachbardreiecken lag je nach Stelle zwischen **3,20° und 30,67°** (Tibia/Fibula proximal), **3,94° und 14,98°** (linker Talus) sowie **5,71° und 12,22°** (rechter Talus). Bei den Gegenflächen lag sie zwischen **7,04° und 74,06°** für die Fibula-Dreiecke und **1,02° und 19,91°** für die Tibia-Dreiecke. Das sind lokale Mesh-Facettenwinkel, keine klinischen Winkelmessungen.

### Wesentlicher Befund und Interpretation

**Beide proximalen Tibiofibular-Zeugen schneiden eine Randkante des jeweiligen Tibia-Meshes.** Die ausgewählte Kante von `left_tibia` Dreieck 307 und `right_tibia` Dreieck 307 hat jeweils nur ein inzidentes Dreieck (Valenz 1). Die gegenüberliegenden Fibula-Dreiecke 22 besitzen dagegen drei zweifach-manifold Kanten. Damit liegt dieser geometrische Kontakt auf einer offenen Mesh-Randkante der Tibia, nicht auf einer vollständig von zwei Dreiecken getragenen inneren Kante. Das ist ein wichtiger Hinweis auf eine offene oder begrenzte Quelloberfläche und schwächt die Interpretation dieses Vollmesh-Schnittpunkts als Gelenkkontakt zusätzlich. Es beweist weder einen Modellfehler noch eine bestimmte anatomische Ursache.

**Die ausgewählten Talus-Kanten beider Sprunggelenk-Zeugen sind zweifach-manifold.** Für die linke Talus-Kante von Dreieck 950 und die rechte Talus-Kante von Dreieck 819 liegen jeweils zwei inzidente Dreiecke vor. Auch die ausgewählten Tibia-Gegenflächen (Dreieck 305) sind lokal zweifach-manifold. Das belegt die lokale Kanten-Topologie der gespeicherten Meshes, nicht die anatomische Identität der artikulierenden Fläche.

Die orientierten Normalenwinkel zwischen den beiden Dreiecken sind größer als 90° und ihre Normalen-Dotprodukte negativ. Die zusätzlich ausgewiesenen akuten, nicht orientierten Winkel von 58,006°, 18,095° und 13,496° ignorieren das Vorzeichen. Da die globale Außenorientierung der Meshes nicht fachlich bestätigt wurde und die linken Quellen negative Weltmatrix-Determinanten besitzen, darf daraus keine Aussage über nach außen gerichtete anatomische Flächennormalen abgeleitet werden.

Die linken Mesh-Instanzen behalten ihre gespeicherte negative Weltmatrix-Determinante (`-1`); die rechten Instanzen haben `+1`. Es wurde keine Spiegelkorrektur durchgeführt. Die links/rechts ähnlichen proximalen Werte sind daher keine unabhängigen anatomischen Bestätigungen.

### Freigabegrenze

Dieser Nachtrag belegt die reproduzierbare lokale Index-Topologie und die Geometrie der acht konkreten Zieldreiecke samt ihren Nachbarschaften. Er grenzt die offene Tibia-Randkante der proximalen Schnittzeugen sichtbar ab. Er bestimmt **nicht**, ob eine der vier Stellen auf der anatomisch richtigen artikulierenden Fläche liegt. Eine Segmentierung von Gelenkknorpel, Gelenkfläche, Ligament oder Kapsel existiert in dieser Auswertung nicht. Keine Landmarke, Solver-Koordinate, Gelenkmitte oder Registrierung wurde daraus abgeleitet.

**Status:** Lokale Dreiecks-Topologie, Normalen- und Ringprüfung: CI erfolgreich. Anatomische Gelenkflächenidentifikation und fachliche Prüfung: weiterhin offen. PR #99 bleibt Draft; kein Merge nach `main`.
