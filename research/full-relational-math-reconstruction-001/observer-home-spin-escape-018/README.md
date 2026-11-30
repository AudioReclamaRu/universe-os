# Observer escape 018 — predictive content rather than mere survival

Stacked on PR #34 (a035cf51e4035a948cd23add4d95c799ef749910); additive only. The 017 closed-interval elimination remains a separate set-membership test. Wide admissibility sets, tiny assigned probabilities and genuine impossibility are not interchangeable. This extension adds finite categorical predictive distributions, strictly proper log and Brier scores, and a cost-aware one-step mutual-information planner. None is a novel physical law. A score is relative to the outcome alphabet, units/bin definition, reference and sample. Do not compare scores across different alphabets. Information content (entropy), calibration and empirical accuracy are distinct. Log score is strictly proper in expectation under the true outcome distribution; expected excess log loss is KL divergence. Uniform-reference gain is log2(K) minus observed log loss, not an ontological measure of a theory. Null log loss means infinite mathematical loss from zero assigned likelihood; it is not zero loss and never silently clipped.

## Experiment contract and acquisition

Finite outcomes, model prior, cost and action-conditional probability vectors declared before requesting observations; explicit conditional-independence assumption given hypothesis for this simple sequential ledger. Each action can be requested once, no actuators or network. Rank by I(M;Y|a) / cost, computed as entropy of the mixture minus prior-weighted component entropy. Greedy one-step only, no global optimality, correct likelihoods or causal identification guaranteed. Ledger replay enforces requested action, total budget, recorded versus unknown, finite categorical outcomes, and canonical SHA256 contract identity via stage 016. Hash is not external timestamp or authorization. Unknown consumes cost without updating weights. Recorded events receive log scores, and posterior weights update by Bayes' rule. Zero mixture likelihood stops with contradiction of all positive-weight declared models; no model is promoted to physical truth. A single observed low-probability event is not automatic refutation. Identical predictions yield zero one-step information gain. Numerical implementation uses ordinary floating point; extreme sequences may underflow; no claim of high-precision posterior for arbitrarily small probabilities. Synthetic controls give full-support distributions with different accuracy and compare weak/strong queries despite identical support. Independent-probability assumption for the constructed query contract is not asserted for the real archive.

## Historical benchmark (new domain)

[R datasets::co2 documentation](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/CO2.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/datasets/CO2.csv), Git blob f9a511c163754fa70e18d10522f85aaa20ea2701. 468 monthly Mauna Loa atmospheric CO2 concentration observations 1959–1997, Scripps Institution of Oceanography preliminary 1997 scale. Values of February–April 1964 were interpolated; exclude every forecast row with any of those months in its predictors or target differences. This is a revised historical series, not real-time forecast vintage or primary raw instrument logs. Chronological disjoint raw partitions 1959–1977 train, 1978–1987 validation, 1988–1997 test; no cross-partition inputs or outcomes. Target is next month's year-over-year concentration difference categorized <=1 ppm, >1 to <=2, >2. This is a deliberately bounded engineering classification, not a physical threshold or new climate model. Predictor uses past two year-over-year categories only; no future target. Fit Laplace-smoothed unconditional climatology, current-category transition and two-category transition with hierarchical shrinkage of six pseudo-observations. Uniform reference. Choose one of three models by validation log loss, frozen before test. Evaluate all, plus selected distribution broadened by 75% uniform mixture and sharpened by fourth power normalization. These variants retain full support, hence all survive a support-only test. Report log loss bits, multiclass Brier, forecast entropy, and gain over uniform; no thresholds tuned on test. Year-block paired bootstrap descriptive only (overlapping 12-month differences, few calendar blocks, serial dependence). No independent confirmation, no proof of calibration, no mechanism/causal/climate attribution claim. Source, split, bins, smoothing, controls and probabilities selected by author, not independently preregistered. The archive test scores forecasts; it is not a physical acquisition experiment or evidence of optimal action choice.

## Usage

```sh
node probabilistic_observer.js selftest
node probabilistic_observer.js plan experiment_example.json
node probabilistic_observer.js plan experiment_example.json ledger.json
node probabilistic_observer.js benchmark CO2.csv
```

Ledger: {"contract_sha256":"<digest>","observations":[{"action":"strong","state":"recorded","outcome":0}]}. For unknown omit outcome. Retrieve decoded source from https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/f9a511c163754fa70e18d10522f85aaa20ea2701. 33 new checks and 59 previous checks actually executed in JS isolate on fetched source. CLI wrappers, real instrument acquisition and independent CI not exercised here. Preserve all prior reports and scientific limitations; no ASTRAEA qualification, live trading, runtime change or new ontology.

## Results

