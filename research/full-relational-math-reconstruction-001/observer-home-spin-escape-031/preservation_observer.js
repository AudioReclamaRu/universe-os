// Node >=18, offline deterministic nonresettable observation.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function identity(n){return Array.from({length:n},(_,i)=>i);}

function key(B){return B.map(p=>p.join(":")).join(",");}

function problem(s,prior){
 check(s&&s.schema===1&&s.machine&&typeof s.target==="string"&&Array.isArray(s.initial_candidates)&&s.initial_candidates.length>0,"problem contract");
 const n=prior.validate(s.machine),target=s.machine.targets.find(t=>t.id===s.target);
 check(target!==undefined,"unknown target");
 const ids=s.initial_candidates;
 check(ids.every(i=>Number.isSafeInteger(i)&&i>=0&&i<n)&&new Set(ids).size===ids.length,"initial candidates");
 check(ids.every(i=>s.machine.output[i]===s.machine.output[ids[0]]),"initial reading must be shared");
 return {m:s.machine,values:target.values,B:ids.slice().sort((a,b)=>a-b).map(i=>[i,i])};
}

function classify(B,values){
 check(B.length>0,"empty belief");
 if(B.every(([o])=>values[o]===values[B[0][0]]))return {status:"TARGET_IDENTIFIED",value:values[B[0][0]]};
 const seen=new Map();
 for(const [o,c] of B){
  if(seen.has(c)&&values[seen.get(c)]!==values[o])return {status:"IRREVERSIBLE_TARGET_MERGE",witness:{origins:[seen.get(c),o],target_values:[values[seen.get(c)],values[o]],current_state:c}};
  if(!seen.has(c))seen.set(c,o);
 }
 return {status:"UNRESOLVED"};
}

function branches(m,B,a){
 const parts=new Map();
 for(const [o,c] of B){const v=a.next[c],y=m.output[v];if(!parts.has(y))parts.set(y,[]);parts.get(y).push([o,v]);}
 return [...parts.entries()].map(([reading,belief])=>({reading,belief}));
}

function exact(s,prior){
 const {m,values,B}=problem(s,prior);check(m.output.length<=12,"exact solver limited to 12 machine states");
 const nodes=[],index=new Map();
 function intern(b){
  const k=key(b);if(index.has(k))return index.get(k);
  check(nodes.length<20000,"exact belief graph limit exceeded; no impossibility certificate");
  const i=nodes.length,terminal=classify(b,values);index.set(k,i);nodes.push({id:i,belief:b,terminal,edges:[],value:terminal.status==="TARGET_IDENTIFIED"?0:null,action:null});return i;
 }
 intern(B);let work=0;
 for(let i=0;i<nodes.length;i++){
  const node=nodes[i];if(node.terminal.status!=="UNRESOLVED")continue;
  for(const a of m.actions){work+=node.belief.length;check(work<=2000000,"belief transition work limit exceeded");
   node.edges.push({action:a.id,children:branches(m,node.belief,a).map(b=>({reading:b.reading,node:intern(b.belief)}))});
  }
 }
 let depth=0,scans=0;
 while(true){
  const updates=[];
  for(const n of nodes){scans+=Math.max(1,n.edges.length);check(scans<=20000000,"fixed point work limit exceeded");
   if(n.value!==null||n.terminal.status!=="UNRESOLVED")continue;
   for(const a of n.edges)if(a.children.every(b=>nodes[b.node].value!==null)){
    const value=1+Math.max(...a.children.map(b=>nodes[b.node].value));updates.push({id:n.id,value,action:a.action});break;
   }
  }
  if(!updates.length)break;
  depth++;
  for(const u of updates){check(u.value===depth,"synchronous minimax layer");nodes[u.id].value=u.value;nodes[u.id].action=u.action;}
 }
 let checks=0;
 for(const n of nodes){
  if(n.terminal.status!=="UNRESOLVED"){check(n.value===(n.terminal.status==="TARGET_IDENTIFIED"?0:null),"terminal certificate");checks++;continue;}
  const costs=n.edges.flatMap(a=>a.children.every(b=>nodes[b.node].value!==null)?[1+Math.max(...a.children.map(b=>nodes[b.node].value))]:[]);
  if(n.value===null){check(costs.length===0,"losing fixed point");}
  else {const chosen=n.edges.find(a=>a.action===n.action);check(costs.length>0&&n.value===Math.min(...costs)&&chosen.children.every(b=>nodes[b.node].value!==null&&nodes[b.node].value<n.value)&&1+Math.max(...chosen.children.map(b=>nodes[b.node].value))===n.value,"winning certificate");}
  checks++;
 }
 const root=nodes[0],verified=[];
 if(root.value!==null){
  for(const [origin] of B){let current=origin,k=0,steps=0;
   while(nodes[k].value>0){const n=nodes[k],a=m.actions.find(a=>a.id===n.action);current=a.next[current];const y=m.output[current],e=n.edges.find(e=>e.action===n.action),c=e.children.find(b=>b.reading===y);check(c!==undefined,"missing observed branch");k=c.node;steps++;check(nodes[k].belief.some(([o,v])=>o===origin&&v===current),"truth removed");}
   check(nodes[k].terminal.status==="TARGET_IDENTIFIED"&&nodes[k].terminal.value===values[origin]&&steps<=root.value,"policy failed");verified.push({origin,steps});
  }
  check(Math.max(...verified.map(x=>x.steps))===root.value,"worst-case attainment");
 }
 return {status:root.value===null?"NO_FINITE_GUARANTEED_POLICY_WITHIN_DECLARED_MODEL":"OPTIMAL_WORST_CASE_POLICY_WITHIN_DECLARED_MODEL",worst_case_actions:root.value,first_action:root.action,reachable_beliefs:nodes.length,winning_beliefs:nodes.filter(n=>n.value!==null).length,losing_beliefs:nodes.filter(n=>n.value===null).length,fixed_point_depth:depth,certificate_checks:checks,verified_initial_states:verified,graph:nodes};
}

