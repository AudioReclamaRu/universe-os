/* Giza: classify only evidence explicitly scoped to an object, never infer existence or coverage. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GizaEvidence = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const list = (v) => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
  const str = (v) => typeof v === 'string' && v.trim().length > 0;
  const finite = Number.isFinite;
  const pin = (v) => typeof v === 'string' && /^[a-f0-9]{64}$/i.test(v);
  const measuredTypes = new Set(['published_measured_point','published_field_survey_point']);
  const scopedTypes = new Set(['published_section_reference_point','map_digitized_xy_not_field_survey','published_control_point']);
  const observedTypes = new Set(['published_measurement','published_field_observation','published_aggregate_measurement','published_processed_observation']);
  const estimateTypes = new Set(['published_estimate','published_nominal_dimension','conditional_author_reconstruction','published_model_estimate_from_muography','published_model_estimate_from_ust']);
  const byId = (rows) => new Map(list(rows).filter(x=>str(x.id)).map(x=>[x.id,x]));
  function prepare(registry) {
    const r = registry && typeof registry === 'object' ? registry : {};
    const sources = byId(r.sources);
    return {r,objects:byId(r.objects),verified:(id)=>sources.get(id)?.verification==='verified'};
  }
  function compile({r,objects,verified}, id) {
    const obj = objects.get(id);
    const label = str(obj?.name) ? obj.name : str(id) ? id : 'Объект не выбран';
    const cited = (record) => verified(record.source) && str(record.locator);
    const sourcedPoint = (p) => p.object===id && str(p.id) && cited(p) && finite(p.E) && finite(p.N);
    const direct = new Map(), scoped = new Map(), reconstructed = new Map();
    const directPoints = list(r.points).filter(sourcedPoint);
    if(obj) for(const p of directPoints) {
      if(measuredTypes.has(p.evidence) && p.control_monument!==true) direct.set(p.id,p);
      else if(scopedTypes.has(p.evidence) || p.control_monument===true) scoped.set(p.id,p);
      else if(p.evidence==='published_reconstructed_base_point') reconstructed.set(p.id,p);
    }
    const groupFingerprint = [];
    function addGroup(source,campaign,feature,ids,hash,declaredCount) {
      if (!verified(source) || !str(campaign) || !str(feature) || !pin(hash) || !Array.isArray(ids) ||
           !Number.isSafeInteger(declaredCount) || declaredCount < 1 || ids.length !== declaredCount ||
           !ids.every(str) || new Set(ids).size !== declaredCount) return false;
      for(const row of ids) if (!direct.has(row)) direct.set(row,null);
      groupFingerprint.push([source,campaign,feature,hash,[...ids].sort()]);
      return true;
    }
    if(obj) for(const f of list(r.plateau_survey_features)) {
      if(f.object!==id) continue;
      // The pinned GDFS-2012 member is the source of the independently ID-matched rows.
      // Other campaigns / selection modes still require a matching row-level pin.
      const hash=f.raw_rows_sha256 ??
        (f.campaign==='GDFS-2012' && f.select_by==='id' ? f.raw_kml_sha256 : null);
      addGroup(f.source,f.campaign,f.feature,f.records,hash,f.n);
    }
    const casing = r.khufu_south_casing;
    const casingScopedHeight = !!(obj && casing?.object===id && casing.scope==='BOUNDED_IDEALIZED_PATCH'
      && addGroup(casing.source,casing.campaign,casing.scope,casing.point_ids,casing.kmz_sha256,casing.point_ids?.length)
      && finite(casing.elevation_span_m) && casing.elevation_span_m>=0);
    if(obj) for(const a of list(r.plateau_control_anchors)) {
      const source = a.source ?? 'GOODMAN_GPMP_MARKS'; // legacy registry lists source in a separate, named source row
      if(a.object===id && str(a.ref) && a.ref.startsWith('GPMP:') && str(a.locator) && verified(source)
        && Array.isArray(a.enz) && a.enz.length===3 && finite(a.enz[0]) && finite(a.enz[1])) {
        scoped.set(a.ref,{E:a.enz[0],N:a.enz[1],Z:a.enz[2],id:a.ref,source,locator:a.locator,role:a.role});
      }
    }
    const geom = obj ? list(r.geometry_versions).filter(g=>g.object===id && str(g.id)) : [];
    const estimated = geom.some(g => g.status==='PUBLISHED_RECONSTRUCTED_BASE_NOT_SURVEYED_SURFACE' &&
      (cited(g) || (listIds(g.source_ids) && g.source_ids.every(verified))));
    function listIds(xs) { return Array.isArray(xs) && xs.length>0 && xs.every(str); }
    function intersects(a,b,c,d) {
      const cross = (p,q,r) => (q.E-p.E)*(r.N-p.N)-(q.N-p.N)*(r.E-p.E);
      const side = (p,q,r) => {const det=cross(p,q,r);return Math.abs(det)<1e-8?0:Math.sign(det);};
      const includes = (p,q,r) => Math.min(p.E,q.E)<=r.E && r.E<=Math.max(p.E,q.E) &&
        Math.min(p.N,q.N)<=r.N && r.N<=Math.max(p.N,q.N);
      const s1=side(a,b,c), s2=side(a,b,d), s3=side(c,d,a), s4=side(c,d,b);
      return (s1*s2<0 && s3*s4<0) || (!s1 && includes(a,b,c)) || (!s2 && includes(a,b,d)) ||
        (!s3 && includes(c,d,a)) || (!s4 && includes(c,d,b));
    }
    function isMeasuredRing(g) {
      if (g.status!=='PUBLISHED_MEASURED_FOOTPRINT' || !cited(g) || !str(g.frame_id)) return false;
      const ids=g.footprint_point_ids;
      if (!listIds(ids) || ids.length<4 || ids[0]!==ids[ids.length-1]) return false;
      const body=ids.slice(0,-1);
      const points=body.map(k=>direct.get(k));
      if (new Set(body).size!==body.length || points.some(p=>!p || p.frame_id!==g.frame_id)) return false;
      if (new Set(points.map(p=>JSON.stringify([p.E,p.N]))).size!==points.length) return false;
      for(let i=0;i<points.length;i++) for(let j=i+2;j<points.length;j++) {
        if(i===0 && j===points.length-1) continue; // the first and last edges are adjacent
        if(intersects(points[i],points[(i+1)%points.length],points[j],points[(j+1)%points.length])) return false;
      }
      const zero=points[0];
      const area=points.reduce((sum,p,i)=>{
        const q=points[(i+1)%points.length];
        return sum+(p.E-zero.E)*(q.N-zero.N)-(q.E-zero.E)*(p.N-zero.N);
      },0);
      return finite(area) && Math.abs(area)>1e-8;
    }
    const measured = geom.some(isMeasuredRing);
    const observationRows = new Map();
    if(obj) for(const o of list(r.observations)) {
      if(o.object===id && str(o.id) && str(o.quantity) && cited(o) && (finite(o.value)||str(o.value)) &&
        (observedTypes.has(o.evidence)||estimateTypes.has(o.evidence))) observationRows.set(o.id,o);
    }
    const dimensions = [...observationRows.values()].some(o=>observedTypes.has(o.evidence));
    const identity = !!(obj && obj.evidence==='published_identity' && cited(obj));
    const neighborsByKey = new Map();
    if(obj) for(const q of list(r.relations)) {
      if(q.evidence!=='established_documented' || !str(q.type) || !cited(q) || !str(q.id)) continue;
      const forward=q.from===id, other=forward?q.to:(q.to===id?q.from:null);
      if(!objects.has(other)||other===id) continue;
      const direction=forward?'outgoing':'incoming';
      neighborsByKey.set(q.id,{objectId:other,label:objects.get(other).name||other,relation:q.type,source:q.source,direction});
    }
    const neighbors=[...neighborsByKey].sort(([a],[b])=>a<b?-1:a>b?1:0).map(([_,v])=>v);
    const footprint=measured?'measured':estimated?'estimated':'not_observed';
    const altitude=[...direct.values()].some(p=>finite(p?.Z))?'measured':
      (casingScopedHeight||[...scoped.values()].some(p=>finite(p.Z)))?'scoped':
      [...reconstructed.values()].some(p=>finite(p.Z))?'estimated':'unknown';
    const counts={points:new Set([...direct.keys(),...scoped.keys(),...reconstructed.keys()]).size,relations:neighbors.length,observations:observationRows.size};
    let state, summary, next;
    if(measured) {
      state='measured_footprint';
      summary='В реестре есть опубликованный измеренный контур в указанной системе координат. Он не подтверждает полноту объекта или наличие высот.';
      next='Проверить контур по независимым контрольным точкам и отдельно сверить высотную привязку.';
    } else if(direct.size) {
      state='measured_points';
      summary='В реестре есть опубликованные измеренные точки. Они не подтверждают замкнутый измеренный контур или полный охват объекта.';
      next=estimated?'Проверить реконструированный контур по независимым измеренным точкам.':
        direct.size===1?'Найти вторую полевую точку на том же элементе и проверить сопоставимость координат.':
        'Найти независимую съёмку с границами покрытия, чтобы проверить, замыкается ли измеренный контур.';
    } else if(scoped.size) {
      state='scoped_points';
      summary='Есть опорные, оцифрованные или секционные точки в пределах их исходного контекста. Они не задают измеренный контур объекта.';
      next='Найти полевой план и общие контрольные точки. Не переносить опорную отметку на весь объект.';
    } else if(estimated || reconstructed.size || (!dimensions && observationRows.size)) {
      state='estimate';
      summary='В реестре есть опубликованная оценка или реконструкция. Она не заменяет измерения поверхности или границ.';
      next='Найти исходные измерения для независимой проверки оценки.';
    } else if(identity || dimensions || neighbors.length) {
      state='documentary';
      summary=dimensions?'Опубликованы наблюдения или отдельные измерения, но координатного покрытия и измеренного контура в реестре нет.':'Есть документальное свидетельство, но в этой записи нет подтверждённого измеренного контура.';
      next=dimensions?'Найти полевой план, связывающий опубликованные наблюдения с координатами.':'Найти публикацию с наблюдениями, измерениями или первичным планом.';
    } else {
      state='not_observed';
      summary='В текущей версии реестра нет подходящей записи. Это не означает, что объект или наблюдение отсутствует.';
      next='Найти первичный источник и проверить, что именно было наблюдаемо.';
    }
    if(groupFingerprint.length) summary+=' В исходной съёмке могут быть высоты; общая высотная привязка между съёмками не подтверждена.';
    else if(altitude==='unknown') summary+=' Высота в этой привязке неизвестна.';
    const view={state,label,summary,next,neighbors,counts,footprint,altitude};
    const sortRows=(rows)=>rows.map(v=>JSON.stringify(v)).sort();
    const fingerprint=JSON.stringify([view,
      sortRows([...direct.values(),...scoped.values(),...reconstructed.values()].filter(Boolean).map(p=>[p.id,p.E,p.N,p.Z,p.frame_id,p.source,p.locator,p.evidence,p.role])),
      sortRows(groupFingerprint),
      sortRows([...observationRows.values()].map(o=>[o.id,o.quantity,o.value,o.unit,o.source,o.locator,o.evidence,o.source_frame])),
      sortRows(geom.filter(g=>isMeasuredRing(g)||g.status==='PUBLISHED_RECONSTRUCTED_BASE_NOT_SURVEYED_SURFACE').map(g=>[g.id,g.status,g.footprint_point_ids,g.base_point_ids,g.source,g.locator,g.frame_id]))]);
    return {view,fingerprint};
  }
  function summarize(registry, objectId) { return compile(prepare(registry),objectId).view; }
  function compare(priorRegistry,nextRegistry) {
    const a=prepare(priorRegistry), b=prepare(nextRegistry), added=[],removed=[],changed=[];
    for (const id of [...new Set([...a.objects.keys(),...b.objects.keys()])].sort()) {
      if(!a.objects.has(id)) {added.push(id);continue;}
      if(!b.objects.has(id)) {removed.push(id);continue;}
      const before=compile(a,id),after=compile(b,id);
      if(before.fingerprint!==after.fingerprint) changed.push({objectId:id,before:before.view.state,after:after.view.state,beforeNext:before.view.next,afterNext:after.view.next});
    }
    return {beforeRevision:a.r.revision??null,afterRevision:b.r.revision??null,added,removed,changed};
  }
  return Object.freeze({summarize,compare});
});
