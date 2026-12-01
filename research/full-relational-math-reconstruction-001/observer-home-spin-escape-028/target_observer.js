// Node >=18, offline target-specific observation planner. No external actions.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function bits(x){let n=0;while(x){x&=x-1;n++;}return n;}

function feasible(a,b,T){return a.every((v,i)=>v<=b[i])&&sum(a)<=T&&T<=sum(b);}

function prepare(s,previous){
 check(s&&s.schema===1&&Array.isArray(s.groups)&&s.groups.length>=1&&s.groups.length<=12&&Number.isSafeInteger(s.total_female_admitted)&&s.total_female_admitted>=0,"contract");
 // Stage 027 independently validates all group fields; its count limit also applies here.
 const ref=previous.summarize(s),T=s.total_female_admitted;
 if(ref.status==="CONTRADICTED_MARGINS")return null;
 const g=s.groups,a=g.map(r=>Math.max(0,r.admitted-r.male)),b=g.map(r=>Math.min(r.female,r.admitted));
 const D=g.reduce((v,r)=>v*BigInt(r.male)*BigInt(r.female),1n),c=g.map(r=>BigInt(r.male+r.female)*(D/(BigInt(r.male)*BigInt(r.female)))),base=-g.reduce((v,r)=>v+BigInt(r.admitted)*(D/BigInt(r.male)),0n);
 return {ids:g.map(r=>r.id),a,b,T,c,base,den:D*BigInt(g.length),reference:ref};
}

function count(a,b,T){
 check(feasible(a,b,T),"infeasible count");
 const R=Math.min(T-sum(a),sum(b)-T);check(R<=100000,"count budget");
 let dp=Array(R+1).fill(0n);dp[0]=1n;
 for(let i=0;i<a.length;i++){const out=Array(R+1).fill(0n),cap=b[i]-a[i];let z=0n;for(let j=0;j<=R;j++){z+=dp[j];if(j>cap)z-=dp[j-cap-1];out[j]=z;}dp=out;}return dp[R];
}

function extreme(p,a,b,high){
 const order=p.c.map((_,i)=>i).sort((i,j)=>p.c[i]===p.c[j]?i-j:(p.c[i]<p.c[j]?-1:1)*(high?-1:1)),x=a.slice();let rem=p.T-sum(a);
 for(const i of order){const z=Math.min(rem,b[i]-x[i]);x[i]+=z;rem-=z;}
 check(rem===0,"extreme allocation");return {v:p.c.reduce((s,c,i)=>s+c*BigInt(x[i]),p.base),x};
}

function bounds(p,a,b){
 check(feasible(a,b,p.T),"infeasible bounds");
 const l=extreme(p,a,b,false),h=extreme(p,a,b,true);
 return {l:l.v,h:h.v,width:h.v-l.v,sign:l.v>0n?"POSITIVE":h.v<0n?"NEGATIVE":l.v===0n&&h.v===0n?"ZERO":"UNKNOWN",min_witness:l.x,max_witness:h.x};
}

function display(p,q){return {min:{numerator:String(q.l),denominator:String(p.den),decimal:Number(q.l)/Number(p.den)},max:{numerator:String(q.h),denominator:String(p.den),decimal:Number(q.h)/Number(p.den)},sign:q.sign,min_witness:q.min_witness,max_witness:q.max_witness};}

function choices(p,a,b,used,objective){
 const ranges=p.ids.map((_,i)=>[Math.max(a[i],p.T-sum(b)+b[i]),Math.min(b[i],p.T-sum(a)+a[i])]);
 const work=ranges.reduce((s,[l,h],i)=>s+(!used.has(i)&&h>l?h-l+1:0),0)*Math.max(1,Math.min(p.T-sum(a),sum(b)-p.T))*a.length;
 check(work<=10000000,"query evaluation work budget exceeded");
 const out=[];
 for(let i=0;i<a.length;i++){
  const [l,h]=ranges[i];if(used.has(i)||l===h)continue;
  let width=0n,states=0n,ambiguous=0,total=0;
  for(let v=l;v<=h;v++){
   const A=a.slice(),B=b.slice();A[i]=B[i]=v;
   check(feasible(A,B,p.T),"range feasibility");const q=bounds(p,A,B),n=count(A,B,p.T);
   if(q.width>width)width=q.width;if(n>states)states=n;ambiguous+=+(q.sign==="UNKNOWN");total++;
  }
  out.push({i,id:p.ids[i],min_value:l,max_value:h,possible_answers:total,ambiguous_answers:ambiguous,worst_width:width,worst_state_count:states,cost:1});
 }
 const cmp=(x,y)=>x<y?-1:x>y?1:0;
 out.sort((x,y)=>objective==="target"?((+(x.ambiguous_answers>0)-+(y.ambiguous_answers>0))||cmp(x.worst_width,y.worst_width)||x.ambiguous_answers-y.ambiguous_answers||x.i-y.i):(cmp(x.worst_state_count,y.worst_state_count)||x.i-y.i));
 return out;
}

