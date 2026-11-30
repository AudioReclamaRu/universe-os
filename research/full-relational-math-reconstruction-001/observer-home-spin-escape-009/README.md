# Observer escape 009 — coherence between independently recorded market series

Stacked on PR #25 (ed38dd71248487895485b55ce6e545f3eccd6c3d). ASTRAEA RUN2 remains REJECTED/BLOCKED: existing recovery issue https://github.com/AudioReclamaRu/opencode-bridge-control/issues/513 had no worker result. No new dispatch or trading action. This is a separate, public, retrospective benchmark; not a substitute for synchronized L2/trades or ASTRAEA qualification. No private inputs.

Source: R datasets::EuStockMarkets, 1,860 business-time observations of DAX, SMI, CAC and FTSE closing levels, 1991–1998, courtesy Erste Bank AG Vienna. Documentation https://vincentarelbundock.github.io/Rdatasets/doc/datasets/EuStockMarkets.html. CSV from Rdatasets, Git blob a487f31ccd9f262fea1bcaa66b301e6aa38e22cb, fetched by connector and checked against pinned blob. To reproduce, retrieve that exact blob (GitHub Git blob API returns base64 content), save decoded bytes as EuStockMarkets.csv, run `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-009/coherence_observer.js EuStockMarkets.csv`. No raw dataset redistribution. These series are separately observed but statistically dependent, not independent random variables. Business-time rows lack exact timestamps, so this is not executable or latency-validated market forecasting.

## Protocol

Before outcome calculation, fixed chronological 60/20/20 source row partitions (zero-based inclusive 0..1115, 1116..1487, 1488..1859); each feature/target window stays within its own partition, including prior close used to compute return. 41-row warmup accommodates shifted control and 20 past returns; 5 future returns per target. No random cross-validation. Natural log returns per index divided by train-only RMS. Target is RMS of all 20 standardized returns across four indices in the next five business-time observations (not a price-direction or return forecast). Simple baselines constant train target mean, trailing-five RMS; strong baseline includes all 20 past returns, absolute returns, marginal 5/20 means, RMS, absolute means per series, pooled marginal RMS. Relational variant appends 13 fixed cross-series features: pairwise sign agreement, mean signed products, cross-sectional dispersion at lag zero/rolling windows, mean pairwise correlations over 5 and 20 rows and coherence change. Same underlying histories: relations are deterministic transformations, not an independent sensor or newly acquired information. They test inductive bias beyond a model of marginal summaries and raw lags. Negative control appends same 13 features but computes them on channels shifted backwards 0,7,14,21 rows, leaving baseline/target unchanged; this breaks contemporaneous alignment without accessing future data but changes recency, so not an exact exchangeability test.

All three fitted models use same standardized ridge least-squares estimator with intercept; training only, lambda chosen on validation from [.01,.1,1,10] independently, no post-test refit or selection. Forecasts clipped at zero. Primary MAE, RMSE secondary. Fixed exploratory admission rule: relation MAE improves at least 1% over joint marginal model, beats shifted control and both simple baselines, and paired mean absolute-error difference (base minus relation) 95% moving-block bootstrap percentile interval with block size 20 (2000 resamples) excludes zero on positive side. Also report sensitivity blocks 10,40. Overlapping five-row targets and regime dependence mean intervals are approximate; single public dataset, no independent replication, no preregistration. No causal mechanism or trading edge inferred. All test rows and all scores retained; no holdout recycling for tuning. Decisions (features, horizons, model, thresholds) authored for this experiment.

## Numerical correction

The first draft commit 3121f46008f479d64b3e55bdb2b503abf73fa177 is INVALID: it divided the normal-equation matrix by training sample count but omitted division of the right-hand side. Coefficients were therefore inflated by n. The corrected solver divides both by n and adds a non-intercept slope regression check and a duplicated-training-set invariance check. The original source, splits, predictors, hyperparameter grid, targets, bootstrap and acceptance rule are unchanged. The invalid commit is preserved in history for audit, not used as scientific evidence.

## Corrected results

