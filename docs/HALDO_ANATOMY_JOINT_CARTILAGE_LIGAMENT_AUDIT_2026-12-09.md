# HalDo 3D Anatomie Pro Max – Gelenk-, Knorpel- und Band-Quell-Audit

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

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke |
|---|---|---|---|---:|---:|---:|
| `FJ2440` | Cricoid cartilage | `FMA9615` | skeletal | 8 | 838 | 1,514 |
| `FJ2554` | Right major alar cartilage | `FMA59505` | skeletal | 9 | 210 | 350 |
| `FJ2555` | Left major alar cartilage | `FMA59506` | skeletal | 9 | 236 | 388 |
| `FJ2556` | Left lateral nasal cartilage | `FMA59513` | respiratory | 9 | 296 | 380 |
| `FJ2557` | Septal nasal cartilage | `FMA59503` | respiratory | 9 | 263 | 342 |
| `FJ2558` | Right lateral nasal cartilage | `FMA59512` | respiratory | 9 | 312 | 408 |
| `FJ2769` | Cricoid cartilage | `FMA9615` | skeletal | 10 | 838 | 1,514 |
| `FJ2773` | Left cuneiform cartilage | `FMA55118` | skeletal | 10 | 91 | 174 |
| `FJ2775` | Left arytenoid cartilage | `FMA55114` | skeletal | 10 | 280 | 528 |
| `FJ2776` | Left corniculate cartilage | `FMA55116` | skeletal | 10 | 109 | 134 |
| `FJ2792` | Right arytenoid cartilage | `FMA55113` | skeletal | 10 | 279 | 534 |
| `FJ2793` | Right corniculate cartilage | `FMA55115` | skeletal | 10 | 108 | 172 |
| `FJ2795` | Right cuneiform cartilage | `FMA55117` | skeletal | 10 | 88 | 170 |
| `FJ2808` | Thyroid cartilage | `FMA55099` | skeletal | 10 | 1,081 | 2,058 |
| `FJ3239` | Left first costal cartilage | `FMA8005` | skeletal | 12 | 391 | 594 |
| `FJ3242` | Left second costal cartilage | `FMA8031` | skeletal | 12 | 309 | 546 |
| `FJ3245` | Left third costal cartilage | `FMA8058` | skeletal | 12 | 306 | 560 |
| `FJ3248` | Left fourth costal cartilage | `FMA8167` | skeletal | 12 | 318 | 564 |
| `FJ3251` | Left fifth costal cartilage | `FMA8112` | skeletal | 12 | 365 | 642 |
| `FJ3254` | Left sixth costal cartilage | `FMA8221` | skeletal | 12 | 350 | 616 |
| `FJ3255` | Left seventh costal cartilage | `FMA8275` | skeletal | 12 | 523 | 768 |
| `FJ3333` | Right first costal cartilage | `FMA7875` | skeletal | 13 | 401 | 616 |
| `FJ3335` | Right second costal cartilage | `FMA7886` | skeletal | 13 | 346 | 596 |
| `FJ3337` | Right third costal cartilage | `FMA7913` | skeletal | 13 | 355 | 590 |
| `FJ3339` | Right fourth costal cartilage | `FMA7976` | skeletal | 13 | 332 | 580 |
| `FJ3341` | Right fifth costal cartilage | `FMA8070` | skeletal | 13 | 358 | 596 |
| `FJ3343` | Right sixth costal cartilage | `FMA8194` | skeletal | 13 | 444 | 642 |
| `FJ3345` | Right seventh costal cartilage | `FMA8248` | skeletal | 13 | 514 | 618 |

**Befund:** 28 Manifest-Datensätze mit dem Namen „cartilage“. `FJ2440` und `FJ2769` sind zwei Datensätze mit identischer Bezeichnung „Cricoid cartilage“, gleicher Konzept-ID `FMA9615`, gleichen Vertex-/Dreieckszahlen und gleichen Manifest-Bounds. Das ist ein starker **Duplikatkandidat**, aber ohne Vergleich der dekodierten Geometrie/Indizes noch kein bewiesener Byte- oder Geometriezwilling. Beide Quell-IDs bleiben bis dahin erhalten.

Die Verteilung umfasst Kehlkopf-/Nasenknorpel und 14 Rippenknorpel-Teile. Daraus folgt keine vollständige Abdeckung aller Gelenkknorpel. Die drei Nasenknorpel (`FJ2556–FJ2558`) liegen im Respirationssystem, die übrigen 25 Namensmatches im Skelettsystem.

