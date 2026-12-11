# HalDo 3D Anatomie Pro Max – Gelenk-, Knorpel- und Band-Quell-Audit

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


**Auditdatum:** 09.12.2026  
**Gepinnte Quelle:** [slorksmo/Human-Atlas@5bb5713aab18d7fe9380c3339eb09f173491ea06](https://github.com/slorksmo/Human-Atlas/tree/5bb5713aab18d7fe9380c3339eb09f173491ea06)  
**Manifeste:** [atlas.json](https://github.com/slorksmo/Human-Atlas/blob/5bb5713aab18d7fe9380c3339eb09f173491ea06/public/models/atlas.json) · [atlas-female.json](https://github.com/slorksmo/Human-Atlas/blob/5bb5713aab18d7fe9380c3339eb09f173491ea06/public/models/atlas-female.json)

**Zweck:** Reales Quellinventar mit Original-Part-ID, Konzept-ID, Quellsystem, Chunk und Meshgrößen. Manifestnachweis, technischer Dekodiernachweis, Browserauswahl und anatomische Vollständigkeit sind unterschiedliche Prüfstufen. Dieses Dokument ist weder klinische Freigabe noch Nachweis einer vollständigen Gelenkanatomie.

## 1. Prüfstatus

| Status | Bedeutung |
|---|---|
| **Im gepinnten Manifest gefunden** | Original-Part-ID und Konzept-ID sind vorhanden. |
| **Geometrie technisch geprüft** | Mesh wurde durch den vorhandenen Quell-Audit dekodiert; endliche Positions-/Normaldaten, gültige Indizes und Quell-Bounds geprüft. |
| **Chromium-Auswahl/Isolation geprüft** | Browserregression findet die Original-ID im richtigen geladenen System, wählt/isolationiert sie und stellt den Layerverbund wieder her. |
| **Anatomische Beziehung offen** | Lagebeziehung, Gegenfläche, Ansatz, Kontinuität und vollständige Gelenkfunktion sind noch nicht fachlich abgenommen. |

## 2. Männliche Referenz – Knorpel (28 Quell-Mesh-Datensätze)

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke | Prüfstatus |
|---|---|---|---|---:|---:|---:|
| `FJ2440` | Cricoid cartilage | `FMA9615` | skeletal | 8 | 838 | 1,514 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2554` | Right major alar cartilage | `FMA59505` | skeletal | 9 | 210 | 350 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2555` | Left major alar cartilage | `FMA59506` | skeletal | 9 | 236 | 388 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2556` | Left lateral nasal cartilage | `FMA59513` | respiratory | 9 | 296 | 380 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2557` | Septal nasal cartilage | `FMA59503` | respiratory | 9 | 263 | 342 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2558` | Right lateral nasal cartilage | `FMA59512` | respiratory | 9 | 312 | 408 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2769` | Cricoid cartilage | `FMA9615` | skeletal | 10 | 838 | 1,514 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2773` | Left cuneiform cartilage | `FMA55118` | skeletal | 10 | 91 | 174 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2775` | Left arytenoid cartilage | `FMA55114` | skeletal | 10 | 280 | 528 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2776` | Left corniculate cartilage | `FMA55116` | skeletal | 10 | 109 | 134 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2792` | Right arytenoid cartilage | `FMA55113` | skeletal | 10 | 279 | 534 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2793` | Right corniculate cartilage | `FMA55115` | skeletal | 10 | 108 | 172 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2795` | Right cuneiform cartilage | `FMA55117` | skeletal | 10 | 88 | 170 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ2808` | Thyroid cartilage | `FMA55099` | skeletal | 10 | 1,081 | 2,058 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3239` | Left first costal cartilage | `FMA8005` | skeletal | 12 | 391 | 594 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3242` | Left second costal cartilage | `FMA8031` | skeletal | 12 | 309 | 546 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3245` | Left third costal cartilage | `FMA8058` | skeletal | 12 | 306 | 560 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3248` | Left fourth costal cartilage | `FMA8167` | skeletal | 12 | 318 | 564 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3251` | Left fifth costal cartilage | `FMA8112` | skeletal | 12 | 365 | 642 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3254` | Left sixth costal cartilage | `FMA8221` | skeletal | 12 | 350 | 616 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3255` | Left seventh costal cartilage | `FMA8275` | skeletal | 12 | 523 | 768 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3333` | Right first costal cartilage | `FMA7875` | skeletal | 13 | 401 | 616 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3335` | Right second costal cartilage | `FMA7886` | skeletal | 13 | 346 | 596 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3337` | Right third costal cartilage | `FMA7913` | skeletal | 13 | 355 | 590 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3339` | Right fourth costal cartilage | `FMA7976` | skeletal | 13 | 332 | 580 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3341` | Right fifth costal cartilage | `FMA8070` | skeletal | 13 | 358 | 596 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3343` | Right sixth costal cartilage | `FMA8194` | skeletal | 13 | 444 | 642 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |
| `FJ3345` | Right seventh costal cartilage | `FMA8248` | skeletal | 13 | 514 | 618 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 15 männlichen System-Layer danach wiederhergestellt (Run 48400348597). |

**Befund:** 28 Manifest-Datensätze mit dem Namen „cartilage“. `FJ2440` und `FJ2769` sind zwei Datensätze mit identischer Bezeichnung „Cricoid cartilage“, gleicher Konzept-ID `FMA9615`, gleichen Vertex-/Dreieckszahlen und gleichen Manifest-Bounds. Das ist ein starker **Duplikatkandidat**, aber ohne Vergleich der dekodierten Geometrie/Indizes noch kein bewiesener Byte- oder Geometriezwilling. Beide Quell-IDs bleiben bis dahin erhalten.

Die Verteilung umfasst Kehlkopf-/Nasenknorpel und 14 Rippenknorpel-Teile. Daraus folgt keine vollständige Abdeckung aller Gelenkknorpel. Die drei Nasenknorpel (`FJ2556–FJ2558`) liegen im Respirationssystem, die übrigen 25 Namensmatches im Skelettsystem.

## 3. Männliche Referenz – Bandscheiben (23 Quell-Meshes)

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke | Prüfstatus |
|---|---|---|---|---:|---:|---:|
| `FJ3202` | Intervertebral disk of axis | `FMA25058` | skeletal | 12 | 996 | 1,872 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3203` | Intervertebral disk of fourth thoracic vertebra | `FMA13501` | skeletal | 12 | 999 | 1,310 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3204` | Intervertebral disk of fifth thoracic vertebra | `FMA13502` | skeletal | 12 | 1,280 | 1,530 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3205` | Intervertebral disk of sixth thoracic vertebra | `FMA13503` | skeletal | 12 | 1,831 | 2,104 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3206` | Intervertebral disk of seventh thoracic vertebra | `FMA13504` | skeletal | 12 | 1,813 | 2,146 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3207` | Intervertebral disk of eighth thoracic vertebra | `FMA13505` | skeletal | 12 | 2,675 | 2,548 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3208` | Intervertebral disk of ninth thoracic vertebra | `FMA13506` | skeletal | 12 | 2,552 | 2,420 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3209` | Intervertebral disk of tenth thoracic vertebra | `FMA13507` | skeletal | 12 | 2,554 | 2,456 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3210` | Intervertebral disk of eleventh thoracic vertebra | `FMA13508` | skeletal | 12 | 2,892 | 2,648 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3211` | Intervertebral disk | `FMA10446` | skeletal | 12 | 3,614 | 2,852 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3212` | Intervertebral disk of first lumbar vertebra | `FMA16033` | skeletal | 12 | 3,399 | 2,882 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3213` | Intervertebral disk of third cervical vertebra | `FMA13896` | skeletal | 12 | 582 | 728 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3214` | Intervertebral disk of second lumbar vertebra | `FMA16034` | skeletal | 12 | 2,955 | 2,604 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3215` | Intervertebral disk of third lumbar vertebra | `FMA16035` | skeletal | 12 | 3,750 | 2,922 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3216` | Intervertebral disk of fourth lumbar vertebra | `FMA16036` | skeletal | 12 | 3,137 | 2,710 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3217` | Intervertebral disk of fifth lumbar vertebra | `FMA16037` | skeletal | 12 | 1,765 | 2,048 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3218` | Intervertebral disk of fourth cervical vertebra | `FMA13897` | skeletal | 12 | 626 | 840 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3219` | Intervertebral disk of fifth cervical vertebra | `FMA13898` | skeletal | 12 | 629 | 864 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3220` | Intervertebral disk of sixth cervical vertebra | `FMA13899` | skeletal | 12 | 850 | 834 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3221` | Intervertebral disk of seventh cervical vertebra | `FMA13900` | skeletal | 12 | 828 | 956 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3222` | Intervertebral disk of first thoracic vertebra | `FMA10458` | skeletal | 12 | 950 | 1,062 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3223` | Intervertebral disk of second thoracic vertebra | `FMA13495` | skeletal | 12 | 1,128 | 1,230 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ3224` | Intervertebral disk of third thoracic vertebra | `FMA13500` | skeletal | 12 | 1,410 | 1,388 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |

**Grenze:** Die 23 benannten Bandscheiben-Meshes belegen die in dieser Referenz enthaltenen Bandscheiben-Teile. Sie belegen nicht sämtliche Bandscheiben-/Bänderstrukturen, komplette Zwischenwirbelgelenke oder eine vollständige Wirbelsäulen-Klinikprüfung.

## 4. Männliche Referenz – explizit benannte Bänder und Retinacula

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke | Prüfstatus |
|---|---|---|---|---:|---:|---:|
| `FJ1284` | Check ligament of left lateral rectus | `FMA49145` | connective | 0 | 876 | 1,716 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1292` | Check ligament of left medial rectus | `FMA49148` | connective | 0 | 1,034 | 2,024 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1320` | Suspensory ligament of left lens | `FMA58840` | sensory | 0 | 4,068 | 3,854 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1334` | Check ligament of right lateral rectus | `FMA49144` | connective | 0 | 901 | 1,726 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1335` | Check ligament of right medial rectus | `FMA49147` | connective | 0 | 1,121 | 2,114 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1371` | Suspensory ligament of right lens | `FMA58839` | sensory | 0 | 3,524 | 2,484 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1424` | Right long plantar ligament | `FMA44249` | connective | 1 | 1,417 | 1,260 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1424M` | Left long plantar ligament | `FMA44250` | connective | 1 | 1,419 | 1,266 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1471` | Flexor retinaculum of right wrist | `FMA40120` | sensory | 3 | 1,303 | 1,414 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1471M` | Flexor retinaculum of left wrist | `FMA40121` | sensory | 3 | 1,299 | 1,412 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ2763` | Left stylohyoid ligament | `FMA72311` | connective | 10 | 982 | 1,266 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ2764` | Right stylohyoid ligament | `FMA72309` | connective | 10 | 949 | 1,266 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ2771` | Hyo-epiglottic ligament | `FMA55227` | connective | 10 | 1,004 | 1,028 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ2779` | Left lateral thyrohyoid ligament | `FMA55141` | connective | 10 | 411 | 694 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ2787` | Left vocal ligament | `FMA55246` | connective | 10 | 1,832 | 1,116 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ2789` | Median cricothyroid ligament | `FMA55237` | connective | 10 | 1,265 | 1,236 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ2790` | Median thyrohyoid ligament | `FMA55138` | connective | 10 | 1,155 | 1,598 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ2797` | Right lateral thyrohyoid ligament | `FMA55140` | connective | 10 | 418 | 716 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ2805` | Right vocal ligament | `FMA55245` | connective | 10 | 717 | 600 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ2807` | Thyro-epiglottic ligament | `FMA55230` | connective | 10 | 989 | 878 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |

**Einordnung:** Diese 20 Namen umfassen okuläre Aufhänge-/Check-Ligamente, Plantarbänder, Handgelenk-Retinacula sowie Hals-/Kehlkopf-Bänder. Sie sind nicht pauschal als vollständiger Bandapparat aller Gelenke zu verstehen.

### Männliche Knie-Quelle – vorhandene Knochen, fehlende explizite Knie-Weichteilnamen

Die männliche Manifest-Namenssuche nach `knee`, `meniscus`, `articular cartilage`, `cruciate` und `collateral ligament` findet **keinen expliziten Eintrag**. Das bedeutet nicht, dass die Rohgeometrie keine anatomisch relevanten Flächen enthält; es bedeutet, dass in diesem Manifest keine entsprechend benannten Knie-Band-/Meniskus-/Gelenkknorpel-Parts als eigene Quell-IDs nachgewiesen sind.

Die vier großen knöchernen Referenzen pro Seite sind jedoch vorhanden:

| Quell-ID | Name | Konzept-ID | System | Chunk |
|---|---|---|---|---:|
| `FJ3365` | Right femur | `FMA24474` | skeletal | 13 |
| `FJ3387` | Right tibia | `FMA24477` | skeletal | 13 |
| `FJ3366` | Right fibula | `FMA24480` | skeletal | 13 |
| `FJ3381` | Right patella | `FMA24486` | skeletal | 13 |
| `FJ3259` | Left femur | `FMA24475` | skeletal | 12 |
| `FJ3282` | Left tibia | `FMA24478` | skeletal | 12 |
| `FJ3260` | Left fibula | `FMA24481` | skeletal | 12 |
| `FJ3275` | Left patella | `FMA24487` | skeletal | 12 |

Als zusätzliche bandähnliche Struktur sind die Tractus-iliotibiales-Parts `FJ1423 / FMA58776` rechts und `FJ1423M / FMA58777` links im Skeletal-System benannt. Das ersetzt keine Knie-Kollateral-/Kreuzbänder, Menisken oder Gelenkknorpelflächen.

### Weitere Sehnen

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke | Prüfstatus |
|---|---|---|---|---:|---:|---:|
| `FJ1343` | Tendon of right levator palpebrae superioris | `FMA54159` | connective | 0 | 1,173 | 1,674 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1405` | Right calcaneal tendon | `FMA258847` | connective | 1 | 1,937 | 1,442 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1405M` | Left calcaneal tendon | `FMA264844` | connective | 1 | 1,915 | 1,430 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `FJ1581` | Right intermediate tendon | `FMA258850` | connective | 5 | 390 | 448 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |

Zusätzlich finden sich im Connective-System u. a. interossäre Membranen, Raphe, tendinöse Bögen und Conus-elasticus-Strukturen. Diese bleiben jeweils einzelne Teile und ergeben keine durchgehende allgemeine Faszienhülle.

## 5. Weibliche Referenz – beidseitige Knie-Teilgeometrie (28 Quell-Meshes)

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke | Prüfstatus |
|---|---|---|---|---:|---:|---:|
| `HRAF0904` | Right tibial collateral ligament | `HRA:right_tibial_collateral_ligament` | connective | 11 | 186 | 368 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0905` | Anterior cruciate ligament of knee (right) | `HRA:anterior_cruciate_ligament_of_knee_R` | connective | 11 | 232 | 460 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0906` | Posterior cruciate ligament of knee (right) | `HRA:posterior_cruciate_ligament_of_knee_R` | connective | 11 | 243 | 482 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0907` | Anterolateral ligament of knee (right) | `HRA:anterolateral_ligament_of_knee_R` | connective | 11 | 186 | 368 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0908` | Fibular collateral ligament (right) | `HRA:fibular_collateral_ligament_R` | connective | 11 | 186 | 368 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0909` | Patellar ligament (right) | `HRA:patellar_ligament_R` | connective | 11 | 124 | 244 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0910` | Meniscus (right) | `HRA:meniscus_R` | connective | 11 | 471 | 934 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0913` | Medial perichondular surface (right) | `HRA:medial_perichondular_surface_R` | connective | 11 | 43 | 64 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0914` | Articular cartilage of knee (right) | `HRA:articular_cartilage_of_knee_R` | connective | 11 | 253 | 288 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0922` | Posterior cruciate enthesis (right) | `HRA:posterior_cruciate_enthesis_R` | connective | 11 | 55 | 80 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0923` | Anterior cruciate enthesis (right) | `HRA:anterior_cruciate_enthesis_R` | connective | 11 | 51 | 74 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0924` | Lateral perichondular surface (right) | `HRA:lateral_perichondular_surface_R` | connective | 11 | 49 | 75 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0925` | Lateral epicondylar enthesis (right) | `HRA:lateral_epicondylar_enthesis_R` | connective | 11 | 29 | 34 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0926` | Medial epicondylar enthesis (right) | `HRA:medial_epicondylar_enthesis_R` | connective | 11 | 35 | 45 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0930` | Anterolateral ligament of knee (left) | `HRA:anterolateral_ligament_of_knee_L` | connective | 11 | 186 | 368 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0931` | Fibular collateral ligament (left) | `HRA:fibular_collateral_ligament_L` | connective | 11 | 186 | 368 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0932` | Patellar ligament (left) | `HRA:patellar_ligament_L` | connective | 11 | 129 | 254 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0933` | Left tibial collateral ligament | `HRA:left_tibial_collateral_ligament` | connective | 11 | 186 | 368 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0934` | Anterior cruciate ligament of knee (left) | `HRA:anterior_cruciate_ligament_of_knee_L` | connective | 11 | 231 | 458 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0935` | Posterior cruciate ligament of knee (left) | `HRA:posterior_cruciate_ligament_of_knee_L` | connective | 11 | 242 | 480 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0936` | Meniscus (left) | `HRA:meniscus_L` | connective | 11 | 474 | 940 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0939` | Anterior cruciate enthesis (left) | `HRA:anterior_cruciate_enthesis_L` | connective | 11 | 51 | 74 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0940` | Posterior cruciate enthesis (left) | `HRA:posterior_cruciate_enthesis_L` | connective | 11 | 55 | 80 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0941` | Lateral perichondular surface (left) | `HRA:lateral_perichondular_surface_L` | connective | 11 | 49 | 75 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0942` | Lateral epicondylar enthesis (left) | `HRA:lateral_epicondylar_enthesis_L` | connective | 11 | 29 | 34 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0943` | Medial epicondylar enthesis (left) | `HRA:medial_epicondylar_enthesis_L` | connective | 11 | 35 | 45 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0945` | Medial perichondular surface (left) | `HRA:medial_perichondular_surface_L` | connective | 11 | 43 | 64 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |
| `HRAF0946` | Articular cartilage of knee (left) | `HRA:articular_cartilage_of_knee_L` | connective | 11 | 253 | 288 | Mesh dekodiert + Bounds geprüft; Chromium: Original-ID gefunden und isoliert; alle 17 weiblichen Basis-Layer danach wiederhergestellt (Run 48400348597). |

### Zugehörige weibliche Knie-Knochen und Kondylen-Referenzen

Die weibliche HRA-Quelle enthält im selben gepinnten weiblichen Quellmanifest die zugehörigen Knochen- und Kondylen-Parts:

| Quell-ID | Name | Konzept-ID | System | Chunk |
|---|---|---|---|---:|
| `HRAF0911` | Femur (right) | `HRA:femur_R` | skeletal | 11 |
| `HRAF0915` | Medial condyle of right femur superior | `HRA:medial_condyle_of_right_femur_sup` | skeletal | 11 |
| `HRAF0916` | Lateral condyle of femur superior (right) | `HRA:lateral_condyle_of_femur_sup_R` | skeletal | 11 |
| `HRAF0917` | Medial condyle of right femur inferior | `HRA:medial_condyle_of_right_femur_inf` | skeletal | 11 |
| `HRAF0918` | Lateral condyle of femur inferior (right) | `HRA:lateral_condyle_of_femur_inf_R` | skeletal | 11 |
| `HRAF0919` | Lateral condyle of femur frontal (right) | `HRA:lateral_condyle_of_femur_frontal_R` | skeletal | 11 |
| `HRAF0920` | Distal most point of medial condyle (right) | `HRA:distal_most_point_of_medial_condyle_R` | skeletal | 11 |
| `HRAF0927` | Tibia (right) | `HRA:tibia_R` | skeletal | 11 |
| `HRAF0928` | Fibula (right) | `HRA:fibula_R` | skeletal | 11 |
| `HRAF0929` | Patella (right) | `HRA:patella_R` | skeletal | 11 |
| `HRAF0937` | Femur (left) | `HRA:femur_L` | skeletal | 11 |
| `HRAF0947` | Medial condyle of left femur inferior | `HRA:medial_condyle_of_left_femur_inf` | skeletal | 11 |
| `HRAF0948` | Lateral condyle of femur inferior (left) | `HRA:lateral_condyle_of_femur_inf_L` | skeletal | 11 |
| `HRAF0949` | Lateral condyle of femur frontal (left) | `HRA:lateral_condyle_of_femur_frontal_L` | skeletal | 11 |
| `HRAF0950` | Distal most point of medial condyle (left) | `HRA:distal_most_point_of_medial_condyle_L` | skeletal | 11 |
| `HRAF0951` | Lateral condyle of femur superior (left) | `HRA:lateral_condyle_of_femur_sup_L` | skeletal | 11 |
| `HRAF0952` | Medial condyle of left femur superior | `HRA:medial_condyle_of_left_femur_sup` | skeletal | 11 |
| `HRAF0953` | Patella (left) | `HRA:patella_L` | skeletal | 11 |
| `HRAF0954` | Tibia (left) | `HRA:tibia_L` | skeletal | 11 |
| `HRAF0955` | Fibula (left) | `HRA:fibula_L` | skeletal | 11 |

### Erste Koordinaten-/Seitigkeitsprüfung anhand der Bounds

Ein AABB-Vorfilter auf den Quell-Bounds des gepinnten weiblichen Manifests ergab:
- Alle **28/28** Knie-Connective-Parts überlappen mindestens eine Bounds-Hülle des gleichseitigen Femurs, der Tibia, Fibula oder Patella.
- **0/28** überlappen die Bounds-Hüllen der gegenüberliegenden Seite.
- Die Bounds der 3.454 Teile werden im Quell-Audit außerdem gegen die dekodierten Positionsdaten geprüft.

Ein wiederholbarer Assert für diesen Vorfilter wurde in `scripts/audit-human-atlas-chunks.mjs` ergänzt und ist im GitHub-Actions-Quellprüfschritt **erfolgreich durchgelaufen**. Run `48399359395`, Job `148644468966`, protokolliert: `Female knee source-bounds screen: PASS (28/28 ... ipsilateral ... none ... contralateral)`. In demselben Job scheiterte der nachgelagerte Chromium-Schritt getrennt an der zuvor zu strengen Such-Trefferannahme für `FJ1438` (tatsächlich 2 Präfix-Treffer wegen `FJ1438M`). Diese Testannahme wurde danach korrigiert; der erneute Chromium-Lauf wird separat bewertet.

**Grenze:** Ein AABB-Schnitt zeigt nur, dass sich die räumlichen Hüllboxen überschneiden. Er beweist weder Dreiecksflächenkontakt, korrekte Bandansätze, Knorpeldicke, freie Gelenkbewegung noch klinische Anatomiequalität. Für diese Fragen braucht es exakte Oberflächen-/Abstandsprüfungen und fachliche Abnahme.

**Gruppierung der 28 Knie-Datensätze:**
- 12 benannte Knie-/Kollateral-/Kreuz-/Patellarbänder (je 6 je Seite)
- 2 Menisken (rechts und links)
- 2 benannte Gelenkknorpel-Flächen (rechts und links)
- 4 perichondrale Oberflächen (medial/lateral, rechts/links)
- 8 Enthesen (Kreuzband- und Epicondylus-Ansätze, rechts/links)

Die Quell-IDs liegen im weiblichen `connective`-System und Chunk 11. Die Liste zeigt reale Teilstrukturen, aber keine Abnahme der kompletten Femur-/Tibia-/Patella-Gelenkflächen, aller Knorpelpartner, der Bänderansätze im Knochen, der Bewegungsachsen oder des gesamten Kniegelenks. Die Benennung „Enthesis“ allein ersetzt keine Ansatzflächenprüfung.

## 6. Weibliche Referenz – Wirbelsäule: Bandscheiben und Nucleus pulposus

- **24 Bandscheiben-Meshes (ohne Nucleus-pulposus-Parts):** HRAF0856, HRAF0857, HRAF0858, HRAF0859, HRAF0860, HRAF0861, HRAF0880, HRAF0881, HRAF0882, HRAF0883, HRAF0884, HRAF0885, HRAF0886, HRAF0887, HRAF0888, HRAF0889, HRAF0890, HRAF0891, HRAF0898, HRAF0899, HRAF0900, HRAF0901, HRAF0902, HRAF0903
- **24 Nucleus-pulposus-Meshes:** HRAF0862, HRAF0863, HRAF0864, HRAF0865, HRAF0866, HRAF0867, HRAF0868, HRAF0869, HRAF0870, HRAF0871, HRAF0872, HRAF0873, HRAF0874, HRAF0875, HRAF0876, HRAF0877, HRAF0878, HRAF0879, HRAF0892, HRAF0893, HRAF0894, HRAF0895, HRAF0896, HRAF0897

Alle hier aufgeführten Parts stammen aus dem weiblichen `connective`-System, Chunk 11. Die Manifestnamen enthalten HWS-, BWS- und LWS-Abschnitte. Zusammen sind es 48 Meshes in zwei getrennten Strukturklassen – nicht 48 Bandscheiben. Ihre vollständige Zuordnung zu jeder Wirbelzwischenebene, die Ring-/Kern-Geometrie, Endplattenkontakte und fachliche Wirbelsäulenabnahme bleiben eigene Prüfschritte.

## 7. Weibliche Referenz – Atemwegs-/Kehlkopfknorpel

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke | Prüfstatus |
|---|---|---|---|---:|---:|---:|
| `HRAF0766` | Arytenoid cartilage (right) | `HRA:arytenoid_cartilage_R` | respiratory | 9 | 673 | 1,342 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0767` | Arytenoid cartilage (left) | `HRA:arytenoid_cartilage_L` | respiratory | 9 | 727 | 1,450 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0768` | Epiglotic cartilage | `HRA:epiglotic_cartilage` | respiratory | 9 | 429 | 854 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0769` | Cricoid cartilage | `HRA:cricoid_cartilage` | respiratory | 9 | 1,104 | 2,202 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0770` | Thyroid cartilage | `HRA:thyroid_cartilage` | respiratory | 9 | 923 | 1,842 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0771` | Corniculate cartilage (left) | `HRA:corniculate_cartilage_L` | respiratory | 9 | 241 | 478 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0772` | Corniculate cartilage (right) | `HRA:corniculate_cartilage_R` | respiratory | 9 | 325 | 646 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0774` | Tracheal cartilage | `HRA:tracheal_cartilage` | respiratory | 9 | 2,352 | 4,656 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0777` | Cartilage of main bronchus (right) | `HRA:cartilage_of_main_bronchus_R` | respiratory | 9 | 2,090 | 3,988 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0779` | Cartilage of main bronchus (left) | `HRA:cartilage_of_main_bronchus_L` | respiratory | 9 | 2,012 | 3,911 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0780` | Cartilage of lobar bronchus (left) | `HRA:cartilage_of_lobar_bronchus_L` | respiratory | 9 | 2,564 | 4,698 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0781` | Cartilage of tertiary bronchus (left) | `HRA:cartilage_of_tertiary_bronchus_L` | respiratory | 9 | 9,988 | 19,437 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0794` | Cartilage of lobar bronchus (right) | `HRA:cartilage_of_lobar_bronchus_R` | respiratory | 9 | 3,529 | 6,426 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |
| `HRAF0795` | Cartilage of tertiary bronchus (right) | `HRA:cartilage_of_tertiary_bronchus_R` | respiratory | 9 | 11,968 | 23,271 | Mesh dekodiert und Bounds geprüft; gezielte Chromium-Auswahl/Isolation noch offen |

Zusätzlich enthält die weibliche Referenz die beiden Knie-Gelenkknorpel-Flächen `HRAF0914` und `HRAF0946` aus Abschnitt 5. Im `borrowed`-System vorhandene Knorpel-Parts sind männlich abgeleitete Quellteile und bleiben als solche markiert; sie sind keine unabhängigen weiblichen Knorpelquellen.

## 8. Quellinventar vs. Browsernachweis

Vorhandene technische Vollquellenprüfung:
- Der Quell-Audit dekodiert alle 3.454 gepinnten Meshes über den HalDo-Adapter und prüft Positionen, Normalen, Indizes sowie deklarierte Bounds.
- Quellsystemgruppen können in Chromium einzeln geladen und als Layer im selben Edition-Koordinatenrahmen dargestellt werden.
- Die vorherige Browserregression hat Profilgruppen und Einzelstruktur-Suche für Haut geprüft.

Die gezielte Browserregression für die in diesem Dokument aufgeführten Knie-/Knorpel-IDs wird getrennt vom Manifestinventar ausgewiesen. Erst wenn der neue Chromium-Lauf erfolgreich ist, dürfen die betreffenden IDs den Status „Chromium-Auswahl/Isolation geprüft“ erhalten. Ein erfolgreiches Laden allein ist keine anatomische Validierung.

## 9. Nächste konkrete Abnahmen

1. Männliche Knorpel-IDs im Skeletal-/Respiratory-Layer jeweils per ID suchen, auswählen, isolieren und alle 15 Layer wiederherstellen.
2. Weibliche 28 Knie-IDs im Connective-Layer jeweils per ID suchen, auswählen, isolieren und alle 17 Basisgruppen wiederherstellen.
3. Ausgewählte Knie- und Wirbelsäulenstrukturen paarweise im gleichen weiblichen Quellrahmen prüfen; Abstände, Bounds und tatsächliche Überschneidungen dokumentieren, ohne aus Bounds allein Kontakt zu behaupten.
4. `FJ2440` vs. `FJ2769` dekodiert auf Positions-, Normalen- und Indexidentität prüfen. Keine automatische Entfernung.
5. Weitere Gelenke und Gelenkknorpel nur mit belegten Quell-IDs ergänzen; fehlende Strukturen nicht aus Knochenoberflächen oder aus der anderen Geschlechtsreferenz ableiten.

## 10. Freigabegrenze

Dieses Dokument führt Quell-IDs und Mesh-Metadaten auf. Es erteilt keine Freigabe für vollständige Gelenk-, Knorpel- oder Bandanatomie. Männliche und weibliche Referenzen bleiben unterschiedliche Quell-/Koordinatenrahmen. Fehlende Teile werden nicht skaliert, gespiegelt oder aus einer anderen Edition als scheinbar eigene Anatomie ausgegeben.

**Ein HalDo. Ein Körper. Echte Geometrie. Saubere Koordinaten. Nachweis vor Freigabe.**
