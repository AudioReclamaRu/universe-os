import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const HASH32 = /^[0-9a-f]{32}$/;
const HASH64 = /^[0-9a-f]{64}$/;
const INTEGER = /^(0|[1-9][0-9]*)$/;
const NS_PER_MS = 1000000n;

function normalizedText(text) {
  if (typeof text !== "string") throw Error("text input required");
  return text.replace(/\r\n/g,"\n");
}

function sha256(text) {
  return createHash("sha256").update(normalizedText(text),"utf8").digest("hex");
}

function canonical(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") {
    if (!Number.isSafeInteger(value)) throw Error("certificate numbers must be safe integers");
    return String(value);
  }
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  throw Error("unsupported certificate value");
}

function digestObject(value) {
  return createHash("sha256").update(canonical(value),"utf8").digest("hex");
}

function snapshotPrefix(rawText, rowCountInteger) {
  if (typeof rowCountInteger !== "string" || !INTEGER.test(rowCountInteger)) throw Error("input prefix row count must be an integer string");
  const lines = normalizedText(rawText).split("\n").filter(line => line.trim());
  const rowCount = BigInt(rowCountInteger);
  if (rowCount > BigInt(lines.length)) throw Error("input log is shorter than the certified append-only prefix");
  const prefix = lines.slice(0,Number(rowCount));
  return prefix.length ? prefix.join("\n") + "\n" : "";
}

function sourceCode() {
  return readFileSync(fileURLToPath(import.meta.url),"utf8");
}

function parseUtcTimestamp(value) {
  if (typeof value !== "string") throw Error("ingestion timestamp must be text");
  const match = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?(Z)?$/.exec(value);
  if (!match) throw Error("ingestion timestamp must be ISO UTC text with optional explicit Z");
  const baseMs = Date.parse(match[1] + "Z");
  if (!Number.isSafeInteger(baseMs) || new Date(baseMs).toISOString().slice(0,19) !== match[1]) throw Error("invalid ingestion timestamp");
  const fractionNs = BigInt((match[2] || "").padEnd(9,"0"));
  return {
    timestamp_ns:BigInt(baseMs) * NS_PER_MS + fractionNs,
    timezone_status:match[3] === "Z" ? "EXPLICIT_UTC_Z" : "UTC_ASSUMED_FROM_NAIVE_TIMESTAMP"
  };
}

function publishTimestampNs(row) {
  const value = row.source_publish_time;
  let ms;
  if (typeof value === "number" && Number.isSafeInteger(value) && value > 0) ms = BigInt(value);
  else if (typeof value === "string" && INTEGER.test(value)) ms = BigInt(value);
  else throw Error("missing or invalid millisecond publication timestamp");
  if (row.source_publish_time_precision !== "second" || ms % 1000n !== 0n) throw Error("publication timestamp precision is not declared to the second");
  return ms * NS_PER_MS;
}

function eventHashLineage(row) {
  if (typeof row.hash !== "string" || !HASH32.test(row.hash)) return "UNVERIFIABLE_HASH";
  if (typeof row.title !== "string" || typeof row.source !== "string") return "UNMATCHED_HASH";
  const scannerHash = createHash("md5").update(row.title.toLowerCase().trim() + row.source,"utf8").digest("hex");
  const schedulerHash = createHash("md5").update(row.title + row.source + String(row.date ?? ""),"utf8").digest("hex");
  const scannerMatches = scannerHash === row.hash;
  const schedulerMatches = schedulerHash === row.hash;
  if (scannerMatches && schedulerMatches) return "BOTH_KNOWN_FORMULAS";
  if (scannerMatches) return "REAL_SCANNER_TITLE_SOURCE_FORMULA";
  if (schedulerMatches) return "SCANNER_SCHEDULER_TITLE_SOURCE_DATE_FORMULA";
  return "UNMATCHED_HASH";
}

const REASONS = [
  "INVALID_HASH",
  "INVALID_CATEGORY",
  "MISSING_OR_INVALID_PUBLISH_TIME",
  "MISSING_OR_UNSUPPORTED_PUBLISH_PRECISION",
  "INVALID_INGESTION_TIME",
  "INGESTION_PRECEDES_PUBLICATION",
  "DUPLICATE_HASH",
  "STRICT_UTC_Z",
  "LEGACY_UTC_NAIVE_ASSUMED"
];

