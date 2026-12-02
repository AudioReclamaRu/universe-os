(()=>{
"use strict";
const $=id=>document.getElementById(id);
const entry=$("human-entry"); if(!entry)return;
const toolbar=$('giza-camera-toolbar');
if(toolbar&&typeof GIZA_GRID!=='undefined'){
 const mode=document.createElement('button');
 mode.type='button';mode.className='sp-btn';mode.id='human-overview';
 const overview=()=>GIZA_GRID.state.layers.size===1&&GIZA_GRID.state.layers.has('GIZA_CORNER');
 const label=()=>{mode.textContent=overview()?'Все точки':'Обзор плато';mode.setAttribute('aria-pressed',String(overview()));};
 function applyOverview(){
  const frame=$('giza-frame');
  if(frame&&frame.value!=='GPMP'){frame.value='GPMP';frame.dispatchEvent(new Event('change',{bubbles:true}));}
  GIZA_GRID.state.layers=new Set(['GIZA_CORNER']);
  GIZA_GRID.state.role='ALL';GIZA_GRID.set('year','ALL');
  $('giza-fit-model')?.click();label();
 }
 mode.addEventListener('click',()=>{if(overview())GIZA_GRID.reset();else applyOverview();label();});
 toolbar.append(mode);window.addEventListener('giza-grid-update',label);label();
 if(!new URL(location.href).searchParams.has('place')&&!location.hash){
  if(document.readyState==='loading')window.addEventListener('DOMContentLoaded',applyOverview,{once:true});else applyOverview();
 }
}
const ui={search:$("human-search"),results:$("human-results"),scopes:$("human-directions"),place:$("human-place"),actions:$("human-actions"),insight:$("human-insight"),progress:$("human-progress"),indicator:$("giza-adapt-indicator")};
const west=['KHUFU_W_RECTANGULAR_CUT','KHUFU_SW_QUARRY_CUT','KHUFU_SW_COURT_CUT','KHUFU_NW_DRAIN','KHUFU_WEST_BEDROCK_TROUGH','KHUFU_NW_CUT_50725','KHUFU_NW_COURT_CUT','KHUFU_NW_POSSIBLE_CHANNEL','KHUFU_NW_UNFINISHED_CUT'];
const key=s=>String(s??'').toLocaleLowerCase('ru').replace(/ё/g,'е').replace(/[^\p{L}\p{N}\s]+/gu,' ').replace(/\s+/g,' ').trim();
const aliases={GREAT_SPHINX:['сфинкс','sphinx'],KHUFU_PYRAMID:['хуфу','хеопс','khufu'],KHAFRE_PYRAMID:['хефрен','хафра','khafre'],MENKAURE_PYRAMID:['микерин','менкаур','menkaure'],KKT_MONUMENT:['хенткаус','хенткауэс','khentkawes'],KHUFU_W_RECTANGULAR_CUT:['50573','западная выемка']};
let reg=null,latestChange=null,selected=null,scopes=[],scopeBase=[],scopeSignature='',initialized=false,mutating=false;
const stateText={
 measured_footprint:'Есть измеренный контур', measured_points:'Есть полевые точки', scoped_points:'Есть опоры или локальный план',
 documentary:'Есть опубликованные сведения', estimate:'Есть оценка, не обмер', not_observed:'В реестре пока нет наблюдения'
};
const object=id=>reg?.objects.find(o=>o.id===id);
const currentPlace=()=>new URL(location.href).searchParams.get('place');
function setPlace(id){
 try{const u=new URL(location.href);if(id)u.searchParams.set('place',id);else u.searchParams.delete('place');history.replaceState(null,'',u)}catch{}
}
function el(tag,txt){const x=document.createElement(tag);if(txt)x.textContent=txt;return x;}
function button(txt,fn){const b=el('button',txt);b.type='button';b.addEventListener('click',fn);return b;}
function swap(tab){const x=document.querySelector('.ltab[data-layer="'+tab+'"]');if(x&&!x.classList.contains('active'))x.click();}
function updateRel(id){
 const sel=$('giza-rel-object'); if(!sel||![...sel.options].some(o=>o.value===id))return;
 for(const f of ['giza-rel-class','giza-rel-source','giza-rel-evidence']){
  const c=$(f);if(c&&c.value){c.value='';c.dispatchEvent(new Event('change',{bubbles:true}));}
 }
 const ego=$('giza-rel-ego');if(ego&&!ego.checked){ego.checked=true;ego.dispatchEvent(new Event('change',{bubbles:true}));}
 if(sel.value!==id)sel.value=id;
 sel.dispatchEvent(new Event('change',{bubbles:true}));
}
const hasPlan=id=>reg?.plateau_control_anchors?.some(g=>g.object===id)||reg?.plateau_survey_features?.some(g=>g.object===id);
function hasScene(id){
 return !!(hasPlan(id)||reg?.points.some(p=>p.object===id)||reg?.geometry_versions?.some(g=>g.object===id)||reg?.khufu_south_casing?.object===id||reg?.physical_archive?.interior_layout?.preview?.model_objects?.includes(id)||reg?.functional_experiment?.gcf1.outcrop_object===id||reg?.mersyankh_local_rooms?.rooms?.some(r=>r.object===id));
}
function go(mode,id=selected){
 if(!object(id))return;
 mutating=true;
 try{
  updateRel(id);
  const detail=$('giza-object-detail');
  if(mode==='spatial'){
   if(reg.khufu_south_casing?.object===id&&$('giza-khufu-casing-focus')){swap('spatial');$('giza-khufu-casing-focus').click();return;}
   const b=[...detail.querySelectorAll('button')].find(x=>x.textContent.startsWith('ПОКАЗАТЬ В 3D')||x.textContent.includes('УСЛОВНАЯ ВНУТРЕННЯЯ МОДЕЛЬ')||x.textContent.startsWith('ЛОКАЛЬНАЯ 3D'));
   if(b){b.click();return;}
  }else if(mode==='campaign'&&hasPlan(id)){
   const b=[...detail.querySelectorAll('button')].find(x=>x.textContent.startsWith('ТОЧКИ В OBSERVATIONS'));if(b){b.click();return;}
  }else if(mode==='campaign'){
   swap('campaign');
   const obs=reg.observations.find(o=>o.object===id);
   if(reg.khufu_south_casing?.object===id&&$('giza-casing-observations'))$('giza-casing-observations').open=true;
   else if(obs&&$('giza-doc-filter')&&[...$('giza-doc-filter').options].some(o=>o.value===obs.source)){
    $('giza-document-observations').open=true;
    $('giza-doc-filter').value=obs.source;
    $('giza-doc-filter').dispatchEvent(new Event('change',{bubbles:true}));
   }else{swap('relation');$('giza-evidence-content')?.closest('details')?.setAttribute('open','');}
   return;
  }
  swap('relation');
 }finally{mutating=false;}
}
function select(id,navigate=true){
 if(!object(id))return;
 selected=id; setPlace(id);ui.results.hidden=true;render();
 if(navigate)go(hasScene(id)?'spatial':'relation',id);
}
function result(items,note){
 ui.results.hidden=false;ui.results.replaceChildren(el('div',note));
 const list=el('div');list.className='human-result-buttons';
 const add=item=>list.append(button(item.name,()=>select(item.id)));
 items.slice(0,west.length).forEach(add);
 if(items.length>west.length)list.append(button('Показать ещё '+(items.length-west.length),e=>{
  e.currentTarget.remove();items.slice(west.length).forEach(add);
 }));
 ui.results.append(list);
}
function openScope(id){
 if(!id){ui.results.hidden=true;return;}
 const s=scopes.find(x=>x.id===id);if(!s)return;
 if(s.id==='models-and-methods'){
  swap('model');result([],s.question+' Открыта лаборатория: отдельные измерения, гипотезы и способы проверки.');return;
 }
 if(s.id==='measurements-and-sources'){
  swap('campaign');result([],s.question+' Открыты съёмки и опубликованные промеры.');return;
 }
 const ids=new Set(s.objectIds||[]);
 const slots=new Set(s.slots||[]);
 const rank=reg.objects.filter(o=>ids.has(o.id)||slots.has(o.slot)).sort((a,b)=>Number(ids.has(b.id))-Number(ids.has(a.id)));
 const covered=rank.length?rank.length+' записей в текущем реестре. Это не число всех объектов на плато.':'Записей в этом направлении пока нет. Это пробел реестра, а не наблюдение отсутствия.';
 result(rank,(s.question||s.title)+' '+covered);
}
function query(){
 if(!reg)return;
 const q=key(ui.search.value);
 if(!q){ui.results.hidden=true;return;}
 if(q.includes('радиатор')){
  result(west.map(object).filter(Boolean),'Полный контур «радиатора» не установлен. Ниже разные западные объекты, а не части доказанной единой выемки.');
  return;
 }
 const ts=q.split(' ');
 const ranked=reg.objects.map(o=>{
  const n=key(o.name),a=[...(aliases[o.id]||[]),o.id].map(key), hay=[n,...a].join(' ');
  return {o,n:a.includes(q)||n===q?3:n.startsWith(q)?2:ts.every(t=>hay.includes(t))?1:0};
 }).filter(x=>x.n).sort((a,b)=>b.n-a.n||a.o.name.localeCompare(b.o.name,'ru'));
 if(ranked.length){result(ranked.map(x=>x.o),'Подходящие места: '+ranked.length);return;}
 const dir=scopes.filter(s=>[s.title,...(s.aliases||[])].some(a=>key(a).includes(q)));
 if(dir.length===1){ui.scopes.value=dir[0].id;openScope(dir[0].id);return;}
 result([],'В текущем реестре совпадений нет. Это не доказывает, что объекта нет. Проверь название или выбери направление.');
}
ui.search.addEventListener('input',query);
ui.search.addEventListener('keydown',e=>{if(e.key==='Escape'){ui.results.hidden=true;return;}if(e.key==='Enter'){e.preventDefault();const bs=ui.results.querySelectorAll('button');if(bs.length===1)bs[0].click();else bs[0]?.focus();}});
ui.scopes.addEventListener('change',()=>{ui.search.value='';openScope(ui.scopes.value);});
function auHgPanel(id){
 const panel=$('human-auhg');
 if(id!=='KHUFU_W_RECTANGULAR_CUT'){panel?.remove();return;}
 if(panel)return;
 const d=el('details');d.id='human-auhg';d.className='human-disclosure';d.open=true;
 d.append(el('summary','Au–Hg · Золотая форма: что остаётся при смене наблюдения'));
 const paragraph=(title,body)=>{const p=el('p');p.append(el('strong',title+' '),document.createTextNode(body));d.append(p);};
 paragraph('Что видно.', 'В съёмке GDFS‑2016, Feature 50573, есть три точки западнее Хуфу: GDFS‑2016:003340–003342. Они занимают участок около 0,2 × 0,9 м в плане; это разброс точек, а не размеры выемки. На карте видны и другие отдельные вырубки, возможный канал и дренаж. Соседство видно; соединение не заснято.');
 paragraph('Чего не видно и почему.', 'Не измерено: полный край, поперечный профиль и непрерывность до других следов. Три точки из одной съёмки не дают независимой проверки. Название «прямоугольная» пришло из описания источника. Ни общего контура «радиатора», ни его назначения, ни присутствия Au–Hg эти данные не устанавливают.');
 paragraph('Что за гипотеза.', 'Ртутное разбавление в гипотезе Au–Hg меняет состав. В геометрии Гизы проверяем аналог, а не состав породы: исчезнет ли рисунок «выемка → край → соседний след», если изменить границу, ракурс или плотность данных? Сохранять стоит сам порядок связей, а не красивую точность обвода. «Золотая форма» не значит золотое сечение.');
 paragraph('Что может решить проверку.', 'До нового обмера фиксируем предполагаемый край и соседство. Сравниваем продольный и поперечный профили с независимой съёмкой, сводим их по общим реперам и оставляем один профиль вне построения. Контроль — отдельная вырубка или естественный уступ. Гипотезу не засчитываем, если ожидаемая непрерывность не видна там, где разрешение и покрытие достаточны, либо тот же рисунок получается на контроле. При плохом покрытии результат остаётся неизвестным.');
 paragraph('Как это связано с Унивёрсом.', 'Персей устойчивее Комы при определении бассейнов, но это ещё не одна и та же геометрия на двух масштабах. В спектре HD 222925 золото видно, а для ртути мешают шум и наложение линий. Ни слепой канал, ни сходство формы не доказывают противофазу или квазикристалл.');
 const links=el('p');[
  ['Увидеть три точки в 3D','?ear=50573'],
  ['Glen Dash Foundation: исходная съёмка','https://www.dashfoundation.org/Surveys-at-Giza.htm'],
  ['Проверить Канал в «Дельфине»','dolphin/archive.html'],
  ['Бассейны Ланиакеи','https://arxiv.org/html/2409.17261#Sx5.T1'],
  ['УФ-спектр HD 222925','https://arxiv.org/html/2205.03426#S4.SS2']
 ].forEach(([name,href],i)=>{if(i)links.append(document.createTextNode(' · '));const a=el('a',name);a.href=href;links.append(a);});
 d.append(links);ui.insight.append(d);
}
function render(){
 if(!reg||!window.GizaEvidence)return;
 const o=object(selected);const summary=o&&window.GizaEvidence.summarize(reg,selected);
 ui.insight.hidden=!summary;
 const live=latestChange;
 const changed=live?.changed.find(x=>x.objectId===selected);
 ui.indicator.textContent=changed?'Данные этого места изменились. Следующий шаг пересчитан.':live?'Обновлено: '+live.added.length+' новых объектов, '+live.changed.length+' изменились по данным источников.':'По данным текущего выпуска';
 ui.progress.textContent=reg.objects.length+' объектов · '+reg.relations.length+' связей. «Не измерено» не значит «не существует».';
 ui.actions.replaceChildren();
 auHgPanel(summary?o.id:null);
 if(!summary)return;
 ui.place.textContent=o.name;
 $('human-state').textContent=stateText[summary.state]||summary.state;
 $('human-summary').textContent=summary.summary+(west.includes(o.id)?' Полный контур «радиатора» не установлен.':'');
 $('human-next').textContent='Следующий шаг: '+summary.next;
 if(hasScene(o.id))ui.actions.append(button('Показать место',()=>go('spatial')));
 ui.actions.append(button('Связи',()=>go('relation')));
 if(hasPlan(o.id)||summary.counts.observations||reg.khufu_south_casing?.object===o.id)ui.actions.append(button('Промеры',()=>go('campaign')));
 const anchor=reg.plateau_control_anchors?.find(g=>g.object===o.id);
 const sourceId=reg.plateau_survey_features?.find(g=>g.object===o.id)?.source||
   (anchor&&(anchor.source||'GOODMAN_GPMP_MARKS'))||
   (reg.khufu_south_casing?.object===o.id&&reg.khufu_south_casing.source)||o.source;
 const src=reg.sources.find(s=>s.id===sourceId);
 const direct=o.evidence_url||src?.url;
 if(direct&&/^https:\/\//.test(direct)){const a=el('a','Источник');a.href=direct;a.target='_blank';a.rel='noopener noreferrer';ui.actions.append(a);}
}
for(const name of ['giza-relation-selection','giza-spatial-selection']){
 window.addEventListener(name,e=>{if(!mutating&&e.detail?.object!==selected&&object(e.detail?.object))select(e.detail.object,false);});
}
function syncScopes(){
 if(!reg||!scopeBase.length)return;
 const known=new Set(scopeBase.flatMap(s=>s.slots||[]));
 const more=(reg.slots||[]).filter(s=>!known.has(s.id)).map(s=>({id:'extra-'+s.id,title:s.label||s.id,question:'Направление добавлено в реестр.',slots:[s.id],objectIds:[],aliases:[]}));
 scopes=scopeBase.concat(more);
 const signature=scopes.map(s=>s.id+' '+s.title).join('|');if(signature===scopeSignature)return;
 scopeSignature=signature;
 const previous=ui.scopes.value;
 const first=ui.scopes.options[0];ui.scopes.replaceChildren(first);
 for(const s of scopes){const o=el('option',s.title);o.value=s.id;ui.scopes.append(o);}
 if(scopes.some(s=>s.id===previous))ui.scopes.value=previous;
}
function ingest(){
 const incoming=window.GIZA_LIVE_REGISTRY;
 if(!incoming||!window.GizaEvidence)return;
 if(reg&&reg!==incoming){latestChange=window.GizaEvidence.compare(reg,incoming);}
 reg=incoming;syncScopes();
 if(!initialized){
  initialized=true;
  const id=currentPlace();
  if(object(id))requestAnimationFrame(()=>select(id));
 }
 if(selected&&!object(selected)){selected=null;setPlace(null);}
 render();
 if(!ui.results.hidden&&ui.search.value)query();
}
window.addEventListener('giza-registry-update',ingest);ingest();
fetch(new URL('human-directions.json',location.href),{cache:'no-cache'}).then(x=>x.ok?x.json():Promise.reject()).then(data=>{
 if(!Array.isArray(data))return;
 scopeBase=data;syncScopes();
}).catch(()=>{ui.scopes.hidden=true;});
})();
;(()=>{
const stage=document.getElementById('view-spatial');
if(!stage||document.getElementById('universe-scroll'))return;
const host=document.createElement('section');
host.id='universe-scroll';host.setAttribute('aria-label','Продолжение 3D-атласа: наш участок Вселенной');
host.style.minWidth='0';host.style.margin='18px 0';
stage.after(host);
import('./universe-scroll.js').catch(()=>{
 const msg=document.createElement('p');msg.textContent='Не удалось открыть космический масштаб. Сцена Гизы доступна.';
 host.replaceChildren(msg);
});
})();
