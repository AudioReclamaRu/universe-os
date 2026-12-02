(()=>{
"use strict";
const $=id=>document.getElementById(id);
function make(tag,text){const e=document.createElement(tag);if(text)e.textContent=text;return e;}
function open(){
 const ref=$('giza-object-detail');
 if(!ref||!window.GizaEar)return;
 const panel=make('details');panel.id='giza-inner-ear';panel.className='human-disclosure';
 panel.append(make('summary','Внутреннее ухо · что стало видно другим способом'));
 const place=make('div');place.id='ear-place';place.setAttribute('aria-live','polite');
 const control=make('details');control.id='ear-control';
 control.append(make('summary','Проверка канала: куда делся отклик?'));
 control.append(make('p','Только синтетическая модель, не измерение Гизы. Выберите, как смотреть на две записи.'));
 const actions=make('div');actions.className='ear-actions';
 const out=make('output');out.id='ear-control-result';out.setAttribute('aria-live','polite');
 const wave=Array.from({length:64},(_,i)=>Math.cos(2*Math.PI*i/64));
 const channels=[wave,wave.map(v=>-v)];
 const coefficient=x=>x.reduce((t,v,i)=>t+v*wave[i],0)/wave.reduce((t,v)=>t+v*v,0);
 const signed=v=>v<0?'−'+Math.abs(Math.round(v)):'+'+Math.round(v);
 function add(label,fn){const b=make('button',label);b.type='button';b.addEventListener('click',fn);actions.append(b);}
 add('Сложить каналы',()=>{
  const sum=channels[0].map((v,i)=>v+channels[1][i]);
  out.textContent='Отклик в сумме: '+Math.round(coefficient(sum))+'. Это может быть погашение, а не отсутствие сигнала.';
 });
 add('Посмотреть раздельно',()=>{
  const [a,b]=channels.map(coefficient),del=channels[0].map((v,i)=>v-channels[1][i]);
  out.textContent='Отклики: '+signed(a)+' и '+signed(b)+'. Разность: '+signed(coefficient(del))+'. Этот контроль различает противофазу и нулевой сигнал.';
 });
 add('Нулевой контроль',()=>{
  const zero=wave.map(()=>0);
  out.textContent='Без сигнала: сумма 0 и разность '+Math.round(coefficient(zero))+'. Здесь смена канала не открывает отклик.';
 });
 control.append(actions,out);
 const methods=make('details');methods.id='ear-methods';
 methods.append(make('summary','Чему «ухо» учится у каждого направления'));
 const lessons=make('ul');methods.append(lessons);
 panel.append(place,control,methods);ref.after(panel);
 const label=(title,value)=>{const box=make('div');box.append(make('strong',title),make('p',value));return box;};
 function render(){
  const reg=window.GIZA_LIVE_REGISTRY;
  const objectId=new URLSearchParams(location.search).get('place')||$('giza-rel-object')?.value;
  const o=reg?.objects?.find(x=>x.id===objectId);
  place.replaceChildren();
  if(!o){place.append(make('p','Выберите место, чтобы сравнить способы наблюдения. Пока нет выбранной цели, а не данных о её отсутствии.'));return;}
  const a=window.GizaEar.probe(reg,o.id);
  place.append(make('h3',o.name));
  const spatialKey=['50573','casing'].find(k=>window.GizaEar.spatialSet(reg,k)?.object===o.id);
  if(spatialKey){
   const b=make('button','Увидеть сигнал в 3D');b.type='button';b.className='ear-jump';
   b.onclick=()=>window.dispatchEvent(new CustomEvent('giza-ear-locate',{detail:spatialKey}));place.append(b);
  }
  const channels=make('ul');
  for(const c of a.channels){
   const item=make('li');item.append(make('strong',c.label),make('span',' '+c.text));channels.append(item);
  }
  if(channels.children.length)place.append(channels);
  if(a.example)place.append(make('p',a.example));
  place.append(label('Что ещё не различаем',a.blind),label('Что проверить другим способом',a.next));
 }
 const queue=()=>queueMicrotask(render);
 for(const e of ['giza-registry-update','giza-relation-selection','giza-spatial-selection','popstate'])window.addEventListener(e,queue);
 $('giza-rel-object')?.addEventListener('change',queue);
 panel.addEventListener('toggle',()=>{if(panel.open)render();});
 // The outer atlas may update the URL before showing an object without a scene.
 $('human-entry')?.addEventListener('click',queue);
 new MutationObserver(queue).observe(ref,{childList:true});
 fetch(new URL('ear-methods.json',location.href),{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject()).then(rows=>{
  for(const x of Array.isArray(rows)?rows:[]){
   const li=make('li');li.append(make('strong',x.name),make('p',x.lesson),make('p',x.apply));
   if(x.gate)li.append(make('p',x.gate));lessons.append(li);
  }
 }).catch(()=>lessons.append(make('li','Не удалось загрузить список методов. Это не отсутствие методов.')));
 render();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',open,{once:true});else open();
})();
