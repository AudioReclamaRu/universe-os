const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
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
assert(Math.abs(span(low,0)-4.92802)<1e-9);
assert(Math.abs(span(low,1)-5.02668)<1e-9);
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
console.log('PASS geometry: local isolated parts, verified dimensions, no invented volumes');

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
   await call('Page.navigate',{url:process.env.GIZA_LIVE_URL||'http://127.0.0.1:'+web.address().port+'/giza/prime-16/'});
   await until('window.universeModel?.state().loaded');
   const go=async id=>{
    const term=id;
    const ok=await js('(()=>{if(document.getElementById("zenFinder").hidden)document.getElementById("zenFind").click();const q=document.getElementById("zenQuery");q.value='+JSON.stringify(term)+';q.dispatchEvent(new Event("input"));const b=[...document.querySelectorAll("#zenResults [data-object-id]")].find(x=>x.dataset.objectId==='+JSON.stringify(id)+');if(!b)return false;b.click();return true})()');
    assert.equal(ok,true,id+' / '+term);await delay(400);
   };
   const cut=()=>js('document.getElementById("zenCut").click();true');
   for(const [id,mode] of [['KHAFRE_PYRAMID','khafre'],['MENKAURE_PYRAMID','menkaureInterior']]){
    await go(id);await cut();
    await until('universeModel.state().master.mode==='+JSON.stringify(mode)+'&&universeModel.state().phaseview.interiorFeatures===4');
    assert.deepEqual(await js('universeModel.state().prime.cut'),[]);
    assert.match(await js('document.getElementById("masterStatus").textContent'),/не являются ходами/);
   }
   for(const id of ['GI_A','GI_B','GI_C','GI_D','GII_A','GIII_A','GIII_B','GIII_C']){
    await go(id);await cut();
    await until('Boolean(document.querySelector("#minorInteriorEvidence a"))');
    if(id==='GI_D'){
     await until('document.querySelectorAll("#gidMeasuredWalls polygon[fill=none]").length===2');
     assert.match(await js('document.getElementById("minorInteriorEvidence").textContent'),/5,25 м/);
    }
    assert.deepEqual(await js('universeModel.state().prime.cut'),[]);
    await js('document.getElementById("zenClose").click();true');
   }
   await go('KKT_MONUMENT');await cut();
   await until('Boolean(document.querySelector("#kktInteriorEvidence a"))');
   assert.deepEqual(await js('universeModel.state().prime.cut'),[]);
   await js('document.getElementById("zenClose").click();true');
   await go('KHUFU_PYRAMID');await until('universeModel.state().world.cut && universeModel.state().world.features.includes("king")');
   assert(!(await js('universeModel.state().world.features')).includes('queen'));
   assert.deepEqual(errors,[]);
   console.log('PASS browser: 3 main pyramids, 8 subsidiary cuts, Khentkaus; no JS exceptions');
  }finally {ws.close();}
 }finally {web.close();}
}
browser().catch(e=>{console.error(e);process.exitCode=1;});
