"""Pack exactly one verified public dataset; omit relocated points from the Prime scene."""
import collections, hashlib, json, pathlib, re, sys
src,dst=map(pathlib.Path,sys.argv[1:3])
d=json.loads(src.read_text())
rows=d['rows']
assert [p['properties']['OBJECTID'] for p in rows]==d['ids']
keys=('SMRS','ENTITY_ID')
for key in keys:
    vals=[p['properties'][key] for p in rows]
    assert all(vals) and len(set(vals))==len(rows),key
classes=sorted({p['properties']['MONUMENT_CLASS'] for p in rows})
items=[]
relocated=0
for f in rows:
    a=f['properties']
    cl=a['MONUMENT_CLASS']
    moved='(present location)' in cl
    if moved: relocated+=1
    lon,lat=f['geometry']['coordinates']
    if not(-11.2<lon<-5.2 and 51.3<lat<55.6):
        assert abs(lon+15.8173143)<1e-5 and abs(lat-46.4881814)<1e-5, (a['SMRS'],lon,lat)
        lon=lat=None  # Public GIS substitutes ITM (0,0) for an unlocated record.
    assert re.fullmatch(r'[A-Z0-9-]{8,20}',a['SMRS']),a['SMRS']
    items.append([a['SMRS'],a['ENTITY_ID'],classes.index(cl),a['COUNTY'] or '',a['TOWNLAND'] or '',lon,lat,
                  'RELOCATED' if moved else ('LOCATED' if lon is not None else 'UNLOCATED')])
items.sort(key=lambda i:i[0])
p=next(i for i in items if i[0]=='CL009-034001-')
assert p[1]=='CL01197'
out=dict(schema='IRELAND_SMR_POINTS_1',source='https://data.gov.ie/dataset/national-monuments-service-archaeological-survey-of-ireland',
         rights='Government of Ireland / National Monuments Service · CC BY 4.0',
         fetchedUTC='2026-12-04',query=d['where'],sourceSha256=hashlib.sha256(src.read_bytes()).hexdigest(),
         allRecords=len(rows),located=sum(i[7]=='LOCATED' for i in items),unlocated=sum(i[7]=='UNLOCATED' for i in items),relocated=relocated,classes=classes,fields=['SMRS','ENTITY_ID','classIndex','county','townland','lon','lat','status'],
         items=items)
dst.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(f"{len(items)} indexed · {out['located']} mapped · {out['unlocated']} unlocated · {relocated} relocated, not part of Prime positions")
print(collections.Counter(classes[x[2]] for x in items))
