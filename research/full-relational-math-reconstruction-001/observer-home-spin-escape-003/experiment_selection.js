// Standalone Node >=18, deterministic simulation only; no external dependencies.
"use strict";
function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function synth(seed,n,shift){
 const rand=rng(seed),omega=8*Array.from({length:128},(_,i)=>(i%2?-1:1)/(2*i+1)).reduce((a,b)=>a+b,0)/85;
 const rows=[];
 for(let id=0;id<n;id++){
  const p=(3**12/2**19)*(1+.002*(rand()-.5)),amp=.02+.73*rand(),r=.94+.055*rand(),phase=2*Math.PI*rand(),h=shift?(.08+.07*rand()):0,ph2=2*Math.PI*rand();
  const theta=Math.log(p),events=[];let psi=0;
  for(let t=1;t<=2000&&events.length<9;t++){
   const delta=theta*(1+amp*Math.sin(t*omega+phase)+h*Math.sin(2*t*omega+ph2)),pre=psi+delta;psi=pre;
   if(pre>p){psi=r*pre;events.push({t,pre:pre/p,post:psi/p,delta:delta/p});}
  }
  if(events.length!==9)throw Error("censored generated trace: "+id);
  rows.push({id,events});
 }
 return rows;
}

function prefix(x,k){return JSON.stringify(x.events.slice(0,k).map(e=>e.t));}

function sample(x,k){const e=x.events[k-1];return {pre:e.pre,post:e.post,delta:e.delta,target:x.events[k].t-e.t};}

function mode(xs){const m=new Map();for(const x of xs)m.set(x.target,(m.get(x.target)||0)+1);let target=null,n=0;for(const [v,c] of m)if(c>n||(c===n&&v<target)){target=v;n=c;}return {target,n};}

function expectedScore(xs,f,e){
 // Exact integral of max joint likelihood over a one-dimensional uniform-noise mixture.
 if(!xs.length)return 0;
 if(!(e>0))throw Error("positive error required");
 const ends=[];for(const x of xs){ends.push([x[f]-e,x.target,1],[x[f]+e,x.target,-1]);}
 ends.sort((a,b)=>a[0]-b[0]);const m=new Map();let area=0,last=ends[0][0],i=0;
 while(i<ends.length){
  const at=ends[i][0];let best=0;for(const v of m.values())best=Math.max(best,v);area+=(at-last)*best;
  while(i<ends.length&&ends[i][0]===at){const [,y,d]=ends[i++];const c=(m.get(y)||0)+d;if(c)m.set(y,c);else m.delete(y);}
  last=at;
 }
 return area/(2*e*xs.length);
}

function plan(xs,e){
 const base=mode(xs);const baseScore=base.n/xs.length;const scores=["pre","post","delta"].map(f=>({f,score:expectedScore(xs,f,e)}));
 scores.sort((a,b)=>b.score-a.score||["pre","post","delta"].indexOf(a.f)-["pre","post","delta"].indexOf(b.f));
 return {base:base.target,baseScore,scores,choice:scores[0].score>baseScore+.02?scores[0].f:null};
}

function observe(xs,f,v,e){return mode(xs.filter(x=>Math.abs(x[f]-v)<=e+1e-14)).target;}

function build(rows,k,e){
 const groups=new Map();
 for(const x of rows){const key=prefix(x,k);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(sample(x,k));}
 const supported=new Map();
 for(const [key,xs] of groups)if(xs.length>=8)supported.set(key,{xs,plan:plan(xs,e)});
 return supported;
}

