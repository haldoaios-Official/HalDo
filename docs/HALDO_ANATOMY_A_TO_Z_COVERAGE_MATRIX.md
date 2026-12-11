# HalDo 3D Anatomie Pro Max – A–Z-Abdeckungsmatrix (Arbeitsstand)

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


**Stand:** 09.12.2026  
**Geltungsbereich:** gepinnte Human-Atlas-Quelle `5bb5713aab18d7fe9380c3339eb09f173491ea06` im PR #99.  
**Zweck:** nachvollziehbare Inventar- und Prüfmatrix. Diese Matrix ist ausdrücklich **keine** anatomische Vollständigkeitsbescheinigung und keine klinische Freigabe.

## Statusdefinitionen

- **Vorhanden + Gruppenladung geprüft:** Das Quellmanifest enthält die Gruppe und der aktuelle Chromium-Lauf bestätigt das unabhängige Laden der Gruppe. Das beweist nicht, dass jede anatomische Unterstruktur vollständig oder fachlich korrekt abgebildet ist.
- **Vorhanden, aber unvollständig / Herkunft ergänzt:** Meshes existieren, aber die Quelle ist lückenhaft oder Teile stammen aus einer anderen Referenz.
- **Nur Referenz / getrennte Quelle:** Asset existiert, ist aber nicht in denselben Koordinatenraum registriert und darf nicht ungeprüft kombiniert werden.
- **Fehlt / nicht belegt:** In den geprüften Quellen ist kein belastbarer Nachweis vorhanden.

## 1. Systeminventar – Adult male

| Quellsystem | Meshes | Status im PR #99 |
|---|---:|---|
| Skeletal | 296 | Vorhanden + Gruppenladung geprüft |
| Sensory | 45 | Vorhanden + Gruppenladung geprüft |
| Nervous | 139 | Vorhanden + Gruppenladung geprüft |
| Connective | 40 | Vorhanden + Gruppenladung geprüft |
| Muscular | 402 | Vorhanden + Gruppenladung geprüft |
| Arterial | 639 | Vorhanden + Gruppenladung geprüft |
| Cardiac | 23 | Vorhanden + Gruppenladung geprüft |
| Endocrine | 4 | Vorhanden + Gruppenladung geprüft |
| Venous | 404 | Vorhanden + Gruppenladung geprüft |
| Digestive | 97 | Vorhanden + Gruppenladung geprüft |
| Respiratory | 119 | Vorhanden + Gruppenladung geprüft |
| Lymphatic | 3 | Vorhanden + Gruppenladung geprüft |
| Integumentary | 5 | Vorhanden + Gruppenladung geprüft; Ganzkörperhaut-Mesh identifiziert |
| Reproductive | 12 | Vorhanden + Gruppenladung geprüft |
| Urinary | 6 | Vorhanden + Gruppenladung geprüft |
| **Summe** | **2.234** | **15/15 Quellsysteme im Profilaufbau geprüft** |

**Zusatznachweis:** Der aktuelle Chromium-Lauf meldet 2.234 Meshes und 2.288.268 Quell-Dreiecke im männlichen Profil. Die 15 Systeme bleiben in derselben gepinnten Edition getrennte, unabhängig schaltbare Layer. Das ist ein technischer Assembly-/Rendernachweis, keine fachliche Vollständigkeitsabnahme.

## 2. Systeminventar – Adult female

| Manifest-Gruppe | Meshes | Status / Herkunft |
|---|---:|---|
| Integumentary | 20 | Vorhanden + Gruppenladung geprüft; HRA-Hautoberfläche enthalten |
| Sensory | 46 | Vorhanden + Gruppenladung geprüft |
| Nervous | 33 | Vorhanden + Gruppenladung geprüft |
| Brain | 283 | Vorhanden + Gruppenladung geprüft |
| Muscular | 16 | Vorhanden, aber unvollständig; eigene HRA-Referenzteile |
| Pregnancy | 8 | Vorhanden; optionaler separater Layer, nicht Teil des Basisprofils |
| Reproductive | 38 | Vorhanden + Gruppenladung geprüft |
| Digestive | 84 | Vorhanden + Gruppenladung geprüft |
| Urinary | 87 | Vorhanden + Gruppenladung geprüft |
| Cardiac | 14 | Vorhanden + Gruppenladung geprüft |
| Arterial | 53 | Vorhanden + Gruppenladung geprüft |
| Venous | 57 | Vorhanden + Gruppenladung geprüft |
| Respiratory | 70 | Vorhanden + Gruppenladung geprüft |
| Lymphatic | 14 | Vorhanden + Gruppenladung geprüft |
| Skeletal | 65 | Vorhanden + Gruppenladung geprüft; eigene HRA-Gruppe |
| Connective | 76 | Vorhanden + Gruppenladung geprüft; Strukturabdeckung fachlich noch nicht vollständig bewertet |
| Borrowed | 180 | Herkunftsergänzung: männlich abgeleitete Knochen, separat markiert |
| Donor-muscle | 76 | Herkunftsergänzung: separate weibliche Spenderquelle, untere Extremität |
| **Summe** | **1.220** | **18/18 Gruppen einzeln ladbar; Basisprofil 17 Gruppen / 1.212 Meshes** |

