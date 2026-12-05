# HalDo · Becken-Landmarken-Protokoll
**Dokument-ID:** `haldo-pelvis-point-protocol-2026-12-05-v1`  
**Profil:** `adult_male`  
**Quellregion:** `adult_male_pelvis`  
**Aktiver Arbeitsschritt:** ausschließlich linke ASIS  
**Status:** vorläufige manuelle Oberflächenannotation; ungeprüft; keine anatomische Freigabe; keine Registrierung

## 1. Zweck und Grenze

Dieses Protokoll enthält keine Koordinaten. Es legt fest, was am Original-GLB gesucht wird und welche Quelldatei tatsächlich vorliegt. Es behauptet nicht, dass die linke ASIS bereits im Mesh gefunden oder bestätigt wurde.

Der erste aktive Punkt ist die **linke Anterior Superior Iliac Spine (ASIS)**. Der ausgewählte Kandidat bleibt ein manueller Raycast-Treffer und muss anschließend anatomisch geprüft werden. Der Klickpunkt ist nicht automatisch korrekt, nur weil der Strahl ein Mesh trifft.

## 2. Menschliche Punktdefinition: linke ASIS

Als primäre Referenz dient Reynolds, Snow und Young, *Spatial Geometry of the Human Pelvis* (Federal Aviation Administration, Office of Aviation Medicine, Report AM-82-09, 1982), Appendix A, **Left Iliospinale, Summum 201–203**.

Die Studie beschreibt zunächst die osteometrische Positionierung: Das linke Hüftbein liegt auf seiner medialen Fläche; Darmbeinschaufel und Schambeinfuge liegen auf der horizontalen Messfläche. Der obere Rand des Darmbeinkamms berührt eine vertikale Platte; der vordere Rand des Darmbeinkamms und das Schambein berühren die zweite vertikale Platte. Die Landmarke „Iliospinale, Summum“ – die ASIS – ist der Punkt am vorderen Rand des Darmbeinkamms, der die vertikale Platte berührt. Wenn eine größere Kontaktfläche entsteht, wird deren Mittelpunkt verwendet.

**Digitale Arbeitsinterpretation für HalDo:** Gesucht wird die sichtbare knöcherne Oberflächenstelle am vorderen Rand des Darmbeinkamms, die dieser definierten Kontaktstelle entspricht. Die Studie verlangt eine standardisierte osteometrische Knochenpositionierung; der HalDo-Raycaster simuliert diese Messplatten nicht und berechnet die Kontaktstelle nicht automatisch. Daher bleibt der manuelle Klick ausdrücklich eine **vorläufige visuelle Annotation**, bis eine fachkundige Prüfung bestätigt, dass tatsächlich der definierte Punkt getroffen wurde.

NCBI Bookshelf/StatPearls beschreibt die ASIS ergänzend als den am weitesten anterior gelegenen Abschnitt des Darmbeinkamms und als Ansatzregion von Sartorius und Leistenband. Das stützt die anatomische Region, ersetzt aber nicht die oben genannte operationalisierte Punktdefinition.

## 3. Kritischer Quellenbefund: linkes GLB ist spiegelbildlich abgeleitet

Die tatsächlich gepinnte Datei `models/adult_male/left_coxal.glb` (Git-Blob-SHA `6174d3c4ecab542eb42f4e592d0b3f787cc853c5`) enthält im GLB-eigenen JSON:
- Root-Extra `mirrored_from_right: true`
- Root-Extra `bone_id: left_coxal`
- Kindknotenname `Hip bone.r`
- originale Knoten-Skalierung `[-1, 1, 1]`

Das bedeutet: Die linke Hüftbein-Geometrie ist in dieser Quelldatei spiegelbildlich aus dem rechten Hüftbein abgeleitet. Der HalDo-Viewer verändert diese Quelltransformation nicht; er übernimmt sie aus der GLB-Hierarchie. Die Datei ist eine echte, gehashte Quell-Datei, aber **kein unabhängig beobachtetes linkes Präparat**.

Folgen:
1. Eine linke ASIS-Koordinate aus dieser Datei muss als `mirrored-from-right` gekennzeichnet bleiben.
2. Sie darf nicht als unabhängige linksseitige Anatomie oder als Beleg natürlicher bilateraler Asymmetrie ausgegeben werden.
3. Das negative X-Vorzeichen bzw. die Spiegel-Skalierung darf nicht entfernt, kompensiert oder durch eine zusätzliche App-Transformation überschrieben werden.
4. Eine anatomische Prüfung muss ausdrücklich beurteilen, ob die spiegelbildliche Kontur eine hinreichende Arbeitsgrundlage für eine linke Landmarken-Übung ist. Falls nicht, wird der Punkt zurückgestellt, bis eine unabhängige linke Quelle verfügbar ist.

## 4. Arbeitsreihenfolge und Sperren

