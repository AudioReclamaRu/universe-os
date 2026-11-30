// Node >=18 with IANA timezone data. No network. Schedule audit, not a physical law.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function parse(source){
 const rules=source.split(/\r?\n/).map(x=>x.split("#")[0].trim().split(/\s+/)).filter(a=>a[0]==="Rule"&&a[1]==="US");
 function find(from,to,month,day,save){const a=rules.filter(a=>a[2]===from&&a[3]===to&&a[5]===month&&a[6]===day&&a[7]==="2:00"&&a[8]===save);check(a.length===1,"rule mismatch");return {month:{Mar:2,Apr:3,Oct:9,Nov:10}[month],day};}
 const old={start:find("1987","2006","Apr","Sun>=1","1:00"),end:find("1967","2006","Oct","lastSun","0")};
 const next={start:find("2007","max","Mar","Sun>=8","1:00"),end:find("2007","max","Nov","Sun>=1","0")};
 check(/Zone America\/New_York[\s\S]*?\n\s+-5:00\s+US\s+E%sT\s*\n/.test(source),"NY zone mismatch");
 return {old,next,standard:-300,saving:60};
}

function day(year,rule){
 if(rule.day==="lastSun"){const t=new Date(Date.UTC(year,rule.month+1,0));return t.getUTCDate()-t.getUTCDay();}
 const n=Number(rule.day.replace("Sun>=",""));check(Number.isInteger(n)&&n>=1&&n<=22,"weekday rule");
 return n+(7-new Date(Date.UTC(year,rule.month,n)).getUTCDay())%7;
}

function offset(t,rule,s){
 const y=new Date(t).getUTCFullYear(),start=Date.UTC(y,rule.start.month,day(y,rule.start),7),end=Date.UTC(y,rule.end.month,day(y,rule.end),6);
 return s.standard+(t>=start&&t<end?s.saving:0);
}

function getIntl(){
 const f=new Intl.DateTimeFormat("en-US",{timeZone:"America/New_York",timeZoneName:"longOffset",hour:"2-digit",hourCycle:"h23"});
 return t=>{const s=f.formatToParts(new Date(t)).find(x=>x.type==="timeZoneName")?.value,m=s?.match(/^GMT([+-])(\d\d):(\d\d)$/);check(m,"unexpected offset "+s);return (m[1]==="-"?-1:1)*(Number(m[2])*60+Number(m[3]));};
}

function records(s,first,last,read){
 const out=[];for(let t=Date.UTC(first,0,1,12);t<Date.UTC(last+1,0,1,12);t+=86400000){const year=new Date(t).getUTCFullYear(),old=offset(t,s.old,s),next=offset(t,s.next,s);out.push({date:new Date(t).toISOString().slice(0,10),year,old,next,observed:read(t)});}return out;
}

function catalogue(first,last){
 const a=[{id:"old",family:"unchanged"},{id:"old_plus_60",family:"fixed_state_or_bias",shift:60},{id:"old_minus_60",family:"fixed_state_or_bias",shift:-60}];
 for(let y=first;y<=last;y++){a.push({id:"persistent_"+y,family:"persistent_schedule",year:y},{id:"one_year_"+y,family:"single_year_exception",year:y});}return a;
}

function forecast(m,r){
 if(m.family==="persistent_schedule")return r.year>=m.year?r.next:r.old;
 if(m.family==="single_year_exception")return r.year===m.year?r.next:r.old;
 return r.old+(m.shift||0);
}

function familyCounts(a){const out={unchanged:0,fixed_state_or_bias:0,persistent_schedule:0,single_year_exception:0};for(const m of a)out[m.family]++;return out;}

function monitor(rows,models){
 let live=models.slice();const history=[];let unknown=0;let annual={};let empty=null;
 for(const r of rows){
  if(!(r.observed===null||Number.isFinite(r.observed)))throw Error("invalid observation");
  if(r.observed===null){unknown++;continue;}
  const prior=live.length;live=live.filter(m=>forecast(m,r)===r.observed);
  const old=annual[r.year]||["old","next"];annual[r.year]=old.filter(k=>r[k]===r.observed);
  if(live.length!==prior)history.push({date:r.date,observed:r.observed,old:r.old,next:r.next,remaining:live.length,families:familyCounts(live),survivors:live.map(m=>m.id)});
  if(!live.length&&empty===null)empty=r.date;
 }
 return {status:live.length===0?"MODEL_SET_CONTRADICTED":live.length===1?"UNIQUE_WITHIN_DECLARED_FINITE_CATALOGUE":"UNRESOLVED_WITHIN_CATALOGUE",unknown,remaining:live.map(m=>m.id),history,first_empty:empty,annual_latent_state_candidates:annual,annual_latent_model_compatible:Object.values(annual).every(a=>a.length>0)};
}

