# GIZA PRIME R002 — implementation / scientific acceptance 2026-12-02

One current interface: giza/index.html, retain four existing tabs. No new dashboard. Existing GPMP, Phase B campaigns and MODEL LAB input bytes untouched. Registry changes are additive; previous registry snapshot remains.

## 3D scene
Use existing spatial canvas, camera and point passport. Explicit frame selector: GPMP, each non-GPMP survey campaign, GIZA_CORNER published estimates, KKT S182. Petrie plan only because all 68 heights unavailable. No cross-frame overlay. 15 corner/centre rows matched against named table from Dash (rounded to 0.1 m). Show three reconstructed base outlines, not surviving survey contours; optional idealized straight-face original-height envelopes, apex above published centre by declared assumption. Default view labels distinguish estimate and idealization. A/B selected point measurements only same frame, plan length/E/N azimuth and Z/3D only when required components exist; null means NOT_OBSERVED. Link relation object to matching frame or mark geometry UNKNOWN.

## Relation engine
Keep existing canvas; filter by source, type/class/evidence and object; optional ego-network, label relation meaning, show cited passport, incoming/outgoing counts. Geometry-derived relations are distinct from source-documented relations; no physical coupling promoted. Isolated nodes and unlocated objects remain visible. Distinguish documented structural cavity identities from missing measurements, not assume empty or infer fill.

## Data schema
Extend registry with geometry_versions, source frame IDs, derived_from_published_estimates relationships, source point provenance, research project/method references and receipt fields. Research references not counted in archaeological KPI. Unknown geometry stays null; no datum conversion. Group records counted once, not as individual monuments. Local dashboard and destination runtime receipts remain unavailable.

## Cross-project contracts
ASTRAEA INV-004/005 typed absence/provenance; H-INFO-001/H-VOID-001 expectation and structure; HØ target and independent-channel limits; Observer 033 target-specific measurement requirements; GIZA/LAD proposed source-receiver topology stays hypothetical. Record E33 scope and E38 failure. Do not equate method documentation with running ASTRAEA integration. No trading change, no auto dispatch or physical law admission.

## Acceptance
Read back exact Git blobs and ensure three original snapshot strings identical. Positive/negative data checks: 15 coordinate matches, unique IDs, valid refs, 3 source-backed footprint geometries, same-frame distance recomputation, unknown Z rejects 3D, cross-frame reject, no synthetic claim, model height provenance, preserved negative verdicts. JS syntax and actual pure measurement logic checks. Actual public HTTP / full browser / local cross-runtime acceptance separately required. No claim all scientific work covered.

## Evidence delta
Before: {"sources":2,"objects":20,"relations":18,"slots":8}.
After: {"sources":7,"objects":32,"relations":30,"slots":11,"points":17,"geometry":3,"documented":27,"derived":3}.
Computed 3 center offsets and 3 base areas, no precision claim beyond source. Method receipts are not evidence of physical coupling.
