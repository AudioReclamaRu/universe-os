# TABAK Science Engine 0.2.0

A bounded first executable core for UNIVERSE OS / Relation Skeleton / Observation. Not a new physics theory. Existing simulation unchanged.

## Run (Node.js 18+, no third-party packages)

```sh
node research/science-engine/cli.mjs test
node research/science-engine/cli.mjs audit
node research/science-engine/cli.mjs audit ledger.json 3 1000000000000000000
node research/science-engine/cli.mjs certify research/science-engine/optical_clocks.json research/science-engine/optical_clocks_certificate.json 2 10000000000000000000 research/science-engine/optical_clocks_source_manifest.json
node research/science-engine/cli.mjs verify research/science-engine/optical_clocks.json research/science-engine/optical_clocks_certificate.json research/science-engine/optical_clocks_source_manifest.json
node research/science-engine/reproducibility_cli.mjs
node research/science-engine/source_cli.mjs test
node research/science-engine/source_cli.mjs check-manifest research/science-engine/optical_clocks.json research/science-engine/optical_clocks_source_manifest.json
node research/science-engine/source_cli.mjs verify research/science-engine/optical_clocks.json research/science-engine/optical_clocks_source_manifest.json PATH_TO_SOURCE_ARCHIVES
node research/science-engine/cli.mjs append ledger.json record.json
node research/science-engine/astraea_cli.mjs test
node research/science-engine/pliability_cli.mjs test
node research/science-engine/pliability_cli.mjs certificate
node research/science-engine/starship_cli.mjs test
```

Copy optical_clocks.json or start ledger.json with [] before append. Single writer only; append stores even inconsistent evidence and reports conflicts, never silently discards it. Keep input under version control. The pure Engine cache invalidates only the modified physical scope within a running process; CLI restarts recompute from ledger. No scheduled ingestion, no live deployment.

## Reproducible computational certificate

`certify` binds the LF-normalized UTF-8 text of the ledger, `engine.mjs`,
`cli.mjs`, source manifest, and source validator, along with integer tolerance
`k`, integer output scale, and deterministic audit result in a SHA-256
certificate. The source manifest itself binds the exact binary source PDFs by
byte length and SHA-256. `verify` checks those hashes, validates the manifest
against the ledger, reruns the audit, and compares the complete result.
Changing logical ledger content, executable source, source manifest, validator,
parameters, or result makes verification fail. LF and CRLF line endings are
normalized so Windows and Linux checkouts produce the same certificate. The checked-in
`optical_clocks_certificate.json` is regenerated with the command above and
replayed in CI. It stores findings and proof paths, not a second copy of the
input ledger or the cited publications. No execution timestamp or local
absolute path is included, so identical inputs and source bytes yield identical
certificate bytes.

`optical_clocks_source_manifest.json` maps each of the eight ledger records to
one versioned primary publication and pins the original PDF's exact byte length
and SHA-256. `check-manifest` verifies complete one-to-one record coverage and
the source URLs without network access. `verify` additionally checks locally
retrieved PDF files (including their PDF signature); it does not download them.
The PDFs themselves stay with the original publishers and are not copied into
this repository. CI checks the manifest mapping and its hash in the audit
certificate; local source replay checks the four archived files.

This establishes computational replay for the pinned ledger and code, and
content-addressed replay for the four local primary-source archives. A hash
confirms file identity, not scientific interpretation. The record locators were
reviewed against the pinned versions, but this certificate does not evaluate
the publications' statistical models or resolve cross-campaign covariance.
All scientific ratios, bounds, and certificate products remain integer-scaled.
JSON counts are safe integers; quotient values and fractional representations
are not emitted.

## ASTRAEA and Giza Lab

ASTRAEA is the primary observation contour; TABAK provides integer arithmetic and
replayable certificates. Giza Lab remains a test bench for synthetic/replay
fixtures, provenance gates, typed absence, and negative controls. The local Giza
Lab database is not copied or duplicated. The public Phase B archive used by the
existing acceptance bridge remains a pinned external test source.

