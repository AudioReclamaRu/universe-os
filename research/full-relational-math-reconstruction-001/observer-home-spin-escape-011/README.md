# Observer escape 011 — recorded absence versus missing observation

Stacked on PR #27 (a96a5624806dff993ff658bb9effd8cbb32c304d). External public historical monthly sunspot-number series, R datasets::sunspot.month, WDC-SILSO / Royal Observatory of Belgium. [R documentation](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/sunspot.month.html); immutable CSV Git blob 4633c6034d69e76b4274d9bf1503bec43f07c92c from vincentarelbundock/Rdatasets/csv/datasets/sunspot.month.csv. This is a recalibrated published index, not raw instrument exposure logs or a point-process event count. Historical recalibration means retrospective, not real-time vintage forecasting. A published exact zero is only a negative observation in this index. Physical absence, original daily coverage and detection efficiency are not established. No ASTRAEA qualification, no deployment, no change to legacy runtime.

## Observation contract

Three states: recorded positive, recorded zero, unknown. Unknown does not update the event likelihood, and is not claimed to be ignorable for all purposes: missingness may itself be informative and would need a separate model. With event probability q and conditional detection probability d, assuming no false positive and a valid observation attempt, P(recorded zero|q,d)=1-qd. Self-information is -log2(1-qd), relative to that hypothesis and observation mechanism. Unknown q/d -> undefined; d=0 -> zero event evidence; q=d=1 and zero -> contradiction of the idealized model. No empirical q or d for this archive inferred. The chain rule sums conditional surprise, not independent marginal surprises of correlated zeros. Comparing hypotheses requires a likelihood ratio, not the surprise under one hypothesis alone.

## Frozen exploratory protocol

Source row positions split chronologically 60/20/20 before evaluation. No cross-partition history or targets. Target is whether the published index next month is positive, conditional on a current observed zero. Require 12 consecutive recorded months including anchor, known run start after a positive in same partition, and known next month. Missing rows break run knowledge until a positive. All exclusions counted. Train only; validation and test diagnostic, no tuning or refit. Markov baseline: Beta(1,1)-smoothed next-positive rate for all eligible zero anchors. Duration operator: bins 1,2,3+ consecutive observed zero months, shrink each rate toward baseline with 8 pseudo-observations. Context baseline: same smoothing, fixed context of 12-month index mean (<=5, <=20, >20), number of zero months (<=2, >2), and previous month zero flag. Context+duration operator uses joint cells and shrinkage toward context with 8 pseudo-observations. These are functions of recorded history, not additional information beyond full history. No optimization of bins, threshold, prior strength, or target on test outcomes; author-selected, not independently preregistered. Primary log loss in nats, Brier secondary, matched coverage. Report descriptive paired error difference and block resampling of contiguous fixed 132-month calendar blocks (2,000 draws, unequal last block, skip empty draws). Few solar-cycle-scale blocks and potential serial dependence limit inference; exploratory gate requires >=20 distinct zero runs and >=10 nonempty blocks as conservative design criteria, not sufficient conditions for independence. Do not infer physical or predictive superiority from sparse positive evidence. Deliberate masking every 17th month in test is a negative engineering control: not actual missing coverage, no performance claim. Compare safe unknown handling versus invalid zero-imputation and count fabricated eligible anchors/targets. Retain all results. No paid/local worker dispatch, no live trading.

## Results

