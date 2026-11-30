// Node >=18, offline research control plane. No trading or network actions.
"use strict";
function check(v,msg){if(!v)throw Error(msg);}

function safeRelative(p){return typeof p==="string"&&p.length>0&&p.split("/").every(x=>x.length>0&&x!=="."&&x!==".."&&/^[A-Za-z0-9._-]+$/.test(x));}

function validateManifest(m){
 check(m.schema===1&&m.scope==="RESEARCH_REPLAY_ONLY"&&Array.isArray(m.entries)&&m.entries.length>0,"manifest schema");
 const ids=new Set();
 const validHash=(x,k)=>typeof x==="string"&&(k==="git"?/^[0-9a-f]{40}$/:k==="sha256"?/^[0-9a-f]{64}$/:/^$/).test(x);
 for(const e of m.entries){
  check(/^\d{3}b?$/.test(e.id)&&!ids.has(e.id),"duplicate or invalid id");ids.add(e.id);
  check(safeRelative(e.script)&&validHash(e.script_sha,"git")&&["node","python"].includes(e.runtime),"script identity");
  check(e.script.startsWith("observer-home-spin-escape-"+e.id.slice(0,3)+"/"),"script stage");
  check(e.runtime==="node"?e.script.endsWith(".js"):e.script.endsWith(".py"),"runtime suffix");
  check(typeof e.capability==="string"&&typeof e.provenance==="string"&&typeof e.verdict==="string"&&typeof e.status==="string"&&["status","scope"].includes(e.status_field)&&/^[A-Za-z_]+(?:\.[A-Za-z_]+)*$/.test(e.test_field)&&Number.isSafeInteger(e.checks)&&e.checks>0,"evidence contract");
  check(Array.isArray(e.inputs),"inputs");
  for(const x of e.inputs){check(["checkout","public","private"].includes(x.scope)&&safeRelative(x.path)&&validHash(x.sha,x.kind)&&typeof x.pass==="boolean","input identity");check(x.scope!=="private"||x.kind==="sha256","private identity");}
  check(["json","legacy_execution_metadata","private_digest"].includes(e.report.mode)&&validHash(e.report.sha,e.report.kind),"report identity");
  check(e.report.mode==="private_digest"?e.report.path===null&&e.report.kind==="sha256":safeRelative(e.report.path)&&e.report.kind==="git","report path");
  check(e.report.mode!=="legacy_execution_metadata"||e.id==="001","metadata exception not allowed");
 }
 return true;
}

function canonical(v){
 if(v===null)return "null";
 if(typeof v==="number"){check(Number.isFinite(v),"nonfinite value");return JSON.stringify(v);}
 if(typeof v==="string"||typeof v==="boolean")return JSON.stringify(v);
 if(Array.isArray(v))return "["+v.map(canonical).join(",")+"]";
 check(typeof v==="object"&&Object.getPrototypeOf(v)===Object.prototype,"non-JSON object");
 return "{"+Object.keys(v).sort().map(k=>JSON.stringify(k)+":"+canonical(v[k])).join(",")+"}";
}

function getField(o,path){return path.split(".").reduce((v,k)=>v!==null&&typeof v==="object"&&Object.prototype.hasOwnProperty.call(v,k)?v[k]:undefined,o);}

function parseJson(s){return JSON.parse(s);}

function select(m,stage){
 if(stage==="all")return m.entries.slice();
 const hits=m.entries.filter(e=>e.id===stage||e.id===stage+"b");
 check(hits.length>0,"unknown stage");return hits;
}

function result(e,execution,detail,extra={}){
 return {id:e.id,capability:e.capability,provenance:e.provenance,scientific_verdict:e.verdict,execution,detail,...extra,physical_admission:"NOT_AUTHORIZED_BY_REPLAY",trading_admission:"NOT_AUTHORIZED_BY_REPLAY"};
}

