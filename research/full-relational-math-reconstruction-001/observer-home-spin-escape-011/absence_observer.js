// Node >=18, deterministic, no dependencies. Retrospective observation contract, not solar physics.
"use strict";
function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);if(head!=="rownames,time,value"||lines.length!==3310)throw Error("source schema");
 return lines.map((l,i)=>{const a=l.split(",");if(a.length!==3||Number(a[0])!==i+1||!a[1].trim()||!Number.isFinite(Number(a[1]))||Math.abs((Number(a[1])-1749)*12-i)>1e-6)throw Error("time/schema row "+(i+1));const v=["","NA","NaN"].includes(a[2].trim())?null:Number(a[2]);if(v!==null&&(!Number.isFinite(v)||v<0))throw Error("invalid index");return v;});
}

function observation(v){if(v===null)return "UNKNOWN";if(!Number.isFinite(v)||v<0)throw Error("invalid observation");return v===0?"RECORDED_ZERO":"RECORDED_POSITIVE";}

function evidence(v,q,d){
 const state=observation(v);
 if(state==="UNKNOWN")return {status:"UNKNOWN_NO_EVENT_LIKELIHOOD_UPDATE"};
 if(q===null||d===null)return {status:"UNDEFINED_DETECTION_OR_EVENT_MODEL"};
 if(![q,d].every(x=>Number.isFinite(x)&&x>=0&&x<=1))throw Error("invalid probability");
 const p=state==="RECORDED_ZERO"?1-q*d:q*d;
 return {status:p===0?"MODEL_CONTRADICTED":"MODEL_CONDITIONAL",probability:p,bits:p===0?Infinity:-Math.log2(p)};
}

function scan(values,start,end){
 let length=null,run=null;
 const rows=[],counts={positive:0,zero:0,unknown:0,eligible:0,ineligible_zero:0};
 for(let t=start;t<=end;t++){
  const s=observation(values[t]);
  if(s==="UNKNOWN"){counts.unknown++;length=null;run=null;continue;}
  if(s==="RECORDED_POSITIVE"){counts.positive++;length=0;run=null;continue;}
  counts.zero++;
  if(length!==null){if(length===0)run=t;length++;}
  // Every history and target must stay inside the partition; a missing row
  // is neither a zero nor evidence of the beginning or end of a run.
  if(t-11<start||t===end||length===null||values[t+1]===null){counts.ineligible_zero++;continue;}
  const h=values.slice(t-11,t+1);
  if(h.some(v=>v===null)){counts.ineligible_zero++;continue;}
  const avg=h.reduce((s,v)=>s+v,0)/12,zeros=h.filter(v=>v===0).length;
  const context=JSON.stringify([avg<=5?0:avg<=20?1:2,zeros<=2?0:1,values[t-1]===0?1:0]);
  const duration=length===1?"1":length===2?"2":"3+";
  rows.push({t,run,length,context,duration,y:+(values[t+1]>0)});counts.eligible++;
 }
 return {rows,counts};
}

function increment(map,k,y){const x=map.get(k)||{n:0,positive:0};x.n++;x.positive+=y;map.set(k,x);}

function rate(map,k,prior,strength=8){const x=map.get(k)||{n:0,positive:0};return (x.positive+strength*prior)/(x.n+strength);}

function fit(rows){
 if(!rows.length)throw Error("no training zero anchors");
 const p=(1+rows.reduce((s,x)=>s+x.y,0))/(2+rows.length),duration=new Map(),context=new Map(),joint=new Map();
 for(const x of rows){increment(duration,x.duration,x.y);increment(context,x.context,x.y);increment(joint,JSON.stringify([x.context,x.duration]),x.y);}
 return {p,duration,context,joint};
}

function predict(m,x){
 const context=rate(m.context,x.context,m.p);
 return {markov:m.p,duration:rate(m.duration,x.duration,m.p),context,context_duration:rate(m.joint,JSON.stringify([x.context,x.duration]),context)};
}

