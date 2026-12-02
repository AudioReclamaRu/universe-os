"use strict";
// Observer 034: exact weighted adaptive capability acquisition.
function experiment(old){
 const assert=(x,m)=>{if(!x)throw Error(m)};
 const range=n=>Array.from({length:n},(_,i)=>i), sum=a=>a.reduce((x,y)=>x+y,0);
 const positive=x=>Number.isSafeInteger(x)&&x>0&&x<=1000;
 const ints=(a,n)=>Array.isArray(a)&&a.length===n&&a.every(Number.isSafeInteger);
 function validate(s){
  const n=s.output.length,k=s.extensions.length;
  assert(n>=1&&n<=8&&k<=5&&s.actions.length<=8,"finite limits");
  assert(ints(s.output,n)&&ints(s.target,n),"reading/target schema");
  const ids=new Set();
  for(const a of [...s.actions,...s.extensions]){
   assert(typeof a.id==="string"&&a.id.length>0&&!ids.has(a.id),"unique id");ids.add(a.id);
   if(s.extensions.includes(a))assert(positive(a.cost),"acquisition cost");
   if(a.kind==="sensor")assert(s.extensions.includes(a)&&ints(a.values,n),"sensor");
   else {assert(a.kind==="action"&&positive(a.step)&&ints(a.next,n)&&a.next.every(x=>x>=0&&x<n),"action");}
  }
 }
 function cost(s,mask){return sum(s.extensions.map((e,i)=>(mask&(1<<i))?e.cost:0));}
 function group(s,mask,pairs){
  const g=new Map();
  for(const [o,c] of pairs){
   const key=JSON.stringify([s.output[c],...s.extensions.flatMap((e,i)=>e.kind==="sensor"&&(mask&(1<<i))?[e.values[c]]:[])]);
   if(!g.has(key))g.set(key,[]);g.get(key).push([o,c]);
  }return [...g.entries()];
 }
 function graph(s){
  validate(s);const k=s.extensions.length,n=s.output.length,all=range(n).map(i=>[i,i]);
  const nodes=[],edges=[],index=new Map();
  function node(mask,pairs){
   const key=JSON.stringify([mask,pairs]);if(index.has(key))return index.get(key);
   assert(nodes.length<50000,"belief budget exhausted; no impossibility claim");
   const id=nodes.length;index.set(key,id);
   nodes.push({mask,pairs,terminal:pairs.every(([o])=>s.target[o]===s.target[pairs[0][0]]),out:[],incoming:[]});
   return id;
  }
  const initial=group(s,0,all).map(([,p])=>p);
  const roots=range(2**k).map(mask=>group(s,mask,all).map(([,p])=>node(mask,p)));
  const conditioned=initial.map(p=>range(2**k).map(mask=>group(s,mask,p).map(([,q])=>node(mask,q))));
  for(let i=0;i<nodes.length;i++){
   const v=nodes[i];if(v.terminal)continue;
   function add(kind,id,c,mask,pairs){
    const outcomes=group(s,mask,pairs).map(([reading,p])=>({reading,node:node(mask,p)}));
    const children=[...new Set(outcomes.map(x=>x.node))],e=edges.length;
    edges.push({from:i,kind,id,c,children,outcomes});v.out.push(e);
    for(const j of children)nodes[j].incoming.push(e);
   }
   for(const a of s.actions)add("step",a.id,a.step,v.mask,v.pairs.map(([o,c])=>[o,a.next[c]]));
   for(let j=0;j<k;j++){const a=s.extensions[j],bit=1<<j;
    if(v.mask&bit){if(a.kind==="action")add("step",a.id,a.step,v.mask,v.pairs.map(([o,c])=>[o,a.next[c]]));}
    else add("acquire",a.id,a.cost,v.mask|bit,v.pairs);
   }
   assert(edges.length<=500000,"edge budget exhausted");
  }
  return {nodes,edges,roots,conditioned};
 }
 // Positive-weight minimax hypergraph label setting.
 function solveGraph(g,adaptive){
  const {nodes,edges}=g,N=nodes.length,values=Array(N).fill(Infinity),policy=Array(N).fill(-1),settled=Array(N).fill(false);
  const rem=edges.map(e=>e.children.length),mx=edges.map(()=>0),heap=[];
  function push(x){let i=heap.length;heap.push(x);while(i){const p=(i-1)>>1;if(heap[p][0]<=x[0])break;heap[i]=heap[p];i=p;}heap[i]=x;}
  function pop(){const a=heap[0],x=heap.pop();if(heap.length){let i=0;while(2*i+1<heap.length){let j=2*i+1;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[j][0]>=x[0])break;heap[i]=heap[j];i=j;}heap[i]=x;}return a;}
  for(let i=0;i<N;i++)if(nodes[i].terminal){values[i]=0;push([0,i]);}
  while(heap.length){
   const [v,i]=pop();if(settled[i]||v!==values[i])continue;settled[i]=true;
   for(const j of nodes[i].incoming){const e=edges[j];if(!adaptive&&e.kind==="acquire")continue;
    rem[j]--;mx[j]=Math.max(mx[j],v);
    if(rem[j]===0){const c=e.c+mx[j];if(c<values[e.from]){assert(!settled[e.from],"positive cost ordering");values[e.from]=c;policy[e.from]=j;push([c,e.from]);}}
   }
  }
  for(let i=0;i<N;i++){
   if(nodes[i].terminal){assert(values[i]===0,"terminal");continue;}
   let best=Infinity;
   for(const j of nodes[i].out){const e=edges[j];if(!adaptive&&e.kind==="acquire")continue;best=Math.min(best,e.c+Math.max(...e.children.map(q=>values[q])));}
   assert(best===values[i],"Bellman closure");
   if(Number.isFinite(best)){const e=edges[policy[i]];assert(e.children.every(q=>values[q]<best),"strict policy descent");}
  }
  return {values,policy};
 }
 const finite=x=>Number.isFinite(x)?x:null;
 const maxRoots=(r,v)=>Math.max(...r.map(i=>v[i]));
 function solve(s){
  const g=graph(s),a=solveGraph(g,true),f=solveGraph(g,false);
  const staticMenus=g.roots.map((r,m)=>cost(s,m)+maxRoots(r,f.values));
  const fixed=Math.min(...staticMenus),conditioned=Math.max(...g.conditioned.map(rs=>Math.min(...rs.map((r,m)=>cost(s,m)+maxRoots(r,f.values)))));
  const adaptive=maxRoots(g.roots[0],a.values);
  assert(adaptive<=conditioned&&conditioned<=fixed,"adaptive dominance");
  const first=g.roots[0].map(i=>{const e=g.edges[a.policy[i]];return {origins:g.nodes[i].pairs.map(p=>p[0]),value:finite(a.values[i]),first:e?{kind:e.kind,id:e.id}:null};});
  return {adaptive:finite(adaptive),fixed_after_initial_reading:finite(conditioned),fixed_upfront:finite(fixed),static_menus:staticMenus.map(finite),first,beliefs:g.nodes.length,edges:g.edges.length};
 }
 // Independent direct bounded recursion; no graph or shared grouping helper.
 function oracle(s,budget,adaptive=true,mask0=0){
  const memo=new Map(),initial=range(s.output.length);
  function split(orig,cur,mask){
   const parts={};
   for(let i=0;i<orig.length;i++){
    let label=String(s.output[cur[i]]);
    for(let j=0;j<s.extensions.length;j++)if(mask&(1<<j)&&s.extensions[j].kind==="sensor")label+=","+s.extensions[j].values[cur[i]];
    (parts[label]??=[[],[]])[0].push(orig[i]);parts[label][1].push(cur[i]);
   }return Object.values(parts);
  }
  function can(orig,cur,mask,b){
   if(orig.every(o=>s.target[o]===s.target[orig[0]]))return true;
   if(b<=0)return false;const key=JSON.stringify([orig,cur,mask,b]);if(memo.has(key))return memo.get(key);
   const actions=s.actions.map(a=>[a.step,mask,cur.map(c=>a.next[c])]);
   for(let j=0;j<s.extensions.length;j++){const a=s.extensions[j],bit=1<<j;if(mask&bit){if(a.kind==="action")actions.push([a.step,mask,cur.map(c=>a.next[c])]);}else if(adaptive)actions.push([a.cost,mask|bit,cur]);}
   const ok=actions.some(([c,m,next])=>c<=b&&split(orig,next,m).every(([o,q])=>can(o,q,m,b-c)));
   memo.set(key,ok);return ok;
  }
  return split(initial,initial,mask0).every(([o,c])=>can(o,c,mask0,budget));
 }
 const sensor=(id,cost,values)=>({id,kind:"sensor",cost,values});
 const step=(id,next,c=1,cost)=>({id,kind:"action",step:c,next,...(cost===undefined?{}:{cost})});
 const selective={output:[0,0,0,0],target:[0,1,2,3],actions:[],extensions:[sensor("split",1,[0,0,1,1]),sensor("left",3,[0,1,0,0]),sensor("right",3,[0,0,0,1])]};
 const destructive={output:[0,0,0,1,2],target:[0,1,2,3,4],actions:[step("test_a",[3,4,4,3,4]),step("test_b",[4,3,4,3,4])],extensions:[step("separate_c",[0,1,3,2,4],1,1),sensor("direct_sensor",4,[0,1,2,3,4])]};
 const weighted={output:[0,0,1],target:[0,1,1],actions:[step("cheap",[0,2,2],2),step("expensive",[0,2,2],5)],extensions:[]};
 const blind={output:[0,0],target:[0,1],actions:[step("stay",[0,1])],extensions:[]};
 const trivial={...selective,target:[1,1,1,1]};
 const controls={};let checks=0,oracleComparisons=0;
 function ok(x,m){assert(x,m);checks++;}
 for(const [id,s] of Object.entries({selective,destructive,weighted,blind,trivial})){
  const r=solve(s);controls[id]=r;
  for(let b=0;b<=10;b++){ok(oracle(s,b)===(r.adaptive!==null&&r.adaptive<=b),"control oracle "+id);oracleComparisons++;}
 }
 ok(controls.selective.adaptive===4&&controls.selective.fixed_after_initial_reading===7&&controls.selective.fixed_upfront===7,"strict adaptive gain");
 ok(controls.destructive.adaptive===3&&controls.destructive.fixed_upfront===3,"destructive preservation");
 ok(controls.weighted.adaptive===2&&controls.weighted.first[0].first.id==="cheap","weighted");
 ok(controls.blind.adaptive===null&&controls.blind.fixed_upfront===null,"blind");
 ok(controls.trivial.adaptive===0,"already identified");
 let rejected=false;try{solve({...selective,extensions:[sensor("bad",0,[0,0,0,0])]});}catch{rejected=true;}ok(rejected,"zero cost rejected");
 let seed=340034;function rnd(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;}
 let generated={models:0,strict_vs_conditioned:0,strict_vs_upfront:0,adaptive_feasible:0};
 for(let k=0;k<64;k++){
  const n=3+k%3,ix=range(n);
  const s={output:ix.map(()=>rnd(3)),target:k%2?ix:ix.map(()=>rnd(3)),actions:[step("a",ix.map(()=>rnd(n)),1+rnd(3))],extensions:[sensor("s",1+rnd(4),ix.map(()=>rnd(3))),step("b",ix.map(()=>rnd(n)),1+rnd(3),1+rnd(4))]};
  const r=solve(s);generated.models++;
  if(r.adaptive!==null){generated.adaptive_feasible++;if(r.fixed_after_initial_reading!==null&&r.adaptive<r.fixed_after_initial_reading)generated.strict_vs_conditioned++;if(r.fixed_upfront!==null&&r.adaptive<r.fixed_upfront)generated.strict_vs_upfront++;}
  for(let b=0;b<=10;b++){ok(oracle(s,b)===(r.adaptive!==null&&r.adaptive<=b),"generated oracle "+k+" "+b);oracleComparisons++;}
  for(let m=0;m<4;m++)for(let b=0;b<=6;b++){const total=r.static_menus[m],acq=cost(s,m);ok((b>=acq&&oracle(s,b-acq,false,m))===(total!==null&&total<=b),"static oracle "+k+" "+m+" "+b);oracleComparisons++;}
 }
 assert(old.archive.tile_results.length===15,"archive count");
 const tiles=[],by={};let previousMenuComparisons=0;
 for(const t of old.archive.tile_results){
  const z=t.heights,ix=range(6);
  assert(ints(z,6),"tile heights");
  const move=(i,dr,dc)=>Math.min(1,Math.max(0,Math.floor(i/3)+dr))*3+Math.min(2,Math.max(0,i%3+dc));
  const ext=[["cplus",0,1],["cminus",0,-1],["rplus",1,0],["rminus",-1,0]].map(([id,dr,dc])=>step(id,ix.map(i=>move(i,dr,dc)),1,1)).concat(sensor("height_remainder",2,z.map(v=>v%10)));
  const result={row_start:t.row_start,column_start:t.column_start,heights:z,targets:{}};
  for(const [id,target] of [["initial_position",ix],["initial_archived_height",z]]){
   const s={output:z.map(v=>Math.floor(v/10)),target,actions:[step("stay",ix)],extensions:ext};
   const r=solve(s),p=t.design.targets.find(x=>x.target===id);
   ok(r.fixed_upfront===(p.optimum?.total_cost??null),"prior optimum "+id);
   for(const m of p.all_menus){ok(r.static_menus[m.mask]===m.total_cost,"prior menu "+id+" "+m.mask);previousMenuComparisons++;}
   result.targets[id]=r;
   const a=by[id]??={tiles:0,feasible:0,strict_vs_conditioned:0,strict_vs_upfront:0,adaptive_cost_sum:0,conditioned_cost_sum:0,upfront_cost_sum:0};
   a.tiles++;if(r.adaptive!==null){ok(r.fixed_upfront!==null&&r.fixed_after_initial_reading!==null,"all-capabilities static feasible");a.feasible++;a.adaptive_cost_sum+=r.adaptive;a.conditioned_cost_sum+=r.fixed_after_initial_reading;a.upfront_cost_sum+=r.fixed_upfront;if(r.adaptive<r.fixed_after_initial_reading)a.strict_vs_conditioned++;if(r.adaptive<r.fixed_upfront)a.strict_vs_upfront++;}
  }tiles.push(result);
 }
 return {status:"CONDITIONAL_WEIGHTED_ADAPTIVE_EXPERIMENT",checks,oracleComparisons,oracle_budget_limits:{adaptive:10,static:6},previousMenuComparisons,controls,generated,archive:{source:"033 pinned report 0638befc7a29fec051eaedb1def6a98946625d55; reused virtual tiles",by,tiles},limitations:["finite deterministic known model; exact readings; positive integer costs; acquisitions preserve state and are permanent","costs illustrative; no live host, field measurement, stochastic model, unknown-reading imputation or production admission","baseline fixed upfront and fixed after initial free observation; no claim to outperform classical adaptive optimum","bounded independent recursion is not unbounded independent proof; Bellman closure checked on finite graph"]};
}
if(require.main===module){const fs=require("node:fs"),path=require("node:path");const p=process.argv[2]||path.join(__dirname,"../observer-home-spin-escape-033/integrated_report.json");console.log(JSON.stringify(experiment(JSON.parse(fs.readFileSync(p,"utf8"))),null,2));}
module.exports={experiment};
