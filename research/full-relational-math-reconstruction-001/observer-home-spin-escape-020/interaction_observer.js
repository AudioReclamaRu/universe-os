// Node >=18, offline joint action/reading/transition model. No actuator, network or trading.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function mean(a){check(a.length>0,"empty sample");return sum(a)/a.length;}

function near(a,b,t=1e-10){return Math.abs(a-b)<=t*Math.max(1,Math.abs(a),Math.abs(b));}

function pmf(p,n){check(Array.isArray(p)&&p.length===n&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&near(sum(p),1,1e-12),"invalid distribution");return p;}

function norm(p){const z=sum(p);check(Number.isFinite(z)&&z>0,"zero/nonfinite probability");return p.map(x=>x/z);}

function validate(s){
 check(s&&s.schema===1&&typeof s.target==="string"&&s.target.trim()&&s.missingness==="IGNORABLE_CONDITIONAL_ON_EXECUTED_ACTION"&&Number.isSafeInteger(s.budget)&&s.budget>=0&&s.budget<=100000&&Number.isFinite(s.max_expected_label_change)&&s.max_expected_label_change>=0&&s.max_expected_label_change<=1,"contract");
 const labels=a=>Array.isArray(a)&&a.length>=2&&a.length<=16&&a.every(x=>typeof x==="string"&&x.length>0)&&new Set(a).size===a.length;
 check(labels(s.states)&&labels(s.outcomes),"labels");
 const n=s.states.length,m=s.outcomes.length;pmf(s.prior,n);
 check(Array.isArray(s.actions)&&s.actions.length>=1&&s.actions.length<=32,"actions");
 const ids=new Set();
 for(const a of s.actions){check(typeof a.id==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(a.id)&&!ids.has(a.id)&&Number.isSafeInteger(a.cost)&&a.cost>0&&a.cost<=100000,"action");ids.add(a.id);check(Array.isArray(a.kernel)&&a.kernel.length===n,"kernel shape");for(const row of a.kernel){check(Array.isArray(row)&&row.length===m&&row.every(y=>Array.isArray(y)&&y.length===n),"kernel shape");pmf(row.flat(),m*n);}}
 return true;
}

function statistics(s,a,b,H){
 const n=s.states.length,m=s.outcomes.length;pmf(b,n);
 const before=Array.from({length:n},()=>Array(m).fill(0)),after=Array.from({length:n},()=>Array(m).fill(0));let change=0;
 for(let x=0;x<n;x++)for(let y=0;y<m;y++)for(let xp=0;xp<n;xp++){const p=b[x]*a.kernel[x][y][xp];before[x][y]+=p;after[xp][y]+=p;if(x!==xp)change+=p;}
 const py=norm(Array.from({length:m},(_,y)=>sum(before.map(r=>r[y])))),post=norm(after.map(sum));
 const info=(joint,p)=>{const conditional=sum(py.map((v,y)=>v===0?0:v*H(norm(joint.map(r=>r[y])))));const d=H(p)-conditional;check(d>=-1e-10,"invalid information");return Math.max(0,d);};
 const preInfo=info(before,b),postInfo=info(after,post);check(change>=0&&change<=1+1e-12,"change probability");
 return {action:a.id,cost:a.cost,reading:py,unconditioned_next:post,pre_information_bits:preInfo,post_information_bits:postInfo,expected_label_change:Math.min(1,change),score:preInfo/a.cost};
}

function transition(s,a,b,o,H){
 const stats=statistics(s,a,b,H);
 if(o.state==="unknown_reading")return {status:"UPDATED_TRANSITION_WITHOUT_READING",posterior:stats.unconditioned_next,probability:null,stats};
 check(o.state==="recorded"&&Number.isSafeInteger(o.outcome)&&o.outcome>=0&&o.outcome<s.outcomes.length,"reading");
 const y=o.outcome,n=s.states.length,next=Array.from({length:n},(_,xp)=>sum(b.map((v,x)=>v*a.kernel[x][y][xp]))),p=sum(next);
 if(p===0)return {status:"ZERO_LIKELIHOOD_IN_DECLARED_KERNEL",posterior:null,probability:0,stats};
 return {status:"UPDATED_JOINT_KERNEL",posterior:norm(next),probability:p,stats};
}