function evaluate(groups,rows,k,e,noiseSeed){
 const rand=rng(noiseSeed),methods=["home","pre","post","delta","adaptive"],summary=Object.fromEntries(methods.map(m=>[m,{predictions:0,correct:0,measurements:0,unsupported_measurements:0,paired_with_home:0,paired_correct:0,home_paired_correct:0,wins:0,losses:0}]));
 let absent=0;const chosen={none:0,pre:0,post:0,delta:0};let bestTrainingMean=0;const failures=[];const channels=["pre","post","delta"];
 for(const x of rows){
  const key=prefix(x,k),g=groups.get(key);
  // One virtual reading per possible policy; adaptive actually receives only the chosen one.
  const readings=Object.fromEntries(channels.map(f=>[f,x.events[k-1][f]+e*(2*rand()-1)]));
  if(!g){absent++;continue;}
  const actual=x.events[k].t-x.events[k-1].t;
  const {xs,plan:p}=g;const predicted={home:p.base};
  for(const f of channels){predicted[f]=observe(xs,f,readings[f],e);summary[f].measurements++;if(predicted[f]===null)summary[f].unsupported_measurements++;}
  chosen[p.choice||"none"]++;bestTrainingMean+=p.choice?p.scores[0].score:p.baseScore;
  if(p.choice){predicted.adaptive=observe(xs,p.choice,readings[p.choice],e);summary.adaptive.measurements++;if(predicted.adaptive===null)summary.adaptive.unsupported_measurements++;}
  else predicted.adaptive=p.base;
  for(const m of methods){const s=summary[m],v=predicted[m];if(v===null)continue;s.predictions++;s.correct+=+(v===actual);s.paired_with_home++;s.paired_correct+=+(v===actual);s.home_paired_correct+=+(p.base===actual);s.wins+=+(v===actual&&p.base!==actual);s.losses+=+(v!==actual&&p.base===actual);}
  if(p.choice&&predicted.adaptive!==actual&&failures.length<12)failures.push({id:x.id,prefix:JSON.parse(key),chosen:p.choice,reading:readings[p.choice],actual,predicted:predicted.adaptive,home:p.base,training_count:xs.length,training_scores:p.scores});
 }
 return {n:rows.length,absent_or_sparse_home:absent,chosen,mean_training_expected_accuracy_on_supported_cases:bestTrainingMean/(rows.length-absent||1),summary,first_adaptive_failures:failures};
}

function tests(){
 let n=0;const ok=(b)=>{if(!b)throw Error("test "+(n+1));n++;};
 const a={pre:0,post:0,delta:0,target:1},b={pre:1,post:0,delta:0,target:2};
 ok(mode([a,b]).target===1);ok(mode([]).target===null);ok(Math.abs(expectedScore([a,b],"pre",.1)-1)<1e-12);ok(Math.abs(expectedScore([a,b],"post",.1)-.5)<1e-12);
 ok(Math.abs(expectedScore([a,{...b,pre:.1}],"pre",.1)-.75)<1e-12);ok(plan([a,b],.1).choice==="pre");ok(plan([a,{...a}],.1).choice===null);
 ok(observe([a,b],"pre",.05,.1)===1);ok(observe([a,b],"pre",.5,.1)===null);
 ok(prefix({events:[{t:1},{t:2},{t:3}]},2)===prefix({events:[{t:1},{t:2},{t:9}]},2));
 ok(JSON.stringify(synth(8,3,false))===JSON.stringify(synth(8,3,false)));ok(JSON.stringify(synth(8,3,false))!==JSON.stringify(synth(9,3,false)));
 const rows=synth(16,3,false);ok(build(rows,3,.01).size===0);
 return n;
}

function run(){
 const train=synth(731,16000,false),same=synth(991,4000,false),shift=synth(1777,4000,true),results=[];
 for(const k of [3,5,8])for(const e of [.001,.01]){
  const groups=build(train,k,e);
  for(const [name,rows,seed] of [["in_distribution",same,771],["shifted_second_harmonic",shift,9917]]){
   const r=evaluate(groups,rows,k,e,seed);
   results.push({k,error:e,cohort:name,supported_training_groups:groups.size,...r});
  }
 }
 return {status:"SYNTHETIC_HELD_OUT_MODEL_TEST_ONLY",source:"Phase 02 scalar recurrence with declared parameter sampling and second-harmonic perturbation",train:16000,test_each:4000,seeds:{train:731,id:991,shift:1777,noise_id:771,noise_shift:9917},unit_assertions:tests(),results};
}
console.log(JSON.stringify(run(),null,2));
