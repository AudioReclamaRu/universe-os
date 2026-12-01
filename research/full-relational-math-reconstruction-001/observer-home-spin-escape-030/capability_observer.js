// Node >=18, offline exact finite capability catalogue design.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function scalar(v){return typeof v==="boolean"||Number.isSafeInteger(v)||(typeof v==="string"&&v.length<=128);}

function id(v){return typeof v==="string"&&/^[A-Za-z0-9_-]{1,48}$/.test(v)&&!["__proto__","constructor","prototype"].includes(v);}

function validate(s,previous){
 check(s&&s.schema===1&&s.base&&Array.isArray(s.extensions)&&s.extensions.length<=8,"extension contract");
 const n=previous.validate(s.base),ids=new Set(s.base.actions.map(a=>a.id));let actionCount=ids.size;
 for(const e of s.extensions){
  check(e&&id(e.id)&&!ids.has(e.id)&&Number.isSafeInteger(e.cost)&&e.cost>0&&e.cost<=1000,"extension id/cost");ids.add(e.id);
  if(e.kind==="sensor")check(Array.isArray(e.values)&&e.values.length===n&&e.values.every(scalar),"sensor contract");
  else if(e.kind==="action"){actionCount++;check(Array.isArray(e.next)&&e.next.length===n&&e.next.every(v=>Number.isSafeInteger(v)&&v>=0&&v<n),"action contract");}
  else throw Error("extension kind");
 }
 check(actionCount<=8&&n*2**s.extensions.length<=400000,"enumeration budget");
 return n;
}

function build(s,mask){
 const ext=s.extensions.filter((_,i)=>mask&(1<<i)),sensors=ext.filter(e=>e.kind==="sensor"),map=new Map();
 const output=s.base.output.map((v,i)=>{const k=JSON.stringify([v,...sensors.map(e=>e.values[i])]);if(!map.has(k))map.set(k,map.size);return map.get(k);});
 return {schema:1,output,actions:s.base.actions.concat(ext.filter(e=>e.kind==="action").map(e=>({id:e.id,next:e.next}))),targets:s.base.targets};
}

function pairCount(n){return n*(n-1)/2;}

function targetStats(m,r){
 const p=r.history.at(-1),classes=Array.from({length:p.count},()=>[]);
 for(let i=0;i<p.p.length;i++)classes[p.p[i]].push(i);
 return m.targets.map(t=>{
  let conflicting=0,known=0,witness=null;
  for(const a of classes){
   const counts=new Map();for(const i of a)counts.set(t.values[i],(counts.get(t.values[i])||0)+1);
   if(counts.size===1)known+=a.length;
   else {conflicting+=pairCount(a.length)-sum([...counts.values()].map(pairCount));if(!witness){const x=a[0],y=a.find(i=>t.values[i]!==t.values[x]);witness={states:[x,y],target_values:[t.values[x],t.values[y]],stable_class:p.p[x]};}}
  }
  check((conflicting===0)===(known===m.output.length),"target invariant");
  return {id:t.id,identified_states:known,unresolved_conflicting_pairs:conflicting,witness};
 });
}

