import {createHash} from "node:crypto";

const SLOT_KEYS = ["timestamp_ns","price_fp","qty","side","sequence_id","flags"];
const INPUT_KEYS = ["slot","symbol","process_timestamp_ns","decision_sequence","feature_sha256"];
const RECEIPT_KEYS = [
  "schema","producer","source","domain","derivation","event_timestamp_ns",
  "process_timestamp_ns","market_sequence_id","phase_sequence_id",
  "normalized_input_sha256","feature_output_sha256","upstream_attestation",
  "admission","receipt_sha256"
];
const CANONICAL_INTEGER = /^(0|[1-9][0-9]*|-[1-9][0-9]*)$/;
const SHA256 = /^[0-9a-f]{64}$/;
const SCHEMA = "astraea-market-receipt-v1";

function exactKeys(value, expected, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error(label + " must be an object");
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  if (actual.length !== wanted.length || actual.some((key, i) => key !== wanted[i])) {
    throw Error(label + " has missing or unrecognized fields");
  }
}
function canonical(value) {
  if (typeof value === "bigint") return value.toString();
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
  return createHash("sha256").update(canonical(value), "utf8").digest("hex");
}
function integerString(value, label) {
  if (typeof value !== "string" || !CANONICAL_INTEGER.test(value)) throw Error(label + " must be a canonical integer string");
  return BigInt(value);
}
function normalizeSlot(slot) {
  exactKeys(slot, SLOT_KEYS, "slot");
  const result = {};
  for (const key of SLOT_KEYS) result[key] = integerString(slot[key], "slot." + key).toString();
  if (BigInt(result.timestamp_ns) < 0n || BigInt(result.qty) < 0n ||
      BigInt(result.sequence_id) < 0n || BigInt(result.flags) < 0n) throw Error("negative slot index or quantity");
  if (!["0","1"].includes(result.side)) throw Error("side must be 0 or 1");
  return result;
}
function validateInput(input) {
  exactKeys(input, INPUT_KEYS, "input");
  const slot = normalizeSlot(input.slot);
  if (typeof input.symbol !== "string" || input.symbol.length === 0) throw Error("symbol required for input digest");
  const processTimestamp = integerString(input.process_timestamp_ns, "process_timestamp_ns").toString();
  const decisionSequence = integerString(input.decision_sequence, "decision_sequence").toString();
  if (BigInt(processTimestamp) < 0n || BigInt(decisionSequence) < 0n) throw Error("negative process index");
  if (typeof input.feature_sha256 !== "string" || !SHA256.test(input.feature_sha256)) throw Error("invalid feature digest");
  return {slot,processTimestamp,decisionSequence};
}

export function createReceipt(input) {
  const {slot,processTimestamp,decisionSequence} = validateInput(input);
  const slotIntegers = Object.fromEntries(SLOT_KEYS.map(key => [key, BigInt(slot[key])]));
  const normalizedInput = {schema:SCHEMA,symbol:input.symbol,slot:slotIntegers};
  const body = {
    schema:SCHEMA,
    producer:"ASTRAEA",
    source:"phase_fabric",
    domain:"market_observation",
    derivation:"normalized_integer_slot_plus_feature_digest",
    event_timestamp_ns:slot.timestamp_ns,
    process_timestamp_ns:processTimestamp,
    market_sequence_id:slot.sequence_id,
    phase_sequence_id:decisionSequence,
    normalized_input_sha256:digest(normalizedInput),
    feature_output_sha256:input.feature_sha256,
    upstream_attestation:"UPSTREAM_NOT_ATTESTED",
    admission:"RECEIPT_ONLY"
  };
  return {...body,receipt_sha256:digest(body)};
}

export function verifyReceipt(receipt,input) {
  exactKeys(receipt, RECEIPT_KEYS, "receipt");
  const expected = createReceipt(input);
  if (canonical(receipt) !== canonical(expected)) throw Error("receipt does not match normalized source input");
  return {
    schema:"tabak.astraea-receipt-certificate.v1",
    result:"PASS",
    normalized_input_sha256:receipt.normalized_input_sha256,
    feature_output_sha256:receipt.feature_output_sha256,
    receipt_sha256:receipt.receipt_sha256,
    checks:{
      integer_slot_digest_match:true,
      feature_digest_integrity_match:true,
      receipt_digest_match:true,
      upstream_source_authenticated:false,
      astraea_algorithm_replayed:false,
      scientific_claim_established:false,
      ratio_solver_admitted:false
    }
  };
}

export function assertRatioEligible(receipt) {
  if (!receipt || receipt.domain !== "dimensionless_physical_relation" || receipt.admission !== "RATIO_MEASUREMENT") {
    throw Error("ASTRAEA market receipts are receipt-only and cannot enter TABAK's dimensionless ratio solver");
  }
  return true;
}
