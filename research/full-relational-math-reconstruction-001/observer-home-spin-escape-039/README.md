# Observer 039 — action, inaction, and information loss

Frozen protocol 5aec2a646b132e83d0af0cc9c2d011c50b6e4c14 and core 165d3f9338308e40155d732aa4b4add6758c5780 before source retrieval. Initial Rdatasets CSV returned 404; alternate transport and duplicate audit frozen before complete alternative retrieval and evaluation. Historical UCI Spambase feature archive (https://doi.org/10.24432/C53G6X), public mirror raw blob b6dd6cc2d2288938bb76d12dbe8e639c4ef22862. No actual emails accessed or changed; simulation only. No verified byte equivalence with unavailable R copy or official UCI original. Normalize in source order without removing observations. See SOURCE_AMENDMENT.md and SOURCE.json.

Four row partitions 2000 predictive fit / 1300 empirical law / 600 policy selection / 701 final test. Three independent logistic group classifiers, five fixed bins each, one coherent empirical joint law. Illustrative acquisition costs .04,.08,.16. Terminal DELIVER loss 3 on spam, DELETE loss 12 on nonspam, HOLD loss 1.5 on either label, zero otherwise. DELETE gate is separately supplied simulated authorization, at least two observed groups, and conditional empirical p(spam)>=.98. This gate is not proof of actual risk or production authorization; neither low cost nor predicted benefit may override it. Unknown or unsupported observation leads to HOLD, not an invented class.

Exact finite Bellman planner minimizes conditional expected acquisition + terminal loss over permitted actions. Stop on ties. Independent exhaustive recursion verified all 201 supported partial states for each of five law settings (primary, no authorization, three hold costs), totaling 1005 matched state values; replay matched 16+16+9+9+9=59 comparator-setting expected loss calculations on the empirical law. All comparisons are conditional on that estimated law, not proof of model correctness, asymptotic optimality or novelty over standard decision theory. Complementary XOR sensor control: greedy stops at loss 1.5; two-step exact planner loss .12. 12 counted constructed controls, including authorization and missing/zero distinction. Policy execution reads only requested groups via callbacks.

## Final test, frozen h=1.5

| Policy | Mean total loss | Mean acquisition | HOLD | DELIVER spam | DELETE nonspam |
| --- | ---: | ---: | ---: | ---: | ---: |
| Always HOLD / ignore inaction loss |1.500000|0|701|0|0|
| No measurement |1.232525|0|0|288|0|
| Best fixed / all groups |.744337|.28|123|27|5|
| Best fixed order with optimal stop |.646619|.154465|100|53|3|
| Exact (global validation winner) |.637461|.173124|91|43|5|
| Greedy one-step |.624907|.139173|85|59|3|
| Exact, no DELETE authorization |.862083|.096034|242|58|0|

Exact wins selection (.643600), but greedy has lower held-out loss (.624907 vs .637461); no post-test selection, no universal advantage. Exact reduces total loss 14.36% versus full measurement with equal terminal mean loss in this sample, and paired exact vs fixed: 477 better, 16 worse, 208 equal; vs order: 167 better, 258 worse, 276 equal. These are descriptive repeated comparisons, not statistical independence. The strongest comparator is not full measurement; compare against greedy and optimal fixed order.

Critical adverse outcome: exact simulated 170 DELETE actions, 5 nonspam; 5/170=2.94% observed error, while mean estimated nonspam probability .62745% and per-action empirical model threshold <=2%. The estimated probability gate is NOT a certified real-world risk bound. Disabling authorization yields zero deletions by construction and higher loss in this particular synthetic loss model. Never interpret this tradeoff as permission to relax authorization. Always HOLD minimizes the model with h=0, but when scored with h=1.5 incurs 1.5 loss. Sensitivity h=.5: exact .482397 versus validation-selected fixed .472953; h=3 exact .790243 vs fixed .939058. Different hold losses describe different hypothetical decision problems; do not compare across them as a measured actual loss reduction.

## Duplicate-feature audit and evidence quality

4207 distinct feature signatures in 4601 rows, 183 repeated signatures (577 rows), 3 conflicting-label signatures (6 rows). 75/701 final test rows exactly match a feature signature from a prior partition (fit/law/selection). This is a material limitation of the frozen row split. No rows removed or split retried after outcome inspection. Post hoc descriptive stratification of the existing decisions (not a new independent test, no retraining): for 626 rows without exact prior signature match, exact .674409, greedy .649329, best order .674633, full .783195. Exact advantage vs order nearly vanishes; greedy remains better. On 75 matching rows exact .329067, greedy .421067. Distinct feature vectors do not establish independent senders/campaigns; UCI documents collection-specific indicators. Future research must use grouped signature/sender-aware separation where available, and real task costs before operational interpretation.

Full selection/sensitivity summaries, empirical law counts, model parameters and 9814 primary/sensitivity ledger rows preserved. Readback audit independently recomputed 84989 counted consistency assertions over identities, observed bins, gates, scores, risk summaries and losses; repeated checks/rows are not independent statistical evidence. It verifies artifact consistency, not fresh execution or external correctness. Exact frozen core executed in V8 on connector-fetched source, server-reported Git blob identities; no independent raw byte hash in that run. Reproduce using exact raw blob: node reproduce.js spambase.data > reproduced.json. Wrapper checks raw, normalized and code Git blob bytes; added after experiment only for transport. The original CSV CLI hash target is no longer appropriate after source amendment, use wrapper. Independent clean Node CLI and CI still pending.

Next gate: model uncertainty for irreversible actions vs reversible information acquisition, and independent external outcome verification; do not substitute a probability score for actual permission or proof. No live MegaBrain change, no ontology, financial, causal or physical claim.
