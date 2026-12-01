// Node >=18, offline deterministic response-class falsification and archival forecast audit.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function mean(a){check(a.length>0,"empty mean");return sum(a)/a.length;}

function scalar(v){return typeof v==="boolean"||Number.isSafeInteger(v)||(typeof v==="string"&&v.length<=128);}

function id(v){return typeof v==="string"&&/^[A-Za-z0-9_-]{1,48}$/.test(v)&&!["__proto__","constructor","prototype"].includes(v);}

function validate(s){
 check(s&&s.schema===1&&Array.isArray(s.base)&&s.base.length>=1&&s.base.length<=4&&s.base.every(id)&&Array.isArray(s.extensions)&&s.extensions.length<=6&&s.extensions.every(e=>e&&id(e.id)&&Number.isSafeInteger(e.cost)&&e.cost>0&&e.cost<=1000),"catalogue");
 const fields=s.base.concat(s.extensions.map(e=>e.id));check(new Set(fields).size===fields.length,"duplicate fields");
 check(Number.isSafeInteger(s.error_budget)&&s.error_budget>=0&&Array.isArray(s.rows)&&s.rows.length>=1&&s.rows.length<=10000&&s.error_budget<=s.rows.length,"records/budget");
 const ids=new Set();
 for(const r of s.rows){check(r&&id(r.id)&&!ids.has(r.id)&&Number.isSafeInteger(r.available_at)&&Number.isSafeInteger(r.cutoff)&&Number.isSafeInteger(r.target_at)&&r.available_at<=r.cutoff&&r.cutoff<r.target_at,"record chronology/id");ids.add(r.id);
  check(r.features&&typeof r.features==="object"&&!Array.isArray(r.features)&&fields.every(f=>Object.hasOwn(r.features,f)&&(r.features[f]===null||scalar(r.features[f])))&&(r.target===null||scalar(r.target)),"record values");
 }
 return fields;
}

function eligible(r,fields){return r.target!==null&&fields.every(f=>r.features[f]!==null);}

function signature(r,fields){return JSON.stringify(fields.map(f=>r.features[f]));}

function grouped(rows,fields){
 const groups=new Map();let n=0,unknown=0;
 for(const r of rows){if(!eligible(r,fields)){unknown++;continue;}const k=signature(r,fields),g=groups.get(k)||{n:0,labels:new Map()};const v=g.labels.get(r.target)||{count:0,first:r.id};v.count++;g.labels.set(r.target,v);g.n++;groups.set(k,g);n++;}
 return {groups,n,unknown};
}

function audit(rows,fields,bound=0){
 const {groups,n,unknown}=grouped(rows,fields);let errors=0,mixed=0,mixedRows=0,witness=null;
 for(const [key,g] of groups){const a=[...g.labels.entries()];errors+=g.n-Math.max(...a.map(([,v])=>v.count));
  if(a.length>1){mixed++;mixedRows+=g.n;if(!witness)witness={context:JSON.parse(key),records:a.slice(0,2).map(([target,v])=>({id:v.first,target}))};}
 }
 return {status:n===0?"NO_ELIGIBLE_OBSERVATIONS":errors>bound?"CONTRADICTED_DETERMINISTIC_RESPONSE_CLASS":"NOT_CONTRADICTED_ON_ELIGIBLE_ROWS",fields,eligible:n,unknown_or_incomplete:unknown,contexts:groups.size,mixed_contexts:mixed,mixed_rows:mixedRows,minimum_disagreements:errors,declared_error_budget:bound,witness};
}

