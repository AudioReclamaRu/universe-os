# Observer home-spin escape 008 — external operational state channel

A retrospective, read-only replay on two existing operational journal excerpts. The experiment tests the binary outcome of a known cooldown gate, not price prediction, trading edge, or a new physical law. Source copies were accessible in the research library; original host provenance and completeness remain unverified. Raw logs and instrument identifiers are not committed.

## Observation contract

At each entry, freeze a prediction using only earlier processed events. The additional channel is an explicit state-transition announcement for the same instrument, strictly earlier than entry and within its stated duration. A matching subsequent bridge result supplies the outcome. Same-instrument overlapping entries or unmatched results fail closed; unfinished attempts remain unresolved. No active observed announcement is treated as a negative prediction, not proof of absent state. Equal-timestamp declarations are excluded. This assumes one date per log, monotone tracked timestamps and unambiguous per-instrument pairing; expiry/restart/reset semantics need longer logs.

## Results (aggregate only)

| Archived excerpt | Completed | Unresolved | Always negative | Global persistence | Instrument persistence | State channel |
|---|---:|---:|---:|---:|---:|---:|
| A (negative control) | 64 | 0 | 64 | 64 | 64 | 64 |
| B | 31 | 1 | 12 | 29 | 29 | 31 |

Excerpt B: 19 positive and 12 negative completed outcomes; two announcements. First attempts after announcements: state channel 2/2; either persistence baseline 0/2. A retrospective cyclic wrong-instrument assignment control scores 25/31 (not a deployable baseline). Coarsened instrument+side representation has 8 unavoidable retrospective errors and two mixed classes; adding observed state yields 0 errors and zero mixed classes. Full intent including quantity and price already has zero witnessed mixed classes, so full-intent insufficiency is not established.

Eight local self-checks passed. A repeated local execution yielded byte-identical aggregate JSON. These excerpts were previously examined; this is exploratory, not a blind holdout. Two correlated state transitions do not establish population accuracy. The known gate is reconstructed, not discovered.

Run locally on authorized read-only copies:
```sh
python operational_observer.py /path/to/authorized/log-a /path/to/authorized/log-b
```
The script emits aggregates and input SHA256 hashes, never raw lines. Keep inputs private. No trading actions, runtime changes, network calls, or bridge dispatch. Independent CI and external qualified synchronized market observations remain outstanding. Do not infer market predictive value from this audit.
