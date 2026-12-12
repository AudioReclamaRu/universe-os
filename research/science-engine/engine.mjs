import {createHash} from "node:crypto";

// TABAK Science Engine 0.2.0; scaled integers only, with replayable path certificates.
function nat(s){if(typeof s!=="string"||!/^(0|[1-9][0-9]*)$/.test(s))throw Error("integer must be a canonical decimal digit string");return BigInt(s)}

function integer(x){return typeof x==="bigint"?x:nat(x)}

function validate(r){for(const k of ["id","scope","numerator","denominator","source","locator","uncertainty_kind"]){if(typeof r[k]!=="string"||!r[k].trim())throw Error("missing "+k)}if(r.numerator===r.denominator)throw Error("self relation");if(!/^https:\/\//.test(r.source))throw Error("source must be HTTPS");if(!Array.isArray(r.lineage)||!r.lineage.length||r.lineage.some(x=>typeof x!=="string"||!x.trim()))throw Error("lineage required");if(nat(r.value)<=0n||nat(r.scale)<=0n)throw Error("positive value and scale required");nat(r.u);return r}

function product(path,key){let n=1n;for(const e of path)n*=integer(e[key]);return n}

// Compare two paths by cross-multiplying integers; no quotient is constructed or stored.
function pathLess(a,b){return product(a,"integer_factor")*product(b,"integer_scale")<product(b,"integer_factor")*product(a,"integer_scale")}

function pathBelowOne(path){return product(path,"integer_factor")<product(path,"integer_scale")}

function certificate(path){return {kind:"strict_integer_cycle",left_product:product(path,"integer_factor"),right_product:product(path,"integer_scale"),path}}

function solve(rows,k=2n){
 if(typeof k!=="bigint"||k<0n)throw Error("nonnegative integer tolerance required");
 const ids=new Set(),scopes=new Set();
 for(const r of rows){validate(r);if(ids.has(r.id))throw Error("duplicate id "+r.id);ids.add(r.id);scopes.add(r.scope)}
 if(scopes.size>1)throw Error("cannot mix physical scopes");
 const nodes=[...new Set(rows.flatMap(r=>[r.numerator,r.denominator]))].sort();
 const n=nodes.length,ix=new Map(nodes.map((x,i)=>[x,i]));
 const d=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?{path:[]}:null));
 const edges=[];
 function edge(from,to,integer_factor,integer_scale,id,side){
  if(integer_factor<=0n||integer_scale<=0n)throw Error("positive integer edge required: "+id);
  const e={from,to,integer_factor,integer_scale,id,side};edges.push(e);
  const i=ix.get(from),j=ix.get(to),path=[e];
  if(!d[i][j]||pathLess(path,d[i][j].path))d[i][j]={path};
 }
 for(const r of rows){const v=nat(r.value),u=nat(r.u),s=nat(r.scale),l=v-k*u,h=v+k*u;if(l<=0n)throw Error("nonpositive lower bound: "+r.id);edge(r.denominator,r.numerator,h,s,r.id,"upper");edge(r.numerator,r.denominator,s,l,r.id,"inverse_lower")}
 for(let m=0;m<n;m++)for(let i=0;i<n;i++)for(let j=0;j<n;j++){
  if(!d[i][m]||!d[m][j])continue;
  const path=[...d[i][m].path,...d[m][j].path];
  if(!d[i][j]||pathLess(path,d[i][j].path)){
   d[i][j]={path};
   if(i===j&&pathBelowOne(path))return {ok:false,certificate:certificate(path),nodes};
  }
 }
 return {ok:true,nodes,ix,d,edges};
}

function verifyCertificate(c,rows,k){
 if(!c||!Array.isArray(c.path)||!c.path.length||c.kind!=="strict_integer_cycle")return false;
 const byId=new Map(rows.map(r=>[r.id,r]));
 for(let i=0;i<c.path.length;i++){
  const e=c.path[i],r=byId.get(e.id),next=c.path[(i+1)%c.path.length];
  if(!r||e.to!==next.from)return false;
  const v=nat(r.value),s=nat(r.scale),u=nat(r.u),upper=e.side==="upper";
  if(!upper&&e.side!=="inverse_lower")return false;
  if(e.from!==(upper?r.denominator:r.numerator)||e.to!==(upper?r.numerator:r.denominator))return false;
  const expectedFactor=upper?v+k*u:s,expectedScale=upper?s:v-k*u;
  if(expectedScale<=0n||integer(e.integer_factor)!==expectedFactor||integer(e.integer_scale)!==expectedScale)return false;
 }
 const left=product(c.path,"integer_factor"),right=product(c.path,"integer_scale");
 return left<right&&integer(c.left_product)===left&&integer(c.right_product)===right
}

