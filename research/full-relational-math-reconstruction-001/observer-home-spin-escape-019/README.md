# Observer escape 019 — conditional uncertainty attribution

Stacked on PR #35 (ec3dfb27869e9c5748941ff62c828ea088b8cc58), additive only. Uses entropy and action information-gain scorer from stage 018. No new ontology, physical mechanism or trading authority.

## Exact finite control

For declared hypothesis M, latent state X (here binary pair), and reading Y, use the chain identity H(Y)=H(Y|X,M)+I(X;Y|M)+I(M;Y). First term is conditional measurement uncertainty under the supplied kernel; second is information about latent process state present in the readings conditional on the model, NOT total latent process entropy; third is model information available in the readings given a specified prior/catalogue, NOT intrinsic model error or a measure of truth. No unique causal separation follows from this identity. Terms depend on the latent representation and observation assumptions.

Three deliberately constructed models: stable fair binary state with perfect sensor; fixed zero state with independent fair sensor errors; independently changing fair binary state with perfect sensor. One binary reading is identically distributed under all three. Two readings from same nominal object distinguish persistent state from iid readings but cannot distinguish the latter two; both yield uniform pair distributions. An ideal simultaneous reference measurement of the first latent state with the original sensor reading distinguishes those two (under the specified error/independence assumptions). Exact finite enumeration; no real reference or instrument commissioned. One-step ranking by expected I(M;Y)/cost using stage 018 scorer; costs 1,2,3 chosen by author, no sequential product likelihood for mutually dependent actions. No general optimality. Independent reference must itself be calibrated before real attribution. Unknown channel is not modeled as perfect or zero-noise.

## Historical archives and variance audit

