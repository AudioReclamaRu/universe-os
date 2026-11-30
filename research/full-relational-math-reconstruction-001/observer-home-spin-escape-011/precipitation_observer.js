// Node >=18, deterministic, no dependencies. Public derived NOAA teaching archive.
"use strict";
function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);if(head!=="date,precipitation,temp_max,temp_min,wind,weather"||lines.length!==1461)throw Error("schema");
 const first=Date.UTC(2012,0,1);
 return lines.map((l,i)=>{const a=l.split(","),date=new Date(first+i*86400000).toISOString().slice(0,10);if(a.length!==6||a[0]!==date)throw Error("date/schema");const z=a.slice(1,5).map(v=>{if(v.trim()==="")return null;const n=Number(v);if(!Number.isFinite(n))throw Error("bad number");return n;});if(z[0]!==null&&z[0]<0||z[3]!==null&&z[3]<0||z[1]!==null&&z[2]!==null&&z[1]<z[2])throw Error("invalid measurement");if(!["drizzle","rain","snow","sun","fog"].includes(a[5]))throw Error("unknown category");return {date,p:z[0],hi:z[1],lo:z[2],wind:z[3],label:a[5]};});
}

function mean(a){return a.reduce((s,v)=>s+v,0)/a.length;}

function features(h,t){
 const p=h.map(x=>x.p),last=h[h.length-1],day=new Date(last.date+"T00:00:00Z"),phase=2*Math.PI*(day.getUTCMonth()+ (day.getUTCDate()-1)/31)/12;
 return [Math.sin(phase),Math.cos(phase),last.hi,last.lo,last.wind,...p.map(x=>+(x>0)),...p.map(Math.log1p),mean(h.slice(-7).map(x=>x.hi)),mean(h.slice(-7).map(x=>x.lo)),mean(h.slice(-7).map(x=>x.wind)),mean(p.slice(-7)),mean(p)];
}

function scan(rows,start,end){
 let len=null,run=null;
 const out=[],counts={zero:0,positive:0,unknown:0,eligible:0,ineligible_zero:0,zero_with_rain_drizzle_snow_label:0};
 for(let t=start;t<=end;t++){
  const p=rows[t].p;
  if(p===null){counts.unknown++;len=null;run=null;continue;}
  if(p>0){counts.positive++;len=0;run=null;continue;}
  counts.zero++;if(["rain","drizzle","snow"].includes(rows[t].label))counts.zero_with_rain_drizzle_snow_label++;
  if(len!==null){if(len===0)run=t;len++;}
  if(t-29<start||t===end||len===null||rows[t+1].p===null){counts.ineligible_zero++;continue;}
  const h=rows.slice(t-29,t+1);
  if(h.some(x=>[x.p,x.hi,x.lo,x.wind].some(v=>v===null))){counts.ineligible_zero++;continue;}
  const context=features(h,t),duration=[Math.log1p(len)];
  out.push({t,run,len,y:+(rows[t+1].p>0),context,duration,joint:context.concat(duration)});counts.eligible++;
 }
 return {rows:out,counts};
}

function sigmoid(z){return z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z));}

function loss(p,y){const q=Math.min(1-1e-12,Math.max(1e-12,p));return -(y*Math.log(q)+(1-y)*Math.log1p(-q));}

function solve(A,b){
 const n=b.length,M=A.map((a,i)=>a.concat(b[i]));
 for(let i=0;i<n;i++){
  let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;
  if(Math.abs(M[p][i])<1e-14)throw Error("singular Hessian");
  [M[i],M[p]]=[M[p],M[i]];const q=M[i][i];for(let j=i;j<=n;j++)M[i][j]/=q;
  for(let k=0;k<n;k++){if(k===i)continue;const q2=M[k][i];for(let j=i;j<=n;j++)M[k][j]-=q2*M[i][j];}
 }
 return M.map(a=>a[n]);
}

