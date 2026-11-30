# Observer 011 supplementary test — duration of recorded zero precipitation

The original solar-index experiment remains frozen and insufficient (PR #28). Selected a new domain because solar validation contained no zero anchors and test contained one; this is a separate exploratory dataset, not retuning the solar definition or an independent preregistered replication. Public Vega instructional dataset Seattle daily weather 2012–2015, source NOAA National Climatic Data Center as documented in [dataset catalog](https://github.com/vega/vega-datasets/blob/main/datapackage.json). CSV pinned Git blob 0f38b53bdc1c42c5e5d484f33b9d4d7b229e0e59; [transformation script](https://github.com/vega/vega-datasets/blob/main/scripts/weather.py) blob 6faeafbb68664d89cbb75c42cbb516739f438a83 converts integer PRCP tenths of mm and synthesizes weather categories. It does not show raw station metadata, flags or detection limits. Do not equate reported zero precipitation with physical absence of rain. Synthetic categorical weather not used as predictor; count disagreements with reported zero as a semantic warning, not sensor truth.

Before running outcomes: chronological train 2012–2013, validation 2014, test 2015. Target next day recorded precipitation >0, only current zero anchors. Require complete 30-day history, known run start in same partition, and observed target. No cross-partition inputs. At end of anchor day, compare Beta-smoothed Markov, ridge logistic on log(1+zero streak), ridge logistic on season, 30 historical wet flags and log1p precipitation values, current high/low/wind, seven-day means and trailing precipitation means, and same context plus log duration. Standardization and fit training only. Fixed lambda .1 for every logistic, no validation/test tuning. No temporal gap fill, missing precipitation breaks duration knowledge, missing required predictors excludes case. Duration is a transformation of history, not an independent sensor. Scores logloss nats, Brier; paired nonoverlapping calendar block bootstrap 30/60 days, 2000 draws, approximate and limited sample. Frozen exploratory rule requires >=20 runs and >=10/5 nonempty blocks for 30/60, >=1% relative logloss gain over matched context, both bootstrap lower endpoints positive and superiority to duration/Markov. Not a guarantee of statistical independence; one held-out year, no prospective replication. Numeric tests check convergence, invariance to training duplication, chronology, unknowns. No prediction of actual rain detection beyond published archive. No ASTRAEA deployment.

## Results
{
  "status": "NOT_ESTABLISHED",
  "tests": 11,
  "source_rows": 1461,
  "counts": [
    {
      "first": "2012-01-01",
      "last": "2013-12-31",
      "zero": 402,
      "positive": 329,
      "unknown": 0,
      "eligible": 393,
      "ineligible_zero": 9,
      "zero_with_rain_drizzle_snow_label": 90
    },
    {
      "first": "2014-01-01",
      "last": "2014-12-31",
      "zero": 215,
      "positive": 150,
      "unknown": 0,
      "eligible": 197,
      "ineligible_zero": 18,
      "zero_with_rain_drizzle_snow_label": 0
    },
    {
      "first": "2015-01-01",
      "last": "2015-12-31",
      "zero": 221,
      "positive": 144,
      "unknown": 0,
      "eligible": 205,
      "ineligible_zero": 16,
      "zero_with_rain_drizzle_snow_label": 7
    }
  ],
  "training": {
    "n": 393,
    "markov": 0.25063291139240507,
    "models": {
      "duration": {
        "features": 1,
        "iterations": 4,
        "lambda": 0.1
      },
      "context": {
        "features": 70,
        "iterations": 5,
        "lambda": 0.1
      },
      "joint": {
        "features": 71,
        "iterations": 5,
        "lambda": 0.1
      }
    }
  },
  "validation": {
    "n": 197,
    "runs": 44,
    "positive": 43,
    "scores": {
      "markov": {
        "logloss": 0.5275887622529338,
        "brier": 0.1716776157667044
      },
      "duration": {
        "logloss": 0.5138647311423503,
        "brier": 0.16631056657997237
      },
      "context": {
        "logloss": 0.5024591280788309,
        "brier": 0.16325392981768455
      },
      "joint": {
        "logloss": 0.5053115001638431,
        "brier": 0.1640049687246798
      }
    }
  },
  "test": {
    "n": 205,
    "runs": 48,
    "positive": 47,
    "scores": {
      "markov": {
        "logloss": 0.539630024708304,
        "brier": 0.17716078958578418
      },
      "duration": {
        "logloss": 0.5243312137111026,
        "brier": 0.17138603009195402
      },
      "context": {
        "logloss": 0.490060070308235,
        "brier": 0.15855648795385935
      },
      "joint": {
        "logloss": 0.4930210817753627,
        "brier": 0.15956379569541157
      }
    }
  },
  "relative_logloss_gain": -0.006042139824338849,
  "block_sensitivity": [
    {
      "size": 30,
      "nonempty": 13,
      "blocks": [
        {
          "n": 1,
          "gain": -0.017777735025744368
        },
        {
          "n": 13,
          "gain": -0.09742218034754482
        },
        {
          "n": 14,
          "gain": 0.053685872558550535
        },
        {
          "n": 17,
          "gain": 0.04819937684658479
        },
        {
          "n": 26,
          "gain": -0.08065396482168492
        },
        {
          "n": 26,
          "gain": -0.4321627825475186
        },
        {
          "n": 28,
          "gain": -0.0033149745439993022
        },
        {
          "n": 26,
          "gain": -0.04203334241294396
        },
        {
          "n": 19,
          "gain": -0.03654500424895245
        },
        {
          "n": 20,
          "gain": 0.08691251692580364
        },
        {
          "n": 7,
          "gain": 0.0372912090069723
        },
        {
          "n": 6,
          "gain": -0.1405447398612099
        },
        {
          "n": 2,
          "gain": 0.017358397710521084
        }
      ],
      "interval": [
        -0.007639186250930941,
        0.0008679864681707578
      ],
      "draws": 2000
    },
    {
      "size": 60,
      "nonempty": 7,
      "blocks": [
        {
          "n": 14,
          "gain": -0.11519991537328919
        },
        {
          "n": 31,
          "gain": 0.10188524940513533
        },
        {
          "n": 52,
          "gain": -0.5128167473692034
        },
        {
          "n": 54,
          "gain": -0.04534831695694326
        },
        {
          "n": 39,
          "gain": 0.05036751267685119
        },
        {
          "n": 13,
          "gain": -0.10325353085423761
        },
        {
          "n": 2,
          "gain": 0.017358397710521084
        }
      ],
      "interval": [
        -0.007521217010891089,
        0.0011183075163761064
      ],
      "draws": 2000
    }
  ],
  "source_git_blob": "0f38b53bdc1c42c5e5d484f33b9d4d7b229e0e59",
  "source_metadata_url": "https://github.com/vega/vega-datasets/blob/main/datapackage.json",
  "source_transform_blob": "6faeafbb68664d89cbb75c42cbb516739f438a83",
  "parent": "7a4e6d5c8d67c1f4f4390754675790883b9dbd91"
}

Reproduce using decoded exact CSV Git blob from https://api.github.com/repos/vega/vega-datasets/git/blobs/0f38b53bdc1c42c5e5d484f33b9d4d7b229e0e59 and `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-011/precipitation_observer.js seattle-weather.csv`. No original raw data published in this PR. No CI from fresh checkout yet.
