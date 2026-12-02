'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'),path=require('node:path'), vm=require('node:vm'),test=require('node:test');
const filename=path.join(__dirname,'human-evidence.js');
let engine; try{engine=require(filename)}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e}
const S=(r,id='a')=>{assert.ok(engine,'GizaEvidence engine implemented');return engine.summarize(r,id)};
const R=(more={})=>({revision:'v1',sources:[{id:'src',verification:'verified'}],objects:[{id:'a',name:'А'}],...more});
const P=(more={})=>({id:'p1',object:'a',source:'src',locator:'p.7',evidence:'published_measured_point',E:0,N:10,Z:null,...more});
const O=(more={})=>({id:'o',object:'a',source:'src',locator:'p.1',quantity:'width',value:2,evidence:'published_estimate',...more});

test('unknown is not absence; later survey changes next work; null altitude stays unknown',()=>{
 const before=R(),after=R({revision:'v2',points:[P()]});
 assert.equal(S(before).state,'not_observed'); assert.match(S(before).summary,/не означает/);
 assert.equal(S(after).state,'measured_points');assert.equal(S(after).footprint,'not_observed');assert.equal(S(after).altitude,'unknown');
 assert.equal(S(after).counts.points,1);assert.notEqual(S(after).next,S(before).next);
 assert.deepEqual(engine.compare(before,after).changed.map(x=>[x.objectId,x.before,x.after]),[['a','not_observed','measured_points']]);
});
test('pinned feature records take precedence over identity, counted once',()=>{
 const f={object:'a',feature:'7',source:'src',campaign:'2000',n:2,records:['r1','r2'],raw_rows_sha256:'a'.repeat(64)};
 const doc={objects:[{id:'a',name:'А',source:'src',locator:'p.2',evidence:'published_identity'}]};
 for(const malformed of [{...f,raw_rows_sha256:null},{...f,records:['r1','r1']},{...f,source:'fake'}]){
  assert.equal(S(R({...doc,plateau_survey_features:[malformed]})).state,'documentary');
 }
 const view=S(R({...doc,plateau_survey_features:[f,f]}));
 assert.equal(view.state,'measured_points');assert.equal(view.counts.points,2);assert.equal(view.altitude,'unknown');
});
test('map references are scoped; unknown or incomplete points do not qualify',()=>{
 const view=S(R({points:[P({evidence:'map_digitized_xy_not_field_survey',Z:12.66}),P({id:'p2',source:'fake'}),P({id:'p3',N:null})]}));
 assert.deepEqual([view.state,view.footprint,view.altitude,view.counts.points],['scoped_points','not_observed','scoped',1]);
 assert.match(view.summary,/не .*контур/i);
});
test('measured footprint needs verified closed non-degenerate survey ring from same frame',()=>{
 const points=[P(),P({id:'p2',E:4}),P({id:'p3',N:14})].map(x=>({...x,frame_id:'frame'}));
 const g={id:'g',object:'a',source:'src',locator:'fig.2',frame_id:'frame',status:'PUBLISHED_RECONSTRUCTED_BASE_NOT_SURVEYED_SURFACE'};
 const prior=R({points,geometry_versions:[g]});
 assert.equal(S(prior).footprint,'estimated');
 const measured={...g,status:'PUBLISHED_MEASURED_FOOTPRINT',footprint_point_ids:['p1','p2','p3','p1']};
 const next=R({points,geometry_versions:[measured]});
 assert.deepEqual([S(next).state,S(next).footprint,S(next).altitude],['measured_footprint','measured','unknown']);
 assert.notEqual(S(prior).next,S(next).next);
 for(const ring of [['p1','p2','p3'],['p1','p2','p2','p1'],['p1','p2','bad','p1']])
  assert.equal(S(R({points,geometry_versions:[{...measured,footprint_point_ids:ring}]})).state,'measured_points');
 assert.equal(S({...next,points:points.map(p=>({...p,frame_id:p.id==='p1'?'different':'frame'}))}).state,'measured_points');
});
test('estimate and verified published dimension are not the same recommendation',()=>{
 const before=R({observations:[O()]}),after=R({observations:[O({evidence:'published_measurement'})]});
 assert.equal(S(before).state,'estimate');assert.equal(S(after).state,'documentary'); assert.notEqual(S(before).next,S(after).next);
 assert.equal(S(after).counts.observations,1);
});
test('only direct documentary relationships; never promote inferred physical coupling',()=>{
 const a={id:'a',name:'А'},b={id:'b',name:'Б'},c={id:'c',name:'В'};
 const Rel=(id,from,to,evidence='established_documented')=>({id,from,to,evidence,type:'east_of',source:'src',locator:'s'});
 const r=R({objects:[a,b,c],relations:[Rel('1','a','b'),Rel('2','b','c'),Rel('3','c','a','derived_from_published_estimates')]});
 assert.deepEqual(S(r).neighbors,[{objectId:'b',label:'Б',relation:'east_of',source:'src',direction:'outgoing'}]);
 assert.deepEqual(S(r).counts,{points:0,relations:1,observations:0});
 assert.equal(S(r,'c').neighbors[0].direction,'incoming');
});
test('same-state independent update and changed membership are tracked; no mutation',()=>{
 const before=R({objects:[{id:'a'},{id:'old'}],points:[P()]}),after=R({revision:'v2',objects:[{id:'a'},{id:'new'}],points:[P({Z:0})]});
 const snapshot=JSON.stringify([before,after]), out=engine.compare(before,after);
 assert.deepEqual([out.beforeRevision,out.afterRevision,out.added,out.removed],['v1','v2',['new'],['old']]);
 assert.equal(out.changed[0].objectId,'a');assert.equal(out.changed[0].before,out.changed[0].after);
 assert.equal(S(after).altitude,'measured');assert.deepEqual(engine.compare(after,after).changed,[]);
 assert.equal(JSON.stringify([before,after]),snapshot);
});
test('browser global matches CommonJS without network or storage',()=>{
 assert.ok(engine,'GizaEvidence engine implemented'); const c=vm.createContext({});
 vm.runInContext(fs.readFileSync(filename,'utf8'),c);assert.equal(JSON.stringify(c.GizaEvidence.summarize(R(),'a')),JSON.stringify(S(R())));
});
test('exact source differentiates survey, control, model, and archaeological identity',{skip:!process.argv[2]},()=>{
 const r=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 assert.equal(S(r,'KHUFU_SW_COURT_CUT').state,'measured_points');assert.equal(S(r,'KHUFU_SW_COURT_CUT').counts.points,12);
 assert.equal(S(r,'SPHINX_TEMPLE').state,'scoped_points');assert.equal(S(r,'KHUFU_PYRAMID').footprint,'estimated');
 assert.match(S(r,'KKT_MONUMENT').state,/^(documentary|scoped_points)$/);
 assert.equal(S(r,'KHUFU_SOUTH_CASING_SEGMENT').counts.points,99);
});

