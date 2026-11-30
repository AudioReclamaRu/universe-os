// Node >=18, offline mutual-observer audit. No network or actuator actions.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function mean(a){check(a.length>0,"empty");return sum(a)/a.length;}

function near(a,b){return Math.abs(a-b)<=1e-10*Math.max(1,Math.abs(a),Math.abs(b));}

function nearVec(a,b){return a.length===b.length&&a.every((v,i)=>near(v,b[i]));}

function perms(a){return a.length===0?[[]]:a.flatMap((v,i)=>perms(a.filter((_,j)=>i!==j)).map(p=>[v,...p]));}

function permutation(p,n){check(Array.isArray(p)&&p.length===n&&p.every(x=>Number.isSafeInteger(x)&&x>=0&&x<n)&&new Set(p).size===n,"invalid permutation");return p;}

function translate(v,from,to){permutation(from,v.length);permutation(to,v.length);return to.map(k=>v[from.indexOf(k)]);}

function relabel(s,x,y){
 permutation(x,s.states.length);permutation(y,s.outcomes.length);
 const actions=s.actions.map(a=>({...a,kernel:x.map(i=>y.map(j=>x.map(k=>a.kernel[i][j][k])))}));
 return {...s,states:x.map((_,i)=>"state_"+i),outcomes:y.map((_,i)=>"reading_"+i),prior:x.map(i=>s.prior[i]),actions};
}

function coarsen(s,map){
 check(Array.isArray(map)&&map.length===s.outcomes.length&&map.every(v=>Number.isInteger(v)&&v>=0&&v<map.length),"invalid map");
 const m=Math.max(...map)+1;check(m>=2&&m<map.length&&new Set(map).size===m,"must be proper surjection");
 const actions=s.actions.map(a=>({...a,kernel:a.kernel.map(row=>Array.from({length:m},(_,j)=>Array.from({length:s.states.length},(_,k)=>sum(row.map((r,i)=>map[i]===j?r[k]:0)))))}));
 return {...s,outcomes:Array.from({length:m},(_,i)=>"coarse_"+i),actions};
}

function fixture(){
 const build=(id,cost,weights)=>{
  const kernel=Array.from({length:3},(_,x)=>{
   const a=Array.from({length:9},(_,i)=>weights(x,Math.floor(i/3),i%3)),z=sum(a);
   return Array.from({length:3},(_,y)=>a.slice(y*3,y*3+3).map(v=>v/z));
  });
  return {id,cost,kernel};
 };
 return {schema:1,target:"constructed finite classical state",states:["a","b","c"],outcomes:["u","v","w"],prior:[.2,.3,.5],budget:3,max_expected_label_change:1,missingness:"IGNORABLE_CONDITIONAL_ON_EXECUTED_ACTION",actions:[build("passive",1,(x,y,k)=>x===k?(x===y?8:1):0),build("reset",1,(x,y,k)=>k===0?(x===y?9:1):0),build("mixed",2,(x,y,k)=>1+(x===y?4:0)+(k===(x+1)%3?2:0)+(k===y?3:0))]};
}

