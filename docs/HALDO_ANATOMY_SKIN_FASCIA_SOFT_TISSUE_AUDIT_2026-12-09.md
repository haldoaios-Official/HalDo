# HalDo 3D Anatomie Pro Max – Haut-, Faszien-, Unterhaut- und Weichteil-Audit

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


**Auditdatum:** 09.12.2026  
**Gepinnte Quelle:** [slorksmo/Human-Atlas@5bb5713aab18d7fe9380c3339eb09f173491ea06](https://github.com/slorksmo/Human-Atlas/tree/5bb5713aab18d7fe9380c3339eb09f173491ea06)  
**Manifeste:** [atlas.json](https://github.com/slorksmo/Human-Atlas/blob/5bb5713aab18d7fe9380c3339eb09f173491ea06/public/models/atlas.json) · [atlas-female.json](https://github.com/slorksmo/Human-Atlas/blob/5bb5713aab18d7fe9380c3339eb09f173491ea06/public/models/atlas-female.json)  
**Geltungsbereich:** Quell-ID-Inventar, Mesh-Metadaten, technische Datenprüfung und Grenzen der bisherigen Browserabnahme. Dieses Dokument ist keine anatomische Vollständigkeitsbescheinigung und keine klinische Freigabe.

## 1. Prüfstatus – Definition

| Status | Bedeutung |
|---|---|
| **Quelle + Mesh technisch geprüft** | Quell-ID und Mesh-Metadaten sind im gepinnten Manifest vorhanden; der bestehende Vollquellen-Audit hat die Meshdaten dekodiert und auf endliche Positionen, gültige Indizes und Quell-Bounds geprüft. |
| **Systemgruppe im Browser geladen** | Der Chromium-Test hat die jeweilige Quellsystemgruppe bzw. das Profil geladen. Das beweist noch keine isolierte visuelle oder anatomische Abnahme jedes Meshes. |
| **Einzelmesh im gemeinsamen Profil auswählbar** | Ein gezielter Browsernachweis hat die Quell-ID im geladenen Profil ausgewählt. |
| **Nur lokal/teilweise vorhanden** | Es existieren einzelne örtlich begrenzte Meshes; eine durchgehende Schicht oder vollständige regionale Abdeckung ist nicht belegt. |
| **Offen** | Es fehlt ein gezielter Browser-, Geometrie-, Registrierungs- oder fachlicher Nachweis. |

## 2. Ganzkörper-Haut – echte Quell-Meshes

| Referenz | Quell-ID | Konzept-ID | Chunk | Vertices | Dreiecke | Quell-Bounds X / Y / Z (m) | Status |
|---|---|---|---:|---:|---:|---|---|
| Adult male / BodyParts3D 4.0 | `FJ2810` | `FMA7163` | 10 | 22.902 | 44.744 | X −0,334119…0,332825; Y ≈0…1,719471; Z −0,145248…0,146783 | Quelle + Mesh technisch geprüft; Chromium: Original-ID im zusammengebauten 15-System-Profil gefunden und ausgewählt; individuelle Isolation und sichtbare Oberflächenabnahme offen |
| Adult female / HRA v1.10 | `HRAF0003` | `HRA:skin` | 0 | 29.338 | 58.672 | X −0,480847…0,480847; Y ≈0…1,657778; Z −0,225867…0,101239 | Quelle + Mesh technisch geprüft; Chromium: Original-ID im 17-Gruppen-Basisprofil bei sichtbaren Layern gefunden und ausgewählt; individuelle Isolation und genaue Oberflächen-/Ausrichtungsabnahme offen |

**Ergebnis:** Beide gepinnten Quellen enthalten ein großes Hautoberflächen-Mesh mit Ganzkörper-Bounds. Der Chromium-Lauf `48400348597` bestätigt `FJ2810` als auswählbar im männlichen 15-System-Profil sowie `HRAF0003` als auswählbar im weiblichen 17-Gruppen-Basisprofil, während die Profil-Layer sichtbar waren. Noch offen bleiben die individuelle Isolation und ein belastbarer visueller/oberflächengeometrischer Nachweis der korrekten Passung der weiblichen Haut zu allen gleichzeitig geladenen Referenzgruppen.

Die Bounds belegen die räumliche Ausdehnung des Meshes, nicht die klinische Qualität der Oberfläche, die korrekte Passung zu jeder darunterliegenden Struktur oder eine validierte Registrierung zwischen männlicher und weiblicher Edition.

## 3. Integumentary-Inventar – Adult male

Das männliche Manifest enthält fünf Einträge in `integumentary`:

| Quell-ID | Name | Konzept-ID | Chunk | Vertices | Dreiecke |
|---|---|---|---:|---:|---:|
| `FJ2810` | Skin | `FMA7163` | 10 | 22.902 | 44.744 |
| `FJ2812` | Eyebrow | `FMA54237` | 10 | 13.875 | 6.174 |
| `FJ2813` | Hair of head | `FMA54241` | 11 | 5.751 | 5.592 |
| `FJ2814` | Lip | `FMA59816` | 11 | 2.013 | 1.134 |
| `FJ2815` | Pubic hair | `FMA54319` | 11 | 5.308 | 2.718 |

**Grenze:** Dieses Systeminventar enthält die große Hautoberfläche, aber keine separat benannte flächendeckende Subkutis-/Hypodermis-Schicht und keine separat benannte allgemeine oberflächliche oder tiefe Faszienhülle. Die Suche nach den Manifestnamen `subcutaneous`, `hypoderm`, `adipose` und `fascia` liefert für dieses Profil keine allgemeine Weichteilschicht.

## 4. Integumentary-Inventar – Adult female

Das weibliche Manifest enthält 20 Einträge in `integumentary`:

| Quell-ID | Name | Konzept-ID | Chunk | Vertices | Dreiecke | Aussage |
|---|---|---|---:|---:|---:|---|
| `HRAF0000` | Subcutaneous abdominal adipose tissue umbilicus area | `HRA:subcutaneous_abdominal_adipose_tissue_umbilicus_area` | 0 | 249 | 494 | örtlicher Unterhaut-Fettbereich am Nabel |
| `HRAF0001` | Subcutaneous abdominal adipose tissue RUQ area | `HRA:subcutaneous_abdominal_adipose_tissue_RUQ_area` | 0 | 103 | 202 | örtlicher Unterhaut-Fettbereich rechter Oberbauch |
| `HRAF0002` | Subcutaneous abdominal adipose tissue LUQ area | `HRA:subcutaneous_abdominal_adipose_tissue_LUQ_area` | 0 | 1.121 | 2.238 | örtlicher Unterhaut-Fettbereich linker Oberbauch |
| `HRAF0003` | Skin | `HRA:skin` | 0 | 29.338 | 58.672 | Ganzkörper-Hautoberfläche |
| `HRAF0004` | Fat (left) | `HRA:fat_L` | 0 | 7.251 | 14.608 | regionales Fettgewebe; kein Ganzkörper-Unterhautnetz |
| `HRAF0005` | Areolar tubercles (left) | `HRA:areolar_tubercles_L` | 0 | 809 | 1.016 | Brustregion |
| `HRAF0006` | Nipple (left) | `HRA:nipple_L` | 0 | 1.149 | 2.132 | Brustregion |
| `HRAF0007` | Areola (left) | `HRA:areola_L` | 0 | 2.977 | 5.232 | Brustregion |
| `HRAF0008` | Mammary lobes (left) | `HRA:mammary_lobes_L` | 0 | 8.883 | 18.064 | Brustregion |
| `HRAF0009` | Main lactiferous ducts (left) | `HRA:main_lactiferous_ducts_L` | 0 | 4.017 | 7.645 | Brustregion |
| `HRAF0010` | Main lactiferous sinuses (left) | `HRA:main_lactiferous_sinuses_L` | 0 | 1.927 | 3.402 | Brustregion |
| `HRAF0011` | Suspensory ligaments (left) | `HRA:suspensory_ligaments_L` | 0 | 4.874 | 9.740 | Brustregion |
| `HRAF0012` | Fat (right) | `HRA:fat_R` | 0 | 40.833 | 82.172 | regionales Fettgewebe; kein Ganzkörper-Unterhautnetz |
| `HRAF0013` | Areolar tubercles (right) | `HRA:areolar_tubercles_R` | 1 | 812 | 1.016 | Brustregion |
| `HRAF0014` | Nipple (right) | `HRA:nipple_R` | 1 | 1.148 | 2.133 | Brustregion |
| `HRAF0015` | Areola (right) | `HRA:areola_R` | 1 | 2.968 | 5.232 | Brustregion |
| `HRAF0016` | Main lactiferous sinuses (right) | `HRA:main_lactiferous_sinuses_R` | 1 | 1.942 | 3.434 | Brustregion |
| `HRAF0017` | Main lactiferous ducts (right) | `HRA:main_lactiferous_ducts_R` | 1 | 4.000 | 7.624 | Brustregion |
| `HRAF0018` | Mammary lobes (right) | `HRA:mammary_lobes_R` | 1 | 8.906 | 18.108 | Brustregion |
| `HRAF0019` | Suspensory ligaments (right) | `HRA:suspensory_ligaments_R` | 1 | 5.689 | 11.370 | Brustregion |

**Ergebnis Unterhaut:** Die IDs `HRAF0000–HRAF0002` belegen drei lokal begrenzte abdominale Unterhaut-Fettgewebe-Meshes. Der Chromium-Lauf `48400348597` fand und isolierte jedes dieser drei Original-Meshes einzeln; anschließend wurden alle 17 weiblichen Basis-Layer wiederhergestellt. Die beiden `Fat`-Meshes `HRAF0004` und `HRAF0012` sind zusätzliche regionale Fettgewebe-Referenzen. Das ist kein durchgehendes Ganzkörper-Subkutis-/Hypodermis-Modell und kein Nachweis einer vollständigen Haut-Unterhaut-Faszien-Schichtung.

## 5. Faszien und Bindegewebe – keine Gleichsetzung mit einem vollständigen Fasziennetz

### Adult male

Das Manifest führt 40 Teile in `connective`. Ein Namensabgleich auf `fascia` findet genau diese zwei Einträge:

| Quell-ID | Manifestname | Konzept-ID | Chunk |
|---|---|---|---:|
| `FJ1438` | Right tensor fasciae latae | `FMA22425` | 1 |
| `FJ1438M` | Left tensor fasciae latae | `FMA22426` | 1 |

Die Quellgruppe enthält außerdem konkrete Bänder, Sehnen, Membranen, Raphe und weitere Bindegewebsstrukturen. Beispiele sind `FJ1392/FJ1392M` (interosseöse Membran des Unterschenkels), `FJ1476/FJ1476M` (interosseöse Membran des Unterarms), `FJ1405/FJ1405M` (Achillessehne/Calcanealsehne) und `FJ1424/FJ1424M` (langes Plantarband). Die zwei im Manifest ausdrücklich als Tensor fasciae latae benannten Teile `FJ1438/FJ1438M` wurden im Chromium-Lauf `48400348597` im aktiven 40-Mesh-Connective-System einzeln gefunden und isoliert; danach wurden alle 15 männlichen System-Layer wiederhergestellt. Diese Einzelstrukturen sind kein zusammenhängendes Fasziennetz.

### Adult female

Die HRA-Gruppe `connective` enthält 76 Meshes. Die im Manifest eindeutig benannten Schwerpunkte sind Bandscheiben und Nucleus-pulposus-Teile sowie Kniebänder, Menisken, Enthesen und perichondrale bzw. artikuläre Oberflächen. Ein allgemeines, durchgehendes oberflächliches oder tiefes Faszienblatt ist in den Part-Namen nicht ausgewiesen.

Im separaten `donor-muscle`-System erscheinen `VHF0037` und `VHF0075` als Tensor fasciae latae links/rechts. Der Chromium-Lauf `48400348597` fand beide Original-IDs im 76-Mesh-Donor-Muskel-System, isolierte sie einzeln und stellte danach die 17 weiblichen Basis-Layer wieder her. Das sind Herkunfts- und Muskelspender-Meshes, kein eigenständiger Nachweis einer flächigen weiblichen Faszienhülle.

**Status Faszien:** Einzelne bindegewebige Strukturen sind vorhanden und technisch im Quellmanifest erfasst. Eine systematische Schichtinventur für oberflächliche Faszie, tiefe Faszie, Organfaszien und regionale Faszienverbindungen ist **offen**. Das Wort `connective` darf nicht als Synonym für „vollständige Faszien“ verwendet werden.

## 6. Tiefe Muskulatur

- **Adult male:** Das Quellmanifest enthält 402 Teile in `muscular`; die Systemgruppe ist im männlichen Profil ladbar. Die Manifestfelder liefern Quell-ID, Name, Konzept, Chunk, Geometrie und Bounds, aber keine standardisierte Einteilung in oberflächliche, mittlere und tiefe Muskelschichten. Die bloße Anzahl 402 beweist daher keine vollständige Tiefenmuskulatur oder eine korrekte Schichtenfolge.
- **Adult female, eigene HRA-Gruppe `muscular`:** 16 Mesh-Parts insgesamt, davon 12 extraokuläre Muskeln (sechs pro Seite; `HRAF0382–HRAF0393`), zwei Rectus-femoris-Muskeln (`HRAF0394`, `HRAF0396`) und zwei Quadrizepssehnen (`HRAF0395`, `HRAF0397`). Das sind **14 Muskel-Meshes plus zwei Sehnen-Meshes**, nicht 16 Muskelbäuche.
- **Adult female, getrennte `donor-muscle`-Quelle:** 76 separate untere-Extremität-Muskel-Meshes (`VHF0000–VHF0037` links, `VHF0038–VHF0075` rechts). Diese Spender-Meshes stammen aus einer anderen weiblichen Referenz und bleiben als eigene Herkunftsgruppe ausgewiesen.
- **Abdeckung:** Die Kombination dieser 14 eigenen HRA-Muskel-Meshes und 76 separaten unteren-Extremität-Spender-Meshes ergibt keine vollständige, unabhängige weibliche Ganzkörper-Muskulatur. Eine eigene weibliche Oberkörper-/Schulter-/Armmuskulatur ist in diesem Profil nicht belegt.
- **Geometrische Bedeutung:** Muskelmesh vorhanden, Muskelquelle dekodiert und Muskelposition anatomisch abgenommen sind drei verschiedene Prüfstufen. Die vorhandenen Mesh- und Bounds-Checks ersetzen weder Muskelursprungs-/Ansatzprüfung noch Schicht- oder Faszienabnahme.

**Inventar der weiblichen HRA-Eigenquelle:**

| Quell-IDs | Strukturgruppe | Anzahl |
|---|---|---:|
| `HRAF0382–HRAF0393` | sechs paarige extraokuläre Muskeltypen, links/rechts | 12 Muskel-Meshes |
| `HRAF0394`, `HRAF0396` | Rectus femoris links/rechts | 2 Muskel-Meshes |
| `HRAF0395`, `HRAF0397` | Quadrizepssehne links/rechts | 2 Sehnen-Meshes |
| **Summe** | **HRA-Muscular-Gruppe** | **16 Meshes = 14 Muskeln + 2 Sehnen** |

**Inventar der getrennten weiblichen Donor-Muskelquelle:**

| Quell-ID-Bereich | Herkunfts-/Seitenhinweis | Anzahl |
|---|---|---:|
| `VHF0000–VHF0037` | Donor-Muskelreferenz, links | 38 Muskel-Meshes |
| `VHF0038–VHF0075` | Donor-Muskelreferenz, rechts | 38 Muskel-Meshes |
| **Summe** | **separate untere Extremität** | **76 Donor-Muskel-Meshes** |

Die Manifestnamen und Quellkonzept-IDs werden nicht zu einer eigenen weiblichen Ganzkörper-Muskulatur umetikettiert. Die Quellgruppe kodiert auch keine vollständige standardisierte oberflächlich/mittel/tief-Schichtklassifikation.

### Männliche, namensbasierte Tiefen-/intrinsische Muskelkandidaten (61 Mesh-Parts)

Die folgende Auswahl ist eine **Namens-/Quellinventur**, keine automatisch vom Manifest vergebene Tiefenschicht. Alle 61 IDs gehören zur männlichen `muscular`-Gruppe und sind Teil des bereits dekodierten Quell-Audits. Ihre individuelle Browser-Isolation, genaue regionale Lage und Überlagerungsreihenfolge müssen noch gesondert geprüft werden.

| Anatomische Kandidatengruppe | Anzahl Meshes | Quell-IDs (Original) | Beispiele aus den Manifestnamen |
|---|---:|---|---|
| Tiefe Nacken-/Rückenmuskeln | 14 | `FJ1538`, `FJ1538M`, `FJ1539`, `FJ1539M`, `FJ1540`, `FJ1540M`, `FJ1549`, `FJ1549M`, `FJ1550`, `FJ1550M`, `FJ1552`, `FJ1552M`, `FJ1553`, `FJ1553M` | Semispinalis capitis/cervicis/thoracis, Interspinales, Intertransversarii |
| Tiefe Unterarmmuskeln | 6 | `FJ1497`, `FJ1497M`, `FJ1503`, `FJ1503M`, `FJ1505`, `FJ1505M` | Flexor digitorum profundus, Pronator quadratus, Supinator |
| Tiefe Hüft-/Becken-/Beckenboden-Kandidaten | 17 | `FJ1416`, `FJ1416M`, `FJ1417`, `FJ1417M`, `FJ1426`, `FJ1426M`, `FJ1432`, `FJ1432M`, `FJ1453M`, `FJ1457M`, `FJ1458M`, `FJ2544`, `FJ2545`, `FJ2546`, `FJ2549`, `FJ2550`, `FJ2551` | Gemellus superior/inferior, Obturator internus, Quadratus femoris, Iliococcygeus, Pubococcygeus, Puborectalis |
| Tiefe Unterschenkelkandidaten | 4 | `FJ1415`, `FJ1415M`, `FJ1430`, `FJ1430M` | Flexor hallucis longus, Popliteus |
| Intrinsische Fußmuskeln | 14 | `FJ1383`, `FJ1383M`, `FJ1384`, `FJ1384M`, `FJ1385`, `FJ1385M`, `FJ1386`, `FJ1386M`, `FJ1387`, `FJ1387M`, `FJ1388`, `FJ1388M`, `FJ1389`, `FJ1389M` | Vier Lumbricales und drei Plantar-Interossei je Seite |
| Tiefe Thoraxmuskeln | 4 | `FJ1454`, `FJ1454M`, `FJ1461`, `FJ1461M` | Innermost intercostal, Transversus thoracis |
| Intrinsische Handmuskeln | 2 | `FJ1510`, `FJ1510M` | Set of lumbricals of right/left hand |
| **Summe** | **61** | **61 eindeutig im männlichen Manifest enthaltene IDs** | **Ausgewählte tiefe bzw. intrinsische Kandidatengruppen** |

**Prüfstatus:** Quelle + Mesh technisch geprüft (über den globalen 3.454-Part-Decode). Eine neue Chromium-Regressionsschleife für alle 61 Original-IDs wurde in `scripts/test-anatomy-app-browser.mjs` ergänzt; sie prüft Suche, exakte Quell-ID-Auswahl, Konzept-ID-Erhalt, Isolation und Wiederherstellung aller 15 Profil-Layer. Der CI-Lauf für den aktuellen PR-Head steht noch aus. Konkrete Schichtzuordnung, Kontakt-/Überdeckungsprüfung und fachliche Regionalabnahme bleiben **offen**. Die Auswahl ist ausdrücklich nicht die vollständige tiefe Muskulatur und begründet keine Aussage, dass alle 402 Muskeln in Tiefenschichten klassifiziert wären.

**Status tiefe Muskulatur:** Die 61 oben gelisteten männlichen Kandidaten sind im gepinnten Manifest als Original-IDs vorhanden und im Gesamt-Quellaudit dekodiert. Die automatisierte Einzelisolation ist jetzt als Regression vorgesehen, aber noch nicht bestanden bestätigt. Die weibliche Eigenquelle ist unvollständig; Spenderergänzung bleibt separat markiert. Eine fehlende Muskelregion wird nicht durch Skalierung oder das Umbenennen anderer Meshes aufgefüllt.

## 7. Gelenke, Knorpel, Bänder – gefundene Teilbereiche

Das weibliche Manifest enthält im Chunk 11 konkrete Knie-Strukturen. Die Liste belegt reale Quell-Meshes, aber keine vollständige Abnahme des gesamten Kniegelenks oder aller Gelenke des Körpers.

| Region | Quell-IDs | Vorhandene Strukturen |
|---|---|---|
| Rechtes Knie | `HRAF0904–HRAF0910`, `HRAF0913–HRAF0914`, `HRAF0922–HRAF0926` | tibiales/fibulares Kollateralband, vorderes/hinteres Kreuzband, anterolaterales Band, Patellarband, Meniskus, perichondrale Oberflächen, Gelenkknorpel, Enthesen |
| Linkes Knie | `HRAF0930–HRAF0936`, `HRAF0939–HRAF0943`, `HRAF0945–HRAF0946` | entsprechende linke Kniebänder, Meniskus, perichondrale Oberflächen, Gelenkknorpel und Enthesen |
| Hals-/Atemwege | mehrere HRA-/BodyParts3D-IDs, u. a. HRA `HRAF0766–HRAF0772` | Kehlkopf- und weitere Atemwegsknorpel; keine Gelenkflächenabnahme |
| Wirbelsäule | HRA `HRAF0856–HRAF0903` | 24 Bandscheiben-Meshes und 24 Nucleus-pulposus-Meshes in dieser Manifestsequenz |

Die männliche BodyParts3D-Quelle enthält separat benannte Knorpel- und Bandscheiben-Meshes, unter anderem Kehlkopf-/Nasenknorpel, Rippenknorpel sowie Bandscheiben. Auch diese Liste belegt nur die jeweils benannten Teile; vollständige Gelenkflächen, Gegenflächen, Bänder, Knorpeldicken und artikulatorische Passung sind nicht daraus abzuleiten.

**Offene Qualitätskontrolle:** Der männliche Manifestname `Cricoid cartilage` erscheint als zwei verschiedene Part-IDs `FJ2440` und `FJ2769` mit demselben Konzept `FMA9615` und identischen Vertex-/Dreieckszahlen. Das ist ein **Duplikatkandidat**, noch kein bewiesenes Geometrie-Duplikat. Vor einer automatischen Bereinigung müssen die dekodierten Geometrien und Quell-Offets verglichen werden. Unterschiedliche Part-IDs oder gleiche Konzept-IDs allein rechtfertigen kein Löschen.

## 8. Bereits vorhandene technische Nachweise und ihre Grenze

Der vorhandene Quell-Audit `scripts/audit-human-atlas-chunks.mjs` dekodiert die beiden gepinnten Manifeste über den HalDo-Adapter und prüft für alle 3.454 Teile:

- endliche Positions- und Normalwerte,
- gültige Indizes innerhalb der jeweiligen Vertex-Anzahl,
- deklarierte Quell-Bounds gegen dekodierte Positionsdaten,
- Roh-/Gzip-Chunk-Längen und byte-identische Dekompression,
- SHA-256-Digests der gepinnten Chunk-Dateien.

Der dokumentierte Lauf `48400348597` zählt 2.234 männliche und 1.220 weibliche Basisprofil-Meshes; der Quell-Audit dekodiert außerdem das vollständige Inventar von 3.454 Meshes. Chromium belegt die Auswahl der Haut-IDs `FJ2810/HRAF0003`, die Einzelisolation von `FJ1438/FJ1438M`, `HRAF0000–HRAF0002` und `VHF0037/VHF0075` sowie die Wiederherstellung der vollständigen 15/17 Profil-Layer. Diese Aussagen betreffen die Browserinteraktion und nicht die anatomische Vollständigkeit oder Oberflächenpassung.

**Nicht durch diese Nachweise bewiesen:** vollständige Faszien-/Subkutis-Abdeckung, korrekte weibliche Hautausrichtung bei gleichzeitig sichtbaren Layern, vollständige tiefe Muskelschichten, Vollständigkeit sämtlicher Gelenke, klinische Anatomiequalität oder die Registrierung zwischen den getrennten männlichen und weiblichen Koordinatenräumen.

## 9. Konkrete nächste Prüfschritte

1. **Hautoberflächen-Geometrie abnehmen.** Chromium hat `FJ2810` und `HRAF0003` in den jeweiligen vollständigen Profilen gefunden und ausgewählt. Eine zusätzliche Regression zum individuellen Isolieren beider Haut-Meshes, Prüfen der erwarteten Körperhöhe und Wiederherstellen der 15/17 Layer wurde ergänzt; der aktuelle CI-Lauf ist noch ausstehend. Danach bleibt die sichtbare Passung, Aussparungen/Überdeckungen und Ausrichtung zu den gleichzeitig geladenen Knochen-, Muskel- und Organ-Layern mit reproduzierbaren Screenshots zu prüfen.
2. **Unterhaut räumlich prüfen.** `HRAF0000–HRAF0002` sind bereits einzeln isoliert und danach mit allen 17 weiblichen Basis-Layern wiederhergestellt worden (Chromium-Run `48400348597`). Als Nächstes ihre genaue Bauchregion und Oberflächenabstände zur Haut sowie Beziehungen zu Faszien/Organen im originalen weiblichen Quellrahmen messen. Die drei lokalen Samples nicht zu einer Ganzkörper-Subkutis umdeuten.
3. **Faszien-Katalog ergänzen.** `FJ1438/FJ1438M` im männlichen Connective-System sowie `VHF0037/VHF0075` in der separaten weiblichen Donor-Muskelgruppe wurden einzeln isoliert und die Profil-Layer wiederhergestellt. Als Nächstes alle 40 männlichen und 76 weiblichen Connective-Parts nach Originalnamen/Konzept-ID in nachweisbare Klassen einteilen; unklare Teile ungeklärt lassen. Keine dieser Einzelstrukturen ist eine durchgehende Faszienhülle.
4. **Tiefenmuskulatur im Browser prüfen.** Die 61 oben aufgelisteten männlichen Kandidaten werden im aktuellen PR-Head über Original-ID und Konzept-ID einzeln gesucht und isoliert. Der zugehörige Chromium-Lauf steht noch aus. Besteht er, ist damit die Bedienbarkeit dieser 61 Meshes nachgewiesen – nicht ihre vollständige Tiefenschichtzuordnung oder die Vollständigkeit aller 402 Muskelteile.
5. **Gelenke fachlich und geometrisch vertiefen.** Alle 28 männlichen Knorpel- und 28 weiblichen Knie-Teilstrukturen sind bereits im Chromium-Test einzeln isoliert und die 15/17 Layer wiederhergestellt worden. Der weibliche AABB-Vorfilter besteht für 28/28 gleichseitige und 0 gegensätzliche Bounds-Überlappungen. Jetzt folgen Dreiecks-Oberflächenabstände, echte Kontakt-/Schnittprüfung, Ansatzflächen und regionale Fachprüfung. Bounds-Schnitt allein ist kein Kontaktbeweis.
6. **Männliche Knie-Lücke schließen – ohne Herkunft zu vermischen.** Der externe Visible-Human-Male-Unterextremitäten-Datensatz ist nur als Metadaten-/Quellenkandidat dokumentiert. Vor einem Import müssen seine Original-Metadaten, Einheiten, Landmarken, Koordinaten und Lizenz verifiziert und die Quelle separat registriert werden.
7. **Duplikatkandidat beurteilen.** Der Quell-Audit vergleicht `FJ2440` und `FJ2769` nun anhand dekodierter Positions-, Normalen- und Index-Puffer. Das Ergebnis des aktuellen CI-Laufs entscheidet, ob sie byte-/geometrieidentisch sind. Bis zu einer separaten Prüfung werden beide IDs und ihre Provenienz behalten.

## 10. Freigabegrenze

Dieser Audit erweitert das Quellinventar um echte IDs und macht die Abdeckungslücken sichtbar. Er ist ein Manifest-/Geometrie-Inventar, keine visuelle oder fachliche Abnahme aller genannten Strukturen. Die offenen Browser- und Fachprüfungen bleiben offen. PR #99 bleibt Draft; keine Änderung ist auf `main` veröffentlicht oder gemergt.

**Ein HalDo. Ein Körper. Echte Geometrie. Saubere Koordinaten. Nachweis vor Freigabe.**
