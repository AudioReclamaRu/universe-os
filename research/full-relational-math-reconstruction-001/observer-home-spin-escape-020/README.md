# Observer escape 020 — observer actions inside the state transition

Stacked on PR #36 (8e8d139c1881dbc773f45e0959d3d637b55f335e), additive only. Extends 018/019 with finite joint stochastic kernels K_a(y,x'|x). This is standard classical controlled hidden-state modeling, not quantum measurement theory or a physical discovery. Propagate current belief via the joint kernel; a reading of the pre-action state must not be mistaken for the post-action state. Distinguish I(X;Y|a) from I(X';Y|a). A confirmed action can change the state even when its reading is missing. Under explicitly declared ignorable missingness, marginalize over readings and propagate through the transition. When execution itself is unknown, reserve the planned cost and stop with unknown current belief rather than assume action occurred or did not occur. Zero likelihood under the declared kernel also stops. Neither is evidence for a new physical law.

## Bounded planning contract

Finite state/outcome labels, initial distribution, at most 32 fixed action kernels, integer costs/budget, and maximum expected per-action label-change probability declared. Plan greedily by pre-state mutual information per cost among feasible actions below the specified conditional expected label-change cap. Ties prefer less expected label change, then ID. The cap is a model-dependent probability of unequal labels, **not an engineering safety limit, physical harm measure, pathwise guarantee, or cumulative disturbance budget**. Do not use this as a controller of real equipment. Each action can be requested once; no real commands executed. No automatic exploratory action when one-step score is zero. Ledger enforces requested action and conditional observation validity; CLI binds to canonical contract SHA256, not external time or authorization. Missingness assumption not independently established. Exact constructed binary control: nondestructive noisy reading, exact reading with reset, exact reading with flip, and blind reset; known kernels, no physical instrument. Exact reset read identifies the initial state but leaves zero information about the now-fixed next state; separate label-change cost. Order of reading/reset alters distributions of subsequent readings. Mathematical controls only, not evidence that a specific real-world measurement causes disturbance. The 018 entropy and 019 test functions are reused. No claim of optimal multi-step planning or full model learning.

## Independent preexisting archive