function controls(interaction,H){
 const s=fixture();interaction.validate(s);const ps=perms([0,1,2]),base=s.actions.map(a=>interaction.statistics(s,a,s.prior,H));
 let actionAudits=0,posteriorAudits=0,planAudits=0,triangles=0;
 const plan=interaction.replay(s,[],H).next.action;
 for(const x of ps)for(const y of ps){
  const t=relabel(s,x,y);interaction.validate(t);check(interaction.replay(t,[],H).next.action===plan,"plan coordinate mismatch");planAudits++;
  for(let i=0;i<s.actions.length;i++){
   const a=s.actions[i],b=t.actions[i],u=base[i],v=interaction.statistics(t,b,t.prior,H);
   check(["pre_information_bits","post_information_bits","expected_label_change","score"].every(k=>near(u[k],v[k]))&&nearVec(v.reading,y.map(j=>u.reading[j]))&&nearVec(v.unconditioned_next,x.map(k=>u.unconditioned_next[k])),"action coordinate mismatch");actionAudits++;
   for(let j=0;j<3;j++){
    const A=interaction.transition(s,a,s.prior,{state:"recorded",outcome:j},H),B=interaction.transition(t,b,t.prior,{state:"recorded",outcome:y.indexOf(j)},H);
    check(A.status===B.status&&near(A.probability,B.probability)&&nearVec(B.posterior,x.map(k=>A.posterior[k])),"posterior coordinate mismatch");posteriorAudits++;
   }
  }
 }
 for(const a of ps)for(const b of ps)for(const c of ps){
  const v=a.map(i=>s.prior[i]);check(nearVec(translate(translate(v,a,b),b,c),translate(v,a,c)),"translation triangle mismatch");triangles++;
 }
 const coarse=coarsen(s,[0,0,1]);interaction.validate(coarse);
 const loss=coarse.actions.map((a,i)=>{
  const q=interaction.statistics(coarse,a,coarse.prior,H),p=base[i];
  check(q.pre_information_bits<=p.pre_information_bits+1e-10&&q.post_information_bits<=p.post_information_bits+1e-10&&near(q.expected_label_change,p.expected_label_change),"data processing");
  return {id:a.id,full_pre_bits:p.pre_information_bits,coarse_pre_bits:q.pre_information_bits,full_post_bits:p.post_information_bits,coarse_post_bits:q.post_information_bits};
 });
 return {kind:"CONSTRUCTED_CLASSICAL_RELABELING_NOT_PHYSICAL_SYMMETRY",coordinate_system_pairs:ps.length**2,action_audits:actionAudits,posterior_audits:posteriorAudits,planner_audits:planAudits,translation_triangles:triangles,chosen_action:plan,coarsening:loss};
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,ear,obs,ys,yt,ws,wt"&&lines.length===59,"source schema");
 const rows=[],keys=new Set();
 for(const [i,l] of lines.entries()){
  const f=l.split(",");check(f.length===7&&f.every(x=>x.trim()!==""),"missing field");
  const [row,ear,obs,...values]=f,c=values.map(Number);check(Number(row)===i+1&&/^Ear(08|09|10|11)$/.test(ear)&&/^Obs(0[1-9]|1[0-5])$/.test(obs)&&c.every(v=>Number.isSafeInteger(v)&&v>=0)&&sum(c)>0,"source row");
  const key=ear+":"+obs;check(!keys.has(key),"duplicate");keys.add(key);rows.push({ear,obs,c});
 }
 const ears=["Ear08","Ear09","Ear10","Ear11"],observers=Array.from({length:15},(_,i)=>"Obs"+String(i+1).padStart(2,"0"));
 const missing=ears.flatMap(ear=>observers.filter(obs=>!keys.has(ear+":"+obs)).map(obs=>({ear,obs,state:"UNKNOWN"})));
 check(missing.length===1&&missing[0].ear==="Ear11"&&missing[0].obs==="Obs15","unexpected missingness");
 return {rows,ears,observers,missing};
}

function pairs(a){const out=[];for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)out.push([a[i],a[j]]);return out;}

function median(a){const v=a.slice().sort((x,y)=>x-y),i=Math.floor(v.length/2);return v.length%2?v[i]:(v[i-1]+v[i])/2;}

function groupStats(rows){
 const counts=rows.map(r=>sum(r.c)),totals=Object.fromEntries([...new Set(counts)].sort((a,b)=>a-b).map(v=>[v,counts.filter(c=>c===v).length]));
 const dist=pairs(rows).map(([a,b])=>sum(a.c.map((v,i)=>Math.abs(v/sum(a.c)-b.c[i]/sum(b.c))))/2);
 return {n:rows.length,total_values:totals,total_min:Math.min(...counts),total_max:Math.max(...counts),total_median:median(counts),modal_total_count:Math.max(...Object.values(totals)),full_composition_pairwise_tv_mean:mean(dist),full_composition_pairwise_tv_max:Math.max(...dist),composition_ranges:[0,1,2,3].map(i=>({category:["ys","yt","ws","wt"][i],min:Math.min(...rows.map(r=>r.c[i])),max:Math.max(...rows.map(r=>r.c[i]))}))};
}

