# Observer escape 024 — order and joint observation

Stacked on PR #40 (a20a6df7c01e507529b815e129b8410ceba665e8), additive only. Ordinary finite classical operators and probability, not a discovery of a new physical law, a quantum effect, or a claim that nature must have these operators. Composition convention compose(A,B)=B after A. For permutations, the group commutator is A then B then inverse A then inverse B. Equality to identity iff they commute. Simultaneous relabeling conjugates operators and preserves order distinguishability under correctly transformed preparation and observation. No arbitrary nonlinear physical coordinate invariance claimed.

## Controls
Constructed four-state system with two binary observation maps, reading the two bits of a common state. The preparation and selected permutations make AB and BA final distributions supported on disjoint even/odd parity pairs, while both individual binary marginals are uniform. Equal prior for order, individual mutual information zero, paired observation one bit. This is purely classical dependence; no entanglement or independent physical channel assumed. Product of separate marginals destroys the distinguishing correlation; it is not the measured joint distribution. Independent symmetric binary sensor flips are a chosen model; exact enumeration reports noise degradation. All 24 simultaneous state relabelings checked, using paired full-state readout. A second constructed experiment enumerates all 576 pairs of permutations on four states. All single-action signatures under a coarse readout leave both commuting and noncommuting candidates. Rank a paired order experiment at each known input by mutual information about the binary commutation property under a uniform prior over the remaining catalogue, divided by cost 2. Both sequences start in the same known input (reset assumption), not consecutive operations on one unreinitialized sample. Actual constructed response excludes all commuting candidates but leaves multiple operator pairs. This is identification within a finite declared catalogue, not recovery of arbitrary operations. No independent physical measurement or optimization over unknown dynamics.

