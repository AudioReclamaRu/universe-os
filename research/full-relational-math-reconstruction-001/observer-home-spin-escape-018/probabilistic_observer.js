// Node >=18, offline bounded probabilistic experiment planner, no external actuators.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function mean(a){check(a.length>0,"empty mean");return a.reduce((s,v)=>s+v,0)/a.length;}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function distribution(p,n){
 check(Array.isArray(p)&&p.length===n&&n>=2&&p.every(x=>Number.isFinite(x)&&x>=0&&x<=1)&&Math.abs(sum(p)-1)<=1e-12,"invalid probability vector");
 return p;
}

function normalized(a){check(a.every(x=>Number.isFinite(x)&&x>=0)&&sum(a)>0&&Number.isFinite(sum(a)),"invalid weights");return a.map(x=>x/sum(a));}

function entropy(p){distribution(p,p.length);return -sum(p.map(x=>x===0?0:x*Math.log2(x)));}

function logLoss(p,y){distribution(p,p.length);check(Number.isSafeInteger(y)&&y>=0&&y<p.length,"invalid outcome");return p[y]===0?null:-Math.log2(p[y]);}

function brier(p,y){distribution(p,p.length);check(Number.isSafeInteger(y)&&y>=0&&y<p.length,"invalid outcome");return sum(p.map((x,i)=>(x-+(i===y))**2));}

function expectedLoss(p,q){
 distribution(p,p.length);distribution(q,p.length);
 if(q.some((x,i)=>x>0&&p[i]===0))return null;
 return -sum(q.map((x,i)=>x===0?0:x*Math.log2(p[i])));
}

function mix(ps,w){check(ps.length===w.length&&ps.length>0,"mixture");distribution(w,w.length);const n=ps[0].length;ps.forEach(p=>distribution(p,n));return normalized(Array.from({length:n},(_,i)=>sum(ps.map((p,j)=>w[j]*p[i]))));}

function validate(spec){
 check(spec&&spec.schema===1&&typeof spec.target==="string"&&spec.target.trim()&&Number.isSafeInteger(spec.budget)&&spec.budget>=0&&spec.budget<=100000,"contract");
 check(Array.isArray(spec.outcomes)&&spec.outcomes.length>=2&&spec.outcomes.length<=100&&spec.outcomes.every(x=>typeof x==="string"&&x.length>0)&&new Set(spec.outcomes).size===spec.outcomes.length,"outcomes");
 check(Array.isArray(spec.actions)&&spec.actions.length>0&&spec.actions.length<=100&&Array.isArray(spec.hypotheses)&&spec.hypotheses.length>=2&&spec.hypotheses.length<=100,"catalogue");
 const validId=x=>typeof x==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(x)&&!["__proto__","constructor","prototype"].includes(x);
 const a=new Set(),h=new Set();for(const x of spec.actions){check(validId(x.id)&&!a.has(x.id)&&Number.isSafeInteger(x.cost)&&x.cost>0,"action");a.add(x.id);}
 for(const x of spec.hypotheses){check(validId(x.id)&&!h.has(x.id)&&x.predictions&&Object.keys(x.predictions).length===a.size,"hypothesis");h.add(x.id);for(const id of a){check(Object.prototype.hasOwnProperty.call(x.predictions,id),"missing forecast");distribution(x.predictions[id],spec.outcomes.length);}}
 distribution(spec.prior,spec.hypotheses.length);check(spec.prior.every(x=>x>0),"nonpositive initial prior");
 check(spec.conditional_independence==="DECLARED_GIVEN_HYPOTHESIS","joint likelihood assumption required");
 return true;
}

function rankAction(spec,a,w){
 const ps=spec.hypotheses.map(h=>h.predictions[a.id]),m=mix(ps,w),conditional=sum(ps.map((p,i)=>w[i]*entropy(p))),raw=entropy(m)-conditional;
 check(raw>=-1e-10,"invalid information gain");
 const gain=Math.max(0,raw);
 return {action:a.id,cost:a.cost,mixture:m,expected_information_bits:gain,score:gain/a.cost};
}

function next(spec,w,used,spent,contradicted){
 if(contradicted)return {status:"ALL_POSITIVE_WEIGHT_MODELS_ASSIGNED_ZERO_LIKELIHOOD"};
 const feasible=spec.actions.filter(a=>!used.has(a.id)&&a.cost<=spec.budget-spent);
 if(!feasible.length)return {status:"BUDGET_EXHAUSTED_OR_NO_ACTION"};
 const ranked=feasible.map(a=>rankAction(spec,a,w)).sort((a,b)=>b.score-a.score||(a.action<b.action?-1:a.action>b.action?1:0));
 if(ranked[0].score<=1e-12)return {status:"NO_POSITIVE_ONE_STEP_INFORMATION_GAIN",ranked};
 return {status:"MEASUREMENT_REQUEST",action:ranked[0].action,cost:ranked[0].cost,ranked,predictions:spec.hypotheses.map((h,i)=>({hypothesis:h.id,weight:w[i],p:h.predictions[ranked[0].action]}))};
}

