# Observer escape 021 — mutually translated observers and historical disagreement

Stacked on PR #37 (8b7bd6cec6b674c67906c46f8eb6fe13f2def31b), additive only. Two distinct questions: coordinate equivalence when an invertible translation is known, and empirical robustness across different human observers when no truth reference is available. Neither establishes a new physical symmetry or observer-independent ontology.

## Exact engineering control

Constructed 3-state/3-reading classical joint stochastic kernel with three actions and declared prior. Apply every pair of independent state and reading permutations (6x6), mapping initial belief and both pre/post state indices consistently. Use existing 020 statistics/transition/replay and 018 entropy. Compare reading distribution and post-state marginal after coordinate translation, mutual information about pre/post state, expected unequal-label probability, information per cost and requested action. Compare posterior and outcome probability for every action and reading. Action IDs/costs held fixed. Check all 6x6x6 triangles of known translations on the prior vector; constructive group consistency, not inferred calibration or proof of arbitrary observer equivalence. Collapse two reading categories through a known surjection and verify nonincrease of pre/post information and preserved state transition label-change probability; coarse observer loses information, cannot be uniquely inverted. Ordinary classical finite probability and finite relabeling controls, not physical measurements, coordinate-covariance theorem of nature, or quantum model.

## Historical multiple-observer archive

