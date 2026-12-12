import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {exactJSON,phaseBAudit,gizaAudit,json,selfTest} from "./archive_bridge.mjs";
import {solve,verifyCertificate,bounds} from "./engine.mjs";
const [cmd,registry,observations,relations]=process.argv.slice(2);
const pins=JSON.parse(readFileSync(new URL("./archive_pins.json",import.meta.url),"utf8"));
function read(p,expected){const b=readFileSync(p),raw=b.toString("utf8"),canonical=Buffer.from(raw.replace(/\r\n/g,"\n"),"utf8"),h=createHash("sha1").update("blob "+canonical.length+"\0").update(canonical).digest("hex");return {data:exactJSON(raw),blob:h,pin_matches:h===expected}}
const a=read(registry||new URL("../../giza/registry.json",import.meta.url),pins.registry.blob);
let phase=null,phasePins=null;if(observations||relations){if(!observations||!relations)throw Error("both Phase B files required");const o=read(observations,pins.observations.blob),r=read(relations,pins.relations.blob);phase=phaseBAudit(o.data,r.data);phasePins={observations:o.blob,relations:r.blob,match:o.pin_matches&&r.pin_matches}}
if(cmd!=="audit"&&cmd!=="test")throw Error("usage: node archive_cli.mjs audit|test [registry.json] [phase_b_observations.json phase_b_relation_candidates.json]");
if(cmd==="test"&&(!a.pin_matches||(phasePins&&!phasePins.match)))throw Error("acceptance requires pinned source bytes");
const out=cmd==="test"?selfTest(a.data,phase):{report:gizaAudit(a.data),phaseB:phase};
const p=out.report.petrie,full=solve(p.records,1n);
const solver={full_compatible:full.ok,certificate:full.ok?null:full.certificate,certificate_verified:full.ok?null:verifyCertificate(JSON.parse(json(full.certificate)),p.records,1n),maximal_sets:p.overlap.sets.map(s=>{const keep=p.records.filter(r=>s.ids.includes(r.id.replace("PETRIE64-",""))),g=solve(keep,1n);return {ids:s.ids,compatible:g.ok,bounds:g.ok?bounds(g,"Petrie64-common-reference","Petrie64-nominal-entrance-sum",10n**18n):null}})};
if(cmd==="test"){if(full.ok||!solver.certificate_verified||solver.maximal_sets.some(s=>!s.compatible))throw Error("ratio-engine integration failed");out.passed++;out.checks.push("integer certificate replays against pinned Giza source records and maximum compatible set")}
console.log(json({...out,pins:{registry:a.blob,match:a.pin_matches,phase_commit:pins.phase_commit??null,phase:phasePins},solver}));
