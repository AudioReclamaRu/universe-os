import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {mkdtempSync,readFileSync,rmdirSync,unlinkSync,writeFileSync} from "node:fs";
import {execFileSync} from "node:child_process";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {
  aggregateSpecificNewsScores,
  createSpecificNewsForecast,
  createSpecificNewsScore,
  verifySpecificNewsForecast,
  verifySpecificNewsScore,
  verifySpecificNewsScoreAggregate
} from "./specific_news.mjs";

function forecastInput(id, probability = "6500") {
  return {
    id,
    classification:"EXPECTED_FOLLOW_UP_NOT_UNEXPECTED_NEWS",
    claim:"Synthetic organization publishes a qualifying follow-up by the fixed deadline.",
    positive_outcome_rule:"PASS only when the synthetic official channel publishes a dated update satisfying the declared content criteria.",
    negative_outcome_rule:"FAIL when the monitored official channels show no qualifying update by the deadline.",
    indeterminate_rule:"INDETERMINATE when the official channels cannot be checked through the full outcome window.",
    registered_at_utc:"2026-01-08T10:00:00Z",
    resolution_deadline_utc:"2026-01-15T00:00:00Z",
    probability_integer:probability,
    probability_scale_integer:"10000",
    probability_method:"SYNTHETIC_UNCALIBRATED_HEURISTIC",
    reference_probability_integer:"5000",
    reference_method:"NEUTRAL_5000_NO_VALIDATED_BASE_RATE",
    source_refs:[{
      role:"SYNTHETIC_TRIGGER_SOURCE",
      url:`https://${id}.example.invalid/trigger`,
      retrieved_at_utc:"2026-01-08T09:00:00Z",
      locator_status:"SYNTHETIC_ONLY",
      content_sha256:"a".repeat(64),
      content_hash_scope:"EXTRACTED_TEXT_UTF8_BYTES"
    }]
  };
}

function outcome(forecastId, result) {
  return {
    schema:"uho.specific-news-outcome.v1",
    forecast_id:forecastId,
    observed_at_utc:"2026-01-15T00:00:00Z",
    outcome_integer:result,
    adjudication:"SYNTHETIC_REVIEWED_SOURCE_LOCATOR",
    evidence_url:result === "INDETERMINATE" ? null : "https://example.invalid/resolution",
    evidence_sha256:result === "INDETERMINATE" ? null : "b".repeat(64)
  };
}

function json(value) { return JSON.stringify(value) + "\n"; }

function canonicalForTest(value) {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return "[" + value.map(canonicalForTest).join(",") + "]";
  if (value && typeof value === "object") return "{" + Object.keys(value).sort().map(key => JSON.stringify(key) + ":" + canonicalForTest(value[key])).join(",") + "}";
  throw Error("unsupported synthetic test value");
}

function resignForTest(value, hashField) {
  const body = structuredClone(value);
  delete body[hashField];
  return {...body,[hashField]:createHash("sha256").update(canonicalForTest(body),"utf8").digest("hex")};
}

function assertIntegerOnly(value) {
  if (typeof value === "number") assert(Number.isSafeInteger(value), "only safe integer JSON numbers are allowed");
  if (Array.isArray(value)) return value.forEach(assertIntegerOnly);
  if (value && typeof value === "object") {
    for (const [key,nested] of Object.entries(value)) {
      if (key.endsWith("_integer")) {
        assert.equal(typeof nested,"string",`${key} must be an integer string`);
        assert.match(nested,/^(0|[1-9][0-9]*)$/,`${key} must be whole and nonnegative`);
      }
      assertIntegerOnly(nested);
    }
  }
}

