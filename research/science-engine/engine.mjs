// TABAK Science Engine 0.1.0; exact positive-ratio constraints. No float arithmetic on values.
function gcd(a,b){while(b){[a,b]=[b,a%b]}return a}

function pair(n,d){if(n<=0n||d<=0n)throw Error("positive integers required");const g=gcd(n,d);return [n/g,d/g]}

function mul(a,b){return pair(a[0]*b[0],a[1]*b[1])}

function inv(a){return [a[1],a[0]]}

function lt(a,b){return a[0]*b[1]<b[0]*a[1]}

function nat(s){if(typeof s!=="string"||!/^(0|[1-9][0-9]*)$/.test(s))throw Error("integer must be a canonical decimal digit string");return BigInt(s)}

function validate(r){for(const k of ["id","scope","numerator","denominator","source","locator"]){if(typeof r[k]!=="string"||!r[k].trim())throw Error("missing "+k)}if(r.numerator===r.denominator)throw Error("self relation");if(!/^https:\/\//.test(r.source))throw Error("source must be HTTPS");if(!Array.isArray(r.lineage)||!r.lineage.length||r.lineage.some(x=>typeof x!=="string"||!x.trim()))throw Error("lineage required");if(nat(r.value)<=0n||nat(r.scale)<=0n)throw Error("positive value and scale required");nat(r.u);return r}

function solve(rows,k=2n){
 if(typeof k!=="bigint"||k<0n)throw Error("nonnegative integer tolerance required");
 const ids=new Set(),scopes=new Set();
 for(const r of rows){validate(r);if(ids.has(r.id))throw Error("duplicate id "+r.id);ids.add(r.id);scopes.add(r.scope)}
 if(scopes.size>1)throw Error("cannot mix physical scopes");
 const nodes=[...new Set(rows.flatMap(r=>[r.numerator,r.denominator]))].sort();
 const n=nodes.length,ix=new Map(nodes.map((x,i)=>[x,i])),one=[1n,1n];
 const d=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?{w:one,path:[]}:null));
 const edges=[];
 function edge(from,to,w,id,side){const e={from,to,w,id,side};edges.push(e);const i=ix.get(from),j=ix.get(to);if(!d[i][j]||lt(w,d[i][j].w))d[i][j]={w,path:[e]}}
 for(const r of rows){const v=nat(r.value),u=nat(r.u),s=nat(r.scale),l=v-k*u,h=v+k*u;if(l<=0n)throw Error("nonpositive lower bound: "+r.id);edge(r.denominator,r.numerator,pair(h,s),r.id,"upper");edge(r.numerator,r.denominator,pair(s,l),r.id,"inverse_lower")}
 for(let m=0;m<n;m++)for(let i=0;i<n;i++)for(let j=0;j<n;j++){
 if(!d[i][m]||!d[m][j])continue;
 const w=mul(d[i][m].w,d[m][j].w);
 if(!d[i][j]||lt(w,d[i][j].w)){d[i][j]={w,path:[...d[i][m].path,...d[m][j].path]};if(i===j&&lt(w,one))return {ok:false,certificate:d[i][j],nodes}}
 }
 return {ok:true,nodes,ix,d,edges};
}

function verifyCertificate(c,rows,k){
 if(!c||!c.path.length)return false;
 const byId=new Map(rows.map(r=>[r.id,r]));
 let w=[1n,1n];
 for(let i=0;i<c.path.length;i++){
 const e=c.path[i],r=byId.get(e.id);if(!r||e.to!==c.path[(i+1)%c.path.length].from)return false;
 const v=nat(r.value),s=nat(r.scale),u=nat(r.u);
 const upper=e.side==="upper";
 if(!upper&&e.side!=="inverse_lower")return false;
 if(e.from!==(upper?r.denominator:r.numerator)||e.to!==(upper?r.numerator:r.denominator))return false;
 const expected=upper?pair(v+k*u,s):pair(s,v-k*u);
 if(lt(expected,e.w)||lt(e.w,expected))return false;
 w=mul(w,e.w)
 }
 return lt(w,[1n,1n])&&!lt(w,c.w)&&!lt(c.w,w)
}

