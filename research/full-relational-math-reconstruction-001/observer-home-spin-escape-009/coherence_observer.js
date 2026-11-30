// Node >=18, deterministic, no dependencies; public retrospective benchmark only.
"use strict";
function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);if(head!=="rownames,DAX,SMI,CAC,FTSE"||lines.length!==1860)throw Error("unexpected source");
 return lines.map((line,i)=>{const a=line.split(",").map(Number);if(a.length!==5||a[0]!==i+1||a.slice(1).some(v=>!Number.isFinite(v)||v<=0))throw Error("bad row "+(i+1));return a.slice(1);});
}

function returns(prices){return prices.map((p,t)=>t===0?null:p.map((v,j)=>Math.log(v/prices[t-1][j])));}

function mean(a){return a.reduce((s,v)=>s+v,0)/a.length;}

function rms(a){return Math.sqrt(mean(a.map(v=>v*v)));}

function scales(r,end){return [0,1,2,3].map(j=>rms(r.slice(1,end+1).map(a=>a[j])));}

function normalized(r,s){return r.map(a=>a===null?null:a.map((x,j)=>x/s[j]));}

function marginal(r,t){
 const a=[];
 for(let j=0;j<4;j++){
  const h=Array.from({length:20},(_,i)=>r[t-i][j]);
  a.push(...h,...h.map(Math.abs),mean(h.slice(0,5)),mean(h),rms(h.slice(0,5)),rms(h),mean(h.slice(0,5).map(Math.abs)),mean(h.map(Math.abs)));
 }
 a.push(rms(r.slice(t-4,t+1).flat()),rms(r.slice(t-19,t+1).flat()));
 return a;
}

function corr(a,b){
 const ma=mean(a),mb=mean(b),x=a.map(v=>v-ma),y=b.map(v=>v-mb),den=Math.sqrt(x.reduce((s,v)=>s+v*v,0)*y.reduce((s,v)=>s+v*v,0));
 return den?x.reduce((s,v,i)=>s+v*y[i],0)/den:0;
}

function relation(r,t,shift){
 const h=Array.from({length:20},(_,i)=>[0,1,2,3].map(j=>r[t-i-(shift?7*j:0)][j]));
 const pair=[];for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)pair.push([i,j]);
 const agreement=v=>mean(pair.map(([i,j])=>Math.sign(v[i])*Math.sign(v[j])));
 const cross=v=>mean(pair.map(([i,j])=>v[i]*v[j]));
 const dispersion=v=>mean(v.map(x=>(x-mean(v))**2));
 const a=h.map(agreement),c=h.map(cross),d=h.map(dispersion);
 const avgCorr=n=>mean(pair.map(([i,j])=>corr(h.slice(0,n).map(v=>v[i]),h.slice(0,n).map(v=>v[j]))));
 const c5=avgCorr(5),c20=avgCorr(20);
 return [a[0],mean(a.slice(0,5)),mean(a),mean(a.slice(0,5))-mean(a.slice(5,20)),c[0],mean(c.slice(0,5)),mean(c),d[0],mean(d.slice(0,5)),mean(d),c5,c20,c5-c20];
}

function sample(r,t){
 const base=marginal(r,t),same=relation(r,t,false),shift=relation(r,t,true);
 return {t,y:rms(r.slice(t+1,t+6).flat()),persistence:rms(r.slice(t-4,t+1).flat()),base,relation:base.concat(same),shift:base.concat(shift)};
}

function segment(r,start,end){
 const rows=[];for(let t=start+41;t+5<=end;t++)rows.push(sample(r,t));return rows;
}

function solve(A,b){
 const n=b.length,M=A.map((a,i)=>a.concat(b[i]));
 for(let i=0;i<n;i++){
  let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;
  if(Math.abs(M[p][i])<1e-12)throw Error("singular ridge");
  [M[i],M[p]]=[M[p],M[i]];const q=M[i][i];for(let j=i;j<=n;j++)M[i][j]/=q;
  for(let k=0;k<n;k++){if(k===i)continue;const q2=M[k][i];if(q2===0)continue;for(let j=i;j<=n;j++)M[k][j]-=q2*M[i][j];}
 }
 return M.map(a=>a[n]);
}