function exactRank(rows){
 const A=rows.map(r=>r.map(BigInt));let rank=0;
 const abs=x=>x<0n?-x:x;
 const gcd=(a,b)=>{a=abs(a);b=abs(b);while(b!==0n){const t=a%b;a=b;b=t;}return a;};
 for(let col=0;col<4&&rank<A.length;col++){
  const p=A.findIndex((r,i)=>i>=rank&&r[col]!==0n);if(p<0)continue;[A[rank],A[p]]=[A[p],A[rank]];
  for(let i=rank+1;i<A.length;i++){
   if(A[i][col]===0n)continue;const a=A[rank][col],b=A[i][col];A[i]=A[i].map((v,j)=>a*v-b*A[rank][j]);const g=A[i].reduce(gcd,0n);if(g>1n)A[i]=A[i].map(v=>v/g);
  }
  rank++;
 }return rank;
}

function differences(rows,ears){return ears.flatMap(ear=>{const a=rows.filter(r=>r.ear===ear);return a.slice(1).map(r=>r.c.map((v,i)=>v-a[0].c[i]));});}

function partitions(){return Array.from({length:7},(_,i)=>i+1).map(mask=>({id:"P"+mask,indices:[0,1,2,3].filter(j=>(mask>>j)&1)}));}

function partitionScore(rows,p){
 const v=rows.map(r=>sum(p.indices.map(i=>r.c[i]))/sum(r.c)),ds=pairs(v).map(([a,b])=>Math.abs(a-b));
 return {mean_pairwise_tv:mean(ds),max_pairwise_tv:Math.max(...ds),min:Math.min(...v),max:Math.max(...v),median:median(v)};
}

function orderAudit(rows,ears){
 return pairs(ears).map(([a,b])=>{
  const A=rows.filter(r=>r.ear===a),B=rows.filter(r=>r.ear===b),m=new Map(B.map(r=>[r.obs,r])),common=A.filter(r=>m.has(r.obs));
  const signs=common.map(r=>Math.sign(sum(r.c)-sum(m.get(r.obs).c))),ar=A.map(r=>sum(r.c)),br=B.map(r=>sum(r.c));
  const separated=Math.min(...ar)>Math.max(...br)?1:Math.max(...ar)<Math.min(...br)?-1:0;
  return {a,b,paired_observers:common.length,a_greater:signs.filter(v=>v===1).length,b_greater:signs.filter(v=>v===-1).length,tied:signs.filter(v=>v===0).length,unanimous:signs.length>0&&signs.every(v=>v===signs[0])&&signs[0]!==0,disjoint_observed_ranges:separated!==0,observed_direction:separated};
 });
}

function audit(csv){
 const {rows,ears,observers,missing}=parse(csv),train=ears.slice(0,3),holdout=ears[3],g=Object.fromEntries(ears.map(e=>[e,groupStats(rows.filter(r=>r.ear===e))]));
 const scores=partitions().map(p=>{
  const by=Object.fromEntries(ears.map(e=>[e,partitionScore(rows.filter(r=>r.ear===e),p)]));
  return {id:p.id,categories:p.indices.map(i=>["ys","yt","ws","wt"][i]),training_mean_disagreement:mean(train.map(e=>by[e].mean_pairwise_tv)),by_ear:by};
 }).sort((a,b)=>a.training_mean_disagreement-b.training_mean_disagreement||a.id.localeCompare(b.id));
 const chosen=scores[0],rt=exactRank(differences(rows,train)),ra=exactRank(differences(rows,ears)),order=orderAudit(rows,ears);
 return {status:"DESCRIPTIVE_OBSERVER_INVARIANTS_NOT_REFERENCE_TRUTH",source_rows:rows.length,ears:ears.length,observers:observers.length,unknown:missing,groups:g,exact_linear_invariance:{training_difference_rank:rt,all_difference_rank:ra,training_nullity:4-rt,all_nullity:4-ra},total:{modal_agreement:sum(Object.values(g).map(e=>e.modal_total_count)),n:rows.length,exact_consensus_ears:ears.filter(e=>g[e].total_min===g[e].total_max).length,order_pairs:order,unanimous_pairs:order.filter(r=>r.unanimous).length,range_separated_pairs:order.filter(r=>r.disjoint_observed_ranges).length,paired_comparisons:sum(order.map(r=>r.paired_observers))},bipartition:{selection_ears:train,heldout_ear:holdout,chosen:chosen.id,chosen_categories:chosen.categories,chosen_training_disagreement:chosen.training_mean_disagreement,chosen_heldout_disagreement:chosen.by_ear[holdout].mean_pairwise_tv,full_heldout_disagreement:g[holdout].full_composition_pairwise_tv_mean,heldout_rank:scores.slice().sort((a,b)=>a.by_ear[holdout].mean_pairwise_tv-b.by_ear[holdout].mean_pairwise_tv||a.id.localeCompare(b.id)).findIndex(p=>p.id===chosen.id)+1,candidates:scores}};
}