The publicly checked adapter is synthetic-only. It mirrors the active
ASTRAEA receipt boundary: a normalized six-field integer slot projection plus
the existing feature-output SHA-256. It emits canonical integer indices and
hashes only. A shared golden vector is checked across Python and JavaScript
canonicalizers. The receipt does not hash raw WebSocket bytes, authenticate the
upstream source, replay ASTRAEA's feature model, or establish a scientific
claim. The active runtime hook is opt-in and does not change market records,
decision logic, orders, or the visual model. Receipts stay outside TABAK's
dimensionless physical ratio solver.

## STARSHIP envelope and Uho forecast candidates

`starship.mjs` defines a replayable integer-only envelope for cross-project
receipts. The Uho adapter reads the existing `news_forecast.py` JSON shape
(`generated` plus `events`) without executing or changing that producer. It
keeps only UTC day, four unit-interval ratios represented as integer
basis-points, and hashes of the exact forecast snapshot, producer source,
event ID, and event contents. It does not copy titles, summaries, triggers, or
an information database into TABAK.

Run `node research/science-engine/starship_cli.mjs capture UHO_FORECAST.json
E:/path/to/news_forecast.py` to print a certificate batch, then save that output
as a certificate artifact. Replay it with
`node research/science-engine/starship_cli.mjs verify UHO_FORECAST.json
E:/path/to/news_forecast.py CERTIFICATE.json`. The verifier checks the same
source snapshot and producer bytes; changing either invalidates the batch.
Only integer strings appear in certificate fields. Decimal input is converted
exactly to a 10,000-point integer scale; values that would require rounding are
rejected.

Uho events remain unscored `ASTRAEA_SHADOW_ONLY` candidates. The current
producer uses prewritten scheduled and building-event lists, and the adapter
has no original evidence locator or operational event criterion. Its output
does not attest that a forecast is true, demonstrate market edge, or enter a
trading decision path. Those blockers must be cleared with source-linked,
time-stamped outcomes and falsification before any strategy claim.

## Uho temporal forecast evaluation

`news_evaluation.mjs` evaluates one narrow, observable claim: the next day's
number of unique Uho feed records in each explicitly supplied category. It
compares a seven-day seasonal lag with a seven-day trailing mean on chronological
holdout days. It does not predict the text or direction of an unexpected story.
The outcome unit is a recorded feed article, not all real-world news; scanner
health is not attested by `events.jsonl`, so an empty day is rejected rather
than scored as zero.

The evaluator uses only exact `source_publish_time` and `ingestion_time` rows,
deduplicates with Uho's existing event hash, excludes records without those
fields, and makes each historical day's count available only if it was
ingested before that UTC day closed. A forecast origin cannot use records
ingested later. Outcome days must be complete through the following UTC
midnight. Category taxonomy, dates, and as-of time are explicit inputs.
The v2 forecast and certificate emit whole article counts and absolute-error
sums as nonnegative integer strings. The seven-day mean is rounded half-up to a
whole article using integer arithmetic; no fractional article scale or
floating-point value is emitted. The evaluator reports exact error sums and
sample counts rather than a fractional mean score. Story text is never emitted.

```sh
node research/science-engine/news_evaluation_cli.mjs test
node research/science-engine/news_evaluation_cli.mjs evaluate EVENTS.jsonl 2026-12-06 2026-12-11 2026-12-12T10:00:00Z biotech,crypto,ecology,finance,geopolitics,other,physics,space,tech UHO_PRODUCER.py EVALUATION.json
node research/science-engine/news_evaluation_cli.mjs forecast EVENTS.jsonl 2026-12-13 2026-12-19 2026-12-12T10:00:00Z biotech,crypto,ecology,finance,geopolitics,other,physics,space,tech UHO_PRODUCER.py FORECAST.json
node research/science-engine/news_evaluation_cli.mjs verify-evaluation EVENTS.jsonl UHO_PRODUCER.py EVALUATION.json
node research/science-engine/news_evaluation_cli.mjs verify-forecast EVENTS.jsonl UHO_PRODUCER.py FORECAST.json
node research/science-engine/news_evaluation_cli.mjs score-forecast EVENTS.jsonl UHO_PRODUCER.py FORECAST.json 2026-12-20T00:00:00Z SCORE.json
node research/science-engine/news_evaluation_cli.mjs verify-forecast-score EVENTS.jsonl UHO_PRODUCER.py FORECAST.json SCORE.json 2026-12-20T00:00:00Z
```