function fit(rows,kind,lambda=.1){
 const n=rows.length,p=rows[0][kind].length;
 const mu=Array.from({length:p},(_,j)=>mean(rows.map(x=>x[kind][j]))),sd=mu.map((m,j)=>Math.sqrt(mean(rows.map(x=>(x[kind][j]-m)**2)))||1);
 const X=rows.map(x=>[1,...x[kind].map((v,j)=>(v-mu[j])/sd[j])]),Y=rows.map(x=>x.y),dim=p+1;
 let w=Array(dim).fill(0);
 const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
 const objective=w=>mean(X.map((x,i)=>loss(sigmoid(dot(x,w)),Y[i])))+.5*lambda*w.slice(1).reduce((s,v)=>s+v*v,0);
 let converged=false,iterations=0;
 for(;iterations<60;iterations++){
  const g=Array(dim).fill(0),H=Array.from({length:dim},()=>Array(dim).fill(0));
  for(let i=0;i<n;i++){const x=X[i],pr=sigmoid(dot(x,w)),v=pr*(1-pr);for(let j=0;j<dim;j++){g[j]+=x[j]*(pr-Y[i])/n;for(let k=0;k<=j;k++)H[j][k]+=x[j]*x[k]*v/n;}}
  for(let j=0;j<dim;j++){if(j){g[j]+=lambda*w[j];H[j][j]+=lambda;}for(let k=0;k<j;k++)H[k][j]=H[j][k];}
  if(Math.max(...g.map(Math.abs))<1e-8){converged=true;break;}
  const delta=solve(H,g),old=objective(w);
  let accepted=false;
  for(let alpha=1;alpha>=1/65536;alpha/=2){const next=w.map((v,j)=>v-alpha*delta[j]);if(objective(next)<=old+1e-14){w=next;accepted=true;break;}}
  if(!accepted)throw Error("line search failed");
 }
 if(!converged||w.some(x=>!Number.isFinite(x)))throw Error("nonconvergence");
 return {kind,lambda,mu,sd,w,iterations};
}

function predict(m,x){return sigmoid(m.w[0]+x[m.kind].reduce((s,v,j)=>s+(v-m.mu[j])/m.sd[j]*m.w[j+1],0));}

function evaluate(rows,models,markov){
 const keys=["markov","duration","context","joint"],scores=Object.fromEntries(keys.map(k=>[k,{loss:0,brier:0}]));
 const forecasts=rows.map(x=>{const p={markov,...Object.fromEntries(Object.entries(models).map(([k,m])=>[k,predict(m,x)]))};for(const k of keys){scores[k].loss+=loss(p[k],x.y);scores[k].brier+=(p[k]-x.y)**2;}return {t:x.t,run:x.run,len:x.len,y:x.y,p,gain:loss(p.context,x.y)-loss(p.joint,x.y)};});
 const n=rows.length;
 return {n,runs:new Set(rows.map(x=>x.run)).size,positive:rows.filter(x=>x.y).length,scores:Object.fromEntries(keys.map(k=>[k,{logloss:scores[k].loss/n,brier:scores[k].brier/n}])),forecasts};
}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function blocks(f,start,end,size){
 const bs=Array.from({length:Math.ceil((end-start+1)/size)},()=>({n:0,gain:0}));for(const x of f){const b=bs[Math.floor((x.t-start)/size)];b.n++;b.gain+=x.gain;}
 const random=rng(11011+size),a=[];for(let i=0;i<2000;i++){let n=0,s=0;for(let j=0;j<bs.length;j++){const b=bs[Math.floor(random()*bs.length)];n+=b.n;s+=b.gain;}if(n)a.push(s/n);}a.sort((x,y)=>x-y);
 return {size,nonempty:bs.filter(b=>b.n).length,blocks:bs,interval:a.length?[a[Math.floor(.025*(a.length-1))],a[Math.floor(.975*(a.length-1))]]:null,draws:a.length};
}

