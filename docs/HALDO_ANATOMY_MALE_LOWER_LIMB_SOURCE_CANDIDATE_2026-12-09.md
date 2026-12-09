# HalDo 3D Anatomie Pro Max – männliche Unterextremitäten-Quelle: Kandidatenprüfung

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

The male collection's 28 bones cover the pelvis through the feet. Its 8 ligament parts are bilateral anterior cruciate (ACL), posterior cruciate (PCL), medial collateral (MCL), and lateral collateral (LCL) ligaments. Its cartilage set contains bilateral femoroacetabular, tibiofemoral, patellofemoral, and tibiotalar cartilage geometries. The two fat geometries are described as intramuscular fat/fasciae and outer fat (epidermis, dermis and fat).

This makes the collection a relevant **candidate** for the current male knee gap: the pinned male BodyParts3D manifest has femur, tibia, fibula and patella meshes but no explicit knee meniscus, ACL/PCL/MCL/LCL or named knee articular-cartilage source entries.

## 3. Specimen identity and limits

The research paper describes the Visible Human Male specimen as a **39-year-old male**, approximately **71 inches (180 cm)** and **90 kg** (BMI 27.8). The male cryosection photographs were sampled at **1 mm intervals**. The geometries are therefore a single specimen-specific reference, not a population-wide or universally representative male anatomy.

The authors state that segmentation was performed manually and could require subjective boundary decisions where tissue borders were unclear. They provide segmentation masks and multiple processed geometry stages so downstream users can inspect or revise the source. HalDo must preserve this single-specimen provenance and must not silently relabel the donor tissue as the BodyParts3D male specimen.

## 4. Processing choices and geometry caveats reported by the authors

The repository offers several processing levels:
- original 3D STLs;
- smoothed/resampled STLs;
- final 3D STLs;
- segmentation masks and comparison metadata.

The paper reports:
- Visible Human Male imagery was captured at 1 mm cryosection intervals;
- segmentation was performed manually with anatomical references;
- raw geometries were generated as STL files;
- smoothed geometry target edge lengths are 1.5 mm for muscle, 1.0 mm for bone, and 0.75 mm for cartilage/ligament;
- final geometries were processed to remove surface overclosures and maintain a reported 0.05 mm gap between neighboring geometries.

These published processing features make the **final STL package** worth inspecting first for a display/education candidate, but they do not prove compatibility with the current HalDo coordinate frame. They do not replace independent source-mesh, bounds, surface-distance, topology, or anatomy checks.

## 5. Download inventory and present limitation

The male collection page lists:
- Final 3D STL package: **133.1 MB** (zip);
- Smoothed 3D STL package: 244.0 MB;
- Original 3D STL package: 1,296.5 MB (zip);
- Metadata package: **57 KB**.
- Exact metadata attachment endpoint exposed by the collection page: https://digitalcommons.du.edu/cgi/viewcontent.cgi?article=1000&context=visiblehuman&filename=11&type=additional

The metadata link was identified from the repository's public collection page, but the direct attachment endpoint was not retrievable through the current inspection tools. Consequently, this candidate review does **not** yet have the archive manifest, exact source file names/IDs, vertex/triangle counts, STL bounds, coordinate convention, unit confirmation, or per-body transform. No individual anatomical source ID is asserted here.

## 6. Required gates before any import

1. **Retrieve metadata first.** Extract all male part labels, file names, left/right identifiers, units, coordinate axes, image offsets, model transforms, and any reference landmarks. Store an unmodified source manifest and checksums.
2. **Inspect representative final STL files.** Start with right/left ACL, PCL, MCL, LCL, tibiofemoral cartilage and the corresponding femur/tibia/patella reference meshes. Do not fetch the 1.3 GB original package unless final/smoothed files and metadata prove insufficient.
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
