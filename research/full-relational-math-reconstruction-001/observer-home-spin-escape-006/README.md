# Observer escape 006 — bounded synthesis of observation operators

Stacked on PR #22 (611b0e64ec1f2cf4e61132f922b8b4f199d6e9ae), additive experiment. A collective degradation signal initiates synthesis of new projections of existing event history. This is a bounded feature search with a fixed grammar, not unrestricted invention, independent sensing, a new physical theory or ontology expansion. The exact ordered history still bounds obtainable information.

## Protocol

Phase 02 scalar recurrence and seven fixed experts as in 005. Initial training 16,000 fresh base traces; calibration 8,192 distinct base traces. Two seeds per regime (base stationary, unseen second harmonic, reset-range shift, sampling step shift); each scenario has 512 probe, 4,096 discovery, 2,048 validation and 4,096 confirmation traces, separately seeded. All reach nine events or fail. Only first eight event ticks enter projections. Target ninth gap. Same generator ranges as 005. No regime label enters alarm, synthesis or choice. Collective alarm after two consecutive 64-case blocks below the empirical lower 5th percentile of the best frozen expert's block count on base calibration. Probe is completed before adaptation; no alarm -> no synthesis. Probe targets are for the alarm only. Discovery fits all seven fixed alternatives on the same budget as synthesized candidates; choose strongest retrained fixed baseline on validation. No confirmation labels used for generation/selection.

Grammar: lag values, sums, signed and absolute differences for pairs of seven historical gaps, contiguous second differences (74 single expressions); generate 15 two-expression compositions from top six singles. Each operator partitions by last gap and synthesized expression(s), stores modal next gap, requires >=8 matching discovery cases and otherwise falls back to selected retrained fixed expert. Rank by leave-one-out correct counts with last-gap fallback, then support, simplicity, deterministic tie break. Report raw conflicting unordered pair splits relative to last-gap partition (not evidence of a new channel and not independent cases). Shortlist 12; choose by validation correct count, same coverage or better and at least 1 percentage point all-case improvement over fixed baseline to propose. Freeze the chosen candidate; confirmation independently requires the same gain/coverage rule. Failure -> retain baseline, no post-hoc reselection. Candidate with no validation admission can be reported diagnostically on confirmation but cannot be promoted. All counts including abstentions and paired wins/losses retained. No p-values or claim of population superiority. No actual deployment; even a confirmation pass would be a synthetic finding only. Thresholds, grammar, seeds, scenario and sample sizes chosen by author before executing this script, not independently preregistered. Controls remain visible; fixed retraining can be compared even without alarm.

## Results

