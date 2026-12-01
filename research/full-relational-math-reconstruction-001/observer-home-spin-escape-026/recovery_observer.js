// Node >=18, offline classical code and archival reconstruction audit.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function mean(a){check(a.length>0,"empty");return sum(a)/a.length;}

function near(a,b,t=1e-10){return Math.abs(a-b)<=t*Math.max(1,Math.abs(a),Math.abs(b));}

function bits(x){let n=0;while(x){x&=x-1;n++;}return n;}

function encode(x){
 check(Number.isSafeInteger(x)&&x>=0&&x<128,"seven-bit data");
 const data=[3,5,6,7,9,10,11];let w=0;
 for(let i=0;i<7;i++)if((x>>i)&1)w|=1<<(data[i]-1);
 for(const p of [1,2,4,8]){let z=0;for(let j=1;j<=11;j++)if(j&p)z^=(w>>(j-1))&1;if(z)w|=1<<(p-1);}
 if(bits(w)%2)w|=1<<11;
 return w;
}

function codebook(){return Array.from({length:128},(_,x)=>encode(x));}

function readings(word,erased=0){check(Number.isSafeInteger(word)&&word>=0&&word<4096&&Number.isSafeInteger(erased)&&erased>=0&&erased<4096,"word/mask");return Array.from({length:12},(_,i)=>(erased>>i)&1?null:(word>>i)&1);}

function decode(y,maxErrors){
 check(Array.isArray(y)&&y.length===12&&y.every(v=>v===null||v===0||v===1),"reading contract");
 if(maxErrors===null)return {status:"UNQUALIFIED_ERROR_BOUND",candidates:null,data:Array(7).fill(null),parity:null,raw:y.slice()};
 check(Number.isSafeInteger(maxErrors)&&maxErrors>=0&&maxErrors<=12,"error bound");
 let mask=0,w=0;for(let i=0;i<12;i++)if(y[i]!==null){mask|=1<<i;if(y[i])w|=1<<i;}
 const c=codebook().flatMap((v,x)=>bits((v^w)&mask)<=maxErrors?[x]:[]);
 if(c.length===0)return {status:"CONTRADICTED_DECLARED_CODE_AND_ERROR_BOUND",candidates:[],data:Array(7).fill(null),parity:null,raw:y.slice()};
 const unanimous=f=>{const a=c.map(f);return a.every(v=>v===a[0])?a[0]:null;};
 return {status:c.length===1?"UNIQUE_WITHIN_DECLARED_CODE_AND_ERROR_BOUND":"AMBIGUOUS_STATE",candidates:c,data:Array.from({length:7},(_,i)=>unanimous(x=>(x>>i)&1)),parity:unanimous(x=>bits(x)%2),raw:y.slice()};
}

