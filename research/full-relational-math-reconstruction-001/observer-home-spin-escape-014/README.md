# Observer escape 014 — bounded recursive expansion and prospective-style tests

Stacked on PR #30 (d5ad225e46a850895f68d03929e5c17793d281dc), additive only. The state augmentation is ordinary finite differencing / integrated autoregression, not a new physical theory. Higher coordinates are deterministic functions of the observed history, not new independent information. This experiment asks whether a recursively expanded state offers out-of-sample predictive benefit relative to the simpler state AND strong finite-history alternatives. A successful synthetic case is a positive control, not a discovery of an unknown physical dimension.

## Frozen protocol

At level 0 fit AR(1) on x; level 1 AR(1) on first differences, integrating predictions to x; level 2 AR(1) on second differences, integrating through both lower layers. Fit all using pooled training-only pairs, standardized ridge with intercept, penalty .001. Reconstruct recursively, without new measurements inside the 12-step forecast. Baselines: AR(12) on original representation (penalty .01), train mean, last value, six-step local linear trend. Baseline choice by validation MAE at h=12. Start at level 0; admit level 1 if validation MAE decreases at least 2%; only then consider level 2 with same threshold. Proposed level must beat the best validation baseline by >=2%. On disjoint test, require >=2% gain and positive paired percentile bootstrap lower endpoint with >=20 groups. All candidate scores retained including unselected higher levels. All models see same observed prefix; no privileged simulated derivative, regime label or future outcome. Bootstrap 2000 draws over independent synthetic trajectories; inference approximate, no multiplicity correction; not a universal proof. Diagnostic h=1,3,12.

Synthetic controls: 24 training, 24 validation, 40 test trajectories each of length 180 for each of four fixed generators; distinct seeds. AR(1) .8 at level 0, integrated AR(1) .8 at level 1, doubly integrated AR(1) .8 at level 2, abrupt level jump 0->8 at step 90 with AR residual. Uniform-sum innovations, initial zero states, no claim of physical realism. Each scenario fitted separately (regime families known to experimenter); controls deliberately favor different model orders. Forecast origins every 12 steps after 14-step warmup, grouping by trajectory. No continuous online alarm or actual mechanism discovery demonstrated.

