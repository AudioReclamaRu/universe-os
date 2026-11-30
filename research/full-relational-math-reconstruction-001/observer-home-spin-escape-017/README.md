# Observer escape 017 — bounded autonomous experimental design

Stacked on PR #33 (ebf489bf469e20ebffc99ef77e32b54f29ef3dd3), additive only. Uses the 016 control-plane canonical JSON and self-check contract via the offline CLI. No changes to prior experiments, ontology or runtime. This is a reusable finite-model planner plus a historical assay emulation, not an unrestricted autonomous scientist or an actuator.

## General contract

Specify finite hypotheses, costly actions, prediction envelopes [lower, point, upper] for each action, and a total integer budget BEFORE requesting measurements. For the surviving catalogue, each feasible action is ranked by expected number of candidates eliminated per cost under the explicit *design heuristic* of equal weights on survivors and a uniform distribution within each prediction interval (point intervals are atoms). Integrate pairwise overlaps exactly; also record worst-case surviving cardinality over closed interval endpoints and disjoint pairs. This expectation is not a calibrated probability or optimal global policy. Greedy one-step ranking; tie by guaranteed elimination per cost, then action ID. Stop when one model remains, the catalogue is contradicted, budget/actions are exhausted, or the one-step score is zero. Zero score is not a universal proof that no future experiment can discriminate. Unknown observations consume cost but eliminate nothing. Only recorded outcomes outside a candidate's declared closed interval eliminate it. All elimination is conditional on the contract; if all models are contradicted, do not invent a law or silently enlarge bounds. Ledger replay enforces requested action, no repeats, valid finite values, budget; CLI binds ledger to canonical contract SHA256. A digest establishes integrity relative to that contract, not external time, authorship, measurement provenance, or independent preregistration. External callers must retain the pre-measurement contract and supply truthful measurement records. The module does not operate instruments or execute external actions.

## Historical assay protocol

Source: [R DNase documentation](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/DNase.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/datasets/DNase.csv), pinned Git blob 9ae0d74df7dba586c90ce25f5f7f50aa45c26c3c. 176 recorded optical-density measurements, 11 assay runs, duplicate readings at eight known protein concentrations. The archive was created independently of UNIVERSE-OS. Duplicate means are used; assay run is the experimental unit; there are four held-out runs, not sixteen independent outcomes. Train runs 1,4,7,10; calibrate 2,5,8; test 3,6,9,11. Fixed IDs and grid indices chosen before computing model outcomes, not a random or independently preregistered split. Run ID never a feature. Fit one curve per predefined family: constant, affine concentration, affine log concentration, affine sqrt concentration, saturation (25 log-spaced K), Hill shape (25 K by 4 exponents). Least-squares nonnegative slope, intercept free, output clipped at zero. Select shape parameters on training mean squared error. Empirical per-model envelope radius = maximum absolute residual across calibration runs and all concentrations + 1e-12. These radii are **not independently calibrated measurement uncertainty**, statistical confidence intervals, simultaneous coverage guarantees, or causal mechanism bounds. Broad poor models may survive more often. Rejection means incompatibility with a fixed fitted curve and its empirical envelope, not refutation of an entire biological mechanism. Query pool concentration indices 0,2,4,6; reserve indices 1,3,5,7 for evaluation; budget two reads per held-out run. All plans receive only the frozen contract and earlier query responses, never reserved targets. Replay is a simulation of acquisition on archived measurements, not a new experiment. Report mean absolute error on reserved concentrations for equally weighted surviving centers, unconditional initial ensemble, training-best fixed curve, and all six fixed two-query subsets. Empty survivor set abstains; compare coverage, costs and errors together. Four held-out runs are too few for scientific promotion, no confidence claim, no causal or physical identification. No test tuning, no ASTRAEA qualification.

## Usage

```sh
node scientific_cycle.js selftest
node scientific_cycle.js plan experiment_example.json
node scientific_cycle.js plan experiment_example.json ledger.json
node scientific_cycle.js benchmark DNase.csv
```

The plan output supplies contract_sha256. A ledger is {"contract_sha256":"<exact output digest>","observations":[{"action":"a","state":"recorded","value":1}]}; for unknown omit value. Append only the next requested action after an authorized actual observation. The planner makes requests, not measurements. Fetch the exact source Git blob from https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/9ae0d74df7dba586c90ce25f5f7f50aa45c26c3c and decode base64 to DNase.csv. Historical archive remains upstream; report includes model and forecast audit, no private inputs. Benchmark computational functions and 30 new checks executed in JS isolate on connector-fetched text. Previous 016 selftest rerun: 29 checks. Fresh-checkout Node CLI, digest workflow and independent CI remain pending; do not claim end-to-end CLI validation. Author selected candidate families, splits, cost, intervals, ranking and controls. Synthetic exact controls are engineering witnesses only. Preserve negative results and all candidate histories.

## Results

