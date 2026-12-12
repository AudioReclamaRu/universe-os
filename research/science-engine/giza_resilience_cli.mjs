import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {exactJSON,petrieAudit} from "./archive_bridge.mjs";
import {verifyCertificate} from "./engine.mjs";
import {report,verifyWitness,canonical} from "./relational_resilience.mjs";

function makeGizaAdapter({exactJSON,petrieAudit,report,verifyWitness,verifyCertificate}){
  function analyze(raw,cap="32"){
    const registry=exactJSON(raw);
    const p=petrieAudit(registry,1n);
    if(p.blocked.length)throw Error("unobserved or incompatible archive rows cannot be silently omitted");
    // A fixed-k midpoint cannot be reused for a varying k if the original
    // uncertainty is asymmetric. Admit only symmetric summed source boxes.
    if(p.rows.some(x=>x.v-x.lo!==x.hi-x.v))throw Error("asymmetric source bounds require a different adapter");
    const rows=p.records;
    const r=report(rows,cap);
    return {schema:"tabak.giza-resilience.v1",
      archive_scope:"Petrie section 64 additive closure conditional on the published source frame and probable-error boxes",
      uncertainty_kind:"published_probable_error_not_standard_deviation",
      source_lineage:"one historical publication, not independent replication",
      normalization:String(p.normalization),source_rows:String(rows.length),
      resilience:r};
  }
  function test(raw){
    const j=exactJSON(raw),p=petrieAudit(j,1n),q=analyze(raw),r=q.resilience,b=r.baseline;
    const passed=[];function check(n,v){if(!v)throw Error("FAIL "+n);passed.push(n)}
    check("sixteen admitted historical rows and no blocked rows",p.rows.length===16&&p.blocked.length===0);
    check("all original summed uncertainty bounds symmetric",p.rows.every(x=>x.v-x.lo===x.hi-x.v));
    check("source bridge exact equivalence across tested tolerance grid",[0n,1n,13n,14n,32n].every(k=>{
      const native=petrieAudit(j,k);
      return native.rows.every(x=>{const row=p.records.find(y=>y.id==="PETRIE64-"+x.id);return row&&BigInt(row.value)-k*BigInt(row.u)===2n*x.lo&&BigInt(row.value)+k*BigInt(row.u)===2n*x.hi&&BigInt(row.scale)===2n*p.normalization})
    }));
    check("minimum integer multiplier 14",b.status==="FEASIBLE"&&b.minimum_k==="14");
    check("independent native overlap transition",petrieAudit(j,13n).overlap.size===15&&petrieAudit(j,14n).overlap.size===16);
    check("constructive integer witness",verifyWitness(p.records,14n,b.witness));
    check("predecessor strict cycle",b.predecessor.k==="13"&&verifyCertificate(b.predecessor.obstruction,p.records,13n));
    check("unique limiting historical row",r.row_deletion.filter(x=>x.after.minimum_k==="1").length===1&&r.row_deletion.find(x=>x.removed[0]==="PETRIE64-QC_NE").after.minimum_k==="1"&&r.row_deletion.filter(x=>x.removed[0]!=="PETRIE64-QC_NE").every(x=>x.after.minimum_k==="14"));
    check("removing common source is no evidence",r.lineage_deletion.find(x=>x.lineage==="PETRIE_1883_INTERIOR").after.status==="NO_EVIDENCE");
    check("structural redundancy loss recorded",b.structure.cycle_rank==="15"&&r.row_deletion.find(x=>x.removed[0]==="PETRIE64-QC_NE").after.structure.cycle_rank==="14");
    return {passed:String(passed.length),tests:passed,result:q};
  }
  return {analyze,test};
}

const {analyze,test}=makeGizaAdapter({exactJSON,petrieAudit,report,verifyWitness,verifyCertificate});
const [cmd,file,arg]=process.argv.slice(2);
const here=p=>new URL(p,import.meta.url);
const read=p=>readFileSync(p,"utf8");
const normal=s=>s.replace(/\r\n/g,"\n");
const sha=s=>createHash("sha256").update(normal(s),"utf8").digest("hex");
const raw=read(file??here("../../giza/registry.json"));
const bytes=Buffer.from(normal(raw),"utf8");
const blob=createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
const pins=JSON.parse(read(here("./archive_pins.json")));
if(blob!==pins.registry.blob)throw Error("pinned registry bytes required");
function certificate(){
  const result=analyze(raw);
  const body={schema:"tabak.giza-resilience-certificate.v1",source_blob:blob,registry_sha256:sha(raw),
    bridge_sha256:sha(read(here("./archive_bridge.mjs"))),engine_sha256:sha(read(here("./engine.mjs"))),
    resilience_sha256:sha(read(here("./relational_resilience.mjs"))),runner_sha256:sha(read(here("./giza_resilience_cli.mjs"))),
    pins_sha256:sha(read(here("./archive_pins.json"))),result};
  return {...body,certificate_sha256:sha(canonical(body))};
}
function verify(c){try{return canonical(certificate())===canonical(c)}catch{return false}}
if(cmd==="test"){
  const t=test(raw),c=certificate();
  if(!verify(c)||verify({...c,result:{...c.result,normalization:"1"}}))throw Error("Giza certificate replay failure");
  console.log(JSON.stringify({passed:t.passed,tests:t.tests,certificate_checks:"2",minimum_k:c.result.resilience.baseline.minimum_k,certificate_sha256:c.certificate_sha256},null,2));
}else if(cmd==="certify"){console.log(JSON.stringify(certificate(),null,2))}
else if(cmd==="verify"&&file&&arg){const ok=verify(JSON.parse(read(arg)));console.log(ok?"PASS":"FAIL");process.exitCode=ok?0:1}
else{console.error("Usage: node giza_resilience_cli.mjs test [registry.json] | certify [registry.json] | verify registry.json certificate.json");process.exitCode=2}
