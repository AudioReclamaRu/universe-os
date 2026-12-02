"use strict";
// Observer 035: finite competing hypotheses, conditional consensus, empirical model boundary.
function observer035(){
 const check=(v,m)=>{if(!v)throw Error(m)};
 const seq=n=>Array.from({length:n},(_,i)=>i);
 const cmp=(a,b)=>a.hit!==b.hit?b.hit-a.hit:a.total!==b.total?a.total-b.total:a.worst-b.worst;
 const pure=r=>r.every(x=>x.y===r[0].y);
 function validate(rows,d){
  check(Array.isArray(rows)&&rows.length>0&&rows.length<=1000&&Number.isInteger(d)&&d>=1&&d<=8,"finite catalogue");
  check(new Set(rows.map(r=>r.id)).size===rows.length,"duplicate identity");
  for(const r of rows)check(Number.isSafeInteger(r.id)&&typeof r.y==="string"&&r.y.length>0&&Array.isArray(r.x)&&r.x.length===d&&r.x.every(Number.isSafeInteger),"hypothesis schema");
 }
 function partition(rows,j){
  const g=new Map();
  for(const r of rows){const v=r.x[j];if(!g.has(v))g.set(v,[]);g.get(v).push(r);}
  return g;
 }
 function leaf(rows){
  const agreement=pure(rows);
  return {hit:agreement?rows.length:0,total:0,worst:0,tree:{kind:agreement?"CONDITIONAL":"AMBIGUOUS",...(agreement?{label:rows[0].y}:{}),support:rows.length}};
 }
 function combine(rows,j,choices){
  const branches={};let hit=0,total=rows.length,worst=0;
  for(const [reading,p] of choices){branches[reading]=p.tree;hit+=p.hit;total+=p.total;worst=Math.max(worst,p.worst+1);}
  return {hit,total,worst,tree:{kind:"MEASURE",j,support:rows.length,branches}};
 }
 function exact(rows,d,budget){
  validate(rows,d);check(Number.isInteger(budget)&&budget>=0&&budget<=d,"budget");
  const memo=new Map();
  function solve(r,mask,b){
   const key=mask+"/"+b+"/"+r.map(x=>x.id).join(",");
   if(memo.has(key))return memo.get(key);
   let best=leaf(r);
   if(best.hit!==r.length&&b>0){
    for(let j=0;j<d;j++)if(!(mask&(1<<j))){
     const p=combine(r,j,[...partition(r,j)].map(([v,g])=>[v,solve(g,mask|(1<<j),b-1)]));
     if(cmp(p,best)<0)best=p;
    }
   }
   memo.set(key,best);return best;
  }
  return solve(rows,0,budget);
 }
 function permutations(d,b){
  const out=[];function go(a){if(a.length===b){out.push(a);return;}for(let j=0;j<d;j++)if(!a.includes(j))go([...a,j]);}go([]);return out;
 }
 function fixed(rows,d,b){
  let best=null,order=null;
  for(const ord of permutations(d,b)){
   function make(r,i){
    const l=leaf(r);if(l.hit===r.length||i===ord.length)return l;
    const j=ord[i];return combine(r,j,[...partition(r,j)].map(([v,g])=>[v,make(g,i+1)]));
   }
   const p=make(rows,0);if(best===null||cmp(p,best)<0){best=p;order=ord;}
  }
  return {...best,order};
 }
 function impurity(rows){
  const counts=new Map();for(const r of rows)counts.set(r.y,(counts.get(r.y)||0)+1);
  return rows.length-[...counts.values()].reduce((s,n)=>s+n*n,0)/rows.length;
 }
 function greedy(rows,d,b){
  function go(r,mask,left){
   const l=leaf(r);if(l.hit===r.length||left===0)return l;
   let selected=-1,score=Infinity,groups;
   for(let j=0;j<d;j++)if(!(mask&(1<<j))){
    const g=partition(r,j),v=[...g.values()].reduce((s,x)=>s+impurity(x),0);
    if(v<score-1e-12){selected=j;score=v;groups=g;}
   }
   return combine(r,selected,[...groups].map(([v,g])=>[v,go(g,mask|(1<<selected),left-1)]));
  }
  return go(rows,0,b);
 }
 function execute(tree,measure,b){
  let node=tree;const trace=[],used=new Set();
  while(node.kind==="MEASURE"){
   const j=node.j;
   check(!used.has(j)&&trace.length<b,"policy violates acquisition budget");used.add(j);
   const reading=measure(j);
   if(reading===null||reading===undefined){trace.push({j,status:"UNKNOWN"});return {kind:"UNKNOWN_READING",trace};}
   check(Number.isSafeInteger(reading),"invalid non-integer reading");trace.push({j,reading});
   if(!Object.prototype.hasOwnProperty.call(node.branches,reading))return {kind:"MODEL_OUTSIDE_SUPPORT",trace};
   node=node.branches[reading];
  }
  check(node.kind==="CONDITIONAL"||node.kind==="AMBIGUOUS","terminal");
  return {kind:node.kind,...(node.kind==="CONDITIONAL"?{label:node.label}:{}),trace,support:node.support};
 }
 function verify(rows,p,b){
  let hit=0,total=0,worst=0;
  for(const r of rows){
   const o=execute(p.tree,j=>r.x[j],b);
   check(o.kind==="CONDITIONAL"||o.kind==="AMBIGUOUS","training support");
   if(o.kind==="CONDITIONAL"){check(o.label===r.y,"in-catalogue false consensus");hit++;}
   total+=o.trace.length;worst=Math.max(worst,o.trace.length);
  }
  check(hit===p.hit&&total===p.total&&worst===p.worst,"policy objective mismatch");
 }
 // Independent exhaustive recursion for small catalogues. No DP, partition,
 // leaf, combine, tree execution, or comparator helper used.
 function oracle(rows,d,b){
  function recurse(indices,available,left){
   const n=indices.length;
   if(indices.every(i=>rows[i].y===rows[indices[0]].y))return [n,0,0];
   let best=[0,0,0];
   if(left){
    for(const j of available){
     const values=[...new Set(indices.map(i=>rows[i].x[j]))];
     const child=values.map(v=>recurse(indices.filter(i=>rows[i].x[j]===v),available.filter(k=>k!==j),left-1));
     const s=[child.reduce((a,x)=>a+x[0],0),n+child.reduce((a,x)=>a+x[1],0),1+Math.max(...child.map(x=>x[2]))];
     if(s[0]>best[0]||(s[0]===best[0]&&(s[1]<best[1]||(s[1]===best[1]&&s[2]<best[2]))))best=s;
    }
   }return best;
  }
  return recurse(seq(rows.length),seq(d),b);
 }
 function stats(){
  return {n:0,correct:0,wrong:0,ambiguous:0,outside:0,unknown:0,cost_sum:0,cost_max:0,wrong_full_outside:0,wrong_full_ambiguous:0,wrong_full_false_consensus:0};
 }
 function audit(rows,test){
  const s=rows.filter(r=>r.x.every((v,j)=>v===test.x[j]));
  if(!s.length)return "outside";
  if(!pure(s))return "ambiguous";
  return s[0].y===test.y?"correct":"wrong";
 }
 function evaluate(rows,test,p,b){
  const s=stats(),ledger=[];
  for(const r of test){
   const o=execute(p.tree,j=>r.x[j],b),full=audit(rows,r);
   let outcome;
   if(o.kind==="CONDITIONAL")outcome=o.label===r.y?"correct":"wrong";
   else outcome={AMBIGUOUS:"ambiguous",MODEL_OUTSIDE_SUPPORT:"outside",UNKNOWN_READING:"unknown"}[o.kind];
   check(outcome!==undefined,"outcome");
   s.n++;s[outcome]++;s.cost_sum+=o.trace.length;s.cost_max=Math.max(s.cost_max,o.trace.length);
   if(outcome==="wrong"){
    check(full!=="correct","full catalogue cannot reverse supported consensus");
    s[{outside:"wrong_full_outside",ambiguous:"wrong_full_ambiguous",wrong:"wrong_full_false_consensus"}[full]]++;
   }
   ledger.push({id:r.id,truth:r.y,outcome,trace:o.trace,...(o.label!==undefined?{label:o.label}:{}),full_support_audit:full});
  }
  check(s.correct+s.wrong+s.ambiguous+s.outside+s.unknown===s.n,"outcome conservation");
  check(s.wrong_full_outside+s.wrong_full_ambiguous+s.wrong_full_false_consensus===s.wrong,"wrong label audit conservation");
  return {stats:s,ledger};
 }
 function add(a,b){
  for(const k of Object.keys(a)){if(k==="cost_max")a[k]=Math.max(a[k],b[k]);else a[k]+=b[k];}
 }
 function metrics(s){return {...s,coverage:(s.correct+s.wrong)/s.n,selective_accuracy:s.correct+s.wrong?s.correct/(s.correct+s.wrong):null,mean_cost:s.cost_sum/s.n};}
 function tests(){
  let checks=0,comparisons=0;const ok=(x,m)=>{check(x,m);checks++;};
  const r=[{id:1,x:[0,0],y:"A"},{id:2,x:[0,0],y:"B"},{id:3,x:[1,0],y:"C"}];
  const p=exact(r,2,2);
  ok(p.hit===1&&p.total===3&&p.worst===1,"partial coverage with irreducible ambiguity");
  ok(execute(p.tree,j=>0,2).kind==="AMBIGUOUS","identical signature different target");
  ok(execute(p.tree,j=>1,2).label==="C","supported consensus");
  ok(execute(p.tree,j=>null,2).kind==="UNKNOWN_READING","missing distinct");
  ok(execute(p.tree,j=>99,2).kind==="MODEL_OUTSIDE_SUPPORT","empty support");
  const q=exact([{id:1,x:[0],y:"A"},{id:2,x:[1],y:"B"}],1,1);
  ok(execute(q.tree,j=>0,1).label==="A","zero valid");
  const omitted={id:3,x:[0],y:"B"};
  ok(evaluate([{id:1,x:[0],y:"A"},{id:2,x:[1],y:"B"}],[omitted],q,1).stats.wrong_full_false_consensus===1,"in-support omitted world detectable only by external label");
  const other=[{id:1,x:[0],y:"A"},{id:2,x:[1],y:"A"}];
  ok(exact(other,1,1).total===0,"agreement without model identity");
  let seed=350035;function rnd(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed*n/4294967296);}
  for(let i=0;i<48;i++){
   const d=2+i%2,rows=seq(3+i%4).map(id=>({id,x:seq(d).map(()=>rnd(3)),y:String(rnd(3))}));
   for(let b=0;b<=d;b++){
    const a=exact(rows,d,b),f=fixed(rows,d,b),g=greedy(rows,d,b),ref=oracle(rows,d,b);
    ok(a.hit===ref[0]&&a.total===ref[1]&&a.worst===ref[2],"independent exhaustive objective");comparisons++;
    ok(cmp(a,f)<=0&&cmp(a,g)<=0,"matched training dominance");verify(rows,a,b);verify(rows,f,b);verify(rows,g,b);
   }
  }
  return {checks,independent_objective_comparisons:comparisons,generated_catalogues:48};
 }
 function parse(csv){
  const lines=csv.trim().split(/\r?\n/);
  check(lines.shift()==="rownames,Sepal.Length,Sepal.Width,Petal.Length,Petal.Width,Species"&&lines.length===150,"source header/count");
  const labels=new Map();
  const rows=lines.map((l,i)=>{
   const a=l.split(",");check(a.length===6&&Number(a[0])===i+1,"source identity");
   const x=a.slice(1,5).map(v=>{check(/^\d+(?:\.\d)?$/.test(v),"decimal measurement");const [n,f="0"]=v.split(".");return Math.floor((Number(n)*10+Number(f))/5);});
   const y=a[5];check(["setosa","versicolor","virginica"].includes(y),"source label");
   labels.set(y,(labels.get(y)||0)+1);return {id:i+1,x,y};
  });
  check(labels.size===3&&[...labels.values()].every(n=>n===50),"source class counts");
  return rows;
 }
 function run(csv){
  const selftest=tests(),rows=parse(csv),d=4,folds=[],pooled={};
  const full={correct:0,wrong:0,ambiguous:0,outside:0},allIds=new Set();
  for(let fold=0;fold<5;fold++){
   const train=rows.filter(r=>(r.id-1)%5!==fold),test=rows.filter(r=>(r.id-1)%5===fold);
   check(train.length===120&&test.length===30,"split size");
   for(const y of ["setosa","versicolor","virginica"])check(test.filter(r=>r.y===y).length===10,"stratification");
   const f={fold,train_ids:train.map(r=>r.id),test_ids:test.map(r=>r.id),full_audit:{correct:0,wrong:0,ambiguous:0,outside:0},budgets:{}};
   for(const r of test){check(!allIds.has(r.id),"test identity reused");allIds.add(r.id);const v=audit(train,r);f.full_audit[v]++;full[v]++;}
   for(let b=0;b<=d;b++){
    // No held-out rows enter any planner or train objective.
    const policies={adaptive:exact(train,d,b),fixed:fixed(train,d,b),greedy:greedy(train,d,b)};
    check(cmp(policies.adaptive,policies.fixed)<=0&&cmp(policies.adaptive,policies.greedy)<=0,"training dominance");
    const result={};for(const [name,p] of Object.entries(policies)){
     verify(train,p,b);const e=evaluate(train,test,p,b);
     result[name]={train:{hit:p.hit,total:p.total,worst:p.worst,...(p.order?{order:p.order}:{}),tree:p.tree},test:metrics(e.stats),ledger:e.ledger};
     const a=((pooled[b]??={})[name]??=stats());add(a,e.stats);
    }f.budgets[b]=result;
   }folds.push(f);
  }
  check(allIds.size===150,"held-out identity coverage");
  for(const v of Object.values(pooled))for(const k of Object.keys(v))v[k]=metrics(v[k]);
  return {status:"EMPIRICAL_FINITE_CATALOGUE_BOUNDARY_CHALLENGE",selftest,protocol:{folds:5,train:120,test:30,bin_width_cm:0.5,cost_per_feature:1,primary_budget:2,budgets:[0,1,2,3,4],known_public_archive:true},pooled,full_audit:full,folds,limitations:["retrospective public dataset, no prospective biological or live system validation","hypothesis support conditional on finite binned training rows","cost illustrative and independent full audit excluded","optimization is classical finite decision-tree DP, not a claim of novel mathematics","training coverage/cost dominance need not transfer to held-out rows"]};
 }
 return {run,tests,exact,fixed,greedy,execute};
}
const api=observer035();
module.exports=api;
if(require.main===module){const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");if(process.argv[2]==="selftest"){console.log(JSON.stringify(api.tests()));}else{const p=process.argv[2];if(!p)throw Error("usage: node boundary_challenge.js iris.csv | selftest");const meta=JSON.parse(fs.readFileSync(path.join(__dirname,"SOURCE.json"),"utf8")),bytes=fs.readFileSync(p);const sha=crypto.createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");if(sha!==meta.git_blob)throw Error("source blob mismatch");console.log(JSON.stringify({...api.run(bytes.toString("utf8")),source:meta},null,2));}}