Evaluation certificates bind the normalized append-only event-log prefix,
including its row count, producer source, evaluator, runner, parameters,
aggregate errors, and input-quality counts. Appending new Uho events does not
invalidate an older certificate; changing or deleting any certified prefix
record does. This preserves replay against the owning log without copying the
event database into TABAK.

`score-forecast` settles the registered forecast against unique Uho records
published and ingested before each target day's UTC close. It requires the full
outcome window, reports whole-count absolute errors, and compares the forecast
with the seven-day seasonal lag only for days whose matching historical day was
already complete at the forecast origin. The score certificate binds both the
forecast hash and the append-only outcome-log prefix. Scanner-health coverage
is currently reported as unattested, so this score alone is not evidence of
real-world news prediction skill.

## Uho timestamp and hash provenance

`news_provenance.mjs` emits an integer-count certificate over an append-only
prefix of the owning Uho event log. It checks the declared publication-time
precision (`second`) against the millisecond timestamp, separates explicit
UTC `Z` ingestion times from legacy timezone-naive times treated as UTC, and
replays the two known Uho MD5 deduplication formulas. It also binds hashes of
the supplied local producer sources, evaluator, and runner. The certificate
contains no event titles, story text, or source URLs.

This verifies field formats and known hash formulas, not publisher identity or
the historical producer version for each row. Rows with missing publication
precision are not treated as second-precision records; naive ingestion times
remain a separate legacy class and cannot support the strict UTC subset.
Source MD5 values are deduplication keys, not content-integrity hashes.

## Uho specific-news forecasts

`specific_news.mjs` records binary story-level claims with an explicit UTC
deadline, positive/negative/indeterminate resolution rules, source locators,
and a probability stored as an integer from 0 to 10,000. The scale is
dimensionless; certificates contain no floating-point values or fractional
probabilities. Each source locator records retrieval time and, when captured,
a SHA-256 with its scope (`HTTP_RESPONSE_BODY_BYTES` or
`EXTRACTED_TEXT_UTF8_BYTES`); otherwise its scope is `NOT_CAPTURED`. A supplied
hash does not authenticate the publisher or prove the underlying page was
captured correctly. Source payloads stay local and are not copied into the
public repository; this creates no second event database.

After the deadline, `score` records a source URL and SHA-256 supplied for the
adjudicated outcome and computes the squared Brier error with integer
arithmetic. Aggregation replays score arithmetic even if a score has been
tampered with and re-hashed. `INDETERMINATE` is kept separate from a miss. The
default 5,000 reference is a neutral coin-flip baseline, not a learned base
rate; a score against it cannot establish calibration or predictive skill.
Outcomes require human source review and are not authenticated by the hash
alone.

```sh
node research/science-engine/specific_news_cli.mjs test
node research/science-engine/specific_news_cli.mjs forecast INPUT.json FORECAST.json
node research/science-engine/specific_news_cli.mjs verify-forecast FORECAST.json
node research/science-engine/specific_news_cli.mjs score FORECAST.json OUTCOME.json SCORE.json
node research/science-engine/specific_news_cli.mjs verify-score FORECAST.json OUTCOME.json SCORE.json
node research/science-engine/specific_news_cli.mjs aggregate SCORES.jsonl AGGREGATE.json
node research/science-engine/specific_news_cli.mjs verify-aggregate SCORES.jsonl AGGREGATE.json
```

