"use strict";
// Observer 037: learned value of evidence vs matched fixed acquisition policies.
function observer037(){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const range=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((s,v)=>s+v,0),mean=a=>sum(a)/a.length;
 const labels=["bus","opel","saab","van"],costs=[1,2,4],lambda=0.02;
 const lex=(a,b)=>a<b?-1:a>b?1:0;
 const indices=m=>range(18).filter(j=>m&(1<<Math.floor(j/6)));
 const cost=m=>sum(costs.filter((_,g)=>m&(1<<g)));
 function softmax(z){const u=Math.max(...z),a=z.map(x=>Math.exp(x-u)),s=sum(a);return a.map(x=>x/s);}
 function brier(p,y){return sum(p.map((q,j)=>(q-Number(j===y))**2));}
 function argmax(p){let best=0;for(let j=1;j<p.length;j++)if(p[j]>p[best])best=j;return best;}
 function parse(csv){
  const a=csv.trim().split(/\r?\n/),h=a.shift().split(",").map(x=>x.replace(/^"|"$/g,""));
  check(h.length===20&&h[0]==="rownames"&&h[19]==="Class"&&new Set(h).size===20&&a.length===846,"source schema");
  const rows=a.map((l,i)=>{const s=l.split(",").map(x=>x.replace(/^"|"$/g,""));check(s.length===20&&Number(s[0])===i+1,"row identity");const y=labels.indexOf(s[19]);check(y>=0,"class");const x=s.slice(1,19).map(v=>{check(/^-?\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(Number(v)),"measurement");return Number(v);});return {id:i+1,y,x};});
  check(new Set(rows.map(r=>r.y)).size===4,"all classes");return {rows,features:h.slice(1,19)};
 }
 function split(rows){
  const a=[...rows];let seed=370037;
  for(let i=a.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=Math.floor(seed*(i+1)/4294967296);[a[i],a[j]]=[a[j],a[i]];}
  const p={fit:a.slice(0,400),value:a.slice(400,550),selection:a.slice(550,700),test:a.slice(700)};
  check([400,150,150,146].every((n,i)=>Object.values(p)[i].length===n),"partition sizes");
  const ids=Object.values(p).flat().map(r=>r.id);check(ids.length===846&&new Set(ids).size===846,"partition overlap");return p;
 }
 function fit(rows){
  const mu=range(18).map(j=>mean(rows.map(r=>r.x[j]))),sd=range(18).map(j=>Math.sqrt(mean(rows.map(r=>(r.x[j]-mu[j])**2)))||1);
  function normalize(x,j){check(typeof x[j]==="number"&&Number.isFinite(x[j]),"unobserved feature access");return (x[j]-mu[j])/sd[j];}
  const models=[];
  for(let m=0;m<8;m++){
   const ix=indices(m),d=ix.length+1,w=range(4).map(()=>Array(d).fill(0));
   const z=rows.map(r=>({y:r.y,v:[1,...ix.map(j=>normalize(r.x,j))]}));
   for(let it=0;it<500;it++){
    const g=range(4).map(()=>Array(d).fill(0));
    for(const r of z){
     const logits=w.map(c=>{let s=0;for(let j=0;j<d;j++)s+=c[j]*r.v[j];return s;});
     const p=softmax(logits);
     for(let k=0;k<4;k++){const e=p[k]-Number(k===r.y);for(let j=0;j<d;j++)g[k][j]+=e*r.v[j];}
    }
    for(let k=0;k<4;k++)for(let j=0;j<d;j++)w[k][j]-=0.15*(g[k][j]/z.length+(j?0.01*w[k][j]:0));
   }
   models.push({ix,w});
  }
  return {mu,sd,models,predict:(m,x)=>{
   const {ix,w}=models[m],v=[1,...ix.map(j=>normalize(x,j))];
   return softmax(w.map(c=>sum(c.map((a,j)=>a*v[j]))));
  },normalize};
 }
 function learn(f,rows){
  const data=rows.map(r=>({id:r.id,z:r.x.map((_,j)=>f.normalize(r.x,j)),loss:range(8).map(m=>brier(f.predict(m,r.x),r.y))}));
  return {estimate(m,x,k){
   const ix=indices(m),v=ix.map(j=>f.normalize(x,j));
   const near=m===0?data:data.map(r=>({r,d:sum(ix.map((j,i)=>(r.z[j]-v[i])**2))})).sort((a,b)=>a.d-b.d||a.r.id-b.r.id).slice(0,k).map(o=>o.r);
   return costs.map((_,g)=>m&(1<<g)?null:mean(near.map(r=>r.loss[m]-r.loss[m|(1<<g)])));
  }};
 }
 function bestAction(m,gains){
  let g=-1,best=0;
  for(let j=0;j<3;j++)if(!(m&(1<<j))){check(Number.isFinite(gains[j]),"invalid gain");const n=gains[j]-lambda*costs[j];if(n>best+1e-12){best=n;g=j;}}
  return g;
 }
 function execute(predict,estimate,spec,measure){
  const x=Array(18).fill(null),trace=[];let m=0,incurred=0,p=predict(m,x);
  while(m!==7){
   let g=-1,gain=null;
   if(spec.family==="fixed"){g=range(3).find(j=>(spec.mask&(1<<j))&&!(m&(1<<j)))??-1;}
   else if(spec.family==="confidence"){if(Math.max(...p)<spec.t)g=spec.order.find(j=>!(m&(1<<j)))??-1;}
   else if(spec.family==="value"){const gs=estimate(m,x,spec.k);g=bestAction(m,gs);if(g>=0)gain=gs[g];}
   else throw Error("unknown policy");
   if(g<0)break;
   check(!(m&(1<<g)),"duplicate acquisition");
   const before=p,prior=m;incurred+=costs[g];
   const v=measure(g);
   if(v===null||v===undefined){trace.push({g,prior,estimated_gain:gain,status:"UNKNOWN"});return {status:"UNKNOWN",mask:m,cost:incurred,p:null,trace};}
   check(Array.isArray(v)&&v.length===6&&v.every(q=>typeof q==="number"&&Number.isFinite(q)),"group schema");
   for(let j=0;j<6;j++)x[g*6+j]=v[j];
   m|=1<<g;p=predict(m,x);
   trace.push({g,prior,estimated_gain:gain,before,after:p,status:"OBSERVED"});
  }
  check(incurred===cost(m),"cost conservation");return {status:"CONDITIONAL_SCORE",mask:m,cost:incurred,p,trace};
 }
 function allSpecs(){
  const p=[];
  for(let m=0;m<8;m++)p.push({id:"fixed_"+m,family:"fixed",mask:m});
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j){const o=[i,j,3-i-j];for(const t of [0.5,0.6,0.7,0.8,0.9,1.1])p.push({id:"confidence_"+o.join("")+"_t"+t,family:"confidence",order:o,t});}
  for(const k of [15,40,80])p.push({id:"value_k"+k,family:"value",k});return p;
 }
 function evalPolicy(f,v,spec,rows){
  const ledger=[],conf=range(4).map(()=>Array(4).fill(0)),masks=Array(8).fill(0);
  let costSum=0,loss=0,correct=0,stepN=0,estSum=0,realSum=0,netSum=0,netNeg=0;
  for(const r of rows){
   const p=execute(f.predict,v.estimate,spec,g=>r.x.slice(g*6,g*6+6));check(p.status==="CONDITIONAL_SCORE","complete source required");
   const l=brier(p.p,r.y),c=argmax(p.p),initial=brier(f.predict(0,[]),r.y);let telescope=0;
   for(const a of p.trace){
    const real=brier(a.before,r.y)-brier(a.after,r.y);a.realized_gain=real;telescope+=real;
    if(a.estimated_gain!==null){stepN++;estSum+=a.estimated_gain;realSum+=real;netSum+=real-lambda*costs[a.g];if(real-lambda*costs[a.g]<0)netNeg++;}
   }
   check(Math.abs(telescope-(initial-l))<1e-10,"gain telescoping");
   costSum+=p.cost;loss+=l;correct+=Number(c===r.y);conf[r.y][c]++;masks[p.mask]++;
   ledger.push({id:r.id,y:r.y,pred:c,brier:l,J:l+lambda*p.cost,...p});
  }
  const n=rows.length;
  return {metrics:{n,brier:loss/n,cost:costSum/n,J:(loss+lambda*costSum)/n,correct,accuracy:correct/n,confusion:conf,masks,acquisition:{count:stepN,estimated_sum:estSum,realized_sum:realSum,net_realized_sum:netSum,net_negative_count:netNeg}},ledger};
 }
 function tests(){
  let checks=0;const ok=(v,m)=>{check(v,m);checks++;};
  ok(brier([1,0,0,0],0)===0&&brier([1,0,0,0],1)===2,"Brier extremes");
  ok(softmax([1000,1000,1000,1000]).every(x=>x===0.25),"stable softmax");
  ok(bestAction(0,[0,0,0])===-1,"no gain");
  ok(bestAction(0,[0.01,0.1,0.02])===1,"positive net gain");
  ok(bestAction(0,[0.01,0.03,0.07])===-1,"positive gross negative net");
  ok(bestAction(0,[0.06,0.08,0])===0,"tie by group");
  ok(bestAction(1,[null,0.08,0])===1,"acquired excluded");
  const pred=(m,x)=>{for(const j of indices(m))check(Number.isFinite(x[j]),"observed group");for(const j of range(18).filter(j=>!indices(m).includes(j)))check(x[j]===null,"leaked observation");return [0.25,0.25,0.25,0.25];};
  const fixed=execute(pred,()=>{throw Error("unexpected estimate");},{family:"fixed",mask:1},g=>{check(g===0,"unselected observation");return Array(6).fill(0);});
  ok(fixed.mask===1&&fixed.cost===1&&fixed.trace.length===1,"valid zero and lazy callback");
  const missing=execute(pred,()=>[],{family:"fixed",mask:2},()=>null);
  ok(missing.status==="UNKNOWN"&&missing.cost===2&&missing.mask===0&&missing.p===null,"unknown not zero");
  const no=execute(pred,()=>[0,0,0],{family:"value",k:15},()=>{throw Error("unused sensor");});
  ok(no.cost===0&&no.trace.length===0,"no acquisition");
  const once=execute(pred,(m)=>m===0?[0.1,0,0]:[null,0,0],{family:"value",k:15},g=>{check(g===0,"wrong group");return Array(6).fill(1);});
  ok(once.cost===1&&once.trace.length===1,"stop on low marginal value");
  const p=split(range(846).map(i=>({id:i+1})));ok(p.test.length===146&&JSON.stringify(p)===JSON.stringify(split(range(846).map(i=>({id:i+1})))),"fixed split");
  ok(allSpecs().length===47&&new Set(allSpecs().map(p=>p.id)).size===47,"candidate grid");
  const toyF={predict:(m,x)=>m===0?[0.25,0.25,0.25,0.25]:[1,0,0,0],normalize:(x,j)=>x[j]};
  const vv=learn(toyF,[{id:1,y:0,x:Array(18).fill(0)}]);ok(vv.estimate(0,[],15).every(x=>x===0.75),"learned realized gain");
  const t=evalPolicy(toyF,vv,{family:"value",k:15},[{id:2,y:0,x:Array(18).fill(0)}]);ok(t.metrics.cost===1&&t.metrics.brier===0&&t.metrics.acquisition.net_realized_sum===0.73,"gain accounting");
  return {checks};
 }
 function run(csv){
  const controls=tests(),{rows,features}=parse(csv),p=split(rows),f=fit(p.fit),v=learn(f,p.value),specs=allSpecs();
  const validation=specs.map(s=>({id:s.id,family:s.family,...evalPolicy(f,v,s,p.selection).metrics})).sort((a,b)=>a.J-b.J||a.cost-b.cost||lex(a.id,b.id));
  const selected={global:validation[0].id,value:validation.find(a=>a.family==="value").id,fixed:validation.find(a=>a.family==="fixed").id,confidence:validation.find(a=>a.family==="confidence").id,full:"fixed_7",zero:"fixed_0"};
  const result={};for(const id of new Set(Object.values(selected)))result[id]=evalPolicy(f,v,specs.find(s=>s.id===id),p.test);
  const a=result[selected.value],paired={};
  for(const role of ["fixed","confidence"]){
   const b=result[selected[role]],ds=a.ledger.map((r,i)=>{const q=b.ledger[i];check(q.id===r.id,"pair identity");return r.J-q.J;});
   paired[role]={comparator:selected[role],mean_delta_J:mean(ds),better:ds.filter(x=>x< -1e-12).length,worse:ds.filter(x=>x>1e-12).length,equal:ds.filter(x=>Math.abs(x)<=1e-12).length};
  }
  return {status:"FROZEN_COST_SENSITIVE_INFORMATION_VALUE_EXPERIMENT",controls,protocol:{seed:370037,lambda,classes:labels,features,group_costs:costs,groups:range(3).map(g=>features.slice(6*g,6*g+6)),partitions:Object.fromEntries(Object.entries(p).map(([k,v])=>[k,v.map(r=>r.id)])),class_counts:Object.fromEntries(Object.entries(p).map(([k,v])=>[k,range(4).map(c=>v.filter(r=>r.y===c).length)])),candidate_count:specs.length},validation,selected,test:result,paired,model_parameters:{mu:f.mu,sd:f.sd,models:f.models},limitations:["retrospective single split and known public dataset","illustrative group costs and artificial grouping of precomputed descriptors","local myopic expected gain estimate, not guaranteed gain or optimal global policy","common multinomial mask predictors and fixed candidate grid","no live, physical causal, trading or ontology admission"]};
 }
 return {run,tests};
}
const api=observer037();module.exports=api;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");if(process.argv[2]==="selftest"){console.log(JSON.stringify(api.tests()));}else{if(!process.argv[2])throw Error("usage: node information_value.js Vehicle.csv | selftest");const meta=JSON.parse(fs.readFileSync(path.join(__dirname,"SOURCE.json"),"utf8")),bytes=fs.readFileSync(process.argv[2]);if(crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex")!==meta.git_blob)throw Error("source blob mismatch");console.log(JSON.stringify({...api.run(bytes.toString("utf8")),source:meta},null,2));}}
