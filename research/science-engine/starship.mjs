import {createHash} from "node:crypto";

const SHA256=/^[0-9a-f]{64}$/;
const INTEGER=/^(0|[1-9][0-9]*|-[1-9][0-9]*)$/;
const ENVELOPE_REQUIRED=["schema","source_contour","record_kind","created_at_ns","source_artifact_sha256","payload_sha256","subject_sha256","parent_sha256","state","measurements","admission","upstream_attestation"];
const ENVELOPE_OPTIONAL=["evaluation_status","evaluation_blockers","clock_basis","event_day_utc"];
const UHO_TOP_KEYS=["generated","events"];
const UHO_EVENT_KEYS=["id","title","category","confidence","timing","predicted_date","impact_window","current_signal","predicted_signal","market_impact","crypto_relevance","lead_time_days","summary","triggers"];
const UHO_RATIOS=["confidence","current_signal","predicted_signal","crypto_relevance"];

function exactKeys(value,required,optional=[],label="object") {
  if(!value||typeof value!=="object"||Array.isArray(value))throw Error(label+" must be an object");
  const actual=Object.keys(value).sort(),must=[...required].sort(),allowed=[...required,...optional].sort();
  if(must.some(k=>!Object.hasOwn(value,k))||actual.some(k=>!allowed.includes(k)))throw Error(label+" has missing or unrecognized fields");
}

function canonical(value) {
  if(value===null)return "null";
  if(typeof value==="string"||typeof value==="boolean")return JSON.stringify(value);
  if(typeof value==="number"||typeof value==="bigint")throw Error("numeric JSON values are forbidden; use canonical integer strings");
  if(Array.isArray(value))return "["+value.map(canonical).join(",")+"]";
  if(typeof value==="object")return "{"+Object.keys(value).sort().map(k=>JSON.stringify(k)+":"+canonical(value[k])).join(",")+"}";
  throw Error("unsupported canonical value");
}

function digest(value) {
  const bytes=typeof value==="string"?value:canonical(value);
  return createHash("sha256").update(bytes,"utf8").digest("hex");
}

function integer(value,label,{nonnegative=false,positive=false}={}) {
  if(typeof value!=="string"||!INTEGER.test(value))throw Error(label+" must be a canonical integer string");
  const result=BigInt(value);
  if(nonnegative&&result<0n)throw Error(label+" must be nonnegative");
  if(positive&&result<=0n)throw Error(label+" must be positive");
  return result;
}

function sha(value,label) {
  if(typeof value!=="string"||!SHA256.test(value))throw Error(label+" must be a lowercase SHA-256 digest");
  return value;
}

function validateEnvelopeBody(input) {
  exactKeys(input,ENVELOPE_REQUIRED,ENVELOPE_OPTIONAL,"envelope");
  if(input.schema!=="universe.starship-envelope.v1")throw Error("unsupported starship envelope schema");
  for(const key of ["source_contour","record_kind","state","admission","upstream_attestation"]) {
    if(typeof input[key]!=="string"||!input[key])throw Error(key+" must be a nonempty string");
  }
  integer(input.created_at_ns,"created_at_ns",{nonnegative:true});
  for(const key of ["source_artifact_sha256","payload_sha256","subject_sha256"])sha(input[key],key);
  if(!Array.isArray(input.parent_sha256))throw Error("parent_sha256 must be an array");
  const parents=input.parent_sha256.map((item,index)=>sha(item,"parent_sha256["+index+"]"));
  if(new Set(parents).size!==parents.length)throw Error("parent_sha256 must not contain duplicates");
  if(parents.some((item,index)=>index>0&&parents[index-1]>item))throw Error("parent_sha256 must be sorted");
  if(!Array.isArray(input.measurements))throw Error("measurements must be an array");
  const measurementNames=[];
  for(const [index,m] of input.measurements.entries()) {
    exactKeys(m,["name","value_integer","scale_integer","unit"],[],"measurement["+index+"]");
    if(typeof m.name!=="string"||!m.name)throw Error("measurement name is required");
    integer(m.value_integer,"measurement value");
    integer(m.scale_integer,"measurement scale",{positive:true});
    if(m.unit!=="DIMENSIONLESS")throw Error("starship ratio measurements must be dimensionless");
    measurementNames.push(m.name);
  }
  if(new Set(measurementNames).size!==measurementNames.length)throw Error("measurement names must be unique");
  if(Object.hasOwn(input,"evaluation_status")&&typeof input.evaluation_status!=="string")throw Error("evaluation_status must be a string");
  if(Object.hasOwn(input,"evaluation_blockers")&&(!Array.isArray(input.evaluation_blockers)||input.evaluation_blockers.some(x=>typeof x!=="string")))throw Error("evaluation_blockers must be string codes");
  if(Object.hasOwn(input,"clock_basis")&&typeof input.clock_basis!=="string")throw Error("clock_basis must be a string");
  if(Object.hasOwn(input,"event_day_utc"))integer(input.event_day_utc,"event_day_utc");
}

