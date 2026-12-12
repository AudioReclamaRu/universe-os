import {readFileSync} from "node:fs";
import {createReceipt,verifyReceipt,assertRatioEligible} from "./adapters/astraea_receipt.mjs";

const fixture = JSON.parse(readFileSync(new URL("./astraea_receipt_fixture.json",import.meta.url),"utf8"));
const checks = [];
function check(name,fn) {
  if (!fn()) throw Error("FAIL " + name);
  checks.push(name);
}
function rejects(fn) {
  try { fn(); return false; } catch { return true; }
}
const receipt = createReceipt(fixture);
const certificate = verifyReceipt(receipt,fixture.payload_utf8);
check("receipt reproduces from exact synthetic payload bytes",() =>
  JSON.stringify(createReceipt(fixture)) === JSON.stringify(receipt) &&
  certificate.result === "PASS" && certificate.checks.exact_payload_bytes_match);
check("channel is bound to the payload",() =>
  rejects(() => createReceipt({...fixture,payload_utf8:"{\"channel\":\"trades\"}"})));
check("changed payload is rejected",() =>
  rejects(() => verifyReceipt(receipt,fixture.payload_utf8 + " ")));
check("changed ASTRAEA state is rejected",() =>
  rejects(() => verifyReceipt({...receipt,state:{...receipt.state,z_index:"84"}},fixture.payload_utf8)));
check("fractional state representation is rejected",() =>
  rejects(() => createReceipt({...fixture,state:{...fixture.state,z_index:"85.0"}})));
check("JSON numeric quantities are rejected",() =>
  rejects(() => createReceipt({...fixture,state:{...fixture.state,z_index:85}})));
check("receipt contains no payload or market values",() =>
  !Object.hasOwn(receipt,"payload_utf8") && !JSON.stringify(receipt).includes("synthetic-only"));
check("market receipt cannot enter the ratio solver",() =>
  rejects(() => assertRatioEligible(receipt)));
check("certificate does not claim source authentication or scientific replay",() =>
  certificate.checks.source_identity_authenticated === false &&
  certificate.checks.astraea_algorithm_replayed === false &&
  certificate.checks.scientific_inference_admitted === false &&
  certificate.checks.ratio_solver_admitted === false);

console.log(JSON.stringify({suite:"ASTRAEA receipt contract",passed:checks.length,checks,certificate},null,2));
