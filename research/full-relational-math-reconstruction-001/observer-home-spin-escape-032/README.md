# Observer escape 032 — model boundary and testable refinement

Additive draft stacked on PR #48 (4afb5b98898e1c99f9c5ad07cef2fb5782dd1dbf). Standard finite conditional response tables, empirical partial identification, and chronological forecast evaluation; not a new physical theory or autonomous discovery of a law. A contract declares categorical response labels, base context fields and finite costed extra fields. Every eligible case with identical context must share a target under a deterministic function of that context. Minimum number of case-label disagreements over ALL deterministic functions of the declared context is sum over contexts of (n - largest label count), attained by modal mapping. If this lower bound exceeds the declared total disagreement budget, reject this response class conditional on the records and assumptions. This is not a measurement-error estimator or proof that stochasticity, hidden state, missing mechanisms or faulty data are the cause. Model rejection does not establish a unique replacement. Compatible finite records are not a proof of future determinism. Exact conflicting pair witness retained; no vacuous certainty if no eligible records. Missing context or target null excluded, never zero-filled. Record time ordering verified structurally, not authenticated. Candidate selection is restricted to up to six supplied variables, positive integer costs, <=10000 rows. Matched comparisons use the same common complete cohort, while base is also audited on all available rows. Enumerate all subsets and verify monotone nonincrease of disagreement bound. Report cheapest compatible subsets within catalogue or none. No new sensor, external action or acquisition of unavailable features.

Constructed control: constant visible reading and action, output XOR of two supplied extra bits. Base conflicts; neither bit alone resolves it; both resolve it, irrelevant constant adds no value. A declared error budget of four changes the admissibility result. Unknown rows explicitly excluded. Unique-row-key memorization is a deliberately invalid generalization control: it can fit finite observations perfectly without explanatory content. Independent exhaustive enumeration of all functions on small observed contexts checks the disagreement bound for 256 cases. Prior stage031 exact policy tests rerun.

## New historical archive

