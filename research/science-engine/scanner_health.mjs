import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";

const INTEGER = /^(0|[1-9][0-9]*)$/;
const HASH64 = /^[0-9a-f]{64}$/;
const SCAN_ID = /^[0-9a-f]{32}$/;
const ERROR_KINDS = new Set(["http_429", "timeout", "dns_or_conn", "other"]);
const SCAN_ERROR_KINDS = new Set(["unknown_source", "dispatch_error", "scanner_error"]);
const FORBIDDEN_KEYS = new Set(["feed_url", "article_url", "title", "summary", "description", "exception", "error"]);

function normalizedText(text) {
  if (typeof text !== "string") throw Error("text input required");
  return text.replace(/\r\n/g, "\n");
}

function sha256(text) {
  return createHash("sha256").update(normalizedText(text), "utf8").digest("hex");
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
  return createHash("sha256").update(canonical(value), "utf8").digest("hex");
}

function sourceCode() {
  return readFileSync(fileURLToPath(import.meta.url), "utf8");
}

function integerString(value, label) {
  if (typeof value !== "string" || !INTEGER.test(value)) throw Error(label + " must be a nonnegative integer string");
  return BigInt(value);
}

function utcTimestamp(value, label) {
  const match = typeof value === "string" && /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?Z$/.exec(value);
  if (!match) {
    throw Error(label + " must be an ISO UTC timestamp ending in Z");
  }
  const parsed = Date.parse(match[1] + "Z");
  if (!Number.isSafeInteger(parsed) || new Date(parsed).toISOString().slice(0,19) !== match[1]) throw Error(label + " is invalid");
  return BigInt(parsed) * 1000000n + BigInt((match[2] || "").padEnd(9,"0"));
}

function assertNoPrivateFields(value) {
  if (!value || typeof value !== "object") return;
  if (Array.isArray(value)) return value.forEach(assertNoPrivateFields);
  for (const [key, nested] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(key.toLowerCase())) throw Error("scanner-health record contains a prohibited private field");
    assertNoPrivateFields(nested);
  }
}

function validateFeedAttempt(attempt) {
  if (!attempt || typeof attempt !== "object" || Array.isArray(attempt)) throw Error("feed attempt must be an object");
  assertNoPrivateFields(attempt);
  if (typeof attempt.feed_url_sha256 !== "string" || !HASH64.test(attempt.feed_url_sha256)) throw Error("feed URL hash is invalid");
  if (!["HTTP_OK", "HTTP_FAIL"].includes(attempt.outcome)) throw Error("feed attempt outcome is invalid");
  const parsed = integerString(attempt.parsed_entry_count_integer, "parsed entry count");
  if (typeof attempt.parse_warning !== "boolean" || typeof attempt.processing_warning !== "boolean") throw Error("feed warning flags must be boolean");
  const statusText = attempt.http_status_integer;
  let status = null;
  if (statusText !== null) {
    status = integerString(statusText, "HTTP status");
    if (status < 100n || status > 599n) throw Error("HTTP status is outside the valid range");
  }
  if (attempt.outcome === "HTTP_OK" && (status === null || status < 200n || status > 299n)) throw Error("HTTP_OK requires a 2xx status");
  if (attempt.outcome === "HTTP_FAIL" && status !== null && status >= 200n && status <= 299n) throw Error("HTTP_FAIL cannot carry a 2xx status");
  if (attempt.outcome === "HTTP_FAIL" && parsed !== 0n) throw Error("failed HTTP attempt cannot have parsed entries");
  if (attempt.outcome === "HTTP_FAIL" && !ERROR_KINDS.has(attempt.error_kind)) throw Error("failed feed attempt requires a classified error kind");
  if (attempt.outcome === "HTTP_OK" && attempt.error_kind !== null) throw Error("successful feed attempt cannot carry a fetch error");
  return {parsed, status};
}

