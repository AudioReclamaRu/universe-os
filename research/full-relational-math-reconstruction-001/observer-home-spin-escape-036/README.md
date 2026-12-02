# Observer 036 — model revision with independent calibration and test

Protocol 83499efe50b456022ab35f6707469e8ab859387b and source code 5e14780cebae485613347faa43b1b06da3883d13 committed before retrieval of the historical MASS crabs CSV in this cycle. This is a fixed retrospective split of a known public dataset, not blinded or prospective. No model selection, threshold tuning or refitting after test inspection.

Source: 200 crabs, 5 morphological measurements per crab, external sex label. Four disjoint partitions: 80 train, 40 validation, 40 calibration, 40 test. 61 candidate policies: base exact binned catalogue; 12 standalone kNN/logistic models; 48 conditional extra-measurement policies. Measured costs are illustrative counts, not time or money. Selection uses frozen Brier + 0.005*mean query count objective.

| Test policy | correct point decisions /40 | Brier | mean cost | J | prediction-set coverage | correct singleton | wrong singleton | both | empty |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| base | 33 | 0.11256565 | 2 | 0.12256565 | 38/40 | 33 | 2 | 5 | 0 |
| raw logistic | 37 | 0.06474942 | 5 | 0.08974942 | 35/40 | 35 | 1 | 0 | 4 |
| revision: adaptive logistic ratio t0.8 | 38 | 0.04218809 | 5 | 0.06718809 | 40/40 | 33 | 0 | 7 | 0 |
| best fixed: logistic ratio | 38 | 0.04218809 | 5 | 0.06718809 | 40/40 | 33 | 0 | 7 | 0 |

Critical negative result: the selected adaptive policy tied the fixed ratio model and t1 on validation, winning solely by frozen lexical ID tie-break. All 40 validation and all 40 test cases required the full measurements. It is not adaptive cost superiority; the actual improvement is the representation and probabilistic model relative to the coarse base. Seven test point errors corrected, two newly introduced. No generic claim of observer superiority or uniqueness of ratio representation. Validation base: 7 outside, 9 mixed, 24 pure, 1 wrong pure; test: 5 outside, 10 mixed, 25 pure, zero wrong pure. Outside is not a class label or an identified omitted cause.

Calibration: each policy separately uses rank 37 of 40 true-label nonconformity scores, nominal 90%. Ratio models had q=0.7845484277989763, giving seven two-label test sets and 33 correct singleton sets. The 40/40 empirical set coverage is NOT 100% point accuracy, a guarantee, or external verification of every decision. Exchangeability and transfer to new populations not established. Independent external labels remain outside policy decisions. Full raw logistic showed undercoverage (35/40) and four empty sets; preserve failures. No post-test selection.

13 counted constructed controls, including false consensus, outside, missing vs zero, no extra query on an unchallenged branch, conformal ranks/ties, disjoint partitions. Exact frozen source executed in V8 on connector-retrieved CSV. All 61 validation summaries, four reported policies' calibration and test ledgers, split identities and outcomes stored in revision_report.json. Clean Node CLI and independent CI pending. Reproduce with exact CSV blob f4bc07474de1ce8dcb35dc40be3b9a996420ae06: node revision.js crabs.csv; node revision.js selftest. CLI checks Git blob bytes; recorded V8 run used connector-provided Git blob identity, not independent byte hash. Ratio calculations assume positive CL in source; generic zero-denominator data would fail validation, not be a production-safe general adapter. No live executor, ontology, trading or causal/physical admission.

Next gate: independently frozen experiment with heterogeneous information costs and a truly competitive fixed model; require measured selective improvements or accept the null. Before using on a live coordinator, establish separately authorized read-only evidence collection and external outcome verification.