function tests(s){
 let n=0;const ok=v=>{check(v,"test "+(n+1));n++;};
 ok(day(2006,s.old.start)===2);ok(day(2006,s.old.end)===29);ok(day(2007,s.next.start)===11);ok(day(2007,s.next.end)===4);ok(day(2008,s.next.start)===9);
 ok(offset(Date.UTC(2007,2,11,6,59),s.next,s)===-300);ok(offset(Date.UTC(2007,2,11,7),s.next,s)===-240);
 ok(offset(Date.UTC(2007,10,4,5,59),s.next,s)===-240);ok(offset(Date.UTC(2007,10,4,6),s.next,s)===-300);
 const ms=catalogue(2007,2008),a={date:"2007-03-11",year:2007,old:-300,next:-240,observed:-240},b={date:"2008-03-09",year:2008,old:-300,next:-240,observed:-240};
 ok(ms.length===7);
 const first=monitor([a],ms);ok(first.remaining.includes("persistent_2007")&&first.remaining.includes("one_year_2007"));
 const common={date:"2007-01-01",year:2007,old:-300,next:-300,observed:-300};
 const after=monitor([common,a,b],ms);ok(after.remaining.join()==="persistent_2007");ok(after.annual_latent_model_compatible);
 ok(monitor([{...a,observed:null}],ms).remaining.length===ms.length);ok(monitor([{...a,observed:null}],ms).unknown===1);
 ok(monitor([{...a,observed:-270}],ms).status==="MODEL_SET_CONTRADICTED");
 ok(monitor([{...a,observed:-270},b],ms).remaining.length===0);
 ok(monitor([{...a,observed:-270}],ms).annual_latent_model_compatible===false);
 let rejected=false;try{monitor([{...a,observed:NaN}],ms)}catch{rejected=true}ok(rejected);return n;
}

function run(source){
 const s=parse(source),read=getIntl(),cal=records(s,1987,2006,read),rows=records(s,2007,2024,read);
 const models=catalogue(2007,2024),result=monitor(rows,models),mask=monitor(rows.map(r=>({...r,observed:r.old!==r.next?null:r.observed})),models);
 const contradiction=monitor(rows.map((r,i)=>i===0?{...r,observed:r.observed+30}:r),models);
 const stationary=monitor(rows.map(r=>({...r,observed:r.old})),models);
 const single=monitor(rows.map(r=>({...r,observed:r.year===2007?r.next:r.old})),models);
 const mismatch=(xs,field)=>xs.filter(r=>r[field]!==r.observed).map(r=>r.date);
 const calOld=mismatch(cal,"old"),postNew=mismatch(rows,"next"),postOld=mismatch(rows,"old"),diffDays=rows.filter(r=>r.old!==r.next).length;
 return {status:calOld.length||postNew.length?"SOURCE_IMPLEMENTATION_DISAGREEMENT":"RESTRICTED_MECHANISM_IDENTIFICATION_ONLY",tests:tests(s),observation_provenance:"Intl.DateTimeFormat host timezone implementation; related to tzdb, not independently measured clocks",calibration:{days:cal.length,old_mismatch_dates:calOld},monitoring:{days:rows.length,old_mismatch_days:postOld.length,new_mismatch_dates:postNew,differentiating_days:diffDays},catalogue_size:models.length,observed:result,masked:{status:mask.status,unknown:mask.unknown,remaining:mask.remaining},contradiction:{status:contradiction.status,first_empty:contradiction.first_empty},stationary:{status:stationary.status,remaining:stationary.remaining},single_year:{status:single.status,remaining:single.remaining},source_rules:s,records:rows};
}
const fs=require("node:fs"),crypto=require("node:crypto");if(process.argv.length!==3)throw Error("usage: node mechanism_observer.js northamerica");const b=fs.readFileSync(process.argv[2]);if(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!=="20b47b481dddaf46c7d29bdb0b6fd3e2db143b78")throw Error("source identity");const result=run(b.toString("utf8"));result.source_git_blob="20b47b481dddaf46c7d29bdb0b6fd3e2db143b78";result.parent="fcb10aa4c64294824e10889778b6a2219df0e8f4";console.log(JSON.stringify(result,null,2));
