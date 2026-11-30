# Observer escape 013 — state versus mechanism, restricted identifiability

Stacked on PR #29 (fcb10aa4c64294824e10889778b6a2219df0e8f4), additive only. Source [IANA tzdb 2025b northamerica](https://github.com/eggert/tz/blob/2025b/northamerica), public-domain source, pinned git blob 20b47b481dddaf46c7d29bdb0b6fd3e2db143b78. The US DST schedule changed from April first Sunday / October last Sunday (1987–2006) to March second Sunday / November first Sunday (2007 onward). New York standard UTC-5, daylight UTC-4. Cross-check at 12 UTC daily against the host Intl.DateTimeFormat IANA zone implementation; related tzdb-derived software representations, not primary historical clock measurements or independent replication. Historical rule dates are known before this retrospective evaluation. Do not equate legislative/software rules with laws of nature.

## Formal limit

For x(t+1)=F_m(t)(x(t)), define z(t)=(x(t),m(t)). A time-invariant enlarged transition G can carry regime as state (and include time if needed). Without restrictions on admissible hidden-state dynamics, a mechanism change can be observationally equivalent to a state change. Finite passive data cannot establish an ontological distinction. We therefore require an explicit candidate family, observation contract, independent mechanism evidence or intervention when possible, and abstention when the family is insufficient.

## Protocol

Verify archived US rule rows and New York zone rule; compute historical/counterfactual schedules. Compare software outputs for every UTC-noon day 1987–2006 against old schedule. Monitor 2007–2024 without giving the sequential filter the transition date or mechanism label. Frozen finite catalogue: unchanged old schedule; constant +60/-60 minute offset (hidden state or readout bias); persistent adoption of new schedule beginning January 1 of any monitoring year; one-year adoption in any monitoring year. These are intentionally limited hypotheses. Every observed offset excludes incompatible candidates; missing observations exclude none. Report first elimination and survivors, never restore eliminated models. A separate unrestricted per-calendar-year binary hidden state chooses either schedule; record allowed annual states and report its continued compatibility. It is not a new independent measurement and cannot be ruled out if a persistent schedule fits. Persistent adoption here denotes a parameterized schedule family, not a causal conclusion about a mechanism or legislation.

Counterfactual controls: unchanged old schedule, one-year 2007 exception, mask every day where the schedules disagree, and an incompatible +30-minute first reading. Controls generated from declared schedules, not historical measurements. Contradiction means model set inadequate or readout bad, not proof of new law. Distinguishing days refer to model outputs at noon; no claim about continuous time or other regions. No statistics on independent samples, no prospective forecast claim. Candidate families, dates, range, sample cadence and controls chosen by author; no preregistration. The Intl host's underlying tzdata version may differ; mismatches are reported, not silently corrected. No ASTRAEA runtime, production or ontology changes.

## Results

