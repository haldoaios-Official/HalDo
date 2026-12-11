# HalDo 3D Anatomie Pro Max – männliche Unterextremitäten-Quelle: Kandidatenprüfung

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


**Prüfdatum:** 09.12.2026  
**Status:** Quellenkandidat identifiziert; **keine Meshes importiert oder registriert**.  
**Ziel:** Die im BodyParts3D-Männlich-Manifest fehlenden, explizit benannten Kniebänder und Gelenkknorpel mit einer eigenständigen männlichen Quelle ergänzen, ohne weibliche HRA-Geometrie als männliche Anatomie auszugeben.

## 1. Primärquelle

**University of Denver, Center for Orthopaedic Biomechanics:** *3D Models of the Visible Human Male and Female*  
- Male collection record: https://digitalcommons.du.edu/visiblehuman/2/
- Collection overview: https://digitalcommons.du.edu/visiblehuman/
- Dataset DOI: https://doi.org/10.56902/COB.vh.2022.2
- Open-access research article: Andreassen et al. (2023), *Three Dimensional Lower Extremity Musculoskeletal Geometry of the Visible Human Female and Male*, Scientific Data 10, 34. https://doi.org/10.1038/s41597-022-01905-2
- Full article: https://pmc.ncbi.nlm.nih.gov/articles/PMC9849470/
- License reported by the repository and article: Creative Commons Attribution 4.0 International (CC BY 4.0).
- The repository page says data are supplied “as is” and disclaims guarantees/liability; preserve that limitation in HalDo provenance.

## 2. What the published source actually contains

For **each** specimen (Visible Human Male and Visible Human Female), the collection overview describes:
- 76 separate lower-limb muscles;
- 28 lower-limb bones;
- 16 joint-cartilage geometries;
- 8 knee-ligament geometries;
- 2 fat geometries.

The published paper reports **130 geometries per specimen**: 28 bones, 76 separate lower-limb muscles, 16 joint-cartilage geometries, 8 knee-ligament geometries and 2 fat geometries. The anatomical scope is the pelvis through the ankle/foot—not a complete whole-body source.

The 8 ligament geometries are the right/left anterior cruciate (ACL), posterior cruciate (PCL), medial collateral (MCL) and lateral collateral (LCL) ligaments. The 16 cartilage geometries are organized as right/left femoroacetabular, tibiofemoral, patellofemoral and tibiotalar articular-cartilage groups. The 2 fat geometries are intramuscular fat/fasciae and outer fat (epidermis, dermis and fat).

**Meniscus boundary:** The published Table 2 names the four ligament classes and four articular-cartilage groups; it does not list a separate meniscus geometry. We therefore cannot count this source as a meniscus replacement. The 28 bones include the femur, tibia, fibula and patella on both sides, plus pelvis and foot bones. The 76 muscles are lower-limb muscles only.

This makes the collection a relevant **candidate** for the current male knee gap: the pinned male BodyParts3D manifest has femur, tibia, fibula and patella meshes but no explicit knee meniscus, ACL/PCL/MCL/LCL or named knee articular-cartilage source entries. The Visible Human source could provide male ACL/PCL/MCL/LCL and articular-cartilage candidates, but only after its individual files, metadata and source coordinate frame are inspected.

## 3. Specimen identity and limits

The research paper describes the Visible Human Male specimen as a **39-year-old male**, approximately **71 inches (180 cm)** and **90 kg** (BMI 27.8). The female specimen is a separate 59-year-old individual. Male cryosection photographs were sampled at **1 mm intervals**; female photographs at **0.33 mm intervals**. The geometries are specimen-specific references, not population-wide or universally representative anatomy. The paper's model scope is pelvis through ankle/foot, so these files cannot be treated as a full-body male anatomy source.

The authors state that segmentation was performed manually and could require subjective boundary decisions where tissue borders were unclear. They provide segmentation masks and multiple processed geometry stages so downstream users can inspect or revise the source. HalDo must preserve this single-specimen provenance and must not silently relabel the donor tissue as the BodyParts3D male specimen.

## 4. Processing choices and geometry caveats reported by the authors

The repository offers several processing levels:
- original 3D STLs;
- smoothed/resampled STLs;
- final 3D STLs;
- segmentation masks and comparison metadata.

The paper reports:
- Visible Human Male imagery was captured at 1 mm cryosection intervals (the female specimen uses 0.33 mm intervals);
- segmentation was performed manually and could involve subjective boundary decisions where tissue borders were unclear;
- the source authors created corrected/aligned cryosection images and CT data; their methods describe image offsets and manual/automatic alignment in areas that did not initially align;
- raw geometries were generated as STL files;
- smoothed geometry target edge lengths are 1.5 mm for muscle, 1.0 mm for bone, and 0.75 mm for cartilage/ligament;
- final geometries were processed to remove surface overclosures and maintain a reported 0.05 mm minimum gap between neighboring geometries.