test('new disjoint field points change the next scientific check before footprint',()=>{
 const first=R({points:[P()]}), second=R({points:[P(),P({id:'p2',E:4})]});
 assert.equal(S(first).state,S(second).state);
 assert.notEqual(S(first).next,S(second).next);
});
test('a self-crossing measured point sequence is not an outline',()=>{
 const points=[[0,0],[4,4],[0,4],[3,0]].map(([E,N],i)=>P({id:'p'+i,E,N,frame_id:'f'}));
 const geom={id:'g',object:'a',source:'src',locator:'fig.2',frame_id:'f',status:'PUBLISHED_MEASURED_FOOTPRINT',footprint_point_ids:['p0','p1','p2','p3','p0']};
 assert.equal(S(R({points,geometry_versions:[geom]})).state,'measured_points');
});

test('bulk KML fallback applies only to proven GDFS-2012 selection by ID, never grants absolute Z',()=>{
 const f={object:'a',feature:'7',source:'src',campaign:'GDFS-2012',select_by:'id',n:2,records:['r1','r2'],raw_kml_sha256:'a'.repeat(64)};
 const view=(item,sources)=>S(R({...(sources?{sources}:{}),plateau_survey_features:[item]}));
 assert.equal(view(f).state,'measured_points');assert.equal(view(f).altitude,'unknown');
 assert.match(view(f).summary,/исходн.*высот.*общ.*привязк/i);
 for(const bad of [{...f,campaign:'GDFS-2016'},{...f,select_by:'feature'},{...f,records:['r1','r1']},{...f,raw_kml_sha256:'bad'}]) assert.equal(view(bad).state,'not_observed');
 assert.equal(view(f,[]).state,'not_observed');
});
test('exact ID-derived subpyramids and casing use their scoped observations',{skip:!process.argv[2]},()=>{
 const r=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
 for(const [id,n] of [['GI_A',7],['GI_B',27],['GI_C',16]]) {
  const view=S(r,id); assert.equal(view.state,'measured_points');assert.equal(view.counts.points,n);
  assert.equal(view.altitude,'unknown');assert.match(view.summary,/исходн.*высот.*общ.*привязк/i);
 }
 const casing=S(r,'KHUFU_SOUTH_CASING_SEGMENT');
 assert.equal(casing.altitude,'scoped');assert.match(casing.summary,/исходн.*высот.*общ.*привязк/i);
});