function plan(s,b,used,spent,blocked,H){
 if(blocked)return {status:blocked};
 const feasible=s.actions.filter(a=>!used.has(a.id)&&a.cost<=s.budget-spent);
 if(!feasible.length)return {status:"BUDGET_EXHAUSTED_OR_NO_ACTION"};
 const ranked=feasible.map(a=>statistics(s,a,b,H)).sort((a,b)=>b.score-a.score||a.expected_label_change-b.expected_label_change||(a.action<b.action?-1:a.action>b.action?1:0));
 const eligible=ranked.filter(x=>x.expected_label_change<=s.max_expected_label_change+1e-12);
 if(!eligible.length)return {status:"NO_ACTION_WITHIN_DECLARED_CHANGE_LIMIT",ranked};
 if(eligible[0].score<=1e-12)return {status:"NO_POSITIVE_PRESTATE_INFORMATION_GAIN",ranked};
 return {status:"MEASUREMENT_REQUEST",action:eligible[0].action,cost:eligible[0].cost,ranked,chosen:eligible[0]};
}

function replay(s,ledger,H){
 validate(s);check(Array.isArray(ledger)&&ledger.length<=s.actions.length,"ledger");
 let b=s.prior.slice(),spent=0,blocked=null;const used=new Set(),trace=[];
 for(const o of ledger){
  const request=plan(s,b,used,spent,blocked,H);check(request.status==="MEASUREMENT_REQUEST"&&o&&o.action===request.action,"unplanned or repeated action");
  check(["recorded","unknown_reading","execution_unknown"].includes(o.state),"observation state");
  check(o.state==="recorded"?Number.isSafeInteger(o.outcome)&&o.outcome>=0&&o.outcome<s.outcomes.length:!Object.prototype.hasOwnProperty.call(o,"outcome"),"observation outcome");
  spent+=request.cost;used.add(o.action);
  if(o.state==="execution_unknown"){blocked="BLOCKED_EXECUTION_UNCONFIRMED";b=null;trace.push({request,observation:o,budget_reserved:spent,posterior:null,status:blocked});continue;}
  const a=s.actions.find(a=>a.id===o.action),result=transition(s,a,b,o,H);b=result.posterior;if(b===null)blocked=result.status;
  trace.push({request,observation:o,budget_reserved:spent,...result});
 }
 return {scope:"BOUNDED_ACTION_OBSERVATION_MODEL",budget_reserved:spent,remaining_budget:s.budget-spent,posterior_current:b,next:plan(s,b,used,spent,blocked,H),trace,physical_admission:"NOT_AUTHORIZED",actuator_admission:"NOT_AUTHORIZED"};
}

function fixture(){
 return {schema:1,target:"constructed binary state; change is label inequality, not physical harm",states:["zero","one"],outcomes:["zero","one"],prior:[.5,.5],budget:2,max_expected_label_change:.1,missingness:"IGNORABLE_CONDITIONAL_ON_EXECUTED_ACTION",actions:[
 {id:"passive",cost:1,kernel:[[[.75,0],[.25,0]],[[0,.25],[0,.75]]]},
 {id:"read_reset",cost:1,kernel:[[[1,0],[0,0]],[[0,0],[1,0]]]},
 {id:"read_flip",cost:1,kernel:[[[0,1],[0,0]],[[0,0],[1,0]]]},
 {id:"blind_reset",cost:1,kernel:[[[1,0],[0,0]],[[1,0],[0,0]]]}]};
}

function controls(H){
 const s=fixture();validate(s);const stats=s.actions.map(a=>statistics(s,a,s.prior,H)),get=id=>s.actions.find(a=>a.id===id);
 const passiveFirst=transition(s,get("passive"),s.prior,{state:"unknown_reading"},H),resetFirst=transition(s,get("read_reset"),s.prior,{state:"unknown_reading"},H);
 const resetThenPassive=transition(s,get("passive"),resetFirst.posterior,{state:"unknown_reading"},H),passiveThenReset=transition(s,get("read_reset"),passiveFirst.posterior,{state:"unknown_reading"},H);
 return {type:"CONSTRUCTED_CLASSICAL_JOINT_KERNEL_CONTROL",stats,constrained_choice:replay(s,[],H).next.action,unconstrained_choice:replay({...s,max_expected_label_change:1},[],H).next.action,reset_reading_one:transition(s,get("read_reset"),s.prior,{state:"recorded",outcome:1},H),order:{passive_then_reset:{first:passiveFirst.stats.reading,second:passiveThenReset.stats.reading,final:passiveThenReset.posterior},reset_then_passive:{first:resetFirst.stats.reading,second:resetThenPassive.stats.reading,final:resetThenPassive.posterior}},unknown_reading:replay({...s,actions:[get("read_reset")],max_expected_label_change:1},[{action:"read_reset",state:"unknown_reading"}],H),unknown_execution:replay(s,[{action:"passive",state:"execution_unknown"}],H)};
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,Wafer,Site,voltage,current"&&lines.length===400,"source schema");
 const voltages=[.8,1.2,1.6,2,2.4],groups=new Map();
 for(const [i,l] of lines.entries()){const f=l.split(",");check(f.length===5&&f.every(x=>x.trim()!==""),"missing field");const [row,w,s,v,y]=f.map(Number);check(row===i+1&&Number.isSafeInteger(w)&&w>=1&&w<=10&&Number.isSafeInteger(s)&&s>=1&&s<=8&&voltages.includes(v)&&Number.isFinite(y)&&y>=0,"source row");const key=w+":"+s,g=groups.get(key)||{wafer:w,site:s,values:{}};check(!(v in g.values),"duplicate voltage");g.values[v]=y;groups.set(key,g);}
 check(groups.size===80&&[...groups.values()].every(g=>voltages.every(v=>v in g.values)),"incomplete grid");
 return {voltages,cells:[...groups.values()].map(g=>({wafer:g.wafer,site:g.site,y:voltages.map(v=>g.values[v])}))};
}

