import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createScienceEnvelope,adaptAstraeaReceipt,captureUhoForecast,verifyScienceEnvelope,verifyUhoForecastBatch} from "./starship.mjs";
import {createReceipt} from "./adapters/astraea_receipt.mjs";

const HEX = "a".repeat(64);
const uhoFixture = {
  generated:"2026-12-12T10:20:30.123456",
  events:[{
    id:"build_synthetic_001",
    title:"Synthetic private title",
    category:"science",
    confidence:0.85,
    timing:"building",
    predicted_date:"2026-12-26",
    impact_window:"14 days",
    current_signal:0.001,
    predicted_signal:0.8,
    market_impact:"medium",
    crypto_relevance:0.4,
    lead_time_days:14,
    summary:"Synthetic private summary",
    triggers:["synthetic trigger"]
  }]
};

function assertNoJsonNumbers(value) {
  if (typeof value === "number") throw Error("numeric JSON value leaked");
  if (Array.isArray(value)) return value.forEach(assertNoJsonNumbers);
  if (value && typeof value === "object") return Object.values(value).forEach(assertNoJsonNumbers);
}

function run() {
  const raw = JSON.stringify(uhoFixture);
  const producer = "from datetime import datetime\nnow = datetime.utcnow()\n";
  const batch = captureUhoForecast(raw, producer);
  assert.equal(batch.schema,"universe.starship-batch.v1");
  assert.equal(batch.source_contour,"uho_planety");
  assert.equal(batch.candidate_count,"1");
  assert.equal(batch.envelopes.length,1);
  const candidate=batch.envelopes[0];
  assert.equal(candidate.state,"FORECAST_CANDIDATE");
  assert.equal(candidate.admission,"ASTRAEA_SHADOW_ONLY");
  assert.equal(candidate.evaluation_status,"UNSCORED");
  assert.equal(candidate.measurements.find(x=>x.name==="confidence")?.value_integer,"8500");
  assert.equal(candidate.measurements.find(x=>x.name==="current_signal")?.value_integer,"10");
  assert.equal(candidate.measurements.find(x=>x.name==="confidence")?.scale_integer,"10000");
  assert.equal(candidate.created_at_ns,"1797070830123456000");
  assert.equal(candidate.event_day_utc,"20813");
  assert(candidate.evaluation_blockers.includes("MISSING_OPERATIONAL_EVENT_CRITERION"));
  assert(candidate.evaluation_blockers.includes("MISSING_ORIGINAL_EVIDENCE_LOCATOR"));
  assert(!JSON.stringify(batch).includes("Synthetic private title"));
  assert(!JSON.stringify(batch).includes("Synthetic private summary"));
  assertNoJsonNumbers(batch);
  assert.equal(verifyUhoForecastBatch(batch,raw,producer),true);

  const altered=structuredClone(batch);
  altered.envelopes[0].measurements[0].value_integer="8499";
  assert.equal(verifyUhoForecastBatch(altered,raw,producer),false);
  assert.throws(()=>createScienceEnvelope({
    source_contour:"astraea",
    record_kind:"observation_receipt",
    created_at_ns:"10",
    source_artifact_sha256:HEX,
    payload_sha256:"b".repeat(64),
    subject_sha256:"c".repeat(64),
    parent_sha256:["d".repeat(64)],
    state:"OBSERVATION_RECEIPT",
    measurements:[{name:"bad",value_integer:1,scale_integer:"10",unit:"DIMENSIONLESS"}],
    admission:"RECEIPT_ONLY",
    upstream_attestation:"NOT_ATTESTED"
  }),/integer string/i);

  assert.throws(()=>captureUhoForecast(raw.replace("0.85","0.85001"),producer),/lossy/i);
  assert.throws(()=>captureUhoForecast(JSON.stringify({...uhoFixture,unexpected:true}),producer),/fields/i);
  assert.throws(()=>captureUhoForecast(raw.replace("2026-12-12T10:20:30.123456","2026-02-30T10:20:30.123456"),producer),/timestamp/i);

  const generic=createScienceEnvelope({
    source_contour:"astraea",
    record_kind:"observation_receipt",
    created_at_ns:"10",
    source_artifact_sha256:HEX,
    payload_sha256:"b".repeat(64),
    subject_sha256:"c".repeat(64),
    parent_sha256:["d".repeat(64)],
    state:"OBSERVATION_RECEIPT",
    measurements:[],
    admission:"RECEIPT_ONLY",
    upstream_attestation:"NOT_ATTESTED"
  });
  assert.equal(generic.schema,"universe.starship-envelope.v1");
  assertNoJsonNumbers(generic);
  assert.equal(verifyScienceEnvelope(generic),true);
  const changedGeneric={...generic,state:"TAMPERED"};
  assert.equal(verifyScienceEnvelope(changedGeneric),false);

  const receipt=createReceipt({
    slot:{timestamp_ns:"1730000000000000000",price_fp:"123456",qty:"2",side:"0",sequence_id:"7",flags:"0"},
    symbol:"SYNTHETIC",
    process_timestamp_ns:"1730000000000000001",
    decision_sequence:"8",
    feature_sha256:"e".repeat(64)
  });
  const linked=adaptAstraeaReceipt(receipt);
  assert.equal(linked.source_contour,"astraea");
  assert.equal(linked.state,"OBSERVATION_RECEIPT");
  assert.equal(linked.admission,"RECEIPT_ONLY");
  assert.equal(verifyScienceEnvelope(linked),true);
  assert(!JSON.stringify(linked).includes("SYNTHETIC"));
  assert(!JSON.stringify(linked).includes("123456"));
  assertNoJsonNumbers(linked);
  const tamperedReceipt={...receipt,feature_output_sha256:"f".repeat(64)};
  assert.throws(()=>adaptAstraeaReceipt(tamperedReceipt),/digest mismatch/i);
  const duplicate={...uhoFixture,events:[uhoFixture.events[0],uhoFixture.events[0]]};
  assert.throws(()=>captureUhoForecast(JSON.stringify(duplicate),producer),/duplicate/i);
  console.log("STARSHIP/UHO: 38 checks passed");
}

const command=process.argv[2];
if(command==="test")run();
else if(command==="capture") {
  if(process.argv.length!==5)throw Error("capture requires a Uho JSON snapshot and producer source path");
  const raw=readFileSync(process.argv[3],"utf8"),producer=readFileSync(process.argv[4],"utf8");
  process.stdout.write(JSON.stringify(captureUhoForecast(raw,producer))+"\n");
} else if(command==="verify") {
  if(process.argv.length!==6)throw Error("verify requires a Uho JSON snapshot, producer source path, and certificate path");
  const raw=readFileSync(process.argv[3],"utf8"),producer=readFileSync(process.argv[4],"utf8"),batch=JSON.parse(readFileSync(process.argv[5],"utf8"));
  const valid=verifyUhoForecastBatch(batch,raw,producer);
  process.stdout.write(valid?"PASS\n":"FAIL\n");
  process.exitCode=valid?0:1;
} else console.log("usage: node research/science-engine/starship_cli.mjs test|capture <uho_forecast.json> <news_forecast.py>|verify <uho_forecast.json> <news_forecast.py> <certificate.json>");
