"use strict";
// Observer 038: simultaneous lower prediction bound for realized information value.
function observer038(){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const range=n=>Array.from({length:n},(_,i)=>i),sum=a=>a.reduce((s,v)=>s+v,0),mean=a=>sum(a)/a.length;
 const costs=[1,2,4],lambda=.02,alpha=.1,eps=1e-12;
 const ix=m=>range(9).filter(j=>m&(1<<Math.floor(j/3))),cost=m=>sum(costs.filter((_,g)=>m&(1<<g)));
 const edges=range(8).flatMap(m=>range(3).filter(g=>!(m&(1<<g))).map(g=>({m,g,next:m|(1<<g)})));
 const sigmoid=z=>z>=0?1/(1+Math.exp(-z)):Math.exp(z)/(1+Math.exp(z)),loss=(p,y)=>(p-y)**2;
 function parse(csv){
  const lines=csv.trim().split(/\r?\n/),unquote=v=>v.trim().replace(/^"|"$/g,""),header=lines.shift().split(",").map(unquote);
  check(header.join(",")==="rownames,ID,V1,V2,V3,V4,V5,V6,V7,V8,V9,class"&&lines.length===699,"source schema/count");
  const rows=[],excluded=[0,0],total=[0,0];
  for(let i=0;i<lines.length;i++){
   const a=lines[i].split(",").map(unquote);check(a.length===12&&Number(a[0])===i+1&&a[1].length>0,"source identity");
   const y=["benign","malignant"].indexOf(a[11]);check(y>=0,"class");total[y]++;
   const x=a.slice(2,11).map(v=>{if(["","NA","?"].includes(v))return null;check(/^\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(Number(v)),"measurement");return Number(v);});
   if(x.includes(null)){excluded[y]++;continue;}rows.push({id:i+1,group:a[1],x,y});
  }
  check(rows.length===683&&sum(excluded)===16,"complete case count");
  return {rows,archive:{total,excluded,complete:rows.length}};
 }
 function split(rows){
  const ids=[...new Set(rows.map(r=>r.group))];let seed=380038;
  for(let i=ids.length-1;i>0;i--){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const j=Math.floor(seed*(i+1)/4294967296);[ids[i],ids[j]]=[ids[j],ids[i]];}
  const n=ids.length,ends=[0,.4,.6,.75,.875,1].map(f=>Math.floor(f*n)),keys=["fit","value","calibration","selection","test"],p={};
  for(let i=0;i<keys.length;i++){const s=new Set(ids.slice(ends[i],ends[i+1]));p[keys[i]]=rows.filter(r=>s.has(r.group));}
  const all=Object.values(p).flat();check(all.length===rows.length&&new Set(all.map(r=>r.id)).size===rows.length,"row split");
  const groupLists=Object.values(p).flatMap(a=>[...new Set(a.map(r=>r.group))]);check(groupLists.length===n&&new Set(groupLists).size===n&&Object.values(p).every(a=>a.length>0),"group split");
  return p;
 }
 function fit(rows){
  const mu=range(9).map(j=>mean(rows.map(r=>r.x[j]))),sd=range(9).map(j=>Math.sqrt(mean(rows.map(r=>(r.x[j]-mu[j])**2)))||1);
  const norm=(x,j)=>{check(typeof x[j]==="number"&&Number.isFinite(x[j]),"unobserved feature access");return (x[j]-mu[j])/sd[j];};
  const models=[];
  for(let m=0;m<8;m++){
   const cols=ix(m),d=cols.length+1,w=Array(d).fill(0),data=rows.map(r=>({y:r.y,v:[1,...cols.map(j=>norm(r.x,j))]}));
   for(let it=0;it<600;it++){const g=Array(d).fill(0);for(const r of data){let s=0;for(let j=0;j<d;j++)s+=w[j]*r.v[j];const e=sigmoid(s)-r.y;for(let j=0;j<d;j++)g[j]+=e*r.v[j];}for(let j=0;j<d;j++)w[j]-=.15*(g[j]/data.length+(j?.01*w[j]:0));}
   models.push({cols,w});
  }
  return {mu,sd,models,norm,predict:(m,x)=>{const a=models[m],v=[1,...a.cols.map(j=>norm(x,j))];return sigmoid(sum(v.map((q,j)=>q*a.w[j])));}};
 }
 function learn(f,rows){
  const data=rows.map(r=>{const l=range(8).map(m=>loss(f.predict(m,r.x),r.y));return {id:r.id,z:r.x.map((_,j)=>f.norm(r.x,j)),l};});
  function estimate(m,x,k){
   const cols=ix(m),z=cols.map(j=>f.norm(x,j));
   const near=m===0?data:data.map(r=>({r,d:sum(cols.map((j,i)=>(r.z[j]-z[i])**2))})).sort((a,b)=>a.d-b.d||a.r.id-b.r.id).slice(0,k).map(a=>a.r);
   check(near.length>0,"empty value sample");
   return costs.map((c,g)=>{if(m&(1<<g))return null;const a=near.map(r=>r.l[m]-r.l[m|(1<<g)]-lambda*c),mu=mean(a);return {mu,sd:Math.sqrt(mean(a.map(q=>(q-mu)**2)))};});
  }
  return {estimate};
 }
 function auditRow(f,v,r){
  const p=range(8).map(m=>f.predict(m,r.x)),l=p.map(q=>loss(q,r.y)),a=[];
  for(let m=0;m<7;m++){
   const e=v.estimate(m,r.x,40);
   for(let g=0;g<3;g++)if(!(m&(1<<g))){const net=l[m]-l[m|(1<<g)]-lambda*costs[g],mu=e[g].mu;a.push({m,g,mu,net,residual:mu-net});}
  }
  check(a.length===12,"all edges");return {id:r.id,group:r.group,edges:a,max_residual:Math.max(...a.map(q=>q.residual))};
 }
 function groupScores(a){
  const groups=new Map();
  for(const r of a)groups.set(r.group,Math.max(groups.get(r.group)??-Infinity,r.max_residual));
  return [...groups].map(([group,score])=>({group,score}));
 }
 function quantile(scores){
  const n=scores.length,k=Math.ceil((n+1)*(1-alpha));check(n>0&&scores.every(Number.isFinite),"calibration scores");return {n,k,q:k>n?null:[...scores].sort((a,b)=>a-b)[k-1]};
 }
 function coverage(a,q){
  const g=groupScores(a),covered=x=>q===null||x<=q+eps;
  return {groups:g.length,groups_covered:g.filter(x=>covered(x.score)).length,rows:a.length,rows_covered:a.filter(x=>covered(x.max_residual)).length,edges:a.length*12,edges_covered:sum(a.map(r=>r.edges.filter(e=>covered(e.residual)).length))};
 }
 function bestAction(m,stats,spec,q){
  let g=-1,best=0;
  if(spec.family==="bound"&&q===null)return -1;
  for(let j=0;j<3;j++)if(!(m&(1<<j))){
   const a=stats[j];check(a&&Number.isFinite(a.mu)&&Number.isFinite(a.sd)&&a.sd>=0,"invalid value estimate");
   const score=a.mu-(spec.family==="risk"?spec.beta*a.sd:spec.family==="bound"?q:0);
   if(score>best+eps){g=j;best=score;}
  }return g;
 }
 function execute(predict,estimate,spec,q,measure){
  const x=Array(9).fill(null),trace=[];let m=0,incurred=0,p=predict(m,x);
  while(m!==7){
   let g=-1,e=null,score=null;
   if(spec.family==="fixed")g=range(3).find(j=>(spec.mask&(1<<j))&&!(m&(1<<j)))??-1;
   else if(spec.family==="confidence"){if(Math.max(p,1-p)<spec.t)g=spec.order.find(j=>!(m&(1<<j)))??-1;}
   else if(["mean","risk","bound"].includes(spec.family)){const a=estimate(m,x,spec.k);g=bestAction(m,a,spec,q);if(g>=0){e=a[g];score=e.mu-(spec.family==="risk"?spec.beta*e.sd:spec.family==="bound"?q:0);}}
   else throw Error("unknown policy");
   if(g<0)break;
   check(!(m&(1<<g)),"duplicate acquisition");const before=p,prior=m;incurred+=costs[g];
   const v=measure(g);
   if(v===null||v===undefined){trace.push({g,prior,estimate:e,score,status:"UNKNOWN"});return {status:"UNKNOWN",mask:m,cost:incurred,p:null,trace};}
   check(Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),"group schema");for(let j=0;j<3;j++)x[g*3+j]=v[j];
   m|=1<<g;p=predict(m,x);trace.push({g,prior,estimate:e,score,before,after:p,status:"OBSERVED"});
  }
  check(incurred===cost(m),"cost conservation");return {status:"CONDITIONAL_SCORE",mask:m,cost:incurred,p,trace};
 }
 function allSpecs(){
  const p=range(8).map(mask=>({id:"fixed_"+mask,family:"fixed",mask}));
  for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j){const order=[i,j,3-i-j];for(const t of [.6,.7,.8,.9,.95,1.1])p.push({id:"confidence_"+order.join("")+"_t"+t,family:"confidence",order,t});}
  for(const k of [15,40,80])p.push({id:"mean_k"+k,family:"mean",k});
  for(const beta of [.25,.5,1])p.push({id:"risk_k40_b"+beta,family:"risk",k:40,beta});
  p.push({id:"bound_k40_a0.1",family:"bound",k:40});return p;
 }
 function evalPolicy(f,v,spec,q,rows){
  const ledger=[],masks=Array(8).fill(0);
  let brier=0,costSum=0,correct=0,steps=0,neg=0,negativeRows=0,net=0,noAction=0,predicted=0,estN=0,violations=0;
  for(const r of rows){
   const p=execute(f.predict,v.estimate,spec,q,g=>r.x.slice(g*3,g*3+3));check(p.status==="CONDITIONAL_SCORE","complete case");
   const l=loss(p.p,r.y),c=Number(p.p>.5),initial=loss(f.predict(0,[]),r.y);let rowNet=0,rowNeg=0;
   for(const a of p.trace){const gain=loss(a.before,r.y)-loss(a.after,r.y)-lambda*costs[a.g];a.net=gain;rowNet+=gain;steps++;if(gain< -eps){neg++;rowNeg++;}if(a.estimate!==null){estN++;predicted+=a.estimate.mu;if(spec.family==="bound"&&gain+eps<a.score)violations++;}}
   check(Math.abs(rowNet-(initial-l-lambda*p.cost))<1e-10,"net gain telescope");
   net+=rowNet;negativeRows+=Number(rowNeg>0);noAction+=Number(p.trace.length===0);brier+=l;costSum+=p.cost;correct+=Number(c===r.y);masks[p.mask]++;
   ledger.push({id:r.id,group:r.group,y:r.y,pred:c,brier:l,J:l+lambda*p.cost,net:rowNet,negativeSteps:rowNeg,...p});
  }
  const n=rows.length;return {metrics:{n,brier:brier/n,cost:costSum/n,J:(brier+lambda*costSum)/n,correct,accuracy:correct/n,masks,steps,net_negative_steps:neg,rows_any_negative:negativeRows,no_action:noAction,net_sum:net,estimated_steps:estN,estimated_net_sum:predicted,selected_bound_violations:violations},ledger};
 }
 function tests(){
  let checks=0;const ok=(x,m)=>{check(x,m);checks++;};
  ok(edges.length===12&&cost(7)===7,"edges/cost");
  ok(quantile(range(9)).q===8&&quantile([1,2]).q===null,"rank/unbounded");
  ok(quantile(Array(10).fill(.2)).q===.2,"ties");
  const t=[{group:"a",max_residual:.1,edges:Array(12).fill({residual:.1})},{group:"a",max_residual:.8,edges:Array(12).fill({residual:.8})},{group:"b",max_residual:.2,edges:Array(12).fill({residual:.2})}];
  ok(groupScores(t)[0].score===.8&&coverage(t,.3).groups_covered===1,"simultaneous hidden edge");
  const vals=[{mu:.2,sd:.4},{mu:.2,sd:.1},{mu:-.1,sd:0}];
  ok(bestAction(0,vals,{family:"mean"},null)===0,"mean tie");
  ok(bestAction(0,vals,{family:"risk",beta:1},null)===1,"risk adjustment");
  ok(bestAction(0,vals,{family:"bound"},.21)===-1&&bestAction(0,vals,{family:"bound"},null)===-1,"conservative stop");
  const pred=(m,x)=>{for(const j of range(9))check(ix(m).includes(j)?Number.isFinite(x[j]):x[j]===null,"observation leakage");return .5;};
  const f=execute(pred,()=>{throw Error("unexpected estimate");},{family:"fixed",mask:1},null,g=>{check(g===0,"unrequested");return [0,0,0];});
  ok(f.mask===1&&f.cost===1,"valid zero/lazy");
  const missing=execute(pred,()=>[],{family:"fixed",mask:2},null,()=>null);ok(missing.status==="UNKNOWN"&&missing.mask===0&&missing.p===null&&missing.cost===2,"unknown");
  const no=execute(pred,()=>vals,{family:"bound",k:40},.3,()=>{throw Error("unrequested");});ok(no.cost===0&&no.trace.length===0,"no action");
  const rows=range(40).map(i=>({id:i+1,group:"g"+Math.floor(i/2)})),p=split(rows);ok(Object.values(p).flatMap(r=>[...new Set(r.map(x=>x.group))]).length===20,"group isolation");
  ok(allSpecs().length===51&&new Set(allSpecs().map(x=>x.id)).size===51,"candidate grid");
  const toy={predict:(m,x)=>m===0?.5:1,norm:(x,j)=>x[j]},v=learn(toy,[{id:1,y:1,x:Array(9).fill(0)}]);
  ok(Math.abs(v.estimate(0,[],40)[0].mu-.23)<eps,"net value");
  const r={id:2,group:"t",y:1,x:Array(9).fill(0)},a=auditRow(toy,v,r);
  ok(a.edges.length===12&&Math.abs(a.max_residual)<eps,"all edge residuals");
  const e=evalPolicy(toy,v,{family:"mean",k:40},null,[r]);ok(e.metrics.steps===1&&e.metrics.cost===1&&Math.abs(e.metrics.net_sum-.23)<eps,"net telescope");
  return {checks};
 }
 function run(csv){
  const controls=tests(),{rows,archive}=parse(csv),p=split(rows),f=fit(p.fit),v=learn(f,p.value),specs=allSpecs();
  const calibration=p.calibration.map(r=>auditRow(f,v,r)),calibrationGroups=groupScores(calibration),bound=quantile(calibrationGroups.map(a=>a.score));
  const validation=specs.map(s=>({id:s.id,family:s.family,...evalPolicy(f,v,s,bound.q,p.selection).metrics})).sort((a,b)=>a.J-b.J||a.cost-b.cost||(a.id<b.id?-1:a.id>b.id?1:0));
  const selected={global:validation[0].id,fixed:validation.find(a=>a.family==="fixed").id,confidence:validation.find(a=>a.family==="confidence").id,mean:validation.find(a=>a.family==="mean").id,risk:validation.find(a=>a.family==="risk").id,bound:"bound_k40_a0.1",full:"fixed_7",zero:"fixed_0"};
  const result={};for(const id of new Set(Object.values(selected)))result[id]=evalPolicy(f,v,specs.find(s=>s.id===id),bound.q,p.test);
  // Only after all decisions: full hidden-feature/outcome audit of every possible edge.
  const testAudit=p.test.map(r=>auditRow(f,v,r)),paired={};
  for(const role of ["mean","risk","bound"])for(const ref of ["fixed","confidence"]){
   const a=result[selected[role]],b=result[selected[ref]],ds=a.ledger.map((r,i)=>{check(r.id===b.ledger[i].id,"paired identity");return r.J-b.ledger[i].J;});
   paired[role+"_vs_"+ref]={policy:selected[role],comparator:selected[ref],mean_delta_J:mean(ds),better:ds.filter(x=>x< -eps).length,worse:ds.filter(x=>x>eps).length,equal:ds.filter(x=>Math.abs(x)<=eps).length};
  }
  return {status:"FROZEN_SIMULTANEOUS_VALUE_UNCERTAINTY_EXPERIMENT",controls,archive,protocol:{seed:380038,lambda,alpha,group_costs:costs,candidate_count:specs.length,partitions:Object.fromEntries(Object.entries(p).map(([k,a])=>[k,{rows:a.map(r=>r.id),groups:[...new Set(a.map(r=>r.group))],class_counts:[a.filter(r=>r.y===0).length,a.filter(r=>r.y===1).length]}]))},bound,calibration:{coverage:coverage(calibration,bound.q),groups:calibrationGroups,rows:calibration},validation,selected,test:result,test_audit:{coverage:coverage(testAudit,bound.q),groups:groupScores(testAudit),rows:testAudit},paired,model_parameters:{mu:f.mu,sd:f.sd,models:f.models},limitations:["historical complete-case grouped single split; exchangeability not established","costs artificial; no clinical validity, diagnosis, medical guidance or live use","bound predicts realized net gain simultaneously across edges, not confidence in conditional mean","common logistic predictors and frozen candidate grid; no claim of novelty over conformal prediction"]};
 }
 return {run,tests};
}
const api=observer038();module.exports=api;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");if(process.argv[2]==="selftest"){console.log(JSON.stringify(api.tests()));}else{if(!process.argv[2])throw Error("usage: node uncertainty.js biopsy.csv | selftest");const meta=JSON.parse(fs.readFileSync(path.join(__dirname,"SOURCE.json"),"utf8")),bytes=fs.readFileSync(process.argv[2]);if(crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex")!==meta.git_blob)throw Error("source blob mismatch");console.log(JSON.stringify({...api.run(bytes.toString("utf8")),source:meta}));}}
