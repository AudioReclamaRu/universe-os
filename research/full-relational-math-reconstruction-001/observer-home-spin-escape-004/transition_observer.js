// Node >=18, deterministic, no dependencies; computational research only.
"use strict";
function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function synth(seed,n,kind){
 const rand=rng(seed),omega=8*Array.from({length:128},(_,i)=>(i%2?-1:1)/(2*i+1)).reduce((a,b)=>a+b,0)/85,rows=[];
 for(let id=0;id<n;id++){
  const p=(3**12/2**19)*(1+.002*(rand()-.5)),amp=.02+.73*rand(),r=kind==="reset_shift"?.90+.04*rand():.94+.055*rand(),phase=2*Math.PI*rand(),h=kind==="harmonic_shift"?.08+.07*rand():0,ph2=2*Math.PI*rand(),dt=kind==="sampling_shift"?.5:1;
  let psi=0;const ts=[];
  for(let i=1;i<=4000&&ts.length<9;i++){
   const t=i*dt,pre=psi+Math.log(p)*dt*(1+amp*Math.sin(t*omega+phase)+h*Math.sin(2*t*omega+ph2));psi=pre;
   if(pre>p){psi=r*pre;ts.push(t);}
  }
  if(ts.length!==9)throw Error("censored "+id);rows.push({id,dt,ts});
 }return rows;
}