**Grenze:** Das weibliche Profil ist kein unabhängig vollständiges weibliches Ganzkörperpräparat. Insbesondere fehlen eine vollständige eigene weibliche Muskulatur einschließlich Oberarm-/Schulterabdeckung und eine vollständige, eigenständige Skelettreferenz ohne Borrowed-Ergänzung. Die Schwangerschaftsgruppe bleibt optional.

## 3. Körperregionen – derzeitige Aussagegrenze

| Region | Vorhandene Quellhinweise | Status |
|---|---|---|
| Kopf / Gehirn / Sinnesorgane | Male sensory/nervous; female brain/sensory; ausgewählte Gehirnkonzepte geprüft | Vorhanden, regionale Vollständigkeit nicht belegt |
| Hals | Skeletal/nervous/connective/systemische Quellgruppen | Nicht separat als vollständige Region abgenommen |
| Wirbelsäule / Thorax | Skeletal- und weitere Systemgruppen; Einzelstrukturen im Manifest | Vorhanden, Segment-für-Segment-Abnahme offen |
| Schulter / Arm / Hand | Systemgruppen vorhanden; weibliche eigene Muskelquelle lückenhaft | Unvollständig / regionale Abnahme offen |
| Becken | Skeletal-/reproductive-/urinary-Quellen vorhanden | Vorhanden, Gelenk-/Landmarkenregistrierung offen |
| Bauchraum | Digestive, urinary, arterial, venous, connective; ausgewählte Organverbünde geprüft | Vorhanden, keine vollständige Organ-/Gefäßabnahme |
| Hüfte / Bein / Fuß | Systemgruppen vorhanden; weibliche Donor-muscle-Gruppe umfasst 76 separate Meshes | Herkunft getrennt; Gelenk- und Muskelvollständigkeit offen |
| Hautoberfläche | Male `FJ2810 / FMA7163` (22.902 Vertices / 44.744 Dreiecke) und female `HRAF0003 / HRA:skin` (29.338 / 58.672); beide Ganzkörper-Bounds, männliche Haut im 15-System-Aufbau und weibliche Haut im 17-Gruppen-Profil ausgewählt; zusätzliche Einzelisolation-/Körperhöhenregression ergänzt | Mesh-Dekodierung und Auswahl bestanden; neue Isolation-/Körperhöhenregression wartet auf Chromium-CI; weibliche gemeinsame Sicht-/Ausrichtungsabnahme mit allen Layern offen |
| Faszien / Unterhaut / tiefe Weichteile | Female `HRAF0000–HRAF0002`: drei lokale abdominale Subkutis-/Fett-Meshes, im Chromium einzeln isoliert; male `FJ1438/FJ1438M` und female donor-muscle `VHF0037/VHF0075`: Tensor-fasciae-latae-Meshes im Chromium isoliert; männlich 402 Muskel-Meshes, darunter 61 namensbasierte tiefe/intrinsische Kandidaten-Parts; weibliche HRA-Eigenquelle: 14 Muskel-Meshes + 2 Quadrizepssehnen; zusätzlich 76 getrennte untere-Extremität-Spender-Muskel-Meshes | Keine durchgehende Ganzkörper-Subkutis-/Faszienschicht belegt; Browser-Isolationsregression für 61 männliche Tiefen-/intrinsische Kandidaten ergänzt, CI-Ergebnis ausstehend; Schichtklassifikation und regionale Vollständigkeit offen; weibliche eigene Oberkörper-/Schulter-/Armmuskulatur nicht belegt |
| Gelenke / Knorpel / Bänder | Male BodyParts3D: 28 Knorpel-Datensätze, 23 Bandscheiben, 20 benannte Bänder/Retinacula und Knieknochen – aber keine explizit benannten Kreuz-/Kollateralbänder, Menisken oder Knie-Gelenkknorpel; externer Visible-Human-Male-Kandidat laut Paper: 8 Knieband- + 16 Gelenkknorpel-Meshes von Becken bis Fuß, Meniskus nicht separat in Tabelle aufgeführt; female HRA: 28 Knie-Teilgeometrien, 24 Bandscheiben + 24 Nucleus-pulposus-Meshes sowie 14 Atemwegs-Knorpel. | Reale Teilstrukturen vorhanden; weiblicher Knie-AABB-Vorfilter 28/28 gleichseitig, 0 Gegenseiten-Überlappungen; männlicher externer Kandidat noch ohne zugängliche Metadaten, importierte IDs oder Meshes und braucht eigene Koordinatenregistrierung/Oberflächenprüfung; tatsächlicher Dreieckskontakt, vollständige Gelenkflächen und Ganzkörperabdeckung offen |
| Arterien / Venen / Lymphgefäße | Systemgruppen vorhanden; männliche Gruppen umfangreich, weibliche Gruppen kleiner | Gruppenladung geprüft; anatomische Kontinuität und Vollständigkeit offen |
| Nervenbahnen | Nervous-Gruppen vorhanden | Gruppenladung geprüft; vollständige Leitungs-/Verzweigungsabdeckung offen |
| Kinder / Säuglinge / Neugeborene | Keine altersgerechten Profile in der gepinnten Quelle | Fehlt |

