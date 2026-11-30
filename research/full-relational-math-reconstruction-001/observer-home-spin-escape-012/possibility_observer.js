// Node >=18, offline, pinned chess.js ES module and PGN inputs.
"use strict";
function ensure(x,msg){if(!x)throw Error(msg);}

function moves(b){return new Set(b.moves({verbose:true}).map(m=>m.from+m.to+(m.promotion||"")));}

function diff(a,b){return [...a].filter(v=>!b.has(v)).sort();}

function subset(a,b){return diff(a,b).length===0;}

function same(a,b){return a.size===b.size&&subset(a,b);}

function candidateFens(b){
 const [placement,turn,rights,ep,half,full]=b.fen().split(" ");
 const possible=[["K","e1","h1","w"],["Q","e1","a1","w"],["k","e8","h8","b"],["q","e8","a8","b"]].filter(([,k,r,c])=>b.get(k)?.type==="k"&&b.get(k)?.color===c&&b.get(r)?.type==="r"&&b.get(r)?.color===c).map(x=>x[0]);
 return Array.from({length:2**possible.length},(_,mask)=>{
  const r=possible.filter((_,i)=>mask&(1<<i)).join("")||"-";
  return {r,fen:[placement,turn,r,ep,half,full].join(" ")};
 });
}

function envelope(Chess,b){
 const fs=candidateFens(b),actual=moves(b),union=new Set();let intersection=null;
 const actualRights=b.fen().split(" ")[2];
 ensure(fs.some(x=>x.r===actualRights),"actual rights missing");
 for(const f of fs){
  const c=new Chess();ensure(c.load(f.fen),"candidate FEN invalid");
  const s=moves(c);for(const v of s)union.add(v);
  intersection=intersection===null?s:new Set([...intersection].filter(v=>s.has(v)));
 }
 ensure(subset(intersection,actual)&&subset(actual,union),"envelope inclusion");
 return {actual,union,intersection,unknown:diff(union,intersection),rights:actualRights,candidates:fs.length};
}

