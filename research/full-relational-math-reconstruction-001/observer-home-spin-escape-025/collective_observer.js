// Node >=18, offline classical collective-observability audit.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function mean(a){check(a.length>0,"empty");return sum(a)/a.length;}

function near(a,b,t=1e-10){return Math.abs(a-b)<=t*Math.max(1,Math.abs(a),Math.abs(b));}

function bits(x){let n=0;while(x){x&=x-1;n++;}return n;}

function coalitionTable(joint,n,H){
 const N=2**n;check(Array.isArray(joint)&&joint.length===N&&joint.every(r=>Array.isArray(r)&&r.length===2&&r.every(v=>Number.isFinite(v)&&v>=0)),"joint");
 const z=sum(joint.map(sum));check(z>0&&Number.isFinite(z),"joint mass");const total=[sum(joint.map(r=>r[0]))/z,sum(joint.map(r=>r[1]))/z],h=H(total),rows=[];
 for(let mask=0;mask<N;mask++){
  const g=Array.from({length:N},()=>[0,0]);for(let x=0;x<N;x++){g[x&mask][0]+=joint[x][0];g[x&mask][1]+=joint[x][1];}
  const cond=sum(g.map(r=>{const m=sum(r);return m?m/z*H(r.map(v=>v/m)):0;}));
  rows.push({mask,size:bits(mask),conditional_entropy:cond,information_bits:Math.max(0,h-cond)});
 }
 const full=rows[N-1],proper=rows.slice(0,-1),best=proper.reduce((a,b)=>a.information_bits>=b.information_bits?a:b),sufficient=rows.filter(r=>r.conditional_entropy<=1e-10);
 return {n,target_entropy:h,full_information_bits:full.information_bits,best_proper_information_bits:best.information_bits,full_minus_best_proper_bits:full.information_bits-best.information_bits,minimum_sufficient_size:sufficient.length?Math.min(...sufficient.map(r=>r.size)):null,by_size:Array.from({length:n+1},(_,k)=>{const a=rows.filter(r=>r.size===k);return {size:k,count:a.length,min_bits:Math.min(...a.map(r=>r.information_bits)),max_bits:Math.max(...a.map(r=>r.information_bits))};}),coalitions:rows};
}

function parity(n,e,H){
 check(Number.isSafeInteger(n)&&n>=2&&n<=7&&Number.isFinite(e)&&e>=0&&e<=.5,"parity parameters");
 const N=2**n,joint=Array.from({length:N},()=>[0,0]);
 for(let x=0;x<N;x++)for(let y=0;y<N;y++){const d=bits(x^y);joint[y][bits(x)%2]+=e**d*(1-e)**(n-d)/N;}
 const r=coalitionTable(joint,n,H),q=(1-(1-2*e)**n)/2;
 check(near(r.full_information_bits,1-H([q,1-q]))&&r.best_proper_information_bits<1e-10,"parity identity");
 return {noise:e,parity_error:q,...r};
}

function controls(H,previous){
 const clean=Array.from({length:6},(_,i)=>parity(i+2,0,H)),noisy=[.05,.1,.2,.5].map(e=>parity(7,e,H)),N=128;
 const pair=coalitionTable(Array.from({length:N},(_,i)=>bits(i&3)%2?[0,1]:[1,0]),7,H);
 const redundant=coalitionTable(Array.from({length:N},(_,i)=>i===0?[1,0]:i===127?[0,1]:[0,0]),7,H);
 const unpaired=coalitionTable(Array.from({length:N},()=>[1,1]),7,H);
 const p=previous.jointControl(H),c=previous.catalogueControl(H);
 check(near(p.paired_joint.information_bits,1)&&p.observer_1.information_bits===0&&p.observer_2.information_bits===0&&c.commuting_remaining===0,"024 regression");
 return {scope:"CONSTRUCTED_CLASSICAL_DISTRIBUTIONS_NOT_PHYSICAL",clean,noisy,pair_only:pair,redundant,unpaired,previous_024:{paired_information:p.paired_joint.information_bits,individual_information:[p.observer_1.information_bits,p.observer_2.information_bits],commuting_remaining:c.commuting_remaining}};
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,rain,"+Array.from({length:11},(_,i)=>"rainfc."+(i+1)).join(",")&&lines.length===4971,"source schema");
 let last=-Infinity;
 return lines.map(l=>{const f=l.split(",");check(f.length===13&&/^\d{4}-\d{2}-\d{2}$/.test(f[0])&&f.slice(1).every(v=>v.trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0),"source row");const day=Date.parse(f[0]+"T00:00:00Z")/86400000;check(Number.isSafeInteger(day)&&day>last&&new Date(day*86400000).toISOString().slice(0,10)===f[0],"date");last=day;const v=f.slice(1).map(Number),fc=v.slice(1);return {date:f[0],day,y:+(v[0]>5),fc,x:sum(fc.slice(0,7).map((v,i)=>+(v>5)*2**i))};});
}

