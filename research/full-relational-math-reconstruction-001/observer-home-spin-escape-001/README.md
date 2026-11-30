# Observer home-spin escape 001

Exploratory computational audit of immutable Phase 02 archive at parent 402ffcf51de6c2dd9e3c6d7993a62d63968da1b6; source Git blob 950d997fdb98c3fc461599f54b2f8081d05ddf38. This is not a claim about physical spin, natural measurements, maximal ontology, or prospective discovery.

## Operational definition

For a fixed record set, a home observer is a declared projection H. Its equivalence classes consist of records with equal H. A second observer distinguishes records beyond H precisely when a witnessed pair shares H but differs under the second projection. No deterministic function of H alone can distinguish that pair. This is relative to H, not to all conceivable observers; if raw records are themselves identical no computational transformation can distinguish them without new information.

Here H records the sampling step, first event time and unordered multiset of the first k-1 inter-event gaps. It is an intentionally specified coarse observer, not a claim that the historical runtime used this exact projection. The comparison observer augments H with the normalized signed cumulative compensation C_j=(n*sum(g_1..g_j)-j*sum(g))/sum(g), for j=1..n-1. C_j is invariant to uniform time scaling and translation of event times; it retains order. Together with H it is exactly equivalent to the chronological prefix; it is not an independent sensor. The input is the pre-existing archived first-event time series, not a generated example. Each k in 3..11 is reported (all usable nontrivial prefix sizes); the next gap is excluded from all features. Exact half-time-unit integer ticks avoid floating-point equality. Pair counts show information loss and residual ambiguity, not statistical independence or causal effects. Candidate split pairs are not evidence of physical mechanisms.

## Predictive falsifier

For each prefix, the next gap is held out. Leave one amplitude group out, predict only when all matching training rows agree; otherwise abstain. Report coverage and correctness for each observer plus common predictions. This is an exploratory archive replay; amplitude folds are not independent natural samples, and the archive was inspected when designing the experiment. No prospective validation or claim of improved accuracy is made. An identical chronological prefix with differing next gap is a witness that this observation channel remains insufficient for that target.

## Reproduction

Run `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-001/observer_escape.js` from checkout. The command verifies the immutable source Git blob and executes unit tests. Stdout is a deterministic JSON report. `archive_replay.json` records the same algorithm executed in a JS isolate against the GitHub-returned text; full checkout/CI is a separate gate. No legacy runtime or files modified. PR-02/05/07/08/13/15: declared perspectives, explicit equivalence boundaries, preserved traces, computational-vs-physical distinction, raw provenance, and explicit unresolved classes. No new ontology classes introduced.

## Next discriminating test

Freeze observer definitions, prefix and scoring protocol before independently acquiring new traces. Compare matched coverage and target error against ordered-prefix and parameter-aware baselines. If both chronological traces are identical but targets differ, report ontology/observation insufficiency; do not guess hidden states. Preserve failed controls. Physical and Giza/ASTRAEA cross-domain confirmation remains not evaluable until appropriate primary traces are available.
