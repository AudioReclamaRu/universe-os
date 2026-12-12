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

The ASTRAEA adapter defines an executable receipt contract for public Hyperliquid
market observations. It hashes exact UTF-8 payload bytes, binds the declared
channel, and links an ASTRAEA integer state tuple to the input digest. Test inputs
are synthetic and contain no market or account data. Production source records
remain in ASTRAEA; the receipt carries digests and integer state identifiers only.

The certificate verifies payload, state-output, and receipt hashes. It does not
authenticate the public transport, bind the declared timestamp or asset to the
payload, replay ASTRAEA's private state algorithm, or establish a scientific
claim. Market receipts are explicitly blocked from TABAK's dimensionless physical
ratio solver. A future live adapter needs a reviewed export contract from ASTRAEA;
no trading, authentication, or order path is changed here.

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
