# HalDo · Becken-Landmarken-Protokoll
**Dokument-ID:** `haldo-pelvis-point-protocol-2026-12-05-v1`  
**Profil:** `adult_male`  
**Quellregion:** `adult_male_pelvis`  
**Status:** vorläufige Arbeitsdefinitionen; keine anatomische Freigabe; keine Registrierung

## Zweck und Grenze

Dieses Protokoll legt fest, welche der zehn bisherigen UI-Einträge aktuell als einzelne Oberflächenpunkte erfasst werden dürfen. Es enthält **keine Koordinaten** und behauptet nicht, dass die Landmarken bereits am HalDo-GLB gefunden oder bestätigt wurden.

Die vier ASIS-/PSIS-Einträge erhalten eine vorläufige, zitierbare geometrische Definition und dürfen für manuelle Raycast-Aufnahmen freigeschaltet werden. Die Aufnahme ist nur ein reproduzierbarer Rohdaten-Schritt. Erst eine unabhängige fachliche Prüfung darf später bestätigen, dass der angeklickte Ort tatsächlich der gemeinten anatomischen Landmarke entspricht.

## Punktkandidaten mit vorläufiger Definition

| Kandidat | Quell-Mesh | Vorläufige geometrische Definition | Definition-ID | Status |
|---|---|---|---|---|
| Linke ASIS | `left_coxal.glb` | Anteriorster Punkt am lateralen Ende des Darmbeinkamms | `ASIS-ANT-01` | manuell erfassbar, ungeprüft |
| Rechte ASIS | `right_coxal.glb` | Anteriorster Punkt am lateralen Ende des Darmbeinkamms | `ASIS-ANT-01` | manuell erfassbar, ungeprüft |
| Linke PSIS | `left_coxal.glb` | Superomedialster Punkt am hinteren Darmbeinkamm | `PSIS-POST-01` | manuell erfassbar, ungeprüft |
| Rechte PSIS | `right_coxal.glb` | Superomedialster Punkt am hinteren Darmbeinkamm | `PSIS-POST-01` | manuell erfassbar, ungeprüft |

Die Lage der ASIS am vorderen Ende und der PSIS am hinteren Ende des Darmbeinkamms wird in menschlichen Anatomie-Lehrquellen beschrieben. Die präzisere geometrische Formulierung „anterior-most“ bzw. „superomedial-most“ folgt einer publizierten 3D-Landmarkentabelle. Deren Studie untersuchte Carnivoren, nicht den vorliegenden menschlichen HalDo-Datensatz. Deshalb ist diese Geometrie ausdrücklich eine **vorläufige Operationalisierung**, die gegen das konkrete menschliche Original-Mesh fachlich bestätigt werden muss – keine automatisch übertragene Validierung.

## Zurückgestellte Oberflächen- und Regionskandidaten

| Bisheriger Eintrag | Grund der Sperre | Erforderliche nächste Klärung |
|---|---|---|
| Linke/rechte Symphysenregion | Eine Fläche ist kein einzelner Punkt. Publizierte Definitionen nennen z. B. den obersten bzw. untersten Punkt am medialsten Bereich der Symphyse; die bisherige linke/rechte Benennung legt nicht fest, welcher davon gemeint ist. | Menschliche Referenzdefinition wählen und eindeutig auf die getrennten linken/rechten Quell-Meshes abbilden. |
| Linke/rechte aurikuläre Fläche des Darmbeins | Die Facette ist eine ausgedehnte, individuell variierende Gelenkfläche. Ein einzelner Klickpunkt ist ohne benanntes Oberflächenmerkmal nicht reproduzierbar. | Einen konkreten publizierten Facettenpunkt und seine Konstruktionsmethode festlegen; Referenzlinie und Orientierung dokumentieren. |
| Linke/rechte aurikuläre Fläche des Kreuzbeins | Die sakrale Gegenfläche darf nicht einfach mit einer iliakalen Punktdefinition gleichgesetzt werden. | Eigenständige sakrale Punktdefinition und nachvollziehbare Gegenflächen-Zuordnung festlegen. |

Eine Humanstudie zur aurikulären Fläche beschreibt ein konkretes Schema aus elf Punkten (a–k), das erst nach Definition einer Tangente an der posterioren Facettenbegrenzung und weiterer geometrischer Konstruktionen bestimmt wird. Das belegt gerade, weshalb ein unbestimmter Klick „auf die aurikuläre Fläche“ kein hinreichend definierter Punkt ist. Das veröffentlichte Verfahren bezog sich auf die iliakale Fläche und eine untersuchte Männer-Stichprobe; es wird hier nicht ohne Prüfung auf die sakrale Seite oder andere Profile übertragen.