function trainCurve(cells){
 check(cells.length>0&&cells.every(c=>c.y.length===5),"training cells");
 const curve=Array.from({length:5},(_,i)=>mean(cells.map(c=>c.y[i])));
 return {curve,pool:mean(curve.slice(2)),n:cells.length};
}

function forecasts(m,prefix,voltages){
 check(prefix.length===2&&prefix.every(Number.isFinite)&&m.curve[1]!==m.curve[0],"prefix or calibration");
 const delta=mean(prefix.map((v,i)=>v-m.curve[i])),scale=(prefix[1]-prefix[0])/(m.curve[1]-m.curve[0]),intercept=prefix[0]-scale*m.curve[0],localSlope=(prefix[1]-prefix[0])/(voltages[1]-voltages[0]);
 return Object.fromEntries(voltages.slice(2).map((v,j)=>{const i=j+2;return [v,{blind_train_pool:m.pool,blind_last:prefix[1],conditioned_population:m.curve[i],conditioned_offset:m.curve[i]+delta,conditioned_affine:intercept+scale*m.curve[i],local_linear:prefix[1]+localSlope*(v-voltages[1]),wrong_voltage_offset:m.curve[4-j]+delta}];}));
}

function auditArchive(csv){
 const {voltages,cells}=parse(csv),train=cells.filter(c=>c.wafer<=6),test=cells.filter(c=>c.wafer>6),m=trainCurve(train);check(train.length===48&&test.length===32,"split");
 const rows=test.flatMap(c=>{const p=forecasts(m,c.y.slice(0,2),voltages);return voltages.slice(2).map((v,j)=>({wafer:c.wafer,site:c.site,voltage:v,target:c.y[j+2],pred:p[v]}));});
 const names=Object.keys(rows[0].pred),metric=rs=>Object.fromEntries(names.map(k=>[k,{mae:mean(rs.map(r=>Math.abs(r.pred[k]-r.target))),rmse:Math.sqrt(mean(rs.map(r=>(r.pred[k]-r.target)**2)))}]));
 const differences=cells.map(c=>c.y[4]-c.y[0]);
 return {scope:"ARCHIVED_CONTROLLED_INPUT_RESPONSE_NOT_MEASUREMENT_BACKACTION",source_rows:400,wafer_count:10,sites_per_wafer:8,voltages,train_wafers:[1,2,3,4,5,6],test_wafers:[7,8,9,10],train_cells:train.length,test_cells:test.length,heldout_outcomes:rows.length,model:m,descriptive:{monotone_cells:cells.filter(c=>c.y.slice(1).every((v,i)=>v>c.y[i])).length,mean_endpoint_difference:mean(differences),min_endpoint_difference:Math.min(...differences),max_endpoint_difference:Math.max(...differences)},metrics:metric(rows),by_wafer:[7,8,9,10].map(w=>({wafer:w,metrics:metric(rows.filter(r=>r.wafer===w))})),rows,status:"DESCRIPTIVE_HELDOUT_FOUR_WAFERS_NO_CAUSAL_BACKACTION_CLAIM"};
}