## 3. Männliche Referenz – Bandscheiben (23 Quell-Meshes)

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke |
|---|---|---|---|---:|---:|---:|
| `FJ3202` | Intervertebral disk of axis | `FMA25058` | skeletal | 12 | 996 | 1,872 |
| `FJ3203` | Intervertebral disk of fourth thoracic vertebra | `FMA13501` | skeletal | 12 | 999 | 1,310 |
| `FJ3204` | Intervertebral disk of fifth thoracic vertebra | `FMA13502` | skeletal | 12 | 1,280 | 1,530 |
| `FJ3205` | Intervertebral disk of sixth thoracic vertebra | `FMA13503` | skeletal | 12 | 1,831 | 2,104 |
| `FJ3206` | Intervertebral disk of seventh thoracic vertebra | `FMA13504` | skeletal | 12 | 1,813 | 2,146 |
| `FJ3207` | Intervertebral disk of eighth thoracic vertebra | `FMA13505` | skeletal | 12 | 2,675 | 2,548 |
| `FJ3208` | Intervertebral disk of ninth thoracic vertebra | `FMA13506` | skeletal | 12 | 2,552 | 2,420 |
| `FJ3209` | Intervertebral disk of tenth thoracic vertebra | `FMA13507` | skeletal | 12 | 2,554 | 2,456 |
| `FJ3210` | Intervertebral disk of eleventh thoracic vertebra | `FMA13508` | skeletal | 12 | 2,892 | 2,648 |
| `FJ3211` | Intervertebral disk | `FMA10446` | skeletal | 12 | 3,614 | 2,852 |
| `FJ3212` | Intervertebral disk of first lumbar vertebra | `FMA16033` | skeletal | 12 | 3,399 | 2,882 |
| `FJ3213` | Intervertebral disk of third cervical vertebra | `FMA13896` | skeletal | 12 | 582 | 728 |
| `FJ3214` | Intervertebral disk of second lumbar vertebra | `FMA16034` | skeletal | 12 | 2,955 | 2,604 |
| `FJ3215` | Intervertebral disk of third lumbar vertebra | `FMA16035` | skeletal | 12 | 3,750 | 2,922 |
| `FJ3216` | Intervertebral disk of fourth lumbar vertebra | `FMA16036` | skeletal | 12 | 3,137 | 2,710 |
| `FJ3217` | Intervertebral disk of fifth lumbar vertebra | `FMA16037` | skeletal | 12 | 1,765 | 2,048 |
| `FJ3218` | Intervertebral disk of fourth cervical vertebra | `FMA13897` | skeletal | 12 | 626 | 840 |
| `FJ3219` | Intervertebral disk of fifth cervical vertebra | `FMA13898` | skeletal | 12 | 629 | 864 |
| `FJ3220` | Intervertebral disk of sixth cervical vertebra | `FMA13899` | skeletal | 12 | 850 | 834 |
| `FJ3221` | Intervertebral disk of seventh cervical vertebra | `FMA13900` | skeletal | 12 | 828 | 956 |
| `FJ3222` | Intervertebral disk of first thoracic vertebra | `FMA10458` | skeletal | 12 | 950 | 1,062 |
| `FJ3223` | Intervertebral disk of second thoracic vertebra | `FMA13495` | skeletal | 12 | 1,128 | 1,230 |
| `FJ3224` | Intervertebral disk of third thoracic vertebra | `FMA13500` | skeletal | 12 | 1,410 | 1,388 |

**Grenze:** Die 23 benannten Bandscheiben-Meshes belegen die in dieser Referenz enthaltenen Bandscheiben-Teile. Sie belegen nicht sämtliche Bandscheiben-/Bänderstrukturen, komplette Zwischenwirbelgelenke oder eine vollständige Wirbelsäulen-Klinikprüfung.