{
  "tests": 33,
  "previous_checks": {
    "stage016": 29,
    "stage017": 30
  },
  "splits": [
    {
      "start": 1959,
      "end": 1977,
      "n": 204,
      "excluded_interpolated_dependencies": 10,
      "outcome_counts": [
        110,
        83,
        11
      ]
    },
    {
      "start": 1978,
      "end": 1987,
      "n": 106,
      "excluded_interpolated_dependencies": 0,
      "outcome_counts": [
        12,
        79,
        15
      ]
    },
    {
      "start": 1988,
      "end": 1997,
      "n": 106,
      "excluded_interpolated_dependencies": 0,
      "outcome_counts": [
        29,
        56,
        21
      ]
    }
  ],
  "selection": "second",
  "validation": {
    "uniform": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 1.5849625007211592,
      "brier": 0.6666666666666662,
      "mean_entropy_bits": 1.5849625007211587,
      "all_outcomes_positive": true
    },
    "climatology": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 1.652916162154604,
      "brier": 0.7128912984032999,
      "mean_entropy_bits": 1.2482967416204325,
      "all_outcomes_positive": true
    },
    "markov": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 1.2278903330308282,
      "brier": 0.46538506462445034,
      "mean_entropy_bits": 1.1745409401666815,
      "all_outcomes_positive": true
    },
    "second": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 1.0750057665351744,
      "brier": 0.41803075804188705,
      "mean_entropy_bits": 1.1060558975680406,
      "all_outcomes_positive": true
    }
  },
  "test": {
    "uniform": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 1.5849625007211592,
      "brier": 0.6666666666666662,
      "mean_entropy_bits": 1.5849625007211587,
      "all_outcomes_positive": true
    },
    "climatology": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 1.747335558302081,
      "brier": 0.7104302647691746,
      "mean_entropy_bits": 1.2482967416204325,
      "all_outcomes_positive": true
    },
    "markov": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 1.205463535771703,
      "brier": 0.4975532377033584,
      "mean_entropy_bits": 1.1453194211334503,
      "all_outcomes_positive": true
    },
    "second": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 1.0705665103259245,
      "brier": 0.45852064346234966,
      "mean_entropy_bits": 1.063098931762311,
      "all_outcomes_positive": true
    },
    "selected": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 1.0705665103259245,
      "brier": 0.45852064346234966,
      "mean_entropy_bits": 1.063098931762311,
      "all_outcomes_positive": true
    },
    "broad": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 1.389151436956169,
      "brier": 0.5747705246311062,
      "mean_entropy_bits": 1.5566396062740884,
      "all_outcomes_positive": true
    },
    "overconfident": {
      "n": 106,
      "zero_likelihood": 0,
      "log_loss_bits": 2.061598514046082,
      "brier": 0.5715434124107382,
      "mean_entropy_bits": 0.260423490953311,
      "all_outcomes_positive": true
    }
  },
  "information_gain_over_uniform_bits": {
    "uniform": 0,
    "climatology": -0.1623730575809219,
    "markov": 0.37949896494945623,
    "second": 0.5143959903952346,
    "selected": 0.5143959903952346,
    "broad": 0.19581106376499013,
    "overconfident": -0.476636013324923
  },
  "paired_blocks": {
    "climatology_minus_selected": {
      "nblocks": 9,
      "mean": 0.6767690479761562,
      "interval": [
        0.25307501755202494,
        1.1593158112135495
      ]
    },
    "broad_minus_selected": {
      "nblocks": 9,
      "mean": 0.3185849266302453,
      "interval": [
        0.15988975730624125,
        0.45388288399148397
      ]
    },
    "overconfident_minus_selected": {
      "nblocks": 9,
      "mean": 0.9910320037201573,
      "interval": [
        0.5770253444355614,
        1.4662983371628198
      ]
    }
  },
  "control_scores": {
    "calibrated": {
      "support": 3,
      "entropy_bits": 1.1567796494470395,
      "expected_loss_bits": 1.1567796494470395,
      "gain_over_uniform_bits": 0.4281828512741168
    },
    "broad": {
      "support": 3,
      "entropy_bits": 1.584962500721156,
      "expected_loss_bits": 1.5849625007211563,
      "gain_over_uniform_bits": 0
    },
    "overconfident": {
      "support": 3,
      "entropy_bits": 0.16144054254182066,
      "expected_loss_bits": 2.013559298894079,
      "gain_over_uniform_bits": -0.42859679817292284
    }
  },
  "control_query": [
    {
      "action": "strong",
      "cost": 1,
      "mixture": [
        0.495,
        0.495,
        0.01
      ],
      "expected_information_bits": 0.5225325091700166,
      "score": 0.5225325091700166
    },
    {
      "action": "weak",
      "cost": 1,
      "mixture": [
        0.49,
        0.5,
        0.01
      ],
      "expected_information_bits": 0.00007287206079897857,
      "score": 0.00007287206079897857
    },
    {
      "action": "same",
      "cost": 1,
      "mixture": [
        0.5,
        0.49,
        0.01
      ],
      "expected_information_bits": 0,
      "score": 0
    }
  ],
  "control_posterior": [
    0.898989898989899,
    0.10101010101010102
  ]
}