function fixture(safe,target){
 const m={schema:1,output:[0,0,0,1,0],actions:[{id:"test_a",next:[3,4,4,3,4]},{id:"test_b",next:[4,3,4,3,4]}],targets:[{id:"initial_state",values:identity(5)},{id:"initial_label",values:[1,0,0,0,0]}]};
 if(safe)m.actions.push({id:"separate_c",next:[0,1,3,2,4]});
 return {schema:1,machine:m,target,initial_candidates:[0,1,2]};
}

function controls(prior,previous){
 const trapped=exact(fixture(false,"initial_state"),prior),rescued=exact(fixture(true,"initial_state"),prior),property=exact(fixture(false,"initial_label"),prior),old=previous.destructive(prior);
 check(old.pairwise_distinguishable&&trapped.worst_case_actions===null&&rescued.worst_case_actions===2&&rescued.first_action==="separate_c"&&property.worst_case_actions===1&&property.first_action==="test_a","031 controls");
 return {type:"CONSTRUCTED_CLASSICAL_NONRESETTABLE_DIAGNOSTIC",previous_030_pairwise_counterexample:old,trapped,rescued,property};
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,"+Array.from({length:61},(_,i)=>"V"+(i+1)).join(",")&&lines.length===87,"archive schema");
 return {rows:87,cols:61,h:lines.flatMap((l,i)=>{const f=l.split(",");check(f.length===62&&Number(f[0])===i+1&&f.slice(1).every(v=>/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))),"archive row");return f.slice(1).map(Number);})};
}

function grid(g){
 const {rows,cols,h}=g,n=h.length,states=identity(n),move=(i,dr,dc)=>Math.min(rows-1,Math.max(0,Math.floor(i/cols)+dr))*cols+Math.min(cols-1,Math.max(0,i%cols+dc));
 return {schema:1,output:h.map(z=>Math.floor(z/10)),actions:[["cplus",0,1],["cminus",0,-1],["rplus",1,0],["rminus",-1,0]].map(([id,dr,dc])=>({id,next:states.map(i=>move(i,dr,dc))})),targets:[{id:"initial_position",values:states}]};
}

function initialGroups(m){const out=new Map();for(let i=0;i<m.output.length;i++){const y=m.output[i];if(!out.has(y))out.set(y,[]);out.get(y).push([i,i]);}return [...out.entries()];}

function options(m,B,hist,values,guard){
 return m.actions.map((a,i)=>{const parts=branches(m,B,a),unsafe=parts.some(b=>classify(b.belief,values).status==="IRREVERSIBLE_TARGET_MERGE"),cycle=parts.some(b=>hist.has(key(b.belief)));
  return {i,parts,unsafe,cycle,worst:Math.max(...parts.map(b=>b.belief.length)),sq:sum(parts.map(b=>b.belief.length**2))};}).filter(o=>!o.cycle&&(!guard||!o.unsafe)).sort((a,b)=>a.worst-b.worst||a.sq-b.sq||a.i-b.i);
}