## Archived operations: rule-domain benchmark
Reuses the six-game 1997 historical match fixture from stage 012, [PGN](https://github.com/niklasf/python-chess/blob/main/data/pgn/kasparov-deep-blue-1997.pgn), pinned Git blob 7b5fcf0b0d5fc3afb9a4d5588cc386a25b9ddda9, and [chess.js v0.13.4](https://github.com/jhlywa/chess.js/blob/v0.13.4/chess.js), Git blob 97e2183c3ea78dd900a374a57769c53a760ec328. Exact bytes verified by CLI before executing the pinned engine; this is trusted external JavaScript, not a sandbox for arbitrary code. Engine is not formally verified. All 519 archived plies replayed, six final FENs compared. For every overlapping 4-ply window, define A and B as consecutive two-ply blocks. From the same historical starting position replay actual AB and swap BA without changing individual moves. If either move is illegal, alternate is undefined and no fabricated outcome is assigned. Distinguish domain dependence from different outcomes on common domain. Compare board, turn, castling rights and en passant target, ignoring clocks, repetition history, draw claims and game adjudication; compare sorted immediate legal move sets including promotion. Distinct rule-position fields need not imply different immediate action sets. All alternate paths are engine-derived counterfactuals, not observed historical games. Overlapping windows, six games, not independent samples. This is a fixed-rule demonstration of partial operators and order dependence, not physical measurement backaction. Source chosen for verified action chronology, not independent replication of prior research. All operators, preparation, candidate class, noise model, cost, windows and metrics author-selected. No claim of novel physics, ASTRAEA qualification, live deployment, or changes to previous stages.

## Usage
```sh
node operator_observer.js control
node operator_observer.js selftest chess.js
node operator_observer.js benchmark chess.js games.pgn
```
Fetch exact decoded blobs from https://api.github.com/repos/jhlywa/chess.js/git/blobs/97e2183c3ea78dd900a374a57769c53a760ec328 and https://api.github.com/repos/niklasf/python-chess/git/blobs/7b5fcf0b0d5fc3afb9a4d5588cc386a25b9ddda9. 27 new checks and 86 prior checks executed in JS isolate on connector-fetched code/data. Full Node CLI from clean checkout and independent CI pending. Full report preserves all alternate-path statuses, raw positions, legal-set differences and exact control results.

## Results
{
  "tests": 27,
  "previous": {
    "stage018": 33,
    "stage022": 25,
    "stage023": 28
  },
  "control": {
    "type": "CONSTRUCTED_CLASSICAL_CORRELATION_CONTROL",
    "A": [
      0,
      1,
      3,
      2
    ],
    "B": [
      3,
      2,
      0,
      1
    ],
    "prior": [
      0.5,
      0,
      0,
      0.5
    ],
    "ab": [
      3,
      2,
      1,
      0
    ],
    "ba": [
      2,
      3,
      0,
      1
    ],
    "commutator": [
      1,
      0,
      3,
      2
    ],
    "commutator_fixed_points": 0,
    "observer_1": {
      "ab": [
        0.5,
        0.5
      ],
      "ba": [
        0.5,
        0.5
      ],
      "tv": 0,
      "information_bits": 0
    },
    "observer_2": {
      "ab": [
        0.5,
        0.5
      ],
      "ba": [
        0.5,
        0.5
      ],
      "tv": 0,
      "information_bits": 0
    },
    "paired_joint": {
      "ab": [
        0.5,
        0,
        0,
        0.5
      ],
      "ba": [
        0,
        0.5,
        0.5,
        0
      ],
      "tv": 1,
      "information_bits": 1
    },
    "unpaired_product": {
      "ab": [
        0.25,
        0.25,
        0.25,
        0.25
      ],
      "ba": [
        0.25,
        0.25,
        0.25,
        0.25
      ],
      "tv": 0,
      "information_bits": 0
    },
    "noise": [
      {
        "bit_flip_probability": 0,
        "ab": [
          0.5,
          0,
          0,
          0.5
        ],
        "ba": [
          0,
          0.5,
          0.5,
          0
        ],
        "tv": 1,
        "information_bits": 1
      },
      {
        "bit_flip_probability": 0.05,
        "ab": [
          0.45249999999999996,
          0.0475,
          0.0475,
          0.45249999999999996
        ],
        "ba": [
          0.0475,
          0.45249999999999996,
          0.45249999999999996,
          0.0475
        ],
        "tv": 0.8099999999999999,
        "information_bits": 0.5470574518127165
      },
      {
        "bit_flip_probability": 0.1,
        "ab": [
          0.41000000000000003,
          0.09000000000000001,
          0.09000000000000001,
          0.41000000000000003
        ],
        "ba": [
          0.09000000000000001,
          0.41000000000000003,
          0.41000000000000003,
          0.09000000000000001
        ],
        "tv": 0.64,
        "information_bits": 0.31992295427172035
      },
      {
        "bit_flip_probability": 0.2,
        "ab": [
          0.3400000000000001,
          0.16000000000000003,
          0.16000000000000003,
          0.3400000000000001
        ],
        "ba": [
          0.16000000000000003,
          0.3400000000000001,
          0.3400000000000001,
          0.16000000000000003
        ],
        "tv": 0.3600000000000001,
        "information_bits": 0.09561854227550581
      },
      {
        "bit_flip_probability": 0.3,
        "ab": [
          0.29,
          0.21,
          0.21,
          0.29
        ],
        "ba": [
          0.21,
          0.29,
          0.29,
          0.21
        ],
        "tv": 0.15999999999999998,
        "information_bits": 0.018546104966346455
      },
      {
        "bit_flip_probability": 0.5,
        "ab": [
          0.25,
          0.25,
          0.25,
          0.25
        ],
        "ba": [
          0.25,
          0.25,
          0.25,
          0.25
        ],
        "tv": 0,
        "information_bits": 0
      }
    ],
    "coordinate_relabelings": 24
  },
  "catalogue": {
    "type": "CONSTRUCTED_EXACT_FINITE_PERMUTATION_CATALOGUE",
    "catalogue_size": 576,
    "coarse_single_action_signature": {
      "A": [
        0,
        0,
        1,
        1
      ],
      "B": [
        0,
        1,
        0,
        1
      ]
    },
    "candidates_after_single_action_reads": 16,
    "commuting_after_single_reads": 4,
    "noncommuting_after_single_reads": 12,
    "queries": [
      {
        "x": 0,
        "groups_noncommuting_commuting": {
          "10": [
            8,
            0
          ],
          "00": [
            4,
            4
          ]
        },
        "cost": 2,
        "information_bits": 0.31127812445913283,
        "score": 0.15563906222956642
      },
      {
        "x": 1,
        "groups_noncommuting_commuting": {
          "11": [
            4,
            4
          ],
          "01": [
            8,
            0
          ]
        },
        "cost": 2,
        "information_bits": 0.31127812445913283,
        "score": 0.15563906222956642
      },
      {
        "x": 2,
        "groups_noncommuting_commuting": {
          "10": [
            8,
            0
          ],
          "00": [
            4,
            4
          ]
        },
        "cost": 2,
        "information_bits": 0.31127812445913283,
        "score": 0.15563906222956642
      },
      {
        "x": 3,
        "groups_noncommuting_commuting": {
          "11": [
            4,
            4
          ],
          "01": [
            8,
            0
          ]
        },
        "cost": 2,
        "information_bits": 0.31127812445913283,
        "score": 0.15563906222956642
      }
    ],
    "chosen_input": 0,
    "recorded_order_outcomes": "10",
    "remaining": 8,
    "commuting_remaining": 0,
    "operator_pair_identified": false,
    "status": "NONCOMMUTATIVITY_IDENTIFIED_WITHIN_CATALOGUE"
  },
  "archive": {
    "status": "HISTORICAL_INPUTS_RULE_COUNTERFACTUAL_NOT_RECORDED_ALTERNATIVE_PATHS",
    "games": [
      {
        "game": 1,
        "plies": 89,
        "windows": 86
      },
      {
        "game": 2,
        "plies": 89,
        "windows": 86
      },
      {
        "game": 3,
        "plies": 95,
        "windows": 92
      },
      {
        "game": 4,
        "plies": 111,
        "windows": 108
      },
      {
        "game": 5,
        "plies": 98,
        "windows": 95
      },
      {
        "game": 6,
        "plies": 37,
        "windows": 34
      }
    ],
    "total_plies": 519,
    "overlapping_windows": 501,
    "counts": {
      "SWAPPED_SEQUENCE_UNDEFINED": 297,
      "SAME_RULE_POSITION": 173,
      "DIFFERENT_NEXT_LEGAL_ACTION_SET": 6,
      "DIFFERENT_RULE_POSITION_SAME_IMMEDIATE_LEGAL_ACTIONS": 25
    },
    "common_domain": 204,
    "examples": {
      "SWAPPED_SEQUENCE_UNDEFINED": {
        "game": 1,
        "start_ply": 1,
        "start_fen": "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1",
        "A": [
          "g1f3",
          "d7d5"
        ],
        "B": [
          "g2g3",
          "c8g4"
        ],
        "kind": "SWAPPED_SEQUENCE_UNDEFINED",
        "historical_end": "rn1qkbnr/ppp1pppp/8/3p4/6b1/5NP1/PPPPPP1P/RNBQKB1R w KQkq -",
        "swapped_end": null,
        "swapped_failed_ply": 2,
        "only_AB": [],
        "only_BA": [],
        "halfmove_fullmove_ignored": true
      },
      "SAME_RULE_POSITION": {
        "game": 1,
        "start_ply": 6,
        "start_fen": "rn1qkbnr/ppp1pppp/8/3p4/6b1/1P3NP1/P1PPPP1P/RNBQKB1R b KQkq - 0 3",
        "A": [
          "b8d7",
          "c1b2"
        ],
        "B": [
          "e7e6",
          "f1g2"
        ],
        "kind": "SAME_RULE_POSITION",
        "historical_end": "r2qkbnr/pppn1ppp/4p3/3p4/6b1/1P3NP1/PBPPPPBP/RN1QK2R b KQkq -",
        "swapped_end": "r2qkbnr/pppn1ppp/4p3/3p4/6b1/1P3NP1/PBPPPPBP/RN1QK2R b KQkq -",
        "swapped_failed_ply": null,
        "only_AB": [],
        "only_BA": [],
        "halfmove_fullmove_ignored": true
      },
      "DIFFERENT_NEXT_LEGAL_ACTION_SET": {
        "game": 1,
        "start_ply": 80,
        "start_fen": "3rr3/8/2p3Pk/1p2nP1p/pP2p1P1/P1B1Nb1B/2P2K2/6R1 b - - 2 40",
        "A": [
          "h5g4",
          "h3g4"
        ],
        "B": [
          "f3g4",
          "e3g4"
        ],
        "kind": "DIFFERENT_NEXT_LEGAL_ACTION_SET",
        "historical_end": "3rr3/8/2p3Pk/1p2nP2/pP2p1N1/P1B5/2P2K2/6R1 b - -",
        "swapped_end": "3rr3/8/2p3Pk/1p2nP2/pP2p1B1/P1B5/2P2K2/6R1 b - -",
        "swapped_failed_ply": null,
        "only_AB": [
          "h6h5"
        ],
        "only_BA": [
          "c6c5",
          "d8a8",
          "d8b8",
          "d8c8",
          "d8d1",
          "d8d2",
          "d8d3",
          "d8d4",
          "d8d5",
          "d8d6",
          "d8d7",
          "e4e3",
          "e5c4",
          "e5d3",
          "e5d7",
          "e5f3",
          "e5f7",
          "e5g6",
          "e8e6",
          "e8e7",
          "e8f8",
          "e8g8",
          "e8h8"
        ],
        "halfmove_fullmove_ignored": true
      },
      "DIFFERENT_RULE_POSITION_SAME_IMMEDIATE_LEGAL_ACTIONS": {
        "game": 1,
        "start_ply": 23,
        "start_fen": "r4rk1/pp1n1pp1/2pbpn1p/q2p3b/8/1P1PPNPP/PBPN1PB1/R3QRK1 w - - 2 12",
        "A": [
          "a2a3",
          "d6c7"
        ],
        "B": [
          "f3h4",
          "g7g5"
        ],
        "kind": "DIFFERENT_RULE_POSITION_SAME_IMMEDIATE_LEGAL_ACTIONS",
        "historical_end": "r4rk1/ppbn1p2/2p1pn1p/q2p2pb/7N/PP1PP1PP/1BPN1PB1/R3QRK1 w - g6",
        "swapped_end": "r4rk1/ppbn1p2/2p1pn1p/q2p2pb/7N/PP1PP1PP/1BPN1PB1/R3QRK1 w - -",
        "swapped_failed_ply": null,
        "only_AB": [],
        "only_BA": [],
        "halfmove_fullmove_ignored": true
      }
    }
  }
}