function replay(spec,ledger){
 validate(spec);check(Array.isArray(ledger)&&ledger.length<=spec.actions.length,"ledger");
 let w=spec.prior.slice(),spent=0,contradicted=false;const used=new Set(),trace=[];
 for(const o of ledger){
  const plan=next(spec,w,used,spent,contradicted);check(plan.status==="MEASUREMENT_REQUEST"&&o&&o.action===plan.action,"unplanned measurement");
  check(o.state==="recorded"||o.state==="unknown","observation state");
  check(o.state==="recorded"?Number.isSafeInteger(o.outcome)&&o.outcome>=0&&o.outcome<spec.outcomes.length:!Object.prototype.hasOwnProperty.call(o,"outcome"),"observation outcome");
  spent+=plan.cost;used.add(o.action);
  let probability=null,mixture_loss_bits=null,model_scores=null;
  if(o.state==="recorded"){
   const ps=spec.hypotheses.map(h=>h.predictions[o.action]),m=mix(ps,w);
   probability=m[o.outcome];mixture_loss_bits=logLoss(m,o.outcome);model_scores=ps.map(p=>({loss_bits:logLoss(p,o.outcome),zero_likelihood:p[o.outcome]===0}));
   const z=w.map((v,i)=>v*ps[i][o.outcome]);
   if(sum(z)===0){contradicted=true;w=null;}else w=normalized(z);
  }
  trace.push({request:plan,observation:o,spent,probability,mixture_loss_bits,model_scores,posterior:w&&w.slice()});
 }
 return {scope:"BOUNDED_PROBABILISTIC_EXPERIMENT",spent,remaining_budget:spec.budget-spent,posterior:w,next:next(spec,w,used,spent,contradicted),trace,physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};
}

function fixture(){
 return {schema:1,target:"constructed finite observation",outcomes:["A","B","C"],budget:2,conditional_independence:"DECLARED_GIVEN_HYPOTHESIS",prior:[.5,.5],actions:[{id:"weak",cost:1},{id:"strong",cost:1},{id:"same",cost:1}],hypotheses:[{id:"h1",predictions:{weak:[.495,.495,.01],strong:[.89,.1,.01],same:[.5,.49,.01]}},{id:"h2",predictions:{weak:[.485,.505,.01],strong:[.1,.89,.01],same:[.5,.49,.01]}}]};
}

function controls(){
 const truth=[.7,.2,.1],forecasts={calibrated:truth,broad:[1/3,1/3,1/3],overconfident:[.98,.01,.01]},ref=expectedLoss(forecasts.broad,truth),scores=Object.fromEntries(Object.entries(forecasts).map(([k,p])=>[k,{support:3,entropy_bits:entropy(p),expected_loss_bits:expectedLoss(p,truth),gain_over_uniform_bits:ref-expectedLoss(p,truth)}]));
 const f=fixture(),start=replay(f,[]),observed=replay(f,[{action:"strong",state:"recorded",outcome:0}]),unknown=replay(f,[{action:"strong",state:"unknown"}]);
 return {type:"CONSTRUCTED_ENGINEERING_CONTROLS",truth,scores,start,observed,unknown};
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,time,value"&&lines.length===468,"source schema");
 return lines.map((l,i)=>{const a=l.split(",");check(a.length===3&&a.every(x=>x.trim()!=="")&&Number(a[0])===i+1&&Math.abs((Number(a[1])-1959)*12-i)<1e-5&&Number.isFinite(Number(a[2]))&&Number(a[2])>0,"source row");return {year:1959+Math.floor(i/12),month:i%12+1,value:Number(a[2]),interpolated:i>=61&&i<=63};});
}

function bin(g){return g<=1?0:g<=2?1:2;}

function samples(data,start,end){
 const growth=t=>{if(t-12<start||data[t].interpolated||data[t-12].interpolated)return null;return data[t].value-data[t-12].value;};
 const out=[];let excluded=0;
 for(let t=start+13;t+1<=end;t++){
  const g=[growth(t-1),growth(t),growth(t+1)];
  if(g.includes(null)){excluded++;continue;}
  // Use only growth through anchor t for the predictors.
  out.push({anchor:t+1,year:data[t].year,month:data[t].month,previous:bin(g[0]),current:bin(g[1]),outcome:bin(g[2]),next_growth:g[2]});
 }
 return {rows:out,excluded};
}

function fit(rows){
 const counts=[1,1,1],one=Array.from({length:3},()=>[0,0,0]),two=Array.from({length:9},()=>[0,0,0]);
 for(const x of rows){counts[x.outcome]++;one[x.current][x.outcome]++;two[x.previous*3+x.current][x.outcome]++;}
 return {base:normalized(counts),one,two};
}