function runTests() {
  const runnerSource = readFileSync(new URL(import.meta.url),"utf8");
  const firstInput = forecastInput("synthetic-follow-up-positive");
  const positiveForecast = createSpecificNewsForecast(firstInput,runnerSource);
  assert.equal(positiveForecast.schema,"uho.specific-news-forecast.v1");
  assert.equal(positiveForecast.probability_scale_integer,"10000");
  assert.equal(verifySpecificNewsForecast(positiveForecast,runnerSource),true);
  assertIntegerOnly(positiveForecast);
  assert.equal(positiveForecast.calibration_status,"UNTESTED");
  assert.throws(() => createSpecificNewsForecast({...firstInput,source_refs:[{...firstInput.source_refs[0],content_sha256:null}]},runnerSource),/NOT_CAPTURED hash scope/i);

  const positiveOutcome = outcome(firstInput.id,"1");
  const positiveScore = createSpecificNewsScore(positiveForecast,positiveOutcome,runnerSource);
  assert.equal(positiveScore.brier_squared_error_integer,"12250000");
  assert.equal(positiveScore.reference_brier_squared_error_integer,"25000000");
  assert.equal(positiveScore.forecast_beats_reference,true);
  assert.equal(verifySpecificNewsScore(positiveScore,positiveForecast,positiveOutcome,runnerSource),true);
  assertIntegerOnly(positiveScore);

  const secondInput = forecastInput("synthetic-follow-up-negative");
  const negativeForecast = createSpecificNewsForecast(secondInput,runnerSource);
  const negativeOutcome = outcome(secondInput.id,"0");
  const negativeScore = createSpecificNewsScore(negativeForecast,negativeOutcome,runnerSource);
  assert.equal(negativeScore.brier_squared_error_integer,"42250000");
  assert.equal(negativeScore.reference_brier_squared_error_integer,"25000000");
  assert.equal(negativeScore.forecast_beats_reference,false);
  const aggregate = aggregateSpecificNewsScores([positiveScore,negativeScore]);
  assert.equal(aggregate.resolved_forecast_count_integer,"2");
  assert.equal(aggregate.forecast_brier_loss_sum_integer,"54500000");
  assert.equal(aggregate.reference_brier_loss_sum_integer,"50000000");
  assert.equal(aggregate.forecast_beats_reference,false);
  assertIntegerOnly(aggregate);
  const fabricatedScore = structuredClone(positiveScore);
  fabricatedScore.brier_squared_error_integer = "1";
  assert.throws(() => aggregateSpecificNewsScores([resignForTest(fabricatedScore,"score_sha256")]),/arithmetic does not replay/i);

  const indeterminateOutcome = outcome(firstInput.id,"INDETERMINATE");
  const indeterminateScore = createSpecificNewsScore(positiveForecast,indeterminateOutcome,runnerSource);
  assert.equal(indeterminateScore.score_status,"INDETERMINATE");
  assert.equal(indeterminateScore.brier_squared_error_integer,null);
  assert.throws(
    () => createSpecificNewsScore(positiveForecast,{...positiveOutcome,observed_at_utc:"2026-01-14T23:59:59Z"},runnerSource),
    /before the registered deadline/i
  );
  const tampered = structuredClone(positiveForecast);
  tampered.probability_integer = "6501";
  assert.equal(verifySpecificNewsForecast(tampered,runnerSource),false);
  const tamperedScore = structuredClone(positiveScore);
  tamperedScore.brier_squared_error_integer = "1";
  assert.equal(verifySpecificNewsScore(tamperedScore,positiveForecast,positiveOutcome,runnerSource),false);

  const temp = mkdtempSync(join(tmpdir(),"uho-specific-news-"));
  const inputPath = join(temp,"input.json");
  const forecastPath = join(temp,"forecast.json");
  const outcomePath = join(temp,"outcome.json");
  const scorePath = join(temp,"score.json");
  const secondInputPath = join(temp,"second-input.json");
  const secondForecastPath = join(temp,"second-forecast.json");
  const secondOutcomePath = join(temp,"second-outcome.json");
  const secondScorePath = join(temp,"second-score.json");
  const aggregateInput = join(temp,"scores.jsonl");
  const aggregatePath = join(temp,"aggregate.json");
  const cli = fileURLToPath(import.meta.url);
  try {
    writeFileSync(inputPath,json(firstInput),"utf8");
    writeFileSync(outcomePath,json(positiveOutcome),"utf8");
    writeFileSync(secondInputPath,json(secondInput),"utf8");
    writeFileSync(secondOutcomePath,json(negativeOutcome),"utf8");
    const forecastSummary = JSON.parse(execFileSync(process.execPath,[cli,"forecast",inputPath,forecastPath],{encoding:"utf8"}));
    const cliForecast=JSON.parse(readFileSync(forecastPath,"utf8"));
    assert.equal(forecastSummary.forecast_sha256,cliForecast.forecast_sha256);
    assert.equal(execFileSync(process.execPath,[cli,"verify-forecast",forecastPath],{encoding:"utf8"}).trim(),"PASS");
    const scoreSummary = JSON.parse(execFileSync(process.execPath,[cli,"score",forecastPath,outcomePath,scorePath],{encoding:"utf8"}));
    const cliScore=JSON.parse(readFileSync(scorePath,"utf8"));
    assert.equal(cliScore.forecast_sha256,cliForecast.forecast_sha256);
    assert.equal(scoreSummary.score_sha256,cliScore.score_sha256);
    assert.equal(execFileSync(process.execPath,[cli,"verify-score",forecastPath,outcomePath,scorePath],{encoding:"utf8"}).trim(),"PASS");
    execFileSync(process.execPath,[cli,"forecast",secondInputPath,secondForecastPath],{encoding:"utf8"});
    execFileSync(process.execPath,[cli,"score",secondForecastPath,secondOutcomePath,secondScorePath],{encoding:"utf8"});
    const secondScore=JSON.parse(readFileSync(secondScorePath,"utf8"));
    writeFileSync(aggregateInput,JSON.stringify(cliScore)+"\n"+JSON.stringify(secondScore)+"\n","utf8");
    const aggregateSummary=JSON.parse(execFileSync(process.execPath,[cli,"aggregate",aggregateInput,aggregatePath],{encoding:"utf8"}));
    const cliAggregate=JSON.parse(readFileSync(aggregatePath,"utf8"));
    assert.equal(aggregateSummary.aggregate_sha256,cliAggregate.aggregate_sha256);
    assert.equal(cliAggregate.forecast_beats_reference,false);
    assert.equal(execFileSync(process.execPath,[cli,"verify-aggregate",aggregateInput,aggregatePath],{encoding:"utf8"}).trim(),"PASS");
  } finally {
    for (const path of [inputPath,forecastPath,outcomePath,scorePath,secondInputPath,secondForecastPath,secondOutcomePath,secondScorePath,aggregateInput,aggregatePath]) {
      try { unlinkSync(path); } catch {}
    }
    rmdirSync(temp);
  }
  console.log("UHO specific-news forecasts: integer-only scoring, replay, and falsification checks passed");
}