function validateHealthRecord(record, cycleId) {
  if (!record || typeof record !== "object" || Array.isArray(record)) throw Error("health record must be an object");
  assertNoPrivateFields(record);
  if (record.schema !== "uho.scanner-health.v2" || record.scan_cycle_id !== cycleId) throw Error("scanner-health schema or cycle ID mismatch");
  if (!SCAN_ID.test(record.scan_cycle_id)) throw Error("scan cycle ID is invalid");
  if (typeof record.source !== "string" || !record.source.trim() || record.source !== record.source.trim()) throw Error("source name is invalid");
  const startedNs = utcTimestamp(record.started_at_utc, "scan start");
  const completedNs = utcTimestamp(record.completed_at_utc, "scan completion");
  if (completedNs < startedNs) throw Error("scan completion precedes scan start");
  const processId = integerString(record.process_id_integer, "process ID");
  if (processId === 0n) throw Error("process ID must be positive");

  const expected = integerString(record.expected_feed_count_integer, "expected feed count");
  const attempted = integerString(record.attempted_feed_count_integer, "attempted feed count");
  const unattempted = integerString(record.unattempted_feed_count_integer, "unattempted feed count");
  const successCount = integerString(record.successful_feed_count_integer, "successful feed count");
  const failedCount = integerString(record.failed_feed_count_integer, "failed feed count");
  const parseWarnings = integerString(record.parse_warning_count_integer, "parse warning count");
  const processingWarnings = integerString(record.processing_warning_count_integer, "processing warning count");
  const parsedEntries = integerString(record.parsed_entry_count_integer, "parsed entry count");
  const candidates = integerString(record.candidate_event_count_integer, "candidate event count");
  const inserted = integerString(record.inserted_event_count_integer, "inserted event count");
  if (!Array.isArray(record.feed_results)) throw Error("feed_results must be an array");
  if (BigInt(record.feed_results.length) !== attempted || attempted + unattempted !== expected || successCount + failedCount !== attempted) {
    throw Error("feed attempt totals do not reconcile");
  }
  if (candidates > parsedEntries || inserted > candidates) throw Error("event counts exceed parser or candidate totals");

  let parsedTotal = 0n, successes = 0n, failures = 0n, parseWarningTotal = 0n, processingWarningTotal = 0n;
  const seenFeedHashes = new Set();
  for (const attempt of record.feed_results) {
    const result = validateFeedAttempt(attempt);
    if (seenFeedHashes.has(attempt.feed_url_sha256)) throw Error("duplicate feed hash in source scan");
    seenFeedHashes.add(attempt.feed_url_sha256);
    parsedTotal += result.parsed;
    if (attempt.outcome === "HTTP_OK") {
      successes++;
      if (attempt.parse_warning) parseWarningTotal++;
      if (attempt.processing_warning) processingWarningTotal++;
    } else failures++;
  }
  if (successes !== successCount || failures !== failedCount || parsedTotal !== parsedEntries || parseWarningTotal !== parseWarnings || processingWarningTotal !== processingWarnings) {
    throw Error("feed-level totals do not reconcile");
  }
  const expectedWriteState = candidates === 0n ? "NO_CANDIDATES" : inserted === candidates ? "COMPLETE" : inserted === 0n ? "FAILED" : "PARTIAL";
  if (record.event_write_state !== expectedWriteState) throw Error("event-write state does not reconcile");
  if (record.upstream_attestation !== "HTTP_AND_FEED_PARSER_STATUS_ONLY") throw Error("unexpected upstream attestation");
  const scanError = record.scan_error_kind ?? null;
  if (scanError !== null && !SCAN_ERROR_KINDS.has(scanError)) throw Error("scan error kind is invalid");
  const expectedState = expected > 0n && attempted === expected && successes === expected && parseWarnings === 0n && processingWarnings === 0n && scanError === null
    ? "COMPLETE"
    : successes > 0n ? "PARTIAL" : "FAILED";
  if (record.source_state !== expectedState) throw Error("source state does not reconcile");
  return {
    source:record.source,
    state:expectedState,
    expected,
    attempted,
    successCount,
    failedCount,
    parseWarnings,
    processingWarnings,
    parsedEntries,
    candidates,
    inserted,
    feedHashes:[...seenFeedHashes].sort()
  };
}

function snapshotPrefix(rawText, rowCountInteger) {
  if (typeof rowCountInteger !== "string" || !INTEGER.test(rowCountInteger)) throw Error("input prefix row count must be an integer string");
  const lines = normalizedText(rawText).split("\n").filter(line => line.trim());
  const rowCount = BigInt(rowCountInteger);
  if (rowCount > BigInt(lines.length)) throw Error("input log is shorter than the certified append-only prefix");
  const prefix = lines.slice(0, Number(rowCount));
  return prefix.length ? prefix.join("\n") + "\n" : "";
}

