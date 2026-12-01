# Observer escape 025 — collective observability

Stacked on PR #41 (9fd90e8a3b3332bbaa0087260baeec33c9bfbc80), additive only. Ordinary finite classical information theory; 128 states are a chosen binary control, not a proof of the physical UNIVERSE-OS ontology. For finite joint law P(X,T), enumerate every subset S of binary channels and calculate H(T|X_S) and I(T;X_S). Full minus best proper coalition information is a specific conditional-information gap, not a general partial-information-decomposition measure. Minimum sufficient size is the smallest coalition with zero conditional entropy within numerical tolerance and the declared distribution. Uniform n-bit parity for n=2..7: exact weighted enumeration of all latent/observed binary strings with independent symmetric bit errors. At zero error any proper subset has zero information; all n bits determine parity. Analytic q=(1-(1-2e)^n)/2 check. With noise full observation is no longer sufficient. Two-bit parity, perfectly redundant seven readings and unpaired independent target controls distinguish genuine need for all channels in the constructed law from simpler redundancy/low-order relation. Replays two 024 core controls; not all 024 chess tests. No new physical or quantum effect asserted.

## Historical forecast benchmark

[crch::RainIbk documentation](https://vincentarelbundock.github.io/Rdatasets/doc/crch/RainIbk.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/crch/RainIbk.csv), pinned Git blob 14e23f1df9dea9d077e6194f61f0098fc4f58139. GEFS historical reforecasts and Innsbruck Airport SYNOP precipitation observations (2000–2013). Documentation states 4977 rows; exact supplied CSV has 4971, all parsed in strictly increasing dates, no fabricated rows or missing-value imputation. Archive is reforecast data, not verified realtime vintage; exact issuance and accumulation timestamp alignment not separately audited. Ensemble members share modeling infrastructure and are not independent physical observers. Outcomes and overlapping accumulation windows serially dependent. Forecast members first seven selected by column order; all eleven used in strong ensemble comparators. Target: observed accumulated rain >5 mm, member binary threshold same 5 mm. Threshold, seven-member selection, source, dates, smoothing and model family author-selected, not independently preregistered. No causal inference or extrapolation to physical spin.

Training before 2007-12-22, validation 2008-01-11 to 2009-12-21, test from 2010-01-11; omit ten days either side of nominal Jan 1 2008 and Jan 1 2010 boundaries (20-day gap). No fit on held-out outcomes. Enumerate 128 masked binary-pattern tables, including empty and full masks, fitted only on training counts with 16 pseudo-observations toward Laplace-smoothed global event rate. Choose best proper subset by validation log loss (ties first mask). Equal comparator information: vote count of seven or all eleven members, additive binary logistic (7 features), binary pairwise logistic (28 features), ensemble moments of square-root member forecasts (mean, population SD and vote fraction, for seven and eleven). Standardize training features, fixed ridge lambda .01 on nonintercept coefficients, Newton solve with line search. Report all test scores, no test selection. Strongest alternative chosen by validation; primary full-pattern score compared to best proper, count7, pairwise and strongest alternative. Predeclared-in-code exploratory gate >=1% relative improvement over each and positive lower paired block-bootstrap descriptive bounds at 30 and 90 calendar days (2000 draws). Block resampling is descriptive, not independently verified coverage; time dependence can span blocks. Passing would establish only an archive-specific predictive improvement, not irreducible information or physical synergy. Failing preserves negative finding. Full pattern may capture identity and arbitrary interactions but is not a pure higher-order contrast; ordinary pairwise/aggregate models can explain much of forecast signal. Missing not converted to zero. Full report preserves all masks, metrics and individual held-out forecasts.

## Reproduce

```sh
node collective_observer.js selftest
node collective_observer.js control
node collective_observer.js benchmark RainIbk.csv
```
Fetch exact decoded archive blob https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/14e23f1df9dea9d077e6194f61f0098fc4f58139. 27 new checks, 33 previous 018 checks and two 024 controls executed in JS isolate on fetched source. CLI wrappers, clean checkout and independent CI remain pending. No changes to prior stages, runtime, ASTRAEA qualification, or ontology.

## Results

{
  "tests": 27,
  "previous_018_checks": 33,
  "previous_024": {
    "paired_information": 1,
    "individual_information": [
      0,
      0
    ],
    "commuting_remaining": 0
  },
  "parity": [
    {
      "n": 2,
      "states": 4,
      "proper_bits": 0,
      "full_bits": 1,
      "minimal": 2
    },
    {
      "n": 3,
      "states": 8,
      "proper_bits": 0,
      "full_bits": 1,
      "minimal": 3
    },
    {
      "n": 4,
      "states": 16,
      "proper_bits": 0,
      "full_bits": 1,
      "minimal": 4
    },
    {
      "n": 5,
      "states": 32,
      "proper_bits": 0,
      "full_bits": 1,
      "minimal": 5
    },
    {
      "n": 6,
      "states": 64,
      "proper_bits": 0,
      "full_bits": 1,
      "minimal": 6
    },
    {
      "n": 7,
      "states": 128,
      "proper_bits": 0,
      "full_bits": 1,
      "minimal": 7
    }
  ],
  "noise": [
    {
      "noise": 0.05,
      "full_bits": 0.17197134370495026,
      "parity_error": 0.26085154999999993
    },
    {
      "noise": 0.1,
      "full_bits": 0.031961937765902504,
      "parity_error": 0.39514239999999995
    },
    {
      "noise": 0.2,
      "full_bits": 0.0005653518069974606,
      "parity_error": 0.4860032
    },
    {
      "noise": 0.5,
      "full_bits": 0,
      "parity_error": 0.5
    }
  ],
  "archive": {
    "status": "HIGHER_ORDER_PREDICTIVE_GAIN_NOT_ESTABLISHED",
    "partition": {
      "train": {
        "n": 2889,
        "first": "2000-01-04",
        "last": "2007-12-21",
        "positive": 1197
      },
      "validation": {
        "n": 705,
        "first": "2008-01-11",
        "last": "2009-12-21",
        "positive": 314
      },
      "test": {
        "n": 1337,
        "first": "2010-01-11",
        "last": "2013-09-17",
        "positive": 516
      },
      "embargo": {
        "n": 40,
        "first": "2007-12-22",
        "last": "2010-01-10",
        "positive": 6
      }
    },
    "pattern_coverage": 128,
    "proper_mask": 107,
    "proper_size": 5,
    "strongest_alternative": "ensemble_moments_11",
    "validation": {
      "climatology": {
        "n": 705,
        "log_loss_bits": 0.9942266952797497,
        "brier": 0.24798244982805479
      },
      "best_proper_subset": {
        "n": 705,
        "log_loss_bits": 0.8792436789912074,
        "brier": 0.21124248379274652
      },
      "full_pattern_7": {
        "n": 705,
        "log_loss_bits": 0.8896287774928711,
        "brier": 0.21442184538096942
      },
      "vote_count_7": {
        "n": 705,
        "log_loss_bits": 0.8770375279889953,
        "brier": 0.21061120530664124
      },
      "vote_count_11": {
        "n": 705,
        "log_loss_bits": 0.8572501848157713,
        "brier": 0.20486177810963618
      },
      "additive_binary_7": {
        "n": 705,
        "log_loss_bits": 0.8792162288955468,
        "brier": 0.21152053003198462
      },
      "pairwise_binary_7": {
        "n": 705,
        "log_loss_bits": 0.8830529860792644,
        "brier": 0.21258065813364507
      },
      "ensemble_moments_7": {
        "n": 705,
        "log_loss_bits": 0.8537889927643848,
        "brier": 0.20347379365944365
      },
      "ensemble_moments_11": {
        "n": 705,
        "log_loss_bits": 0.847203898216714,
        "brier": 0.20173457639503917
      }
    },
    "test": {
      "climatology": {
        "n": 1337,
        "log_loss_bits": 0.9645423440576039,
        "brier": 0.23779611130649392
      },
      "best_proper_subset": {
        "n": 1337,
        "log_loss_bits": 0.8752944788790119,
        "brier": 0.2103800113614938
      },
      "full_pattern_7": {
        "n": 1337,
        "log_loss_bits": 0.88197869141762,
        "brier": 0.21224479716108016
      },
      "vote_count_7": {
        "n": 1337,
        "log_loss_bits": 0.8647606413983542,
        "brier": 0.20732899333788218
      },
      "vote_count_11": {
        "n": 1337,
        "log_loss_bits": 0.8445156859926943,
        "brier": 0.20076222981529354
      },
      "additive_binary_7": {
        "n": 1337,
        "log_loss_bits": 0.8602860514428391,
        "brier": 0.20657584269850063
      },
      "pairwise_binary_7": {
        "n": 1337,
        "log_loss_bits": 0.8671316920652734,
        "brier": 0.20828597847229582
      },
      "ensemble_moments_7": {
        "n": 1337,
        "log_loss_bits": 0.8294732324398661,
        "brier": 0.19643673052882307
      },
      "ensemble_moments_11": {
        "n": 1337,
        "log_loss_bits": 0.816831376883744,
        "brier": 0.19273772783811519
      }
    },
    "comparisons": {
      "best_proper_subset": {
        "relative_gain": -0.007636529990647866,
        "blocks": [
          {
            "block_days": 30,
            "nonempty_blocks": 46,
            "mean_baseline_minus_full_bits": -0.006684212538617242,
            "descriptive_interval": [
              -0.01861518571482703,
              0.00557949713971202
            ]
          },
          {
            "block_days": 90,
            "nonempty_blocks": 16,
            "mean_baseline_minus_full_bits": -0.006684212538617256,
            "descriptive_interval": [
              -0.020763893463039647,
              0.00774340342127088
            ]
          }
        ]
      },
      "vote_count_7": {
        "relative_gain": -0.019910769749445913,
        "blocks": [
          {
            "block_days": 30,
            "nonempty_blocks": 46,
            "mean_baseline_minus_full_bits": -0.017218050019266032,
            "descriptive_interval": [
              -0.02848578883497474,
              -0.005287546298405068
            ]
          },
          {
            "block_days": 90,
            "nonempty_blocks": 16,
            "mean_baseline_minus_full_bits": -0.017218050019266032,
            "descriptive_interval": [
              -0.029260899255453575,
              -0.0058245951540573165
            ]
          }
        ]
      },
      "pairwise_binary_7": {
        "relative_gain": -0.017121966003785453,
        "blocks": [
          {
            "block_days": 30,
            "nonempty_blocks": 46,
            "mean_baseline_minus_full_bits": -0.014846999352352742,
            "descriptive_interval": [
              -0.029537472422325305,
              0.0016647940283415915
            ]
          },
          {
            "block_days": 90,
            "nonempty_blocks": 16,
            "mean_baseline_minus_full_bits": -0.014846999352352742,
            "descriptive_interval": [
              -0.02986876646644271,
              -0.0006788257756315749
            ]
          }
        ]
      },
      "ensemble_moments_11": {
        "relative_gain": -0.07975613618372075,
        "blocks": [
          {
            "block_days": 30,
            "nonempty_blocks": 46,
            "mean_baseline_minus_full_bits": -0.06514731453388375,
            "descriptive_interval": [
              -0.0832379717029521,
              -0.04586004920481074
            ]
          },
          {
            "block_days": 90,
            "nonempty_blocks": 16,
            "mean_baseline_minus_full_bits": -0.06514731453388377,
            "descriptive_interval": [
              -0.08592574254454535,
              -0.043773164015649
            ]
          }
        ]
      }
    }
  }
}
