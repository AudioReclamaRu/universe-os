/* A source-scoped observation path; no remote calls, user data or inferred measurements. */
(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api; else root.GizaEar=api;
})(typeof globalThis==='object'?globalThis:this,function(){
  'use strict';
  const arr=x=>Array.isArray(x)?x.filter(o=>o&&typeof o==='object'):[];
  const str=x=>typeof x==='string'&&x.trim()!=='';
  const finite=Number.isFinite;
  const pin=x=>typeof x==='string'&&/^[a-f0-9]{64}$/i.test(x);
  const title=o=>str(o?.name)?o.name:o.id;
  const fieldTypes=new Set(['published_measured_point','published_field_survey_point']);
  const scopedTypes=new Set(['published_section_reference_point','map_digitized_xy_not_field_survey','published_control_point']);
  const observedTypes=new Set(['published_measurement','published_field_observation','published_aggregate_measurement','published_processed_observation']);
  const estimatedTypes=new Set(['published_nominal_dimension','published_estimate','conditional_author_reconstruction','published_model_estimate_from_muography','published_model_estimate_from_ust']);
  const relationNames={
    east_of:'к востоку от', west_of:'к западу от', north_of:'к северу от', south_of:'к югу от',
    northeast_of:'к северо-востоку от', northwest_of:'к северо-западу от', southeast_of:'к юго-востоку от',
    part_of:'часть', part_of_complex:'часть комплекса', beside:'рядом с', next_to:'рядом с', inside:'внутри', within:'в пределах',
    lower_than:'ниже', higher_than:'выше', beneath:'под', above:'над', covers:'покрывает', directly_overlies:'непосредственно перекрывает',
    continues_into:'продолжается в', leads_to:'ведёт к', access_to:'доступ к', terminates_at:'заканчивается у', opens_to:'открывается в',
    documented_in_surroundings_of:'описано в окрестностях', recorded_around:'зафиксировано вокруг', recorded_at:'зафиксировано у'
  };
  function unique(rows,key){
    const map=new Map();
    for(const o of rows){const val=key(o);if(str(val)&&!map.has(val))map.set(val,o)}
    return [...map.values()];
  }
  function countPoints(n){
    const m=n%10,h=n%100;
    return n+' '+(h>=11&&h<=14?'точек':m===1?'точка':m>=2&&m<=4?'точки':'точек');
  }
  function probe(registry,id){
    const r=registry&&typeof registry==='object'?registry:{};
    const objects=new Map(arr(r.objects).filter(o=>str(o.id)).map(o=>[o.id,o]));
    const sources=new Map(arr(r.sources).filter(o=>str(o.id)&&o.verification==='verified').map(o=>[o.id,o]));
    const selected=objects.get(id);
    const channels=[];
    const push=(label,text)=>channels.push({label,text});
    const missing=()=>({
      channels,
      blind:'В доступных источниках нет подтверждённого канала наблюдения. Это не означает, что объект или явление отсутствует.',
      next:'Найти первичный источник и проверить, что именно, где и каким методом наблюдали.'
    });
    if(!selected)return missing();
    const cited=x=>sources.has(x.source)&&str(x.locator);
    const sourceLabel=id=>sources.get(id)?.title||id;
    const site=x=>sourceLabel(x.source)+(str(x.locator)?' · '+x.locator:'');
    const onTarget=p=>p.object===id&&str(p.id)&&cited(p)&&finite(p.E)&&finite(p.N);
    const validPoints=unique(arr(r.points).filter(onTarget),p=>p.id);
    const field=validPoints.filter(p=>fieldTypes.has(p.evidence)&&p.control_monument!==true);
    const scoped=validPoints.filter(p=>scopedTypes.has(p.evidence)||p.control_monument===true);
    const records=new Set(field.map(p=>p.id));
    const groups=[];
    const group=(x,recordIds,hash,n,key)=>{
      if(!sources.has(x.source)||!str(x.campaign)||!str(key)||!pin(hash)||!Number.isSafeInteger(n)||n<1||
         !Array.isArray(recordIds)||recordIds.length!==n||!recordIds.every(str)||new Set(recordIds).size!==n) return;
      for(const row of recordIds)records.add(row);
      groups.push({source:x.source,campaign:x.campaign,key});
    };
    for(const x of arr(r.plateau_survey_features)) {
      if(x.object!==id)continue;
      group(x,x.records,x.raw_rows_sha256??(x.select_by==='id'&&x.campaign==='GDFS-2012'?x.raw_kml_sha256:null),x.n,x.feature);
    }
    const casing=r.khufu_south_casing;
    if(casing?.object===id&&casing.scope==='BOUNDED_IDEALIZED_PATCH')
      group(casing,casing.point_ids,casing.kmz_sha256,casing.point_ids?.length,'южная облицовка');
    const fieldSources=[...new Set([...groups.map(x=>sourceLabel(x.source)+' · '+x.campaign+' / '+x.key),...field.map(site)])];
    if(records.size)push('Полевая съёмка',countPoints(records.size)+' с прямой привязкой к выбранному фрагменту. '+fieldSources.slice(0,3).join('; ')+'.');
    for(const p of scoped.slice(0,3)) {
      const kind=p.evidence==='map_digitized_xy_not_field_survey'?'Точка с печатного плана':p.control_monument===true||p.evidence==='published_control_point'?'Репер':'Точка разреза';
      push(kind,(p.role||p.id)+' · '+site(p)+'. Координаты относятся только к этой точке; это не весь объект.');
    }
    const anchors=unique(arr(r.plateau_control_anchors).map(x=>({...x,source:x.source??'GOODMAN_GPMP_MARKS'})).filter(a=>a.object===id&&
      str(a.ref)&&a.ref.startsWith('GPMP:')&&cited(a)&&Array.isArray(a.enz)&&a.enz.length===3&&
      finite(a.enz[0])&&finite(a.enz[1])),a=>a.ref);
    for(const a of anchors)push('Репер на объекте',(a.role||a.ref)+' · '+site(a)+'. Репер не задаёт контур или центр сооружения.');
    const obs=unique(arr(r.observations).filter(x=>x.object===id&&cited(x)&&(finite(x.value)||str(x.value))&&str(x.quantity)),x=>x.id);
    const measuredObs=obs.filter(x=>observedTypes.has(x.evidence));
    const modelObs=obs.filter(x=>estimatedTypes.has(x.evidence));
    if(measuredObs.length)push('Опубликованное наблюдение','Привязанные к объекту измерения или наблюдения: '+[...new Set(measuredObs.map(site))].slice(0,4).join('; ')+'. Они действуют только для обследованных характеристик.');
    const model=arr(r.geometry_versions).filter(x=>x.object===id&&x.status==='PUBLISHED_RECONSTRUCTED_BASE_NOT_SURVEYED_SURFACE'&&
      (cited(x)||(Array.isArray(x.source_ids)&&x.source_ids.length&&x.source_ids.every(k=>sources.has(k)))));
    if(model.length||modelObs.length)push('Модель или оценка','Опубликованная реконструкция или расчёт: '+[...new Set([
      ...model.flatMap(x=>cited(x)?[site(x)]:x.source_ids.map(sourceLabel)),...modelObs.map(site)
    ])].slice(0,4).join('; ')+'. Расчёт не равен съёмке поверхности или воздействию на соседний объект.');
    if(selected.evidence==='published_identity'&&cited(selected))push('Документ','Источник описывает выбранный объект: '+site(selected)+'.');
    const relations=unique(arr(r.relations).filter(x=>x.evidence==='established_documented'&&cited(x)&&str(x.type)&&
      ['spatial','geological','chronological'].includes(x.class)&&x.from!==x.to&&
      (x.from===id||x.to===id)&&objects.has(x.from)&&objects.has(x.to)),x=>x.id);
    for(const x of relations.slice(0,3)){
      const from=title(objects.get(x.from)),to=title(objects.get(x.to));
      push('Связь по источнику',from+' → '+(relationNames[x.type]||({spatial:'пространственное отношение',geological:'геологическое отношение',chronological:'отношение по времени'}[x.class]))+' → '+to+' · '+site(x)+'.');
    }
    const negative=r.physical_archive?.negative_observation;
    const limited=negative?.state==='NOT_DETECTED_SCOPE_LIMITED'&&cited(negative)&&str(negative.scope)&&
      Array.isArray(negative.objects)&&negative.objects.length===2&&negative.objects[0]!==negative.objects[1]&&
      negative.objects.includes(id)&&negative.objects.every(k=>objects.has(k));
    if(limited){
      const other=title(objects.get(negative.objects.find(k=>k!==id)));
      const threshold=negative.scope.match(/(?:under|below|less than)\s+(\d+(?:\.\d+)?)\s*m\b/i);
      const scope=threshold?'Связь с «'+other+'» не различили данным методом. Проход уже '+threshold[1].replace('.',',')+' м этот результат не исключает.':
        'Связь с «'+other+'» не различили в пределах опубликованной проверки. Граница обнаружения указана в источнике.';
      push('В пределах метода не обнаружено',scope+' '+site(negative)+'.');
    }
    if(!channels.length)return missing();
    let blind='Здесь не измерено физическое влияние на другой объект. Пространственная близость, совпадение рельефа или фазовый сдвиг не следуют из этих записей.';
    let next;
    let example;
    if(limited) {
      blind='Не обнаружено в пределах этого исследования. Это не доказывает отсутствия прохода меньшего размера или физической связи.';
      next='Проверить порог обнаружения методом с другой геометрией наблюдения; заранее определить минимальный различимый проход и контрольный участок.';
      example='Фальсификатор: метод с подтверждённой чувствительностью устойчиво различает проход там, где прежний метод был слеп.';
    }else if(groups.some(x=>x.campaign==='GDFS-2016'&&x.key==='50573')){
      blind='Полевые точки не образуют подтверждённый контур. Гипотеза «радиатор» и его полные границы не подтверждены; физическое влияние не измерено. Общая высотная привязка не подтверждена.';
      next='Сопоставить независимый план с полевой поперечной съёмкой: проверить кромки, дно и непрерывность контура.';
      example='Если поперечные профили не продолжают одну кромку на соседних участках, общего непрерывного контура пока нет в данных.';
    }else if(anchors.length||scoped.some(x=>x.control_monument===true||x.evidence==='published_control_point')){
      blind='Репер подтверждает местоположение точки, но не контур, центр, фазу или физическое влияние сооружения.';
      next='Взять независимый обмер кладки и выбрать разнесённые точки одного и того же элемента для проверки положения плана.';
    }else if(records.size){
      blind+=' Отдельные точки без замыкания не определяют контур; общая высотная привязка не подтверждена.';
      next=records.size===1?'Найти вторую полевую точку на той же границе и сверить основу координат.':
        'Найти независимую съёмку границ и сверить различимые углы или профили, не подгоняя их по текущим точкам.';
    }else if(selected.type==='pyramid'){
      blind+=' Полевых координат выбранной конструкции в этой версии нет.';
      next='Сопоставить независимый архивный план с полевым обмером сохранившихся углов основания; не восстанавливать высоту без данных.';
    }else if(selected.type==='bedrock'||selected.type==='geological_layer'||selected.type==='basin'||selected.natural===true){
      next='Сопоставить керн или полевой разрез с соседним независимым разрезом: одинаковый слой подтвердить по описанию материала, не по похожей высоте.';
    }else if(['corridor','chamber','detected_void','passage','shaft'].includes(selected.type)){
      next='Сверить план и поперечный разрез по одной физической отметке; для скрытого объёма проверить предел различимости методом с другой геометрией.';
    }else{
      next='Найти независимый полевой план или обмер. До проверки записать, какое наблюдение отличит соседство от предполагаемой связи.';
    }
    return example?{channels,blind,next,example}:{channels,blind,next};
  }
  // An observation layer, not a reconstruction: use only the source-pinned membership.
  function spatialSet(reg,key){
    const group=key==='50573'?arr(reg?.plateau_survey_features).find(a=>a.feature==='50573'&&a.object==='KHUFU_W_RECTANGULAR_CUT'):
      key==='casing'&&reg?.khufu_south_casing?.scope==='BOUNDED_IDEALIZED_PATCH'?reg.khufu_south_casing:null;
    const ids=key==='50573'?group?.records:group?.point_ids;
    const layer=key==='50573'?'GDFS-2016':'GDFS-2015';
    if(!group||group.campaign!==layer||!pin(group.raw_rows_sha256??group.kmz_sha256)||
      !Array.isArray(ids)||ids.length!==(key==='50573'?3:99)||new Set(ids).size!==ids.length||
      !ids.every(id=>str(id)&&id.startsWith(layer+':'))||
      !arr(reg?.sources).some(s=>s.id===group.source&&s.verification==='verified'))return null;
    return {ids:[...ids],layer,object:group.object,source:group.source};
  }
  function spatialRows(set,points){
    if(!set)return [];
    const ids=new Set(set.ids),seen=new Set(),rows=[];
    for(const p of points)if(ids.has(p.id)){
      if(p.layer!==set.layer||!finite(p.x)||!finite(p.y)||!finite(p.z)||seen.has(p.id))return [];
      seen.add(p.id);rows.push(p);
    }
    // A duplicate is rejected even if all expected IDs were also present.
    if(seen.size!==ids.size)return [];
    return rows;
  }
  function phaseProbe(angle,hasSignal=true){
    const phi=(finite(angle)?angle:0)*Math.PI/180;
    const axis=[Math.cos(phi),Math.sin(phi)];
    // The test signal is sin(t). Dot product with the observer reference gives its signed component.
    return {axis,response:hasSignal?axis[1]:0};
  }
  return Object.freeze({probe,spatialSet,spatialRows,phaseProbe});
});
