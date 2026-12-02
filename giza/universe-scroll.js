const host=document.getElementById('universe-scroll');
if(!host)throw Error('UNIVERSE_MOUNT');
const root=host.attachShadow({mode:'open'});
root.innerHTML="<style>\n:host{color-scheme:dark;--bg:#091216;--line:#314346;--panel:#111f24;--ink:#eef4ee;--muted:#a8bbb7;--mint:#9aefdc;--amber:#f6cb90;--pink:#c9b9ff}*{box-sizing:border-box}:host{display:block;margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,sans-serif}main{max-width:1550px;margin:auto;padding:clamp(12px,3vw,44px)}a{color:var(--mint)}small,.muted{color:var(--muted)}h1,h2,h3,p{margin:0 0 .6rem}h1{font-size:clamp(1.9rem,4vw,3.8rem);line-height:1.04;letter-spacing:-.05em}.eyebrow{letter-spacing:.18em;color:var(--mint);font-size:.77rem}header{margin-bottom:20px}.tools,.legend{display:flex;gap:.45rem;align-items:center;flex-wrap:wrap;margin-bottom:10px}.legend{gap:1rem;font-size:.81rem;margin:10px 0}.mint{color:var(--mint)}.amber{color:var(--amber)}.pink{color:var(--pink)}button,input{font:inherit;border:1px solid var(--line);border-radius:8px;color:var(--ink);background:#152629;min-height:42px;padding:6px 10px}button:hover,button[aria-pressed=true]{border-color:var(--mint);color:var(--mint)}:focus-visible{outline:2px solid var(--amber);outline-offset:2px}input{width:min(235px,100%)}.layout{display:grid;grid-template-columns:minmax(0,1fr) minmax(255px,330px);gap:14px}.scene,aside,details{border:1px solid var(--line);border-radius:12px;background:var(--panel)}.scene{min-width:0;overflow:hidden}canvas{display:block;width:100%;height:clamp(320px,64vh,720px);background:#081619;touch-action:none;cursor:grab}canvas:active{cursor:grabbing}.scene .legend,.scene .tools{padding:0 10px}.legend .muted{margin-left:auto}aside{padding:14px;min-width:0}aside h2{color:var(--mint);font-size:.8rem;letter-spacing:.14em;text-transform:uppercase}aside p,aside li{font-size:.9rem;overflow-wrap:anywhere}dl{display:grid;grid-template-columns:auto 1fr;gap:4px 8px;font-size:.86rem}dd{margin:0}dt{color:var(--muted)}ul{padding-left:19px}details{margin-top:12px;padding:10px 14px}summary{cursor:pointer;color:var(--mint)}[hidden]{display:none!important}#basin-card{margin:.8rem 0;padding:.65rem;border:1px solid var(--line);border-radius:8px}#basin-card ul{margin:.35rem 0}.hint{padding:0 10px;font-size:.78rem}#relations button,#quick button,#card button{margin:3px 4px 3px 0}#status{min-height:1.5em;color:var(--amber);font-size:.85rem}@media(max-width:850px){.layout{grid-template-columns:1fr}canvas{height:clamp(315px,52vh,500px)}}\n\nmain{padding:10px 0;max-width:none}.layout{grid-template-columns:minmax(0,1fr) minmax(255px,330px)}@media(max-width:850px){.layout{grid-template-columns:1fr}}\n#route{margin:0 0 1.25rem;border:1px solid var(--line);border-radius:12px;padding:12px;background:#0a1a1e}\n#route ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;list-style:none;padding:0;margin:0}\n#route li{padding:7px;border-top:2px solid #6f9d94;color:#ddf0e9}#route a{font-size:.87rem}\n#route li small{display:block}#route em{display:block;color:var(--muted);font-size:.81rem;font-style:normal}#scroll-note{margin-top:7px}\n#coverage-card{padding:10px 0;border-bottom:1px solid var(--line);margin:0 0 .7rem}#coverage-tools label{color:var(--muted);max-width:100%;font-size:.85rem}#coverage-tools select{background:#152629;color:var(--ink);font:inherit;border:1px solid var(--line);border-radius:8px;max-width:100%;min-height:40px;padding:4px}#coverage-card table{text-align:left;font-size:.81rem}#coverage-card th,#coverage-card td{padding:.1rem .5rem}#coverage-legend{line-height:1.75}#coverage-card summary{font-size:.83rem}</style><main><section id=\"route\" aria-label=\"Шкала наблюдения\"><p class=\"eyebrow\">ГИЗА → НАШ УЧАСТОК ВСЕЛЕННОЙ</p><ol>\n<li>Гиза<small>метры · сетка GPMP</small></li><li>Земля<small>тысячи километров</small></li><li>Солнечная система<small>астрономические единицы</small></li><li>Млечный Путь<small>тысячи световых лет</small></li><li>Соседние галактики<small>мегапарсеки · Cosmicflows</small></li></ol><em id=\"scroll-note\">Промежуточные названия показывают смену масштаба, а не заполненную карту: у Гизы и галактик разные системы координат. Прокрути дальше, не покидая атлас.</em></section><header><p class=\"eyebrow\">COSMICFLOWS‑4 · МАСШТАБ ГАЛАКТИК</p><h2 style=\"font-size:clamp(1.7rem,4vw,2.7rem)\">Наш участок Вселенной</h2><p class=\"muted\">От Млечного Пути к Деве, Персею и Коме. Поверни карту или выбери точку, чтобы увидеть, что наблюдали и что только восстановили по данным.</p></header>\n<nav class=\"tools\" aria-label=\"Масштаб карты\"><button data-radius=\"25\">Местный объём</button><button data-radius=\"110\">Ланиакея и соседи</button><button data-radius=\"250\">250 Мпк</button><button id=\"invert-coverage\" aria-pressed=\"true\" aria-controls=\"coverage-tools coverage-card\">Инверсия информативности</button><button id=\"back-giza\">К выемке Хуфу</button><button id=\"all\" data-radius=\"all\">Весь каталог</button><input id=\"find\" placeholder=\"M87, PGC 2557, Aquila\" aria-label=\"Поиск по названию или PGC\"><button id=\"search\">Найти</button></nav>\n<div id=\"coverage-tools\" class=\"tools\"><label>Слой расстояний <select id=\"coverage-shell\" aria-label=\"Слой расстояний\"></select></label><label>Сектор <select id=\"coverage-cells\" aria-label=\"Сектор неба\"></select></label></div><p id=\"status\" role=\"status\">Загружаю каталог…</p>\n<div class=\"layout\"><section class=\"scene\" aria-label=\"3D-карта\">\n<canvas id=\"sky\" tabindex=\"0\" aria-label=\"Вращаемая трёхмерная карта галактик, реперов и минимумов плотности\" aria-describedby=\"hint\"></canvas>\n<div class=\"legend\"><span id=\"observation-legend\" hidden><span class=\"mint\">● Галактики CF4</span> · <span class=\"amber\">◆ Реперы</span> · <span class=\"pink\">◇ Минимумы CF3</span></span><span id=\"coverage-legend\"><span class=\"amber\">■ 0 записей</span> · <span style=\"color:#bec6a7\">■ ниже медианы</span> · <span class=\"pink\">■ большие ошибки дистанции</span> · <span class=\"mint\">□ остальное</span> · <span class=\"pink\">◇ минимум CF3</span></span><span class=\"muted\" id=\"count\"></span></div>\n<div class=\"tools\"><button id=\"home\">К нам</button><button id=\"ortho\">Вид сверху</button><button id=\"minus\" aria-label=\"Уменьшить\">−</button><button id=\"plus\" aria-label=\"Увеличить\">+</button><button id=\"pan\" aria-pressed=\"false\">Сдвиг</button><button id=\"void\" aria-pressed=\"true\">Пустоты</button><button id=\"basin\" hidden aria-pressed=\"false\">Бассейны притяжения</button><button id=\"rel\" hidden aria-pressed=\"false\">Связи</button></div>\n<p class=\"hint muted\" id=\"hint\">Перетаскивание: вращение. Shift или кнопка «Сдвиг»: перемещение. Обычная прокрутка ведёт по атласу; зум: Ctrl + колесо или +/−. Стрелки работают, когда карта в фокусе.</p>\n</section>\n<aside aria-label=\"Паспорт точки\"><section id=\"coverage-card\" aria-label=\"Пробелы данных\"></section><div id=\"card\"></div><section id=\"basin-card\" hidden aria-label=\"Бассейны притяжения\"></section><h2>Быстрые реперы</h2><div id=\"quick\"></div><h2 style=\"margin-top:12px\">Relation Skeleton</h2><div id=\"relations\"><p>Включи «Связи», чтобы увидеть опубликованные соответствия.</p></div></aside></div>\n<details><summary>Как построена карта и что здесь идеализировано</summary><p>Инверсия показывает 144 равных по телесному углу сектора отдельно для каждого слоя расстояний. Счётчик использует центральную оценку расстояния, а не распределяет ошибки между слоями. Это число записей в каталоге, не оценка полноты, плотности вещества или «тёмной материи». Сектора сравниваются внутри слоя, не между разными объёмами. <a href=\"https://doi.org/10.1051/0004-6361/202556645\">Как устроен охват Cosmicflows‑4</a>.</p><p>Координаты SGX, SGY и SGZ получены из направлений на галактики и дистанций по модулям расстояний. На всей сцене используется одна евклидова схема без деформации осей; это не точные сопутствующие расстояния в космологической модели. Пунктир показывает только документированную связь реперов, не действительный изгиб нити и не траекторию. Дистанционные выборки 25, 110 и 250 Мпк не обозначают границы структур.</p><p>Ромб пустоты — минимум реконструированной плотности CF3, не граница и не прямое измерение. Зазор между точками может быть следствием отбора каталога, не пустотой. Примечания о чёрных дырах относятся к выбранным галактикам; у остальных это свойство не проверялось. Временная фаза и её связь с пустотами здесь не измерялись.</p><p><a href=\"https://doi.org/10.3847/1538-4357/ac94d8\">Tully et al. (2023), CF4, табл. 2</a> · <a href=\"https://edd.cosmicflows.net/catalog/kallcf4\">Extragalactic Distance Database</a> · <a href=\"https://biswajit1999.github.io/cosmic-expansion-lab/data/catalogs/cf4.csv\">Нормализованная копия исходной таблицы</a> · <a href=\"https://arxiv.org/abs/1905.08329\">Tully et al. (2019), CF3, табл. 1</a></p></details>\n<details><summary>За пределами сцены</summary><p>Эта карта не покрывает всю Вселенную. Другие масштабы нельзя достроить из CF4: <a href=\"https://www.esa.int/Science_Exploration/Space_Science/Gaia\">Млечный Путь: Gaia</a> · <a href=\"https://data.desi.lbl.gov/doc/releases/dr1/\">Дальние галактики: DESI DR1</a>. Эти каталоги пока не внесены в сцену.</p></details>\n</main>";
'use strict';
const $=s=>root.querySelector(s), $all=s=>[...root.querySelectorAll(s)], cv=$('#sky'), ctx=cv.getContext('2d',{alpha:false});
const num=(n,k=1)=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:k}), rad=Math.PI/180;
const anchors={
2557:['Андромеда · M31','Одна из главных галактик Местной группы. Есть динамические свидетельства центральной чёрной дыры. Минимум Andromeda−2.3 не совпадает с галактикой.','https://ned.ipac.caltech.edu/level5/Kormendy/Kormendy_contents.html'],
41361:['Дева · M87','Галактика в центре скопления Девы; EHT наблюдал окрестность её чёрной дыры.','https://doi.org/10.3847/2041-8213/ab0ec7'],
12429:['Персей · NGC 1275','Галактика в центре скопления Персея; ALMA измерила движение газа у её центрального объекта.','https://hub.hku.hk/handle/10722/279999'],
44715:['Кома · NGC 4889','Динамическое измерение центральной чёрной дыры. Не совпадает с одноимённой областью низкой плотности Leo−5.2.','https://arxiv.org/abs/1112.1078'],
13418:['Печь · NGC 1399','Главная галактика скопления Печи; чёрная дыра оценена по движениям звёзд.','https://arxiv.org/abs/0709.0585'],
12651:['Печь A · NGC 1316','Группа на окраине основного скопления; чёрная дыра измерена независимо.','https://arxiv.org/abs/0809.0696'],
39600:['NGC 4258 · M106','Расстояние и чёрная дыра по движению водяных мазеров.','https://arxiv.org/abs/1908.05625'],
29265:['NGC 3115','Близкая линзовидная галактика с динамическим измерением центральной чёрной дыры.','https://ned.ipac.caltech.edu/level5/Kormendy/Kormendy_contents.html']};
const groups={Local:'Местная пустота',Hercules:'Геркулес',Sculptor:'Скульптор',Eridanus:'Эридан',Other:'Другие пустоты'};
const rawLinks=[
 ['p41361','p12429','Дева → Персей: часть нити Центавр — Дева — Персей–Рыбы.','https://arxiv.org/abs/1706.03413',true],
 ['p13418','p12651','Печь → Печь A: нить 19 между основным скоплением и группой.','https://doi.org/10.1051/0004-6361/202450815',true],
 ['p44715','vLeo-5.2; Coma','Кома ≠ Leo−5.2: сходство меток не даёт совпадения в пространстве.','https://arxiv.org/abs/1905.08329',false],
 ['p2557','vAndromeda-2.3','Андромеда ≠ Andromeda−2.3: галактика и минимум плотности не совпадают.','https://arxiv.org/abs/1905.08329',false]];
