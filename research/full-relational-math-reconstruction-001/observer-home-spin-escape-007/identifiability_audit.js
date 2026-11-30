// Node >=18, deterministic, no dependencies; finite archive audit, not a sensor.
"use strict";
function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);
 if(head!=="p,theta,amplitude,reset_multiplier,threshold,dt,steps,events,first_event_times,mean_gap_tail,std_gap_tail,min_gap_tail,max_gap_tail,period_one_fraction_tail,event_rate,psi_end,psi_pre_event_max_observed,regime_diagnostic,p_relative_delta,reset_spec")throw Error("schema");
 return lines.map((line,i)=>{const m=line.match(/^([^"]+)"(\[[^\]]+\])",(.+)$/);if(!m)throw Error("row "+(i+2));const a=m[1].slice(0,-1).split(",").map(Number),b=m[3].split(","),ts=JSON.parse(m[2]);if(a.length!==8||b.length!==11||a.some(v=>!Number.isFinite(v))||a[0]<=1||a[4]!==a[0]||!(a[5]>0)||!Number.isSafeInteger(a[6])||a[6]<=0||!Number.isSafeInteger(a[7])||ts.length!==Math.min(12,a[7])||ts.some((v,j)=>!Number.isSafeInteger(v/a[5])||v<=0||(j>0&&v<=ts[j-1])))throw Error("invalid row "+(i+2));return {id:i+2,p:a[0],theta:a[1],amp:a[2],r:a[3],dt:a[5],steps:a[6],count:a[7],ts,end:Number(b[6]),max:Number(b[7])};});
}

function replay(x){
 const omega=8*Array.from({length:128},(_,i)=>(i%2?-1:1)/(2*i+1)).reduce((a,b)=>a+b,0)/85;
 let psi=0,t=0,max=0;const ev=[];
 if(Math.abs(Math.log(x.p)-x.theta)>1e-14)throw Error("theta");
 for(let i=0;i<x.steps;i++){t+=x.dt;const delta=x.theta*x.dt*(1+x.amp*Math.sin(t*omega)),pre=psi+delta;psi=pre;max=Math.max(max,pre);if(pre>x.p){psi=x.r*pre;ev.push({t,pre:pre/x.p,post:psi/x.p,delta:delta/x.p});}}
 if(ev.length!==x.count||JSON.stringify(ev.slice(0,12).map(e=>e.t))!==JSON.stringify(x.ts)||!Number.isFinite(x.end)||!Number.isFinite(x.max)||Math.abs(psi-x.end)>1e-10||Math.abs(max-x.max)>1e-10)throw Error("replay "+x.id);
 return {...x,ev};
}

function sample(x,k){
 const t=x.ts.slice(0,k+1).map(v=>v/x.dt),g=t.slice(1,k).map((v,i)=>v-t[i]);
 return {id:x.id,dt:x.dt,t:t.slice(0,k),g,last:g[g.length-1],y:t[k]-t[k-1],ch:x.ev[k-1],p:x.p,amp:x.amp,r:x.r};
}

function grammar(n){
 const out=[];for(let i=0;i<n-1;i++)out.push({op:"lag",i});
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)for(const op of ["sub","add","absdiff"])out.push({op,i,j});
 for(let i=0;i<n-2;i++)out.push({op:"curvature",i});
 return out;
}

function expr(g,e){
 switch(e.op){case "lag":return g[e.i];case "sub":return g[e.i]-g[e.j];case "add":return g[e.i]+g[e.j];case "absdiff":return Math.abs(g[e.i]-g[e.j]);case "curvature":return g[e.i]-2*g[e.i+1]+g[e.i+2];default:throw Error("bad expression");}
}

function key(x,kind){
 if(kind==="last")return JSON.stringify([x.last]);
 if(kind==="joint")return JSON.stringify(x.g);
 if(kind==="joint_dt")return JSON.stringify([x.dt,x.g]);
 if(kind==="joint_start")return JSON.stringify([x.t[0],x.g]);
 if(kind==="raw")return JSON.stringify([x.dt,x.t]);
 throw Error("bad projection");
}

function partition(rows,fn){
 const groups=new Map();
 for(const x of rows){const k=fn(x);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 return groups;
}

function ceiling(groups){
 let n=0,errors=0,conflicts=0,ambiguous=0;
 for(const xs of groups.values()){n+=xs.length;const counts=new Map();for(const x of xs)counts.set(x.y,(counts.get(x.y)||0)+1);const c=[...counts.values()];errors+=xs.length-Math.max(...c);conflicts+=(xs.length*xs.length-c.reduce((s,v)=>s+v*v,0))/2;ambiguous+=+(c.length>1);}
 return {n,classes:groups.size,errors,correct_ceiling:n-errors,conflicting_pairs:conflicts,ambiguous_classes:ambiguous};
}

function budgetAudit(rows,n){
 const es=grammar(n),vals=rows.map(x=>es.map(e=>expr(x.g,e)));
 let best=null,checked=0;const byBudget=[];
 for(let budget=0;budget<=2;budget++){
  let b=null,count=0;
  const test=ids=>{
   const g=new Map();
   for(let i=0;i<rows.length;i++){const x=rows[i],k=JSON.stringify([x.last,...ids.map(j=>vals[i][j])]);if(!g.has(k))g.set(k,new Map());const h=g.get(k);h.set(x.y,(h.get(x.y)||0)+1);}
   let errors=0,conflicts=0;for(const h of g.values()){const a=[...h.values()],n=a.reduce((s,v)=>s+v,0);errors+=n-Math.max(...a);conflicts+=(n*n-a.reduce((s,v)=>s+v*v,0))/2;}
   const q={errors,conflicting_pairs:conflicts,classes:g.size,exprs:ids.map(i=>es[i])};count++;checked++;
   if(!b||q.errors<b.errors||(q.errors===b.errors&&q.conflicting_pairs<b.conflicting_pairs))b=q;
  };
  if(budget===0)test([]);
  if(budget===1)for(let i=0;i<es.length;i++)test([i]);
  if(budget===2)for(let i=0;i<es.length;i++)for(let j=i+1;j<es.length;j++)test([i,j]);
  if(!best||b.errors<best.errors||(b.errors===best.errors&&b.conflicting_pairs<best.conflicting_pairs))best=b;
  byBudget.push({budget,candidates:count,best:b});
 }
 return {primitives:es.length,checked,best,byBudget};
}

function conflicts(groups){
 const pairs=[];
 for(const xs of groups.values())for(let i=0;i<xs.length;i++)for(let j=i+1;j<xs.length;j++)if(xs[i].y!==xs[j].y)pairs.push([xs[i],xs[j]]);
 return pairs;
}

function subsets(){
 const channels=["pre","post","delta"],out=[];
 for(let mask=1;mask<8;mask++)out.push(channels.filter((_,i)=>mask&(1<<i)));
 return out.sort((a,b)=>a.length-b.length||JSON.stringify(a).localeCompare(JSON.stringify(b),"en"));
}

function separated(a,b,fields,e){return fields.some(f=>Math.abs(a.ch[f]-b.ch[f])>2*e);}

function channelAudit(pairs,e){
 const results=subsets().map(fields=>({fields,resolved:pairs.filter(([a,b])=>separated(a,b,fields,e)).length}));
 const min=results.find(r=>r.resolved===pairs.length);
 return {error:e,total:pairs.length,results,minimal_complete:pairs.length&&min?min.fields:null,best_resolved:Math.max(...results.map(r=>r.resolved)),unresolved_all:pairs.filter(([a,b])=>!separated(a,b,["pre","post","delta"],e)).map(([a,b])=>[a.id,b.id])};
}

function classify(budget,joint,raw){
 const out=[];
 if(budget.best.errors>joint.errors)out.push("EXPRESSION_BUDGET_LIMIT_WITNESSED");
 if(joint.errors>raw.errors)out.push("REPRESENTATION_DISCARDS_INFORMATION");
 if(raw.errors>0)out.push("RAW_HISTORY_INSUFFICIENT_FOR_DETERMINISTIC_TARGET");
 if(!out.length)out.push("NO_WITNESSED_LIMIT_NOT_PROOF_OF_SUFFICIENCY");
 return out;
}

function audit(rows,k){
 const rs=rows.filter(x=>x.ts.length>k).map(x=>sample(x,k)),layers={};
 for(const m of ["last","joint","joint_dt","joint_start","raw"])layers[m]=ceiling(partition(rs,x=>key(x,m)));
 const b=budgetAudit(rs,k-1),rawGroups=partition(rs,x=>key(x,"raw")),pairs=conflicts(rawGroups);
 if(b.best.errors<layers.joint.errors||layers.joint.errors<layers.raw.errors)throw Error("nonmonotone partition");
 const config=ceiling(partition(rs,x=>JSON.stringify([key(x,"raw"),x.p,x.amp,x.r])));
 const witnesses=pairs.map(([a,b])=>({a:a.id,b:b.id,dt:a.dt,prefix_ticks:a.t,target_a_ticks:a.y,target_b_ticks:b.y,measurement_a:a.ch,measurement_b:b.ch,config_a:[a.p,a.amp,a.r],config_b:[b.p,b.amp,b.r]}));
 return {k,eligible:rs.length,layers,budget:b,classification:classify(b,layers.joint,layers.raw),config,channels:[0,.0001,.001,.01].map(e=>channelAudit(pairs,e)),witnesses};
}

function controlSample(g,y,id,ch={pre:0,post:0,delta:0}){
 const t=[1];for(const v of g)t.push(t[t.length-1]+v);
 return {id,dt:1,t,g,last:g[g.length-1],y,ch};
}

function tests(){
 let n=0;const ok=v=>{if(!v)throw Error("test "+(n+1));n++;};
 ok(grammar(7).length===74);
 const a=controlSample([1,2],1,1),b=controlSample([1,2],2,2,{pre:1,post:0,delta:0}),c=controlSample([2,2],2,3);
 const ab=partition([a,b],x=>key(x,"raw"));ok(ceiling(ab).errors===1);ok(ceiling(ab).conflicting_pairs===1);ok(conflicts(ab).length===1);
 ok(ceiling(partition([a,c],x=>key(x,"raw"))).errors===0);
 ok(ceiling(partition([a,c],x=>key(x,"last"))).errors===1);
 ok(channelAudit(conflicts(ab),.49).minimal_complete.join()==="pre");ok(channelAudit(conflicts(ab),.5).minimal_complete===null);
 ok(channelAudit(conflicts(ab),.5).unresolved_all.length===1);
 ok(classify({best:{errors:1}},{errors:1},{errors:1})[0]==="RAW_HISTORY_INSUFFICIENT_FOR_DETERMINISTIC_TARGET");
 ok(classify({best:{errors:1}},{errors:1},{errors:0})[0]==="REPRESENTATION_DISCARDS_INFORMATION");
 ok(classify({best:{errors:0}},{errors:0},{errors:0})[0]==="NO_WITNESSED_LIMIT_NOT_PROOF_OF_SUFFICIENCY");
 const moved={...a,t:a.t.map(v=>v+10),y:2};ok(key(a,"joint")===key(moved,"joint")&&key(a,"raw")!==key(moved,"raw"));
 const parity=[];for(let mask=0;mask<256;mask++){const g=Array.from({length:8},(_,i)=>1+((mask>>i)&1)),y=1+g.reduce((s,v)=>s+v-1,0)%2;parity.push(controlSample(g,y,mask));}
 const pa=budgetAudit(parity,8),pj=ceiling(partition(parity,x=>key(x,"joint")));
 ok(pa.best.errors===128);ok(pj.errors===0);ok(classify(pa,pj,pj)[0]==="EXPRESSION_BUDGET_LIMIT_WITNESSED");
 return {assertions:n,controls:{parity_8_gaps:{n:256,budget_ceiling:256-pa.best.errors,joint_ceiling:pj.correct_ceiling,reason:"two expressions depend on at most six gap indices; adding last leaves at least one of eight independent bits unobserved"},identical_raw:{n:2,ceiling:1,extra_exact_ceiling:2,at_error_half_unresolved:1},discarded_start:{same_joint:true,different_raw:true}}};
}

function run(csv){
 const rows=parse(csv).map(replay);if(rows.length!==315)throw Error("archive length");
 const horizons=Array.from({length:9},(_,i)=>audit(rows,i+3)),sum=f=>horizons.reduce((s,h)=>s+f(h),0);
 return {status:"FINITE_ARCHIVE_IDENTIFIABILITY_AUDIT_ONLY",rows_replayed:rows.length,replay_checks:"first archived events, full count, end and maximum pre-state 1e-10",tests:tests(),summary:{operator_instances:sum(h=>h.budget.checked),raw_errors:sum(h=>h.layers.raw.errors),raw_conflict_pairs:sum(h=>h.layers.raw.conflicting_pairs),budget_errors:sum(h=>h.budget.best.errors),joint_errors:sum(h=>h.layers.joint.errors),configuration_errors:sum(h=>h.config.errors),channels:[0,.0001,.001,.01].map((e,i)=>({error:e,best_all_three_resolved:sum(h=>h.channels[i].results.find(r=>r.fields.length===3).resolved),unresolved:sum(h=>h.channels[i].unresolved_all.length)}))},horizons};
}
const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path");
const bytes=fs.readFileSync(path.resolve(__dirname,"../phase-02/data/LEGACY_RESET_PARAMETER_SWEEP.csv"));const blob=crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");if(blob!=="950d997fdb98c3fc461599f54b2f8081d05ddf38")throw Error("archive mismatch");const result=run(bytes.toString("utf8"));result.source_git_blob=blob;result.parent="e27a43157d20b4cf88ecb33a7e306e7e9299a4f6";console.log(JSON.stringify(result,null,2));
