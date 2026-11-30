# Observer escape 012 — possibility envelopes under hidden rule state

Stacked on PR #28 (8cf5f3db2f7e09bc890b08177a8a6437c4b31c1b). A precise rule-domain demonstrator, not physics, novel mathematical theorem, or proof of general prediction. Sources: six recorded 1997 match games from [python-chess PGN](https://github.com/niklasf/python-chess/blob/main/data/pgn/kasparov-deep-blue-1997.pgn), pinned Git blob 7b5fcf0b0d5fc3afb9a4d5588cc386a25b9ddda9; legal move implementation [chess.js v0.13.4](https://github.com/jhlywa/chess.js/blob/v0.13.4/chess.js), Git blob 97e2183c3ea78dd900a374a57769c53a760ec328. Both inputs fetched through connector; no private data. No library source redistribution. Standard chess rule moves only, excluding draw claims/resignation/clock and tournament decisions. Source is a public secondary PGN fixture, not primary match instrumentation. Historic PGN pre-exists this study. Legal move engine is a reference implementation, not independently formally verified; initial perft and rule-specific checks included.

## Contract

Full observer uses complete replay state including castling rights. Home sees piece placement, side to move and en-passant target, but NOT castling rights; clocks retained in candidate FENs but do not enter move generation. Enumerate every subset of castling rights consistent with king and corresponding rook currently occupying home squares. These are locally admissible metadata assignments, not necessarily globally reachable histories. Actual metadata always belongs to this envelope, so intersection is guaranteed legal conditional on engine/model, union is an outer bound on potentially legal moves, and union minus intersection is unresolved under this chosen conservative home observer. Outside union is excluded under all considered assignments. Membership in union is not a proof of global reachability; do not identify uncertainty with impossibility or occurrence. Actual full-state legal moves are exact relative to rule engine. Every actual played move verified before advancing. Count opportunities at each historical pre-move position, not unique moves or independent samples. Rights loss irreversible within a game, unlike immediate availability of castling which can be blocked and reopened. Distinguish change in hidden constraint from change in immediate moves. Separately search identical observed positions with differing hidden rights across recorded positions; if no witness found, report zero, do not manufacture historical evidence.

A constructed legal control uses two equal-length legal move histories with identical board, side and en-passant target; one moves the rook away and back. They differ in actual castling right. This is a reachability witness for this particular ambiguity, not a claim that the pair occurred in the historical record. Compare full-state legal action sets exactly, compare conservative envelopes. No probability of player choice inferred; no predictive trading/physical claim. No ASTRAEA dispatch or runtime changes.

## Results

{
  "status": "EXACT_RULE_DOMAIN_CONTROL_AND_HISTORICAL_REPLAY",
  "tests": 17,
  "games": 6,
  "plies": 519,
  "legal_action_opportunities": 16666,
  "unrealized_legal_opportunities": 16147,
  "candidate_assignment_occurrences": 2235,
  "ambiguous_positions": 46,
  "ambiguous_action_opportunities": 59,
  "ambiguous_actual_legal": 59,
  "ambiguous_actual_illegal": 0,
  "played_ambiguous": 11,
  "rights_loss_transitions": 12,
  "individual_rights_removed": 24,
  "same_home_different_rights_pairs": 0,
  "same_home_different_legal_sets_pairs": 0,
  "collision_examples": [],
  "witness": {
    "type": "CONSTRUCTED_LEGAL_CONTROL_NOT_HISTORICAL",
    "historyA": [
      "Nf3",
      "Nf6",
      "Ng1",
      "Ng8",
      "Nf3",
      "Nf6",
      "Ng1",
      "Ng8",
      "Nf3",
      "Nf6",
      "g3",
      "g6",
      "Bg2",
      "Bg7"
    ],
    "historyB": [
      "Nf3",
      "Nf6",
      "Rg1",
      "Ng8",
      "Rh1",
      "Nf6",
      "Ng1",
      "Ng8",
      "Nf3",
      "Nf6",
      "g3",
      "g6",
      "Bg2",
      "Bg7"
    ],
    "fenA": "rnbqk2r/ppppppbp/5np1/8/8/5NP1/PPPPPPBP/RNBQK2R w KQkq - 2 8",
    "fenB": "rnbqk2r/ppppppbp/5np1/8/8/5NP1/PPPPPPBP/RNBQK2R w Qkq - 2 8",
    "legalA": 26,
    "legalB": 25,
    "onlyA": [
      "e1g1"
    ],
    "onlyB": [],
    "unknown": [
      "e1g1"
    ],
    "guaranteed": 25,
    "possible": 26
  },
  "source": {
    "pgn_git_blob": "7b5fcf0b0d5fc3afb9a4d5588cc386a25b9ddda9",
    "engine_git_blob": "97e2183c3ea78dd900a374a57769c53a760ec328"
  },
  "parent": "8cf5f3db2f7e09bc890b08177a8a6437c4b31c1b"
}

Reproduce: retrieve exact Git blobs via https://api.github.com/repos/jhlywa/chess.js/git/blobs/97e2183c3ea78dd900a374a57769c53a760ec328 and https://api.github.com/repos/niklasf/python-chess/git/blobs/7b5fcf0b0d5fc3afb9a4d5588cc386a25b9ddda9; decode base64 and save as chess.js and games.pgn. Run `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-012/possibility_observer.js chess.js games.pgn`. Report generated in JS isolate from the same functions on fetched source. Independent fresh-checkout CI pending. Author selected domain, observer projection and controls; no statistical generalization implied. Next gate: transfer contract to empirically measured processes, where feasible sets must be qualified by a mechanism and uncertainty, not by an arbitrary rule oracle.
