import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {basename,dirname} from "node:path";
import {execFileSync} from "node:child_process";
import {mkdirSync,mkdtempSync,readFileSync,rmdirSync,unlinkSync,writeFileSync} from "node:fs";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {createUhoScannerHealthCertificate,verifyUhoScannerHealthCertificate} from "./scanner_health.mjs";

function normalizedHash(text) {
  return createHash("sha256").update(text.replace(/\r\n/g, "\n"), "utf8").digest("hex");
}

function attempt(url, outcome, status, parsed, options = {}) {
  return {
    feed_url_sha256:normalizedHash(url),
    outcome,
    http_status_integer:status === null ? null : String(status),
    parsed_entry_count_integer:String(parsed),
    parse_warning:options.parseWarning ?? false,
    processing_warning:options.processingWarning ?? false,
    error_kind:options.errorKind ?? null
  };
}

function healthRecord(cycleId, source, feedResults, expectedFeedCount, options = {}) {
  const successful = feedResults.filter(row => row.outcome === "HTTP_OK");
  const failed = feedResults.filter(row => row.outcome === "HTTP_FAIL");
  const parseWarnings = successful.filter(row => row.parse_warning).length;
  const processingWarnings = successful.filter(row => row.processing_warning).length;
  const candidates = options.candidates ?? 0;
  const inserted = options.inserted ?? 0;
  const sourceState = expectedFeedCount > 0 && feedResults.length === expectedFeedCount && successful.length === expectedFeedCount && parseWarnings === 0 && processingWarnings === 0
    ? "COMPLETE"
    : successful.length > 0 ? "PARTIAL" : "FAILED";
  const eventWriteState = candidates === 0 ? "NO_CANDIDATES" : inserted === candidates ? "COMPLETE" : inserted === 0 ? "FAILED" : "PARTIAL";
  return {
    schema:"uho.scanner-health.v2",
    scan_cycle_id:cycleId,
    process_id_integer:"10",
    source,
    started_at_utc:"2026-12-12T10:00:00Z",
    completed_at_utc:"2026-12-12T10:00:01Z",
    source_state:sourceState,
    expected_feed_count_integer:String(expectedFeedCount),
    attempted_feed_count_integer:String(feedResults.length),
    unattempted_feed_count_integer:String(expectedFeedCount - feedResults.length),
    successful_feed_count_integer:String(successful.length),
    failed_feed_count_integer:String(failed.length),
    parse_warning_count_integer:String(parseWarnings),
    processing_warning_count_integer:String(processingWarnings),
    parsed_entry_count_integer:String(feedResults.reduce((sum,row) => sum + Number(row.parsed_entry_count_integer), 0)),
    candidate_event_count_integer:String(candidates),
    inserted_event_count_integer:String(inserted),
    event_write_state:eventWriteState,
    feed_results:feedResults,
    upstream_attestation:"HTTP_AND_FEED_PARSER_STATUS_ONLY"
  };
}

function assertNoFractionalNumbers(value) {
  if (typeof value === "number") assert(Number.isSafeInteger(value), "only safe integer JSON numbers are allowed");
  if (Array.isArray(value)) return value.forEach(assertNoFractionalNumbers);
  if (value && typeof value === "object") return Object.values(value).forEach(assertNoFractionalNumbers);
}

