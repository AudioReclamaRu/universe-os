// Node >=18, offline additive cycle-defect audit, not a physical curvature sensor.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,x)=>s+x,0);}

function mean(a){check(a.length>0,"empty mean");return sum(a)/a.length;}

function near(a,b,t=1e-10){return Math.abs(a-b)<=t*Math.max(1,Math.abs(a),Math.abs(b));}

function add(a,b){return a.map((v,i)=>v+b[i]);}

function sub(a,b){return a.map((v,i)=>v-b[i]);}

function scale(a,k){return a.map(v=>v*k);}

function dot(a,b){return sum(a.map((v,i)=>v*b[i]));}

function sq(a){return dot(a,a);}

function norm(a){return Math.sqrt(sq(a));}

function zero(d){return Array(d).fill(0);}

function canonicalGraph(ids,edges){
 check(Array.isArray(ids)&&ids.length>=2&&ids.length<=100&&ids.every(x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x)&&!["__proto__","constructor","prototype"].includes(x))&&new Set(ids).size===ids.length,"invalid observers");
 check(Array.isArray(edges)&&edges.length<=ids.length*(ids.length-1)/2,"invalid edges");
 const d=edges.length&&Array.isArray(edges[0].delta)?edges[0].delta.length:0;
 check(!edges.length||d>=1&&d<=32,"invalid dimension");
 const seen=new Set(),out=[];
 for(const e of edges){
  check(e&&ids.includes(e.a)&&ids.includes(e.b)&&e.a!==e.b&&Number.isSafeInteger(e.weight)&&e.weight>0&&e.weight<=100000&&Array.isArray(e.delta)&&e.delta.length===d&&e.delta.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e9),"edge contract");
  check(e.error_bound===undefined||Number.isFinite(e.error_bound)&&e.error_bound>=0&&e.error_bound<=1e9,"error bound");
  const flip=e.a>e.b,a=flip?e.b:e.a,b=flip?e.a:e.b,key=a+":"+b;check(!seen.has(key),"duplicate edge");seen.add(key);
  out.push({a,b,key,weight:e.weight,delta:scale(e.delta,flip?-1:1),error_bound:e.error_bound??null});
 }
 return {ids:ids.slice().sort(),edges:out.sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0),d};
}

function basis(g){
 const parent=new Map(g.ids.map(id=>[id,id])),adj=new Map(g.ids.map(id=>[id,[]])),chords=[],tree=[];
 function root(v){while(parent.get(v)!==v)v=parent.get(v);return v;}
 for(const e of g.edges){const a=root(e.a),b=root(e.b);if(a===b){chords.push(e);continue;}parent.set(b,a);tree.push(e.key);adj.get(e.a).push({to:e.b,key:e.key,sign:1});adj.get(e.b).push({to:e.a,key:e.key,sign:-1});}
 const components=new Set(g.ids.map(root)).size,by=new Map(g.edges.map(e=>[e.key,e]));
 const cycles=chords.map(e=>{
  const q=[{node:e.a,path:[]}],seen=new Set([e.a]);let path=null;
  while(q.length){const v=q.shift();if(v.node===e.b){path=v.path;break;}for(const w of adj.get(v.node)){if(seen.has(w.to))continue;seen.add(w.to);q.push({node:w.to,path:v.path.concat({key:w.key,sign:w.sign})});}}
  check(path!==null,"tree path missing");
  const steps=path.concat({key:e.key,sign:-1}),closure=steps.reduce((s,x)=>add(s,scale(by.get(x.key).delta,x.sign)),zero(g.d));
  const bounds=steps.map(x=>by.get(x.key).error_bound),bound=bounds.some(x=>x===null)?null:sum(bounds),magnitude=norm(closure);
  const witness=bound===null?null:closure.some(v=>Math.abs(v)>bound+1e-9*Math.max(1,bound,Math.abs(v)));
  return {chord:e.key,steps,closure,norm:magnitude,declared_coordinate_error_sum:bound,bound_violation:witness};
 });
 check(cycles.length===g.edges.length-g.ids.length+components,"cycle dimension");
 return {components,tree_edges:tree,dimension:cycles.length,cycles,max_closure:cycles.length?Math.max(...cycles.map(c=>c.norm)):null,mean_closure:cycles.length?mean(cycles.map(c=>c.norm)):null,bound_violation_count:cycles.filter(c=>c.bound_violation===true).length};
}