const basinRows={
 home:['Млечный Путь',[['Шепли',48,58],['Змееносец / Ланиакея',38,39],['Южная Стена',1,1],['Другие',12,2]]],
 p44715:['Скопление Кома',[['Шепли',35,40],['Геркулес',33,33],['Великая стена CfA',23,25],['Другие',11,2]]],
 p12429:['Скопление Персея',[['Персей',92,92],['Другие',8,8]]]
};
const degreesToSG=(l,b,d)=>{
 const lg=l*rad,bg=b*rad,xx=Math.cos(bg)*Math.cos(lg),yy=Math.cos(bg)*Math.sin(lg),zz=Math.sin(bg);
 return {x:d*(-.7357425748*xx+.6772612964*yy),y:d*(-.0745537784*xx-.0809914713*yy+.9939225904*zz),z:d*(.6731453021*xx+.7312711658*yy+.1100812622*zz)};
};
const N1161=(()=>{const ra=45.309048*rad,dec=44.897410*rad,v=[Math.cos(dec)*Math.cos(ra),Math.cos(dec)*Math.sin(ra),Math.sin(dec)];const [x,y,z]=[[-.0548755604,-.8734370902,-.4838350155],[.4941094279,-.4448296300,.7469822445],[-.8676661490,-.1980763734,.4559837762]].map(r=>r.reduce((s,n,i)=>s+n*v[i],0));return {id:'ngc1161',name:'NGC 1161 · косвенная оценка',kind:'ref',d:25.9,...degreesToSG(Math.atan2(y,x)/rad,Math.asin(z)/rad,25.9)};})();
const MW={id:'home',name:'Млечный Путь · наблюдатель',x:0,y:0,z:0,d:0,kind:'home'};
let byGroup=new Map(),points=[],voids=[],lookup=new Map([['home',MW]]), marks=[], radius=110,full=0,selected=MW,center=MW,yaw=-0.28,pitch=-0.57,zoom=1,tx=0,ty=0,w=0,h=0,visible=0,need=false,pick=[], ready=false;
const canvasLabels=()=>zoom>1.3||radius<=110;
const on=(s,fn)=>$(s).addEventListener('click',fn);
const safe=val=>String(val).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const coords=p=>[p.x,p.y,p.z].map(x=>num(x,2)).join('; ');
function card(){
 const p=selected, out=$('#card');
 const sg='<dt>SGX; SGY; SGZ</dt><dd>'+coords(p)+' Мпк</dd>';
 let content='';
 if(p.kind==='home') content='<p>Начало наблюдательной системы, не центр Вселенной.</p><dl>'+sg+'</dl>';
 if(p.kind==='void') content='<p><b>Реконструкция CF3.</b> Минимум плотности, не граница пустоты.</p><dl><dt>Область</dt><dd>'+groups[p.group]+'</dd>'+sg+'<dt>Расстояние по карте</dt><dd>≈ '+num(p.d,0)+' Мпк</dd><dt>Контраст модели</dt><dd>'+num(p.delta,2)+'</dd></dl><a href="https://arxiv.org/pdf/1905.08329#page=12">Таблица минимумов CF3</a>';
 if(p.kind==='ref') content='<p><b>Вне CF4.</b> Filho и соавторы сообщают широкую Hα. Масса центрального объекта ≈ 5,6 × 10⁸ M☉ получена по связи с дисперсией скоростей звёзд: это косвенная оценка, а не прямое измерение массы.</p><dl>'+sg+'<dt>Принятая дистанция</dt><dd>25,9 Мпк (Filho; ошибка не задана)</dd></dl><a href="https://arxiv.org/pdf/astro-ph/0401593#page=14">Filho et al., табл. 4</a> · <a href="https://simbad.cds.unistra.fr/simbad/sim-id?Ident=NGC1161">Координаты SIMBAD</a>';
 if(p.kind==='gal'){
  const a=anchors[p.pgc],methods=['SN Ia','Талли–Фишер','Фундаментальная плоскость','SBF','SN II','TRGB','Цефеиды','Мазеры'].filter((_,j)=>p.mask&(1<<j));
  content='<p><b>Каталог CF4.</b> '+(a?safe(a[1]):'Дистанционные наблюдения. Другие свойства не проверены.')+'</p><dl><dt>PGC / группа</dt><dd>'+p.pgc+' / '+(p.group||'нет записи')+'</dd><dt>RA; Dec (J2000)</dt><dd>'+num(p.ra,4)+'°; '+num(p.dec,4)+'°</dd>'+sg+'<dt>Дистанция по модулю</dt><dd>'+num(p.d,2)+' Мпк</dd><dt>Интервал по μ ± σ</dt><dd>'+num(10**((p.mu-p.sigma-25)/5),2)+'–'+num(10**((p.mu+p.sigma-25)/5),2)+' Мпк</dd><dt>Модуль μ ± σ</dt><dd>'+num(p.mu,3)+' ± '+num(p.sigma,3)+'</dd><dt>V в системе CMB</dt><dd>'+num(p.vel,0)+' км/с</dd><dt>Доступные методы</dt><dd>'+(methods.join(', ')||'не указано')+'</dd></dl><a href="https://edd.cosmicflows.net/catalog/kallcf4">Каталог</a>'+(a?' · <a href="'+a[2]+'">Наблюдение объекта</a>':'');
 }
 out.innerHTML='<h2>Наблюдения</h2><h3>'+safe(p.name)+'</h3>'+content;
 if(p.kind==='gal'&&p.group&&byGroup.get(p.group)?.length>1){const ds=document.createElement('details');const sum=document.createElement('summary');const list=byGroup.get(p.group);sum.textContent='Группа в CF4: '+list.length+' галактик';ds.append(sum);ds.addEventListener('toggle',()=>{if(!ds.open||ds.childElementCount>1)return;for(const m of list){const b=document.createElement('button');b.textContent=m.name;b.onclick=()=>select(m,true);ds.append(b);}});out.append(ds);}
}
function basinCard(){
 const box=$('#basin-card');box.hidden=$('#basin').getAttribute('aria-pressed')!=='true';
 if(box.hidden)return;
 const row=basinRows[selected.id];
 box.innerHTML='<h2>Бассейны · реконструкция CF4</h2>';
 if(!row){box.insertAdjacentHTML('beforeend','<p>В этой таблице принадлежность точки не оценена; положение не меняется. Статус: не оценено. Это не ноль и не отсутствие бассейна.</p>');return;}
 box.insertAdjacentHTML('beforeend','<p><b>'+row[0]+'</b>. Оценка для места или скопления, не для чёрной дыры.</p><ul>'+row[1].map(([n,a,b])=>'<li>'+n+' '+a+'%'+(a===b?'':' (визуальная группировка: '+b+'%)')+'</li>').join('')+'</ul><p class="muted">Основные значения — автоматическая группировка. Проценты округлены. Координаты галактик не сдвигаются.</p><a href="https://arxiv.org/html/2409.17261#Sx5.T1">Valade et al., расширенная таблица 1</a>');
}
const sectorCols=12,sectorBands=12,sectorCount=sectorCols*sectorBands;
const shellEdges=[0,25,50,80,110,160,250,400,Infinity];
let invert=true, shellIndex=3, sectorIndex=0, shells=[],coverageTotal=0, observationPick=[];
const normal360=x=>((x%360)+360)%360;
const latitudeEdge=i=>Math.asin(-1+2*i/sectorBands)/rad;
const sectorName=i=>{
 const k=i%sectorCols,j=Math.floor(i/sectorCols);
 return 'ℓ '+(k*30)+'–'+((k+1)*30)+'° · b '+num(latitudeEdge(j),1)+'…'+num(latitudeEdge(j+1),1)+'°';
};
const shellName=i=>Number.isFinite(shellEdges[i+1])?shellEdges[i]+'–'+shellEdges[i+1]+' Мпк':'От '+shellEdges[i]+' Мпк';
function makeCoverage(){
 shells=shellEdges.slice(0,-1).map((lo,i)=>({lo,hi:shellEdges[i+1],cells:Array.from({length:sectorCount},()=>({n:0,wide:0,m:0})),n:0,median:0,empty:0}));
 coverageTotal=0;
 for(const p of points){
  const i=shellEdges.findIndex((x,j)=>j>0&&p.d<x)-1;if(i<0)continue;
  const k=Math.min(sectorCols-1,Math.floor(normal360(p.l)/30));
  const j=Math.max(0,Math.min(sectorBands-1,Math.floor((Math.sin(p.b*rad)+1)*sectorBands/2)));
  const s=shells[i],c=s.cells[j*sectorCols+k];s.n++;c.n++;coverageTotal++;if(p.sigma>=.4)c.wide++;c.m|=p.mask;
 }
 if(coverageTotal!==points.length)throw Error('CF4_COVERAGE_PARTITION');
 for(const s of shells){const ns=s.cells.map(c=>c.n).sort((a,b)=>a-b);s.median=(ns[71]+ns[72])/2;s.empty=ns.filter(n=>!n).length;}
 const sel=$('#coverage-shell');shells.forEach((s,i)=>sel.add(new Option(shellName(i),i)));
}
function coverageControls(){
 $('#invert-coverage').setAttribute('aria-pressed',String(invert));$('#coverage-tools').hidden=!invert;$('#coverage-card').hidden=!invert;
 $('#basin').hidden=invert;$('#rel').hidden=invert;$('#basin-card').hidden=invert||$('#basin').getAttribute('aria-pressed')!=='true';$('#coverage-legend').hidden=!invert;$('#observation-legend').hidden=invert;
 if(!invert||!shells.length)return;
 const s=shells[shellIndex], sel=$('#coverage-cells');sel.replaceChildren();
 sel.dataset.sectors=String(sectorCount);sel.dataset.rows=String(s.n);sel.dataset.partitionTotal=String(coverageTotal);
 s.cells.forEach((c,i)=>{const o=new Option(sectorName(i)+' · '+num(c.n,0),i);o.dataset.rows=String(c.n);sel.add(o);});
 $('#coverage-shell').value=String(shellIndex);sel.value=String(sectorIndex);coverageCard();
}
function coverageCard(){
 if(!invert||!shells.length)return;
 const s=shells[shellIndex],c=s.cells[sectorIndex];
 const indicators=['SN Ia','Талли–Фишер','Фундаментальная плоскость','SBF','SN II','TRGB','Цефеиды','Мазеры'].filter((_,j)=>c.m&(1<<j));
 const list=shells.map((o,i)=>'<tr><th scope="row">'+shellName(i)+'</th><td>'+num(o.cells[sectorIndex].n,0)+'</td></tr>').join('');
 const effect=!c.n?'Проверить этот сектор независимым каталогом с известным охватом. До этого причина пробела неизвестна.':c.wide>c.n/2?'Искать независимые оценки расстояния: направления известны, глубина у большинства записей менее определённа.':'Для вывода о физической пустоте всё равно нужен каталог с известной полнотой.';
 $('#coverage-card').innerHTML='<h2>Что карта не знает</h2><h3>'+shellName(shellIndex)+'</h3><p>'+sectorName(sectorIndex)+'</p><p><strong>'+num(c.n,0)+' галактик с оценённой дистанцией</strong> · медиана в этом слое: '+num(s.median,1)+' на сектор.</p><p>Неопределённость дистанции: '+(c.n?c.wide+' из '+c.n+' имеют σ модуля ≥ 0,4 зв. вел.':'Не оценена: нет записей.')+'</p>'+(indicators.length?'<p>Методы в секторе: '+indicators.join(', ')+'.</p>':'')+'<p>'+effect+'</p><p class="muted">0 записей не доказывает пустоту. Покрытие обзоров, пыль и настоящая структура могут дать похожий рисунок.</p><details><summary>То же направление на других дистанциях</summary><table><thead><tr><th>Расстояние</th><th>Записи CF4</th></tr></thead><tbody>'+list+'</tbody></table></details>';
}
function setInvert(use){invert=use;coverageControls();if(use){center=MW;tx=ty=0;zoom=1;}schedule();}
function setShell(i){shellIndex=i;coverageControls();center=MW;tx=ty=0;zoom=1;schedule();}
function setSector(i){sectorIndex=i;$('#coverage-cells').value=String(i);coverageCard();schedule();}
function paintCoverage(P){
 const s=shells[shellIndex],r=Number.isFinite(s.hi)?Math.cbrt((s.lo**3+s.hi**3)/2):s.lo*1.25;
 const pts=s.cells.map((c,i)=>{
  const k=i%sectorCols,j=Math.floor(i/sectorCols),l0=k*30,b0=-1+2*j/sectorBands,b1=b0+2/sectorBands;
  const corners=[[l0,b0],[l0+30,b0],[l0+30,b1],[l0,b1]].map(([l,u])=>P(degreesToSG(l,Math.asin(Math.max(-1,Math.min(1,u)))/rad,r)));
  const middle=P(degreesToSG(l0+15,Math.asin((b0+b1)/2)/rad,r));
  return {c,i,corners,middle};
 }).sort((a,b)=>a.middle[2]-b.middle[2]);
 observationPick=[];
 for(const a of pts){
  const {c,i,corners,middle:[x,y,z]}=a, behind=z<0;
  const low=c.n>0&&c.n<s.median, target=i===sectorIndex;
  ctx.beginPath();corners.forEach(([u,v],j)=>j?ctx.lineTo(u,v):ctx.moveTo(u,v));ctx.closePath();
  const wide=c.n>0&&c.wide*2>c.n;
  ctx.fillStyle=target?'#f7dca078':c.n===0?(behind?'#f5cb8226':'#f5cb8278'):low?(behind?'#aab89b12':'#aab89b48'):wide?(behind?'#be9eff12':'#be9eff38'):(behind?'#80cfb308':'#80cfb312');ctx.fill();
  ctx.strokeStyle=target?'#fff5ce':c.n===0?'#f5cb8298':wide?'#be9eff66':'#66898978';ctx.lineWidth=target?2:0.65;ctx.stroke();
  if(!behind&&(target||c.n===0)){ctx.fillStyle=target?'#ffffff':'#fde8bb';ctx.font=(target?'bold 13px':'11px')+' system-ui';ctx.fillText(String(c.n),x-3,y+3);}
  observationPick.push({i,corners});
 }
 if($('#void').getAttribute('aria-pressed')==='true'){
  for(const p of voids){if(p.d<s.lo||p.d>=s.hi)continue;const [x,y]=P(p);ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+5,y);ctx.lineTo(x,y+5);ctx.lineTo(x-5,y);ctx.closePath();ctx.fillStyle='#182331';ctx.fill();ctx.strokeStyle='#d5c6ff';ctx.lineWidth=1.5;ctx.stroke();}
 }
 $('#count').textContent= shellName(shellIndex)+' · '+s.empty+' из '+sectorCount+' секторов без записей · '+num(s.n,0)+' / '+num(points.length,0)+' галактик';
}
function sectorAt(x,y){
 for(let p=observationPick.length-1;p>=0;p--){
  const {i,corners}=observationPick[p];let inside=false;
  for(let a=0,b=corners.length-1;a<corners.length;b=a++){
   const [u,v]=corners[a],[w,z]=corners[b];
   if((v>y)!==(z>y)&&x<(w-u)*(y-v)/(z-v)+u)inside=!inside;
  }
  if(inside)return i;
 }
}

