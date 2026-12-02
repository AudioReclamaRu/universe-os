"use strict";
// Observer 039: constrained finite decision loss including inaction and information.
function observer039(){
 const ck=(x,m)=>{if(!x)throw Error(m)};
 const range=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((s,v)=>s+v,0),mean=a=>sum(a)/a.length;
 const costs=[.04,.08,.16],eps=1e-12,root=[-1,-1,-1],key=s=>s.join(","),mask=s=>sum(s.map((v,g)=>v===-1?0:1<<g)),nobs=s=>s.filter(v=>v!==-1).length;
 const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));
 const lex=(a,b)=>a<b?-1:a>b?1:0;
 const actual=(a,y,h)=>a==="HOLD"?h:a==="DELIVER"?3*y:a==="DELETE"?12*(1-y):(()=>{throw Error("action")})();
 function parse(csv){
  const lines=csv.trim().split(/\r?\n/),unquote=v=>v.trim().replace(/^"|"$/g,""),header=lines.shift().split(",").map(unquote);
  ck(header.length===59&&header[0]==="rownames"&&header[58]==="type"&&new Set(header).size===59&&lines.length===4601,"source schema/count");
  const rows=lines.map((l,i)=>{const a=l.split(",").map(unquote);ck(a.length===59&&Number(a[0])===i+1,"row identity");const y=["nonspam","spam"].indexOf(a[58]);ck(y>=0,"class");const x=a.slice(1,58).map(v=>{ck(/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(v)&&Number.isFinite(Number(v)),"measurement");return Number(v);});return {id:i+1,y,x};});
  ck(rows.some(r=>r.y===0)&&rows.some(r=>r.y===1),"class counts");return {rows,features:header.slice(1,58)};
 }
 function split(rows){
  const a=[...rows];let seed=390039;
  for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=Math.floor(seed*(i+1)/4294967296);[a[i],a[j]]=[a[j],a[i]];}
  const p={fit:a.slice(0,2000),law:a.slice(2000,3300),selection:a.slice(3300,3900),test:a.slice(3900)};
  const all=Object.values(p).flat();ck(all.length===4601&&new Set(all.map(r=>r.id)).size===4601&&p.test.length===701,"split");return p;
 }
 function fit(rows){
  const models=[];
  for(let g=0;g<3;g++){
   const ix=range(19).map(j=>g*19+j),mu=ix.map(j=>mean(rows.map(r=>r.x[j]))),sd=ix.map((j,i)=>Math.sqrt(mean(rows.map(r=>(r.x[j]-mu[i])**2)))||1);
   const v=x=>{ck(x.length===19&&x.every(Number.isFinite),"observed group schema");return [1,...x.map((q,i)=>(q-mu[i])/sd[i])];};
   const data=rows.map(r=>({y:r.y,v:v(ix.map(j=>r.x[j]))})),w=Array(20).fill(0);
   for(let it=0;it<500;it++){const gr=Array(20).fill(0);for(const r of data){let s=0;for(let j=0;j<20;j++)s+=w[j]*r.v[j];const e=sigmoid(s)-r.y;for(let j=0;j<20;j++)gr[j]+=e*r.v[j];}for(let j=0;j<20;j++)w[j]-=.15*(gr[j]/data.length+(j?.01*w[j]:0));}
   models.push({ix,mu,sd,w});
  }
  return {models,bin:(g,x)=>{const a=models[g];ck(x.length===19&&x.every(Number.isFinite),"observed group schema");const p=sigmoid(a.w[0]+sum(x.map((q,i)=>(q-a.mu[i])/a.sd[i]*a.w[i+1])));return Math.min(4,Math.floor(5*p));}};
 }
 function buildLaw(rows){
  ck(rows.length>0&&rows.every(r=>[0,1].includes(r.y)&&r.b.length===3&&r.b.every(v=>Number.isInteger(v)&&v>=0&&v<=4)),"law rows");
  const map=new Map();
  for(const r of rows)for(let m=0;m<8;m++){const s=r.b.map((v,g)=>m&(1<<g)?v:-1),k=key(s);if(!map.has(k))map.set(k,{s,n:0,spam:0});const a=map.get(k);a.n++;a.spam+=r.y;}
  function successors(s,g){ck(s[g]===-1&&map.has(key(s)),"supported unobserved group");const a=[];for(let v=0;v<5;v++){const t=[...s];t[g]=v;const z=map.get(key(t));if(z)a.push({s:t,prob:z.n/map.get(key(s)).n});}ck(Math.abs(sum(a.map(r=>r.prob))-1)<eps,"conditional mass");return a;}
  return {map,successors};
 }
 function terminal(p,s,h,authorized){
  ck(Number.isFinite(p)&&p>=0&&p<=1&&Number.isFinite(h)&&h>=0&&typeof authorized==="boolean","terminal input");
  let a="HOLD",v=h;const d=3*p;if(d<v-eps){a="DELIVER";v=d;}
  if(authorized&&nobs(s)>=2&&p>=.98){const d=12*(1-p);if(d<v-eps){a="DELETE";v=d;}}
  return {kind:"terminal",a,value:v};
 }
 function planner(law,spec){
  const h=spec.h,auth=spec.auth,memo=new Map();
  function term(s){const z=law.map.get(key(s));if(!z)return {kind:"terminal",a:"HOLD",value:h};return terminal(z.spam/z.n,s,h,auth);}
  function solve(s){
   const k=key(s);if(memo.has(k))return memo.get(k);
   const z=law.map.get(k);if(!z)return term(s);
   let best=term(s);
   if(spec.family==="hold")best={kind:"terminal",a:"HOLD",value:h};
   else if(spec.family==="fixed"){
    const g=range(3).find(g=>(spec.mask&(1<<g))&&s[g]===-1);
    if(g!==undefined)best={kind:"acquire",g,value:costs[g]+sum(law.successors(s,g).map(t=>t.prob*solve(t.s).value))};
   }else{
    ck(["exact","order","greedy"].includes(spec.family),"policy family");
    const groups=spec.family==="order"?[spec.order.find(g=>s[g]===-1)].filter(g=>g!==undefined):range(3).filter(g=>s[g]===-1);
    for(const g of groups){const val=costs[g]+sum(law.successors(s,g).map(t=>t.prob*(spec.family==="greedy"?term(t.s):solve(t.s)).value));if(val<best.value-eps)best={kind:"acquire",g,value:val};}
    // Greedy selects from one-step risks, but its stored policy value must
    // account for subsequent repeated greedy decisions.
    if(spec.family==="greedy"&&best.kind==="acquire"){const g=best.g;best={...best,value:costs[g]+sum(law.successors(s,g).map(t=>t.prob*solve(t.s).value))};}
   }
   memo.set(k,best);return best;
  }
  return {spec,solve,term,law};
 }
 // Independent direct enumeration on the original empirical rows, no memo,
 // no shared transition or terminal helper; compare all supported states.
 function reference(rows,s,h,auth){
  const subset=rows.filter(r=>s.every((v,g)=>v===-1||v===r.b[g]));ck(subset.length>0,"reference support");
  const p=subset.filter(r=>r.y===1).length/subset.length;
  let v=Math.min(h,3*p);if(auth&&s.filter(x=>x>=0).length>=2&&p>=.98)v=Math.min(v,12*(1-p));
  for(let g=0;g<3;g++)if(s[g]===-1){
   let a=costs[g];for(const u of new Set(subset.map(r=>r.b[g]))){const t=[...s];t[g]=u;a+=subset.filter(r=>r.b[g]===u).length/subset.length*reference(subset,t,h,auth);}v=Math.min(v,a);
  }return v;
 }
 function execute(p,read){
  let s=[...root],spent=0;const trace=[];
  while(true){
   const z=p.law.map.get(key(s));
   if(!z)return {a:"HOLD",status:"OUTSIDE_HOLD",p:null,spent,s,trace};
   const d=p.solve(s);
   if(d.kind==="terminal"){
    const prob=z.spam/z.n;
    ck(d.a!=="DELETE"||(p.spec.auth&&nobs(s)>=2&&prob>=.98),"hard action gate");
    return {a:d.a,status:"SUPPORTED",p:prob,spent,s,trace};
   }
   const g=d.g;ck(s[g]===-1,"repeat observation");spent+=costs[g];const v=read(g);
   if(v===null||v===undefined){trace.push([g,null]);return {a:"HOLD",status:"UNKNOWN_HOLD",p:null,spent,s,trace};}
   ck(Number.isInteger(v)&&v>=0&&v<=4,"bin schema");trace.push([g,v]);s[g]=v;
  }
 }
 const fields=["id","y","status","action","p_spam","acquisition_cost","terminal_loss","total_loss","mask","trace"];
 function evaluate(p,rows,h,read){
  const counts={HOLD:0,DELIVER:0,DELETE:0},errors={delivered_spam:0,deleted_nonspam:0},masks=Array(8).fill(0),ledger=[];
  let acq=0,term=0,outside=0,unknown=0,deleteRisk=0;
  for(const r of rows){const o=execute(p,g=>read(r,g)),t=actual(o.a,r.y,h);counts[o.a]++;errors.delivered_spam+=Number(o.a==="DELIVER"&&r.y===1);errors.deleted_nonspam+=Number(o.a==="DELETE"&&r.y===0);if(o.a==="DELETE")deleteRisk+=1-o.p;acq+=o.spent;term+=t;outside+=Number(o.status==="OUTSIDE_HOLD");unknown+=Number(o.status==="UNKNOWN_HOLD");masks[mask(o.s)]++;ledger.push([r.id,r.y,o.status,o.a,o.p,o.spent,t,o.spent+t,mask(o.s),o.trace]);}
  const n=rows.length;ck(sum(Object.values(counts))===n&&sum(masks)===n,"outcome conservation");
  return {metrics:{n,mean_total:(acq+term)/n,mean_acquisition:acq/n,mean_terminal:term/n,counts,errors,outside,unknown,masks,model_delete_risk:counts.DELETE?deleteRisk/counts.DELETE:null,actual_deleted_nonspam_fraction:counts.DELETE?errors.deleted_nonspam/counts.DELETE:null},ledger};
 }
 function specs(h,auth){
  const a=[{id:"exact",family:"exact",h,auth},{id:"greedy",family:"greedy",h,auth},...range(8).map(mask=>({id:"fixed_"+mask,family:"fixed",mask,h,auth}))];
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j)a.push({id:"order_"+i+j+(3-i-j),family:"order",order:[i,j,3-i-j],h,auth});return a;
 }
 function compareLaw(rows,law,ps){
  const exact=ps.find(p=>p.spec.family==="exact"),val=exact.solve(root).value;let n=0;
  for(const z of law.map.values()){const q=reference(rows,z.s,exact.spec.h,exact.spec.auth);ck(Math.abs(exact.solve(z.s).value-q)<eps,"independent exhaustive reference");n++;}
  for(const p of ps){const v=p.solve(root).value,emp=evaluate(p,rows,p.spec.h,(r,g)=>r.b[g]).metrics.mean_total;ck(Math.abs(v-emp)<1e-10,"empirical replay equals planned value");ck(val<=v+eps,"exact optimum vs matched comparator");}
  return {supported_states:n,matched_policies:ps.length};
 }
 function tests(){
  let checks=0;const ok=(x,m)=>{ck(x,m);checks++;};
  const rows=range(4).map(i=>({id:i+1,y:((i>>1)^(i&1)),b:[i>>1,i&1,0]})),law=buildLaw(rows),ps=specs(1.5,true).map(s=>planner(law,s)),e=ps[0],g=ps[1];
  ok(Math.abs(e.solve(root).value-.12)<eps&&e.solve(root).kind==="acquire","complementary information");
  ok(g.solve(root).kind==="terminal"&&g.solve(root).value===1.5,"greedy misses two-step value");
  ok(terminal(1,[0,0,-1],1.5,true).a==="DELETE","simulated authorized");
  ok(terminal(1,[0,0,-1],1.5,false).a==="HOLD"&&terminal(1,[0,-1,-1],1.5,true).a==="HOLD"&&terminal(.97,[0,0,-1],1.5,true).a==="HOLD","gate separate from value");
  ok(planner(law,{family:"exact",h:0,auth:true}).solve(root).kind==="terminal","zero hold loss stops");
  const zero=execute(e,j=>0);ok(zero.a==="DELIVER"&&zero.spent===.12&&zero.trace.length===2,"zero reading");
  const missing=execute(e,()=>null);ok(missing.status==="UNKNOWN_HOLD"&&missing.spent===.04&&missing.p===null,"missing");
  const outside=execute(e,()=>4);ok(outside.status==="OUTSIDE_HOLD"&&outside.spent===.04,"outside");
  const a=compareLaw(rows,law,ps);ok(a.supported_states>0&&a.matched_policies===16,"independent enumeration and replay");
  const no=planner(law,{family:"exact",h:1.5,auth:false});ok(evaluate(no,rows,1.5,(r,g)=>r.b[g]).metrics.counts.DELETE===0,"authorization never inferred");
  const p=split(range(4601).map(i=>({id:i+1})));ok(p.fit.length===2000&&p.law.length===1300&&p.selection.length===600&&p.test.length===701&&JSON.stringify(p)===JSON.stringify(split(range(4601).map(i=>({id:i+1})))),"fixed split");
  ok(actual("HOLD",0,1.5)===1.5&&actual("HOLD",1,1.5)===1.5&&actual("DELETE",0,1.5)===12&&actual("DELIVER",1,1.5)===3,"loss accounting");
  return {checks,synthetic_supported_states:a.supported_states,synthetic_matched_policies:a.matched_policies};
 }
 function run(csv){
  const controls=tests(),{rows,features}=parse(csv),p=split(rows),f=fit(p.fit);
  // Only empirical law rows are transformed in full before policy selection.
  const lawRows=p.law.map(r=>({id:r.id,y:r.y,b:range(3).map(g=>f.bin(g,r.x.slice(g*19,g*19+19)))})),law=buildLaw(lawRows);
  const read=(r,g)=>f.bin(g,r.x.slice(g*19,g*19+19));
  const primary=specs(1.5,true).map(s=>planner(law,s)),lawCheck=compareLaw(lawRows,law,primary);
  const sorted=(ps,h)=>ps.map(a=>({id:a.spec.id,family:a.spec.family,law_expected:a.solve(root).value,...evaluate(a,p.selection,h,read).metrics})).sort((a,b)=>a.mean_total-b.mean_total||a.mean_acquisition-b.mean_acquisition||lex(a.id,b.id));
  const validation=sorted(primary,1.5),selected={global:validation[0].id,fixed:validation.find(a=>a.family==="fixed").id,order:validation.find(a=>a.family==="order").id,exact:"exact",greedy:"greedy",zero:"fixed_0",full:"fixed_7",hold:"hold",ignore_inaction:"ignore_inaction",no_authorization:"no_authorization"};
  const extra=[planner(law,{id:"hold",family:"hold",h:1.5,auth:true}),planner(law,{id:"ignore_inaction",family:"exact",h:0,auth:true}),planner(law,{id:"no_authorization",family:"exact",h:1.5,auth:false})];
  const noAuthCheck=compareLaw(lawRows,law,specs(1.5,false).map(s=>planner(law,s)));
  const sensitivityPlan=[];
  for(const h of [0,.5,3]){
   const ps=specs(h,true).filter(s=>s.family==="exact"||s.family==="fixed").map(s=>planner(law,s)),v=sorted(ps,h),fixed=v.find(a=>a.family==="fixed").id;
   // Compare on all supported partial states for each changed loss setting.
   const check=compareLaw(lawRows,law,ps);sensitivityPlan.push({h,ps,v,fixed,check});
  }
  // All choices are frozen. Only now read final test groups through callbacks.
  const primaryTest={};
  for(const id of new Set(Object.values(selected))){
   const a=[...primary,...extra].find(p=>p.spec.id===id);const t=evaluate(a,p.test,1.5,read);
   primaryTest[id]={planning_h:a.spec.h,auth:a.spec.auth,law_expected_scored_at_true_h:evaluate(a,lawRows,1.5,(r,g)=>r.b[g]).metrics.mean_total,...t};
  }
  ck(primaryTest.no_authorization.metrics.counts.DELETE===0,"no authority gate");
  const sensitivity={};
  for(const {h,ps,v,fixed,check} of sensitivityPlan){const test={};for(const id of new Set(["exact",fixed])){const a=ps.find(q=>q.spec.id===id);test[id]=evaluate(a,p.test,h,read);}sensitivity[String(h)]={validation:v,selected_fixed:fixed,law_check:check,test};}
  const paired={};for(const ref of ["fixed","order"]){const a=primaryTest.exact.ledger,b=primaryTest[selected[ref]].ledger,ds=a.map((r,i)=>{ck(r[0]===b[i][0],"paired IDs");return r[7]-b[i][7];});paired[ref]={comparator:selected[ref],mean_delta:mean(ds),better:ds.filter(x=>x< -eps).length,worse:ds.filter(x=>x>eps).length,equal:ds.filter(x=>Math.abs(x)<=eps).length};}
  return {status:"FROZEN_ACTION_INACTION_INFORMATION_DECISION_EXPERIMENT",controls,protocol:{seed:390039,costs,h:1.5,delete_threshold:.98,features,partitions:Object.fromEntries(Object.entries(p).map(([k,a])=>[k,{ids:a.map(r=>r.id),class_counts:[a.filter(r=>r.y===0).length,a.filter(r=>r.y===1).length]}]))},law:{states:law.map.size,checks:lawCheck,no_auth_checks:noAuthCheck,full_signatures:[...law.map.values()].filter(z=>nobs(z.s)===3)},validation,selected,primary_test:primaryTest,sensitivity,paired,ledger_fields:fields,model_parameters:f.models,limitations:["historical row split; sender/campaign dependence unknown","synthetic loss and measurement costs; no real actions, deletion authorization or risk bounds","empirical law estimated and finite; no smoothing; support miss holds","classical exact finite decision theory, not a novelty or operational safety proof"]};
 }
 return {run,tests};
}
const api=observer039();module.exports=api;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");if(process.argv[2]==="selftest"){console.log(JSON.stringify(api.tests()));}else{if(!process.argv[2])throw Error("usage: node decision.js spam.csv | selftest");const meta=JSON.parse(fs.readFileSync(path.join(__dirname,"SOURCE.json"),"utf8")),bytes=fs.readFileSync(process.argv[2]);if(crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex")!==meta.git_blob)throw Error("source blob mismatch");console.log(JSON.stringify({...api.run(bytes.toString("utf8")),source:meta}));}}