function scaledFloor(path,scale,reciprocal=false){
 const n=product(path,reciprocal?"integer_scale":"integer_factor"),d=product(path,reciprocal?"integer_factor":"integer_scale");
 return scale*n/d;
}

function scaledCeil(path,scale){const n=scale*product(path,"integer_factor"),d=product(path,"integer_scale");return (n+d-1n)/d}

function bounds(g,a,b,scale=10n**18n){
 if(!g.ok)throw Error("conflicting knowledge: no inference");
 if(typeof scale!=="bigint"||scale<=0n)throw Error("positive integer output scale required");
 const i=g.ix.get(a),j=g.ix.get(b);
 if(i===undefined||j===undefined||!g.d[i][j]||!g.d[j][i])return null;
 return {lower:scaledFloor(g.d[i][j].path,scale,true),upper:scaledCeil(g.d[j][i].path,scale),scale,lowerPath:g.d[i][j].path,upperPath:g.d[j][i].path};
}

function minimalConflict(rows,k){
 let g=solve(rows,k);if(g.ok)return null;
 let ids=new Set(g.certificate.path.map(e=>e.id)),subset=rows.filter(r=>ids.has(r.id));
 for(const r of [...subset]){const next=subset.filter(x=>x.id!==r.id);if(!solve(next,k).ok)subset=next}
 const c=solve(subset,k).certificate;
 if(!verifyCertificate(c,subset,k))throw Error("internal certificate verification failed");
 return {ids:subset.map(r=>r.id),certificate:c,kind:"inclusion-minimal, not necessarily minimum cardinality"};
}

function maximumCompatible(rows,k,limit=16){
 if(rows.length>limit)return {status:"NOT_RUN_LIMIT",limit};
 let best=-1,sets=[],checked=0;
 for(let mask=0;mask<2**rows.length;mask++){
  const subset=rows.filter((_,i)=>mask&(1<<i));checked++;
  if(solve(subset,k).ok){if(subset.length>best){best=subset.length;sets=[]}if(subset.length===best)sets.push(subset.map(r=>r.id))}
 }
 return {status:"EXACT",checked,size:best,sets};
}

function lineageWarnings(rows){const groups=new Map();for(const r of rows)for(const id of new Set(r.lineage)){if(!groups.has(id))groups.set(id,[]);groups.get(id).push(r.id)}return [...groups].filter(([,ids])=>ids.length>1).map(([root,ids])=>({root,ids,note:"shared declared lineage; independence is not established"}))}

class Engine {
 constructor(rows=[]){this.rows=[];this.cache=new Map();for(const r of rows)this.add(r)}
 add(r){validate(r);if(this.rows.some(x=>x.id===r.id))throw Error("duplicate id "+r.id);this.rows.push(JSON.parse(JSON.stringify(r)));for(const key of this.cache.keys())if(JSON.parse(key)[0]===r.scope)this.cache.delete(key)}
 graph(scope,k=2n){const key=JSON.stringify([scope,String(k)]);if(!this.cache.has(key))this.cache.set(key,solve(this.rows.filter(r=>r.scope===scope),k));return this.cache.get(key)}
 audit(k=2n,outputScale=10n**18n){return [...new Set(this.rows.map(r=>r.scope))].sort().map(scope=>{const rows=this.rows.filter(r=>r.scope===scope),g=this.graph(scope,k);return {scope,count:rows.length,ok:g.ok,lineage:lineageWarnings(rows),conflict:g.ok?null:minimalConflict(rows,k),maxCompatible:g.ok?null:maximumCompatible(rows,k),relations:g.ok?g.nodes.flatMap((a,i)=>g.nodes.slice(i+1).map(b=>({a,b,bounds:bounds(g,a,b,outputScale)}))):[]}})}
}

function json(x){return JSON.stringify(x,(_,v)=>typeof v==="bigint"?String(v):v,2)}

function canonical(x){
 if(x===null||typeof x==="string"||typeof x==="boolean")return JSON.stringify(x);
 if(typeof x==="number"){if(!Number.isSafeInteger(x))throw Error("certificate numbers must be safe integers");return String(x)}
 if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";
 if(x&&typeof x==="object")return "{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
 throw Error("unsupported certificate value");
}

function sha256(text){return createHash("sha256").update(text,"utf8").digest("hex")}
function sourceSha256(text){return sha256(text.replace(/\r\n/g,"\n"))}

