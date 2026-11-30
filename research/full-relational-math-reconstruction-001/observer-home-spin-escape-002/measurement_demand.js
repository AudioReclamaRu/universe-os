// Node >=18, deterministic, no dependencies; model replay, not an independent sensor.
"use strict";
function parse(csv){
 const [header,...lines]=csv.trim().split(/\r?\n/);
 if(header!=="p,theta,amplitude,reset_multiplier,threshold,dt,steps,events,first_event_times,mean_gap_tail,std_gap_tail,min_gap_tail,max_gap_tail,period_one_fraction_tail,event_rate,psi_end,psi_pre_event_max_observed,regime_diagnostic,p_relative_delta,reset_spec")throw Error("archive schema");
 return lines.map((line,i)=>{
  const m=line.match(/^([^"]+)"(\[[^\]]+\])",(.+)$/);if(!m)throw Error("bad row "+(i+2));
  const a=m[1].slice(0,-1).split(",").map(Number),b=m[3].split(","),ts=JSON.parse(m[2]);
  if(a.length!==8||b.length!==11||a.some(x=>!Number.isFinite(x))||a[0]<=1||a[4]!==a[0]||a[5]<=0||!Number.isSafeInteger(a[6])||a[6]<=0||!Number.isSafeInteger(a[7])||a[7]<0||ts.length!==Math.min(a[7],12)||ts.some((t,j)=>!Number.isFinite(t)||t<=0||!Number.isInteger(2*t)||(j>0&&t<=ts[j-1])))throw Error("invalid row "+(i+2));
  return {line:i+2,p:a[0],theta:a[1],amp:a[2],r:a[3],dt:a[5],steps:a[6],count:a[7],ts,end:Number(b[6]),max:Number(b[7])};
 });
}

function replay(x){
 const omega=8*Array.from({length:128},(_,i)=>(i%2?-1:1)/(2*i+1)).reduce((a,b)=>a+b,0)/85;
 let psi=0,t=0,max=0;const ev=[];
 if(Math.abs(Math.log(x.p)-x.theta)>1e-14)throw Error("theta mismatch");
 for(let i=0;i<x.steps;i++){
  t+=x.dt;const delta=x.theta*x.dt*(1+x.amp*Math.sin(t*omega));const pre=psi+delta;psi=pre;max=Math.max(max,pre);
  if(pre>x.p){psi=x.r*pre;ev.push({t,pre:pre/x.p,post:psi/x.p,delta:delta/x.p});}
 }
 if(ev.length!==x.count||JSON.stringify(ev.slice(0,12).map(e=>e.t))!==JSON.stringify(x.ts)||!Number.isFinite(x.end)||!Number.isFinite(x.max)||Math.abs(psi-x.end)>1e-10||Math.abs(max-x.max)>1e-10)throw Error("replay mismatch line "+x.line);
 return {...x,ev};
}

function robust(a,b,error){return Math.abs(a-b)>2*error;}

function pairsOf(xs){const pairs=[];for(let i=0;i<xs.length;i++)for(let j=i+1;j<xs.length;j++)pairs.push([xs[i],xs[j]]);return pairs;}

function value(x,k,field){return ["p","amp","r"].includes(field)?x[field]:x.ev[k-1][field];}

function separated(a,b,k,fields,error){return fields.some(field=>robust(value(a,k,field),value(b,k,field),error));}

function selectChannel(group,k,error){
 const pairs=pairsOf(group),channels=["pre","post","delta"];
 // Target-blind: pair separation is evaluated for all indistinguishable histories.
 const scores=channels.map(field=>({field,separated:pairs.filter(([a,b])=>separated(a,b,k,[field],error)).length}));
 scores.sort((a,b)=>b.separated-a.separated||channels.indexOf(a.field)-channels.indexOf(b.field));
 return scores[0].separated?scores[0].field:null;
}

function audit(rows,k,error){
 const groups=new Map();
 for(const x of rows.filter(x=>x.ts.length>k)){
  const key=JSON.stringify([x.dt,x.ts.slice(0,k)]);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(x);
 }
 const fields=["p","amp","r","pre","post","delta"],out={k,eligible:[...groups.values()].reduce((s,g)=>s+g.length,0),classes:groups.size,pairs:0,conflicts:0,channels:Object.fromEntries(fields.map(f=>[f,{exact:0,robust:0,all_robust:0}])),config_amp_r:{exact:0,robust:0},selected:{pre:0,post:0,delta:0,none:0,all_robust:0,conflicts_robust:0},witnesses:[]};
 for(const group of groups.values()){
  if(group.length<2)continue;
  const chosen=selectChannel(group,k,error);out.selected[chosen||"none"]++;
  for(const [a,b] of pairsOf(group)){
   out.pairs++;const diff=a.ts[k]-a.ts[k-1]!==b.ts[k]-b.ts[k-1];
   for(const f of fields)if(separated(a,b,k,[f],error))out.channels[f].all_robust++;
   if(chosen&&separated(a,b,k,[chosen],error))out.selected.all_robust++;
   if(!diff)continue;out.conflicts++;
   for(const f of fields){if(separated(a,b,k,[f],0))out.channels[f].exact++;if(separated(a,b,k,[f],error))out.channels[f].robust++;}
   if(separated(a,b,k,["amp","r"],0))out.config_amp_r.exact++;
   if(separated(a,b,k,["amp","r"],error))out.config_amp_r.robust++;
   if(chosen&&separated(a,b,k,[chosen],error))out.selected.conflicts_robust++;
   const compact=x=>({line:x.line,p:x.p,amp:x.amp,r:x.r,prefix:x.ts.slice(0,k),next_gap:x.ts[k]-x.ts[k-1],measurement:x.ev[k-1]});
   out.witnesses.push({a:compact(a),b:compact(b),chosen,robust:!!chosen&&separated(a,b,k,[chosen],error)});
  }
 }
 return out;
}

function tests(){
 let n=0;const eq=(a,b)=>{if(JSON.stringify(a)!==JSON.stringify(b))throw Error("assert "+JSON.stringify([a,b]));n++};
 eq(robust(0,2,1),false);eq(robust(0,2.1,1),true);eq(robust(0,0,0),false);
 eq(pairsOf([1,2,3]).length,3);eq(pairsOf([]).length,0);
 const a={line:2,p:1.1,amp:.1,r:0,dt:1,ts:[1,2,3,4],ev:[{},{},{pre:1,post:0,delta:.1}]};
 const b={...a,line:3,amp:.2,ts:[1,2,3,5],ev:[{},{},{pre:1.1,post:0,delta:.2}]};
 eq(selectChannel([a,b],3,.01),"pre");eq(selectChannel([a,b],3,1),null);
 eq(selectChannel([a,{...b,ts:[1,2,3,4]}],3,.01),selectChannel([a,b],3,.01));
 const result=audit([a,b],3,.01);
 eq(result.conflicts,1);eq(result.channels.post.exact,0);eq(result.selected.conflicts_robust,1);
 eq(audit([a,b],4,.01).eligible,0);eq(audit([a,b],3,1).selected.conflicts_robust,0);
 eq(audit([a,{...b,ts:[1,2,4,5]}],3,.01).pairs,0);
 let rejected=false;try{parse("bad")}catch{rejected=true}eq(rejected,true);
 return n;
}

function run(csv){
 const rows=parse(csv).map(replay);
 if(rows.length!==315)throw Error("unexpected archive length");
 const result={status:"RETROSPECTIVE_MODEL_REPLAY_ONLY",rows_replayed:rows.length,checks:"full event count; archived first 12 or fewer event times; final psi and max pre within 1e-10",unit_assertions:tests(),error_sweeps:[]};
 for(const error of [0,.0001,.001,.01]){
  const horizons=Array.from({length:9},(_,i)=>audit(rows,i+3,error));
  const sum=f=>horizons.reduce((s,h)=>s+f(h),0);
  result.error_sweeps.push({error,pairs:sum(h=>h.pairs),conflicts:sum(h=>h.conflicts),channels:Object.fromEntries(["p","amp","r","pre","post","delta"].map(f=>[f,{exact:sum(h=>h.channels[f].exact),robust:sum(h=>h.channels[f].robust),all_robust:sum(h=>h.channels[f].all_robust)}])),config_amp_r:{exact:sum(h=>h.config_amp_r.exact),robust:sum(h=>h.config_amp_r.robust)},target_blind_selected:{all_robust:sum(h=>h.selected.all_robust),conflicts_robust:sum(h=>h.selected.conflicts_robust)},horizons:horizons.map(h=>error===.001?h:{...h,witnesses:undefined})});
 }
 return result;
}

const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path");
const bytes=fs.readFileSync(path.resolve(__dirname,"../phase-02/data/LEGACY_RESET_PARAMETER_SWEEP.csv"));
const blob=crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
if(blob!=="950d997fdb98c3fc461599f54b2f8081d05ddf38")throw Error("archive Git blob mismatch");
const report=run(bytes.toString("utf8"));report.source_git_blob=blob;report.parent="faf4de04cf46e329a5c2442e36e08a67cafe5f85";
console.log(JSON.stringify(report,null,2));