function runEntry(e,io){
 try{
  const verified=[];
  const read=(scope,path,sha,kind)=>{
   const f=io.read(scope,path);
   if(f===null)throw Object.assign(Error(scope+":"+path),{category:"BLOCKED_MISSING_INPUT"});
   if(io.hash(f.bytes,kind)!==sha)throw Object.assign(Error(scope+":"+path),{category:"HASH_MISMATCH"});
   verified.push(scope+":"+path);return f;
  };
  const script=read("checkout",e.script,e.script_sha,"git");
  let reference=null;
  if(e.report.path!==null)reference=read("checkout",e.report.path,e.report.sha,e.report.kind);
  const args=e.inputs.map(x=>({x,f:read(x.scope,x.path,x.sha,x.kind)})).filter(q=>q.x.pass).map(q=>q.f.path);
  const run=io.exec(e.runtime,script.path,args);
  if(!run.ok)return result(e,"EXECUTION_FAILED",run.reason,{verified});
  const stdout=run.stdout;
  let actual;try{actual=parseJson(io.decode(stdout));}catch{return result(e,"OUTPUT_INVALID","not JSON",{verified});}
  if(getField(actual,e.status_field)!==e.status||getField(actual,e.test_field)!==e.checks)return result(e,"CONTRACT_MISMATCH","status or check count",{verified});
  if(e.report.mode==="private_digest"){
   if(io.hash(stdout,"sha256")!==e.report.sha)return result(e,"REPORT_MISMATCH","private aggregate digest",{verified});
   return result(e,"BYTE_MATCH","private aggregate digest",{checks:e.checks,verified});
  }
  const normalized=io.decode(stdout).replace(/\n$/,"");
  const expectedText=io.decode(reference.bytes).replace(/\n$/,"");
  if(normalized===expectedText)return result(e,"BYTE_MATCH_EXCEPT_FINAL_LF","reference report",{checks:e.checks,verified});
  const expected=parseJson(expectedText);
  if(e.report.mode==="legacy_execution_metadata"){
   if(expected.execution!=="JS isolate on fetched archive text; no fresh checkout"||Object.prototype.hasOwnProperty.call(actual,"execution"))return result(e,"REPORT_MISMATCH","unexpected legacy metadata",{verified});
   const copy={...expected};delete copy.execution;
   if(canonical(actual)===canonical(copy))return result(e,"MATCH_DECLARED_METADATA_EXCEPTION","only archived execution field",{checks:e.checks,verified});
  }else if(canonical(actual)===canonical(expected))return result(e,"SEMANTIC_MATCH","exact JSON values; serialization differs",{checks:e.checks,verified});
  return result(e,"REPORT_MISMATCH","reference report values differ",{verified});
 }catch(err){
  return result(e,["BLOCKED_MISSING_INPUT","HASH_MISMATCH","BLOCKED_RUNTIME"].includes(err.category)?err.category:"EXECUTION_FAILED",err.category?String(err.message):"read/validation/runner failure");
 }
}

function accepted(x){return ["BYTE_MATCH","BYTE_MATCH_EXCEPT_FINAL_LF","MATCH_DECLARED_METADATA_EXCEPTION","SEMANTIC_MATCH"].includes(x.execution);}

function summarize(rows){
 const n=rows.filter(accepted).length;
 return {scope:"RESEARCH_REPLAY_ONLY",status:n===rows.length&&rows.length?"REPLAY_COMPLETE":"REPLAY_INCOMPLETE",selected:rows.length,reproduced:n,checks_reproduced:rows.filter(accepted).reduce((s,r)=>s+r.checks,0),physical_admission:"NOT_AUTHORIZED_BY_REPLAY",trading_admission:"NOT_AUTHORIZED_BY_REPLAY",rows};
}

