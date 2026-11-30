// Node >=18, deterministic, no dependencies; bounded feature synthesis, not a physical sensor.
"use strict";
function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function synth(seed,n,kind){
 const rand=rng(seed),omega=8*Array.from({length:128},(_,i)=>(i%2?-1:1)/(2*i+1)).reduce((a,b)=>a+b,0)/85,rows=[];
 for(let id=0;id<n;id++){
  const p=(3**12/2**19)*(1+.002*(rand()-.5)),amp=.02+.73*rand(),r=kind==="reset"?.90+.04*rand():.94+.055*rand(),phase=2*Math.PI*rand(),h=kind==="harmonic"?.08+.07*rand():0,ph2=2*Math.PI*rand(),dt=kind==="sampling"?.5:1;
  let psi=0;const ticks=[];
  for(let i=1;i<=4000&&ticks.length<9;i++){
   const t=i*dt,pre=psi+Math.log(p)*dt*(1+amp*Math.sin(t*omega+phase)+h*Math.sin(2*t*omega+ph2));psi=pre;
   if(pre>p){psi=r*pre;ticks.push(i);}
  }
  if(ticks.length!==9)throw Error("censored "+id);rows.push(ticks);
 }return rows;
}

function sample(t){
 if(t.length!==9)throw Error("expected nine events");
 const prefix=t.slice(0,8),g=prefix.slice(1).map((v,i)=>v-prefix[i]),d=g.slice(1).map((v,i)=>v-g[i]);
 if(g.some(v=>!Number.isSafeInteger(v)||v<=0)||!(t[8]>t[7]))throw Error("bad trace");
 return {prefix,g,d,last:g[6],y:t[8]-t[7]};
}

function names(){return ["gap","difference","absolute","last","alternating","linear","median"];}

function keys(a){return Array.from({length:a.length},(_,i)=>JSON.stringify(a.slice(i)));}

function inc(table,key,y){if(!table.has(key))table.set(key,new Map());const h=table.get(key);h.set(y,(h.get(y)||0)+1);}

function stats(h,exclude){
 if(!h)return {n:0,v:null,correct:0,conflicts:0};
 let n=0,v=null,correct=0,ss=0;
 for(const [x,count] of h){const c=count-(x===exclude?1:0);if(c<=0)continue;n+=c;ss+=c*c;if(c>correct||(c===correct&&x<v)){v=x;correct=c;}}
 return {n,v,correct,conflicts:(n*n-ss)/2};
}

function fitFixed(rows){
 const tables={gap:new Map(),difference:new Map(),absolute:new Map()};
 for(const x of rows)for(const [m,a] of [["gap",x.g],["difference",x.d],["absolute",x.prefix]])for(const key of keys(a))inc(tables[m],key,m==="difference"?x.y-x.last:x.y);
 for(const t of Object.values(tables))for(const [key,h] of t)t.set(key,stats(h));
 return tables;
}

function fixed(x,tables){
 const out={};
 for(const [m,a] of [["gap",x.g],["difference",x.d],["absolute",x.prefix]]){
  out[m]=null;for(const key of keys(a)){const s=tables[m].get(key);if(!s||s.n<8)continue;const p=m==="difference"?s.v+x.last:s.v;if(p>=1){out[m]=p;break;}}
 }
 out.last=x.last;out.alternating=x.g[5];out.linear=Math.max(1,x.last+x.d[5]);out.median=x.g.slice().sort((a,b)=>a-b)[3];return out;
}

function fixedScores(rows,tables){
 const out=Object.fromEntries(names().map(m=>[m,0]));
 for(const x of rows){const p=fixed(x,tables);for(const m of names())out[m]+=+(p[m]===x.y);}
 return out;
}

function best(scores){return names().reduce((a,b)=>scores[b]>scores[a]?b:a,names()[0]);}

function quantile(xs,q){const s=xs.slice().sort((a,b)=>a-b);return s[Math.floor(q*(s.length-1))];}

function calibrate(rows,tables,B){
 const blocks=[];for(let i=0;i<rows.length;i+=B)blocks.push(fixedScores(rows.slice(i,i+B),tables));
 const home=best(fixedScores(rows,tables)),threshold=quantile(blocks.map(b=>Math.max(...Object.values(b))),.05);
 return {home,threshold,blocks:blocks.length};
}