## 4. Männliche Referenz – explizit benannte Bänder und Retinacula

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke |
|---|---|---|---|---:|---:|---:|
| `FJ1284` | Check ligament of left lateral rectus | `FMA49145` | connective | 0 | 876 | 1,716 |
| `FJ1292` | Check ligament of left medial rectus | `FMA49148` | connective | 0 | 1,034 | 2,024 |
| `FJ1320` | Suspensory ligament of left lens | `FMA58840` | sensory | 0 | 4,068 | 3,854 |
| `FJ1334` | Check ligament of right lateral rectus | `FMA49144` | connective | 0 | 901 | 1,726 |
| `FJ1335` | Check ligament of right medial rectus | `FMA49147` | connective | 0 | 1,121 | 2,114 |
| `FJ1371` | Suspensory ligament of right lens | `FMA58839` | sensory | 0 | 3,524 | 2,484 |
| `FJ1424` | Right long plantar ligament | `FMA44249` | connective | 1 | 1,417 | 1,260 |
| `FJ1424M` | Left long plantar ligament | `FMA44250` | connective | 1 | 1,419 | 1,266 |
| `FJ1471` | Flexor retinaculum of right wrist | `FMA40120` | sensory | 3 | 1,303 | 1,414 |
| `FJ1471M` | Flexor retinaculum of left wrist | `FMA40121` | sensory | 3 | 1,299 | 1,412 |
| `FJ2763` | Left stylohyoid ligament | `FMA72311` | connective | 10 | 982 | 1,266 |
| `FJ2764` | Right stylohyoid ligament | `FMA72309` | connective | 10 | 949 | 1,266 |
| `FJ2771` | Hyo-epiglottic ligament | `FMA55227` | connective | 10 | 1,004 | 1,028 |
| `FJ2779` | Left lateral thyrohyoid ligament | `FMA55141` | connective | 10 | 411 | 694 |
| `FJ2787` | Left vocal ligament | `FMA55246` | connective | 10 | 1,832 | 1,116 |
| `FJ2789` | Median cricothyroid ligament | `FMA55237` | connective | 10 | 1,265 | 1,236 |
| `FJ2790` | Median thyrohyoid ligament | `FMA55138` | connective | 10 | 1,155 | 1,598 |
| `FJ2797` | Right lateral thyrohyoid ligament | `FMA55140` | connective | 10 | 418 | 716 |
| `FJ2805` | Right vocal ligament | `FMA55245` | connective | 10 | 717 | 600 |
| `FJ2807` | Thyro-epiglottic ligament | `FMA55230` | connective | 10 | 989 | 878 |

**Einordnung:** Diese 20 Namen umfassen okuläre Aufhänge-/Check-Ligamente, Plantarbänder, Handgelenk-Retinacula sowie Hals-/Kehlkopf-Bänder. Sie sind nicht pauschal als vollständiger Bandapparat aller Gelenke zu verstehen.

### Weitere Sehnen

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke |
|---|---|---|---|---:|---:|---:|
| `FJ1343` | Tendon of right levator palpebrae superioris | `FMA54159` | connective | 0 | 1,173 | 1,674 |
| `FJ1405` | Right calcaneal tendon | `FMA258847` | connective | 1 | 1,937 | 1,442 |
| `FJ1405M` | Left calcaneal tendon | `FMA264844` | connective | 1 | 1,915 | 1,430 |
| `FJ1581` | Right intermediate tendon | `FMA258850` | connective | 5 | 390 | 448 |

Zusätzlich finden sich im Connective-System u. a. interossäre Membranen, Raphe, tendinöse Bögen und Conus-elasticus-Strukturen. Diese bleiben jeweils einzelne Teile und ergeben keine durchgehende allgemeine Faszienhülle.

