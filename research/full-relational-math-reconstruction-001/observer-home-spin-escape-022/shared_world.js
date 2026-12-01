// Node >=18, offline additive graph synchronization. No actuator, network or trading.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function mean(a){check(a.length>0,"empty sample");return sum(a)/a.length;}

function near(a,b,t=1e-10){return Math.abs(a-b)<=t*Math.max(1,Math.abs(a),Math.abs(b));}

function vadd(a,b){return a.map((v,i)=>v+b[i]);}

function vsub(a,b){return a.map((v,i)=>v-b[i]);}

function vmean(a){check(a.length>0,"empty vectors");return a[0].map((_,i)=>mean(a.map(v=>v[i])));}

function norm2(a){return sum(a.map(v=>v*v));}

function nearVec(a,b){return a.length===b.length&&a.every((v,i)=>near(v,b[i]));}

function pairs(a){const out=[];for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length;j++)out.push([a[i],a[j]]);return out;}

function clr(c){check(Array.isArray(c)&&c.length>=2&&c.every(v=>Number.isFinite(v)&&v>0),"positive composition required");const l=c.map(Math.log),m=mean(l);return l.map(v=>v-m);}

function inverse(z){check(z.every(Number.isFinite),"nonfinite coordinate");const m=Math.max(...z),p=z.map(v=>Math.exp(v-m)),d=sum(p);return p.map(v=>v/d);}

function solve(A,b){
 const n=b.length,M=A.map((a,i)=>a.concat(b[i]));
 for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(M[j][i])>Math.abs(M[p][i]))p=j;check(Math.abs(M[p][i])>1e-12,"singular system");[M[i],M[p]]=[M[p],M[i]];const q=M[i][i];for(let j=i;j<=n;j++)M[i][j]/=q;for(let k=0;k<n;k++){if(k===i)continue;const q2=M[k][i];for(let j=i;j<=n;j++)M[k][j]-=q2*M[i][j];}}
 const x=M.map(a=>a[n]);check(x.every(Number.isFinite),"nonfinite solution");return x;
}

function validate(ids,edges){
 check(Array.isArray(ids)&&ids.length>=2&&ids.length<=100&&ids.every(v=>typeof v==="string"&&/^[A-Za-z0-9_-]{1,64}$/.test(v)&&!["__proto__","constructor","prototype"].includes(v))&&new Set(ids).size===ids.length,"observer IDs");
 check(Array.isArray(edges)&&edges.length<=ids.length*(ids.length-1)/2,"edge count");
 const d=edges.length?edges[0].delta.length:0,seen=new Set();check(!edges.length||d>=1&&d<=32,"dimension");
 for(const e of edges){check(ids.includes(e.a)&&ids.includes(e.b)&&e.a!==e.b&&Number.isSafeInteger(e.weight)&&e.weight>0&&e.weight<=100000&&Array.isArray(e.delta)&&e.delta.length===d&&e.delta.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e12),"edge");const k=[e.a,e.b].sort().join(":");check(!seen.has(k),"duplicate edge");seen.add(k);}
 return d;
}

function components(ids,edges){
 const adj=new Map(ids.map(id=>[id,[]]));for(const e of edges){adj.get(e.a).push(e.b);adj.get(e.b).push(e.a);}
 const seen=new Set(),out=[];
 for(const a of ids){if(seen.has(a))continue;const group=[],q=[a];seen.add(a);while(q.length){const v=q.shift();group.push(v);for(const w of adj.get(v))if(!seen.has(w)){seen.add(w);q.push(w);}}out.push(group.sort());}return out;
}

function sync(ids,edges){
 const d=validate(ids,edges),cs=components(ids,edges);
 if(cs.length!==1)return {status:"DISCONNECTED_RELATIVE_COORDINATES_UNIDENTIFIED",components:cs,gauge_dimensions_per_coordinate:cs.length,offsets:null};
 const n=ids.length,L=Array.from({length:n},()=>Array(n).fill(1/n)),rhs=Array.from({length:d},()=>Array(n).fill(0));
 // Weighted least squares for d_ab=b_b-b_a. L+11^T/n fixes the zero-sum gauge.
 for(const e of edges){const i=ids.indexOf(e.a),j=ids.indexOf(e.b),w=e.weight;L[i][i]+=w;L[j][j]+=w;L[i][j]-=w;L[j][i]-=w;for(let k=0;k<d;k++){rhs[k][i]-=w*e.delta[k];rhs[k][j]+=w*e.delta[k];}}
 const coords=rhs.map(b=>solve(L,b)),offsets=Object.fromEntries(ids.map((id,i)=>[id,coords.map(x=>x[i])]));
 check(coords.every(x=>near(sum(x),0)),"gauge");
 const residuals=edges.map(e=>{const r=vsub(vsub(offsets[e.b],offsets[e.a]),e.delta);return {a:e.a,b:e.b,weight:e.weight,residual:r,norm:Math.sqrt(norm2(r))};});
 const weighted_rmse=Math.sqrt(sum(residuals.map(r=>r.weight*r.norm*r.norm))/sum(edges.map(e=>e.weight)));
 return {status:"CONNECTED_RELATIVE_FIT_NOT_ABSOLUTE_TRUTH",components:cs,gauge_dimensions_per_coordinate:1,offsets,weighted_rmse,max_residual:Math.max(...residuals.map(r=>r.norm)),residuals};
}

