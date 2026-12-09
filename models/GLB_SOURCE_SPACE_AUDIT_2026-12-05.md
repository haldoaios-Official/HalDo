# GLB source-space audit — 2026-12-05

**Repository:** `haldoaios-Official/HalDo`  
**Branch:** `main`  
**Audited tree:** `d8ea9cdf057b4574eb095a57529ca9197be2592f`  
**Scope:** Read-only inspection of the existing GLB inventory, selected male/female bone GLBs, their glTF accessors and node transforms, and the female rigged body mesh. This document records source-space evidence; it does not certify anatomical registration or runtime integration.

## 1. Inventory findings

The audited `main` tree contains 537 GLB blobs in total:

- 179 direct bone GLBs in `models/adult_male/`.
- 179 direct bone GLBs in `models/adult_male/adult_female/`.
- 178 GLB blobs below `models/adult_male/adult_female/baby.glb/`.
- One top-level `female-base-mesh-base_female.glb`.

**Important path fact:** `models/adult_male/adult_female/baby.glb` is a directory containing 178 separate GLB files, not a single infant GLB. The existing path-contract test already asserts this and also asserts that `models/infant/` and `models/neonate/` do not exist. Infant/neonate coverage must therefore remain explicitly uncertified.

All 179 direct adult-male filenames have same-named files in the direct adult-female folder. The paired files have different Git blob IDs. Matching filenames do not prove independent specimens, equivalent topology, anatomical correspondence, or validated sex-specific morphology.

## 2. Source and format differences

### Adult-male bone sample

The inspected male bone files identify their generator as `Osteo3D Open3Dmodel extractor`. Their glTF JSON declares `KHR_draco_mesh_compression`. For this audit, the position accessor metadata (`min`, `max`, and `count`) and glTF node TRS transforms were read. Draco payloads were not independently decoded here.

### Adult-female bone sample

The inspected adult-female bone files identify `Khronos glTF Blender I/O v5.2.40` as generator and the sampled files do not declare Draco compression. The sampled female left coxal file contains these explicit node extras:

- `profileId: adult_female`
- `adapted_from: adult_male`
- `license: CC BY-SA 4.0`
- `adaptation: Visual proportional adaptation exported from the adult-male GLB in Blender; not a validated specimen or morphometric model.`

This is material provenance information. At least this inspected female coxal asset is a proportional adaptation of the male source, not an independently validated female specimen. Do not generalize this metadata to every file without checking each file's extras and attribution.

### Female rigged body reference

The top-level `female-base-mesh-base_female.glb` is a separate, skinned full-body mesh/rig asset:

- 4,497,424 bytes; valid GLB 2.0 header and declared file length.
- 166 glTF nodes, two meshes, one skin, and 163 skin joints.
- The body mesh primitives use skinning attributes (`JOINTS_0` and `WEIGHTS_0`).
- The asset metadata attributes the body asset to Innerscene Corp and declares CC0 1.0.

The rig provides candidate rest-pose joint anchors in a body coordinate frame. It is a useful reference for the female profile, but its existence alone does not demonstrate that every separate bone GLB is registered to it. It is not a substitute for validating the male profile or the separate Human-Atlas packed dataset.

## 3. Sampled source-space measurements

The following values come from glTF POSITION accessor bounds transformed through the relevant glTF node hierarchy. They are **accessor-reported axis-aligned bounds**, not newly recomputed bounds from decoded Draco vertices. Coordinate units are not explicitly declared in the inspected GLB metadata; the scale is meter-like, but a formal unit declaration remains to be verified.

### Adult male — representative regions

