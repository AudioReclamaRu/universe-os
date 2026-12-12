import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {verifyUhoScannerHealthCertificate} from "./scanner_health.mjs";

const HASH64=/^[0-9a-f]{64}$/;
const CYCLE_ID=/^[0-9a-f]{32}$/;
const INTEGER=/^(0|[1-9][0-9]*)$/;
const NS_PER_SECOND=1000000000n;
const NS_PER_MILLISECOND=1000000n;
const DAY_NS=86400000000000n;

function canonical(value){
  if(value===null||typeof value==="string"||typeof value==="boolean") return JSON.stringify(value);
  if(typeof value==="number"){
    if(!Number.isSafeInteger(value)) throw Error("coverage values must use safe integers");
    return String(value);
  }
  if(Array.isArray(value)) return "["+value.map(canonical).join(",")+"]";
  if(value&&typeof value==="object") return "{"+Object.keys(value).sort().map(key=>JSON.stringify(key)+":"+canonical(value[key])).join(",")+"}";
  throw Error("unsupported coverage value");
}
function digest(value){return createHash("sha256").update(canonical(value),"utf8").digest("hex");}
function sha256(text){return createHash("sha256").update(text.replace(/\r\n/g,"\n"),"utf8").digest("hex");}
function sourceCode(){return readFileSync(new URL("./news_volume_coverage.mjs",import.meta.url),"utf8");}
function nonempty(value,label){
  if(typeof value!=="string"||!value.trim()||value!==value.trim()) throw Error(label+" must be nonempty trimmed text");
  return value;
}
function integer(value,label,minimum=0n,maximum=null){
  if(typeof value!=="string"||!INTEGER.test(value)) throw Error(label+" must be a nonnegative integer string");
  const parsed=BigInt(value);
  if(parsed<minimum||(maximum!==null&&parsed>maximum)) throw Error(label+" is outside its allowed range");
  return parsed;
}
function utcNs(value,label){
  const match=typeof value==="string"&&/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?Z$/.exec(value);
  if(!match) throw Error(label+" must be an ISO UTC timestamp ending in Z");
  const ms=Date.parse(match[1]+"Z");
  if(!Number.isSafeInteger(ms)||new Date(ms).toISOString().slice(0,19)!==match[1]) throw Error(label+" is invalid");
  return BigInt(ms)*NS_PER_MILLISECOND+BigInt((match[2]||"").padEnd(9,"0"));
}
function utcDayStart(day){
  if(typeof day!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw Error("forecast history days must use YYYY-MM-DD");
  const ms=Date.parse(day+"T00:00:00.000Z");
  if(!Number.isSafeInteger(ms)||new Date(ms).toISOString().slice(0,10)!==day) throw Error("forecast history day is invalid");
  return BigInt(ms)*NS_PER_MILLISECOND;
}
function utcDayString(dayStartNs){return new Date(Number(dayStartNs/NS_PER_MILLISECOND)).toISOString().slice(0,10);}
function snapshotPrefix(rawText,rowCount){
  const lines=rawText.replace(/\r\n/g,"\n").split("\n").filter(line=>line.trim());
  if(rowCount>BigInt(lines.length)) throw Error("scanner log is shorter than its certified prefix");
  const prefix=lines.slice(0,Number(rowCount));
  return prefix.length?prefix.join("\n")+"\n":"";
}
function validateForecast(forecast){
  if(!forecast||typeof forecast!=="object"||Array.isArray(forecast)||forecast.schema!=="uho.volume-forecast.v2") throw Error("Uho volume forecast v2 required");
  const {forecast_sha256,...body}=forecast;
  if(typeof forecast_sha256!=="string"||!HASH64.test(forecast_sha256)||digest(body)!==forecast_sha256) throw Error("volume forecast digest does not replay");
  if(forecast.claim_scope!=="RECORDED_FEED_VOLUME_ONLY"||forecast.outcome_status!=="PENDING") throw Error("coverage assessment requires a pending recorded-volume forecast");
  if(!forecast.source_hashes||!HASH64.test(forecast.source_hashes.input_sha256)) throw Error("volume forecast input digest is missing");
  const first=utcDayStart(forecast.training_start_day_utc),last=utcDayStart(forecast.training_end_day_utc);
  if(last<first) throw Error("forecast training window is reversed");
  const historyDays=integer(forecast.history_days_integer,"history day count",1n);
  if((last-first)/DAY_NS+1n!==historyDays) throw Error("forecast history dates disagree with its declared day count");
  const days=[];
  for(let day=first;day<=last;day+=DAY_NS) days.push(utcDayString(day));
  return {days,forecastSha:forecast_sha256,forecastInputSha:forecast.source_hashes.input_sha256};
}
function normalizeExpectedSources(value){
  if(!Array.isArray(value)||!value.length) throw Error("expected source list is required");
  const names=value.map((name,index)=>nonempty(name,"expected source "+index));
  if(new Set(names).size!==names.length) throw Error("expected sources must be unique");
  return names;
}
function parseCycles(rawText,expectedSources){
  if(typeof rawText!=="string") throw Error("scanner-health log text required");
  const lines=rawText.replace(/\r\n/g,"\n").split("\n").filter(line=>line.trim());
  const cycles=new Map();
  for(const [index,line] of lines.entries()){
    let row;
    try{row=JSON.parse(line)}catch{throw Error("invalid scanner-health JSONL row "+(index+1))}
    if(row?.schema!=="uho.scanner-health.v2") continue;
    if(typeof row.scan_cycle_id!=="string"||!CYCLE_ID.test(row.scan_cycle_id)) throw Error("scanner-health cycle ID is invalid");
    const start=utcNs(row.started_at_utc,"scan start"),end=utcNs(row.completed_at_utc,"scan completion");
    if(end<start) throw Error("scan completion precedes scan start");
    if(typeof row.source!=="string"||!row.source.trim()) throw Error("scan source is invalid");
    const sourceState=["COMPLETE","PARTIAL","FAILED"].includes(row.source_state)?row.source_state:"INVALID";
    if(!cycles.has(row.scan_cycle_id)) cycles.set(row.scan_cycle_id,{id:row.scan_cycle_id,start,end,rows:[],sourceOrderValid:true});
    const cycle=cycles.get(row.scan_cycle_id);
    if(cycle.rows.some(item=>item.source===row.source)) throw Error("duplicate source row in scan cycle");
    if(start<cycle.start) cycle.start=start;
    if(end>cycle.end) cycle.end=end;
    cycle.rows.push({source:row.source,state:sourceState});
  }
  for(const cycle of cycles.values()){
    cycle.sourceOrderValid=cycle.rows.length===expectedSources.length&&cycle.rows.every((row,index)=>row.source===expectedSources[index]);
    cycle.allSourcesComplete=cycle.sourceOrderValid&&cycle.rows.every(row=>row.state==="COMPLETE");
  }
  return {cycles,rows:BigInt(lines.length),normalized:lines.length?lines.join("\n")+"\n":""};
}
function ceilSeconds(gapNs){return gapNs<=0n?0n:(gapNs+NS_PER_SECOND-1n)/NS_PER_SECOND;}
function gapSummary(day,cycles,dayStart,dayEnd,maxGapSeconds){
  const inWindow=cycles.filter(cycle=>cycle.start>=dayStart&&cycle.end<=dayEnd).sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:a.id.localeCompare(b.id));
  const boundary=cycles.filter(cycle=>cycle.start<dayEnd&&cycle.end>dayStart&&!inWindow.includes(cycle));
  const gaps=[];
  if(inWindow.length){
    gaps.push(ceilSeconds(inWindow[0].start-dayStart));
    for(let i=1;i<inWindow.length;i++) gaps.push(ceilSeconds(inWindow[i].start-inWindow[i-1].end));
    gaps.push(ceilSeconds(dayEnd-inWindow.at(-1).end));
  }
  const maximumGap=gaps.length?gaps.reduce((a,b)=>a>b?a:b):null;
  const certificatesMissing=inWindow.filter(cycle=>cycle.certificate_status!=="PASS").length;
  const sourceIncomplete=inWindow.filter(cycle=>!cycle.allSourcesComplete).length;
  const blockers=[];
  if(!inWindow.length) blockers.push("NO_CERTIFIED_SCAN_CYCLE_IN_DAY");
  if(boundary.length) blockers.push("CYCLE_CROSSES_UTC_DAY_BOUNDARY");
  if(certificatesMissing) blockers.push("SCAN_CERTIFICATE_MISSING_OR_INVALID");
  if(sourceIncomplete) blockers.push("ONE_OR_MORE_SOURCES_NOT_COMPLETE");
  if(maximumGap===null||maximumGap>maxGapSeconds) blockers.push("SCAN_GAP_EXCEEDS_POLICY");
  return {
    day_utc:day,
    scan_cycles_integer:String(inWindow.length),
    certified_cycles_integer:String(inWindow.length-certificatesMissing),
    all_sources_complete_cycles_integer:String(inWindow.length-sourceIncomplete),
    boundary_cycles_excluded_integer:String(boundary.length),
    maximum_sampling_gap_seconds_integer:maximumGap===null?null:maximumGap.toString(),
    status:blockers.length?"NOT_SCOREABLE":"PASS",
    blockers
  };
}
function coverageBody(forecast,rawHealthLog,certificates,expectedSources,producerCodeHashes,scannerRunnerSource,options,runnerSource){
  const f=validateForecast(forecast);
  const sources=normalizeExpectedSources(expectedSources);
  if(!producerCodeHashes||typeof producerCodeHashes!=="object"||Array.isArray(producerCodeHashes)) throw Error("scanner producer source hashes are required");
  const hashNames=Object.keys(producerCodeHashes).sort();
  if(!hashNames.length||hashNames.some(name=>!name||typeof producerCodeHashes[name]!=="string"||!HASH64.test(producerCodeHashes[name]))) throw Error("scanner producer source hashes are invalid");
  if(typeof scannerRunnerSource!=="string"||!scannerRunnerSource) throw Error("scanner-health runner source is required");
  if(typeof runnerSource!=="string") throw Error("coverage runner source must be text");
  const expectedInterval=integer(options?.expectedIntervalSecondsInteger??"3600","expected scan interval",1n,86400n);
  const maximumGap=integer(options?.maximumGapSecondsInteger??"5400","maximum sampling gap",1n,86400n);
  if(maximumGap>expectedInterval*2n) throw Error("maximum sampling gap cannot exceed twice the declared scan interval");
  const parsed=parseCycles(rawHealthLog,sources);
  if(!Array.isArray(certificates)) throw Error("scan-health certificates must be an array");
  const certById=new Map();
  for(const certificate of certificates){
    if(!certificate||typeof certificate!=="object"||Array.isArray(certificate)||typeof certificate.scan_cycle_id!=="string") throw Error("scan-health certificate object is invalid");
    const id=certificate.scan_cycle_id;
    if(certById.has(id)) throw Error("duplicate scan-health certificate");
    if(!parsed.cycles.has(id)) throw Error("scan-health certificate references a cycle absent from the log");
    if(typeof certificate.certificate_sha256!=="string"||!HASH64.test(certificate.certificate_sha256)) throw Error("scan-health certificate digest is invalid");
    const sourceListMatches=Array.isArray(certificate.source_names)&&canonical(certificate.source_names)===canonical(sources);
    const valid=sourceListMatches&&verifyUhoScannerHealthCertificate(certificate,rawHealthLog,producerCodeHashes,scannerRunnerSource);
    certById.set(id,{certificate,valid});
  }
  for(const cycle of parsed.cycles.values()){
    const match=certById.get(cycle.id);
    cycle.certificate_status=match?.valid?"PASS":match?"INVALID":"MISSING";
    if(match?.valid){
      const startValues=cycle.rows.map((_,index)=>index);
      if(startValues.length!==sources.length) cycle.allSourcesComplete=false;
    }
  }
  const daily=f.days.map(day=>{
    const start=utcDayStart(day),end=start+DAY_NS;
    return gapSummary(day,[...parsed.cycles.values()],start,end,maximumGap);
  });
  const ready=daily.every(day=>day.status==="PASS");
  const scanCertificateDigests=[...certById.entries()].map(([id,item])=>({scan_cycle_id:id,certificate_sha256:item.certificate.certificate_sha256})).sort((a,b)=>a.scan_cycle_id.localeCompare(b.scan_cycle_id));
  return {
    schema:"uho.volume-forecast-coverage-certificate.v1",
    claim_scope:"RECORDED_VOLUME_SCAN_COVERAGE_ONLY",
    forecast_sha256:f.forecastSha,
    forecast_input_sha256:f.forecastInputSha,
    forecast_attestation:"HASH_AND_SCHEMA_CHECK_ONLY_FORECAST_REPLAY_SEPARATE",
    training_start_day_utc:f.days[0],
    training_end_day_utc:f.days.at(-1),
    training_day_count_integer:String(f.days.length),
    scan_log_sha256:sha256(parsed.normalized),
    scan_log_prefix_rows_integer:parsed.rows.toString(),
    expected_source_names:sources,
    policy:{
      expected_scan_interval_seconds_integer:expectedInterval.toString(),
      maximum_sampling_gap_seconds_integer:maximumGap.toString(),
      required_source_state:"COMPLETE",
      required_scan_certificate:"uho.scanner-health-certificate.v1"
    },
    scan_certificate_sha256s:scanCertificateDigests,
    daily_coverage:daily,
    coverage_status:ready?"POLICY_MET":"POLICY_NOT_MET",
    scoreability:ready?"COVERAGE_POLICY_MET_NOT_SOURCE_COMPLETENESS_PROOF":"NOT_SCOREABLE_COVERAGE_POLICY_BLOCKED",
    evidence_attestation:"HTTP_AND_FEED_PARSER_STATUS_ONLY",
    limitations:["NO_PUBLISHER_AUTHENTICATION","NO_PROOF_OF_UNSEEN_STORY_ABSENCE","SAMPLING_POLICY_IS_NOT_CONTINUOUS_NETWORK_OBSERVATION"],
    evaluator_source_sha256:sha256(sourceCode()),
    scanner_health_evaluator_source_sha256:sha256(readFileSync(new URL("./scanner_health.mjs",import.meta.url),"utf8")),
    scanner_runner_source_sha256:sha256(scannerRunnerSource),
    runner_source_sha256:sha256(runnerSource)
  };
}