function bounds(g,a,b){
 if(!g.ok)throw Error("conflicting knowledge: no inference");
 const i=g.ix.get(a),j=g.ix.get(b);
 if(i===undefined||j===undefined||!g.d[i][j]||!g.d[j][i])return null;
 return {lower:inv(g.d[i][j].w),upper:g.d[j][i].w,lowerPath:g.d[i][j].path,upperPath:g.d[j][i].path};
}

function outward(b,s){if(!b)return null;return {lower:b.lower[0]*s/b.lower[1],upper:(b.upper[0]*s+b.upper[1]-1n)/b.upper[1],scale:s}}

function minimalConflict(rows,k){
 let g=solve(rows,k);if(g.ok)return null;
 let ids=new Set(g.certificate.path.map(e=>e.id)),subset=rows.filter(r=>ids.has(r.id));
 for(const r of [...subset]){const next=subset.filter(x=>x.id!==r.id);if(!solve(next,k).ok)subset=next}
 const c=solve(subset,k).certificate;
 if(!verifyCertificate(c,subset,k))throw Error("internal certificate verification failed");
 return {ids:subset.map(r=>r.id),certificate:c,kind:"inclusion-minimal, not necessarily minimum cardinality"};
}

function maximumCompatible(rows,k,limit=16){
 if(rows.length>limit)return {status:"NOT_RUN_LIMIT",limit};
 let best=-1,sets=[],checked=0;
 for(let mask=0;mask<2**rows.length;mask++){
 const subset=rows.filter((_,i)=>mask&(1<<i));
 checked++;
 if(solve(subset,k).ok){if(subset.length>best){best=subset.length;sets=[]}if(subset.length===best)sets.push(subset.map(r=>r.id))}
 }
 return {status:"EXACT",checked,size:best,sets};
}

function lineageWarnings(rows){const groups=new Map();for(const r of rows)for(const id of new Set(r.lineage)){if(!groups.has(id))groups.set(id,[]);groups.get(id).push(r.id)}return [...groups].filter(([,ids])=>ids.length>1).map(([root,ids])=>({root,ids,note:"shared declared lineage; independence is not established"}))}

class Engine {
 constructor(rows=[]){this.rows=[];this.cache=new Map();for(const r of rows)this.add(r)}
 add(r){validate(r);if(this.rows.some(x=>x.id===r.id))throw Error("duplicate id "+r.id);this.rows.push(JSON.parse(JSON.stringify(r)));for(const key of this.cache.keys())if(JSON.parse(key)[0]===r.scope)this.cache.delete(key)}
 graph(scope,k=2n){const key=JSON.stringify([scope,String(k)]);if(!this.cache.has(key))this.cache.set(key,solve(this.rows.filter(r=>r.scope===scope),k));return this.cache.get(key)}
 audit(k=2n){return [...new Set(this.rows.map(r=>r.scope))].sort().map(scope=>{const rows=this.rows.filter(r=>r.scope===scope),g=this.graph(scope,k);return {scope,count:rows.length,ok:g.ok,lineage:lineageWarnings(rows),conflict:g.ok?null:minimalConflict(rows,k),maxCompatible:g.ok?null:maximumCompatible(rows,k),relations:g.ok?g.nodes.flatMap((a,i)=>g.nodes.slice(i+1).map(b=>({a,b,bounds:bounds(g,a,b)}))):[]}})}
}

function json(x){return JSON.stringify(x,(_,v)=>typeof v==="bigint"?String(v):v,2)}

