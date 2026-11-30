// Node >=18, offline uncertainty attribution under declared models.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function mean(a){check(a.length>0,"empty mean");return sum(a)/a.length;}

function near(a,b,t=1e-10){return Math.abs(a-b)<=t*Math.max(1,Math.abs(a),Math.abs(b));}

function pmf(p,n){
 check(Array.isArray(p)&&p.length===n&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&near(sum(p),1,1e-12),"invalid PMF");
 return p;
}

function mixture(ps,w){
 pmf(w,ps.length);const n=ps[0].length;ps.forEach(p=>pmf(p,n));
 return Array.from({length:n},(_,i)=>sum(ps.map((p,j)=>w[j]*p[i])));
}

function kernel(x,eps,action){
 check(Number.isInteger(x)&&x>=0&&x<4&&Number.isFinite(eps)&&eps>=0&&eps<=.5,"latent or sensor contract");
 const a=x>>1,b=x&1,pr=(truth,y)=>truth===y?1-eps:eps;
 if(action==="single")return [pr(a,0),pr(a,1)];
 if(action==="repeat")return [0,1,2,3].map(y=>pr(a,y>>1)*pr(b,y&1));
 if(action==="reference")return [0,1,2,3].map(y=>(a===(y>>1)?1:0)*pr(a,y&1));
 throw Error("unknown action");
}

function decompose(models,prior,action,entropy){
 check(models.length>=2&&new Set(models.map(m=>m.id)).size===models.length,"model catalogue");pmf(prior,models.length);
 const per=models.map(m=>{
  pmf(m.latent,4);const ks=[0,1,2,3].map(x=>kernel(x,m.eps,action)),p=mixture(ks,m.latent);
  const sensor=sum(ks.map((k,x)=>m.latent[x]*entropy(k))),hy=entropy(p);
  return {id:m.id,p,sensor,process:hy-sensor,total:hy};
 });
 const p=mixture(per.map(m=>m.p),prior),total=entropy(p),measurement=sum(per.map((m,i)=>prior[i]*m.sensor)),process=sum(per.map((m,i)=>prior[i]*m.process)),model=total-sum(per.map((m,i)=>prior[i]*m.total));
 check([measurement,process,model].every(v=>v>=-1e-10)&&near(total,measurement+process+model),"entropy identity");
 return {action,p,measurement_bits:measurement,process_information_bits:process,model_information_bits:model,total_bits:total,per_model:per};
}

function experiment(previous){
 const models=[{id:"stable_variable",latent:[.5,0,0,.5],eps:0},{id:"fixed_noisy",latent:[1,0,0,0],eps:.5},{id:"changing_precise",latent:[.25,.25,.25,.25],eps:0}],prior=[1/3,1/3,1/3],costs={single:1,repeat:2,reference:3};
 const actions=Object.entries(costs).map(([id,cost])=>{
  const d=decompose(models,prior,id,previous.entropy);
  const r=previous.rankAction({hypotheses:d.per_model.map(m=>({predictions:{[id]:m.p}}))},{id,cost},prior);
  check(near(d.model_information_bits,r.expected_information_bits),"prior planner disagreement");
  return {...d,cost,information_per_cost:r.score};
 });
 const ranked=actions.slice().sort((a,b)=>b.information_per_cost-a.information_per_cost||a.action.localeCompare(b.action));
 const pair=actions.find(a=>a.action==="repeat"),ref=actions.find(a=>a.action==="reference");
 const same=(a,b)=>a.length===b.length&&a.every((v,i)=>near(v,b[i]));
 check(same(pair.per_model[1].p,pair.per_model[2].p)&&!same(ref.per_model[1].p,ref.per_model[2].p),"nonidentifiability control");
 const onlyAmbiguous=[models[1],models[2]],ambiguity=["single","repeat","reference"].map(action=>decompose(onlyAmbiguous,[.5,.5],action,previous.entropy));
 return {type:"CONSTRUCTED_FINITE_IDENTIFIABILITY_CONTROL_NOT_PHYSICAL_DATA",models,prior,actions,ranked:ranked.map(a=>({action:a.action,information_per_cost:a.information_per_cost})),selected:ranked[0].action,ambiguous_pair:ambiguity,conclusion:"repeat discriminates stable persistent variation from iid readings, but not iid process variation from iid sensor error; ideal simultaneous reference distinguishes the latter under declared model"};
}

