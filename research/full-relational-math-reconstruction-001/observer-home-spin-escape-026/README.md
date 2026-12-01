# Observer escape 026 — recoverability with explicit redundancy

Stacked on PR #42 (b5f1cfcc00bfcfa6841a0b36bf98aa8a175ee8df), additive only. The constructed systematic shortened extended Hamming [12,7,4] binary linear code has seven data bits, parity at positions 1,2,4,8 of an 11-bit shortened Hamming word, and overall parity at position 12. This is standard classical error-correcting coding, not new physical ontology. Five redundant bits are produced from the original known seven, not extra observations from nature. No recovery guarantee for a source value never captured by a valid encoder. Code distance checked over all unordered pairs, linearity over all input pairs. Declare error bound explicitly. Null reading means erasure, never zero. Enumerate all codewords within the bound on known coordinates; singleton identifies state only conditional on valid encoding/actual error bound; empty set contradicts contract; multiple candidates preserve per-bit/target unanimity and unknowns. Null error bound refuses inference. Raw readings retained. Verify all 4096 erasure masks for zero codeword; linearity translates results to all possible transmitted words, including parity-known status. Distance four guarantees unique recovery if 2e+s<4. One error and up to one erasure checked exhaustively in zero-word coordinates; two errors detected under one-error bound. Beyond guarantee some patterns still recover, others ambiguous. Three actual errors under a false one-error declaration can produce a confidently wrong unique candidate; explicit counterexample retained. No real-time actuator or production data ingestion.

## Archive experiment