export function createScienceEnvelope(input) {
  const body={
    schema:"universe.starship-envelope.v1",
    ...input,
    parent_sha256:[...input.parent_sha256].sort(),
    measurements:[...input.measurements].sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)
  };
  validateEnvelopeBody(body);
  return {...body,certificate_sha256:digest(body)};
}

export function verifyScienceEnvelope(envelope) {
  try {
    exactKeys(envelope,[...ENVELOPE_REQUIRED,"certificate_sha256"],ENVELOPE_OPTIONAL,"envelope");
    const {certificate_sha256,...body}=envelope;
    validateEnvelopeBody(body);
    return sha(certificate_sha256,"certificate_sha256")===digest(body);
  } catch { return false; }
}

export function adaptAstraeaReceipt(receipt) {
  const keys=["schema","producer","source","domain","derivation","event_timestamp_ns","process_timestamp_ns","market_sequence_id","phase_sequence_id","normalized_input_sha256","feature_output_sha256","upstream_attestation","admission","receipt_sha256"];
  exactKeys(receipt,keys,[],"ASTRAEA receipt");
  const {receipt_sha256,...body}=receipt;
  if(receipt.schema!=="astraea-market-receipt-v1"||receipt.producer!=="ASTRAEA"||receipt.source!=="phase_fabric"||receipt.domain!=="market_observation"||receipt.admission!=="RECEIPT_ONLY")throw Error("ASTRAEA receipt contract mismatch");
  if(digest(body)!==sha(receipt_sha256,"receipt_sha256"))throw Error("ASTRAEA receipt digest mismatch");
  for(const key of ["event_timestamp_ns","process_timestamp_ns","market_sequence_id","phase_sequence_id"])integer(receipt[key],key,{nonnegative:true});
  const normalized=sha(receipt.normalized_input_sha256,"normalized_input_sha256");
  const feature=sha(receipt.feature_output_sha256,"feature_output_sha256");
  return createScienceEnvelope({
    source_contour:"astraea",
    record_kind:"market_observation_receipt",
    created_at_ns:receipt.process_timestamp_ns,
    source_artifact_sha256:receipt.receipt_sha256,
    payload_sha256:normalized,
    subject_sha256:feature,
    parent_sha256:[normalized,feature],
    state:"OBSERVATION_RECEIPT",
    measurements:[],
    admission:"RECEIPT_ONLY",
    upstream_attestation:"NOT_ATTESTED"
  });
}

function exactJson(raw) {
  if(typeof raw!=="string")throw Error("forecast JSON must be text");
  const quoted=raw.replace(/("(?:\\.|[^"\\])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,(token)=>token[0]==='"'?token:JSON.stringify(token));
  return JSON.parse(quoted);
}

function exactDecimalScale(token,places,label) {
  if(typeof token!=="string")throw Error(label+" numeric token is missing");
  const m=/^(-?)(0|[1-9]\d*)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(token);
  if(!m)throw Error(label+" has an invalid decimal token");
  const exponent=Number(m[4]||0);
  if(!Number.isSafeInteger(exponent)||Math.abs(exponent)>1000)throw Error(label+" exponent is out of range");
  const sign=m[1]==="-"?-1n:1n;
  const numerator=BigInt(m[2]+(m[3]||""))*sign;
  const power=places+exponent-(m[3]||"").length;
  if(power>=0)return numerator*10n**BigInt(power);
  const divisor=10n**BigInt(-power);
  if(numerator%divisor!==0n)throw Error(label+" lossy conversion prohibited");
  return numerator/divisor;
}