function parseRail(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,Rail,travel"&&lines.length===18,"rail schema");
 const groups=new Map();
 for(const [i,l] of lines.entries()){const f=l.split(",");check(f.length===3&&f.every(x=>x.trim()!==""),"rail field");const [row,id,v]=f.map(Number);check(row===i+1&&Number.isInteger(id)&&id>=1&&id<=6&&Number.isFinite(v),"rail row");const a=groups.get(id)||[];a.push(v);groups.set(id,a);}
 check(groups.size===6&&[...groups.values()].every(a=>a.length===3),"rail balance");return [...groups.entries()].sort((a,b)=>a[0]-b[0]).map(([id,y])=>({id,y}));
}

function parseMachines(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,Worker,Machine,score"&&lines.length===54,"machine schema");
 const workers=new Map();
 for(const [i,l] of lines.entries()){const f=l.split(",");check(f.length===4&&f.every(x=>x.trim()!==""),"machine field");const row=Number(f[0]),id=Number(f[1]),m=f[2],v=Number(f[3]);check(row===i+1&&Number.isInteger(id)&&id>=1&&id<=6&&["A","B","C"].includes(m)&&Number.isFinite(v),"machine row");const g=workers.get(id)||{A:[],B:[],C:[]};g[m].push(v);workers.set(id,g);}
 check(workers.size===6&&[...workers.values()].every(g=>Object.values(g).every(a=>a.length===3)),"machine balance");return [...workers.entries()].sort((a,b)=>a[0]-b[0]).map(([id,y])=>({id,y}));
}

function oneWay(groups){
 const G=groups.length,r=groups[0].y.length;check(G>=2&&r>=2&&groups.every(g=>g.y.length===r&&g.y.every(Number.isFinite)),"one-way balance");
 const grand=mean(groups.flatMap(g=>g.y)),means=groups.map(g=>mean(g.y));
 const within=sum(groups.map((g,i)=>sum(g.y.map(v=>(v-means[i])**2)))),between=r*sum(means.map(v=>(v-grand)**2)),total=sum(groups.flatMap(g=>g.y.map(v=>(v-grand)**2)));
 check(near(within+between,total),"one-way SS identity");
 const msw=within/(G*(r-1)),msb=between/(G-1),raw=(msb-msw)/r,betweenComponent=Math.max(0,raw);
 return {groups:G,repeats:r,grand_mean:grand,ss:{within,between,total},descriptive_variance:{within:within/(G*r),between:between/(G*r),total:total/(G*r)},between_share:total?between/total:null,random_intercept_moments:{within:msw,between_unconstrained:raw,between_nonnegative:betweenComponent,boundary_clipped:raw<0}};
}

function twoWay(workers){
 const machines=["A","B","C"],G=workers.length,M=machines.length,r=workers[0].y.A.length;check(G>=2&&r>=2&&workers.every(w=>machines.every(m=>w.y[m].length===r&&w.y[m].every(Number.isFinite))),"two-way balance");
 const grand=mean(workers.flatMap(w=>machines.flatMap(m=>w.y[m]))),wm=workers.map(w=>mean(machines.flatMap(m=>w.y[m]))),mm=machines.map(m=>mean(workers.flatMap(w=>w.y[m]))),cell=workers.map(w=>machines.map(m=>mean(w.y[m])));
 const worker=M*r*sum(wm.map(v=>(v-grand)**2)),machine=G*r*sum(mm.map(v=>(v-grand)**2)),interaction=r*sum(cell.flatMap((row,i)=>row.map((v,j)=>(v-wm[i]-mm[j]+grand)**2))),within=sum(workers.flatMap((w,i)=>machines.map((m,j)=>sum(w.y[m].map(v=>(v-cell[i][j])**2))))),total=sum(workers.flatMap(w=>machines.flatMap(m=>w.y[m].map(v=>(v-grand)**2))));
 check(near(worker+machine+interaction+within,total),"two-way SS identity");
 const ss={worker,machine,interaction,within,total};
 return {workers:G,machines:M,repeats:r,grand_mean:grand,ss,shares:Object.fromEntries(["worker","machine","interaction","within"].map(k=>[k,total?ss[k]/total:null])),machine_means:Object.fromEntries(machines.map((m,i)=>[m,mm[i]]))};
}