function logloss(p,y){if(!(p>0&&p<1)||![0,1].includes(y))throw Error("bad score");return -Math.log(y?p:1-p);}

function evaluate(rows,m){
 const methods=["markov","duration","context","context_duration"],sum=Object.fromEntries(methods.map(k=>[k,{loss:0,brier:0}]));
 const forecasts=rows.map(x=>{const p=predict(m,x);for(const k of methods){sum[k].loss+=logloss(p[k],x.y);sum[k].brier+=(p[k]-x.y)**2;}return {...x,p,paired_gain_nats:logloss(p.context,x.y)-logloss(p.context_duration,x.y)};});
 const n=rows.length,scores=Object.fromEntries(methods.map(k=>[k,{logloss:n?sum[k].loss/n:null,brier:n?sum[k].brier/n:null}]));
 const byDuration=Object.fromEntries(["1","2","3+"].map(k=>{const a=rows.filter(x=>x.duration===k);return [k,{n:a.length,positive:a.reduce((s,x)=>s+x.y,0)}];}));
 return {n,distinct_runs:new Set(rows.map(x=>x.run)).size,next_positive:rows.reduce((s,x)=>s+x.y,0),byDuration,scores,forecasts};
}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function blockAudit(forecasts,start,end){
 const size=132,nblocks=Math.ceil((end-start+1)/size),blocks=Array.from({length:nblocks},()=>({n:0,gain:0}));
 for(const x of forecasts){const b=blocks[Math.floor((x.t-start)/size)];b.n++;b.gain+=x.paired_gain_nats;}
 const rand=rng(11011),draws=[];
 for(let i=0;i<2000;i++){let n=0,s=0;for(let j=0;j<nblocks;j++){const b=blocks[Math.floor(rand()*nblocks)];n+=b.n;s+=b.gain;}if(n)draws.push(s/n);}
 draws.sort((a,b)=>a-b);
 return {size_months:size,blocks,nonempty:blocks.filter(b=>b.n).length,bootstrap_draws:draws.length,interval:draws.length?[draws[Math.floor(.025*(draws.length-1))],draws[Math.floor(.975*(draws.length-1))]]:null,qualification:"DESCRIPTIVE_FEW_SOLAR_CYCLE_SCALE_BLOCKS"};
}

function missingAudit(values,start,end,model){
 const masked=values.slice();let removedPositive=0,removedZero=0;
 for(let t=start+16;t<=end;t+=17){if(masked[t]===0)removedZero++;else if(masked[t]!==null)removedPositive++;masked[t]=null;}
 const safe=scan(masked,start,end),naive=scan(masked.map(v=>v===null?0:v),start,end);
 if(safe.rows.some(x=>masked[x.t]!==0||masked[x.t+1]===null||masked.slice(x.t-11,x.t+1).includes(null)))throw Error("missing leaked");
 return {control:"DELIBERATE_PERIODIC_MASK_NOT_REAL_SENSOR_FAILURE",removedPositive,removedZero,safeCounts:safe.counts,naiveCounts:naive.counts,naiveAnchorsOnUnknown:naive.rows.filter(x=>masked[x.t]===null).length,naiveTargetsOnUnknown:naive.rows.filter(x=>masked[x.t+1]===null).length,safeEligibleAnchors:safe.rows.length,naiveEligibleAnchors:naive.rows.length};
}