function fit(rows,kind,lambda){
 const n=rows.length,p=rows[0][kind].length,mu=Array.from({length:p},(_,j)=>mean(rows.map(x=>x[kind][j]))),sd=mu.map((m,j)=>Math.sqrt(mean(rows.map(x=>(x[kind][j]-m)**2)))||1),ym=mean(rows.map(x=>x.y));
 const A=Array.from({length:p},()=>Array(p).fill(0)),b=Array(p).fill(0);
 for(const x of rows){const z=x[kind].map((v,j)=>(v-mu[j])/sd[j]),dy=x.y-ym;for(let j=0;j<p;j++){b[j]+=z[j]*dy;for(let k=0;k<=j;k++)A[j][k]+=z[j]*z[k];}}
 for(let j=0;j<p;j++){for(let k=0;k<j;k++){A[j][k]/=n;A[k][j]=A[j][k];}A[j][j]=A[j][j]/n+lambda;b[j]/=n;}
 const w=solve(A,b);if(w.some(v=>!Number.isFinite(v)))throw Error("nonfinite fit");return {mu,sd,ym,w,kind,lambda};
}

function predict(m,x){return Math.max(0,m.ym+x[m.kind].reduce((s,v,j)=>s+(v-m.mu[j])/m.sd[j]*m.w[j],0));}

function errors(rows,p){return rows.map(x=>Math.abs(p(x)-x.y));}

function evaluate(rows,p){const es=errors(rows,p);return {n:es.length,mae:mean(es),rmse:Math.sqrt(mean(es.map(v=>v*v)))};}

function choose(train,val,kind){
 const candidates=[.01,.1,1,10].map(l=>{const model=fit(train,kind,l);return {model,val:evaluate(val,x=>predict(model,x))};});
 candidates.sort((a,b)=>a.val.mae-b.val.mae||a.model.lambda-b.model.lambda);return {selected:candidates[0].model,validation:candidates.map(c=>({lambda:c.model.lambda,...c.val}))};
}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function interval(d,block,seed){
 const rand=rng(seed),n=d.length,out=[];
 for(let i=0;i<2000;i++){let s=0,k=0;while(k<n){const start=Math.floor(rand()*(n-block+1));for(let j=0;j<block&&k<n;j++,k++)s+=d[start+j];}out.push(s/n);}
 out.sort((a,b)=>a-b);return {mean:mean(d),lo:out[49],hi:out[1949],block,replicates:2000};
}

function tests(){
 let n=0;const ok=v=>{if(!v)throw Error("test "+(n+1));n++;};
 ok(JSON.stringify(solve([[2,0],[0,4]],[6,8]))==="[3,2]");
 ok(Math.abs(corr([1,2,3],[2,4,6])-1)<1e-12);
 ok(Math.abs(corr([1,2,3],[6,4,2])+1)<1e-12);
 ok(corr([1,1],[2,3])===0);
 const a=Array.from({length:100},(_,t)=>[t%3-1,t%3-1,t%3-1,t%3-1]);ok(Math.abs(relation(a,60,false)[11]-1)<1e-12);
 const b=a.map((v,t)=>t>60?[999,999,999,999]:v);ok(JSON.stringify(marginal(a,60))===JSON.stringify(marginal(b,60)));ok(JSON.stringify(relation(a,60,false))===JSON.stringify(relation(b,60,false)));ok(JSON.stringify(relation(a,60,true))===JSON.stringify(relation(b,60,true)));
 ok(sample(a,60).y!==sample(b,60).y);
 ok(segment(a,0,49).every(x=>x.t>=41&&x.t+5<=49));
 ok(interval(Array(40).fill(2),10,1).lo===2);
 ok(interval(Array(40).fill(-2),10,1).hi===-2);
 const x=[{base:[0],y:1},{base:[1],y:3},{base:[2],y:5}];const m=fit(x,"base",.01);ok(Math.abs(predict(m,{base:[1]})-3)<1e-12);
 ok(Math.abs(predict(m,{base:[0]})-(3-2/1.01))<1e-12);
 const duplicate=fit(x.concat(x),"base",.01);ok(Math.abs(predict(duplicate,{base:[2]})-predict(m,{base:[2]}))<1e-12);
 const p=[[1,2,3,4],[2,4,6,8]],q=p.map(v=>v.map((a,j)=>a*(j+2)));ok(returns(p)[1].every((v,j)=>Math.abs(v-returns(q)[1][j])<1e-12));
 const inv=a.map(v=>v.map(x=>-x));ok(JSON.stringify(relation(a,60,false))===JSON.stringify(relation(inv,60,false)));
 let rejected=false;try{parse("bad")}catch{rejected=true}ok(rejected);return n;
}