function edgesFrom(rows,ids,allowed){
 const by=new Map(ids.map(id=>[id,new Map()]));
 for(const r of rows){check(by.has(r.observer)&&!by.get(r.observer).has(r.object),"duplicate or unknown observer");by.get(r.observer).set(r.object,r.z);}
 return pairs(ids).filter(([a,b])=>allowed(a,b)).flatMap(([a,b])=>{const A=by.get(a),B=by.get(b),shared=[...A.keys()].filter(k=>B.has(k)).sort();return shared.length?[{a,b,weight:shared.length,objects:shared,delta:vmean(shared.map(k=>vsub(B.get(k),A.get(k))))}]:[];});
}

function triangleAudit(ids,edges){
 const lookup=new Map();for(const e of edges){lookup.set(e.a+":"+e.b,e.delta);lookup.set(e.b+":"+e.a,e.delta.map(x=>-x));}
 const r=[];
 for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++)for(let k=j+1;k<ids.length;k++){const a=ids[i],b=ids[j],c=ids[k],ab=lookup.get(a+":"+b),bc=lookup.get(b+":"+c),ac=lookup.get(a+":"+c);if(ab&&bc&&ac)r.push({a,b,c,closure_norm:Math.sqrt(norm2(vsub(vadd(ab,bc),ac)))});}
 return {triangles:r.length,max_closure:r.length?Math.max(...r.map(x=>x.closure_norm)):null,mean_closure:r.length?mean(r.map(x=>x.closure_norm)):null,rows:r};
}

function distance(rows,offsets=null,only=null){
 const pp=pairs(rows).filter(([a,b])=>!only||only(a.observer,b.observer));
 check(pp.length>0,"no pairs");
 const values=pp.map(([a,b])=>{const x=offsets?vsub(a.z,offsets[a.observer]):a.z,y=offsets?vsub(b.z,offsets[b.observer]):b.z;return {a:a.observer,b:b.observer,aitchison:Math.sqrt(norm2(vsub(x,y))),tv:sum(vsub(inverse(x),inverse(y)).map(Math.abs))/2};});
 return {pairs:values.length,mean_aitchison:mean(values.map(r=>r.aitchison)),mean_tv:mean(values.map(r=>r.tv)),max_tv:Math.max(...values.map(r=>r.tv)),rows:values};
}

function directDistance(rows,edges){
 const by=new Map(rows.map(r=>[r.observer,r.z])),rs=edges.filter(e=>by.has(e.a)&&by.has(e.b)).map(e=>{const d=vsub(vsub(by.get(e.b),by.get(e.a)),e.delta);return Math.sqrt(norm2(d));});
 return {pairs:rs.length,mean_aitchison:mean(rs)};
}

