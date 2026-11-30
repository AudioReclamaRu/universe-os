// Node >=18, offline bounded scientific-cycle planner. No actuator, network or trading actions.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function mean(a){check(a.length>0,"empty mean");return a.reduce((s,v)=>s+v,0)/a.length;}

function validId(x){return typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x)&&!["__proto__","prototype","constructor"].includes(x);}

function validate(spec){
 check(spec&&spec.schema===1&&typeof spec.target==="string"&&spec.target.trim()&&Number.isSafeInteger(spec.budget)&&spec.budget>=0&&spec.budget<=100000,"contract");
 check(Array.isArray(spec.actions)&&spec.actions.length>0&&spec.actions.length<=100&&Array.isArray(spec.hypotheses)&&spec.hypotheses.length>=2&&spec.hypotheses.length<=100,"catalogue bounds");
 const actions=new Set(),ids=new Set();
 for(const a of spec.actions){check(validId(a.id)&&!actions.has(a.id)&&Number.isSafeInteger(a.cost)&&a.cost>0&&a.cost<=100000,"action");actions.add(a.id);}
 for(const h of spec.hypotheses){check(validId(h.id)&&!ids.has(h.id)&&h.predictions&&Object.keys(h.predictions).length===actions.size,"hypothesis");ids.add(h.id);
  for(const a of actions){const v=Object.prototype.hasOwnProperty.call(h.predictions,a)?h.predictions[a]:null;check(Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)&&v[0]<=v[1]&&v[1]<=v[2]&&v[2]-v[0]<Infinity,"prediction envelope");}
 }
 return true;
}

function contains(v,x){return x>=v[0]&&x<=v[2];}

function discrimination(live,a){
 const I=live.map(h=>h.predictions[a.id]),n=I.length,points=I.flatMap(v=>[v[0],v[2]]);
 const worst=Math.max(...points.map(x=>I.filter(v=>contains(v,x)).length));
 let total=0,disjoint=0;
 for(let i=0;i<n;i++){const u=I[i],width=u[2]-u[0];for(let j=0;j<n;j++){const v=I[j];total+=width===0?+contains(v,u[0]):Math.max(0,Math.min(u[2],v[2])-Math.max(u[0],v[0]))/width;if(j>i&&(u[2]<v[0]||v[2]<u[0]))disjoint++;}}
 const expected=Math.max(0,n-total/n);
 return {action:a.id,cost:a.cost,worst_survivors:worst,guaranteed_elimination:n-worst,disjoint_pairs:disjoint,expected_elimination:expected,score:expected/a.cost};
}

function next(spec,live,used,spent){
 if(!live.length)return {status:"MODEL_SET_CONTRADICTED"};
 if(live.length===1)return {status:"UNIQUE_WITHIN_DECLARED_CATALOGUE"};
 const feasible=spec.actions.filter(a=>!used.has(a.id)&&a.cost<=spec.budget-spent);
 if(!feasible.length)return {status:"BUDGET_EXHAUSTED_OR_NO_ACTION"};
 const ranked=feasible.map(a=>discrimination(live,a)).sort((a,b)=>b.score-a.score||b.guaranteed_elimination/b.cost-a.guaranteed_elimination/a.cost||(a.action<b.action?-1:a.action>b.action?1:0));
 if(ranked[0].score<=1e-12)return {status:"NO_DISCRIMINATING_ACTION",ranked};
 const chosen=ranked[0];
 return {status:"MEASUREMENT_REQUEST",action:chosen.action,cost:chosen.cost,ranked,predictions:live.map(h=>({hypothesis:h.id,interval:h.predictions[chosen.action]}))};
}

function replay(spec,ledger){
 validate(spec);check(Array.isArray(ledger)&&ledger.length<=spec.actions.length,"ledger");
 let live=spec.hypotheses.slice(),spent=0;const used=new Set(),trace=[];
 for(const o of ledger){
  const plan=next(spec,live,used,spent);
  check(plan.status==="MEASUREMENT_REQUEST"&&o&&o.action===plan.action,"unplanned or repeated measurement");
  check(o.state==="recorded"||o.state==="unknown","observation state");
  check(o.state==="recorded"?Number.isFinite(o.value):!Object.prototype.hasOwnProperty.call(o,"value"),"observation value");
  spent+=plan.cost;used.add(o.action);
  const old=live;
  if(o.state==="recorded")live=live.filter(h=>contains(h.predictions[o.action],o.value));
  trace.push({request:plan,observation:o,spent,retained:live.map(h=>h.id),excluded:old.filter(h=>!live.includes(h)).map(h=>h.id)});
 }
 return {scope:"BOUNDED_DECLARED_MODEL_EXPERIMENT",spent,remaining_budget:spec.budget-spent,survivors:live.map(h=>h.id),next:next(spec,live,used,spent),trace,physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};
}