function shrink(counts,p){return normalized(counts.map((v,i)=>v+6*p[i]));}

function forecast(m,x){
 const markov=shrink(m.one[x.current],m.base),second=shrink(m.two[x.previous*3+x.current],markov);
 return {uniform:[1/3,1/3,1/3],climatology:m.base,markov,second};
}

function variants(p){
 return {selected:p,broad:normalized(p.map(x=>.25*x+.75/3)),overconfident:normalized(p.map(x=>x**4))};
}

function evaluate(rows,make){
 const forecasts=rows.map(x=>({...x,p:make(x)})),names=Object.keys(forecasts[0].p);
 const metrics=Object.fromEntries(names.map(k=>{
  const losses=forecasts.map(x=>logLoss(x.p[k],x.outcome)),zeros=losses.filter(x=>x===null).length;
  return [k,{n:rows.length,zero_likelihood:zeros,log_loss_bits:zeros?null:mean(losses),brier:mean(forecasts.map(x=>brier(x.p[k],x.outcome))),mean_entropy_bits:mean(forecasts.map(x=>entropy(x.p[k]))),all_outcomes_positive:forecasts.every(x=>x.p[k].every(v=>v>0))}];
 }));
 return {metrics,forecasts};
}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function pairedBlocks(rows,a,b){
 const map=new Map();for(const x of rows){const g=map.get(x.year)||{year:x.year,n:0,d:0};g.n++;g.d+=logLoss(x.p[a],x.outcome)-logLoss(x.p[b],x.outcome);map.set(x.year,g);}
 const groups=[...map.values()],rand=rng(180018),draws=[];
 for(let i=0;i<2000;i++){let d=0,n=0;for(let j=0;j<groups.length;j++){const g=groups[Math.floor(rand()*groups.length)];d+=g.d;n+=g.n;}draws.push(d/n);}draws.sort((a,b)=>a-b);
 return {groups,mean:sum(groups.map(g=>g.d))/sum(groups.map(g=>g.n)),descriptive_interval:[draws[49],draws[1949]],qualification:"FEW_DEPENDENT_CALENDAR_BLOCKS_NOT_INDEPENDENT_CONFIRMATION"};
}

function tests(){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;};const throws=f=>{try{f();return false;}catch{return true;}};
 ok(entropy([.5,.5])===1);ok(entropy([1,0])===0);ok(logLoss([.5,.5],1)===1);ok(logLoss([1,0],1)===null);ok(brier([1,0],0)===0);ok(brier([1,0],1)===2);
 ok(throws(()=>distribution([.4,.4],2)));ok(throws(()=>distribution([1.1,-.1],2)));ok(throws(()=>logLoss([.5,.5],2)));
 const q=[.7,.2,.1];ok(Math.abs(expectedLoss(q,q)-entropy(q))<1e-12);ok(expectedLoss(q,q)<expectedLoss([1/3,1/3,1/3],q));ok(expectedLoss(q,q)<expectedLoss([.98,.01,.01],q));ok(expectedLoss([1,0],[.5,.5])===null);
 const f=fixture(),start=replay(f,[]);ok(validate(f));ok(start.next.action==="strong");ok(start.next.ranked[0].expected_information_bits>start.next.ranked[1].expected_information_bits);ok(start.next.ranked[2].expected_information_bits<1e-12);
 const r=replay(f,[{action:"strong",state:"recorded",outcome:0}]);ok(Math.abs(r.posterior[0]-.89/.99)<1e-12);ok(r.trace[0].model_scores.every(x=>!x.zero_likelihood));
 const u=replay(f,[{action:"strong",state:"unknown"}]);ok(u.posterior.join()==="0.5,0.5"&&u.spent===1);
 ok(throws(()=>replay(f,[{action:"weak",state:"recorded",outcome:0}])));ok(throws(()=>replay(f,[{action:"strong",state:"unknown",outcome:0}])));
 const z={...f,hypotheses:f.hypotheses.map((h,i)=>({...h,predictions:{weak:[.5,.5,0],strong:i?[0,1,0]:[1,0,0],same:[.5,.5,0]}}))};
 ok(replay(z,[{action:"strong",state:"recorded",outcome:2}]).next.status==="ALL_POSITIVE_WEIGHT_MODELS_ASSIGNED_ZERO_LIKELIHOOD");
 ok(replay(z,[{action:"strong",state:"recorded",outcome:0}]).posterior.join()==="1,0");ok(replay({...f,budget:0},[]).next.status==="BUDGET_EXHAUSTED_OR_NO_ACTION");
 ok(throws(()=>validate({...f,conditional_independence:"UNKNOWN"})));
 const data=Array.from({length:40},(_,i)=>({year:1959+Math.floor(i/12),month:i%12+1,value:300+i*.1,interpolated:false}));
 const a=samples(data,0,39);ok(a.rows[0].anchor===14&&a.rows.length===26);ok(a.rows.every(x=>x.current===1&&x.outcome===1));
 const changed=data.map((x,i)=>i===14?{...x,value:x.value+4}:x),b=samples(changed,0,39);ok(a.rows[0].current===b.rows[0].current&&a.rows[0].previous===b.rows[0].previous&&a.rows[0].outcome!==b.rows[0].outcome);
 const missing=data.map((x,i)=>i===14?{...x,interpolated:true}:x);ok(samples(missing,0,39).excluded>0);
 const m=fit(a.rows);ok(forecast(m,a.rows[0]).markov[1]>forecast(m,a.rows[0]).markov[0]);
 ok(entropy(variants(q).broad)>entropy(q)&&entropy(variants(q).overconfident)<entropy(q));
 ok(controls().scores.calibrated.expected_loss_bits<controls().scores.broad.expected_loss_bits);
 return n;
}

