# HalDo 3D Anatomie Pro Max — vollständiges Tibia-Randkomponenten-Inventar

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


**Auditdatum:** 09.12.2026  
**Quellstand des abgeschlossenen Inventar-Exports:** `97156ec40b3989f1e2ffbc3cf37f70e1df6b324e`  
**A–Z-/Chromium-Lauf:** [48414832881](https://github.com/haldoaios-Official/HalDo/actions/runs/48414832881) · Job `148699936240` · success  
**Artefakt:** [Artifact 16338554435](https://github.com/haldoaios-Official/HalDo/actions/runs/48414832881/artifacts/16338554435)  
**Katalog:** `models/skeleton-catalog.json`  
**Koordinatenrahmen:** zusammengesetzter gemeinsamer Körper-Quellrahmen, Längeneinheit m gemäß glTF-2.0-Formatvertrag.

## 1. Gepinnte Quell-Meshes

| Seite | Katalog-ID | Git-Blob-SHA-1 |
|---|---|---|
| Links | `left_tibia` | `3553f49a074ab5d7ab63f4ea7d40f14f6d74dca1` |
| Rechts | `right_tibia` | `4224bd8f69d43a22bddffce4998630d68f73429a` |

Die Quellmetadaten markieren die linke Tibia als aus der rechten Seite gespiegelt. Die bilaterale Prüfung findet deshalb exakt gespiegelte Punktwolken. Das ist eine Provenienz-/Konstruktionskorrespondenz und kein Nachweis natürlicher anatomischer Symmetrie.

## 2. Vollständige Topologie-Inventur

Der Chromium-Lauf dekodiert beide realen GLB-Primitives, übernimmt deren zusammengesetzte Viewer-Transformationen in den dokumentierten Körper-Quellrahmen und zählt alle Kanten mit genau einer inzidenten Fläche. Die Randkanten werden über gemeinsame POSITION-Indizes in zusammenhängende Komponenten gruppiert.

- Links: **7 geschlossene Komponenten**, insgesamt **160 Randkanten**.
- Rechts: **7 geschlossene Komponenten**, insgesamt **160 Randkanten**.
- Alle 14 Komponenten haben pro Randvertex Grad 2 und sind damit geschlossene zusammenhängende Schleifen.
- Jede Randkante besitzt genau eine inzidente Quelldreiecksfläche.
- Jede linke Komponente besitzt eine exakte, spiegelbildliche rechte Komponente mit gleicher Index-/Komponentengröße und Null-Residuum in der getesteten Spiegelkorrespondenz.
- Die Summe von 160 Kanten je Seite ist die vollständige Randkanten-Inventur dieses jeweiligen Tibia-Primitives, keine Liste von 160 Gelenkflächen.

| Komponentenindex (absteigend nach Kantenanzahl) | Kanten / Vertices je Seite | Umfang (m) | Quell-Y-Min bis Y-Max (m) | Vorläufige räumliche Einordnung |
|---:|---:|---:|---:|---|
| 0 | 36 / 36 | 0.782084 | 0.086297–0.423537 | Längs ausgedehnt; kein lokalisierter Gelenkrand |
| 1 | 35 / 35 | 0.793786 | 0.085333–0.422660 | Längs ausgedehnt; kein lokalisierter Gelenkrand |
| 2 | 31 / 31 | 0.810367 | 0.086429–0.424195 | Längs ausgedehnt; kein lokalisierter Gelenkrand |
| 3 | 20 / 20 | 0.219094 | 0.410626–0.424195 | **Proximal-endiger Randkandidat** aufgrund des höchsten Y-Bereichs |
| 4 | 17 / 17 | 0.144306 | 0.075424–0.090243 | Distal-endiger Randkandidat; bereits als 17-Punkte-Ring visualisiert |
| 5 | 11 / 11 | 0.083195 | 0.079523–0.101730 | Distal-endige lokale Randkomponente |
| 6 | 10 / 10 | 0.080520 | 0.075424–0.101489 | Distal-endige lokale Randkomponente |

Die linke/rechte Spiegelprüfung vergleicht alle 337 POSITION-Punkte pro Tibia nach Reflexion an der Viewer-Sagittalebene. Für alle sieben zugeordneten Randkomponenten ist die nearest-neighbour-Abweichung in beiden Richtungen 0. Die Komponentenindizes 0–6 stimmen jeweils mit ihrer gespiegelten Gegenkomponente überein.

## 3. Proximaler Kandidat — Index 3

Die Komponente 3 ist der einzige vollständig geschlossene Randring, dessen gesamte Y-Ausdehnung im obersten Bereich des Tibia-Quell-Meshes liegt:

- 20 POSITION-Vertices und 20 Randkanten.
- Umfang: 0.219094 m.
- Quell-Bounds X: 0.037951 bis 0.114522 m.
- Quell-Bounds Y: 0.410626 bis 0.424195 m.
- Quell-Bounds Z: -0.059887 bis -0.003067 m.
- Links und rechts: exakte gespiegelte Punkt-/Komponentenkorrespondenz.

Im isolierten Tibia-Viewer liegt der hohe Y-Endbereich am breiten oberen Knochenende. Daher ist Index 3 der **nächste geometrisch gestützte proximale Randkandidat**, den wir in der nächsten visuellen Prüfung gezielt isolieren sollten.

**Nicht belegt:** Dass diese Schleife den Tibiaplateau-Rand, die Kniegelenkfläche, die Gelenkknorpelgrenze oder eine Kontaktfläche markiert. Eine offene Mesh-Grenze kann ebenso eine Export-, Segmentierungs- oder Schnittkante sein. Die Ortsangabe „proximal-endig“ ist eine räumliche Kandidatenbeschreibung, keine anatomische Klassifikation.

## 4. Distale Kandidaten getrennt halten

Der zuvor visuell untersuchte 17-Punkte-Ring ist Index 4 und liegt am niedrigen Y-Ende. Seine frühere Dokumentation als proximal wurde korrigiert. Index 5 und 6 liegen ebenfalls im niedrigen Y-Bereich und müssen als eigene Komponenten geprüft werden; sie dürfen nicht mit Index 4 zusammengelegt werden.

Die Längsschleifen 0–2 verlaufen über nahezu die gesamte Y-Höhe des Meshes. Ihre Ausdehnung macht sie für eine automatische Zuordnung zu einem einzelnen Knie- oder Sprunggelenkbereich ungeeignet.

## 5. Technische Beleggrenze

Der erfolgreiche Chromium-Test bestätigt die Extraktion und den Abgleich von:
- exakten Katalog-IDs und Git-Blob-SHAs,
- POSITION-Indizes und Quellrahmen-Koordinaten aller 7 × 2 Komponenten,
- Quell-Bounds und Umfang je Komponente,
- Randkanten-Endpunkten und den jeweils inzidenten Dreiecksindizes,
- Schleifenabschluss, Grad-2-Bedingung und bilateraler Spiegelkorrespondenz.

Der abgeschlossene Lauf exportiert die vollständige Vertex-/Kanten-Inventur, aber noch keine vollständigen Dreiecksflächen-/One-Ring-Geometrie-Datensätze für alle 14 Komponenten. Der dafür ergänzte Runtime- und Testvertrag wird in einem nachfolgenden CI-Lauf separat geprüft und darf vor diesem Lauf nicht als bestanden gelten.

Keine GLB-Vertexdaten, Quellkoordinaten, Knoten-Transformationen oder Solver-Landmarken wurden geändert. Keine Registrierung oder anatomische Korrektur wurde berechnet oder angewendet.

## 6. Nächste konkrete Prüfung

1. Die neue Browserregression muss für alle 14 Schleifen die inzidenten Dreiecke, Dreiecksflächen, Normalen, Flächeninhalte und One-Ring-Triangles mit realen POSITION-IDs exportieren.
2. Danach Index 3 links und rechts einzeln im 3D-Viewer isolieren und separate Screenshots aus mehreren Ansichten erfassen.
3. Die proximalen 20-Punkte-Schleifen mit dem tatsächlichen proximalen Tibiakopf-Meshbereich vergleichen; anschließend die beiden Seiten anhand der Quellprovenienz getrennt protokollieren.
4. Eine anatomische Benennung erst nach visueller und unabhängiger fachlicher Bestätigung zulassen. Solange bleibt jede Komponente eine **unklassifizierte Mesh-Grenze**.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**