const args=process.argv.slice(2);
const command=args[0];
if(command==="test") {
  runTests();
} else if(command==="forecast") {
  if(args.length!==3) throw Error("usage: specific_news_cli.mjs forecast INPUT.json FORECAST.json");
  const input=JSON.parse(readFileSync(args[1],"utf8"));
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  const forecast=createSpecificNewsForecast(input,runner);
  writeFileSync(args[2],JSON.stringify(forecast,null,2)+"\n","utf8");
  process.stdout.write(JSON.stringify({forecast_sha256:forecast.forecast_sha256,forecast_id:forecast.id})+"\n");
} else if(command==="verify-forecast") {
  if(args.length!==2) throw Error("usage: specific_news_cli.mjs verify-forecast FORECAST.json");
  const forecast=JSON.parse(readFileSync(args[1],"utf8"));
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  const valid=verifySpecificNewsForecast(forecast,runner);
  process.stdout.write(valid?"PASS\n":"FAIL\n");
  process.exitCode=valid?0:1;
} else if(command==="score") {
  if(args.length!==4) throw Error("usage: specific_news_cli.mjs score FORECAST.json OUTCOME.json SCORE.json");
  const forecast=JSON.parse(readFileSync(args[1],"utf8"));
  const outcomeRecord=JSON.parse(readFileSync(args[2],"utf8"));
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  const score=createSpecificNewsScore(forecast,outcomeRecord,runner);
  writeFileSync(args[3],JSON.stringify(score,null,2)+"\n","utf8");
  process.stdout.write(JSON.stringify({score_sha256:score.score_sha256,score_status:score.score_status})+"\n");
} else if(command==="verify-score") {
  if(args.length!==4) throw Error("usage: specific_news_cli.mjs verify-score FORECAST.json OUTCOME.json SCORE.json");
  const forecast=JSON.parse(readFileSync(args[1],"utf8"));
  const outcomeRecord=JSON.parse(readFileSync(args[2],"utf8"));
  const score=JSON.parse(readFileSync(args[3],"utf8"));
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  const valid=verifySpecificNewsScore(score,forecast,outcomeRecord,runner);
  process.stdout.write(valid?"PASS\n":"FAIL\n");
  process.exitCode=valid?0:1;
} else if(command==="aggregate") {
  if(args.length!==3) throw Error("usage: specific_news_cli.mjs aggregate SCORES.jsonl AGGREGATE.json");
  const scores=readFileSync(args[1],"utf8").split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line));
  const aggregate=aggregateSpecificNewsScores(scores);
  writeFileSync(args[2],JSON.stringify(aggregate,null,2)+"\n","utf8");
  process.stdout.write(JSON.stringify({aggregate_sha256:aggregate.aggregate_sha256,resolved_forecast_count_integer:aggregate.resolved_forecast_count_integer})+"\n");
} else if(command==="verify-aggregate") {
  if(args.length!==3) throw Error("usage: specific_news_cli.mjs verify-aggregate SCORES.jsonl AGGREGATE.json");
  const scores=readFileSync(args[1],"utf8").split(/\r?\n/).filter(Boolean).map(line=>JSON.parse(line));
  const aggregate=JSON.parse(readFileSync(args[2],"utf8"));
  const valid=verifySpecificNewsScoreAggregate(aggregate,scores);
  process.stdout.write(valid?"PASS\n":"FAIL\n");
  process.exitCode=valid?0:1;
} else {
  console.log("usage: specific_news_cli.mjs test | forecast INPUT.json FORECAST.json | verify-forecast FORECAST.json | score FORECAST.json OUTCOME.json SCORE.json | verify-score FORECAST.json OUTCOME.json SCORE.json | aggregate SCORES.jsonl AGGREGATE.json | verify-aggregate SCORES.jsonl AGGREGATE.json");
  process.exitCode=2;
}
