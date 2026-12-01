// Node >=18, classical finite operators and historical rule counterfactuals.
"use strict";
function check(v,m){if(!v)throw Error(m);}

function sum(a){return a.reduce((s,v)=>s+v,0);}

function near(a,b,t=1e-10){return Math.abs(a-b)<=t*Math.max(1,Math.abs(a),Math.abs(b));}

function equal(a,b){return a.length===b.length&&a.every((v,i)=>v===b[i]);}

function perms(a){return a.length===0?[[]]:a.flatMap((v,i)=>perms(a.filter((_,j)=>i!==j)).map(p=>[v,...p]));}

function permutation(a){check(Array.isArray(a)&&a.length>=2&&a.length<=8&&a.every(x=>Number.isSafeInteger(x)&&x>=0&&x<a.length)&&new Set(a).size===a.length,"bad permutation");return a;}

function compose(a,b){permutation(a);permutation(b);check(a.length===b.length,"incompatible permutations");return a.map(v=>b[v]);}

function invert(a){permutation(a);return a.map((_,i)=>a.indexOf(i));}

function conjugate(a,p){return compose(compose(invert(p),a),p);}

function commutes(a,b){return equal(compose(a,b),compose(b,a));}

function commutator(a,b){return compose(compose(compose(a,b),invert(a)),invert(b));}

function push(p,a){permutation(a);check(p.length===a.length&&p.every(v=>Number.isFinite(v)&&v>=0)&&near(sum(p),1),"invalid distribution");return invert(a).map(i=>p[i]);}

function observe(p,map){
 check(map.length===p.length&&map.every(v=>Number.isSafeInteger(v)&&v>=0&&v<map.length),"observation map");
 const n=Math.max(...map)+1,out=Array(n).fill(0);for(let i=0;i<map.length;i++)out[map[i]]+=p[i];return out;
}

function tv(p,q){check(p.length===q.length,"dimension");return sum(p.map((v,i)=>Math.abs(v-q[i])))/2;}

function binaryMI(p,q,H){check(p.length===q.length,"dimension");const d=H(p.map((v,i)=>(v+q[i])/2))-(H(p)+H(q))/2;check(d>=-1e-10,"invalid MI");return Math.max(0,d);}

function noise(p,e){
 check(p.length===4&&Number.isFinite(e)&&e>=0&&e<=.5,"noise contract");
 const out=Array(4).fill(0);
 for(let x=0;x<4;x++)for(let y=0;y<4;y++){const d=+(x>>1!==y>>1)+ +((x&1)!==(y&1));out[y]+=p[x]*e**d*(1-e)**(2-d);}
 return out;
}

function productMarginals(p){const a=observe(p,[0,0,1,1]),b=observe(p,[0,1,0,1]);return a.flatMap(x=>b.map(y=>x*y));}

function jointControl(H){
 const A=[0,1,3,2],B=[3,2,0,1],p=[.5,0,0,.5],ab=compose(A,B),ba=compose(B,A),r=push(p,ab),s=push(p,ba);
 const m1=[0,0,1,1],m2=[0,1,0,1],C=commutator(A,B);
 const stats=(p,q)=>({ab:p,ba:q,tv:tv(p,q),information_bits:binaryMI(p,q,H)});
 let relabelings=0;
 for(const t of perms([0,1,2,3])){
  const aa=conjugate(A,t),bb=conjugate(B,t),pr=push(p,t),ar=push(pr,compose(aa,bb)),br=push(pr,compose(bb,aa));
  check(equal(compose(aa,bb),conjugate(ab,t))&&equal(commutator(aa,bb),conjugate(C,t))&&near(tv(ar,br),tv(r,s))&&near(binaryMI(ar,br,H),binaryMI(r,s,H)),"coordinate change");relabelings++;
 }
 return {type:"CONSTRUCTED_CLASSICAL_CORRELATION_CONTROL",A,B,prior:p,ab,ba,commutator:C,commutator_fixed_points:C.filter((v,i)=>v===i).length,observer_1:stats(observe(r,m1),observe(s,m1)),observer_2:stats(observe(r,m2),observe(s,m2)),paired_joint:stats(r,s),unpaired_product:stats(productMarginals(r),productMarginals(s)),noise:[0,.05,.1,.2,.3,.5].map(e=>({bit_flip_probability:e,...stats(noise(r,e),noise(s,e))})),coordinate_relabelings:relabelings};
}