[Wafer](https://vincentarelbundock.github.io/Rdatasets/doc/nlme/Wafer.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/nlme/Wafer.csv), Git blob ad764b74859a67310613c607da53b62424c20e7f. 10 wafers x 8 sites x 5 applied voltage settings, measured current, source Pinheiro & Bates (2000). R documentation does not specify current units. Voltage is an experimental input, not a passive observation. This is a benchmark for action-conditioned response, **not** identification of irreversible disturbance, measurement backaction, time order effects or a quantum mechanism. Fixed ordered voltage grid confounds voltage with row index; no randomized sequence or unmeasured reference trajectory. Treat rows as indexed response measurements, not timestamps. No physical experiment commissioned. No causal inference beyond the declared input-response record.

Protocol: wafers 1–6 training, 7–10 test, all sites held together by wafer; no independence claim for 8 sites on same wafer. Training mean curve per voltage. Reveal currents at 0.8/1.2 only for each test site; reserve remaining 1.6/2.0/2.4 for evaluation. Compare blind pooled training mean over reserved voltage grid, blind last reading, population action-conditioned lookup, lookup plus mean site offset estimated from revealed values, affine site correction using two revealed currents, and simple local linear extrapolation. Wrong-voltage control reverses reserved voltage labels for the offset predictor with identical revealed prefix and outcome. This is a label-mismatch engineering control, not a randomization test. All point forecasts, per-wafer MAE/RMSE and controls retained. No selection/refit on reserved outcomes. Only four held-out wafers, not 96 independent experiments; report descriptive prediction error, not scientific confirmation. Action-blind comparators are deliberately deprived of action metadata; the experiment does not show improvement over every possible schedule-aware baseline. Dataset, split, kernels, costs, cap and baselines author-selected, not independently preregistered. No new ontology, ASTRAEA qualification, live deployment, or modifications to earlier stages.

## Usage

```sh
node interaction_observer.js selftest
node interaction_observer.js control
node interaction_observer.js plan experiment_example.json
node interaction_observer.js plan experiment_example.json ledger.json
node interaction_observer.js benchmark Wafer.csv
```

Ledger: {"contract_sha256":"<digest>","observations":[{"action":"passive","state":"recorded","outcome":1}]}; for unknown_reading or execution_unknown omit outcome. CLI requests only; never use its output as authorization. Retrieve decoded source from https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/ad764b74859a67310613c607da53b62424c20e7f. 32 new checks and 68 previous checks actually executed in JS isolate on connector-fetched source. Initial isolate dependency wiring lacked rankAction for stage 019; corrected before publishing and all checks rerun. Node CLI wrappers and independent CI pending. Preserve all prior evidence and limits.

## Results

{
  "tests": 32,
  "previous": {
    "stage018": 33,
    "stage019": 35
  },
  "control": [
    {
      "action": "passive",
      "pre_information_bits": 0.18872187554086717,
      "post_information_bits": 0.18872187554086717,
      "expected_label_change": 0
    },
    {
      "action": "read_reset",
      "pre_information_bits": 1,
      "post_information_bits": 0,
      "expected_label_change": 0.5
    },
    {
      "action": "read_flip",
      "pre_information_bits": 1,
      "post_information_bits": 1,
      "expected_label_change": 1
    },
    {
      "action": "blind_reset",
      "pre_information_bits": 0,
      "post_information_bits": 0,
      "expected_label_change": 0.5
    }
  ],
  "constrained": "passive",
  "unconstrained": "read_reset",
  "order": {
    "passive_then_reset": {
      "first": [
        0.5,
        0.5
      ],
      "second": [
        0.5,
        0.5
      ],
      "final": [
        1,
        0
      ]
    },
    "reset_then_passive": {
      "first": [
        0.5,
        0.5
      ],
      "second": [
        0.75,
        0.25
      ],
      "final": [
        1,
        0
      ]
    }
  },
  "archive": {
    "scope": "ARCHIVED_CONTROLLED_INPUT_RESPONSE_NOT_MEASUREMENT_BACKACTION",
    "source_rows": 400,
    "wafer_count": 10,
    "sites_per_wafer": 8,
    "voltages": [
      0.8,
      1.2,
      1.6,
      2,
      2.4
    ],
    "train_wafers": [
      1,
      2,
      3,
      4,
      5,
      6
    ],
    "test_wafers": [
      7,
      8,
      9,
      10
    ],
    "train_cells": 48,
    "test_cells": 32,
    "heldout_outcomes": 96,
    "model": {
      "curve": [
        0.9931245833333332,
        3.990699999999999,
        7.763650000000002,
        11.846300000000001,
        16.033708333333337
      ],
      "pool": 11.881219444444447,
      "n": 48
    },
    "descriptive": {
      "monotone_cells": 80,
      "mean_endpoint_difference": 15.306097749999998,
      "min_endpoint_difference": 14.652379999999999,
      "max_endpoint_difference": 16.106
    },
    "metrics": {
      "blind_train_pool": {
        "mae": 3.088924768518518,
        "rmse": 3.585114805256749
      },
      "blind_last": {
        "mae": 8.202437499999998,
        "rmse": 8.91561343790581
      },
      "conditioned_population": {
        "mae": 0.7408243055555531,
        "rmse": 0.8162533012241089
      },
      "conditioned_offset": {
        "mae": 0.41774284722221955,
        "rmse": 0.4527849572848504
      },
      "conditioned_affine": {
        "mae": 0.24520726093016978,
        "rmse": 0.3297587268230515
      },
      "local_linear": {
        "mae": 1.7839874999999983,
        "rmse": 1.9897628520755914
      },
      "wrong_voltage_offset": {
        "mae": 5.749556874999997,
        "rmse": 6.882998588077798
      }
    },
    "status": "DESCRIPTIVE_HELDOUT_FOUR_WAFERS_NO_CAUSAL_BACKACTION_CLAIM"
  }
}