function run(csv){
 const data=parse(csv),ranges=[[0,227],[228,347],[348,467]],sets=ranges.map(([s,e])=>samples(data,s,e));
 const model=fit(sets[0].rows),v=evaluate(sets[1].rows,x=>forecast(model,x));
 const candidates=["climatology","markov","second"],selected=candidates.reduce((a,b)=>v.metrics[b].log_loss_bits<v.metrics[a].log_loss_bits?b:a);
 const t=evaluate(sets[2].rows,x=>({...forecast(model,x),...variants(forecast(model,x)[selected])}));
 const ref=t.metrics.uniform.log_loss_bits;
 const out={status:"EXPLORATORY_PROBABILISTIC_SCORING_NOT_PHYSICAL_IDENTIFICATION",source_rows:data.length,excluded_interpolated_months:data.filter(x=>x.interpolated).map(x=>[x.year,x.month]),splits:sets.map((x,i)=>({start:data[ranges[i][0]].year,end:data[ranges[i][1]].year,n:x.rows.length,excluded_interpolated_dependencies:x.excluded,outcome_counts:[0,1,2].map(k=>x.rows.filter(r=>r.outcome===k).length)})),outcomes:["annual increase <=1 ppm","annual increase >1 and <=2 ppm","annual increase >2 ppm"],selection:{chosen:selected,validation:v.metrics},model,test:t.metrics,information_gain_over_uniform_bits:Object.fromEntries(Object.entries(t.metrics).map(([k,x])=>[k,ref-x.log_loss_bits])),paired_blocks:{climatology_minus_selected:pairedBlocks(t.forecasts,"climatology","selected"),broad_minus_selected:pairedBlocks(t.forecasts,"broad","selected"),overconfident_minus_selected:pairedBlocks(t.forecasts,"overconfident","selected")},forecast_audit:t.forecasts,controls:controls(),tests:tests(),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};
 return out;
}

const fs=require("node:fs"),crypto=require("node:crypto");
const shared=require("../observer-home-spin-escape-016/observer_suite.js");
const previous=require("../observer-home-spin-escape-017/scientific_cycle.js");
function load(path){const b=fs.readFileSync(path);check(b.length<=16*1024*1024,"oversized input");return b;}
function digest(spec){validate(spec);return crypto.createHash("sha256").update(shared.canonical(spec)).digest("hex");}
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={checks:tests(),previous_checks:{stage016:shared.selftest(),stage017:previous.tests()}};}
 else if(cmd==="plan"){
  check(args.length===1||args.length===2,"usage: plan contract.json [ledger.json]");
  const spec=JSON.parse(load(args[0]).toString("utf8")),hash=digest(spec);
  const ledger=args.length===2?JSON.parse(load(args[1]).toString("utf8")):{contract_sha256:hash,observations:[]};
  check(ledger.contract_sha256===hash,"contract digest mismatch");out={contract_sha256:hash,...replay(spec,ledger.observations)};
 }else if(cmd==="benchmark"){
  check(args.length===1,"usage: benchmark CO2.csv");const b=load(args[0]);
  check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="f9a511c163754fa70e18d10522f85aaa20ea2701","archive mismatch");
  out=run(b.toString("utf8"));out.source_git_blob="f9a511c163754fa70e18d10522f85aaa20ea2701";out.parent="a035cf51e4035a948cd23add4d95c799ef749910";out.previous_checks={stage016:shared.selftest(),stage017:previous.tests()};
 }else throw Error("usage: selftest | plan contract.json [ledger.json] | benchmark CO2.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("probabilistic observer: "+e.message);process.exitCode=2;}}
module.exports={entropy,logLoss,brier,expectedLoss,validate,rankAction,replay,tests,run};