export function auditUhoNewsProvenance(rawText, runnerSource = "", producerSources = {}) {
  const text = normalizedText(rawText);
  if (typeof runnerSource !== "string") throw Error("runner source must be text");
  if (!producerSources || typeof producerSources !== "object" || Array.isArray(producerSources)) throw Error("producer source map required");
  const producerSourceHashes = {};
  for (const name of Object.keys(producerSources).sort()) {
    if (typeof name !== "string" || !name.trim() || name !== name.trim() || typeof producerSources[name] !== "string") throw Error("producer source names and content must be trimmed text");
    producerSourceHashes[name] = sha256(producerSources[name]);
  }
  const candidates = [];
  const rowDispositions = Object.fromEntries(REASONS.map(reason => [reason,0n]));
  const hashLineage = {
    REAL_SCANNER_TITLE_SOURCE_FORMULA:0n,
    SCANNER_SCHEDULER_TITLE_SOURCE_DATE_FORMULA:0n,
    BOTH_KNOWN_FORMULAS:0n,
    UNMATCHED_HASH:0n,
    UNVERIFIABLE_HASH:0n
  };
  let rowCount = 0n;
  for (const [index,line] of text.split("\n").entries()) {
    if (!line.trim()) continue;
    rowCount++;
    let row;
    try { row = JSON.parse(line); }
    catch { throw Error("invalid JSONL record at line " + (index + 1)); }
    if (!row || typeof row !== "object" || Array.isArray(row)) throw Error("record must be a JSON object at line " + (index + 1));

    const lineage = eventHashLineage(row);
    hashLineage[lineage]++;
    if (lineage === "UNVERIFIABLE_HASH") { rowDispositions.INVALID_HASH++; continue; }
    if (typeof row.category !== "string" || !row.category.trim() || row.category !== row.category.trim()) { rowDispositions.INVALID_CATEGORY++; continue; }

    let publishedNs;
    try { publishedNs = publishTimestampNs(row); }
    catch (error) {
      rowDispositions[/publication timestamp precision/.test(error.message) ? "MISSING_OR_UNSUPPORTED_PUBLISH_PRECISION" : "MISSING_OR_INVALID_PUBLISH_TIME"]++;
      continue;
    }

    let ingestion;
    try { ingestion = parseUtcTimestamp(row.ingestion_time); }
    catch { rowDispositions.INVALID_INGESTION_TIME++; continue; }
    if (ingestion.timestamp_ns < publishedNs) { rowDispositions.INGESTION_PRECEDES_PUBLICATION++; continue; }
    candidates.push({hash:row.hash,index,ingestedNs:ingestion.timestamp_ns,status:ingestion.timezone_status === "EXPLICIT_UTC_Z" ? "STRICT_UTC_Z" : "LEGACY_UTC_NAIVE_ASSUMED"});
  }

  candidates.sort((a,b) => a.ingestedNs < b.ingestedNs ? -1 : a.ingestedNs > b.ingestedNs ? 1 : a.index - b.index);
  const seen = new Set();
  for (const row of candidates) {
    if (seen.has(row.hash)) rowDispositions.DUPLICATE_HASH++;
    else {
      seen.add(row.hash);
      rowDispositions[row.status]++;
    }
  }
  const dispositionTotal = Object.values(rowDispositions).reduce((sum,value) => sum + value,0n);
  if (dispositionTotal !== rowCount) throw Error("row provenance dispositions do not reconcile to input rows");
  const prefix = snapshotPrefix(text,rowCount.toString());
  const body = {
    schema:"uho.news-provenance-audit.v1",
    claim_scope:"RECORDED_EVENT_TIMESTAMP_AND_HASH_LINEAGE_ONLY",
    attestation:"FIELD_FORMAT_AND_KNOWN_LOCAL_HASH_FORMULA_REPLAY_ONLY",
    row_count_integer:rowCount.toString(),
    row_disposition_counts_integer:Object.fromEntries(REASONS.map(reason => [reason,rowDispositions[reason].toString()])),
    hash_lineage_counts_integer:Object.fromEntries(Object.keys(hashLineage).sort().map(label => [label,hashLineage[label].toString()])),
    input_prefix_rows_integer:rowCount.toString(),
    input_prefix_sha256:sha256(prefix),
    producer_source_sha256s:producerSourceHashes,
    evaluator_source_sha256:sha256(sourceCode()),
    runner_source_sha256:sha256(runnerSource)
  };
  return {...body,certificate_sha256:digestObject(body)};
}

export function verifyUhoNewsProvenanceAudit(certificate, rawText, runnerSource = "", producerSources = {}) {
  try {
    if (!certificate || typeof certificate !== "object" || Array.isArray(certificate)) return false;
    if (certificate.schema !== "uho.news-provenance-audit.v1") return false;
    if (typeof certificate.input_prefix_rows_integer !== "string" || typeof certificate.input_prefix_sha256 !== "string" || !HASH64.test(certificate.input_prefix_sha256)) return false;
    const prefix = snapshotPrefix(rawText,certificate.input_prefix_rows_integer);
    if (sha256(prefix) !== certificate.input_prefix_sha256) return false;
    return canonical(auditUhoNewsProvenance(prefix,runnerSource,producerSources)) === canonical(certificate);
  } catch { return false; }
}