function schedule(){if(!need){need=true;requestAnimationFrame(draw);}}
function resize(){const dp=Math.min(devicePixelRatio||1,2),b=cv.getBoundingClientRect();w=b.width;h=b.height;cv.width=Math.round(w*dp);cv.height=Math.round(h*dp);ctx.setTransform(dp,0,0,dp,0,0);schedule()}
function draw(){
 need=false;if(!w||!ready)return;const displayRadius=invert&&shells.length?(Number.isFinite(shells[shellIndex].hi)?shells[shellIndex].hi:shells[shellIndex].lo*1.5):radius;const s=Math.min(w,h)*.47*zoom/displayRadius,a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(pitch),d=Math.sin(pitch);
 const pr=(x,y,z)=>{x-=center.x;y-=center.y;z-=center.z;const u=x*a-y*b,v=x*b+y*a;return [w/2+tx+u*s,h/2+ty-(v*c-z*d)*s,v*d+z*c];};
 const P=p=>pr(p.x,p.y,p.z), inside=p=>p===selected||p.d<=radius;
 const seg=(u,v)=>{ctx.moveTo(u[0],u[1]);ctx.lineTo(v[0],v[1])};
 ctx.fillStyle='#081619';ctx.fillRect(0,0,w,h);
 const grid=displayRadius<=25?5:displayRadius<=110?25:displayRadius<=250?50:Math.ceil(displayRadius/250)*50, range=Math.min(12,Math.ceil(displayRadius/grid)),g=range*grid;
 ctx.strokeStyle='#213737';ctx.lineWidth=.75;ctx.beginPath();
 for(let i=-range;i<=range;i++){seg(pr(-g,grid*i,0),pr(g,grid*i,0));seg(pr(grid*i,-g,0),pr(grid*i,g,0));}ctx.stroke();
 ctx.font='11px system-ui';ctx.fillStyle='#9caeb0';ctx.fillText('Сетка SGX/SGY · '+num(grid,0)+' Мпк',12,h-14);
 for(const [name,q,col] of [['X',pr(g,0,0),'#eaa4ad'],['Y',pr(0,g,0),'#a4e1b4'],['Z',pr(0,0,g),'#aacaff']]){
  ctx.beginPath();seg(P(MW),q);ctx.strokeStyle=col+'80';ctx.stroke();ctx.fillStyle=col;ctx.fillText('SG'+name,Math.max(4,Math.min(w-32,q[0])),Math.max(15,Math.min(h-25,q[1])));}
 if(invert){paintCoverage(P);return;}
 pick=[];visible=0;ctx.fillStyle=radius<=110?'#8ddfc2b0':'#81d6b180';
 const size=points.length>10000&&radius>250?1.35:1.85;
 for(const p of points){if(!inside(p))continue;visible++;const [x,y]=P(p);if(x<0||y<0||x>w||y>h)continue;ctx.fillRect(x,y,size,size);pick.push([x,y,p,0]);}
 if($('#rel').getAttribute('aria-pressed')==='true'){
  ctx.setLineDash([6,6]);ctx.strokeStyle='#f6cb90aa';ctx.beginPath();for(const [a,b,,,drawEdge] of rawLinks){const u=lookup.get(a),v=lookup.get(b);if(drawEdge&&u&&v&&inside(u)&&inside(v))seg(P(u),P(v));}ctx.stroke();ctx.setLineDash([]);
 }
 for(const p of [...marks,...($('#void').getAttribute('aria-pressed')==='true'?voids:[]),MW,selected]){
  if(!inside(p))continue;const [x,y]=P(p);if(x<0||y<0||x>w||y>h)continue;const z=p===selected?7:4, col=p.kind==='void'?'#c9b9ff':p.kind==='home'?'#efefdd':'#f6cb90';
  ctx.beginPath();ctx.moveTo(x,y-z);ctx.lineTo(x+z,y);ctx.lineTo(x,y+z);ctx.lineTo(x-z,y);ctx.closePath();ctx.strokeStyle=col;ctx.lineWidth=p===selected?2:1.3;ctx.stroke();pick.push([x,y,p,1]);
  if(p===selected||p===MW||(canvasLabels()&&p.kind!=='void')){const name=p===MW?'Мы':p.name;ctx.font=(p===selected?'600 13':'11')+'px system-ui';ctx.strokeStyle='#081619';ctx.lineWidth=3;let xx=Math.min(x+8,w-ctx.measureText(name).width-5),yy=Math.max(15,y-4);ctx.strokeText(name,xx,yy);ctx.fillStyle=col;ctx.fillText(name,xx,yy);}
 }
 $('#count').textContent=num(visible,0)+' / '+num(points.length,0)+' галактик';
}
function select(p,focus){if(invert&&ready)setInvert(false);selected=p;if(focus){center=p;tx=ty=0;if(p.d>radius)setRadius(Math.min(full,Math.max(110,Math.ceil(p.d/25)*25)),false);}card();basinCard();schedule();}
function setRadius(r,reset=true){radius=r==='all'?full:Number(r);if(reset){center=MW;zoom=1;tx=ty=0;if(selected.d>radius)select(MW,false);}
 $all('[data-radius]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.radius===String(r))));schedule();}
function rotate(z){zoom=Math.max(.35,Math.min(48,zoom*z));schedule();}
function norm(s){return s.toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/gi,'');}
function search(){const q=norm($('#find').value.trim());if(!q)return;const id=q.match(/^(?:pgc)?([0-9]+)$/), key=id&&lookup.get('p'+Number(id[1]));
 const p=key||[...marks,...voids,MW].find(p=>norm(p.name).includes(q));if(p)select(p,true);$('#status').textContent=p?'Выбрано: '+p.name:'Нет совпадения. Попробуй номер PGC или имя репера.';}
for(const x of $all('[data-radius]'))x.onclick=()=>{if(invert)setInvert(false);setRadius(x.dataset.radius);};
on('#back-giza',()=>{const cut=new URL(location.href);cut.searchParams.set('place','KHUFU_W_RECTANGULAR_CUT');cut.hash='';if(cut.href===location.href){document.getElementById('human-insight')?.scrollIntoView();}else location.assign(cut.href);});
on('#invert-coverage',()=>setInvert(!invert));
$('#coverage-shell').onchange=e=>setShell(Number(e.target.value));
$('#coverage-cells').onchange=e=>setSector(Number(e.target.value));
on('#home',()=>{select(MW,true);setRadius(110);yaw=-.28;pitch=-.57;});
on('#ortho',()=>{yaw=pitch=0;schedule()});on('#plus',()=>rotate(1.25));on('#minus',()=>rotate(.8));
on('#search',search);$('#find').addEventListener('keydown',e=>{if(e.key==='Enter')search()});
on('#pan',()=>{const t=$('#pan');t.setAttribute('aria-pressed',String(t.getAttribute('aria-pressed')!=='true'));});
on('#void',()=>{const t=$('#void');t.setAttribute('aria-pressed',String(t.getAttribute('aria-pressed')!=='true'));schedule()});
on('#basin',()=>{const t=$('#basin');t.setAttribute('aria-pressed',String(t.getAttribute('aria-pressed')!=='true'));basinCard();schedule()});
on('#rel',()=>{const t=$('#rel'),on=t.getAttribute('aria-pressed')!=='true';t.setAttribute('aria-pressed',String(on));const box=$('#relations');box.replaceChildren();
 if(on)for(const [a,b,n,url,line] of rawLinks){const el=document.createElement('p');el.innerHTML=(line?'Нить: ':'Не совпадает: ')+safe(n)+' <a href="'+url+'">Источник</a>';const btn=document.createElement('button');btn.textContent='К реперу';btn.onclick=()=>select(lookup.get(b),true);el.append(btn);box.append(el);}
 else box.textContent='Включи «Связи», чтобы увидеть опубликованные соответствия.';schedule()});
cv.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();rotate(Math.exp(-Math.max(-180,Math.min(180,e.deltaY))*.0025))},{passive:false});
let drag=null;
cv.addEventListener('pointerdown',e=>{if(drag||e.button!==0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(dx)+Math.abs(dy);
 if(e.shiftKey||$('#pan').getAttribute('aria-pressed')==='true'){tx+=dx;ty+=dy;}else{yaw+=dx*.009;pitch+=dy*.009;}schedule()});
cv.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;if(drag.d<5){const box=cv.getBoundingClientRect(), x=e.clientX-box.left,y=e.clientY-box.top;if(invert){const sector=sectorAt(x,y);drag=null;if(sector!==undefined)setSector(sector);return;}let best=null, k=Infinity;
 for(const [a,b,p,marker] of pick){const dist=Math.hypot(a-x,b-y);if(dist<=(marker?12:9)&&dist-marker*3<k){k=dist-marker*3;best=p;}}if(best)select(best,false);}drag=null;});
