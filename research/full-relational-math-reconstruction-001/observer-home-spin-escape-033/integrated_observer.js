// Node >=18, offline integrated exact finite observer experiment.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function range(n){return Array.from({length:n},(_,i)=>i);}

function observationGroups(m){
 const g=new Map();for(let i=0;i<m.output.length;i++){const y=m.output[i];if(!g.has(y))g.set(y,[]);g.get(y).push(i);}return [...g.entries()];
}

function selfAudit(s,cap,boundary){
 const full=cap.build(s,2**s.extensions.length-1),rows=[];
 // This is an analyst's structural audit of the declared map, NOT a measured calibration run.
 for(const a of full.actions)for(let i=0;i<full.output.length;i++){
  const j=rows.length;
  rows.push({id:"case"+j,available_at:j,cutoff:j,target_at:j+1,features:{current:s.base.output[i],action:a.id,declared_state:i},target:s.base.output[a.next[i]]});
 }
 return boundary.repair({schema:1,base:["current","action"],extensions:[{id:"declared_state",cost:1}],error_budget:0,rows});
}

function evaluateMenu(s,mask,target,prior,cap,policy){
 const m=cap.build(s,mask),t=m.targets.find(t=>t.id===target);check(t!==undefined,"unknown target");
 const cost=sum(s.extensions.map((e,i)=>mask&(1<<i)?e.cost:0));
 let calls=0,nodes=0,worst=0,verified=0;
 for(const [reading,origins] of observationGroups(m)){
  if(origins.every(i=>t.values[i]===t.values[origins[0]])){verified+=origins.length;continue;}
  calls++;const r=policy.exact({schema:1,machine:m,target,initial_candidates:origins},prior);nodes+=r.reachable_beliefs;
  if(r.worst_case_actions===null)return {mask,acquisition_cost:cost,feasible:false,worst_actions:null,total_cost:null,exact_calls:calls,belief_nodes:nodes,losing_initial_reading:reading,losing_origins:origins};
  worst=Math.max(worst,r.worst_case_actions);verified+=r.verified_initial_states.length;
 }
 check(verified===m.output.length,"initial states not all covered");
 return {mask,acquisition_cost:cost,feasible:true,worst_actions:worst,total_cost:cost+worst,exact_calls:calls,belief_nodes:nodes,verified_origins:verified};
}

function best(rows){
 const a=rows.filter(r=>r.feasible).sort((a,b)=>a.total_cost-b.total_cost||a.acquisition_cost-b.acquisition_cost||a.worst_actions-b.worst_actions||a.mask-b.mask);
 return a[0]??null;
}

function design(s,prior,cap,policy,boundary){
 const n=cap.validate(s,prior);
 check(n<=8&&s.extensions.length<=5,"integrated exact cycle limited to eight states and five extensions");
 const audit=selfAudit(s,cap,boundary),catalogue=cap.solve(s,prior),targets=[];
 for(let k=0;k<s.base.targets.length;k++){
  const target=s.base.targets[k].id,integrated=[],classical=[];
  for(const row of catalogue.rows){
   const conflicts=row.targets[k].unresolved_conflicting_pairs;
   if(conflicts>0)integrated.push({mask:row.mask,acquisition_cost:row.cost,feasible:false,worst_actions:null,total_cost:null,exact_calls:0,belief_nodes:0,pruned_by_pairwise_necessity:true,witness:row.targets[k].witness});
   else integrated.push(evaluateMenu(s,row.mask,target,prior,cap,policy));
   // Matched classical reference: no quotient pruning; exact nonresettable AND-OR policy for every menu.
   classical.push(evaluateMenu(s,row.mask,target,prior,cap,policy));
  }
  for(let i=0;i<classical.length;i++){
   const a=integrated[i],b=classical[i];
   check(a.mask===b.mask&&a.feasible===b.feasible&&a.total_cost===b.total_cost,"integrated versus exact baseline mismatch");
  }
  const opt=best(integrated),reference=best(classical);
  check((opt?.mask??null)===(reference?.mask??null),"optimum mismatch");
  const pairwise=catalogue.rows.filter(r=>r.targets[k].unresolved_conflicting_pairs===0).sort((a,b)=>a.cost-b.cost||a.mask-b.mask)[0];
  const metrics=a=>({exact_calls:sum(a.map(r=>r.exact_calls)),belief_nodes:sum(a.map(r=>r.belief_nodes)),feasible_menus:a.filter(r=>r.feasible).length});
  targets.push({target,status:opt?"OPTIMUM_WITHIN_DECLARED_FINITE_CATALOGUE":"NO_GUARANTEED_POLICY_IN_DECLARED_CATALOGUE",optimum:opt,exact_reference:reference,home:integrated[0],pairwise_cheapest:pairwise?{...integrated[pairwise.mask],extensions:pairwise.extensions}:null,full_catalogue:integrated.at(-1),integrated_work:metrics(integrated),classical_work:metrics(classical),pairwise_pruned_menus:integrated.filter(r=>r.pruned_by_pairwise_necessity).length,matched_menu_results:integrated.length,all_menus:integrated});
 }
 return {status:"CONDITIONAL_EXACT_CYCLE_COMPLETE",states:n,menus:catalogue.subsets,structural_model_audit:{status:audit.status,base:audit.base_all_available,minimum_menus:audit.minimum_menus,complete_support:audit.common_support,source:"GENERATED_FROM_DECLARED_MAP_NOT_INDEPENDENT_MEASUREMENT"},targets,extensions:catalogue.extensions};
}

