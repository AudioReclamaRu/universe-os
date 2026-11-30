// Node >=18, deterministic, no dependencies. Read-only external metadata acquisition benchmark.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function mean(a){return a.reduce((s,v)=>s+v,0)/a.length;}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function shuffle(a,r){const b=a.slice();for(let i=b.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[b[i],b[j]]=[b[j],b[i]];}return b;}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,weight,Time,Chick,Diet"&&lines.length===578,"schema");
 const m=new Map();
 for(const [i,l] of lines.entries()){const f=l.split(",");check(f.length===5&&f.every(v=>v.trim()!==""),"missing field");const [row,w,t,id,d]=f.map(Number);check(row===i+1&&Number.isFinite(w)&&w>0&&[0,2,4,6,8,10,12,14,16,18,20,21].includes(t)&&Number.isSafeInteger(id)&&id>0&&[1,2,3,4].includes(d),"bad row");
  const x=m.get(id)||{id,d,w:{}};check(x.d===d&&!(t in x.w),"inconsistent subject");x.w[t]=w;m.set(id,x);}
 check(m.size===50,"subject count");
 return [...m.values()].sort((a,b)=>a.id-b.id);
}

function cohort(a){
 const eligible=[],excluded=[];
 for(const x of a){const times=[0,2,4,6,8],missing=times.filter(t=>!(t in x.w));if(missing.length||!(14 in x.w)){excluded.push({id:x.id,d:x.d,missing_prefix:missing,missing_target:!(14 in x.w)});continue;}eligible.push({id:x.id,d:x.d,h:times.map(t=>x.w[t]),y:x.w[14]});}
 return {eligible,excluded};
}

function partition(a,seed){
 const r=rng(seed),train=[],test=[];
 for(const d of [1,2,3,4]){const rows=shuffle(a.filter(x=>x.d===d),r);const n=Math.floor(rows.length/2);train.push(...rows.slice(0,n));test.push(...rows.slice(n));}
 return {train,test};
}

function features(h,d=null){
 check(h.length===5&&h.every(v=>Number.isFinite(v)&&v>0),"bad history");
 const base=[Math.log(h[0]),...h.slice(1).map((v,i)=>Math.log(v/h[i]))];
 if(d===null)return base;
 check([1,2,3,4].includes(d),"unknown channel");
 return base.concat([1,2,3,4].map(v=>+(v===d)));
}

function solve(A,b){
 const n=b.length,M=A.map((a,i)=>a.concat(b[i]));
 for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;check(Math.abs(M[p][i])>1e-12,"singular");[M[i],M[p]]=[M[p],M[i]];const q=M[i][i];for(let j=i;j<=n;j++)M[i][j]/=q;for(let k=0;k<n;k++){if(k===i)continue;const q2=M[k][i];for(let j=i;j<=n;j++)M[k][j]-=q2*M[i][j];}}return M.map(a=>a[n]);
}

function fit(rows,external,lambda=.1){
 const n=rows.length,X=rows.map(r=>features(r.h,external?r.d:null)),Y=rows.map(r=>Math.log(r.y/r.h[4])),p=X[0].length;
 const mu=Array.from({length:p},(_,j)=>mean(X.map(x=>x[j]))),sd=mu.map((m,j)=>Math.sqrt(mean(X.map(x=>(x[j]-m)**2)))||1),ym=mean(Y);
 const A=Array.from({length:p},()=>Array(p).fill(0)),b=Array(p).fill(0);
 for(let i=0;i<n;i++){const z=X[i].map((v,j)=>(v-mu[j])/sd[j]);for(let j=0;j<p;j++){b[j]+=z[j]*(Y[i]-ym)/n;for(let k=0;k<=j;k++)A[j][k]+=z[j]*z[k]/n;}}
 for(let j=0;j<p;j++){A[j][j]+=lambda;for(let k=0;k<j;k++)A[k][j]=A[j][k];}
 const w=solve(A,b);check(w.every(Number.isFinite),"nonfinite model");return {mu,sd,w,ym,external,lambda};
}

