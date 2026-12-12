# Reusing the existing research system

This is an extension of the existing research ecosystem, not a replacement for it.
The ratio solver covers positive ratio constraints; the archived UNIVERSE modules,
HØ, Observer, ASTRAEA and Giza retain their own method boundaries and original
evidence. The public Giza registry already supplies the project references.
No private source files or trading records have been copied to this public branch.

## Roles and ASTRAEA receipt integration

ASTRAEA is the primary scientific observation contour. TABAK supplies a bounded
integer arithmetic and certificate module around explicitly admitted evidence.
Giza Lab remains a test bench: synthetic and replay fixtures exercise provenance,
typed absence, conflicts, and non-admission. It is not a second source database,
and a Giza Lab test result does not become an ASTRAEA observation.

The active local ASTRAEA hook is opt-in. It receives the normalized integer
slot already produced by the market adapter and the existing phase-feature
SHA-256. Its receipt exposes only hashes, timestamps, sequence indices, and
boundary labels; it contains no symbol, price, quantity, or market payload. A
synthetic cross-language golden vector checks the canonical input and receipt
digests. The hash proves byte-level consistency of the supplied projection, not
upstream authenticity or correctness of ASTRAEA's feature model.

The public adapter and fixtures are synthetic contract tests; they are not a
copy of ASTRAEA runtime code and do not create a live admission path. Every
market receipt is RECEIPT_ONLY and blocked from TABAK's dimensionless physical
ratio solver. No trading decision, order path, market record, or visual model is
changed by this opt-in receipt hook.

## Executable archive bridge
```sh
node research/science-engine/archive_cli.mjs test
node research/science-engine/archive_cli.mjs audit
node research/science-engine/astraea_cli.mjs test
```
The full Phase B command takes the public registry and both archived JSON
files as positional arguments. Their Git blob IDs and immutable source commit
are in archive_pins.json. It prints an integer-edge conflict certificate,
replays it against the pinned source rows, and verifies the maximum compatible
set. The source checkout is temporary; the observation database is not copied
into this PR. CI runs this command and checks Windows line endings against the
canonical Git blob identity.

```sh
node research/science-engine/archive_cli.mjs test giza/registry.json PATH_TO_PHASE_B_OBSERVATIONS.json PATH_TO_PHASE_B_RELATIONS.json
```

## Existing methods
Use a checkout of the exact archive commit listed in reuse_manifest.json.
```sh
python research/science-engine/check_existing_methods.py PATH_TO_ARCHIVE_RESEARCH_ROOT
```
This verifies the archive commit and file blob IDs, then runs the original
four pinned test modules, not rewritten copies. Legacy numerical
approximations and covariance calculations remain clearly marked secondary;
missing uncertainty is never interpreted as an exact constraint.

## HØ boundary
The public PR contains no HØ source/test archive. It reuses the typed absence
vocabulary through explicit structural gates, tested with synthetic receipts;
these gates are not the original HØ runtime. A prior-session 26/26 HØ receipt
is not reproducible from this PR, so CI does not claim to rerun it. The registry
marks HØ as documented, not runtime-attested.

## Current blockers
The original ASTRAEA source and test archives are not present in the public
repository. ASTRAEA receipts are therefore contract-tested with a synthetic
fixture, not produced by its live runtime. A future runtime integration needs a
safe, shareable read-only export boundary. The original source/test archive for
HØ is also unavailable. No private code, observations, or trading records are
copied. No live trading, runtime admission, host deployment, or change to the
protected legacy visualization is included.

No physical coupling is inferred from proximity, missing measurements,
structural similarity, or historical geometry.

## Contour registry and information sources

contour_registry.json stores project roles and admission boundaries only; it
contains no source records or copied knowledge base. Giza/LAD remains an
idealization model and test bench. The pliability boundary remains an active
hypothesis; a candidate synthetic integer rule detects the first phase change
or recovery residual beyond tolerance and emits a synthetic-only digest
certificate. No physical observable, calibrated scale, uncertainty/sensitivity,
repeat protocol, or negative-control result has been established. Uho Planety
contributes JSONL event candidates with source/time provenance fields; its MD5
title/source hash is deduplication only, not source authentication. KG remains owner-labelled and
scientifically unmapped; the “52” branch is protected and disconnected. Studio
knowledge repositories are internal JSON domain-context sources, not physical
measurements. The executable contour check verifies these boundaries and emits
a hash-bound registry certificate.