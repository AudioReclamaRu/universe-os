# TABAK Science Engine 0.2.0

A bounded first executable core for UNIVERSE OS / Relation Skeleton / Observation. Not a new physics theory. Existing simulation unchanged.

## Run (Node.js 18+, no third-party packages)

```sh
node research/science-engine/cli.mjs test
node research/science-engine/cli.mjs audit
node research/science-engine/cli.mjs audit ledger.json 3 1000000000000000000
node research/science-engine/cli.mjs append ledger.json record.json
node research/science-engine/astraea_cli.mjs test
```

Copy optical_clocks.json or start ledger.json with [] before append. Single writer only; append stores even inconsistent evidence and reports conflicts, never silently discards it. Keep input under version control. The pure Engine cache invalidates only the modified physical scope within a running process; CLI restarts recompute from ledger. No scheduled ingestion, no live deployment.

## ASTRAEA and Giza Lab

ASTRAEA is the primary observation contour; TABAK provides integer arithmetic and
replayable certificates. Giza Lab remains a test bench for synthetic/replay
fixtures, provenance gates, typed absence, and negative controls. The local Giza
Lab database is not copied or duplicated. The public Phase B archive used by the
existing acceptance bridge remains a pinned external test source.

The ASTRAEA adapter is contract-level and read-only. Its synthetic acceptance
fixture checks exact payload-byte hashes, channel binding, and integer state
receipt hashes. It emits no market data and cannot feed the dimensionless
physical ratio solver. It does not authenticate Hyperliquid, replay ASTRAEA's
state algorithm, or prove a scientific result. Live integration is blocked on a
safe, shareable ASTRAEA export boundary. No trading path or visual model changes.

## Contract

Each record contains id, scope (same corrected physical quantities and applicable assumptions), numerator, denominator, value/u/scale (canonical nonnegative integer strings; positive value and scale), uncertainty_kind, source HTTPS, source locator, and declared lineage tags. It represents a conditional closed interval [(value-k*u):scale, (value+k*u):scale] for a positive dimensionless ratio. The uncertainty label preserves whether u is a standard uncertainty, probable error, or synthetic bound; the engine does not assign probability semantics. Scientific arithmetic accepts integers only. Path bounds stay as integer edge factors; comparisons cross-multiply integers, and reports round outward to a caller-selected integer scale (default 10^18). It emits no decimal or quotient value. A nonpositive lower bound is rejected, not clipped. Scope matching is explicit and must be curated; source verification is not automatic. Lineage tags flag shared inputs, not prove independence. A statistical standard uncertainty is not a guaranteed bound or a simultaneous confidence region.

For X/Y <= U and X/Y >= L, directed constraints use integer-scaled upper and inverse-lower edges. Floyd-Warshall compares path products by integer cross-multiplication; it stores only original integer edges and their paths. A cycle is rejected when its integer-factor product is strictly below its integer-scale product. The certificate verifier recomputes both products from source records. Reverse paths provide outward-rounded integer lower and upper bounds at the requested scale. Disconnected ratios return null. Diagnosis returns one inclusion-minimal conflict and all maximum-cardinality compatible subsets (at most 16 records per scope). These subsets are NOT a finding of experimental error and must not be interpreted as statistically preferred estimates.

## Real acceptance case

Eight published optical clock ratios from four publications, checked against the NIST-hosted BACON 2021 author article and its independent Metrologia table, the versioned BACON 2025 arXiv text, and the PTB and China v1 abstracts. Versioned links and exact locators are in optical_clocks.json. BACON 2021 and 2026 share institutional lineage; cross-campaign covariance is unavailable. PTB and China are preprints. With k=2, all eight are inconsistent; the unique maximum subset has six records across 256 subsets, excluding BACON21-AS and BACON21-YS; the same set holds for k=2..9. For retained records, the Al27+/Sr87 outward interval (scale 10^19) is 26117014317814627052 .. 26117014317814627217, width 165 versus 232 using direct intervals. Held-out reconstruction at k=3 using only BACON26-AY and CHINA26-YS is 26117014317814626522 .. 26117014317814627368. Known discrepancies are reported by the BACON authors; no priority claim is made. An interval method is not a replacement for least-squares or Bayesian adjustment with covariance (see Margolis et al., Metrologia 61 035005, https://eprintspublications.npl.co.uk/10064/). Scientific advantage versus the strongest existing method is not established.

## Limits

Only positive pairwise ratio constraints, manually curated sources and explicit common scope. Not general polynomial/causal/probabilistic scientific inference; no automatic semantic extraction or statistical covariance handling. Inference is conditional on intervals and invariance assumptions. No proof of discrete physical reality, Great Comma or new physics. Bounded exhaustive search is exponential; next step scalable conflict enumeration and source/assumption registry.