function createAuditCertificate(inputText,engineSource,runnerSource,k=2n,outputScale=10n**18n,sourceManifestText=null,sourceValidatorText=null){
 if(typeof inputText!=="string"||typeof engineSource!=="string"||typeof runnerSource!=="string")throw Error("exact input, engine, and runner source text required");
 if(sourceManifestText!==null&&typeof sourceManifestText!=="string")throw Error("source manifest must be exact text or null");
 if(sourceValidatorText!==null&&typeof sourceValidatorText!=="string")throw Error("source validator must be exact text or null");
 if((sourceManifestText===null)!==(sourceValidatorText===null))throw Error("source manifest and validator must be pinned together");
 if(typeof k!=="bigint"||k<0n)throw Error("nonnegative integer tolerance required");
 if(typeof outputScale!=="bigint"||outputScale<=0n)throw Error("positive integer output scale required");
 const rows=JSON.parse(inputText);
 if(!Array.isArray(rows))throw Error("ledger must be an array");
 const results=JSON.parse(json(new Engine(rows).audit(k,outputScale)));
 const body={
  schema:"tabak.audit-certificate.v1",
  input_sha256:sourceSha256(inputText),
  engine_sha256:sourceSha256(engineSource),
  runner_sha256:sourceSha256(runnerSource),
  source_manifest_sha256:sourceManifestText===null?null:sourceSha256(sourceManifestText),
  source_validator_sha256:sourceValidatorText===null?null:sourceSha256(sourceValidatorText),
  parameters:{k:String(k),output_scale:String(outputScale)},
  results
 };
 return {...body,certificate_sha256:sha256(canonical(body))};
}

function verifyAuditCertificate(certificate,inputText,engineSource,runnerSource,sourceManifestText=null,sourceValidatorText=null){
 try{
  if(!certificate||typeof certificate!=="object"||Array.isArray(certificate))return false;
  const keys=["certificate_sha256","engine_sha256","input_sha256","parameters","results","runner_sha256","schema","source_manifest_sha256","source_validator_sha256"].sort();
  if(JSON.stringify(Object.keys(certificate).sort())!==JSON.stringify(keys))return false;
  if(certificate.schema!=="tabak.audit-certificate.v1")return false;
  if(!/^[0-9a-f]{64}$/.test(certificate.certificate_sha256)||!/^[0-9a-f]{64}$/.test(certificate.input_sha256)||!/^[0-9a-f]{64}$/.test(certificate.engine_sha256)||!/^[0-9a-f]{64}$/.test(certificate.runner_sha256))return false;
  if(certificate.source_manifest_sha256!==null&&(typeof certificate.source_manifest_sha256!=="string"||!/^[0-9a-f]{64}$/.test(certificate.source_manifest_sha256)))return false;
  if(certificate.source_validator_sha256!==null&&(typeof certificate.source_validator_sha256!=="string"||!/^[0-9a-f]{64}$/.test(certificate.source_validator_sha256)))return false;
  if((sourceManifestText===null)!==(sourceValidatorText===null))return false;
  const p=certificate.parameters;
  if(!p||typeof p!=="object"||Array.isArray(p)||JSON.stringify(Object.keys(p).sort())!==JSON.stringify(["k","output_scale"]))return false;
  if(typeof p.k!=="string"||!/^(0|[1-9][0-9]*)$/.test(p.k)||typeof p.output_scale!=="string"||!/^[1-9][0-9]*$/.test(p.output_scale))return false;
  const {certificate_sha256,...body}=certificate;
  if(sha256(canonical(body))!==certificate_sha256)return false;
  const replay=createAuditCertificate(inputText,engineSource,runnerSource,BigInt(p.k),BigInt(p.output_scale),sourceManifestText,sourceValidatorText);
  return canonical(replay)===canonical(certificate);
 }catch{return false}
}