function runTests() {
  const cycleId = "00000000000000000000000000000010";
  const rows = [
    {schema:"uho.scanner-health.v1", timestamp:"2026-12-12T09:00:00", source:"legacy", events_found:0, success:true},
    healthRecord(cycleId,"source-a",[
      attempt("https://feed.example/a.xml","HTTP_OK",200,3),
      attempt("https://feed.example/b.xml","HTTP_FAIL",429,0,{errorKind:"http_429"})
    ],2,{candidates:1,inserted:1}),
    healthRecord(cycleId,"source-b",[
      attempt("https://feed.example/c.xml","HTTP_OK",200,2)
    ],1)
  ];
  const raw = rows.map(row => JSON.stringify(row)).join("\n") + "\n";
  const producer = {"real_scanner.py":normalizedHash("scanner fixture"),"scanner_scheduler.py":normalizedHash("scheduler fixture")};
  const runner = "synthetic runner";
  const certificate = createUhoScannerHealthCertificate(raw,cycleId,["source-a","source-b"],producer,runner);
  assert.equal(certificate.schema,"uho.scanner-health-certificate.v1");
  assert.equal(certificate.claim_scope,"SCANNER_CYCLE_COVERAGE_ONLY");
  assert.equal(certificate.source_state_counts_integer.PARTIAL,"1");
  assert.equal(certificate.feed_totals_integer.expected_integer,"3");
  assert.equal(certificate.feed_totals_integer.attempted_integer,"3");
  assert.equal(certificate.feed_totals_integer.successful_integer,"2");
  assert.equal(certificate.feed_totals_integer.failed_integer,"1");
  assert.equal(verifyUhoScannerHealthCertificate(certificate,raw,producer,runner),true);
  assertNoFractionalNumbers(certificate);
  assert(!JSON.stringify(certificate).includes("https://feed.example"));
  assert(!JSON.stringify(certificate).includes("title"));

  const appended = raw + JSON.stringify({schema:"uho.scanner-health.v1",source:"later"}) + "\n";
  assert.equal(verifyUhoScannerHealthCertificate(certificate,appended,producer,runner),true);
  const tampered = raw.replace('"source_state":"PARTIAL"','"source_state":"COMPLETE"');
  assert.equal(verifyUhoScannerHealthCertificate(certificate,tampered,producer,runner),false);
  assert.equal(verifyUhoScannerHealthCertificate(certificate,raw,{...producer,"real_scanner.py":normalizedHash("changed")},runner),false);
  assert.throws(() => createUhoScannerHealthCertificate(raw,cycleId,["source-b","source-a"],producer,runner),/expected order/i);
  const malformed = structuredClone(rows[1]);
  malformed.successful_feed_count_integer = "2";
  assert.throws(() => createUhoScannerHealthCertificate(
    [rows[0],malformed,rows[2]].map(row => JSON.stringify(row)).join("\n") + "\n",
    cycleId,["source-a","source-b"],producer,runner
  ),/totals do not reconcile/i);
  const privateField = structuredClone(rows[1]);
  privateField.feed_results[0].article_url = "https://private.example/story";
  assert.throws(() => createUhoScannerHealthCertificate(
    [rows[0],privateField,rows[2]].map(row => JSON.stringify(row)).join("\n") + "\n",
    cycleId,["source-a","source-b"],producer,runner
  ),/prohibited private field/i);
  const invalidDate = structuredClone(rows[1]);
  invalidDate.started_at_utc = "2026-02-31T10:00:00Z";
  assert.throws(() => createUhoScannerHealthCertificate(
    [rows[0],invalidDate,rows[2]].map(row => JSON.stringify(row)).join("\n") + "\n",
    cycleId,["source-a","source-b"],producer,runner
  ),/invalid/i);
  const subMillisecondOrder = structuredClone(rows[1]);
  subMillisecondOrder.started_at_utc = "2026-12-12T10:00:00.0000002Z";
  subMillisecondOrder.completed_at_utc = "2026-12-12T10:00:00.0000001Z";
  assert.throws(() => createUhoScannerHealthCertificate(
    [rows[0],subMillisecondOrder,rows[2]].map(row => JSON.stringify(row)).join("\n") + "\n",
    cycleId,["source-a","source-b"],producer,runner
  ),/precedes/i);

  const temp = mkdtempSync(join(tmpdir(),"uho-health-"));
  const logPath = join(temp,"scan_log.jsonl");
  const producerPath = join(temp,"scanner.py");
  const certPath = join(temp,"health-certificate.json");
  const cliPath = fileURLToPath(import.meta.url);
  try {
    writeFileSync(logPath,raw,"utf8");
    writeFileSync(producerPath,"synthetic scanner source\n","utf8");
    const stdout = execFileSync(process.execPath,[cliPath,"certify",logPath,cycleId,"source-a,source-b",producerPath,certPath],{encoding:"utf8"});
    const cliCertificate = JSON.parse(readFileSync(certPath,"utf8"));
    assert.equal(cliCertificate.feed_totals_integer.parsedEntries_integer,"5");
    assert(!stdout.includes("https://feed.example"));
    assert.equal(execFileSync(process.execPath,[cliPath,"verify",logPath,certPath,producerPath],{encoding:"utf8"}).trim(),"PASS");
  } finally {
    for (const path of [logPath,producerPath,certPath]) {
      try { unlinkSync(path); } catch {}
    }
    rmdirSync(temp);
  }
  console.log("UHO scanner-health certificates: synthetic replay and tamper checks passed");
}

function producerHashes(paths) {
  const hashes = {};
  for (const path of paths) {
    const name = basename(path);
    if (hashes[name]) throw Error("producer source basenames must be unique");
    hashes[name] = normalizedHash(readFileSync(path,"utf8"));
  }
  return hashes;
}

const args = process.argv.slice(2);
const command = args[0];
if (command === "test") {
  runTests();
} else if (command === "certify") {
  if (args.length < 6) throw Error("usage: node scanner_health_cli.mjs certify SCAN_LOG.jsonl CYCLE_ID EXPECTED_SOURCES_CSV PRODUCER.py... CERTIFICATE.json");
  const [,logPath,cycleId,sourcesCsv,...paths] = args;
  const outputPath = paths.pop();
  const codePaths = paths;
  const raw = readFileSync(logPath,"utf8");
  const runner = readFileSync(fileURLToPath(import.meta.url),"utf8");
  const certificate = createUhoScannerHealthCertificate(raw,cycleId,sourcesCsv.split(","),producerHashes(codePaths),runner);
  mkdirSync(dirname(outputPath),{recursive:true});
  writeFileSync(outputPath,JSON.stringify(certificate,null,2)+"\n","utf8");
  process.stdout.write(JSON.stringify({schema:certificate.schema,scan_cycle_id:cycleId,certificate_sha256:certificate.certificate_sha256})+"\n");
} else if (command === "verify") {
  if (args.length < 4) throw Error("usage: node scanner_health_cli.mjs verify SCAN_LOG.jsonl CERTIFICATE.json PRODUCER.py...");
  const [,logPath,certificatePath,...codePaths] = args;
  const raw = readFileSync(logPath,"utf8");
  const runner = readFileSync(fileURLToPath(import.meta.url),"utf8");
  const certificate = JSON.parse(readFileSync(certificatePath,"utf8"));
  const valid = verifyUhoScannerHealthCertificate(certificate,raw,producerHashes(codePaths),runner);
  process.stdout.write(valid ? "PASS\n" : "FAIL\n");
  process.exitCode = valid ? 0 : 1;
} else {
  console.log("usage: node research/science-engine/scanner_health_cli.mjs test | certify SCAN_LOG.jsonl CYCLE_ID EXPECTED_SOURCES_CSV PRODUCER.py... CERTIFICATE.json | verify SCAN_LOG.jsonl CERTIFICATE.json PRODUCER.py...");
  process.exitCode = 2;
}

