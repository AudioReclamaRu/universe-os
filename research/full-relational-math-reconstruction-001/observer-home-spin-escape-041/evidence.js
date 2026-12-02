"use strict";
// Observer 041: typed relation skeleton, observation channels and prospective evidence.
function observer041(){
 const ck=(v,m)=>{if(!v)throw Error(m)},sum=a=>a.reduce((s,v)=>s+v,0),range=n=>Array.from({length:n},(_,i)=>i),eps=1e-12;
 const known=v=>v!==null&&v!==undefined;
 const label=v=>known(v)?"RECORDED":"UNKNOWN";
 function index(rows,name){ck(Array.isArray(rows),"missing "+name);const m=new Map();for(const r of rows){ck(typeof r.id==="string"&&r.id&&!m.has(r.id),"duplicate/invalid "+name+" ID");m.set(r.id,r);}return m;}
 function auditRegistry(a){
  const sources=index(a.sources,"sources"),objects=index(a.objects,"objects"),slots=index(a.slots,"slots"),relations=index(a.relations,"relations"),obs=index(a.observations,"observations");
  for(const o of objects.values())ck(sources.has(o.source)&&slots.has(o.slot),"object source/slot "+o.id);
  const byObject=new Map();for(const o of obs.values()){
   ck(objects.has(o.object)&&sources.has(o.source)&&typeof o.locator==="string"&&o.locator.length>0&&typeof o.quantity==="string"&&o.quantity.length>0,"observation identity/provenance "+o.id);
   if(!byObject.has(o.object))byObject.set(o.object,[]);byObject.get(o.object).push(o);
  }
  const observationChannels=[...obs.values()].map(o=>({id:o.id,target:o.object,quantity:o.quantity,source:o.source,locator:o.locator,evidence:o.evidence,unit:o.unit??null,value_status:label(o.value),uncertainty_status:label(o.uncertainty),raw_data_status:o.raw_data_status??"UNKNOWN",context:{frame:o.frame??o.source_frame??null,condition:o.condition??null,station_id:o.station_id??null},scope:"OBJECT_OBSERVATION_OR_ESTIMATE_NOT_AUTOMATIC_RELATION_PROOF"}));
  const edges=[];
  for(const r of relations.values()){
   ck(objects.has(r.from)&&objects.has(r.to)&&sources.has(r.source)&&typeof r.locator==="string"&&r.locator.length>0,"relation source/endpoints "+r.id);
   const from=byObject.get(r.from)??[],to=byObject.get(r.to)??[];
   // No explicit direct observation-to-relation key exists in this registry.
   // Preserve the published locator and explicit derived point IDs separately.
   const refs=r.observation_ids??r.direct_observation_ids??r.observation_refs??[];
   ck(Array.isArray(refs)&&refs.every(x=>typeof x==="string"&&obs.has(x)),"invalid explicit observation reference");
   edges.push({id:r.id,from:r.from,to:r.to,type:r.type,class:r.class,source:r.source,locator:r.locator,evidence:r.evidence,physical_energy_coupling:r.physical_energy_coupling??"UNKNOWN",from_observation_ids:from.map(x=>x.id),to_observation_ids:to.map(x=>x.id),same_source_endpoint_observation_ids:[...new Set([...from,...to].filter(x=>x.source===r.source).map(x=>x.id))],explicit_direct_observation_ids:refs,derived_point_ids:r.point_ids??[],scope:"ENDPOINT_CONTEXT_IS_NOT_DIRECT_RELATION_SUPPORT"});
  }
  const F=a.functional_experiment,planned=index(F.planned_tests,"planned tests");
  const required=["station_coordinates","coordinate_frame_id","transfer_function","uncertainty","detection_limit","raw_data_ref"];
  const tests=[...planned.values()].map(t=>{
   ck(objects.has(t.from),"planned source identity");
   if(known(t.target_atlas_id))ck(objects.has(t.target_atlas_id),"mapped target");
   if(known(t.region_reference_id))ck(objects.has(t.region_reference_id),"region reference");
   ck(t.topological_role==="PLANNED_TEST"&&t.physical_interaction_status==="UNESTABLISHED"&&t.observation_status==="NOT_ACQUIRED","unexpected promotion; reassess scope");
   const fields=Object.fromEntries(required.map(k=>[k,t[k]??null]));
   const blockers=[...required.filter(k=>!known(fields[k])),...(!known(t.target_atlas_id)?["target_identity"]:[]),...(!known(t.station_coordinates)?["station_identity_and_mapping"]:[])];
   return {id:t.id,from:t.from,target:t.target,target_atlas_id:t.target_atlas_id??null,region_reference_id:t.region_reference_id??null,mapping_status:t.mapping_status,relation_status:t.physical_interaction_status,observation_status:t.observation_status,fields,missing_prerequisites:blockers,observer_required_channels:[...F.observer.required],preregistration_status:F.pre_registration.status,matched_controls_status:F.matched_controls.length?"REGISTERED_NOT_VERIFIED":"NOT_ACQUIRED",next_evidence_status:"PLAN_ONLY_NOT_OBSERVED"};
  });
  const control=F.gcf1;
  ck(objects.has(control.outcrop_object)&&sources.has(control.identity_source)&&sources.has(control.coordinate_source),"control registry references");
  const counts={sources:sources.size,slots:slots.size,objects:objects.size,relations:relations.size,observations:obs.size,objects_with_observations:byObject.size,relations_both_endpoints_observed:edges.filter(x=>x.from_observation_ids.length&&x.to_observation_ids.length).length,relations_same_source_endpoint_observations:edges.filter(x=>x.same_source_endpoint_observation_ids.length).length,relations_explicit_direct_observation_refs:edges.filter(x=>x.explicit_direct_observation_ids.length).length,observations_unknown_uncertainty:observationChannels.filter(x=>x.uncertainty_status==="UNKNOWN").length,relations_unknown_physical_coupling:edges.filter(x=>x.physical_energy_coupling==="UNKNOWN").length,documented_relations:edges.filter(x=>x.evidence==="established_documented").length,derived_relations:edges.filter(x=>x.evidence==="derived_from_published_estimates").length,planned_physical_tests:tests.length,established_planned_physical_interactions:0};
  return {counts,relation_skeleton:edges,observation_channels:observationChannels,planned_tests:tests,control:{id:control.id,object:control.outcrop_object,point_ref:control.point_ref,frame:control.frame,datum_status:control.datum_status,uncertainty:control.uncertainty??null,raw_kmz_reacquired:control.raw_kmz_reacquired,role:control.role,scope:control.scope},field_observation_status:F.observer.status,raw_hvsr_status:a.physical_archive.hvsr.raw_waveforms,hvsr_clock_status:a.physical_archive.hvsr.clock_synchrony,hvsr_transform:a.physical_archive.hvsr.transform_to_atlas??null,source_conflicts:a.physical_archive.hvsr.table_conflicts,preregistration:F.pre_registration,physical_models:F.physical_models.map(m=>({id:m.id,description:m.description,quantitative_prediction_status:["F0_COMMON_FORCING","F1_PAIR_TRANSFER"].includes(m.id)?"CONSTRUCTED_ANALYTIC_CONTROL_ONLY":"UNKNOWN_NO_QUANTITATIVE_LAW"}))};
 }
 function gaussianControl(b){
  ck(b.status==="SIMULATED_ANALYTIC"&&b.variance_U===4&&b.variance_eX===1&&b.variance_eY_F0===1&&b.transfer_F1===.8&&b.variance_eY_F1===1.8,"unexpected benchmark");
  // Covariance matrix in integer tenths; exact rational operations.
  // order X,Y,U; F1 Y=.8X+eY', independent noise.
  const C0=[[50,40,40],[40,50,40],[40,40,40]],C1=[[50,40,40],[40,50,32],[40,32,40]],names=["X","Y","U"],costs=[1,1,2],subsets=[];
  for(let m=1;m<8;m++){
   const ix=range(3).filter(i=>m&(1<<i)),entries=[];
   for(let ii=0;ii<ix.length;ii++)for(let jj=ii;jj<ix.length;jj++){
    const i=ix[ii],j=ix[jj];entries.push({quantity:names[i]+","+names[j],F0_tenths:C0[i][j],F1_tenths:C1[i][j],distinguishes:C0[i][j]!==C1[i][j]});
   }
   subsets.push({channels:ix.map(i=>names[i]),cost:sum(ix.map(i=>costs[i])),distinguishes:entries.some(e=>e.distinguishes),entries});
  }
  const best=subsets.filter(x=>x.distinguishes).sort((a,b)=>a.cost-b.cost||a.channels.join("").localeCompare(b.channels.join("")))[0];
  const both=subsets.find(x=>x.channels.length===3);
  const partial=C=>({numerator_tenths:C[0][1]*C[2][2]-C[0][2]*C[1][2],denominator_tenths_squared:10*C[2][2],value:(C[0][1]*C[2][2]-C[0][2]*C[1][2])/(10*C[2][2])});
  return {status:"CONSTRUCTED_MODEL_SEPARATION_NOT_FIELD_INFERENCE",marginal_xy_equal:JSON.stringify(C0.slice(0,2).map(x=>x.slice(0,2)))===JSON.stringify(C1.slice(0,2).map(x=>x.slice(0,2))),partial_covariance:{F0:partial(C0),F1:partial(C1)},subsets,cheapest_separating:best,cheapest_retaining_X_Y:both,reference_missing:"UNRESOLVED_FOR_X_Y_MARGINAL",limits:"Exact centered Gaussian laws assumed; measured finite samples, noisy reference, competing F2–F4, time alignment, calibration and causal identification not established."};
 }
 // Numerically stable log-space binomial CDF and exact acceptance threshold.
 function cdf(n,k,p){
  ck(Number.isInteger(n)&&n>=0&&Number.isInteger(k)&&p>=0&&p<=1,"binomial input");if(k<0)return 0;if(k>=n||p===0)return 1;if(p===1)return 0;
  let lc=0,m=-Infinity,terms=[];
  for(let i=0;i<=k;i++){if(i)lc+=Math.log(n-i+1)-Math.log(i);const t=lc+i*Math.log(p)+(n-i)*Math.log1p(-p);terms.push(t);m=Math.max(m,t);}
  return Math.min(1,Math.exp(m)*sum(terms.map(x=>Math.exp(x-m))));
 }
 function minN(k,p,alpha){
  ck(Number.isInteger(k)&&k>=0&&p>0&&p<1&&alpha>0&&alpha<1,"frontier input");
  let lo=k,hi=Math.max(k+1,1);while(cdf(hi,k,p)>alpha){hi*=2;ck(hi<=1e7,"frontier too large");}
  while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(cdf(mid,k,p)<=alpha)hi=mid;else lo=mid;}
  ck(cdf(hi,k,p)<=alpha&&cdf(hi-1,k,p)>alpha,"minimal frontier");return hi;
 }
 function threshold(n,p,alpha){
  if(cdf(n,0,p)>alpha)return -1;
  let lo=0,hi=n;while(hi-lo>1){const m=Math.floor((lo+hi)/2);if(cdf(n,m,p)<=alpha)lo=m;else hi=m;}
  ck(cdf(n,lo,p)<=alpha&&cdf(n,lo+1,p)>alpha,"critical count");return lo;
 }
 function riskPlan(a){
  ck(a.certificates.length===61&&a.protocol.context_count===59,"040 certificate family");
  const cap=.02;
  const inherited=a.certificates.map(c=>{const need=minN(c.k,cap,c.alpha);return {id:c.id,n:c.n,k:c.k,alpha:c.alpha,upper_040:c.upper,min_total_if_k_unchanged:need,min_additional_all_favorable:Math.max(0,need-c.n),status:"DESCRIPTIVE_FIXED_N_COUNTERFACTUAL_NOT_OPTIONAL_STOPPING_CERTIFICATE"};});
  const contexts=a.certificates.filter(c=>c.id.startsWith("context:")).sort((x,y)=>x.upper-y.upper||x.id.localeCompare(y.id)),best=contexts[0],primary=["pool:exact","pool:greedy",best.id],alpha=.05/primary.length;
  const risks=[0,.005,.01,.02,.03,.05],grid=[100,200,300,400,600,800,1000,1500,2000];
  const make=n=>{const k=threshold(n,cap,alpha);return {n,max_adverse:k,type_I_at_cap:cdf(n,k,cap),power:risks.map(p=>({p,probability:cdf(n,k,p)}))};};
  const powerFirst={};
  // Critical count jumps: scan all n; binary search in n would be invalid.
  for(const p of [.005,.01]){
   let first=null;
   for(let n=1;n<=5000;n++){const k=threshold(n,cap,alpha);if(cdf(n,k,p)>=.8){first={n,k,p,power:cdf(n,k,p),type_I_at_cap:cdf(n,k,cap)};break;}}
   powerFirst[String(p)]=first;
  }
  const n0=minN(0,cap,alpha);
  return {cap,inherited,prospective:{candidate_regions:primary,selection_basis:"040 exploratory evidence, not fresh outcomes",alpha_family:.05,alpha_each:alpha,look_count:1,fresh_initial_counts:{n:0,k:0},zero_adverse_min_n_each:n0,zero_adverse_min_total_for_three_disjoint_streams:3*n0,illustrative_budget_grid:grid.map(make),first_n_with_at_least_80_percent_power:powerFirst,cost_scope:"unit cost per independent qualifying group; screening cost and stream availability UNKNOWN",status:"FUTURE_CONFIRMATION_PLAN_NO_NEW_EVIDENCE_OR_GRANTS"}};
 }
 function selftest(){
  let checks=0;const ok=(v,m)=>{ck(v,m);checks++;};
  ok(label(0)==="RECORDED"&&label(null)==="UNKNOWN"&&label(undefined)==="UNKNOWN","typed zero");
  const tiny={sources:[{id:"s"}],slots:[{id:"l"}],objects:[{id:"A",source:"s",slot:"l"},{id:"B",source:"s",slot:"l"}],relations:[{id:"r",from:"A",to:"B",source:"s",locator:"p1",type:"test",evidence:"established_documented",physical_energy_coupling:"UNKNOWN"}],observations:[{id:"o1",object:"A",source:"s",locator:"p2",quantity:"q",value:0,uncertainty:null},{id:"o2",object:"B",source:"s",locator:"p3",quantity:"q",value:1,uncertainty:null}],functional_experiment:{planned_tests:[],observer:{required:[],status:"NOT_ACQUIRED"},gcf1:{id:"C",outcrop_object:"A",identity_source:"s",coordinate_source:"s"},matched_controls:[],pre_registration:{status:"DRAFT_NOT_FROZEN"},physical_models:[]},physical_archive:{hvsr:{raw_waveforms:"NOT_ACQUIRED",table_conflicts:[]}}};
  const a=auditRegistry(tiny);ok(a.counts.relations_both_endpoints_observed===1&&a.counts.relations_explicit_direct_observation_refs===0&&a.counts.relations_unknown_physical_coupling===1,"no promotion");
  let rejected=false;try{auditRegistry({...tiny,relations:[{...tiny.relations[0],to:"missing"}]});}catch{rejected=true;}ok(rejected,"endpoint integrity");
  rejected=false;try{auditRegistry({...tiny,observations:[{...tiny.observations[0],source:"missing"}]});}catch{rejected=true;}ok(rejected,"source integrity");
  rejected=false;try{auditRegistry({...tiny,relations:[{...tiny.relations[0],observation_ids:["missing"]}]});}catch{rejected=true;}ok(rejected,"explicit provenance integrity");
  const b={status:"SIMULATED_ANALYTIC",variance_U:4,variance_eX:1,variance_eY_F0:1,transfer_F1:.8,variance_eY_F1:1.8},g=gaussianControl(b);
  ok(g.marginal_xy_equal&&g.partial_covariance.F0.value===0&&g.partial_covariance.F1.value===.8,"exact partial covariance");
  ok(g.cheapest_separating.channels.join(",")==="Y,U"&&g.cheapest_separating.cost===3&&g.cheapest_retaining_X_Y.cost===4,"minimum channel subsets");
  ok(g.subsets.find(x=>x.channels.join(",")==="X,Y").distinguishes===false&&g.reference_missing.startsWith("UNRESOLVED"),"blind space");
  rejected=false;try{gaussianControl({...b,variance_U:5});}catch{rejected=true;}ok(rejected,"conflicting benchmark refused");
  function choose(n,k){let v=1;for(let i=1;i<=k;i++)v*=((n-i+1)/i);return v;}
  for(let n=1;n<=12;n++)for(let k=0;k<=n;k++)for(const p of [.02,.2,.5,.8]){
   const exact=sum(range(k+1).map(i=>choose(n,i)*p**i*(1-p)**(n-i)));
   ok(Math.abs(cdf(n,k,p)-exact)<1e-10,"independent direct binomial comparison");
  }
  ok(minN(0,.02,.05)===149,"zero event minimum");
  ok(minN(1,.02,.05)>149,"adverse count increases requirement");
  const n=minN(6,.02,.0125);ok(cdf(n,6,.02)<=.0125&&cdf(n-1,6,.02)>.0125,"nonzero frontier");
  const al=.05/3,n0=minN(0,.02,al);ok(threshold(n0-1,.02,al)===-1&&threshold(n0,.02,al)===0,"fresh boundary");
  for(const n of [100,200,500,1000,2000]){const k=threshold(n,.02,al);ok(cdf(n,k,.02)<=al+eps,"fresh type I");}
  return {checks,binomial_direct_comparisons:360};
 }
 function run(giza,a040){
  const controls=selftest(),relation=auditRegistry(giza),analytic=gaussianControl(giza.functional_experiment.benchmark),risk=riskPlan(a040);
  ck(relation.counts.relations===59&&relation.counts.observations===201&&relation.counts.planned_physical_tests===6,"pinned registry scope");
  ck(risk.prospective.fresh_initial_counts.n===0&&risk.prospective.fresh_initial_counts.k===0,"no inherited confirmation");
  return {status:"RELATION_FIRST_EVIDENCE_DESIGN_NOT_LIVE_ADMISSION",controls,relation,analytic,risk,megaBrain:{status:"CONCEPTUAL_MAPPING_NO_LIVE_EXECUTION",relation_target:["task_identity","eligible_executor_identity","execution_receipt","independent_verifier_receipt"],observation_requirements:["same_task_and_revision","authenticated_source_and_time","observed_exit_and_output","independent_verification","actual_resource_and_quota_cost"],unobserved:"UNKNOWN",restrictions:["read-only evidence acquisition within existing authority","no new task, replay, permission or zero-cost inference","no promotion from CI or self-reported receipt alone"]},limitations:["registry structural audit, not independent source or field verification","analytic model is an exact constructed control, not physical proof","040 results reused as exploratory; no prospective outcomes","binomial bounds conditional on independent group model and frozen single look","no canonical ontology change or runtime integration"]};
 }
 return {run,selftest};
}
const api=observer041();module.exports=api;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");if(process.argv[2]==="selftest"){console.log(JSON.stringify(api.selftest()));}else{const meta=JSON.parse(fs.readFileSync(path.join(__dirname,"SOURCE.json"),"utf8"));if(!process.argv[2]||!process.argv[3])throw Error("usage: node evidence.js registry.json authority_report.json | selftest");const inputs=[fs.readFileSync(process.argv[2]),fs.readFileSync(process.argv[3])];const blob=b=>crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");if(blob(inputs[0])!==meta.giza_blob||blob(inputs[1])!==meta.parent_report_blob)throw Error("input blob mismatch");console.log(JSON.stringify({...api.run(...inputs.map(b=>JSON.parse(b.toString("utf8")))),source:meta}));}}