function drive(spec,read){
 const ledger=[];
 for(;;){const state=replay(spec,ledger);if(state.next.status!=="MEASUREMENT_REQUEST")return {...state,ledger};
  const action=state.next.action,measurement=read(action);check(measurement&&["recorded","unknown"].includes(measurement.state),"invalid response");ledger.push({action,...measurement});}
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,Run,conc,density"&&lines.length===176,"source schema");
 const runs=new Map();
 for(const [i,l] of lines.entries()){const f=l.split(",");check(f.length===4&&f.every(x=>x.trim()!==""),"missing field");const [row,id,c,y]=f.map(Number);check(row===i+1&&Number.isSafeInteger(id)&&id>=1&&id<=11&&Number.isFinite(c)&&c>0&&Number.isFinite(y)&&y>=0,"invalid source row");
  const m=runs.get(id)||new Map(),ys=m.get(c)||[];ys.push(y);m.set(c,ys);runs.set(id,m);}
 const grid=[...runs.get(1).keys()].sort((a,b)=>a-b);
 check(runs.size===11&&grid.length===8,"source groups");
 return {grid,runs:[...runs.entries()].sort((a,b)=>a[0]-b[0]).map(([id,m])=>{check(m.size===8&&grid.every(c=>m.has(c)&&m.get(c).length===2),"replicate grid");return {id,y:grid.map(c=>mean(m.get(c)))};})};
}

function shape(kind,c,k,p){
 if(kind==="constant")return 0;
 if(kind==="linear")return c;
 if(kind==="log")return Math.log(c);
 if(kind==="sqrt")return Math.sqrt(c);
 if(kind==="saturation"||kind==="hill")return 1/(1+(k/c)**p);
 throw Error("unknown shape");
}

function fitCurve(kind,k,p,train,grid){
 const x=[],y=[];for(const r of train)for(let i=0;i<grid.length;i++){x.push(shape(kind,grid[i],k,p));y.push(r.y[i]);}
 const mx=mean(x),my=mean(y),den=x.reduce((s,v)=>s+(v-mx)**2,0),b=den?Math.max(0,x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0)/den):0,a=my-b*mx;
 const center=grid.map(c=>Math.max(0,a+b*shape(kind,c,k,p)));
 const mse=mean(train.flatMap(r=>r.y.map((v,i)=>(v-center[i])**2)));
 return {id:kind,k,p,a,b,center,mse};
}

function generate(train,grid){
 const K=Array.from({length:25},(_,i)=>grid[0]*(grid[grid.length-1]/grid[0])**(i/24));
 const forms=["constant","linear","log","sqrt","saturation","hill"],out=[];
 for(const kind of forms){
  const shapes=kind==="saturation"?K.map(k=>[k,1]):kind==="hill"?K.flatMap(k=>[.5,1.5,2,3].map(p=>[k,p])):[[1,1]];
  const fits=shapes.map(([k,p])=>fitCurve(kind,k,p,train,grid)).sort((a,b)=>a.mse-b.mse||a.k-b.k||a.p-b.p);
  out.push({...fits[0],grid_candidates:fits.length});
 }return out;
}

function calibrate(models,cal){
 return models.map(m=>({...m,radius:Math.max(...cal.flatMap(r=>r.y.map((v,i)=>Math.abs(v-m.center[i]))))+1e-12}));
}

function experimentContract(models,indices,budget){
 return {schema:1,target:"mean duplicate optical density at fixed concentration",budget,actions:indices.map(i=>({id:"c"+i,cost:1})),hypotheses:models.map(m=>({id:m.id,predictions:Object.fromEntries(indices.map(i=>["c"+i,[Math.max(0,m.center[i]-m.radius),m.center[i],m.center[i]+m.radius]]))}))};
}

function fixedRead(spec,ids,read){
 let live=spec.hypotheses.slice();for(const id of ids){const v=read(id);live=live.filter(h=>contains(h.predictions[id],v));}return live.map(h=>h.id);
}