function probe(rows,tables,cal,B){
 let consecutive=0,trigger=null;const scores=[];
 for(let i=0;i<rows.length;i+=B){const s=fixedScores(rows.slice(i,i+B),tables),m=Math.max(...Object.values(s));consecutive=m<cal.threshold?consecutive+1:0;scores.push(m);if(consecutive>=2&&trigger===null)trigger=i+B;}
 return {trigger_after:trigger,block_max:scores};
}

function grammar(){
 const out=[];for(let i=0;i<6;i++)out.push({op:"lag",i});
 for(let i=0;i<7;i++)for(let j=i+1;j<7;j++)for(const op of ["sub","add","absdiff"])out.push({op,i,j});
 for(let i=0;i<5;i++)out.push({op:"curvature",i});
 return out;
}

function expression(g,e){
 switch(e.op){case "lag":return g[e.i];case "sub":return g[e.i]-g[e.j];case "add":return g[e.i]+g[e.j];case "absdiff":return Math.abs(g[e.i]-g[e.j]);case "curvature":return g[e.i]-2*g[e.i+1]+g[e.i+2];default:throw Error("invalid operator");}
}

function keyFor(x,exprs){return JSON.stringify([x.last,...exprs.map(e=>expression(x.g,e))]);}

function makeTable(rows,exprs){const t=new Map();for(const x of rows)inc(t,keyFor(x,exprs),x.y);return t;}

function conflictPairs(t){let n=0;for(const h of t.values())n+=stats(h).conflicts;return n;}

function looScore(rows,t,exprs,base){
 let correct=0,supported=0;
 for(const x of rows){let s=stats(t.get(keyFor(x,exprs)),x.y);if(s.n>=8)supported++;else s=stats(base.get(keyFor(x,[])),x.y);correct+=+(s.n>=8&&s.v===x.y);}
 return {correct,supported};
}

function buildCandidate(rows,base,exprs,baseConflicts){
 const t=makeTable(rows,exprs),score=looScore(rows,t,exprs,base);
 return {exprs,table:t,loo:score.correct,supported:score.supported,split_conflicts:baseConflicts-conflictPairs(t)};
}

function order(a,b){return b.loo-a.loo||b.supported-a.supported||a.exprs.length-b.exprs.length||JSON.stringify(a.exprs).localeCompare(JSON.stringify(b.exprs),"en");}

function propose(rows){
 const base=makeTable(rows,[]),conf=conflictPairs(base),baseScore=looScore(rows,base,[],base);
 const single=grammar().map(e=>buildCandidate(rows,base,[e],conf)).sort(order);
 const top=single.slice(0,6),pairs=[];
 for(let i=0;i<top.length;i++)for(let j=i+1;j<top.length;j++)pairs.push(buildCandidate(rows,base,[...top[i].exprs,...top[j].exprs],conf));
 const all=[...single,...pairs].sort(order),shortlist=all.slice(0,12);
 const metadata=({exprs,loo,supported,split_conflicts})=>({exprs,loo,supported,split_conflicts});
 return {shortlist,all:all.map(metadata),base_conflicts:conf,base_loo:baseScore.correct};
}

function candidatePredict(x,c,fallback){
 const s=stats(c.table.get(keyFor(x,c.exprs)));return s.n>=8?{p:s.v,used:true}:{p:fallback,used:false};
}

function compare(rows,table,method,c){
 let correct=0,base=0,wins=0,losses=0,used=0,covered=0,baseCovered=0;
 for(const x of rows){const b=fixed(x,table)[method],r=c?candidatePredict(x,c,b):{p:b,used:false};const q=r.p===x.y,z=b===x.y;correct+=+q;base+=+z;wins+=+(q&&!z);losses+=+(!q&&z);used+=+r.used;covered+=+(r.p!==null);baseCovered+=+(b!==null);}
 return {n:rows.length,correct,base,wins,losses,used,covered,baseCovered};
}

function choose(rows,table,method,p){
 const ranked=p.shortlist.map(c=>({c,score:compare(rows,table,method,c)})).sort((a,b)=>b.score.correct-a.score.correct||order(a.c,b.c));
 const winner=ranked[0],margin=Math.ceil(.01*rows.length);
 return {winner,proposed:winner.score.correct-winner.score.base>=margin&&winner.score.covered>=winner.score.baseCovered,margin,validation:ranked.map(({c,score})=>({exprs:c.exprs,score}))};
}