function control(){
 const book=codebook();let min=Infinity,linear=0,pairs=0;
 for(let a=0;a<128;a++)for(let b=0;b<128;b++){check((book[a]^book[b])===book[a^b],"linearity");linear++;if(a<b){min=Math.min(min,bits(book[a]^book[b]));pairs++;}}
 const by=Array.from({length:13},(_,s)=>({erasures:s,masks:0,unique_state:0,ambiguous_state_known_parity:0,unknown_parity:0,max_candidates:0}));
 for(let mask=0;mask<4096;mask++){
  // Linear translation to zero transmitted word covers every codeword.
  const s=bits(mask),r=decode(readings(0,mask),0),a=by[s];check(r.candidates.includes(0),"truth absent");a.masks++;a.max_candidates=Math.max(a.max_candidates,r.candidates.length);
  if(r.candidates.length===1)a.unique_state++;else if(r.parity!==null)a.ambiguous_state_known_parity++;else a.unknown_parity++;
 }
 let guaranteed=0,ambiguousOutside=0,twoErrorDetect=0,threeErrorAlias=null;
 for(let m=0;m<4096;m++)if(bits(m)<=2){
  for(let i=-1;i<12;i++){const e=i===-1?0:1<<i;if(e&m)continue;const r=decode(readings(e,m),1);check(r.candidates.includes(0),"declared error envelope lost truth");if(bits(m)<=1){check(r.candidates.length===1,"guarantee");guaranteed++;}else if(r.candidates.length>1)ambiguousOutside++;}
 }
 for(let e=0;e<4096;e++){
  if(bits(e)===2){check(decode(readings(e),1).candidates.length===0,"double error detection");twoErrorDetect++;}
  if(bits(e)===3&&threeErrorAlias===null){const r=decode(readings(e),1);if(r.candidates.length===1&&r.candidates[0]!==0)threeErrorAlias={transmitted:0,received_word:e,actual_errors:3,declared_max_errors:1,decoded:r.candidates[0]};}
 }
 check(min===4&&threeErrorAlias!==null,"code distance or negative control");
 return {type:"CONSTRUCTED_CLASSICAL_ERROR_CORRECTING_CODE",data_bits:7,physical_claim:false,code_bits:12,check_bits:5,codewords:book.length,minimum_distance:min,codeword_pairs:pairs,linear_checks:linear,erasure_masks:4096,coverage_argument:"linear code: translating by the true codeword bijects all compatible candidates; uniqueness and target parity availability independent of transmitted codeword",erasure_by_count:by,one_error_up_to_one_erasure_checks:guaranteed,one_error_two_erasure_ambiguous_cases:ambiguousOutside,double_error_detection_checks:twoErrorDetect,underdeclared_error_bound_alias:threeErrorAlias};
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,rain,"+Array.from({length:11},(_,i)=>"rainfc."+(i+1)).join(",")&&lines.length===4971,"source schema");
 let last=-Infinity;
 return lines.map(l=>{const f=l.split(",");check(f.length===13&&/^\d{4}-\d{2}-\d{2}$/.test(f[0])&&f.slice(1).every(v=>v.trim()!==""&&Number.isFinite(Number(v))&&Number(v)>=0),"source row");const day=Date.parse(f[0]+"T00:00:00Z")/86400000;check(Number.isSafeInteger(day)&&day>last&&new Date(day*86400000).toISOString().slice(0,10)===f[0],"date");last=day;const x=sum(f.slice(2).map((v,i)=>+(Number(v)>5)*2**i));return {date:f[0],day,x};});
}

function split(rows){
 const day=d=>Date.parse(d+"T00:00:00Z")/86400000,b=day("2008-01-01"),c=day("2010-01-01"),gap=10;
 const train=rows.filter(r=>r.day<b-gap),validation=rows.filter(r=>r.day>=b+gap&&r.day<c-gap),test=rows.filter(r=>r.day>=c+gap);
 return {train,validation,test,embargo:rows.length-train.length-validation.length-test.length};
}

function masks(s){check(Number.isSafeInteger(s)&&s>=1&&s<=3,"mask size");return Array.from({length:7},(_,i)=>sum(Array.from({length:s},(_,j)=>1<<((i+j)%7))));}

function features(x,mask){
 const known=x&(127^mask),extra=x>>7;return {climatology:0,known_count:bits(known),known_pattern:known,extra_separate_counts:bits(known)*5+bits(extra),extra_pattern:known|(extra<<7)};
}

function table(rows,mask,key){
 const target=r=>bits(r.x&mask)%2,counts=new Map(),p=(1+sum(rows.map(target)))/(2+rows.length);
 for(const r of rows){const k=features(r.x,mask)[key],c=counts.get(k)||[0,0];c[target(r)]++;counts.set(k,c);}
 return {predict:r=>{const c=counts.get(features(r.x,mask)[key])||[0,0];return (c[1]+16*p)/(sum(c)+16);},counts,p};
}

function loss(p,y){check(Number.isFinite(p)&&p>0&&p<1,"probability");return -(y?Math.log2(p):Math.log2(1-p));}

function score(y,p){return {n:y.length,log_loss_bits:mean(y.map((v,i)=>loss(p[i],v))),brier:mean(y.map((v,i)=>(p[i]-v)**2)),accuracy:mean(y.map((v,i)=>+((p[i]>.5?1:0)===v)))};}