Forecasts labeled
`EXPECTED_FOLLOW_UP_NOT_UNEXPECTED_NEWS` test whether a published promise is
followed up; they do not establish discovery of an unexpected story. A
pre-registered event forecast remains pending until its deadline and must be
scored against the declared criterion before it can enter a comparative result.

## Uho consequence chains

`news_consequences.mjs` binds a pending parent event forecast to one or more
conditional consequence chains. Each chain records its trigger, proposed
mechanism, evidence class, observable signals, falsifiers, confounders, and
either a separately replayable child forecast or an explicit
`NOT_SCOREABLE` blocker. Source locators and their retrieval times are checked
against registration time. Parent and child forecast hashes bind the chain to
the exact forecasts in the owning Uho output directory.

The certificate distinguishes a source fact from a supported mechanism and
from an inference; it does not convert an inferred mechanism into causal proof.
ASTRAEA guidance is fixed to `WATCH_ONLY`, with direction unresolved and live
orders and position changes forbidden. A missing, incomplete, or confounded
market observable must remain `NOT_SCOREABLE`; the map itself is not a market
signal. Forecast text, source snapshots, event rows, and consequence maps stay
local to Uho and are not copied into this repository.

```sh
node research/science-engine/news_consequences_cli.mjs test
node research/science-engine/news_consequences_cli.mjs create BUNDLE.json MAP.json
node research/science-engine/news_consequences_cli.mjs verify BUNDLE.json MAP.json
node research/science-engine/news_consequence_report_cli.mjs render BUNDLE.json MAP.json REPORT.md
```

The bundle supplies the parent forecast, child forecasts, and consequence-map
input. Replay checks all forecast hashes, source ordering, integer-only data,
ASTRAEA boundaries, and the complete map digest. Registration proves only that
the proposed chain was specified before its parent outcome; it does not prove
the consequence or forecast skill. Resolve and score child forecasts against
reviewed sources after their deadlines. The report command first replays the
map, then renders a deterministic Markdown summary with the map digest,
expected consequence, scoreability, observables, falsifiers, confounders,
source locators, and ASTRAEA boundary. Narrative text follows the language
supplied in the map; the current local Uho maps are authored in Russian. The
CLI prints a SHA-256 digest of the rendered report. It consumes no event log
and does not alter Uho's existing visual model.

`news_consequence_scoring.mjs` settles a consequence chain only after its
parent event forecast is adjudicated. If the parent is false or indeterminate,
child forecasts receive `NOT_APPLICABLE_PARENT_NOT_CONFIRMED` and cannot receive
a score. If the parent is confirmed, each scoreable child is settled against its
own registered outcome rule; unresolved children remain explicitly
`CHILD_INDETERMINATE`, and blocked chains remain `NOT_SCOREABLE`. The settlement
certificate replays the parent and child score certificates with integer Brier
arithmetic. It measures forecast outcomes, not causality, and does not infer a
market direction.

```sh
node research/science-engine/news_consequence_scoring_cli.mjs test
node research/science-engine/news_consequence_scoring_cli.mjs settle BUNDLE.json MAP.json OUTCOMES.json SETTLEMENT.json
node research/science-engine/news_consequence_scoring_cli.mjs verify BUNDLE.json MAP.json SETTLEMENT.json
```

## Uho scanner-health certificates

The local scanner can append versioned `uho.scanner-health.v2` rows to its
existing operational scan log. Each row describes attempted feed hashes, HTTP
status, parser warnings, inserted-event counts, and a shared scan-cycle ID; it
contains no feed URL or story text. `scanner_health.mjs` independently checks
the integer-string totals and reconciles each source's `COMPLETE`, `PARTIAL`,
or `FAILED` state. It then certifies the exact append-only log prefix, expected
source order, feed-hash set, and hashes of the producer and runner code.