function tests(){
 let n=0;const ok=v=>{if(!v)throw Error("check "+(n+1));n++;};
 ok(JSON.stringify(solve([[2,1],[1,2]],[3,3]))==="[1,1]");
 ok(sigmoid(0)===.5);ok(Math.abs(loss(.5,0)-Math.log(2))<1e-12);
 const r=Array.from({length:50},(_,i)=>({date:new Date(Date.UTC(2012,0,1)+i*86400000).toISOString().slice(0,10),p:1,hi:10,lo:5,wind:2,label:"rain"}));
 r[31].p=0;r[32].p=0;r[33].p=null;r[34].p=0;r[35].p=1;r[36].p=0;
 const a=scan(r,0,49);ok(a.rows.length===1&&a.rows[0].t===31&&a.rows[0].len===1&&a.rows[0].y===0);ok(!a.rows.some(x=>x.t===33||x.t===34));ok(a.counts.unknown===1);
 const f=features(r.slice(0,30),29);const q=r.map(x=>({...x}));q[30].hi=999;ok(JSON.stringify(f)===JSON.stringify(features(q.slice(0,30),29)));
 const x=[{duration:[0],y:0},{duration:[0],y:1},{duration:[1],y:0},{duration:[1],y:1}],m=fit(x,"duration");ok(Math.abs(predict(m,{duration:[0]})-.5)<1e-10);
 const z=[{duration:[0],y:0},{duration:[0],y:0},{duration:[1],y:1},{duration:[1],y:1}],v=fit(z,"duration"),d=fit(z.concat(z),"duration");ok(predict(v,{duration:[1]})>predict(v,{duration:[0]}));ok(Math.abs(predict(v,{duration:[1]})-predict(d,{duration:[1]}))<1e-9);
 ok(blocks([{t:1,gain:2}],0,3,2).interval.every(v=>v===2));return n;
}

function run(csv){
 const a=parse(csv),ranges=[[0,730],[731,1095],[1096,1460]],sets=ranges.map(([s,e])=>scan(a,s,e)),train=sets[0].rows,markov=(1+train.filter(x=>x.y).length)/(2+train.length),models=Object.fromEntries(["duration","context","joint"].map(k=>[k,fit(train,k,.1)]));
 const validation=evaluate(sets[1].rows,models,markov),test=evaluate(sets[2].rows,models,markov),bs=[30,60].map(size=>blocks(test.forecasts,1096,1460,size));
 const improvement=(test.scores.context.logloss-test.scores.joint.logloss)/test.scores.context.logloss;
 const qualified=test.runs>=20&&bs[0].nonempty>=10&&bs[1].nonempty>=5;
 const pass=qualified&&improvement>=.01&&bs.every(b=>b.interval&&b.interval[0]>0)&&test.scores.joint.logloss<Math.min(test.scores.markov.logloss,test.scores.duration.logloss);
 return {status:pass?"EXPLORATORY_GAIN_ON_THIS_HOLDOUT":qualified?"NOT_ESTABLISHED":"INSUFFICIENT_TEMPORAL_SUPPORT",tests:tests(),source_rows:a.length,counts:sets.map((x,i)=>({first:a[ranges[i][0]].date,last:a[ranges[i][1]].date,...x.counts})),training:{n:train.length,markov,models:Object.fromEntries(Object.entries(models).map(([k,m])=>[k,{features:m.mu.length,iterations:m.iterations,lambda:m.lambda}]))},validation,test,relative_logloss_gain:improvement,block_sensitivity:bs};
}
const fs=require("node:fs"),crypto=require("node:crypto");if(process.argv.length!==3)throw Error("usage: node precipitation_observer.js /path/to/seattle-weather.csv");const bytes=fs.readFileSync(process.argv[2]);const blob=crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");if(blob!=="0f38b53bdc1c42c5e5d484f33b9d4d7b229e0e59")throw Error("source blob mismatch");const result=run(bytes.toString("utf8"));result.source_git_blob=blob;result.source_metadata_url="https://github.com/vega/vega-datasets/blob/main/datapackage.json";result.source_transform_blob="6faeafbb68664d89cbb75c42cbb516739f438a83";result.parent="7a4e6d5c8d67c1f4f4390754675790883b9dbd91";console.log(JSON.stringify(result,null,2));
