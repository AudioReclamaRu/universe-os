import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {createSpecificNewsForecast} from "./specific_news.mjs";
import {createNewsConsequenceMap} from "./news_consequences.mjs";
import {renderNewsConsequenceReport} from "./news_consequence_report.mjs";

function source(role){
  return {role,url:"https://example.org/research",retrieved_at_utc:"2026-12-01T00:00:00Z",locator_status:"SYNTHETIC_FIXTURE",content_sha256:"a".repeat(64),content_hash_scope:"EXTRACTED_TEXT_UTF8_BYTES"};
}
function forecast(id,registered,deadline){
  const input={id,classification:"SYNTHETIC_SOURCE_PROMISE",claim:"A synthetic event occurs by the stated deadline.",positive_outcome_rule:"A synthetic primary record confirms the event.",negative_outcome_rule:"A synthetic primary record explicitly rejects the event.",indeterminate_rule:"No decisive synthetic primary record is available.",registered_at_utc:registered,resolution_deadline_utc:deadline,probability_integer:"6000",probability_scale_integer:"10000",probability_method:"SYNTHETIC_TEST_ONLY",reference_probability_integer:"5000",reference_method:"NEUTRAL_5000_NO_VALIDATED_BASE_RATE",source_refs:[source("synthetic event source")]};
  return createSpecificNewsForecast(input,readFileSync(new URL("./specific_news_cli.mjs",import.meta.url),"utf8"));
}
function chain(child,scoreability="CHILD_FORECAST"){
  return {id:scoreability==="CHILD_FORECAST"?"synthetic-scoreable-chain":"synthetic-blocked-chain",trigger_condition:"Evaluate only after the parent event is confirmed.",mechanism_statement:"A source-supported mechanism links the event to the consequence.",expected_consequence:"A later public record makes the downstream consequence testable.",evidence_class:"SUPPORTED_MECHANISM",scoreability,child_forecast_id:scoreability==="CHILD_FORECAST"?child.id:null,child_forecast_sha256:scoreability==="CHILD_FORECAST"?child.forecast_sha256:null,scoreability_blocker:scoreability==="NOT_SCOREABLE"?"The synthetic observable has no complete public source set.":null,observable_signals:["A timestamped public record"],falsifiers:["A primary source disproves the mechanism"],confounders:["Concurrent unrelated changes"],astraea_shadow:{asset_symbol:"BTC",direction_status:"UNRESOLVED",mode:"WATCH_ONLY",watch_conditions:["Check the source first"],abstain_conditions:["No authenticated label set"],forbidden_actions:["LIVE_ORDER","POSITION_CHANGE"]},source_refs:[source("synthetic mechanism evidence")]};
}
function test(){
  const parent=forecast("synthetic-parent-forecast","2026-12-01T00:00:00Z","2026-12-10T00:00:00Z");
  const child=forecast("synthetic-child-forecast","2026-12-02T00:00:00Z","2026-12-20T00:00:00Z");
  const input={id:"synthetic-news-consequence-map",registered_at_utc:"2026-12-02T00:00:00Z",chains:[chain(child),chain(child,"NOT_SCOREABLE")]};
  const runner=readFileSync(new URL("./news_consequences_cli.mjs",import.meta.url),"utf8");
  const map=createNewsConsequenceMap(parent,[child],input,runner);
  const report=renderNewsConsequenceReport(map,parent,[child],runner);
  assert.equal(renderNewsConsequenceReport(map,parent,[child],runner),report,"rendered report must be deterministic");
  assert(report.includes("Ожидаемое следствие"));
  assert(report.includes("Вероятность прогноза-события: 6000 целочисленных пунктов по шкале 10000"));
  assert(report.includes("вероятность 6000 целочисленных пунктов по шкале 10000"));
  assert(report.includes("НЕ ОЦЕНИВАЕТСЯ"));
  assert(report.includes("LIVE\\_ORDER"));
  assert(!/\b[0-9]+\.[0-9]+\b/.test(report),"report must not emit fractional numbers");
  assert.throws(()=>renderNewsConsequenceReport({...map,map_sha256:"0".repeat(64)},parent,[child],runner),/replay failed/i);
  console.log("Uho consequence report: verified map, scoreable and blocked chains, integer-only confidence, ASTRAEA boundary passed");
}
function readBundle(path){
  const bundle=JSON.parse(readFileSync(path,"utf8"));
  if(!bundle?.parent_forecast||!Array.isArray(bundle.child_forecasts)) throw Error("map bundle requires parent_forecast and child_forecasts");
  return bundle;
}
const args=process.argv.slice(2);
if(args[0]==="test"){
  test();
}else if(args[0]==="render"){
  if(args.length!==4) throw Error("usage: node news_consequence_report_cli.mjs render BUNDLE.json MAP.json REPORT.md");
  const bundle=readBundle(args[1]);
  const map=JSON.parse(readFileSync(args[2],"utf8"));
  const runner=readFileSync(fileURLToPath(import.meta.url).replace(/news_consequence_report_cli\.mjs$/,"news_consequences_cli.mjs"),"utf8");
  const report=renderNewsConsequenceReport(map,bundle.parent_forecast,bundle.child_forecasts,runner);
  writeFileSync(args[3],report,"utf8");
  const reportSha=createHash("sha256").update(report.replace(/\r\n/g,"\n"),"utf8").digest("hex");
  process.stdout.write(JSON.stringify({map_id:map.id,map_sha256:map.map_sha256,report_sha256:reportSha})+"\n");
}else{
  console.log("usage: node research/science-engine/news_consequence_report_cli.mjs test | render BUNDLE.json MAP.json REPORT.md");
  process.exitCode=2;
}
