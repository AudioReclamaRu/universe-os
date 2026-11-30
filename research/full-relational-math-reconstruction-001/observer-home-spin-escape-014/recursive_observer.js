// Node >=18, deterministic, no dependencies. Bounded recursive time-series state models.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function mean(a){return a.reduce((s,v)=>s+v,0)/a.length;}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function synth(seed,n,kind){
 const rand=rng(seed),out=[];
 for(let i=0;i<n;i++){let x=0,v=0,a=0;const series=[];for(let t=0;t<180;t++){const e=(rand()+rand()+rand()-1.5)*2;
 if(kind==="stationary")x=.8*x+e;
 else if(kind==="velocity"){v=.8*v+e;x+=v;}
 else if(kind==="acceleration"){a=.8*a+e;v+=a;x+=v;}
 else if(kind==="step"){const m=t>=90?8:0;x=m+.8*(x-m)+e;}
 else throw Error("unknown generator");
 series.push(x);
 }out.push(series);}
 return out;
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,time,value"&&lines.length===240,"schema");
 return lines.map((l,i)=>{const a=l.split(",");check(a.length===3&&a.every(v=>v.trim()!=="")&&Number(a[0])===i+1&&Math.abs((Number(a[1])-1920)*12-i)<1e-6&&Number.isFinite(Number(a[2])),"bad source row");return Number(a[2]);});
}

function difference(a){return a.slice(1).map((v,i)=>v-a[i]);}

function layers(a,d){const out=[a.slice()];for(let i=0;i<d;i++)out.push(difference(out[i]));return out;}

function seasonal(a,s){return s===0?a.slice():a.slice(s).map((v,i)=>v-a[i]);}

function solve(A,b){
 const n=b.length,M=A.map((a,i)=>a.concat(b[i]));
 for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;check(Math.abs(M[p][i])>1e-12,"singular");[M[i],M[p]]=[M[p],M[i]];const q=M[i][i];for(let j=i;j<=n;j++)M[i][j]/=q;for(let k=0;k<n;k++){if(k===i)continue;const q2=M[k][i];for(let j=i;j<=n;j++)M[k][j]-=q2*M[i][j];}}return M.map(a=>a[n]);
}

function fit(seqs,d,p,lambda){
 const rows=[];
 for(const raw of seqs){const x=layers(raw,d)[d];for(let t=p;t<x.length;t++)rows.push({x:x.slice(t-p,t).reverse(),y:x[t]});}
 check(rows.length>p,"insufficient training");
 const n=rows.length,mu=Array.from({length:p},(_,j)=>mean(rows.map(r=>r.x[j]))),sd=mu.map((m,j)=>Math.sqrt(mean(rows.map(r=>(r.x[j]-m)**2)))||1),ym=mean(rows.map(r=>r.y));
 const A=Array.from({length:p},()=>Array(p).fill(0)),b=Array(p).fill(0);
 for(const r of rows){const z=r.x.map((v,j)=>(v-mu[j])/sd[j]);for(let j=0;j<p;j++){b[j]+=z[j]*(r.y-ym)/n;for(let k=0;k<=j;k++)A[j][k]+=z[j]*z[k]/n;}}
 for(let j=0;j<p;j++){A[j][j]+=lambda;for(let k=0;k<j;k++)A[k][j]=A[j][k];}
 const w=solve(A,b);check(w.every(Number.isFinite),"nonfinite");return {d,p,mu,sd,w,ym,lambda,n};
}

function arForecast(m,history,h){
 const xs=layers(history,m.d),top=xs[m.d],out=[];
 check(top.length>=m.p,"insufficient lag");
 for(let i=0;i<h;i++){
  const z=top.slice(-m.p).reverse(),y=m.ym+z.reduce((s,v,j)=>s+(v-m.mu[j])/m.sd[j]*m.w[j],0);
  top.push(y);for(let j=m.d-1;j>=0;j--)xs[j].push(xs[j][xs[j].length-1]+xs[j+1][xs[j+1].length-1]);out.push(xs[0][xs[0].length-1]);
 }return out;
}

