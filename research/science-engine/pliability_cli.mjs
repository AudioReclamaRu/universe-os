import {readFileSync} from "node:fs";
import {createPliabilityCertificate,verifyPliabilityCertificate} from "./giza_pliability.mjs";

const fixture = JSON.parse(readFileSync(new URL("./giza_pliability_fixture.json",import.meta.url),"utf8"));
const checks = [];
function check(name,condition) {
  if (!condition) throw Error("FAIL " + name);
  checks.push(name);
}
function rejects(fn) {
  try { fn(); return false; } catch { return true; }
}
const certificate = createPliabilityCertificate(fixture);
check("synthetic phase-change boundary is first integer perturbation",() =>
  certificate.result === "CANDIDATE_BOUNDARY_FOUND" &&
  certificate.boundary.perturbation === "3" &&
  certificate.boundary.reason === "PHASE_CHANGED");
check("certificate replays deterministically",() =>
  verifyPliabilityCertificate(certificate,fixture) &&
  createPliabilityCertificate(fixture).certificate_sha256 === certificate.certificate_sha256);
const recoveryOnly = {
  ...fixture,
  steps:[
    {perturbation:"0",phase:"phase_0",return_observable:"10"},
    {perturbation:"1",phase:"phase_0",return_observable:"10"},
    {perturbation:"2",phase:"phase_0",return_observable:"12"}
  ]
};
const recoveryCertificate = createPliabilityCertificate(recoveryOnly);
check("recovery-tolerance boundary works without phase change",() =>
  recoveryCertificate.boundary.perturbation === "2" &&
  recoveryCertificate.boundary.reason === "RECOVERY_OUTSIDE_TOLERANCE");
const withinRange = {...fixture,steps:fixture.steps.slice(0,3)};
check("no boundary is reported only within the tested range",() =>
  createPliabilityCertificate(withinRange).result === "NO_BOUNDARY_IN_TESTED_RANGE");
check("fractional and JSON numeric values are rejected",() =>
  rejects(() => createPliabilityCertificate({...fixture,recovery_tolerance:"1.5"})) &&
  rejects(() => createPliabilityCertificate({...fixture,recovery_tolerance:1})));
check("failed zero-perturbation negative control is rejected",() => {
  const trial={...fixture,steps:[{perturbation:"0",phase:"phase_0",return_observable:"12"},...fixture.steps.slice(1)]};
  return rejects(() => createPliabilityCertificate(trial));
});
check("non-increasing perturbation sequence is rejected",() => {
  const trial={...fixture,steps:[fixture.steps[0],fixture.steps[1],{...fixture.steps[2],perturbation:"1"}]};
  return rejects(() => createPliabilityCertificate(trial));
});
check("tampered certificate is rejected",() =>
  rejects(() => verifyPliabilityCertificate({...certificate,boundary:{...certificate.boundary,perturbation:"4"}},fixture)));
check("certificate is integer-only, synthetic, and makes no physical claim",() =>
  certificate.classification === "SYNTHETIC_ONLY" &&
  certificate.physical_claim === "NONE" &&
  Object.values(certificate.boundary).every(value => typeof value === "string") &&
  typeof certificate.boundary.perturbation === "string" &&
  typeof certificate.boundary.residual === "string");
check("changed trial invalidates certificate",() => {
  const trial={...fixture,steps:fixture.steps.map((step,i)=>i===1?{...step,return_observable:"11"}:step)};
  return rejects(() => verifyPliabilityCertificate(certificate,trial));
});

console.log(JSON.stringify({suite:"Synthetic Giza pliability-boundary candidate",passed:checks.length,checks,certificate},null,2));