function replay(m,r,ledger){
 check(Array.isArray(ledger),"ledger");
 let at=0;const trace=[];
 for(const o of ledger){
  const n=r.graph[at];check(n.value!==null&&n.value>0&&o&&o.action===n.action,"unexpected action or terminal");
  check(o.state==="recorded"||o.state==="unknown","reading state");
  if(o.state==="unknown"){check(!Object.hasOwn(o,"reading"),"unknown has value");return {status:"UNKNOWN_READING_STOP",trace,raw_ledger:ledger};}
  check(Object.hasOwn(o,"reading"),"reading absent");
  const edge=n.edges.find(e=>e.action===o.action),child=edge.children.find(b=>b.reading===o.reading);
  if(!child)return {status:"MODEL_TRANSCRIPT_CONTRADICTION",trace,raw_ledger:ledger,expected_readings:edge.children.map(b=>b.reading),contradicting:o};
  trace.push({node:at,action:o.action,reading:o.reading,next_node:child.node});at=child.node;
 }
 const n=r.graph[at];
 if(n.terminal.status==="TARGET_IDENTIFIED")return {status:"TARGET_IDENTIFIED_WITHIN_DECLARED_MODEL",value:n.terminal.value,trace};
 if(n.value===null)return {status:"NO_GUARANTEED_POLICY",trace};
 return {status:"MEASUREMENT_REQUEST",action:n.action,worst_remaining_actions:n.value,trace};
}

function fixture(){
 return {schema:1,base:{schema:1,output:[0,0,0,1,2],actions:[{id:"test_a",next:[3,4,4,3,4]},{id:"test_b",next:[4,3,4,3,4]}],targets:[{id:"initial_state",values:range(5)},{id:"initial_property",values:[1,0,0,0,0]}]},extensions:[{id:"separate_c",kind:"action",cost:1,next:[0,1,3,2,4]},{id:"direct_sensor",kind:"sensor",cost:4,values:range(5)}]};
}

function controls(prior,cap,policy,boundary){
 const s=fixture(),d=design(s,prior,cap,policy,boundary),m=cap.build(s,1),origins=[0,1,2],r=policy.exact({schema:1,machine:m,target:"initial_state",initial_candidates:origins},prior);
 const path=[];let current=1,node=0;
 while(r.graph[node].value>0){const n=r.graph[node],a=m.actions.find(a=>a.id===n.action);current=a.next[current];const reading=m.output[current];path.push({action:a.id,state:"recorded",reading});node=n.edges.find(e=>e.action===a.id).children.find(c=>c.reading===reading).node;}
 const recorded=replay(m,r,path),missing=replay(m,r,[{action:r.first_action,state:"unknown"}]),contradicted=replay(m,r,[{action:r.first_action,state:"recorded",reading:999}]);
 // A transcript generated by a different hidden model can remain in support. Deliberate label swap illustrates non-identification of model truth.
 const alternativeTruthLabel=2;
 check(recorded.value===1&&recorded.value!==alternativeTruthLabel,"support limitation control");
 return {type:"CONSTRUCTED_FINITE_EXPERIMENT",design:d,recorded,missing,contradicted,indistinguishable_alternative_label:{same_transcript:path,declared_target:recorded.value,alternative_target:alternativeTruthLabel,status:"IN_SUPPORT_MISSPECIFICATION_NOT_DETECTABLE_FROM_TRANSCRIPT_ALONE"}};
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,"+range(61).map(i=>"V"+(i+1)).join(",")&&lines.length===87,"source schema");
 return lines.map((l,i)=>{const a=l.split(",");check(a.length===62&&Number(a[0])===i+1&&a.slice(1).every(v=>/^\d+$/.test(v)&&Number.isSafeInteger(Number(v))),"source row");return a.slice(1).map(Number);});
}