function loadMoves(Chess,pgn){
 const games=pgn.trim().split(/\r?\n\r?\n(?=\[Event\s)/);ensure(games.length===6,"game count");
 return games.map((g,i)=>{const b=new Chess();ensure(b.load_pgn(g),"PGN parse "+(i+1));const history=b.history({verbose:true});const header=b.header();ensure(Number(header.PlyCount)===history.length,"ply mismatch");return {game:i+1,history:history.map(m=>m.from+m.to+(m.promotion||"")),result:header.Result};});
}

function apply(b,uci){const m=b.move({from:uci.slice(0,2),to:uci.slice(2,4),...(uci.length===5?{promotion:uci[4]}:{})});ensure(m,"illegal recorded move "+uci);return m;}

function replay(Chess,game){
 const b=new Chess(),rows=[],rightsLoss=[];
 for(const [i,uci] of game.history.entries()){
  const e=envelope(Chess,b),fen=b.fen();ensure(e.actual.has(uci),"record outside rules");
  const prev=e.rights,m=apply(b,uci),after=b.fen().split(" ")[2];
  const removed=[...prev].filter(c=>c!=="-"&&!after.includes(c));
  ensure([...after].filter(c=>c!=="-").every(c=>prev.includes(c)),"rights reappeared");
  const unknown=e.unknown;
  rows.push({game:game.game,ply:i+1,fen,played:uci,actual:e.actual.size,union:e.union.size,intersection:e.intersection.size,unknown,ambiguous_actual_legal:unknown.filter(v=>e.actual.has(v)),ambiguous_actual_illegal:unknown.filter(v=>!e.actual.has(v)),candidate_count:e.candidates,rights:prev,rights_after:after,removed});
  if(removed.length)rightsLoss.push({game:game.game,ply:i+1,move:m.san,removed});
 }
 return {rows,rightsLoss};
}

function history(Chess,san){const b=new Chess();for(const m of san)ensure(b.move(m),"bad control move "+m);return b;}

function witness(Chess){
 const a=history(Chess,["Nf3","Nf6","Ng1","Ng8","Nf3","Nf6","Ng1","Ng8","Nf3","Nf6","g3","g6","Bg2","Bg7"]);
 const b=history(Chess,["Nf3","Nf6","Rg1","Ng8","Rh1","Nf6","Ng1","Ng8","Nf3","Nf6","g3","g6","Bg2","Bg7"]);
 const af=a.fen().split(" "),bf=b.fen().split(" ");
 ensure([0,1,3].every(i=>af[i]===bf[i]),"home differs");
 const am=moves(a),bm=moves(b);
 ensure(am.has("e1g1")&&!bm.has("e1g1"),"castling witness missing");
 const ae=envelope(Chess,a),be=envelope(Chess,b);
 ensure(same(ae.union,be.union)&&same(ae.intersection,be.intersection),"envelope inconsistent");
 return {type:"CONSTRUCTED_LEGAL_CONTROL_NOT_HISTORICAL",historyA:a.history(),historyB:b.history(),fenA:a.fen(),fenB:b.fen(),legalA:am.size,legalB:bm.size,onlyA:diff(am,bm),onlyB:diff(bm,am),unknown:ae.unknown,guaranteed:ae.intersection.size,possible:ae.union.size};
}

function tests(Chess){
 let n=0;const ok=v=>{ensure(v,"test "+(n+1));n++;};
 const b=new Chess();ok(moves(b).size===20);ok(b.perft(2)===400);ok(b.perft(3)===8902);
 const e=envelope(Chess,b);ok(e.candidates===16);ok(e.unknown.length===0);ok(e.actual.size===20);
 const a=history(Chess,["Nf3","Nf6","g3","g6","Bg2","Bg7"]);ok(moves(a).has("e1g1"));ok(envelope(Chess,a).unknown.includes("e1g1"));
 const w=witness(Chess);ok(w.onlyA.join()==="e1g1");ok(w.onlyB.length===0);ok(w.legalA===w.legalB+1);
 const c=new Chess("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");ok(moves(c).has("e1g1")&&moves(c).has("e1c1"));ok(envelope(Chess,c).unknown.length===2);
 const d=new Chess("r3k2r/8/8/8/8/5r2/8/R3K2R w KQkq - 0 1");ok(!moves(d).has("e1g1"));ok(!envelope(Chess,d).unknown.includes("e1g1"));
 const f=new Chess("4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1");ok(moves(f).has("e5d6"));ok(envelope(Chess,f).unknown.length===0);
 return n;
}

function run(Chess,pgn){
 const games=loadMoves(Chess,pgn),results=games.map(g=>replay(Chess,g)),rows=results.flatMap(x=>x.rows),loss=results.flatMap(x=>x.rightsLoss);
 const sum=f=>rows.reduce((s,r)=>s+f(r),0);
 const unique=new Map();let collisions=0,legalCollisions=0;const examples=[];
 for(const r of rows){const f=r.fen.split(" "),k=[f[0],f[1],f[3]].join(" ");const prev=unique.get(k)||[];for(const p of prev)if(p.rights!==r.rights){collisions++;if(p.actual!==r.actual||JSON.stringify(p.ambiguous_actual_legal)!==JSON.stringify(r.ambiguous_actual_legal))legalCollisions++;if(examples.length<10)examples.push({a:{game:p.game,ply:p.ply,rights:p.rights},b:{game:r.game,ply:r.ply,rights:r.rights}});}prev.push(r);unique.set(k,prev);}
 return {status:"EXACT_RULE_DOMAIN_CONTROL_AND_HISTORICAL_REPLAY",tests:tests(Chess),games:games.length,plies:rows.length,legal_action_opportunities:sum(r=>r.actual),unrealized_legal_opportunities:sum(r=>r.actual-1),candidate_assignment_occurrences:sum(r=>r.candidate_count),ambiguous_positions:rows.filter(r=>r.unknown.length>0).length,ambiguous_action_opportunities:sum(r=>r.unknown.length),ambiguous_actual_legal:sum(r=>r.ambiguous_actual_legal.length),ambiguous_actual_illegal:sum(r=>r.ambiguous_actual_illegal.length),played_ambiguous:rows.filter(r=>r.unknown.includes(r.played)).length,rights_loss_transitions:loss.length,individual_rights_removed:loss.reduce((s,r)=>s+r.removed.length,0),same_home_different_rights_pairs:collisions,same_home_different_legal_sets_pairs:legalCollisions,collision_examples:examples,witness:witness(Chess),rights_loss:loss,rows};
}
const fs=require("node:fs"),crypto=require("node:crypto");
function pinned(path,expected){const b=fs.readFileSync(path);if(crypto.createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex")!==expected)throw Error("blob mismatch: "+path);return b.toString("utf8");}
if(process.argv.length!==4)throw Error("usage: node possibility_observer.js chess.js games.pgn");
const lib=pinned(process.argv[2],"97e2183c3ea78dd900a374a57769c53a760ec328");const pgn=pinned(process.argv[3],"7b5fcf0b0d5fc3afb9a4d5588cc386a25b9ddda9");
const Chess=new Function(lib.replace(/^export const /gm,"const ")+"\nreturn Chess;")();
const report=run(Chess,pgn);report.source={pgn_git_blob:"7b5fcf0b0d5fc3afb9a4d5588cc386a25b9ddda9",engine_git_blob:"97e2183c3ea78dd900a374a57769c53a760ec328"};report.parent="8cf5f3db2f7e09bc890b08177a8a6437c4b31c1b";console.log(JSON.stringify(report,null,2));
