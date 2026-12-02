"use strict";
// Transport-only wrapper: preserves the frozen information_value.js algorithm.
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const {convertArff}=require("./convert_arff.js");
const api=require("./information_value.js");
const meta=JSON.parse(fs.readFileSync(path.join(__dirname,"SOURCE.json"),"utf8"));
const gitBlob=bytes=>crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
if(process.argv[2]==="selftest"){console.log(JSON.stringify(api.tests()));}
else{
 if(!process.argv[2])throw Error("usage: node reproduce.js vehicle.arff | selftest");
 const raw=fs.readFileSync(process.argv[2]);
 if(gitBlob(raw)!==meta.git_blob)throw Error("raw archive hash mismatch");
 const csv=convertArff(raw.toString("utf8"));
 if(gitBlob(Buffer.from(csv,"utf8"))!==meta.normalized_csv_git_blob)throw Error("normalized CSV hash mismatch");
 if(gitBlob(fs.readFileSync(path.join(__dirname,"information_value.js")))!==meta.code_blob)throw Error("frozen algorithm hash mismatch");
 if(gitBlob(fs.readFileSync(path.join(__dirname,"convert_arff.js")))!==meta.converter_blob)throw Error("converter hash mismatch");
 console.log(JSON.stringify({...api.run(csv),source:meta}));
}
