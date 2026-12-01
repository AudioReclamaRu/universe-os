# Observer escape 030 — designing the minimum capability extension

Additive draft stacked on PR #46 (b90cb2b0163b39e00741e96938e8bf9345c23e19). Standard finite deterministic automata and exhaustive discrete design, not new physics. A base model declares exact observations, deterministic total transitions and target properties. Candidate extensions add a deterministic sensor (read simultaneously with base output) or a total transition; positive integer acquisition costs are given externally. The combined reading is an injectively assigned class ID of the tuple; no information is lost. No changes to existing dynamics, no stochastic sensors, no action costs per step, no physical intervention. Evaluate all 2^k subsets (k<=8; explicit model and work bounds), run the frozen 029 refinement to stability. For each target count states whose entire stable class shares target value and unordered same-class pairs with different target values. Zero conflicting pairs is necessary and sufficient for target constancy on the observational quotient. Counts are not probabilities. Every cover edge in the subset lattice is verified to refine partitions and not reduce target identifiability. Rank all target-sufficient menus by externally declared additive acquisition cost; enumerate all cheapest ties, count all strictly cheaper menus, return impossible within the complete catalogue with a conflicting pair if none suffices. Budget failure throws, never calls incomplete search optimal. This is optimum for pairwise observational distinguishability of different target values, NOT guaranteed initial-state identification by one nonresettable adaptive run. Costs are illustrative, not empirical instrument prices.

Constructed synergy control: four states; base output marks only state0, stay. Hidden swap (1 2) and visible swap (0 1) individually insufficient to separate all states. Combined menu has four singleton classes. State2 membership target also requires both. Base observation requires zero expansion. Incomplete menu provides a negative certificate. Destructive counterexample: initial candidates0,1,2 with same reading; test_a and test_b distinguish every pair individually but each first action merges some pair into the same absorbing state. Thus even a fully pairwise distinguishable initial set need not admit universal adaptive initial-state identification without a reset or independently repeatable preparation. No such preparation is assumed by the implementation. Independent product-graph BFS on 24 small seeded models across 192 menus checks every pair, target-conflict counts and optimum cost.

## Archive experiment

Reuse stage 029 [volcano map data](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/volcano.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/datasets/volcano.csv), pinned Git blob 11b0529b29c6055528dc6d2430924a4095a26b44. Ross Ihaka digitized Maunga Whau topographic map, 87x61 cells, 10m spacing; documentation explicitly cautions against accuracy. All 5307 original archive cells, no interpolation. Base reads floor(height/10), stay; candidate clamped index motions in each of four row/column directions and exact archived remainder height%10. Remainder is an engineered virtual sensor, not a discovered instrument; with bin reading yields exact archived value. Boundaries clamp, no separate blocked signal. Target grid position, exact archived height, column-forward change sign, height>=150. Compare all 32 menus; regressions match frozen 029 class counts at five relevant menus. Three illustrative acquisition-cost scenarios: all one; sensor three; each motion three. Exact min-cost within each chosen finite catalogue; no assumption of independence, real motion, noise or field measurements. Source already inspected in 029; not an independent experiment. No physical spin, causal, instrument or trading qualification. Dataset, menu, targets and costs chosen by author.

## Reproduce

```sh
node capability_observer.js selftest
node capability_observer.js design catalogue_example.json
node capability_observer.js benchmark volcano.csv
```

Fetch exact decoded archive at https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/11b0529b29c6055528dc6d2430924a4095a26b44. Core code and data actually executed in V8 isolate, connector Git blob identities checked, not local byte hash. CLI verifies actual archive bytes; new CLI and independent CI remain pending. 18 new unit assertions, 24 small models, 192 menus, 2032 pairwise BFS comparisons; previous 029 tests replayed (23 unit checks, 692 pair checks). No changes to prior modules, ontology or deployment.

## Results