| Structure | X min … max | Y min … max | Z min … max |
|---|---:|---:|---:|
| Left coxal | 0.003 … 0.135 | 0.798 … 1.011 | -0.086 … 0.056 |
| Right coxal | -0.135 … -0.003 | 0.798 … 1.011 | -0.086 … 0.056 |
| Sacrum | -0.062 … 0.062 | 0.866 … 0.981 | -0.095 … -0.004 |
| Left clavicle | 0.010 … 0.150 | 1.390 … 1.423 | -0.054 … 0.048 |
| Right clavicle | -0.150 … -0.010 | 1.390 … 1.423 | -0.054 … 0.048 |
| Left scapula | 0.060 … 0.173 | 1.255 … 1.418 | -0.117 … -0.003 |
| Left humerus | 0.145 … 0.248 | 1.088 … 1.405 | -0.057 … -0.006 |
| Left radius | 0.228 … 0.288 | 0.858 … 1.097 | -0.047 … 0.022 |
| Left ulna | 0.204 … 0.255 | 0.857 … 1.119 | -0.065 … 0.018 |
| Left femur | 0.033 … 0.148 | 0.433 … 0.884 | -0.059 … 0.018 |
| Left tibia | 0.038 … 0.115 | 0.075 … 0.435 | -0.060 … 0.003 |
| Left fibula | 0.090 … 0.124 | 0.057 … 0.417 | -0.060 … -0.027 |
| Left calcaneus | 0.052 … 0.101 | 0.011 … 0.062 | -0.094 … -0.017 |

The inspected right-side paired bones occupy the corresponding mirrored X intervals, with matching Y/Z extents. This is a useful consistency signal for these sampled pairs, not proof of correct joint articulation.

Additional samples confirm the same broad coordinate frame in the hand/foot and spine: left capitate around Y 0.831–0.856; left metacarpal 1 around Y 0.810–0.848; left talus around Y 0.051–0.085; left metatarsal 1 around Y 0.015–0.059; C1 around Y 1.533–1.552; T1 around Y 1.423–1.453; L1 around Y 1.075–1.133. The sampled mandible is around Y 1.504–1.579.

### Adult female — representative comparisons

| Structure | X min … max | Y min … max | Z min … max |
|---|---:|---:|---:|
| Left coxal | 0.004 … 0.159 | 0.862 … 1.092 | -0.082 … 0.053 |
| Right coxal | -0.159 … -0.004 | 0.862 … 1.092 | -0.082 … 0.053 |
| Sacrum | -0.062 … 0.062 | 0.866 … 0.981 | -0.095 … -0.004 |
| Left clavicle | 0.009 … 0.138 | 1.335 … 1.366 | -0.054 … 0.048 |
| Left scapula | 0.055 … 0.160 | 1.205 … 1.362 | -0.117 … -0.003 |
| Left humerus | 0.138 … 0.235 | 1.034 … 1.334 | -0.057 … -0.006 |
| Left femur | 0.031 … 0.142 | 0.416 … 0.849 | -0.060 … 0.019 |

These measurements show that the adult-female assets use a broadly comparable coordinate scale and orientation, but are not numerically identical to the male set. Each profile must keep its own source transforms and provenance. Do not force them through one shared normalization or assume that a same-named bone is a specimen-level equivalent.

## 4. Female rig rest-pose anchors

The hierarchy transforms in `female-base-mesh-base_female.glb` were composed from the rig root through the named joints. Selected resulting joint origins are:

| Rig joint | X | Y | Z |
|---|---:|---:|---:|
| Pelvis/root level | 0.000 | 0.835 | 0.021 |
| Spine 05 | 0.000 | 0.835 | 0.021 |
| Spine 04 | 0.000 | 0.905 | -0.024 |
| Spine 03 | 0.000 | 0.966 | -0.002 |
| Spine 02 | 0.000 | 1.052 | 0.010 |
| Spine 01 | 0.000 | 1.202 | 0.013 |
| Left clavicle | 0.023 | 1.278 | 0.021 |
| Right clavicle | -0.023 | 1.278 | 0.021 |
| Left shoulder | 0.092 | 1.297 | 0.021 |
| Right shoulder | -0.092 | 1.297 | 0.021 |
| Neck 01 | 0.000 | 1.347 | -0.001 |
| Neck 02 | 0.000 | 1.388 | 0.017 |
| Neck 03 | -0.001 | 1.421 | 0.025 |
| Head joint | 0.000 | 1.454 | 0.041 |
| Jaw joint | 0.000 | 1.459 | 0.054 |

