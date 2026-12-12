import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {createSpecificNewsForecast} from "./specific_news.mjs";
import {createNewsConsequenceMap} from "./news_consequences.mjs";
import {createNewsConsequenceSettlement,verifyNewsConsequenceSettlement} from "./news_consequence_scoring.mjs";

function source(role){
  return {role,url:"https://example.org/research",retrieved_at_utc:"2026-01-01T00:00:00Z",locator_status:"SYNTHETIC_FIXTURE",content_sha256:"a".repeat(64),content_hash_scope:"EXTRACTED_TEXT_UTF8_BYTES"};
}
function forecast(id,registered,deadline,probability){
  return createSpecificNewsForecast({
    id,classification:"SYNTHETIC_SOURCE_PROMISE",claim:"A synthetic event occurs by the stated deadline.",
    positive_outcome_rule:"A synthetic primary record confirms the event.",negative_outcome_rule:"A synthetic primary record explicitly rejects the event.",
    indeterminate_rule:"No decisive synthetic primary record is available.",registered_at_utc:registered,resolution_deadline_utc:deadline,
    probability_integer:probability,probability_scale_integer:"10000",probability_method:"SYNTHETIC_TEST_ONLY",
    reference_probability_integer:"5000",reference_method:"NEUTRAL_5000_NO_VALIDATED_BASE_RATE",source_refs:[source("synthetic event source")]
  },readFileSync(new URL("./specific_news_cli.mjs",import.meta.url),"utf8"));
}
function outcome(forecastId,result,observedAt){
  return {schema:"uho.specific-news-outcome.v1",forecast_id:forecastId,observed_at_utc:observedAt,outcome_integer:result,adjudication:"SYNTHETIC_REVIEWED_SOURCE_LOCATOR",evidence_url:result==="INDETERMINATE"?null:"https://example.org/resolution",evidence_sha256:result==="INDETERMINATE"?null:"b".repeat(64)};
}
function chain(child,scoreability="CHILD_FORECAST"){
  return {id:scoreability==="CHILD_FORECAST"?"synthetic-child-chain":"synthetic-blocked-chain",trigger_condition:"Evaluate only after the parent event is confirmed.",mechanism_statement:"A source-supported mechanism links the event to the consequence.",expected_consequence:"A later public record makes the downstream consequence testable.",evidence_class:"SUPPORTED_MECHANISM",scoreability,child_forecast_id:scoreability==="CHILD_FORECAST"?child.id:null,child_forecast_sha256:scoreability==="CHILD_FORECAST"?child.forecast_sha256:null,scoreability_blocker:scoreability==="NOT_SCOREABLE"?"The synthetic observable has no complete public source set.":null,observable_signals:["A timestamped public record"],falsifiers:["A primary source disproves the mechanism"],confounders:["Concurrent unrelated changes"],astraea_shadow:{asset_symbol:"NONE",direction_status:"UNRESOLVED",mode:"WATCH_ONLY",watch_conditions:["Check the source first"],abstain_conditions:["No authenticated evidence"],forbidden_actions:["LIVE_ORDER","POSITION_CHANGE"]},source_refs:[source("synthetic mechanism evidence")]};
}
function makeFixture(){
  const parent=forecast("synthetic-parent-forecast","2026-01-01T00:00:00Z","2026-01-10T00:00:00Z","5500");
  const child=forecast("synthetic-child-forecast","2026-01-02T00:00:00Z","2026-01-20T00:00:00Z","7000");
  const runner=readFileSync(new URL("./news_consequences_cli.mjs",import.meta.url),"utf8");
  const map=createNewsConsequenceMap(parent,[child],{id:"synthetic-consequence-map",registered_at_utc:"2026-01-02T00:00:00Z",chains:[chain(child),chain(child,"NOT_SCOREABLE")]},runner);
  const scoreRunner=readFileSync(new URL("./news_consequence_scoring_cli.mjs",import.meta.url),"utf8");
  return {parent,child,runner,map,scoreRunner};
}
function runTests(){
  const {parent,child,runner,map,scoreRunner}=makeFixture();
  const positiveInput={parent_outcome:outcome(parent.id,"1","2026-01-11T00:00:00Z"),child_outcomes:[{forecast_id:child.id,outcome:outcome(child.id,"1","2026-01-21T00:00:00Z")}]};
  const positive=createNewsConsequenceSettlement(map,parent,[child],positiveInput,runner,scoreRunner);
  assert.equal(positive.parent_gate_status,"CONFIRMED");
  assert.equal(positive.chain_results[0].result_status,"CHILD_SCORED");
  assert.equal(positive.chain_results[1].result_status,"NOT_SCOREABLE");
  assert.equal(verifyNewsConsequenceSettlement(positive,map,parent,[child],runner,scoreRunner),true);
  const changed=structuredClone(positive);changed.chain_results[0].result_status="NOT_APPLICABLE_PARENT_NOT_CONFIRMED";
  assert.equal(verifyNewsConsequenceSettlement(changed,map,parent,[child],runner,scoreRunner),false);

  const negativeInput={parent_outcome:outcome(parent.id,"0","2026-01-11T00:00:00Z"),child_outcomes:[]};
  const negative=createNewsConsequenceSettlement(map,parent,[child],negativeInput,runner,scoreRunner);
  assert.equal(negative.parent_gate_status,"NOT_CONFIRMED");
  assert.equal(negative.chain_results[0].result_status,"NOT_APPLICABLE_PARENT_NOT_CONFIRMED");
  assert.equal(negative.chain_results[1].result_status,"NOT_SCOREABLE");
  assert.equal(verifyNewsConsequenceSettlement(negative,map,parent,[child],runner,scoreRunner),true);
  assert.throws(()=>createNewsConsequenceSettlement(map,parent,[child],{...negativeInput,child_outcomes:positiveInput.child_outcomes},runner,scoreRunner),/unless the parent event is confirmed/i);
  const indeterminateInput={parent_outcome:outcome(parent.id,"INDETERMINATE","2026-01-11T00:00:00Z"),child_outcomes:[]};
  const indeterminate=createNewsConsequenceSettlement(map,parent,[child],indeterminateInput,runner,scoreRunner);
  assert.equal(indeterminate.parent_score.score_status,"INDETERMINATE");
  assert.equal(indeterminate.parent_gate_status,"NOT_CONFIRMED");
  assert.equal(indeterminate.chain_results[0].result_status,"NOT_APPLICABLE_PARENT_NOT_CONFIRMED");
  assert.equal(verifyNewsConsequenceSettlement(indeterminate,map,parent,[child],runner,scoreRunner),true);
  const childIndeterminate=createNewsConsequenceSettlement(map,parent,[child],{
    parent_outcome:positiveInput.parent_outcome,
    child_outcomes:[{forecast_id:child.id,outcome:outcome(child.id,"INDETERMINATE","2026-01-21T00:00:00Z")}]
  },runner,scoreRunner);
  assert.equal(childIndeterminate.chain_results[0].result_status,"CHILD_INDETERMINATE");
  assert.equal(verifyNewsConsequenceSettlement(childIndeterminate,map,parent,[child],runner,scoreRunner),true);
  assert.throws(()=>createNewsConsequenceSettlement(map,parent,[child],{...positiveInput,child_outcomes:[{forecast_id:child.id,outcome:outcome(child.id,"1","2026-01-19T23:59:59Z")}]},runner,scoreRunner),/before the registered deadline/i);
  console.log("Uho consequence settlement: parent gate, conditional child scoring, NOT_SCOREABLE blocker, deadline and tamper checks passed");
}
function readBundle(path){
  const bundle=JSON.parse(readFileSync(path,"utf8"));
  if(!bundle?.parent_forecast||!Array.isArray(bundle.child_forecasts)) throw Error("map bundle requires parent_forecast and child_forecasts");
  return bundle;
}
function readOutcomes(path){
  const value=JSON.parse(readFileSync(path,"utf8"));
  if(!value||typeof value!=="object"||Array.isArray(value)) throw Error("outcomes object required");
  return value;
}
const args=process.argv.slice(2);
if(args[0]==="test"){
  runTests();
}else if(args[0]==="settle"){
  if(args.length!==5) throw Error("usage: node news_consequence_scoring_cli.mjs settle BUNDLE.json MAP.json OUTCOMES.json SETTLEMENT.json");
  const bundle=readBundle(args[1]),map=JSON.parse(readFileSync(args[2],"utf8")),input=readOutcomes(args[3]);
  const mapRunner=readFileSync(new URL("./news_consequences_cli.mjs",import.meta.url),"utf8");
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  const settlement=createNewsConsequenceSettlement(map,bundle.parent_forecast,bundle.child_forecasts,input,mapRunner,runner);
  writeFileSync(args[4],JSON.stringify(settlement,null,2)+"\n","utf8");
  process.stdout.write(JSON.stringify({map_id:map.id,settlement_sha256:settlement.settlement_sha256,parent_gate_status:settlement.parent_gate_status})+"\n");
}else if(args[0]==="verify"){
  if(args.length!==4) throw Error("usage: node news_consequence_scoring_cli.mjs verify BUNDLE.json MAP.json SETTLEMENT.json");
  const bundle=readBundle(args[1]),map=JSON.parse(readFileSync(args[2],"utf8")),settlement=JSON.parse(readFileSync(args[3],"utf8"));
  const mapRunner=readFileSync(new URL("./news_consequences_cli.mjs",import.meta.url),"utf8");
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  const valid=verifyNewsConsequenceSettlement(settlement,map,bundle.parent_forecast,bundle.child_forecasts,mapRunner,runner);
  process.stdout.write(valid?"PASS\n":"FAIL\n");
  process.exitCode=valid?0:1;
}else{
  console.log("usage: node research/science-engine/news_consequence_scoring_cli.mjs test | settle BUNDLE.json MAP.json OUTCOMES.json SETTLEMENT.json | verify BUNDLE.json MAP.json SETTLEMENT.json");
  process.exitCode=2;
}