function controls(){
 const ids=["A","B","C","D"],b={A:[2,-1],B:[-1,4],C:[0,0],D:[5,-2]},theta={x:[7,3],y:[-2,5],z:[1,9]};
 const masks={A:["x","z"],B:["x","y"],C:["y","z"],D:["x"]};
 const rows=ids.flatMap(o=>masks[o].map(t=>({observer:o,object:t,z:vadd(theta[t],b[o])})));
 const es=edgesFrom(rows,ids,()=>true),fit=sync(ids,es),avg=vmean(ids.map(o=>b[o]));
 check(ids.every(o=>nearVec(fit.offsets[o],vsub(b[o],avg))),"relative recovery");
 const reverse=sync(ids.slice().reverse(),es.map(e=>({...e,a:e.b,b:e.a,delta:e.delta.map(x=>-x)})));
 check(ids.every(o=>nearVec(fit.offsets[o],reverse.offsets[o])),"label order changed");
 const shifted=rows.map(r=>({...r,z:vadd(r.z,[900,-300])})),shiftfit=sync(ids,edgesFrom(shifted,ids,()=>true));
 check(ids.every(o=>nearVec(fit.offsets[o],shiftfit.offsets[o])),"common shift changed relative fit");
 const bad=es.map((e,i)=>i===0?{...e,delta:vadd(e.delta,[2,0])}:e),badfit=sync(ids,bad),disconnected=sync(ids,es.filter(e=>e.a!=="D"&&e.b!=="D"));
 check(badfit.weighted_rmse>0&&disconnected.offsets===null,"negative controls");
 const path=sync(ids,es.filter(e=>["A:B","B:C","A:D"].includes(e.a+":"+e.b)));check(path.offsets&&path.weighted_rmse<1e-10&&ids.every(o=>nearVec(path.offsets[o],fit.offsets[o])),"tree propagation");
 return {type:"CONSTRUCTED_ADDITIVE_TRANSLATION_CONTROLS",relative_offsets:fit.offsets,exact_weighted_rmse:fit.weighted_rmse,edges:es.length,triangles:triangleAudit(ids,es),inconsistent_weighted_rmse:badfit.weighted_rmse,inconsistent_triangles:triangleAudit(ids,bad),disconnected,tree_edges:3,tree_rmse:path.weighted_rmse,global_absolute_offset:"UNIDENTIFIED_BY_CONSTRUCTION"};
}

function parse(csv){
 const [head,...lines]=csv.trim().split(/\r?\n/);check(head==="rownames,ear,obs,ys,yt,ws,wt"&&lines.length===59,"schema");
 const ids=Array.from({length:15},(_,i)=>"Obs"+String(i+1).padStart(2,"0")),objects=["Ear08","Ear09","Ear10","Ear11"],seen=new Set();
 const rows=lines.map((l,i)=>{const a=l.split(",");check(a.length===7&&a.every(x=>x.trim()!==""),"field");const [row,object,observer,...raw]=a,c=raw.map(Number);check(Number(row)===i+1&&ids.includes(observer)&&objects.includes(object)&&c.every(x=>Number.isSafeInteger(x)&&x>0),"row");const k=object+":"+observer;check(!seen.has(k),"duplicate");seen.add(k);return {object,observer,c,z:clr(c)};});
 const unknown=objects.flatMap(object=>ids.filter(observer=>!seen.has(object+":"+observer)).map(observer=>({object,observer,state:"UNKNOWN"})));
 check(unknown.length===1&&unknown[0].object==="Ear11"&&unknown[0].observer==="Obs15","missingness");
 return {ids,objects,rows,unknown};
}

function sparseAllowed(ids,a,b){const d=Math.abs(ids.indexOf(a)-ids.indexOf(b)),n=ids.length;return Math.min(d,n-d)<=2;}

function audit(csv){
 const {ids,objects,rows,unknown}=parse(csv),train=rows.filter(r=>r.object!=="Ear11"),test=rows.filter(r=>r.object==="Ear11");
 const masked=train.filter(r=>objects.indexOf(r.object)!==ids.indexOf(r.observer)%3);
 const allow=(a,b)=>sparseAllowed(ids,a,b),sparse=edgesFrom(masked,ids,allow),full=edgesFrom(train,ids,()=>true);
 const S=sync(ids,sparse),F=sync(ids,full);check(S.offsets&&F.offsets,"disconnected archive graph");
 const metrics={uncorrected:distance(test),sparse_synchronized:distance(test,S.offsets),full_overlap_synchronized:distance(test,F.offsets),uncorrected_same_edges:distance(test,null,allow),sparse_synchronized_same_edges:distance(test,S.offsets,allow),direct_sparse_edges:directDistance(test,sparse)};
 const crossObject=(a,b,offsets)=>{const za=vmean(rows.filter(r=>r.object===a).map(r=>offsets?vsub(r.z,offsets[r.observer]):r.z)),zb=vmean(rows.filter(r=>r.object===b).map(r=>offsets?vsub(r.z,offsets[r.observer]):r.z));return Math.sqrt(norm2(vsub(za,zb)));};
 return {status:"RETROSPECTIVE_RELATIVE_CALIBRATION_ONE_HELDOUT_OBJECT",source_rows:rows.length,observers:ids.length,train_objects:objects.slice(0,3),holdout_object:"Ear11",training_rows:train.length,masked_training_rows:masked.length,holdout_rows:test.length,unknown,sparse_edges:sparse,full_edges:full.length,sparse_fit:S,full_fit:F,raw_sparse_cycles:triangleAudit(ids,sparse),metrics,cross_object_distances:pairs(objects).map(([a,b])=>({a,b,uncorrected:crossObject(a,b,null),synchronized:crossObject(a,b,S.offsets)})),model_limit:"COMMON_BIAS_AND_ABSOLUTE_OBJECT_COMPOSITION_UNIDENTIFIED"};
}

