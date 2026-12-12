import {createHash} from "node:crypto";

const META_KEYS = ["schema","capture_mode","channel","asset","source_timestamp_ms"];
const STATE_KEYS = ["timestamp_ns","transition_id","z_index","octave"];
const RECEIPT_KEYS = ["schema","producer","source_id","domain","capture_mode","channel","asset","source_timestamp_ms","source_payload_sha256","source_transport_auth","state","state_status","state_sha256","admission","receipt_sha256"];
const MODES = new Set(["SYNTHETIC_TEST","OFFLINE_REPLAY","LIVE_CAPTURE"]);
const CHANNELS = new Set(["l2Book","trades"]);
const DIGITS = /^(0|[1-9][0-9]*)$/;
const HASH = /^[0-9a-f]{64}$/;

function exactKeys(value, expected, label) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error(label + " must be an object");
  const actual = Object.keys(value).sort();
  const wanted = [...expected].sort();
  if (actual.length !== wanted.length || actual.some((key, i) => key !== wanted[i])) throw Error(label + " has missing or unrecognized fields");
}
function integerString(value, label) {
  if (typeof value !== "string" || !DIGITS.test(value)) throw Error(label + " must be a canonical nonnegative integer string");
  return BigInt(value);
}
function canonical(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") throw Error("JSON numbers are forbidden; encode quantities as canonical integer strings");
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (typeof value === "object") {
    const keys = Object.keys(value).sort();
    return "{" + keys.map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  throw Error("unsupported value in canonical JSON");
}
function hashUtf8(text) {
  if (typeof text !== "string") throw Error("payload must be exact UTF-8 text");
  return createHash("sha256").update(text, "utf8").digest("hex");
}
export function sha256Canonical(value) {
  return hashUtf8(canonical(value));
}
function validateMetadata(metadata) {
  exactKeys(metadata, META_KEYS, "metadata");
  if (metadata.schema !== "astraea.market-observation.v1") throw Error("unsupported ASTRAEA metadata schema");
  if (!MODES.has(metadata.capture_mode)) throw Error("unknown capture mode");
  if (!CHANNELS.has(metadata.channel)) throw Error("unsupported Hyperliquid public channel");
  if (typeof metadata.asset !== "string" || !/^[A-Z0-9][A-Z0-9_-]{0,15}$/.test(metadata.asset)) throw Error("asset must be a canonical market symbol");
  integerString(metadata.source_timestamp_ms, "source_timestamp_ms");
}
function validateState(state) {
  exactKeys(state, STATE_KEYS, "ASTRAEA state");
  for (const key of STATE_KEYS) integerString(state[key], key);
  const z = BigInt(state.z_index), octave = BigInt(state.octave);
  if (z < 1n || z > 128n) throw Error("z_index outside the declared ASTRAEA range");
  if (octave < 1n || octave > 7n) throw Error("octave outside the declared ASTRAEA range");
  return state;
}
function stateDigest(sourceHash, state) {
  return sha256Canonical({producer:"ASTRAEA",domain:"MARKET_MICROSTRUCTURE",source_payload_sha256:sourceHash,state});
}
export function createReceipt({metadata,payload_utf8,state}) {
  validateMetadata(metadata);
  validateState(state);
  const sourceHash = hashUtf8(payload_utf8);
  let parsed;
  try { parsed = JSON.parse(payload_utf8); } catch { throw Error("payload must be valid Hyperliquid WebSocket JSON"); }
  if (!parsed || parsed.channel !== metadata.channel) throw Error("payload channel does not match declared channel");
  const body = {
    schema:"tabak.astraea-receipt.v1",
    producer:"ASTRAEA",
    source_id:"HYPERLIQUID_PUBLIC_WEBSOCKET",
    domain:"MARKET_MICROSTRUCTURE",
    capture_mode:metadata.capture_mode,
    channel:metadata.channel,
    asset:metadata.asset,
    source_timestamp_ms:metadata.source_timestamp_ms,
    source_payload_sha256:sourceHash,
    source_transport_auth:"UNVERIFIED_PUBLIC_TRANSPORT",
    state,
    state_status:"DERIVED",
    state_sha256:stateDigest(sourceHash,state),
    admission:"RECEIPT_ONLY"
  };
  return {...body,receipt_sha256:sha256Canonical(body)};
}
export function verifyReceipt(receipt,payload_utf8) {
  exactKeys(receipt, RECEIPT_KEYS, "receipt");
  if (receipt.schema !== "tabak.astraea-receipt.v1" || receipt.producer !== "ASTRAEA" ||
      receipt.source_id !== "HYPERLIQUID_PUBLIC_WEBSOCKET" ||
      receipt.domain !== "MARKET_MICROSTRUCTURE" ||
      receipt.source_transport_auth !== "UNVERIFIED_PUBLIC_TRANSPORT" ||
      receipt.state_status !== "DERIVED" || receipt.admission !== "RECEIPT_ONLY") throw Error("receipt boundary mismatch");
  validateMetadata({
    schema:"astraea.market-observation.v1",
    capture_mode:receipt.capture_mode,
    channel:receipt.channel,
    asset:receipt.asset,
    source_timestamp_ms:receipt.source_timestamp_ms
  });
  validateState(receipt.state);
  if (!HASH.test(receipt.source_payload_sha256)) throw Error("invalid source payload digest");
  const parsed = JSON.parse(payload_utf8);
  if (!parsed || parsed.channel !== receipt.channel) throw Error("payload channel does not match receipt");
  if (hashUtf8(payload_utf8) !== receipt.source_payload_sha256) throw Error("source payload digest mismatch");
  if (stateDigest(receipt.source_payload_sha256,receipt.state) !== receipt.state_sha256) throw Error("ASTRAEA state digest mismatch");
  const {receipt_sha256,...body} = receipt;
  if (!HASH.test(receipt_sha256) || sha256Canonical(body) !== receipt_sha256) throw Error("receipt digest mismatch");
  return {
    schema:"tabak.receipt-certificate.v1",
    result:"PASS",
    source_payload_sha256:receipt.source_payload_sha256,
    state_sha256:receipt.state_sha256,
    receipt_sha256,
    checks:{
      exact_payload_bytes_match:true,
      payload_channel_match:true,
      state_output_digest_match:true,
      receipt_digest_match:true,
      source_identity_authenticated:false,
      metadata_payload_binding:"CHANNEL_ONLY",
      astraea_algorithm_replayed:false,
      scientific_inference_admitted:false,
      ratio_solver_admitted:false
    }
  };
}
export function assertRatioEligible(receipt) {
  if (!receipt || receipt.domain !== "DIMENSIONLESS_PHYSICAL_RELATION" || receipt.admission !== "RATIO_MEASUREMENT") {
    throw Error("ASTRAEA market receipts are receipt-only and cannot enter TABAK's dimensionless ratio solver");
  }
  return true;
}
