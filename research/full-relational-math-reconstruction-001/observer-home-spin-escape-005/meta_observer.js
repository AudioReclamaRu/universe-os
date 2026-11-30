// Node >=18, deterministic, no dependencies. Synthetic observer audit.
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

function features(t){const g=t.slice(1).map((v,i)=>v-t[i]),d=g.slice(1).map((v,i)=>v-g[i]);return {t,g,d,last:g[g.length-1]};}

function keys(a){return Array.from({length:a.length},(_,i)=>JSON.stringify(a.slice(i)));}

function names(){return ["gap","difference","absolute","last","alternating","linear","median"];}

function mode(values){const m=new Map();for(const x of values)if(x!==null)m.set(x,(m.get(x)||0)+1);let n=0,v=null;for(const [x,c] of m)if(c>n||(c===n&&x<v)){n=c;v=x;}return v;}

function train(rows){
 const tables={gap:new Map(),difference:new Map(),absolute:new Map()};
 for(const t of rows){const f=features(t.slice(0,8)),y=t[8]-t[7];for(const [m,a] of [["gap",f.g],["difference",f.d],["absolute",f.t]])for(const key of keys(a)){
  if(!tables[m].has(key))tables[m].set(key,[]);tables[m].get(key).push(m==="difference"?y-f.last:y);
 }}
 for(const table of Object.values(tables))for(const [key,vals] of table)table.set(key,{n:vals.length,v:mode(vals)});
 return tables;
}

function preds(prefix,tables){
 if(prefix.length!==8)throw Error("prefix length");const f=features(prefix),out={};
 for(const [m,a] of [["gap",f.g],["difference",f.d],["absolute",f.t]]){
  out[m]=null;for(const key of keys(a)){const s=tables[m].get(key);if(!s||s.n<8)continue;const p=m==="difference"?s.v+f.last:s.v;if(p>=1){out[m]=p;break;}}
 }
 out.last=f.last;out.alternating=f.g[f.g.length-2];out.linear=Math.max(1,f.last+f.d[f.d.length-1]);out.median=f.g.slice().sort((a,b)=>a-b)[Math.floor((f.g.length-1)/2)];
 return out;
}

function scoreBlock(rows,tables){
 const out=Object.fromEntries(names().map(m=>[m,0]));let vote=0,unanimous=0,oracle=0;
 for(const t of rows){
  const p=preds(t.slice(0,8),tables),y=t[8]-t[7];let hit=false;
  for(const m of names()){const c=p[m]===y;out[m]+=+c;hit=hit||c;}
  vote+=+(mode(Object.values(p))===y);oracle+=+hit;unanimous+=+(new Set(Object.values(p)).size===1);
 }return {scores:out,vote,oracle,unanimous,n:rows.length};
}

function best(scores){return names().reduce((a,b)=>scores[b]>scores[a]?b:a,names()[0]);}

function quantile(xs,q){const s=xs.slice().sort((a,b)=>a-b);return s[Math.floor(q*(s.length-1))];}

function calibrate(rows,tables,B){
 if(rows.length%B)throw Error("block alignment");const bs=[];
 for(let i=0;i<rows.length;i+=B)bs.push(scoreBlock(rows.slice(i,i+B),tables));
 const total=Object.fromEntries(names().map(m=>[m,bs.reduce((s,b)=>s+b.scores[m],0)])),home=best(total);
 return {home,homeThreshold:quantile(bs.map(b=>b.scores[home]),.05),collectiveThreshold:quantile(bs.map(b=>Math.max(...Object.values(b.scores))),.05),blocks:bs.length,baseScores:total};
}

function initialize(home){return {active:home,homeBad:0,collectiveBad:0};}

function update(state,b,cal,margin){
 const challenger=best(b.scores),next=b.scores[challenger]>=b.scores[state.active]+margin?challenger:state.active;
 const homeBad=b.scores[cal.home]<cal.homeThreshold?state.homeBad+1:0;
 const collectiveBad=Math.max(...Object.values(b.scores))<cal.collectiveThreshold?state.collectiveBad+1:0;
 return {active:next,homeBad,collectiveBad};
}

function step(state,b,cal,margin){
 const choice=state.active,homeAlarm=state.homeBad>=2,collectiveAlarm=state.collectiveBad>=2;
 // The current block's feedback is revealed only after choice and alarms are recorded.
 return {choice,homeAlarm,collectiveAlarm,correct:b.scores[choice],next:update(state,b,cal,margin)};
}

