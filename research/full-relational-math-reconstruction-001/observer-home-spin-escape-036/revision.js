"use strict";
// Observer 036: frozen model revision and independent calibrated challenge.
function observer036(){
 const assert=(x,m)=>{if(!x)throw Error(m)};
 const range=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((s,x)=>s+x,0),mean=a=>sum(a)/a.length;
 const full=[0,1,2,3,4],pair=[1,2],penalty=0.005,alpha=0.1;
 const cmpid=(a,b)=>a<b?-1:a>b?1:0;
 const classify=p=>p>0.5?1:0;
 const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
 function baseModel(train){
  const cells=new Map(),key=(rw,cl)=>Math.floor(rw/2)+","+Math.floor(cl/2);
  for(const r of train){const k=key(r.x[1],r.x[2]),c=cells.get(k)||[0,0];c[r.y]++;cells.set(k,c);}
  return {id:"base",indices:pair,score:(rw,cl)=>{
   const c=cells.get(key(rw,cl));
   return c?{p:(c[1]+1)/(c[0]+c[1]+2),support:c[0]&&c[1]?"MIXED":"PURE",consensus:c[0]&&c[1]?null:c[1]?1:0,n:c[0]+c[1]}:{p:0.5,support:"OUTSIDE",consensus:null,n:0};
  }};
 }
 const representations={
  pair:{indices:pair,features:x=>[x[1],x[2]]},
  raw:{indices:full,features:x=>full.map(j=>x[j])},
  ratio:{indices:full,features:x=>[x[0]/x[2],x[1]/x[2],x[3]/x[2],x[4]/x[2]]}
 };
 function standardize(train,rep){
  const vec=train.map(r=>rep.features(r.x)),d=vec[0].length;
  const mu=range(d).map(j=>mean(vec.map(v=>v[j]))),sd=range(d).map(j=>Math.sqrt(mean(vec.map(v=>(v[j]-mu[j])**2)))||1);
  const transform=x=>rep.features(x).map((v,j)=>(v-mu[j])/sd[j]);
  const z=train.map(r=>({id:r.id,y:r.y,z:transform(r.x)}));
  assert(z.every(r=>r.z.every(Number.isFinite)),"nonfinite standardized features");
  return {z,transform,d};
 }
 function models(train){
  assert(train.length>=15,"training size");
  const out=[];
  for(const [name,rep] of Object.entries(representations)){
   const {z,transform,d}=standardize(train,rep);
   for(const k of [3,7,15])out.push({id:"knn_"+name+"_"+k,indices:rep.indices,score:x=>{
    const v=transform(x),near=z.map(r=>({id:r.id,y:r.y,d:sum(r.z.map((q,j)=>(q-v[j])**2))})).sort((a,b)=>a.d-b.d||a.id-b.id).slice(0,k);
    return (sum(near.map(r=>r.y))+1)/(k+2);
   }});
   const w=Array(d+1).fill(0);
   for(let it=0;it<1500;it++){
    const g=Array(d+1).fill(0);
    for(const r of z){const e=sigmoid(w[0]+sum(r.z.map((q,j)=>q*w[j+1])))-r.y;g[0]+=e;for(let j=0;j<d;j++)g[j+1]+=e*r.z[j];}
    for(let j=0;j<w.length;j++)w[j]-=0.1*(g[j]/z.length+(j?0.01*w[j]:0));
   }
   out.push({id:"logistic_"+name,indices:rep.indices,score:x=>sigmoid(w[0]+sum(transform(x).map((q,j)=>q*w[j+1])))});
  }
  return out;
 }
 function policy(base,model=null,t=null){
  const id=model?(t===null?model.id:"adaptive_"+model.id+"_t"+t):"base";
  return {id,adaptive:t!==null,run:measure=>{
   const x=Array(5).fill(null),trace=[];
   function collect(indices){
    for(const j of indices){if(trace.includes(j))continue;trace.push(j);const v=measure(j);if(v===null||v===undefined)return false;assert(typeof v==="number"&&Number.isFinite(v)&&v>=0,"invalid measurement");x[j]=v;}
    return true;
   }
   const unknown=()=>({status:"UNKNOWN",p:null,trace,challenged:false,base:null});
   if(!model||t!==null){
    if(!collect(pair))return unknown();
    const b=base.score(x[1],x[2]);
    if(!model||(b.support!=="OUTSIDE"&&Math.abs(2*b.p-1)>t))return {status:"CONDITIONAL_SCORE",p:b.p,trace,challenged:false,base:b};
    if(!collect(model.indices))return {...unknown(),challenged:true,base:b};
    const p=model.score(x);assert(Number.isFinite(p)&&p>=0&&p<=1,"invalid score");
    return {status:"CONDITIONAL_SCORE",p,trace,challenged:true,base:b};
   }
   if(!collect(model.indices))return unknown();
   const p=model.score(x);assert(Number.isFinite(p)&&p>=0&&p<=1,"invalid score");
   return {status:"CONDITIONAL_SCORE",p,trace,challenged:false,base:null};
  }};
 }
 function predictions(p,rows){return rows.map(r=>({id:r.id,y:r.y,...p.run(j=>r.x[j])}));}
 function loss(ps){
  assert(ps.every(r=>r.p!==null),"complete archive expected");
  const brier=mean(ps.map(r=>(r.p-r.y)**2)),cost=mean(ps.map(r=>r.trace.length));
  return {brier,cost,J:brier+penalty*cost,accuracy:mean(ps.map(r=>Number(classify(r.p)===r.y))),cost_max:Math.max(...ps.map(r=>r.trace.length))};
 }
 function calibrate(ps){
  assert(ps.length>0&&ps.every(r=>r.p!==null),"calibration missing");
  const s=ps.map(r=>r.y?1-r.p:r.p).sort((a,b)=>a-b),k=Math.ceil((s.length+1)*(1-alpha));
  return {n:s.length,k,q:k>s.length?null:s[k-1],unbounded:k>s.length};
 }
 function predictionSet(p,q){
  if(p===null)return null;
  if(q.unbounded)return [0,1];
  return [0,1].filter(y=>(y?1-p:p)<=q.q);
 }
 function evaluate(ps,q){
  const l=loss(ps),s={n:ps.length,covered:0,singleton_correct:0,singleton_wrong:0,both:0,empty:0,challenge:0,challenge_corrected:0,challenge_harmed:0};
  const ledger=ps.map(r=>{
   const set=predictionSet(r.p,q);assert(set!==null,"test missing");
   if(set.includes(r.y))s.covered++;
   if(set.length===2)s.both++;else if(set.length===0)s.empty++;else if(set[0]===r.y)s.singleton_correct++;else s.singleton_wrong++;
   if(r.challenged){s.challenge++;const before=classify(r.base.p)===r.y,after=classify(r.p)===r.y;if(!before&&after)s.challenge_corrected++;if(before&&!after)s.challenge_harmed++;}
   return {...r,set};
  });
  assert(s.singleton_correct+s.singleton_wrong+s.both+s.empty===s.n,"set conservation");
  assert(s.covered===s.singleton_correct+s.both,"coverage conservation");
  return {metrics:{...l,...s,coverage:s.covered/s.n,abstention:(s.both+s.empty)/s.n},ledger};
 }
 function parse(csv){
  const lines=csv.trim().split(/\r?\n/);
  assert(lines.shift()==="rownames,sp,sex,index,FL,RW,CL,CW,BD"&&lines.length===200,"source schema");
  const groups=new Map();
  const rows=lines.map((l,i)=>{
   const a=l.split(",");assert(a.length===9&&Number(a[0])===i+1,"source identity");assert(["B","O"].includes(a[1])&&["F","M"].includes(a[2]),"source labels");
   assert(/^\d+$/.test(a[3])&&Number(a[3])>=1&&Number(a[3])<=50,"source group index");
   const k=a[1]+a[2],g=groups.get(k)||new Set();assert(!g.has(a[3]),"group index duplicate");g.add(a[3]);groups.set(k,g);
   const x=a.slice(4).map(s=>{assert(/^\d+(?:\.\d+)?$/.test(s)&&Number(s)>0&&Number.isFinite(Number(s)),"measurement");return Number(s);});
   return {id:i+1,y:Number(a[2]==="F"),x};
  });
  assert(groups.size===4&&[...groups.values()].every(g=>g.size===50),"source group counts");return rows;
 }
 function split(rows){
  const a=[...rows];let seed=360036;
  for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=Math.floor(seed*(i+1)/4294967296);[a[i],a[j]]=[a[j],a[i]];}
  const p={train:a.slice(0,80),validation:a.slice(80,120),calibration:a.slice(120,160),test:a.slice(160,200)};
  verifySplit(p);return p;
 }
 function verifySplit(p){
  const ids=new Set();
  for(const [name,n] of [["train",80],["validation",40],["calibration",40],["test",40]]){
   assert(p[name].length===n,"split count");
   for(const r of p[name]){assert(!ids.has(r.id),"split overlap");ids.add(r.id);}
  }
  assert(ids.size===200,"split completeness");
 }
 function audit(base,rows){
  const a={OUTSIDE:0,MIXED:0,PURE:0,pure_correct:0,pure_wrong:0};
  for(const r of rows){const b=base.score(r.x[1],r.x[2]);a[b.support]++;if(b.support==="PURE")a[b.consensus===r.y?"pure_correct":"pure_wrong"]++;}
  assert(a.OUTSIDE+a.MIXED+a.PURE===rows.length&&a.pure_correct+a.pure_wrong===a.PURE,"audit conservation");return a;
 }
 function selftest(){
  let checks=0;const ok=(v,m)=>{assert(v,m);checks++;};
  const train=[{id:1,y:0,x:[1,2,4,5,6]},{id:2,y:0,x:[1,2,4,5,6]},{id:3,y:1,x:[1,6,8,5,6]}],base=baseModel(train);
  ok(base.score(2,4).support==="PURE"&&base.score(2,4).consensus===0,"pure conditional");
  ok(audit(base,[{id:4,y:1,x:[1,2,4,5,6]}]).pure_wrong===1,"external false consensus");
  ok(base.score(99,99).support==="OUTSIDE"&&base.score(99,99).p===0.5,"outside");
  const mock={id:"mock",indices:full,score:x=>0.9};
  const p=policy(base,mock,0),v=p.run(j=>train[0].x[j]);
  ok(v.trace.length===2&&!v.challenged&&v.p===0.25,"no extra measurement");
  const u=p.run(j=>j===2?null:0);
  ok(u.status==="UNKNOWN"&&u.p===null&&u.trace.length===2,"missing distinct from zero");
  const zero=p.run(j=>0);
  ok(zero.status==="CONDITIONAL_SCORE"&&zero.challenged&&zero.trace.length===5&&zero.p===0.9,"valid zero outside");
  ok(new Set(zero.trace).size===5,"acquire once");
  const q=calibrate(range(40).map(i=>({y:0,p:i/40})));
  ok(q.k===37&&q.q===0.9,"conformal finite rank");
  ok(predictionSet(0.9,{q:0.9,unbounded:false}).includes(0),"ties included");
  ok(calibrate([{y:0,p:0.1}]).unbounded&&predictionSet(0.5,{q:null,unbounded:true}).length===2,"small calibration unbounded");
  ok(predictionSet(0.5,{q:0.2,unbounded:false}).length===0,"empty set");
  const rows=range(200).map(id=>({id:id+1,y:id%2,x:[1,2,3,4,5]})),s=split(rows);
  ok(JSON.stringify(s)===JSON.stringify(split(rows)),"deterministic split");
  let caught=false;try{verifySplit({...s,test:[s.train[0],...s.test.slice(1)]});}catch{caught=true;}
  ok(caught,"overlap rejected");
  return {checks};
 }
 function run(csv){
  const tests=selftest(),rows=parse(csv),p=split(rows),base=baseModel(p.train),ms=models(p.train);
  const fixed=[policy(base),...ms.map(m=>policy(base,m))];
  const adaptive=ms.filter(m=>m.indices.length===5).flatMap(m=>[0,0.2,0.4,0.6,0.8,1].map(t=>policy(base,m,t)));
  const candidates=[...fixed,...adaptive];
  assert(new Set(candidates.map(x=>x.id)).size===candidates.length,"candidate identity");
  const validation=candidates.map(c=>({id:c.id,adaptive:c.adaptive,...loss(predictions(c,p.validation))})).sort((a,b)=>a.J-b.J||a.cost-b.cost||cmpid(a.id,b.id));
  const select=validation[0],fixedSelect=validation.find(v=>!v.adaptive),adaptiveSelect=validation.find(v=>v.adaptive);
  const selected={revision:select.id,fixed:fixedSelect.id,best_adaptive:adaptiveSelect.id,base:"base",logistic_raw:"logistic_raw"};
  // No test access before this point. Calibrate all unique named policies, then evaluate.
  const selectedPolicies=[...new Set(Object.values(selected))].map(id=>candidates.find(c=>c.id===id));
  const calibration={};for(const c of selectedPolicies){const ledger=predictions(c,p.calibration);calibration[c.id]={threshold:calibrate(ledger),ledger};}
  const test={};for(const c of selectedPolicies)test[c.id]=evaluate(predictions(c,p.test),calibration[c.id].threshold);
  return {status:"FROZEN_MODEL_REVISION_EMPIRICAL_CHALLENGE",tests,protocol:{seed:360036,penalty,alpha,partitions:Object.fromEntries(Object.entries(p).map(([k,v])=>[k,v.map(r=>r.id)])),label_counts:Object.fromEntries(Object.entries(p).map(([k,v])=>[k,[v.filter(r=>!r.y).length,v.filter(r=>r.y).length]])),candidate_count:candidates.length},validation,selected,base_audit:{validation:audit(base,p.validation),test:audit(base,p.test)},calibration,test,limitations:["historical single split, no established exchangeability or prospective calibration","candidate grid and costs chosen by author","conditional score and singleton are not verified truth","no runtime or physical causal claim"]};
 }
 return {run,selftest};
}
const api=observer036();module.exports=api;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");if(process.argv[2]==="selftest"){console.log(JSON.stringify(api.selftest()));}else{if(!process.argv[2])throw Error("usage: node revision.js crabs.csv | selftest");const meta=JSON.parse(fs.readFileSync(path.join(__dirname,"SOURCE.json"),"utf8")),bytes=fs.readFileSync(process.argv[2]);if(crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex")!==meta.git_blob)throw Error("archive hash mismatch");console.log(JSON.stringify({...api.run(bytes.toString("utf8")),source:meta},null,2));}}