* [Rail](https://vincentarelbundock.github.io/Rdatasets/doc/nlme/Rail.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/nlme/Rail.csv), Git blob 8d695458b730b18c2865bd68fae594df49ea372b. Six rails, three ultrasonic head-wave travel-time measurements per rail, nanoseconds after subtracting 36100 ns.
* [Machines](https://vincentarelbundock.github.io/Rdatasets/doc/nlme/Machines.html), [CSV](https://github.com/vincentarelbundock/Rdatasets/blob/master/csv/nlme/Machines.csv), Git blob 856d5041a64c9472c0a4148fbc00613a8b7b5ad3. Six workers, three machine brands, three repeated productivity scores in each cell.

Exact descriptive balanced sums-of-squares decomposition for Rail into within and between rail groups; Machines into worker, machine, worker-by-machine interaction and within-cell variation. These are sample descriptive shares, not causally identified physical noise fractions. In both cases within-cell variability can contain true time variation, measurement error or uncontrolled conditions. No independently calibrated sensor uncertainty or intrinsic physical randomness inferred. For balanced one-way groups also compute method-of-moments random-intercept variance components: MSwithin, (MSbetween-MSwithin)/r, keep unclipped estimate and mark nonnegative boundary clipping for shrinkage. Assumptions of independent homoscedastic residuals and exchangeable group effects are modeling choices, not established from these small datasets.

Diagnostic leave-one-whole-group-out replay: in each fold hold one rail or one worker entirely outside training, estimate components from other groups (for Machines separately for each machine). Compare training grand mean, mean of first two archived cell replicates, and shrinkage mean with weight tau^2/(tau^2+sigma^2/2). Evaluate third archived replicate only; archive row order is not verified temporal order. No target from held-out group used in fitting or in prefix prediction; outcomes of distinct folds are dependent due to overlapping training. No validation optimization; same three methods, all results retained. Only six held-out groups per archive; no statistical confirmation or population guarantee. The exercise tests utility of grouping and repeat measurements, NOT whether uncertainty is caused by measurement instrument or physical state. Machine and worker effects not new physical laws. Model disagreement is not a third additive empirical variance component; it is assessed by the exact finite categorical model above, and is not inferred from ANOVA.

## Run

```sh
node uncertainty_observer.js selftest
node uncertainty_observer.js control
node uncertainty_observer.js benchmark Rail.csv Machines.csv
```

Retrieve exact decoded Git blobs from https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/8d695458b730b18c2865bd68fae594df49ea372b and https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/856d5041a64c9472c0a4148fbc00613a8b7b5ad3. Source paths, model families, grouping, repeat ordering, costs and controls chosen by author. Computations on connector-fetched texts and 35 new checks plus 33 prior checks actually executed in JS isolate. Node CLI wrappers and independent CI remain pending; no raw private input, actuator, live trade, or changes to prior reports. Report stores all fold predictions and exact finite probability controls.

## Results

{
  "tests": 35,
  "previous": 33,
  "synthetic": [
    {
      "action": "single",
      "measurement": 0.3333333333333333,
      "process": 0.6666666666666666,
      "model": 0,
      "total": 1,
      "cost": 1,
      "score": 0
    },
    {
      "action": "repeat",
      "measurement": 0.6666666666666666,
      "process": 1,
      "model": 0.25162916738782304,
      "total": 1.9182958340544896,
      "cost": 2,
      "score": 0.12581458369391152
    },
    {
      "action": "reference",
      "measurement": 0.3333333333333333,
      "process": 0.6666666666666666,
      "model": 0.45914791702724456,
      "total": 1.4591479170272446,
      "cost": 3,
      "score": 0.15304930567574818
    }
  ],
  "ranked": [
    {
      "action": "reference",
      "information_per_cost": 0.15304930567574818
    },
    {
      "action": "repeat",
      "information_per_cost": 0.12581458369391152
    },
    {
      "action": "single",
      "information_per_cost": 0
    }
  ],
  "ambiguity": [
    {
      "action": "single",
      "model_bits": 0
    },
    {
      "action": "repeat",
      "model_bits": 0
    },
    {
      "action": "reference",
      "model_bits": 0.5
    }
  ],
  "rail": {
    "variance": {
      "groups": 6,
      "repeats": 3,
      "grand_mean": 66.5,
      "ss": {
        "within": 194,
        "between": 9310.5,
        "total": 9504.5
      },
      "descriptive_variance": {
        "within": 10.777777777777779,
        "between": 517.25,
        "total": 528.0277777777778
      },
      "between_share": 0.9795886159187753,
      "random_intercept_moments": {
        "within": 16.166666666666668,
        "between_unconstrained": 615.311111111111,
        "between_nonnegative": 615.311111111111,
        "boundary_clipped": false
      }
    },
    "replay": {
      "global": {
        "mae": 25.588888888888892,
        "rmse": 27.291553434879606
      },
      "local": {
        "mae": 0.25,
        "rmse": 0.3535533905932738
      },
      "shrink": {
        "mae": 0.4370251679847996,
        "rmse": 0.49436145876968424
      }
    }
  },
  "machines": {
    "variance": {
      "workers": 6,
      "machines": 3,
      "repeats": 3,
      "grand_mean": 59.65,
      "ss": {
        "worker": 1241.8950000000013,
        "machine": 1755.263333333338,
        "interaction": 426.5299999999994,
        "within": 33.28666666666674,
        "total": 3456.974999999999
      },
      "shares": {
        "worker": 0.35924326904302223,
        "machine": 0.507745451828069,
        "interaction": 0.12338243695716618,
        "within": 0.00962884217174459
      },
      "machine_means": {
        "A": 52.35555555555554,
        "B": 60.32222222222222,
        "C": 66.27222222222223
      }
    },
    "replay": {
      "global": {
        "mae": 4.942592592592593,
        "rmse": 6.803353385202815
      },
      "local": {
        "mae": 1.1250000000000027,
        "rmse": 1.391990980175123
      },
      "shrink": {
        "mae": 1.1163294064697784,
        "rmse": 1.3851875761154206
      }
    }
  }
}
