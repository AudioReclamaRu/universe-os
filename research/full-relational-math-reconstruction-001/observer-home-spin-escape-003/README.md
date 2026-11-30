# Observer escape 003 — experiment selection on held-out traces

Stacked on PR #19 (5526b2b0d875dd1dcd454b9e4acc7535d73dd813). Synthetic experiment, not new historical or physical evidence. Source recurrence: `../phase-02/analyze_nonlinear_dynamics.py`. Randomly sample p within +/-0.1% of the legacy value, amplitude uniform [.02,.75), reset [.94,.995), phase uniform [0,2pi), dt=1, initial state zero. Shifted test cohort adds an unmodeled second harmonic with amplitude [.08,.15), independent phase. Each generated trace stops after nine events, fails rather than silently excluding censored traces. No hidden configuration is provided to the observer. Full configuration + known recurrence is a privileged deterministic oracle, not the tested problem.

## Protocol

16,000 training traces, 4,000 new in-distribution and 4,000 shifted test traces (fixed distinct seeds). Test draws are generated separately from training; this is a deterministic synthetic holdout, NOT independent scientific replication or preregistration. Horizons 3,5,8 and normalized bounded additive errors .001,.01 chosen for the study, not empirically calibrated. Home is exact chronological prefix; all policies use the same training group and abstain if it contains fewer than eight traces. The target is next gap. No held-out target is used to fit or choose the measurement. Training model uses exact prefix frequencies and uniform bounded sensor error. For each channel (normalized pre/post state or current increment), integrate the expected maximum joint likelihood of each discrete target over possible measurements, using interval endpoints. Choose a single channel only if its expected accuracy gain over the home modal prediction exceeds .02; ties pre/post/delta. The policy sees only the prefix when choosing, then receives one noisy scalar (or none). Fixed channels get the corresponding counterfactual reading and identical training prior. Posterior uniform over compatible training rows; no compatible rows means abstain, not a forced forecast. Test noise is independently seeded, identical readings across policies per trace/channel. Ground-truth target used only for scoring. Full support, abstentions, all-case correct counts, paired wins/losses and measurement counts reported. Group count threshold and gain threshold are design choices, no tuning claims. Same cohort reused across horizons/errors; rows are not independent across those comparisons. No extrapolation to nature.

## Results

Method arrays: [correct, predictions, measurements, paired wins vs home, paired losses vs home, unsupported measurements]. Correct / 4000 penalizes abstention. Paired comparisons report performance on common supported predictions only; a win/loss does not include abstentions. See report for failure witnesses. Use all strata; do not select a favorable horizon or error after the fact.

