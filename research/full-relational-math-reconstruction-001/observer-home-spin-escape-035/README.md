# Observer 035 — conditional agreement is not truth

Frozen protocol cf709b7202fe32b8c24db80b1fbf30cbffa7aca3 and code b0767b0be0d91ed2b00de559033c8ccd15fe6ce3 preceded CSV retrieval and experiment in this cycle. See PROTOCOL.md and SOURCE.json. Known public archive, retrospective; not a blinded prospective preregistration. Exact connector-fetched source executed in V8. 344 counted assertions (including 168 independent small-catalogue objective comparisons), 48 generated catalogues; training objective replay and 75 fold/budget/policy combinations additional. No clean Node CLI or independent CI acceptance yet.

Primary held-out budget = 2 equal-cost measurements. Every row appears in test exactly once, five fits of 120 training rows and 30 held-out. All labels and observations are archival; simulated acquisition and illustrative cost. No live experiment.

| Policy | Correct | Wrong | Ambiguous | Outside support | Mean queries |
| --- | ---: | ---: | ---: | ---: | ---: |
| exact adaptive | 118 | 4 | 24 | 4 | 1.38 |
| best fixed order | 116 | 2 | 30 | 2 | 1.28 |
| greedy impurity | 122 | 3 | 23 | 2 | 1.2866666666666666 |

Negative outcome: exact training dominance holds but does not transfer to held-out dominance. Greedy is better on correct count, errors and mean cost in this primary comparison. The exact policy maximizes empirical training coverage, NOT out-of-sample accuracy. Full results (budgets 0–4) preserved, no post-test tuning. Exact 034 finite known-model guarantees do not survive an omitted hypothesis.

Independent full-feature support audit over all 150 held-out records: 88 correct consensus, 1 wrong consensus, 11 mixed-label ambiguity, 50 outside support. For adaptive budget 2, three of four wrong labels conflict with later complete readings; one remains consistent with every measured feature in the training support despite being wrong against the archive label. No amount of repeating those four binned measurements separates that omitted world from the available hypotheses. The label is external to the policy, not an infallible metaphysical ground truth. If more diverse independent evidence is needed, request it; never automatically declare a cause or add a new model solely because support emptied. Quantization, empirical sample limits and actual measurement errors must be considered in a subsequent independently frozen refinement.

Two separate statuses are mandatory: CONDITIONAL consensus in the currently declared catalogue versus externally VERIFIED label. Also retain AMBIGUOUS, MODEL_OUTSIDE_SUPPORT, UNKNOWN_READING; numerical zero is a valid observation, never a placeholder. This module is a static experiment, not an authenticated runtime evidence ledger and not a production decision authority. No ontology, runtime, financial or instrument changes.

Reproduce: obtain exact blob 6bdc84d818617747b6882ce6ef384c2f92bafcd5 from the source repository (Git blob SHA-1 over raw bytes verified by CLI), run `node boundary_challenge.js iris.csv > reproduced.json` and compare pooled/full_audit and per-fold stats with boundary_report.json, per-record ledgers with heldout_ledger.json. CLI also emits training trees. `node boundary_challenge.js selftest` runs constructed tests. The compact ledger records 2250 held-out decisions (150 rows x 5 budgets x 3 policies); these are repeated comparisons, not 2250 independent samples. Full-feature audit costs are not included in policy acquisition costs.

Next research gate: freeze a model-refinement and external challenge rule on a separate validation set before evaluating it on an untouched test set. Compare calibrated uncertainty, cost, coverage and wrong-consensus rate against strong classical baselines; preserve out-of-support and in-support failure mechanisms separately. Do not select improved results on this test archive and call them independent evidence.
