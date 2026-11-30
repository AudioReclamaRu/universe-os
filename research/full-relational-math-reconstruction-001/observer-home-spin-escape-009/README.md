# Observer escape 009 — coherence between independently recorded market series

Stacked on PR #25 (ed38dd71248487895485b55ce6e545f3eccd6c3d). ASTRAEA RUN2 remains REJECTED/BLOCKED: existing recovery issue https://github.com/AudioReclamaRu/opencode-bridge-control/issues/513 had no worker result. No new dispatch or trading action. This is a separate, public, retrospective benchmark; not a substitute for synchronized L2/trades or ASTRAEA qualification. No private inputs.

Source: R datasets::EuStockMarkets, 1,860 business-time observations of DAX, SMI, CAC and FTSE closing levels, 1991–1998, courtesy Erste Bank AG Vienna. Documentation https://vincentarelbundock.github.io/Rdatasets/doc/datasets/EuStockMarkets.html. CSV from Rdatasets, Git blob a487f31ccd9f262fea1bcaa66b301e6aa38e22cb, fetched by connector and checked against pinned blob. To reproduce, retrieve that exact blob (GitHub Git blob API returns base64 content), save decoded bytes as EuStockMarkets.csv, run `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-009/coherence_observer.js EuStockMarkets.csv`. No raw dataset redistribution. These series are separately observed but statistically dependent, not independent random variables. Business-time rows lack exact timestamps, so this is not executable or latency-validated market forecasting.

## Protocol

Before outcome calculation, fixed chronological 60/20/20 source row partitions (zero-based inclusive 0..1115, 1116..1487, 1488..1859); each feature/target window stays within its own partition, including prior close used to compute return. 41-row warmup accommodates shifted control and 20 past returns; 5 future returns per target. No random cross-validation. Natural log returns per index divided by train-only RMS. Target is RMS of all 20 standardized returns across four indices in the next five business-time observations (not a price-direction or return forecast). Simple baselines constant train target mean, trailing-five RMS; strong baseline includes all 20 past returns, absolute returns, marginal 5/20 means, RMS, absolute means per series, pooled marginal RMS. Relational variant appends 13 fixed cross-series features: pairwise sign agreement, mean signed products, cross-sectional dispersion at lag zero/rolling windows, mean pairwise correlations over 5 and 20 rows and coherence change. Same underlying histories: relations are deterministic transformations, not an independent sensor or newly acquired information. They test inductive bias beyond a model of marginal summaries and raw lags. Negative control appends same 13 features but computes them on channels shifted backwards 0,7,14,21 rows, leaving baseline/target unchanged; this breaks contemporaneous alignment without accessing future data but changes recency, so not an exact exchangeability test.

All three fitted models use same standardized ridge least-squares estimator with intercept; training only, lambda chosen on validation from [.01,.1,1,10] independently, no post-test refit or selection. Forecasts clipped at zero. Primary MAE, RMSE secondary. Fixed exploratory admission rule: relation MAE improves at least 1% over joint marginal model, beats shifted control and both simple baselines, and paired mean absolute-error difference (base minus relation) 95% moving-block bootstrap percentile interval with block size 20 (2000 resamples) excludes zero on positive side. Also report sensitivity blocks 10,40. Overlapping five-row targets and regime dependence mean intervals are approximate; single public dataset, no independent replication, no preregistration. No causal mechanism or trading edge inferred. All test rows and all scores retained; no holdout recycling for tuning. Decisions (features, horizons, model, thresholds) authored for this experiment.

## Results

{
  "status": "NOT_ESTABLISHED",
  "tests": 16,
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
      "selected": 10,
      "scores": [
        {
          "lambda": 10,
          "n": 326,
          "mae": 5.471139729821151,
          "rmse": 17.506665993990573
        },
        {
          "lambda": 1,
          "n": 326,
          "mae": 9.146761816483224,
          "rmse": 31.36573157784279
        },
        {
          "lambda": 0.1,
          "n": 326,
          "mae": 12.947460338012192,
          "rmse": 45.992262271906434
        },
        {
          "lambda": 0.01,
          "n": 326,
          "mae": 17.746638826922087,
          "rmse": 60.53338317683236
        }
      ]
    },
    "relation": {
      "selected": 10,
      "scores": [
        {
          "lambda": 10,
          "n": 326,
          "mae": 5.9097072684766285,
          "rmse": 18.927561816625854
        },
        {
          "lambda": 1,
          "n": 326,
          "mae": 9.348954950046647,
          "rmse": 32.92134959143429
        },
        {
          "lambda": 0.1,
          "n": 326,
          "mae": 14.505671330813453,
          "rmse": 53.49156730830455
        },
        {
          "lambda": 0.01,
          "n": 326,
          "mae": 23.38550603403094,
          "rmse": 82.59049194798953
        }
      ]
    },
    "shift": {
      "selected": 10,
      "scores": [
        {
          "lambda": 10,
          "n": 326,
          "mae": 5.3896342551596605,
          "rmse": 17.361827640938362
        },
        {
          "lambda": 1,
          "n": 326,
          "mae": 9.50357792819194,
          "rmse": 33.18688824895581
        },
        {
          "lambda": 0.1,
          "n": 326,
          "mae": 16.145243090795116,
          "rmse": 50.66163858157198
        },
        {
          "lambda": 0.01,
          "n": 326,
          "mae": 22.21161874755889,
          "rmse": 68.03718957696967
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
      "mae": 107.94922655353973,
      "rmse": 160.40107369426633
    },
    "relation": {
      "n": 326,
      "mae": 111.68971068330764,
      "rmse": 165.3190796042641
    },
    "shift": {
      "n": 326,
      "mae": 109.44244031079049,
      "rmse": 162.51406330892758
    }
  },
  "relative_mae_improvement": -0.03465040231587703,
  "paired_base_minus_relation": {
    "mean": -3.74048412976776,
    "lo": -5.524163816160614,
    "hi": -2.3544718744956823,
    "block": 20,
    "replicates": 2000
  },
  "block_sensitivity": [
    {
      "mean": -3.74048412976776,
      "lo": -5.543886692748546,
      "hi": -2.472058746017195,
      "block": 10,
      "replicates": 2000
    },
    {
      "mean": -3.74048412976776,
      "lo": -5.8169844317360955,
      "hi": -1.859242304800386,
      "block": 40,
      "replicates": 2000
    }
  ],
  "paired_shift_minus_relation": {
    "mean": -2.2472703725171495,
    "lo": -3.954728651078046,
    "hi": -0.4393761420179663,
    "block": 20,
    "replicates": 2000
  },
  "source_git_blob": "a487f31ccd9f262fea1bcaa66b301e6aa38e22cb",
  "source_url": "https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/a487f31ccd9f262fea1bcaa66b301e6aa38e22cb",
  "parent": "ed38dd71248487895485b55ce6e545f3eccd6c3d"
}

No changes to original runtime or ontology. Tests executed in JS isolate; fresh checkout and independent CI pending. No new physical claim. Negative result is evidence against this particular operator/model/target, not all forms of relational observation.