function selfTest(rows){
 let passed=[];
 function test(name,f){if(!f())throw Error("FAIL "+name);passed.push(name)}
 const make=(id,a,b,v,u="0",s="1",scope="synthetic")=>({id,scope,numerator:a,denominator:b,value:v,u,scale:s,source:"https://example.invalid/synthetic",locator:"synthetic test",lineage:["synthetic:"+id]});
 const a=make("a","A","B","2"),b=make("b","B","C","3"),c=make("c","A","C","7");
 test("exact path reconstruction",()=>{const q=bounds(solve([a,b]),"A","C");return q.lower[0]===6n&&q.upper[0]===6n&&q.lower[1]===1n});
 test("inverse",()=>bounds(solve([a]),"B","A").upper[1]===2n);
 test("disconnected unknown",()=>bounds(solve([a,make("d","D","E","2")]),"A","D")===null);
 test("cycle conflict certificate",()=>{const g=solve([a,b,c]);return !g.ok&&verifyCertificate(g.certificate,[a,b,c],2n)});
 test("minimal conflict",()=>minimalConflict([a,b,c,make("d","D","E","2")],2n).ids.length===3);
 test("parallel conflict",()=>!solve([a,make("e","A","B","3")]).ok);
 test("max subset ambiguity",()=>maximumCompatible([a,b,c],2n).sets.length===3);
 test("no mixed scopes",()=>{try{solve([a,make("z","A","B","2","0","1","other")]);return false}catch{return true}});
 test("reject floating inputs",()=>{try{solve([{...a,value:2.0}]);return false}catch{return true}});
 test("reject duplicate ids",()=>{try{solve([a,a]);return false}catch{return true}});
 test("lineage warning",()=>lineageWarnings([a,{...b,lineage:a.lineage}]).length===1);
 test("cache invalidates only touched scope",()=>{const e=new Engine([a,make("z","D","E","2","0","1","other")]);const x=e.graph("synthetic"),y=e.graph("other");e.add(b);return e.graph("synthetic")!==x&&e.graph("other")===y});
 const g=solve(rows,2n),max=maximumCompatible(rows,2n);
 test("real dataset conflict verified",()=>!g.ok&&verifyCertificate(g.certificate,rows,2n));
 test("real dataset exhaustive subsets",()=>max.checked===256&&max.size===6&&max.sets.length===1&&!max.sets[0].includes("BACON21-AS")&&!max.sets[0].includes("BACON21-YS"));
 test("stable maximum subset at k=2..9",()=>{for(let k=2n;k<=9n;k++){const m=maximumCompatible(rows,k);if(m.size!==6||m.sets.length!==1||JSON.stringify(m.sets[0])!==JSON.stringify(max.sets[0]))return false}return true});
 const keep=rows.filter(r=>max.sets[0].includes(r.id)),q=outward(bounds(solve(keep,2n),"Al27+","Sr87"),10n**19n);
 test("real interval tightening",()=>q.lower===26117014317814627052n&&q.upper===26117014317814627217n);
 const hold=outward(bounds(solve(rows.filter(r=>["BACON26-AY","CHINA26-YS"].includes(r.id)),3n),"Al27+","Sr87"),10n**19n);
 test("held-out reconstruction",()=>hold.lower===26117014317814626522n&&hold.upper===26117014317814627368n);
 // Independent exhaustive simple-cycle oracle on 128 deterministic synthetic graphs.
 test("independent cycle oracle 128 graphs",()=>{
 let seed=73;const rnd=n=>{seed=(seed*48271)%2147483647;return seed%n};
 for(let trial=0;trial<128;trial++){
 const rs=[];for(let i=0;i<6;i++){let x=rnd(4),y=rnd(3);if(y>=x)y++;rs.push(make("r"+i,String(x),String(y),String(2+rnd(7)),String(rnd(2))))}
 const es=rs.flatMap(r=>{const v=nat(r.value),u=nat(r.u);return [[r.denominator,r.numerator,v+u,1n],[r.numerator,r.denominator,1n,v-u]]});
 let bad=false;for(let root=0;root<4;root++){const start=String(root);function walk(node,seen,n,d){for(const [a,b,x,y] of es){if(a!==node)continue;if(b===start&&n*x<d*y)bad=true;else if(!seen.includes(b))walk(b,[...seen,b],n*x,d*y)}}walk(start,[start],1n,1n)}
 if(solve(rs,1n).ok===bad)return false;
 }return true
 });
 return {passed:passed.length,tests:passed,max,refined:q,heldOut:hold,conflict:minimalConflict(rows,2n)};
}

export {Engine,solve,bounds,outward,verifyCertificate,minimalConflict,maximumCompatible,lineageWarnings,json,selfTest,validate};