{
  "status": "RESTRICTED_MECHANISM_IDENTIFICATION_ONLY",
  "tests": 19,
  "observation_provenance": "Intl.DateTimeFormat host timezone implementation; related to tzdb, not independently measured clocks",
  "calibration": {
    "days": 7305,
    "old_mismatch_dates": []
  },
  "monitoring": {
    "days": 6575,
    "old_mismatch_days": 560,
    "new_mismatch_dates": [],
    "differentiating_days": 560
  },
  "catalogue_size": 39,
  "observed": {
    "status": "UNIQUE_WITHIN_DECLARED_FINITE_CATALOGUE",
    "unknown": 0,
    "remaining": [
      "persistent_2007"
    ],
    "history": [
      {
        "date": "2007-01-01",
        "remaining": 37,
        "families": {
          "unchanged": 1,
          "fixed_state_or_bias": 0,
          "persistent_schedule": 18,
          "single_year_exception": 18
        }
      },
      {
        "date": "2007-03-11",
        "remaining": 2,
        "families": {
          "unchanged": 0,
          "fixed_state_or_bias": 0,
          "persistent_schedule": 1,
          "single_year_exception": 1
        }
      },
      {
        "date": "2008-03-09",
        "remaining": 1,
        "families": {
          "unchanged": 0,
          "fixed_state_or_bias": 0,
          "persistent_schedule": 1,
          "single_year_exception": 0
        }
      }
    ],
    "first_empty": null,
    "annual_latent_state_candidates": {
      "2007": [
        "next"
      ],
      "2008": [
        "next"
      ],
      "2009": [
        "next"
      ],
      "2010": [
        "next"
      ],
      "2011": [
        "next"
      ],
      "2012": [
        "next"
      ],
      "2013": [
        "next"
      ],
      "2014": [
        "next"
      ],
      "2015": [
        "next"
      ],
      "2016": [
        "next"
      ],
      "2017": [
        "next"
      ],
      "2018": [
        "next"
      ],
      "2019": [
        "next"
      ],
      "2020": [
        "next"
      ],
      "2021": [
        "next"
      ],
      "2022": [
        "next"
      ],
      "2023": [
        "next"
      ],
      "2024": [
        "next"
      ]
    },
    "annual_latent_model_compatible": true
  },
  "masked": {
    "status": "UNRESOLVED_WITHIN_CATALOGUE",
    "unknown": 560,
    "remaining": [
      "old",
      "persistent_2007",
      "one_year_2007",
      "persistent_2008",
      "one_year_2008",
      "persistent_2009",
      "one_year_2009",
      "persistent_2010",
      "one_year_2010",
      "persistent_2011",
      "one_year_2011",
      "persistent_2012",
      "one_year_2012",
      "persistent_2013",
      "one_year_2013",
      "persistent_2014",
      "one_year_2014",
      "persistent_2015",
      "one_year_2015",
      "persistent_2016",
      "one_year_2016",
      "persistent_2017",
      "one_year_2017",
      "persistent_2018",
      "one_year_2018",
      "persistent_2019",
      "one_year_2019",
      "persistent_2020",
      "one_year_2020",
      "persistent_2021",
      "one_year_2021",
      "persistent_2022",
      "one_year_2022",
      "persistent_2023",
      "one_year_2023",
      "persistent_2024",
      "one_year_2024"
    ]
  },
  "contradiction": {
    "status": "MODEL_SET_CONTRADICTED",
    "first_empty": "2007-01-01"
  },
  "stationary": {
    "status": "UNIQUE_WITHIN_DECLARED_FINITE_CATALOGUE",
    "remaining": [
      "old"
    ]
  },
  "single_year": {
    "status": "UNIQUE_WITHIN_DECLARED_FINITE_CATALOGUE",
    "remaining": [
      "one_year_2007"
    ]
  },
  "source_rules": {
    "old": {
      "start": {
        "month": 3,
        "day": "Sun>=1"
      },
      "end": {
        "month": 9,
        "day": "lastSun"
      }
    },
    "next": {
      "start": {
        "month": 2,
        "day": "Sun>=8"
      },
      "end": {
        "month": 10,
        "day": "Sun>=1"
      }
    },
    "standard": -300,
    "saving": 60
  },
  "source_git_blob": "20b47b481dddaf46c7d29bdb0b6fd3e2db143b78",
  "parent": "fcb10aa4c64294824e10889778b6a2219df0e8f4"
}

Reproduce: retrieve exact Git blob https://api.github.com/repos/eggert/tz/git/blobs/20b47b481dddaf46c7d29bdb0b6fd3e2db143b78, decode base64 to northamerica, run `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-013/mechanism_observer.js northamerica`. Executed in JS isolate on connector-returned text; report retains daily records; independent fresh-checkout CI pending. A reproduction on a different tzdata implementation can legitimately disagree; compare against source and investigate. No claim of novel physics. Next: test independently observed physical systems with calibrated controls and independently constrained competing mechanisms.