function heldout(models,survivors,actual,indices){
 if(!survivors.length)return {n:0,abs_error:0,predictions:[]};
 const m=models.filter(x=>survivors.includes(x.id));
 const predictions=indices.map(i=>({i,p:mean(m.map(x=>x.center[i])),y:actual[i]}));
 return {n:predictions.length,abs_error:predictions.reduce((s,x)=>s+Math.abs(x.p-x.y),0),predictions};
}

function aggregate(rows){
 const n=rows.reduce((s,r)=>s+r.n,0),sum=rows.reduce((s,r)=>s+r.abs_error,0);
 return {covered:n,possible:4*rows.length,mae:n?sum/n:null};
}

function fixture(){
 const A=[{id:"a",cost:1},{id:"b",cost:1},{id:"c",cost:3}];
 return {schema:1,target:"constructed binary response",budget:2,actions:A,hypotheses:[0,1,2,3].map(i=>({id:"h"+i,predictions:{a:[i>>1,i>>1,i>>1],b:[i%2,i%2,i%2],c:[i,i,i]}}))};
}

function tests(){
 let n=0;const ok=v=>{check(v,"test "+(n+1));n++;};const throws=f=>{try{f();return false;}catch{return true;}};
 const f=fixture(),start=replay(f,[]);ok(validate(f));ok(start.next.action==="a");ok(start.next.ranked[0].guaranteed_elimination===2);ok(start.next.ranked[0].expected_elimination===2);
 const s=replay(f,[{action:"a",state:"recorded",value:1}]);ok(s.survivors.join()==="h2,h3");ok(s.next.action==="b");ok(s.spent===1);
 const end=drive(f,id=>({state:"recorded",value:id==="a"?1:0}));ok(end.survivors.join()==="h2"&&end.spent===2&&end.next.status==="UNIQUE_WITHIN_DECLARED_CATALOGUE");
 const u=replay(f,[{action:"a",state:"unknown"}]);ok(u.survivors.length===4&&u.spent===1);ok(u.next.action==="b");
 const c=replay(f,[{action:"a",state:"recorded",value:9}]);ok(c.next.status==="MODEL_SET_CONTRADICTED");ok(c.survivors.length===0);
 ok(throws(()=>replay(f,[{action:"b",state:"recorded",value:0}])));ok(throws(()=>replay(f,[{action:"a",state:"unknown",value:0}])));
 ok(throws(()=>replay(f,[{action:"a",state:"recorded",value:NaN}])));ok(throws(()=>replay(f,[{action:"a",state:"unknown"},{action:"a",state:"unknown"}])));
 ok(replay({...f,budget:0},[]).next.status==="BUDGET_EXHAUSTED_OR_NO_ACTION");
 const equal={...f,hypotheses:f.hypotheses.map(h=>({...h,predictions:{a:[0,0,0],b:[0,0,0],c:[0,0,0]}}))};ok(replay(equal,[]).next.status==="NO_DISCRIMINATING_ACTION");
 const boundary=[{predictions:{a:[0,.5,1]}},{predictions:{a:[1,1.5,2]}}];const d=discrimination(boundary,{id:"a",cost:1});ok(d.worst_survivors===2&&d.disjoint_pairs===0&&d.expected_elimination===1);ok(contains(boundary[0].predictions.a,1)&&contains(boundary[1].predictions.a,1));
 const ov=discrimination([{predictions:{a:[0,1,2]}},{predictions:{a:[1,2,3]}}],{id:"a",cost:2});ok(Math.abs(ov.expected_elimination-.5)<1e-12&&Math.abs(ov.score-.25)<1e-12);
 ok(throws(()=>validate({...f,hypotheses:[f.hypotheses[0],f.hypotheses[0]]})));ok(throws(()=>validate({...f,actions:[{id:"a",cost:-1}]})));
 const g=[1,2,3],rows=[{y:[3,5,7]},{y:[3,5,7]}],m=fitCurve("linear",1,1,rows,g);ok(m.a===1&&m.b===2&&m.mse===0);
 ok(calibrate([m],[{y:[3,6,7]}])[0].radius>1);ok(heldout([m],[],[3,5,7],[1]).n===0);ok(heldout([m],["linear"],[3,5,7],[1]).abs_error===0);
 ok(start.physical_admission==="NOT_AUTHORIZED"&&start.causal_admission==="NOT_AUTHORIZED");
 const constrained={...f,budget:1};ok(drive(constrained,()=>({state:"unknown"})).next.status==="BUDGET_EXHAUSTED_OR_NO_ACTION");
 ok(throws(()=>validate({...f,hypotheses:f.hypotheses.map(h=>({...h,predictions:{...h.predictions,a:[1,0,2]}}))})));
 return n;
}