```sh
node research/science-engine/scanner_health_cli.mjs test
node research/science-engine/scanner_health_cli.mjs certify SCAN_LOG.jsonl CYCLE_ID source-a,source-b real_scanner.py scanner_scheduler.py scanner_provenance.py HEALTH_CERTIFICATE.json
node research/science-engine/scanner_health_cli.mjs verify SCAN_LOG.jsonl HEALTH_CERTIFICATE.json real_scanner.py scanner_scheduler.py scanner_provenance.py
```

The certificate records only aggregate integer counts and hashes; it does not
copy Uho's event database or claim publisher identity, source completeness
beyond the recorded HTTP/parser observations, news prediction skill, or market
edge. Local scan logs and certificates must stay with the owning Uho project.

`news_volume_coverage.mjs` binds a pending volume forecast to the existing
scan-health certificates for every day in its training window. A day passes
only when every recorded cycle has a replayable certificate, every expected
source is `COMPLETE`, and the first, internal, and final sampling gaps stay
within the declared integer-second limit (default: 5,400 seconds for a 3,600
second scheduler interval). Missing certificates, partial sources, and larger
gaps produce an explicit `NOT_SCOREABLE` day and a replayable coverage
certificate. The output contains forecast and log digests, integer day
summaries, and certificate digests; it does not copy event rows, titles, feed
URLs, or a second database. Passing means the declared sampling policy was
met. It is not proof that no unseen story existed or that sources were
authentic. This certificate binds the forecast digest and schema; replay the
forecast separately with `news_evaluation_cli.mjs verify-forecast`.

```sh
node research/science-engine/news_volume_coverage_cli.mjs test
node research/science-engine/news_volume_coverage_cli.mjs assess FORECAST.json SCAN_LOG.jsonl CERT_DIR SOURCE_NAMES_CSV PRODUCER_FILES_SEMICOLON_LIST scanner_health_cli.mjs COVERAGE.json 3600 5400
node research/science-engine/news_volume_coverage_cli.mjs verify FORECAST.json SCAN_LOG.jsonl CERT_DIR SOURCE_NAMES_CSV PRODUCER_FILES_SEMICOLON_LIST scanner_health_cli.mjs COVERAGE.json 3600 5400
```

Forecast records are prospective and remain `PENDING`; replay proves only that
the same inputs reproduce the same predictions. Keep real event logs,
certificates, and forecasts in the local Uho output directory. Do not commit
them. These aggregate results are exploratory and cannot establish successful
prediction of specific news, source completeness, market edge, or an ASTRAEA
trading signal.

## Giza model and phase boundary

Giza Lab is the project's idealization model of seamless being with phase
transitions and remains its experimental test bench. The pinned public archive
is marked SYNTHETIC_DEMONSTRATOR; mathematical markers alone do not establish a
site-bound physical transition. The “pliability boundary” remains an active
hypothesis. A candidate synthetic rule is executable: the first integer
perturbation where phase differs from baseline or recovered-state residual
exceeds an integer tolerance. It produces only a synthetic certificate. The
physical observable, scale calibration, uncertainty/sensitivity, repeatable
protocol, and negative controls remain to be established before physical
inference. The pinned synthetic output is in
`giza_pliability_certificates.json`; `pliability_cli.mjs certificate` re-emits
the boundary and sensitivity certificates from their input fixtures. The
sensitivity certificate varies integer recovery tolerance and recorded-step
stride, then reports the observed boundary range without averaging or
interpolating. The current fixture gives boundaries from 2 to 4 integer
perturbation units across 6 scenarios, marked `SENSITIVE_TO_TESTED_GRID`. This
is only a sensitivity result for that synthetic grid; it establishes no
physical boundary or calibrated scale.

## Other information contours