function tile(h,r,c){
 const H=2,W=3,n=H*W,ix=range(n),z=ix.map(i=>h[r+Math.floor(i/W)][c+i%W]);
 const move=(i,dr,dc)=>Math.min(H-1,Math.max(0,Math.floor(i/W)+dr))*W+Math.min(W-1,Math.max(0,i%W+dc));
 return {schema:1,base:{schema:1,output:z.map(v=>Math.floor(v/10)),actions:[{id:"stay",next:ix}],targets:[{id:"initial_position",values:ix},{id:"initial_archived_height",values:z}]},extensions:[["cplus",0,1],["cminus",0,-1],["rplus",1,0],["rminus",-1,0]].map(([id,dr,dc])=>({id,kind:"action",cost:1,next:ix.map(i=>move(i,dr,dc))})).concat({id:"height_remainder",kind:"sensor",cost:2,values:z.map(v=>v%10)})};
}

function archive(csv,prior,cap,policy,boundary){
 const h=parse(csv),tiles=[];
 // Fixed spatial grid chosen before executing this benchmark; no selection on success.
 for(const r of [0,20,40,60,85])for(const c of [0,29,58]){
  const s=tile(h,r,c),d=design(s,prior,cap,policy,boundary);
  tiles.push({row_start:r+1,column_start:c+1,heights:s.base.targets[1].values,design:d});
 }
 const by={};
 for(const target of ["initial_position","initial_archived_height"]){
  const a=tiles.map(t=>t.design.targets.find(x=>x.target===target)),successful=a.filter(x=>x.optimum!==null);
  by[target]={tiles:a.length,states_per_tile:6,exact_feasible_tiles:successful.length,home_feasible_tiles:a.filter(x=>x.home.feasible).length,pairwise_cheapest_feasible_tiles:a.filter(x=>x.pairwise_cheapest?.feasible).length,pairwise_sufficient_but_no_single_run_tiles:a.filter(x=>x.pairwise_cheapest&&!x.pairwise_cheapest.feasible).length,full_feasible_tiles:a.filter(x=>x.full_catalogue.feasible).length,exact_reference_agreement:a.length,menus_compared:sum(a.map(x=>x.matched_menu_results)),pruned_menus:sum(a.map(x=>x.pairwise_pruned_menus)),integrated_exact_calls:sum(a.map(x=>x.integrated_work.exact_calls)),classical_exact_calls:sum(a.map(x=>x.classical_work.exact_calls)),integrated_belief_nodes:sum(a.map(x=>x.integrated_work.belief_nodes)),classical_belief_nodes:sum(a.map(x=>x.classical_work.belief_nodes)),total_cost_optimal_sum:sum(successful.map(x=>x.optimum.total_cost)),full_catalogue_cost_on_same_feasible_tiles:sum(successful.map(x=>{check(x.full_catalogue.feasible,"full menu monotonicity");return x.full_catalogue.total_cost;}))};
 }
 return {status:"ARCHIVAL_VIRTUAL_SMALL_TILE_EXPERIMENT",source_rows:87,source_columns:61,source_cells:5307,tiles:tiles.length,tile_cells:6,unique_archive_cells_used:90,model_self_audit_base_contradicted_tiles:tiles.filter(t=>t.design.structural_model_audit.base.minimum_disagreements>0).length,by_target:by,tile_results:tiles,accuracy_warning:"SOURCE_DOCUMENTATION_WARNS_NOT_ACCURATE",independent_empirical_validation:"NOT_ESTABLISHED"};
}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function tests(prior,cap,policy,boundary){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;},throws=f=>{try{f();return false;}catch{return true;}};
 const f=controls(prior,cap,policy,boundary),a=f.design.targets[0],b=f.design.targets[1];
 ok(a.home.feasible===false);ok(a.pairwise_cheapest.mask===0&&!a.pairwise_cheapest.feasible);ok(a.optimum.mask===1&&a.optimum.total_cost===3&&a.optimum.worst_actions===2);ok(a.full_catalogue.total_cost===5);ok(b.optimum.mask===0&&b.optimum.total_cost===1);ok(f.design.structural_model_audit.base.minimum_disagreements>0);ok(f.design.structural_model_audit.minimum_menus[0].fields.includes("declared_state"));
 ok(f.recorded.status==="TARGET_IDENTIFIED_WITHIN_DECLARED_MODEL"&&f.recorded.value===1);ok(f.missing.status==="UNKNOWN_READING_STOP");ok(f.contradicted.status==="MODEL_TRANSCRIPT_CONTRADICTION");ok(f.indistinguishable_alternative_label.declared_target!==f.indistinguishable_alternative_label.alternative_target);
 const s=fixture();ok(design({...s,extensions:[]},prior,cap,policy,boundary).targets[0].optimum===null);
 ok(throws(()=>design({...s,extensions:[{...s.extensions[0],cost:0}]},prior,cap,policy,boundary)));
 const m=cap.build(s,1),r=policy.exact({schema:1,machine:m,target:"initial_state",initial_candidates:[0,1,2]},prior);
 ok(replay(m,r,[]).status==="MEASUREMENT_REQUEST");ok(throws(()=>replay(m,r,[{action:"invalid",state:"recorded",reading:0}])));ok(throws(()=>replay(m,r,[{action:r.first_action,state:"unknown",reading:0}])));ok(throws(()=>parse("bad")));
 const rand=rng(330033);let models=0,menus=0;
 for(let k=0;k<24;k++){
  const n=3+k%3,ix=range(n),pick=n=>Math.floor(rand()*n),s={schema:1,base:{schema:1,output:ix.map(()=>pick(2)),actions:[{id:"stay",next:ix}],targets:[{id:"state",values:ix},{id:"property",values:ix.map(()=>pick(2))}]},extensions:[{id:"step",kind:"action",cost:1,next:ix.map(()=>pick(n))},{id:"read",kind:"sensor",cost:2,values:ix.map(()=>pick(2))}]};
  const d=design(s,prior,cap,policy,boundary);for(const t of d.targets){check(t.matched_menu_results===4,"matched enumeration");check(t.integrated_work.exact_calls<=t.classical_work.exact_calls&&t.integrated_work.belief_nodes<=t.classical_work.belief_nodes,"pruning work");menus+=t.matched_menu_results;}models++;
 }
 ok(models===24&&menus===192);
 return {checks:n,generated_models:models,matched_target_menu_comparisons:menus};
}

