(()=>{
'use strict';
const $=id=>document.getElementById(id), m=window.DolphinModel;
const c=$('space'),ctx=c.getContext('2d'),control=$('null-test');
const sliders=['x','y','z'].map(k=>$('axis-'+k));
const colours={minus:'#6fdfdf',plus:'#feb0ca'};
const cam={yaw:-.34,pitch:.42,zoom:1};
let w=0,h=0,k=1,drag=null;
const view=p=>{const [u,v,z]=m.projection(p,cam.yaw,cam.pitch),perspective=13/(13-z);return [w*.5+k*u*perspective,h*.47-k*v*perspective];};
function poly(points,stroke,width=1,dash=[]){
 ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();
 points.forEach((v,i)=>{const [x,y]=view(v);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.stroke();ctx.setLineDash([]);
}
function label(p,t,color,offset=[0,0]){
 const [x,y]=view(p);ctx.fillStyle=color;ctx.font='600 13px system-ui';ctx.textAlign='center';
 ctx.fillText(t,Math.min(w-42,Math.max(42,x+offset[0])),Math.min(h-45,Math.max(21,y+offset[1])));
}
function trace(side,a){const sign=side==='minus'?-1:1;return Array.from({length:145},(_,i)=>m.point(sign,i/144,a));}
function draw(){
 const bounds=c.getBoundingClientRect();w=bounds.width;h=bounds.height;
 const d=Math.min(2,window.devicePixelRatio||1);c.width=Math.round(w*d);c.height=Math.round(h*d);
 ctx.setTransform(d,0,0,d,0,0);
 k=Math.min(w/6.7,h/3.6)*cam.zoom;
 const fog=ctx.createRadialGradient(w*.5,h*.47,0,w*.5,h*.47,Math.max(w,h)*.61);
 fog.addColorStop(0,'#1b3040');fog.addColorStop(1,'#091824');ctx.fillStyle=fog;ctx.fillRect(0,0,w,h);
 for(let i=-6;i<=6;i++){const x=i*.5;poly([[x,-1.06,-1.58],[x,-1.06,1.58]],'#283f4d',1);}
 for(let i=-3;i<=3;i++){const z=i*.50;poly([[-3,-1.06,z],[3,-1.06,z]],'#283f4d',1);}
 poly([[-3,0,0],[3,0,0]],'#778d9e',1,[4,6]);poly([[0,-1.12,0],[0,1.25,0]],'#778d9e');poly([[0,0,-1.3],[0,0,1.3]],'#778d9e');
 label([2.85,0,0],'X','#aeccd2',[8,-12]);label([0,1.25,0],'Y','#aeccd2',[0,-7]);label([0,0,1.38],'Z','#aeccd2',[10,9]);
 const a=m.amplitudes(sliders.map(el=>Number(el.value)),!control.checked);
 for(const side of ['minus','plus']){
  c.dataset[side]=JSON.stringify(a[side]);
  if(!control.checked){
   poly(trace(side,[1,1,1]),side==='minus'?'#477279':'#7d6279',1,[4,5]);
   poly(trace(side,a[side]),colours[side],2.65);
   label([side==='minus'?-2.4:2.4,.95,0],side==='minus'?'Ветвь −':'Ветвь +',colours[side],[0,-3]);
  }
 }
 const [x,y]=view([0,0,0]);
 const halo=ctx.createRadialGradient(x,y,0,x,y,27);halo.addColorStop(0,'#ffcb71b7');halo.addColorStop(1,'#ffcb7100');ctx.fillStyle=halo;ctx.fillRect(x-28,y-28,56,56);
 ctx.beginPath();ctx.moveTo(x,y-9);ctx.lineTo(x+7,y);ctx.lineTo(x,y+9);ctx.lineTo(x-7,y);ctx.closePath();ctx.fillStyle='#ffdc96';ctx.fill();
 label([0,0,0],'Au–Hg','#ffdb93',[0,29]);
}
function update(){
 const angles=sliders.map(el=>Number(el.value));
 const a=m.amplitudes(angles,!control.checked);
 sliders.forEach((el,i)=>{$(el.id+'-value').textContent=angles[i]+'°';});
 const pretty=v=>new Intl.NumberFormat('ru',{signDisplay:'exceptZero',maximumFractionDigits:2}).format(v);
 a.plus.forEach((v,i)=>$('p'+i).textContent=pretty(v));a.minus.forEach((v,i)=>$('m'+i).textContent=pretty(v));
 const description=control.checked?'Сигнал отключён. Остаётся только точка отсчёта.':
  'Нулевой отклик на оси не означает, что ветвь исчезла.';
 if($('reading').textContent!==description)$('reading').textContent=description;
 document.querySelectorAll('[data-preset]').forEach(b=>b.setAttribute('aria-pressed',String((m.phases[b.dataset.preset]||[0,0,0]).every((v,i)=>v===angles[i]))));
 draw();
}
document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>{
 const preset=m.phases[b.dataset.preset]||[0,0,0];sliders.forEach((el,i)=>el.value=preset[i]);update();
});
for(const el of sliders)el.oninput=update;control.onchange=update;
const zoom=mul=>{cam.zoom=Math.min(3.2,Math.max(.5,cam.zoom*mul));draw();};
$('minus').onclick=()=>zoom(1/1.18);$('plus').onclick=()=>zoom(1.18);
const reset=()=>{Object.assign(cam,{yaw:-.34,pitch:.42,zoom:1});draw();};$('reset').onclick=reset;
const turn=(x,y)=>{cam.yaw+=x;cam.pitch=Math.min(1.45,Math.max(-1.45,cam.pitch+y));draw();};
c.addEventListener('keydown',e=>{const p={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[e.key];if(p){e.preventDefault();turn(...p);}else if(e.key==='Home'){e.preventDefault();reset();}});
c.addEventListener('pointerdown',e=>{if(drag||e.button!==0)return;c.setPointerCapture(e.pointerId);drag=e;});
c.addEventListener('pointermove',e=>{if(drag?.pointerId!==e.pointerId)return;turn((e.clientX-drag.clientX)*.013,(e.clientY-drag.clientY)*.012);drag=e;});
for(const name of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(name,e=>{if(drag?.pointerId===e.pointerId)drag=null;});
c.addEventListener('wheel',e=>{e.preventDefault();zoom(e.deltaY<0?1.13:1/1.13);},{passive:false});
new ResizeObserver(draw).observe(c);update();
})();
