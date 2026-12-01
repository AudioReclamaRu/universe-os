# Observer escape 023 — observing circulation defects rather than erasing them

Stacked on PR #39 (cf74e1b2d8aa8555e83026b04ee91d7af624be1d); additive only. The operator is an ordinary finite weighted graph projection and fundamental cycle basis in a declared additive representation, not a new physical theory. Raw edge translations d_ab are data; fitted translations b_b-b_a are gradients. Preserve the residual r=d-gradient. For a connected graph with positive weights, weighted least squares (022) gives orthogonality to all gradients, weighted divergence zero and energy decomposition ||d||_W^2=||gradient||_W^2+||r||_W^2. The circulation of r on a cycle equals that of d. Adding any vertex potential difference changes the gradient but not the residual or raw circulation. Exact graph-theoretic cycle rank E-V+C is verified with a spanning forest and one fundamental cycle per non-tree edge, including graphs with no triangles. Floating calculations use explicit tolerances; not interval arithmetic. Zero raw fundamental cycle closures imply exact additive compatibility in exact arithmetic, not truth or absence of other phenomena. Trees have no cycle constraint; disconnected graphs refuse a global fitted reference. Nonzero circulation does not identify a causal source.

Optional error_bound is a declared absolute error cap per coordinate of an edge. A cycle coordinate exceeding the sum of those caps (plus numerical tolerance) is a sufficient witness against a common additive potential compatible with those caps, *conditional* on the bounds being valid. No witness in this basis is not a general feasibility certificate for all bounded cycles. Unknown error bounds remain null and no measurement accuracy is inferred. No instrument or actuator actions.

## Controls

Known potential on a four-vertex square (no triangles), inconsistent edge, tight/loose/unknown bounds, tree, disconnected graph, gradient/gauge addition and orientation reversal. All constructed controls, not evidence for physical path dependence. Compare full residual energy, not arbitrary basis-dependent cycle averages, across representations of the same weighted graph.

## Historical source and experiment