The paper's reported 0.05 mm gap is a property of the authors' final processed dataset—not evidence that the files will retain that gap after conversion, registration or integration into HalDo.

These published processing features make the **final STL package** worth inspecting first for a display/education candidate, but they do not prove compatibility with the current HalDo coordinate frame. They do not replace independent source-mesh, bounds, surface-distance, topology, or anatomy checks.

## 5. Download inventory and present limitation

The male collection page displays these package values:
- Final 3D STL package: **133.1 MB** beside the direct download link; its separate folder inventory reports **139.0 MB** (238.0 MB extracted). This is an unresolved inconsistency within the repository page; do not assume one value or use either as an integrity check.
- Smoothed 3D STL package: 244.0 MB (793.0 MB extracted in the folder inventory).
- Original 3D STL package: 1,296.5 MB (8,380.0 MB extracted in the folder inventory).
- Metadata package: **57 KB**.
- Exact metadata attachment endpoint exposed by the collection page: https://digitalcommons.du.edu/cgi/viewcontent.cgi?article=1000&context=visiblehuman&filename=11&type=additional

The source page also describes the comparison metadata as including initial overclosure amounts, volume changes before/after smoothing and overclosure correction, and left/right volume comparisons.

The metadata link and its exact direct endpoint were identified from the repository's public record, but the attachment itself remains inaccessible through the current web/file inspection routes (the public record exposes the link, while the attachment request returns an access/tool error). Consequently, this candidate review does **not** yet have the actual metadata file, archive manifest, exact source file names/IDs, vertex/triangle counts, STL bounds, coordinate convention, unit confirmation, or per-body transform. No individual anatomical source ID is asserted here.

## 6. Required gates before any import

1. **Retrieve metadata first.** Extract all male part labels, file names, left/right identifiers, units, coordinate axes, image offsets, model transforms, and any reference landmarks. Store an unmodified source manifest and checksums.
2. **Inspect representative final STL files.** Start with right/left ACL, PCL, MCL, LCL, femoroacetabular/tibiofemoral/patellofemoral/tibiotalar cartilage and the corresponding femur/tibia/fibula/patella reference meshes. Do not expect a separate meniscus unless the actual metadata/archive proves one. Do not fetch the 1.3 GB original package unless final/smoothed files and metadata prove insufficient.
3. **Prove units and frame.** Compare source units/orientation/landmarks with the BodyParts3D male frame. Do not infer frame alignment from apparent visual fit, body height or a single bounding box.
4. **Register independently.** Use documented anatomical landmarks and a rigid or explicitly justified scale+rigid fit. Keep source transforms separate and reproducible; do not silently bake or hand-tune offsets. Record residuals per landmark and report errors in millimetres.
5. **Compare surface geometry.** Compute two-sided nearest-surface distances and intersections for each tissue/bone pair, verify laterality, topology and degenerates, and compare the reported gap/overclosure constraints. Bounds overlap alone is insufficient.
6. **Keep source identity separate.** Give every imported source an immutable provenance record, exact original source name/file, checksum, licence and conversion parameters. Label it visibly as a separate male lower-limb donor reference, not as the same individual as the BodyParts3D model.
7. **Browser proof.** Load each candidate structure in Chromium, verify original IDs, select/isolate/restore behavior, source-frame consistency and correct layer coexistence.
8. **Attribution and release review.** Preserve CC BY 4.0 credit and indicate all modifications. Obtain anatomy review before calling any assembled region complete.

## 7. Decision

**Candidate accepted for metadata-first investigation only. Not accepted for integration yet.**

The dataset offers a well-matched set of male lower-limb tissues, including the exact classes missing from the current named male knee inventory. But the current inspection could not retrieve its metadata attachment, and no mesh-level registration evidence exists in this PR. Keep the existing male knee gap open until each candidate source file passes the gates above. Do not borrow the female HRA knee meshes as a substitute.

## References

- University of Denver male collection record: https://digitalcommons.du.edu/visiblehuman/2/
- University of Denver project overview: https://digitalcommons.du.edu/visiblehuman/
- Andreassen, T. E. et al. (2023). *Three Dimensional Lower Extremity Musculoskeletal Geometry of the Visible Human Female and Male*. Scientific Data 10, 34. https://doi.org/10.1038/s41597-022-01905-2
- Article full text: https://pmc.ncbi.nlm.nih.gov/articles/PMC9849470/
- CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

**Ein HalDo. Ein Körper. Echte Geometrie. Saubere Koordinaten. Nachweis vor Freigabe.**