## 5. Weibliche Referenz – beidseitige Knie-Teilgeometrie (28 Quell-Meshes)

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke |
|---|---|---|---|---:|---:|---:|
| `HRAF0904` | Right tibial collateral ligament | `HRA:right_tibial_collateral_ligament` | connective | 11 | 186 | 368 |
| `HRAF0905` | Anterior cruciate ligament of knee (right) | `HRA:anterior_cruciate_ligament_of_knee_R` | connective | 11 | 232 | 460 |
| `HRAF0906` | Posterior cruciate ligament of knee (right) | `HRA:posterior_cruciate_ligament_of_knee_R` | connective | 11 | 243 | 482 |
| `HRAF0907` | Anterolateral ligament of knee (right) | `HRA:anterolateral_ligament_of_knee_R` | connective | 11 | 186 | 368 |
| `HRAF0908` | Fibular collateral ligament (right) | `HRA:fibular_collateral_ligament_R` | connective | 11 | 186 | 368 |
| `HRAF0909` | Patellar ligament (right) | `HRA:patellar_ligament_R` | connective | 11 | 124 | 244 |
| `HRAF0910` | Meniscus (right) | `HRA:meniscus_R` | connective | 11 | 471 | 934 |
| `HRAF0913` | Medial perichondular surface (right) | `HRA:medial_perichondular_surface_R` | connective | 11 | 43 | 64 |
| `HRAF0914` | Articular cartilage of knee (right) | `HRA:articular_cartilage_of_knee_R` | connective | 11 | 253 | 288 |
| `HRAF0922` | Posterior cruciate enthesis (right) | `HRA:posterior_cruciate_enthesis_R` | connective | 11 | 55 | 80 |
| `HRAF0923` | Anterior cruciate enthesis (right) | `HRA:anterior_cruciate_enthesis_R` | connective | 11 | 51 | 74 |
| `HRAF0924` | Lateral perichondular surface (right) | `HRA:lateral_perichondular_surface_R` | connective | 11 | 49 | 75 |
| `HRAF0925` | Lateral epicondylar enthesis (right) | `HRA:lateral_epicondylar_enthesis_R` | connective | 11 | 29 | 34 |
| `HRAF0926` | Medial epicondylar enthesis (right) | `HRA:medial_epicondylar_enthesis_R` | connective | 11 | 35 | 45 |
| `HRAF0930` | Anterolateral ligament of knee (left) | `HRA:anterolateral_ligament_of_knee_L` | connective | 11 | 186 | 368 |
| `HRAF0931` | Fibular collateral ligament (left) | `HRA:fibular_collateral_ligament_L` | connective | 11 | 186 | 368 |
| `HRAF0932` | Patellar ligament (left) | `HRA:patellar_ligament_L` | connective | 11 | 129 | 254 |
| `HRAF0933` | Left tibial collateral ligament | `HRA:left_tibial_collateral_ligament` | connective | 11 | 186 | 368 |
| `HRAF0934` | Anterior cruciate ligament of knee (left) | `HRA:anterior_cruciate_ligament_of_knee_L` | connective | 11 | 231 | 458 |
| `HRAF0935` | Posterior cruciate ligament of knee (left) | `HRA:posterior_cruciate_ligament_of_knee_L` | connective | 11 | 242 | 480 |
| `HRAF0936` | Meniscus (left) | `HRA:meniscus_L` | connective | 11 | 474 | 940 |
| `HRAF0939` | Anterior cruciate enthesis (left) | `HRA:anterior_cruciate_enthesis_L` | connective | 11 | 51 | 74 |
| `HRAF0940` | Posterior cruciate enthesis (left) | `HRA:posterior_cruciate_enthesis_L` | connective | 11 | 55 | 80 |
| `HRAF0941` | Lateral perichondular surface (left) | `HRA:lateral_perichondular_surface_L` | connective | 11 | 49 | 75 |
| `HRAF0942` | Lateral epicondylar enthesis (left) | `HRA:lateral_epicondylar_enthesis_L` | connective | 11 | 29 | 34 |
| `HRAF0943` | Medial epicondylar enthesis (left) | `HRA:medial_epicondylar_enthesis_L` | connective | 11 | 35 | 45 |
| `HRAF0945` | Medial perichondular surface (left) | `HRA:medial_perichondular_surface_L` | connective | 11 | 43 | 64 |
| `HRAF0946` | Articular cartilage of knee (left) | `HRA:articular_cartilage_of_knee_L` | connective | 11 | 253 | 288 |

**Gruppierung der 28 Knie-Datensätze:**
- 12 benannte Knie-/Kollateral-/Kreuz-/Patellarbänder (je 6 je Seite)
- 2 Menisken (rechts und links)
- 2 benannte Gelenkknorpel-Flächen (rechts und links)
- 4 perichondrale Oberflächen (medial/lateral, rechts/links)
- 8 Enthesen (Kreuzband- und Epicondylus-Ansätze, rechts/links)

Die Quell-IDs liegen im weiblichen `connective`-System und Chunk 11. Die Liste zeigt reale Teilstrukturen, aber keine Abnahme der kompletten Femur-/Tibia-/Patella-Gelenkflächen, aller Knorpelpartner, der Bänderansätze im Knochen, der Bewegungsachsen oder des gesamten Kniegelenks. Die Benennung „Enthesis“ allein ersetzt keine Ansatzflächenprüfung.

## 6. Weibliche Referenz – Wirbelsäule: Bandscheiben und Nucleus pulposus

