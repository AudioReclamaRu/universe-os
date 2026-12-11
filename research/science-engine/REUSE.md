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
For the full Phase B check, pass the registry and both archived JSON files
as positional arguments. Their blob IDs are in archive_pins.json. The two
archived files live under giza-prime-inventory in the archived research
checkout. Archive acceptance includes 22 checks on the full fixture; the
CLI adds an integration check with the exact ratio solver. See
archive_acceptance.json and archive_solver_integration.json for in-session
receipts. Node CLI and independent CI have not run. These are source-ledger
audits, not independent field validation.

## Existing methods
Use a separate checkout of the archive commit listed in reuse_manifest.json.
```sh
python research/science-engine/check_existing_methods.py PATH_TO_ARCHIVE_RESEARCH_ROOT
```
This runs the original four pinned test modules, not rewritten copies.
The launcher has not been executed in this session. Legacy numerical
approximations and covariance calculations remain clearly marked secondary;
missing uncertainty is never interpreted as an exact constraint.
The private HØ engine's original frozen suite was replayed in the session
with 26/26 engineering checks, preserving prior failed novelty gates.
Keep its experiment-design and typed-observation logic; do not promote
finite synthetic tests to field evidence. No live trading, runtime admission,
host deployment or change to the protected legacy visualization.

## Current blockers
The host file policy denies direct access to the full local ASTRAEA and
GIZA Lab directories. Read-only inspection of the permitted MEGABRAIN
research directory confirmed an existing canonical absence ontology.
The bridge adopts its nine-state vocabulary and aliases; ASTRAEA's
evidence-chain rule is implemented as a generic structural gate, not an
authentication mechanism or live trading interface. Do not widen host
permissions automatically. No inference of physical coupling from proximity,
missing measurements, structural similarity or historical geometry.