function predictRepeat(train,prefix){
 check(prefix.length===2&&prefix.every(Number.isFinite),"repeat prefix");
 const a=oneWay(train),v=a.random_intercept_moments,local=mean(prefix),d=v.between_nonnegative+v.within/prefix.length;
 const weight=d===0?0:v.between_nonnegative/d;
 return {global:a.grand_mean,local,shrink:weight*local+(1-weight)*a.grand_mean,weight,train_components:v};
}

function evaluate(groups,machines=null){
 const rows=[];
 for(const test of groups){
  const train=groups.filter(g=>g.id!==test.id);
  for(const m of machines||[null]){
   const y=m===null?test.y:test.y[m],data=train.map(g=>({id:g.id,y:m===null?g.y:g.y[m]}));
   // Archive row order within a cell, not a claimed timestamp.
   const p=predictRepeat(data,y.slice(0,2));rows.push({id:test.id,machine:m,prefix:y.slice(0,2),target:y[2],p});
  }
 }
 const metrics=Object.fromEntries(["global","local","shrink"].map(k=>{const es=rows.map(r=>Math.abs(r.p[k]-r.target));return [k,{mae:mean(es),rmse:Math.sqrt(mean(es.map(e=>e*e)))}];}));
 return {heldout_cells:rows.length,distinct_heldout_groups:groups.length,metrics,rows,status:"DESCRIPTIVE_SMALL_GROUP_REPLAY_NOT_PROSPECTIVE"};
}

function tests(previous){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;};const throws=f=>{try{f();return false;}catch{return true;}};
 const H=previous.entropy;
 ok(near(H([.5,.5]),1));ok(JSON.stringify(kernel(0,0,"repeat"))==="[1,0,0,0]");ok(JSON.stringify(kernel(3,0,"reference"))==="[0,0,0,1]");
 ok(kernel(0,.5,"repeat").every(v=>v===.25));ok(throws(()=>kernel(4,0,"single")));ok(throws(()=>kernel(0,.6,"single")));
 const r=experiment(previous),single=r.actions[0],rep=r.actions[1],reference=r.actions[2];
 ok(near(single.model_information_bits,0));ok(near(single.total_bits,1));ok(near(single.measurement_bits,1/3));ok(near(single.process_information_bits,2/3));
 ok(near(rep.per_model[0].p[0],.5)&&near(rep.per_model[0].p[3],.5));ok(rep.per_model[0].p[1]===0);ok(rep.per_model[1].p.every(v=>v===.25));ok(rep.per_model[2].p.every(v=>v===.25));
 ok(near(r.ambiguous_pair[0].model_information_bits,0));ok(near(r.ambiguous_pair[1].model_information_bits,0));ok(r.ambiguous_pair[2].model_information_bits>0);ok(reference.model_information_bits>rep.model_information_bits);
 ok(r.actions.every(a=>near(a.total_bits,a.measurement_bits+a.process_information_bits+a.model_information_bits)));
 const g=[{id:1,y:[1,2,3]},{id:2,y:[4,5,6]}],a=oneWay(g);ok(near(a.ss.total,17.5));ok(near(a.ss.within,4));ok(near(a.ss.between,13.5));ok(near(a.random_intercept_moments.within,1));ok(near(a.random_intercept_moments.between_nonnegative,25/6));
 const equal=oneWay([{id:1,y:[1,2,3]},{id:2,y:[1,2,3]}]);ok(equal.random_intercept_moments.boundary_clipped&&equal.random_intercept_moments.between_nonnegative===0);
 const shifted=oneWay(g.map(z=>({...z,y:z.y.map(v=>v+100)})));ok(near(shifted.ss.total,a.ss.total)&&near(shifted.ss.between,a.ss.between));
 const q=[{id:1,y:{A:[1,1,1],B:[3,3,3],C:[5,5,5]}},{id:2,y:{A:[2,2,2],B:[4,4,4],C:[6,6,6]}}],tw=twoWay(q);
 ok(tw.ss.within===0&&near(tw.ss.interaction,0));ok(near(tw.ss.total,tw.ss.machine+tw.ss.worker));ok(near(sum(Object.values(tw.shares)),1));
 const p=predictRepeat(g,[7,8]);ok(p.shrink>=p.global&&p.shrink<=p.local&&p.weight>=0&&p.weight<=1);
 const identical=predictRepeat([{id:1,y:[2,2,2]},{id:2,y:[2,2,2]}],[2,2]);ok(identical.shrink===2&&identical.weight===0);
 const groups=g.concat({id:3,y:[7,8,9]}),before=evaluate(groups),changed=evaluate(groups.map(x=>x.id===3?{...x,y:[7,8,999]}:x));ok(JSON.stringify(before.rows.find(x=>x.id===3).p)===JSON.stringify(changed.rows.find(x=>x.id===3).p));
 ok(throws(()=>oneWay([{id:1,y:[1,2]}])));ok(throws(()=>parseRail("bad")));ok(throws(()=>parseMachines("bad")));
 return n;
}