function repair(s){
 const fields=validate(s),common=s.rows.filter(r=>eligible(r,fields)),baseAll=audit(s.rows,s.base,s.error_budget),N=2**s.extensions.length,rows=[];
 for(let mask=0;mask<N;mask++){const ex=s.extensions.filter((_,i)=>mask&(1<<i)),keys=s.base.concat(ex.map(e=>e.id));rows.push({mask,cost:sum(ex.map(e=>e.cost)),...audit(common,keys,s.error_budget)});}
 let monotonicity=0;
 for(const r of rows)for(let i=0;i<s.extensions.length;i++)if(!(r.mask&(1<<i))){check(rows[r.mask|1<<i].minimum_disagreements<=r.minimum_disagreements,"refinement increased errors");monotonicity++;}
 const fits=rows.filter(r=>r.status==="NOT_CONTRADICTED_ON_ELIGIBLE_ROWS"),min=fits.length?Math.min(...fits.map(r=>r.cost)):null;
 return {status:!common.length?"NO_COMMON_ELIGIBLE_OBSERVATIONS":fits.length?"COMPATIBLE_EXPANSIONS_ON_FINITE_COMMON_SUPPORT":"NO_COMPATIBLE_EXPANSION_IN_DECLARED_CATALOGUE",base_all_available:baseAll,common_support:common.length,excluded_from_matched_comparison:s.rows.length-common.length,minimum_compatible_cost:min,minimum_menus:fits.filter(r=>r.cost===min).map(r=>({mask:r.mask,fields:r.fields,minimum_disagreements:r.minimum_disagreements})),monotonicity_checks:monotonicity,rows};
}

function fixture(){
 const rows=[];for(let a=0;a<2;a++)for(let b=0;b<2;b++)for(let repeat=0;repeat<2;repeat++){const i=rows.length;rows.push({id:"case"+i,available_at:i,cutoff:i,target_at:i+1,features:{visible:0,action:"step",bit_a:a,bit_b:b,irrelevant:0},target:a^b});}
 return {schema:1,base:["visible","action"],extensions:[{id:"bit_a",cost:1},{id:"bit_b",cost:1},{id:"irrelevant",cost:1}],error_budget:0,rows};
}

function controls(){
 const s=fixture(),r=repair(s),budget=repair({...s,error_budget:4});
 const incomplete={...s,rows:[s.rows[0],{...s.rows[1],target:null},{...s.rows[2],features:{...s.rows[2].features,bit_a:null}}]};
 const i=repair(incomplete);
 const unseen={...s,extensions:[{id:"unique",cost:1}],rows:s.rows.map((r,j)=>({...r,features:{...r.features,unique:j}}))};
 return {type:"CONSTRUCTED_FINITE_DETERMINISTIC_RESPONSE_CONTRACTS",synergy:r,declared_four_disagreement_budget:budget,unknown_rows:i,memorization_negative_control:repair(unseen)};
}

function category(v){return v<15?0:v<25?1:2;}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,time,value"&&lines.length===3650,"archive schema");
 return lines.map((l,i)=>{const a=l.split(",");check(a.length===3&&a.every(v=>v.trim()!==""&&Number.isFinite(Number(v)))&&Number(a[0])===i+1&&Math.abs(Number(a[1])-(1981+i/365))<1e-8,"archive index/time");return Number(a[2]);});
}

function samples(v,start,end){
 const rows=[];
 for(let i=start+2;i+1<end;i++){const day=i%365;rows.push({id:"day"+(i+1),available_at:i,cutoff:i,target_at:i+1,features:{current:category(v[i]),lag1:category(v[i-1]),lag2:category(v[i-2]),season:Math.floor(day*4/365),fine:Math.floor(v[i]/5),trend:Math.sign(v[i]-v[i-1]),unique_index:i},target:category(v[i+1]),raw:[v[i],v[i-1],v[i-2]],phase:2*Math.PI*day/365,target_raw:v[i+1]});}
 return rows;
}

function support(train,test,fields){
 const {groups}=grouped(train,fields),out={unseen_context:0,seen_mixed:0,seen_unique_agrees:0,seen_unique_contradicts:0,seen_context_new_target:0};let witness=null;
 for(const r of test){const g=groups.get(signature(r,fields));if(!g){out.unseen_context++;continue;}if(!g.labels.has(r.target))out.seen_context_new_target++;
  if(g.labels.size>1)out.seen_mixed++;
  else if(g.labels.has(r.target))out.seen_unique_agrees++;
  else{out.seen_unique_contradicts++;if(!witness){const [label,v]=[...g.labels.entries()][0];witness={context:JSON.parse(signature(r,fields)),training:{id:v.first,target:label},heldout:{id:r.id,target:r.target}};}}
 }
 return {...out,unique_training_context_contradiction_witness:witness};
}