function tests(){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;};const throws=f=>{try{f();return false;}catch{return true;}};
 ok(nearVec(clr([2,4,8]),clr([20,40,80])));ok(nearVec(inverse(clr([2,4,8])),[1/7,2/7,4/7]));ok(throws(()=>clr([0,2])));ok(nearVec(inverse([1000,1000]),[.5,.5]));ok(nearVec(solve([[2,1],[1,2]],[3,3]),[1,1]));
 const c=controls();ok(c.exact_weighted_rmse<1e-10);ok(c.inconsistent_weighted_rmse>0);ok(c.disconnected.components.length===2);ok(c.disconnected.offsets===null);ok(c.tree_rmse<1e-10);
 const ids=["a","b","c"],es=[{a:"a",b:"b",weight:1,delta:[2]},{a:"b",b:"c",weight:1,delta:[3]}],s=sync(ids,es);
 ok(near(s.offsets.b[0]-s.offsets.a[0],2));ok(near(s.offsets.c[0]-s.offsets.b[0],3));ok(near(sum(Object.values(s.offsets).map(x=>x[0])),0));
 ok(throws(()=>sync(ids,es.concat({...es[0],a:"b",b:"a"}))));ok(throws(()=>sync(ids,[{...es[0],weight:0}])));ok(throws(()=>sync(["a","a"],[])));
 ok(sync(ids,[]).gauge_dimensions_per_coordinate===3);ok(triangleAudit(ids,es).triangles===0);
 const d=triangleAudit(ids,es.concat({a:"a",b:"c",weight:1,delta:[4]}));ok(d.triangles===1&&near(d.max_closure,1));
 const q=[{observer:"a",object:"x",z:[1,-1]},{observer:"b",object:"x",z:[2,-2]},{observer:"b",object:"y",z:[7,-7]}];
 ok(edgesFrom(q,["a","b"],()=>true)[0].delta.join()==="1,-1");
 ok(distance(q.slice(0,2),{a:[0,0],b:[1,-1]}).mean_tv===0);
 ok(throws(()=>edgesFrom(q.concat(q[0]),["a","b"],()=>true)));ok(throws(()=>parse("bad")));
 ok(sparseAllowed(["a","b","c","d","e","f"],"a","f"));ok(!sparseAllowed(["a","b","c","d","e","f"],"a","d"));
 return n;
}

function run(csv,prior,interaction,mutual){
 return {status:"RELATIVE_OBSERVER_RECONSTRUCTION_UNDER_ADDITIVE_MODEL",tests:tests(),previous_checks:mutual.tests(interaction,prior.entropy),control:controls(),archive:audit(csv),physical_admission:"NOT_AUTHORIZED",absolute_reference:"NOT_IDENTIFIED",actuator_admission:"NOT_AUTHORIZED"};
}

const fs=require("node:fs"),crypto=require("node:crypto");
const prior=require("../observer-home-spin-escape-018/probabilistic_observer.js");
const interaction=require("../observer-home-spin-escape-020/interaction_observer.js");
const mutual=require("../observer-home-spin-escape-021/mutual_observers.js");
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="selftest"){check(args.length===0,"usage");out={checks:tests(),previous_checks:mutual.tests(interaction,prior.entropy)};}
 else if(cmd==="control"){check(args.length===0,"usage");out=controls();}
 else if(cmd==="synchronize"){check(args.length===1,"usage: synchronize graph.json");const b=fs.readFileSync(args[0]);check(b.length<=16*1024*1024,"oversized graph");const g=JSON.parse(b.toString("utf8"));out=sync(g.observers,g.edges);}
 else if(cmd==="benchmark"){check(args.length===1,"usage: benchmark pearl.kernels.csv");const b=fs.readFileSync(args[0]);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")==="a2bc568a823281e9a226ff23c331ea765005ae10","source identity");out=run(b.toString("utf8"),prior,interaction,mutual);out.source_git_blob="a2bc568a823281e9a226ff23c331ea765005ae10";out.parent="6b847c8a20fe9bc2027672cfec97698d8ef24ac3";}
 else throw Error("usage: selftest | control | synchronize graph.json | benchmark pearl.kernels.csv");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("shared world: "+e.message);process.exitCode=2;}}
module.exports={clr,inverse,sync,edgesFrom,triangleAudit,controls,audit,tests,run};
