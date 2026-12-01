"use strict";
const fs=require("node:fs"),crypto=require("node:crypto");
const PIN="991588707083705c2bf8371baea44889794a3a3c";
function check(v,m){if(!v)throw Error(m);}
function sum(a){return a.reduce((s,v)=>s+v,0);}
function int(x){return Number.isSafeInteger(x);}
function feasible(lo,hi,T){return lo.every((v,i)=>v<=hi[i])&&sum(lo)<=T&&T<=sum(hi);}
function contract(s){
 check(s&&s.schema===1&&Array.isArray(s.groups)&&s.groups.length>=1&&s.groups.length<=12&&int(s.total_female_admitted)&&s.total_female_admitted>=0,"contract");
 const ids=new Set(),lo=[],hi=[];
 for(const g of s.groups){check(g&&typeof g.id==="string"&&/^[A-Za-z0-9_-]{1,32}$/.test(g.id)&&!ids.has(g.id)&&int(g.male)&&g.male>0&&g.male<=100000&&int(g.female)&&g.female>0&&g.female<=100000&&int(g.admitted)&&g.admitted>=0&&g.admitted<=g.male+g.female,"group");ids.add(g.id);lo.push(Math.max(0,g.admitted-g.male));hi.push(Math.min(g.female,g.admitted));}
 return {lo,hi,T:s.total_female_admitted};
}
function witness(lo,hi,T,order){
 check(feasible(lo,hi,T),"infeasible");const x=lo.slice();let rem=T-sum(x);
 for(const i of order){const d=Math.min(rem,hi[i]-x[i]);x[i]+=d;rem-=d;}
 check(rem===0,"allocation");return x;
}
function linear(lo,hi,T,c,max){
 const order=c.map((_,i)=>i).sort((a,b)=>c[a]===c[b]?a-b:(c[a]<c[b]?-1:1)*(max?-1:1));
 const x=witness(lo,hi,T,order);return {x,value:c.reduce((v,k,i)=>v+k*BigInt(x[i]),0n)};
}
function count(lo,hi,T){
 let R=T-sum(lo);R=Math.min(R,sum(hi)-T);check(R>=0&&R<=100000,"count budget");let a=Array(R+1).fill(0n);a[0]=1n;
 for(let i=0;i<lo.length;i++){const b=Array(R+1).fill(0n),cap=hi[i]-lo[i];let z=0n;for(let j=0;j<=R;j++){z+=a[j];if(j>cap)z-=a[j-cap-1];b[j]=z;}a=b;}
 return a[R];
}
function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b){const t=a%b;a=b;b=t;}return a;}
function ratio(a,b){check(b>0n,"denominator");const d=gcd(a,b);return {numerator:String(a/d),denominator:String(b/d),decimal:Number(a)/Number(b)};}
function summarize(s){
 const {lo,hi,T}=contract(s),g=s.groups,n=g.length,ix=g.map((_,i)=>i);
 if(!feasible(lo,hi,T))return {status:"CONTRADICTED_MARGINS",count:"0",properties:null};
 const C=count(lo,hi,T),D=g.reduce((p,r)=>p*BigInt(r.male)*BigInt(r.female),1n),coef=g.map(r=>BigInt(r.male+r.female)*(D/(BigInt(r.male)*BigInt(r.female)))),base=-g.reduce((z,r)=>z+BigInt(r.admitted)*(D/BigInt(r.male)),0n);
 const l=linear(lo,hi,T,coef,false),h=linear(lo,hi,T,coef,true),den=D*BigInt(n);
 const tm=sum(g.map(r=>r.male)),tf=sum(g.map(r=>r.female)),ta=sum(g.map(r=>r.admitted));
 const pooled=ratio(BigInt(T)*BigInt(tm)-BigInt(ta-T)*BigInt(tf),BigInt(tm)*BigInt(tf));
 const groups=g.map((r,i)=>{const a=Math.max(lo[i],T-sum(hi)+hi[i]),b=Math.min(hi[i],T-sum(lo)+lo[i]);return {id:r.id,min_female_admitted:a,max_female_admitted:b,min_gap:ratio(BigInt(a*(r.male+r.female)-r.admitted*r.female),BigInt(r.male)*BigInt(r.female)),max_gap:ratio(BigInt(b*(r.male+r.female)-r.admitted*r.female),BigInt(r.male)*BigInt(r.female))};});
 const threshold=g.map(r=>Math.floor(r.admitted*r.female/(r.male+r.female))+1),patterns=[],byCount=new Map();
 for(let mask=0;mask<2**n;mask++){const a=lo.map((v,i)=>mask&(1<<i)?Math.max(v,threshold[i]):v),b=hi.map((v,i)=>mask&(1<<i)?v:Math.min(v,threshold[i]-1));if(!feasible(a,b,T))continue;const x=witness(a,b,T,ix),k=ix.filter(i=>mask&(1<<i)).length;patterns.push(mask);if(!byCount.has(k))byCount.set(k,x);}
 const values=[...byCount.keys()].sort((a,b)=>a-b),unique=C===1n;
 return {status:unique?"UNIQUE_STATE_WITHIN_DECLARED_MARGINS":"PARTIAL_IDENTIFICATION_ONLY",count:String(C),pooled_gap:pooled,mean_group_gap:{min:ratio(l.value+base,den),max:ratio(h.value+base,den),min_witness:l.x,max_witness:h.x,identified:l.value===h.value},groups,positive_group_count:{possible:values,witnesses:values.map(k=>({count:k,x:byCount.get(k)})),feasible_sign_patterns:patterns.length,identified:values.length===1}};
}
function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,Admit,Gender,Dept,Freq"&&lines.length===24,"archive schema");const cells=new Map();
 for(const [i,l] of lines.entries()){const f=l.split(",");check(f.length===5&&Number(f[0])===i+1&&["Admitted","Rejected"].includes(f[1])&&["Male","Female"].includes(f[2])&&/^[A-F]$/.test(f[3])&&/^\d+$/.test(f[4]),"archive row");const key=f.slice(1,4).join(":");check(!cells.has(key),"duplicate");cells.set(key,Number(f[4]));}
 const groups=[],truth=[];for(const id of "ABCDEF"){const r=(a,b)=>cells.get(a+":"+b+":"+id),ma=r("Admitted","Male"),fa=r("Admitted","Female");groups.push({id,male:ma+r("Rejected","Male"),female:fa+r("Rejected","Female"),admitted:ma+fa});truth.push(fa);}
 return {s:{schema:1,groups,total_female_admitted:sum(truth)},truth};
}
function archive(csv){
 const {s,truth}=parse(csv),r=summarize(s),{lo,hi,T}=contract(s);check(feasible(lo,hi,T)&&sum(truth)===T&&truth.every((v,i)=>v>=lo[i]&&v<=hi[i]),"archive compatibility");
 const actual=s.groups.map((g,i)=>truth[i]/g.female-(g.admitted-truth[i])/g.male);
 return {source_rows:24,records:sum(s.groups.map(g=>g.male+g.female)),released_margins:s,conditional_identification:r,full_archive_audit:{female_admitted:truth,mean_group_gap:sum(actual)/actual.length,positive_groups:actual.filter(v=>v>0).length},scientific_admission:"DESCRIPTIVE_HISTORICAL_AGGREGATES_NOT_CAUSAL"};
}
function tests(){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;},throws=f=>{try{f();return false;}catch{return true;}};
 const small={schema:1,groups:[{id:"A",male:2,female:2,admitted:2},{id:"B",male:2,female:2,admitted:2}],total_female_admitted:2};
 const r=summarize(small);ok(r.count==="3");ok(r.pooled_gap.numerator==="0");ok(r.mean_group_gap.identified);ok(r.positive_group_count.possible.join()==="0,1");ok(r.groups.every(g=>g.min_female_admitted===0&&g.max_female_admitted===2));
 ok(summarize({...small,total_female_admitted:5}).status==="CONTRADICTED_MARGINS");ok(summarize({...small,total_female_admitted:0}).count==="1");ok(throws(()=>summarize({...small,groups:small.groups.concat(small.groups[0])})));ok(throws(()=>summarize({...small,total_female_admitted:1.5})));ok(throws(()=>parse("bad")));
 // Exhaustive independent enumeration of small boxes; compare count, extrema and witnesses.
 let cases=0;
 for(let a=0;a<=3;a++)for(let b=0;b<=3;b++)for(let c=0;c<=3;c++)for(let T=0;T<=a+b+c;T++){
  const lo=[0,0,0],hi=[a,b,c],all=[];for(let x=0;x<=a;x++)for(let y=0;y<=b;y++){const z=T-x-y;if(z>=0&&z<=c)all.push([x,y,z]);}
  const coef=[3n,-2n,5n],values=all.map(x=>3*x[0]-2*x[1]+5*x[2]);check(count(lo,hi,T)===BigInt(all.length),"count mismatch");check(linear(lo,hi,T,coef,false).value===BigInt(Math.min(...values)),"min mismatch");check(linear(lo,hi,T,coef,true).value===BigInt(Math.max(...values)),"max mismatch");cases++;
 }
 ok(cases===352);
 // Brute force actual sign-pattern constraints in every small two-group margin.
 let signCases=0;
 for(let a=0;a<=4;a++)for(let b=0;b<=4;b++)for(let T=0;T<=4;T++){
  const s={...small,groups:small.groups.map((g,i)=>({...g,admitted:i?b:a})),total_female_admitted:T},v=contract(s),all=[];
  for(let x=v.lo[0];x<=v.hi[0];x++){const y=T-x;if(y>=v.lo[1]&&y<=v.hi[1])all.push(+(4*x>2*a)+ +(4*y>2*b));}
  const q=summarize(s);check(q.count===String(all.length),"small margin count");if(all.length)check(q.positive_group_count.possible.join()===[...new Set(all)].sort().join(),"sign count mismatch");signCases++;
 }
 ok(signCases===125);return {checks:n,exhaustive_box_cases:cases,exhaustive_margin_cases:signCases};
}
function main(){const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(!args.length,"usage");out=tests();}
 else if(cmd==="identify"){check(args.length===1,"usage");const b=fs.readFileSync(args[0]);check(b.length<=65536,"input size");out=summarize(JSON.parse(b.toString("utf8")));}
 else if(cmd==="benchmark"){check(args.length===1,"usage");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")===PIN,"archive hash mismatch");out={tests:tests(),source_git_blob:PIN,archive:archive(b.toString("utf8")),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED"};}
 else throw Error("usage: selftest | identify margins.json | benchmark UCBAdmissions.csv");console.log(JSON.stringify(out,null,2));}
if(require.main===module){try{main();}catch(e){console.error("invariant observer: "+e.message);process.exitCode=2;}}
module.exports={summarize,archive,tests};
