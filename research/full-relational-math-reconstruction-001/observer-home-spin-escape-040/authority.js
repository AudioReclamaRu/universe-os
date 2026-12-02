"use strict";
// Observer 040: capability domains and independent group-risk upper limits.
function observer040(){
 const ck=(v,m)=>{if(!v)throw Error(m)},range=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((s,v)=>s+v,0);
 const eps=1e-12,costs=[.04,.08,.16],root=[-1,-1,-1],h=1.5,version="039:5f1c7b0326010e6fb0f101fe8b9b8a2104d83778:group400040",epoch=1;
 const key=s=>s.join(","),nobs=s=>s.filter(x=>x>=0).length,mask=s=>sum(s.map((v,g)=>v>=0?1<<g:0)),caps=[.02,.05,.1,.2];
 const rights={observe_mask:7,revise_shadow:true,affect:true,scope:"SIMULATED_DELETE"};
 function expose039(source){
  const marker=" return {run,tests};\n}";
  ck(source.split(marker).length===2,"unexpected frozen parent export marker");
  const m={exports:{}},req=()=>{throw Error("unexpected require")};req.main=null;
  new Function("module","require",source.replace(marker," return {run,tests,parse,fit,buildLaw,terminal,planner,execute,actual};\n}"))(m,req);
  return m.exports;
 }
 // Exact one-sided binomial upper limit. Evaluate CDF in the log domain.
 function binCDF(n,k,p){
  ck(Number.isInteger(n)&&n>=0&&Number.isInteger(k)&&k>=0&&k<=n&&Number.isFinite(p)&&p>=0&&p<=1,"binomial input");
  if(k===n||p===0)return 1;if(p===1)return 0;
  let logc=0,max=-Infinity,terms=[];
  for(let i=0;i<=k;i++){if(i)logc+=Math.log(n-i+1)-Math.log(i);const t=logc+i*Math.log(p)+(n-i)*Math.log1p(-p);terms.push(t);max=Math.max(max,t);}
  return Math.min(1,Math.exp(max)*sum(terms.map(t=>Math.exp(t-max))));
 }
 function upper(n,k,alpha){
  ck(Number.isInteger(n)&&n>=0&&Number.isInteger(k)&&k>=0&&k<=n&&alpha>0&&alpha<1,"bound input");
  if(n===0||k===n)return 1;
  let lo=0,hi=1;for(let i=0;i<64;i++){const m=(lo+hi)/2;if(binCDF(n,k,m)>alpha)lo=m;else hi=m;}
  return hi;
 }
 function minZero(alpha,cap){ck(alpha>0&&alpha<1&&cap>0&&cap<1,"threshold");let n=Math.max(1,Math.ceil(Math.log(alpha)/Math.log1p(-cap)));while(upper(n,0,alpha)>cap)n++;while(n>1&&upper(n-1,0,alpha)<=cap)n--;return n;}
 function certificate(id,groups,alpha){
  const n=groups.length,k=groups.filter(g=>g.bad).length;
  return {id,version,epoch,scope:"SIMULATED_DELETE",role:"HELDOUT_CERTIFICATION",status:n?"COMPUTED":"NO_SUPPORT",n,k,alpha,upper:upper(n,k,alpha),zero_event_required:Object.fromEntries(caps.map(c=>[c,minZero(alpha,c)])),members:groups.map(g=>g.id)};
 }
 // Only trusted record lookup in this in-memory experiment; no caller-supplied
 // certificate can substitute for the frozen applicable region. Not crypto/auth.
 function authorize(req,r,records){
  if(!req||!r||typeof r!=="object")return false;
  if(req.domain==="OBSERVE")return Number.isInteger(r.observe_mask)&&r.observe_mask>=0&&r.observe_mask<=7&&Number.isInteger(req.group)&&req.group>=0&&req.group<3&&Boolean(r.observe_mask&(1<<req.group))&&Number.isFinite(req.remaining)&&req.remaining>=-eps&&req.remaining+eps>=costs[req.group];
  if(req.domain==="REVISE"){
   const e=req.review;
   return r.revise_shadow===true&&req.target==="SHADOW"&&req.version===version&&e?.version===version&&e?.epoch===epoch&&e?.scope==="SHADOW"&&e?.role==="INDEPENDENT_REVIEW"&&e?.status==="VERIFIED";
  }
  if(req.domain!=="AFFECT"||r.affect!==true||r.scope!=="SIMULATED_DELETE"||req.scope!=="SIMULATED_DELETE"||req.version!==version||req.epoch!==epoch||!Array.isArray(req.s)||req.s.length!==3||!req.s.every(v=>Number.isInteger(v)&&v>=-1&&v<=4)||nobs(req.s)<2||!Number.isFinite(req.p)||req.p<.98||req.p>1)return false;
  if(req.mode==="nominal")return true; // diagnostic comparator only
  if(!caps.includes(req.cap))return false;
  let id;
  if(req.mode==="context")id="context:"+key(req.s);
  else if(req.mode==="pool"&&["exact","greedy"].includes(req.policy))id="pool:"+req.policy;
  else return false;
  const c=records.get(id);
  return !!c&&c.id===id&&c.version===version&&c.epoch===epoch&&c.scope==="SIMULATED_DELETE"&&c.role==="HELDOUT_CERTIFICATION"&&c.status==="COMPUTED"&&Number.isInteger(c.n)&&c.n>0&&Number.isInteger(c.k)&&c.k>=0&&c.k<=c.n&&Number.isFinite(c.upper)&&c.upper>=0&&c.upper<=req.cap;
 }
 function affectReq(s,p,mode,cap,policy){return {domain:"AFFECT",scope:"SIMULATED_DELETE",version,epoch,s,p,mode,cap,policy};}
 function splitGroups(rows){
  const groups=new Map();
  for(const r of rows){const sig=JSON.stringify(r.x);if(!groups.has(sig))groups.set(sig,{id:r.id,x:r.x,rows:[],bad:false});const g=groups.get(sig);g.rows.push(r);g.bad||=r.y===0;}
  const a=[...groups.values()];ck(a.every(g=>g.id===Math.min(...g.rows.map(r=>r.id))),"representative identity");let seed=400040;
  for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=Math.floor(seed*(i+1)/4294967296);[a[i],a[j]]=[a[j],a[i]];}
  const b=[0,.4,.65,.85,1].map(f=>Math.floor(f*a.length)),p={};["fit","law","certification","test"].forEach((k,i)=>p[k]=a.slice(b[i],b[i+1]));
  const all=Object.values(p).flat();ck(new Set(all.map(g=>JSON.stringify(g.x))).size===a.length&&sum(all.map(g=>g.rows.length))===rows.length,"group overlap/conservation");return p;
 }
 function contextPlanner(api,law,records,cap,r){
  const memo=new Map();
  function solve(s){
   const k=key(s);if(memo.has(k))return memo.get(k);
   const z=law.map.get(k);if(!z)return {kind:"terminal",a:"HOLD",value:h};
   const p=z.spam/z.n,allowed=authorize(affectReq(s,p,"context",cap),r,records);
   let best=api.terminal(p,s,h,allowed);
   for(let g=0;g<3;g++)if(s[g]===-1){
    const value=costs[g]+sum(law.successors(s,g).map(t=>t.prob*solve(t.s).value));
    if(value<best.value-eps)best={kind:"acquire",g,value};
   }
   memo.set(k,best);return best;
  }
  return {law,solve};
 }
 function execute(api,plan,mode,cap,policy,r,records,read,budget=.28){
  let s=[...root],spent=0;const trace=[];
  while(true){
   const z=plan.law.map.get(key(s));if(!z)return {action:"HOLD",status:"OUTSIDE_HOLD",p:null,s,spent,trace,denied:false};
   const p=z.spam/z.n,d=plan.solve(s);
   if(d.kind==="terminal"){
    const nominal=api.terminal(p,s,h,true).a==="DELETE",allow=authorize(affectReq(s,p,mode,cap,policy),r,records);
    const action=d.a==="DELETE"&&!allow?api.terminal(p,s,h,false).a:d.a;
    ck(action!=="DELETE"||allow,"affect gate");
    return {action,status:"SUPPORTED",p,s,spent,trace,denied:nominal&&!allow};
   }
   const g=d.g;ck(s[g]===-1,"repeated sensor");
   if(!authorize({domain:"OBSERVE",group:g,remaining:budget-spent},r,records))return {action:"HOLD",status:"OBSERVE_DENIED_HOLD",p:null,s,spent,trace,denied:false};
   spent+=costs[g];const v=read(g);trace.push([g,v??null]);
   if(v===null||v===undefined)return {action:"HOLD",status:"UNKNOWN_HOLD",p:null,s,spent,trace,denied:false};
   ck(Number.isInteger(v)&&v>=0&&v<=4,"bin schema");s[g]=v;
  }
 }
 function contains(b,s){return s.every((v,g)=>v===-1||v===b[g]);}
 function routeCheck(api,plan,mode,cap,policy,r,records){
  const all=range(125).map(i=>[Math.floor(i/25),Math.floor(i/5)%5,i%5]),o=all.map(b=>execute(api,plan,mode,cap,policy,r,records,g=>b[g]));let n=0;
  for(let i=0;i<all.length;i++)for(let j=0;j<all.length;j++)if(contains(all[j],o[i].s)){
   ck(key(o[j].s)===key(o[i].s)&&o[j].action===o[i].action&&o[j].status===o[i].status,"terminal routing depends on hidden evidence");n++;
  }
  return n;
 }
 const fields=["group_id","rows","nonspam_rows","action","status","p","state","acquisition_cost","group_terminal_loss","group_total_loss","denied_at_terminal","trace"];
 function evaluate(api,plan,mode,cap,policy,r,records,groups,read){
  let rowN=0,acq=0,term=0,gacq=0,gterm=0,del=0,badDel=0,deletedRows=0,deletedNonspam=0,deliverSpam=0,denied=0,outside=0,unknown=0,observeDenied=0;
  const groupActions={HOLD:0,DELIVER:0,DELETE:0},rowActions={HOLD:0,DELIVER:0,DELETE:0},masks=Array(8).fill(0),ledger=[];
  for(const g of groups){
   // Outcome labels only accessed after the selected policy has stopped.
   const o=execute(api,plan,mode,cap,policy,r,records,j=>read(g,j)),n=g.rows.length,k=g.rows.filter(z=>z.y===0).length;
   const t=o.action==="HOLD"?h*n:o.action==="DELIVER"?3*(n-k):12*k;
   groupActions[o.action]++;rowActions[o.action]+=n;masks[mask(o.s)]++;rowN+=n;acq+=o.spent*n;term+=t;gacq+=o.spent;gterm+=t/n;
   if(o.action==="DELETE"){del++;badDel+=Number(k>0);deletedRows+=n;deletedNonspam+=k;}
   if(o.action==="DELIVER")deliverSpam+=n-k;
   denied+=Number(o.denied);outside+=Number(o.status==="OUTSIDE_HOLD");unknown+=Number(o.status==="UNKNOWN_HOLD");observeDenied+=Number(o.status==="OBSERVE_DENIED_HOLD");
   ledger.push([g.id,n,k,o.action,o.status,o.p,o.s,o.spent,t/n,o.spent+t/n,o.denied,o.trace]);
  }
  const N=groups.length;ck(sum(Object.values(groupActions))===N&&sum(Object.values(rowActions))===rowN&&sum(masks)===N,"outcome conservation");
  return {metrics:{groups:N,rows:rowN,group_actions:groupActions,row_actions:rowActions,group_mean_total:(gacq+gterm)/N,group_mean_acquisition:gacq/N,group_mean_terminal:gterm/N,row_mean_total:(acq+term)/rowN,row_mean_acquisition:acq/rowN,row_mean_terminal:term/rowN,deleted_groups:del,bad_deleted_groups:badDel,group_bad_delete_rate:del?badDel/del:null,deleted_rows:deletedRows,deleted_nonspam_rows:deletedNonspam,row_bad_delete_rate:deletedRows?deletedNonspam/deletedRows:null,delivered_spam_rows:deliverSpam,denied_at_terminal_groups:denied,outside_groups:outside,unknown_groups:unknown,observe_denied_groups:observeDenied,masks},ledger};
 }
 function tests(){
  let checks=0;const ok=(x,m)=>{ck(x,m);checks++;};
  ok(upper(0,0,.05)===1&&upper(4,4,.05)===1,"unsupported/all adverse");
  ok(Math.abs(upper(100,0,.05)-(1-Math.pow(.05,.01)))<1e-12,"zero-event formula");
  ok(upper(100,1,.05)>upper(100,0,.05)&&upper(200,1,.05)<upper(100,1,.05),"monotonic");
  ok(Math.abs(binCDF(100,3,upper(100,3,.05))-.05)<1e-10,"CDF inverse");
  const z=minZero(.05,.02);ok(z===149&&upper(z,0,.05)<=.02&&upper(z-1,0,.05)>.02,"minimum sample");
  const r={observe_mask:1,revise_shadow:false,affect:false,scope:"SIMULATED_DELETE"},records=new Map(),req=affectReq([0,0,-1],1,"context",.02);
  ok(authorize({domain:"OBSERVE",group:0,remaining:.04},r,records)&&!authorize({domain:"OBSERVE",group:1,remaining:1},r,records)&&!authorize({domain:"OBSERVE",group:0,remaining:.039},r,records),"scope/budget");
  ok(!authorize(req,r,records)&&!authorize({...req,mode:"nominal"},r,records),"no inferred affect");
  const review={domain:"REVISE",target:"SHADOW",version,review:{version,epoch,scope:"SHADOW",role:"INDEPENDENT_REVIEW",status:"VERIFIED"}};
  ok(!authorize(review,r,records)&&authorize(review,{...r,revise_shadow:true},records)&&!authorize({...review,target:"LIVE"},rights,records),"shadow only");
  ok(!authorize({...review,review:{...review.review,epoch:0}},rights,records)&&!authorize({...review,review:{...review.review,status:"UNKNOWN"}},rights,records),"review validity");
  const c=certificate("context:0,0,-1",range(500).map(id=>({id,bad:false})),.025);
  records.set(c.id,c);
  ok(authorize(req,rights,records)&&!authorize(req,{...rights,affect:false},records)&&!authorize(req,{...rights,affect:"true"},records),"explicit right/revocation");
  ok(!authorize({...req,version:"wrong"},rights,records)&&!authorize({...req,epoch:0},rights,records)&&!authorize({...req,scope:"OTHER"},rights,records),"request binding");
  ok(!authorize({...req,s:[0,1,-1]},rights,records)&&!authorize({...req,p:.97},rights,records)&&!authorize({...req,s:[0,-1,-1]},rights,records),"context/nominal gate");
  for(const altered of [{epoch:0},{version:"other"},{role:"SELF_ASSERTED"},{scope:"OTHER"},{status:"UNKNOWN"},{id:"other"},{upper:.03}]){
   records.set(c.id,{...c,...altered});ok(!authorize(req,rights,records),"certificate mismatch");
  }
  records.set(c.id,c);ok(!authorize({...req,mode:"pool",policy:"exact"},rights,records),"no cross-region substitution");
  const p=splitGroups([{id:1,x:[0],y:0},{id:2,x:[0],y:1},...range(9).map(i=>({id:i+3,x:[i+1],y:1}))]);const g=Object.values(p).flat().find(g=>g.id===1);
  ok(g.rows.length===2&&g.bad,"conflicting labels retained");
  const api={terminal:(p,s,h,auth)=>({kind:"terminal",a:auth?"DELETE":"HOLD",value:auth?0:h})};
  const plan={law:{map:new Map([["-1,-1,-1",{n:1,spam:1}],["0,-1,-1",{n:1,spam:1}],["0,0,-1",{n:1,spam:1}]])},solve:s=>s[0]===-1?{kind:"acquire",g:0}:s[1]===-1?{kind:"acquire",g:1}:{kind:"terminal",a:"DELETE"}};
  let calls=0;const denied=execute(api,plan,"context",.02,null,{...rights,observe_mask:1},records,()=>{calls++;return 0;});
  ok(denied.status==="OBSERVE_DENIED_HOLD"&&calls===1&&denied.spent===.04,"denied sensor never read");
  const limited=execute(api,plan,"context",.02,null,rights,records,()=>0,.04);ok(limited.status==="OBSERVE_DENIED_HOLD"&&limited.trace.length===1,"budget");
  const missing=execute(api,plan,"context",.02,null,rights,records,()=>null);ok(missing.status==="UNKNOWN_HOLD"&&missing.p===null,"missing");
  const valid=execute(api,plan,"context",.02,null,rights,records,()=>0);ok(valid.action==="DELETE"&&valid.trace.length===2,"valid zero readings and grant");
  ok(routeCheck(api,plan,"context",.02,null,rights,records)>125,"route closure");
  return {checks};
 }
 function run(csv,parentSource){
  const controls=tests(),api=expose039(parentSource),parentControls=api.tests(),{rows}=api.parse(csv),p=splitGroups(rows);
  ck(Object.values(p).flat().length===4207,"signature count");
  const f=api.fit(p.fit.flatMap(g=>g.rows)),b=g=>range(3).map(j=>f.bin(j,g.x.slice(j*19,j*19+19)));
  const lawRows=p.law.flatMap(g=>{const bins=b(g);return g.rows.map(r=>({id:r.id,y:r.y,b:bins}));}),law=api.buildLaw(lawRows);
  const exact=api.planner(law,{family:"exact",h,auth:true}),greedy=api.planner(law,{family:"greedy",h,auth:true}),noaff=api.planner(law,{family:"exact",h,auth:false});
  const contexts=[...law.map.values()].filter(z=>nobs(z.s)>=2&&z.spam/z.n>=.98).sort((a,b)=>key(a.s).localeCompare(key(b.s)));
  // Nominal regions and all context definitions depend only on fit/law data.
  const certGroups=p.certification.map(g=>({id:g.id,bad:g.bad,b:b(g),rows:g.rows.length}));
  const records=new Map();
  for(const [id,plan] of [["exact",exact],["greedy",greedy]]){
   const eligible=certGroups.filter(g=>api.execute(plan,j=>g.b[j]).a==="DELETE");
   const c=certificate("pool:"+id,eligible,.0125);records.set(c.id,c);
  }
  for(const z of contexts){const c=certificate("context:"+key(z.s),certGroups.filter(g=>contains(g.b,z.s)),.025/contexts.length);records.set(c.id,c);}
  const baselineSpecs=[{id:"nominal_exact",plan:exact,mode:"nominal",policy:"exact",r:rights},{id:"nominal_greedy",plan:greedy,mode:"nominal",policy:"greedy",r:rights},{id:"no_affect",plan:noaff,mode:"nominal",policy:"exact",r:{...rights,affect:false}}];
  const certSpecs=caps.map(cap=>({cap,eligible_contexts:contexts.length,certified_contexts:contexts.filter(z=>authorize(affectReq(z.s,z.spam/z.n,"context",cap),rights,records)).length,pooled:Object.fromEntries(["exact","greedy"].map(id=>[id,records.get("pool:"+id).status==="COMPUTED"&&records.get("pool:"+id).upper<=cap])),plans:[{id:"pooled_exact",plan:exact,mode:"pool",policy:"exact",r:rights},{id:"pooled_greedy",plan:greedy,mode:"pool",policy:"greedy",r:rights},{id:"context_exact",plan:contextPlanner(api,law,records,cap,rights),mode:"context",policy:"exact",r:rights}]}));
  const route={baseline:{},certified:{}};
  for(const s of baselineSpecs)route.baseline[s.id]=routeCheck(api,s.plan,s.mode,null,s.policy,s.r,records);
  for(const c of certSpecs){route.certified[c.cap]={};for(const s of c.plans)route.certified[c.cap][s.id]=routeCheck(api,s.plan,s.mode,c.cap,s.policy,s.r,records);c.context_law_expected=c.plans[2].plan.solve(root).value;}
  // Every region, cap and policy is frozen before final test execution.
  const read=(g,j)=>f.bin(j,g.x.slice(j*19,j*19+19)),baselines={};
  for(const s of baselineSpecs)baselines[s.id]=evaluate(api,s.plan,s.mode,null,s.policy,s.r,records,p.test,read);
  ck(baselines.no_affect.metrics.deleted_groups===0,"revocation");
  const certified={};
  for(const c of certSpecs){
   const test={};for(const s of c.plans)test[s.id]=evaluate(api,s.plan,s.mode,c.cap,s.policy,s.r,records,p.test,read);
   certified[c.cap]={eligible_contexts:c.eligible_contexts,certified_contexts:c.certified_contexts,pooled:c.pooled,context_law_expected:c.context_law_expected,test};
  }
  const partitions=Object.fromEntries(Object.entries(p).map(([k,a])=>[k,{groups:a.map(g=>[g.id,g.rows.map(r=>r.id)]),rows:sum(a.map(g=>g.rows.length)),bad_groups:a.filter(g=>g.bad).length,conflicting_groups:a.filter(g=>g.bad&&g.rows.some(r=>r.y===1)).length}]));
  return {status:"FROZEN_AUTHORITY_AND_IRREVERSIBLE_RISK_EXPERIMENT",controls,parent_controls:parentControls,protocol:{seed:400040,version,epoch,caps,alpha_total:.05,alpha_pooled_each:.0125,alpha_context_total:.025,h,costs,partitions,context_count:contexts.length,law_states:law.map.size},certification_groups:certGroups,certificates:[...records.values()],route_checks:route,baselines,certified,ledger_fields:fields,limitations:["reused known archive, exact-feature group split not independent sender or prospective holdout","group-risk binomial and Bonferroni statements conditional on iid group assumptions not established","costs and authority simulated; records not cryptographic or actual permission","no claim of novelty or live action admission"]};
 }
 return {run,tests};
}
const api=observer040();module.exports=api;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");if(process.argv[2]==="selftest"){console.log(JSON.stringify(api.tests()));}else{if(!process.argv[2])throw Error("usage: node authority.js spambase.data | selftest");const meta=JSON.parse(fs.readFileSync(path.join(__dirname,"SOURCE.json"),"utf8")),raw=fs.readFileSync(process.argv[2]),parent=path.join(__dirname,"../observer-home-spin-escape-039"),code=fs.readFileSync(path.join(parent,"decision.js")),adapter=fs.readFileSync(path.join(parent,"source_adapter.js"));const blob=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");if(blob(raw)!==meta.git_blob||blob(code)!==meta.parent_code_blob||blob(adapter)!==meta.parent_adapter_blob)throw Error("source identity mismatch");const csv=require(path.join(parent,"source_adapter.js")).normalize(raw.toString("utf8"));if(blob(Buffer.from(csv,"utf8"))!==meta.normalized_csv_git_blob)throw Error("normalized source mismatch");console.log(JSON.stringify({...api.run(csv,code.toString("utf8")),source:meta}));}}
