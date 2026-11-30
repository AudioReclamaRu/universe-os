# Observer escape 016 — research control plane

Stacked on PR #32 (ba107ae2378ce0ea898f748203873451a4a9f85d). All 15 stages / 16 experiments registered without changing original research code, evidence or legacy runtime. This is a read-only offline research replay and diagnosis manager, not a universal model, live agent, physics engine, trading system or deployment. A replay pass is NEVER a scientific admission. The stage-specific scientific verdict and provenance survive every execution result. Existing negative/insufficient conclusions are not overwritten. ASTRAEA qualified market archive remains blocked; stage 008 is an operational gate reconstruction only.

## Usage (Node >=18; Python 3 for 008)

From this directory:
```sh
node observer_suite.js selftest
node observer_suite.js list
node observer_suite.js list --stage 011
node observer_suite.js replay --stage 001
node observer_suite.js replay --stage 011 --inputs /path/to/pinned-public-inputs
node observer_suite.js replay --stage all --inputs /path/to/pinned-public-inputs --private-inputs /path/to/authorized-private-logs
node observer_suite.js diagnose --file diagnosis_example.json
```

All inputs are offline, read-only copies. Manifest public input source URLs are immutable Git blob API links: decode the returned base64 content into the exact listed filename. No automatic download, no raw private logs in this repository. For 008, authorized private copies must have the two specified filenames and SHA256 digests, in the stated order; exact aggregate stdout SHA256 is checked. No log content or child stderr is emitted by the manager. For public/checkout inputs and scripts/reference reports, verify Git blob hashes over raw bytes before subprocess launch. Checkout archive is shared by stages 001/002/004/007. Missing paths, changed bytes, missing runtime, child failure, invalid JSON, count/status disagreement and report divergence fail closed. No skipped case is a pass. Reproduction checks exact JSON values (no tolerance); one final LF difference is permitted, and 001 has a named, exact, single-field legacy metadata exception. Runtime-dependent numerical differences are reported as mismatches, not auto-fixed. No shell, no live trading, no bridge dispatch; child execution of trusted pinned code is not an OS sandbox, do not run untrusted modified checkouts. File-path confinement is not a defense against concurrent adversarial file mutation.

## Shared diagnosis

The `diagnose` command accepts a JSON finite archive of distinct labeled cases. A declared discrete target, availability cutoff and later target time are required. The home representation must be a function of the full declared raw representation. Recorded and unknown observations are distinct; unknown is excluded, never zero-imputed. Exact deterministic classification error floor per partition is sum of cell size minus modal count. Compare home and raw floors: witnessed loss recommends representation experiments; remaining raw conflicts recommend additional channel experiments, stochastic/omitted-state alternatives; absent conflicts do not prove sufficiency. Templates are recommendations, NOT automatic execution of fixed historical scripts on arbitrary new data. The declared timing/provenance of new inputs still requires external verification. Example is constructed engineering control. This diagnosis is not a causal, generalization, or physical certificate.

## Verification performed in this turn

- 15 JavaScript experiments rerun from fetched pinned source in JS isolate; input Git hashes independently recomputed. 14 exact archived output hashes (with/without final LF), one stage 001 all common values exact with only the declared historical execution field absent.
- Stage 008 separately rerun as actual Python subprocess on two original locally available private log copies; source Git blob and report SHA256 checked, output byte-identical.
- 235 original program checks rerun; 29 new control-plane pure tests executed in JS isolate. Full Node CLI subprocess suite from a fresh checkout was not run (container cannot resolve GitHub). Independent CI remains pending. The recorded audit is separate from future runtime's actual execution results.
- Source/manifest/diagnostic contracts, routing and allowlist chosen by author. No general online control loop or new physical mechanism verified. No changes to original experiments, archives, or ontology.

Machine-readable results: `replay_audit.json`. Evidence status is research-only regardless of replay success. Next acceptance step: run the exact offline CLI under independent Node/Python checkout, review the prototype's limitations, and add an independently measured dataset with a qualified observation contract before any scientific promotion.