function utcTimestampNs(value) {
  if(typeof value!=="string")throw Error("generated timestamp is missing");
  const m=/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(?:\.(\d{1,9}))?(Z|\+00:00)?$/.exec(value);
  if(!m)throw Error("generated timestamp must be ISO UTC from the source clock");
  const milliseconds=Date.parse(m[1]+"Z");
  if(!Number.isSafeInteger(milliseconds)||new Date(milliseconds).toISOString().slice(0,19)!==m[1])throw Error("generated timestamp is invalid");
  return (BigInt(milliseconds)*1000000n+BigInt((m[2]||"").padEnd(9,"0"))).toString();
}

function utcDay(value) {
  if(typeof value!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error("predicted_date must be YYYY-MM-DD");
  const milliseconds=Date.parse(value+"T00:00:00.000Z");
  if(!Number.isSafeInteger(milliseconds)||new Date(milliseconds).toISOString().slice(0,10)!==value)throw Error("predicted_date is invalid");
  return (BigInt(milliseconds)/86400000n).toString();
}

function asUhoEvent(value,index) {
  exactKeys(value,UHO_EVENT_KEYS,[],"Uho event["+index+"]");
  for(const key of UHO_EVENT_KEYS.filter(k=>!UHO_RATIOS.includes(k)&&k!=="triggers")) {
    if(typeof value[key]!=="string")throw Error("Uho event["+index+"]."+key+" must be a string");
  }
  if(!value.id||!value.title||!Array.isArray(value.triggers)||value.triggers.some(x=>typeof x!=="string"))throw Error("Uho event["+index+"] has invalid text fields");
  const days=integer(value.lead_time_days,"lead_time_days",{nonnegative:true});
  if(days>36500n)throw Error("lead_time_days exceeds supported range");
  const measurements=UHO_RATIOS.map(name=>{
    const scaled=exactDecimalScale(value[name],4,name);
    if(scaled<0n||scaled>10000n)throw Error(name+" must be within the unit interval");
    return {name,value_integer:scaled.toString(),scale_integer:"10000",unit:"DIMENSIONLESS"};
  });
  return {measurements,event_day_utc:utcDay(value.predicted_date)};
}

export function captureUhoForecast(rawForecastJson,producerSource) {
  if(typeof producerSource!=="string"||!producerSource)throw Error("producer source text is required");
  const forecast=exactJson(rawForecastJson);
  exactKeys(forecast,UHO_TOP_KEYS,[],"Uho forecast");
  if(!Array.isArray(forecast.events))throw Error("Uho events must be an array");
  const eventIds=forecast.events.map((event,index)=>{
    if(!event||typeof event.id!=="string"||!event.id)throw Error("Uho event["+index+"] id is missing");
    return event.id;
  });
  if(new Set(eventIds).size!==eventIds.length)throw Error("duplicate Uho forecast id");
  const createdAt=utcTimestampNs(forecast.generated);
  const sourceArtifactSha=digest(rawForecastJson),producerSha=digest(producerSource);
  const envelopes=forecast.events.map((event,index)=>{
    const adapted=asUhoEvent(event,index);
    return createScienceEnvelope({
      source_contour:"uho_planety",
      record_kind:"forecast_candidate",
      created_at_ns:createdAt,
      source_artifact_sha256:sourceArtifactSha,
      payload_sha256:digest(event),
      subject_sha256:digest(event.id),
      parent_sha256:[producerSha],
      state:"FORECAST_CANDIDATE",
      measurements:adapted.measurements,
      admission:"ASTRAEA_SHADOW_ONLY",
      upstream_attestation:"NOT_ATTESTED",
      evaluation_status:"UNSCORED",
      evaluation_blockers:["MISSING_OPERATIONAL_EVENT_CRITERION","MISSING_ORIGINAL_EVIDENCE_LOCATOR"],
      clock_basis:"UHO_DATETIME_UTC_NAIVE_SOURCE_CONTRACT",
      event_day_utc:adapted.event_day_utc
    });
  });
  const body={
    schema:"universe.starship-batch.v1",
    source_contour:"uho_planety",
    created_at_ns:createdAt,
    source_artifact_sha256:sourceArtifactSha,
    producer_source_sha256:producerSha,
    candidate_count:String(envelopes.length),
    envelopes,
    admission:"ASTRAEA_SHADOW_ONLY",
    upstream_attestation:"NOT_ATTESTED"
  };
  return {...body,batch_sha256:digest(body)};
}

export function verifyUhoForecastBatch(batch,rawForecastJson,producerSource) {
  try {
    const expected=captureUhoForecast(rawForecastJson,producerSource);
    return canonical(batch)===canonical(expected);
  } catch { return false; }
}
