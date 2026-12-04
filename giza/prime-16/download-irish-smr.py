"""Reproducibly fetch the public Irish SMR megalth-class subset from NMS."""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import urllib.parse,urllib.request,json,hashlib,time
r=Path(__file__).parent
endpoint="https://services-eu1.arcgis.com/HyjXgkV6KGMSF3jt/arcgis/rest/services/SMROpenData/FeatureServer/0/query"
where="(MONUMENT_CLASS LIKE 'Megalithic%' OR MONUMENT_CLASS LIKE 'Stone circle%' OR MONUMENT_CLASS LIKE 'Stone row%' OR MONUMENT_CLASS LIKE 'Standing stone%')"
def get(**kw):
    url=endpoint+'?'+urllib.parse.urlencode(kw)
    req=urllib.request.Request(url,headers={'Accept':'application/json','User-Agent':'Atlas data preparation (public register; read only)'})
    for i in range(3):
        try:
            with urllib.request.urlopen(req,timeout=45) as f:
                d=json.loads(f.read())
                if 'error' in d or d.get('exceededTransferLimit'):raise RuntimeError(d.get('error',d.keys()))
                return d
        except Exception:
            if i==2:raise
            time.sleep(i+1)
ids=sorted(get(where=where,returnIdsOnly='true',f='json')['objectIds'])
assert len(ids)==len(set(ids)) and len(ids)>5000
def batch(x):
    return get(objectIds=','.join(map(str,x)),outFields='OBJECTID,ENTITY_ID,SMRS,MONUMENT_CLASS,COUNTY,TOWNLAND',outSR=4326,returnGeometry='true',f='geojson')['features']
with ThreadPoolExecutor(max_workers=4) as e:
    rows=[f for a in e.map(batch,[ids[i:i+200] for i in range(0,len(ids),200)]) for f in a]
rows.sort(key=lambda f:f['properties']['OBJECTID'])
assert [x['properties']['OBJECTID'] for x in rows]==ids
sample=get(where="SMRS = 'CL009-034001-'",outFields='*',outSR=4326,returnGeometry='true',f='geojson')['features']
data=dict(endpoint=endpoint,where=where,ids=ids,rows=rows)
dst=r/'raw.json'
dst.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')))
(r/'poulnabrone.json').write_text(json.dumps(sample,ensure_ascii=False,indent=2))
print(len(rows),hashlib.sha256(dst.read_bytes()).hexdigest())