[
  {
    "seed": 710006,
    "kind": "base",
    "signal": {
      "trigger_after": null,
      "block_max": [
        45,
        38,
        47,
        40,
        39,
        46,
        52,
        48
      ]
    },
    "status": "NO_COLLECTIVE_ALARM_NO_GENERATION",
    "base": "gap",
    "oldHome": 2809,
    "retrained": 2746
  },
  {
    "seed": 711006,
    "kind": "harmonic",
    "signal": {
      "trigger_after": null,
      "block_max": [
        40,
        45,
        49,
        43,
        44,
        42,
        45,
        44
      ]
    },
    "status": "NO_COLLECTIVE_ALARM_NO_GENERATION",
    "base": "gap",
    "oldHome": 2667,
    "retrained": 2625
  },
  {
    "seed": 712006,
    "kind": "reset",
    "signal": {
      "trigger_after": 128,
      "block_max": [
        32,
        29,
        31,
        28,
        32,
        26,
        27,
        26
      ]
    },
    "status": "CONFIRMED_IN_SYNTHETIC_HOLDOUT",
    "base": "difference",
    "oldHome": 1356,
    "retrained": 1862,
    "generated": 89,
    "selected": [
      {
        "op": "sub",
        "i": 3,
        "j": 5
      },
      {
        "op": "add",
        "i": 5,
        "j": 6
      }
    ],
    "validation": {
      "n": 2048,
      "correct": 969,
      "base": 937,
      "wins": 236,
      "losses": 204,
      "used": 1688,
      "covered": 2039,
      "baseCovered": 2039
    },
    "test": {
      "n": 4096,
      "correct": 1906,
      "base": 1862,
      "wins": 424,
      "losses": 380,
      "used": 3235,
      "covered": 4065,
      "baseCovered": 4065
    },
    "conflicts": 1003318,
    "split": 940818
  },
  {
    "seed": 713006,
    "kind": "sampling",
    "signal": {
      "trigger_after": 128,
      "block_max": [
        35,
        37,
        36,
        33,
        39,
        35,
        40,
        35
      ]
    },
    "status": "REJECTED_ON_VALIDATION",
    "base": "difference",
    "oldHome": 1820,
    "retrained": 2306,
    "generated": 89,
    "selected": [
      {
        "op": "add",
        "i": 5,
        "j": 6
      },
      {
        "op": "add",
        "i": 3,
        "j": 4
      }
    ],
    "validation": {
      "n": 2048,
      "correct": 1128,
      "base": 1160,
      "wins": 146,
      "losses": 178,
      "used": 1527,
      "covered": 2032,
      "baseCovered": 2032
    },
    "test": {
      "n": 4096,
      "correct": 2224,
      "base": 2306,
      "wins": 294,
      "losses": 376,
      "used": 3102,
      "covered": 4073,
      "baseCovered": 4073
    },
    "conflicts": 532766,
    "split": 497951
  },
  {
    "seed": 810006,
    "kind": "base",
    "signal": {
      "trigger_after": null,
      "block_max": [
        52,
        50,
        48,
        47,
        45,
        41,
        37,
        39
      ]
    },
    "status": "NO_COLLECTIVE_ALARM_NO_GENERATION",
    "base": "gap",
    "oldHome": 2809,
    "retrained": 2740
  },
  {
    "seed": 811006,
    "kind": "harmonic",
    "signal": {
      "trigger_after": 256,
      "block_max": [
        44,
        44,
        38,
        38,
        46,
        41,
        45,
        42
      ]
    },
    "status": "REJECTED_ON_VALIDATION",
    "base": "gap",
    "oldHome": 2698,
    "retrained": 2648,
    "generated": 89,
    "selected": [
      {
        "op": "add",
        "i": 5,
        "j": 6
      },
      {
        "op": "add",
        "i": 2,
        "j": 5
      }
    ],
    "validation": {
      "n": 2048,
      "correct": 1317,
      "base": 1326,
      "wins": 153,
      "losses": 162,
      "used": 1811,
      "covered": 2041,
      "baseCovered": 2041
    },
    "test": {
      "n": 4096,
      "correct": 2651,
      "base": 2648,
      "wins": 312,
      "losses": 309,
      "used": 3655,
      "covered": 4071,
      "baseCovered": 4071
    },
    "conflicts": 965377,
    "split": 838984
  },
  {
    "seed": 812006,
    "kind": "reset",
    "signal": {
      "trigger_after": 128,
      "block_max": [
        28,
        31,
        32,
        28,
        31,
        29,
        29,
        30
      ]
    },
    "status": "REJECTED_ON_VALIDATION",
    "base": "gap",
    "oldHome": 1382,
    "retrained": 1895,
    "generated": 89,
    "selected": [
      {
        "op": "add",
        "i": 5,
        "j": 6
      }
    ],
    "validation": {
      "n": 2048,
      "correct": 923,
      "base": 934,
      "wins": 231,
      "losses": 242,
      "used": 1925,
      "covered": 2034,
      "baseCovered": 2034
    },
    "test": {
      "n": 4096,
      "correct": 1770,
      "base": 1895,
      "wins": 425,
      "losses": 550,
      "used": 3845,
      "covered": 4072,
      "baseCovered": 4072
    },
    "conflicts": 1025828,
    "split": 707582
  },
  {
    "seed": 813006,
    "kind": "sampling",
    "signal": {
      "trigger_after": 128,
      "block_max": [
        31,
        31,
        37,
        37,
        41,
        32,
        33,
        40
      ]
    },
    "status": "REJECTED_ON_VALIDATION",
    "base": "difference",
    "oldHome": 1806,
    "retrained": 2308,
    "generated": 89,
    "selected": [
      {
        "op": "add",
        "i": 5,
        "j": 6
      }
    ],
    "validation": {
      "n": 2048,
      "correct": 1077,
      "base": 1172,
      "wins": 190,
      "losses": 285,
      "used": 1940,
      "covered": 2040,
      "baseCovered": 2040
    },
    "test": {
      "n": 4096,
      "correct": 2150,
      "base": 2308,
      "wins": 421,
      "losses": 579,
      "used": 3862,
      "covered": 4062,
      "baseCovered": 4062
    },
    "conflicts": 534103,
    "split": 377502
  }
]

## Reproduction

Run `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-006/operator_synthesis.js` from checkout. Report produced by same functions in JS isolate. Full checkout/CI and physical measurements remain pending. The 005 alert is an operational failure detector, not proof of an unknown physical dimension. If all generated operators fail, preserve the counterexamples and request a different channel or more appropriate mechanism. Do not equate expressive complexity with discovery.