function rng(seed){let s=seed>>>0;return ()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}

function blockDiff(rows,d,width){
 const groups=new Map();for(let i=0;i<rows.length;i++){const k=Math.floor(rows[i].day/width),g=groups.get(k)||{n:0,d:0};g.n++;g.d+=d[i];groups.set(k,g);}
 const a=[...groups.values()],rand=rng(260026+width),boot=[];
 for(let i=0;i<2000;i++){let n=0,s=0;for(let j=0;j<a.length;j++){const v=a[Math.floor(rand()*a.length)];n+=v.n;s+=v.d;}boot.push(s/n);}boot.sort((a,b)=>a-b);
 return {block_days:width,nonempty_blocks:a.length,mean_baseline_minus_extended_bits:mean(d),descriptive_interval:[boot[49],boot[1949]],block_sums:a};
}

function archive(csv){
 const rows=parse(csv),s=split(rows),names=["climatology","known_count","known_pattern","extra_separate_counts","extra_pattern"],base=names.slice(0,3),extra=names.slice(3),groups=[];
 for(let k=1;k<=3;k++){
  const cases=[],dateDiff=Array(s.test.length).fill(0);
  for(const mask of masks(k)){
   const yv=s.validation.map(r=>bits(r.x&mask)%2),yt=s.test.map(r=>bits(r.x&mask)%2),models=Object.fromEntries(names.map(n=>[n,table(s.train,mask,n)])),pval=Object.fromEntries(names.map(n=>[n,s.validation.map(models[n].predict)])),ptest=Object.fromEntries(names.map(n=>[n,s.test.map(models[n].predict)])),validation=Object.fromEntries(names.map(n=>[n,score(yv,pval[n])])),test=Object.fromEntries(names.map(n=>[n,score(yt,ptest[n])]));
   const best=a=>a.reduce((x,y)=>validation[y].log_loss_bits<validation[x].log_loss_bits?y:x),B=best(base),E=best(extra);
   for(let i=0;i<yt.length;i++)dateDiff[i]+=(loss(ptest[B][i],yt[i])-loss(ptest[E][i],yt[i]))/7;
   const empirical={};
   for(const name of ["known_pattern","extra_pattern"]){const c=models[name].counts;let mixed=0,unseen=0,single=0,singleContradictions=0;for(let i=0;i<s.test.length;i++){const v=c.get(features(s.test[i].x,mask)[name]);if(!v){unseen++;continue;}if(v[0]>0&&v[1]>0)mixed++;else{single++;if(v[yt[i]]===0)singleContradictions++;}}empirical[name]={mixed,unseen,single,single_contradictions:singleContradictions};}
   cases.push({mask,erased_member_indices:Array.from({length:7},(_,i)=>i+1).filter(i=>(mask>>(i-1))&1),validation,test,selected_baseline:B,selected_extra:E,empirical_support:empirical});
  }
  const metrics=Object.fromEntries(names.concat(["selected_baseline","selected_extra"]).map(n=>{const a=cases.map(c=>c.test[n.startsWith("selected_")?c[n]:n]);return [n,{log_loss_bits:mean(a.map(v=>v.log_loss_bits)),brier:mean(a.map(v=>v.brier)),accuracy:mean(a.map(v=>v.accuracy))}];}));
  const gain=(metrics.selected_baseline.log_loss_bits-metrics.selected_extra.log_loss_bits)/metrics.selected_baseline.log_loss_bits,blocks=[30,90].map(w=>blockDiff(s.test,dateDiff,w));
  groups.push({erased_channels:k,masks:cases.length,unique_test_dates:s.test.length,mask_date_occurrences:7*s.test.length,metrics,relative_log_loss_gain:gain,blocks,verdict:gain>=.01&&blocks.every(b=>b.descriptive_interval[0]>0)?"EXPLORATORY_PREDICTIVE_GAIN":"GAIN_NOT_ESTABLISHED",cases});
 }
 return {status:"RETROSPECTIVE_MASKED_FORECAST_RECONSTRUCTION_NOT_CERTIFIED_RECOVERY",source_rows:rows.length,partition:{train:s.train.length,validation:s.validation.length,test:s.test.length,embargo:s.embargo},groups,observed_target:"parity of withheld actual binary member forecasts, not observed rainfall",exact_recovery_admission:"NOT_AUTHORIZED",unknown_originals_policy:"never write prediction back as recorded observation"};
}

