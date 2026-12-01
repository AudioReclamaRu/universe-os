# Observer escape 033 — integrated conditional observer experiment

Additive draft stacked on PR #49 (5ce29498fa6ffc261ca47c0a45a7a26d3b0b0c82). Integrates frozen modules 029 (finite deterministic observational quotient), 030 (capability catalogue), 031 (nonresettable initial-target minimax policy), and 032 (deterministic response-class audit). No new physics, ontology, instrument or trading admission. Exact finite state model (at most eight states, five extensions for this integrated experiment), total deterministic transitions, exact readings, complete initial state catalogue. Acquisition costs declared externally, each action cost one. Minimize acquisition cost plus worst-case action count over all possible initial readings and initial states. Ties by acquisition cost, worst-case actions, then mask. Target may be a property, not full state. Sensor extensions are acquired up front; no incremental acquisition or unmodeled actuator. Solver limits of 029–031 remain; exhaustion throws, never asserts global impossibility.

Structural model audit: for every state and action in the full declared action menu, generate next base reading from the supplied model. 032 checks whether base reading+action defines a deterministic transition, versus adding analyst-known state index. The index is not a new sensor available to the policy. This is a closure audit of a known model, NOT independent calibration or evidence for a new law. Report contradictions and candidate refinements; do not infer a unique hidden mechanism. Model expanded state and capability catalogue are inputs, not invented or proven complete. A coarse-model contradiction only rejects that response class under stated assumptions; consistency does not prove correctness.

For each capability subset, compute stable observational quotient via 030 and exclude a target menu if a stable class contains distinct target values (necessary condition). For remaining menus call 031 exact nonresettable policy on each initial reading class, with original target labels retained through state transitions. Stop on first proven losing class; successful policies verified for every origin. A menu with zero pairwise conflicts may nevertheless fail the one-run criterion. Compare ALL menu outcomes to matched unpruned classical exhaustive minimax using the same 031 policy solver, no quotient pruning; verify exact equality of feasibility and total cost and optimum. This is an exact classical reference, not an independent algorithm or claim to outperform mathematical optimum. Work counters are number of actual exact solver calls and reachable belief nodes in those calls, not elapsed time or total compute; quotient/audit overhead excluded. Compare also home, cheapest pairwise-sufficient menu (deterministic tie), and fully acquired catalogue. Full-menu acquisition costs can exceed optimum. No claim of speedup without measuring complete cost. If none works, refuse a guaranteed policy within supplied catalogue.

Constructed control: three initially indistinguishable states plus two absorbing states with distinct readings; two destructive actions give pairwise distinctions but cannot identify all initial states in one run. Engineered extra action permits two-step policy; direct sensor costs four. Target-specific property needs only one original action. Replay a known transcript against frozen policy graph, check action, stop on missing reading, mark out-of-support reading as model transcript contradiction. A deliberately different hidden target label with identical in-support transcript is not detectable from consistency alone. Replay is a demonstration, not a complete runtime or authenticated ledger; no physical action. Unknown stops rather than imputation, no revision or continuation after contradiction. 24 seeded small models and two targets check all 192 matched menu outcomes.

## Archival virtual experiment

Reuse [R volcano documentation](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/volcano.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/datasets/volcano.csv), pinned Git blob 11b0529b29c6055528dc6d2430924a4095a26b44. Maunga Whau digitized topographic map, 87x61, 10m spacing; source expressly cautions against accuracy. Read all 5307 tabulated cells, select fifteen disjoint 2x3 tiles at fixed zero-based row starts [0,20,40,60,85] and column starts [0,29,58] before this benchmark run. Only 90 cells used in tile experiments; not all 5307 tested for integrated policy. Local tile boundary clamps, no separate blocked signal; not real navigation or generalization to large grid. Base floor(height/10) and stay; candidate four clamped moves cost1 each and engineered height%10 sensor cost2; all costs illustrative. Initial position and exact archived height targets. All 32 menus per tile/target (960 menu-target comparisons). Same declared map generates policy and virtual observations; no measured field experiment, no independent heldout science. Tile selection, menu, costs and target chosen by author. Structural audit generated from map; no data-driven model discovery beyond declared catalogue. Report exact conditional gains and negative cases; no physical claim.

## Reproduce

```sh
node integrated_observer.js selftest
node integrated_observer.js control
node integrated_observer.js design catalogue_example.json
node integrated_observer.js benchmark volcano.csv
```

Fetch exact decoded archive https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/11b0529b29c6055528dc6d2430924a4095a26b44. Core actually executed in V8 on connector-fetched pinned 029–032 code and archive (connector Git blob identities checked, not local byte hash); CLI checks actual input bytes. 18 new assertions, 192 generated matched menu comparisons, 032 and 031 regression suites rerun. Full Node CLI from clean checkout and independent CI remain pending. No runtime, ontology, live or physical admission.

## Results

