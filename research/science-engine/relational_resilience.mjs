import {solve,validate,verifyCertificate} from "./engine.mjs";

function makeResilience({solve,validate,verifyCertificate}){
  const nat=x=>{if(typeof x!=="string"||!/^(0|[1-9][0-9]*)$/.test(x))throw Error("canonical integer string required");return BigInt(x)};
  const asJSON=x=>JSON.parse(JSON.stringify(x,(_,v)=>typeof v==="bigint"?String(v):v));
  const gcd=(a,b)=>{while(b){[a,b]=[b,a%b]}return a};
  function shape(rows){
    const nodes=[...new Set(rows.flatMap(r=>[r.numerator,r.denominator]))].sort();
    const p=new Map(nodes.map(n=>[n,n]));
    function root(n){while(p.get(n)!==n)n=p.get(n);return n}
    for(const r of rows)p.set(root(r.numerator),root(r.denominator));
    const components=new Set(nodes.map(root)).size;
    return {observations:String(rows.length),nodes:String(nodes.length),components:String(components),cycle_rank:String(rows.length-nodes.length+components)};
  }
  function domain(rows){
    let hi=null;
    for(const r of rows){const u=nat(r.u);if(u){const h=(nat(r.value)-1n)/u;if(hi===null||h<hi)hi=h}}
    return hi;
  }
  function product(path){
    let a=1n,b=1n;
    for(const e of path){a*=e.integer_factor;b*=e.integer_scale}
    const g=gcd(a,b);return [a/g,b/g];
  }
  // An all-zero-cost virtual root reaches every node. The least multiplicative
  // path to each node is a feasible potential in a closed consistent graph.
  // Clear denominators exactly to emit positive integer node indices only.
  function witness(graph){
    const paths=graph.nodes.map((_,j)=>{
      let best=[1n,1n];
      for(let i=0;i<graph.nodes.length;i++)if(graph.d[i][j]){
        const v=product(graph.d[i][j].path);
        if(v[0]*best[1]<best[0]*v[1])best=v;
      }
      return best;
    });
    let common=1n;
    for(const [,d] of paths)common=common/gcd(common,d)*d;
    let values=paths.map(([n,d])=>n*(common/d));
    const divisor=values.reduce((a,b)=>gcd(a,b),0n);
    values=values.map(v=>v/divisor);
    return graph.nodes.map((node,i)=>({node,index:String(values[i])}));
  }
  function verifyWitness(rows,k,w){
    try{
      if(typeof k!=="bigint"||k<0n||!Array.isArray(w))return false;
      const expected=[...new Set(rows.flatMap(r=>[r.numerator,r.denominator]))].sort();
      if(w.length!==expected.length)return false;
      const m=new Map();
      for(let i=0;i<w.length;i++){
        if(w[i].node!==expected[i]||Object.keys(w[i]).length!==2)return false;
        const x=nat(w[i].index);if(x<=0n)return false;m.set(w[i].node,x);
      }
      for(const r of rows){
        validate(r);const v=nat(r.value),u=nat(r.u),s=nat(r.scale),lo=v-k*u,hi=v+k*u;
        const a=m.get(r.numerator),b=m.get(r.denominator);
        if(lo<=0n||lo*b>a*s||a*s>hi*b)return false;
      }
      return true;
    }catch{return false}
  }
  function threshold(rows,maxK="1024"){
    const cap=nat(maxK);
    if(!Array.isArray(rows))throw Error("ledger array required");
    if(!rows.length)return {status:"NO_EVIDENCE",structure:shape(rows),minimum_k:null};
    const start=solve(rows,0n),d=domain(rows),structure=shape(rows);
    const base={structure,positive_domain_max_k:d===null?null:String(d),search_cap:maxK};
    function feasible(k,g,previous){
      const w=witness(g);
      if(!verifyWitness(rows,k,w))throw Error("constructive integer witness failed");
      if(k>0n&&!verifyCertificate(previous,rows,k-1n))throw Error("predecessor obstruction failed");
      return {...base,status:"FEASIBLE",minimum_k:String(k),witness:w,predecessor:k===0n?null:{k:String(k-1n),obstruction:asJSON(previous)}};
    }
    function excluded(status,k,g){
      if(!verifyCertificate(g.certificate,rows,k))throw Error("upper obstruction failed");
      return {...base,status,minimum_k:null,last_admissible_test:{k:String(k),obstruction:asJSON(g.certificate)}};
    }
    if(start.ok)return feasible(0n,start,null);
    if(d===null)return excluded("EXACT_CONSTRAINT_CONFLICT",0n,start);
    const hi0=d<cap?d:cap;
    let hi=hi0,lo=0n,high=hi===0n?start:solve(rows,hi),low=start;
    if(!high.ok)return excluded(d<=cap?"NO_FEASIBLE_IN_POSITIVE_DOMAIN":"NO_FEASIBLE_WITHIN_CAP",hi,high);
    while(hi-lo>1n){
      const mid=(lo+hi)/2n,g=solve(rows,mid);
      if(g.ok){hi=mid;high=g}else{lo=mid;low=g}
    }
    return feasible(hi,high,low.certificate);
  }
  function report(rows,maxK="1024"){
    if(!Array.isArray(rows)||rows.length>64)throw Error("report requires 0..64 observations per scope");
    const baseline=threshold(rows,maxK);
    const groups=[...new Set(rows.flatMap(r=>r.lineage))].sort();
    if(groups.length>128||Number(baseline.structure.nodes)>32)throw Error("report supports at most 128 lineage tags and 32 nodes");
    const summary=t=>({status:t.status,minimum_k:t.minimum_k,structure:t.structure});
    function deletion(removed){
      const keep=rows.filter(r=>!removed.includes(r.id));
      const after=threshold(keep,maxK);
      return {removed:[...removed].sort(),after:summary(after),
        cycle_rank_loss:String(nat(baseline.structure.cycle_rank)-nat(after.structure.cycle_rank)),
        evidence_note:"Removal changes the constraint set; improved compatibility is not evidence of error or improved accuracy."};
    }
    return {schema:"tabak.relational-resilience.v1",scope:rows[0]?.scope??null,baseline,
      row_deletion:[...rows].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0).map(r=>deletion([r.id])),
      lineage_deletion:groups.map(lineage=>({lineage,...deletion(rows.filter(r=>r.lineage.includes(lineage)).map(r=>r.id))})),
      interpretation:"Conditional positive pairwise ratio feasibility only. Integer k is not statistical significance. Declared lineage is not demonstrated independence."};
  }
  function canonical(x){
    if(x===null||typeof x==="string"||typeof x==="boolean")return JSON.stringify(x);
    if(Array.isArray(x))return "["+x.map(canonical).join(",")+"]";
    if(x&&typeof x==="object")return "{"+Object.keys(x).sort().map(k=>JSON.stringify(k)+":"+canonical(x[k])).join(",")+"}";
    throw Error("noncanonical certificate value");
  }
  function verifyReport(rows,r,maxK="1024"){
    try{return canonical(report(rows,maxK))===canonical(r)}catch{return false}
  }
  function selfTest(real){
    const make=(id,numerator,denominator,value,u="0",scale="1",lineage=[id])=>({id,numerator,denominator,value,u,scale,lineage,scope:"synthetic",source:"https://example.invalid/synthetic",locator:"synthetic test",uncertainty_kind:"synthetic_closed_interval"});
    const passed=[];function check(name,fn){if(!fn())throw Error("FAIL "+name);passed.push(name)}
    const a=make("a","A","B","2"),b=make("b","B","C","3"),c=make("c","A","C","7");
    const realReport=report(real,"32");
    const t=realReport.baseline;
    check("all eight first feasible at 13",()=>t.minimum_k==="13"&&t.predecessor.k==="12");
    check("constructive witness satisfies every real source row",()=>verifyWitness(real,13n,t.witness));
    check("real predecessor strict-cycle certificate replays",()=>verifyCertificate(t.predecessor.obstruction,real,12n));
    check("BACON21 deletion restores feasibility at 2",()=>realReport.lineage_deletion.find(x=>x.lineage==="BACON21").after.minimum_k==="2");
    check("shared BACON lineage deletion loses all redundant cycles",()=>{const q=realReport.lineage_deletion.find(x=>x.lineage==="BACON-laboratories");return q.after.minimum_k==="0"&&q.after.structure.cycle_rank==="0"});
    check("single-row limiting deletions",()=>realReport.row_deletion.filter(x=>x.after.minimum_k==="12").map(x=>x.removed[0]).join(",")==="BACON21-YS,CHINA26-YS");
    check("bounded search is explicit",()=>threshold(real,"12").status==="NO_FEASIBLE_WITHIN_CAP");
    check("exact satisfiable chain",()=>threshold([a,b]).minimum_k==="0");
    check("exact inconsistent cycle",()=>threshold([a,b,c]).status==="EXACT_CONSTRAINT_CONFLICT");
    check("positive domain exhaustion",()=>{const q=threshold([make("p","A","B","2","1"),make("q","A","B","5")]);return q.status==="NO_FEASIBLE_IN_POSITIVE_DOMAIN"&&q.last_admissible_test.k==="1"});
    check("zero-width positive domain",()=>threshold([make("p","A","B","1","1"),a]).status==="NO_FEASIBLE_IN_POSITIVE_DOMAIN");
    check("empty ledger cannot imply compatibility",()=>threshold([]).status==="NO_EVIDENCE");
    check("deletion of all evidence cannot imply compatibility",()=>report([a]).lineage_deletion[0].after.status==="NO_EVIDENCE");
    check("mixed scales and opposite orientation",()=>{const q=[make("a","A","B","2","0","3"),make("b","B","A","3","0","2")];return verifyWitness(q,0n,threshold(q).witness)});
    check("disconnected components",()=>{const q=[a,make("d","D","E","3")],x=threshold(q);return x.structure.components==="2"&&verifyWitness(q,0n,x.witness)});
    check("strict predecessor tampering rejected",()=>!verifyCertificate({...t.predecessor.obstruction,left_product:"0"},real,12n));
    check("witness tampering rejected",()=>!verifyWitness(real,13n,t.witness.map((x,i)=>i===0?{...x,index:"1"}:x)));
    check("replay entire report",()=>verifyReport(real,realReport,"32"));
    check("changed report does not replay",()=>!verifyReport(real,{...realReport,baseline:{...t,minimum_k:"12"}},"32"));
    check("changed cap does not replay",()=>!verifyReport(real,realReport,"31"));
    check("reject duplicate source rows",()=>{try{threshold([a,a]);return false}catch{return true}});
    check("reject mixed scopes",()=>{try{threshold([a,{...b,scope:"other"}]);return false}catch{return true}});
    check("reject decimal cap",()=>{try{threshold([a],"1.5");return false}catch{return true}});
    check("compare binary search to linear oracle on 96 generated cases",()=>{
      let seed=97;const rnd=n=>{seed=(seed*48271)%2147483647;return seed%n};
      for(let i=0;i<96;i++){
        const rs=[];for(let j=0;j<5;j++){let x=rnd(4),y=rnd(3);if(y>=x)y++;rs.push(make("r"+j,String(x),String(y),String(2+rnd(12)),String(rnd(2)),String(1+rnd(5))))}
        const d=domain(rs),hi=d!==null&&d<8n?d:8n;
        let found=null;
        for(let k=0n;k<=hi;k++)if(solve(rs,k).ok){found=String(k);break}
        const q=threshold(rs,"8");
        if(q.minimum_k!==found)return false;
        if(found!==null&&!verifyWitness(rs,BigInt(found),q.witness))return false;
      }
      return true;
    });
    return {passed:String(passed.length),tests:passed,real_minimum_k:t.minimum_k};
  }
  return {threshold,verifyWitness,report,verifyReport,selfTest,canonical};
}

export const {threshold,verifyWitness,report,verifyReport,selfTest,canonical}=makeResilience({solve,validate,verifyCertificate});