The Uho Planety contour scans published science/technology and crypto RSS
sources and produces event candidates. The reviewed source code writes JSONL
records with source, source_url, event_time, source_publish_time, and
ingestion_time fields. Its hash field is MD5 over normalized title plus source
for deduplication; it is not a content-integrity or provenance digest.
Category, relevance, and sentiment are derived labels. RSS is wired into the
scan loop; a web-scraper helper exists but is not called by that loop. No
record-level audit was performed. These events are not measurements and do not
enter the ratio solver automatically. The owner-labelled KG branch is included with its
scientific mapping unresolved. The “52” branch is recorded as protected
reference-only and is not read, changed, or ingested by this PR.

Studio knowledge repositories remain their owners' internal source of truth for
studio and editorial facts. The catalogued knowledge format is private JSON;
the contents were not read. Future source admission requires owner scope, a
source-file SHA-256, and an observed/retrieved timestamp. This PR records only
their role and admission boundary; it copies no prices, FAQs, articles, customer
records, credentials, or other repository contents. No second source database
is created.

## Contract

Each record contains id, scope (same corrected physical quantities and applicable assumptions), numerator, denominator, value/u/scale (canonical nonnegative integer strings; positive value and scale), uncertainty_kind, source HTTPS, source locator, and declared lineage tags. It represents a conditional closed interval [(value-k*u):scale, (value+k*u):scale] for a positive dimensionless ratio. The uncertainty label preserves whether u is a standard uncertainty, probable error, or synthetic bound; the engine does not assign probability semantics. Scientific arithmetic accepts integers only. Path bounds stay as integer edge factors; comparisons cross-multiply integers, and reports round outward to a caller-selected integer scale (default 10^18). It emits no decimal or quotient value. A nonpositive lower bound is rejected, not clipped. Scope matching is explicit and must be curated; source verification is not automatic. Lineage tags flag shared inputs, not prove independence. A statistical standard uncertainty is not a guaranteed bound or a simultaneous confidence region.

For X/Y <= U and X/Y >= L, directed constraints use integer-scaled upper and inverse-lower edges. Floyd-Warshall compares path products by integer cross-multiplication; it stores only original integer edges and their paths. A cycle is rejected when its integer-factor product is strictly below its integer-scale product. The certificate verifier recomputes both products from source records. Reverse paths provide outward-rounded integer lower and upper bounds at the requested scale. Disconnected ratios return null. Diagnosis returns one inclusion-minimal conflict and all maximum-cardinality compatible subsets (at most 16 records per scope). These subsets are NOT a finding of experimental error and must not be interpreted as statistically preferred estimates.

## Real acceptance case

Eight published optical clock ratios from four publications, checked against the NIST-hosted BACON 2021 author article and its independent Metrologia table, the versioned BACON 2025 arXiv text, and the PTB and China v1 abstracts. Versioned links and exact locators are in optical_clocks.json. BACON 2021 and 2026 share institutional lineage; cross-campaign covariance is unavailable. PTB and China are preprints. With k=2, all eight are inconsistent; the unique maximum subset has six records across 256 subsets, excluding BACON21-AS and BACON21-YS; the same set holds for k=2..9. For retained records, the Al27+/Sr87 outward interval (scale 10^19) is 26117014317814627052 .. 26117014317814627217, width 165 versus 232 using direct intervals. Held-out reconstruction at k=3 using only BACON26-AY and CHINA26-YS is 26117014317814626522 .. 26117014317814627368. Known discrepancies are reported by the BACON authors; no priority claim is made. An interval method is not a replacement for least-squares or Bayesian adjustment with covariance (see Margolis et al., Metrologia 61 035005, https://eprintspublications.npl.co.uk/10064/). Scientific advantage versus the strongest existing method is not established.

## Limits

Only positive pairwise ratio constraints, manually curated sources and explicit common scope. Not general polynomial/causal/probabilistic scientific inference; no automatic semantic extraction or statistical covariance handling. Inference is conditional on intervals and invariance assumptions. No proof of discrete physical reality, Great Comma or new physics. Bounded exhaustive search is exponential; next step scalable conflict enumeration and source/assumption registry.