function split(rows){
 const day=d=>Date.parse(d+"T00:00:00Z")/86400000,b=day("2008-01-01"),c=day("2010-01-01"),gap=10;
 return {train:rows.filter(r=>r.day<b-gap),validation:rows.filter(r=>r.day>=b+gap&&r.day<c-gap),test:rows.filter(r=>r.day>=c+gap),embargo:rows.filter(r=>Math.abs(r.day-b)<gap||Math.abs(r.day-c)<gap||r.day===b-gap||r.day===c-gap)};
}

function table(rows,feature,n){
 const a=Array.from({length:n},()=>[0,0]);for(const r of rows)a[feature(r)][r.y]++;
 const p=(1+sum(rows.map(r=>r.y)))/(2+rows.length);
 return a.map(c=>(c[1]+16*p)/(sum(c)+16));
}

function loss(p,y){check(Number.isFinite(p)&&p>0&&p<1,"probability");return -(y?Math.log2(p):Math.log2(1-p));}

function metrics(rows,p){const es=rows.map((r,i)=>loss(p[i],r.y));return {n:rows.length,log_loss_bits:mean(es),brier:mean(rows.map((r,i)=>(p[i]-r.y)**2))};}

function sigmoid(x){return x>=0?1/(1+Math.exp(-x)):Math.exp(x)/(1+Math.exp(x));}

function softplus(x){return Math.max(x,0)+Math.log1p(Math.exp(-Math.abs(x)));}

function solve(A,b){
 const n=b.length,M=A.map((a,i)=>a.concat(b[i]));
 for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;check(Math.abs(M[p][i])>1e-14,"singular");[M[i],M[p]]=[M[p],M[i]];const q=M[i][i];for(let j=i;j<=n;j++)M[i][j]/=q;for(let k=0;k<n;k++){if(k===i)continue;const q2=M[k][i];for(let j=i;j<=n;j++)M[k][j]-=q2*M[i][j];}}
 return M.map(a=>a[n]);
}

function fitLogistic(rows,feature){
 const data=rows.map(feature),d=data[0].length,n=rows.length,mu=Array.from({length:d},(_,j)=>mean(data.map(x=>x[j]))),sd=mu.map((v,j)=>Math.sqrt(mean(data.map(x=>(x[j]-v)**2)))||1);
 const expand=x=>[1,...x.map((v,j)=>(v-mu[j])/sd[j])],X=data.map(expand),lambda=.01,D=d+1;
 let w=Array(D).fill(0);
 const objective=v=>mean(X.map((x,i)=>{const z=sum(x.map((a,j)=>a*v[j]));return softplus(z)-rows[i].y*z;}))+.5*lambda*sum(v.slice(1).map(x=>x*x));
 let converged=false;
 for(let iter=0;iter<60;iter++){
  const g=Array(D).fill(0),A=Array.from({length:D},()=>Array(D).fill(0));
  for(let i=0;i<n;i++){const x=X[i],p=sigmoid(sum(x.map((v,j)=>v*w[j]))),q=p*(1-p)/n,err=(p-rows[i].y)/n;for(let j=0;j<D;j++){g[j]+=err*x[j];for(let k=0;k<=j;k++)A[j][k]+=q*x[j]*x[k];}}
  for(let j=0;j<D;j++){for(let k=0;k<j;k++)A[k][j]=A[j][k];if(j){A[j][j]+=lambda;g[j]+=lambda*w[j];}}
  if(Math.max(...g.map(Math.abs))<1e-9){converged=true;break;}
  const step=solve(A,g),before=objective(w);let accepted=false;
  for(let s=1;s>=1/1024;s/=2){const next=w.map((v,j)=>v-s*step[j]);if(objective(next)<before){w=next;accepted=true;break;}}
  if(!accepted){check(Math.max(...g.map(Math.abs))<1e-7,"line search");converged=true;break;}
 }
 check(converged&&w.every(Number.isFinite),"logistic convergence");
 return {mu,sd,w,predict:r=>Math.min(1-1e-12,Math.max(1e-12,sigmoid(sum(expand(feature(r)).map((v,j)=>v*w[j])))))};
}