function cycleSummary(rawText, cycleId, expectedSources) {
  if (!SCAN_ID.test(cycleId)) throw Error("cycle ID must be 32 lowercase hexadecimal characters");
  if (!Array.isArray(expectedSources) || !expectedSources.length || expectedSources.some(value => typeof value !== "string" || !value.trim() || value !== value.trim())) {
    throw Error("explicit expected source list required");
  }
  if (new Set(expectedSources).size !== expectedSources.length) throw Error("duplicate expected source name");
  const lines = normalizedText(rawText).split("\n").filter(line => line.trim());
  const rows = [];
  for (const [index, rawLine] of lines.entries()) {
    let record;
    try { record = JSON.parse(rawLine); }
    catch { throw Error("invalid JSONL record at line " + (index + 1)); }
    if (record?.schema === "uho.scanner-health.v2" && record.scan_cycle_id === cycleId) rows.push(validateHealthRecord(record, cycleId));
  }
  if (rows.length !== expectedSources.length) throw Error("cycle source record count does not match expected list");
  const found = rows.map(row => row.source);
  if (found.some((source, index) => source !== expectedSources[index])) throw Error("cycle sources are duplicated, missing, or out of expected order");

  const states = {COMPLETE:0n, PARTIAL:0n, FAILED:0n};
  const totals = {expected:0n, attempted:0n, successful:0n, failed:0n, parseWarnings:0n, processingWarnings:0n, parsedEntries:0n, candidates:0n, inserted:0n};
  const feedHashes = [];
  for (const row of rows) {
    states[row.state]++;
    totals.expected += row.expected;
    totals.attempted += row.attempted;
    totals.successful += row.successCount;
    totals.failed += row.failedCount;
    totals.parseWarnings += row.parseWarnings;
    totals.processingWarnings += row.processingWarnings;
    totals.parsedEntries += row.parsedEntries;
    totals.candidates += row.candidates;
    totals.inserted += row.inserted;
    for (const hash of row.feedHashes) feedHashes.push({source:row.source, feed_url_sha256:hash});
  }
  return {rows,states,totals,feedHashes, inputRowsInteger:BigInt(lines.length).toString()};
}

function certificateBody(rawText, cycleId, expectedSources, producerCodeHashes, runnerSource) {
  if (!producerCodeHashes || typeof producerCodeHashes !== "object" || Array.isArray(producerCodeHashes)) throw Error("producer code hashes required");
  const names = Object.keys(producerCodeHashes).sort();
  if (!names.length || names.some(name => !name || typeof producerCodeHashes[name] !== "string" || !HASH64.test(producerCodeHashes[name]))) throw Error("producer source SHA-256 map is invalid");
  if (typeof runnerSource !== "string") throw Error("runner source must be text");
  const snapshot = snapshotPrefix(rawText, cycleSummary(rawText, cycleId, expectedSources).inputRowsInteger);
  const summary = cycleSummary(snapshot, cycleId, expectedSources);
  const stateCounts = Object.fromEntries(Object.entries(summary.states).map(([key,value]) => [key,value.toString()]));
  return {
    schema:"uho.scanner-health-certificate.v1",
    claim_scope:"SCANNER_CYCLE_COVERAGE_ONLY",
    attestation:"HTTP_AND_FEED_PARSER_STATUS_ONLY",
    scan_cycle_id:cycleId,
    source_names:expectedSources,
    source_record_count_integer:String(summary.rows.length),
    source_state_counts_integer:stateCounts,
    feed_totals_integer:Object.fromEntries(Object.entries(summary.totals).map(([key,value]) => [key + "_integer",value.toString()])),
    feed_hashes_sha256:digestObject(summary.feedHashes),
    input_sha256:sha256(snapshot),
    input_prefix_rows_integer:summary.inputRowsInteger,
    producer_source_sha256:Object.fromEntries(names.map(name => [name,producerCodeHashes[name]])),
    evaluator_source_sha256:sha256(sourceCode()),
    runner_source_sha256:sha256(runnerSource)
  };
}

export function createUhoScannerHealthCertificate(rawText, cycleId, expectedSources, producerCodeHashes, runnerSource = "") {
  const body = certificateBody(rawText, cycleId, expectedSources, producerCodeHashes, runnerSource);
  return {...body,certificate_sha256:digestObject(body)};
}

export function verifyUhoScannerHealthCertificate(certificate, rawText, producerCodeHashes, runnerSource = "") {
  try {
    if (!certificate || typeof certificate !== "object" || Array.isArray(certificate)) return false;
    const {certificate_sha256,...body} = certificate;
    if (typeof certificate_sha256 !== "string" || digestObject(body) !== certificate_sha256) return false;
    if (certificate.schema !== "uho.scanner-health-certificate.v1") return false;
    const replay = createUhoScannerHealthCertificate(
      snapshotPrefix(rawText, certificate.input_prefix_rows_integer),
      certificate.scan_cycle_id,
      certificate.source_names,
      producerCodeHashes,
      runnerSource
    );
    return canonical(replay) === canonical(certificate);
  } catch { return false; }
}