function selfTest(rows){
 let passed=[];
 function test(name,f){if(!f())throw Error("FAIL "+name);passed.push(name)}
 const make=(id,a,b,v,u="0",s="1",scope="synthetic")=>({id,scope,numerator:a,denominator:b,value:v,u,scale:s,uncertainty_kind:"synthetic_closed_interval",source:"https://example.invalid/synthetic",locator:"synthetic test",lineage:["synthetic:"+id]});
 const a=make("a","A","B","2"),b=make("b","B","C","3"),c=make("c","A","C","7");
 test("exact path reconstruction in integer scale",()=>{const q=bounds(solve([a,b]),"A","C",1n);return q.lower===6n&&q.upper===6n&&q.scale===1n});
 test("inverse in integer scale",()=>{const q=bounds(solve([a]),"B","A",10n);return q.lower===5n&&q.upper===5n});
 test("disconnected unknown",()=>bounds(solve([a,make("d","D","E","2")]),"A","D",10n)===null);
 test("cycle conflict certificate",()=>{const g=solve([a,b,c]);return !g.ok&&verifyCertificate(g.certificate,[a,b,c],2n)});
 test("certificate replays after JSON serialization",()=>{const g=solve([a,b,c]),copy=JSON.parse(json(g.certificate));return verifyCertificate(copy,[a,b,c],2n)});
 test("certificate contains integer factors, no quotient field",()=>{const c0=solve([a,b,c]).certificate;return !Object.hasOwn(c0,"w")&&c0.path.every(e=>typeof e.integer_factor==="bigint"&&typeof e.integer_scale==="bigint")});
 test("minimal conflict",()=>minimalConflict([a,b,c,make("d","D","E","2")],2n).ids.length===3);
 test("parallel conflict",()=>!solve([a,make("e","A","B","3")]).ok);
 test("max subset ambiguity",()=>maximumCompatible([a,b,c],2n).sets.length===3);
 test("no mixed scopes",()=>{try{solve([a,make("z","A","B","2","0","1","other")]);return false}catch{return true}});
 test("reject floating inputs",()=>{try{solve([{...a,value:2.0}]);return false}catch{return true}});
 test("require explicit uncertainty interpretation",()=>{try{validate({...a,uncertainty_kind:undefined});return false}catch{return true}});
 test("reject duplicate ids",()=>{try{solve([a,a]);return false}catch{return true}});
 test("lineage warning",()=>lineageWarnings([a,{...b,lineage:a.lineage}]).length===1);
 test("cache invalidates only touched scope",()=>{const e=new Engine([a,make("z","D","E","2","0","1","other")]);const x=e.graph("synthetic"),y=e.graph("other");e.add(b);return e.graph("synthetic")!==x&&e.graph("other")===y});
 const g=solve(rows,2n),max=maximumCompatible(rows,2n);
 test("real dataset conflict verified",()=>!g.ok&&verifyCertificate(g.certificate,rows,2n));
 test("real dataset exhaustive subsets",()=>max.checked===256&&max.size===6&&max.sets.length===1&&!max.sets[0].includes("BACON21-AS")&&!max.sets[0].includes("BACON21-YS"));
 test("stable maximum subset at k=2..9",()=>{for(let k=2n;k<=9n;k++){const m=maximumCompatible(rows,k);if(m.size!==6||m.sets.length!==1||JSON.stringify(m.sets[0])!==JSON.stringify(max.sets[0]))return false}return true});
 const keep=rows.filter(r=>max.sets[0].includes(r.id)),q=bounds(solve(keep,2n),"Al27+","Sr87",10n**19n);
 test("real interval tightening",()=>q.lower===26117014317814627052n&&q.upper===26117014317814627217n);
 const hold=bounds(solve(rows.filter(r=>["BACON26-AY","CHINA26-YS"].includes(r.id)),3n),"Al27+","Sr87",10n**19n);
 test("held-out reconstruction",()=>hold.lower===26117014317814626522n&&hold.upper===26117014317814627368n);
 // Independent exhaustive simple-cycle oracle on 128 deterministic synthetic graphs.
 test("independent cycle oracle 128 graphs",()=>{
  let seed=73;const rnd=n=>{seed=(seed*48271)%2147483647;return seed%n};
  for(let trial=0;trial<128;trial++){
   const rs=[];for(let i=0;i<6;i++){let x=rnd(4),y=rnd(3);if(y>=x)y++;rs.push(make("r"+i,String(x),String(y),String(2+rnd(7)),String(rnd(2))))}
   const es=rs.flatMap(r=>{const v=nat(r.value),u=nat(r.u);return [[r.denominator,r.numerator,v+u,1n],[r.numerator,r.denominator,1n,v-u]]});
   let bad=false;for(let root=0;root<4;root++){const start=String(root);function walk(node,seen,n,d){for(const [a,b,x,y] of es){if(a!==node)continue;if(b===start&&n*x<d*y)bad=true;else if(!seen.includes(b))walk(b,[...seen,b],n*x,d*y)}}walk(start,[start],1n,1n)}
   if(solve(rs,1n).ok===bad)return false;
  }return true
 });
 return {passed:passed.length,tests:passed,max,refined:q,heldOut:hold,conflict:minimalConflict(rows,2n)};
}

export {Engine,solve,bounds,verifyCertificate,minimalConflict,maximumCompatible,lineageWarnings,json,selfTest,validate,createAuditCertificate,verifyAuditCertificate};
