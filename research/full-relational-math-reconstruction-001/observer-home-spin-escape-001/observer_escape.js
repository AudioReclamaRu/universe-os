// Standalone Node.js >=18, no dependencies. Read-only archive analysis.
"use strict";
function parseArchive(csv){
 const lines=csv.trim().split(/\r?\n/);
 const header="p,theta,amplitude,reset_multiplier,threshold,dt,steps,events,first_event_times,mean_gap_tail,std_gap_tail,min_gap_tail,max_gap_tail,period_one_fraction_tail,event_rate,psi_end,psi_pre_event_max_observed,regime_diagnostic,p_relative_delta,reset_spec";
 if(lines[0]!==header)throw Error("unexpected header");
 return lines.slice(1).map((line,i)=>{
  const m=line.match(/^([^"]+)"(\[[^\]]+\])",(.+)$/);
  if(!m)throw Error("malformed line "+(i+2));
  const p=m[1].slice(0,-1).split(","), tail=m[3].split(",");
  if(p.length!==8||tail.length!==11)throw Error("wrong columns");
  const dt=Number(p[5])*2, ts=JSON.parse(m[2]).map(x=>2*x);
  if(!Number.isSafeInteger(dt)||dt<=0||ts.some((t,j)=>!Number.isSafeInteger(t)||t<0||t%dt!==0||(j>0&&t<=ts[j-1])))throw Error("bad time lattice");
  if(ts.length!==Math.min(12,Number(p[7])))throw Error("unexpected archived event count");
  return {line:i+2,p:p[0],amplitude:p[2],reset:p[3],dt,ts};
 });
}

function gcd(a,b){a=Math.abs(a);b=Math.abs(b);while(b){[a,b]=[b,a%b]}return a||1}

function shape(gaps){
 const n=gaps.length,total=gaps.reduce((a,b)=>a+b,0);let prefix=0;
 return gaps.slice(0,-1).map((g,j)=>{prefix+=g;let a=n*prefix-(j+1)*total,d=gcd(a,total);return [a/d,total/d]});
}

function records(rows,k){
 return rows.filter(r=>r.ts.length>k).map(r=>{
  const gaps=r.ts.slice(1,k).map((x,i)=>x-r.ts[i]);
  const home=JSON.stringify([r.dt,r.ts[0],gaps.slice().sort((a,b)=>a-b)]);
  const rel=JSON.stringify(shape(gaps));
  return {...r,gaps,home,foreign:JSON.stringify([home,rel]),ordered:JSON.stringify([r.dt,r.ts[0],gaps]),next:r.ts[k]-r.ts[k-1]};
 });
}

function analyze(rows,k){
 const rs=records(rows,k),groups=new Map();
 for(const x of rs){if(!groups.has(x.home))groups.set(x.home,[]);groups.get(x.home).push(x)}
 let homePairs=0,splitPairs=0,targetConflictPairs=0,resolvedTargetConflictPairs=0,unresolvedTargetConflictPairs=0,splitGroups=0;
 const splitWitnesses=[],unresolvedWitnesses=[];
 const compact=x=>({line:x.line,p:x.p,amplitude:x.amplitude,reset:x.reset,dt:x.dt/2,prefix:x.ts.slice(0,k).map(t=>t/2),next_gap:x.next/2});
 for(const g of groups.values()){
  if(new Set(g.map(x=>x.foreign)).size>1)splitGroups++;
  for(let i=0;i<g.length;i++)for(let j=i+1;j<g.length;j++){
   const a=g[i],b=g[j],split=a.foreign!==b.foreign,different=a.next!==b.next;homePairs++;
   if(split!==(a.ordered!==b.ordered))throw Error("shape/order equivalence violated");
   if(split){splitPairs++;if(splitWitnesses.length<8)splitWitnesses.push({a:compact(a),b:compact(b),different_next:different})}
   if(different){targetConflictPairs++;if(split)resolvedTargetConflictPairs++;else{unresolvedTargetConflictPairs++;if(unresolvedWitnesses.length<8)unresolvedWitnesses.push({a:compact(a),b:compact(b)})}}
  }
 }
 const folds={home:{predictions:0,correct:0},foreign:{predictions:0,correct:0},paired:{both:0,home_correct:0,foreign_correct:0}};
 for(const x of rs){
  const pred={};
  for(const key of ["home","foreign"]){
   const targets=new Set(rs.filter(y=>y.amplitude!==x.amplitude&&y[key]===x[key]).map(y=>y.next));
   if(targets.size===1){const y=[...targets][0];pred[key]=y;folds[key].predictions++;if(y===x.next)folds[key].correct++}
  }
  if("home" in pred&&"foreign" in pred){folds.paired.both++;if(pred.home===x.next)folds.paired.home_correct++;if(pred.foreign===x.next)folds.paired.foreign_correct++}
 }
 return {prefix_events:k,eligible:rs.length,home_classes:groups.size,foreign_classes:new Set(rs.map(x=>x.foreign)).size,split_groups:splitGroups,home_pairs:homePairs,split_pairs:splitPairs,target_conflict_pairs:targetConflictPairs,resolved_target_conflict_pairs:resolvedTargetConflictPairs,unresolved_target_conflict_pairs:unresolvedTargetConflictPairs,leave_amplitude_out:folds,split_witnesses:splitWitnesses,unresolved_witnesses:unresolvedWitnesses};
}

function run(csv){const rows=parseArchive(csv);return {status:"RETROSPECTIVE_COMPUTATIONAL_ARCHIVE_ONLY",source_rows:rows.length,time_tick:0.5,prefix_scan:Array.from({length:9},(_,i)=>analyze(rows,i+3)),physical_confirmation:false,prospective_confirmation:false}}

function tests(){
 const eq=(x,y)=>{if(JSON.stringify(x)!==JSON.stringify(y))throw Error(JSON.stringify([x,y]))};
 const throws=f=>{let ok=false;try{f()}catch{ok=true}if(!ok)throw Error("expected rejection")};
 let n=0;
 eq(shape([2,1]),[[1,3]]);n++;
 eq(shape([1,2]),[[-1,3]]);n++;
 eq(shape([4,2]),shape([2,1]));n++;
 eq(shape([3,3,3]),[[0,1],[0,1]]);n++;
 const a={line:2,p:"a",amplitude:"a",reset:"r",dt:1,ts:[10,12,13,15]},b={...a,line:3,amplitude:"b",ts:[10,11,13,14]},c={...a,line:4,amplitude:"c",ts:[10,12,13,14]};
 const z=analyze([a,b,c],3);
 eq([z.home_classes,z.foreign_classes,z.home_pairs,z.split_pairs,z.target_conflict_pairs,z.resolved_target_conflict_pairs,z.unresolved_target_conflict_pairs],[1,2,3,2,2,1,1]);n++;
 eq(records([a],4).length,0);n++;
 eq(z.leave_amplitude_out.home.predictions,1);n++;
 eq(z.leave_amplitude_out.foreign.predictions,2);n++;
 eq(analyze([a],3).home_pairs,0);n++;
 throws(()=>parseArchive("bad"));n++;
 return n;
}

const fs=require("node:fs");
const crypto=require("node:crypto");
const path=require("node:path");
const source=path.resolve(__dirname,"../phase-02/data/LEGACY_RESET_PARAMETER_SWEEP.csv");
const bytes=fs.readFileSync(source);
const expected="950d997fdb98c3fc461599f54b2f8081d05ddf38";
const blob=crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
if(blob!==expected)throw Error("Archive Git blob mismatch: "+blob);
const result=run(bytes.toString("utf8"));
result.source_git_blob=blob;
result.unit_tests=tests();
console.log(JSON.stringify(result,null,2));