These are rig joint origins in the rest hierarchy, not automatically the same anatomical points as the surfaces or centers of the separately stored bones. They are candidate registration constraints that still need to be cross-checked against actual joint surfaces and the corresponding mesh geometry.

## 5. Head-to-trunk registration finding

The sampled skull GLBs are in a different local source space from the torso/spine bones:

- Male skull: approximately X -0.102 … 0.102, Y 0 … 0.253, Z -0.170 … 0.170.
- Female skull: approximately X -0.102 … 0.102, Y 0 … 0.253, Z -0.166 … 0.166.
- By comparison, the sampled C1 and mandible are already near the shared body-space Y range around 1.5.

Therefore, the skull must not be placed by simply matching its bounding-box center to the head joint. Bounding boxes do not identify the foramen magnum or articular surfaces.

Foramen magnum center plus left/right occipital-condyle centers are candidate non-collinear skull landmarks. They should be paired with anatomically corresponding atlas landmarks (including the left/right superior articular facets) and checked in an anterior/posterior and superior/inferior orientation test. The actual landmark coordinates must be extracted or manually annotated on the source meshes and independently reviewed before any transform is accepted.

## 6. Required registration contract

1. Preserve each source GLB's node hierarchy and local mesh transforms. Do not independently center or scale individual bones.
2. Keep male GLB, female GLB, the female rigged body, and Human-Atlas packed-binary data as distinct source profiles with separate provenance and adapters.
3. Register a profile at a shared group/root level. Use a group bounding box only to frame the camera; do not use it to reposition component meshes.
4. Use named anatomical landmark correspondences and a rigid transform where source units and scale agree. Do not use reflection or per-bone scale as a substitute for anatomical alignment.
5. Record the source file hash, landmark IDs/coordinates, transform matrix, residual errors, reviewer status, and test fixture for every accepted registration.
6. Verify left/right orientation, superior/inferior direction, anterior/posterior direction, contact surfaces, and joint articulation in a renderer. Measure landmark residuals; do not invent a tolerance before the landmark extraction accuracy is known.

Candidate regional landmarks include bilateral ASIS/PSIS and pubic symphysis for the pelvis; sternoclavicular joints, acromion and glenoid center for the shoulder; humeral head and epicondyles, radial/ulnar styloids, femoral head and epicondyles, malleoli, calcaneus and metatarsal heads for the extremities.

## 7. Existing HalDo runtime blocker

The current `HalDo/apps/anatomy/haldo-anatomy.js` main-shell viewer exposes only 11 selected spine GLBs. Its current `fitModel()` independently scales each selected model to a fixed maximum dimension and translates its bounding-box center to the origin. That behavior is suitable for a single-model preview, but is incompatible with assembling multiple bones in their shared source coordinate frame.

A future multi-mesh region loader must retain source transforms and only fit the camera around the assembled region/group. The existing `models/loader.js` is GLTFLoader-based and expects `models/manifest.json` and `models/sources.json`; the current path-contract test explicitly asserts that those package files are absent. The Human-Atlas packed binary data requires its own adapter and must not be passed to GLTFLoader as if it were GLB.

## 8. Verification boundaries

Completed in this read-only audit:

- Inspected the current `main` tree and counted the GLB inventory.
- Read GLB headers and JSON chunks for the representative files listed above.
- Checked declared GLB lengths for the sampled bone files.
- Read representative POSITION accessor counts/bounds and applied node hierarchy transforms.
- Inspected the adult-female coxal provenance extras.
- Inspected the female base-body skin and computed selected rig rest-pose joint origins.

Not completed by this audit:

- Exhaustive decoding of all 537 GLB blobs or all Draco compressed geometry.
- Independent vertex-level bounds, normal/winding validation, or topology-quality checks.
- Full anatomical landmark extraction and expert-reviewed registration.
- Male/female full-region assembly or head-to-trunk alignment.
- Runtime adapter implementation, visual browser verification, or app acceptance tests.