function plan(p,a,b,used,budget,objective){
 if(!feasible(a,b,p.T))return {status:"CONTRADICTED_OBSERVATIONS",state_count:"0",target:null,ranked:[]};
 const q=bounds(p,a,b),n=count(a,b,p.T),summary={state_count:String(n),target:display(p,q),remaining_budget:budget};
 if(objective==="target"?q.sign!=="UNKNOWN":n===1n)return {status:objective==="target"?"TARGET_IDENTIFIED":"STATE_IDENTIFIED",...summary,ranked:[]};
 if(budget===0)return {status:"BUDGET_EXHAUSTED",...summary,ranked:[]};
 const r=choices(p,a,b,used,objective);
 return {status:r.length?"MEASUREMENT_REQUEST":"NO_AVAILABLE_QUERY",...summary,next:r[0]?.id??null,ranked:r.map(({i,worst_width,worst_state_count,...x})=>({...x,worst_width_numerator:String(worst_width),worst_width_denominator:String(p.den),worst_state_count:String(worst_state_count)}))};
}

function replay(s,ledger,objective,budget,previous){
 check(["target","state"].includes(objective)&&Number.isSafeInteger(budget)&&budget>=0&&budget<=12&&Array.isArray(ledger)&&ledger.length<=budget,"ledger contract");
 const p=prepare(s,previous);if(p===null){check(ledger.length===0,"inconsistent initial margins");return {status:"CONTRADICTED_MARGINS",trace:[],next:null};}
 const a=p.a.slice(),b=p.b.slice(),used=new Set(),trace=[];
 check(count(a,b,p.T).toString()===p.reference.count,"027 count regression");
 const before=bounds(p,a,b);check(Math.abs(Number(before.l)/Number(p.den)-p.reference.mean_group_gap.min.decimal)<1e-12&&Math.abs(Number(before.h)/Number(p.den)-p.reference.mean_group_gap.max.decimal)<1e-12,"027 bounds regression");
 let remaining=budget;
 for(const o of ledger){
  const next=plan(p,a,b,used,remaining,objective);check(next.status==="MEASUREMENT_REQUEST"&&o&&o.id===next.next,"unrequested measurement");
  check(o.state==="recorded"||o.state==="unknown","observation state");const i=p.ids.indexOf(o.id);used.add(i);remaining--;
  if(o.state==="recorded"){check(Number.isSafeInteger(o.value),"noninteger response");if(o.value<a[i]||o.value>b[i]){a[i]=1;b[i]=0;}else a[i]=b[i]=o.value;}
  else check(o.value===undefined,"unknown cannot have value");
  trace.push({request:next,observation:o,after:plan(p,a,b,used,remaining,objective)});
 }
 const last=plan(p,a,b,used,remaining,objective);
 return {...last,objective,spent:budget-remaining,trace,raw_ledger:ledger};
}

function drive(s,truth,objective,previous){
 const ledger=[],budget=s.groups.length;
 while(true){const p=replay(s,ledger,objective,budget,previous);if(p.status!=="MEASUREMENT_REQUEST")return p;const i=s.groups.findIndex(g=>g.id===p.next);ledger.push({id:p.next,state:"recorded",value:truth[i]});}
}