function solve(s,previous){
 const n=validate(s,previous),N=2**s.extensions.length,rows=[],partitions=[];let work=0;
 for(let mask=0;mask<N;mask++){
  const m=build(s,mask),r=previous.refine(m),end=r.history.at(-1);
  work+=r.work;check(work<=250000000,"aggregate refinement budget exceeded; no optimum certified");
  const targets=targetStats(m,r);
  rows.push({mask,extensions:s.extensions.filter((_,i)=>mask&(1<<i)).map(e=>e.id),cost:sum(s.extensions.map((e,i)=>mask&(1<<i)?e.cost:0)),classes:end.count,depth:r.history.length-1,targets,verified_transitions:r.verified_transitions});partitions.push(end.p);
 }
 let monotonicity=0;
 for(const row of rows)for(let i=0;i<s.extensions.length;i++)if(!(row.mask&(1<<i))){
  const a=partitions[row.mask|1<<i],b=partitions[row.mask],seen=new Map();
  for(let j=0;j<n;j++){if(seen.has(a[j]))check(seen.get(a[j])===b[j],"capability refinement violation");else seen.set(a[j],b[j]);}
  for(let k=0;k<row.targets.length;k++){const v=rows[row.mask|1<<i].targets[k],u=row.targets[k];check(v.identified_states>=u.identified_states&&v.unresolved_conflicting_pairs<=u.unresolved_conflicting_pairs,"target monotonicity");}
  monotonicity++;
 }
 return {status:"EXHAUSTIVE_CATALOGUE_CERTIFICATE",states:n,subsets:N,extensions:s.extensions.map(({id,kind,cost})=>({id,kind,cost})),targets:s.base.targets.map(t=>t.id),monotonicity_edges:monotonicity,refinement_work:work,rows};
}

function rank(r,costs){
 check(Array.isArray(costs)&&costs.length===r.extensions.length&&costs.every(c=>Number.isSafeInteger(c)&&c>0&&c<=1000),"cost vector");
 const cost=mask=>sum(costs.map((c,i)=>mask&(1<<i)?c:0));
 return r.targets.map((id,k)=>{
  const candidates=r.rows.filter(s=>s.targets[k].unresolved_conflicting_pairs===0);
  if(!candidates.length)return {id,status:"IMPOSSIBLE_WITHIN_COMPLETE_CATALOGUE",minimum_cost:null,minimal_menus:[],remaining_witness:r.rows.at(-1).targets[k].witness};
  const minimum=Math.min(...candidates.map(s=>cost(s.mask)));
  const optimal=candidates.filter(s=>cost(s.mask)===minimum);
  return {id,status:"MINIMUM_COST_WITHIN_DECLARED_CATALOGUE",minimum_cost:minimum,minimal_menus:optimal.map(s=>({mask:s.mask,extensions:s.extensions,classes:s.classes,depth:s.depth})),strictly_cheaper_menus_checked:r.rows.filter(s=>cost(s.mask)<minimum).length};
 });
}

function identity(n){return Array.from({length:n},(_,i)=>i);}

function synergy(){
 const base={schema:1,output:[1,0,0,0],actions:[{id:"stay",next:identity(4)}],targets:[{id:"state",values:identity(4)},{id:"initial_observation",values:[1,0,0,0]},{id:"hidden_pair_label",values:[0,0,1,0]}]};
 return {schema:1,base,extensions:[{id:"swap_hidden",kind:"action",cost:1,next:[0,2,1,3]},{id:"swap_visible",kind:"action",cost:1,next:[1,0,2,3]}]};
}

function destructive(previous){
 const m={schema:1,output:[0,0,0,1,0],actions:[{id:"test_a",next:[3,4,4,3,4]},{id:"test_b",next:[4,3,4,3,4]}],targets:[{id:"initial_state",values:identity(5)}]};
 const start=[0,1,2],r=previous.refine(m),pairs=[];
 for(let i=0;i<start.length;i++)for(let j=i+1;j<start.length;j++){const d=r.history.findIndex(h=>h.p[i]!==h.p[j]);check(d>=0,"control pair");pairs.push({states:[i,j],minimum_word:d});}
 const traps=m.actions.map(a=>{let pair=null;for(let i=0;i<start.length;i++)for(let j=i+1;j<start.length;j++)if(a.next[i]===a.next[j])pair=[i,j];check(pair!==null,"merge trap");return {first_action:a.id,irreversibly_merged_initial_states:pair,current_state:a.next[pair[0]],reading:m.output[a.next[pair[0]]]};});
 return {type:"CONSTRUCTED_NONRESETTABLE_DIAGNOSTIC_COUNTEREXAMPLE",initial_candidates:start,pairwise_distinguishable:true,pairs,first_action_traps:traps,universal_adaptive_initial_state_identification:false};
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,"+Array.from({length:61},(_,i)=>"V"+(i+1)).join(",")&&lines.length===87,"archive schema");
 return {rows:87,cols:61,h:lines.flatMap((l,i)=>{const f=l.split(",");check(f.length===62&&Number(f[0])===i+1&&f.slice(1).every(v=>/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))),"archive row");return f.slice(1).map(Number);})};
}