| Reihenfolge | Punkt | Aktueller Status |
|---|---|---|
| 1 | Linke ASIS / Left Iliospinale, Summum | einziger aktiver manueller Erfassungskandidat; spiegelbildlich abgeleitete Quelle; ungeprüft |
| 2 | Rechte ASIS / Right Iliospinale, Summum | gesperrt bis zur Dokumentation und Prüfung des linken ASIS-Schritts |
| 3 | Linke PSIS / posteriore Iliocristale | gesperrt |
| 4 | Rechte PSIS / posteriore Iliocristale | gesperrt |
| später | Symphysen- und aurikuläre Flächen | Regionen; gesperrt, bis je ein reproduzierbares Punkt-/Flächenverfahren definiert wurde |

Die FAA-Studie definiert die posteriore Iliocristale (PSIS) als Punkt am hinteren Rand des Darmbeinkamms, der bei standardisierter Osteometrie die vertikale Platte berührt; bei breiter Kontaktzone wird deren Mittelpunkt verwendet. Diese Referenz wird für die spätere PSIS-Arbeit aufbewahrt. Sie ist kein Grund, die PSIS bereits im aktuellen Schritt zu erfassen.

## 5. Technische Erfassungsregeln

1. Nur `left_asis` ist derzeit capture-enabled. Kein anderer Punkt darf über die UI oder den JSON-Validator in diesem Arbeitsschritt angenommen werden.
2. Erfassung nur im Vier-Mesh-Becken-Quellraummodus. Der Raycast muss das Mesh `left_coxal` treffen. Jeder andere Treffer wird verworfen.
3. Der Punkt stammt ausschließlich aus einem tatsächlichen Raycast-Schnitt mit einem sichtbaren Dreieck der geladenen GLB-Geometrie. Keine Schätzung, kein Bounding-Box-Extrem, kein automatisch bestimmter Schwerpunkt, kein Snap und keine vorbefüllten Koordinaten.
4. Für den Nachweis werden zusätzlich zu Quell-/Mesh-Koordinate und `meshMatrixWorld` die drei tatsächlichen Dreiecks-Vertexpositionen, ihre baryzentrischen Gewichte, der Dreiecks-/Vertexindex, der Ray-Ursprung und die Ray-Richtung, die Kamerapose und der Viewport-Klick gespeichert. Damit kann ein Validator prüfen, ob der Punkt wirklich auf dem protokollierten Dreieck liegt und ob Mesh- und Quellkoordinaten zueinander passen.
5. Die Quelle wird im Export als `mirrored-from-right` mit `independentLeftSpecimen: false` dokumentiert. Die Quellhierarchie und deren Skalierung bleiben unverändert.
6. Status bleibt `unreviewed`; `anatomicalConfirmation=false`; `registrationStatus=not-registered`; `transformComputed=false`.
7. Aus mehreren Ansichten ist zu prüfen, ob der Treffer dem vorderen Rand des Darmbeinkamms und der definierten ASIS-Region entspricht. Unklare Konturen, Artefakte, Nähte oder die nicht hinreichend plausible Spiegelableitung führen zur Zurückstellung statt zu einem geratenen Punkt.
8. Eine unabhängige anatomische Prüfung dokumentiert Punktdefinition, Seite, Knochenzuordnung, Spiegel-Herkunft, sichtbare Meshstelle und fachliche Begründung. Ein bestandener JSON-/Matrix-/Dreieck-Validator ist nur ein technischer Konsistenznachweis, kein anatomisches Gutachten.
9. Erst nach fachlicher Prüfung der linken ASIS darf der nächste Schritt – rechte ASIS – freigeschaltet werden. Vor dieser Prüfung gibt es weder eine bilaterale ASIS-Paarung noch eine Registrierungsberechnung.

## 6. Quellen

- Reynolds HM, Snow CC, Young JW. 1982. *Spatial Geometry of the Human Pelvis*. Federal Aviation Administration, Office of Aviation Medicine, Technical Report AM-82-09. Appendix A, printed p. 13–14: Right/Left Iliospinale, Summum (ASIS) and Iliocristale, Posterior (PSIS). <https://www.faa.gov/sites/faa.gov/files/data_research/research/med_humanfacs/oamtechreports/AM82-09.pdf>
- Wobser AM, Adkins Z, Wobser RW. *Anatomy, Abdomen and Pelvis: Bones (Ilium, Ischium, and Pubis)*. StatPearls/NCBI Bookshelf, updated 24 July 2023: ASIS is the most anterior part of the iliac crest. <https://www.ncbi.nlm.nih.gov/books/NBK519524/>

**Freigabegrenze:** Dieses Dokument legt eine menschliche Referenzdefinition und einen Erfassungsweg fest. Es bestätigt weder einen Punkt auf dem konkreten HalDo-Mesh noch eine unabhängige linke Anatomie, Registrierbarkeit oder eine fertige 3D-Anatomie.