{
  "status": "NOT_ESTABLISHED",
  "tests": 18,
  "source_rows": 1860,
  "scales": [
    0.009536029893215182,
    0.008503288408685167,
    0.010846859115389459,
    0.007860495755066574
  ],
  "split": {
    "train": {
      "n": 1070,
      "first": 42,
      "last": 1111
    },
    "validation": {
      "n": 326,
      "first": 1158,
      "last": 1483
    },
    "test": {
      "n": 326,
      "first": 1530,
      "last": 1855
    }
  },
  "validation": {
    "base": {
      "selected": 1,
      "scores": [
        {
          "lambda": 1,
          "n": 326,
          "mae": 0.1861095119924211,
          "rmse": 0.24069370498448178
        },
        {
          "lambda": 0.1,
          "n": 326,
          "mae": 0.19273459104100268,
          "rmse": 0.24969992912896746
        },
        {
          "lambda": 0.01,
          "n": 326,
          "mae": 0.2016306242694966,
          "rmse": 0.2603944427921841
        },
        {
          "lambda": 10,
          "n": 326,
          "mae": 0.2025182979005453,
          "rmse": 0.24776576319531335
        }
      ]
    },
    "relation": {
      "selected": 1,
      "scores": [
        {
          "lambda": 1,
          "n": 326,
          "mae": 0.18557021210789293,
          "rmse": 0.2414806327026401
        },
        {
          "lambda": 0.1,
          "n": 326,
          "mae": 0.1946149415789806,
          "rmse": 0.2542095422750063
        },
        {
          "lambda": 10,
          "n": 326,
          "mae": 0.20265106255752596,
          "rmse": 0.24816880329079968
        },
        {
          "lambda": 0.01,
          "n": 326,
          "mae": 0.2117880476784439,
          "rmse": 0.275428551532619
        }
      ]
    },
    "shift": {
      "selected": 1,
      "scores": [
        {
          "lambda": 1,
          "n": 326,
          "mae": 0.18943282658019836,
          "rmse": 0.2458353403875776
        },
        {
          "lambda": 0.1,
          "n": 326,
          "mae": 0.20108465490449698,
          "rmse": 0.2626756904409427
        },
        {
          "lambda": 10,
          "n": 326,
          "mae": 0.2029231721440903,
          "rmse": 0.24819700009837067
        },
        {
          "lambda": 0.01,
          "n": 326,
          "mae": 0.21244986882701658,
          "rmse": 0.2765372756205064
        }
      ]
    }
  },
  "scores": {
    "constant": {
      "n": 326,
      "mae": 0.43873249602528147,
      "rmse": 0.5918307530078961
    },
    "persistence": {
      "n": 326,
      "mae": 0.3679045018548576,
      "rmse": 0.5188521041675377
    },
    "base": {
      "n": 326,
      "mae": 0.3390281303714585,
      "rmse": 0.4788384630029159
    },
    "relation": {
      "n": 326,
      "mae": 0.3366457178391588,
      "rmse": 0.4779324443051768
    },
    "shift": {
      "n": 326,
      "mae": 0.3385798923088837,
      "rmse": 0.477717569362747
    }
  },
  "relative_mae_improvement": 0.00702718246326462,
  "paired_base_minus_relation": {
    "mean": 0.0023824125322992064,
    "lo": -0.002787099980109696,
    "hi": 0.007372993866536086,
    "block": 20,
    "replicates": 2000
  },
  "block_sensitivity": [
    {
      "mean": 0.0023824125322992064,
      "lo": -0.002237546362993685,
      "hi": 0.006919315360695601,
      "block": 10,
      "replicates": 2000
    },
    {
      "mean": 0.0023824125322992064,
      "lo": -0.0036282860026465064,
      "hi": 0.006595610264852668,
      "block": 40,
      "replicates": 2000
    }
  ],
  "paired_shift_minus_relation": {
    "mean": 0.0019341744697245497,
    "lo": -0.009198612003862388,
    "hi": 0.011184198562388392,
    "block": 20,
    "replicates": 2000
  },
  "source_git_blob": "a487f31ccd9f262fea1bcaa66b301e6aa38e22cb",
  "source_url": "https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/a487f31ccd9f262fea1bcaa66b301e6aa38e22cb",
  "parent": "ed38dd71248487895485b55ce6e545f3eccd6c3d",
  "supersedes_invalid_commit": "3121f46008f479d64b3e55bdb2b503abf73fa177"
}

No changes to original runtime or ontology. All checks ran in the JS isolate using the pinned source; independent fresh-checkout CI is pending. No new physical claim, no trading deployment. This is exploratory retrospective evidence limited to one benchmark.