function predict(m,h,d=null){
 const f=features(h,m.external?d:null);check(f.length===m.w.length,"missing external channel");
 const y=h[4]*Math.exp(m.ym+f.reduce((s,v,j)=>s+(v-m.mu[j])/m.sd[j]*m.w[j],0));check(Number.isFinite(y)&&y>0,"invalid forecast");return y;
}

function homeForecasts(m,h,avgGrowth){return {ridge:predict(m,h),persistence:h[4],linear:Math.max(0,h[4]+3*(h[4]-h[2])/2),exponential:h[4]*Math.pow(h[4]/h[2],1.5),mean_growth:h[4]*Math.exp(avgGrowth)};}

function queryScore(m,h){const ps=[1,2,3,4].map(d=>predict(m,h,d));return {spread:Math.max(...ps)-Math.min(...ps),predictions:ps};}

function chooseQueries(rows,budget){
 check(Number.isSafeInteger(budget)&&budget>=0&&budget<=rows.length,"invalid acquisition budget");
 // Index is position in an independently shuffled batch, not subject ID or row rank.
 const ranked=rows.map((r,i)=>({i,spread:r.spread})).sort((a,b)=>b.spread-a.spread||a.i-b.i);return new Set(ranked.slice(0,budget).map(x=>x.i));
}

function externalOrHome(home,m,h,d){if(d===null)return {p:home,acquired:false,status:"UNKNOWN_FALLBACK"};return {p:predict(m,h,d),acquired:true,status:"EXTERNAL_RECORDED"};}

function score(rows,key){const es=rows.map(r=>Math.abs(r.pred[key]-r.y));return {n:es.length,mae:mean(es),rmse:Math.sqrt(mean(es.map(v=>v*v)))};}

function ci(rows,a,b,seed){const r=rng(seed),out=[];for(let i=0;i<2000;i++){let sum=0;for(let j=0;j<rows.length;j++){const v=rows[Math.floor(r()*rows.length)];sum+=Math.abs(v.pred[a]-v.y)-Math.abs(v.pred[b]-v.y);}out.push(sum/rows.length);}out.sort((a,b)=>a-b);return {interval:[out[49],out[1949]],draws:2000};}

function empiricalPairs(a){let same=0,different=0;const witnesses=[];for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)if(a[i].h.every((v,k)=>v===a[j].h[k])){same++;if(a[i].d!==a[j].d){different++;witnesses.push({a:a[i].id,b:a[j].id,h:a[i].h,diets:[a[i].d,a[j].d],targets:[a[i].y,a[j].y]});}}return {same_history_pairs:same,different_channel_pairs:different,witnesses};}

function tests(){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;};
 ok(JSON.stringify(solve([[2,1],[1,2]],[3,3]))==="[1,1]");
 const h=[40,50,60,70,80],z=features(h);ok(z.length===5);ok(features(h,2).slice(5).join()==="0,1,0,0");
 const a=Array.from({length:16},(_,i)=>({id:i,d:i%4+1,h:h.slice(),y:100+20*(i%4)}));
 const m=fit(a,true),home=fit(a,false);
 ok(predict(m,h,4)>predict(m,h,1));ok(Math.abs(predict(home,h)-80*Math.exp(mean(a.map(r=>Math.log(r.y/80)))))<1e-10);
 const dup=fit(a.concat(a),true);ok(Math.abs(predict(dup,h,4)-predict(m,h,4))<1e-9);
 const s=queryScore(m,h);ok(s.spread>0&&s.predictions.length===4);ok(JSON.stringify(queryScore(m,h))===JSON.stringify(queryScore(m,h.slice())));
 ok(externalOrHome(123,m,h,null).p===123);ok(!externalOrHome(123,m,h,null).acquired);
 const chosen=chooseQueries([{spread:1},{spread:5},{spread:2}],1);ok(chosen.size===1&&chosen.has(1));ok(chooseQueries([{spread:1}],0).size===0);
 const parts=partition(a,15);ok(parts.train.length===8&&parts.test.length===8);ok(!parts.train.some(x=>parts.test.some(y=>y.id===x.id)));
 ok(empiricalPairs(a).different_channel_pairs>0);ok(!features(h).some(v=>!Number.isFinite(v)));
 let bad=false;try{predict(m,h,null)}catch{bad=true}ok(bad);return n;
}