{
  "tests": {
    "checks": 18,
    "generated_models": 24,
    "matched_target_menu_comparisons": 192
  },
  "previous_032": {
    "checks": 24,
    "independent_function_class_enumerations": 256
  },
  "previous_031": {
    "checks": 18,
    "generated_models": 48,
    "independent_contracts": 180,
    "bounded_recursion_comparisons": 232
  },
  "control": [
    {
      "target": "initial_state",
      "home": {
        "mask": 0,
        "acquisition_cost": 0,
        "feasible": false,
        "worst_actions": null,
        "total_cost": null,
        "exact_calls": 1,
        "belief_nodes": 5,
        "losing_initial_reading": 0,
        "losing_origins": [
          0,
          1,
          2
        ]
      },
      "optimum": {
        "mask": 1,
        "acquisition_cost": 1,
        "feasible": true,
        "worst_actions": 2,
        "total_cost": 3,
        "exact_calls": 1,
        "belief_nodes": 9,
        "verified_origins": 5
      },
      "pairwise_cheapest": {
        "mask": 0,
        "acquisition_cost": 0,
        "feasible": false,
        "worst_actions": null,
        "total_cost": null,
        "exact_calls": 1,
        "belief_nodes": 5,
        "losing_initial_reading": 0,
        "losing_origins": [
          0,
          1,
          2
        ],
        "extensions": []
      },
      "full": {
        "mask": 3,
        "acquisition_cost": 5,
        "feasible": true,
        "worst_actions": 0,
        "total_cost": 5,
        "exact_calls": 0,
        "belief_nodes": 0,
        "verified_origins": 5
      },
      "integrated_work": {
        "exact_calls": 2,
        "belief_nodes": 14,
        "feasible_menus": 3
      },
      "classical_work": {
        "exact_calls": 2,
        "belief_nodes": 14,
        "feasible_menus": 3
      }
    },
    {
      "target": "initial_property",
      "home": {
        "mask": 0,
        "acquisition_cost": 0,
        "feasible": true,
        "worst_actions": 1,
        "total_cost": 1,
        "exact_calls": 1,
        "belief_nodes": 5,
        "verified_origins": 5
      },
      "optimum": {
        "mask": 0,
        "acquisition_cost": 0,
        "feasible": true,
        "worst_actions": 1,
        "total_cost": 1,
        "exact_calls": 1,
        "belief_nodes": 5,
        "verified_origins": 5
      },
      "pairwise_cheapest": {
        "mask": 0,
        "acquisition_cost": 0,
        "feasible": true,
        "worst_actions": 1,
        "total_cost": 1,
        "exact_calls": 1,
        "belief_nodes": 5,
        "verified_origins": 5,
        "extensions": []
      },
      "full": {
        "mask": 3,
        "acquisition_cost": 5,
        "feasible": true,
        "worst_actions": 0,
        "total_cost": 5,
        "exact_calls": 0,
        "belief_nodes": 0,
        "verified_origins": 5
      },
      "integrated_work": {
        "exact_calls": 2,
        "belief_nodes": 14,
        "feasible_menus": 4
      },
      "classical_work": {
        "exact_calls": 2,
        "belief_nodes": 14,
        "feasible_menus": 4
      }
    }
  ],
  "model_audit": {
    "status": "COMPATIBLE_EXPANSIONS_ON_FINITE_COMMON_SUPPORT",
    "base": {
      "status": "CONTRADICTED_DETERMINISTIC_RESPONSE_CLASS",
      "fields": [
        "current",
        "action"
      ],
      "eligible": 15,
      "unknown_or_incomplete": 0,
      "contexts": 9,
      "mixed_contexts": 3,
      "mixed_rows": 9,
      "minimum_disagreements": 3,
      "declared_error_budget": 0,
      "witness": {
        "context": [
          0,
          "test_a"
        ],
        "records": [
          {
            "id": "case0",
            "target": 1
          },
          {
            "id": "case1",
            "target": 2
          }
        ]
      }
    },
    "minimum_menus": [
      {
        "mask": 1,
        "fields": [
          "current",
          "action",
          "declared_state"
        ],
        "minimum_disagreements": 0
      }
    ],
    "complete_support": 15,
    "source": "GENERATED_FROM_DECLARED_MAP_NOT_INDEPENDENT_MEASUREMENT"
  },
  "archive": {
    "tiles": 15,
    "model_self_audit_base_contradicted_tiles": 4,
    "by_target": {
      "initial_position": {
        "tiles": 15,
        "states_per_tile": 6,
        "exact_feasible_tiles": 12,
        "home_feasible_tiles": 0,
        "pairwise_cheapest_feasible_tiles": 9,
        "pairwise_sufficient_but_no_single_run_tiles": 5,
        "full_feasible_tiles": 12,
        "exact_reference_agreement": 15,
        "menus_compared": 480,
        "pruned_menus": 351,
        "integrated_exact_calls": 205,
        "classical_exact_calls": 581,
        "integrated_belief_nodes": 1383,
        "classical_belief_nodes": 2596,
        "total_cost_optimal_sum": 58,
        "full_catalogue_cost_on_same_feasible_tiles": 91
      },
      "initial_archived_height": {
        "tiles": 15,
        "states_per_tile": 6,
        "exact_feasible_tiles": 15,
        "home_feasible_tiles": 1,
        "pairwise_cheapest_feasible_tiles": 13,
        "pairwise_sufficient_but_no_single_run_tiles": 2,
        "full_feasible_tiles": 15,
        "exact_reference_agreement": 15,
        "menus_compared": 480,
        "pruned_menus": 214,
        "integrated_exact_calls": 12,
        "classical_exact_calls": 232,
        "integrated_belief_nodes": 87,
        "classical_belief_nodes": 916,
        "total_cost_optimal_sum": 28,
        "full_catalogue_cost_on_same_feasible_tiles": 90
      }
    }
  }
}
