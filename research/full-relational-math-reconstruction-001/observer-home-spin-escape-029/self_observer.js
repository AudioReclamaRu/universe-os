// Node >=18, offline deterministic finite observability audit.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function scalar(v){return typeof v==="boolean"||Number.isSafeInteger(v)||(typeof v==="string"&&v.length<=128);}

function id(v){return typeof v==="string"&&/^[A-Za-z0-9_-]{1,48}$/.test(v)&&!["__proto__","constructor","prototype"].includes(v);}

function validate(m){
 check(m&&m.schema===1&&Array.isArray(m.output)&&m.output.length>=1&&m.output.length<=6000&&m.output.every(scalar),"output contract");
 const n=m.output.length;
 check(Array.isArray(m.actions)&&m.actions.length>=1&&m.actions.length<=8&&m.actions.every(a=>a&&id(a.id)&&Array.isArray(a.next)&&a.next.length===n&&a.next.every(x=>Number.isSafeInteger(x)&&x>=0&&x<n))&&new Set(m.actions.map(a=>a.id)).size===m.actions.length,"total deterministic action contract");
 check(Array.isArray(m.targets)&&m.targets.length>=1&&m.targets.length<=16&&m.targets.every(t=>t&&id(t.id)&&Array.isArray(t.values)&&t.values.length===n&&t.values.every(scalar))&&new Set(m.targets.map(t=>t.id)).size===m.targets.length,"target contract");
 return n;
}

function partition(keys){
 const map=new Map(),p=new Int32Array(keys.length);
 for(let i=0;i<keys.length;i++){const k=keys[i];if(!map.has(k))map.set(k,map.size);p[i]=map.get(k);}
 return {p,count:map.size};
}

function groups(p,k){const a=Array.from({length:k},()=>[]);for(let i=0;i<p.length;i++)a[p[i]].push(i);return a;}

function statistics(m,part,horizon){
 const g=groups(part.p,part.count);
 const targets=m.targets.map(t=>{let known=0,ambiguous=0,witness=null;
  for(const a of g){const x=a[0],y=a.find(i=>t.values[i]!==t.values[x]);if(y===undefined)known+=a.length;else{ambiguous++;if(witness===null)witness={states:[x,y],values:[t.values[x],t.values[y]]};}}
  return {id:t.id,identified_states:known,ambiguous_states:m.output.length-known,ambiguous_classes:ambiguous,witness};});
 return {horizon,classes:part.count,singleton_states:g.filter(a=>a.length===1).length,largest_class:Math.max(...g.map(a=>a.length)),targets};
}

function refine(m){
 const n=validate(m),initial=partition(m.output),history=[initial],stats=[statistics(m,initial,0)];let work=0;
 while(true){
  const cur=history.at(-1);work+=n*m.actions.length;check(work<=50000000&&history.length<=256,"refinement budget exceeded: no permanent-equivalence certificate");
  const next=partition(Array.from({length:n},(_,i)=>[cur.p[i],...m.actions.map(a=>cur.p[a.next[i]])].join(",")));
  check(next.count>=cur.count,"partition must refine");
  if(next.count===cur.count){check(next.p.every((v,i)=>v===cur.p[i]),"stable canonical partition mismatch");break;}
  history.push(next);stats.push(statistics(m,next,history.length-1));
 }
 const final=history.at(-1),g=groups(final.p,final.count);let verified=0;
 for(const a of g){const x=a[0],next=m.actions.map(k=>final.p[k.next[x]]);
  for(const y of a){check(m.output[y]===m.output[x],"quotient output");for(let j=0;j<m.actions.length;j++){check(final.p[m.actions[j].next[y]]===next[j],"quotient transition");verified++;}}}
 return {history,stats,verified_transitions:verified,work};
}

function distinguish(m,r,x,y){
 check(Number.isSafeInteger(x)&&Number.isSafeInteger(y)&&x>=0&&y>=0&&x<m.output.length&&y<m.output.length,"pair");
 const start=[x,y],d=r.history.findIndex(h=>h.p[x]!==h.p[y]);
 if(d<0)return {status:"EQUIVALENT_WITHIN_DECLARED_TOTAL_MODEL",states:start,stable_class:r.history.at(-1).p[x],minimum_length:null,actions:null};
 let left=d;const actions=[],ox=[m.output[x]],oy=[m.output[y]];
 while(left>0){const prev=r.history[left-1],a=m.actions.find(k=>prev.p[k.next[x]]!==prev.p[k.next[y]]);check(a!==undefined,"distinguishing action missing");
  x=a.next[x];y=a.next[y];actions.push(a.id);ox.push(m.output[x]);oy.push(m.output[y]);left--;}
 check(ox.at(-1)!==oy.at(-1)&&ox.slice(0,-1).every((v,i)=>v===oy[i]),"witness transcript");
 return {status:"DISTINGUISHABLE",states:start,minimum_length:d,actions,output_a:ox,output_b:oy,end_states:[x,y]};
}

function splitPair(a,b){
 const map=new Map();for(let i=0;i<a.p.length;i++){const old=a.p[i],j=map.get(old);if(j===undefined)map.set(old,i);else if(b.p[j]!==b.p[i])return [j,i];}return null;
}