function finiteControl(){
 const states=Array.from({length:128},(_,x)=>x),qs=Array.from({length:7},(_,i)=>({id:"bit"+(i+1),mask:1<<i})).concat({id:"pair12",mask:3});
 const parity=(x,mask)=>bits(x&mask)%2;
 const experiment=(objective,menu)=>{
  const memo=new Map(),key=a=>a.reduce((m,x)=>m|(1n<<BigInt(x)),0n);
  function opt(a){const k=key(a);if(memo.has(k))return memo.get(k);
   if(objective==="state"?a.length===1:a.every(x=>parity(x,7)===parity(a[0],7))){const q={cost:0,id:null};memo.set(k,q);return q;}
   let best={cost:Infinity,id:null};
   for(const q of menu){const b=a.filter(x=>parity(x,q.mask)===0),c=a.filter(x=>parity(x,q.mask)===1);if(!b.length||!c.length)continue;
    const cost=1+Math.max(opt(b).cost,opt(c).cost);if(cost<best.cost)best={cost,id:q.id};
   }
   memo.set(k,best);return best;
  }
  const first=opt(states);check(Number.isFinite(first.cost),"not solvable");
  let max=0,minLeaf=128,maxLeaf=0,steps=0;
  for(const x of states){let a=states.slice(),n=0;while(true){const v=opt(a);if(v.cost===0)break;const q=menu.find(q=>q.id===v.id);check(q!==undefined,"optimal query");a=a.filter(y=>parity(y,q.mask)===parity(x,q.mask));n++;check(n<=menu.length,"loop");}
   check(a.includes(x)&&(objective==="state"?a.length===1:a.every(y=>parity(y,7)===parity(x,7))),"policy lost truth");max=Math.max(max,n);minLeaf=Math.min(minLeaf,a.length);maxLeaf=Math.max(maxLeaf,a.length);steps+=n;
  }
  check(max===first.cost,"worst case audit");
  return {objective,menu:menu.map(q=>q.id),optimal_worst_case_cost:first.cost,first_query:first.id,verified_states:128,total_queries:steps,leaf_state_count_range:[minLeaf,maxLeaf],memoized_candidate_sets:memo.size};
 };
 return {type:"CONSTRUCTED_CLASSICAL_FINITE_DECISION_TREE",target:"parity of first three bits",full_catalogue:128,with_relation_target:experiment("target",qs),with_relation_state:experiment("state",qs),individual_only_target:experiment("target",qs.slice(0,7))};
}

function archive(csv,previous){
 const old=previous.archive(csv),s=old.released_margins,truth=old.full_archive_audit.female_admitted,p=prepare(s,previous);
 const target=drive(s,truth,"target",previous),state=drive(s,truth,"state",previous);
 const all=[];
 for(let mask=0;mask<2**s.groups.length;mask++){
  const a=p.a.map((v,i)=>mask&(1<<i)?truth[i]:v),b=p.b.map((v,i)=>mask&(1<<i)?truth[i]:v),q=bounds(p,a,b);
  all.push({mask,groups:p.ids.filter((_,i)=>mask&(1<<i)),size:bits(mask),identified:q.sign!=="UNKNOWN",sign:q.sign,count:String(count(a,b,p.T))});
 }
 const minimum=Math.min(...all.filter(x=>x.identified).map(x=>x.size)),minimal=all.filter(x=>x.identified&&x.size===minimum);
 check(target.status==="TARGET_IDENTIFIED"&&state.status==="STATE_IDENTIFIED"&&target.target.sign===state.target.sign&&target.spent>=minimum,"archive replay");
 return {status:"RETROSPECTIVE_TARGET_SPECIFIC_MEASUREMENT",source_rows:old.source_rows,records:old.records,contract:s,initial_count:p.reference.count,target,state,offline_minimum_subsets:{uses_hidden_truth_afterward:true,subsets_checked:all.length,minimum_size:minimum,minimal,all},full_archive_truth_for_replay_only:truth,physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};
}