function grid(g){
 const {rows,cols,h}=g,n=h.length,states=identity(n),move=(i,dr,dc)=>Math.min(rows-1,Math.max(0,Math.floor(i/cols)+dr))*cols+Math.min(cols-1,Math.max(0,i%cols+dc));
 const dirs=[["cplus",0,1],["cminus",0,-1],["rplus",1,0],["rminus",-1,0]];
 return {schema:1,base:{schema:1,output:h.map(z=>Math.floor(z/10)),actions:[{id:"stay",next:states}],targets:[{id:"grid_position",values:states},{id:"exact_archived_height",values:h},{id:"column_forward_height_change_sign",values:states.map(i=>Math.sign(h[move(i,0,1)]-h[i]))},{id:"height_at_least_150",values:h.map(z=>z>=150)}]},extensions:dirs.map(([id,dr,dc])=>({id,kind:"action",cost:1,next:states.map(i=>move(i,dr,dc))})).concat({id:"height_remainder",kind:"sensor",cost:1,values:h.map(z=>z%10)})};
}

function archive(csv,previous){
 const g=parse(csv),s=grid(g),r=solve(s,previous),weights=[1,1,1,1,1],more=[1,1,1,1,3],motion=[3,3,3,3,1];
 check(r.rows[0].classes===11&&r.rows[1].classes===3564&&r.rows[15].classes===5307&&r.rows[16].classes===102&&r.rows[31].classes===5307,"029 archive regression");
 return {status:"ARCHIVAL_VIRTUAL_CAPABILITY_DESIGN_NOT_REAL_SENSOR_DISCOVERY",rows:g.rows,columns:g.cols,cells:g.h.length,source_accuracy:"SOURCE_DOCUMENTATION_WARNS_NOT_ACCURATE",catalogue:r,unit_cost_optima:rank(r,weights),sensor_cost_three_optima:rank(r,more),motion_cost_three_optima:rank(r,motion),cost_scenarios:{unit:weights,sensor_expensive:more,motion_expensive:motion}};
}

