# Observer escape 029 — limits of the observer itself

Additive draft stacked on PR #45 (5d768e550b395b71fe513350feea7d352a6c5233). Standard finite deterministic Moore partition refinement. Declared finite total model, exact scalar observation, uniformly available deterministic actions and scalar targets. Initial partition by observations. Refine by current class and each action successor class. Induction: equality at depth k iff outputs agree for every word of length <=k. Stable partition is a congruence, verified for every state/action. No finite word or adaptive policy based only on these readings can distinguish equivalent states within this model. Target known iff constant within class. Explicit same-class conflicting-target witnesses and shortest separating words with verified transcripts. Longest pairwise minimum length is not a universal localization policy bound. Budget failure refuses permanent equivalence claim. No claim of model completeness or physics. No stochastic/partial actions or sensor noise.

Controls: 128 constructed seven-bit states, cyclic rotate. Read one bit: all states distinguished after at most six rotations. Read parity: two classes of 64, invariant under rotation; parity identified, state permanently ambiguous. Independent product-graph BFS on 60 seeded small total deterministic machines verifies shortest words or equivalence for all unordered state pairs.

Archive: [R volcano documentation](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/volcano.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/datasets/volcano.csv), pinned Git blob 11b0529b29c6055528dc6d2430924a4095a26b44. Ross Ihaka digitized a topographic map of Maunga Whau; documentation expressly cautions against considering data accurate. 87x61 grid, 10m spacing; all 5307 tabulated cells, no interpolation. Virtual index states and authored clamped moves (no separate blocked signal): stay, increase column only, or all four row/column directions. Observation floor(height/10) or exact archived digital value; targets position, exact archived height, column-forward change sign, height >=150. No actual navigation, physical measurement or independent held-out empirical experiment. Boundary and grid structure may confer discriminability. Compare every cell across five capability menus; four nested-menu partition refinement checks. Full report preserves final partition arrays, all horizon counts and witnesses, verified quotient transition counts; explicit quotient rows omitted for compact transport, reconstructable from frozen inputs. Source, model, action menu, boundaries, targets chosen by author.

## Execution

```sh
node self_observer.js selftest
node self_observer.js control
node self_observer.js audit machine_example.json
node self_observer.js benchmark volcano.csv
```

Retrieve exact decoded archive at https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/11b0529b29c6055528dc6d2430924a4095a26b44. Core JS executed twice in V8 on connector-fetched pinned data/code, connector blob identity checked; CLI checks actual input bytes. First GitHub transport failed with h2 error after computation and branch creation; branch remained at parent. Recomputed compact report, unchanged numerical findings. New CLI wrapper/full checkout and independent CI not executed. No runtime, ontology, trading, physics or causal admission.

## Results

{
  "tests": {
    "checks": 23,
    "independent_small_machines": 60,
    "independent_pair_BFS": 692
  },
  "previous": {
    "checks": 21,
    "independent_small_contracts": 33
  },
  "archive": {
    "cells": 5307,
    "scenarios": [
      {
        "name": "static_binned",
        "classes": 11,
        "depth": 0,
        "unique": 0,
        "known_height": 0,
        "verified_transitions": 5307
      },
      {
        "name": "column_forward_binned",
        "classes": 3564,
        "depth": 40,
        "unique": 3320,
        "known_height": 3443,
        "verified_transitions": 5307
      },
      {
        "name": "four_axis_binned",
        "classes": 5307,
        "depth": 22,
        "unique": 5307,
        "known_height": 5307,
        "verified_transitions": 21228
      },
      {
        "name": "static_exact_grid",
        "classes": 102,
        "depth": 0,
        "unique": 1,
        "known_height": 5307,
        "verified_transitions": 5307
      },
      {
        "name": "four_axis_exact_grid",
        "classes": 5307,
        "depth": 7,
        "unique": 5307,
        "known_height": 5307,
        "verified_transitions": 21228
      }
    ]
  }
}
