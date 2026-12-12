import {createHash} from "node:crypto";

const HASH=/^[0-9a-f]{64}$/;
const INTEGER=/^[1-9][0-9]*$/;

function exactKeys(value,keys,label){
 if(!value||typeof value!=="object"||Array.isArray(value))throw Error(label+" must be an object");
 const actual=Object.keys(value).sort(),expected=[...keys].sort();
 if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error(label+" has missing or unrecognized fields");
}

function httpsUrl(value,label){
 if(typeof value!=="string")throw Error(label+" must be HTTPS");
 let parsed;try{parsed=new URL(value)}catch{throw Error(label+" must be HTTPS")}
 if(parsed.protocol!=="https:"||!parsed.hostname||parsed.username||parsed.password)throw Error(label+" must be HTTPS");
}

function validDate(value){
 if(typeof value!=="string"||!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value))return false;
 const milliseconds=Date.parse(value+"T00:00:00Z");
 return Number.isSafeInteger(milliseconds)&&new Date(milliseconds).toISOString().slice(0,10)===value;
}

export function checkSourceManifest(manifest,rows){
 exactKeys(manifest,["schema","retrieved_date_utc","artifacts"],"source manifest");
 if(manifest.schema!=="tabak.source-archive-manifest.v1")throw Error("unsupported source manifest schema");
 if(!validDate(manifest.retrieved_date_utc))throw Error("retrieved_date_utc must be a valid UTC date");
 if(!Array.isArray(manifest.artifacts)||!manifest.artifacts.length)throw Error("source manifest artifacts are required");
 if(!Array.isArray(rows))throw Error("ledger must be an array");
 const rowById=new Map();
 for(const row of rows){
  if(!row||typeof row.id!=="string"||!row.id||typeof row.source!=="string"||!row.source)throw Error("ledger record id and source are required");
  if(rowById.has(row.id))throw Error("duplicate ledger record id "+row.id);
  rowById.set(row.id,row);
 }
 const artifactIds=new Set(),fileNames=new Set(),mappedRows=new Set();
 for(const [index,artifact] of manifest.artifacts.entries()){
  exactKeys(artifact,["id","source_url","artifact_url","revision","file_name","media_type","byte_length","sha256","record_ids"],"artifact["+index+"]");
  for(const key of ["id","revision","file_name","media_type","byte_length","sha256"]){if(typeof artifact[key]!=="string"||!artifact[key])throw Error("artifact["+index+"]."+key+" is required")}
  if(artifactIds.has(artifact.id))throw Error("duplicate artifact id "+artifact.id);
  if(fileNames.has(artifact.file_name))throw Error("duplicate artifact file_name "+artifact.file_name);
  artifactIds.add(artifact.id);fileNames.add(artifact.file_name);
  httpsUrl(artifact.source_url,"artifact source_url");httpsUrl(artifact.artifact_url,"artifact artifact_url");
  if(!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(artifact.file_name)||artifact.file_name.includes(".."))throw Error("artifact file_name must be a simple basename");
  if(artifact.media_type!=="application/pdf")throw Error("unsupported source artifact media_type");
  if(!INTEGER.test(artifact.byte_length))throw Error("artifact byte_length must be a positive integer string");
  if(!HASH.test(artifact.sha256))throw Error("artifact sha256 must be lowercase SHA-256");
  if(!Array.isArray(artifact.record_ids)||!artifact.record_ids.length||artifact.record_ids.some(id=>typeof id!=="string"||!id))throw Error("artifact record_ids are required");
  if(new Set(artifact.record_ids).size!==artifact.record_ids.length)throw Error("duplicate artifact record_id");
  const sorted=[...artifact.record_ids].sort();
  if(JSON.stringify(artifact.record_ids)!==JSON.stringify(sorted))throw Error("artifact record_ids must be sorted");
  for(const id of artifact.record_ids){
   const row=rowById.get(id);
   if(!row)throw Error("artifact maps unknown ledger record "+id);
   if(row.source!==artifact.source_url)throw Error("artifact source_url does not match ledger record "+id);
   if(mappedRows.has(id))throw Error("ledger record mapped more than once: "+id);
   mappedRows.add(id);
  }
 }
 if(mappedRows.size!==rowById.size||[...rowById.keys()].some(id=>!mappedRows.has(id)))throw Error("source manifest must map every ledger record exactly once");
 return {artifact_count:String(manifest.artifacts.length),record_count:String(rows.length)};
}

export function verifySourceManifest(manifest,rows,readArtifact){
 const summary=checkSourceManifest(manifest,rows);
 if(typeof readArtifact!=="function")throw Error("source archive reader is required");
 const verified=[];
 for(const artifact of manifest.artifacts){
  const bytes=readArtifact(artifact.file_name);
  if(!(bytes instanceof Uint8Array))throw Error("source archive is missing or unreadable: "+artifact.file_name);
  if(String(bytes.byteLength)!==artifact.byte_length)throw Error("source archive byte length mismatch: "+artifact.id);
  if(artifact.media_type==="application/pdf"&&Buffer.from(bytes.subarray(0,5)).toString("ascii")!=="%PDF-")throw Error("source archive PDF signature mismatch: "+artifact.id);
  const sha=createHash("sha256").update(bytes).digest("hex");
  if(sha!==artifact.sha256)throw Error("source archive SHA-256 mismatch: "+artifact.id);
  verified.push({id:artifact.id,byte_length:artifact.byte_length,sha256:sha});
 }
 return {schema:"tabak.source-archive-certificate.v1",result:"PASS",artifact_count:summary.artifact_count,record_count:summary.record_count,artifacts:verified};
}