function tests(H){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;};const throws=f=>{try{f();return false;}catch{return true;}};
 const s=fixture(),a=s.actions;ok(validate(s));ok(throws(()=>validate({...s,budget:-1})));ok(throws(()=>validate({...s,missingness:"UNKNOWN"})));
 ok(throws(()=>validate({...s,actions:[{...a[0],kernel:[[[1,0],[1,0]],a[0].kernel[1]]}]})));
 const c=controls(H),p=c.stats[0],r=c.stats[1],f=c.stats[2],b=c.stats[3];
 ok(near(p.pre_information_bits,1-H([.75,.25])));ok(near(p.pre_information_bits,p.post_information_bits));ok(p.expected_label_change===0);
 ok(near(r.pre_information_bits,1)&&r.post_information_bits===0);ok(near(r.expected_label_change,.5));ok(f.expected_label_change===1&&near(f.post_information_bits,1));
 ok(b.pre_information_bits===0&&b.post_information_bits===0&&near(b.expected_label_change,.5));
 ok(c.constrained_choice==="passive");ok(c.unconstrained_choice==="read_reset");
 ok(c.reset_reading_one.posterior.join()==="1,0");ok(c.reset_reading_one.probability===.5);ok(c.unknown_reading.posterior_current.join()==="1,0");
 ok(c.unknown_execution.posterior_current===null&&c.unknown_execution.next.status==="BLOCKED_EXECUTION_UNCONFIRMED");
 ok(c.order.passive_then_reset.second.join()==="0.5,0.5");ok(c.order.reset_then_passive.second.join()==="0.75,0.25");
 ok(throws(()=>replay(s,[{action:"read_reset",state:"recorded",outcome:0}],H)));ok(throws(()=>replay(s,[{action:"passive",state:"unknown_reading",outcome:0}],H)));
 ok(throws(()=>replay(s,[{action:"passive",state:"execution_unknown"},{action:"passive",state:"recorded",outcome:0}],H)));
 ok(replay({...s,budget:0},[],H).next.status==="BUDGET_EXHAUSTED_OR_NO_ACTION");ok(replay({...s,actions:[a[1]]},[],H).next.status==="NO_ACTION_WITHIN_DECLARED_CHANGE_LIMIT");
 ok(replay({...s,actions:[a[3]],max_expected_label_change:1},[],H).next.status==="NO_POSITIVE_PRESTATE_INFORMATION_GAIN");
 ok(transition(s,a[1],[1,0],{state:"recorded",outcome:1},H).status==="ZERO_LIKELIHOOD_IN_DECLARED_KERNEL");
 ok(transition(s,a[0],s.prior,{state:"recorded",outcome:1},H).posterior.join()==="0.25,0.75");
 ok(transition(s,a[0],s.prior,{state:"unknown_reading"},H).posterior.join()==="0.5,0.5");
 const m=trainCurve([{y:[1,2,3,4,5]},{y:[2,3,4,5,6]}]),p2=forecasts(m,[2.5,3.5],[.8,1.2,1.6,2,2.4]);ok(near(p2[1.6].conditioned_offset,4.5));ok(near(p2[2.4].conditioned_affine,6.5));ok(p2[1.6].wrong_voltage_offset===p2[2.4].conditioned_offset);ok(throws(()=>parse("bad")));
 return n;
}

function run(csv,prior,uncertainty){
 return {status:"MODEL_CONDITIONAL_OBSERVER_INTERACTION_AND_ARCHIVED_ACTION_RESPONSE",tests:tests(prior.entropy),previous_checks:{stage018:prior.tests(),stage019:uncertainty.tests(prior)},control:controls(prior.entropy),archive:auditArchive(csv),physical_admission:"NOT_AUTHORIZED",actuator_admission:"NOT_AUTHORIZED"};
}

const fs=require("node:fs"),crypto=require("node:crypto");
const shared=require("../observer-home-spin-escape-016/observer_suite.js");
const prior=require("../observer-home-spin-escape-018/probabilistic_observer.js");
const uncertainty=require("../observer-home-spin-escape-019/uncertainty_observer.js");
function load(p){const b=fs.readFileSync(p);check(b.length<=16*1024*1024,"oversized input");return b;}
function digest(s){validate(s);return crypto.createHash("sha256").update(shared.canonical(s)).digest("hex");}
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={checks:tests(prior.entropy),previous_checks:{stage018:prior.tests(),stage019:uncertainty.tests(prior)}};}
 else if(cmd==="control"){check(args.length===0,"usage");out=controls(prior.entropy);}
 else if(cmd==="plan"){
  check(args.length===1||args.length===2,"usage: plan contract.json [ledger.json]");
  const s=JSON.parse(load(args[0]).toString("utf8")),hash=digest(s),ledger=args.length===2?JSON.parse(load(args[1]).toString("utf8")):{contract_sha256:hash,observations:[]};
  check(ledger.contract_sha256===hash,"contract digest mismatch");out={contract_sha256:hash,...replay(s,ledger.observations,prior.entropy)};
 }else if(cmd==="benchmark"){
  check(args.length===1,"usage: benchmark Wafer.csv");const b=load(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="ad764b74859a67310613c607da53b62424c20e7f","archive mismatch");
  out=run(b.toString("utf8"),prior,uncertainty);out.source_git_blob="ad764b74859a67310613c607da53b62424c20e7f";out.parent="8e8d139c1881dbc773f45e0959d3d637b55f335e";
 }else throw Error("usage: selftest | control | plan contract.json [ledger.json] | benchmark Wafer.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("interaction observer: "+e.message);process.exitCode=2;}}
module.exports={validate,statistics,transition,plan,replay,controls,tests,run};