{
  "tests": 30,
  "priorTests": 29,
  "models": [
    {
      "id": "constant",
      "k": 1,
      "p": 1,
      "a": 0.7028281249999999,
      "b": 0,
      "mse": 0.3334593063964844,
      "grid_candidates": 1,
      "radius": 1.2201718750010002
    },
    {
      "id": "linear",
      "k": 1,
      "p": 1,
      "a": 0.2899991019578582,
      "b": 0.13288390402520983,
      "mse": 0.04406272680355441,
      "grid_candidates": 1,
      "radius": 0.4194764978855804
    },
    {
      "id": "log",
      "k": 1,
      "p": 1,
      "a": 0.6986986176467003,
      "b": 0.3159506605309918,
      "mse": 0.02316108418003586,
      "grid_candidates": 1,
      "radius": 0.42629574886306
    },
    {
      "id": "sqrt",
      "k": 1,
      "p": 1,
      "a": -0.04940070433920374,
      "b": 0.5361050039455186,
      "mse": 0.006418328781432944,
      "grid_candidates": 1,
      "radius": 0.2491381944764072
    },
    {
      "id": "saturation",
      "k": 3.9372531969267377,
      "p": 1,
      "a": 0.03234699459488333,
      "b": 2.220212128236361,
      "mse": 0.0009843494829975075,
      "grid_candidates": 25,
      "radius": 0.20225341269658728
    },
    {
      "id": "hill",
      "k": 3.124999919999997,
      "p": 1.5,
      "a": 0.13890404239724163,
      "b": 1.762498437656713,
      "mse": 0.003572283747329645,
      "grid_candidates": 100,
      "radius": 0.21743067300224142
    }
  ],
  "split": {
    "train": [
      1,
      4,
      7,
      10
    ],
    "calibration": [
      2,
      5,
      8
    ],
    "test": [
      3,
      6,
      9,
      11
    ]
  },
  "summary": {
    "active_requests": 8,
    "active_cost": 8,
    "active_excluded": 2,
    "terminal_statuses": [
      {
        "run": 3,
        "status": "BUDGET_EXHAUSTED_OR_NO_ACTION",
        "survivors": [
          "constant",
          "log",
          "saturation",
          "hill"
        ],
        "actions": [
          "c6",
          "c4"
        ]
      },
      {
        "run": 6,
        "status": "BUDGET_EXHAUSTED_OR_NO_ACTION",
        "survivors": [
          "constant",
          "linear",
          "log",
          "sqrt",
          "saturation",
          "hill"
        ],
        "actions": [
          "c6",
          "c4"
        ]
      },
      {
        "run": 9,
        "status": "BUDGET_EXHAUSTED_OR_NO_ACTION",
        "survivors": [
          "constant",
          "linear",
          "log",
          "sqrt",
          "saturation",
          "hill"
        ],
        "actions": [
          "c6",
          "c4"
        ]
      },
      {
        "run": 11,
        "status": "BUDGET_EXHAUSTED_OR_NO_ACTION",
        "survivors": [
          "constant",
          "linear",
          "log",
          "sqrt",
          "saturation",
          "hill"
        ],
        "actions": [
          "c6",
          "c4"
        ]
      }
    ],
    "active": {
      "covered": 16,
      "possible": 16,
      "mae": 0.14353815603444384
    },
    "ensemble": {
      "covered": 16,
      "possible": 16,
      "mae": 0.1332125809364144
    },
    "train_best": {
      "covered": 16,
      "possible": 16,
      "mae": 0.041564433264168296
    },
    "fixed": [
      {
        "ids": [
          "c0",
          "c2"
        ],
        "covered": 16,
        "possible": 16,
        "mae": 0.1332125809364144
      },
      {
        "ids": [
          "c0",
          "c4"
        ],
        "covered": 16,
        "possible": 16,
        "mae": 0.1332125809364144
      },
      {
        "ids": [
          "c0",
          "c6"
        ],
        "covered": 16,
        "possible": 16,
        "mae": 0.14353815603444384
      },
      {
        "ids": [
          "c2",
          "c4"
        ],
        "covered": 16,
        "possible": 16,
        "mae": 0.1332125809364144
      },
      {
        "ids": [
          "c2",
          "c6"
        ],
        "covered": 16,
        "possible": 16,
        "mae": 0.14353815603444384
      },
      {
        "ids": [
          "c4",
          "c6"
        ],
        "covered": 16,
        "possible": 16,
        "mae": 0.14353815603444384
      }
    ]
  },
  "controls": {
    "exact": {
      "status": "UNIQUE_WITHIN_DECLARED_CATALOGUE",
      "survivors": [
        "h2"
      ],
      "cost": 2
    },
    "unknown": {
      "status": "BUDGET_EXHAUSTED_OR_NO_ACTION",
      "survivors": [
        "h0",
        "h1",
        "h2",
        "h3"
      ],
      "cost": 2
    },
    "outside": {
      "status": "MODEL_SET_CONTRADICTED",
      "survivors": [],
      "cost": 1
    }
  }
}