**Status: source-space investigation recorded; anatomical registration NOT certified; runtime integration NOT released.**


## 9. Runtime-Schutz gegen das Vermischen des Schädel-Quellraums (06.12.2026)

Der Katalogeintrag `skull` ist ausdrücklich mit `coordinateFrame: local-unregistered` markiert. Grundlage ist der dokumentierte lokale Y-Bereich des Schädel-GLB gegenüber dem Körperrahmen der untersuchten C1-/Rumpfknochen. Diese Kennzeichnung gilt nur für `models/adult_male/skull.glb`; sie wird nicht auf den Unterkiefer oder andere Teile übertragen.

Der Runtime-Viewer lädt das Schädel-GLB weiterhin aus demselben lokalen Assetpfad und zählt es im Gesamtinventar mit. Die Szene wird jedoch in eine eigene Three.js-Gruppe außerhalb der zusammengesetzten Körpergruppe geladen. Die separate Ansicht ist standardmäßig ausgeblendet und kann ausschließlich als isolierte Vorschau aktiviert werden. Währenddessen sind die Körperrahmen-Regionen gesperrt; Kamera-Fit und Picking verwenden nur die aktive Quellraumgruppe. Beim Verlassen werden die vorherigen Sichtbarkeitseinstellungen wiederhergestellt.

`mandible.glb` bleibt im Körperrahmen. Kein Schädel-Offset, keine Rotation, keine Skalierung und keine Transformationsmatrix wurden aus Bounding-Boxen geschätzt oder in die GLB-Daten geschrieben.

**Verifikationsgrenze:** Das trennt zwei belegbar unterschiedliche Quellräume sicher voneinander; es registriert den Schädel nicht anatomisch. Für eine spätere Überlagerung fehlen weiterhin extrahierte/annotierte Landmarken (Foramen magnum und beidseitige Okzipitalkondylen), ihre Gegenkorrespondenzen, eine unabhängig geprüfte starre Transformation und dokumentierte Residuen. Bis dahin bleibt der Schädel separat.


## 10. Landmarken-Registrierungswerkzeug (06.12.2026)

Die neue Eingabevorlage `models/registration/skull-c1-landmark-annotations.template.json` referenziert ausschließlich die bereits inventarisierten Schädel- und C1-GLB-Dateien anhand ihrer Git-Blob-SHAs. Quell-/Zielkoordinaten, Einheiten, Messmethoden und Ziel-Landmarken bleiben absichtlich leer. Die C1-Zielbeschreibungen sind Kandidaten und erfordern vor dem Eintragen eine unabhängige fachliche Bestätigung.

Der neue Solver `scripts/solve-anatomy-landmark-registration.mjs` verwendet einen starren Horn-Quaternion-Fit ohne Skalierung oder Spiegelung. Er akzeptiert nur manuell annotierte, fachlich bestätigte, nicht kollineare Landmarkenpaare mit nachvollziehbaren Messmethoden und explizit belegten, identischen Einheiten. Die Matrix wird als prüfpflichtiger Kandidat ausgegeben, nicht gespeichert oder angewendet.

Der zugehörige CI-Test verwendet ausschließlich ein synthetisches Fixture mit bekannter mathematischer Transformation. Er belegt die Rechenimplementierung und Fail-closed-Eingaben, nicht die Anatomie oder die tatsächlichen Koordinaten der HalDo-GLBs. Die Format-Einheiten sind durch den nachfolgenden 179-Dateien-Audit belegt; die reale Registrierung bleibt wegen fehlender echter Landmarkkoordinaten und fachlich bestätigter Korrespondenzen blockiert.


## 11. Nachtrag: vollständiger glTF-2.0-Format-Einheiten-Audit (08.12.2026)