function table(train,fields){
 const {groups}=grouped(train,fields),n=train.length,prior=[0,1,2].map(k=>(1+train.filter(r=>r.target===k).length)/(n+3));
 return r=>{const g=groups.get(signature(r,fields)),total=g?.n||0;return prior.map((v,k)=>((g?.labels.get(k)?.count||0)+16*v)/(total+16));};
}

function metrics(rows,p){
 const losses=rows.map((r,i)=>loss(p[i],r.target));return {n:rows.length,log_loss_bits:mean(losses),brier:mean(rows.map((r,i)=>sum(p[i].map((v,k)=>(v-+(r.target===k))**2)))),accuracy:mean(rows.map((r,i)=>+(p[i].indexOf(Math.max(...p[i]))===r.target)))};
}

function loss(p,y){check(p.length===3&&p.every(v=>Number.isFinite(v)&&v>0&&v<1)&&Math.abs(sum(p)-1)<1e-10,"probability");return -Math.log2(p[y]);}

function solve(A,b){
 const n=b.length,M=A.map((a,i)=>a.concat(b[i]));
 for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;check(Math.abs(M[p][i])>1e-14,"singular");[M[i],M[p]]=[M[p],M[i]];const q=M[i][i];for(let j=i;j<=n;j++)M[i][j]/=q;for(let k=0;k<n;k++){if(k===i)continue;const q2=M[k][i];for(let j=i;j<=n;j++)M[k][j]-=q2*M[i][j];}}
 return M.map(a=>a[n]);
}

function continuous(train){
 const f=r=>r.raw.concat(Math.sin(r.phase),Math.cos(r.phase)),d=5,X=train.map(f),mu=Array.from({length:d},(_,j)=>mean(X.map(v=>v[j]))),sd=mu.map((u,j)=>Math.sqrt(mean(X.map(v=>(v[j]-u)**2)))||1);
 const expand=r=>[1,...f(r).map((v,j)=>(v-mu[j])/sd[j])],a=Array.from({length:d+1},()=>Array(d+1).fill(0)),b=Array(d+1).fill(0),n=train.length;
 for(const r of train){const x=expand(r);for(let j=0;j<=d;j++){b[j]+=x[j]*r.target_raw/n;for(let k=0;k<=d;k++)a[j][k]+=x[j]*x[k]/n;}}
 for(let j=1;j<=d;j++)a[j][j]+=.001;
 const w=solve(a,b),point=r=>sum(expand(r).map((v,j)=>v*w[j])),res=train.map(r=>r.target_raw-point(r)).sort((a,b)=>a-b);
 function below(v){let l=0,h=res.length;while(l<h){const m=(l+h)>>1;if(res[m]<v)l=m+1;else h=m;}return l;}
 return {mu,sd,w,predict:r=>{const q=point(r),a=below(15-q),b=below(25-q);return [a+1,b-a+1,n-b+1].map(v=>v/(n+3));}};
}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s; t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function blocks(rows,a,b,width){
 const groups=new Map();for(let i=0;i<rows.length;i++){const k=Math.floor(rows[i].target_at/width),g=groups.get(k)||{n:0,d:0};g.n++;g.d+=loss(a[i],rows[i].target)-loss(b[i],rows[i].target);groups.set(k,g);}
 const v=[...groups.values()],rand=rng(320032+width),boot=[];
 for(let j=0;j<2000;j++){let n=0,s=0;for(let i=0;i<v.length;i++){const g=v[Math.floor(rand()*v.length)];n+=g.n;s+=g.d;}boot.push(s/n);}boot.sort((a,b)=>a-b);
 return {block_days:width,nonempty_blocks:v.length,mean_baseline_minus_expansion_bits:sum(v.map(g=>g.d))/sum(v.map(g=>g.n)),descriptive_interval:[boot[49],boot[1949]]};
}

