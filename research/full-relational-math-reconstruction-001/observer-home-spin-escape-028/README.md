# Observer escape 028 — minimum necessary observation

Additive draft stacked on PR #44 (3cebe0ab8287c9e56c790f9eef3563b2aa508584). Standard finite decision trees, integer partial identification and one-step worst-case experimental design. No new physical ontology, no live measurements or external actions. Query costs chosen equal to one; real cost, privacy and availability not inferred.

## Exact finite control

All 128 binary seven-bit states, target XOR of first three bits. Shared catalogue seven single-bit reads plus one engineered two-bit XOR read (first two bits), each costing one. Memoized exact minimax dynamic programming on compatible state sets, branching on both possible deterministic outcomes; queries that do not split a set cannot help and are skipped. Minimize worst-case total query cost until either target constant or state singleton. Verify policy on every state, not just favorable outcomes. Control with only individual reads. The two-bit relation is deliberately provided; no physical sensor or free computation of an inaccessible measurement is assumed. The proof is conditional on this menu/cost and exact readings. This is not a general claim that all high-order properties require fewer readings.

## Historical aggregate benchmark

Reuse the [1973 Berkeley admissions archive](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/UCBAdmissions.html), pinned CSV Git blob 991588707083705c2bf8371baea44889794a3a3c. Same margins as 027, 24 aggregate cells and 4526 recorded applications. Unknown x_i = within-group female admissions; sum and integer intervals exact conditional on released margins. Target = sign (positive, zero, negative) of equal-weight group female-minus-male admission-rate contrast, not pooled gap or causal effect. Reuse 027 validation and compare initial count and extrema. Enumerate every feasible answer for a coordinate read, compute exact BigInt sharp linear extrema and bounded-sum integer table count. Stop immediately if target sign is constant for all compatible states, or state singleton for state objective. No prior over tables or responses, no probabilities implied by response counts. Target policy lexicographically prefers queries that guarantee target identification at next step, then minimize worst remaining interval width, then number of possible ambiguous answers, then index; full-state policy minimizes worst remaining count, then index. Both use identical exact single-coordinate query menu, cost 1. This is **one-step minimax**, not globally optimal adaptive policy on this large archive. Full state requires 5 reads on the recorded path; target policy reads B,A,E and certifies positive gap in 3 reads while 12060 compatible states remain. Offline enumeration of all 64 subsets using actual recorded answers finds unique smallest sign-certifying subset A,B,E of size 3; this is a retrospective certificate-size optimum at that archive table, NOT worst-case optimal adaptive cost or prospective result. No comparison across different costs or measurement noise. Actual historical hidden values supplied only after ranking at each simulated query. Source had been inspected in 027; not a new independent scientific experiment. Positive contrast not causal, not fairness or individual-level conclusion.

Planner checks requested action, consumes unit budget even on unknown, never imputes unknown; contradiction returns no target, no retries or outside-menu conclusions. Input 027 limits and explicit work bound; excessive workload fails rather than silently approximate. Exact integer numerator signs; displayed decimals approximate. Query ledger does not authenticate source or timestamp, must be externally verified. Example uses synthetic empty ledger on archival released margins. No production wiring.

## Execution

```sh
node target_observer.js selftest
node target_observer.js control
node target_observer.js plan plan_example.json
node target_observer.js benchmark UCBAdmissions.csv
```

Fetch exact decoded archive at https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/991588707083705c2bf8371baea44889794a3a3c. Actual core JS execution in V8 isolate against connector-fetched pinned 027 code/data: 21 new unit assertions, 33 independently enumerated small contracts for sharp bounds and all ranked feasible answer effects, three exhaustive 128-state control policy audits, previous 027 12 checks and 477 enumeration cases. New CLI wrapper and full checkout not run, independent CI pending. No changes to previous stages, live services, trading, physics or ontology. Source, target, query catalogue, equal costs, rank objective and finite controls author-selected.

## Results