[
  {
    "k": 3,
    "e": 0.001,
    "c": "in_distribution",
    "support": 3583,
    "groups": 271,
    "chosen": {
      "none": 58,
      "pre": 1708,
      "post": 1793,
      "delta": 24
    },
    "methods": {
      "home": [
        2350,
        3583,
        0,
        0,
        0,
        0
      ],
      "pre": [
        2625,
        3506,
        3583,
        575,
        265,
        77
      ],
      "post": [
        2393,
        3297,
        3583,
        424,
        269,
        286
      ],
      "delta": [
        2297,
        3533,
        3583,
        189,
        215,
        50
      ],
      "adaptive": [
        2570,
        3374,
        3525,
        547,
        246,
        209
      ]
    }
  },
  {
    "k": 3,
    "e": 0.001,
    "c": "shifted_second_harmonic",
    "support": 3591,
    "groups": 271,
    "chosen": {
      "none": 63,
      "pre": 1705,
      "post": 1790,
      "delta": 33
    },
    "methods": {
      "home": [
        2328,
        3591,
        0,
        0,
        0,
        0
      ],
      "pre": [
        2669,
        3493,
        3591,
        629,
        238,
        98
      ],
      "post": [
        2391,
        3285,
        3591,
        465,
        275,
        306
      ],
      "delta": [
        2286,
        3517,
        3591,
        187,
        189,
        74
      ],
      "adaptive": [
        2570,
        3372,
        3528,
        575,
        252,
        219
      ]
    }
  },
  {
    "k": 3,
    "e": 0.01,
    "c": "in_distribution",
    "support": 3583,
    "groups": 271,
    "chosen": {
      "none": 913,
      "pre": 701,
      "post": 1969,
      "delta": 0
    },
    "methods": {
      "home": [
        2350,
        3583,
        0,
        0,
        0,
        0
      ],
      "pre": [
        2454,
        3582,
        3583,
        209,
        105,
        1
      ],
      "post": [
        2535,
        3572,
        3583,
        368,
        179,
        11
      ],
      "delta": [
        2354,
        3576,
        3583,
        34,
        26,
        7
      ],
      "adaptive": [
        2494,
        3574,
        2670,
        302,
        155,
        9
      ]
    }
  },
  {
    "k": 3,
    "e": 0.01,
    "c": "shifted_second_harmonic",
    "support": 3591,
    "groups": 271,
    "chosen": {
      "none": 912,
      "pre": 656,
      "post": 2023,
      "delta": 0
    },
    "methods": {
      "home": [
        2328,
        3591,
        0,
        0,
        0,
        0
      ],
      "pre": [
        2442,
        3580,
        3591,
        234,
        116,
        11
      ],
      "post": [
        2497,
        3566,
        3591,
        354,
        175,
        25
      ],
      "delta": [
        2320,
        3579,
        3591,
        30,
        32,
        12
      ],
      "adaptive": [
        2482,
        3571,
        2679,
        325,
        165,
        20
      ]
    }
  },
  {
    "k": 5,
    "e": 0.001,
    "c": "in_distribution",
    "support": 2672,
    "groups": 472,
    "chosen": {
      "none": 700,
      "pre": 1049,
      "post": 879,
      "delta": 44
    },
    "methods": {
      "home": [
        1911,
        2672,
        0,
        0,
        0,
        0
      ],
      "pre": [
        2032,
        2455,
        2672,
        371,
        130,
        217
      ],
      "post": [
        1660,
        2134,
        2672,
        219,
        162,
        538
      ],
      "delta": [
        1773,
        2500,
        2672,
        144,
        182,
        172
      ],
      "adaptive": [
        1973,
        2384,
        1972,
        343,
        123,
        288
      ]
    }
  },
  {
    "k": 5,
    "e": 0.001,
    "c": "shifted_second_harmonic",
    "support": 2663,
    "groups": 472,
    "chosen": {
      "none": 687,
      "pre": 1079,
      "post": 853,
      "delta": 44
    },
    "methods": {
      "home": [
        1885,
        2663,
        0,
        0,
        0,
        0
      ],
      "pre": [
        1962,
        2405,
        2663,
        356,
        148,
        258
      ],
      "post": [
        1659,
        2131,
        2663,
        212,
        151,
        532
      ],
      "delta": [
        1745,
        2496,
        2663,
        155,
        197,
        167
      ],
      "adaptive": [
        1870,
        2319,
        1976,
        303,
        153,
        344
      ]
    }
  },
  {
    "k": 5,
    "e": 0.01,
    "c": "in_distribution",
    "support": 2672,
    "groups": 472,
    "chosen": {
      "none": 1117,
      "pre": 594,
      "post": 961,
      "delta": 0
    },
    "methods": {
      "home": [
        1911,
        2672,
        0,
        0,
        0,
        0
      ],
      "pre": [
        1988,
        2657,
        2672,
        169,
        87,
        15
      ],
      "post": [
        1986,
        2631,
        2672,
        190,
        96,
        41
      ],
      "delta": [
        1900,
        2662,
        2672,
        37,
        43,
        10
      ],
      "adaptive": [
        2016,
        2655,
        1555,
        204,
        93,
        17
      ]
    }
  },
  {
    "k": 5,
    "e": 0.01,
    "c": "shifted_second_harmonic",
    "support": 2663,
    "groups": 472,
    "chosen": {
      "none": 1124,
      "pre": 594,
      "post": 941,
      "delta": 4
    },
    "methods": {
      "home": [
        1885,
        2663,
        0,
        0,
        0,
        0
      ],
      "pre": [
        1965,
        2646,
        2663,
        169,
        82,
        17
      ],
      "post": [
        1966,
        2632,
        2663,
        212,
        117,
        31
      ],
      "delta": [
        1883,
        2647,
        2663,
        47,
        38,
        16
      ],
      "adaptive": [
        1968,
        2653,
        1539,
        203,
        118,
        10
      ]
    }
  },
  {
    "k": 8,
    "e": 0.001,
    "c": "in_distribution",
    "support": 960,
    "groups": 152,
    "chosen": {
      "none": 504,
      "pre": 281,
      "post": 170,
      "delta": 5
    },
    "methods": {
      "home": [
        859,
        960,
        0,
        0,
        0,
        0
      ],
      "pre": [
        778,
        853,
        960,
        31,
        29,
        107
      ],
      "post": [
        743,
        808,
        960,
        20,
        22,
        152
      ],
      "delta": [
        824,
        917,
        960,
        13,
        20,
        43
      ],
      "adaptive": [
        793,
        866,
        456,
        27,
        27,
        94
      ]
    }
  },
  {
    "k": 8,
    "e": 0.001,
    "c": "shifted_second_harmonic",
    "support": 962,
    "groups": 152,
    "chosen": {
      "none": 496,
      "pre": 280,
      "post": 181,
      "delta": 5
    },
    "methods": {
      "home": [
        872,
        962,
        0,
        0,
        0,
        0
      ],
      "pre": [
        801,
        854,
        962,
        41,
        21,
        108
      ],
      "post": [
        757,
        811,
        962,
        17,
        20,
        151
      ],
      "delta": [
        819,
        915,
        962,
        12,
        27,
        47
      ],
      "adaptive": [
        814,
        865,
        466,
        31,
        16,
        97
      ]
    }
  },
  {
    "k": 8,
    "e": 0.01,
    "c": "in_distribution",
    "support": 960,
    "groups": 152,
    "chosen": {
      "none": 752,
      "pre": 76,
      "post": 132,
      "delta": 0
    },
    "methods": {
      "home": [
        859,
        960,
        0,
        0,
        0,
        0
      ],
      "pre": [
        855,
        955,
        960,
        10,
        13,
        5
      ],
      "post": [
        861,
        952,
        960,
        15,
        10,
        8
      ],
      "delta": [
        850,
        955,
        960,
        4,
        9,
        5
      ],
      "adaptive": [
        858,
        957,
        208,
        13,
        14,
        3
      ]
    }
  },
  {
    "k": 8,
    "e": 0.01,
    "c": "shifted_second_harmonic",
    "support": 962,
    "groups": 152,
    "chosen": {
      "none": 770,
      "pre": 75,
      "post": 117,
      "delta": 0
    },
    "methods": {
      "home": [
        872,
        962,
        0,
        0,
        0,
        0
      ],
      "pre": [
        868,
        955,
        962,
        13,
        10,
        7
      ],
      "post": [
        873,
        953,
        962,
        18,
        12,
        9
      ],
      "delta": [
        864,
        956,
        962,
        4,
        7,
        6
      ],
      "adaptive": [
        881,
        961,
        192,
        20,
        10,
        1
      ]
    }
  }
]

## Reproduction

Run `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-003/experiment_selection.js`. `experiment_report.json` generated by the same functions in a JS isolate. Compare counts exactly, floats with tolerance across engines. Independent fresh checkout / CI not yet run. This is active selection of an observation channel, not physical intervention on the process. Future gate: prospectively acquire independent traces with calibrated instruments; compare against continuous history matching, parameter-aware and other reasonable baselines; explicit model misspecification, cost and uncertainty; no ontology expansion without evidence. Preserve negative results and all drafts.