function archive(csv){
 const v=parse(csv),train=samples(v,0,2190),validation=samples(v,2190,2920),test=samples(v,2920,3650);
 const base=["current"],extensions=["lag1","lag2","season","fine","trend"].map(id=>({id,cost:1})),catalogue=repair({schema:1,base,extensions,error_budget:0,rows:train});
 const candidates=catalogue.rows.map(r=>{const f=table(train,r.fields);return {mask:r.mask,fields:r.fields,cost:r.cost,training_audit:r,validation:metrics(validation,validation.map(f)),predict:f};});
 const selected=candidates.reduce((a,b)=>b.validation.log_loss_bits<a.validation.log_loss_bits?b:a);
 const cfit=continuous(train),compare={climatology:table(train,[]),coarse_state:candidates[0].predict,season_only:table(train,["season"]),continuous_seasonal_AR3:cfit.predict};
 const vals=Object.fromEntries(Object.entries(compare).map(([k,f])=>[k,metrics(validation,validation.map(f))])),strong=Object.keys(vals).reduce((a,b)=>vals[b].log_loss_bits<vals[a].log_loss_bits?b:a);
 const pred=test.map(selected.predict),score=metrics(test,pred),other=Object.fromEntries(Object.entries(compare).map(([k,f])=>[k,test.map(f)])),testScores=Object.fromEntries(Object.entries(other).map(([k,p])=>[k,metrics(test,p)]));
 const comparisons=Object.fromEntries([...new Set(["coarse_state",strong])].map(k=>[k,{validation_relative_gain:(vals[k].log_loss_bits-selected.validation.log_loss_bits)/vals[k].log_loss_bits,test_relative_gain:(testScores[k].log_loss_bits-score.log_loss_bits)/testScores[k].log_loss_bits,blocks:[30,90].map(w=>blocks(test,other[k],pred,w))}]));
 const pass=selected.mask!==0&&Object.values(comparisons).every(c=>c.validation_relative_gain>=.01&&c.test_relative_gain>=.01&&c.blocks.every(b=>b.descriptive_interval[0]>0));
 const controlKeys=["current","unique_index"],memorized=table(train,controlKeys);
 const rows=candidates.map(({predict,...c})=>({...c,test:metrics(test,test.map(predict)),heldout_audit:audit(test,c.fields),heldout_vs_training:support(train,test,c.fields)}));
 const chosen=rows.find(r=>r.mask===selected.mask);
 return {status:pass?"EXPLORATORY_PREDICTIVE_GAIN_UNDER_DECLARED_PROTOCOL":"PREDICTIVE_GAIN_NOT_ESTABLISHED_AGAINST_ALL_BASELINES",source_rows:v.length,calendar:"365-day archive; leap days omitted; no external timestamp assumptions",target:"next recorded daily max temperature class (<15, 15 to <25, >=25 Celsius)",partition:{train:{years:"1981-1986",n:train.length},validation:{years:"1987-1988",n:validation.length},test:{years:"1989-1990",n:test.length}},training_catalogue:catalogue,selected_mask:selected.mask,selected_fields:selected.fields,selected:chosen,all_candidates:rows,validation_baselines:vals,test_baselines:testScores,strongest_validation_baseline:strong,comparisons,continuous_fit:{mu:cfit.mu,sd:cfit.sd,w:cfit.w},memorization_control:{training:audit(train,controlKeys),test:support(train,test,controlKeys),test_score:metrics(test,test.map(memorized))},heldout_predictions:test.map((r,i)=>({target_index:r.target_at,actual:r.target,selected:pred[i],coarse:other.coarse_state[i],strongest:other[strong][i]})),physical_admission:"NOT_AUTHORIZED",mechanism_identification:"NOT_ESTABLISHED"};
}

function brute(rows,fields){
 const keys=[...new Set(rows.map(r=>signature(r,fields)))],labels=[...new Set(rows.map(r=>r.target))];let best=rows.length;
 function visit(a){if(a.length===keys.length){best=Math.min(best,rows.filter(r=>a[keys.indexOf(signature(r,fields))]!==r.target).length);return;}for(const v of labels)visit(a.concat(v));}
 visit([]);return best;
}

