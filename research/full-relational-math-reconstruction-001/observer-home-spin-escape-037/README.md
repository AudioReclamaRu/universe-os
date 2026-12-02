# Observer 037 — cost-sensitive value of future evidence

Protocol frozen at 9eaeffce3210d4d093e1cda9c0b5b9ab6efba7ab; core frozen at df4dcf99b53a6120f065262fabc66d919599baea. Original CSV unavailable (HTTP 404 twice); source transport amended before full alternative archive retrieval and evaluation. See SOURCE_AMENDMENT.md and SOURCE.json. OpenML Vehicle ARFF blob f981ad9060e137872cb6a8f265c2a7eea8987c1c, 846 rows, 18 measurements, four class labels. Preserve source row/column order; normalized CSV blob f524df981cc3071d6ff19de1883fb028ca624867. No claim of byte equivalence with unavailable R CSV. Related views of four model vehicles may appear across partitions; this is not a group/vehicle-level holdout. Known public archive, retrospective.

Disjoint partitions 400 predictive fit / 150 value learning / 150 policy selection / 146 final test. Eight common logistic mask predictors, 47 policies (8 fixed masks, 36 confidence-order, 3 learned-value variants). Group costs 1,2,4 are illustrative, not actual sensing expenses. Primary objective J = multiclass Brier + .02*cost; threshold and grid fixed. No post-test selection.

| Selected strategy | Correct /146 | Brier | Mean cost | J |
| --- | ---: | ---: | ---: | ---: |
| Fixed full | 109 | .3642600442 | 7 | .5042600442 |
| Confidence order | 109 | .3944243153 | 4.6575342466 | .4875750002 |
| Value k80 | 104 | .4115880296 | 3 | .4715880296 |
| Fixed mask 3 (global validation winner) | 104 | .4115880296 | 3 | .4715880296 |
| Zero measurements | 41 | .7501796233 | 0 | .7501796233 |

The value policy tied the best fixed mask exactly on validation and on every final test record; the fixed policy was selected globally by the frozen ID tie-break. All 146 final masks were 3. Do not claim adaptive superiority, nor accuracy-preserving savings versus full observation. The confidence baseline retained the full model point-accuracy count (not necessarily identical point decisions), at lower mean cost. Learned value vs selected confidence comparator: mean paired delta J -0.01598697; better 63, worse 47, equal 36, descriptive only.

Selected value policy: 292 group acquisitions, all selected by strictly positive predicted net gain. Estimated gross Brier reduction 53.262229, realized 49.434373, realized net 40.674373 (sum across acquisitions). 87/292 realized net-negative despite expected-positive decision (29.79%). This is not proof of bad conditional expectations on each such case; realized single-case improvement is random/heterogeneous, and even a calibrated expectation can incur losses. No guarantee about unchosen actions. Estimated vs observed gross average per acquisition .1824 vs .1693. Net improvement is aggregate on this split. More information is neither always necessary nor guaranteed to improve a learned predictor's realized loss. An optimal finite known-model decision result from 034 does not prove a learned myopic rule optimal.

15 counted constructed controls; full exact connector-fetched core executed in V8. Full report preserves all validation metrics, parameters, paired comparisons, and per-record traces for five unique final policies (730 policy-row outcomes, repeated comparisons). Raw archive connector Git identity, normalized server Git blob; raw bytes not independently hashed in V8. Full clean Node CLI and independent CI pending. No new physical measurements, live executor, trading, causal or ontology admission.

Reproduce: obtain the exact ARFF blob and run node reproduce.js vehicle.arff > reproduced.json. The wrapper checks raw and normalized Git blob hashes and both frozen JS blobs, then invokes the unchanged algorithm. The original core CLI was written for raw CSV; its hash check targets the original SOURCE.json design, so after transport amendment use reproduce.js, not the original CSV CLI. The wrapper was authored after the experiment to address transport only and is not included in the 15 counted tests.

Next scientific gate: value uncertainty and conservative acquisition with sequential/horizon-aware comparisons. Distinguish loss reduction, actual cost, and evidence needed to revise the value model. For MegaBrain a separate preregistered read-only measurement/verification experiment must establish real costs and authorized actions; no operational result claimed here.