**Wichtig:** Die Körperregionen-Tabelle ist bewusst konservativ. Ein Mesh in einer Systemgruppe ist kein Nachweis, dass eine gesamte Körperregion vollständig modelliert wurde.

## 3a. Detaillierter Quell-ID-Audit: Haut, Unterhaut, Faszien und Weichteile

Der separate Audit `docs/HALDO_ANATOMY_SKIN_FASCIA_SOFT_TISSUE_AUDIT_2026-12-09.md` führt die vollständigen Integumentary-Listen beider Manifeste, alle aktuell identifizierten Unterhaut-/Fascia-latae-Quell-IDs, 61 namensbasierte männliche Tiefen-/intrinsische Muskelkandidaten, die genaue weibliche Muskel-/Sehnen-Aufteilung (14 Muskel-Meshes + 2 Sehnen + 76 separate Donor-Muskel-Meshes), Geometriezahlen und die noch offenen Browserprüfungen auf.

Der anschließende Audit `docs/HALDO_ANATOMY_JOINT_CARTILAGE_LIGAMENT_AUDIT_2026-12-09.md` inventarisiert 28 männliche Knorpel-Datensätze, 23 männliche Bandscheiben-Meshes, 20 männlich benannte Band-/Retinaculum-Meshes, die männliche Knie-Weichteillücke, 28 weibliche Knie-Teilstrukturen sowie getrennte weibliche Bandscheiben-/Nucleus-pulposus-Listen. Auch dort bleibt die anatomische Vollständigkeit ausdrücklich offen.

Der externe männliche Unterextremitäten-Kandidat ist in `docs/HALDO_ANATOMY_MALE_LOWER_LIMB_SOURCE_CANDIDATE_2026-12-09.md` dokumentiert. Der Artikel beschreibt für den männlichen und weiblichen Visible-Human-Datensatz jeweils 28 Knochen, 76 Muskeln, 16 Knorpel-, 8 Knieband- und 2 Fettgeometrien im Bereich Becken bis Fuß. Die publizierte Tabelle listet keinen separaten Meniskus. Die Metadaten-Datei (57 KB) ist verlinkt, war aber über die verfügbaren Abrufwege nicht zugänglich; es wurden noch keine externen Meshes in HalDo importiert und keine Koordinaten transformiert.

Ein zweiter separater Kandidat ist das 2026 veröffentlichte `BoneHub/visible-human-3d-models`-CT-Skelett, gepinnt auf HEAD `9cdfccfc74a42ea657c2adf055513e6371239f49` (Mesh-Ordner zuletzt mit `53bd62452ae3fc34ba0fa6188517cd8ca9bf4a10` verändert), mit 142 männlichen und 143 weiblichen Knochenlabels. Die Dataset-Karte dokumentiert deutliche Grenzen (u. a. unvollständiger Ellenbogen, gruppierte Phalangen, fehlendes Zungenbein, fehlende Rippenknorpel) und enthält keinerlei Weichteile. Erste Pfad-/Dateianker sind vorhanden (`VERTEBRA_C1.stl`, `FEMUR_LEFT.stl` samt veröffentlichten Xet-SHA-256-Metadaten); die Hashes wurden noch nicht lokal nachgerechnet und keine vollständige Datei-Inventur wurde abgeschlossen. Details und Import-Gates: `docs/HALDO_ANATOMY_VISIBLE_HUMAN_FULL_SKELETON_SOURCE_CANDIDATE_2026-12-09.md`. Noch keine dieser externen Knochenquellen ist in HalDo importiert oder mit bestehenden Koordinatenrahmen registriert.

