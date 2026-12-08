# HalDo – Gelenk-Oberflächen-Screening mit vollständiger Dreieck-zu-Dreieck-Distanz

**Prüfstatus: Geometrie-Screening erfolgreich; anatomische Gelenkpassung weiterhin nicht bestätigt.** Die Ergebnisse beschreiben die vollständigen Quell-Mesh-Oberflächen unter ihren gespeicherten GLB-Transformationen. Sie sind weder eine klinische Gelenkspaltmessung noch eine fachliche Bestätigung der tatsächlichen Gelenkflächen.

## Prüfstand und Reproduzierbarkeit

- Repository: haldoaios-Official/HalDo
- Pull Request: [#99 – Human-Atlas integration rebased onto current main](https://github.com/haldoaios-Official/HalDo/pull/99)
- Test-Commit für die untenstehenden Ergebnisse: 82bab3262e202cdf2363a1341ebaa024ed4a9c6d
- Basis von main: 68b52bf6d28190fb8d7da317d83b81019a4c9315
- A–Z-GitHub-Actions-Lauf: [#825 / Run 47989464319](https://github.com/haldoaios-Official/HalDo/actions/runs/47989464319) – Job-Ergebnis success, 32/32 Schritte abgeschlossen.
- Human-Atlas-GitHub-Actions-Lauf: [#180 / Run 47989464318](https://github.com/haldoaios-Official/HalDo/actions/runs/47989464318) – Job-Ergebnis success, alle 12 Schritte erfolgreich.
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

## Ergebnisse aus A–Z-Lauf #825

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

### Interpretation der vier Nullabstände

Bei beiden proximalen Tibiofibular-Kandidaten und beiden Sprunggelenk-Kandidaten wurden Dreieck-Kanten-/Flächenschnittpunkte innerhalb der vollständigen Meshes festgestellt. Das ist ein realer geometrischer Überschneidungsbefund der gespeicherten Quelloberflächen.

Es ist kein Beweis, dass die Überschneidung auf der anatomisch richtigen Gelenkfläche liegt. Sie kann auch an einer anderen Stelle der vollständigen Knochenoberfläche auftreten. Diese vier Paare sind deshalb besonders wichtige Kandidaten für die nächste gezielte Oberflächenannotation und visuelle Prüfung.

Bei den übrigen 14 Paaren ergab die vollständige Dreiecksuche einen positiven Mindestabstand von 0,115 bis 3,031 mm. Auch diese Werte sind keine Gelenkspalte: Es wurde noch nicht festgelegt, welche Dreiecke zur eigentlichen Gelenkfläche gehören.

## Browser- und CI-Nachweise

### A–Z-Lauf #825 – erfolgreich

[Run #825 / 47989464319](https://github.com/haldoaios-Official/HalDo/actions/runs/47989464319) wurde mit success abgeschlossen: 32/32 Workflow-Schritte, keine fehlgeschlagenen Prüfschritte.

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

### Human-Atlas-Lauf #180 – erfolgreich

[Run #180 / 47989464318](https://github.com/haldoaios-Official/HalDo/actions/runs/47989464318) wurde mit success abgeschlossen: 12/12 Schritte.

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
