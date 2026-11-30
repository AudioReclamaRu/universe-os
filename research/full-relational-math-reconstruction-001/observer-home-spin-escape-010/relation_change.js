"use strict";
function run(csv){
 const [header,...lines]=csv.trim().split(/\r?\n/);if(header!=="rownames,DriversKilled,drivers,front,rear,kms,PetrolPrice,VanKilled,law"||lines.length!==192)throw Error("schema");
 const a=lines.map((l,i)=>{const v=l.split(",").map(Number);if(v.length!==9||v[0]!==i+1||v.some(x=>!Number.isFinite(x))||v.slice(1,8).some(x=>x<=0)||![0,1].includes(v[8]))throw Error("row");return v;});
 const mean=x=>x.reduce((s,v)=>s+v,0)/x.length;
 const logs=a.map(v=>[Math.log(v[3]/v[5]),Math.log(v[4]/v[5])]);
 const rel=logs.map(v=>v[0]-v[1]);
 // Freeze calibration in first 96 months; observe the next 96 sequentially.
 // Seasonal differences remove a fixed annual seasonal component.
 const d=logs.map((v,i)=>i<12?null:v.map((x,j)=>x-logs[i-12][j]));
 const dif=d.map(v=>v===null?null:v[0]-v[1]);
 const center=mean(dif.slice(12,96)),sd=Math.sqrt(mean(dif.slice(12,96).map(x=>(x-center)**2)));
 const individual=[0,1].map(j=>{const x=d.slice(12,96).map(v=>v[j]),m=mean(x);return {m,s:Math.sqrt(mean(x.map(v=>(v-m)**2)))};});
 const records=[];let sums=[0,0,0],first=[null,null,null];
 for(let i=96;i<a.length;i++){
 const z=[(dif[i]-center)/sd,...individual.map((v,j)=>(d[i][j]-v.m)/v.s)];
 sums=sums.map((s,j)=>Math.max(0,s-z[j]-.5));
 for(let j=0;j<3;j++)if(sums[j]>=5){if(first[j]===null)first[j]=i+1;sums[j]=0;}
 records.push({row:i+1,year:1969+Math.floor(i/12),month:i%12+1,law:a[i][8],z,sums:sums.slice()});
 }
 const law=a.findIndex(v=>v[8]===1);
 const windows=[12,24].map(n=>({months:n,before:mean(rel.slice(law-n,law)),after:mean(rel.slice(law,law+n)),change:mean(rel.slice(law,law+n))-mean(rel.slice(law-n,law))}));
 const score=(start,n)=>Math.abs(mean(rel.slice(start,start+n))-mean(rel.slice(start-n,start)));
 const placebo=Array.from({length:law-48+1},(_,i)=>i+24).filter(i=>i+24<=law).map(i=>score(i,24));
 const observed=score(law,24);
 const tests=[a.length===192,law===169,d[11]===null,d[12][0]===logs[12][0]-logs[0][0],Math.abs(dif[20]-(rel[20]-rel[8]))<1e-12,records.length===96,records.every(x=>x.z.every(Number.isFinite)),placebo.length>0,windows.every(x=>Number.isFinite(x.change))];if(tests.some(x=>!x))throw Error("test failed "+JSON.stringify(tests));
 return {status:"EXPLORATORY_RELATION_CHANGE_NOT_CAUSAL",tests:tests.length,calibration_months:96,monitoring_months:96,law_first_row:law+1,first_alarm_rows:first,alarm_order:["relative_front_rear","front","rear"],windows,placebo:{n:placebo.length,at_least_observed:placebo.filter(v=>v>=observed).length,observed_abs_change:observed},records};
}
const fs=require("node:fs"),crypto=require("node:crypto");const b=fs.readFileSync(process.argv[2]);if(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!=="2913ff3f0e50ce94eccc9103379104020957ca96")throw Error("blob mismatch");console.log(JSON.stringify(run(b.toString("utf8")),null,2));