function catalogueControl(H){
 const P=perms([0,1,2,3]),A=[1,0,3,2],B=[0,2,1,3],map=[0,0,1,1];
 const sig=a=>a.map(v=>map[v]),sa=sig(A),sb=sig(B);
 const candidates=P.flatMap(a=>P.filter(b=>equal(sig(a),sa)&&equal(sig(b),sb)).map(b=>({a,b,commutes:commutes(a,b)})));
 const n=candidates.length,k=candidates.filter(c=>c.commutes).length,initial=H([k/n,1-k/n]);
 const result=(a,b,x)=>[map[b[a[x]]],map[a[b[x]]]].join("");
 const queries=[0,1,2,3].map(x=>{
  const groups={};
  for(const c of candidates){const id=result(c.a,c.b,x);const v=groups[id]||[0,0];v[+c.commutes]++;groups[id]=v;}
  const gain=initial-sum(Object.values(groups).map(v=>sum(v)/n*H(v.map(z=>z/sum(v)))));
  return {x,groups_noncommuting_commuting:groups,cost:2,information_bits:gain,score:gain/2};
 }).sort((a,b)=>b.score-a.score||a.x-b.x);
 const chosen=queries[0],recorded=result(A,B,chosen.x),remain=candidates.filter(c=>result(c.a,c.b,chosen.x)===recorded);
 return {type:"CONSTRUCTED_EXACT_FINITE_PERMUTATION_CATALOGUE",catalogue_size:P.length**2,coarse_single_action_signature:{A:sa,B:sb},candidates_after_single_action_reads:n,commuting_after_single_reads:k,noncommuting_after_single_reads:n-k,queries,chosen_input:chosen.x,recorded_order_outcomes:recorded,remaining:remain.length,commuting_remaining:remain.filter(c=>c.commutes).length,operator_pair_identified:remain.length===1,status:remain.every(c=>!c.commutes)?"NONCOMMUTATIVITY_IDENTIFIED_WITHIN_CATALOGUE":"UNRESOLVED"};
}

function engine(src){return new Function(src.replace(/^export const /gm,"const ")+"\nreturn Chess;")();}

function moveKey(m){return m.from+m.to+(m.promotion||"");}

function legalSet(g){return g.moves({verbose:true}).map(moveKey).sort();}

function position(g){return g.fen().split(" ").slice(0,4).join(" ");}

function play(Chess,fen,moves){
 const g=new Chess(fen);check(g.fen()===fen,"FEN load mismatch");
 for(let i=0;i<moves.length;i++){const m=moves[i],r=g.move({from:m.from,to:m.to,...(m.promotion?{promotion:m.promotion}:{})});if(!r)return {defined:false,failed_ply:i+1,failed_move:moveKey(m)};}
 return {defined:true,position:position(g),fen:g.fen(),legal:legalSet(g)};
}