function archive(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);if(!head.startsWith("p,theta,amplitude,reset_multiplier,threshold,dt,steps,events,first_event_times,"))throw Error("schema");
 return lines.map((line,i)=>{const m=line.match(/^([^"]+)"(\[[^\]]+\])",(.+)$/);if(!m)throw Error("row "+i);const a=m[1].slice(0,-1).split(",").map(Number),ts=JSON.parse(m[2]);if(a.length!==8||!(a[5]>0)||ts.length!==Math.min(12,a[7]))throw Error("row fields");return {id:i+2,dt:a[5],ts};});
}

function ticks(x,k){
 if(!(x.dt>0)||x.ts.length<k)throw Error("trace length or dt");
 const t=x.ts.slice(0,k).map(t=>{const v=t/x.dt,j=Math.round(v);if(Math.abs(v-j)>1e-8||!Number.isSafeInteger(j))throw Error("nonlattice");return j;});
 if(t.some((v,i)=>i>0&&v<=t[i-1]))throw Error("nonmonotone");
 return t;
}

function features(x,k){
 const t=ticks(x,k),g=t.slice(1).map((v,i)=>v-t[i]),d=g.slice(1).map((v,i)=>v-g[i]);return {t,g,d,last:g[g.length-1]};
}

function target(x,k){const t=ticks(x,k+1);return t[k]-t[k-1];}

function keys(f,m){
 if(m==="home")return [JSON.stringify(f.t)];
 const a=m==="absolute_backoff"?f.t:m==="gap_backoff"?f.g:f.d;
 const keys=[];for(let j=a.length;j>=1;j--)keys.push(JSON.stringify(a.slice(-j)));
 return keys;
}

function add(hist,key,y){if(!hist.has(key))hist.set(key,new Map());const m=hist.get(key);m.set(y,(m.get(y)||0)+1);}

function stats(hist){if(!hist)return {n:0,pred:null};let n=0,c=0,pred=null;for(const [v,count] of hist){n+=count;if(count>c||(count===c&&v<pred)){c=count;pred=v;}}return {n,pred};}

function train(rows,k){
 const methods=["home","absolute_backoff","gap_backoff","difference_backoff"],tables=Object.fromEntries(methods.map(m=>[m,new Map()]));
 for(const x of rows){const f=features(x,k),y=target(x,k);for(const m of methods)for(const key of keys(f,m))add(tables[m],key,m==="difference_backoff"?y-f.last:y);}
 return tables;
}

function predict(f,m,tables){
 if(m==="last")return f.last;
 if(m==="linear")return Math.max(1,f.last+f.d[f.d.length-1]);
 if(m==="alternating")return f.g[f.g.length-2];
 if(m==="median"){const a=f.g.slice().sort((x,y)=>x-y);return a[Math.floor((a.length-1)/2)];}
 for(const key of keys(f,m)){const s=stats(tables[m].get(key));if(s.n>=8){const p=m==="difference_backoff"?f.last+s.pred:s.pred;if(p>=1)return p;}}
 return null;
}

function methods(){return ["home","last","linear","alternating","median","absolute_backoff","gap_backoff","difference_backoff"];}

function evaluate(rows,k,tables,selected){
 const ms=methods().concat(selected?["validation_selected"]:[]),out=Object.fromEntries(ms.map(m=>[m,{n:0,correct:0,abs_error:0,unseen_n:0,unseen_correct:0,unseen_abs_error:0}]));
 let eligible=0,unseen=0;const examples=[];
 for(const x of rows){
  if(x.ts.length<=k)continue;eligible++;
  const f=features(x,k),y=target(x,k),home=predict(f,"home",tables),u=home===null;if(u)unseen++;
  for(const m of ms){const p=predict(f,m==="validation_selected"?selected:m,tables),s=out[m];if(p===null)continue;s.n++;s.correct+=+(p===y);s.abs_error+=Math.abs(p-y);if(u){s.unseen_n++;s.unseen_correct+=+(p===y);s.unseen_abs_error+=Math.abs(p-y);}}
  if(u&&examples.length<10){examples.push({id:x.id,dt:x.dt,prefix:x.ts.slice(0,k),target_ticks:y,predictions:Object.fromEntries(ms.map(m=>[m,predict(f,m==="validation_selected"?selected:m,tables)]))});}
 }
 return {eligible,home_unsupported:unseen,methods:out,first_unseen_examples:examples};
}

function select(validation){const candidates=["absolute_backoff","gap_backoff","difference_backoff","last","linear","alternating","median"];return candidates.sort((a,b)=>validation.methods[b].correct-validation.methods[a].correct)[0];}

function coordinateAudit(rows,k,tables){
 let n=0,relativeFailures=0,absoluteKeyChanges=0;
 for(const x of rows){if(x.ts.length<=k)continue;n++;const f=features(x,k),z={...x,dt:x.dt*3,ts:x.ts.map(t=>t*3+33*x.dt*3)},g=features(z,k);if(keys(f,"home")[0]!==keys(g,"home")[0])absoluteKeyChanges++;
  for(const m of ["gap_backoff","difference_backoff","last","linear","alternating","median"]){if(predict(f,m,tables)!==predict(g,m,tables))relativeFailures++;}
  if(target(x,k)!==target(z,k)||JSON.stringify(f.g)!==JSON.stringify(g.g)||JSON.stringify(f.d)!==JSON.stringify(g.d))relativeFailures++;
 }
 return {n,relativeFailures,absoluteKeyChanges,meaning:"coordinate change t'=3*t+99*dt, dt'=3*dt; same physical trajectory; normalized predictions equal, time-unit predictions covary"};
}

function tests(){
 let n=0;const ok=b=>{if(!b)throw Error("test "+(n+1));n++;};
 const x={dt:1,ts:[10,13,17,20]},z={dt:2,ts:[32,38,46,52]};
 ok(JSON.stringify(features(x,3).g)==="[3,4]");ok(JSON.stringify(features(x,3).d)==="[1]");ok(target(x,3)===3);ok(target(z,3)===3);
 ok(JSON.stringify(keys(features(x,3),"gap_backoff"))===JSON.stringify(keys(features(z,3),"gap_backoff")));ok(keys(features(x,3),"home")[0]!==keys(features(z,3),"home")[0]);
 const t=train(Array.from({length:8},()=>x),3);ok(predict(features(z,3),"gap_backoff",t)===3);ok(predict(features(z,3),"difference_backoff",t)===3);ok(predict(features(z,3),"home",t)===null);
 ok(predict(features(x,3),"home",train([x],3))===null);ok(predict(features(x,3),"last",t)===4);ok(predict(features(x,3),"linear",t)===5);
 const future={...x,ts:[10,13,17,200]};ok(JSON.stringify(features(x,3))===JSON.stringify(features(future,3)));
 let rejected=false;try{features({dt:1,ts:[1,1,2]},3)}catch{rejected=true}ok(rejected);ok(coordinateAudit([x],3,t).relativeFailures===0);
 return n;
}

function run(csv){
 const training=synth(2026113004,16000,"base"),validation=synth(123404,4000,"base");
 const cohorts=[["fresh_base",synth(773404,4000,"base")],["harmonic_shift",synth(993404,4000,"harmonic_shift")],["reset_shift",synth(813404,4000,"reset_shift")],["sampling_shift",synth(623404,4000,"sampling_shift")],["legacy_archive",archive(csv)]];
 const results=[];for(const k of [3,5,8]){
  const tables=train(training,k),v=evaluate(validation,k,tables,null),selected=select(v);
  for(const [cohort,rows] of cohorts)results.push({k,cohort,selected,...evaluate(rows,k,tables,selected),coordinate_audit:coordinateAudit(rows,k,tables)});
  results.push({k,cohort:"validation",selected,...v});
 }
 return {status:"SYNTHETIC_HOLDOUT_AND_RETROSPECTIVE_COMPUTATIONAL_ARCHIVE",unit_assertions:tests(),training:16000,validation:4000,test_each:4000,archive_rows:cohorts[4][1].length,results};
}
const fs=require("node:fs"),crypto=require("node:crypto"),path=require("node:path");
const bytes=fs.readFileSync(path.resolve(__dirname,"../phase-02/data/LEGACY_RESET_PARAMETER_SWEEP.csv"));
const blob=crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");if(blob!=="950d997fdb98c3fc461599f54b2f8081d05ddf38")throw Error("archive mismatch");const result=run(bytes.toString("utf8"));result.source_git_blob=blob;result.parent="568e0d5ee701269ddc5ec138b8524d6e8d22c5c0";console.log(JSON.stringify(result,null,2));