{
  "tests": {
    "checks": 18,
    "independent_models": 24,
    "independent_menus": 192,
    "independent_pair_BFS": 2032
  },
  "previous": {
    "checks": 23,
    "independent_small_machines": 60,
    "independent_pair_BFS": 692
  },
  "control": {
    "classes": [
      2,
      2,
      3,
      4
    ],
    "minimum": [
      {
        "id": "state",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 2,
        "minimal_menus": [
          {
            "mask": 3,
            "extensions": [
              "swap_hidden",
              "swap_visible"
            ],
            "classes": 4,
            "depth": 2
          }
        ],
        "strictly_cheaper_menus_checked": 3
      },
      {
        "id": "initial_observation",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 0,
        "minimal_menus": [
          {
            "mask": 0,
            "extensions": [],
            "classes": 2,
            "depth": 0
          }
        ],
        "strictly_cheaper_menus_checked": 0
      },
      {
        "id": "hidden_pair_label",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 2,
        "minimal_menus": [
          {
            "mask": 3,
            "extensions": [
              "swap_hidden",
              "swap_visible"
            ],
            "classes": 4,
            "depth": 2
          }
        ],
        "strictly_cheaper_menus_checked": 3
      }
    ],
    "destructive": {
      "type": "CONSTRUCTED_NONRESETTABLE_DIAGNOSTIC_COUNTEREXAMPLE",
      "initial_candidates": [
        0,
        1,
        2
      ],
      "pairwise_distinguishable": true,
      "pairs": [
        {
          "states": [
            0,
            1
          ],
          "minimum_word": 1
        },
        {
          "states": [
            0,
            2
          ],
          "minimum_word": 1
        },
        {
          "states": [
            1,
            2
          ],
          "minimum_word": 1
        }
      ],
      "first_action_traps": [
        {
          "first_action": "test_a",
          "irreversibly_merged_initial_states": [
            1,
            2
          ],
          "current_state": 4,
          "reading": 0
        },
        {
          "first_action": "test_b",
          "irreversibly_merged_initial_states": [
            0,
            2
          ],
          "current_state": 4,
          "reading": 0
        }
      ],
      "universal_adaptive_initial_state_identification": false
    }
  },
  "archive": {
    "cells": 5307,
    "subsets": 32,
    "monotonicity": 80,
    "base": {
      "mask": 0,
      "extensions": [],
      "cost": 0,
      "classes": 11,
      "depth": 0,
      "targets": [
        {
          "id": "grid_position",
          "identified_states": 0,
          "unresolved_conflicting_pairs": 1682960,
          "witness": {
            "states": [
              0,
              1
            ],
            "target_values": [
              0,
              1
            ],
            "stable_class": 0
          }
        },
        {
          "id": "exact_archived_height",
          "identified_states": 0,
          "unresolved_conflicting_pairs": 1493449,
          "witness": {
            "states": [
              0,
              2
            ],
            "target_values": [
              100,
              101
            ],
            "stable_class": 0
          }
        },
        {
          "id": "column_forward_height_change_sign",
          "identified_states": 0,
          "unresolved_conflicting_pairs": 1003409,
          "witness": {
            "states": [
              0,
              1
            ],
            "target_values": [
              0,
              1
            ],
            "stable_class": 0
          }
        },
        {
          "id": "height_at_least_150",
          "identified_states": 5307,
          "unresolved_conflicting_pairs": 0,
          "witness": null
        }
      ],
      "verified_transitions": 5307
    },
    "unit": [
      {
        "id": "grid_position",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 2,
        "minimal_menus": [
          {
            "mask": 3,
            "extensions": [
              "cplus",
              "cminus"
            ],
            "classes": 5307,
            "depth": 47
          },
          {
            "mask": 12,
            "extensions": [
              "rplus",
              "rminus"
            ],
            "classes": 5307,
            "depth": 50
          }
        ],
        "strictly_cheaper_menus_checked": 6
      },
      {
        "id": "exact_archived_height",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 1,
        "minimal_menus": [
          {
            "mask": 16,
            "extensions": [
              "height_remainder"
            ],
            "classes": 102,
            "depth": 0
          }
        ],
        "strictly_cheaper_menus_checked": 1
      },
      {
        "id": "column_forward_height_change_sign",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 2,
        "minimal_menus": [
          {
            "mask": 3,
            "extensions": [
              "cplus",
              "cminus"
            ],
            "classes": 5307,
            "depth": 47
          },
          {
            "mask": 12,
            "extensions": [
              "rplus",
              "rminus"
            ],
            "classes": 5307,
            "depth": 50
          },
          {
            "mask": 17,
            "extensions": [
              "cplus",
              "height_remainder"
            ],
            "classes": 4828,
            "depth": 19
          }
        ],
        "strictly_cheaper_menus_checked": 6
      },
      {
        "id": "height_at_least_150",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 0,
        "minimal_menus": [
          {
            "mask": 0,
            "extensions": [],
            "classes": 11,
            "depth": 0
          }
        ],
        "strictly_cheaper_menus_checked": 0
      }
    ],
    "sensor_expensive": [
      {
        "id": "grid_position",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 2,
        "minimal_menus": [
          {
            "mask": 3,
            "extensions": [
              "cplus",
              "cminus"
            ],
            "classes": 5307,
            "depth": 47
          },
          {
            "mask": 12,
            "extensions": [
              "rplus",
              "rminus"
            ],
            "classes": 5307,
            "depth": 50
          }
        ],
        "strictly_cheaper_menus_checked": 5
      },
      {
        "id": "exact_archived_height",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 2,
        "minimal_menus": [
          {
            "mask": 3,
            "extensions": [
              "cplus",
              "cminus"
            ],
            "classes": 5307,
            "depth": 47
          },
          {
            "mask": 12,
            "extensions": [
              "rplus",
              "rminus"
            ],
            "classes": 5307,
            "depth": 50
          }
        ],
        "strictly_cheaper_menus_checked": 5
      },
      {
        "id": "column_forward_height_change_sign",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 2,
        "minimal_menus": [
          {
            "mask": 3,
            "extensions": [
              "cplus",
              "cminus"
            ],
            "classes": 5307,
            "depth": 47
          },
          {
            "mask": 12,
            "extensions": [
              "rplus",
              "rminus"
            ],
            "classes": 5307,
            "depth": 50
          }
        ],
        "strictly_cheaper_menus_checked": 5
      },
      {
        "id": "height_at_least_150",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 0,
        "minimal_menus": [
          {
            "mask": 0,
            "extensions": [],
            "classes": 11,
            "depth": 0
          }
        ],
        "strictly_cheaper_menus_checked": 0
      }
    ],
    "motion_expensive": [
      {
        "id": "grid_position",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 6,
        "minimal_menus": [
          {
            "mask": 3,
            "extensions": [
              "cplus",
              "cminus"
            ],
            "classes": 5307,
            "depth": 47
          },
          {
            "mask": 12,
            "extensions": [
              "rplus",
              "rminus"
            ],
            "classes": 5307,
            "depth": 50
          }
        ],
        "strictly_cheaper_menus_checked": 10
      },
      {
        "id": "exact_archived_height",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 1,
        "minimal_menus": [
          {
            "mask": 16,
            "extensions": [
              "height_remainder"
            ],
            "classes": 102,
            "depth": 0
          }
        ],
        "strictly_cheaper_menus_checked": 1
      },
      {
        "id": "column_forward_height_change_sign",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 4,
        "minimal_menus": [
          {
            "mask": 17,
            "extensions": [
              "cplus",
              "height_remainder"
            ],
            "classes": 4828,
            "depth": 19
          }
        ],
        "strictly_cheaper_menus_checked": 6
      },
      {
        "id": "height_at_least_150",
        "status": "MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",
        "minimum_cost": 0,
        "minimal_menus": [
          {
            "mask": 0,
            "extensions": [],
            "classes": 11,
            "depth": 0
          }
        ],
        "strictly_cheaper_menus_checked": 0
      }
    ],
    "full": {
      "mask": 31,
      "extensions": [
        "cplus",
        "cminus",
        "rplus",
        "rminus",
        "height_remainder"
      ],
      "cost": 5,
      "classes": 5307,
      "depth": 7,
      "targets": [
        {
          "id": "grid_position",
          "identified_states": 5307,
          "unresolved_conflicting_pairs": 0,
          "witness": null
        },
        {
          "id": "exact_archived_height",
          "identified_states": 5307,
          "unresolved_conflicting_pairs": 0,
          "witness": null
        },
        {
          "id": "column_forward_height_change_sign",
          "identified_states": 5307,
          "unresolved_conflicting_pairs": 0,
          "witness": null
        },
        {
          "id": "height_at_least_150",
          "identified_states": 5307,
          "unresolved_conflicting_pairs": 0,
          "witness": null
        }
      ],
      "verified_transitions": 26535
    }
  }
}
