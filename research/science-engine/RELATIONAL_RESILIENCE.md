# Relational resilience — exact integer certificates

This module extends the existing positive pairwise-ratio engine, without changing its ledger format, source archive, existing certificate digests, or any visual or trading contour.

For one curated scope, `threshold` finds the first nonnegative integer tolerance multiplier at which all constraints are feasible. The valid domain is limited by the requirement that every lower endpoint remain strictly positive. Within it the interval sets are nested, so binary search is valid. A feasible result carries a positive integer index for every node, checked directly against all original intervals by cross multiplication. If the threshold is positive, a strict-cycle certificate at the preceding integer excludes every smaller value. Infeasible results distinguish exact conflicts, exhaustion of the positive domain, and exhaustion of the caller's search cap. Empty evidence is explicitly NO_EVIDENCE.

The report removes each observation and each declared lineage tag in turn and recomputes the threshold. It records observations, nodes, connected components, cycle rank and lost redundant constraints. Loss of evidence can make a graph trivially compatible; this is not improved accuracy, proof of independence, or a finding of source error. Lineage tags may overlap. The graph cycle rank is a structural diagnostic, not statistical degrees of freedom.

Commands (from repository root):

```sh
node research/science-engine/resilience_cli.mjs test
node research/science-engine/resilience_cli.mjs report research/science-engine/optical_clocks.json 32
node research/science-engine/resilience_cli.mjs certify research/science-engine/optical_clocks.json 32 > resilience-certificate.json
node research/science-engine/resilience_cli.mjs verify research/science-engine/optical_clocks.json resilience-certificate.json
```

The report is bounded to 64 rows, 32 nodes, and 128 lineage tags per scope. The threshold search is logarithmic in the integer search cap; it uses the original closure routine, not exhaustive enumeration of all row subsets. The CLI certificate pins LF-normalized input and executable source hashes and replays the full report. It does not authenticate a publisher or substitute for the existing source archive certificate.

## Pinned optical-clock acceptance

The eight existing ledger records have first feasible integer k=13; at k=12 a strict cycle still excludes feasibility. Removing BACON21 restores compatibility at k=2, removing BACON26 leaves k=13, and deleting the common BACON-laboratories lineage leaves two edges without a redundant cycle. Individual campaigns are compatible at k=1. These are conditional mathematical statements about the existing curated intervals. Cross-campaign covariance and scientific interpretation remain unverified. No new physical phenomenon, statistical significance, prediction skill, or independence of evidence is claimed.

## Pinned Giza acceptance — the same operator, a different evidence structure

The adapter reuses the original archive bridge and requires the pinned registry blob. The sixteen historical sums all have symmetric source-box widths. Five independently recomputed native tolerance grids (0, 1, 13, 14, 32) match the integer solver inputs exactly. The minimum common integer multiplier is 14; the strict-cycle obstruction at 13 and an integer witness at 14 replay against the original archive. Only removal of QC_NE restores k=1; each other single-row removal leaves k=14. The cycle rank changes from 15 to 14 after removing QC_NE; removing the sole common source yields NO_EVIDENCE rather than a successful result. This illustrates portability of the method, not shared physics with atomic clocks. Historical probable errors and optical-clock standard uncertainties are not statistically comparable.

```sh
node research/science-engine/giza_resilience_cli.mjs test giza/registry.json
node research/science-engine/giza_resilience_cli.mjs certify giza/registry.json > giza-resilience-certificate.json
node research/science-engine/giza_resilience_cli.mjs verify giza/registry.json giza-resilience-certificate.json
```

The adapter rejects asymmetric summed uncertainties or blocked rows rather than silently reinterpreting or dropping them. Its certificate binds the original registry, pins, bridge, solver, resilience module, and runner. No new historical data or physical inference is claimed.
