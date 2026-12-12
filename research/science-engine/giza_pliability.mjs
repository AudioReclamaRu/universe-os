import {createHash} from "node:crypto";

const TRIAL_KEYS = ["schema","mode","domain","baseline_phase","baseline_observable","observable_scale","perturbation_scale","recovery_tolerance","steps"];
const STEP_KEYS = ["perturbation","phase","return_observable"];
const CERTIFICATE_KEYS = ["schema","result","classification","criterion","input_sha256","certificate_sha256","tested_steps","baseline_phase","baseline_observable","observable_scale","perturbation_scale","boundary","physical_claim"];
const INTEGER = /^(0|[1-9][0-9]*|-[1-9][0-9]*)$/;
const NONNEGATIVE = /^(0|[1-9][0-9]*)$/;
const SHA256 = /^[0-9a-f]{64}$/;

function exactKeys(value,expected,label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error(label + " must be an object");
  const actual = Object.keys(value).sort(), wanted = [...expected].sort();
  if (actual.length !== wanted.length || actual.some((key,i) => key !== wanted[i])) throw Error(label + " has missing or unrecognized fields");
}
function canonical(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") throw Error("JSON numbers are forbidden; use canonical integer strings");
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (typeof value === "object") {
    const keys = Object.keys(value).sort();
    return "{" + keys.map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  throw Error("unsupported value in canonical JSON");
}
function digest(value) {
  return createHash("sha256").update(canonical(value),"utf8").digest("hex");
}
function integer(value,label) {
  if (typeof value !== "string" || !INTEGER.test(value)) throw Error(label + " must be a canonical integer string");
  return BigInt(value);
}
function natural(value,label) {
  if (typeof value !== "string" || !NONNEGATIVE.test(value)) throw Error(label + " must be a canonical nonnegative integer string");
  return BigInt(value);
}
function validateTrial(trial) {
  exactKeys(trial,TRIAL_KEYS,"trial");
  if (trial.schema !== "tabak.giza-pliability-trial.v1" ||
      trial.mode !== "SYNTHETIC_TEST" ||
      trial.domain !== "DIMENSIONLESS_INTEGER_SYNTHETIC") throw Error("trial must declare the synthetic integer domain");
  if (typeof trial.baseline_phase !== "string" || !trial.baseline_phase) throw Error("baseline phase required");
  const baseline = integer(trial.baseline_observable,"baseline_observable");
  const observableScale = natural(trial.observable_scale,"observable_scale");
  const perturbationScale = natural(trial.perturbation_scale,"perturbation_scale");
  const tolerance = natural(trial.recovery_tolerance,"recovery_tolerance");
  if (observableScale <= 0n || perturbationScale <= 0n) throw Error("scales must be positive integers");
  if (!Array.isArray(trial.steps) || trial.steps.length < 1) throw Error("steps required");
  let previous = -1n;
  const steps = trial.steps.map((step,index) => {
    exactKeys(step,STEP_KEYS,"step");
    const perturbation = natural(step.perturbation,"step.perturbation");
    const returned = integer(step.return_observable,"step.return_observable");
    if (perturbation <= previous) throw Error("perturbations must be strictly increasing");
    previous = perturbation;
    if (typeof step.phase !== "string" || !step.phase) throw Error("step phase required");
    return {perturbation,phase:step.phase,returned,index};
  });
  const control = steps[0];
  if (control.perturbation !== 0n || control.phase !== trial.baseline_phase ||
      absolute(control.returned-baseline) > tolerance) throw Error("zero-perturbation negative control failed");
  return {baseline,observableScale,perturbationScale,tolerance,steps};
}
function absolute(value) { return value < 0n ? -value : value; }

export function createPliabilityCertificate(trial) {
  const validated = validateTrial(trial);
  let boundary = null;
  for (const step of validated.steps) {
    const residual = absolute(step.returned-validated.baseline);
    const phaseChanged = step.phase !== trial.baseline_phase;
    if (phaseChanged || residual > validated.tolerance) {
      boundary = {
        perturbation:step.perturbation.toString(),
        phase:step.phase,
        residual:residual.toString(),
        reason:phaseChanged ? "PHASE_CHANGED" : "RECOVERY_OUTSIDE_TOLERANCE"
      };
      break;
    }
  }
  const body = {
    schema:"tabak.giza-pliability-certificate.v1",
    result:boundary ? "CANDIDATE_BOUNDARY_FOUND" : "NO_BOUNDARY_IN_TESTED_RANGE",
    classification:"SYNTHETIC_ONLY",
    criterion:"FIRST_PERTURBATION_WITH_PHASE_CHANGE_OR_RECOVERY_RESIDUAL_ABOVE_TOLERANCE",
    input_sha256:digest(trial),
    tested_steps:String(validated.steps.length),
    baseline_phase:trial.baseline_phase,
    baseline_observable:trial.baseline_observable,
    observable_scale:trial.observable_scale,
    perturbation_scale:trial.perturbation_scale,
    boundary,
    physical_claim:"NONE"
  };
  return {...body,certificate_sha256:digest(body)};
}

export function verifyPliabilityCertificate(certificate,trial) {
  exactKeys(certificate,CERTIFICATE_KEYS,"certificate");
  if (!SHA256.test(certificate.input_sha256) || !SHA256.test(certificate.certificate_sha256)) throw Error("invalid certificate digest");
  const expected = createPliabilityCertificate(trial);
  if (canonical(certificate) !== canonical(expected)) throw Error("certificate does not match the supplied trial");
  return true;
}
