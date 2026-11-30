# Observer home-spin escape 002 — measurement demand

Additive, exploratory model replay extending PR #18 (faf4de04cf46e329a5c2442e36e08a67cafe5f85). No runtime or ontology changes. Source: immutable Phase 02 archive Git blob 950d997fdb98c3fc461599f54b2f8081d05ddf38 and its original generator `../phase-02/analyze_nonlinear_dynamics.py`. The replay uses the archived theta checked against log(p) and the original scalar recurrence, zero initial state/phase, one reset per time step. Checks every archived first-event time, total event count, terminal psi and maximum pre-reset psi (absolute tolerance 1e-10). The simulated state is NOT an independent measurement and does not demonstrate a new physical channel.

## Observation demand

Home for this experiment is the stronger observer: dt and the entire chronological prefix of k events. The held-out target is the next interval. Every unordered pair with equal home and unequal target is a concrete insufficiency witness for that observer; counts across horizons are not independent samples. Candidate channels available at the kth event: normalized pre-reset state, post-reset state, current increment (each divided by the model threshold p), and separate known model configuration p, amplitude, reset multiplier. Do not use any later state, total event count or tail summaries as features. They are used only for source replay verification or target eligibility.

For bounded additive measurement error e, two exact scalar readings can guarantee distinction iff their difference exceeds 2e (strict interval separation). This is pairwise, not an equivalence partition. Error values 0, 0.0001, 0.001, 0.01 are illustrative, not empirical sensor specifications. Configuration comparisons use the same numerical thresholds only for sensitivity; configuration fields and normalized states have different meanings. The configuration pair amp+r is a privileged model-aware baseline, not a sensor. The algorithm selects one state channel per ambiguous group by maximizing separated ALL pairs, including same-target pairs, at specified error; tie order pre/post/delta fixed. Selection never reads next gaps, but is retrospective and uses the entire model catalogue, including evaluation rows. It is not out-of-sample prediction or operational active sensing. If none separates, abstain. A selected channel may still leave conflicting targets. A known simulator configuration and deterministic replay is not discovery of hidden physics.

## Result

[
  {
    "error": 0,
    "pairs": 528,
    "conflicts": 46,
    "channels": {
      "p": {
        "exact": 0,
        "robust": 0,
        "all_robust": 0
      },
      "amp": {
        "exact": 38,
        "robust": 38,
        "all_robust": 457
      },
      "r": {
        "exact": 30,
        "robust": 30,
        "all_robust": 156
      },
      "pre": {
        "exact": 46,
        "robust": 46,
        "all_robust": 528
      },
      "post": {
        "exact": 45,
        "robust": 45,
        "all_robust": 518
      },
      "delta": {
        "exact": 38,
        "robust": 38,
        "all_robust": 457
      }
    },
    "config_amp_r": {
      "exact": 46,
      "robust": 46
    },
    "target_blind_selected": {
      "all_robust": 528,
      "conflicts_robust": 46
    }
  },
  {
    "error": 0.0001,
    "pairs": 528,
    "conflicts": 46,
    "channels": {
      "p": {
        "exact": 0,
        "robust": 0,
        "all_robust": 0
      },
      "amp": {
        "exact": 38,
        "robust": 38,
        "all_robust": 457
      },
      "r": {
        "exact": 30,
        "robust": 30,
        "all_robust": 156
      },
      "pre": {
        "exact": 46,
        "robust": 46,
        "all_robust": 448
      },
      "post": {
        "exact": 45,
        "robust": 45,
        "all_robust": 438
      },
      "delta": {
        "exact": 38,
        "robust": 38,
        "all_robust": 404
      }
    },
    "config_amp_r": {
      "exact": 46,
      "robust": 46
    },
    "target_blind_selected": {
      "all_robust": 482,
      "conflicts_robust": 41
    }
  },
  {
    "error": 0.001,
    "pairs": 528,
    "conflicts": 46,
    "channels": {
      "p": {
        "exact": 0,
        "robust": 0,
        "all_robust": 0
      },
      "amp": {
        "exact": 38,
        "robust": 38,
        "all_robust": 457
      },
      "r": {
        "exact": 30,
        "robust": 30,
        "all_robust": 156
      },
      "pre": {
        "exact": 46,
        "robust": 43,
        "all_robust": 340
      },
      "post": {
        "exact": 45,
        "robust": 42,
        "all_robust": 330
      },
      "delta": {
        "exact": 38,
        "robust": 6,
        "all_robust": 130
      }
    },
    "config_amp_r": {
      "exact": 46,
      "robust": 46
    },
    "target_blind_selected": {
      "all_robust": 341,
      "conflicts_robust": 44
    }
  },
  {
    "error": 0.01,
    "pairs": 528,
    "conflicts": 46,
    "channels": {
      "p": {
        "exact": 0,
        "robust": 0,
        "all_robust": 0
      },
      "amp": {
        "exact": 38,
        "robust": 38,
        "all_robust": 457
      },
      "r": {
        "exact": 30,
        "robust": 0,
        "all_robust": 0
      },
      "pre": {
        "exact": 46,
        "robust": 14,
        "all_robust": 139
      },
      "post": {
        "exact": 45,
        "robust": 25,
        "all_robust": 154
      },
      "delta": {
        "exact": 38,
        "robust": 0,
        "all_robust": 0
      }
    },
    "config_amp_r": {
      "exact": 46,
      "robust": 38
    },
    "target_blind_selected": {
      "all_robust": 156,
      "conflicts_robust": 27
    }
  }
]

## Reproduction

Run `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-002/measurement_demand.js > replay.json` in checkout. `archive_replay.json` is the output of the same functions on GitHub-returned text in a JS isolate. Full checkout and independent CI remain separate gates. JSON floating serialization may differ across JS engines; compare discrete counts and event times exactly and measurement values with explicit numeric tolerance. All target-conflict witnesses at error 0.001 are retained. The archive is a grid of model parameters and was inspected before this experiment; no prospective claim.

## Next gate

Freeze candidate channels, error model, time horizon and acquisition budget; test independently sampled configurations, including unknown phase and perturbed forcing, against ordered history and full known configuration baselines. Select using training catalogue only, then acquire at most one pre-target channel on held-out traces. Compare matched coverage and errors, report out-of-catalogue states and uncertainty. For real systems require independent primary traces, calibrated sensor/measurement process, costs and potential intervention effects. No promotion of physical claims or ontology classes until independent evidence and review. PR-02/03/05/07/13/15 observed as methodological constraints, not evidence of physical success.
