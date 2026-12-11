# TABAK Science Engine 0.1.0

A bounded first executable core for UNIVERSE OS / Relation Skeleton / Observation. Not a new physics theory. Existing simulation unchanged.

## Run (Node.js 18+, no third-party packages)

```sh
node research/science-engine/cli.mjs test
node research/science-engine/cli.mjs audit
node research/science-engine/cli.mjs audit ledger.json 3
node research/science-engine/cli.mjs append ledger.json record.json
```

Copy optical_clocks.json or start ledger.json with [] before append. Single writer only; append stores even inconsistent evidence and reports conflicts, never silently discards it. Keep input under version control. The pure Engine cache invalidates only the modified physical scope within a running process; CLI restarts recompute from ledger. No scheduled ingestion, no live deployment.

## Contract

Each record contains id, scope (same corrected physical quantities and applicable assumptions), numerator, denominator, value/u/scale (canonical nonnegative integer strings; positive value and scale), source HTTPS, source locator, and declared lineage tags. It represents the closed interval [(value-k*u):scale, (value+k*u):scale] for a positive ratio. All products/comparisons use BigInt pairs, reducing by gcd. No floats in scientific arithmetic. A nonpositive lower bound is rejected, not clipped. Scope matching is explicit and must be curated; source verification is not automatic. Lineage tags flag shared inputs, not prove independence. A statistical standard uncertainty is not a guaranteed bound or a simultaneous confidence region.

For X/Y <= U and X/Y >= L, directed constraints Y->X with U and X->Y with reciprocal L. Multiplicative Floyd-Warshall computes tight upper bounds. A cycle product strictly below 1 is an exact infeasibility certificate; the accompanying verification routine independently checks its original edges. For feasible positive-ratio networks, equivalence to additive difference constraints under log proves completeness (no logarithms computed). Reciprocal reverse path gives the tight lower bound. Disconnected ratios return null. Every bound includes source-edge paths. Diagnosis returns one inclusion-minimal conflict and all maximum-cardinality compatible subsets (at most 16 records per scope). These subsets are NOT a finding of experimental error and must not be interpreted as statistically preferred estimates.

## Real acceptance case

Eight published optical clock ratios from four publications, checked in this session against the BACON 2021 author results, BACON 2026 preprint Eq. 1, PTB preprint abstract (mirror) and Chinese preprint abstract. DOI/links in optical_clocks.json. BACON 2021 and 2026 share institutional lineage; cross-campaign covariance unavailable. PTB and China are preprints. With k=2, all eight inconsistent; unique maximum subset of six across 256 subsets, excluding BACON21-AS and BACON21-YS; same for k=2..9. For retained records Al27+/Sr87 outward interval (scale 10^19): 26117014317814627052 .. 26117014317814627217, width 165 vs 232 using direct intervals. Held-out reconstruction at k=3 using only BACON26-AY and CHINA26-YS: 26117014317814626522 .. 26117014317814627368. Known discrepancies reported by BACON authors; no priority claim. An interval method is not a replacement for least-squares or Bayesian adjustment with covariance (see Margolis et al., Metrologia 61 035005, https://eprintspublications.npl.co.uk/10064/). Scientific advantage versus the strongest existing method not established.

## Limits

Only positive pairwise ratio constraints, manually curated sources and explicit common scope. Not general polynomial/causal/probabilistic scientific inference; no automatic semantic extraction or statistical covariance handling. Inference is conditional on intervals and invariance assumptions. No proof of discrete physical reality, Great Comma or new physics. Bounded exhaustive search is exponential; next step scalable conflict enumeration and source/assumption registry.