function run(csv){
 const raw=parse(csv),{eligible,excluded}=cohort(raw),{train,test}=partition(eligible,150015),home=fit(train,false),ext=fit(train,true),avgGrowth=mean(train.map(x=>Math.log(x.y/x.h[4])));
 // Test order is randomized independent of weights; label and target withheld from acquisition decision.
 const batch=shuffle(test,rng(151015)),requests=batch.map(x=>queryScore(ext,x.h)),budget=Math.floor(batch.length/2),selected=chooseQueries(requests,budget);
 const random=rng(152015),wrongLabels=shuffle(batch.map(x=>x.d),rng(153015));
 const rows=batch.map((x,i)=>{const hp=homeForecasts(home,x.h,avgGrowth);const full=externalOrHome(hp.ridge,ext,x.h,x.d),acq=externalOrHome(hp.ridge,ext,x.h,selected.has(i)?x.d:null);return {id:x.id,d:x.d,h:x.h,y:x.y,spread:requests[i].spread,queried:selected.has(i),pred:{...hp,external:full.p,selective:acq.p,shuffled_channel:predict(ext,x.h,wrongLabels[i])}};});
 const names=["ridge","persistence","linear","exponential","mean_growth","external","selective","shuffled_channel"],scores=Object.fromEntries(names.map(k=>[k,score(rows,k)]));
 const randomMAE=[];for(let i=0;i<2000;i++){const idx=new Set(shuffle(rows.map((_,j)=>j),random).slice(0,budget));randomMAE.push(mean(rows.map((x,j)=>Math.abs(x.pred[idx.has(j)?"external":"ridge"]-x.y))));}randomMAE.sort((a,b)=>a-b);
 const interval=ci(rows,"ridge","external",154015),gain=1-scores.external.mae/scores.ridge.mae;
 const qualifies=rows.length>=40;const pass=qualifies&&gain>=.02&&interval.interval[0]>0&&scores.external.mae<Math.min(...["persistence","linear","exponential","mean_growth","shuffled_channel"].map(k=>scores[k].mae));
 return {status:!qualifies?"EXPLORATORY_INSUFFICIENT_TEST_SUBJECTS":pass?"EXPLORATORY_GAIN_ON_THIS_HOLDOUT":"NOT_ESTABLISHED",tests:tests(),raw_measurements:578,subjects:raw.length,eligible_subjects:eligible.length,excluded,train_ids:train.map(x=>x.id),test_ids:test.map(x=>x.id),group_counts:[1,2,3,4].map(d=>({d,train:train.filter(x=>x.d===d).length,test:test.filter(x=>x.d===d).length})),scores,relative_gain:gain,paired_gain_grams:interval,query:{budget,acquired:selected.size,random_budget_mean_mae:mean(randomMAE),random_budget_percentile:[randomMAE[49],randomMAE[1949]],fraction_random_at_least_as_good:randomMAE.filter(v=>v<=scores.selective.mae).length/randomMAE.length},history_collision_audit:empiricalPairs(eligible),rows};
}
const fs=require("node:fs"),crypto=require("node:crypto");if(process.argv.length!==3)throw Error("usage: node external_observer.js ChickWeight.csv");const b=fs.readFileSync(process.argv[2]);if(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!=="870bf07b9753d1cef30e4b075ed34f8e96cb04ac")throw Error("source identity");const result=run(b.toString("utf8"));result.source_git_blob="870bf07b9753d1cef30e4b075ed34f8e96cb04ac";result.parent="894f3b5c021fdb600e7a059461ab4fcb1a4dcec3";console.log(JSON.stringify(result,null,2));
