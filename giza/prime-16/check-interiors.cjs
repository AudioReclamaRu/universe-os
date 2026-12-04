const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'atlas-runtime-169.js'),'utf8');
const read = (a,b)=>{const i=html.indexOf(a);assert(i>=0,a); const j=html.indexOf(b,i);assert(j>i,b);return html.slice(i,j);};
const ctx={module:{exports:{}}};
vm.runInNewContext(read('const PyramidInteriors=','/* Native-frame'),ctx);
const M=ctx.module.exports;
const check=(id,want)=>{
 const a=M.reconstruct(id);
 assert.equal(a.frame,'DISJOINT_PUBLISHED_PARTS_NOT_PLACED');
 assert.equal(a.features.length,want);
 for(const f of a.features){assert.match(f.source,/^https:\/\/pdfs\.petrieproject\.com\/.*#page=\d+$/);assert.notEqual(f.evidence,'estimated-placement');}
 return a;
};
const K=check('khafre-local',4),Mc=check('menkaure-local',4);
const span=(o,k)=>Math.max(...o.vertices.map(v=>v[k]))-Math.min(...o.vertices.map(v=>v[k]));
const low=K.features.find(f=>f.id==='kf-lower-plan');
assert(Math.abs(span(low,0)-10.45337)<1e-9);
assert(Math.abs(span(low,1)-3.13309)<1e-9);
assert.equal(span(low,2),0);
assert(!K.features.some(f=>f.id==='kf-branch-room'));
assert(!Mc.features.some(f=>f.id.startsWith('mk-niche-e')));
assert(!/worldBox|wire\(/.test(read('function drawMinorPrimeCut','const westComplex=')));
assert(!/worldBox|wire\(/.test(read('function drawPrimeChapelDetails','const primeHome=')));
const hk=M.make('petrie-khufu',new Map(Object.entries(Object.fromEntries(['ENTRANCE','DESC_END','SUB_N_END','SUB_S_START','SUB_S_END','ASC_START','ASC_END','GG_VIRTUAL_END','GG_STEP','KC_NE'].map((key,i)=>[key,[i*.1,i*5,i*6]])))));
assert(hk.features.length>=6);
assert(!hk.features.some(f=>f.evidence==='estimated-placement'));
assert.equal(hk.features.find(f=>f.id==='subterranean').vertices.length,4);
assert.equal(hk.features.find(f=>f.id==='subterranean').faces.length,0);
const livingCtx={};
vm.runInNewContext(read('const GizaLiving =', 'const khufuWorld=' )+';this.result=GizaLiving',livingCtx);
const living=livingCtx.result;
const ids=['GI_A','GI_B','GI_C','GI_D','GII_A','GIII_A','GIII_B','GIII_C'];
const actual=[...living.khafre(107.5),...living.menkaure(52.5,65),...ids.flatMap(id=>living.minor(id,18))];
assert(actual.length>=35);
assert(actual.every(x=>x.phase==='ORIGINAL_CONSTRUCTION'&&x.faces.length===0&&x.source.startsWith('https://')));
assert.deepEqual([...living.kTab.A],[-9.33,0]);
assert.deepEqual([...living.kTab.L],[9.69,-12.92]);
assert.equal(living.khafre(107.5).find(x=>x.id==='kf-lower-plan').vertices.length,4);
const iii=Object.fromEntries(living.minor('GIII_C',15).map(f=>[f.id.split('-').at(-1),f]));
assert.equal(iii.room.vertices.length,4);
assert.equal(iii.room.edges.length,3,'unfinished chamber has no closed north wall');
assert.equal(iii.access.geometry,'PLAN_ONLY_NO_ABSOLUTE_Z');
assert(Math.abs(span(iii.access,1)-15.54)<1e-8);
assert(Math.abs(span(iii.side,0)-2.10)<1e-8);
assert.equal(span(iii.side,2),0,'lateral corridor cannot slope');
assert.equal(iii.side.vertices[0][2],Math.min(...iii.turn.vertices.map(p=>p[2])));
assert(Math.abs(span(iii.turn,2)-2.28)<1e-8);
const [nfc,big]=living.khufuMuon([7,104,17],{vertices:[[3,40,20],[3,10,43]]},115,146);
for (const [k,v] of [2.02,9.06,2.18].entries())assert(Math.abs(span(nfc,k)-v)<1e-8);
assert.equal(big.geometry,'OBSERVATION_MARKER_NOT_VOLUME');
assert.equal(big.edges.length,3);
assert.equal(big.faces.length,0);
assert.notEqual(nfc.source,big.source);
assert.equal(living.minor('GI_D',11).find(x=>x.id.endsWith('-room')).vertices.length,8);
console.log('PASS sourced geometry: survey anchors, 8 distinct satellite interiors, no late interventions or face fills');

async function browser(){
 const cdp=process.env.GIZA_CDP;if(!cdp)return;
 const root=path.resolve(__dirname,'../..');
 const web=http.createServer((req,res)=>{
   const uri=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
   const name=path.resolve(root,'.'+uri+(uri.endsWith('/')?'index.html':''));
   if(!name.startsWith(root+path.sep))return res.writeHead(403).end();
   if(!fs.existsSync(name)||!fs.statSync(name).isFile())return res.writeHead(404).end();
   const ext=path.extname(name), type={'.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.css':'text/css'}[ext]||'application/octet-stream';
   res.writeHead(200,{'Content-Type':type});fs.createReadStream(name).pipe(res);
 });
 await new Promise(r=>web.listen(0,'127.0.0.1',r));
 try {
  const tabs=await (await fetch(cdp+'/json/list')).json(), target=tabs.find(t=>t.type==='page');
  assert(target,'no disposable browser page');
  const ws=new WebSocket(target.webSocketDebuggerUrl);
  const errors=[],pending=new Map();let seq=0;
  ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id){const p=pending.get(m.id);pending.delete(m.id);m.error?p.reject(Error(m.error.message)):p.resolve(m.result);}if(m.method==='Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description??m.params.exceptionDetails.text);});
  await new Promise((ok,no)=>{ws.addEventListener('open',ok,{once:true});ws.addEventListener('error',no,{once:true});});
  try {
   const call=(method,params={})=>new Promise((resolve,reject)=>{const id=++seq;pending.set(id,{resolve,reject});ws.send(JSON.stringify({id,method,params}));});
   const js=async (expression)=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description??r.exceptionDetails.text);return r.result.value;};
   const delay=ms=>new Promise(r=>setTimeout(r,ms));
   const until=async(e)=>{for(let i=0;i<80;i++){if(await js(e))return;await delay(200);}throw Error('timeout '+e);};
   await call('Runtime.enable');
   if(process.env.GIZA_TEST_MOBILE)await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
   await call('Page.navigate',{url:process.env.GIZA_LIVE_URL||'http://127.0.0.1:'+web.address().port+'/giza/prime-16/'});
   await until('window.universeModel?.state().loaded');
   const go=async id=>{
    const term=id;
    const ok=await js('(()=>{if(document.getElementById("zenFinder").hidden)document.getElementById("zenFind").click();const q=document.getElementById("zenQuery");q.value='+JSON.stringify(term)+';q.dispatchEvent(new Event("input"));const b=[...document.querySelectorAll("#zenResults [data-object-id]")].find(x=>x.dataset.objectId==='+JSON.stringify(id)+');if(!b)return false;b.click();return true})()');
    assert.equal(ok,true,id+' / '+term);await delay(400);
   };
   const cut=()=>js('document.getElementById("zenCut").click();true');
   await go('KHUFU_PYRAMID');
   await until('universeModel.state().world.cut && universeModel.state().world.owners.length===11');
   const required=['KHUFU_PYRAMID','KHAFRE_PYRAMID','MENKAURE_PYRAMID',...ids];
   const state=await js('universeModel.state()');
   assert.deepEqual([...state.world.owners].sort(),required.sort());
   const features=state.world.features;
   for(const id of ['king','khufu-queen-guide','khufu-king-s','khufu-king-n','khufu-queen-s','khufu-queen-n','khufu-well','khufu-square-pit','kf-lower-plan','mk-granite','GI_D-room','GIII_C-access','GIII_C-side','khufu-muon-nfc','khufu-muon-big-void'])assert(features.includes(id),id);
   assert.equal(state.prime.exterior.khafreBands.length,3,'living Khafre has no cap band');
   assert.equal(state.prime.exterior.historicalOverlay,false);
   assert.equal(await js('document.getElementById("zenCut").getAttribute("aria-pressed")'),'true');
   await cut();
   await until('!universeModel.state().world.cut && !universeModel.state().world.features.length');
   await cut();
   await until('universeModel.state().world.cut && universeModel.state().world.owners.length===11');
   await go('cut:GIII_C-side');
   await until('universeModel.state().world.part==="GIII_C-side" && document.getElementById("zenName").textContent.includes("G III-c")');
   await go('cut:khufu-muon-nfc');
   await until('universeModel.state().world.part==="khufu-muon-nfc"');
   await js('(()=>{const w=document.getElementById("primeView");w.value="survey";w.dispatchEvent(new Event("change"));return true})()');
   await until('universeModel.state().prime.exterior.historicalOverlay && universeModel.state().prime.exterior.khafreBands.length===4 && !universeModel.state().world.features.length');
   assert.deepEqual(errors,[]);
   console.log('PASS browser: one Khufu control paints all 11 same-scene interiors, then hides them; surveyed casing remains separate');
  }finally {ws.close();}
 }finally {web.close();}
}
browser().catch(e=>{console.error(e);process.exitCode=1;});
