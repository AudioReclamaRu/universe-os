const fs = require('node:fs'), crypto = require('node:crypto'), vm = require('node:vm');
const {normalize} = require('./source_adapter');
const src = fs.readFileSync('decision.js','utf8');
const ctx = {module:{},require};
vm.runInNewContext(src.replace('return {run,tests};','return {run,tests,parse,fit,buildLaw,terminal};'),ctx);
const api = ctx.module.exports;
const rows = api.parse(normalize(fs.readFileSync('spambase.data','utf8'))).rows;
const signatures = new Map();
for (const r of rows) {
  const sig = JSON.stringify(r.x);
  if (!signatures.has(sig)) signatures.set(sig,r);
}
const groups = [[],[],[],[]];
for (const [sig,r] of signatures) {
  const u = crypto.createHash('sha256').update(sig).digest().readUInt32BE(0)/2**32;
  groups[u<.4?0:u<.65?1:u<.85?2:3].push(r);
}
const [train,estimate,cal,test] = groups;
const model = api.fit(train);
const bins = (r,n)=>[0,1,2].map(g=>g<n?model.bin(g,r.x.slice(g*19,g*19+19)):-1);
const law = api.buildLaw(estimate.map(r=>({y:r.y,b:bins(r,3)})));
function decide(r,n,auth){
  if (!n) return 'HOLD';
  const s = bins(r,n), z = law.map.get(s.join(','));
  return z ? api.terminal(z.spam/z.n,s,1.5,auth).a : 'HOLD';
}
function evaluate(set,n,auth) {
  const counts = {DELETE:0,HOLD:0,DELIVER:0,wrong:0,loss:0};
  for (const r of set) {
    const a=decide(r,n,auth);
    counts[a]++;
    counts.wrong += Number(a==='DELETE' && !r.y);
    counts.loss += [0,.04,.12,.28][n]+(a==='HOLD'?1.5:a==='DELETE'?12*(1-r.y):3*r.y);
  }
  counts.loss /= set.length;
  return counts;
}
// Invert the exact binomial lower tail at the prespecified 2% risk.
function passes(k,n) {
  let mass=.98**n,tail=mass;
  for(let i=1;i<=k;i++){mass *= (n-i+1)/i*.02/.98;tail+=mass;}
  return n>0 && tail<=.025;
}
const gates = [0,1,2,3].map(n=>{
 const c=evaluate(cal,n,true);
 return {n,cal:c,pass:n>=2 && passes(c.wrong,c.DELETE)};
});
console.log(JSON.stringify({sizes:groups.map(g=>g.length),results:gates.map(g=>({...g,raw:evaluate(test,g.n,true),guarded:evaluate(test,g.n,g.pass),noauth:evaluate(test,g.n,false)}))},null,2));