External archive: R datasets::nottem, monthly average air temperatures Nottingham Castle 1920–1939 (degrees Fahrenheit), source Anderson (1976), [documentation](https://vincentarelbundock.github.io/Rdatasets/doc/datasets/nottem.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/datasets/nottem.csv), git blob 3b1ee77d5cd23826bceae0bfa7ec5a5886266ba4. Chronological disjoint partitions 120/60/60 months. Apply lag-12 seasonal difference in each partition; reconstruct future absolute temperatures using the past corresponding month. All baselines receive same seasonal representation and reconstruct identically. Warmup 26 months and horizon 12; monthly overlapping origins; 12-month anchor block resampling diagnostic only, inadequate independent support. No cross-partition inputs or targets. No retuning from test. Real archive sparse by design; explicitly refuse confirmation when support is insufficient. No claim of temperature mechanism, climate attribution or general predictive superiority. Source search rejected a CO2 mirror with mismatching header/row field count; not used or silently repaired. Choices of dataset, models, seeds, thresholds, horizons, grouping and splits are author-selected, not independently preregistered. No trading actions or runtime/ontology changes.

## Results

{
  "status": "BOUNDED_STATE_AUGMENTATION_NOT_ONTOLOGY",
  "tests": 15,
  "training_synthetic_per_kind": 24,
  "validation_synthetic_per_kind": 24,
  "test_synthetic_per_kind": 40,
  "series_length": 180,
  "archive_rows": 240,
  "archive_split": [
    120,
    60,
    60
  ],
  "synthetic": {
    "stationary": {
      "choice": {
        "level": "d0",
        "baseline": "ar12",
        "steps": [
          {
            "from": "d0",
            "to": "d1",
            "gain": -0.33829381730113894,
            "accepted": false
          }
        ],
        "proposed": false
      },
      "validation": {
        "n": 312,
        "scores": {
          "d0": {
            "1": 0.7959120680169222,
            "3": 1.1014645896299393,
            "12": 1.3556647056667175
          },
          "d1": {
            "1": 0.8318661920597114,
            "3": 1.2519284084911375,
            "12": 1.8142776939271363
          },
          "d2": {
            "1": 1.0457135440165461,
            "3": 2.3411812950205895,
            "12": 8.035517253482155
          },
          "ar12": {
            "1": 0.8007652813699387,
            "3": 1.1041634712511228,
            "12": 1.3539918596402645
          },
          "mean": {
            "1": 1.3711650650872063,
            "3": 1.3249492541002386,
            "12": 1.3675439093537607
          },
          "last": {
            "1": 0.8301083056569848,
            "3": 1.25822624601635,
            "12": 1.8311291015598266
          },
          "local_trend": {
            "1": 0.9250318662971688,
            "3": 1.6933010546946343,
            "12": 4.390125282071557
          }
        }
      },
      "test": {
        "n": 520,
        "scores": {
          "d0": {
            "1": 0.8340087993790071,
            "3": 1.1295394901972575,
            "12": 1.390961950797404
          },
          "d1": {
            "1": 0.8689239460408859,
            "3": 1.2956357614011595,
            "12": 1.8780514809953557
          },
          "d2": {
            "1": 1.1021796428882649,
            "3": 2.4990999756067533,
            "12": 8.36044633369544
          },
          "ar12": {
            "1": 0.837330093747024,
            "3": 1.1300635689243523,
            "12": 1.3911361240747502
          },
          "mean": {
            "1": 1.3374794655193305,
            "3": 1.3307415306008046,
            "12": 1.3942449970612902
          },
          "last": {
            "1": 0.8743951417728751,
            "3": 1.3068638119235156,
            "12": 1.90757835670363
          },
          "local_trend": {
            "1": 0.9545522083676667,
            "3": 1.7405230202034865,
            "12": 4.514791182403394
          }
        },
        "trajectories": 40
      },
      "confirmation": {
        "relative_gain": 0.00012520218139111527,
        "groups": 40,
        "grouping": "INDEPENDENT_SIMULATED_TRAJECTORIES",
        "interval": [
          -0.001916800798800132,
          0.0023590492805804623
        ],
        "qualified": true,
        "status": "RETAIN_SIMPLER_OR_STRONGER_BASELINE"
      }
    },
    "velocity": {
      "choice": {
        "level": "d1",
        "baseline": "ar12",
        "steps": [
          {
            "from": "d0",
            "to": "d1",
            "gain": 0.07440896899143412,
            "accepted": true
          },
          {
            "from": "d1",
            "to": "d2",
            "gain": -0.4677337731433111,
            "accepted": false
          }
        ],
        "proposed": true
      },
      "validation": {
        "n": 312,
        "scores": {
          "d0": {
            "1": 1.2248818340780598,
            "3": 3.419625030973192,
            "12": 10.641662811110857
          },
          "d1": {
            "1": 0.7751389858875414,
            "3": 2.482726960978355,
            "12": 9.849827652981611
          },
          "d2": {
            "1": 0.8036281070918313,
            "3": 2.767404808623625,
            "12": 14.456924705922026
          },
          "ar12": {
            "1": 1.7639061450697169,
            "3": 3.6281938298323677,
            "12": 10.519176493332562
          },
          "mean": {
            "1": 28.302506964000916,
            "3": 28.60555245103331,
            "12": 30.757988210079905
          },
          "last": {
            "1": 1.2327575567993245,
            "3": 3.427289049672505,
            "12": 10.524226556169559
          },
          "local_trend": {
            "1": 1.0758436398138824,
            "3": 3.395320456919502,
            "12": 14.536624611606534
          }
        }
      },
      "test": {
        "n": 520,
        "scores": {
          "d0": {
            "1": 1.2704847633571799,
            "3": 3.468001758984761,
            "12": 10.801730969065956
          },
          "d1": {
            "1": 0.8535028039075128,
            "3": 2.6074048396485123,
            "12": 9.966583400840767
          },
          "d2": {
            "1": 0.9158747025711943,
            "3": 3.010277568654349,
            "12": 15.336731717181555
          },
          "ar12": {
            "1": 1.863283613257802,
            "3": 3.6840570325905224,
            "12": 10.560197379474534
          },
          "mean": {
            "1": 30.34299781810119,
            "3": 30.60751050609622,
            "12": 32.32942671259455
          },
          "last": {
            "1": 1.2718462474369314,
            "3": 3.466413882916334,
            "12": 10.730399071666417
          },
          "local_trend": {
            "1": 1.1370647049982114,
            "3": 3.5046040212395866,
            "12": 14.26945337031019
          }
        },
        "trajectories": 40
      },
      "confirmation": {
        "relative_gain": 0.05621239426713298,
        "groups": 40,
        "grouping": "INDEPENDENT_SIMULATED_TRAJECTORIES",
        "interval": [
          0.18940013920281415,
          0.9933420933079187
        ],
        "qualified": true,
        "status": "SYNTHETIC_HOLDOUT_CONFIRMED"
      }
    },
    "acceleration": {
      "choice": {
        "level": "d2",
        "baseline": "local_trend",
        "steps": [
          {
            "from": "d0",
            "to": "d1",
            "gain": 0.7158749873977452,
            "accepted": true
          },
          {
            "from": "d1",
            "to": "d2",
            "gain": 0.191677104550662,
            "accepted": true
          }
        ],
        "proposed": true
      },
      "validation": {
        "n": 312,
        "scores": {
          "d0": {
            "1": 20.369130468263883,
            "3": 62.0008545948907,
            "12": 262.3069639758074
          },
          "d1": {
            "1": 1.2691044198633439,
            "3": 7.007137121018139,
            "12": 74.52796944528544
          },
          "d2": {
            "1": 0.7672426915185753,
            "3": 4.527172900806013,
            "12": 60.242664053972916
          },
          "ar12": {
            "1": 76.9067877594057,
            "3": 108.20886811067446,
            "12": 305.24612656909994
          },
          "mean": {
            "1": 2072.822454560727,
            "3": 2132.684306375895,
            "12": 2425.0976578744735
          },
          "last": {
            "1": 36.20615688024847,
            "3": 109.44311675049528,
            "12": 453.4860602738883
          },
          "local_trend": {
            "1": 3.710939953347756,
            "3": 13.96946547030986,
            "12": 99.08768283922555
          }
        }
      },
      "test": {
        "n": 520,
        "scores": {
          "d0": {
            "1": 20.201164365364697,
            "3": 61.27070648254796,
            "12": 259.38041139960455
          },
          "d1": {
            "1": 1.301063811701121,
            "3": 7.189440464255822,
            "12": 77.15599418888395
          },
          "d2": {
            "1": 0.7957565407637092,
            "3": 4.889531346766993,
            "12": 66.39754787112598
          },
          "ar12": {
            "1": 75.83081953786224,
            "3": 106.87071241923154,
            "12": 300.9134965785024
          },
          "mean": {
            "1": 1919.0046999942313,
            "3": 1972.632662738155,
            "12": 2226.9726807345282
          },
          "last": {
            "1": 33.889632883981186,
            "3": 102.2143882579147,
            "12": 420.63011244855056
          },
          "local_trend": {
            "1": 3.9235787677298064,
            "3": 14.567854117922225,
            "12": 98.06875736879685
          }
        },
        "trajectories": 40
      },
      "confirmation": {
        "relative_gain": 0.32294902420929317,
        "groups": 40,
        "grouping": "INDEPENDENT_SIMULATED_TRAJECTORIES",
        "interval": [
          25.896143647968536,
          37.429659280531546
        ],
        "qualified": true,
        "status": "SYNTHETIC_HOLDOUT_CONFIRMED"
      }
    },
    "step": {
      "choice": {
        "level": "d0",
        "baseline": "ar12",
        "steps": [
          {
            "from": "d0",
            "to": "d1",
            "gain": -0.03513172062906045,
            "accepted": false
          }
        ],
        "proposed": false
      },
      "validation": {
        "n": 312,
        "scores": {
          "d0": {
            "1": 0.8479520070577937,
            "3": 1.2854349868620263,
            "12": 2.17686747383118
          },
          "d1": {
            "1": 0.8476708056116475,
            "3": 1.295116418098189,
            "12": 2.253344573768306
          },
          "d2": {
            "1": 1.0172477708254197,
            "3": 2.20160459332535,
            "12": 7.749047069746181
          },
          "ar12": {
            "1": 0.8549120550643391,
            "3": 1.2906559326048175,
            "12": 2.102866243245847
          },
          "mean": {
            "1": 3.900602988985938,
            "3": 3.9061859475806173,
            "12": 3.827666621944102
          },
          "last": {
            "1": 0.8472323263273048,
            "3": 1.2993936678556854,
            "12": 2.248280512826787
          },
          "local_trend": {
            "1": 0.9047929968742793,
            "3": 1.7315007112281096,
            "12": 4.976871511454734
          }
        }
      },
      "test": {
        "n": 520,
        "scores": {
          "d0": {
            "1": 0.8070301898320796,
            "3": 1.3196310888558005,
            "12": 2.1930909488686563
          },
          "d1": {
            "1": 0.8156084196369021,
            "3": 1.330625457743606,
            "12": 2.20470384094562
          },
          "d2": {
            "1": 1.0114455383168133,
            "3": 2.327328564754736,
            "12": 7.769572736582281
          },
          "ar12": {
            "1": 0.8177145287050117,
            "3": 1.3091218166739174,
            "12": 2.1147371590682895
          },
          "mean": {
            "1": 3.80337852548069,
            "3": 3.8311736516753747,
            "12": 3.872432506931305
          },
          "last": {
            "1": 0.8144842519785804,
            "3": 1.3431005732114951,
            "12": 2.242414232739938
          },
          "local_trend": {
            "1": 0.9043542118339795,
            "3": 1.742111291756058,
            "12": 4.67359647118766
          }
        },
        "trajectories": 40
      },
      "confirmation": {
        "relative_gain": -0.03705131366532943,
        "groups": 40,
        "grouping": "INDEPENDENT_SIMULATED_TRAJECTORIES",
        "interval": [
          -0.11102790637290896,
          -0.04791562111402443
        ],
        "qualified": true,
        "status": "RETAIN_SIMPLER_OR_STRONGER_BASELINE"
      }
    }
  },
  "archive": {
    "choice": {
      "level": "d0",
      "baseline": "mean",
      "steps": [
        {
          "from": "d0",
          "to": "d1",
          "gain": -0.45331086364000917,
          "accepted": false
        }
      ],
      "proposed": false
    },
    "validation": {
      "n": 23,
      "scores": {
        "d0": {
          "1": 2.6920016864018144,
          "3": 2.9422445537463573,
          "12": 2.8773060052304653
        },
        "d1": {
          "1": 2.8381340558184176,
          "3": 3.2052285634251394,
          "12": 4.181620075418072
        },
        "d2": {
          "1": 3.6437684946058426,
          "3": 6.190565236356478,
          "12": 23.726148874297813
        },
        "ar12": {
          "1": 2.658066989790637,
          "3": 2.6849147232616835,
          "12": 2.947232156102328
        },
        "mean": {
          "1": 2.8851449275362326,
          "3": 2.938687600644123,
          "12": 2.8704911433172318
        },
        "last": {
          "1": 2.9391304347826073,
          "3": 3.243478260869566,
          "12": 4.5652173913043494
        },
        "local_trend": {
          "1": 3.36014492753623,
          "3": 4.780434782608695,
          "12": 10.617391304347825
        }
      }
    },
    "test": {
      "n": 23,
      "scores": {
        "d0": {
          "1": 2.348661628957477,
          "3": 1.9475950920188463,
          "12": 1.951495421652921
        },
        "d1": {
          "1": 3.2508740899293587,
          "3": 2.960704149967951,
          "12": 3.5725590802379803
        },
        "d2": {
          "1": 4.945098447162776,
          "3": 7.729546531707461,
          "12": 26.183804995872478
        },
        "ar12": {
          "1": 2.1292809572738096,
          "3": 1.89868074575345,
          "12": 1.7197336716439873
        },
        "mean": {
          "1": 2.1283816425120774,
          "3": 1.9514895330112723,
          "12": 1.9528582930756841
        },
        "last": {
          "1": 3.7695652173913037,
          "3": 3.1652173913043495,
          "12": 4.121739130434782
        },
        "local_trend": {
          "1": 4.079710144927537,
          "3": 4.721739130434783,
          "12": 11.00869565217391
        }
      },
      "trajectories": 1
    },
    "confirmation": {
      "relative_gain": 0.0006978854674686286,
      "groups": 2,
      "grouping": "12_MONTH_ANCHOR_BLOCKS_NOT_INDEPENDENT",
      "interval": [
        -0.00284989916931654,
        0.0052245777988364495
      ],
      "qualified": false,
      "status": "RETAIN_SIMPLER_OR_STRONGER_BASELINE"
    }
  },
  "source_git_blob": "3b1ee77d5cd23826bceae0bfa7ec5a5886266ba4",
  "parent": "d5ad225e46a850895f68d03929e5c17793d281dc"
}

Reproduce using decoded CSV from https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/3b1ee77d5cd23826bceae0bfa7ec5a5886266ba4 and `node research/full-relational-math-reconstruction-001/observer-home-spin-escape-014/recursive_observer.js nottem.csv`. The report was generated by the same functions on connector-returned source; independent checkout CI remains pending. Negative results retained. Next gate: use independent measured auxiliary channels or interventions that constrain latent mechanisms, instead of treating a fitted mathematical coordinate as a physical object.