function evaluate(blocks,tables,cal,margin){
 let state=initialize(cal.home),switches=0;const trace=[];
 for(const block of blocks){
  const b=scoreBlock(block.rows,tables),s=step(state,b,cal,margin);
  if(s.next.active!==state.active)switches++;
  trace.push({index:trace.length,regime:block.label,...b,active:s.choice,homeAlarm:s.homeAlarm,collectiveAlarm:s.collectiveAlarm,adaptive:s.correct,switched_after:s.next.active!==state.active,next:s.next.active});
  state=s.next;
 }
 const aggregate=xs=>({n:xs.reduce((s,b)=>s+b.n,0),adaptive:xs.reduce((s,b)=>s+b.adaptive,0),vote:xs.reduce((s,b)=>s+b.vote,0),oracle:xs.reduce((s,b)=>s+b.oracle,0),fixed:Object.fromEntries(names().map(m=>[m,xs.reduce((s,b)=>s+b.scores[m],0)])),homeAlarmBlocks:xs.filter(b=>b.homeAlarm).length,collectiveAlarmBlocks:xs.filter(b=>b.collectiveAlarm).length,activeCounts:Object.fromEntries(names().map(m=>[m,xs.filter(b=>b.active===m).length]))});
 const stages=[];let start=0;
 while(start<trace.length){let end=start+1;while(end<trace.length&&trace[end].regime===trace[start].regime)end++;const xs=trace.slice(start,end),first=field=>{const i=xs.findIndex(b=>b[field]);return i<0?null:i;};stages.push({regime:xs[0].regime,blocks:xs.length,firstHomeAlarmBlockOffset:first("homeAlarm"),firstCollectiveAlarmBlockOffset:first("collectiveAlarm"),...aggregate(xs)});start=end;}
 return {switches,total:aggregate(trace),stages,trace};
}

function makeStream(seed,labels,B,blocksPerStage){
 const out=[];for(let i=0;i<labels.length;i++){
  const label=labels[i],rows=synth(seed+1009*i,B*blocksPerStage,label==="recovery"?"base":label);
  for(let j=0;j<rows.length;j+=B)out.push({label,rows:rows.slice(j,j+B)});
 }return out;
}

function tests(){
 let n=0;const ok=x=>{if(!x)throw Error("test "+(n+1));n++;};
 const cal={home:"gap",homeThreshold:40,collectiveThreshold:45},s=initialize("gap"),b={scores:Object.fromEntries(names().map(m=>[m,m==="last"?50:20]))},bad={scores:Object.fromEntries(names().map(m=>[m,20]))};
 ok(step(s,b,cal,4).choice==="gap");ok(step(s,b,cal,4).next.active==="last");ok(step(s,bad,cal,4).choice==="gap");
 const a=step(s,bad,cal,4);ok(!a.homeAlarm&&!a.collectiveAlarm);const c=step(a.next,bad,cal,4);ok(!c.homeAlarm&&!c.collectiveAlarm);const d=step(c.next,b,cal,4);ok(d.homeAlarm&&d.collectiveAlarm);ok(d.next.collectiveBad===0);
 ok(mode([null,2,1])===1);ok(mode([null,null])===null);ok(quantile([9,1,5],.5)===5);
 const trainRows=Array.from({length:8},()=>[1,2,3,4,5,6,7,8,9]),t=train(trainRows);ok(preds(trainRows[0].slice(0,8),t).gap===1);
 ok(JSON.stringify(preds(trainRows[0].slice(0,8),t))===JSON.stringify(preds([1,2,3,4,5,6,7,8,999].slice(0,8),t)));
 const same=scoreBlock(trainRows,t);ok(same.scores.gap===8&&same.oracle===8);
 ok(JSON.stringify(synth(8,3,"base"))===JSON.stringify(synth(8,3,"base")));ok(JSON.stringify(synth(8,3,"base"))!==JSON.stringify(synth(9,3,"base")));
 return n;
}

function run(){
 const B=64,margin=4,trainRows=synth(2026113005,16000,"base"),tables=train(trainRows),cal=calibrate(synth(530005,8192,"base"),tables,B);
 const streams=[];
 for(const seed of [701005,801005,901005]){
  for(const [scenario,labels] of [["shift_recovery",["base","harmonic","reset","sampling","recovery"]],["stationary",["base","base","base","base","base"]]]){
   streams.push({seed,scenario,...evaluate(makeStream(seed+(scenario==="stationary"?40000:0),labels,B,16),tables,cal,margin)});
  }
 }
 return {status:"SYNTHETIC_PREQUENTIAL_OBSERVER_AUDIT",training:16000,calibration:8192,blockSize:B,margin,calibrationResult:cal,tests:tests(),streams};
}
const result=run();result.parent="3cf3430f869f7f67875c13975b9a1bd3804e85a2";console.log(JSON.stringify(result,null,2));