function diagnosis(doc){
 check(doc&&doc.schema===1&&typeof doc.target_definition==="string"&&doc.target_definition.trim()&&Array.isArray(doc.cases)&&doc.cases.length>0&&doc.cases.length<=100000,"observation contract");
 const seen=new Set(),homes=new Map(),raws=new Map(),projection=new Map();let unknown=0,n=0;
 const increment=(m,k,y)=>{const a=m.get(k)||new Map();a.set(y,(a.get(y)||0)+1);m.set(k,a);};
 for(const c of doc.cases){
  check(c&&typeof c.id==="string"&&c.id.length>0&&!seen.has(c.id),"duplicate/invalid case id");seen.add(c.id);
  check(Number.isSafeInteger(c.available_at)&&Number.isSafeInteger(c.cutoff)&&Number.isSafeInteger(c.target_at)&&c.available_at<=c.cutoff&&c.cutoff<c.target_at,"noncausal timing");
  check(["recorded","unknown"].includes(c.observation),"observation status");
  if(c.observation==="unknown"){unknown++;continue;}
  check(Object.prototype.hasOwnProperty.call(c,"home")&&Object.prototype.hasOwnProperty.call(c,"raw")&&c.raw!==null&&c.home!==null,"missing observation");
  check(typeof c.target==="string"||typeof c.target==="boolean"||Number.isSafeInteger(c.target),"target must be discrete and recorded");
  const h=canonical(c.home),r=canonical(c.raw),y=canonical(c.target);
  check(!projection.has(r)||projection.get(r)===h,"home is not a function of declared raw channel");
  projection.set(r,h);increment(homes,h,y);increment(raws,r,y);n++;
 }
 const ceiling=m=>{let errors=0,mixed=0;for(const a of m.values()){const vs=[...a.values()];errors+=vs.reduce((s,v)=>s+v,0)-Math.max(...vs);mixed+=+(vs.length>1);}return {classes:m.size,errors,mixed};};
 const h=ceiling(homes),r=ceiling(raws),routes=[];
 check(h.errors>=r.errors,"invalid partition refinement");
 if(unknown)routes.push({reason:"UNKNOWN_IS_NOT_NEGATIVE_EVIDENCE",templates:["011","011b"]});
 if(h.errors>r.errors)routes.push({reason:"REPRESENTATION_LOSS_WITNESSED",templates:["001","004","006","007"]});
 if(r.errors>0)routes.push({reason:"RAW_COLLISION_WITNESSED_FOR_DISCRETE_TARGET",templates:["002","003","007","015"]});
 if(!routes.length||!n)routes.push({reason:n?"NO_WITNESSED_LIMIT_NOT_SUFFICIENCY":"NO_ELIGIBLE_RECORDED_CASES",templates:["007","011"]});
 return {scope:"FINITE_DISCRETE_ARCHIVE_DIAGNOSIS",eligible:n,unknown,home:h,raw:r,routes,physical_admission:"NOT_AUTHORIZED_BY_DIAGNOSIS",trading_admission:"NOT_AUTHORIZED_BY_DIAGNOSIS"};
}