function run(csv,prior,cap,policy,boundary){
 return {status:"INTEGRATED_OBSERVER_CONDITIONAL_EXACT_EXPERIMENT",tests:tests(prior,cap,policy,boundary),previous_032:boundary.tests(),previous_031:policy.tests(prior,cap),controls:controls(prior,cap,policy,boundary),archive:archive(csv,prior,cap,policy,boundary),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED",instrument_admission:"NOT_AUTHORIZED"};
}

const fs=require("node:fs"),crypto=require("node:crypto");
const prior=require("../observer-home-spin-escape-029/self_observer.js"),cap=require("../observer-home-spin-escape-030/capability_observer.js"),policy=require("../observer-home-spin-escape-031/preservation_observer.js"),boundary=require("../observer-home-spin-escape-032/model_boundary_observer.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={tests:tests(prior,cap,policy,boundary),previous_032:boundary.tests(),previous_031:policy.tests(prior,cap)};}
 else if(cmd==="control"){check(args.length===0,"usage");out=controls(prior,cap,policy,boundary);}
 else if(cmd==="design"){check(args.length===1,"usage: design catalogue.json");const b=fs.readFileSync(args[0]);check(b.length<=65536,"input size");out=design(JSON.parse(b.toString("utf8")),prior,cap,policy,boundary);}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark volcano.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="11b0529b29c6055528dc6d2430924a4095a26b44","archive mismatch");out=run(b.toString("utf8"),prior,cap,policy,boundary);out.source_git_blob="11b0529b29c6055528dc6d2430924a4095a26b44";out.parent="5ce29498fa6ffc261ca47c0a45a7a26d3b0b0c82";}
 else throw Error("usage: selftest | control | design catalogue.json | benchmark volcano.csv");
 console.log(JSON.stringify(out));
}
if(require.main===module){try{main();}catch(e){console.error("integrated observer: "+e.message);process.exitCode=2;}}
module.exports={design,evaluateMenu,replay,controls,archive,tests,run};