export function createUhoVolumeCoverageCertificate(forecast,rawHealthLog,certificates,expectedSources,producerCodeHashes,scannerRunnerSource,options={},runnerSource=""){
  const body=coverageBody(forecast,rawHealthLog,certificates,expectedSources,producerCodeHashes,scannerRunnerSource,options,runnerSource);
  return {...body,coverage_certificate_sha256:digest(body)};
}

export function verifyUhoVolumeCoverageCertificate(certificate,forecast,rawHealthLog,certificates,expectedSources,producerCodeHashes,scannerRunnerSource,options={},runnerSource=""){
  try{
    if(!certificate||typeof certificate!=="object"||Array.isArray(certificate)) return false;
    const {coverage_certificate_sha256,...body}=certificate;
    if(typeof coverage_certificate_sha256!=="string"||!HASH64.test(coverage_certificate_sha256)||digest(body)!==coverage_certificate_sha256) return false;
    if(certificate.schema!=="uho.volume-forecast-coverage-certificate.v1") return false;
    const snapshot=snapshotPrefix(rawHealthLog,certificate.scan_log_prefix_rows_integer);
    const replay=createUhoVolumeCoverageCertificate(forecast,snapshot,certificates,expectedSources,producerCodeHashes,scannerRunnerSource,options,runnerSource);
    return canonical(replay)===canonical(certificate);
  }catch{return false;}
}