function auditChess(Chess,pgn){
 const games=pgn.trim().split(/\n\s*\n(?=\[Event ")/).map(s=>s.trim());
 check(games.length===6,"archive game count");
 const rows=[],summary=[];let totalPlies=0;
 for(let j=0;j<games.length;j++){
  const g=new Chess();check(g.load_pgn(games[j]),"PGN parse");const moves=g.history({verbose:true}),final=g.fen();totalPlies+=moves.length;
  const h=new Chess(),n=moves.length;let count=0;
  for(let i=0;i<n;i++){
   const fen=h.fen();
   if(i+4<=n){
    const A=moves.slice(i,i+2),B=moves.slice(i+2,i+4),ab=play(Chess,fen,A.concat(B)),ba=play(Chess,fen,B.concat(A));check(ab.defined,"historical sequence invalid");count++;
    let kind,onlyAB=[],onlyBA=[];
    if(!ba.defined)kind="SWAPPED_SEQUENCE_UNDEFINED";
    else {onlyAB=ab.legal.filter(x=>!ba.legal.includes(x));onlyBA=ba.legal.filter(x=>!ab.legal.includes(x));
     kind=ab.position===ba.position?"SAME_RULE_POSITION":onlyAB.length||onlyBA.length?"DIFFERENT_NEXT_LEGAL_ACTION_SET":"DIFFERENT_RULE_POSITION_SAME_IMMEDIATE_LEGAL_ACTIONS";
    }
    rows.push({game:j+1,start_ply:i+1,start_fen:fen,A:A.map(moveKey),B:B.map(moveKey),kind,historical_end:ab.position,swapped_end:ba.defined?ba.position:null,swapped_failed_ply:ba.defined?null:ba.failed_ply,only_AB:onlyAB,only_BA:onlyBA,halfmove_fullmove_ignored:true});
   }
   const r=h.move({from:moves[i].from,to:moves[i].to,...(moves[i].promotion?{promotion:moves[i].promotion}:{})});check(r!==null,"historical move failed");
  }
  check(h.fen()===final,"final FEN replay");summary.push({game:j+1,plies:n,windows:count});
 }
 check(totalPlies===519,"unexpected plies");
 const kinds=["SWAPPED_SEQUENCE_UNDEFINED","SAME_RULE_POSITION","DIFFERENT_NEXT_LEGAL_ACTION_SET","DIFFERENT_RULE_POSITION_SAME_IMMEDIATE_LEGAL_ACTIONS"],counts=Object.fromEntries(kinds.map(k=>[k,rows.filter(r=>r.kind===k).length]));
 return {status:"HISTORICAL_INPUTS_RULE_COUNTERFACTUAL_NOT_RECORDED_ALTERNATIVE_PATHS",games:summary,total_plies:totalPlies,overlapping_windows:rows.length,counts,common_domain:rows.length-counts.SWAPPED_SEQUENCE_UNDEFINED,examples:Object.fromEntries(kinds.map(k=>[k,rows.find(r=>r.kind===k)||null])),rows};
}

function tests(H,Chess){
 let n=0;const ok=v=>{check(v,"check "+(n+1));n++;},throws=f=>{try{f();return false;}catch{return true;}};
 const a=[1,2,0],b=[1,0,2],id=[0,1,2];ok(equal(compose(a,invert(a)),id));ok(!commutes(a,b));ok(commutes(a,id));ok(equal(commutator(a,id),id));ok(throws(()=>permutation([1,1,0])));ok(throws(()=>compose(a,[0,1])));
 ok(equal(push([.1,.2,.7],a),[.7,.1,.2]));ok(equal(observe([.1,.2,.3,.4],[0,0,1,1]),[.30000000000000004,.7]));
 const c=jointControl(H);ok(c.coordinate_relabelings===24);ok(c.observer_1.tv===0&&c.observer_2.tv===0);ok(c.observer_1.information_bits===0&&c.observer_2.information_bits===0);
 ok(c.paired_joint.tv===1&&near(c.paired_joint.information_bits,1));ok(c.unpaired_product.tv===0&&c.unpaired_product.information_bits===0);
 ok(c.noise.every(r=>near(r.tv,(1-2*r.bit_flip_probability)**2)));ok(c.noise.every((r,i)=>i===0||r.information_bits<=c.noise[i-1].information_bits+1e-12));ok(c.noise[5].information_bits===0);
 const d=catalogueControl(H);ok(d.catalogue_size===576);ok(d.candidates_after_single_action_reads===16);ok(d.commuting_after_single_reads===4&&d.noncommuting_after_single_reads===12);ok(d.remaining===8&&d.commuting_remaining===0);ok(!d.operator_pair_identified);ok(d.queries.every(r=>r.information_bits>0));
 const g=new Chess();ok(legalSet(g).length===20);const move=(from,to)=>({from,to});
 const A=[move("g1","f3"),move("g8","f6")],B=[move("b1","c3"),move("b8","c6")],C=[move("f3","g1"),move("f6","g8")];
 const x=play(Chess,g.fen(),A.concat(B)),y=play(Chess,g.fen(),B.concat(A));ok(x.defined&&y.defined&&x.position===y.position&&equal(x.legal,y.legal));
 ok(play(Chess,g.fen(),A.concat(C)).defined&&!play(Chess,g.fen(),C.concat(A)).defined);
 ok(!play(Chess,g.fen(),[move("a1","a8")]).defined);ok(throws(()=>play(Chess,"bad",[])));
 return n;
}

function run(engineSource,pgn,prior,shared,cycle){
 const Chess=engine(engineSource);
 return {status:"NONCOMMUTATIVE_OPERATOR_AND_PAIRED_OBSERVATION_AUDIT",tests:tests(prior.entropy,Chess),previous_checks:{stage018:prior.tests(),stage022:shared.tests(),stage023:cycle.tests(shared)},control:jointControl(prior.entropy),catalogue:catalogueControl(prior.entropy),archive:auditChess(Chess,pgn),physical_admission:"NOT_AUTHORIZED",causal_admission:"NOT_AUTHORIZED",actuator_admission:"NOT_AUTHORIZED"};
}

const fs=require("node:fs"),crypto=require("node:crypto");
const prior=require("../observer-home-spin-escape-018/probabilistic_observer.js");
const shared=require("../observer-home-spin-escape-022/shared_world.js");
const cycle=require("../observer-home-spin-escape-023/cycle_observer.js");
function pinned(path,sha){const b=fs.readFileSync(path);check(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")===sha,"input hash mismatch");return b.toString("utf8");}
function main(){
 const [cmd,...args]=process.argv.slice(2);let out;
 if(cmd==="control"){check(args.length===0,"usage");out={control:jointControl(prior.entropy),catalogue:catalogueControl(prior.entropy)};}
 else if(cmd==="selftest"){check(args.length===1,"usage: selftest chess.js");out={checks:tests(prior.entropy,engine(pinned(args[0],"97e2183c3ea78dd900a374a57769c53a760ec328"))),previous_checks:{stage018:prior.tests(),stage022:shared.tests(),stage023:cycle.tests(shared)}};}
 else if(cmd==="benchmark"){check(args.length===2,"usage: benchmark chess.js games.pgn");out=run(pinned(args[0],"97e2183c3ea78dd900a374a57769c53a760ec328"),pinned(args[1],"7b5fcf0b0d5fc3afb9a4d5588cc386a25b9ddda9"),prior,shared,cycle);out.sources={engine:"97e2183c3ea78dd900a374a57769c53a760ec328",pgn:"7b5fcf0b0d5fc3afb9a4d5588cc386a25b9ddda9"};out.parent="a20a6df7c01e507529b815e129b8410ceba665e8";}
 else throw Error("usage: control | selftest chess.js | benchmark chess.js games.pgn");
 console.log(JSON.stringify(out,null,2));
}
if(require.main===module){try{main();}catch(e){console.error("operator observer: "+e.message);process.exitCode=2;}}
module.exports={compose,invert,conjugate,commutator,commutes,jointControl,catalogueControl,auditChess,tests,run};