## Erfassungsregeln

1. Nur die vier oben definierten ASIS-/PSIS-Punktkandidaten sind im aktuellen Protokoll für manuelle Aufnahme freigegeben. Die sechs Regionskandidaten bleiben in der UI sichtbar, aber technisch gesperrt.
2. Erfassung nur im Vier-Mesh-Becken-Quellraummodus. Der Raycast muss das erwartete Original-Mesh treffen. Ein Treffer auf einem anderen Mesh wird verworfen.
3. Der gespeicherte Punkt stammt ausschließlich aus dem tatsächlichen Raycast-Schnitt mit dem sichtbaren Mesh. Keine Schätzung, kein Mittelpunkt, keine Bounding-Box-Ableitung, kein Snap auf eine erfundene Position und keine automatische Landmarkenerkennung.
4. Jeder Datensatz speichert Protokoll-ID und Definitions-ID zusammen mit GLB-Pfad, Git-Blob-ID, Quell- und Mesh-Koordinaten, Meshmatrix, Dreiecksbezug, Normalenvektor und Zeitstempel.
5. Status bleibt `unreviewed`; `anatomicalConfirmation=false`; `registrationStatus=not-registered`; `transformComputed=false`.
6. Vor einer fachlichen Bestätigung ist die sichtbare Oberfläche aus mehreren Ansichten zu prüfen. Mesh-Nähte, Artefakte, beschädigte bzw. fehlende Geometrie und unklare Konturen führen zur Zurückstellung statt zu einer geratenen Markierung.
7. Eine unabhängige anatomische Prüfung muss Definition, Seite, Knochenzuordnung und konkrete Meshstelle dokumentieren. Ein bestandener JSON-/Matrix-Validator ist nur ein technischer Konsistenznachweis, kein anatomisches Gutachten.
8. Erst nachdem passende Landmarken auf allen beteiligten Quellprofilen tatsächlich erfasst und fachlich bestätigt wurden, darf ein separater Registrierungsplan erstellt werden. Bis dahin werden keine Transformationsmatrizen berechnet.

## Quellen und Anwendungsgrenzen

- OpenStax, *Anatomy and Physiology*, Abschnitt 8.3 „The Pelvic Girdle and Pelvis“: beschreibt die ASIS als vorderes Ende des Darmbeinkamms und die PSIS als hinteres Ende. <https://openstax.org/books/anatomy-and-physiology/pages/8-3-the-pelvic-girdle-and-pelvis>
- NCBI Bookshelf, *Anatomy, Abdomen and Pelvis: Bones (Ilium, Ischium, and Pubis)*: beschreibt ASIS und PSIS als klinisch palpierbare Landmarken. <https://www.ncbi.nlm.nih.gov/books/NBK519524/>
- Lewton et al. (2020), *The effects of phylogeny, body size, and locomotor behavior on the three-dimensional shape of the pelvis in extant carnivorans*, PeerJ 8:e8574, DOI: <https://doi.org/10.7717/peerj.8574>, Tabelle 2, Landmarken L1 (ASIS) und L4 (PSIS). Die Studie ist vergleichend-zoologisch (Carnivora); ihre präzisen Punktformulierungen werden hier nur als vorläufige geometrische Operationalisierung verwendet.
- Waltenberger et al. (2021), *Three-dimensional surface scanning methods in osteology: A topographical and geometric morphometric comparison*, American Journal of Physical Anthropology, DOI: <https://doi.org/10.1002/ajpa.24204>: vergleicht 3D-Oberflächen und Landmarken an menschlichen Becken und dokumentiert methodenabhängige Grenzen der Meshqualität.
- Nishi et al. (2017), *Three-dimensional morphological analysis of the human sacroiliac joint*, Journal of Anatomy 232:238–249, DOI: <https://doi.org/10.1111/joa.12765>: beschreibt das a–k-Punktverfahren für die iliakale aurikuläre Fläche; kein pauschaler Freibrief für beliebige Klickpunkte oder die sakrale Gegenfläche.

**Freigabegrenze:** Dieses Dokument legt eine Erfassungsmethode fest. Es bestätigt weder einen Punkt auf einem konkreten Mesh noch anatomische Korrektheit, Registrierbarkeit oder eine fertige 3D-Anatomie.