Der spätere CI-Audit für `models/skeleton-catalog.json` hat alle 179 dort katalogisierten GLB-Dateien einzeln geprüft. Für jede Datei wurden GLB-Kennung, Container-Version 2, deklarierte Dateilänge, vollständiger Chunk-Aufbau, erster JSON-Chunk, `asset.version: 2.0` und die exakte Git-Blob-SHA-1 gegen den Katalog kontrolliert. Der Einheiten-Testschritt wurde im A–Z-Workflow #791 erfolgreich abgeschlossen.

Nach Khronos glTF 2.0 §3.4 sind lineare Distanzen in diesen 179 exakt gepinnten Dateien in Metern (m) ausgedrückt. Der Nachweis ist nun im `profile.unit`, `profile.unitEvidence` und `profile.unitEvidenceUrl` des Skelettkatalogs festgehalten und im regionalen Landmarkenplan über den aktualisierten Katalog-Blob gepinnt. Er ersetzt für diese 179 Dateien den früheren offenen Status zur Format-Einheit.

Dieser Formatvertrag ist keine unabhängige anatomische Größenkalibrierung. Er klärt weder die Herkunft der anatomischen Skalierung noch Achsenrichtungen, Händigkeit, Ursprung, gebackene Node-Transformationen, Gelenkpassung oder die Registrierung zwischen dem Schädel-Quellraum, dem Körperrahmen und Human-Atlas. Die Schädel- und Körperquellräume bleiben getrennt. Es werden weiterhin keine Landmarkenzentren aus Bounding-Boxen abgeleitet und keine Transformationsmatrix wird geschätzt oder angewendet.

## 12. Nachtrag: vollständige 179-Dateien-Geometrie- und Node-Transform-Prüfung (08.12.2026)

Der A–Z-CI-Lauf #802 hat den vollständigen Geometrie-Audit für alle 179 exakt katalogisierten und Git-Blob-gepinnten Skelett-GLBs erfolgreich ausgeführt. Die Dekodierung ergab **180 Dreiecks-Primitives, 197.957 Vertices und 343.067 Dreiecke**. Für die dekodierte Geometrie wurden endliche Positionswerte, gültige Dreiecksindizes und die Übereinstimmung der tatsächlich dekodierten POSITION-Grenzen mit den jeweiligen Accessor-Metadaten innerhalb der ausdrücklich formatbezogenen Toleranz geprüft. Draco-komprimierte Primitive wurden tatsächlich dekodiert; es blieb nicht bei Header- oder JSON-Prüfungen.

Der Node-Transform-Audit prüft alle 179 GLBs: eindeutige Eltern-Kind-Beziehungen, gültige Node- und Mesh-Referenzen, azyklische Hierarchien, Erreichbarkeit der Mesh-Nodes aus der aktiven Szene, gegenseitigen Ausschluss von matrix und TRS, endliche affine Matrizen, normalisierte Quaternionen sowie die mathematische Komposition der 4×4-Weltmatrizen. A–Z-Lauf #806 bestätigte **358 Nodes, 180 sichtbare Mesh-Instanzen, 76 explizite TRS-Nodes und keine expliziten Matrix-Nodes**. **75 linksseitige Knochen-Meshes** besitzen eine negative Weltmatrix-Determinante; diese orientierungsumkehrenden Quelltransformationen bleiben erhalten. Es wurden keine singulären Mesh-Transformationen gefunden. Der CI-Test umfasst außerdem synthetische Testfälle für Quaternionrotation, explizite Spalten-Hauptdiagonalmatrix, Translation, negative Skalierung, Zyklen und ungültige Matrix-/TRS-Kombinationen.

Diese Prüfung belegt die strukturelle und mathematische Verarbeitbarkeit der gespeicherten GLB-Transformationen. Sie bestätigt **nicht**, dass die Anatomie dadurch fachlich korrekt artikuliert, unabhängig kalibriert oder klinisch vollständig ist. Eine negative Determinante kennzeichnet eine orientierungsumkehrende Transformation; sie darf nicht automatisch entfernt werden. Die originalen Node-/Mesh-Transformationen bleiben erhalten. Die Schädelquelle bleibt separat und nicht registriert.