function fitAll(train,s){
 const seqs=train.map(x=>seasonal(x,s));
 return {d0:fit(seqs,0,1,.001),d1:fit(seqs,1,1,.001),d2:fit(seqs,2,1,.001),ar12:fit(seqs,0,12,.01),mean:mean(seqs.flat())};
}

function names(){return ["d0","d1","d2","ar12","mean","last","local_trend"];}

function baselineNames(){return ["d0","ar12","mean","last","local_trend"];}

function forecast(m,raw,s,h){
 const r=seasonal(raw,s),last=r[r.length-1],slope=(last-r[r.length-7])/6;
 const q={mean:Array(h).fill(m.mean),last:Array(h).fill(last),local_trend:Array.from({length:h},(_,i)=>last+(i+1)*slope)};
 for(const k of ["d0","d1","d2","ar12"])q[k]=arForecast(m[k],r,h);
 if(s){check(h<=s,"horizon exceeds seasonal reconstruction");for(const k of names())q[k]=q[k].map((v,i)=>v+raw[raw.length-s+i]);}
 return q;
}

function evaluate(seqs,m,s,H,stride){
 const out=[],horizons=[1,3,H].filter((v,i,a)=>v<=H&&a.indexOf(v)===i),warm=s+14;
 for(let id=0;id<seqs.length;id++){const x=seqs[id];for(let t=warm-1;t+H<x.length;t+=stride){const p=forecast(m,x.slice(0,t+1),s,H);const es=Object.fromEntries(names().map(k=>[k,Object.fromEntries(horizons.map(h=>[h,Math.abs(p[k][h-1]-x[t+h])]))]));out.push({id,t,errors:es});}}
 check(out.length>0,"empty evaluation");
 return {n:out.length,trajectories:seqs.length,scores:Object.fromEntries(names().map(k=>[k,Object.fromEntries(horizons.map(h=>[h,mean(out.map(r=>r.errors[k][h]))]))])),rows:out};
}

function select(v,H){
 const scores=v.scores;const base=baselineNames().reduce((a,b)=>scores[b][H]<scores[a][H]?b:a,"d0");let level="d0",steps=[];
 for(const next of ["d1","d2"]){const gain=1-scores[next][H]/scores[level][H];const accepted=gain>=.02;steps.push({from:level,to:next,gain,accepted});if(!accepted)break;level=next;}
 const proposed=level!=="d0"&&scores[level][H]<=.98*scores[base][H];
 return {level,baseline:base,steps,proposed};
}

function bootstrap(groups,seed){
 const rand=rng(seed),out=[];for(let i=0;i<2000;i++){let sum=0,n=0;for(let j=0;j<groups.length;j++){const g=groups[Math.floor(rand()*groups.length)];sum+=g.sum;n+=g.n;}if(n)out.push(sum/n);}out.sort((a,b)=>a-b);
 return [out[Math.floor(.025*(out.length-1))],out[Math.floor(.975*(out.length-1))]];
}

function audit(test,choice,H,isSynthetic){
 const groups=new Map();
 for(const r of test.rows){const key=isSynthetic?r.id:Math.floor(r.t/12);const g=groups.get(key)||{sum:0,n:0};g.sum+=r.errors[choice.baseline][H]-r.errors[choice.level][H];g.n++;groups.set(key,g);}
 const gain=1-test.scores[choice.level][H]/test.scores[choice.baseline][H],qualified=groups.size>=20,interval=bootstrap([...groups.values()],1414);
 return {relative_gain:gain,groups:groups.size,grouping:isSynthetic?"INDEPENDENT_SIMULATED_TRAJECTORIES":"12_MONTH_ANCHOR_BLOCKS_NOT_INDEPENDENT",interval,qualified,status:!choice.proposed?"RETAIN_SIMPLER_OR_STRONGER_BASELINE":!qualified?"INSUFFICIENT_CONFIRMATION_SUPPORT":gain>=.02&&interval[0]>0?"SYNTHETIC_HOLDOUT_CONFIRMED":"FAILED_CONFIRMATION"};
}

