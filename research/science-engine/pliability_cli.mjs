import {readFileSync} from "node:fs";
import {createPliabilityCertificate,verifyPliabilityCertificate,createPliabilitySensitivityCertificate,verifyPliabilitySensitivityCertificate} from "./giza_pliability.mjs";

const fixture = JSON.parse(readFileSync(new URL("./giza_pliability_fixture.json",import.meta.url),"utf8"));
const sensitivityFixture = JSON.parse(readFileSync(new URL("./giza_pliability_sensitivity_fixture.json",import.meta.url),"utf8"));
const certificate = createPliabilityCertificate(fixture);
const sensitivity = createPliabilitySensitivityCertificate(fixture,sensitivityFixture);
if (process.argv[2] === "certificate") {
  process.stdout.write(JSON.stringify({schema:"tabak.giza-pliability-certificate-batch.v1",certificate,sensitivity_certificate:sensitivity},null,2)+"\n");
  process.exit(0);
}
const pinnedCertificates = JSON.parse(readFileSync(new URL("./giza_pliability_certificates.json",import.meta.url),"utf8"));
const checks = [];
function check(name,condition) {
  if (!condition) throw Error("FAIL " + name);
  checks.push(name);
}
function rejects(fn) {
  try { fn(); return false; } catch { return true; }
}
function hasJsonNumber(value) {
  if (typeof value === "number") return true;
  if (Array.isArray(value)) return value.some(hasJsonNumber);
  if (value && typeof value === "object") return Object.values(value).some(hasJsonNumber);
  return false;
}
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
check("sensitivity grid covers all integer tolerance and sampling combinations",() =>
  sensitivity.scenario_count === "6" && sensitivity.scenarios.length === 6 &&
  sensitivity.boundary_found_count === "6" && sensitivity.no_boundary_count === "0");
check("sensitivity certificate exposes the synthetic boundary range and instability",() =>
  sensitivity.minimum_boundary_perturbation === "2" &&
  sensitivity.maximum_boundary_perturbation === "4" &&
  sensitivity.boundary_spread === "2" &&
  sensitivity.stability === "SENSITIVE_TO_TESTED_GRID");
const oracleBoundaries = new Map([["0:1","2"],["1:1","3"],["2:1","3"],["0:2","2"],["1:2","4"],["2:2","4"]]);
check("independent integer oracle confirms every scenario boundary",() =>
  sensitivity.scenarios.every(scenario =>
    oracleBoundaries.get(scenario.recovery_tolerance+":"+scenario.sampling_stride_steps) === scenario.boundary?.perturbation));
check("sensitivity replay is deterministic and verifiable",() =>
  verifyPliabilitySensitivityCertificate(sensitivity,fixture,sensitivityFixture) &&
  createPliabilitySensitivityCertificate(fixture,sensitivityFixture).certificate_sha256 === sensitivity.certificate_sha256);
check("sensitivity output is integer-only and makes no physical claim",() =>
  sensitivity.classification === "SYNTHETIC_ONLY" && sensitivity.physical_claim === "NONE" && !hasJsonNumber(sensitivity));
check("pinned certificate artifact contains no JSON numeric tokens",() => !hasJsonNumber(pinnedCertificates));
check("numeric, duplicate, or unsorted sensitivity settings are rejected",() =>
  rejects(() => createPliabilitySensitivityCertificate(fixture,{...sensitivityFixture,recovery_tolerances:["0",1,"2"]})) &&
  rejects(() => createPliabilitySensitivityCertificate(fixture,{...sensitivityFixture,recovery_tolerances:["0","0"]})) &&
  rejects(() => createPliabilitySensitivityCertificate(fixture,{...sensitivityFixture,sampling_stride_steps:["2","1"]})))
check("flat synthetic control reports no boundary over tested range",() => {
  const flat = {...fixture,steps:fixture.steps.map(step=>({...step,phase:"phase_0",return_observable:"10"}))};
  const cert = createPliabilitySensitivityCertificate(flat,sensitivityFixture);
  return cert.stability === "NO_BOUNDARY_IN_TESTED_RANGE" &&
    cert.minimum_boundary_perturbation === null && cert.maximum_boundary_perturbation === null;
});
check("tampered sensitivity summary is rejected",() =>
  rejects(() => verifyPliabilitySensitivityCertificate({...sensitivity,maximum_boundary_perturbation:"3"},fixture,sensitivityFixture)));
check("both deterministic certificates match their pinned synthetic artifact",() =>
  JSON.stringify(pinnedCertificates.certificate) === JSON.stringify(certificate) &&
  JSON.stringify(pinnedCertificates.sensitivity_certificate) === JSON.stringify(sensitivity));

console.log(JSON.stringify({suite:"Synthetic Giza pliability-boundary candidate",passed:checks.length,checks,certificate,sensitivity_certificate:sensitivity},null,2));
