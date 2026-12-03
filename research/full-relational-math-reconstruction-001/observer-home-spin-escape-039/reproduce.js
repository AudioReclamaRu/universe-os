"use strict";
// Transport-only wrapper, no changes to the frozen planner.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {normalize,duplicateAudit}=require("./source_adapter.js"),api=require("./decision.js");
const meta=JSON.parse(fs.readFileSync(path.join(__dirname,"SOURCE.json"),"utf8"));
const blob=bytes=>crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
if(process.argv[2]==="selftest"){console.log(JSON.stringify(api.tests()));}
else{
 if(!process.argv[2])throw Error("usage: node reproduce.js spambase.data | selftest");
 const raw=fs.readFileSync(process.argv[2]);
 if(blob(raw)!==meta.git_blob)throw Error("raw archive hash mismatch");
 if(blob(fs.readFileSync(path.join(__dirname,"decision.js")))!==meta.code_blob)throw Error("frozen algorithm hash mismatch");
 if(blob(fs.readFileSync(path.join(__dirname,"source_adapter.js")))!==meta.adapter_blob)throw Error("source adapter hash mismatch");
 const csv=normalize(raw.toString("utf8"));
 if(blob(Buffer.from(csv,"utf8"))!==meta.normalized_csv_git_blob)throw Error("normalized archive hash mismatch");
 const report=api.run(csv);
 console.log(JSON.stringify({...report,source:meta,duplicate_audit:duplicateAudit(csv,report.protocol.partitions)}));
}
