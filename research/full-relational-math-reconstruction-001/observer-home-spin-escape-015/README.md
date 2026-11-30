# Observer escape 015 — independently supplied channel and acquisition budget

Stacked on PR #31 (894f3b5c021fdb600e7a059461ab4fcb1a4dcec3), additive only. External archived experiment R datasets::ChickWeight, four protein diets, 50 chicks, 578 weight observations. [Documentation](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/ChickWeight.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/datasets/ChickWeight.csv), git blob 870bf07b9753d1cef30e4b075ed34f8e96cb04ac. Diet is a recorded experimental condition, not an independent sensor of a latent physical coordinate. Diet is not a deterministic feature explicitly computed from the weight prefix. This does not establish statistical independence, irreducible conditional information, random assignment or causal effects. No animal experimentation performed; historical public data only. The R documentation warns that factor levels are ordered by final weight within diet: subject identifiers and row rank are never predictors; seeded random within-group split by whole subjects, randomized test batch order. No individual trajectory split across training/test. Two incomplete subjects excluded and identified; missing target selection may bias generalization.

## Frozen exploratory protocol

Predict weight at day 14 from five weights measured at days 0,2,4,6,8. Home ridge regresses log(weight14/weight8) on log initial weight and four sequential log growth ratios, standardized training only, lambda .1, intercept unpenalized. External model same ridge with four diet indicators appended. Forecast backtransformed to grams (point forecast, not expected value correction). Compare persistence, linear and exponential extrapolation from day4/8 and training-only mean log growth. Exact same eligible train/test subjects, 50/50 stratified with fixed seed, no tuning on held-out outcomes. Training diet available to external model only. Test acquisition scores use exclusively home history and counterfactual external model predictions over four possible diet labels; test actual diet, target, ID never used in ranking. Batch budget floor(n/2), rank by max-min spread, ties by randomized batch order. The selected requests reveal actual archived diet, other cases fall back to home ridge. This is retrospective batch emulation of information requests, not a deployed sensor or prospective intervention; assumes dataset metadata is available on request. Unknown metadata stays unknown. Compare all-acquire, no-acquire, half-acquire, shuffled-label negative control (one deterministic permutation of test labels) and 2,000 random half-budget assignments evaluated on same test. No guarantee that spread ranks true value of information. All counts and negative cases retained. Paired subject bootstrap 2,000 draws conditional on fixed fitted models, approximate with small sample; no causal claims. Conservative author-selected admission threshold: >=40 held-out subjects, >=2% MAE gain versus matched home ridge, positive bootstrap lower endpoint and lower MAE than simple and shuffled-label controls. Below support gate results remain exploratory regardless of scores. Exact-history pair audit does not prove sufficiency if no collision is witnessed. No online dispatch, ASTRAEA qualification, runtime or ontology changes.

## Results

{
  "status": "EXPLORATORY_INSUFFICIENT_TEST_SUBJECTS",
  "tests": 17,
  "raw_measurements": 578,
  "subjects": 50,
  "eligible_subjects": 48,
  "excluded": [
    {
      "id": 16,
      "d": 1,
      "missing_prefix": [],
      "missing_target": true
    },
    {
      "id": 18,
      "d": 1,
      "missing_prefix": [
        4,
        6,
        8
      ],
      "missing_target": true
    }
  ],
  "train_ids": [
    17,
    10,
    13,
    5,
    3,
    6,
    9,
    11,
    15,
    23,
    25,
    26,
    24,
    21,
    31,
    37,
    38,
    33,
    34,
    46,
    44,
    45,
    48,
    43
  ],
  "test_ids": [
    7,
    19,
    1,
    2,
    14,
    12,
    4,
    8,
    20,
    30,
    28,
    27,
    29,
    22,
    40,
    35,
    39,
    32,
    36,
    47,
    42,
    50,
    49,
    41
  ],
  "group_counts": [
    {
      "d": 1,
      "train": 9,
      "test": 9
    },
    {
      "d": 2,
      "train": 5,
      "test": 5
    },
    {
      "d": 3,
      "train": 5,
      "test": 5
    },
    {
      "d": 4,
      "train": 5,
      "test": 5
    }
  ],
  "scores": {
    "ridge": {
      "n": 24,
      "mae": 19.586799424775304,
      "rmse": 23.769933475356495
    },
    "persistence": {
      "n": 24,
      "mae": 57.291666666666664,
      "rmse": 61.625549355225495
    },
    "linear": {
      "n": 24,
      "mae": 15.354166666666666,
      "rmse": 18.58566876206862
    },
    "exponential": {
      "n": 24,
      "mae": 26.984745009423346,
      "rmse": 34.5550192917619
    },
    "mean_growth": {
      "n": 24,
      "mae": 19.52060005290029,
      "rmse": 24.52573983432741
    },
    "external": {
      "n": 24,
      "mae": 20.359325346660565,
      "rmse": 25.494616316854767
    },
    "selective": {
      "n": 24,
      "mae": 19.524181003308748,
      "rmse": 24.535366655396768
    },
    "shuffled_channel": {
      "n": 24,
      "mae": 22.060745969392585,
      "rmse": 26.48602138257577
    }
  },
  "relative_gain": -0.03944115141691262,
  "paired_gain_grams": {
    "interval": [
      -3.4735767372156565,
      2.3366559909399527
    ],
    "draws": 2000
  },
  "query": {
    "budget": 12,
    "acquired": 12,
    "random_budget_mean_mae": 19.99167095147275,
    "random_budget_percentile": [
      18.518532769155346,
      21.495039565443367
    ],
    "fraction_random_at_least_as_good": 0.2855
  },
  "history_collision_audit": {
    "same_history_pairs": 0,
    "different_channel_pairs": 0,
    "witnesses": []
  },
  "source_git_blob": "870bf07b9753d1cef30e4b075ed34f8e96cb04ac",
  "parent": "894f3b5c021fdb600e7a059461ab4fcb1a4dcec3"
}

Reproduce with decoded Git blob https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/870bf07b9753d1cef30e4b075ed34f8e96cb04ac and `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-015/external_observer.js ChickWeight.csv`. JS isolate executed the same functions on connector-returned text; independent fresh-checkout CI pending. Dataset, split, features, costs/budget, controls and admission threshold chosen by author before outcome calculation, not independently preregistered. Source data is not redistributed; report stores forecast audit. No evidence that this generalizes to a new physical theory. Future work: unify stages 001–015 into a fail-closed observer pipeline with typed evidence and externally verifiable replay; only promote experiments with independently recorded new data and mechanism constraints.