function binaryFeatures(r,pairwise){
 const a=Array.from({length:7},(_,i)=>(r.x>>i)&1);if(!pairwise)return a;
 const out=a.slice();for(let i=0;i<7;i++)for(let j=i+1;j<7;j++)out.push(a[i]*a[j]);return out;
}

function ensembleFeatures(r,n){
 const x=r.fc.slice(0,n).map(Math.sqrt),m=mean(x);return [m,Math.sqrt(mean(x.map(v=>(v-m)**2))),mean(r.fc.slice(0,n).map(v=>+(v>5)))];
}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function blockDiff(rows,a,b,width){
 const groups=new Map();for(let i=0;i<rows.length;i++){const key=Math.floor(rows[i].day/width),g=groups.get(key)||{n:0,d:0};g.n++;g.d+=loss(a[i],rows[i].y)-loss(b[i],rows[i].y);groups.set(key,g);}
 const v=[...groups.values()],rand=rng(250025+width),d=[];
 for(let i=0;i<2000;i++){let n=0,s=0;for(let j=0;j<v.length;j++){const g=v[Math.floor(rand()*v.length)];n+=g.n;s+=g.d;}d.push(s/n);}d.sort((a,b)=>a-b);
 return {block_days:width,nonempty_blocks:v.length,mean_baseline_minus_full_bits:sum(v.map(g=>g.d))/sum(v.map(g=>g.n)),descriptive_interval:[d[49],d[1949]]};
}

function audit(csv){
 const rows=parse(csv),s=split(rows),masks=Array.from({length:128},(_,i)=>i);
 check(s.train.length+s.validation.length+s.test.length+s.embargo.length===rows.length,"partition");
 check(s.validation[0].day-s.train.at(-1).day>=20&&s.test[0].day-s.validation.at(-1).day>=20,"embargo");
 const models=masks.map(mask=>{const p=table(s.train,r=>r.x&mask,128);return {mask,size:bits(mask),p,validation:metrics(s.validation,s.validation.map(r=>p[r.x&mask])),test:metrics(s.test,s.test.map(r=>p[r.x&mask]))};});
 const selected=models.slice(0,-1).reduce((a,b)=>b.validation.log_loss_bits<a.validation.log_loss_bits?b:a),full=models[127];
 const predictors={
  climatology:r=>models[0].p[0],
  best_proper_subset:r=>selected.p[r.x&selected.mask],
  full_pattern_7:r=>full.p[r.x],
 };
 const vote7=table(s.train,r=>bits(r.x),8),vote11=table(s.train,r=>sum(r.fc.map(v=>+(v>5))),12);
 predictors.vote_count_7=r=>vote7[bits(r.x)];predictors.vote_count_11=r=>vote11[sum(r.fc.map(v=>+(v>5)))];
 const fits={};
 for(const [name,f] of [["additive_binary_7",r=>binaryFeatures(r,false)],["pairwise_binary_7",r=>binaryFeatures(r,true)],["ensemble_moments_7",r=>ensembleFeatures(r,7)],["ensemble_moments_11",r=>ensembleFeatures(r,11)]]){const fit=fitLogistic(s.train,f);fits[name]={mu:fit.mu,sd:fit.sd,w:fit.w};predictors[name]=fit.predict;}
 const val=Object.fromEntries(Object.entries(predictors).map(([k,f])=>[k,metrics(s.validation,s.validation.map(f))])),pred=Object.fromEntries(Object.entries(predictors).map(([k,f])=>[k,s.test.map(f)])),test=Object.fromEntries(Object.entries(pred).map(([k,p])=>[k,metrics(s.test,p)]));
 const alternatives=Object.keys(predictors).filter(k=>k!=="full_pattern_7"),strong=alternatives.reduce((a,b)=>val[b].log_loss_bits<val[a].log_loss_bits?b:a);
 const cmp=Object.fromEntries([...new Set(["best_proper_subset","vote_count_7","pairwise_binary_7",strong])].map(k=>[k,{relative_gain:(test[k].log_loss_bits-test.full_pattern_7.log_loss_bits)/test[k].log_loss_bits,blocks:[30,90].map(w=>blockDiff(s.test,pred[k],pred.full_pattern_7,w))}]));
 const pass=Object.values(cmp).every(v=>v.relative_gain>=.01&&v.blocks.every(b=>b.descriptive_interval[0]>0));
 const coverage=Array(128).fill(0);for(const r of s.train)coverage[r.x]++;
 return {status:pass?"EXPLORATORY_GAIN_UNDER_DECLARED_PROTOCOL":"HIGHER_ORDER_PREDICTIVE_GAIN_NOT_ESTABLISHED",source_rows:rows.length,source_doc_count_discrepancy:{documented:4977,csv:4971},partition:Object.fromEntries(Object.entries(s).map(([k,v])=>[k,{n:v.length,first:v[0]?.date??null,last:v.at(-1)?.date??null,positive:sum(v.map(r=>r.y))}])),target:"recorded 3-day rain >5 mm",first_seven_member_pattern_coverage:{observed_patterns:coverage.filter(v=>v>0).length,min_count:Math.min(...coverage),counts:coverage},subset_count:models.length,proper_subsets:127,best_proper_validation_mask:selected.mask,best_proper_size:selected.size,strongest_alternative_on_validation:strong,validation:val,test,comparisons:cmp,all_subset_metrics:models.map(({mask,size,validation,test})=>({mask,size,validation,test})),fits,full_pattern_table:full.p,heldout_predictions:s.test.map((r,i)=>({date:r.date,y:r.y,pattern:r.x,forecast_probabilities:Object.fromEntries(Object.entries(pred).map(([k,p])=>[k,p[i]]))})),scientific_admission:"ARCHIVAL_DEPENDENT_FORECASTS_NOT_PHYSICAL_SYNERGY"};
}