function tests(previous){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;},throws=f=>{try{f();return false;}catch{return true;}};
 const f=finiteControl();ok(f.with_relation_target.optimal_worst_case_cost===2);ok(f.with_relation_state.optimal_worst_case_cost===7);ok(f.individual_only_target.optimal_worst_case_cost===3);ok(f.with_relation_target.leaf_state_count_range.join()==="32,32");ok(f.with_relation_state.leaf_state_count_range.join()==="1,1");
 const s={schema:1,groups:[{id:"A",male:2,female:2,admitted:2},{id:"B",male:2,female:2,admitted:2}],total_female_admitted:2};
 const p=prepare(s,previous);ok(count(p.a,p.b,p.T)===3n);ok(bounds(p,p.a,p.b).sign==="ZERO");ok(replay(s,[],"target",0,previous).status==="TARGET_IDENTIFIED");ok(replay(s,[],"state",0,previous).status==="BUDGET_EXHAUSTED");
 const q=replay(s,[],"state",2,previous);ok(q.next==="A"&&q.ranked.length===2);ok(replay(s,[{id:"A",state:"recorded",value:1}],"state",2,previous).state_count==="1");
 const miss=replay(s,[{id:"A",state:"unknown"}],"state",2,previous);ok(miss.state_count==="3"&&miss.next==="B"&&miss.spent===1);
 ok(replay(s,[{id:"A",state:"unknown"},{id:"B",state:"unknown"}],"state",2,previous).status==="BUDGET_EXHAUSTED");
 ok(replay(s,[{id:"A",state:"recorded",value:7}],"state",2,previous).status==="CONTRADICTED_OBSERVATIONS");
 ok(throws(()=>replay(s,[{id:"B",state:"recorded",value:1}],"state",2,previous)));ok(throws(()=>replay(s,[{id:"A",state:"unknown",value:0}],"state",2,previous)));
 ok(throws(()=>replay(s,[{id:"A",state:"recorded",value:1},{id:"A",state:"recorded",value:1}],"state",2,previous)));
 ok(replay({...s,total_female_admitted:8},[],"state",2,previous).status==="CONTRADICTED_MARGINS");
 const t={...s,groups:[{id:"A",male:3,female:2,admitted:2},{id:"B",male:2,female:3,admitted:2}],total_female_admitted:1};
 const P=prepare(t,previous),Q=bounds(P,P.a,P.b);ok(Q.l<=Q.h);ok(choices(P,P.a,P.b,new Set(),"state").every(r=>r.worst_state_count===1n));
 let audited=0;
 for(let ma=1;ma<=3;ma++)for(let fa=1;fa<=3;fa++)for(let T=0;T<=3;T++){
  const s={schema:1,groups:[{id:"A",male:ma,female:fa,admitted:2},{id:"B",male:2,female:2,admitted:2},{id:"C",male:2,female:3,admitted:2}],total_female_admitted:T};
  const p=prepare(s,previous);if(!p)continue;
  const all=[];for(let x=p.a[0];x<=p.b[0];x++)for(let y=p.a[1];y<=p.b[1];y++){const z=T-x-y;if(z>=p.a[2]&&z<=p.b[2])all.push([x,y,z]);}
  const value=x=>p.c.reduce((v,c,i)=>v+c*BigInt(x[i]),p.base),q=bounds(p,p.a,p.b),vals=all.map(value);
  check(count(p.a,p.b,T)===BigInt(all.length)&&vals.every(v=>q.l<=v&&v<=q.h)&&vals.includes(q.l)&&vals.includes(q.h),"small exact bounds");
  for(const r of choices(p,p.a,p.b,new Set(),"target")){
   let worst=0n,amb=0,largest=0n;
   for(let v=r.min_value;v<=r.max_value;v++){const a=all.filter(x=>x[r.i]===v),f=a.map(value).sort((a,b)=>a<b?-1:a>b?1:0),l=f[0],h=f.at(-1),w=h-l;if(w>worst)worst=w;if(BigInt(a.length)>largest)largest=BigInt(a.length);amb+=+(l<=0n&&h>=0n&&l!==h);}
   check(worst===r.worst_width&&largest===r.worst_state_count&&amb===r.ambiguous_answers,"small rank mismatch");
  }audited++;
 }
 ok(audited>0);return {checks:n,independent_small_contracts:audited};
}

function run(csv,previous){return {status:"TARGET_SPECIFIC_ACTIVE_OBSERVATION_AUDIT",tests:tests(previous),previous_027:previous.tests(),finite_control:finiteControl(),archive:archive(csv,previous),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};}

const fs=require("node:fs"),crypto=require("node:crypto");
const previous=require("../observer-home-spin-escape-027/invariant_observer.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={tests:tests(previous),previous_027:previous.tests()};}
 else if(cmd==="control"){check(args.length===0,"usage");out=finiteControl();}
 else if(cmd==="plan"){check(args.length===1,"usage: plan contract.json");const b=fs.readFileSync(args[0]);check(b.length<=65536,"input size");const g=JSON.parse(b.toString("utf8"));out=replay(g.margins,g.ledger,g.objective,g.budget,previous);}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark UCBAdmissions.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="991588707083705c2bf8371baea44889794a3a3c","archive mismatch");out=run(b.toString("utf8"),previous);out.source_git_blob="991588707083705c2bf8371baea44889794a3a3c";out.parent="3cebe0ab8287c9e56c790f9eef3563b2aa508584";}
 else throw Error("usage: selftest | control | plan contract.json | benchmark UCBAdmissions.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("target observer: "+e.message);process.exitCode=2;}}
module.exports={prepare,bounds,count,choices,replay,finiteControl,archive,tests,run};