function graphAudit(ids,edges,previous){
 const g=canonicalGraph(ids,edges),b=basis(g);
 if(b.components!==1)return {status:"DISCONNECTED_GLOBAL_FIT_NOT_IDENTIFIED",cycle_basis:b,projection:null};
 const f=previous.sync(g.ids,g.edges);check(f.offsets!==null,"connected fit missing");
 const rows=g.edges.map(e=>{const grad=sub(f.offsets[e.b],f.offsets[e.a]),r=sub(e.delta,grad);return {...e,gradient:grad,residual:r};});
 const total=sum(rows.map(e=>e.weight*sq(e.delta))),gradient=sum(rows.map(e=>e.weight*sq(e.gradient))),residual=sum(rows.map(e=>e.weight*sq(e.residual))),cross=sum(rows.map(e=>e.weight*dot(e.gradient,e.residual)));
 const div=new Map(g.ids.map(id=>[id,zero(g.d)]));
 for(const e of rows){div.set(e.a,sub(div.get(e.a),scale(e.residual,e.weight)));div.set(e.b,add(div.get(e.b),scale(e.residual,e.weight)));}
 const max_div=Math.max(...[...div.values()].map(norm)),factor=Math.max(1,total);
 check(Math.abs(total-gradient-residual)<=1e-9*factor&&Math.abs(cross)<=1e-9*factor&&max_div<=1e-8*Math.max(1,Math.sqrt(total))*Math.max(1,sum(rows.map(e=>e.weight))),"projection identity");
 const lookup=new Map(rows.map(e=>[e.key,e]));
 for(const c of b.cycles){const r=c.steps.reduce((s,x)=>add(s,scale(lookup.get(x.key).residual,x.sign)),zero(g.d));check(norm(sub(r,c.closure))<=1e-8*Math.max(1,norm(c.closure),Math.sqrt(total)),"circulation not preserved");}
 return {status:b.dimension===0?"TREE_NO_CYCLE_EVIDENCE":"CONNECTED_CYCLE_AUDIT",cycle_basis:b,projection:{total_energy:total,gradient_energy:gradient,residual_energy:residual,residual_share:total?residual/total:null,weighted_residual_rmse:Math.sqrt(residual/sum(rows.map(e=>e.weight))),cross,max_weighted_divergence:max_div,rows}};
}

function controls(previous){
 const ids=["A","B","C","D"],p={A:[0,0],B:[1,2],C:[4,0],D:[3,5]},links=[["A","B"],["B","C"],["C","D"],["A","D"]];
 const es=links.map(([a,b])=>({a,b,weight:1,delta:sub(p[b],p[a]),error_bound:.1}));
 const consistent=graphAudit(ids,es,previous),bad=es.map(e=>e.a==="A"&&e.b==="D"?{...e,delta:add(e.delta,[1,0])}:e),inconsistent=graphAudit(ids,bad,previous);
 const loose=graphAudit(ids,bad.map(e=>({...e,error_bound:.5})),previous),unbounded=graphAudit(ids,bad.map(({error_bound,...e})=>e),previous);
 const tree=graphAudit(ids,bad.filter(e=>!(e.a==="B"&&e.b==="C")),previous);
 const disconnected=graphAudit(ids,bad.filter(e=>e.a!=="D"&&e.b!=="D"),previous);
 const gauge={A:[8,-1],B:[-2,7],C:[5,9],D:[0,3]};
 const shifted=graphAudit(ids,bad.map(e=>({...e,delta:add(e.delta,sub(gauge[e.b],gauge[e.a]))})),previous);
 const reversed=graphAudit(ids.slice().reverse(),bad.slice().reverse().map(e=>({...e,a:e.b,b:e.a,delta:scale(e.delta,-1)})),previous);
 const compact=r=>({status:r.status,dimension:r.cycle_basis.dimension,max_closure:r.cycle_basis.max_closure,bound_violation_count:r.cycle_basis.bound_violation_count,residual_energy:r.projection?.residual_energy??null,cycles:r.cycle_basis.cycles});
 return {type:"CONSTRUCTED_CLASSICAL_GRAPH_CONTROLS",consistent:compact(consistent),inconsistent:compact(inconsistent),loose_bounds:compact(loose),unbounded:compact(unbounded),tree:compact(tree),disconnected:compact(disconnected),gauge_shift:compact(shifted),orientation_reverse:compact(reversed)};
}