Same [Raymond Pearl 1911 observer archive](https://vincentarelbundock.github.io/Rdatasets/doc/agridat/pearl.kernels.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/agridat/pearl.kernels.csv), Git blob a2bc568a823281e9a226ff23c331ea765005ae10. Stage 022 sparse graph is replayed with all independent fundamental cycles. The following comparison uses the 14 observers present on all four ears, omitting Obs15 entirely from that comparison because one reading is absent; unknown is not a zero count. Known object correspondence, centered log-ratios (CLR) of positive counts, graph fixed by circular index distance <=2. The 28 edges have equal weights. No physical time or actual sequential travel along these graph edges was recorded. Same-object translations are literal differences of recorded vectors and therefore close by construction, even if the original observations are noisy or biased. Their closure cannot validate the instrument. Mixing edge-specific contexts intentionally changes the definition of the edge field: each edge selects one of two ears by parity of the sum of endpoint indices. Nonzero closure can arise solely from combining different object contexts, including observer-by-object variation or counting error. The balanced mean of both context fields is again a gradient. Swapping the two context assignments negates the residual by construction; this is an algebraic negative control, not an independent experiment.

Primary split: ears08/09 train, ears10/11 test, fixed before running this stage; compare predicting test residual as zero versus persisting train residual and the negative train residual. Compare RMSE of vector residuals over identical edges and cosine; two other disjoint ear pairings are reported as dependent sensitivity analyses, not independent replications. Prior archive inspection in 021/022 means it is not a fresh independently preregistered dataset. No error caps asserted on archive, no inferred calibrated measurement uncertainty. Only two objects in each primary partition, edges share observers and objects; do not treat 28 edges or cycle count as independent samples. This is a retrospective context-mixing diagnostic, not detection of genuine path dependence or a curvature of space. No quantitative physical promotion. Dataset, graph, context assignment, splits, metric and thresholds are author-selected. Preserve all findings, positive and negative. No changes to prior code, ontology or deployment, no ASTRAEA qualification.

## Usage

```sh
node cycle_observer.js selftest
node cycle_observer.js control
node cycle_observer.js audit graph_example.json
node cycle_observer.js benchmark pearl.kernels.csv
```

Graph JSON: observers unique IDs; edges a,b,weight,delta and optional nonnegative error_bound. Missing graph edges are not fabricated; global fit fails closed if disconnected. Fetch exact decoded blob from https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/a2bc568a823281e9a226ff23c331ea765005ae10. 28 new checks and 25 prior 022 checks executed in JS isolate on connector-fetched code/data. Full Node CLI checkout and independent CI remain pending. Report retains full basis, raw closures, projections, context splits and all residual predictions.

## Results

{
  "tests": 28,
  "previous": 25,
  "controls": {
    "consistent": {
      "status": "CONNECTED_CYCLE_AUDIT",
      "dimension": 1,
      "max_closure": 0,
      "violation_count": 0,
      "residual_energy": 4.930380657631324e-31
    },
    "inconsistent": {
      "status": "CONNECTED_CYCLE_AUDIT",
      "dimension": 1,
      "max_closure": 1,
      "violation_count": 1,
      "residual_energy": 0.25
    },
    "loose_bounds": {
      "status": "CONNECTED_CYCLE_AUDIT",
      "dimension": 1,
      "max_closure": 1,
      "violation_count": 0,
      "residual_energy": 0.25
    },
    "unbounded": {
      "status": "CONNECTED_CYCLE_AUDIT",
      "dimension": 1,
      "max_closure": 1,
      "violation_count": 0,
      "residual_energy": 0.25
    },
    "tree": {
      "status": "TREE_NO_CYCLE_EVIDENCE",
      "dimension": 0,
      "max_closure": null,
      "violation_count": 0,
      "residual_energy": 1.035379938102578e-30
    },
    "disconnected": {
      "status": "DISCONNECTED_GLOBAL_FIT_NOT_IDENTIFIED",
      "dimension": 0,
      "max_closure": null,
      "violation_count": 0,
      "residual_energy": null
    },
    "gauge_shift": {
      "status": "CONNECTED_CYCLE_AUDIT",
      "dimension": 1,
      "max_closure": 1,
      "violation_count": 1,
      "residual_energy": 0.25
    },
    "orientation_reverse": {
      "status": "CONNECTED_CYCLE_AUDIT",
      "dimension": 1,
      "max_closure": 1,
      "violation_count": 1,
      "residual_energy": 0.25
    }
  },
  "archive": {
    "prior_022_sparse": {
      "dimension": 16,
      "max_closure": 1.1100088753226773,
      "mean_closure": 0.5184661300137725,
      "residual_energy": 0.9175451983403041,
      "residual_rmse": 0.17488521934307885
    },
    "common_observers": 14,
    "graph_edges": 28,
    "matched": [
      {
        "ear": "Ear08",
        "dimension": 15,
        "max_closure": 0,
        "mean_closure": 0,
        "residual_energy": 1.5305801611548389e-31,
        "residual_rmse": 7.393482074374793e-17
      },
      {
        "ear": "Ear09",
        "dimension": 15,
        "max_closure": 0,
        "mean_closure": 0,
        "residual_energy": 1.5284529865775908e-31,
        "residual_rmse": 7.388342619524719e-17
      },
      {
        "ear": "Ear10",
        "dimension": 15,
        "max_closure": 0,
        "mean_closure": 0,
        "residual_energy": 6.239350981396261e-31,
        "residual_rmse": 1.4927624178726333e-16
      },
      {
        "ear": "Ear11",
        "dimension": 15,
        "max_closure": 0,
        "mean_closure": 0,
        "residual_energy": 7.663756731202908e-31,
        "residual_rmse": 1.6544050215801479e-16
      }
    ],
    "splits": [
      {
        "role": "PRIMARY_FIXED_SPLIT",
        "train": [
          "Ear08",
          "Ear09"
        ],
        "test": [
          "Ear10",
          "Ear11"
        ],
        "train_graph": {
          "dimension": 15,
          "max_closure": 1.5734924529023115,
          "mean_closure": 1.1124559425592102,
          "residual_energy": 1.5198429862473586,
          "residual_rmse": 0.2329809147799265
        },
        "test_graph": {
          "dimension": 15,
          "max_closure": 2.374268595567361,
          "mean_closure": 1.8798484620536873,
          "residual_energy": 4.494223821850353,
          "residual_rmse": 0.4006344888268016
        },
        "balanced_test": {
          "dimension": 15,
          "max_closure": 0,
          "mean_closure": 0,
          "residual_energy": 3.200293714463965e-31,
          "residual_rmse": 1.0690940280817154e-16
        },
        "swap_residual_sign_error": 5.185169430563076e-16,
        "prediction": {
          "edges": 28,
          "zero_residual_baseline_rmse": 0.4006344888268016,
          "persist_training_residual_rmse": 0.5921695560330993,
          "negative_training_residual_rmse": 0.28091176103176957,
          "cosine": -0.7278573315579855,
          "train_residual_energy": 1.5198429862473586,
          "test_residual_energy": 4.494223821850353
        }
      },
      {
        "role": "DEPENDENT_SENSITIVITY_ONLY",
        "train": [
          "Ear08",
          "Ear10"
        ],
        "test": [
          "Ear09",
          "Ear11"
        ],
        "train_graph": {
          "dimension": 15,
          "max_closure": 1.7114642859129237,
          "mean_closure": 1.1718847036934734,
          "residual_energy": 1.690229426177681,
          "residual_rmse": 0.24569358284090956
        },
        "test_graph": {
          "dimension": 15,
          "max_closure": 2.4781044694438656,
          "mean_closure": 2.01463983591861,
          "residual_energy": 4.93773001466878,
          "residual_rmse": 0.4199374959727757
        },
        "balanced_test": {
          "dimension": 15,
          "max_closure": 0,
          "mean_closure": 0,
          "residual_energy": 3.058166103099263e-31,
          "residual_rmse": 1.0450847715273189e-16
        },
        "swap_residual_sign_error": 4.675908435123179e-16,
        "prediction": {
          "edges": 28,
          "zero_residual_baseline_rmse": 0.4199374959727757,
          "persist_training_residual_rmse": 0.5921695560330993,
          "negative_training_residual_rmse": 0.3503725035640465,
          "cosine": -0.5522214633263197,
          "train_residual_energy": 1.690229426177681,
          "test_residual_energy": 4.93773001466878
        }
      },
      {
        "role": "DEPENDENT_SENSITIVITY_ONLY",
        "train": [
          "Ear08",
          "Ear11"
        ],
        "test": [
          "Ear09",
          "Ear10"
        ],
        "train_graph": {
          "dimension": 15,
          "max_closure": 2.0010331595381547,
          "mean_closure": 1.4406124656393147,
          "residual_energy": 2.3595299065103736,
          "residual_rmse": 0.29029110429448807
        },
        "test_graph": {
          "dimension": 15,
          "max_closure": 0.7517001810798872,
          "mean_closure": 0.3426069093722613,
          "residual_energy": 0.4638824158455356,
          "residual_rmse": 0.1287137488279343
        },
        "balanced_test": {
          "dimension": 15,
          "max_closure": 0,
          "mean_closure": 0,
          "residual_energy": 2.684174582023567e-31,
          "residual_rmse": 9.790984522989151e-17
        },
        "swap_residual_sign_error": 3.004028211530218e-16,
        "prediction": {
          "edges": 28,
          "zero_residual_baseline_rmse": 0.1287137488279343,
          "persist_training_residual_rmse": 0.28091176103176957,
          "negative_training_residual_rmse": 0.3503725035640464,
          "cosine": 0.2933902840250995,
          "train_residual_energy": 2.3595299065103736,
          "test_residual_energy": 0.4638824158455356
        }
      }
    ]
  }
}