{
  "status": "INSUFFICIENT_INDEPENDENT_TEMPORAL_BLOCKS",
  "tests": 20,
  "source_rows": 3310,
  "definition": "published monthly sunspot index exactly zero; not physical absence or coverage proof",
  "splits": [
    {
      "first_row": 1,
      "last_row": 1986,
      "counts": {
        "positive": 1920,
        "zero": 66,
        "unknown": 0,
        "eligible": 66,
        "ineligible_zero": 0
      }
    },
    {
      "first_row": 1987,
      "last_row": 2648,
      "counts": {
        "positive": 662,
        "zero": 0,
        "unknown": 0,
        "eligible": 0,
        "ineligible_zero": 0
      }
    },
    {
      "first_row": 2649,
      "last_row": 3310,
      "counts": {
        "positive": 661,
        "zero": 1,
        "unknown": 0,
        "eligible": 1,
        "ineligible_zero": 0
      }
    }
  ],
  "training": {
    "p": 0.47058823529411764,
    "n": 66,
    "byDuration": [
      [
        "1",
        {
          "n": 31,
          "positive": 21
        }
      ],
      [
        "2",
        {
          "n": 10,
          "positive": 5
        }
      ],
      [
        "3+",
        {
          "n": 25,
          "positive": 5
        }
      ]
    ],
    "contextGroups": 9,
    "jointGroups": 11
  },
  "validation": {
    "n": 0,
    "distinct_runs": 0,
    "next_positive": 0,
    "byDuration": {
      "1": {
        "n": 0,
        "positive": 0
      },
      "2": {
        "n": 0,
        "positive": 0
      },
      "3+": {
        "n": 0,
        "positive": 0
      }
    },
    "scores": {
      "markov": {
        "logloss": null,
        "brier": null
      },
      "duration": {
        "logloss": null,
        "brier": null
      },
      "context": {
        "logloss": null,
        "brier": null
      },
      "context_duration": {
        "logloss": null,
        "brier": null
      }
    }
  },
  "test": {
    "n": 1,
    "distinct_runs": 1,
    "next_positive": 1,
    "byDuration": {
      "1": {
        "n": 1,
        "positive": 1
      },
      "2": {
        "n": 0,
        "positive": 0
      },
      "3+": {
        "n": 0,
        "positive": 0
      }
    },
    "scores": {
      "markov": {
        "logloss": 0.7537718023763802,
        "brier": 0.28027681660899656
      },
      "duration": {
        "logloss": 0.454142156503481,
        "brier": 0.13323050533590852
      },
      "context": {
        "logloss": 0.6461411381840148,
        "brier": 0.22651491320884212
      },
      "context_duration": {
        "logloss": 0.5745542315200166,
        "brier": 0.1910076670032891
      }
    }
  },
  "paired_logloss_gain_nats": 0.07158690666399814,
  "blockAudit": {
    "size_months": 132,
    "blocks": [
      {
        "n": 0,
        "gain": 0
      },
      {
        "n": 0,
        "gain": 0
      },
      {
        "n": 0,
        "gain": 0
      },
      {
        "n": 1,
        "gain": 0.07158690666399814
      },
      {
        "n": 0,
        "gain": 0
      },
      {
        "n": 0,
        "gain": 0
      }
    ],
    "nonempty": 1,
    "bootstrap_draws": 1337,
    "interval": [
      0.07158690666399814,
      0.07158690666399814
    ],
    "qualification": "DESCRIPTIVE_FEW_SOLAR_CYCLE_SCALE_BLOCKS"
  },
  "missingControl": {
    "control": "DELIBERATE_PERIODIC_MASK_NOT_REAL_SENSOR_FAILURE",
    "removedPositive": 38,
    "removedZero": 0,
    "safeCounts": {
      "positive": 623,
      "zero": 1,
      "unknown": 38,
      "eligible": 0,
      "ineligible_zero": 1
    },
    "naiveCounts": {
      "positive": 623,
      "zero": 39,
      "unknown": 0,
      "eligible": 39,
      "ineligible_zero": 0
    },
    "naiveAnchorsOnUnknown": 38,
    "naiveTargetsOnUnknown": 0,
    "safeEligibleAnchors": 0,
    "naiveEligibleAnchors": 39
  },
  "modelConditionalExamples": {
    "same_q": 0.8,
    "perfect_detection": {
      "status": "MODEL_CONDITIONAL",
      "probability": 0.19999999999999996,
      "bits": 2.3219280948873626
    },
    "imperfect_detection": {
      "status": "MODEL_CONDITIONAL",
      "probability": 0.8,
      "bits": 0.3219280948873623
    },
    "no_detection": {
      "status": "MODEL_CONDITIONAL",
      "probability": 1,
      "bits": 0
    },
    "unknown": {
      "status": "UNKNOWN_NO_EVENT_LIKELIHOOD_UPDATE"
    }
  },
  "source_git_blob": "4633c6034d69e76b4274d9bf1503bec43f07c92c",
  "parent": "a96a5624806dff993ff658bb9effd8cbb32c304d"
}

Reproduce: retrieve exact Git blob via https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/4633c6034d69e76b4274d9bf1503bec43f07c92c (decode base64 content), run `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-011/absence_observer.js sunspot.month.csv`. The report was generated by the same functions on connector-returned text; independent fresh-checkout CI pending. No new ontology or physical inference. Preserve null results. Future qualified absence inference requires documented observation opportunities, exposure/detection and missingness model, independent prospective verification, and comparison against full-history baselines.
