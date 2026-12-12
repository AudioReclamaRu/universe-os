import {readFileSync,writeFileSync,renameSync,unlinkSync} from "node:fs";
import {resolve} from "node:path";
import {Engine,json,selfTest,validate,createAuditCertificate,verifyAuditCertificate} from "./engine.mjs";
import {checkSourceManifest} from "./source_archive.mjs";
const [cmd,file,arg,paramArg,scaleArg,manifestFile] = process.argv.slice(2);
const demo=new URL("./optical_clocks.json",import.meta.url);
function read(p){return JSON.parse(readFileSync(p,"utf8"))}
if(cmd==="test"){console.log(json(selfTest(read(demo))));}
else if(cmd==="audit"){const k=BigInt(arg??"2"),scale=BigInt(paramArg??"1000000000000000000");console.log(json(new Engine(read(file??demo)).audit(k,scale)));}
else if(cmd==="certify"){
 if(!file||!arg)throw Error("certify LEDGER.json CERTIFICATE.json [integer-k] [integer-output-scale]");
 const target=resolve(arg);
 if(resolve(file)===target)throw Error("certificate path must differ from ledger path");
 const inputText=readFileSync(file,"utf8"),engineSource=readFileSync(new URL("./engine.mjs",import.meta.url),"utf8"),runnerSource=readFileSync(new URL("./cli.mjs",import.meta.url),"utf8"),sourceManifestText=manifestFile?readFileSync(manifestFile,"utf8"):null,sourceValidatorText=manifestFile?readFileSync(new URL("./source_archive.mjs",import.meta.url),"utf8"):null;
 if(sourceManifestText!==null)checkSourceManifest(JSON.parse(sourceManifestText),JSON.parse(inputText));
 const certificate=createAuditCertificate(inputText,engineSource,runnerSource,BigInt(paramArg??"2"),BigInt(scaleArg??"1000000000000000000"),sourceManifestText,sourceValidatorText);
 const temporary=target+".tmp-"+process.pid;
 try{writeFileSync(temporary,json(certificate)+"\n",{flag:"wx"});renameSync(temporary,target)}
 catch(error){try{unlinkSync(temporary)}catch{};throw error}
 console.log("CERTIFIED "+certificate.certificate_sha256);
}
else if(cmd==="verify"){
 if(!file||!arg)throw Error("verify LEDGER.json CERTIFICATE.json");
 const inputText=readFileSync(file,"utf8"),engineSource=readFileSync(new URL("./engine.mjs",import.meta.url),"utf8"),runnerSource=readFileSync(new URL("./cli.mjs",import.meta.url),"utf8"),sourceManifestText=paramArg?readFileSync(paramArg,"utf8"):null,sourceValidatorText=paramArg?readFileSync(new URL("./source_archive.mjs",import.meta.url),"utf8"):null,certificate=read(arg);
 if(sourceManifestText!==null)checkSourceManifest(JSON.parse(sourceManifestText),JSON.parse(inputText));
 const valid=verifyAuditCertificate(certificate,inputText,engineSource,runnerSource,sourceManifestText,sourceValidatorText);
 console.log(valid?"PASS "+certificate.certificate_sha256:"FAIL");
 process.exitCode=valid?0:1;
}
else if(cmd==="append"){
 if(!file||!arg)throw Error("append LEDGER.json RECORD.json");
 const rows=read(file),r=read(arg);validate(r);const engine=new Engine(rows);engine.add(r);
 const tmp=file+".tmp-"+process.pid;writeFileSync(tmp,json(engine.rows)+"\n",{flag:"wx"});
 try{renameSync(tmp,file)}catch(e){unlinkSync(tmp);throw e}
 console.log(json(engine.audit()));
}else {console.error("Usage: node cli.mjs test | audit [LEDGER.json] [k] [integer-output-scale] | certify LEDGER.json CERTIFICATE.json [k] [integer-output-scale] [SOURCE_MANIFEST.json] | verify LEDGER.json CERTIFICATE.json [SOURCE_MANIFEST.json] | append LEDGER.json RECORD.json");process.exitCode=2}