[R quantreg MelTemp documentation](https://vincentarelbundock.github.io/Rdatasets/doc/quantreg/MelTemp.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/quantreg/MelTemp.csv), pinned Git blob 87fc786a0ee6c4eac433bfbf49c8a207a474bb57. All 3650 daily maximum temperature records Melbourne 1981–1990, leap days omitted per source. Validate archive index and time coordinate, complete numeric values. No external realtime timestamps. Target is next recorded daily maximum temperature category (Celsius <15, 15 to <25, >=25); base is current coarse category. Generated fixed feature menu: previous one/two categories, quarter of 365-day year, current finer 5-degree bin, sign of current minus previous temperature. All computable at cutoff; no future target features. These are chosen representational changes, not additional hardware sensors or new physical variables. Train 1981–86, validate 1987–88, test 1989–90, with two prior days and target entirely inside each partition. No fit across partition boundaries. Exact 32-subset deterministic audit on training, zero disagreement budget as a stress test of noiseless deterministic representation, not a realistic noise claim. Report heldout standalone contradictions and frozen training support: unseen key, known mixed, known unique agrees/contradicts, seen context new target. For probabilistic forecasting, matched categorical count tables with 16 pseudo-observations toward train Laplace-smoothed climatology. Select single subset by validation log loss (including base, ties enumeration order). Comparators climatology, coarse current, season only, and a continuous standardized ridge AR3 regression with sin/cos annual phase and training residual empirical CDF converted to three category probabilities (Laplace add one per class, lambda .001 nonintercept). No test fitting or choice. All candidate test scores retained for transparency, no claim of multiple independent tests. Compare selected to base and strongest comparator chosen on validation. Exploratory gate: nonempty expansion, >=1% relative improvement in validation and test against both, and positive lower paired block-bootstrap descriptive bounds for 30/90 archive-day blocks, 2000 draws. Blocks are dependent in general, particularly just two test years; not formal independent coverage or scientific confirmation. Unique-index negative control uses training row index as deliberately unrepeatable identifier: training fit may be exact, heldout contexts unseen and probability falls back to training climatology. Not eligible for selection. Archive, feature grammar, thresholds, costs, splits, smoothing, comparators and acceptance criterion author-selected; not externally preregistered. Distinguish failure of coarse noiseless deterministic mapping, ability to reduce finite conflicts, and probabilistic gain. Even passing gate would not identify physical mechanism, prove randomness or new degrees of freedom. No real-time observation, ASTRAEA qualification, ontology or deployment changes.

## Reproduce

```sh
node model_boundary_observer.js selftest
node model_boundary_observer.js control
node model_boundary_observer.js audit contract_example.json
node model_boundary_observer.js benchmark MelTemp.csv
```

Retrieve exact decoded archive at https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/87fc786a0ee6c4eac433bfbf49c8a207a474bb57. Core actually executed in V8 on connector-fetched pinned 029–031 code and archive (connector blob identities checked, not local byte hash). First attempted execution exposed immutable witness variable assignment in heldout-support diagnostic; fixed before publication and reran all checks. CLI checks input bytes; new CLI from clean checkout and independent CI remain pending. 24 new unit assertions, 256 independent exhaustive response-function comparisons; previous 031 18 unit checks and 232 bounded-recursion comparisons. No physical, causal, instrument or trading admission.

## Results

{
  "tests": {
    "checks": 24,
    "independent_function_class_enumerations": 256
  },
  "previous": {
    "checks": 18,
    "generated_models": 48,
    "independent_contracts": 180,
    "bounded_recursion_comparisons": 232
  },
  "control": {
    "base_errors": 4,
    "minimum": [
      {
        "mask": 3,
        "fields": [
          "visible",
          "action",
          "bit_a",
          "bit_b"
        ],
        "minimum_disagreements": 0
      }
    ],
    "cost": 2
  },
  "archive": {
    "status": "PREDICTIVE_GAIN_NOT_ESTABLISHED_AGAINST_ALL_BASELINES",
    "partition": {
      "train": {
        "years": "1981-1986",
        "n": 2187
      },
      "validation": {
        "years": "1987-1988",
        "n": 727
      },
      "test": {
        "years": "1989-1990",
        "n": 727
      }
    },
    "catalogue_status": "NO_COMPATIBLE_EXPANSION_IN_DECLARED_CATALOGUE",
    "base": {
      "contexts": 3,
      "minimum_errors": 676,
      "mixed_rows": 2187,
      "witness": {
        "context": [
          2
        ],
        "records": [
          {
            "id": "day3",
            "target": 1
          },
          {
            "id": "day7",
            "target": 2
          }
        ]
      }
    },
    "full": {
      "contexts": 145,
      "minimum_errors": 604,
      "mixed_rows": 2082
    },
    "selected": {
      "mask": 12,
      "fields": [
        "current",
        "season",
        "fine"
      ],
      "training": {
        "mask": 12,
        "cost": 2,
        "status": "CONTRADICTED_DETERMINISTIC_RESPONSE_CLASS",
        "fields": [
          "current",
          "season",
          "fine"
        ],
        "eligible": 2187,
        "unknown_or_incomplete": 0,
        "contexts": 23,
        "mixed_contexts": 21,
        "mixed_rows": 2178,
        "minimum_disagreements": 627,
        "declared_error_budget": 0,
        "witness": {
          "context": [
            2,
            0,
            6
          ],
          "records": [
            {
              "id": "day3",
              "target": 1
            },
            {
              "id": "day12",
              "target": 2
            }
          ]
        }
      },
      "validation": {
        "n": 727,
        "log_loss_bits": 0.9147099277365515,
        "brier": 0.40005583113652726,
        "accuracy": 0.7070151306740028
      },
      "test": {
        "n": 727,
        "log_loss_bits": 0.8941443043365126,
        "brier": 0.39564659428167936,
        "accuracy": 0.7152682255845942
      },
      "heldout": {
        "unseen_context": 0,
        "seen_mixed": 725,
        "seen_unique_agrees": 2,
        "seen_unique_contradicts": 0,
        "seen_context_new_target": 0,
        "unique_training_context_contradiction_witness": null
      },
      "test_audit": {
        "status": "CONTRADICTED_DETERMINISTIC_RESPONSE_CLASS",
        "fields": [
          "current",
          "season",
          "fine"
        ],
        "eligible": 727,
        "unknown_or_incomplete": 0,
        "contexts": 20,
        "mixed_contexts": 18,
        "mixed_rows": 724,
        "minimum_disagreements": 200,
        "declared_error_budget": 0,
        "witness": {
          "context": [
            2,
            0,
            6
          ],
          "records": [
            {
              "id": "day2923",
              "target": 1
            },
            {
              "id": "day2934",
              "target": 2
            }
          ]
        }
      }
    },
    "validation_baselines": {
      "climatology": {
        "n": 727,
        "log_loss_bits": 1.337245186066803,
        "brier": 0.5418174594660933,
        "accuracy": 0.6258596973865199
      },
      "coarse_state": {
        "n": 727,
        "log_loss_bits": 1.0055168573841504,
        "brier": 0.4209996372673297,
        "accuracy": 0.7056396148555708
      },
      "season_only": {
        "n": 727,
        "log_loss_bits": 1.098064256622683,
        "brier": 0.48476452037974066,
        "accuracy": 0.5955983493810179
      },
      "continuous_seasonal_AR3": {
        "n": 727,
        "log_loss_bits": 0.9012727636554152,
        "brier": 0.3995629421165133,
        "accuracy": 0.7028885832187071
      }
    },
    "test_baselines": {
      "climatology": {
        "n": 727,
        "log_loss_bits": 1.3935128027486876,
        "brier": 0.5707250173315955,
        "accuracy": 0.5873452544704264
      },
      "coarse_state": {
        "n": 727,
        "log_loss_bits": 1.001206314418319,
        "brier": 0.42081514634192324,
        "accuracy": 0.7152682255845942
      },
      "season_only": {
        "n": 727,
        "log_loss_bits": 1.06327896330358,
        "brier": 0.48515498794470224,
        "accuracy": 0.5997248968363136
      },
      "continuous_seasonal_AR3": {
        "n": 727,
        "log_loss_bits": 0.8838571096715955,
        "brier": 0.3910519657377511,
        "accuracy": 0.7083906464924347
      }
    },
    "strongest": "continuous_seasonal_AR3",
    "comparisons": {
      "coarse_state": {
        "validation_relative_gain": 0.09030870937741706,
        "test_relative_gain": 0.10693301524372355,
        "blocks": [
          {
            "block_days": 30,
            "nonempty_blocks": 25,
            "mean_baseline_minus_expansion_bits": 0.10706201008180179,
            "descriptive_interval": [
              0.07587665268973423,
              0.13934104427945188
            ]
          },
          {
            "block_days": 90,
            "nonempty_blocks": 9,
            "mean_baseline_minus_expansion_bits": 0.10706201008180183,
            "descriptive_interval": [
              0.08915535120010422,
              0.12589293969891227
            ]
          }
        ]
      },
      "continuous_seasonal_AR3": {
        "validation_relative_gain": -0.014909098136547833,
        "test_relative_gain": -0.011638979369345588,
        "blocks": [
          {
            "block_days": 30,
            "nonempty_blocks": 25,
            "mean_baseline_minus_expansion_bits": -0.010287194664922531,
            "descriptive_interval": [
              -0.06040906202419788,
              0.050338332991811605
            ]
          },
          {
            "block_days": 90,
            "nonempty_blocks": 9,
            "mean_baseline_minus_expansion_bits": -0.010287194664922525,
            "descriptive_interval": [
              -0.04780662285419664,
              0.04150420091559148
            ]
          }
        ]
      }
    },
    "memorization": {
      "training": {
        "status": "NOT_CONTRADICTED_ON_ELIGIBLE_ROWS",
        "fields": [
          "current",
          "unique_index"
        ],
        "eligible": 2187,
        "unknown_or_incomplete": 0,
        "contexts": 2187,
        "mixed_contexts": 0,
        "mixed_rows": 0,
        "minimum_disagreements": 0,
        "declared_error_budget": 0,
        "witness": null
      },
      "test": {
        "unseen_context": 727,
        "seen_mixed": 0,
        "seen_unique_agrees": 0,
        "seen_unique_contradicts": 0,
        "seen_context_new_target": 0,
        "unique_training_context_contradiction_witness": null
      },
      "test_score": {
        "n": 727,
        "log_loss_bits": 1.3934919778046475,
        "brier": 0.5707192119961491,
        "accuracy": 0.5873452544704264
      }
    }
  }
}