function audit(m){
 const r=refine(m),first=r.history[0],last=r.history.at(-1),end=r.stats.at(-1);
 let deepest=null;if(r.history.length>1){const p=splitPair(r.history.at(-2),last);check(p!==null,"last split");deepest=distinguish(m,r,...p);check(deepest.minimum_length===r.history.length-1,"depth certificate");}
 const targets=end.targets.map(t=>({...t,certificate:t.witness?distinguish(m,r,...t.witness.states):null}));
 return {status:"STABLE_OBSERVATIONAL_QUOTIENT_WITHIN_DECLARED_MODEL",states:m.output.length,action_ids:m.actions.map(a=>a.id),stabilization_depth:r.history.length-1,horizons:r.stats,initial_classes:first.count,final_classes:last.count,final_singleton_states:end.singleton_states,final_largest_class:end.largest_class,final_targets:targets,deepest_pair:deepest,verified_quotient_transitions:r.verified_transitions,final_partition:Array.from(last.p)};
}

function bits(x){let n=0;while(x){x&=x-1;n++;}return n;}

function fixture(mode){
 const states=Array.from({length:128},(_,x)=>x),rot=states.map(x=>((x<<1)&127)|(x>>6));
 return {schema:1,output:states.map(x=>mode==="parity"?bits(x)%2:x&1),actions:[{id:"rotate",next:rot}],targets:[{id:"state",values:states},{id:"parity",values:states.map(x=>bits(x)%2)}]};
}

function controls(){
 const visible=audit(fixture("bit")),blind=audit(fixture("parity"));
 check(visible.final_classes===128&&visible.stabilization_depth===6&&blind.final_classes===2&&blind.stabilization_depth===0,"binary controls");
 return {type:"CONSTRUCTED_CLASSICAL_DETERMINISTIC_AUTOMATA",single_bit_rotation:visible,parity_only_rotation:blind};
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,"+Array.from({length:61},(_,i)=>"V"+(i+1)).join(",")&&lines.length===87,"archive schema");
 const h=lines.map((l,i)=>{const f=l.split(",");check(f.length===62&&Number(f[0])===i+1&&f.slice(1).every(x=>/^\d+$/.test(x)&&Number.isSafeInteger(Number(x))),"archive row");return f.slice(1).map(Number);}).flat();
 return {rows:87,cols:61,h};
}

function gridMachine(g,menu,sensor){
 const {rows,cols,h}=g,n=h.length,states=Array.from({length:n},(_,i)=>i);
 const move=(i,dr,dc)=>Math.min(rows-1,Math.max(0,Math.floor(i/cols)+dr))*cols+Math.min(cols-1,Math.max(0,i%cols+dc));
 const directions={stay:[0,0],cplus:[0,1],cminus:[0,-1],rplus:[1,0],rminus:[-1,0]};
 return {schema:1,output:h.map(z=>sensor==="exact_grid"?z:Math.floor(z/10)),actions:menu.map(id=>({id,next:states.map(i=>move(i,...directions[id]))})),targets:[{id:"grid_position",values:states},{id:"exact_archived_height",values:h},{id:"column_forward_height_change_sign",values:states.map(i=>Math.sign(h[move(i,0,1)]-h[i]))},{id:"height_at_least_150",values:h.map(z=>z>=150)}]};
}

function archive(csv){
 const g=parse(csv),specs=[["static_binned",["stay"],"bin10"],["column_forward_binned",["cplus"],"bin10"],["four_axis_binned",["cplus","cminus","rplus","rminus"],"bin10"],["static_exact_grid",["stay"],"exact_grid"],["four_axis_exact_grid",["cplus","cminus","rplus","rminus"],"exact_grid"]];
 const scenarios=specs.map(([name,menu,sensor])=>{
  const m=gridMachine(g,menu,sensor),r=audit(m);
  const position=i=>({index:i,row:Math.floor(i/g.cols)+1,column:i%g.cols+1,archived_height:g.h[i]});
  const annotate=w=>w?{...w,grid_points:w.states.map(position)}:null;
  return {name,sensor,...r,deepest_pair:annotate(r.deepest_pair),final_targets:r.final_targets.map(t=>({...t,certificate:annotate(t.certificate)}))};
 });
 const by=Object.fromEntries(scenarios.map(s=>[s.name,s]));
 function refines(a,b){const seen=new Map();for(let i=0;i<a.length;i++){if(seen.has(a[i])&&seen.get(a[i])!==b[i])return false;seen.set(a[i],b[i]);}return true;}
 check(refines(by.column_forward_binned.final_partition,by.static_binned.final_partition)&&refines(by.four_axis_binned.final_partition,by.column_forward_binned.final_partition)&&refines(by.four_axis_exact_grid.final_partition,by.four_axis_binned.final_partition)&&refines(by.static_exact_grid.final_partition,by.static_binned.final_partition),"menu/sensor refinement");
 check(scenarios.every(s=>s.final_targets.find(t=>t.id==="height_at_least_150").identified_states===g.h.length),"coarse threshold invariant");
 return {status:"ARCHIVAL_GRID_VIRTUAL_OBSERVER_NOT_PHYSICAL_NAVIGATION",rows:g.rows,columns:g.cols,cells:g.h.length,height_range:[Math.min(...g.h),Math.max(...g.h)],scenarios,monotonicity_checks:4,source_accuracy:"SOURCE_DOCUMENTATION_EXPLICITLY_WARNS_NOT_ACCURATE",boundary:"AUTHORED_CLAMPED_INDEX_MODEL_NO_SEPARATE_BLOCK_SIGNAL",real_measurement_admission:"NOT_AUTHORIZED"};
}

