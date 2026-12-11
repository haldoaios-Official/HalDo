# HalDo 3D Anatomie Pro Max – geprüfte Quelldaten-Abdeckung

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


**Auditdatum:** 05.12.2026  
**Upstream-Projekt:** [slorksmo/Human-Atlas](https://github.com/slorksmo/Human-Atlas)  
**Gepinnter Commit:** `5bb5713aab18d7fe9380c3339eb09f173491ea06`  
**Status (09.12.2026, Commit `cd1f539ecc21dc21610a5caeadd4da57de5c615e`):** Der aktuelle PR-#99-Stand besteht die beiden relevanten CI-Workflows. Beide Chromium-Protokolle melden 27/27 Checks bestanden. Nachgewiesen sind der männliche Kaltstart-Profilaufbau (15 Systeme, 2.234 Meshes), Abbruch/Retry aus einem frischen Browserkontext sowie der weibliche Basisaufbau (17 Basis-/Herkunftsgruppen, 1.212 Meshes) und das separate Laden aller 18 weiblichen Referenz-/Herkunftsgruppen. Die vollständige fachliche Körperabdeckung, weibliche Eigenständigkeit, mobile Performance und klinische Eignung sind damit nicht bestätigt. Die 30 vollständigen Roh-/Gzip-Chunks sind weiterhin **kein lokales Offline-Paket** in HalDo. PR #99 ist offen und Draft; die Änderungen sind nicht auf `main` veröffentlicht.

## 1. Was tatsächlich in der Quelle liegt

Die gepinnten Manifeste wurden gelesen; alle Teil-Mesh- und Index-Zähler wurden gegen die angegebenen Dreiecksummen nachgerechnet. Die Chunk-Längen wurden aus dem Git-Baum der exakt gepinnten Revision übernommen.

| Referenzprofil | Quelle | Einzelstrukturen | benannte Konzepte | Dreiecke | Roh-Chunks | komprimierte Chunks |
|---|---|---:|---:|---:|---:|---:|
| Adult male | BodyParts3D 4.0 | 2.234 | 3.432 | 2.288.268 | 59.546.744 B | 33.466.685 B |
| Adult female | Human Reference Atlas v1.10 (mit Ergänzungen) | 1.220 | 1.439 | 2.765.488 | 58.754.248 B | 36.573.226 B |

Die komprimierten Chunk-Summen betragen zusammen rund 70,0 MB. Beide Profile besitzen je 15 rohe und 15 gzip-Chunks. Der spätere Laufzeitimport muss daher profil- und systembezogen laden können; alle rund 70 MB beim Start des Betriebssystems zu laden wäre keine akzeptable Standardstrategie.

**Zählerprüfung:** Beim männlichen Manifest stimmt die Summe der `indexCount / 3` aller 2.234 Teile exakt mit 2.288.268 überein. Beim weiblichen Manifest stimmt die Summe exakt mit 2.765.488 überein. Die Kurz-Tabelle im Upstream-README nennt für die weibliche Referenz 2.765.492 Dreiecke; das weicht um vier vom Manifest und dessen Part-Summe ab. Für die numerische Inventarisierung ist deshalb der gepinnte Manifestwert maßgeblich; die README-Abweichung bleibt als kleine Quelleninkonsistenz dokumentiert.

## 2. Adult-male Manifest: 15 Systemgruppen

| Manifest-System | Teile |
|---|---:|
| Skeletal | 296 |
| Sensory | 45 |
| Nervous | 139 |
| Connective | 40 |
| Muscular | 402 |
| Arterial | 639 |
| Cardiac | 23 |
| Endocrine | 4 |
| Venous | 404 |
| Digestive | 97 |
| Respiratory | 119 |
| Lymphatic | 3 |
| Integumentary | 5 |
| Reproductive | 12 |
| Urinary | 6 |
| **Summe** | **2.234** |

Die Quelle beschreibt das männliche Modell als erwachsene Referenzanatomie auf Basis von MRI und anatomischen Illustrationen. Es deckt zahlreiche Körpersysteme ab, ist aber keine Garantie, dass jede Struktur, Variation oder jeder individuelle anatomische Verlauf repräsentiert ist.

## 3. Adult-female Manifest: 16 Anatomiegruppen plus 2 Herkunftsgruppen

| Manifest-Gruppe | Teile |
|---|---:|
| Integumentary | 20 |
| Sensory | 46 |
| Nervous | 33 |
| Brain | 283 |
| Muscular | 16 |
| Pregnancy | 8 |
| Reproductive | 38 |
| Digestive | 84 |
| Urinary | 87 |
| Cardiac | 14 |
| Arterial | 53 |
| Venous | 57 |
| Respiratory | 70 |
| Lymphatic | 14 |
| Skeletal | 65 |
| Connective | 76 |
| Borrowed (männlich abgeleitete Knochen) | 180 |
| Donor-muscle (separater weiblicher Muskelspender) | 76 |
| **Summe** | **1.220** |

Die Kategorien `borrowed` und `donor-muscle` sind Herkunfts-/Ergänzungsgruppen, keine zusätzlichen Organsysteme. Das Upstream-Projekt dokumentiert 964 Strukturen aus der weiblichen HRA-Referenz, 180 aus dem männlichen Datensatz übernommene Knochen und 76 Muskeln aus einem separaten weiblichen Visible-Human-Spenderdatensatz.

**Wichtige weibliche Abdeckungsgrenze:** Die ursprüngliche HRA-Referenz enthält nicht alle Schädel-, Rippen-, Schulter-, Arm-, Hand- und Fußknochen. Ein Teil der dargestellten Knochen wird aus dem männlichen Referenzmodell ergänzt und als solcher gekennzeichnet. Die weibliche Quelle hat nur 16 eigene Muskelteile (Augen-/Kniebereich); 76 weitere sind Muskeln der unteren Extremität aus einer anderen weiblichen Spenderquelle. Es gibt keine entsprechende offene weibliche Oberarm-Muskeldatenquelle in diesem Projekt. Die Referenz ist daher nützlich und breit, aber kein vollständig unabhängiges weibliches Ganzkörperpräparat.

Die acht Pregnancy-Strukturen müssen als eigener optionaler Layer geführt werden und dürfen nicht standardmäßig eingeblendet oder mit einer allgemeinen weiblichen Anatomie gleichgesetzt werden.

## 4. Herkunft, Lizenz und getrennte Identität

- **Männliche Grundgeometrie:** BodyParts3D 4.0, © The Database Center for Life Science (DBCLS), CC BY 4.0.
- **Weibliche Referenzgeometrie:** Human Reference Atlas / HuBMAP, 3D Reference Organ Set for Female, Version 1.10, CC BY 4.0.
- **Weibliche untere Extremitätenmuskeln:** Andreassen et al. (2023), Visible Human Female, CC BY 4.0.
- **Anatomische Konzepte:** FMA-IDs aus den gepinnten Manifesten; die Konzept-IDs können mehrere Einzel-Meshes gruppieren.

Die Upstream-Anwendung selbst hat eine separate MIT-Lizenz; diese gilt nicht anstelle der Datenlizenzen. Jede übernommene Datenquelle braucht eigene Attribution, Lizenzhinweise, unveränderte Quell-IDs und Herkunftskennzeichnung.

Offizielle Referenzen:
- [Gepinnte Human-Atlas-Quelle](https://github.com/slorksmo/Human-Atlas/tree/5bb5713aab18d7fe9380c3339eb09f173491ea06)
- [Upstream-Datenattribution](https://github.com/slorksmo/Human-Atlas/blob/5bb5713aab18d7fe9380c3339eb09f173491ea06/public/ATTRIBUTION.md)
- [BodyParts3D-Lizenzseite](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html)
- [Creative Commons BY 4.0](https://creativecommons.org/licenses/by/4.0/)
- [Andreassen et al. (2023)](https://doi.org/10.1038/s41597-022-01905-2)

## 5. HalDo-Iststand und Abnahmereihenfolge

| Baustein | Status in HalDo |
|---|---|
| Zusammengesetzte 179-Teil-GLB-Knochenreferenz | Auf `main`; echter Browser-Test für 179/179, Suche, Auswahl, Isolation, Layer und Reset |
| Pelvis-Quellraum und manueller linker-ASIS-Raycaster | PR #79 Draft; keine echte ASIS-Erfassung vorhanden |
| Human-Atlas-C1-Einzelstruktur | PR #99 Draft; echtes Quellmesh `FJ3176 / FMA12519` (1.114 Vertices, 1.514 Dreiecke) im bestehenden Einzelmodellviewer browsergetestet; isolierte Teststruktur, kein Ganzkörper und keine Registrierung zum 179-GLB-Skelett |
| Männliche Human-Atlas-Referenz (2.234 Teile) | Alle 15 Quellsysteme laden im Chromium-Test unabhängig; alle 2.234 Quell-Meshes wurden im Daten-Audit dekodiert. Chunks werden zur Laufzeit aus dem gepinnten Upstream geladen, nicht lokal gespiegelt; kein klinisch vollständiges Ganzkörpermodell |
| Weibliche Human-Atlas-/HRA-Referenz (1.220 Teile) | Alle 18 Referenz-/Herkunftsgruppen laden unabhängig im Chromium-Test; borrowed, donor-muscle und pregnancy bleiben getrennt. Kein unabhängiges vollständiges weibliches Präparat und kein lokales Offline-Paket |
| Kinder-, Säuglings- und Neugeborenenprofile | In dieser gepinnten Quelle nicht vorhanden; dürfen nicht durch skalierte Erwachsenenmodelle ersetzt werden |
| Gelenkartikulation, fachliche Landmarken, wissenschaftliche Registrierung | Offen; nur nach realen Mesh-Punkten, Quellenbindung und getrennter fachlicher Prüfung |

Der C1-Test in PR #99 bleibt absichtlich eine erste technische vertikale Scheibe. Er testet das gepackte Datenformat an einer echten Quellstruktur, nicht die Vollständigkeit des Atlasses. Zusätzlich prüft der Browser die unabhängige Systemauswahl sowie die ausgewählten Organ-Quellkonzepte und ihre Interaktion mit dem vorhandenen Viewer. Im aktuellen Lauf bestanden die Quellkonzept-Interaktionen für Herz (83 Meshes), beide Lungen (280 eindeutige Meshes), Magen/Dünn-/Dickdarm (64 eindeutige Meshes), Gehirn (HRA:brain, 283), Leber (60) und Niere (HRA:kidney, 50). Die Konzepttests prüfen Herkunft/Edition, SHA-256-Integrität und die jeweiligen Such-/Isolations-/Wiederherstellungsinteraktionen.

## 6. Nächste technische Lieferstufen für A–Z

1. **Offline-Verfügbarkeit entscheiden:** Der aktuelle Kandidat lädt Chunks bedarfsweise aus der exakt gepinnten Upstream-Revision und prüft SHA-256. Ein lokales Offline-Paket wäre ein eigener Folgeschritt: alle 30 Roh-Chunks samt Metadaten/Attribution spiegeln, Gzip-Varianten bytegenau prüfen und Offline-Ladevorgänge browserseitig testen.
2. **Profil-/Chunk-Lader weiter härten:** Der bedarfsweise Lader, Abbruchpfad, Quellmanifest-Vertrag, endliche Vertexdaten, Indexbereiche und Bounds sind im aktuellen CI geprüft. Als nächste Akzeptanzstufe folgen Offline-Verhalten (falls gefordert), Cache-/Netzfehler-Wiederholung und mobile Speicher-/Performancegrenzen.
3. **Männliche Referenz fachlich abnehmen:** alle 15 Systeme sind im Browser unabhängig ladbar; noch offen sind eine fachliche Vollständigkeitsprüfung, klinische Eignungsbewertung (nicht beansprucht) und eine gemeinsame, korrekt registrierte Ganzkörperdarstellung.
4. **Weibliche Referenz fachlich abnehmen:** Die 18 Referenz-/Herkunftsgruppen bleiben getrennt ladbar. Herkunft, 180 männlich abgeleitete borrowed bones, 76 donor-muscle-Teile und acht pregnancy-Strukturen müssen in UI und Dokumentation dauerhaft getrennt bleiben; daraus darf kein unabhängiges vollständiges weibliches Ganzkörperpräparat abgeleitet werden.
5. **Wissenschaftliche Zuordnung:** FMA-Konzepte, individuelle Mesh-IDs, deutsche/lateinische/englische Benennungen, Quell- und Seitenprovenienz getrennt halten. Cross-Profile-Registrierung nur mit realen anatomischen Korrespondenzen, Fehlermaßen und unabhängiger Review-Freigabe.
6. **Pädiatrie:** erst ergänzen, wenn echte altersgerechte Quellen und passende Lizenzen vorliegen; niemals aus Erwachsenen durch Skalierung ableiten.

**Freigabegrenze:** PR #99 integriert den Adapter und browsergeprüfte Ladepfade in den bestehenden Einzelmodellviewer; es packt die vollständigen 30 Quell-Chunks nicht als Offline-Datensatz in HalDo. Das 179-GLB-Skelett und Human-Atlas bleiben getrennte Quellräume. Es wird keine vollständige, kreuzregistrierte Ganzkörperanatomie und keine klinische Freigabe behauptet. PR #99 bleibt Draft und ist nicht auf `main` veröffentlicht.

## 7. Parent-Organ-Konzepte und Quellsystem-übergreifende Mesh-Mitgliedschaften

**Nachprüfung an der gepinnten Revision `5bb5713aab18d7fe9380c3339eb09f173491ea06`:** Ein wichtiger Unterschied ist zu erhalten: `part.conceptId` benennt das direkte Strukturkonzept eines Meshes. Ein übergeordnetes Organ-Konzept kann in `concept.elements` dagegen mehrere solche Part-IDs aus verschiedenen Systemgruppen zusammenfassen. Die Systemzugehörigkeit darf daher nicht aus nur einem ausgewählten Mesh abgeleitet werden.

Manifestgestützte Beispiele:

| Referenz | Konzept-ID(s) | Eindeutige Meshes | Quellsysteme |
|---|---|---:|---|
| männliches Herz | FMA7088 | 83 | cardiac, muscular, arterial, venous |
| männliche rechte Lunge | FMA7309 | 156 | respiratory, arterial, venous |
| männliche linke Lunge | FMA7310 | 124 | respiratory, arterial, venous |
| männliche Leber | FMA7197 | 60 | digestive, arterial, venous |
| männliche Niere | FMA7203 | 2 | urinary |
| männlicher Magen | FMA7148 | 1 | digestive |
| männlicher Dünndarm | FMA7200 | 56 | digestive |
| männlicher Dickdarm | FMA7201 | 8 | digestive |
| weibliches Gehirn | HRA:brain | 283 | brain |
| weibliches Herz + Herzarterien + Herzvenen | HRA:heart, HRA:arteries_of_heart, HRA:veins_of_heart | 51 | cardiac, arterial, venous |
| weibliche Lunge | HRA:lungs | 27 | respiratory |
| weibliche Leber | HRA:liver | 26 | digestive |
| weibliche Niere | HRA:kidney | 50 | urinary |
| weiblicher Uterus | HRA:uterus | 10 | reproductive |
| weiblicher Eierstock | HRA:ovary | 2 | reproductive |

Die männlichen Konzepte `FMA7309` + `FMA7310` ergeben 280 eindeutige Lungen-Meshes ohne Überschneidung. Die Kombination aus `FMA7148`, `FMA7200` und `FMA7201` enthält 65 Konzeptreferenzen, aber nur 64 eindeutige Part-IDs: `FJ2599` (Ileocecal junction) kommt in zwei Parent-Konzepten vor und muss beim Rendern einmal dedupliziert werden.

### Laufzeitvertrag in HalDo

- `getHumanAtlasConcept` und `getHumanAtlasConcepts` lösen Konzeptmitgliedschaften über Original-Part-IDs und melden alle tatsächlichen Quellsysteme.
- `loadHumanAtlasConcept` gruppiert Konzeptmitglieder nach Chunk, lädt jeden notwendigen Chunk nur einmal und erfordert bei aktivierter Integritätsrichtlinie die gepinnten SHA-256-Werte.
- Kombinierte Konzepte deduplizieren dieselbe Part-ID, ohne Quell-IDs oder Herkunft zu verändern.
- Die neue Organ-Ansicht ist ein Mesh-Verbund aus dem Quellkonzept, kein einzelnes vereinfachtes Mesh. Die Anzeige bleibt innerhalb des Koordinatenrahmens der jeweiligen Quell-Edition; es wird keine Registrierung auf die separate 179-GLB-Knochenreferenz angewendet.

Der Browser-Nachweis für den Herz-Verbund prüft den realen BodyParts3D-Elternkonzeptumfang (83 Meshes, 55.930 Dreiecke, zwei Chunks), alle vier tatsächlichen Quellsysteme sowie Suche, Isolation und Wiederherstellung. Die oben aufgeführten sechs Konzeptgruppen haben eigene Browser-Geometrie- und Interaktionsprüfungen bestanden (siehe aktueller PR-#99-Lauf im Koordinaten-Audit). Das ist eine begrenzte Abnahme genau dieser Konzepte, keine vollständige Organ- oder klinische Abnahme.

## 8. Fortschrittsnachtrag – 09.12.2026: gemeinsame 3D-System-Layer

**Branch-Stand:** PR #99, Draft, nicht gemergt. Dieser Nachtrag beschreibt ausschließlich den Prüf- und Entwicklungsstand im PR-Zweig.

Die bestehenden 179 lokalen GLB-Knochenmodelle sind weiterhin eine getrennte Referenz. Die gepinnten Human-Atlas-Quelldaten wurden in den CI-Läufen vollständig dekodiert und geprüft (3.454 Meshes, 3.202.918 Vertices und 5.053.756 Dreiecke). Die 15 männlichen und 18 weiblichen Referenz-/Herkunftsgruppen lassen sich einzeln laden; die Quelle ist jedoch kein vollständiges, kreuzregistriertes klinisches Ganzkörpermodell.

### Neue Implementierung im PR-Zweig

Der Single-System-Ladepfad wurde erweitert: Mehrere Systeme derselben Quell-Edition sollen nun in einer gemeinsamen Assembly und im gemeinsamen Quell-Koordinatenrahmen erhalten bleiben. Jeder geladene System-Layer erhält eine eigene Ein-/Ausblendsteuerung. Beim Wechsel der Edition wird die vorherige Assembly bewusst verworfen; männliche und weibliche Quellräume werden nicht unregistriert miteinander vermischt. Eine bereits geladene Systemgruppe wird beim erneuten Laden ersetzt, nicht dupliziert.

Die neue Chromium-Regression lädt das männliche Harn- und Atmungssystem nacheinander und prüft, dass beide als getrennte Layer sichtbar bleiben sowie unabhängig ausgeblendet und wieder eingeblendet werden können. Der erste Lauf fand einen Testfehler bei der DOM-Zuordnung der Layer-Zähler (äußerer Fenster-Container gegenüber innerer sichtbarer Oberfläche). Die Quelldaten-, SHA-256- und Syntax-Schritte waren in diesem Lauf erfolgreich; der Mehr-Layer-Browsernachweis war **nicht bestanden**. Die Kennzahlen wurden anschließend auf das sichtbare Viewer-Element gelegt. Die Wiederholungsprüfung muss diesen Nachweis erst noch erbringen.

### Hautoberflächen und weiterhin offene Abdeckung

**Korrektur nach direkter Prüfung der gepinnten Original-Manifeste (Commit `5bb5713aab18d7fe9380c3339eb09f173491ea06`):** Die geringe Anzahl der Einträge in `integumentary` bedeutet nicht, dass die Ganzkörperhaut fehlt. Das männliche Part-Mesh `FJ2810 / Skin / FMA7163` besitzt 22.902 Vertices und 44.744 Dreiecke; seine Bounds reichen über die gesamte Referenzkörperhöhe von ca. 1,719 m. Das weibliche Mesh `HRAF0003 / Skin / HRA:skin` besitzt 29.338 Vertices und 58.672 Dreiecke; seine Bounds reichen über ca. 1,658 m Körperhöhe. Beide sind damit echte Ganzkörper-Hautoberflächen-Kandidaten aus den jeweiligen Referenzräumen. **Noch offen ist der HalDo-Browsernachweis**, dass sie sichtbar, korrekt ausgerichtet und zusammen mit Knochen, Muskeln und Organ-Layern im selben Profil gerendert werden.

Die männliche `integumentary`-Gruppe enthält insgesamt fünf Meshes (Skin, Eyebrow, Hair of head, Lip, Pubic hair), darunter die Ganzkörperhaut. Die weibliche Gruppe enthält 20 HRA-Meshes, darunter ihre Ganzkörperhaut sowie regionale Unterhaut-/Fett- und Bruststrukturen. Die weibliche Muskelabdeckung besteht aus 16 eigenen Referenzteilen plus einer separat stammenden Gruppe von 76 unteren Extremitäten-Meshes; diese Gruppen sind keine vollständige unabhängige weibliche Gesamtmuskulatur. Die 180 `borrowed`-Knochen bleiben als männlich abgeleitete Ergänzungen gekennzeichnet.

Noch offen sind insbesondere: der sichtbare und geometrisch ausgerichtete HalDo-Nachweis der vorhandenen Ganzkörper-Hautoberflächen, durchgängige Schichten für Faszien/Unterhaut/tiefe Muskulatur, fachlich abgenommene Gelenk-/Knorpel-/Bandstrukturen, eine gemeinsame Ganzkörperdarstellung innerhalb jeder Edition, Offline-Paketierung, mobile Speicher-/Performanceprüfungen, altersgerechte Kinder-/Säuglingsmodelle sowie die getrennte persönliche HalDo-Gesicht/Avatar-Ebene. Ein Porträt wird nicht als anatomischer Körperscan behandelt.

**Freigabegrenze:** Die Layer-Änderung bleibt bis zu erfolgreichem Chromium-Nachweis offen. PR #99 bleibt Draft und nicht auf `main` veröffentlicht. Keine Vollständigkeits- oder medizinische Freigabe.


## 9. Chromium-Nachweis einer gemeinsamen männlichen Körper-Assembly – 09.12.2026

**Ergebnis im PR-Zweig:** Der Browser-Test für den integrierten Human-Atlas-Viewer hat den gemeinsamen Aufbau aller 15 männlichen Quellsysteme bestanden.

- Human-Atlas-Workflow: Run `48288006381`, Job `148247725949`.
- A–Z-/Anatomie-Integrationsworkflow: Run `48288006259`, Job `148247725855`.
- Beide Browser-Protokolle melden `HalDo 3D Anatomy browser: 27/27 checks passed.`
- Beide Protokolle enthalten ausdrücklich: `PASS One assembled male body: all 15 pinned systems coexist; skin, skeleton, muscles and organs keep identity layer transforms, source bounds and independent visibility.`

Die Abnahme prüft gleichzeitig:

1. Exakt 15 geladene und sichtbare Layer der männlichen Edition; die Systemliste enthält alle 15 im gepinnten Manifest.
2. Dieselbe Editions-/Revisions-/Manifest-Identität für die Assembly: `male|5bb5713aab18d7fe9380c3339eb09f173491ea06|…/atlas.json`.
3. Unveränderte lokale Layer-Transformationen für integumentary, skeletal, muscular und cardiac: Position `[0,0,0]`, Rotation `[0,0,0]`, Skalierung `[1,1,1]`.
4. Manifestgestützte Layer-Meshzahlen: Haut 5, Skelett 296, Muskulatur 402 und cardiac 23; außerdem geometrische Quellraumgrenzen. Die cardiac-Bounds liegen innerhalb der geprüften Haut- und Skelett-Bounds.
5. Die echte Ganzkörper-Hautoberfläche `FJ2810 / Skin / FMA7163` ist in der gemeinsamen Assembly auffindbar und auswählbar. Nach „Alle anzeigen“ bleiben alle 15 Layer vorhanden und sichtbar.

**Wichtige Präzisierung zum Koordinatenstatus:** Die verwendete `atlasSourceFrameKey` ist eine von HalDo gebildete Identitätskennung aus Edition, gepinnter Quellrevision und Manifest-URL. Sie verhindert, dass Systeme verschiedener Editionen oder Quellmanifeste in derselben Assembly vermischt werden. Das gepinnte Quellmanifest liefert kein explizites `coordinateFrame`-Objekt. Die Kennung ist daher kein unabhängiger Nachweis einer anatomisch zertifizierten Registrierung. Die geprüften Bounds und Identitätstransformationen sind geometrische Quellraum-Diagnostik; sie ersetzen weder eine fachliche anatomische Überprüfung noch die Validierung von Achsen, Händigkeit, Gelenkpassung oder klinischer Maßhaltigkeit.

Der Test belegt den gemeinsamen Render-/Layer-Verbund in der männlichen Referenzedition. Er belegt weder ein vollständiges unabhängiges weibliches Präparat noch eine Kreuzregistrierung zwischen Human-Atlas und der separaten lokalen 179-GLB-Knochenreferenz. Die 30 Quell-Chunks sind weiterhin kein lokales Offline-Paket in HalDo.

## 10. Ein-Klick-Aufbau des männlichen Referenzprofils – Kandidatenstand 09.12.2026

Nach dem bestandenen 15-Layer-Browsernachweis wurde im PR-Zweig ein sequenzieller Profil-Aufbau ergänzt:

- Ein expliziter Klick lädt die 15 männlichen Quellsysteme nacheinander; es erfolgt kein Ganzkörper-Download beim Start des Betriebssystems.
- Der Fortschritt wird als Systemzähler dargestellt. Edition, Systemauswahl und Einzel-Ladeaktion werden während des Profilaufbaus gesperrt.
- Der Vorgang kann abgebrochen werden. Ein Abbruch oder Quellfehler hinterlässt einen als unvollständig markierten Teilstand; die UI darf keinen vollständigen Erfolg melden.
- Bereits vorhandene Layer werden nur wiederverwendet, wenn Edition und gepinnter Source-Frame-Key übereinstimmen und ihre tatsächliche Mesh-Mitgliedschaft vollständig ist.
- Die Hautgruppe `integumentary` wird zuletzt geladen, damit die Ganzkörper-Hautoberfläche nach einem erfolgreichen Aufbau direkt über ihre Quell-ID gesucht werden kann.
- Vor der Erfolgsmeldung prüft die Routine, dass alle 15 erwarteten Layer derselben Edition vorhanden sind, die Layer-Mesh-Mitgliedschaften vollständig sind und keine zusätzlichen Layer in der Assembly verblieben sind.

**Abnahmestatus des neuen Ein-Klick-Ablaufs (aktualisiert 09.12.2026):** Die frische Chromium-Regression im Commit `cd1f539ecc21dc21610a5caeadd4da57de5c615e` besteht. Der Browser startet ohne vorgeladene Human-Atlas-Layer, prüft Abbruch und Tab-Wechsel, öffnet den Viewer erneut und baut anschließend 15 männliche Systeme mit exakt 2.234 Meshes und 2.288.268 Quell-Dreiecken auf. Die echte Hautstruktur `FJ2810` ist auswählbar. Zusätzlich besteht der weibliche Basisaufbau mit 17 Gruppen und 1.212 Meshes; alle 18 Referenz-/Herkunftsgruppen sind separat ladbar und SHA-256-geprüft.

**Noch offene Sperren vor einer fachlichen Freigabe:**
1. Renderer-Zähler sind vorhanden; reale FPS-/Frame-Time-, RAM-Spitzen- und Mobilgeräte-Performance-Prüfungen bleiben offen.
2. Sichtbare geometrische Ausrichtung der Haut mit allen Körper-Layern muss je Edition separat abgenommen werden.
3. Die weibliche Referenz bleibt wegen eigener Muskel- und Knochenlücken sowie der separat stammenden `borrowed`-/`donor-muscle`-Gruppen unvollständig.
4. Offline-Paketierung, pädiatrische Quellen und unabhängige anatomische/fachliche Prüfung bleiben offen.

**Freigabegrenze:** PR #99 bleibt Draft und nicht auf `main` veröffentlicht. Der Ein-Klick-Profilaufbau bleibt bis zum bestandenen frischen Browser- und Performance-Nachweis ein Kandidatenstand.


## 11. Referenz-Profilsteuerung und Kaltstart-Abnahme – Kandidatenstand 09.12.2026

### Männlicher Aufbau
Der Ein-Klick-Aufbau lädt die 15 männlichen Manifest-Systeme nacheinander. Die Hautgruppe `integumentary` wird zuletzt zur aktiven Strukturansicht. Bereits vorhandene Layer werden nur bei gleicher Edition und identischem gepinnten Source-Frame-Key wiederverwendet. Die Oberfläche zeigt Fortschritt, sperrt konkurrierende Steuerungen und erlaubt Abbruch. Fehler und Abbruch bleiben als Teilstand erkennbar.

Die neue Toolbar hat ein eigenes zweispaltiges, responsives Layout; die männliche und weibliche Profilaktion verwenden getrennte Trefferflächen. Eine Chromium-Prüfung liest die tatsächlichen Button-Bounds und prüft, dass sich die Klickbereiche nicht überdecken und jeder Button seinen eigenen Pointer-Treffer erhält.

### Weiblicher Basis-Aufbau
Der weibliche Referenzknopf baut die 17 Basis-/Herkunftsgruppen auf. Die optionale Schwangerschaftsgruppe mit acht Meshes wird ausdrücklich nicht in das Basisprofil aufgenommen. Die Gruppen `borrowed` (180 männlich abgeleitete Knochen) und `donor-muscle` (76 Meshes aus einer separaten weiblichen Spenderquelle) bleiben als eigene Layer erhalten. Der Basisaufbau umfasst 1.212 Meshes. Er behauptet keine unabhängig vollständige weibliche Gesamtmuskulatur oder ein unabhängiges vollständiges weibliches Präparat.

### Kaltstart- und Abbruchtests
Die aktualisierte Chromium-Regression verwendet einen neuen Browserkontext ohne vorher geladene Human-Atlas-Layer. Sie prüft:
- Abbruch während einer tatsächlich angeforderten gepinnten Quellressource; der Status darf danach nicht `complete` oder 15/15 melden.
- Wechsel aus dem Anatomie-Tab während einer laufenden Anfrage; die Viewer-Bereinigung muss die Anfrage invalidieren und abbrechen.
- Wiederöffnung des Viewers und neuer vollständiger männlicher Profilaufbau aus null geladenen Layern.
- Exakt 15 Layer, 2.234 Meshes, 2.288.268 Quell-Dreiecke und Identitätstransformationen der einzelnen Layer.
- Sichtbarkeit und Auswahl der echten Ganzkörperhaut `FJ2810`.

### Renderer-Workload
Für den Live-Viewer werden zusätzlich die Three.js-Zähler ausgelesen: Render-Draw-Calls, tatsächlich gerenderte Dreiecke und GPU-Geometrien. Die Kaltstart-Regression erwartet mindestens 2.000 Draw-Calls, 2,2 Mio. gerenderte Dreiecke und 2.200 Geometrien für die männliche Gesamtassemblierung. Das ist ein Nachweis, dass der Browser die Mesh-Population tatsächlich rendert und nicht nur Manifest-Metadaten anzeigt.

**Wichtige Grenze:** Diese Zähler sind Workload-Messwerte und keine FPS-, Frame-Time-, Speicher-Spitzen- oder Mobilgeräte-Performance-Zertifizierung. Die Leistungsabnahme auf realer Desktop- und Mobilhardware bleibt offen.

### CI-Status zum Commit `cd1f539ecc21dc21610a5caeadd4da57de5c615e` (09.12.2026)
- Human-Atlas-Workflow Run `48360742533`, Job `148506281421`: erfolgreich.
- A–Z-/Inventar-Workflow Run `48360742711`, Job `148506281445`: erfolgreich.
- Beide Job-Protokolle melden `HalDo 3D Anatomy browser: 27/27 checks passed`.
- Beide bestätigen den männlichen Kaltstart-Aufbau mit 15 Systemen und 2.234 Meshes sowie den weiblichen Basisaufbau mit 17 Gruppen und 1.212 Meshes. Alle 18 weiblichen Referenz-/Herkunftsgruppen werden einzeln geladen; Pregnancy bleibt optional.
- Die Renderer-Zähler belegen die tatsächliche Mesh-Renderlast, sind aber keine FPS-, Frame-Time-, Speicher- oder Mobilgeräte-Zertifizierung.
- Die A–Z-Abdeckungsmatrix liegt ergänzend unter `docs/HALDO_ANATOMY_A_TO_Z_COVERAGE_MATRIX.md`.

**Freigabegrenze (aktualisiert):** Die neuen weiblichen Profil-, Kaltstart- und Renderer-Workload-Tests sind im Chromium-Lauf für `cd1f539` bestanden. Reale Geräte-Performance, vollständige anatomische Abdeckung, fachliche/klinische Prüfung, Cross-Registration zum lokalen 179-GLB-Skelett und Offline-Paketierung bleiben offen. PR #99 bleibt Draft und ist nicht auf `main` veröffentlicht.
