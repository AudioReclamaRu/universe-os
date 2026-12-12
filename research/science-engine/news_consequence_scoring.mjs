import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {createSpecificNewsScore,verifySpecificNewsScore} from "./specific_news.mjs";
import {verifyNewsConsequenceMap} from "./news_consequences.mjs";

const HASH64=/^[0-9a-f]{64}$/;
function canonical(value){
  if(value===null||typeof value==="string"||typeof value==="boolean") return JSON.stringify(value);
  if(typeof value==="number"){
    if(!Number.isSafeInteger(value)) throw Error("settlement values must use safe integers");
    return String(value);
  }
  if(Array.isArray(value)) return "["+value.map(canonical).join(",")+"]";
  if(value&&typeof value==="object") return "{"+Object.keys(value).sort().map(key=>JSON.stringify(key)+":"+canonical(value[key])).join(",")+"}";
  throw Error("unsupported settlement value");
}
function digest(value){return createHash("sha256").update(canonical(value),"utf8").digest("hex");}
function sha256(text){return createHash("sha256").update(text.replace(/\r\n/g,"\n"),"utf8").digest("hex");}
function specificNewsRunner(){return readFileSync(new URL("./specific_news_cli.mjs",import.meta.url),"utf8");}
function requiredOutcome(value,label){
  if(!value||typeof value!=="object"||Array.isArray(value)) throw Error(label+" is required");
  return value;
}
function childIndex(children,map){
  if(!Array.isArray(children)) throw Error("child forecast list is required");
  const result=new Map();
  for(const child of children){
    if(!child||typeof child!=="object"||Array.isArray(child)) throw Error("child forecast must be an object");
    if(result.has(child.id)) throw Error("duplicate child forecast ID");
    result.set(child.id,child);
  }
  for(const chain of map.chains){
    if(chain.scoreability==="CHILD_FORECAST"){
      const child=result.get(chain.child_forecast_id);
      if(!child||child.forecast_sha256!==chain.child_forecast_sha256) throw Error("map child forecast is missing or has changed");
    }
  }
  return result;
}
function settlementBody(map,parent,children,input,mapRunnerSource,runnerSource){
  if(!verifyNewsConsequenceMap(map,parent,children,mapRunnerSource)) throw Error("consequence map replay failed before settlement");
  if(!input||typeof input!=="object"||Array.isArray(input)) throw Error("settlement input is required");
  if(typeof runnerSource!=="string") throw Error("settlement runner source is required");
  const childForecasts=childIndex(children,map);
  const parentOutcome=requiredOutcome(input.parent_outcome,"parent outcome");
  const scoreRunner=specificNewsRunner();
  const parentScore=createSpecificNewsScore(parent,parentOutcome,scoreRunner);
  const parentConfirmed=parentScore.outcome.outcome_integer==="1";
  const suppliedChildOutcomes=input.child_outcomes;
  if(!Array.isArray(suppliedChildOutcomes)) throw Error("child outcomes must be an array");
  const childOutcomeById=new Map();
  for(const entry of suppliedChildOutcomes){
    if(!entry||typeof entry!=="object"||Array.isArray(entry)) throw Error("child outcome entry must be an object");
    const id=entry.forecast_id;
    if(typeof id!=="string"||!id) throw Error("child outcome forecast ID is required");
    if(childOutcomeById.has(id)) throw Error("duplicate child outcome forecast ID");
    childOutcomeById.set(id,requiredOutcome(entry.outcome,"child outcome"));
  }
  const requiredChildIds=new Set(map.chains.filter(chain=>chain.scoreability==="CHILD_FORECAST").map(chain=>chain.child_forecast_id));
  if(!parentConfirmed&&childOutcomeById.size) throw Error("child forecasts cannot be scored unless the parent event is confirmed");
  if(parentConfirmed&&childOutcomeById.size!==requiredChildIds.size) throw Error("a child outcome is required for every scoreable consequence after parent confirmation");
  for(const id of childOutcomeById.keys()) if(!requiredChildIds.has(id)) throw Error("outcome references a child forecast not used by this map");

  const childScores=[];
  const childScoreById=new Map();
  if(parentConfirmed){
    for(const id of [...requiredChildIds].sort()){
      const child=childForecasts.get(id);
      const score=createSpecificNewsScore(child,childOutcomeById.get(id),scoreRunner);
      childScoreById.set(id,score);
      childScores.push({forecast_id:id,forecast_sha256:child.forecast_sha256,score});
    }
  }
  const chainResults=map.chains.map(chain=>{
    if(chain.scoreability==="NOT_SCOREABLE") return {
      chain_id:chain.id,
      result_status:"NOT_SCOREABLE",
      blocker:chain.scoreability_blocker,
      child_forecast_id:null,
      child_score_sha256:null
    };
    if(!parentConfirmed) return {
      chain_id:chain.id,
      result_status:"NOT_APPLICABLE_PARENT_NOT_CONFIRMED",
      blocker:null,
      child_forecast_id:chain.child_forecast_id,
      child_score_sha256:null
    };
    const score=childScoreById.get(chain.child_forecast_id);
    return {
      chain_id:chain.id,
      result_status:score.score_status==="RESOLVED"?"CHILD_SCORED":"CHILD_INDETERMINATE",
      blocker:null,
      child_forecast_id:chain.child_forecast_id,
      child_score_sha256:score.score_sha256
    };
  });
  return {
    schema:"uho.news-consequence-settlement.v1",
    claim_scope:"CONDITIONAL_CONSEQUENCE_FORECAST_SETTLEMENT",
    map_id:map.id,
    map_sha256:map.map_sha256,
    parent_forecast_id:parent.id,
    parent_forecast_sha256:parent.forecast_sha256,
    parent_score:parentScore,
    parent_gate_status:parentConfirmed?"CONFIRMED":"NOT_CONFIRMED",
    child_scores:childScores,
    chain_results:chainResults,
    settlement_scope:"CONDITIONAL_FORECAST_SCORE_ONLY_NOT_CAUSAL_PROOF",
    evaluator_source_sha256:sha256(readFileSync(new URL("./news_consequence_scoring.mjs",import.meta.url),"utf8")),
    runner_source_sha256:sha256(runnerSource)
  };
}
function settlementInputFromCertificate(settlement){
  return {
    parent_outcome:settlement.parent_score.outcome,
    child_outcomes:settlement.child_scores.map(item=>({forecast_id:item.forecast_id,outcome:item.score.outcome}))
  };
}
export function createNewsConsequenceSettlement(map,parent,children,input,mapRunnerSource="",runnerSource=""){
  const body=settlementBody(map,parent,children,input,mapRunnerSource,runnerSource);
  return {...body,settlement_sha256:digest(body)};
}
export function verifyNewsConsequenceSettlement(settlement,map,parent,children,mapRunnerSource="",runnerSource=""){
  try{
    if(!settlement||typeof settlement!=="object"||Array.isArray(settlement)) return false;
    const {settlement_sha256,...body}=settlement;
    if(typeof settlement_sha256!=="string"||!HASH64.test(settlement_sha256)||digest(body)!==settlement_sha256) return false;
    if(settlement.schema!=="uho.news-consequence-settlement.v1"||settlement.claim_scope!=="CONDITIONAL_CONSEQUENCE_FORECAST_SETTLEMENT") return false;
    const input=settlementInputFromCertificate(settlement);
    const reproduced=createNewsConsequenceSettlement(map,parent,children,input,mapRunnerSource,runnerSource);
    return canonical(reproduced)===canonical(settlement);
  }catch{return false;}
}
