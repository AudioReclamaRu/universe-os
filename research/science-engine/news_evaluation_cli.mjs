import assert from "node:assert/strict";
import {mkdtempSync,readFileSync,rmdirSync,unlinkSync,writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {
  createUhoVolumeEvaluationCertificate,
  createUhoVolumeForecast,
  verifyUhoVolumeEvaluationCertificate,
  verifyUhoVolumeForecast
} from "./news_evaluation.mjs";

const categories = ["a", "b", "other"];
let sequence = 0;

function event(category, day, options = {}) {
  sequence++;
  const published = Date.parse((options.publishedAt ?? `${day}T12:00:00Z`));
  return {
    id: `synthetic-${sequence}`,
    hash: options.hash ?? sequence.toString(16).padStart(32, "0"),
    title: "Synthetic private title",
    category,
    date: day,
    timestamp: published,
    event_time: published,
    source_publish_time: published,
    ingestion_time: options.ingestedAt ?? `${day}T12:05:00Z`,
    source: "Synthetic publisher",
    source_url: "https://example.invalid/feed.xml",
    relevance: 1,
    sentiment: "neutral",
    mentions_per_day: 1,
    summary: "Synthetic private summary",
    detected_at: options.ingestedAt ?? `${day}T12:05:00Z`,
    processed: true
  };
}

function fixtureRows() {
  const rows = [];
  const a = [1, 2, 3, 4, 5, 6, 7];
  const b = [0, 1, 0, 1, 0, 1, 0];
  for (let offset = 0; offset < 7; offset++) {
    const day = `2026-01-${String(offset + 1).padStart(2, "0")}`;
    for (let i = 0; i < a[offset]; i++) rows.push(event("a", day));
    for (let i = 0; i < b[offset]; i++) rows.push(event("b", day));
  }
  // This late arrival was not available at the Jan 8 forecast origin.
  rows.push(event("a", "2026-01-07", {ingestedAt:"2026-01-08T00:00:01Z"}));
  rows.push(event("a", "2026-01-08"));
  rows.push(event("a", "2026-01-08"));
  rows.push(event("b", "2026-01-08"));
  // A later duplicate must not inflate the recorded-event count.
  rows.push(event("a", "2026-01-01", {
    hash: rows[0].hash,
    ingestedAt: "2026-01-02T00:00:00Z"
  }));
  // Date-only legacy records cannot enter an exact-time forecast.
  rows.push({...event("a", "2026-01-08"), source_publish_time:null});
  return rows;
}

function jsonl(rows) {
  return rows.map(row => JSON.stringify(row)).join("\n") + "\n";
}

function assertNoFractionalNumbers(value) {
  if (typeof value === "number") assert(Number.isSafeInteger(value), "only safe integer JSON numbers are allowed");
  if (Array.isArray(value)) return value.forEach(assertNoFractionalNumbers);
  if (value && typeof value === "object") return Object.values(value).forEach(assertNoFractionalNumbers);
}

function run() {
  const source = jsonl(fixtureRows());
  const producer = "synthetic-uho-producer-v1";
  const options = {
    startDay:"2026-01-08",
    endDay:"2026-01-08",
    asOf:"2026-01-10T00:00:00Z",
    categories,
    historyDays:7
  };

  const certificate = createUhoVolumeEvaluationCertificate(source, producer, options);
  assert.equal(certificate.schema, "uho.volume-evaluation-certificate.v1");
  assert.equal(certificate.claim_scope, "RECORDED_FEED_VOLUME_ONLY");
  assert.equal(certificate.result.cell_count_integer, "3");
  assert.equal(certificate.result.input_audit.duplicate_hash_rows_integer, "1");
  assert.equal(certificate.result.input_audit.excluded_missing_publish_time_integer, "1");
  assert.equal(certificate.result.models.seasonal_lag_7.absolute_error_sum_scaled, "2000");
  assert.equal(certificate.result.models.trailing_mean_7.absolute_error_sum_scaled, "2571");
  assert.equal(verifyUhoVolumeEvaluationCertificate(certificate, source, producer), true);
  assertNoFractionalNumbers(certificate);
  assert(!JSON.stringify(certificate).includes("Synthetic private title"));
  assert(!JSON.stringify(certificate).includes("Synthetic private summary"));

  const changedScore = structuredClone(certificate);
  changedScore.result.models.seasonal_lag_7.absolute_error_sum_scaled = "2999";
  assert.equal(verifyUhoVolumeEvaluationCertificate(changedScore, source, producer), false);
  const appendedSource = source + JSON.stringify(event("a", "2026-01-09")) + "\n";
  assert.equal(verifyUhoVolumeEvaluationCertificate(certificate, appendedSource, producer), true);
  assert.equal(verifyUhoVolumeEvaluationCertificate(certificate, source.replace("Synthetic private title", "Changed synthetic title"), producer), false);

  const incomplete = {...options, asOf:"2026-01-08T23:59:59Z"};
  assert.throws(
    () => createUhoVolumeEvaluationCertificate(source, producer, incomplete),
    /complete outcome window/i
  );
  assert.throws(
    () => createUhoVolumeEvaluationCertificate(source, producer, {...options,categories:["a","a"]}),
    /duplicate category/i
  );
  assert.throws(
    () => createUhoVolumeEvaluationCertificate(source, producer, {...options,asOf:"2026-01-10T00:00:00"}),
    /ISO UTC/i
  );

  const forecast = createUhoVolumeForecast(source, producer, {
    asOf:"2026-01-08T10:00:00Z",
    startDay:"2026-01-09",
    endDay:"2026-01-10",
    categories,
    historyDays:7
  });
  assert.equal(forecast.schema, "uho.volume-forecast.v1");
  assert.equal(forecast.predictions[0].counts.find(x => x.category === "a").value_integer, "4000");
  assert.equal(forecast.predictions[0].counts.find(x => x.category === "b").value_integer, "429");
  assert.equal(forecast.predictions[1].counts.find(x => x.category === "a").value_integer, "4000");
  assert.equal(forecast.outcome_status, "PENDING");
  assert.equal(verifyUhoVolumeForecast(forecast, source, producer), true);
  assert.equal(verifyUhoVolumeForecast(forecast, appendedSource, producer), true);
  assert(!JSON.stringify(forecast).includes("actual_count"));
  assert(!JSON.stringify(forecast).includes("Synthetic private title"));

  const changedForecast = structuredClone(forecast);
  changedForecast.predictions[0].counts[0].value_integer = "4001";
  assert.equal(verifyUhoVolumeForecast(changedForecast, source, producer), false);

  const temp = mkdtempSync(join(tmpdir(), "uho-volume-"));
  const eventPath = join(temp, "events.jsonl");
  const producerPath = join(temp, "producer.py");
  const certificatePath = join(temp, "evaluation.json");
  const cliPath = fileURLToPath(import.meta.url);
  try {
    writeFileSync(eventPath, source, "utf8");
    writeFileSync(producerPath, producer, "utf8");
    const stdout = execFileSync(process.execPath, [
      cliPath,"evaluate",eventPath,options.startDay,options.endDay,options.asOf,categories.join(","),producerPath,certificatePath
    ], {encoding:"utf8"});
    const cliCertificate = JSON.parse(stdout);
    assert.equal(cliCertificate.result.models.seasonal_lag_7.absolute_error_sum_scaled, "2000");
    assert(!stdout.includes("Synthetic private title"));
    assert.equal(execFileSync(process.execPath, [cliPath,"verify-evaluation",eventPath,producerPath,certificatePath], {encoding:"utf8"}).trim(), "PASS");
  } finally {
    for (const path of [eventPath,producerPath,certificatePath]) {
      try { unlinkSync(path); } catch {}
    }
    rmdirSync(temp);
  }
  console.log("UHO temporal forecast evaluation: 29 checks passed");
}

const command = process.argv[2];
if (command === "test") {
  run();
} else if (command === "evaluate" || command === "forecast") {
  if (process.argv.length < 9) throw Error(`usage: node news_evaluation_cli.mjs ${command} EVENTS.jsonl START_DAY END_DAY AS_OF_UTC CATEGORIES_CSV PRODUCER_SOURCE [OUTPUT.json]`);
  const [, , , eventsPath, startDay, endDay, asOf, categoriesCsv, producerPath, outputPath] = process.argv;
  const raw = readFileSync(eventsPath, "utf8");
  const producer = readFileSync(producerPath, "utf8");
  const runner = readFileSync(new URL(import.meta.url), "utf8");
  const options = {startDay,endDay,asOf,categories:categoriesCsv.split(","),historyDays:7,scaleInteger:"1000"};
  const artifact = command === "evaluate"
    ? createUhoVolumeEvaluationCertificate(raw, producer, options, runner)
    : createUhoVolumeForecast(raw, producer, options, runner);
  const serialized = JSON.stringify(artifact, null, 2) + "\n";
  if (outputPath) writeFileSync(outputPath, serialized, "utf8");
  process.stdout.write(serialized);
} else if (command === "verify-evaluation" || command === "verify-forecast") {
  if (process.argv.length !== 6) throw Error(`usage: node news_evaluation_cli.mjs ${command} EVENTS.jsonl PRODUCER_SOURCE CERTIFICATE.json`);
  const raw = readFileSync(process.argv[3], "utf8");
  const producer = readFileSync(process.argv[4], "utf8");
  const runner = readFileSync(new URL(import.meta.url), "utf8");
  const certificate = JSON.parse(readFileSync(process.argv[5], "utf8"));
  const valid = command === "verify-evaluation"
    ? verifyUhoVolumeEvaluationCertificate(certificate, raw, producer, runner)
    : verifyUhoVolumeForecast(certificate, raw, producer, runner);
  process.stdout.write(valid ? "PASS\n" : "FAIL\n");
  process.exitCode = valid ? 0 : 1;
} else {
  console.log("usage: node research/science-engine/news_evaluation_cli.mjs test | evaluate EVENTS.jsonl START_DAY END_DAY AS_OF_UTC CATEGORIES_CSV PRODUCER_SOURCE [OUTPUT.json] | forecast EVENTS.jsonl START_DAY END_DAY AS_OF_UTC CATEGORIES_CSV PRODUCER_SOURCE [OUTPUT.json] | verify-evaluation EVENTS.jsonl PRODUCER_SOURCE CERTIFICATE.json | verify-forecast EVENTS.jsonl PRODUCER_SOURCE FORECAST.json");
  process.exitCode = 2;
}
