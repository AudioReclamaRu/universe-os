import assert from "node:assert/strict";
import {createAuditCertificate,verifyAuditCertificate} from "./engine.mjs";

const rows=[
  {id:"ab",scope:"synthetic",numerator:"A",denominator:"B",value:"20",u:"0",scale:"10",uncertainty_kind:"synthetic_closed_interval",source:"https://example.org/a",locator:"fixture row a",lineage:["fixture"]},
  {id:"bc",scope:"synthetic",numerator:"B",denominator:"C",value:"30",u:"0",scale:"10",uncertainty_kind:"synthetic_closed_interval",source:"https://example.org/b",locator:"fixture row b",lineage:["fixture"]},
  {id:"ac",scope:"synthetic",numerator:"A",denominator:"C",value:"70",u:"0",scale:"10",uncertainty_kind:"synthetic_closed_interval",source:"https://example.org/c",locator:"fixture row c",lineage:["fixture"]}
];
const input=JSON.stringify(rows),engineSource="synthetic engine source v1",runnerSource="synthetic runner source v1",manifestSource="synthetic source manifest v1",validatorSource="synthetic source validator v1";
const certificate=createAuditCertificate(input,engineSource,runnerSource,2n,100n,manifestSource,validatorSource);
assert.deepEqual(certificate,createAuditCertificate(input,engineSource,runnerSource,2n,100n,manifestSource,validatorSource));
const lfCertificate=createAuditCertificate(input+"\n",engineSource+"\n",runnerSource+"\n",2n,100n,manifestSource+"\n",validatorSource+"\n");
const crlfCertificate=createAuditCertificate((input+"\n").replace(/\n/g,"\r\n"),(engineSource+"\n").replace(/\n/g,"\r\n"),(runnerSource+"\n").replace(/\n/g,"\r\n"),2n,100n,(manifestSource+"\n").replace(/\n/g,"\r\n"),(validatorSource+"\n").replace(/\n/g,"\r\n"));
assert.deepEqual(lfCertificate,crlfCertificate);
const manifestFree=createAuditCertificate(input,engineSource,runnerSource,2n,100n);
assert.equal(manifestFree.source_manifest_sha256,null);
assert.equal(verifyAuditCertificate(manifestFree,input,engineSource,runnerSource),true);
assert.equal(verifyAuditCertificate(manifestFree,input,engineSource,runnerSource,manifestSource),false);
assert.equal(verifyAuditCertificate(certificate,input,engineSource,runnerSource,manifestSource,validatorSource),true);
assert.equal(verifyAuditCertificate(Object.fromEntries(Object.entries(certificate).reverse()),input,engineSource,runnerSource,manifestSource,validatorSource),true);
assert.equal(verifyAuditCertificate(certificate,input+" ",engineSource,runnerSource,manifestSource,validatorSource),false);
assert.equal(verifyAuditCertificate(certificate,input,engineSource+" ",runnerSource,manifestSource,validatorSource),false);
assert.equal(verifyAuditCertificate(certificate,input,engineSource,runnerSource+" ",manifestSource,validatorSource),false);
assert.equal(verifyAuditCertificate(certificate,input,engineSource,runnerSource,manifestSource+" ",validatorSource),false);
assert.equal(verifyAuditCertificate(certificate,input,engineSource,runnerSource,manifestSource,validatorSource+" "),false);
assert.equal(verifyAuditCertificate({...certificate,schema:"tampered"},input,engineSource,runnerSource,manifestSource,validatorSource),false);
const altered=structuredClone(certificate);
altered.results[0].count+=1;
assert.equal(verifyAuditCertificate(altered,input,engineSource,runnerSource,manifestSource,validatorSource),false);
assert.equal(Object.hasOwn(certificate,"records"),false);
assert.equal(JSON.stringify(certificate).includes("example.org"),false);
function integerOnly(value){
  if(typeof value==="number")assert(Number.isSafeInteger(value));
  if(Array.isArray(value))value.forEach(integerOnly);
  else if(value&&typeof value==="object")Object.values(value).forEach(integerOnly);
}
integerOnly(certificate);
assert.equal(certificate.results[0].ok,false);
assert.equal(certificate.parameters.k,"2");
assert.equal(certificate.parameters.output_scale,"100");
assert.throws(()=>createAuditCertificate(input,engineSource,runnerSource,-1n,100n),/tolerance/i);
assert.throws(()=>createAuditCertificate(input,engineSource,runnerSource,2n,0n),/scale/i);
console.log("TABAK reproducibility: 22 checks passed");
