from pathlib import Path
import math,json
HERE=Path(__file__).parent
U='https://whc.unesco.org/en/list/'
def src(title,url,role='description'):return dict(title=title,url=url,role=role)
def d(name,value,unit,status='DOCUMENTED',scope=None):
 return dict(name=name,value=value,unit=unit,status=status,**({'scope':scope} if scope else {}))
def a(from_,to,scope):return dict(calendar='BCE' if to<0 else 'CE' if from_>0 else 'BCE/CE',**{'from':from_,'to':to},scope=scope)
def xyz(lon,lat):return list(map(lambda x: round(x,7),(lon,lat)))
def dd(z):
 s=-1 if z[0] in 'WS' else 1
 h,m,sec=map(float,z[1:].split());return s*(h+m/60+sec/3600)
def b(x,y,z,w,l,h,r=0): return [round(v,5) for v in (x,y,z,w,l,h,r)]
def rblocks(n,rx,ry,z,w,depth,h,start=0,c=(0,0),height=None):
 out=[]
 for k in range(n):
  t=360*k/n+start; f=math.radians(t)
  out.append(b(c[0]+rx*math.cos(f),c[1]+ry*math.sin(f),z,w,depth,h if height is None else height(k),t+90))
 return out
def beam(x1,y1,x2,y2,depth,h,z=0):
 return b((x1+x2)/2,(y1+y2)/2,z,math.hypot(x1-x2,y1-y2),depth,h,math.degrees(math.atan2(y2-y1,x2-x1)))
def arc(cx,cy,rx,ry,a0,a1,n,h,th):
 out=[]
 pts=[(cx+rx*math.cos(math.radians(a0+i*(a1-a0)/n)),cy+ry*math.sin(math.radians(a0+i*(a1-a0)/n))) for i in range(n+1)]
 for (x,y),(xx,yy) in zip(pts,pts[1:]):out.append(beam(x,y,xx,yy,th,h))
 return out
def site(id,label,region,lonlat,locationScope,age,sources,kind,solids,dim,notes,enrich=None):
 return dict(id=id,label=label,region=region,lonlat=lonlat,locationScope=locationScope,age=age,sources=sources,geometry=dict(kind=kind,origin='IDEALIZED',solids=solids,dimensions=dim,notes=notes),**({'enrichExistingId':enrich} if enrich else {}))
sites=[]
E='https://www.english-heritage.org.uk/visit/places/stonehenge/history-and-stories/'
ss=rblocks(30,16,16,0,1.9,1.1,4.0)
ss += rblocks(30,16,16,4,3.32,1.20,.78)
for x,y,h,yaw in [(-5,5,4.8,56),(-6,0,5.1,82),(-3.8,-5,5.7,126),(3.8,-5,5.7,54),(6,0,5.1,98)]:
 t=math.radians(yaw); uv=[math.cos(t)*1.12,math.sin(t)*1.12]
 ss.extend((b(x-uv[0],y-uv[1],0,1.2,1.1,h,yaw),b(x+uv[0],y+uv[1],0,1.2,1.1,h,yaw),b(x,y,h,3.7,1.22,.76,yaw)))