{
  "tests": {
    "checks": 21,
    "independent_small_contracts": 33
  },
  "previous": {
    "checks": 12,
    "exhaustive_box_cases": 352,
    "exhaustive_margin_cases": 125
  },
  "finite": {
    "type": "CONSTRUCTED_CLASSICAL_FINITE_DECISION_TREE",
    "target": "parity of first three bits",
    "full_catalogue": 128,
    "with_relation_target": {
      "objective": "target",
      "menu": [
        "bit1",
        "bit2",
        "bit3",
        "bit4",
        "bit5",
        "bit6",
        "bit7",
        "pair12"
      ],
      "optimal_worst_case_cost": 2,
      "first_query": "bit3",
      "verified_states": 128,
      "total_queries": 256,
      "leaf_state_count_range": [
        32,
        32
      ],
      "memoized_candidate_sets": 2673
    },
    "with_relation_state": {
      "objective": "state",
      "menu": [
        "bit1",
        "bit2",
        "bit3",
        "bit4",
        "bit5",
        "bit6",
        "bit7",
        "pair12"
      ],
      "optimal_worst_case_cost": 7,
      "first_query": "bit1",
      "verified_states": 128,
      "total_queries": 896,
      "leaf_state_count_range": [
        1,
        1
      ],
      "memoized_candidate_sets": 2673
    },
    "individual_only_target": {
      "objective": "target",
      "menu": [
        "bit1",
        "bit2",
        "bit3",
        "bit4",
        "bit5",
        "bit6",
        "bit7"
      ],
      "optimal_worst_case_cost": 3,
      "first_query": "bit1",
      "verified_states": 128,
      "total_queries": 384,
      "leaf_state_count_range": [
        16,
        16
      ],
      "memoized_candidate_sets": 2187
    }
  },
  "archive": {
    "initial": "3857371856",
    "target": {
      "status": "TARGET_IDENTIFIED",
      "spent": 3,
      "count": "12060",
      "sign": "POSITIVE",
      "trace": [
        {
          "query": "B",
          "value": 17,
          "count": "151454086",
          "min": -0.09496117242960725,
          "max": 0.08927198638642776,
          "sign": "UNKNOWN"
        },
        {
          "query": "A",
          "value": 89,
          "count": "1606973",
          "min": -0.01476279375880651,
          "max": 0.0721509841982793,
          "sign": "UNKNOWN"
        },
        {
          "query": "E",
          "value": 94,
          "count": "12060",
          "min": 0.02777820900111337,
          "max": 0.04605470827748655,
          "sign": "POSITIVE"
        }
      ]
    },
    "state": {
      "status": "STATE_IDENTIFIED",
      "spent": 5,
      "count": "1",
      "sign": "POSITIVE",
      "trace": [
        {
          "query": "C",
          "value": 202,
          "count": "17977453",
          "min": -0.17066444225825989,
          "max": 0.12808329688068196,
          "sign": "UNKNOWN"
        },
        {
          "query": "D",
          "value": 131,
          "count": "82485",
          "min": -0.0943058426013832,
          "max": 0.09853249739831141,
          "sign": "UNKNOWN"
        },
        {
          "query": "A",
          "value": 89,
          "count": "1222",
          "min": -0.06829043448920305,
          "max": 0.09001020853397654,
          "sign": "UNKNOWN"
        },
        {
          "query": "E",
          "value": 94,
          "count": "26",
          "min": -0.06648492208151456,
          "max": 0.0842325688293734,
          "sign": "UNKNOWN"
        },
        {
          "query": "B",
          "value": 17,
          "count": "1",
          "min": 0.03600297173788925,
          "max": 0.03600297173788925,
          "sign": "POSITIVE"
        }
      ]
    },
    "offline_minimum": {
      "size": 3,
      "minimal": [
        {
          "mask": 19,
          "groups": [
            "A",
            "B",
            "E"
          ],
          "size": 3,
          "identified": true,
          "sign": "POSITIVE",
          "count": "12060"
        }
      ]
    }
  }
}