function tests(){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;};const throws=f=>{try{f();return false;}catch{return true;}};
 const b=codebook();ok(b.length===128&&new Set(b).size===128);ok(b[0]===0);ok(b.every(x=>bits(x)%2===0));ok(throws(()=>encode(128)));ok(throws(()=>encode(-1)));
 ok(decode(readings(b[123]),0).candidates.join()==="123");ok(decode(readings(b[123],1|4|16),0).candidates.join()==="123");
 ok(decode(readings(b[123]^8,1),1).candidates.join()==="123");ok(decode(readings(b[123]^3),1).candidates.length===0);
 const all=decode(Array(12).fill(null),0);ok(all.candidates.length===128&&all.parity===null&&all.data.every(v=>v===null));
 ok(decode(readings(0),null).status==="UNQUALIFIED_ERROR_BOUND");ok(decode(readings(0),null).parity===null);ok(throws(()=>decode(Array(12).fill(2),0)));ok(throws(()=>decode(readings(0),-1)));
 const c=control();ok(c.minimum_distance===4);ok(c.codeword_pairs===8128);ok(c.linear_checks===16384);ok(c.erasure_masks===4096);ok(c.erasure_by_count.slice(0,4).every(r=>r.unique_state===r.masks));ok(c.erasure_by_count.some(r=>r.ambiguous_state_known_parity>0));ok(c.one_error_up_to_one_erasure_checks===157);ok(c.double_error_detection_checks===66);ok(c.underdeclared_error_bound_alias.decoded!==0);
 ok(masks(1).length===7&&masks(2).every(m=>bits(m)===2)&&new Set(masks(3)).size===7);
 const f=features(2047,3);ok(f.known_pattern===124&&f.extra_pattern===2044&&f.extra_separate_counts===29);ok(JSON.stringify(features(2047,3))===JSON.stringify(features(2044,3)));
 const t=table([{x:0},{x:1}],1,"known_pattern");ok(near(t.predict({x:0}),.5)&&near(t.predict({x:1}),.5));ok(score([0,1],[.5,.5]).log_loss_bits===1);ok(throws(()=>parse("bad")));
 return n;
}

function run(csv,prior,op,previous){return {status:"REDUNDANCY_AND_RECOVERY_BOUNDARY_AUDIT",tests:tests(),previous_025_checks:previous.tests(prior.entropy,op),control:control(),archive:archive(csv),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};}

const fs=require("node:fs"),crypto=require("node:crypto");
const prior=require("../observer-home-spin-escape-018/probabilistic_observer.js");
const op=require("../observer-home-spin-escape-024/operator_observer.js");
const previous=require("../observer-home-spin-escape-025/collective_observer.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={checks:tests(),previous_025_checks:previous.tests(prior.entropy,op)};}
 else if(cmd==="control"){check(args.length===0,"usage");out=control();}
 else if(cmd==="decode"){check(args.length===1,"usage: decode reading.json");const b=fs.readFileSync(args[0]);check(b.length<=65536,"input too large");const g=JSON.parse(b.toString("utf8"));out=decode(g.readings,g.max_errors);}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark RainIbk.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="14e23f1df9dea9d077e6194f61f0098fc4f58139","archive mismatch");out=run(b.toString("utf8"),prior,op,previous);out.source_git_blob="14e23f1df9dea9d077e6194f61f0098fc4f58139";out.parent="b5f1cfcc00bfcfa6841a0b36bf98aa8a175ee8df";}
 else throw Error("usage: selftest | control | decode reading.json | benchmark RainIbk.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("recovery observer: "+e.message);process.exitCode=2;}}
module.exports={encode,decode,control,archive,tests,run};
