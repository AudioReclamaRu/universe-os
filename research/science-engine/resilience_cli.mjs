import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {report,verifyReport,selfTest,canonical} from "./relational_resilience.mjs";
const [cmd,file,arg,extra]=process.argv.slice(2);
const demo=new URL("./optical_clocks.json",import.meta.url);
const read=p=>readFileSync(p,"utf8");
const digest=s=>createHash("sha256").update(s.replace(/\r\n/g,"\n"),"utf8").digest("hex");
function envelope(input,cap){
  const result=report(JSON.parse(input),cap);
  const body={schema:"tabak.relational-resilience-certificate.v1",ledger_sha256:digest(input),
    engine_sha256:digest(read(new URL("./engine.mjs",import.meta.url))),
    module_sha256:digest(read(new URL("./relational_resilience.mjs",import.meta.url))),
    runner_sha256:digest(read(import.meta.url.startsWith("file:")?new URL(import.meta.url):process.argv[1])),
    search_cap:cap,result};
  return {...body,certificate_sha256:digest(canonical(body))};
}
function verify(input,certificate){
  try{return canonical(envelope(input,certificate.search_cap))===canonical(certificate)&&verifyReport(JSON.parse(input),certificate.result,certificate.search_cap)}catch{return false}
}
const print=x=>console.log(JSON.stringify(x,null,2));
if(cmd==="test"){
  const input=read(demo),tests=selfTest(JSON.parse(input)),c=envelope(input,"32");
  if(!verify(input,c)||!verify(input.replace(/\r?\n/g,"\r\n"),c)||verify(input,{...c,result:{...c.result,baseline:{...c.result.baseline,minimum_k:"12"}}})||verify(input.replace("210","211"),c))throw Error("certificate replay/tamper failure");
  print({...tests,certificate_checks:"4",certificate_sha256:c.certificate_sha256});
}else if(cmd==="report"){print(report(JSON.parse(read(file??demo)),arg??"1024"))}
else if(cmd==="certify"){print(envelope(read(file??demo),arg??"1024"))}
else if(cmd==="verify"&&file&&arg){const ok=verify(read(file),JSON.parse(read(arg)));console.log(ok?"PASS":"FAIL");process.exitCode=ok?0:1}
else{console.error("Usage: node resilience_cli.mjs test | report [LEDGER.json] [max-k] | certify [LEDGER.json] [max-k] | verify LEDGER.json CERTIFICATE.json");process.exitCode=2}
