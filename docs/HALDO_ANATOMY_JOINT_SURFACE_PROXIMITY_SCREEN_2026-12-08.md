# HalDo – Kandidatenprüfung der Gelenk-Oberflächen-Nähe (08.12.2026)

## Status und Beweisgrenze

**Kandidatenprüfung bestanden; anatomische Gelenkpassung nicht bestätigt.** Dieser Bericht hält die tatsächlich ausgegebenen Werte des vollständigen Mesh-Screens fest. Er ist kein Gelenkspaltgutachten, keine anatomische Landmarkenmessung und keine Freigabe zur Registrierung.

- Repository: `haldoaios-Official/HalDo`
- PR: [#99 – Human-Atlas integration rebased onto current main](https://github.com/haldoaios-Official/HalDo/pull/99), weiterhin Draft und nicht gemergt
- Für die nachstehenden Zahlen ausgeführter Code-Commit: `d61b63ebbb811e7cf5446a234d686d9bcc931944`
- Ausgangsstand von `main`: `68b52bf6d28190fb8d7da317d83b81019a4c9315`
- A–Z-CI-Lauf: [Run #816 / 47987206646](https://github.com/haldoaios-Official/HalDo/actions/runs/47987206646), vollständig erfolgreich
- Ausführender Test: `scripts/test-anatomy-registration-unit-evidence.mjs`
- Geprüfter Plan: `models/registration/adult-male-regional-joint-landmark-plan.json`

Die Messwerte unten stammen aus Run #816 auf Commit `d61b63e`. Der nachfolgende Commit `bc743ccbebc28744d1a3fce0525865da3a46301f` ergänzt zusätzliche BVH-Selbsttests und die AABB-Untergrenzen-Konsistenzprüfung; dessen erneuter CI-Durchlauf ist separat zu bewerten.

## Verfahren

Die Prüfung verwendet die tatsächlichen GLB-Positionen, Indizes und Dreiecks-Primitives der 20 im Regionalplan exakt katalogisierten Mesh-Dateien. Die jeweiligen GLB-Node-Transformationen werden zu Weltmatrizen zusammengesetzt und auf die dekodierten Quellvertices angewendet. Die Quelldateien bleiben unverändert.

Für jedes der 18 Kandidatenpaare wurden zwei ergänzende Werte ermittelt:

1. **AABB-Untergrenze:** kleinster möglicher Abstand der achsenparallelen Begrenzungsboxen. Ein Wert von null bedeutet nur, dass sich die Boxen überlappen.
2. **Abgetastete Vertex-zu-Dreieck-Obergrenze:** tatsächliche Quellvertices des einen Meshes werden gegen tatsächliche transformierte Dreiecke des anderen Meshes geprüft – und umgekehrt. Ausgegeben wird der kleinste gefundene Stichprobenabstand.

Die zweite Zahl ist eine obere Schranke für den tatsächlichen kleinsten Oberflächenabstand, nicht dessen exakter Wert. Das Verfahren ist keine vollständige Dreieck-zu-Dreieck-Abstands- oder Schnittprüfung.

## Ergebnisse aus Run #816

Alle Werte sind in Millimetern umgerechnet. Die AABB-Untergrenze betrug bei allen 18 Paaren 0,000 mm.

| Kandidatenbeziehung | Mesh A | Mesh B | Abgetastete Obergrenze | Zeuge |
|---|---|---|---:|---|
| Links Iliosakralgelenk | `left_coxal` | `sacrum` | 0,319 mm | `left_coxal`-Vertex 1102 → `sacrum`-Dreieck 1050 |
| Rechts Iliosakralgelenk | `right_coxal` | `sacrum` | 0,237 mm | `right_coxal`-Vertex 1102 → `sacrum`-Dreieck 2856 |
| Links Hüftgelenk | `left_coxal` | `left_femur` | 0,492 mm | `left_femur`-Vertex 43 → `left_coxal`-Dreieck 125 |
| Rechts Hüftgelenk | `right_coxal` | `right_femur` | 0,492 mm | `right_femur`-Vertex 43 → `right_coxal`-Dreieck 125 |
| Links Sternoklavikulargelenk | `left_clavicle` | `sternum` | 1,183 mm | `sternum`-Vertex 1183 → `left_clavicle`-Dreieck 48 |
| Rechts Sternoklavikulargelenk | `right_clavicle` | `sternum` | 1,299 mm | `sternum`-Vertex 1640 → `right_clavicle`-Dreieck 48 |
| Links Akromioklavikulargelenk | `left_clavicle` | `left_scapula` | 1,182 mm | `left_clavicle`-Vertex 221 → `left_scapula`-Dreieck 234 |
| Rechts Akromioklavikulargelenk | `right_clavicle` | `right_scapula` | 1,182 mm | `right_clavicle`-Vertex 221 → `right_scapula`-Dreieck 234 |
| Links Glenohumeralgelenk | `left_scapula` | `left_humerus` | 3,031 mm | `left_humerus`-Vertex 286 → `left_scapula`-Dreieck 959 |
| Rechts Glenohumeralgelenk | `right_scapula` | `right_humerus` | 3,031 mm | `right_humerus`-Vertex 286 → `right_scapula`-Dreieck 959 |
| Links Knie | `left_femur` | `left_tibia` | 2,245 mm | `left_femur`-Vertex 504 → `left_tibia`-Dreieck 103 |
| Rechts Knie | `right_femur` | `right_tibia` | 2,245 mm | `right_femur`-Vertex 504 → `right_tibia`-Dreieck 103 |
| Links proximales Tibiofibulargelenk | `left_tibia` | `left_fibula` | 0,361 mm | `left_fibula`-Vertex 135 → `left_tibia`-Dreieck 128 |
| Rechts proximales Tibiofibulargelenk | `right_tibia` | `right_fibula` | 0,361 mm | `right_fibula`-Vertex 135 → `right_tibia`-Dreieck 128 |
| Links Sprunggelenk | `left_tibia` | `left_talus` | 0,088 mm | `left_talus`-Vertex 568 → `left_tibia`-Dreieck 305 |
| Rechts Sprunggelenk | `right_tibia` | `right_talus` | 0,088 mm | `right_talus`-Vertex 568 → `right_tibia`-Dreieck 305 |
| Links Subtalargelenk | `left_talus` | `left_calcaneus` | 0,115 mm | `left_calcaneus`-Vertex 237 → `left_talus`-Dreieck 1207 |
| Rechts Subtalargelenk | `right_talus` | `right_calcaneus` | 0,115 mm | `right_calcaneus`-Vertex 237 → `right_talus`-Dreieck 1207 |

**Bereich der Stichproben-Obergrenzen:** 0,088–3,031 mm.  
**AABB-Untergrenze:** 0,000 mm für alle 18 Paare.

## Interpretation – was diese Zahlen belegen und was nicht

Die Meshes liegen in ihren gespeicherten, node-transformierten Quellpositionen in räumlicher Nähe zueinander. Die Zahlen belegen nicht, dass die jeweils nächste Stelle auf den anatomisch richtigen Gelenkflächen liegt. Es wurden vollständige Meshes verglichen, nicht zuvor fachlich abgegrenzte Gelenkflächen. Ein beliebiger Randpunkt kann daher näher sein als die eigentliche Gelenkfläche.

Die Stichproben-Obergrenzen schließen auch nicht aus, dass sich Dreiecksflächen schneiden oder dass ein noch kleinerer Abstand zwischen zwei Punkten im Inneren von Dreiecken liegt. Die Null-AABB-Untergrenzen sagen nur, dass die umschließenden Boxen überlappen. Aus diesen Ergebnissen darf kein Gelenkspalt, keine Kontaktqualität, kein anatomischer Mittelpunkt und keine klinische Passung abgeleitet werden.

Die Werte sind deshalb ausschließlich ein **Screening zur Priorisierung der anschließenden Oberflächenannotation**. Es wurde keine Korrektur, Spiegelung, Verschiebung, Skalierung oder Registrierung erzeugt oder angewendet.

## Zugehörige Browser- und Integritätsnachweise

Der zugehörige A–Z-Lauf #816 wurde mit Job-Ergebnis `success` abgeschlossen; es gab keine fehlgeschlagenen Prüfschritte. Der PR-bedingte GitHub-Pages-Live-Smoke-Test (nur bei Push auf `main`) wurde dabei nicht ausgeführt. Darunter:

- 179/179 lokale GLB-Modelle im sichtbaren Skelett-Viewer geladen.
- 3D-Anatomie-Browserregression: 27/27 Prüfungen bestanden.
- Regionaler Editor: alle 36 Kandidaten sichtbar; ein echter Raycaster-Rohhit am isolierten `left_coxal`-Mesh und JSON-Export geprüft.
- Der exportierte Rohhit bleibt getrennt von den Solver-Feldern. Im ursprünglichen Plan bleiben `coordinate`, `measurementMethod` und `meshEvidence` null.
- Keine ungefangenen Browserfehler im Skelettlauf.

Der Human-Atlas-Lauf #171 / 47987206761 hat ebenfalls erfolgreich abgeschlossen: beide vollständigen Quellmanifeste, alle 3.454 Meshteile, Roh-/GZIP-Prüfung und Chromium-Integration bestanden.

## Nächste fachliche Schritte

1. Die relevanten Gelenkflächen auf den exakten, SHA-gepinnten Meshes fachlich identifizieren und getrennt annotieren.
2. Für die geometrische Distanz eine vollständige Dreieck-zu-Dreieck-Prüfung einschließlich Kanten-Kanten- und Schnittfällen ergänzen; die jetzigen Stichproben-Obergrenzen dafür nicht als exakte Werte verwenden.
3. Landmark-Definition, Quellmesh, Hit- bzw. Flächennachweis, Annotator, Messunsicherheit und unabhängige fachliche Prüfung getrennt dokumentieren.
4. Erst nach echten, homologen und unabhängig bestätigten Landmarken eine starre Registrierung als Kandidat rechnen. Residuen, Orientierung, Determinante und unabhängige Prüf-Landmarken müssen separat bewertet werden.

**Freigabestatus bleibt gesperrt:** 36 Solver-Koordinaten bleiben null, die Registrierungsanwendung bleibt deaktiviert, und PR #99 bleibt Draft. Keine Zusammenführung in `main`.
