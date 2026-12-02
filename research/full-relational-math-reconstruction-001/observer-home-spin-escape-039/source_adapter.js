"use strict";
function normalize(raw){
 const lines=raw.trim().split(/\r?\n/),rows=[],classes=[0,0],num=/^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i;
 if(lines.length!==4601)throw Error("raw row count");
 for(const l of lines){const a=l.trim().split(",").map(x=>x.trim());if(a.length!==58||!a.slice(0,57).every(v=>num.test(v)&&Number.isFinite(Number(v)))||!["0","1"].includes(a[57]))throw Error("raw schema");classes[Number(a[57])]++;rows.push(a.slice(0,57).join(",")+","+(a[57]==="1"?"spam":"nonspam"));}
 if(classes[0]!==2788||classes[1]!==1813)throw Error("class counts");
 return ["rownames,"+Array.from({length:57},(_,i)=>"feature_"+String(i+1).padStart(2,"0")).join(",")+",type",...rows.map((r,i)=>(i+1)+","+r)].join("\n")+"\n";
}
function duplicateAudit(csv,partitions){
 const lines=csv.trim().split(/\r?\n/).slice(1),map=new Map(),byId=new Map();
 for(const l of lines){const a=l.split(","),id=Number(a[0]),sig=JSON.stringify(a.slice(1,58).map(Number)),y=a[58];byId.set(id,sig);if(!map.has(sig))map.set(sig,{n:0,labels:new Set()});const q=map.get(sig);q.n++;q.labels.add(y);}
 const sets={};for(const [k,p] of Object.entries(partitions))sets[k]=new Set(p.ids.map(id=>byId.get(id)));
 const test=partitions.test.ids,overlap={};for(const k of ["fit","law","selection"])overlap[k]=test.filter(id=>sets[k].has(byId.get(id))).length;
 overlap.any_prior=test.filter(id=>["fit","law","selection"].some(k=>sets[k].has(byId.get(id)))).length;
 const repeated=[...map.values()].filter(x=>x.n>1),conflicting=[...map.values()].filter(x=>x.labels.size>1);
 return {unique_signatures:map.size,repeated_signatures:repeated.length,rows_in_repeated_signatures:repeated.reduce((s,x)=>s+x.n,0),conflicting_label_signatures:conflicting.length,rows_in_conflicting_signatures:conflicting.reduce((s,x)=>s+x.n,0),test_rows:test.length,test_rows_with_exact_feature_match:overlap};
}
module.exports={normalize,duplicateAudit};