function selftest(){
 let count=0;const ok=v=>{check(v,"suite check "+(count+1));count++;};const throws=f=>{try{f();return false;}catch{return true;}};
 const expected={status:"S",tests:1},entry={id:"001",capability:"x",provenance:"test",verdict:"NO_GAIN",script:"observer-home-spin-escape-001/a.js",script_sha:"a".repeat(40),runtime:"node",inputs:[],report:{path:"observer-home-spin-escape-001/r.json",sha:"b".repeat(40),kind:"git",mode:"json"},status_field:"status",status:"S",test_field:"tests",checks:1};
 const m={schema:1,scope:"RESEARCH_REPLAY_ONLY",entries:[entry]};
 const reference=JSON.stringify(expected),baseIO={read:(scope,p)=>({path:p,bytes:p===entry.script?"source":reference}),hash:(v,k)=>v==="source"?"a".repeat(40):"b".repeat(40),decode:x=>x,exec:()=>({ok:true,stdout:reference+"\n"})};
 ok(validateManifest(m));ok(throws(()=>validateManifest({...m,entries:[entry,entry]})));ok(throws(()=>validateManifest({...m,entries:[{...entry,script:"../a.js"}]})));
 ok(throws(()=>select(m,"999")));ok(select(m,"001").length===1);ok(select({...m,entries:[entry,{...entry,id:"001b"}]},"001").length===2);
 ok(runEntry(entry,baseIO).execution==="BYTE_MATCH_EXCEPT_FINAL_LF");
 ok(runEntry(entry,{...baseIO,read:()=>null}).execution==="BLOCKED_MISSING_INPUT");
 ok(runEntry(entry,{...baseIO,hash:()=>"bad"}).execution==="HASH_MISMATCH");
 ok(runEntry(entry,{...baseIO,exec:()=>({ok:false,reason:"timeout"})}).execution==="EXECUTION_FAILED");
 ok(runEntry(entry,{...baseIO,exec:()=>({ok:true,stdout:"not json"})}).execution==="OUTPUT_INVALID");
 ok(runEntry(entry,{...baseIO,exec:()=>({ok:true,stdout:'{"status":"X","tests":1}'})}).execution==="CONTRACT_MISMATCH");
 ok(runEntry(entry,{...baseIO,exec:()=>({ok:true,stdout:'{"status":"S","tests":1,"extra":2}'})}).execution==="REPORT_MISMATCH");
 ok(runEntry(entry,{...baseIO,exec:()=>({ok:true,stdout:'{"tests":1,"status":"S"}'})}).execution==="SEMANTIC_MATCH");
 const old={...entry,report:{...entry.report,mode:"legacy_execution_metadata"}};
 ok(runEntry(old,{...baseIO,read:(s,p)=>({path:p,bytes:p===entry.script?"source":JSON.stringify({...expected,execution:"JS isolate on fetched archive text; no fresh checkout"})})}).execution==="MATCH_DECLARED_METADATA_EXCEPTION");
 const privateEntry={...entry,report:{path:null,sha:"c".repeat(64),kind:"sha256",mode:"private_digest"}};
 ok(runEntry(privateEntry,{...baseIO,hash:(v,k)=>k==="sha256"?"c".repeat(64):baseIO.hash(v,k)}).execution==="BYTE_MATCH");
 ok(runEntry(privateEntry,baseIO).execution==="REPORT_MISMATCH");
 const good=runEntry(entry,baseIO);ok(summarize([good]).status==="REPLAY_COMPLETE");ok(summarize([good,{execution:"HASH_MISMATCH"}]).status==="REPLAY_INCOMPLETE");
 ok(good.physical_admission==="NOT_AUTHORIZED_BY_REPLAY"&&good.scientific_verdict==="NO_GAIN");
 const c=(id,home,raw,target,observation="recorded")=>({id,home,raw,target,observation,available_at:1,cutoff:2,target_at:3});
 const d=cases=>diagnosis({schema:1,target_definition:"binary outcome",cases});
 const a=d([c("a",0,1,0),c("b",0,2,1),c("c",0,2,0),c("d",null,null,null,"unknown")]);
 ok(a.home.errors===1&&a.raw.errors===1&&a.unknown===1&&a.routes.some(x=>x.reason==="RAW_COLLISION_WITNESSED_FOR_DISCRETE_TARGET"));
 const b=d([c("a",0,1,0),c("b",0,2,1)]);
 ok(b.home.errors===1&&b.raw.errors===0&&b.routes.some(x=>x.reason==="REPRESENTATION_LOSS_WITNESSED"));
 ok(d([c("a",0,1,0)]).routes[0].reason==="NO_WITNESSED_LIMIT_NOT_SUFFICIENCY");
 ok(d([c("a",null,null,null,"unknown")]).eligible===0);
 ok(throws(()=>d([c("a",0,1,0),c("b",1,1,1)])));
 ok(throws(()=>d([{...c("a",0,1,0),available_at:3}])));
 ok(throws(()=>d([c("a",0,1,0),c("a",0,1,0)])));
 ok(throws(()=>d([c("a",0,1,1.2)])));
 ok(canonical({b:2,a:1})===canonical({a:1,b:2}));
 return count;
}

