'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'), assert=require('node:assert/strict');
const file=path.join(__dirname,'inner-ear.js');
let engine;try{engine=require(file)}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e}
const S=(r,id='a')=>{assert.ok(engine,'GizaEar engine implemented');return engine.probe(r,id)};
const reg=(more={})=>({objects:[{id:'a',name:'А',type:'pyramid',source:'src',locator:'p.7',evidence:'published_identity'},{id:'b',name:'Б'}],sources:[{id:'src',title:'Полевой архив',verification:'verified'}],...more});
const line=(more={})=>({id:'r',from:'a',to:'b',source:'src',locator:'p.2',evidence:'established_documented',class:'spatial',type:'east_of',...more});
const point=(more={})=>({id:'p',E:1,N:2,Z:null,object:'a',source:'src',locator:'p. 7',evidence:'published_measured_point',...more});
test('lack of an observed channel is not evidence that the object is absent',()=>{
 const a=S(reg({sources:[]}));
 assert.equal(a.channels.length,0);assert.match(a.blind,/не означает/);
});
test('verified documented relation is scoped geometry or context, not a physical signal',()=>{
 const a=S(reg({relations:[line()]}));
 assert.ok(a.channels.some(x=>/Связь/.test(x.label)&&x.text.includes('Б')&&x.text.includes('Полевой архив')));
 assert.match(a.blind,/не.*измер.*физическ/i);
 const b=S(reg({relations:[line({evidence:'derived_from_published_estimates'}),line({id:'missing',to:'missing'})]}));
 assert.ok(!b.channels.some(x=>/Связь/.test(x.label)));
});
test('verified measured point changes observation channel without promoting null Z',()=>{
 const a=S(reg()), b=S(reg({points:[point()]}));
 assert.notDeepEqual(a.channels,b.channels);
 assert.ok(b.channels.some(x=>/Полевая съёмка/.test(x.label)));
 assert.match(b.blind,/высот|рельеф/i);
 assert.ok(!S(reg({points:[point({N:null})]})).channels.some(x=>/Полевая съёмка/.test(x.label)));
});
test('bounded non-detection requires verified citation, paired IDs and detection limit',()=>{
 const n={objects:['a','b'],source:'src',locator:'Discussion',state:'NOT_DETECTED_SCOPE_LIMITED',scope:'Below 1 m not excluded.'};
 const v=S(reg({physical_archive:{negative_observation:n}}));
 assert.ok(v.channels.some(x=>x.label.includes('не обнаружено')&&x.text.includes('1 м')));
 assert.match(v.blind,/не.*доказывает.*отсутств/i);
 for(const bad of [{...n,scope:null},{...n,source:'fake'},{...n,objects:['a','missing']}])
  assert.ok(!S(reg({physical_archive:{negative_observation:bad}})).channels.some(x=>x.label.includes('не обнаружено')));
});
test('only observed or measured boundary evidence can change concrete second method',()=>{
 const a=S(reg()),b=S(reg({points:[point()]}));
 assert.notEqual(a.next,b.next);
 assert.match(a.next,/архивн.*план/i);assert.match(b.next,/основ|границ|угл/i);
});
test('browser global parity and no storage or network dependencies',()=>{
 const c=vm.createContext({});vm.runInContext(fs.readFileSync(file,'utf8'),c);assert.equal(JSON.stringify(c.GizaEar.probe(reg(),'a')),JSON.stringify(S(reg())));
});
test('exact local archive distinctions: 50573, architectural control, missing G I-d survey, and a bounded null',{skip:!process.argv[2]},()=>{
 const r=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 const cut=S(r,'KHUFU_W_RECTANGULAR_CUT'), temple=S(r,'SPHINX_TEMPLE'),sat=S(r,'GI_D'),nfc=S(r,'KHUFU_SCANPYRAMIDS_NFC');
 assert.ok(cut.channels.some(x=>x.text.includes('50573')&&x.text.includes('3 точки')));
 assert.match(cut.blind,/«радиатор»/);assert.match(cut.next,/контур|профил/i);
 assert.ok(temple.channels.some(x=>x.label.includes('Репер')&&x.text.includes('GS1')));
 assert.match(temple.blind,/не.*контур/i);
 assert.ok(sat.channels.some(x=>x.label.includes('Документ')));
 assert.match(sat.blind,/координат/i);assert.ok(!sat.channels.some(x=>/Полевая съёмка/.test(x.label)));
 assert.ok(nfc.channels.some(x=>x.label.includes('не обнаружено')&&x.text.includes('1 м')));
});