- **48 Bandscheiben-Meshes:** HRAF0856, HRAF0857, HRAF0858, HRAF0859, HRAF0860, HRAF0861, HRAF0862, HRAF0863, HRAF0864, HRAF0865, HRAF0866, HRAF0867, HRAF0868, HRAF0869, HRAF0870, HRAF0871, HRAF0872, HRAF0873, HRAF0874, HRAF0875, HRAF0876, HRAF0877, HRAF0878, HRAF0879, HRAF0880, HRAF0881, HRAF0882, HRAF0883, HRAF0884, HRAF0885, HRAF0886, HRAF0887, HRAF0888, HRAF0889, HRAF0890, HRAF0891, HRAF0892, HRAF0893, HRAF0894, HRAF0895, HRAF0896, HRAF0897, HRAF0898, HRAF0899, HRAF0900, HRAF0901, HRAF0902, HRAF0903
- **24 Nucleus-pulposus-Meshes:** HRAF0862, HRAF0863, HRAF0864, HRAF0865, HRAF0866, HRAF0867, HRAF0868, HRAF0869, HRAF0870, HRAF0871, HRAF0872, HRAF0873, HRAF0874, HRAF0875, HRAF0876, HRAF0877, HRAF0878, HRAF0879, HRAF0892, HRAF0893, HRAF0894, HRAF0895, HRAF0896, HRAF0897

Alle hier aufgeführten Parts stammen aus dem weiblichen `connective`-System, Chunk 11. Die Manifestnamen enthalten HWS-, BWS- und LWS-Abschnitte. Sie sind als Quell-Meshes vorhanden, aber ihre vollständige Zuordnung zu jeder Wirbelzwischenebene, die Ring-/Kern-Geometrie, Endplattenkontakte und fachliche Wirbelsäulenabnahme bleiben eigene Prüfschritte.

## 7. Weibliche Referenz – Atemwegs-/Kehlkopfknorpel

| Quell-ID | Name | Konzept-ID | System | Chunk | Vertices | Dreiecke |
|---|---|---|---|---:|---:|---:|
| `HRAF0766` | Arytenoid cartilage (right) | `HRA:arytenoid_cartilage_R` | respiratory | 9 | 673 | 1,342 |
| `HRAF0767` | Arytenoid cartilage (left) | `HRA:arytenoid_cartilage_L` | respiratory | 9 | 727 | 1,450 |
| `HRAF0768` | Epiglotic cartilage | `HRA:epiglotic_cartilage` | respiratory | 9 | 429 | 854 |
| `HRAF0769` | Cricoid cartilage | `HRA:cricoid_cartilage` | respiratory | 9 | 1,104 | 2,202 |
| `HRAF0770` | Thyroid cartilage | `HRA:thyroid_cartilage` | respiratory | 9 | 923 | 1,842 |
| `HRAF0771` | Corniculate cartilage (left) | `HRA:corniculate_cartilage_L` | respiratory | 9 | 241 | 478 |
| `HRAF0772` | Corniculate cartilage (right) | `HRA:corniculate_cartilage_R` | respiratory | 9 | 325 | 646 |
| `HRAF0774` | Tracheal cartilage | `HRA:tracheal_cartilage` | respiratory | 9 | 2,352 | 4,656 |
| `HRAF0777` | Cartilage of main bronchus (right) | `HRA:cartilage_of_main_bronchus_R` | respiratory | 9 | 2,090 | 3,988 |
| `HRAF0779` | Cartilage of main bronchus (left) | `HRA:cartilage_of_main_bronchus_L` | respiratory | 9 | 2,012 | 3,911 |
| `HRAF0780` | Cartilage of lobar bronchus (left) | `HRA:cartilage_of_lobar_bronchus_L` | respiratory | 9 | 2,564 | 4,698 |
| `HRAF0781` | Cartilage of tertiary bronchus (left) | `HRA:cartilage_of_tertiary_bronchus_L` | respiratory | 9 | 9,988 | 19,437 |
| `HRAF0794` | Cartilage of lobar bronchus (right) | `HRA:cartilage_of_lobar_bronchus_R` | respiratory | 9 | 3,529 | 6,426 |
| `HRAF0795` | Cartilage of tertiary bronchus (right) | `HRA:cartilage_of_tertiary_bronchus_R` | respiratory | 9 | 11,968 | 23,271 |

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