const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto"),cp=require("node:child_process");
const checkout=path.resolve(__dirname,"..");
const readManifest=()=>JSON.parse(fs.readFileSync(path.join(__dirname,"manifest.json"),"utf8"));
function parseArgs(argv){
 const out={action:argv[0]||"list",stage:"all",public:null,private:null,file:null,python:process.platform==="win32"?"python":"python3"};
 check(["list","replay","diagnose","selftest"].includes(out.action),"unknown action");
 const map={"--stage":"stage","--inputs":"public","--private-inputs":"private","--file":"file","--python":"python"};
 const seen=new Set();for(let i=1;i<argv.length;i+=2){const k=map[argv[i]];check(k&&!seen.has(k)&&typeof argv[i+1]==="string"&&argv[i+1].length>0,"bad argument");seen.add(k);out[k]=argv[i+1];}
 return out;
}
function makeIO(opts){
 const roots={checkout,public:opts.public?path.resolve(opts.public):null,private:opts.private?path.resolve(opts.private):null};
 function read(scope,rel){
  check(safeRelative(rel),"unsafe relative path");
  const base=roots[scope];if(!base||!fs.existsSync(base))return null;
  const p=path.join(base,...rel.split("/"));if(!fs.existsSync(p))return null;
  const real=fs.realpathSync(p),root=fs.realpathSync(base),r=path.relative(root,real);
  check(r&&!r.startsWith(".."+path.sep)&&r!==".."&&!path.isAbsolute(r)&&fs.statSync(real).isFile(),"path outside root");
  check(fs.statSync(real).size<=32*1024*1024,"oversized input");
  return {path:real,bytes:fs.readFileSync(real)};
 }
 function hash(bytes,kind){return kind==="git"?crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex"):crypto.createHash("sha256").update(bytes).digest("hex");}
 function exec(runtime,script,args){
  const env={PATH:process.env.PATH||"",TZ:"UTC",LANG:"C.UTF-8",PYTHONIOENCODING:"utf-8"};
  for(const k of ["SystemRoot","WINDIR","TEMP","TMP","PATHEXT"])if(process.env[k])env[k]=process.env[k];
  const cmd=runtime==="node"?process.execPath:opts.python;
  const r=cp.spawnSync(cmd,[script,...args],{cwd:checkout,env,timeout:180000,maxBuffer:16*1024*1024,shell:false,windowsHide:true});
  if(r.error){if(r.error.code==="ENOENT")throw Object.assign(Error("runtime unavailable"),{category:"BLOCKED_RUNTIME"});return {ok:false,reason:r.error.code||"child error"};}
  if(r.status!==0)return {ok:false,reason:"child exit "+r.status};
  return {ok:true,stdout:r.stdout};
 }
 return {read,hash,exec,decode:b=>b.toString("utf8")};
}
function main(){
 const opts=parseArgs(process.argv.slice(2)),m=readManifest();validateManifest(m);
 let out;
 if(opts.action==="selftest")out={scope:"CONTROL_PLANE_SELFTEST",checks:selftest(),physical_admission:"NOT_AUTHORIZED_BY_REPLAY"};
 else if(opts.action==="list")out={scope:m.scope,baseline_commit:m.baseline_commit,entries:select(m,opts.stage)};
 else if(opts.action==="diagnose"){check(opts.file,"--file required");const bytes=fs.readFileSync(opts.file);check(bytes.length<=32*1024*1024,"oversized diagnosis");out=diagnosis(JSON.parse(bytes.toString("utf8")));}
 else {out=summarize(select(m,opts.stage).map(e=>runEntry(e,makeIO(opts))));if(out.status!=="REPLAY_COMPLETE")process.exitCode=2;}
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("observer suite: "+e.message);process.exitCode=2;}}
module.exports={validateManifest,select,canonical,runEntry,summarize,diagnosis,selftest,makeIO,parseArgs};
