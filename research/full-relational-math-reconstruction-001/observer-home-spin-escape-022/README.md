# Observer escape 022 — reconstruction of relative observer coordinates

Stacked on PR #38 (6b847c8a20fe9bc2027672cfec97698d8ef24ac3), additive only. Additive translation synchronization in declared coordinates is standard weighted graph least squares, not arbitrary mechanism discovery, physical spacetime reconstruction or proof of a universal theory.

## Contract

In declared coordinates z_io=theta_i+b_o+error_io. On shared objects estimate edge displacement b_B-b_A by mean differences of recorded vectors; edge weight = number of shared objects, not estimated precision. Minimize sum_e w_e ||b_B-b_A-d_e||^2. The graph Laplacian has one constant null direction per connected component per coordinate. Connected graph permits unique zero-sum-gauge least-squares fit, not unique absolute reference. A disconnected graph refuses global translation, retains components and reports gauge freedom. The zero-sum gauge is a convention, not a calibrated reference, and all observers may share bias. Inspect residuals on original edges and closure defects on raw triangles; zero residual on a tree does not validate the additive model. A reconstructed graph is cycle-consistent by construction, so only raw-edge residuals and held-out comparisons are informative. Triangles alone do not exhaust arbitrary graph cycles. Exact controls use constructed partially overlapping records, connected graph, tree, reversal of edge orientation and ordering, global common shift, incompatible edge and disconnected node. No arbitrary nonlinear transformations inferred. No independent physical truth.

## Archive

Same preexisting [Pearl 1911 observer archive](https://vincentarelbundock.github.io/Rdatasets/doc/agridat/pearl.kernels.html) as 021, [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/agridat/pearl.kernels.csv), Git blob a2bc568a823281e9a226ff23c331ea765005ae10. 59 count vectors from 15 observers on 4 maize ears. Missing Ear11/Obs15 remains unknown. Work on centered log-ratio (CLR) coordinates of positive four-category compositions; inverse softmax returns normalized composition. Total count is deliberately not recovered and not claimed invariant. Nonpositive counts rejected; no pseudocount. Bias model assumes additive offsets constant across ears in CLR, not established by archive.

Use three ears 08–10 for fitting, ear11 for held-out disagreement. Deliberately hide one of three training ears per observer, index modulo 3, giving 30 vs 45 training vectors. Sparse communication graph connects ring-neighbor distances 1 or 2 in numeric observer order. These masks and communication restrictions are engineering emulations, not historical missingness or physical independence. Learn each edge from actual overlap, fit zero-mean gauge. Compare uncorrected compositions, sparse synchronized correction, full-overlap fit using all 45 training vectors and complete graph. Direct independently learned edge shifts compared on same available test edges in Aitchison distance. Test no target fit or adjustment; 14 held-out observer readings, 91 pair comparisons are dependent on a single object. Scores are agreement only, not accuracy; no proof of generalization or that biases are stable. Cross-object centroid distance diagnostic does not establish accuracy or preserve all scientific distinctions. Prior inspection of this archive in 021 means it is not an independently untouched validation of the research program. All choices author-selected. No majority or individual observer declared truth. No arbitrary unknown transformations solved. No independent CI or full CLI run in this turn. No changes to prior code, ontology or deployment, no ASTRAEA qualification.

## Usage

```sh
node shared_world.js selftest
node shared_world.js control
node shared_world.js synchronize graph_example.json
node shared_world.js benchmark pearl.kernels.csv
```

Graph JSON: observers are unique IDs; edges contain a,b,weight positive integer, delta vector in a common declared coordinate family representing b_b-b_a. Input must have trustworthy semantics and overlap identity established externally; a numerical graph fit cannot certify them. No network or actuator commands. Retrieve decoded source from https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/a2bc568a823281e9a226ff23c331ea765005ae10. 25 new checks and 24 prior 021 checks executed in JS isolate on connector-fetched code/data. Full report includes edge identities, residuals, raw cycles, fitted relative offsets and held-out pair scores. Independent checkout/CLI CI pending.

## Results

{
  "tests": 25,
  "previous": 24,
  "control": {
    "exact_rmse": 9.792645392892016e-16,
    "inconsistent_rmse": 0.632455532033676,
    "disconnected": {
      "status": "DISCONNECTED_RELATIVE_COORDINATES_UNIDENTIFIED",
      "components": [
        [
          "A",
          "B",
          "C"
        ],
        [
          "D"
        ]
      ],
      "gauge_dimensions_per_coordinate": 2,
      "offsets": null
    },
    "tree_rmse": 2.5639502485114184e-16
  },
  "archive": {
    "training_rows": 45,
    "masked_training_rows": 30,
    "holdout_rows": 14,
    "sparse_edges": 30,
    "full_edges": 105,
    "sparse_rmse": 0.17488521934307888,
    "full_rmse": 9.466685748114076e-17,
    "raw_sparse_cycles": {
      "triangles": 15,
      "max_closure": 1.1100088753226773,
      "mean_closure": 0.42213380035998416
    },
    "metrics": {
      "uncorrected": {
        "pairs": 91,
        "mean_aitchison": 0.6824098039062493,
        "mean_tv": 0.06176429938806178,
        "max_tv": 0.25798525798525807
      },
      "sparse_synchronized": {
        "pairs": 91,
        "mean_aitchison": 0.5905214631875974,
        "mean_tv": 0.06203758377916693,
        "max_tv": 0.2680021598930714
      },
      "full_overlap_synchronized": {
        "pairs": 91,
        "mean_aitchison": 0.5570553988288381,
        "mean_tv": 0.05927461409164447,
        "max_tv": 0.23793170097354818
      },
      "uncorrected_same_edges": {
        "pairs": 26,
        "mean_aitchison": 0.5543527731836758,
        "mean_tv": 0.05191961503842695,
        "max_tv": 0.25798525798525807
      },
      "sparse_synchronized_same_edges": {
        "pairs": 26,
        "mean_aitchison": 0.5272144993031347,
        "mean_tv": 0.05355542138018377,
        "max_tv": 0.215000006597836
      },
      "direct_sparse_edges": {
        "pairs": 26,
        "mean_aitchison": 0.5686057182508979
      }
    },
    "cross_object_distances": [
      {
        "a": "Ear08",
        "b": "Ear09",
        "uncorrected": 0.21193510485106143,
        "synchronized": 0.21193510485106135
      },
      {
        "a": "Ear08",
        "b": "Ear10",
        "uncorrected": 0.25531078239153415,
        "synchronized": 0.2553107823915341
      },
      {
        "a": "Ear08",
        "b": "Ear11",
        "uncorrected": 0.1621363014457055,
        "synchronized": 0.1572808605703456
      },
      {
        "a": "Ear09",
        "b": "Ear10",
        "uncorrected": 0.16407923064419733,
        "synchronized": 0.16407923064419735
      },
      {
        "a": "Ear09",
        "b": "Ear11",
        "uncorrected": 0.32276090785245404,
        "synchronized": 0.3207506425849336
      },
      {
        "a": "Ear10",
        "b": "Ear11",
        "uncorrected": 0.35024836980861995,
        "synchronized": 0.3540082864840848
      }
    ]
  }
}