function run(railCsv,machineCsv,previous){
 const r=parseRail(railCsv),m=parseMachines(machineCsv);
 return {status:"UNCERTAINTY_ATTRIBUTION_CONDITIONAL_ON_OBSERVATION_MODEL",tests:tests(previous),previous_checks:previous.tests(),synthetic:experiment(previous),rail:{measurements:18,variance:oneWay(r),replay:evaluate(r)},machines:{measurements:54,variance:twoWay(m),replay:evaluate(m,["A","B","C"])},decision_contract:{within_group_variation:"REPEATABILITY_LIMIT_NOT_PURE_INSTRUMENT_NOISE",between_group_variation:"OBSERVED_HETEROGENEITY_NOT_INTRINSIC_PHYSICAL_RANDOMNESS",model_information:"CONDITIONAL_ON_DECLARED_CATALOGUE_NOT_MODEL_ERROR",unidentified:"REQUEST_QUALIFIED_REFERENCE_OR_ABSTAIN"},physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};
}

const fs=require("node:fs"),crypto=require("node:crypto");
const previous=require("../observer-home-spin-escape-018/probabilistic_observer.js");
function pinned(p,sha){const b=fs.readFileSync(p);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")===sha,"input hash mismatch");return b.toString("utf8");}
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={checks:tests(previous),previous_checks:previous.tests()};}
 else if(cmd==="control"){check(args.length===0,"usage");out=experiment(previous);}
 else if(cmd==="benchmark"){check(args.length===2,"usage: benchmark Rail.csv Machines.csv");out=run(pinned(args[0],"8d695458b730b18c2865bd68fae594df49ea372b"),pinned(args[1],"856d5041a64c9472c0a4148fbc00613a8b7b5ad3"),previous);out.sources={rail:"8d695458b730b18c2865bd68fae594df49ea372b",machines:"856d5041a64c9472c0a4148fbc00613a8b7b5ad3"};out.parent="ec3dfb27869e9c5748941ff62c828ea088b8cc58";}
 else throw Error("usage: selftest | control | benchmark Rail.csv Machines.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("uncertainty observer: "+e.message);process.exitCode=2;}}
module.exports={kernel,decompose,experiment,oneWay,twoWay,predictRepeat,evaluate,tests,run};