function simulate(m,guard,horizon=100){
 const values=m.targets[0].values,outcomes=Array(m.output.length).fill(null),examples={},stats={success:0,loss:0,stuck:0,budget:0,max_success_actions:0,sum_success_actions:0,nodes:0},initial=initialGroups(m);
 function finish(B,d,status,path,reason){
  for(const [o,c] of B){check(outcomes[o]===null,"duplicate origin");outcomes[o]=[status,d];}
  stats[status]+=B.length;
  if(status==="success"){stats.max_success_actions=Math.max(stats.max_success_actions,d);stats.sum_success_actions+=d*B.length;}
  if(!(status in examples))examples[status]={initial_origin:B[0][0],origins:B.slice(0,12).map(p=>p[0]),belief_size:B.length,actions:d,path,reason};
 }
 function visit(B,d,seen,path){
  stats.nodes++;check(stats.nodes<=200000,"heuristic node cap");
  const c=classify(B,values);
  if(c.status==="TARGET_IDENTIFIED"){finish(B,d,"success",path,c);return;}
  if(c.status==="IRREVERSIBLE_TARGET_MERGE"){finish(B,d,"loss",path,c);return;}
  if(d===horizon){finish(B,d,"budget",path,{status:"HORIZON_EXHAUSTED"});return;}
  const hist=new Set(seen);hist.add(key(B));const o=options(m,B,hist,values,guard);
  if(!o.length){finish(B,d,"stuck",path,{status:"NO_HEURISTIC_ADMISSIBLE_ACTION",not_global_impossibility:true});return;}
  for(const b of o[0].parts)visit(b.belief,d+1,hist,path.concat({action:m.actions[o[0].i].id,reading:b.reading}));
 }
 for(const [y,B] of initial)visit(B,0,new Set(),[{initial_reading:y}]);
 check(outcomes.every(v=>v!==null)&&stats.success+stats.loss+stats.stuck+stats.budget===m.output.length,"coverage");
 if(guard)check(stats.loss===0,"guard failure");
 return {policy:guard?"IMMEDIATE_IRREVERSIBLE_MERGE_GUARD":"GREEDY_IMMEDIATE_SPLIT",horizon,initial_reading_classes:initial.length,...stats,mean_success_actions:stats.success?stats.sum_success_actions/stats.success:null,examples,outcomes};
}

function archive(csv,prior){
 const g=parse(csv),m=grid(g),r=prior.refine(m);
 check(r.history.at(-1).count===g.h.length&&r.history.length-1===22,"029 pairwise regression");
 const naive=simulate(m,false),guarded=simulate(m,true),comparison={both_success:0,only_guarded_success:0,only_naive_success:0,neither_success:0};
 for(let i=0;i<m.output.length;i++){const a=naive.outcomes[i][0]==="success",b=guarded.outcomes[i][0]==="success";comparison[a&&b?"both_success":b?"only_guarded_success":a?"only_naive_success":"neither_success"]++;}
 return {status:"ARCHIVAL_VIRTUAL_NONRESETTABLE_POLICY_AUDIT",cells:g.h.length,rows:g.rows,columns:g.cols,pairwise_classes:r.history.at(-1).count,pairwise_depth:r.history.length-1,naive,guarded,comparison,source_accuracy:"SOURCE_DOCUMENTATION_WARNS_NOT_ACCURATE",global_optimum_for_grid:"NOT_COMPUTED",real_measurement_admission:"NOT_AUTHORIZED"};
}