function run(csv){
 const p=parse(csv),r=returns(p),s=scales(r,1115),z=normalized(r,s),train=segment(z,0,1115),val=segment(z,1116,1487),test=segment(z,1488,1859);
 const choices=Object.fromEntries(["base","relation","shift"].map(k=>[k,choose(train,val,k)]));
 const forecasts={constant:()=>mean(train.map(x=>x.y)),persistence:x=>x.persistence,...Object.fromEntries(Object.entries(choices).map(([k,c])=>[k,x=>predict(c.selected,x)]))};
 const scores=Object.fromEntries(Object.entries(forecasts).map(([k,f])=>[k,evaluate(test,f)]));
 const e1=errors(test,forecasts.base),e2=errors(test,forecasts.relation),e3=errors(test,forecasts.shift);
 const d=e1.map((v,i)=>v-e2[i]),dp=e3.map((v,i)=>v-e2[i]);
 const ci=interval(d,20,9009),sensitivity=[10,40].map(b=>interval(d,b,9009+b));
 const improvement=(scores.base.mae-scores.relation.mae)/scores.base.mae;
 const verdict=improvement>=.01&&ci.lo>0&&scores.relation.mae<scores.shift.mae&&scores.relation.mae<Math.min(scores.constant.mae,scores.persistence.mae)?"EXPLORATORY_GAIN_ON_THIS_HOLDOUT":"NOT_ESTABLISHED";
 return {status:verdict,tests:tests(),source_rows:p.length,scales:s,split:{train:{n:train.length,first:train[0].t+1,last:train[train.length-1].t+1},validation:{n:val.length,first:val[0].t+1,last:val[val.length-1].t+1},test:{n:test.length,first:test[0].t+1,last:test[test.length-1].t+1}},validation:Object.fromEntries(Object.entries(choices).map(([k,c])=>[k,{selected:c.selected.lambda,scores:c.validation}])),scores,relative_mae_improvement:improvement,paired_base_minus_relation:ci,block_sensitivity:sensitivity,paired_shift_minus_relation:interval(dp,20,9010),forecast_audit:test.map(x=>({anchor_row:x.t+1,target:x.y,base:forecasts.base(x),relation:forecasts.relation(x),shift:forecasts.shift(x)}))};
}
const fs=require("node:fs"),crypto=require("node:crypto");
if(process.argv.length!==3)throw Error("usage: node coherence_observer.js /path/to/EuStockMarkets.csv");
const bytes=fs.readFileSync(process.argv[2]);const blob=crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");if(blob!=="a487f31ccd9f262fea1bcaa66b301e6aa38e22cb")throw Error("source blob mismatch");const result=run(bytes.toString("utf8"));result.source_git_blob=blob;result.source_url="https://api.github.com/repos/vincentarelbundock/Rdatasets/git/blobs/a487f31ccd9f262fea1bcaa66b301e6aa38e22cb";result.parent="ed38dd71248487895485b55ce6e545f3eccd6c3d";result.supersedes_invalid_commit="3121f46008f479d64b3e55bdb2b503abf73fa177";console.log(JSON.stringify(result,null,2));