Wichtige Grenzen daraus:
- Die weibliche Quelle enthält drei örtliche abdominale Subkutis-Meshes (`HRAF0000–HRAF0002`), keine nachgewiesene Ganzkörper-Unterhautschicht.
- Eine allgemeine, durchgehende Faszienhülle ist aus den `connective`-Gruppen nicht belegt.
- Das weibliche Muskelmaterial bleibt auf 16 eigene HRA-Meshes plus 76 separat gekennzeichnete untere-Extremität-Spender-Meshes begrenzt.
- Die weiblichen Kniebänder, Menisken, Enthesen und Knorpeloberflächen sind echte Teilstrukturen, aber keine Abnahme aller Gelenke.
- Der männliche Manifest-Doppeltreffer `FJ2440/FJ2769` (Cricoid cartilage, beide `FMA9615`) ist als Duplikatkandidat markiert; es erfolgt keine automatische Löschung ohne Geometrievergleich.

## 4. Getrennte Referenzräume und Koordinaten

- Der Human-Atlas-Mann und die HRA-Frau sind getrennte Editionen und dürfen nicht unregistriert miteinander kombiniert werden.
- Die lokalen 179 GLB-Dateien bilden eine separate Knochenreferenz. 178 gehören zum dort dokumentierten Körper-Referenzraum; das Schädelmodell ist eine separate, nicht registrierte Quelle. Keine automatische Verschmelzung mit dem Human-Atlas.
- Quell-Frame-Identität, SHA-256, Bounds und Identitätstransformationen sind technische Herkunfts-/Geometrieprüfungen. Sie ersetzen keine anatomischen Landmarken, Achsen-/Händigkeitsvalidierung, Gelenkpassung oder fachliche Review.
- Das aktuelle Human-Atlas-Setup lädt die 30 Quell-Chunks bedarfsweise aus der gepinnten Quelle. Ein vollständiges lokales Offline-Paket ist nicht nachgewiesen.

## 5. Aktuelle CI-Belege – Commit `cd1f539ecc21dc21610a5caeadd4da57de5c615e`

| Workflow | Run | Ergebnis |
|---|---:|---|
| Human-Atlas source manifest contract | 48360742533 | Erfolgreich |
| Validate HalDo App Inventory Audit | 48360742711 | Erfolgreich |

Beide Workflow-Jobs enthalten den Chromium-Nachweis `HalDo 3D Anatomy browser: 27/27 checks passed`. Die Protokolle bestätigen:

- gemeinsamer männlicher Aufbau: 15 gepinnte Systeme, 2.234 Meshes;
- Kaltstart ohne vorgeladene Layer; Abbruch bleibt fail-closed, erneuter Aufbau gelingt in einem frischen Browserkontext;
- weibliches Basisprofil: 17/17 Basis-/Herkunftsgruppen, 1.212 Meshes; Schwangerschaft optional;
- alle 18 weiblichen Referenz-/Herkunftsgruppen einzeln ladbar und SHA-256-geprüft;
- Borrowed-, Donor-muscle- und Pregnancy-Layer bleiben separat auswählbar.

Die Chromium-Protokolle enthalten außerdem einen Renderer-Workload-Nachweis für die männliche Assembly. Draw-Calls, Dreiecke und GPU-Geometrien sind keine FPS-, Frame-Time-, RAM-Spitzen- oder Mobilgeräte-Performance-Zertifizierung.

## 6. Noch offene Abnahmen – keine Freigabe

1. Hautoberflächen in beiden Profilen sichtbar und geometrisch korrekt zusammen mit den jeweiligen System-Layern prüfen.
2. Faszien, Unterhaut, tiefe Muskulatur, Knorpel, Bänder und Gelenkflächen anhand echter Mesh-IDs vollständig inventarisieren.
3. Regionale A–Z-Abnahme mit anatomischen Referenzen und unabhängiger fachlicher Prüfung aufbauen.
4. Weibliche Abdeckung erweitern, ohne männliche Borrowed-Teile oder fremde Donor-Muskeln als weibliche Eigenquelle auszugeben.
5. Pädiatrische Modelle ausschließlich aus echten altersgerechten Quellen ergänzen.
6. Desktop-/Mobilgeräte-Performance, Speicherbedarf und Offline-Verfügbarkeit getrennt testen.
7. Keine medizinische/klinische Eignung behaupten, bevor eine entsprechende unabhängige Prüfung existiert.

**Freigabe:** PR #99 bleibt Draft und nicht gemergt. Diese Matrix dokumentiert den aktuellen Quell- und Teststand; sie erklärt den Körper ausdrücklich nicht für vollständig.