function tests(){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;},throws=f=>{try{f();return false;}catch{return true;}};
 const f=fixture(),c=controls(),s=c.synergy;
 ok(s.base_all_available.minimum_disagreements===4);ok(s.base_all_available.witness.records.length===2);ok(s.minimum_compatible_cost===2);ok(s.minimum_menus.length===1&&s.minimum_menus[0].mask===3);ok(s.monotonicity_checks===12);
 ok(c.declared_four_disagreement_budget.minimum_compatible_cost===0);ok(c.unknown_rows.common_support===1&&c.unknown_rows.excluded_from_matched_comparison===2);ok(c.memorization_negative_control.minimum_compatible_cost===1);
 ok(repair({...f,extensions:[]}).status==="NO_COMPATIBLE_EXPANSION_IN_DECLARED_CATALOGUE");ok(repair({...f,rows:f.rows.map(r=>({...r,target:null}))}).status==="NO_COMMON_ELIGIBLE_OBSERVATIONS");
 ok(throws(()=>repair({...f,rows:f.rows.concat(f.rows[0])})));ok(throws(()=>repair({...f,rows:[{...f.rows[0],available_at:9}]})));ok(throws(()=>repair({...f,rows:[{...f.rows[0],target_at:0}]})));ok(throws(()=>repair({...f,extensions:[{id:"visible",cost:1}]})));ok(throws(()=>repair({...f,rows:[{...f.rows[0],target:undefined}]})));
 ok(category(14.999)===0&&category(15)===1&&category(25)===2);ok(throws(()=>parse("bad")));
 const train=f.rows.slice(0,4),p=table(train,["bit_b"]);ok(Math.abs(sum(p(train[0]))-1)<1e-12);ok(support(train,[{...train[0],target:1}],["bit_b"]).seen_unique_contradicts===1);ok(support(train,[{...train[0],features:{...train[0].features,bit_b:9}}],["bit_b"]).unseen_context===1);
 ok(Math.abs(loss([1/3,1/3,1/3],0)-Math.log2(3))<1e-12);ok(throws(()=>loss([1,0,0],0)));ok(Math.abs(solve([[2,1],[1,2]],[3,3])[0]-1)<1e-12);
 const rand=rng(320032);let count=0;
 for(let k=0;k<64;k++){const rows=Array.from({length:6},(_,i)=>({id:"r"+i,features:{a:Math.floor(rand()*2),b:Math.floor(rand()*2)},target:Math.floor(rand()*3)}));for(const keys of [[],["a"],["b"],["a","b"]]){check(audit(rows,keys).minimum_disagreements===brute(rows,keys),"independent response enumeration");count++;}}
 ok(count===256);return {checks:n,independent_function_class_enumerations:count};
}

function run(csv,prior,cap,previous){return {status:"MODEL_BOUNDARY_AND_REFINEMENT_AUDIT",tests:tests(),previous_031:previous.tests(prior,cap),controls:controls(),archive:archive(csv),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED",instrument_admission:"NOT_AUTHORIZED"};}

const fs=require("node:fs"),crypto=require("node:crypto");
const prior=require("../observer-home-spin-escape-029/self_observer.js"),cap=require("../observer-home-spin-escape-030/capability_observer.js"),previous=require("../observer-home-spin-escape-031/preservation_observer.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={tests:tests(),previous_031:previous.tests(prior,cap)};}
 else if(cmd==="control"){check(args.length===0,"usage");out=controls();}
 else if(cmd==="audit"){check(args.length===1,"usage: audit contract.json");const b=fs.readFileSync(args[0]);check(b.length<=16*1024*1024,"input size");out=repair(JSON.parse(b.toString("utf8")));}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark MelTemp.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="87fc786a0ee6c4eac433bfbf49c8a207a474bb57","archive mismatch");out=run(b.toString("utf8"),prior,cap,previous);out.source_git_blob="87fc786a0ee6c4eac433bfbf49c8a207a474bb57";out.parent="4afb5b98898e1c99f9c5ad07cef2fb5782dd1dbf";}
 else throw Error("usage: selftest | control | audit contract.json | benchmark MelTemp.csv");
 console.log(JSON.stringify(out));
}
if(require.main===module){try{main();}catch(e){console.error("model boundary observer: "+e.message);process.exitCode=2;}}
module.exports={validate,audit,repair,controls,archive,tests,run};
