# HalDo Anatomy — regionale Quellraumgrenzen und Oberflächenbelege (2026-12-08)

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


**Repository:** `haldoaios-Official/HalDo`  
**PR:** [#99](https://github.com/haldoaios-Official/HalDo/pull/99)  
**Branch:** `integration/human-atlas-on-current-main-20261207`  
**Gemeinsamer Basisstand von main:** `68b52bf6d28190fb8d7da317d83b81019a4c9315`  
**Grenz-Audit-Commit:** `3c4561327e3cab46d01453d52b8117b3a4ad118e`  
**Grenz-Audit-CI:** [A–Z #47993733315](https://github.com/haldoaios-Official/HalDo/actions/runs/47993733315)  
**Dreiecks-Provenienz-CI:** [A–Z #47993490482](https://github.com/haldoaios-Official/HalDo/actions/runs/47993490482)

## 1. Messmethode und Grenze

Die folgenden Grenzen stammen aus den tatsächlich dekodierten Vertexdaten der 20 im regionalen Landmarkenplan referenzierten GLB-Assets. Auf jeden Vertex wurden die gespeicherten GLB-Node-Transformationen in der ursprünglichen Hierarchie angewandt; es wurde keine Knochen-Datei geändert und keine per-Knochen-Zentrierung, Skalierung oder Spiegelkorrektur durchgeführt.

Die Werte sind axis-aligned Mesh-Hüllen (min/max/extent) im gemeinsamen Körper-Quellrahmen in Metern. Die Maßeinheit m folgt für diese 179 exakt katalogisierten GLB-2.0-Dateien dem glTF-2.0-Formatvertrag §3.4. Das ist **kein** unabhängiger anatomischer Kalibrierungsnachweis.

Der CI-Test prüft für jedes der 20 Assets zusätzlich:
- exakte GLB-Git-Blob-SHA und Katalogpfad,
- endliche Grenzen und positive Ausdehnung auf allen drei Achsen,
- gemeinsamen Körper-Quellrahmen,
- Einschluss innerhalb der gemessenen Hülle aller 178 Körperrahmen-Assets.

Die Werte werden aus dem CI-Log von Schritt 19 ausgegeben. Der Schritt war in A–Z-Lauf #47993733315 erfolgreich. Die Schritte 22 und 23 (Anatomie-Chromium sowie zusammengesetzter Skelett-Browser) wurden im selben Lauf ebenfalls erfolgreich abgeschlossen.

## 2. Gemessene Grenzen der 20 regionalen Quellmodelle

Notation aller Tripel: **(X, Y, Z) in m**. `min` und `max` sind die transformierten Vertex-Grenzen; `extent = max - min`.

| GLB-Asset | Git-Blob-SHA | min (m) | max (m) | extent (m) | Vertex-Instanzen |
|---|---|---|---|---|---:|
| `models/adult_male/left_coxal.glb` | `6174d3c4ecab542eb42f4e592d0b3f787cc853c5` | (0.003110796213, 0.798007667065, -0.085721626878) | (0.134744361043, 1.011295437813, 0.055676072836) | (0.131633564830, 0.213287770748, 0.141397699714) | 1,109 |
| `models/adult_male/right_coxal.glb` | `09f98d17cda56e589b6bc0af65699cb15f7d1b4e` | (-0.134744361043, 0.798007667065, -0.085721626878) | (-0.003110796213, 1.011295437813, 0.055676072836) | (0.131633564830, 0.213287770748, 0.141397699714) | 1,109 |
| `models/adult_male/sacrum.glb` | `9ecb33dffcfb2f22234db1350ac7a9ca5f4f932f` | (-0.061892781407, 0.865880727768, -0.095317915082) | (0.061808314174, 0.980936408043, -0.004227764904) | (0.123701095581, 0.115055680275, 0.091090150177) | 2,899 |
| `models/adult_male/left_femur.glb` | `6fd4fa65158c1cce9f7733c21300efd4a990d6d1` | (0.032709158957, 0.433040589094, -0.058500193059) | (0.148048028350, 0.883910715580, 0.018447428942) | (0.115338869393, 0.450870126486, 0.076947622001) | 505 |
| `models/adult_male/right_femur.glb` | `461c6b71b33c65f06864a336725ab766145fc99e` | (-0.148048028350, 0.433040589094, -0.058500193059) | (-0.032709158957, 0.883910715580, 0.018447428942) | (0.115338869393, 0.450870126486, 0.076947622001) | 505 |
| `models/adult_male/left_clavicle.glb` | `05c40af64b759e6efaab34eddd4ea51e8a494150` | (0.010211214423, 1.390257239342, -0.053954076022) | (0.149956181645, 1.422994852066, 0.047500271350) | (0.139744967222, 0.032737612724, 0.101454347372) | 363 |
| `models/adult_male/right_clavicle.glb` | `e303b1dba88fd3c299edd20896cd3d0525006e3f` | (-0.149956181645, 1.390257239342, -0.053954076022) | (-0.010211214423, 1.422994852066, 0.047500271350) | (0.139744967222, 0.032737612724, 0.101454347372) | 363 |
| `models/adult_male/left_scapula.glb` | `dbae6629bb4d80aff701f4c4b494a7652c23d691` | (0.060218453407, 1.254859209061, -0.117063544691) | (0.173374265432, 1.418264389038, -0.003000088036) | (0.113155812025, 0.163405179978, 0.114063456655) | 844 |
| `models/adult_male/right_scapula.glb` | `465f7964d57aa0b423b5c9c66e8258c8389b2617` | (-0.173374265432, 1.254859209061, -0.117063544691) | (-0.060218453407, 1.418264389038, -0.003000088036) | (0.113155812025, 0.163405179978, 0.114063456655) | 844 |
| `models/adult_male/left_humerus.glb` | `fb1a687beecd96857c97d94a7ba630ff9910e0a0` | (0.145311862230, 1.088313102722, -0.057289969176) | (0.247838005424, 1.404578566551, -0.005727674812) | (0.102526143193, 0.316265463829, 0.051562294364) | 440 |
| `models/adult_male/right_humerus.glb` | `f4039462a6aa37d7a1c5243c7f322aac887e107d` | (-0.247838005424, 1.088313102722, -0.057289969176) | (-0.145311862230, 1.404578566551, -0.005727674812) | (0.102526143193, 0.316265463829, 0.051562294364) | 440 |
| `models/adult_male/sternum.glb` | `7078e99c9df6c8d7457023e7589182939d554256` | (-0.027950294316, 1.241181373596, 0.031810946763) | (0.028085250407, 1.403325080872, 0.112309932709) | (0.056035544723, 0.162143707275, 0.080498985946) | 1,852 |
| `models/adult_male/left_tibia.glb` | `3553f49a074ab5d7ab63f4ea7d40f14f6d74dca1` | (0.037950538099, 0.075424045324, -0.060018826276) | (0.114522293210, 0.434563755989, 0.002808157355) | (0.076571755111, 0.359139710665, 0.062826983631) | 337 |
| `models/adult_male/right_tibia.glb` | `4224bd8f69d43a22bddffce4998630d68f73429a` | (-0.114522293210, 0.075424045324, -0.060018826276) | (-0.037950538099, 0.434563755989, 0.002808157355) | (0.076571755111, 0.359139710665, 0.062826983631) | 337 |
| `models/adult_male/left_fibula.glb` | `00ae5b0f862187a81e17e261bab2ae4d98bc1881` | (0.089565306902, 0.057020097971, -0.059527479112) | (0.124246507883, 0.417084813118, -0.027131985872) | (0.034681200981, 0.360064715147, 0.032395493239) | 181 |
| `models/adult_male/right_fibula.glb` | `21a81f8463e3109e5838d1475d29721f1ef3ff71` | (-0.124246507883, 0.057020097971, -0.059527479112) | (-0.089565306902, 0.417084813118, -0.027131985872) | (0.034681200981, 0.360064715147, 0.032395493239) | 181 |
| `models/adult_male/left_talus.glb` | `9eccf72db22158a320fb350c2a61cd49ac55d8b4` | (0.053650632501, 0.050933055580, -0.066017359495) | (0.095874376595, 0.085377715528, -0.007823400199) | (0.042223744095, 0.034444659948, 0.058193959295) | 890 |
| `models/adult_male/right_talus.glb` | `619f480f1cacf4764c5303ea7e098f7cef9b5608` | (-0.095874376595, 0.050933055580, -0.066017359495) | (-0.053650632501, 0.085377715528, -0.007823400199) | (0.042223744095, 0.034444659948, 0.058193959295) | 890 |
| `models/adult_male/left_calcaneus.glb` | `2d1eecf9c30b4f0d0be1440bd741211d1399d690` | (0.051824845374, 0.011290978640, -0.093586921692) | (0.101141713560, 0.062356606126, -0.016777500510) | (0.049316868186, 0.051065627485, 0.076809421182) | 989 |
| `models/adult_male/right_calcaneus.glb` | `bffa59c73d2044ec71c67aee2648f693715f9c15` | (-0.101141713560, 0.011290978640, -0.093586921692) | (-0.051824845374, 0.062356606126, -0.016777500510) | (0.049316868186, 0.051065627485, 0.076809421182) | 989 |

The source-asset rows total 16,067 vertex instances across these 20 assets; the CI step outputs the exact per-entry counts above. These vertex-instance totals are not the unique vertex count of the full scene because assets may contribute more than one node instance.

## 3. Interpretation of paired boundaries

The left/right extents are numerically equal for these paired assets, with corresponding negative/positive X intervals, but this is only an observation of the stored source meshes and their node transforms. No mirror operation or transform correction was inferred or applied. The min/max boxes are not joint surfaces and do not establish anatomical homology.

The bounds can constrain subsequent inspection (for example, rejecting coordinates outside the selected source mesh envelope), but they cannot locate ASIS/PSIS points, femoral-head centres, acetabular centres, glenoid centres, condyles or other articular features. Those still require actual surface sampling and independent anatomical review.

## 4. Reproducible regional surface-hit provenance

The regional browser test on ancestor commit `81c5a3945cb67478d57278a21233cbb6642f4679` added a versioned triangle witness for each accepted raw surface hit. A witness records:

- exact SHA-pinned GLB asset identity and stable source-node path,
- Raycaster `faceIndex` and the three vertex indices,
- the three triangle vertex coordinates transformed into the shared body source frame,
- barycentric coordinates of the hit relative to those vertices,
- the reconstructed hit coordinate and numerical reconstruction residual.

The browser test independently reconstructs the raw surface hit from the triangle vertices and barycentric weights and requires a residual no larger than `1e-7 m`. A–Z-run [#47993490482](https://github.com/haldoaios-Official/HalDo/actions/runs/47993490482), step 23 (“Run assembled 179-part skeleton Chromium test”), completed successfully. The runtime and browser test changes are commits `cae6e5a7316771cc320814075a17e06ee04dfb4e` and `81c5a3945cb67478d57278a21233cbb6642f4679`.

This establishes reproducible mesh-triangle provenance for a clicked point. It does **not** prove that the clicked triangle is on the correct anatomical articular patch, nor that the click is an anatomical landmark centre. The original plan fields `coordinate`, `measurementMethod` and `meshEvidence` remain null; `applicationAllowed` remains false.

## 5. Mehrpunkt-Patchaufnahme — Browser-Nachweis erfolgreich

Auf dem PR-Head `5677b0f2df33b7fe07a9e0effbd24ea12f96a1ce` ist der Mehrpunkt-Patch-Modus samt Browserregression erfolgreich geprüft. Im Patch-Modus bleibt der Raycaster-Aufnahmekontext für genau das ausgewählte SHA-gepinnte Asset aktiv, bis die Person die Aufnahme ausdrücklich beendet. Jeder akzeptierte Klick wird als eigener Roh-Oberflächenpunkt mit eigenem Dreiecksbeleg in `surfaceSamples` abgelegt. Der Test erfasst zwei verschiedene gültige Canvas-Treffer, prüft die getrennte Speicherung und die Dreiecks-Rückrechnung beider Proben sowie die Übereinstimmung des obersten Kompatibilitätsfelds mit der letzten Probe. Es wird kein Mittelwert, Flächenschwerpunkt, Kugelzentrum oder Gelenkzentrum berechnet.

Implementierungs- und Testfolge:
- Runtime Mehrpunktaufnahme: `ccf67b6735fdaa68eafa176c8408a214af97a225`
- Browser-Test Mehrpunktaufnahme: `1965336ed6d535992de7e8f6249a353d3ae74c61`
- Browser-Fixture-Korrektur für unterschiedliche Canvas-Klickpositionen: `290d853f02dfed5c4b35bf29726e9f682bd201b4`
- Fehlerdiagnose für Browser-Lifecycle: `abfc27aaae3dc29b55e68bf938a9a6de18788243`
- Korrektur der asynchronen Playwright-Statusabfrage: `5677b0f2df33b7fe07a9e0effbd24ea12f96a1ce`

**CI-Nachweis:** [A–Z-Lauf 47998418065](https://github.com/haldoaios-Official/HalDo/actions/runs/47998418065), Job `147247356992`, Schritt 23 „Run assembled 179-part skeleton Chromium test“ — **success**. Der vollständige Job wurde mit **success** abgeschlossen. Im Log bestätigt der Test, dass alle 179 lokalen GLB-Teile im sichtbaren WebGL-Skelett geladen wurden, alle 36 Kandidaten exakt auf ihre SHA-gepinnten Assets/Definitionen/Quellrahmen abgebildet bleiben und keine ungefangenen Browserfehler auftreten. Der Testcode prüft zusätzlich ausdrücklich zwei getrennte Patch-Rohpunkte inklusive ihrer unabhängigen Dreiecksbelege.

Der CI-Test belegt technische Aufnahme- und Exportkonsistenz im Browser. Er bestätigt **nicht**, dass die beiden Klickpunkte anatomisch die korrekte Gelenkfläche treffen oder ein fachlich bestätigtes Landmark darstellen.

## 6. Sicherheits- und Freigabegrenzen

- Die 36 regionalen Landmarken bleiben fachlich offene Kandidaten; die Solver-Felder bleiben leer.
- Ein einzelner Rohhit oder eine Punktwolke ist kein bestätigtes Landmarkenzentrum und kein klinischer Gelenkflächenbeleg.
- Flächen-/Zentrenkandidaten wie Acetabulum, Femurkopf, Glenoid, Kondylen, Tibiaplateau und Talus-Trochlea benötigen eine definierte Geometriemethode und unabhängige fachliche Prüfung.
- Schädel-Quellraum bleibt vom Körper-Quellrahmen getrennt und nicht registriert.
- Negative Determinanten der gespeicherten linksseitigen Mesh-Transformationen werden nicht automatisch korrigiert.
- Keine Registrierungsmatrix wurde auf GLBs oder Viewer angewandt.
- PR #99 bleibt Draft; kein Merge nach `main`.

**Status:** Zahlenmäßiger Quellraum-Audit für 20 regionale Assets, Dreiecks-Provenienztest und Mehrpunkt-Patch-Aufnahme sind erfolgreich. Der Browser hat zwei getrennte Rohproben samt eigenen Dreiecksbelegen exportiert. Anatomische Gelenkflächenvalidierung, Landmarkenbestätigung und Registrierung bleiben offen.

## 7. Exakte Schnittzeugen-Dreiecke und optionale Visualisierung

Der Viewer enthält jetzt einen Schalter **„Schnittflächen-Zeugen (4)“**. Jeder der vier Einträge enthält nicht nur einen Punkt-Locator, sondern auch die beiden echten, aus dem Quell-Audit stammenden Dreieckkonturen sowie die exakte schneidende Quellkante. Die drei Konturen-/Kanten-Geometrien liegen in den gespeicherten Körper-Quellkoordinaten. Der zusätzliche bildschirmfeste Locator ist nur ein Orientierungssymbol; seine Pixelgröße ist keine physische Größe und stellt keine Messunsicherheit oder Gelenkspaltbreite dar.

Die Konturen sind standardmäßig ausgeschaltet und erscheinen nur im gemeinsamen Körper-Quellrahmen. Sie werden in der separaten, nicht registrierten Schädelansicht ausgeblendet. Wenn eine beteiligte Region verborgen oder ein anderes einzelnes Mesh isoliert wird, verschwinden die entsprechenden Geometriezeugen ebenfalls. Die Overlay-Objekte sind von normalen Raycaster-Auswahlen ausgeschlossen.

Die Laufzeit validiert vor der Erzeugung:
- beide exakten SHA-gepinnten Quell-GLBs und ihren Körper-Quellrahmen,
- drei endliche Eckpunkte des Kantendreiecks und drei der Gegenfläche,
- die zwei Endpunkte der gewählten Schnittkante als echte Eckpunkte des Kantendreiecks,
- den Kantenparameter und die normierten baryzentrischen Gewichte,
- die unabhängige Rückrechnung beider Flächen auf denselben Schnittpunkt innerhalb von 1e-9 m.

| Marker | Quell-Meshes | Kantendreieck / Kante | Gegenflächendreieck | Koordinate (m) |
|---|---|---|---|---|
| Links proximal tibiofibular | left_tibia / left_fibula | 307 / 2 | 22 | (0.09023130113759043, 0.08575364215158157, -0.04946540582480759) |
| Rechts proximal tibiofibular | right_tibia / right_fibula | 307 / 2 | 22 | (-0.09023130113759043, 0.08575364215158157, -0.04946540582480759) |
| Links Sprunggelenk | left_talus / left_tibia | 950 / 0 | 305 | (0.08439916930556154, 0.08481258037649884, -0.045735047325706754) |
| Rechts Sprunggelenk | right_talus / right_tibia | 819 / 1 | 305 | (-0.08480648721436093, 0.0846346569359897, -0.046328333373369994) |

Die vollständigen, hochpräzisen Eckpunkttripel, Segmentendpunkte, baryzentrischen Gewichte und Rückrechnungsdaten aller vier Paare stehen im Begleitbericht [Gelenk-Oberflächen-Screening](HALDO_ANATOMY_JOINT_SURFACE_PROXIMITY_SCREEN_2026-12-08.md).

**Vorheriger CI-Nachweis für die Punkt-Locators und SHA-Pins:** [A–Z-Lauf 48000009988](https://github.com/haldoaios-Official/HalDo/actions/runs/48000009988), Job `147252571037`, Schritt 23 — **success**.

**CI-Nachweis der Dreieckkontur-Anzeige:** [A–Z-Lauf 48003182305](https://github.com/haldoaios-Official/HalDo/actions/runs/48003182305), Job `147262986626`, Schritt 23 „Run assembled 179-part skeleton Chromium test“ — **success**. Der Browser-Vertragstest prüft die exakten SHA-gepinnten Assets, die vier vollständigen Eckpunktmengen der Kantendreiecke und Gegenflächen, die Schnittkanten, Segmentparameter und baryzentrischen Gewichte. Er rekonstruiert jeden Schnittpunkt unabhängig aus Kante und Gegenfläche mit maximal `1e-9 m` Toleranz. Der Test bestätigt außerdem je vier Darstellungsobjekte pro Zeuge (Kantendreieck-Kontur, Gegenflächen-Kontur, Schnittkante und Bildschirm-Locator), das Ein-/Ausblenden im Körperrahmen und das Ausblenden im separaten Schädel-Quellraum.

Die Markierungen und Konturen zeigen ausschließlich vier geometrische Überschneidungszeugen der vollständigen Quell-Meshes. Sie bestätigen **keine anatomisch richtige Gelenkfläche, Landmarke oder Gelenkzentren**. Die anatomische Lokalisation und unabhängige fachliche Prüfung bleiben offen.
