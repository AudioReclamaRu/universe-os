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
const certificate = verifyReceipt(receipt,fixture);
check("cross-language canonical integer receipt vector",() =>
  receipt.normalized_input_sha256 === "c10ffc5033cb22a8626c1af71c9153e4b918d64b38e3d124cec41497ddeff92f" &&
  receipt.receipt_sha256 === "a73187374c88d18b2aabefab36b8410a9d56a9b1bf8bd423b20dff4024ba29e2" &&
  verifyReceipt(createReceipt(fixture),fixture).receipt_sha256 === receipt.receipt_sha256);
check("slot and symbol changes alter the normalized digest",() => {
  const changedSlot = {...fixture,slot:{...fixture.slot,price_fp:"271829"}};
  const changedSymbol = {...fixture,symbol:"OTHER-SYNTHETIC-ASSET"};
  return createReceipt(changedSlot).normalized_input_sha256 !== receipt.normalized_input_sha256 &&
    createReceipt(changedSymbol).normalized_input_sha256 !== receipt.normalized_input_sha256;
});
check("missing slot fields are rejected",() => {
  const slot = {...fixture.slot}; delete slot.qty;
  return rejects(() => createReceipt({...fixture,slot}));
});
check("fractional and JSON numeric slots are rejected",() =>
  rejects(() => createReceipt({...fixture,slot:{...fixture.slot,price_fp:"271828.5"}})) &&
  rejects(() => createReceipt({...fixture,slot:{...fixture.slot,price_fp:271828}})));
check("invalid feature digest is rejected",() =>
  rejects(() => createReceipt({...fixture,feature_sha256:"not-a-digest"})));
check("changed feature digest invalidates the receipt",() =>
  rejects(() => verifyReceipt(receipt,{...fixture,feature_sha256:"b".repeat(64)})));
check("receipt tampering is rejected",() =>
  rejects(() => verifyReceipt({...receipt,phase_sequence_id:"10"},fixture)));
check("receipt contains only hashes, indices, and boundary labels",() => {
  const allowed = new Set([
    "schema","producer","source","domain","derivation","event_timestamp_ns",
    "process_timestamp_ns","market_sequence_id","phase_sequence_id",
    "normalized_input_sha256","feature_output_sha256","upstream_attestation",
    "admission","receipt_sha256"
  ]);
  return Object.keys(receipt).every(key => allowed.has(key)) &&
    Object.values(receipt).every(value => typeof value === "string") &&
    !Object.hasOwn(receipt,"symbol") && !Object.hasOwn(receipt,"price_fp") &&
    !Object.hasOwn(receipt,"qty");
});
check("market receipt cannot enter the physical ratio solver",() =>
  rejects(() => assertRatioEligible(receipt)));
check("certificate does not claim authentication, replay, or science",() =>
  certificate.checks.upstream_source_authenticated === false &&
  certificate.checks.astraea_algorithm_replayed === false &&
  certificate.checks.scientific_claim_established === false &&
  certificate.checks.ratio_solver_admitted === false &&
  receipt.upstream_attestation === "UPSTREAM_NOT_ATTESTED");

console.log(JSON.stringify({suite:"ASTRAEA normalized integer receipt contract",passed:checks.length,checks,certificate},null,2));