Die Geometrieprüfung ist außerdem keine vollständige Topologie-, Normalen-, Winding-, Selbstüberschneidungs- oder Oberflächenqualitätsprüfung. Ebenso ersetzt sie weder Landmarkenannotation noch die fachliche Prüfung der Gelenkpassung oder eine Registrierung gegenüber Human-Atlas.


## 13. Nachtrag: distale Lage und Spiegelkopien der Tibia-/Fibula-/Talus-Quellen (09.12.2026)

Die frühere Bezeichnung der beiden Tibia/Fibula-Schnittzeugen als **proximal tibiofibular** war anhand der tatsächlichen Quellkoordinaten nicht haltbar und wurde im Viewer sowie in den Boundary-Evidence-IDs korrigiert. Die Kandidaten heißen jetzt neutral **distaler Tibia/Fibula-Bereich – geometrischer Kandidat**. Der Auswahlbereich spricht von Mesh-Paaren, nicht von bestätigten Gelenkpaaren. Die Sprunggelenk-Kandidaten tragen ebenfalls die vorsichtige Bezeichnung „Sprunggelenkbereich · geometrischer Mesh-Kandidat“.

### Lage im gemeinsamen Quell-Körperrahmen

Die beiden Tibia-Grenzzyklen liegen bei Y = 0,075424 bis 0,090243 m. Die Tibia reicht in diesem GLB-Quellrahmen von Y = 0,075424 bis 0,434564 m; die Fibula von Y = 0,057020 bis 0,417085 m. Der Tibia/Fibula-Schnittzeuge liegt bei Y = 0,085754 m – rund **2,88 %** der Tibia-Y-Ausdehnung und **7,98 %** der Fibula-Y-Ausdehnung vom jeweils unteren (distalen) Ende. Die Oberkante der Tibia-Grenzschleife erreicht nur etwa **4,13 %** der Tibia-Y-Ausdehnung vom unteren Ende. Zum Vergleich reicht das Talus-Quellmesh bis Y = 0,085378 m. Die Kandidaten liegen daher im distalen, sprunggelenknahen Quellraum-Bereich und nicht am proximalen Knieende.

Diese Prozentwerte beschreiben ausschließlich die Lage entlang der gespeicherten Y-Achse des vorhandenen aufrechten Körperreferenzrahmens. Sie sind keine anatomische Messung und klassifizieren weder eine Syndesmose noch eine Gelenkfläche.

### Topologie der beiden Tibia-Grenzzyklen

Für jede Seite wurden die Manifestdaten unabhängig nachgerechnet: **17 eindeutige POSITION-Punkte, 17 Kanten, ein zusammenhängender Kantenzyklus, Knotengrad 2 für jeden Punkt**. Die neu summierte Kantenlänge beträgt auf beiden Seiten exakt **0,1443061961807805 m** und stimmt ohne numerische Abweichung mit dem Evidence-Manifest überein. Alle 17 Kanten besitzen jeweils **genau ein inzidentes Dreieck**. Das ist ein geschlossener Zyklus im Randkanten-Graphen einer offenen Mesh-Grenze – keine geschlossene bzw. wasserdichte Knochenoberfläche. Die Klassifikation `closed-loop` bezeichnet hier nur die Zyklus-Topologie und darf nicht als geschlossene anatomische Fläche gelesen werden.

### Quellenherkunft der linken/rechten Knochenpaare

Die tatsächlichen GLB-Dateien wurden aus dem Branch dekodiert und ihre BIN/Draco-Payloads byteweise verglichen:

| Paar | Linke GLB (Git-Blob-SHA-1) | Rechte GLB (Git-Blob-SHA-1) | Identischer BIN-Payload |
|---|---|---|---:|
| Tibia | `3553f49a074ab5d7ab63f4ea7d40f14f6d74dca1` | `4224bd8f69d43a22bddffce4998630d68f73429a` | 2.800 Byte |
| Fibula | `00ae5b0f862187a81e17e261bab2ae4d98bc1881` | `21a81f8463e3109e5838d1475d29721f1ef3ff71` | 1.500 Byte |
| Talus | `9eccf72db22158a320fb350c2a61cd49ac55d8b4` | `619f480f1cacf4764c5303ea7e098f7cef9b5608` | 7.080 Byte |

Für alle drei untersuchten Paare waren die BIN-Payloads auf 0 Byte genau identisch. Die linken Mesh-Nodes wenden `scale: [-1, 1, 1]` an; die rechten verwenden die Identitätstransformation. Beim linken Tibia-Root ist zusätzlich `mirrored_from_right: true` explizit vermerkt. Die linke Geometrie ist in diesen drei untersuchten Beispielen somit eine Spiegelkopie der rechten Referenz, kein unabhängiger linksseitiger Mesh-Datensatz. Diese Feststellung wird ausdrücklich **nicht** ungeprüft auf alle übrigen 179 Knochen übertragen.

### Freigabegrenze

Die IDs, Viewer-Beschriftungen und Browser-Erwartungen wurden umbenannt, damit die distalen Kandidaten nicht weiter als proximale Tibiofibular-Strukturen erscheinen. Die numerische Quellgeometrie, GLB-Dateien, Originaltransformationen und Schnittkoordinaten bleiben unverändert. Es wird keine anatomische Gelenkfläche, Syndesmose, Knorpelgrenze, Landmarke oder klinische Passung behauptet. Dafür fehlen unabhängig bestätigte anatomische Oberflächenkorrespondenzen und eine fachliche Prüfung am echten Modell.


## 14. Nachtrag: Talus-Randzyklen – partielle Spiegelentsprechung, kein vollständiges Paar (09.12.2026)

Die beiden im Evidence-Manifest gespeicherten Talus-Randkomponenten wurden gegen die tatsächlich gepinnten linken und rechten GLB-Dateien geprüft. Beide GLB-Dateien enthalten bytegenau denselben 7.080-Byte-BIN/Draco-Payload. Der linke Talus-Root ist mit `mirrored_from_right: true` markiert und sein Mesh-Node verwendet `scale: [-1, 1, 1]`; der rechte Mesh-Node verwendet die Identitätstransformation. Die zugrunde liegende Triangulation ist somit eine einzige Quellgeometrie mit gespeicherter Spiegeltransformation, nicht zwei unabhängig erfasste Talus-Netze.

### Zwei verschiedene lokal ermittelte Randkomponenten

| Evidence-Kandidat | Quellmesh | Eindeutige POSITION-Punkte | Randkanten | Einmalig inzidente Dreiecke | Randlänge |
|---|---|---:|---:|---:|---:|
| `left-ankle-candidate` | `left_talus` | 50 | 50 | 47 | 0,1616163522254905 m |
| `right-ankle-candidate` | `right_talus` | 39 | 39 | 38 | 0,11723762445230175 m |

Beide Komponenten sind jeweils eigenständig ein zusammenhängender Randkanten-Zyklus: alle Knoten haben Grad 2, es gibt keine Endpunkte oder Verzweigungen, und jede der 50 bzw. 39 Kanten besitzt genau ein inzidentes Dreieck. Die Anzahl inzidenter Dreiecke ist kleiner als die Kantenzahl, weil mehrere Kanten desselben Dreiecks in der Komponente liegen. Auch hier bedeutet `closed-loop` ausschließlich die Graph-Topologie der Randkanten – keine geschlossene oder wasserdichte Knochenoberfläche und keine anatomisch abgegrenzte Gelenkfläche.

### Exakter Vergleich nach der gespeicherten Spiegeltransformation

