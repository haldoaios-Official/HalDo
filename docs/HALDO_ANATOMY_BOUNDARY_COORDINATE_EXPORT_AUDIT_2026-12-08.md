# HalDo Anatomy Boundary Coordinate Export Audit — 2026-12-08

> **Historischer Auditbeleg – kein pauschaler Freigabestatus:** Dieser Bericht dokumentiert die konkret genannten Quell- und CI-Stände aus Dezember 2026 im damaligen Human-Atlas-Integrations-Branch / PR #99. Die Ergebnisse gelten nur für die im Bericht angegebenen Commit-SHAs, Dateien und Prüfumfänge. Sie behaupten nicht, dass jede beschriebene Struktur im heutigen `main`, auf GitHub Pages oder in jedem Profil bereits vollständig integriert oder klinisch freigegeben ist. Der aktuelle Funktionsstand wird separat durch den aktuellen Quellkatalog und die heutigen Browserprüfungen bestimmt.


## Scope

This audit records the output of the Human-Atlas source manifest contract workflow for commit `7e604f30046cc422e79f8ea62c88ca4f37cca90c`.

The diagnostic now exports, for each resolved boundary component:

- every source POSITION index and its transformed source-frame XYZ coordinate;
- every boundary edge's two source POSITION indices and both endpoint coordinates;
- the incident source triangle index for each boundary edge;
- the component's sorted incident triangle indices, bounds, edge/vertex counts and measured boundary length.

The workflow assertions require every exported coordinate to be a finite 3-vector and require the vertex/edge export counts to match the resolved topology component.

## Results

All four candidate neighbourhoods emitted source-coordinate evidence.

| Candidate | Source mesh / triangle | Focus edge | Boundary component | Edges / vertices | Incident triangles | Length |
|---|---|---|---|---:|---:|---:|
| Left distal-end tibia boundary candidate | `left_tibia` / 307 | edge 2, boundary | closed loop | 17 / 17 | 17 | 0.144306196 m |
| Right distal-end tibia boundary candidate | `right_tibia` / 307 | edge 2, boundary | closed loop | 17 / 17 | 17 | 0.144306196 m |
| Left ankle | `left_talus` / 950 | edge 0, two-manifold | adjacent one-ring closed loop | 50 / 50 | 47 | 0.161616352 m |
| Right ankle | `right_talus` / 819 | edge 1, two-manifold | adjacent one-ring closed loop | 39 / 39 | 38 | 0.117237624 m |

The two ankle focus edges themselves are two-manifold; their one-ring neighbourhoods contain separate boundary components. This distinction is preserved in the diagnostic output.

### Source-frame bounds (meters; unclassified boundary candidates)

| Candidate | Minimum XYZ | Maximum XYZ |
|---|---|---|
| Left proximal tibiofibular | [0.052879073, 0.075424045, -0.058550086] | [0.099725291, 0.090242967, -0.021590460] |
| Right proximal tibiofibular | [-0.099725291, 0.075424045, -0.058550086] | [-0.052879073, 0.090242967, -0.021590460] |
| Left ankle | [0.055788994, 0.068174921, -0.060571999] | [0.089107640, 0.085377716, -0.008054286] |
| Right ankle | [-0.095625728, 0.054279130, -0.065203928] | [-0.071990095, 0.085377716, -0.031991846] |

## CI evidence

For commit `7e604f30046cc422e79f8ea62c88ca4f37cca90c`, all 10 pull-request workflows completed successfully, including:

- Human-Atlas source manifest, full source mesh decode and Chromium viewer integration;
- anatomy catalog, exact GLB SHA/path validation and assembled 179-part skeleton Chromium test;
- app inventory and A–Z launcher tests;
- Arztbuch encrypted vault, storage callers, Router, welcome, avatar, wallpapers and media studios.

The Human-Atlas workflow reported:
- 3,454 source parts decoded;
- 3,202,918 vertices and 5,053,756 triangles;
- 27/27 anatomy browser checks passed;
- all source systems and chunk SHA-256 checks passed.

The assembled skeleton browser test reported all 179/179 catalog GLBs loaded and visible, with search, selection, isolation, show-all, region visibility and camera reset checks passed.

## Interpretation limits

These are source-mesh topology and coordinate measurements, not anatomical labels.

A closed boundary loop does **not** prove that the loop outlines an articular surface. It may be a segmentation boundary, mesh cut, missing-tissue edge or another source-mesh construction feature. The measurements do not identify cartilage, ligament, joint capsule, contact surface or a clinically correct joint relationship.

The GLB meter unit declaration is format-unit evidence only. It does not independently establish anatomical scale calibration or registration between different source systems.

All 36 candidate anatomical landmark coordinates remain empty and expert-review-blocked. No source geometry, solver coordinate, model transform or registration was changed or applied. The skull source frame remains isolated where registration is unproven.

## Correction and next required step — 2026-12-09

The earlier **proximal** wording for the two tibia candidates is withdrawn. The current PR #99 Chromium evidence uses the candidate IDs `left-distal-tibia-fibula-region-candidate` and `right-distal-tibia-fibula-region-candidate`. The isolated-tibia screenshot places the 17-point loop at the distal end of the tibia in the assembled viewer orientation. Until independent anatomical review, use only **distal-end tibia boundary candidate**; do not call it a confirmed tibiofibular joint surface or articular margin.

The full-mesh bilateral audit identifies **seven closed boundary components per tibia**, comprising 160 boundary edges per side. The selected candidate is component index 4 on each side and contains 17 edges / 17 vertices. The remaining six loops on each tibia are not yet coordinate-exported and regionally classified in this report. The left/right 337-position meshes are exact reflections across the viewer sagittal x=0 plane (zero measured residual); because the source left-side asset is marked as mirrored from the right, this is a source-construction correspondence, not independent evidence of natural bilateral anatomical variation.

**Next:** enumerate all seven boundary components on each tibia from the decoded runtime GLB primitive; export each component's POSITION indices, source-frame XYZ bounds, incident triangles, edge/vertex counts and closure/degree checks; then inspect each component in the viewer to locate the proximal knee-end candidates separately from distal-end candidates. Preserve all original coordinates and transforms. Keep every loop labelled **unclassified mesh boundary** until independently reviewed.

**FUNKTION VOR OPTIK. QUALITÄT VOR QUANTITÄT. NACHWEIS VOR FREIGABE.**
