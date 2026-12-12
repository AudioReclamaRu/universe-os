import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import {checkSourceManifest,verifySourceManifest} from "./source_archive.mjs";

function readJson(path){return JSON.parse(readFileSync(path,"utf8"))}
function digest(bytes){return createHash("sha256").update(bytes).digest("hex")}

function test(){
 let checks=0;
 const bytes=Buffer.from("%PDF-1.7\nsynthetic source archive","utf8");
 const rows=[{id:"R1",source:"https://example.org/paper"}];
 const manifest={
  schema:"tabak.source-archive-manifest.v1",
  retrieved_date_utc:"2026-12-12",
  artifacts:[{
   id:"PAPER",
   source_url:"https://example.org/paper",
   artifact_url:"https://example.org/paper.pdf",
   revision:"v1",
   file_name:"paper.pdf",
   media_type:"application/pdf",
   byte_length:String(bytes.length),
   sha256:digest(bytes),
   record_ids:["R1"]
  }]
 };
 function check(fn){fn();checks++}
 check(()=>assert.deepEqual(checkSourceManifest(manifest,rows),{artifact_count:"1",record_count:"1"}));
 check(()=>assert.equal(verifySourceManifest(manifest,rows,name=>name==="paper.pdf"?bytes:null).result,"PASS"));
 check(()=>assert.throws(()=>verifySourceManifest(manifest,rows,()=>Buffer.from("changed")),/mismatch/i));
 const sameLengthTamper=Buffer.from(bytes);sameLengthTamper[sameLengthTamper.length-1]^=1;
 check(()=>assert.throws(()=>verifySourceManifest(manifest,rows,()=>sameLengthTamper),/SHA-256 mismatch/i));
 check(()=>assert.throws(()=>checkSourceManifest({...manifest,artifacts:[{...manifest.artifacts[0],file_name:"..\\paper.pdf"}]},rows),/file_name/i));
 check(()=>assert.throws(()=>checkSourceManifest({...manifest,artifacts:[{...manifest.artifacts[0],source_url:"https://example.org/other"}]},rows),/source_url/i));
 check(()=>assert.throws(()=>checkSourceManifest({...manifest,artifacts:[{...manifest.artifacts[0],record_ids:[]}]},rows),/record_ids/i));
 check(()=>assert.throws(()=>checkSourceManifest({...manifest,retrieved_date_utc:"2026-02-30"},rows),/date/i));
 check(()=>assert.throws(()=>checkSourceManifest({...manifest,artifacts:[...manifest.artifacts,{...manifest.artifacts[0],id:"PAPER2",file_name:"paper2.pdf",record_ids:["R1"]}]},rows),/mapped more than once/i));
 check(()=>assert.throws(()=>verifySourceManifest(manifest,rows,()=>Buffer.concat([Buffer.from("X"),bytes.subarray(1)])),/PDF/i));
 console.log("TABAK source provenance: "+checks+" checks passed");
}

const [command,ledgerPath,manifestPath,archiveDirectory]=process.argv.slice(2);
if(command==="test")test();
else if(command==="check-manifest"){
 if(!ledgerPath||!manifestPath)throw Error("check-manifest LEDGER.json SOURCE_MANIFEST.json");
 const result=checkSourceManifest(readJson(manifestPath),readJson(ledgerPath));
 console.log("PASS MANIFEST artifacts="+result.artifact_count+" records="+result.record_count);
}
else if(command==="verify"){
 if(!ledgerPath||!manifestPath||!archiveDirectory)throw Error("verify LEDGER.json SOURCE_MANIFEST.json ARCHIVE_DIRECTORY");
 const result=verifySourceManifest(readJson(manifestPath),readJson(ledgerPath),fileName=>readFileSync(resolve(archiveDirectory,fileName)));
 console.log("PASS VERIFIED_SOURCES artifacts="+result.artifact_count+" records="+result.record_count);
}
else {console.error("Usage: node source_cli.mjs test | check-manifest LEDGER.json SOURCE_MANIFEST.json | verify LEDGER.json SOURCE_MANIFEST.json ARCHIVE_DIRECTORY");process.exitCode=2}
