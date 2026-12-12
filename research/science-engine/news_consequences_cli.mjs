import assert from "node:assert/strict";
import {readFileSync,writeFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {createSpecificNewsForecast} from "./specific_news.mjs";
import {createNewsConsequenceMap,verifyNewsConsequenceMap} from "./news_consequences.mjs";

function source(role){
  return {role,url:"https://example.org/research",retrieved_at_utc:"2026-12-01T00:00:00Z",locator_status:"SYNTHETIC_FIXTURE",content_sha256:"a".repeat(64),content_hash_scope:"EXTRACTED_TEXT_UTF8_BYTES"};
}
function forecast(id,registered,deadline){
  const input={
    id,classification:"SYNTHETIC_SOURCE_PROMISE",
    claim:"A synthetic event occurs by the stated deadline.",
    positive_outcome_rule:"A synthetic primary record confirms the event.",
    negative_outcome_rule:"A synthetic primary record explicitly rejects the event.",
    indeterminate_rule:"No decisive synthetic primary record is available.",
    registered_at_utc:registered,resolution_deadline_utc:deadline,
    probability_integer:"6000",probability_scale_integer:"10000",
    probability_method:"SYNTHETIC_TEST_ONLY",
    reference_probability_integer:"5000",reference_method:"NEUTRAL_5000_NO_VALIDATED_BASE_RATE",
    source_refs:[source("synthetic event source")]
  };
  return createSpecificNewsForecast(input,readFileSync(new URL("./specific_news_cli.mjs",import.meta.url),"utf8"));
}
function chain(id,child,scoreability="CHILD_FORECAST"){
  return {
    id,
    trigger_condition:"Only evaluate this consequence if the registered parent event is confirmed.",
    mechanism_statement:"A source-supported mechanism links the event to the consequence.",
    expected_consequence:"A later public record makes the downstream consequence testable.",
    evidence_class:"SUPPORTED_MECHANISM",
    scoreability,
    child_forecast_id:scoreability==="CHILD_FORECAST"?child.id:null,
    child_forecast_sha256:scoreability==="CHILD_FORECAST"?child.forecast_sha256:null,
    scoreability_blocker:scoreability==="NOT_SCOREABLE"?"The synthetic observable has no complete public source set.":null,
    observable_signals:["A timestamped public record","A source-attributed status update"],
    falsifiers:["A primary source disproves the mechanism"],
    confounders:["Concurrent unrelated changes"],
    astraea_shadow:{
      asset_symbol:"BTC",direction_status:"UNRESOLVED",mode:"WATCH_ONLY",
      watch_conditions:["Only after the parent event and observable are independently checked"],
      abstain_conditions:["No authenticated label set","No independent confirmation"],
      forbidden_actions:["LIVE_ORDER","POSITION_CHANGE"]
    },
    source_refs:[source("synthetic mechanism evidence")]
  };
}
function assertIntegerOnly(value){
  if(typeof value==="number") assert(Number.isSafeInteger(value),"no fractional JSON numbers");
  if(Array.isArray(value)) return value.forEach(assertIntegerOnly);
  if(value&&typeof value==="object"){
    for(const [key,nested] of Object.entries(value)){
      if(key.endsWith("_integer")&&nested!==null) assert.equal(typeof nested,"string",key+" must be an integer string");
      assertIntegerOnly(nested);
    }
  }
}
function runTests(){
  const parent=forecast("synthetic-parent-forecast","2026-12-01T00:00:00Z","2026-12-10T00:00:00Z");
  const child=forecast("synthetic-child-forecast","2026-12-02T00:00:00Z","2026-12-20T00:00:00Z");
  const input={id:"synthetic-news-consequence-map",registered_at_utc:"2026-12-02T00:00:00Z",chains:[chain("mechanism-scoreable",child),chain("market-impact-unmeasured",child,"NOT_SCOREABLE")]};
  const runner=readFileSync(new URL(import.meta.url),"utf8");
  const map=createNewsConsequenceMap(parent,[child],input,runner);
  assert.equal(map.schema,"uho.news-consequence-map.v1");
  assert.equal(map.consequence_chain_count_integer,"2");
  assert.equal(map.chains[0].astraea_shadow.direction_status,"UNRESOLVED");
  assert.equal(verifyNewsConsequenceMap(map,parent,[child],runner),true);
  assertIntegerOnly(map);
  const tampered=structuredClone(map);
  tampered.chains[0].expected_consequence="Changed after registration";
  assert.equal(verifyNewsConsequenceMap(tampered,parent,[child],runner),false);
  assert.throws(()=>createNewsConsequenceMap(parent,[child],{...input,registered_at_utc:"2026-12-11T00:00:00Z"},runner),/before its outcome deadline/i);
  assert.throws(()=>createNewsConsequenceMap(parent,[child],{...input,chains:[{...chain("unsafe",child),astraea_shadow:{...chain("unsafe",child).astraea_shadow,direction_status:"DOWN"}}]},runner),/watch-only/i);
  assert.throws(()=>createNewsConsequenceMap(parent,[child],{...input,chains:[{...chain("fractional",child),source_refs:[{...source("bad"),retrieved_at_utc:"2026-12-02T00:00:01Z"}]}]},runner),/cannot postdate/i);
  assert.throws(()=>createNewsConsequenceMap(parent,[],{...input,chains:[chain("missing-child",child)]},runner),/match exactly one/i);
  console.log("UHO consequence maps: causal links, source ordering, child forecast binding, ASTRAEA watch-only, tamper replay passed");
}
function readBundle(path){
  const bundle=JSON.parse(readFileSync(path,"utf8"));
  if(!bundle||!bundle.parent_forecast||!Array.isArray(bundle.child_forecasts)) throw Error("map bundle requires parent_forecast and child_forecasts");
  return bundle;
}
const args=process.argv.slice(2);
if(args[0]==="test"){
  runTests();
}else if(args[0]==="create"){
  if(args.length!==3) throw Error("usage: node news_consequences_cli.mjs create BUNDLE.json MAP.json");
  const bundle=readBundle(args[1]);
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  const map=createNewsConsequenceMap(bundle.parent_forecast,bundle.child_forecasts,bundle.input,runner);
  writeFileSync(args[2],JSON.stringify(map,null,2)+"\n","utf8");
  process.stdout.write(JSON.stringify({map_id:map.id,map_sha256:map.map_sha256,chain_count_integer:map.consequence_chain_count_integer})+"\n");
}else if(args[0]==="verify"){
  if(args.length!==3) throw Error("usage: node news_consequences_cli.mjs verify BUNDLE.json MAP.json");
  const bundle=readBundle(args[1]);
  const map=JSON.parse(readFileSync(args[2],"utf8"));
  const runner=readFileSync(fileURLToPath(import.meta.url),"utf8");
  const valid=verifyNewsConsequenceMap(map,bundle.parent_forecast,bundle.child_forecasts,runner);
  process.stdout.write(valid?"PASS\n":"FAIL\n");
  process.exitCode=valid?0:1;
}else{
  console.log("usage: node research/science-engine/news_consequences_cli.mjs test | create BUNDLE.json MAP.json | verify BUNDLE.json MAP.json");
  process.exitCode=2;
}
