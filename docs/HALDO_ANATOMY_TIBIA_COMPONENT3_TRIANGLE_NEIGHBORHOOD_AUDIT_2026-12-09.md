# HalDo 3D Anatomie Pro Max — proximale Tibia-Komponente 3: Dreiecks- und One-Ring-Audit

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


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


## 9. Vollständiger Primitive-Kontext: 98-Flächen-Shell und geometrisch deckungsgleiche Naht

**Datengrundlage:** Vollständiger links/rechts exportierter Runtime-Primitive aus dem Chromium-Artefakt [16343977548](https://github.com/haldoaios-Official/HalDo/actions/runs/48423306157/artifacts/16343977548): je Seite **337 POSITION-Vertices und 500 Dreiecke**. Die Analyse bildet Dreiecks-Nachbarschaft ausschließlich über gemeinsame, numerische POSITION-Indizes und gemeinsame Kanten. Anschließend wurden Kantenränder verschiedener Face-Shells über ihre XYZ-Endpunktkoordinaten verglichen.

### 9.1 Edge-connected Shells des gesamten Tibia-Primitives

Beide Tibiae zerfallen im indexbasierten Face-Adjacency-Graph in dieselben sieben kantenverbundenen Shells:

| Shell-Rang (absteigend nach Dreiecken) | Dreiecke | Vertices | Kanten | Randkanten | Euler |
|---:|---:|---:|---:|---:|---:|
| 0 | 121 | 77 | 197 | 31 | 1 |
| 1 | 109 | 73 | 181 | 35 | 1 |
| 2 — enthält Komponente 3 | 98 | 60 | 157 | 20 | 1 |
| 3 | 90 | 64 | 153 | 36 | 1 |
| 4 | 43 | 31 | 73 | 17 | 1 |
| 5 | 21 | 17 | 37 | 11 | 1 |
| 6 | 18 | 15 | 32 | 10 | 1 |

Jede dieser Shells besitzt einen zusammenhängenden Randgraphen mit genau einem geschlossenen Randloop; die Loopgrößen entsprechen der Zahl der Randkanten. Die sieben Face-Shells enthalten zusammen alle **500** Quell-Dreiecke. Im vollständigen Primitive gibt es keine Kante mit mehr als zwei inzidenten Dreiecken.

### 9.2 Komponente 3 ist die vollständige 20-Kanten-Grenze der 98-Dreiecks-Shell

Alle 38 Dreiecke des vorherigen Komponente-3-One-Rings liegen in derselben vollständigen Edge-connected Shell. Die gesamte Shell enthält:

- **98 Dreiecke**,
- **60 eindeutige POSITION-Vertices**,
- **157 ungerichtete Kanten**,
- Euler-Charakteristik **1**,
- genau **eine** geschlossene Randkontur mit **20 Kanten und 20 Vertices**.

Diese 20 Shell-Randkanten sind exakt dieselben POSITION-Index-Kanten wie Komponente 3. Es gibt also keinen zweiten Randloop innerhalb dieses 98-Dreiecks-Shells; Komponente 3 ist dessen vollständige indexbasierte Außen-/Schnittkontur.

### 9.3 Geometrische Gegenstücke in drei weiteren Shells

Jede der 20 Randkanten findet genau ein geometrisch deckungsgleiches Randkanten-Gegenstück in einer anderen kantenverbundenen Shell. Die drei Nachbarshells verteilen sich so:

| Nachbarshell | Dreiecke der Nachbarshell | Deckungsgleiche Kanten |
|---:|---:|---:|
| 0 | 121 | 7 |
| 1 | 109 | 6 |
| 3 | 90 | 7 |
| **Summe** | — | **20/20** |

Für alle 20 Kanten stimmen beide XYZ-Endpunkte in den exportierten Runtime-Koordinaten exakt überein; maximaler berechneter Endpunkt-Residual: **0 m**. Die Gegenstücke verwenden jedoch jeweils andere POSITION-Indizes. Die Kanten sind im GLB also geometrisch deckungsgleich, aber nicht topologisch verschweißt. Die 20 Kanten werden vollständig und ohne wiederverwendetes Gegenstück auf die drei Nachbarshells abgebildet.

### 9.4 Übergang der Flächennormalen über die Naht

Für jedes der 20 Kantenpaare wurden die Dreiecksnormalen beiderseits aus den dekodierten Quellkoordinaten berechnet. Wegen der möglichen Winding-Umkehr durch die negative Determinante des gespeicherten Spiegel-Node-Transforms wird hier nur der **unorientierte spitze Winkel** zwischen den Normalen angegeben:

- Anzahl: **20**,
- Minimum: **0,112°**,
- Median: **16,795°**,
- Mittelwert: **19,734°**,
- Maximum: **55,099°**.

Die Normalenübergänge sind damit nicht überall gleich glatt. Diese Winkel beschreiben ausschließlich die lokale Triangulationsgeometrie über die geometrisch deckungsgleiche Naht; sie identifizieren weder Gelenkflächen noch Knorpel oder andere anatomische Strukturen.

### 9.5 Technische Einordnung

Der neue Vollmesh-Befund verändert die vorläufige Einordnung wesentlich:

> Komponente 3 ist die 20-Kanten-Grenze einer eigenen proximalen 98-Dreiecks-Face-Shell. Alle 20 Grenzkanten haben koordinatengleiche Gegenkanten in drei weiteren, über POSITION-Indizes getrennten Face-Shells. Das spricht stark für eine **nicht verschweißte, geometrisch deckungsgleiche Mesh-Naht bzw. Segmentgrenze** im Quell-GLB.

Damit ist die 20-Punkte-Kontur gerade **kein Nachweis für einen anatomisch freien Rand, ein Tibiaplateau, eine Gelenkfläche oder einen Knorpelrand**. Die Geometrie kann nach dem Zusammenführen der Teil-Shells räumlich kontinuierlich wirken, obwohl ihre POSITION-Indizes topologisch getrennt bleiben. Eine anatomische Benennung bleibt gesperrt.

### 9.6 Folge-CI für diese neue Nahtprüfung

Die Regression `scripts/test-anatomy-skeleton-browser.mjs` wurde um diese Nachweise erweitert: sieben vollständige Edge-connected Shells, 98-Flächen-Shell, 20/20 identische Randindex-Kanten, eindeutige geometrische Gegenkanten in den drei Nachbarshells, unterschiedliche POSITION-Indizes und höchstens (10^{-7}) m Endpunkt-Residual.

**Lokale Reproduktion:** Die neue JavaScript-Prüflogik wurde gegen den exportierten JSON-Datensatz ausgeführt und bestand links wie rechts.  
**GitHub-CI für Komponente 3:** Die Vollshell-/Nahtregression ist inzwischen im A–Z-Workflow [#48427018180](https://github.com/haldoaios-Official/HalDo/actions/runs/48427018180), Job 148743227618, Schritt 23 erfolgreich gelaufen. Der Log bestätigt die 98-Dreiecke-Shell sowie 20/20 geometrisch deckungsgleiche Gegenkanten auf beiden Seiten. Derselbe Job meldet außerdem "HalDo 3D Anatomy browser: 27/27 checks passed" und "HalDo assembled skeleton browser: all checks passed (179/179 GLBs)."

**Visualisierte Vollmesh-Lage:** Die lokale, aus den 337 Positionspunkten und 500 Dreiecken erstellte Draufsicht zeigt den 98-Flächen-Shell (blau), Nachbarshells (grau) und den originalen 20-Kanten-Ring (rosa). Sie ist eine geometrische Quellraum-Projektion, keine anatomische Bildgebung.

**Freigabestatus unverändert:** PR #99 bleibt Draft. `main` wurde nicht verändert.


### 9.4.1 Liegen die beiden Flächen auf unterschiedlichen Seiten der Nahtkante?

Als zusätzliche lokale Geometrieprüfung wurde pro deckungsgleicher Kante der Vektor vom Kantenmittelpunkt zum jeweils dritten Dreiecksvertex genommen und seine Kanten-parallele Komponente entfernt. Der Winkel zwischen diesen beiden verbleibenden Richtungen beschreibt, ob die zwei angrenzenden Flächen beiderseits der gemeinsamen Kante weiterlaufen oder in dieselbe Seite zeigen.

| Kennwert | Ergebnis über 20 Kantenpaare |
|---|---:|
| Anzahl | 20 |
| Minimum | 124,901° |
| Median | 163,205° |
| Mittelwert | 160,266° |
| Maximum | 179,888° |
| Paare mit Winkel über 90° | 20/20 |

Alle 20 Flächenpaare laufen in dieser lokalen Querschnittsprüfung auf **entgegengesetzten Seiten** der geometrisch gemeinsamen Kante weiter; kein Paar zeigt beide dritten Vertices auf dieselbe Kantenseite. Das stützt die Interpretation einer zusammenpassenden, aber indexbasiert unverschweißten Mesh-Naht und spricht gegen eine bloße doppelte Überlagerung zweier Flächen auf derselben Seite. Es bleibt eine geometrische Nahtdiagnose und keine anatomische Klassifikation; diese zusätzliche Seitenprüfung ist als lokale Auswertung dokumentiert, nicht als separater CI-Grenzwert erzwungen.


## 10. Vollständiges Sieben-Schalen-Nahtnetz der Tibia – 10.12.2026

### 10.1 Datenbasis und Shell-Zuordnung
Die aktuelle A–Z-Laufzeit-Evidenz aus Run [#48427018180](https://github.com/haldoaios-Official/HalDo/actions/runs/48427018180), Job 148743227618, Artifact 16344447935, wurde erneut ausgewertet. Sie enthält pro Tibia 337 Quell-POSITION-Einträge und 500 Dreiecke.

Links und rechts zerfällt die indexbasierte Face-Adjacency exakt in sieben kantenverbundene Schalen:

| Schale (Dreiecke) | 121 | 109 | 98 | 90 | 43 | 21 | 18 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Boundary-Loop (Kanten) | 31 | 35 | 20 | 36 | 17 | 11 | 10 |

Jede der sieben inventarisierten Quellkonturen stimmt kantenweise exakt mit der vollständigen Randkontur genau einer dieser Schalen überein. Alle sieben Schleifen sind geschlossen; ihre Kantenanzahl beträgt in Komponentenreihenfolge 36, 35, 31, 20, 17, 11, 10.

### 10.2 Alle sieben Konturen sind geometrisch gepaarte Segmentnähte
Über alle sieben Shells gibt es 160 Randkanten-Einträge. Nach Vergleich der vollständigen XYZ-Endpunkte fallen sie zu genau **80 geometrischen Kantenpaaren** zusammen:
- jedes geometrische Randsegment kommt exakt zweimal vor;
- die beiden Kopien liegen jeweils in unterschiedlichen kantenverbundenen Shells;
- jede Paarung verwendet unterschiedliche POSITION-Indizes;
- maximaler Endpunkt-Residual in der exportierten Quelle: **0 m**;
- keine unpaarige, mehrfach überlagerte oder wiederverwendete Randkante blieb übrig.

Die 80 Paarungen verteilen sich auf diese Shell-Nachbarschaften:

| Shell-Paar (Dreiecke) | Geometrische Kantenpaare |
|---|---:|
| 18 / 121 | 3 |
| 18 / 21 | 3 |
| 18 / 43 | 4 |
| 21 / 43 | 3 |
| 21 / 90 | 5 |
| 43 / 90 | 1 |
| 43 / 109 | 5 |
| 43 / 121 | 4 |
| 90 / 98 | 7 |
| 90 / 109 | 15 |
| 90 / 121 | 8 |
| 98 / 109 | 6 |
| 98 / 121 | 7 |
| 109 / 121 | 9 |
| **Summe** | **80** |

Damit sind alle sieben inventarisierten Konturen technisch als nicht verschweißte, geometrisch zusammenfallende Shell-Grenzen belegt. Es gibt keinen Beleg dafür, sie als freie anatomische Ränder zu benennen.

### 10.3 Koordinatenverschweißte Topologie – reine Prüfrekonstruktion
Als Diagnose wurde eine separate Koordinaten-Weld-Rekonstruktion berechnet. Dabei wurde **kein** Quell-GLB verändert und kein Runtime-Mesh umgeschrieben. Auf beiden Seiten resultiert:
- 252 eindeutige koordinatenbasierte Vertices,
- 750 eindeutige Kanten,
- 500 Dreiecke,
- jede Kante mit genau zwei inzidenten Dreiecken,
- ein zusammenhängender Face-Komplex mit allen 500 Dreiecken,
- Euler-Charakteristik **2**,
- jeder Vertex-Link ist genau ein geschlossener Zyklus,
- 0 widersprüchliche gemeinsame Kantenorientierungen.

Das ist ein geschlossener, zusammenhängender 2-Manifold-Nachweis für die **koordinatenverschweißte Prüfrekonstruktion** der Quell-Tibia. Die gespeicherten POSITION-Indizes bleiben im Original weiterhin in sieben getrennten Face-Shells organisiert. Die Rekonstruktion dient nur zum Nachweis der geometrischen Nahtkontinuität und ist keine Änderung am HalDo-Modell.

### 10.4 Neue automatisierte Regression und Status
Die Datei scripts/test-anatomy-skeleton-browser.mjs enthält jetzt zusätzlich auditCompleteTibiaSeamNetwork(side). Die neue Prüfung erzwingt:
- alle sieben Shell-Größen und sieben Konturen;
- die exakte Zuordnung jeder Quellkontur zu genau einer vollständigen Shell-Grenze;
- 160 Boundary-Einträge als 80 eindeutige, exakt gepaarte geometrische Nahtkanten;
- die gepinnte Verteilung der Shell-Nachbarschaften;
- 252/750/500 bei Koordinaten-Weld;
- Kantenvalenz 2, eine Face-Komponente, Euler 2, geschlossene Vertex-Links und konsistente Dreiecksorientierung.

**Lokale Reproduktion:** node --check und der separate Node-Datensatztest gegen das CI-Artefakt bestanden links und rechts mit denselben Kennwerten.  
**GitHub-CI für den vollständigen Sieben-Schalen-Test:** Bestanden im A–Z-Run [#48430633481](https://github.com/haldoaios-Official/HalDo/actions/runs/48430633481), Job 148755973906. Schritt 23 meldet `PASS Complete tibia seven-shell seam network and coordinate-welded closed surface` für beide Seiten. Im selben Job bestanden `HalDo 3D Anatomy browser: 27/27 checks passed` und `HalDo assembled skeleton browser: all checks passed (179/179 GLBs)`. Human-Atlas-Run #48430633482, Job 148755973238, bestand ebenfalls den Chromium-Regressionsschritt.

**Anatomische Klassifikation bleibt gesperrt.** Geprüft sind Quell-IDs, POSITION-Indizes, Dreiecke, Koordinaten, Shell-Nachbarschaften und Topologie; daraus folgt keine Validierung eines Tibiaplateaus, einer Knorpelgrenze oder anderer klinischer Strukturen.

**Freigabestatus unverändert:** PR #99 bleibt Draft, offen und ungemergt. main blieb unangetastet.


## 11. Tibia-Flächenqualität, Volumen und nicht-adjazente Selbstüberschneidungen – 10.12.2026

### 11.1 Prüfaufbau
Die zusätzliche Flächenprüfung verwendet dieselbe links/rechts bilaterale 337-POSITION-/500-Dreiecke-Quelle aus dem CI-Artefakt [#48430633481](https://github.com/haldoaios-Official/HalDo/actions/runs/48430633481), Artifact 16347479504. Die Koordinatenverschweißung ist ausschließlich eine Prüfrekonstruktion mit 1e-8-m-Koordinatenquantisierung. Weder GLB noch Viewer-Mesh wurden geändert.

### 11.2 Dreiecksqualität
Für beide Tibiae ergaben sich identische Messwerte:
- 252 koordinatenbasierte Vertices und 500 Dreiecke;
- 500/500 eindeutige Dreiecke, keine Duplikate;
- kein kollabiertes Dreieck und kein degenerierter Flächeninhalt;
- kleinster Dreiecksflächeninhalt: **5,36852 × 10⁻⁶ m²**;
- gesamte Oberflächenfläche: **0,0417451791 m²**;
- kleinster gemessener Innenwinkel: **1,00450°**;
- größtes Verhältnis längste/kurzeste Dreieckskante: **23,81157**.

Die niedrigsten Innenwinkel liegen bei Quell-Dreiecken **480** (1,00450°) und **481** (1,04318°). Die höchsten Kantenlängenverhältnisse liegen bei Dreieck **316** (23,81157) und **394** (23,43481). Alle vier bleiben als **Geometrie-Qualitätsbeobachtungen** offen. Es wurde weder geglättet noch remeshed, gelöscht oder eine Geometrie korrigiert. Ein spitzer Winkel bzw. ein hohes Kantenverhältnis allein beweist keinen Quellfehler; dafür wären Originaldaten oder eine fachliche Referenz nötig.

### 11.3 Eingeschlossener Volumenbetrag
Die konsistent orientierte, koordinatenverschweißte Oberfläche liefert:
- linke Tibia: signiertes Volumen **−0,0003083316487 m³**;
- rechte Tibia: signiertes Volumen **+0,0003083316487 m³**;
- gleicher absoluter Volumenbetrag: **0,0003083316487 m³**.

Die entgegengesetzten Vorzeichen sind mit der gespiegelten bilateralen Geometrie vereinbar. Sie liefern keine Aussage darüber, welche Flächenseite anatomisch außen liegt. Der Betrag ist ein numerischer Geschlossenheits-/Plausibilitätswert der Prüfrekonstruktion, keine klinische Volumenmessung.

### 11.4 Nicht-adjazente Dreiecksüberschneidungen
Alle Dreieckspaare, die **keinen gemeinsamen koordinatenverschweißten Vertex** besitzen, wurden gegen eine AABB-Breitphase und anschließend mit einem 3D-Separating-Axis-Projektionstest geprüft:
- betrachtete nicht vertex-adjazente Paare: **121.592** je Seite;
- AABB-Kandidaten für den präzisen Dreieckstest: **317** je Seite;
- gefundene nicht-adjazente Dreiecksüberschneidungen: **0** je Seite;
- Projektions-/Abstandstoleranz: **1 × 10⁻¹⁰ m**.

Diese Aussage gilt ausdrücklich für nicht vertex-adjazente Paare. Flächenpaare, die einen gemeinsamen Vertex besitzen, werden nicht als voneinander unabhängige Paare klassifiziert; ihre lokale Topologie wird separat durch die geschlossenen Vertex-Link-Zyklen geprüft. Der Befund ist damit ein begrenzter Selbstüberschneidungs-Audit, keine Behauptung über jede denkbare Kontakt- oder Faltungsform an gemeinsamen Vertices.

### 11.5 Automatisierte Regression und Freigabegrenze
Die Datei scripts/test-anatomy-skeleton-browser.mjs enthält jetzt die Funktion auditTibiaSurfaceQuality(side). Die Prüfung verlangt:
- genau 252 koordinatenverschweißte Vertices und 500 Dreiecke;
- keine degenerierten oder doppelten Dreiecke;
- positive, endliche Flächeninhalte und einen plausiblen endlichen Volumenbetrag;
- 121.592 nicht vertex-adjazente Paarprüfungen;
- genau 317 Breitphasen-Kandidaten und null gemeldete nicht-adjazente Dreiecksüberschneidungen;
- gleiche absolute Volumina und entgegengesetzte Vorzeichen der gespiegelten Seiten.

**Lokale Reproduktion:** Das separate Node-Prüfskript gegen das exportierte CI-JSON bestand auf beiden Seiten mit exakt den oben angegebenen Kennwerten.  
**GitHub-CI für diese neue Flächenqualitätsprüfung:** Commit 76be86e3fee69c6c594c764a98a302fb41f02240; A–Z-Run [#48462505286](https://github.com/haldoaios-Official/HalDo/actions/runs/48462505286), Job 148866133808. Bei letzter Abfrage war der Job noch vor dem Anatomie-Schritt; Schritt 22 (Anatomy Chromium) lief, Schritt 23 (assembled 179-part skeleton browser mit diesen neuen Assertions) war noch ausstehend. Human-Atlas-Run [#48462505257](https://github.com/haldoaios-Official/HalDo/actions/runs/48462505257), Job 148866133518, war im Chromium-Regressionsschritt.

**Keine Freigabe durch lokale Auswertung allein.** Die 1°-Flächen und hohen Kantenverhältnisse bleiben Beobachtungspunkte; es wird keine Anatomie daraus abgeleitet und keine Quellgeometrie verändert. main bleibt unangetastet, PR #99 bleibt Draft.


## 12. Talus – vollständiges Zehn-Schalen-Nahtnetz und Oberflächenprüfung – 10.12.2026

### 12.1 Indexbasierte Quellstruktur
Die Talus-Paare links/rechts wurden aus demselben bilateralen Laufzeit-Artefakt [#48430633481](https://github.com/haldoaios-Official/HalDo/actions/runs/48430633481), Artifact 16347479504, ausgewertet. Jede Seite enthält 890 Quell-POSITION-Einträge und 1.404 Dreiecke.

Die indexbasierte Topologie zerfällt auf beiden Seiten in zehn kantenverbundene Schalen mit diesen Dreieckszahlen:

264, 181, 164, 156, 153, 152, 130, 77, 69, 58

Die zehn geschlossenen Quell-Randkonturen haben in absteigender Kantenanzahl:

50, 46, 43, 40, 39, 34, 28, 27, 25, 24

Die Quellkanten-Valenz ist 356 Randkanten (Valenz 1), 1.928 innere Kanten (Valenz 2) und null nicht-manifold Kanten. Die zehn vollständigen inventarisierten Randkonturen stimmen jeweils exakt mit den vollständigen Grenzen von zehn unterschiedlichen Face-Shells überein.

### 12.2 Geometrisch deckungsgleiche Nähte
Die zehn Shell-Grenzen enthalten zusammen **356 Randkanten-Einträge**. Nach Abgleich beider XYZ-Endpunkte bilden sie genau **178 geometrische Nahtpaare**:
- jedes geometrische Randsegment liegt genau zweimal vor;
- die beiden Kantenkopien gehören jeweils unterschiedlichen Face-Shells;
- jede Paarung verwendet getrennte POSITION-Indizes;
- maximaler Endpunkt-Residual im Quellraum: **0 m**;
- keine unpaarige oder mehrfach überlagerte Randkante.

Die 178 Paare verbinden die zehn Shells über 24 unterschiedliche Shell-Nachbarschaften. Die bilaterale Spiegelprüfung umfasst alle 890 Quellpunkte beider Seiten.

### 12.3 Koordinatenverschweißte Topologie – reine Prüfrekonstruktion
Die zehn Shells lassen sich auf beiden Seiten rein rechnerisch über identische XYZ-Koordinaten zu einer geschlossenen Fläche zusammenführen. Diese Prüfrekonstruktion verändert weder Quell-GLB noch Runtime-Mesh:
- 704 eindeutige koordinatenbasierte Vertices aus 890 POSITION-Einträgen;
- 2.106 eindeutige Kanten;
- 1.404 Dreiecke;
- jede Kante mit genau zwei inzidenten Flächen;
- ein zusammenhängender Face-Komplex mit allen 1.404 Dreiecken;
- Euler-Charakteristik **2**;
- jeder Vertex-Link ist genau ein geschlossener Zyklus;
- null widersprüchliche gemeinsame Kantenorientierungen.

### 12.4 Talus-Flächenqualität und nicht-adjazente Überschneidungen
Die lokale Flächenprüfung liefert auf beiden Seiten dieselben Werte:
- 1.404 eindeutige Dreiecke, keine Duplikate oder degenerierten Flächen;
- kleinster Dreiecksflächeninhalt: **2,31959 × 10⁻⁷ m²**;
- Oberflächenfläche: **0,0063527735 m²**;
- kleinster Innenwinkel: **2,94214°**;
- größtes Verhältnis längste/kurzeste Dreieckskante: **7,99551**;
- signiertes Volumen links: **−0,00003190491945 m³**;
- signiertes Volumen rechts: **+0,00003190491945 m³**;
- gleicher absoluter Volumenbetrag: **0,00003190491945 m³**.

Der nicht-adjazente Selbstüberschneidungstest betrachtet **975.925 Dreieckspaare je Seite**, davon 639 AABB-Breitphasen-Kandidaten. Der 3D-Separating-Axis-Test findet **null** Überschneidungen. Toleranz: **1 × 10⁻¹⁰ m**. Paare mit gemeinsamem koordinatenverschweißten Vertex sind ausdrücklich ausgeschlossen; deren lokale Topologie wird separat durch die geschlossenen Vertex-Link-Zyklen geprüft. Dies ist daher kein uneingeschränkter Nachweis sämtlicher denkbarer Kontaktformen an gemeinsamen Vertices.

### 12.5 Qualitätsbeobachtung und CI-Gate
Die schwächste Winkelqualität ist mit 2,94214° deutlich weniger spitz als die beiden 1°-Flächenkandidaten der Tibia, bleibt aber eine gemessene Quellmesh-Eigenschaft. Es wurde weder geglättet, remeshed, gelöscht noch irgendeine Anatomie aus Randkonturen abgeleitet.

Die Browserregression in scripts/test-anatomy-skeleton-browser.mjs wurde um auditCompleteTalusSeamNetwork(side) und auditTalusSurfaceQuality(side) erweitert. Ein separates lokales Node-Prüfskript gegen das exportierte CI-JSON bestand links und rechts mit den genannten Kennwerten.

**Neue GitHub-CI für die Talus-Erweiterung:** Code-Commit 3b8274075cf0889b518ce5f8abd74ff6c420e82b; A–Z-Run [#48463266490](https://github.com/haldoaios-Official/HalDo/actions/runs/48463266490), Job 148868742490. Bei letzter Abfrage waren die Vorprüfungen erfolgreich, Schritt 12 (System-Center-Chromium) lief; die Anatomie-Schritte 22 und 23 waren noch ausstehend. Human-Atlas-Run [#48463266510](https://github.com/haldoaios-Official/HalDo/actions/runs/48463266510), Job 148868742544, war im Chromium-Regressionsschritt 9. Der Talus-Test gilt erst nach dem erfolgreichen A–Z-Schritt 23 als CI-bestätigt.

**Freigabegrenze:** Das Talus-Resultat beschreibt Quellmesh-Shells und deren geometrische Nahtkontinuität. Es validiert keine Gelenkfläche, Knorpelgrenze oder klinische Anatomie. PR #99 bleibt Draft, offen und ungemergt; main bleibt unverändert.