Die rohen POSITION-Indizes der beiden Kandidatenlisten sind nicht identisch. Beim Vergleich der exportierten Quellrahmenkoordinaten nach Spiegelung der X-Achse ergeben sich jedoch **13 exakt übereinstimmende Vertex-Paare** mit 0 m Koordinatenabweichung. **12 linke Randkanten** besitzen nach dieser Zuordnung außerdem eine exakt passende rechte Randkante. Die übrigen Kantenabschnitte werden durch diese Zuordnung nicht abgedeckt: Die linke Komponente hat insgesamt 50 Kanten, die rechte 39. Die zwei ausgewählten Randkomponenten sind deshalb weder vollständig indexgleich noch vollständig deckungsgleich unter Spiegelung; nachweisbar ist eine Teilübereinstimmung ihrer Randgeometrie.

Die lokale Herkunft der Kandidaten ist ebenfalls unterschiedlich: Beim linken Kontaktwitness ist das Dreieck 950 / Kante 0 zweimannigfaltig; die 50-Kanten-Komponente wird im angrenzenden Ein-Ring-Bereich über Dreieck 951 / Kante 0 gefunden. Die rechte 39-Kanten-Komponente wird im Ein-Ring-Bereich des rechten Kontaktwitness-Dreiecks 819 über dessen Randkante 2 gefunden. Das sind zwei lokal ausgewählte Mesh-Randkomponenten in den jeweiligen Kontaktumgebungen, nicht zwei vorab definierte korrespondierende Gelenkflächen.

### Konsequenz für die HalDo-Beschriftung

Die UI-Bezeichnung **„Sprunggelenkbereich · geometrischer Mesh-Kandidat“** bleibt für beide Kandidaten bewusst neutral. Sie dürfen nicht als anatomisch gleichwertige linke/rechte Talus-Gelenkflächen, als spiegelbildlich vollständige Randpaare oder als klinisch geprüfte Kontaktflächen dargestellt werden. Das Manifest hält beide Komponenten getrennt; die Quell-GLBs, ihre Transformationen und die numerischen Koordinaten wurden nicht verändert.


## 15. Nachtrag: visuelle Prüfbarkeit der Quell-Grenzkomponenten (09.12.2026)

Die nachfolgende Browseraufnahme des isolierten linken Tibia-Meshes zeigte, dass eine ausschließlich goldene, exakt auf der Oberfläche liegende Linienkontur auf dem weißen Knochen nur schwach sichtbar war. Die Quellkoordinaten waren korrekt, aber die visuelle Prüfbarkeit war unzureichend. Deshalb wird der Diagnose-Overlay-Aufbau in zwei getrennte, eindeutig benannte Darstellungsebenen gegliedert:

- cyanfarbene Linien verbinden die verifizierten Original-Randkanten;
- magentafarbene, bildschirmfeste Punktmarker markieren jeden einzelnen verifizierten Quell-POSITION-Punkt.

Beide Darstellungsebenen verwenden ausschließlich die bereits SHA-gebundenen, zur Laufzeit gegen die geladenen GLB-Meshes geprüften Quellrahmen-Koordinaten. Die Punkte werden nicht verschoben; Original-Meshes, Vertexdaten, Transformationen und Quellrahmen bleiben unverändert. Die Marker verwenden weiterhin Tiefenprüfung, so dass sie der 3D-Sichtbarkeit des Meshes folgen und nicht absichtlich durch den Knochen hindurch gezeichnet werden.

Der Browser-Vertrag prüft nun zusätzlich: 4 Komponenten, 246 Linien-Endpunkte für 123 Quellkanten, 123 eindeutige Vertexmarker, die Einzelgrößen 17/17/50/39, die beiden Darstellungsfarben, Markergröße 7 und Tiefenprüfung. Beim Isolieren der linken Tibia müssen exakt 17 Marker sichtbar sein; „Alle Teile zeigen“ muss wieder 123 Marker herstellen und das Ausblenden muss alle Marker entfernen.

Diese Änderungen erhöhen ausschließlich die Lesbarkeit der Diagnoseanzeige. Sie klassifizieren weder Mesh-Grenzen als Gelenkflächen noch stellen sie anatomische Oberflächen oder klinische Passung her.
