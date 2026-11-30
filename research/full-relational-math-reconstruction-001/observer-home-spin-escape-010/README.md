# Observer 010: relation change in UK road casualty records

Public R Seatbelts data, 1969–1984 monthly observations, source [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/datasets/Seatbelts.csv), pinned Git blob 2913ff3f0e50ce94eccc9103379104020957ca96. Known seatbelt-law indicator used only to compare dates, not detector input. Front/rear casualty counts normalized by total distance (not seat-specific exposure). Log ratio cancels distance. Seasonal differences at lag 12; first 96 months calibration, later 96 sequential monitoring. Negative-direction CUSUM on standardized seasonal differences, drift 0.5, threshold 5, reset after alarm. Compare relative channel to both individual channels; no parameter tuning. These are exploratory author-selected settings, not preregistered. No false-alarm calibration; earliest alarms may precede law for unrelated reasons. 12/24-month before/after descriptive contrasts and overlapping pre-law placebo windows are not causal estimates or independent significance tests. Law is not randomized; rear passengers are not a validated control. No causal connection, advance prediction or physical novelty established. ASTRAEA remains blocked, no dispatch or runtime changes.

Results:
```json
{
  "status": "EXPLORATORY_RELATION_CHANGE_NOT_CAUSAL",
  "tests": 9,
  "calibration_months": 96,
  "monitoring_months": 96,
  "law_first_row": 170,
  "first_alarm_rows": [
    171,
    171,
    null
  ],
  "alarm_order": [
    "relative_front_rear",
    "front",
    "rear"
  ],
  "windows": [
    {
      "months": 12,
      "before": 0.7003665570062335,
      "after": 0.3593017693624619,
      "change": -0.3410647876437716
    },
    {
      "months": 24,
      "before": 0.7128021699052914,
      "after": 0.3413221614500977,
      "change": -0.37148000845519374
    }
  ],
  "placebo": {
    "n": 122,
    "at_least_observed": 0,
    "observed_abs_change": 0.37148000845519374
  }
}
```
Run node relation_change.js Seatbelts.csv. Nine checks executed in JS isolate; independent CI pending. Full monitoring trace retained.