function parse(csv,previous){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,ear,obs,ys,yt,ws,wt"&&lines.length===59,"source schema");
 const obs=Array.from({length:15},(_,i)=>"Obs"+String(i+1).padStart(2,"0")),ears=["Ear08","Ear09","Ear10","Ear11"],by=new Map();
 for(const [i,l] of lines.entries()){const f=l.split(",");check(f.length===7&&f.every(x=>x.trim()!==""),"field");const [row,ear,o,...raw]=f,c=raw.map(Number);check(Number(row)===i+1&&ears.includes(ear)&&obs.includes(o)&&c.every(v=>Number.isSafeInteger(v)&&v>0),"row");const k=ear+":"+o;check(!by.has(k),"duplicate");by.set(k,previous.clr(c));}
 const missing=ears.flatMap(e=>obs.filter(o=>!by.has(e+":"+o)).map(o=>({ear:e,observer:o,state:"UNKNOWN"})));
 check(missing.length===1&&missing[0].ear==="Ear11"&&missing[0].observer==="Obs15","unexpected missingness");
 return {ids:obs.filter(o=>ears.every(e=>by.has(e+":"+o))),ears,by,missing};
}

function ring(ids){
 const edges=[];
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const d=j-i;if(Math.min(d,ids.length-d)<=2)edges.push({a:ids[i],b:ids[j],context:(i+j)%2});}
 return edges;
}

function field(data,links,earPair,mode){
 const read=(e,o)=>{const v=data.by.get(e+":"+o);check(v!==undefined,"unknown cannot be imputed");return v;};
 return links.map(l=>{
  const diff=e=>sub(read(e,l.b),read(e,l.a));
  const delta=mode==="mean"?scale(add(diff(earPair[0]),diff(earPair[1])),.5):diff(earPair[mode==="swap"?1-l.context:mode==="mixed"?l.context:mode==="first"?0:1]);
  return {a:l.a,b:l.b,weight:1,delta};
 });
}

function compareResidual(train,test){
 const a=train.projection.rows,b=test.projection.rows;check(a.length===b.length&&a.every((e,i)=>e.key===b[i].key),"edge alignment");
 const target=b.map(e=>e.residual),p=a.map(e=>e.residual),cross=sum(p.map((v,i)=>dot(v,target[i]))),a2=sum(p.map(sq)),b2=sum(target.map(sq)),n=a.length;
 const rmse=pred=>Math.sqrt(sum(pred.map((v,i)=>sq(sub(v,target[i]))))/n);
 return {edges:n,zero_residual_baseline_rmse:Math.sqrt(b2/n),persist_training_residual_rmse:rmse(p),negative_training_residual_rmse:rmse(p.map(v=>scale(v,-1))),cosine:a2&&b2?cross/Math.sqrt(a2*b2):null,train_residual_energy:a2,test_residual_energy:b2};
}

function archiveAudit(csv,previous){
 const data=parse(csv,previous),links=ring(data.ids);
 const old=previous.audit(csv),oldAudit=graphAudit(Array.from({length:15},(_,i)=>"Obs"+String(i+1).padStart(2,"0")),old.sparse_edges,previous);
 const allMatched=data.ears.map(e=>({ear:e,...graphAudit(data.ids,field(data,links,[e,e],"first"),previous)}));
 const splits=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]].map(([a,b],idx)=>{
  const train=a.map(i=>data.ears[i]),test=b.map(i=>data.ears[i]),get=(pair,mode)=>graphAudit(data.ids,field(data,links,pair,mode),previous);
  const t=get(train,"mixed"),h=get(test,"mixed"),swap=get(test,"swap"),balanced=get(test,"mean");
  const max_swap=Math.max(...h.projection.rows.map((e,i)=>norm(add(e.residual,swap.projection.rows[i].residual))));
  check(max_swap<1e-9&&balanced.projection.weighted_residual_rmse<1e-9,"context identity");
  return {role:idx===0?"PRIMARY_FIXED_SPLIT":"DEPENDENT_SENSITIVITY_ONLY",train,test,train_graph:t,test_graph:h,swapped_test_graph:swap,balanced_test_graph:balanced,swap_residual_sign_error:max_swap,prediction:compareResidual(t,h)};
 });
 return {status:"ARCHIVAL_CONTEXT_MIXING_NOT_IDENTIFIED_PHYSICAL_PATH_DEPENDENCE",source_rows:59,common_observers:data.ids,excluded_for_complete_context_comparison:["Obs15"],unknown:data.missing,graph_edges:links,prior_022_sparse_audit:oldAudit,matched_contexts:allMatched,splits,scientific_admission:"NOT_ESTABLISHED"};
}