function bruteBounded(m,values,B,h,memo){
 // Independent recursion retains even irreversibly merged candidate pairs.
 if(B.every(([o])=>values[o]===values[B[0][0]]))return true;
 if(h===0)return false;const k=h+"|"+key(B);if(memo.has(k))return memo.get(k);
 const yes=m.actions.some(a=>branches(m,B,a).every(b=>bruteBounded(m,values,b.belief,h-1,memo)));memo.set(k,yes);return yes;
}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function tests(prior,previous){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;},throws=f=>{try{f();return false;}catch{return true;}};
 const f=controls(prior,previous);ok(f.trapped.worst_case_actions===null);ok(f.trapped.graph[0].edges.every(e=>e.children.some(b=>f.trapped.graph[b.node].terminal.status==="IRREVERSIBLE_TARGET_MERGE")));ok(f.rescued.worst_case_actions===2);ok(f.rescued.first_action==="separate_c");ok(f.rescued.verified_initial_states.length===3);ok(f.property.worst_case_actions===1);
 ok(classify([[0,4],[1,4]],[1,0]).status==="IRREVERSIBLE_TARGET_MERGE");ok(classify([[0,4],[1,4]],[0,0]).status==="TARGET_IDENTIFIED");
 const s=fixture(false,"initial_state");ok(throws(()=>exact({...s,initial_candidates:[0,3]},prior)));ok(throws(()=>exact({...s,initial_candidates:[0,0]},prior)));ok(throws(()=>exact({...s,target:"absent"},prior)));ok(throws(()=>exact({...s,initial_candidates:[]},prior)));
 ok(exact({...s,initial_candidates:[1]},prior).worst_case_actions===0);ok(throws(()=>parse("bad")));
 const small={schema:1,output:[0,0,1],actions:[{id:"cycle",next:[1,0,2]}],targets:[{id:"state",values:[0,1,2]}]};
 ok(exact({schema:1,machine:small,target:"state",initial_candidates:[0,1]},prior).worst_case_actions===null);
 const small2={...small,actions:[{id:"cycle",next:[1,2,0]}]};
 ok(exact({schema:1,machine:small2,target:"state",initial_candidates:[0,1]},prior).worst_case_actions===1);
 const sim={schema:1,output:[0,1],actions:[{id:"stay",next:[0,1]}],targets:[{id:"state",values:[0,1]}]};ok(simulate(sim,true).success===2);
 const rand=rng(310031);let contracts=0,comparisons=0;
 for(let i=0;i<48;i++){
  const n=3+i%3,ix=identity(n),pick=k=>Math.floor(rand()*k),m={schema:1,output:ix.map(()=>pick(2)),actions:Array.from({length:2},(_,j)=>({id:"a"+j,next:ix.map(()=>pick(n))})),targets:[{id:"state",values:ix},{id:"label",values:ix.map(()=>pick(2))}]};
  for(const [,B] of initialGroups(m))for(const t of m.targets){const s={schema:1,machine:m,target:t.id,initial_candidates:B.map(p=>p[0])},r=exact(s,prior),memo=new Map();
   if(r.worst_case_actions===null){check(!bruteBounded(m,t.values,B,r.reachable_beliefs,memo),"independent bounded losing check");comparisons++;}
   else {check(bruteBounded(m,t.values,B,r.worst_case_actions,memo),"independent bounded winning check");comparisons++;if(r.worst_case_actions>0){check(!bruteBounded(m,t.values,B,r.worst_case_actions-1,memo),"independent lower bound");comparisons++;}}
   contracts++;
  }
 }
 ok(contracts>48);return {checks:n,generated_models:48,independent_contracts:contracts,bounded_recursion_comparisons:comparisons};
}

function run(csv,prior,previous){return {status:"NONRESETTABLE_OBSERVATION_POLICY_AUDIT",tests:tests(prior,previous),previous_030:previous.tests(prior),control:controls(prior,previous),archive:archive(csv,prior),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED",instrument_admission:"NOT_AUTHORIZED"};}

const fs=require("node:fs"),crypto=require("node:crypto");
const prior=require("../observer-home-spin-escape-029/self_observer.js"),previous=require("../observer-home-spin-escape-030/capability_observer.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={tests:tests(prior,previous),previous_030:previous.tests(prior)};}
 else if(cmd==="plan"){check(args.length===1,"usage: plan problem.json");const b=fs.readFileSync(args[0]);check(b.length<=65536,"input size");out=exact(JSON.parse(b.toString("utf8")),prior);}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark volcano.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="11b0529b29c6055528dc6d2430924a4095a26b44","archive mismatch");out=run(b.toString("utf8"),prior,previous);out.source_git_blob="11b0529b29c6055528dc6d2430924a4095a26b44";out.parent="8fd4f3ffd9067f01c93e5ebc83d40c6ad3ac91a2";}
 else throw Error("usage: selftest | plan problem.json | benchmark volcano.csv");
 console.log(JSON.stringify(out));
}
if(require.main===module){try{main();}catch(e){console.error("preservation observer: "+e.message);process.exitCode=2;}}
module.exports={problem,classify,branches,exact,controls,simulate,archive,tests,run};