[Raymond Pearl 1911, The Personal Equation In Breeding Experiments Involving Certain Characters of Maize](https://vincentarelbundock.github.io/Rdatasets/doc/agridat/pearl.kernels.html), via agridat::pearl.kernels. [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/agridat/pearl.kernels.csv), pinned Git blob a2bc568a823281e9a226ff23c331ea765005ae10. 59 observed count vectors from 15 observers classifying the same four ears into yellow starchy, yellow sweet, white starchy, white sweet. Ear11/Obs15 absent: unknown, never imputed. Original archive order and count discrepancies preserved. Observers' statistical independence, blinding, actual kernel-by-kernel ground truth, completeness of counting and source transcription accuracy are not established. No new biological experiment or Mendelian hypothesis test; no majority treated as truth.

Audit total count ranges and modal agreement (not accuracy), per-category ranges and mean/max pairwise total variation of normalized class compositions. Exact integer elimination on within-ear differences yields rank and nullity of linear functionals of four raw counts constant across all recorded observers within each ear. No intercept counted; zero nullity does not exclude nonlinear or approximate invariants. Tests observed invariance, not conservation in the physical object. Check total count ordering for all six pairs of ears on common observers and whether full observed count intervals are disjoint. Pair comparisons dependent; unanimous ordering is only an empirical archive invariant, not population probability. Enumerate seven unordered nontrivial bipartitions of four categories; normalize counts and rank by average within-ear pairwise absolute disagreement (binary total variation) over ears 08–10, then report all seven on ear11 without refitting. Coarsening necessarily cannot increase TV, so lower disagreement alone is not evidence of more accurate classification; can also discard scientifically relevant distinctions. One held-out ear only, retrospective analyst had seen archive during source inspection; not independently preregistered or confirmatory. No scoring by agreement with a privileged observer, no physical or causal truth claim. Choices of archive, metrics, projection catalogue, split and synthetic kernels author-selected.

## Reproduce

```sh
node mutual_observers.js selftest
node mutual_observers.js control
node mutual_observers.js benchmark pearl.kernels.csv
```

Retrieve exact decoded Git blob from https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/a2bc568a823281e9a226ff23c331ea765005ae10. 24 new checks, 100 preceding-stage checks and exhaustive finite coordinate audits actually executed in JS isolate on connector-fetched code/data. Initial code-generation syntax error corrected before publication. Independent CLI/CI pending; no previous research files changed. No ASTRAEA qualification, live actions or physical admission.

## Results

{
  "tests": 24,
  "previous": {
    "stage018": 33,
    "stage019": 35,
    "stage020": 32
  },
  "control": {
    "kind": "CONSTRUCTED_CLASSICAL_RELABELING_NOT_PHYSICAL_SYMMETRY",
    "coordinate_system_pairs": 36,
    "action_audits": 108,
    "posterior_audits": 324,
    "planner_audits": 36,
    "translation_triangles": 216,
    "chosen_action": "reset",
    "coarsening": [
      {
        "id": "passive",
        "full_pre_bits": 0.6144023451459999,
        "coarse_pre_bits": 0.39731260974948635,
        "full_post_bits": 0.6144023451459999,
        "coarse_post_bits": 0.39731260974948635
      },
      {
        "id": "reset",
        "full_pre_bits": 0.6666123800409255,
        "coarse_pre_bits": 0.4322625001966789,
        "full_post_bits": 0,
        "coarse_post_bits": 0
      },
      {
        "id": "mixed",
        "full_pre_bits": 0.13835717956432125,
        "coarse_pre_bits": 0.08643848163480783,
        "full_post_bits": 0.08783527352582743,
        "coarse_post_bits": 0.04254666083900349
      }
    ]
  },
  "archive": {
    "groups": {
      "Ear08": {
        "n": 15,
        "total_values": {
          "532": 15
        },
        "total_min": 532,
        "total_max": 532,
        "total_median": 532,
        "modal_total_count": 15,
        "full_composition_pairwise_tv_mean": 0.05236305048335124,
        "full_composition_pairwise_tv_max": 0.15601503759398494,
        "composition_ranges": [
          {
            "category": "ys",
            "min": 298,
            "max": 352
          },
          {
            "category": "yt",
            "min": 49,
            "max": 104
          },
          {
            "category": "ws",
            "min": 52,
            "max": 108
          },
          {
            "category": "wt",
            "min": 25,
            "max": 79
          }
        ]
      },
      "Ear09": {
        "n": 15,
        "total_values": {
          "419": 1,
          "422": 13,
          "424": 1
        },
        "total_min": 419,
        "total_max": 424,
        "total_median": 422,
        "modal_total_count": 13,
        "full_composition_pairwise_tv_mean": 0.028083602535170598,
        "full_composition_pairwise_tv_max": 0.07582938388625597,
        "composition_ranges": [
          {
            "category": "ys",
            "min": 227,
            "max": 249
          },
          {
            "category": "yt",
            "min": 62,
            "max": 82
          },
          {
            "category": "ws",
            "min": 74,
            "max": 93
          },
          {
            "category": "wt",
            "min": 18,
            "max": 37
          }
        ]
      },
      "Ear10": {
        "n": 15,
        "total_values": {
          "426": 1,
          "431": 5,
          "432": 9
        },
        "total_min": 426,
        "total_max": 432,
        "total_median": 432,
        "modal_total_count": 9,
        "full_composition_pairwise_tv_mean": 0.03322225971336021,
        "full_composition_pairwise_tv_max": 0.07265618286499959,
        "composition_ranges": [
          {
            "category": "ys",
            "min": 245,
            "max": 260
          },
          {
            "category": "yt",
            "min": 51,
            "max": 78
          },
          {
            "category": "ws",
            "min": 76,
            "max": 91
          },
          {
            "category": "wt",
            "min": 18,
            "max": 45
          }
        ]
      },
      "Ear11": {
        "n": 14,
        "total_values": {
          "404": 1,
          "407": 13
        },
        "total_min": 404,
        "total_max": 407,
        "total_median": 407,
        "modal_total_count": 13,
        "full_composition_pairwise_tv_mean": 0.06176429938806176,
        "full_composition_pairwise_tv_max": 0.257985257985258,
        "composition_ranges": [
          {
            "category": "ys",
            "min": 221,
            "max": 292
          },
          {
            "category": "yt",
            "min": 53,
            "max": 94
          },
          {
            "category": "ws",
            "min": 7,
            "max": 78
          },
          {
            "category": "wt",
            "min": 14,
            "max": 55
          }
        ]
      }
    },
    "unknown": [
      {
        "ear": "Ear11",
        "obs": "Obs15",
        "state": "UNKNOWN"
      }
    ],
    "linear": {
      "training_difference_rank": 4,
      "all_difference_rank": 4,
      "training_nullity": 0,
      "all_nullity": 0
    },
    "total": {
      "modal_agreement": 50,
      "n": 59,
      "exact_consensus_ears": 1,
      "order_pairs": [
        {
          "a": "Ear08",
          "b": "Ear09",
          "paired_observers": 15,
          "a_greater": 15,
          "b_greater": 0,
          "tied": 0,
          "unanimous": true,
          "disjoint_observed_ranges": true,
          "observed_direction": 1
        },
        {
          "a": "Ear08",
          "b": "Ear10",
          "paired_observers": 15,
          "a_greater": 15,
          "b_greater": 0,
          "tied": 0,
          "unanimous": true,
          "disjoint_observed_ranges": true,
          "observed_direction": 1
        },
        {
          "a": "Ear08",
          "b": "Ear11",
          "paired_observers": 14,
          "a_greater": 14,
          "b_greater": 0,
          "tied": 0,
          "unanimous": true,
          "disjoint_observed_ranges": true,
          "observed_direction": 1
        },
        {
          "a": "Ear09",
          "b": "Ear10",
          "paired_observers": 15,
          "a_greater": 0,
          "b_greater": 15,
          "tied": 0,
          "unanimous": true,
          "disjoint_observed_ranges": true,
          "observed_direction": -1
        },
        {
          "a": "Ear09",
          "b": "Ear11",
          "paired_observers": 14,
          "a_greater": 14,
          "b_greater": 0,
          "tied": 0,
          "unanimous": true,
          "disjoint_observed_ranges": true,
          "observed_direction": 1
        },
        {
          "a": "Ear10",
          "b": "Ear11",
          "paired_observers": 14,
          "a_greater": 14,
          "b_greater": 0,
          "tied": 0,
          "unanimous": true,
          "disjoint_observed_ranges": true,
          "observed_direction": 1
        }
      ],
      "unanimous_pairs": 6,
      "range_separated_pairs": 6,
      "paired_comparisons": 87
    },
    "bipartition": {
      "selection_ears": [
        "Ear08",
        "Ear09",
        "Ear10"
      ],
      "heldout_ear": "Ear11",
      "chosen": "P5",
      "chosen_categories": [
        "ys",
        "ws"
      ],
      "chosen_training_disagreement": 0.004128925184180572,
      "chosen_heldout_disagreement": 0.0007793250367507744,
      "full_heldout_disagreement": 0.06176429938806176,
      "heldout_rank": 1
    }
  }
}