function brute(m,x,y){
 const q=[[x,y,0]],seen=new Set([x+":"+y]);
 for(let i=0;i<q.length;i++){const [a,b,d]=q[i];if(m.output[a]!==m.output[b])return d;
  for(const k of m.actions){const u=k.next[a],v=k.next[b],key=u+":"+v;if(!seen.has(key)){seen.add(key);q.push([u,v,d+1]);}}}
 return null;
}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function tests(){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;},throws=f=>{try{f();return false;}catch{return true;}};
 const f=controls(),a=f.single_bit_rotation,b=f.parity_only_rotation;
 ok(a.initial_classes===2);ok(a.final_classes===128);ok(a.stabilization_depth===6);ok(a.deepest_pair.minimum_length===6);
 ok(b.final_classes===2&&b.final_largest_class===64);ok(b.final_targets.find(t=>t.id==="parity").identified_states===128);ok(b.final_targets.find(t=>t.id==="state").identified_states===0);ok(b.final_targets.find(t=>t.id==="state").certificate.status==="EQUIVALENT_WITHIN_DECLARED_TOTAL_MODEL");
 const m={schema:1,output:[0,0,1],actions:[{id:"step",next:[1,2,2]}],targets:[{id:"state",values:[0,1,2]}]},r=refine(m);
 ok(distinguish(m,r,0,1).minimum_length===1);ok(distinguish(m,r,0,2).minimum_length===0);ok(distinguish(m,r,1,1).minimum_length===null);ok(r.verified_transitions===3);
 ok(throws(()=>validate({...m,actions:[]})));ok(throws(()=>validate({...m,actions:[{id:"a",next:[1,2,3]}]})));ok(throws(()=>validate({...m,output:[0,null,1]})));ok(throws(()=>validate({...m,targets:[{id:"a",values:[0]}]})));ok(throws(()=>validate({...m,actions:[m.actions[0],m.actions[0]]})));ok(throws(()=>distinguish(m,r,-1,0)));ok(throws(()=>parse("bad")));
 const g={rows:2,cols:2,h:[100,101,110,111]},gm=gridMachine(g,["cplus","rminus"],"bin10");ok(gm.actions[0].next.join()==="1,1,3,3");ok(gm.actions[1].next.join()==="0,1,0,1");ok(gm.output.join()==="10,10,11,11");
 const rand=rng(290029);let pairs=0,machines=0;
 for(let k=0;k<60;k++){const n=2+k%7,states=Array.from({length:n},(_,i)=>i),pick=v=>Math.floor(rand()*v),m={schema:1,output:states.map(()=>pick(3)),actions:Array.from({length:1+k%3},(_,j)=>({id:"a"+j,next:states.map(()=>pick(n))})),targets:[{id:"state",values:states},{id:"label",values:states.map(()=>pick(2))}]},r=refine(m);
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const v=brute(m,i,j),w=distinguish(m,r,i,j);check(v===w.minimum_length,"independent pair BFS mismatch");pairs++;}
  machines++;
 }
 ok(machines===60);return {checks:n,independent_small_machines:machines,independent_pair_BFS:pairs};
}

function run(csv,prior,previous){return {status:"SELF_OBSERVABILITY_LIMIT_AUDIT",tests:tests(),previous_028:previous.tests(prior),control:controls(),archive:archive(csv),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};}

const fs=require("node:fs"),crypto=require("node:crypto");
const prior=require("../observer-home-spin-escape-027/invariant_observer.js"),previous=require("../observer-home-spin-escape-028/target_observer.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={tests:tests(),previous_028:previous.tests(prior)};}
 else if(cmd==="control"){check(args.length===0,"usage");out=controls();}
 else if(cmd==="audit"){check(args.length===1,"usage: audit machine.json");const b=fs.readFileSync(args[0]);check(b.length<=16*1024*1024,"input size");out=audit(JSON.parse(b.toString("utf8")));}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark volcano.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="11b0529b29c6055528dc6d2430924a4095a26b44","archive mismatch");out=run(b.toString("utf8"),prior,previous);out.source_git_blob="11b0529b29c6055528dc6d2430924a4095a26b44";out.parent="5d768e550b395b71fe513350feea7d352a6c5233";}
 else throw Error("usage: selftest | control | audit machine.json | benchmark volcano.csv");
 console.log(JSON.stringify(out));
}
if(require.main===module){try{main();}catch(e){console.error("self observer: "+e.message);process.exitCode=2;}}
module.exports={validate,refine,distinguish,audit,controls,archive,tests,run};
