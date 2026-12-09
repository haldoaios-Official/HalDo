# HalDo 3D Anatomie Pro Max — proximale Tibia-Komponente 3: Dreiecks- und One-Ring-Audit

**Auditdatum:** 09.12.2026  
**Ausgangs-Chromium-Lauf:** [A–Z-Run 48419411553](https://github.com/haldoaios-Official/HalDo/actions/runs/48419411553) · Job `148716269422` · success  
**Ausgangsartefakt:** [Artifact 16342695874](https://github.com/haldoaios-Official/HalDo/actions/runs/48419411553/artifacts/16342695874)  
**Ausgangs-Commit:** `2f8089f0525994939f23cb7d7beb7ce072d3b291`  
**Aktuelle Folgeprüfungen:** siehe Abschnitt 8; neu ergänzte Topologie- und Vollmesh-Assertions gelten bis zum grünen Lauf ausdrücklich als ausstehend.

## 1. Gepinnte Quell-Meshes und Rahmen

| Seite | Katalog-ID | Git-Blob-SHA-1 |
|---|---|---|
| Links | `left_tibia` | `3553f49a074ab5d7ab63f4ea7d40f14f6d74dca1` |
| Rechts | `right_tibia` | `4224bd8f69d43a22bddffce4998630d68f73429a` |

Die Geometrie wurde aus den dekodierten Runtime-GLB-Primitives entnommen, mit den gespeicherten Szenen-/Node-Transformationen in den gemeinsamen Viewer-Quellrahmen überführt. Die Koordinaten werden in Metern gemäß glTF-2.0-Formatvertrag ausgegeben. Der Formatvertrag ersetzt keine unabhängige Größenkalibrierung.

Die linke Tibia-Quelle ist im GLB ausdrücklich als aus der rechten Seite gespiegelt markiert (Node-Skalierung mit negativer Determinante). Die exakte Links/Rechts-Übereinstimmung ist deshalb eine Herkunfts-/Konstruktionskorrespondenz, kein Nachweis natürlicher bilateraler Symmetrie.

## 2. Komponente 3 — tatsächlicher Randring

Komponente 3 ist auf beiden Tibiae ein geschlossener Randring mit jeweils:

- **20 eindeutigen POSITION-Vertices** und **20 Randkanten**,
- **19 unterschiedlichen inzidenten Quelldreiecken**,
- Umfang **0,2190935325 m**,
- X-Bounds links **0,0379505381 bis 0,1145222932 m**,
- Y-Bounds **0,4106255174 bis 0,4241949022 m**,
- Z-Bounds **−0,0598872975 bis −0,0030668043 m**.

Die 20 Rand-POSITION-Indizes sind:  
`8, 29, 31, 34, 41, 50, 52, 54, 57, 63, 75, 78, 82, 83, 87, 97, 98, 113, 115, 116`.

Die 20 Kanten besitzen zusammen 19 unterschiedliche inzidente Dreiecke: 18 dieser Dreiecke liegen jeweils an einer Ringkante, ein Dreieck ist mit zwei Ringkanten inzident. Jede einzelne Randkante hat exakt eine inzidente Quelldreiecksfläche.

## 3. Lage gegenüber dem vollständigen Tibia-Mesh

Die bisherige Bounds-Messung am vollständigen dekodierten Mesh ergab eine Y-Ausdehnung von **0,3591397107 m**:

- vollständige Tibia: Y **0,0754240453 bis 0,4345637560 m**,
- Komponente 3: Y **0,4106255174 bis 0,4241949022 m**,
- Unterkante der Komponente bei **93,3346 %** der gesamten Y-Ausdehnung,
- Oberkante bei ungefähr **97,111 %**,
- Abstand der Ring-Oberkante zum höchsten Mesh-Y-Punkt: **10,3689 mm**.

Das stützt die räumliche Bezeichnung **proximal-endiger Randkandidat** innerhalb dieses Viewer-Koordinatenrahmens. Es beweist weder, dass der Ring am obersten Knochenrand liegt, noch dass er eine Tibiaplateau-, Kniegelenk- oder Knorpelgrenze darstellt.

Die Ring-Bounds erstrecken sich über etwa **76,572 mm X**, **13,569 mm Y** und **56,821 mm Z**. Eine aus den 20 Ringpunkten berechnete Best-Fit-Ebene hat einen maximalen Punktabstand von etwa **5,920 mm** (Median **1,406 mm**). Der Ring ist also kein planarer Kreis; eine einfache Ebenen-/Kreisannahme wäre unzutreffend. Die normalisierte PCA-Best-Fit-Normale beträgt ungefähr **(0,0831; 0,9954; 0,0471)** und liegt damit etwa **5,48°** von der positiven Y-Achse entfernt. Im HalDo-Viewer ist Y die Längsrichtung der zusammengesetzten Tibia; die Kontur liegt folglich annähernd quer zu dieser Achse. Das ist eine räumliche Orientierungsmessung, keine Bestätigung einer Gelenkflächenebene.

## 4. Tatsächlicher One-Ring der 20 POSITION-Vertices

Der One-Ring umfasst alle Quell-Dreiecke, die mindestens einen der 20 Rand-Vertices verwenden:

| Messgröße | Links | Rechts |
|---|---:|---:|
| One-Ring-Dreiecke | 38 | 38 |
| unterschiedliche POSITION-Vertices | 38 | 38 |
| unterschiedliche ungerichtete Kanten | 76 | 76 |
| Dreiecke mit 1 Ring-Vertex | 18 | 18 |
| Dreiecke mit 2 Ring-Vertices | 19 | 19 |
| Dreiecke mit 3 Ring-Vertices | 1 | 1 |
| degenerierte Dreiecke | 0 | 0 |
| Summe der Dreiecksflächen | 0,001146167691 m² | 0,001146167691 m² |

Die One-Ring-Fläche beträgt damit etwa **1.146,168 mm²**. Die 19 randinzidenten Dreiecke tragen rund **594,410 mm²**, die übrigen 19 One-Ring-Dreiecke rund **551,757 mm²** bei. Die einzelnen Flächen reichen von etwa **8,168 mm²** bis **86,182 mm²**; der Median liegt bei etwa **21,590 mm²**.

### 4.1 Nachbarschaft und Randstruktur

Aus den Dreiecksindizes wurden alle ungerichteten Kanteninzidenzen neu aufgebaut:

- **38 Kanten** besitzen genau eine One-Ring-Fläche (Patch-Rand).
- **38 Kanten** besitzen genau zwei One-Ring-Flächen (innere Manifold-Kanten).
- Es gibt keine Kante mit mehr als zwei inzidenten One-Ring-Flächen.
- Die 38 Patch-Randkanten zerfallen in zwei getrennte geschlossene Konturen: die ursprünglichen **20 Komponente-3-Kanten** und eine zusätzliche **18-Kanten-Frontier**.
- Die beiden Randgraphen haben durchgehend Vertex-Grad 2.
- Alle 38 Dreiecke bilden über gemeinsame Kanten genau eine zusammenhängende Flächenkomponente.
- Die 38 gemeinsamen Innenkanten werden von den beiden angrenzenden Dreiecken jeweils in entgegengesetzter Richtung durchlaufen; die lokale Triangulation ist damit konsistent orientierbar.
- Alle 38 Vertex-Links sind jeweils ein zusammenhängender Pfad mit genau zwei Endpunkten; es wurden keine verzweigenden oder getrennten lokalen Links gefunden.

Mit (V=38), (E=76), (F=38) ergibt sich die Euler-Charakteristik (V-E+F=0). Zusammen mit einer zusammenhängenden orientierbaren Fläche und zwei Randkonturen ist die One-Ring-Topologie **annulusartig (ein triangulierter Band-/Ringstreifen)**.

Das ist eine Aussage über die diskrete Topologie dieses Mesh-Patches. Sie identifiziert keine anatomische Ringstruktur, keinen Knorpelring und keine Gelenkfläche. Ein möglicher geometrischer Selbstschnitt der eingebetteten Fläche ist durch diese topologische Zählung allein ebenfalls nicht ausgeschlossen.

### 4.2 Flächennormalen und Krümmungsindikatoren

Über die 38 gemeinsam gekoppelten Innenkanten wurden die Winkel zwischen den angrenzenden Dreiecksnormalen ausgewertet:

- Minimum **3,775°**,
- Median **19,909°**,
- Mittelwert **23,336°**,
- Maximum **59,758°**.

Dies beschreibt die lokale Richtungsänderung der aus der Dreiecksreihenfolge berechneten Normalen. Die Ursprungs-Node-Transformation der linken Tibia besitzt eine negative Determinante; die absolute Vorzeichenrichtung der Normalen wird daher nicht als anatomisch außen/innen interpretiert. Für diese lokale Auswertung werden nur die Winkel zwischen benachbarten Normalen herangezogen.

## 5. Links/Rechts-Korrespondenz

Nach Spiegelung an der Viewer-Sagittalebene stimmen die 20 Ringpositionen der linken und rechten Komponente 3 mit Null-Residuum in der geprüften Punktkorrespondenz überein. Beide Seiten besitzen dieselbe Dreiecksanzahl, One-Ring-Flächen-Summe, Kantenvalenz und dieselben beiden Randkonturgrößen (20 und 18).

Wegen der expliziten Spiegelherkunft der linken Quell-Tibia ist das kein unabhängiger anatomischer Seitenvergleich und kein Beleg dafür, dass ein realer menschlicher Körper diese Symmetrie aufweist.

## 6. Anatomische Einordnung — bewusst noch offen

Der Befund reicht für folgende Aussage:

> Komponente 3 ist ein proximal gelegener, geschlossener 20-Kanten-Mesh-Rand. Ihr lokaler One-Ring ist ein zusammenhängender, nicht degenerierter, annulusartiger triangulierter Oberflächenstreifen mit einer zweiten 18-Kanten-Randkontur.

Der Befund reicht **nicht** für die Benennung als Tibiaplateau, Gelenkfläche, Gelenkknorpelrand, Meniskusansatz, Intercondylärregion oder proximaler Tibiofibular-Kontakt. Eine offene Kontur kann auch aus Export-, Segmentierungs- oder Schnittgrenzen entstehen. Keine anatomische Bezeichnung wurde in den Katalog übernommen; keine Koordinate, Transformation oder Solver-Landmarke wurde geändert.

## 7. Reproduzierbare Ausgangsbelege

- [A–Z-/Chromium-Run 48419411553](https://github.com/haldoaios-Official/HalDo/actions/runs/48419411553)
- [Boundary-Visual-Evidence-Artefakt 16342695874](https://github.com/haldoaios-Official/HalDo/actions/runs/48419411553/artifacts/16342695874)
- [Runtime: skeleton-atlas.js](../HalDo/apps/anatomy/skeleton-atlas.js)
- [Chromium-Regressionsdatei](../scripts/test-anatomy-skeleton-browser.mjs)

Das Artefakt enthält die bilateral exportierten Randkomponenten, vollständigen Randdreiecks-Zeugen und One-Ring-Datensätze der Tibia-Komponente 3. Die im Artefakt enthaltenen Viewer-Screenshots dokumentieren die bisherige Vier-Komponenten-Overlayansicht; sie sind **keine** dedizierten Screenshots der Komponente 3.

## 8. Neue Folgeprüfungen im aktuellen Draft-Zweig

Nach dem ersten grünen Datenlauf wurden zusätzliche Browser-Assertions ergänzt:

1. One-Ring-Kantenvalenzen, die zwei getrennten Randkonturen (20/18), Face-Connectivity und Euler-Charakteristik.
2. Gegenläufige Orientierung der beiden angrenzenden Dreiecke an jeder gemeinsamen Kante.
3. Vertex-Link-Pfade für alle 38 One-Ring-Vertices.
4. Normaleinheitslängen, lokale Normalenwinkel und die gemessene Flächensumme.
5. Export der vollständigen 337 Runtime-POSITION-Punkte und aller Tibia-Dreiecksindizes, damit Bounds und Lage des proximalen Kandidaten unabhängig gegen das komplette Primitive gegengeprüft und später im Gesamtmesh visualisiert werden können.

**Diese neu ergänzten Folgeprüfungen gelten erst nach einem erfolgreichen Chromium-Lauf auf dem aktuellen Commit als bestanden.** Die ältere grüne Ausgangsprüfung bestätigt bereits die 19 inzidenten Quelldreiecke, 38 One-Ring-Dreiecke, Flächensummen und Bounds; sie bestätigt nicht rückwirkend die neu ergänzten Test-Assertions.

**Freigabestatus:** PR #99 bleibt offen und Draft. `main` bleibt unverändert. Keine anatomische Klassifikation oder Registrierung ist freigegeben.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**
