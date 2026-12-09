# HalDo 3D Anatomie Pro Max – geprüfte Quelldaten-Abdeckung

**Auditdatum:** 05.12.2026  
**Upstream-Projekt:** [slorksmo/Human-Atlas](https://github.com/slorksmo/Human-Atlas)  
**Gepinnter Commit:** `5bb5713aab18d7fe9380c3339eb09f173491ea06`  
**Status (08.12.2026):** Quellen-/Manifest-Audit plus technisch integrierter PR-#99-Kandidatenstand; die aktuellen Chromium-Läufe bestehen mit 27/27 Anatomieprüfungen. Ausgewählte Systeme und Quellkonzepte werden im bestehenden Einzelmodellviewer bedarfsweise aus der gepinnten Upstream-Revision geladen und per SHA-256 geprüft. Die 30 vollständigen Roh-/Gzip-Chunks sind weiterhin **kein lokales Offline-Paket** in HalDo. PR #99 ist offen und Draft; die Änderungen sind nicht auf `main` veröffentlicht.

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