sites.append(site('stonehenge','Стоунхендж · сарсены','Англия',[-1.825,51.179],'Существующая точка атласа; археологический памятник, не координаты каждого камня',a(-2620,-2340,'Две радиоуглеродные привязки: внешний сарсеновый круг 2620–2470 до н. э.; внутренние трилиты 2620–2340 до н. э.; отдельные фазы, не весь памятник'),[src('English Heritage · Description',E+'history/description/','topology'),src('English Heritage · Reconstructed',E+'stonehenge-reconstructed/','age'),src('UNESCO · Stonehenge and Avebury',U+'373/','location')],'sarsen-circle-trilithons',ss,[d('Вероятное число внешних стоек',30,'count','ESTIMATE'),d('Внутренние трилиты',5,'count'),d('Радиус регулярного круга в модели',16,'m','DISPLAY_ONLY')],'Гипотетически полный исходный внешний круг и внутренняя подкова. Число перемычек восстановлено из регулярной схемы; равные блоки, высоты и азимут условны. Не состояние сегодня; меньшие bluestones не включены.','stonehenge'))
gb=rblocks(12,9.5,8,0,1.4,.60,2.4,start=9)
gb+=arc(0,0,9.9,8.35,0,360,24,.92,.6)
for x in [-2.2,2.2]:gb.extend((b(x,0,0,.98,.69,4.78), b(x,0,4.78,1.92,.86,.61)))
sites.append(site('gobekli','Гёбекли-Тепе · ограда с T-столбами','Юго-восточная Анатолия, Турция',[38.9224,37.2232],'Существующая точка атласа; памятник в целом, не геопривязка ограды',a(-9600,-8200,'UNESCO: диапазон строительства монументальных оград памятника, не одномоментное строительство'),[src('UNESCO · Göbekli Tepe',U+'1572/','location-age'),src('DAI · Neolithic Gathering and Feasting','https://www.dainst.org/blogs/neolithic-gathering-and-feasting-at-the-beginning-of-food-production/580','topology'),src('ICOMOS · Evaluation, p. 322','https://whc.unesco.org/archive/2018/whc18-42com-inf8B1-en.pdf#page=322','size')],'t-pillars-pair-in-enclosure',gb,[d('Центральная пара',2,'count'),d('Высота самых высоких центральных монолитов до',5.5,'m'),d('Форма и число периферийных экземпляров в схеме',12,'count','DISPLAY_ONLY')],'Две центральные Т-стелы, меньшие столбы и ограничивающая стена. Периметр, равномерность и размеры модели условны; не обмер конкретной ограды, нет реконструированной крыши/резьбы.','gobekli'))
gas=[b(-1.85,0,0,.83,2.45,2.45),b(1.85,0,0,.83,2.45,2.45),b(0,0,2.45,6.4,5.23,1.12)]
sites.append(site('ganghwa-dolmen','Канхва · дольмен Пугын-ри','Инчхон, Южная Корея',xyz(dd('E126 26 14.028'),dd('N37 46 25.77')),'UNESCO 977-003: официальный референс группы Канхва, не геоконтроль дольмена',a(-1000,-1,'UNESCO: общая датировка корейских мегалитических некрополей, не точная дата отдельной гробницы'),[src('UNESCO · 977-003',U+'977/maps/','location'),src('UNESCO · Korean Dolmens',U+'977/','age'),src('Постпредство Республики Корея при UNESCO · Ganghwa Bugeun-ri','https://overseas.mofa.go.kr/unesco-en/brd/m_8666/view.do?itm_seq_1=0&itm_seq_2=0&multi_itm_seq=0&seq=760977','dimensions')],'table-dolmen-two-supports',gas,[d('Длина перекрытия',6.4,'m'),d('Ширина перекрытия',5.23,'m'),d('Толщина перекрытия',1.12,'m'),d('Высота опор',2.45,'m')],'Две опоры и перекрытие по опубликованным размерам; прямоугольная форма, сечение опор, их разнос и посадка схематичны. Могила не показана.'))
gt=[]
for x,y,sc in [(-9,0,1),(9,2,.82)]:
 for cx,cy,a0,a1 in [(x-3.1*sc,y+1.5*sc,62,280),(x+3.1*sc,y+1.5*sc,-100,118),(x-3.1*sc,y+6.85*sc,69,302),(x+3.1*sc,y+6.85*sc,-121,112),(x,y+10.3*sc,0,180)]:gt+=arc(cx,cy,3.0*sc,3.0*sc,a0,a1,7,2.25*sc,1.0*sc)
 for v in (-1,1):gt.append(b(x+v*1.6*sc,y-3.3*sc,0,.75*sc,2*sc,2.25*sc))