cv.addEventListener('pointercancel',()=>drag=null);
cv.addEventListener('keydown',e=>{const deltas={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]},u=deltas[e.key];if(u){e.preventDefault();if(e.shiftKey){tx+=u[0]*22;ty+=u[1]*22;}else{yaw+=u[0]*.15;pitch+=u[1]*.15;}schedule()} else if(e.key==='+'||e.key==='-'){e.preventDefault();rotate(e.key==='+'?1.25:.8)}});
new ResizeObserver(resize).observe(cv);
async function boot(){
 const files=await Promise.all(Array.from({length:9},(_,i)=>fetch(new URL('cf4/catalog-'+String(i).padStart(2,'0')+'.bin',import.meta.url),{credentials:'omit'})));
 if(files.some(r=>!r.ok))throw Error('CF4_HTTP');
 const gz=await Promise.all(files.map(r=>r.arrayBuffer()));
 if(gz.reduce((n,x)=>n+x.byteLength,0)!==1569124)throw Error('CF4_PACK_SIZE');
 const bytes=await new Response(new Blob(gz).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const digest=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
 if(digest!=='3cb2499eb2b8562a66d4e2f24dc3b79f5973ac4be74e3cde7b422981409408f1')throw Error('CF4_CHECKSUM');
 const rows=new TextDecoder().decode(bytes).trim().split(/\r?\n/).slice(1).map(line=>line.split(',').map(Number)).map(([pgc,group,_,...r])=>[pgc,group,...r]);
 if(rows.length!==55877||new Set(rows.map(r=>r[0])).size!==55877)throw Error('CF4_COUNT');
 const v=[["Local","Lacerta-2.4",22,-9,22,-1.89],["Local","Andromeda-2.3",28,-9,-4,-1.53],["Local","Aquila-0.8",-3,-3,9,-1.13],["Local","UMi-3.7",41,23,16,-0.93],["Hercules","Hercules-6.5",-16,53,67,-1.87],["Hercules","Boötes-8",-3,85,67,-1.67],["Hercules","UMa-4.3; Lower Arrowhead",28,47,-16,-1.55],["Hercules","Sextans-7.4",-41,53,-72,-1.39],["Hercules","Leo-5.2; Coma",-3,67,-23,-1.3],["Hercules","Serpens Caput-3.9",-16,41,28,-1.28],["Hercules","Leo-7.5",16,72,-67,-1.12],["Hercules","UMa-5.8; Far Arrowhead",47,60,9,-1.0],["Sculptor","Reticulum-2.6",-16,-23,-23,-1.68],["Sculptor","Capricornus-3.7",-23,-28,35,-1.55],["Sculptor","Pisces-3.1",23,-35,3,-1.53],["Sculptor","Pegasus-6.2",23,-60,53,-1.43],["Sculptor","Telescopium-8.1",-85,-53,40,-1.39],["Sculptor","Pisces-3.4",35,-28,4,-1.32],["Sculptor","Pisces Austrinus-6.1",-16,-72,35,-1.23],["Sculptor","Pavo-6.1",-60,-55,9,-1.2],["Sculptor","Sculptor-4.6",-9,-60,9,-1.19],["Eridanus","Puppis-6.2",-41,-28,-67,-1.52],["Eridanus","Canis Major-4.6",-3,-9,-60,-1.49],["Eridanus","Cetus-7.8",15,-99,-29,-1.38],["Eridanus","Chamaeleon-7.4",-80,-35,-48,-1.08],["Other","Aquarius-12.7",9,-116,123,-1.17],["Other","Indus-13.3",-109,-135,37,-1.07],["Other","South Pole-15",-167,-61,-91,-0.78]];
 points=rows.map(([pgc,group,ra,dec,l,b,vel,mu,sigma,mask])=>{
  const d=10**((mu-25)/5),lg=l*rad,bg=b*rad,xx=Math.cos(bg)*Math.cos(lg),yy=Math.cos(bg)*Math.sin(lg),zz=Math.sin(bg);
  return {id:'p'+pgc,pgc,group,ra,dec,l,b,vel,mu,sigma,mask,d,x:d*(-.7357425748*xx+.6772612964*yy),y:d*(-.0745537784*xx-.0809914713*yy+.9939225904*zz),z:d*(.6731453021*xx+.7312711658*yy+.1100812622*zz),kind:'gal',name:anchors[pgc]?.[0]||'PGC '+pgc};
 });
 voids=v.map(([group,name,x,y,z,delta])=>({id:'v'+name,group,name,x,y,z,d:Math.hypot(x,y,z),delta,kind:'void'}));
 for(const p of points){if(!p.group)continue;const list=byGroup.get(p.group)||[];list.push(p);byGroup.set(p.group,list);}
 for(const p of [...points,...voids])lookup.set(p.id,p);
 marks=[...Object.keys(anchors).map(id=>lookup.get('p'+id)).filter(Boolean),N1161];lookup.set(N1161.id,N1161);
 full=Math.ceil(Math.max(...points.map(p=>p.d),...voids.map(p=>p.d))/10)*10;
 for(const p of [MW,...marks]){const btn=document.createElement('button');btn.textContent=p===MW?'Мы':p.name;btn.onclick=()=>select(p,true);$('#quick').append(btn);}
 makeCoverage();sectorIndex=shells[shellIndex].cells.findIndex(c=>c.n===0);if(sectorIndex<0)sectorIndex=shells[shellIndex].cells.reduce((min,c,i,arr)=>c.n<arr[min].n?i:min,0);coverageControls();
 $('#count').dataset.total=String(points.length);$('#status').textContent='';ready=true;setRadius(110);card();resize();
}
const load=()=>boot().catch(e=>{$('#status').textContent='Каталог Cosmicflows не загрузился или его выпуск изменился. Точки не подменены. Обнови страницу или открой ссылку на источник ниже.';console.error(e)});

if('IntersectionObserver' in window){
 const io=new IntersectionObserver(entries=>{if(entries.some(e=>e.isIntersecting)){io.disconnect();load();}},{rootMargin:'540px'});
 io.observe(host);
}else load();
