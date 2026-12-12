# Reusing the existing research system

This is an extension of the existing research ecosystem, not a replacement for it.
The ratio solver covers positive ratio constraints; the archived UNIVERSE modules,
HØ, Observer, ASTRAEA and Giza retain their own method boundaries and original
evidence. The public Giza registry already supplies the project references.
No private source files or trading records have been copied to this public branch.

## Executable archive bridge
```sh
node research/science-engine/archive_cli.mjs test
node research/science-engine/archive_cli.mjs audit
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

## HØ and ASTRAEA boundary
The public PR contains no HØ or ASTRAEA source archives. It reuses the typed
absence vocabulary and evidence-chain format through explicit structural
gates, tested with synthetic receipts; these gates are not the original HØ
runtime, ASTRAEA authentication, or a trading interface. A prior-session
26/26 HØ receipt is not reproducible from the public PR, so CI does not claim
to rerun it. The registry marks those projects as documented, not
runtime-attested. No private code, observations, or trading records are
copied. No live trading, runtime admission, host deployment, or change to the
protected legacy visualization.

## Current blockers
Original ASTRAEA and HØ source/test archives are not present in the public
repository; adding their runtime integration requires a safe, shareable
source contract or a public test fixture. Current bridge outputs preserve
unknown uncertainty, source lineage, typed absence, and non-admission of
unacquired measurements. No physical coupling is inferred from proximity,
missing measurements, structural similarity, or historical geometry.