function tests(previous){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;};const throws=f=>{try{f();return false;}catch{return true;}};
 const c=controls(previous);ok(c.consistent.dimension===1);ok(c.consistent.max_closure<1e-10);ok(c.inconsistent.dimension===1&&near(c.inconsistent.max_closure,1));ok(c.inconsistent.bound_violation_count===1);ok(near(c.inconsistent.residual_energy,.25));ok(c.loose_bounds.bound_violation_count===0);ok(c.unbounded.cycles[0].bound_violation===null);
 ok(c.tree.dimension===0&&c.tree.status==="TREE_NO_CYCLE_EVIDENCE"&&c.tree.max_closure===null);ok(c.disconnected.status==="DISCONNECTED_GLOBAL_FIT_NOT_IDENTIFIED");ok(near(c.gauge_shift.residual_energy,c.inconsistent.residual_energy));ok(near(c.gauge_shift.max_closure,c.inconsistent.max_closure));ok(near(c.orientation_reverse.residual_energy,c.inconsistent.residual_energy));ok(near(c.orientation_reverse.max_closure,c.inconsistent.max_closure));
 const e={a:"a",b:"b",weight:1,delta:[1]};ok(throws(()=>canonicalGraph(["a","b"],[e,{...e,a:"b",b:"a"}])));ok(throws(()=>canonicalGraph(["a","b"],[{...e,error_bound:-1}])));ok(throws(()=>canonicalGraph(["a","b"],[{...e,delta:[NaN]}])));ok(throws(()=>canonicalGraph(["a","b"],[{...e,weight:0}])));ok(throws(()=>canonicalGraph(["a","a"],[])));
 const iso=graphAudit(["a","b"],[],previous);ok(iso.cycle_basis.components===2&&iso.cycle_basis.dimension===0&&iso.projection===null);
 const fixture=[{a:"a",b:"b",weight:2,delta:[1]},{a:"b",b:"c",weight:3,delta:[2]},{a:"a",b:"c",weight:4,delta:[4]}],q=graphAudit(["a","b","c"],fixture,previous);
 ok(q.cycle_basis.dimension===1&&near(q.cycle_basis.max_closure,1));ok(q.projection.residual_energy>0&&near(q.projection.total_energy,q.projection.gradient_energy+q.projection.residual_energy));ok(near(q.projection.cross,0));ok(q.projection.max_weighted_divergence<1e-10);
 const r=compareResidual(q,q);ok(r.persist_training_residual_rmse===0&&near(r.cosine,1));ok(r.zero_residual_baseline_rmse>0);ok(near(r.negative_training_residual_rmse,2*r.zero_residual_baseline_rmse));
 ok(ring(Array.from({length:14},(_,i)=>String(i))).length===28);ok(throws(()=>parse("bad",previous)));
 return n;
}

function run(csv,previous){
 return {status:"CYCLE_DEFECT_AUDIT_WITH_CONTEXT_CONTROLS",tests:tests(previous),previous_checks:previous.tests(),control:controls(previous),archive:archiveAudit(csv,previous),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED",absolute_reference:"NOT_IDENTIFIED"};
}

const fs=require("node:fs"),crypto=require("node:crypto");
const previous=require("../observer-home-spin-escape-022/shared_world.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={checks:tests(previous),previous_checks:previous.tests()};}
 else if(cmd==="control"){check(args.length===0,"usage");out=controls(previous);}
 else if(cmd==="audit"){check(args.length===1,"usage: audit graph.json");const b=fs.readFileSync(args[0]);check(b.length<=16*1024*1024,"oversized graph");const g=JSON.parse(b.toString("utf8"));out=graphAudit(g.observers,g.edges,previous);}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark pearl.kernels.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="a2bc568a823281e9a226ff23c331ea765005ae10","source identity");out=run(b.toString("utf8"),previous);out.source_git_blob="a2bc568a823281e9a226ff23c331ea765005ae10";out.parent="cf74e1b2d8aa8555e83026b04ee91d7af624be1d";}
 else throw Error("usage: selftest | control | audit graph.json | benchmark pearl.kernels.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("cycle observer: "+e.message);process.exitCode=2;}}
module.exports={canonicalGraph,basis,graphAudit,controls,archiveAudit,tests,run};