function brute(m,x,y){
 const q=[[x,y]],seen=new Set([x+":"+y]);
 for(let i=0;i<q.length;i++){const [a,b]=q[i];if(m.output[a]!==m.output[b])return true;
  for(const k of m.actions){const u=k.next[a],v=k.next[b],key=u+":"+v;if(!seen.has(key)){seen.add(key);q.push([u,v]);}}
 }return false;
}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function tests(previous){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;};const throws=f=>{try{f();return false;}catch{return true;}};
 const s=synergy(),r=solve(s,previous),o=rank(r,[1,1]);ok(r.subsets===4);ok(r.rows.map(x=>x.classes).join()==="2,2,3,4");ok(o[0].minimum_cost===2&&o[0].minimal_menus[0].mask===3);ok(o[1].minimum_cost===0);ok(o[2].minimum_cost===2);ok(o[0].strictly_cheaper_menus_checked===3);
 const partial=rank(solve({...s,extensions:s.extensions.slice(0,1)},previous),[1]);ok(partial[0].status==="IMPOSSIBLE_WITHIN_COMPLETE_CATALOGUE"&&partial[0].remaining_witness!==null);
 ok(rank(r,[3,4])[0].minimum_cost===7);ok(throws(()=>rank(r,[0,1])));ok(throws(()=>rank(r,[1])));ok(throws(()=>validate({...s,extensions:[{...s.extensions[0],cost:0}]},previous)));ok(throws(()=>validate({...s,extensions:[{...s.extensions[0],next:[1,2,3,4]}]},previous)));ok(throws(()=>validate({...s,extensions:[{...s.extensions[0],id:"stay"}]},previous)));
 const d=destructive(previous);ok(d.pairwise_distinguishable&&d.first_action_traps.length===2&&!d.universal_adaptive_initial_state_identification);
 const e={schema:1,base:s.base,extensions:[{id:"direct",kind:"sensor",cost:2,values:identity(4)}]};ok(rank(solve(e,previous),[2])[0].minimum_cost===2);
 ok(throws(()=>validate({...e,extensions:[{...e.extensions[0],values:[0,null,0,1]}]},previous)));
 ok(throws(()=>parse("bad")));
 const rand=rng(300030);let pairs=0,models=0,menus=0;
 for(let t=0;t<24;t++){
  const n=3+t%5,ix=identity(n),pick=k=>Math.floor(rand()*k),s={schema:1,base:{schema:1,output:ix.map(()=>pick(3)),actions:[{id:"stay",next:ix}],targets:[{id:"state",values:ix},{id:"label",values:ix.map(()=>pick(2))}]},extensions:[{id:"a",kind:"action",cost:1,next:ix.map(()=>pick(n))},{id:"b",kind:"action",cost:2,next:ix.map(()=>pick(n))},{id:"s",kind:"sensor",cost:3,values:ix.map(()=>pick(2))}]};
  const q=solve(s,previous),expected=[[],[]];
  for(const row of q.rows){
   const m=build(s,row.mask),bad=[0,0],unknown=[new Set(),new Set()];
   for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
    const distinguishable=brute(m,i,j);pairs++;
    for(let k=0;k<2;k++)if(!distinguishable&&m.targets[k].values[i]!==m.targets[k].values[j]){bad[k]++;unknown[k].add(i);unknown[k].add(j);}
   }
   for(let k=0;k<2;k++){check(row.targets[k].unresolved_conflicting_pairs===bad[k]&&row.targets[k].identified_states===n-unknown[k].size,"independent pair audit");if(!bad[k])expected[k].push(row.cost);}
   menus++;
  }
  const opts=rank(q,[1,2,3]);for(let k=0;k<2;k++)check(opts[k].minimum_cost===(expected[k].length?Math.min(...expected[k]):null),"independent minimum cost");models++;
 }
 ok(models===24&&menus===192);return {checks:n,independent_models:models,independent_menus:menus,independent_pair_BFS:pairs};
}

function run(csv,previous){
 const s=synergy(),r=solve(s,previous);
 return {status:"MINIMUM_CAPABILITY_EXTENSION_AUDIT",tests:tests(previous),previous_029:previous.tests(),control:{synergy:r,minimum:rank(r,[1,1]),destructive:destructive(previous)},archive:archive(csv,previous),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED",instrument_admission:"NOT_AUTHORIZED"};
}

const fs=require("node:fs"),crypto=require("node:crypto");
const previous=require("../observer-home-spin-escape-029/self_observer.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={tests:tests(previous),previous_029:previous.tests()};}
 else if(cmd==="design"){check(args.length===1,"usage: design catalogue.json");const b=fs.readFileSync(args[0]);check(b.length<=16*1024*1024,"input size");const s=JSON.parse(b.toString("utf8")),r=solve(s,previous);out={catalogue:r,optima:rank(r,s.extensions.map(e=>e.cost))};}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark volcano.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="11b0529b29c6055528dc6d2430924a4095a26b44","archive mismatch");out=run(b.toString("utf8"),previous);out.source_git_blob="11b0529b29c6055528dc6d2430924a4095a26b44";out.parent="b90cb2b0163b39e00741e96938e8bf9345c23e19";}
 else throw Error("usage: selftest | design catalogue.json | benchmark volcano.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("capability observer: "+e.message);process.exitCode=2;}}
module.exports={validate,build,solve,rank,synergy,destructive,archive,tests,run};