function scenario(train,val,test,s,isSynthetic){
 const H=12,m=fitAll(train,s),v=evaluate(val,m,s,H,isSynthetic?12:1),choice=select(v,H),t=evaluate(test,m,s,H,isSynthetic?12:1);
 return {choice,validation:{n:v.n,scores:v.scores},test:{n:t.n,scores:t.scores,trajectories:t.trajectories},confirmation:audit(t,choice,H,isSynthetic),test_rows:t.rows};
}

function tests(){
 let n=0;const ok=v=>{check(v,"test "+(n+1));n++;};
 ok(JSON.stringify(difference([1,4,9]))==="[3,5]");ok(JSON.stringify(layers([0,1,4,9],2)[2])==="[2,2]");
 ok(JSON.stringify(seasonal([1,2,3,4],2))==="[2,2]");
 ok(JSON.stringify(solve([[2,1],[1,2]],[3,3]))==="[1,1]");
 const c={d:1,p:1,mu:[0],sd:[1],w:[0],ym:2};ok(JSON.stringify(arForecast(c,[0,2,4,6],3))==="[8,10,12]");
 const a={d:2,p:1,mu:[0],sd:[1],w:[0],ym:2};ok(JSON.stringify(arForecast(a,[0,1,4,9],3))==="[16,25,36]");
 const m=fit([[1,2,3,4,5,6,7]],0,1,.01),m2=fit([[1,2,3,4,5,6,7],[1,2,3,4,5,6,7]],0,1,.01);ok(Math.abs(arForecast(m,[5,6,7],1)[0]-arForecast(m2,[5,6,7],1)[0])<1e-12);
 ok(arForecast(m,[5,6,7],1)[0]>arForecast(m,[3,4,5],1)[0]);
 const raw=Array.from({length:60},(_,i)=>Math.sin(i*.4)+i*.02),z=fitAll([raw],0),p=forecast(z,raw.slice(0,40),0,12),r=raw.map((v,i)=>i>=40?v+10000:v);ok(JSON.stringify(p)===JSON.stringify(forecast(z,r.slice(0,40),0,12)));
 const v={scores:Object.fromEntries(names().map(k=>[k,{12:k==="d0"?1:k==="d1"?2:3}]))};ok(!select(v,12).proposed);v.scores.d1[12]=.8;v.scores.d2[12]=.6;ok(select(v,12).level==="d2");ok(select(v,12).proposed);
 const q=bootstrap([{sum:2,n:1},{sum:4,n:2}],14);ok(q[0]===2&&q[1]===2);
 ok(JSON.stringify(synth(8,2,"stationary"))===JSON.stringify(synth(8,2,"stationary")));ok(JSON.stringify(synth(8,2,"stationary"))!==JSON.stringify(synth(9,2,"stationary")));
 return n;
}

function run(csv){
 const x=parse(csv),synthetic={};
 for(const [i,k] of ["stationary","velocity","acceleration","step"].entries()){const seed=140000+i*10000;synthetic[k]=scenario(synth(seed+1,24,k),synth(seed+2,24,k),synth(seed+3,40,k),0,true);}
 const archive=scenario([x.slice(0,120)],[x.slice(120,180)],[x.slice(180,240)],12,false);
 return {status:"BOUNDED_STATE_AUGMENTATION_NOT_ONTOLOGY",tests:tests(),training_synthetic_per_kind:24,validation_synthetic_per_kind:24,test_synthetic_per_kind:40,series_length:180,archive_rows:x.length,archive_split:[120,60,60],synthetic,archive};
}
const fs=require("node:fs"),crypto=require("node:crypto");if(process.argv.length!==3)throw Error("usage: node recursive_observer.js nottem.csv");const b=fs.readFileSync(process.argv[2]);if(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!=="3b1ee77d5cd23826bceae0bfa7ec5a5886266ba4")throw Error("source identity");const result=run(b.toString("utf8"));result.source_git_blob="3b1ee77d5cd23826bceae0bfa7ec5a5886266ba4";result.parent="d5ad225e46a850895f68d03929e5c17793d281dc";console.log(JSON.stringify(result,null,2));
