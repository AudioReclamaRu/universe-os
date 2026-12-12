import {readFileSync,writeFileSync,renameSync,unlinkSync} from "node:fs";
import {Engine,json,selfTest,validate} from "./engine.mjs";
const [cmd,file,arg,scaleArg] = process.argv.slice(2);
const demo=new URL("./optical_clocks.json",import.meta.url);
function read(p){return JSON.parse(readFileSync(p,"utf8"))}
if(cmd==="test"){console.log(json(selfTest(read(demo))));}
else if(cmd==="audit"){const k=BigInt(arg??"2"),scale=BigInt(scaleArg??"1000000000000000000");console.log(json(new Engine(read(file??demo)).audit(k,scale)));}
else if(cmd==="append"){
 if(!file||!arg)throw Error("append LEDGER.json RECORD.json");
 const rows=read(file),r=read(arg);validate(r);const engine=new Engine(rows);engine.add(r);
 const tmp=file+".tmp-"+process.pid;writeFileSync(tmp,json(engine.rows)+"\n",{flag:"wx"});
 try{renameSync(tmp,file)}catch(e){unlinkSync(tmp);throw e}
 console.log(json(engine.audit()));
}else {console.error("Usage: node cli.mjs test | audit [LEDGER.json] [k] [integer-output-scale] | append LEDGER.json RECORD.json");process.exitCode=2}