function run(csv){
 const {grid,runs}=parse(csv),train=runs.filter(r=>[1,4,7,10].includes(r.id)),cal=runs.filter(r=>[2,5,8].includes(r.id)),test=runs.filter(r=>[3,6,9,11].includes(r.id));
 check(train.length===4&&cal.length===3&&test.length===4,"split");
 const models=calibrate(generate(train,grid),cal),best=models.reduce((a,b)=>b.mse<a.mse?b:a),all=models.map(m=>m.id),query=[0,2,4,6],hold=[1,3,5,7],spec=experimentContract(models,query,2),fixed=[];
 for(let i=0;i<query.length;i++)for(let j=i+1;j<query.length;j++)fixed.push(["c"+query[i],"c"+query[j]]);
 const cases=test.map(r=>{
  const read=id=>r.y[Number(id.slice(1))];
  const active=drive(spec,id=>({state:"recorded",value:read(id)}));
  const controls=fixed.map(ids=>({ids,survivors:fixedRead(spec,ids,read)}));
  return {run:r.id,active,holdout:{ensemble:heldout(models,all,r.y,hold),train_best:heldout(models,[best.id],r.y,hold),active:heldout(models,active.survivors,r.y,hold),fixed:controls.map(x=>({...x,...heldout(models,x.survivors,r.y,hold)}))}};
 });
 const fixedResults=fixed.map((ids,i)=>({ids,...aggregate(cases.map(c=>c.holdout.fixed[i]))}));
 const controls={exact:drive(fixture(),id=>({state:"recorded",value:id==="a"?1:0})),unknown:drive(fixture(),()=>({state:"unknown"})),outside:drive(fixture(),()=>({state:"recorded",value:9}))};
 return {status:"EXPLORATORY_ARCHIVE_INSUFFICIENT_INDEPENDENT_RUNS",tests:tests(),source_rows:176,distinct_assay_runs:11,grid,split:{train:train.map(r=>r.id),calibration:cal.map(r=>r.id),test:test.map(r=>r.id)},models,train_best:best.id,query_indices:query,holdout_indices:hold,contract:spec,summary:{active_requests:cases.reduce((s,c)=>s+c.active.ledger.length,0),active_cost:cases.reduce((s,c)=>s+c.active.spent,0),active_excluded:cases.reduce((s,c)=>s+all.length-c.active.survivors.length,0),terminal_statuses:cases.map(c=>({run:c.run,status:c.active.next.status,survivors:c.active.survivors,actions:c.active.ledger.map(o=>o.action)})),active:aggregate(cases.map(c=>c.holdout.active)),ensemble:aggregate(cases.map(c=>c.holdout.ensemble)),train_best:aggregate(cases.map(c=>c.holdout.train_best)),fixed:fixedResults},cases,controls,physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};
}

const fs=require("node:fs"),crypto=require("node:crypto");
const shared=require("../observer-home-spin-escape-016/observer_suite.js");
function load(path){const b=fs.readFileSync(path);check(b.length<=16*1024*1024,"oversized input");return b;}
function digest(spec){validate(spec);return crypto.createHash("sha256").update(shared.canonical(spec)).digest("hex");}
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={checks:tests(),previous_control_plane_checks:shared.selftest()};}
 else if(cmd==="plan"){
  check(args.length===1||args.length===2,"usage: plan contract.json [ledger.json]");
  const spec=JSON.parse(load(args[0]).toString("utf8")),hash=digest(spec);
  const ledger=args.length===2?JSON.parse(load(args[1]).toString("utf8")):{contract_sha256:hash,observations:[]};
  check(ledger.contract_sha256===hash,"contract digest mismatch");out={contract_sha256:hash,...replay(spec,ledger.observations)};
 }else if(cmd==="benchmark"){
  check(args.length===1,"usage: benchmark DNase.csv");const b=load(args[0]);
  check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="9ae0d74df7dba586c90ce25f5f7f50aa45c26c3c","archive mismatch");
  out=run(b.toString("utf8"));out.source_git_blob="9ae0d74df7dba586c90ce25f5f7f50aa45c26c3c";out.parent="ebf489bf469e20ebffc99ef77e32b54f29ef3dd3";out.previous_control_plane_checks=shared.selftest();
 }else throw Error("usage: selftest | plan contract.json [ledger.json] | benchmark DNase.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("scientific cycle: "+e.message);process.exitCode=2;}}
module.exports={validate,discrimination,next,replay,drive,generate,calibrate,experimentContract,tests,run};
