# Observer 038 — uncertainty in the value of future evidence

Protocol frozen at d9c99dceeccf318041dc0bfc4d3da54f3d90fada; executable frozen at 716d98316c1cc1cbd70b4ed47facc9b1a83b38a6 before archive retrieval. Historical public MASS biopsy benchmark, not blinded or prospective. This experiment evaluates acquisition policies, NOT medical diagnosis, treatment, clinical effectiveness or live deployment. Source blob 75aa9e84cff11503a8fced0cf74dcf54618ec10b. 699 original rows (458 benign, 241 malignant); 16 incomplete rows excluded (14 benign, 2 malignant); 683 complete cases. Selection bias possible. Equal specimen IDs grouped to prevent direct ID leakage. This does not establish biological independence of distinct IDs.

Five disjoint partitions (rows/groups): fit 274/252; value learning 136/126; calibration 100/94; selection 90/79; final test 83/79. All 51 candidate policies evaluated on selection; fixed predictors for all policies. Costs 1,2,4 are illustrative; J = binary Brier + .02*cost. Global selection winner was confidence_012_t0.9, NOT the post-hoc best test score. The latter is reported descriptively, not selected for deployment.

| Frozen role | correct/83 | Brier | mean cost | J | net-negative steps / steps | rows with any net-negative step |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| global / confidence |77|.06511390|1.602410|.09716209|16/102|12|
| best fixed mask 1 |77|.05468749|1|.07468749|5/83|5|
| expected gain k15 |76|.05939012|1.096386|.08131783|8/87|7|
| risk k40 beta .25 |77|.05468749|1|.07468749|5/83|5|
| simultaneous lower prediction bound |55|.22430732|0|.22430732|0/0 (undefined rate)|0|
| all groups |77|.06446987|7|.20446987|162/249|83|
| zero groups |55|.22430732|0|.22430732|0/0 (undefined rate)|0|

Risk penalty policy ties fixed mask 1 on every test record; expected gain is worse than that baseline in aggregate J. No adaptive superiority established. The global validation-selected confidence rule is worse on test than the separately validation-selected fixed rule. No post-test change. Risk heuristic is not an interval for the expected gain.

Primary calibrated bound: fixed k40, 90% nominal, maximum residual over all 12 potential acquisition edges and all rows of each group. Calibration rank 86 of 94, q=0.45555117455662697. Calibration covered 86/94 groups and 92/100 rows. Final held-out coverage: 70/79 groups (88.61%), 74/83 rows (89.16%), 974/996 individual edges (97.79%). Groupwise simultaneous coverage is the relevant predeclared quantity, not edge coverage; observed coverage slightly below nominal is not a demonstrated violation of the marginal finite-sample rank guarantee. Group exchangeability is unverified. No conditional or per-step guarantee, no confidence interval for the expected value. Audit uses all hidden features and labels externally after decisions; its costs excluded from operational policy objective.

The bound policy requested zero measurements on ALL 83 test rows. Thus selected-edge violation rate is undefined, not evidence of zero risk. Its J is .22430732 versus .07468749 for fixed mask 1. This is a counterexample to the practical usefulness of requiring a positive simultaneous lower prediction bound on every realized gain. This criterion is far stronger than requiring positive expected net benefit. It does NOT prove that safety constraints are unnecessary, that all conservative rules fail, or that unobserved evidence must be acquired regardless of cost. The next gate should distinguish irreversible action risk, reversible acquisition costs, uncertainty in an estimated conditional mean, and risk of inaction. A prospective live read-only experiment would need independently measured actual costs and verification; none performed here.

15 counted constructed controls executed in V8. Frozen source read from GitHub and executed; report includes all 51 selection summaries, seven final policy ledgers, all calibration/test 12-edge audits and model parameters. Reproduce: obtain exact CSV blob and run node uncertainty.js biopsy.csv > reproduced.json. CLI verifies source Git blob bytes; in recorded V8 run connector supplied source identity, not independent local byte hash. Full clean Node CLI and independent CI pending. No new physical measurement, causal claim, clinical validity, trading, live coordinator or ontology change.
