import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {verifySpecificNewsForecast} from "./specific_news.mjs";

const HASH64=/^[0-9a-f]{64}$/;
const UTC=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,9})?Z$/;
const SCALE=10000n;
const MAP_ID=/^[a-z0-9][a-z0-9-]{2,100}$/;
const EVIDENCE_CLASSES=new Set(["SOURCE_FACT","SUPPORTED_MECHANISM","INFERRED_HYPOTHESIS","UNTESTED_HYPOTHESIS"]);
const SCOREABILITY=new Set(["CHILD_FORECAST","NOT_SCOREABLE"]);

function canonical(value){
  if(value===null||typeof value==="string"||typeof value==="boolean") return JSON.stringify(value);
  if(typeof value==="number"){
    if(!Number.isSafeInteger(value)) throw Error("map values must use safe integers");
    return String(value);
  }
  if(Array.isArray(value)) return "["+value.map(canonical).join(",")+"]";
  if(value&&typeof value==="object") return "{"+Object.keys(value).sort().map(key=>JSON.stringify(key)+":"+canonical(value[key])).join(",")+"}";
  throw Error("unsupported map value");
}
function digest(value){return createHash("sha256").update(canonical(value),"utf8").digest("hex");}
function sha256(text){return createHash("sha256").update(text.replace(/\r\n/g,"\n"),"utf8").digest("hex");}
function nonempty(value,label){
  if(typeof value!=="string"||!value.trim()||value!==value.trim()) throw Error(label+" must be nonempty trimmed text");
  return value;
}
function parseUtc(value,label){
  if(typeof value!=="string"||!UTC.test(value)) throw Error(label+" must be an ISO UTC timestamp");
  const ms=Date.parse(value);
  if(!Number.isSafeInteger(ms)||new Date(ms).toISOString().slice(0,19)!==value.slice(0,19)) throw Error(label+" is invalid");
  return BigInt(ms);
}
function integer(value,label,max=null){
  if(typeof value!=="string"||! /^(0|[1-9][0-9]*)$/.test(value)) throw Error(label+" must be a nonnegative integer string");
  const n=BigInt(value);
  if(max!==null&&n>max) throw Error(label+" is outside its allowed range");
  return n;
}
function stringList(value,label,minimum=1){
  if(!Array.isArray(value)||value.length<minimum) throw Error(label+" must contain at least "+minimum+" item(s)");
  const seen=new Set();
  return value.map(item=>{
    const text=nonempty(item,label+" item");
    if(seen.has(text)) throw Error(label+" contains a duplicate item");
    seen.add(text);
    return text;
  });
}
function validateSourceRefs(refs,registeredNs){
  if(!Array.isArray(refs)||!refs.length) throw Error("each consequence chain needs source references");
  const seen=new Set();
  return refs.map(source=>{
    if(!source||typeof source!=="object"||Array.isArray(source)) throw Error("source reference must be an object");
    const role=nonempty(source.role,"source role");
    const url=nonempty(source.url,"source URL");
    let parsed;
    try{parsed=new URL(url);}catch{throw Error("source URL is invalid");}
    if(parsed.protocol!=="https:"||parsed.username||parsed.password||parsed.hash||parsed.search) throw Error("source URL must be credential-free HTTPS without query or fragment");
    if(seen.has(url)) throw Error("duplicate source URL");
    seen.add(url);
    const retrieved=parseUtc(source.retrieved_at_utc,"source retrieval time");
    if(retrieved>registeredNs) throw Error("source retrieval cannot postdate consequence-map registration");
    const status=nonempty(source.locator_status,"source locator status");
    const content=source.content_sha256;
    if(content!==null&&(typeof content!=="string"||!HASH64.test(content))) throw Error("source content hash must be SHA-256 or null");
    const scope=nonempty(source.content_hash_scope,"source content hash scope");
    if(content===null&&scope!=="NOT_CAPTURED") throw Error("uncaptured source must use NOT_CAPTURED hash scope");
    if(content!==null&&!["HTTP_RESPONSE_BODY_BYTES","EXTRACTED_TEXT_UTF8_BYTES"].includes(scope)) throw Error("unsupported source hash scope");
    return {role,url,retrieved_at_utc:source.retrieved_at_utc,locator_status:status,content_sha256:content,content_hash_scope:scope};
  });
}
function cliSource(){
  return readFileSync(fileURLToPath(import.meta.url),"utf8");
}
function specificNewsRunner(){
  return readFileSync(new URL("./specific_news_cli.mjs",import.meta.url),"utf8");
}
function validateChildForecast(parent,child,parentRunner,registeredNs){
  if(!verifySpecificNewsForecast(child,parentRunner)) throw Error("child consequence forecast replay failed");
  if(child.outcome_status!=="PENDING"||child.admission!=="SHADOW_RESEARCH_ONLY") throw Error("child forecast must remain pending and shadow-only");
  const parentRegistered=parseUtc(parent.registered_at_utc,"parent registration");
  const childRegistered=parseUtc(child.registered_at_utc,"child registration");
  const parentDeadline=parseUtc(parent.resolution_deadline_utc,"parent deadline");
  const childDeadline=parseUtc(child.resolution_deadline_utc,"child deadline");
  if(childRegistered<parentRegistered||childRegistered>registeredNs||childRegistered>=parentDeadline) throw Error("child forecast must be registered after its parent and before the parent deadline");
  if(childDeadline<=parentDeadline) throw Error("consequence forecast deadline must follow parent-event deadline");
}
function normalizeChain(chain,parent,children,registeredNs,parentRunner){
  if(!chain||typeof chain!=="object"||Array.isArray(chain)) throw Error("consequence chain object required");
  const id=nonempty(chain.id,"consequence chain ID");
  if(!MAP_ID.test(id)) throw Error("invalid consequence chain ID");
  const evidenceClass=nonempty(chain.evidence_class,"evidence class");
  if(!EVIDENCE_CLASSES.has(evidenceClass)) throw Error("unsupported evidence class");
  const scoreability=nonempty(chain.scoreability,"consequence scoreability");
  if(!SCOREABILITY.has(scoreability)) throw Error("unsupported scoreability");
  const childId=chain.child_forecast_id;
  const childSha=chain.child_forecast_sha256;
  let normalizedChildId=null,normalizedChildSha=null;
  if(scoreability==="CHILD_FORECAST"){
    normalizedChildId=nonempty(childId,"child forecast ID");
    normalizedChildSha=childSha;
    if(typeof normalizedChildSha!=="string"||!HASH64.test(normalizedChildSha)) throw Error("child forecast digest required");
    const matches=children.filter(item=>item.id===normalizedChildId&&item.forecast_sha256===normalizedChildSha);
    if(matches.length!==1) throw Error("child forecast reference must match exactly one supplied artifact");
    validateChildForecast(parent,matches[0],parentRunner,registeredNs);
    if(chain.scoreability_blocker!==null) throw Error("scoreable consequence cannot include a blocker");
  }else{
    if(childId!==null||childSha!==null) throw Error("unscoreable consequence cannot reference a child forecast");
    normalizedChildId=null;
    normalizedChildSha=null;
    nonempty(chain.scoreability_blocker,"scoreability blocker");
  }
  const astraea=chain.astraea_shadow;
  if(!astraea||typeof astraea!=="object"||Array.isArray(astraea)) throw Error("ASTRAEA shadow rule required");
  if(astraea.mode!=="WATCH_ONLY"||astraea.direction_status!=="UNRESOLVED") throw Error("ASTRAEA consequence maps must remain watch-only with unresolved direction");
  const forbidden=stringList(astraea.forbidden_actions,"forbidden actions");
  if(!forbidden.includes("LIVE_ORDER")||!forbidden.includes("POSITION_CHANGE")) throw Error("ASTRAEA shadow map must forbid live orders and position changes");
  return {
    id,
    trigger_condition:nonempty(chain.trigger_condition,"trigger condition"),
    mechanism_statement:nonempty(chain.mechanism_statement,"mechanism statement"),
    expected_consequence:nonempty(chain.expected_consequence,"expected consequence"),
    evidence_class:evidenceClass,
    scoreability,
    child_forecast_id:normalizedChildId,
    child_forecast_sha256:normalizedChildSha,
    scoreability_blocker:scoreability==="NOT_SCOREABLE"?chain.scoreability_blocker:null,
    observable_signals:stringList(chain.observable_signals,"observable signals"),
    falsifiers:stringList(chain.falsifiers,"falsifiers"),
    confounders:stringList(chain.confounders,"confounders"),
    astraea_shadow:{
      asset_symbol:nonempty(astraea.asset_symbol,"ASTRAEA asset symbol"),
      direction_status:"UNRESOLVED",
      mode:"WATCH_ONLY",
      watch_conditions:stringList(astraea.watch_conditions,"ASTRAEA watch conditions"),
      abstain_conditions:stringList(astraea.abstain_conditions,"ASTRAEA abstain conditions"),
      forbidden_actions:forbidden
    },
    source_refs:validateSourceRefs(chain.source_refs,registeredNs)
  };
}
function mapBody(parent,children,input,runnerSource,parentRunner){
  if(!parent||!Array.isArray(children)||!input||typeof input!=="object"||Array.isArray(input)) throw Error("parent forecast, children, and map input required");
  if(!verifySpecificNewsForecast(parent,parentRunner)) throw Error("parent forecast replay failed");
  if(parent.outcome_status!=="PENDING"||parent.admission!=="SHADOW_RESEARCH_ONLY") throw Error("parent forecast must remain pending and shadow-only");
  const id=nonempty(input.id,"map ID");
  if(!MAP_ID.test(id)) throw Error("invalid consequence map ID");
  const registeredAt=nonempty(input.registered_at_utc,"map registration time");
  const registeredNs=parseUtc(registeredAt,"map registration time");
  const parentRegistered=parseUtc(parent.registered_at_utc,"parent registration");
  const parentDeadline=parseUtc(parent.resolution_deadline_utc,"parent deadline");
  if(registeredNs<parentRegistered||registeredNs>=parentDeadline) throw Error("consequence map must be recorded after its parent forecast and before its outcome deadline");
  const uniqueIds=new Set();
  const normalizedChains=(input.chains||[]).map(chain=>{
    const normalized=normalizeChain(chain,parent,children,registeredNs,parentRunner);
    if(uniqueIds.has(normalized.id)) throw Error("duplicate consequence chain ID");
    uniqueIds.add(normalized.id);
    return normalized;
  });
  if(!normalizedChains.length) throw Error("at least one consequence chain is required");
  if(typeof runnerSource!=="string") throw Error("consequence runner source required");
  return {
    schema:"uho.news-consequence-map.v1",
    claim_scope:"CONDITIONAL_NEWS_CONSEQUENCE_CHAIN",
    id,
    parent_forecast_id:parent.id,
    parent_forecast_sha256:parent.forecast_sha256,
    registered_at_utc:registeredAt,
    consequence_chain_count_integer:String(normalizedChains.length),
    chains:normalizedChains,
    causal_map_status:"HYPOTHESES_WITH_EXPLICIT_EVIDENCE_AND_TESTS",
    decision_scope:"SHADOW_RESEARCH_ONLY",
    evaluator_source_sha256:sha256(readFileSync(new URL("./news_consequences.mjs",import.meta.url),"utf8")),
    runner_source_sha256:sha256(runnerSource)
  };
}
function mapInputFromCertificate(map){
  return {
    id:map.id,
    registered_at_utc:map.registered_at_utc,
    chains:map.chains.map(chain=>({...chain}))
  };
}
export function createNewsConsequenceMap(parent,children,input,runnerSource=""){
  const body=mapBody(parent,children,input,runnerSource,specificNewsRunner());
  return {...body,map_sha256:digest(body)};
}
export function verifyNewsConsequenceMap(map,parent,children,runnerSource=""){
  try{
    if(!map||typeof map!=="object"||Array.isArray(map)) return false;
    const {map_sha256,...body}=map;
    if(typeof map_sha256!=="string"||digest(body)!==map_sha256) return false;
    if(map.schema!=="uho.news-consequence-map.v1"||map.claim_scope!=="CONDITIONAL_NEWS_CONSEQUENCE_CHAIN") return false;
    const reproduced=createNewsConsequenceMap(parent,children,mapInputFromCertificate(map),runnerSource);
    return canonical(reproduced)===canonical(map);
  }catch{return false;}
}