function tests(){
 let n=0;const ok=v=>{if(!v)throw Error("test "+(n+1));n++;};
 ok(observation(0)==="RECORDED_ZERO");ok(observation(1)==="RECORDED_POSITIVE");ok(observation(null)==="UNKNOWN");
 ok(evidence(null,.9,.9).status==="UNKNOWN_NO_EVENT_LIKELIHOOD_UPDATE");ok(evidence(0,null,.9).status==="UNDEFINED_DETECTION_OR_EVENT_MODEL");
 ok(Math.abs(evidence(0,.8,1).bits-2.321928094887362)<1e-12);ok(evidence(0,.8,0).bits===0);ok(evidence(0,1,1).status==="MODEL_CONTRADICTED");
 let bad=false;try{evidence(0,1.1,1)}catch{bad=true}ok(bad);
 const x=Array(12).fill(10).concat([0,0,null,0,0,10,0,0,10],Array(13).fill(10),[0,0,10]);
 const a=scan(x,0,x.length-1);ok(a.rows[0].length===1&&a.rows[0].y===0);ok(!a.rows.some(r=>r.t===13||r.t===15||r.t===16));ok(a.rows.some(r=>r.t===34&&r.length===1));ok(scan([0,0,0,1],0,3).rows.length===0);
 const b=scan(Array(15).fill(1).concat([0,0,1]),0,17);ok(b.rows.length===2&&b.rows[1].length===2&&b.rows[1].y===1);ok(b.rows.every(r=>r.t+1<=17));
 const m=fit([{duration:"1",context:"a",y:1},{duration:"2",context:"a",y:0}]);ok(m.p===.5);ok(predict(m,{duration:"unseen",context:"unseen"}).context_duration===.5);ok(Math.abs(logloss(.5,0)-Math.log(2))<1e-12);
 ok(predict(m,{duration:"1",context:"a"}).context_duration>predict(m,{duration:"2",context:"a"}).context_duration);
 ok(Math.abs(evidence(0,.5,1).bits+evidence(0,.25,1).bits+Math.log2(.5*.75))<1e-12);
 return n;
}

function run(csv){
 const values=parse(csv),n=values.length,a=Math.floor(.6*n),b=Math.floor(.8*n),splits=[[0,a-1],[a,b-1],[b,n-1]];
 const [train,validation,test]=splits.map(([start,end])=>scan(values,start,end)),m=fit(train.rows);
 const vt=evaluate(validation.rows,m),tt=evaluate(test.rows,m),blocks=blockAudit(tt.forecasts,b,n-1);
 const qualified=tt.distinct_runs>=20&&blocks.nonempty>=10;
 const gain=tt.n?tt.scores.context.logloss-tt.scores.context_duration.logloss:null;
 return {status:qualified?(gain>0&&blocks.interval&&blocks.interval[0]>0?"EXPLORATORY_GAIN":"NOT_ESTABLISHED"):"INSUFFICIENT_INDEPENDENT_TEMPORAL_BLOCKS",tests:tests(),source_rows:n,definition:"published monthly sunspot index exactly zero; not physical absence or coverage proof",splits:splits.map(([start,end],i)=>({first_row:start+1,last_row:end+1,counts:[train,validation,test][i].counts})),training:{p:m.p,n:train.rows.length,byDuration:[...m.duration.entries()],contextGroups:m.context.size,jointGroups:m.joint.size},validation:vt,test:tt,paired_logloss_gain_nats:gain,blockAudit:blocks,missingControl:missingAudit(values,b,n-1,m),modelConditionalExamples:{same_q:.8,perfect_detection:evidence(0,.8,1),imperfect_detection:evidence(0,.8,.25),no_detection:evidence(0,.8,0),unknown:evidence(null,.8,1)}};
}
const fs=require("node:fs"),crypto=require("node:crypto");if(process.argv.length!==3)throw Error("usage: node absence_observer.js /path/to/sunspot.month.csv");const bytes=fs.readFileSync(process.argv[2]);const blob=crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");if(blob!=="4633c6034d69e76b4274d9bf1503bec43f07c92c")throw Error("source blob mismatch");const result=run(bytes.toString("utf8"));result.source_git_blob=blob;result.parent="a96a5624806dff993ff658bb9effd8cbb32c304d";console.log(JSON.stringify(result,null,2));