sites.append(site('ggantija','Джгантия · парные храмовые здания','Гоцо, Мальта',xyz(dd('E14 16 3.91'),dd('N36 2 56.51')),'UNESCO 132ter-001: опубликованный референс комплекса',a(-3600,-3200,'Ориентировочная датировка пары зданий Ġgantija, не всех храмов Мальты'),[src('UNESCO · 132ter-001',U+'132/maps/','location'),src('UNESCO · Temples of Malta',U+'132/','topology'),src('Malta Ministry of Foreign Affairs / Heritage Malta · Ġgantija','https://foreign.gov.mt/wp-content/uploads/2025/12/PARISIO-II-2025.pdf#page=72','age-topology')],'paired-apsidal-temples',gt,[d('Храмовые здания',2,'count'),d('Порядок размеров нарисованных апсид',3,'m','DISPLAY_ONLY')],'Две постройки, апсиды по сторонам проходов; ориентация, стены, размеры, высоты и конструкция верха не восстановлены из обмера. Не показана гипотетическая кровля.'))
sn=rblocks(11,4.5,4.5,0,.54,.50,2)
sn+=rblocks(16,7.8,7.8,0,.54,.50,2,start=3)
sites.append(site('sine-ngayene','Син-Нгайен · двойной каменный круг','Сенегал',xyz(dd('W15 32 7.08'),dd('N13 41 43.01')),'UNESCO 1226-003: открытый референс всего комплекса; положение двойного круга отдельно не установлено',a(-300,1600,'UNESCO: материал из раскопок одного набора сенегамбийских комплексов; не датировка конкретной двойной конструкции'),[src('UNESCO · 1226-003',U+'1226/maps/','location'),src('UNESCO · Stone Circles of Senegambia',U+'1226/','age-topology'),src('Management Plan · p. 27','https://whc.unesco.org/document/160141#page=27','inventory')],'paired-laterite-rings',sn,[d('Круги в комплексе',52,'count'),d('Двойные круги',1,'count'),d('Ок. средней высоты колонн в обзоре UNESCO',2,'m','ESTIMATE'),d('Радиусы условного двойного круга',[4.5,7.8],'m','DISPLAY_ONLY')],'Сравнительный знак двойного круга; радиусы, геометрия, счёт стоек и концентричность не выдаются за обмер. Не 3D-копия 52 кругов.'))
nm=[b(0,0,-1.2,36,33,1.2)]
def wall(x,y,span,yaw):
 out=[]
 t=math.radians(yaw)
 for i in range(10):
  for j in range(6-i//2):
   p=-span/2+span*(j+.5)/(6-i//2)
   out.append(b(x+p*math.cos(t),y+p*math.sin(t),.71*i,span/(6-i//2)*.98,1.32-.045*i,.72,yaw))
 return out
nm+=wall(0,13,31,0)+wall(-15,0,26,90)+wall(15,0,26,90)+wall(-8.5,-13,13,0)+wall(8.5,-13,13,0)
sites.append(site('nan-madol','Нан-Мадол · базальтовая ограда искусственного островка','Понпеи, Микронезия',xyz(dd('E158 19 51'),dd('N6 50 23')),'UNESCO 1503: опубликованный ориентир памятника, не координаты Нандауваса',a(1200,1500,'UNESCO: основные сохранившиеся каменные сооружения, не вся история деятельности'),[src('UNESCO · Nan Madol',U+'1503/','age'),src('UNESCO · Map',U+'1503/maps/','location'),src('Nomination file 1503 · p.172','https://whc.unesco.org/uploads/nominations/1503.pdf#page=172','dimensions')],'basalt-log-coral-islet-enclosure',nm,[d('Наибольшая зафиксированная отдельная стена Нандауваса',8.1,'m'),d('Число искусственных островков в комплексе','>100','count'),d('Условный размер основания в модели',[36,33],'m','DISPLAY_ONLY')],'Базальтовые горизонтальные призмы на схематическом коралловом основании и разрыв прохода. Габариты, разбивка кладки, высота модели, план и азимут не являются реконструкцией обмера.'))
exec((HERE/'expansion.py').read_text())
out={'schema':'giza.earth.megalith-examples.v1','unit':'m','frame':'relative site anchor; ENU; bottom Z; yaw counterclockwise from +east; approximate grounds, no terrain joining; 0 CE/BCE omitted','solids':['east','north','bottom','width','depth','height','yawDegrees'],'sourceScope':'Authoritative primary sources; dates often for named property or archaeological phase, explicitly not ages of all stones. Site geodata are reviewed public reference points, never a site-specific reconstruction registration.','sites':sites}
for x in sites:
 assert x['age']['from']<=x['age']['to']
 assert all(len(s)==7 and min(s[3:6])>0 for s in x['geometry']['solids'])
assert len({x['id'] for x in sites})==len(sites)
p=HERE/'megaliths.compact.json'
p.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(p,[(s['id'],len(s['geometry']['solids'])) for s in sites])