function tests(interaction,H){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;};const throws=f=>{try{f();return false;}catch{return true;}};
 ok(perms([0,1,2]).length===6);ok(throws(()=>permutation([1,1,0],3)));ok(translate([10,20,30],[0,1,2],[2,0,1]).join()==="30,10,20");
 const c=controls(interaction,H);ok(c.coordinate_system_pairs===36);ok(c.action_audits===108);ok(c.posterior_audits===324);ok(c.planner_audits===36);ok(c.translation_triangles===216);
 ok(c.coarsening.every(r=>r.coarse_pre_bits<=r.full_pre_bits+1e-10));ok(c.coarsening.some(r=>r.full_pre_bits-r.coarse_pre_bits>1e-4));
 const f=fixture();ok(throws(()=>coarsen(f,[0,0,0])));ok(throws(()=>coarsen(f,[0,1,2])));ok(throws(()=>relabel(f,[0,1,1],[0,1,2])));
 ok(exactRank([])===0);ok(exactRank([[1,2,3,4],[2,4,6,8]])===1);ok(exactRank([[1,-1,0,0],[0,1,-1,0],[0,0,1,-1]])===3);ok(exactRank([[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]])===4);
 ok(partitions().length===7&&new Set(partitions().map(p=>p.indices.join())).size===7);
 const rows=[{ear:"a",obs:"1",c:[1,0,0,0]},{ear:"a",obs:"2",c:[0,1,0,0]},{ear:"b",obs:"1",c:[2,0,0,0]},{ear:"b",obs:"3",c:[0,2,0,0]}];
 const g=groupStats(rows.slice(0,2));ok(g.total_min===g.total_max&&g.modal_total_count===2&&g.full_composition_pairwise_tv_mean===1);
 const p=partitionScore(rows.slice(0,2),{indices:[0,1]});ok(p.mean_pairwise_tv===0&&p.median===1);
 const q=orderAudit(rows,["a","b"])[0];ok(q.paired_observers===1&&q.unanimous&&q.disjoint_observed_ranges&&q.observed_direction===-1);
 ok(exactRank(differences(rows,["a","b"]))===1);ok(throws(()=>parse("bad")));ok(median([3,1,2])===2&&median([3,1,2,4])===2.5);
 return n;
}

function run(csv,prior,uncertainty,interaction){
 return {status:"COORDINATE_EQUIVARIANCE_AND_ARCHIVAL_OBSERVER_DISAGREEMENT",tests:tests(interaction,prior.entropy),previous_checks:{stage018:prior.tests(),stage019:uncertainty.tests(prior),stage020:interaction.tests(prior.entropy)},control:controls(interaction,prior.entropy),archive:audit(csv),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED",observer_truth:"NO_PRIVILEGED_REFERENCE_ESTABLISHED"};
}

const fs=require("node:fs"),crypto=require("node:crypto");
const prior=require("../observer-home-spin-escape-018/probabilistic_observer.js");
const uncertainty=require("../observer-home-spin-escape-019/uncertainty_observer.js");
const interaction=require("../observer-home-spin-escape-020/interaction_observer.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={checks:tests(interaction,prior.entropy),previous_checks:{stage018:prior.tests(),stage019:uncertainty.tests(prior),stage020:interaction.tests(prior.entropy)}};}
 else if(cmd==="control"){check(args.length===0,"usage");out=controls(interaction,prior.entropy);}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark pearl.kernels.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="a2bc568a823281e9a226ff23c331ea765005ae10","source identity");out=run(b.toString("utf8"),prior,uncertainty,interaction);out.source_git_blob="a2bc568a823281e9a226ff23c331ea765005ae10";out.parent="8b7bd6cec6b674c67906c46f8eb6fe13f2def31b";}
 else throw Error("usage: selftest | control | benchmark pearl.kernels.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("mutual observers: "+e.message);process.exitCode=2;}}
module.exports={translate,relabel,coarsen,exactRank,controls,audit,tests,run};
