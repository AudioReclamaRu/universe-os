# Observer escape 031 — preserve observability while observing

Additive draft stacked on PR #47 (8fd4f3ffd9067f01c93e5ebc83d40c6ad3ac91a2). Classical finite-state adaptive distinguishing experiments, no physical theory or actuator admission. Deterministic total transitions and exact state readings as in 029; target is a scalar function of the INITIAL state, not the current state. The belief preserves (origin,current) pairs; possible origins are assumed complete and consistent with the known first reading. Upon action, partition successor pairs by observed reading. No reset. If two origins with different target values reach the same current state in the same branch, no future output-only experiment can distinguish their targets within this model. If all remaining origins share the target, stop; same-target merging does not invalidate this objective. No probabilities or inference of unmodeled history.

## Exact policy certificate

For machines up to 12 states and bounded reachable belief graph (20,000 nodes, explicit transition/fixed-point work limits), expand every action/reading branch, retaining terminal target-constant and irreversible-conflict nodes. Terminal success level 0. Synchronous backward winning fixed point: an unresolved node enters level k if some action has all possible branches already winning, with worst branch level k-1. Thus k is exact minimum worst-case number of further actions, all costs one. Verify Bellman recurrence for each winning node and closure of losing set (every action has a losing child); irreversible merges are certified terminal failures. Exhaustive completion required for impossibility; exceeding any limit throws, not a negative certificate. Verify selected winning policy on every supplied initial origin. Full small graph included. No claim beyond declared deterministic model, exact observation, complete initial set and uniform availability. Constructed 030 counterexample pairwise distinguishable but no guaranteed policy. Add engineered action separating candidate C without merging A/B: optimal worst-case 2. Change objective to distinguishing A from {B,C}: original destructive action suffices in one step. Neither action nor its costs physically qualified. Independent bounded recursion on small seeded machines checks existence at optimal horizon and failure one step earlier, or absence at graph-size horizon; same model and branching semantics, no scientific independence claimed.

## Archival virtual observer

Reuse [R volcano map archive](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/volcano.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/datasets/volcano.csv), pinned Git blob 11b0529b29c6055528dc6d2430924a4095a26b44. Maunga Whau digitized 87x61 grid; source explicitly warns not accurate. Same authored clamped four index moves and floor(height/10) sensor as 029. No independent physical motion or sensor noise. 5307 possible initial cells, partition by initial reading; compare two nonresettable policies using the same inputs, 100 action budget and lexicographic action order cplus,cminus,rplus,rminus. Both exclude actions that return any branch to an identical earlier belief on its own path; rank minimum largest branch size then sum of squared sizes then action index. Guarded policy additionally refuses every action with any successor branch merging conflicting origins into identical current state. This is a conservative immediate guard, not a guarantee of future viability. On any irreversible conflict, stop entire affected branch (even if some other origins in that branch might still be identifiable); loss count is size of those stopped branches, NOT count of individually proven impossible origins. At a heuristic dead end or horizon, stop without asserting global impossibility. No reset, no reuse of true initial index for decision. Traverse full policy tree for all possible initial positions; archive is reused, not independently held-out science. Per-origin outcomes [status,steps], representative traces, aggregate paired comparison. Full grid exact minimax policy not computed; no global optimality or guarantee of localization. Conditional comparison only; simulation and cap chosen by author, no empirical motion, safety or physical novelty.

## Execution

```sh
node preservation_observer.js selftest
node preservation_observer.js plan problem_example.json
node preservation_observer.js benchmark volcano.csv
```
Fetch exact decoded archive at https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/11b0529b29c6055528dc6d2430924a4095a26b44. Core actually executed in V8 on connector-fetched pinned 029/030 code and archive; connector blob identities checked, new CLI checks actual input bytes. 18 new unit assertions, 48 generated small machines, 180 bounded-comparison contracts and 232 independent recursion comparisons; previous 030 unit and pair tests replayed. Full new CLI from clean checkout and independent CI remain pending. No changes to prior stages, production, trading or ontology.

## Results

{
  "tests": {
    "checks": 18,
    "generated_models": 48,
    "independent_contracts": 180,
    "bounded_recursion_comparisons": 232
  },
  "previous": {
    "checks": 18,
    "independent_models": 24,
    "independent_menus": 192,
    "independent_pair_BFS": 2032
  },
  "control": {
    "trapped": {
      "status": "NO_FINITE_GUARANTEED_POLICY_WITHIN_DECLARED_MODEL",
      "worst_case_actions": null,
      "first_action": null,
      "reachable_beliefs": 5,
      "winning_beliefs": 2,
      "losing_beliefs": 3,
      "fixed_point_depth": 0,
      "certificate_checks": 5,
      "verified_initial_states": []
    },
    "rescued": {
      "status": "OPTIMAL_WORST_CASE_POLICY_WITHIN_DECLARED_MODEL",
      "worst_case_actions": 2,
      "first_action": "separate_c",
      "reachable_beliefs": 9,
      "winning_beliefs": 7,
      "losing_beliefs": 2,
      "fixed_point_depth": 2,
      "certificate_checks": 9,
      "verified_initial_states": [
        {
          "origin": 0,
          "steps": 2
        },
        {
          "origin": 1,
          "steps": 2
        },
        {
          "origin": 2,
          "steps": 1
        }
      ]
    },
    "property": {
      "status": "OPTIMAL_WORST_CASE_POLICY_WITHIN_DECLARED_MODEL",
      "worst_case_actions": 1,
      "first_action": "test_a",
      "reachable_beliefs": 5,
      "winning_beliefs": 4,
      "losing_beliefs": 1,
      "fixed_point_depth": 1,
      "certificate_checks": 5,
      "verified_initial_states": [
        {
          "origin": 0,
          "steps": 1
        },
        {
          "origin": 1,
          "steps": 1
        },
        {
          "origin": 2,
          "steps": 1
        }
      ]
    }
  },
  "archive": {
    "cells": 5307,
    "pairwise_classes": 5307,
    "naive": {
      "policy": "GREEDY_IMMEDIATE_SPLIT",
      "horizon": 100,
      "initial_reading_classes": 11,
      "success": 3399,
      "loss": 1908,
      "stuck": 0,
      "budget": 0,
      "max_success_actions": 57,
      "sum_success_actions": 36812,
      "nodes": 8823,
      "mean_success_actions": 10.830244189467491
    },
    "guarded": {
      "policy": "IMMEDIATE_IRREVERSIBLE_MERGE_GUARD",
      "horizon": 100,
      "initial_reading_classes": 11,
      "success": 4258,
      "loss": 0,
      "stuck": 1029,
      "budget": 20,
      "max_success_actions": 94,
      "sum_success_actions": 54218,
      "nodes": 12340,
      "mean_success_actions": 12.733208078910286
    },
    "comparison": {
      "both_success": 3297,
      "only_guarded_success": 961,
      "only_naive_success": 102,
      "neither_success": 947
    }
  }
}