function tests(H,previous){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;},throws=f=>{try{f();return false;}catch{return true;}};
 const c=controls(H,previous),p=c.clean.at(-1);
 ok(bits(127)===7&&bits(0)===0);ok(p.coalitions.length===128);ok(p.minimum_sufficient_size===7);ok(near(p.full_information_bits,1));ok(p.best_proper_information_bits<1e-10);ok(p.by_size[6].count===7);ok(c.clean.every(x=>x.minimum_sufficient_size===x.n));ok(c.noisy.every(x=>x.minimum_sufficient_size===null));ok(c.noisy.at(-1).full_information_bits<1e-10);ok(c.pair_only.minimum_sufficient_size===2);ok(c.redundant.minimum_sufficient_size===1);ok(c.unpaired.full_information_bits<1e-10);ok(throws(()=>parity(8,0,H)));ok(throws(()=>parity(7,.6,H)));
 const a=[{x:0,y:0},{x:1,y:1}];ok(near(table(a,r=>r.x,2)[0],8/17));ok(near(table(a,r=>r.x,2)[1],9/17));ok(loss(.5,0)===1&&loss(.5,1)===1);ok(throws(()=>loss(0,1)));ok(near(sigmoid(0),.5));ok(near(softplus(0),Math.log(2)));ok(near(solve([[2,1],[1,2]],[3,3])[0],1));
 const q=fitLogistic(Array.from({length:40},(_,i)=>({x:i%2,y:i%2})),r=>[r.x]);ok(q.predict({x:1})>q.predict({x:0}));ok(near(q.predict({x:1})+q.predict({x:0}),1));ok(binaryFeatures({x:127},true).length===28);ok(ensembleFeatures({fc:Array(11).fill(4)},7).join()==="2,0,0");ok(throws(()=>parse("bad")));
 const b=blockDiff([{day:1,y:1},{day:40,y:0}],[.5,.5],[.8,.2],30);ok(b.nonempty_blocks===2&&b.descriptive_interval[0]>0);
 return n;
}

function run(csv,prior,previous){return {status:"COLLECTIVE_OBSERVABILITY_AUDIT",tests:tests(prior.entropy,previous),previous_018_checks:prior.tests(),control:controls(prior.entropy,previous),archive:audit(csv),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};}

const fs=require("node:fs"),crypto=require("node:crypto");
const prior=require("../observer-home-spin-escape-018/probabilistic_observer.js"),previous=require("../observer-home-spin-escape-024/operator_observer.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={checks:tests(prior.entropy,previous),previous_018_checks:prior.tests()};}
 else if(cmd==="control"){check(args.length===0,"usage");out=controls(prior.entropy,previous);}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark RainIbk.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="14e23f1df9dea9d077e6194f61f0098fc4f58139","archive mismatch");out=run(b.toString("utf8"),prior,previous);out.source_git_blob="14e23f1df9dea9d077e6194f61f0098fc4f58139";out.parent="9fd90e8a3b3332bbaa0087260baeec33c9bfbc80";}
 else throw Error("usage: selftest | control | benchmark RainIbk.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("collective observer: "+e.message);process.exitCode=2;}}
module.exports={coalitionTable,parity,controls,audit,tests,run};