function scenario(seed,kind,old,cal){
 const probeRows=synth(seed,512,kind).map(sample),signal=probe(probeRows,old,cal,64);
 const discovery=synth(seed+1,4096,kind).map(sample),validation=synth(seed+2,2048,kind).map(sample),test=synth(seed+3,4096,kind).map(sample);
 const retrained=fitFixed(discovery),valScores=fixedScores(validation,retrained),baseline=best(valScores),oldTest=fixedScores(test,old),retrainedTest=fixedScores(test,retrained),base=compare(test,retrained,baseline,null);
 const out={seed,kind,signal,baseline,valScores,oldTest,retrainedTest,base};
 if(signal.trigger_after===null)return {...out,status:"NO_COLLECTIVE_ALARM_NO_GENERATION"};
 const p=propose(discovery),choice=choose(validation,retrained,baseline,p),win=choice.winner;
 const testResult=compare(test,retrained,baseline,win.c);
 // Confirmation is recorded once; no replacement candidate may be selected on the test set.
 const confirmed=choice.proposed&&testResult.correct-testResult.base>=Math.ceil(.01*test.length)&&testResult.covered>=testResult.baseCovered;
 return {...out,status:confirmed?"CONFIRMED_IN_SYNTHETIC_HOLDOUT":choice.proposed?"FAILED_CONFIRMATION":"REJECTED_ON_VALIDATION",base_conflicts:p.base_conflicts,base_loo:p.base_loo,generated:p.all.length,candidates:p.all,selected:win.c.exprs,validation:choice.validation,validationMargin:choice.margin,proposed:choice.proposed,testResult,confirmationMargin:Math.ceil(.01*test.length)};
}

function tests(){
 let n=0;const ok=v=>{if(!v)throw Error("test "+(n+1));n++;};
 const x=sample([1,2,4,7,11,16,22,29,37]),z=sample([1,2,4,7,11,16,22,29,99]);ok(x.last===7&&x.y===8);ok(JSON.stringify(x.g)===JSON.stringify(z.g));ok(grammar().length===74);
 ok(expression(x.g,{op:"sub",i:0,j:6})===-6);ok(expression(x.g,{op:"curvature",i:1})===0);ok(keyFor(x,[{op:"lag",i:0}])===keyFor(z,[{op:"lag",i:0}]));
 const a={...x,g:[1,2,3,4,5,6,7],y:8},b={...x,g:[2,2,3,4,5,6,7],y:9},rows=[...Array.from({length:10},()=>a),...Array.from({length:10},()=>b)],base=makeTable(rows,[]);
 ok(conflictPairs(base)===100);const c=buildCandidate(rows,base,[{op:"lag",i:0}],100);ok(c.split_conflicts===100&&c.loo===20);ok(candidatePredict(a,c,9).p===8);ok(candidatePredict({...a,g:[99,2,3,4,5,6,7]},c,10).p===10);
 ok(stats(new Map([[1,8]]),1).n===7);ok(looScore([a],makeTable([a],[]),[],makeTable([a],[])).correct===0);ok(best(Object.fromEntries(names().map(m=>[m,0])))==="gap");
 const p=propose(rows);ok(p.all.length===89&&p.shortlist.length===12);ok(p.shortlist[0].loo===20);
 const fixedT=fitFixed(rows),r=compare(rows,fixedT,"last",c);ok(r.correct===20&&r.wins===20&&r.used===20);ok(synth(8,3,"base").length===3);
 return n;
}

function run(){
 const old=fitFixed(synth(2026113006,16000,"base").map(sample)),cal=calibrate(synth(630006,8192,"base").map(sample),old,64),scenarios=[];
 for(const seed of [710006,810006])for(const [i,kind] of ["base","harmonic","reset","sampling"].entries())scenarios.push(scenario(seed+1000*i,kind,old,cal));
 return {status:"BOUNDED_GRAMMAR_SYNTHESIS_SYNTHETIC_ONLY",initial_training:16000,calibration:8192,cal,tests:tests(),scenarios};
}
const result=run();result.parent="611b0e64ec1f2cf4e61132f922b8b4f199d6e9ae";console.log(JSON.stringify(result,null,2));