Reuse RainIbk from 025, [documentation](https://vincentarelbundock.github.io/Rdatasets/doc/crch/RainIbk.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/crch/RainIbk.csv), pinned Git blob 14e23f1df9dea9d077e6194f61f0098fc4f58139. 4971 actual rows vs documentation 4977; no artificial filling. Seven first binary forecasts threshold >5 mm, four additional members same threshold. Same chronological train/validation/test and embargo as 025. These are forecasts, not independently calibrated physical sensors; same previously inspected archive, not fresh scientific replication. Hide 1, 2 or 3 consecutive members cyclically among first seven, all seven starting positions for each size. Artificial erasures for audit, not natural failures or a claim that data ever disappeared historically. Target parity of erased forecasts, not recorded precipitation. Known bits give full parity via XOR; target recovery is narrower than recovery of all missing channels. Fit only train rows, shrink each conditional table toward Laplace-smoothed marginal with 16 pseudo-observations. Compare marginal, count of known first-seven bits, exact known pattern, separate counts of known first seven and extra four, and joint observed pattern. No target access at prediction; feature code ignores withheld bits. Choose best base and best extra model by validation log loss per mask, then evaluate held-out dates, no tuning on test. Report all candidates, accuracy at threshold >0.5, Brier and proper log loss. Per-size comparison averages seven masks over the same dates; resample 30/90-day blocks of per-date average paired loss differences (2000 draws), descriptive only. Exploratory gate >=1% relative improvement and positive lower descriptive bounds at both block sizes. Neither 9359 mask-date occurrences per size nor the three size groups are independent trials. Empirical support single/mixed/unseen from training only, single-target support is NOT certainty; held-out contradictions audited. No probability threshold turns an inferred bit into a measured one. No proof of generalization to real missingness or physical spin. Dataset, threshold, masks, priors, loss gate and code chosen by author. Preserve negative results and unchanged prior stages.

## Reproduce

```sh
node recovery_observer.js selftest
node recovery_observer.js control
node recovery_observer.js decode reading_example.json
node recovery_observer.js benchmark RainIbk.csv
```

Fetch exact decoded archive from https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/14e23f1df9dea9d077e6194f61f0098fc4f58139. 29 new checks and 27 previous 025 checks executed in JS isolate on connector-fetched code/data. Exhaustive finite checks separate from unit assertions. Full Node CLI checkout and independent CI remain pending. No runtime, ontology, trading or physical admission.

## Results

{
  "tests": 29,
  "previous": 27,
  "control": {
    "type": "CONSTRUCTED_CLASSICAL_ERROR_CORRECTING_CODE",
    "data_bits": 7,
    "physical_claim": false,
    "code_bits": 12,
    "check_bits": 5,
    "codewords": 128,
    "minimum_distance": 4,
    "codeword_pairs": 8128,
    "linear_checks": 16384,
    "erasure_masks": 4096,
    "coverage_argument": "linear code: translating by the true codeword bijects all compatible candidates; uniqueness and target parity availability independent of transmitted codeword",
    "erasure_by_count": [
      {
        "erasures": 0,
        "masks": 1,
        "unique_state": 1,
        "ambiguous_state_known_parity": 0,
        "unknown_parity": 0,
        "max_candidates": 1
      },
      {
        "erasures": 1,
        "masks": 12,
        "unique_state": 12,
        "ambiguous_state_known_parity": 0,
        "unknown_parity": 0,
        "max_candidates": 1
      },
      {
        "erasures": 2,
        "masks": 66,
        "unique_state": 66,
        "ambiguous_state_known_parity": 0,
        "unknown_parity": 0,
        "max_candidates": 1
      },
      {
        "erasures": 3,
        "masks": 220,
        "unique_state": 220,
        "ambiguous_state_known_parity": 0,
        "unknown_parity": 0,
        "max_candidates": 1
      },
      {
        "erasures": 4,
        "masks": 495,
        "unique_state": 456,
        "ambiguous_state_known_parity": 18,
        "unknown_parity": 21,
        "max_candidates": 2
      },
      {
        "erasures": 5,
        "masks": 792,
        "unique_state": 480,
        "ambiguous_state_known_parity": 144,
        "unknown_parity": 168,
        "max_candidates": 2
      },
      {
        "erasures": 6,
        "masks": 924,
        "unique_state": 0,
        "ambiguous_state_known_parity": 402,
        "unknown_parity": 522,
        "max_candidates": 4
      },
      {
        "erasures": 7,
        "masks": 792,
        "unique_state": 0,
        "ambiguous_state_known_parity": 156,
        "unknown_parity": 636,
        "max_candidates": 8
      },
      {
        "erasures": 8,
        "masks": 495,
        "unique_state": 0,
        "ambiguous_state_known_parity": 36,
        "unknown_parity": 459,
        "max_candidates": 16
      },
      {
        "erasures": 9,
        "masks": 220,
        "unique_state": 0,
        "ambiguous_state_known_parity": 4,
        "unknown_parity": 216,
        "max_candidates": 16
      },
      {
        "erasures": 10,
        "masks": 66,
        "unique_state": 0,
        "ambiguous_state_known_parity": 0,
        "unknown_parity": 66,
        "max_candidates": 32
      },
      {
        "erasures": 11,
        "masks": 12,
        "unique_state": 0,
        "ambiguous_state_known_parity": 0,
        "unknown_parity": 12,
        "max_candidates": 64
      },
      {
        "erasures": 12,
        "masks": 1,
        "unique_state": 0,
        "ambiguous_state_known_parity": 0,
        "unknown_parity": 1,
        "max_candidates": 128
      }
    ],
    "one_error_up_to_one_erasure_checks": 157,
    "one_error_two_erasure_ambiguous_cases": 468,
    "double_error_detection_checks": 66,
    "underdeclared_error_bound_alias": {
      "transmitted": 0,
      "received_word": 7,
      "actual_errors": 3,
      "declared_max_errors": 1,
      "decoded": 1
    }
  },
  "archive": {
    "partition": {
      "train": 2889,
      "validation": 705,
      "test": 1337,
      "embargo": 40
    },
    "groups": [
      {
        "erased": 1,
        "metrics": {
          "climatology": {
            "log_loss_bits": 0.9113041473896785,
            "brier": 0.21989402442234707,
            "accuracy": 0.6735762367774335
          },
          "known_count": {
            "log_loss_bits": 0.6485484000858394,
            "brier": 0.14597617318669526,
            "accuracy": 0.7822416924885137
          },
          "known_pattern": {
            "log_loss_bits": 0.6551656830964466,
            "brier": 0.14811937695093327,
            "accuracy": 0.7792499198632333
          },
          "extra_separate_counts": {
            "log_loss_bits": 0.6444368923928047,
            "brier": 0.14575649405328026,
            "accuracy": 0.7797841649748906
          },
          "extra_pattern": {
            "log_loss_bits": 0.6977161646047979,
            "brier": 0.16297632525796263,
            "accuracy": 0.7416390640025643
          },
          "selected_baseline": {
            "log_loss_bits": 0.6497413677838423,
            "brier": 0.1463598466457011,
            "accuracy": 0.7809595042205364
          },
          "selected_extra": {
            "log_loss_bits": 0.6444368923928047,
            "brier": 0.14575649405328026,
            "accuracy": 0.7797841649748906
          }
        },
        "relative_gain": 0.00816397978341796,
        "blocks": [
          {
            "block_days": 30,
            "nonempty_blocks": 46,
            "mean_baseline_minus_extended_bits": 0.005304475391036744,
            "descriptive_interval": [
              -0.002058649174937746,
              0.012487431551235747
            ]
          },
          {
            "block_days": 90,
            "nonempty_blocks": 16,
            "mean_baseline_minus_extended_bits": 0.005304475391036744,
            "descriptive_interval": [
              -0.0007880874003525435,
              0.011651209705862876
            ]
          }
        ],
        "verdict": "GAIN_NOT_ESTABLISHED",
        "empirical_support": {
          "known_pattern": {
            "mixed": 9359,
            "unseen": 0,
            "single": 0,
            "single_contradictions": 0
          },
          "extra_pattern": {
            "mixed": 6157,
            "unseen": 1119,
            "single": 2083,
            "single_contradictions": 771
          }
        }
      },
      {
        "erased": 2,
        "metrics": {
          "climatology": {
            "log_loss_bits": 0.8311947156685288,
            "brier": 0.19374584824795943,
            "accuracy": 0.7377924991986323
          },
          "known_count": {
            "log_loss_bits": 0.7539982351340699,
            "brier": 0.1742166563686361,
            "accuracy": 0.7377924991986323
          },
          "known_pattern": {
            "log_loss_bits": 0.7623907225225542,
            "brier": 0.17676031298883801,
            "accuracy": 0.7372582540869751
          },
          "extra_separate_counts": {
            "log_loss_bits": 0.7459554039866604,
            "brier": 0.17297766387976496,
            "accuracy": 0.7377924991986323
          },
          "extra_pattern": {
            "log_loss_bits": 0.7837003685355085,
            "brier": 0.18364268618210997,
            "accuracy": 0.7377924991986323
          },
          "selected_baseline": {
            "log_loss_bits": 0.756268318099657,
            "brier": 0.17488511813828403,
            "accuracy": 0.7372582540869751
          },
          "selected_extra": {
            "log_loss_bits": 0.7459554039866604,
            "brier": 0.17297766387976496,
            "accuracy": 0.7377924991986323
          }
        },
        "relative_gain": 0.013636580914708684,
        "blocks": [
          {
            "block_days": 30,
            "nonempty_blocks": 46,
            "mean_baseline_minus_extended_bits": 0.010312914112998159,
            "descriptive_interval": [
              0.0028482732623328756,
              0.017311004837216076
            ]
          },
          {
            "block_days": 90,
            "nonempty_blocks": 16,
            "mean_baseline_minus_extended_bits": 0.010312914112998159,
            "descriptive_interval": [
              0.005507256768416639,
              0.01550081532014626
            ]
          }
        ],
        "verdict": "EXPLORATORY_PREDICTIVE_GAIN",
        "empirical_support": {
          "known_pattern": {
            "mixed": 9359,
            "unseen": 0,
            "single": 0,
            "single_contradictions": 0
          },
          "extra_pattern": {
            "mixed": 7419,
            "unseen": 423,
            "single": 1517,
            "single_contradictions": 688
          }
        }
      },
      {
        "erased": 3,
        "metrics": {
          "climatology": {
            "log_loss_bits": 0.9506702911586051,
            "brier": 0.23309988702401768,
            "accuracy": 0.6299818356662037
          },
          "known_count": {
            "log_loss_bits": 0.8107615606742782,
            "brier": 0.1901083882923403,
            "accuracy": 0.7017843786729351
          },
          "known_pattern": {
            "log_loss_bits": 0.8133600981074798,
            "brier": 0.19096192194766184,
            "accuracy": 0.7001816433379634
          },
          "extra_separate_counts": {
            "log_loss_bits": 0.8025578737895839,
            "brier": 0.18901934466617448,
            "accuracy": 0.6945186451543969
          },
          "extra_pattern": {
            "log_loss_bits": 0.822429574283075,
            "brier": 0.1955926688965099,
            "accuracy": 0.6810556683406347
          },
          "selected_baseline": {
            "log_loss_bits": 0.8118272577038674,
            "brier": 0.19045705193830237,
            "accuracy": 0.7034939630302383
          },
          "selected_extra": {
            "log_loss_bits": 0.8025578737895839,
            "brier": 0.18901934466617448,
            "accuracy": 0.6945186451543969
          }
        },
        "relative_gain": 0.011417926444722526,
        "blocks": [
          {
            "block_days": 30,
            "nonempty_blocks": 46,
            "mean_baseline_minus_extended_bits": 0.009269383914283488,
            "descriptive_interval": [
              -0.0009180705707062926,
              0.018477296365231204
            ]
          },
          {
            "block_days": 90,
            "nonempty_blocks": 16,
            "mean_baseline_minus_extended_bits": 0.009269383914283488,
            "descriptive_interval": [
              0.0016710776054638858,
              0.016068456727607733
            ]
          }
        ],
        "verdict": "GAIN_NOT_ESTABLISHED",
        "empirical_support": {
          "known_pattern": {
            "mixed": 9359,
            "unseen": 0,
            "single": 0,
            "single_contradictions": 0
          },
          "extra_pattern": {
            "mixed": 8583,
            "unseen": 70,
            "single": 706,
            "single_contradictions": 332
          }
        }
      }
    ]
  }
}
