"""Reproduce the atlas-level, approximate Fig. 1A traces; not primary survey GIS."""
import hashlib, json, math
from pathlib import Path
import numpy as np
from pyproj import Transformer
R=Path(__file__).parent
import sys
IMAGE=Path(sys.argv[1])
fwd=Transformer.from_crs(4326,32636,always_xy=True)
back=Transformer.from_crs(32636,4326,always_xy=True)
# points in the 1200×1366 public image (centers of recognizable pyramid symbols).
# Coarse independent reference coordinates of monuments, not raster GCP metadata.
anchors=[
 ('Khufu',298.6,35.4,31.134167,29.979167),
 ('Khafre',293.4,40.4,31.130698,29.975947),
 ('Menkaure',289.4,46.8,31.128327,29.972378),
 ('Unfinished Northern Pyramid, Zawyet el-Aryan',318.3,95.8,31.151556,29.940122),
 ('Dahshur Red Pyramid',391.5,302.5,31.205833,29.808333),
 ('Dahshur Bent Pyramid',395.1,331.5,31.209167,29.790278),
 ('Lisht Amenemhat I pyramid',411.5,666.4,31.225,29.574722),
 ('Lisht Senusret I pyramid',405.2,689.2,31.220876,29.560009),
]
pix=np.asarray([complex(x,-y) for _,x,y,_,_ in anchors])
utm=np.asarray([complex(*fwd.transform(lon,lat)) for *_,lon,lat in anchors])
def solve(sel):
 p,u=pix[sel],utm[sel]; pc,uc=p.mean(),u.mean()
 k=np.vdot(p-pc,u-uc)/np.vdot(p-pc,p-pc)
 return k,uc-k*pc
ic=np.arange(len(anchors));k,t=solve(ic)
err=abs(t+k*pix-utm)
loo=np.array([abs(solve(ic!=i)[0]*pix[i]+solve(ic!=i)[1]-utm[i]) for i in ic])
def coord(x,y):
 p=t+k*complex(x,-y)
 return [round(v,5) for v in back.transform(p.real,p.imag)]
def epoint(lon,lat):
 return [round(v,1) for v in fwd.transform(lon,lat)]
# Preserve the cartographic author's solid/dashed distinction, including breaks and bifurcations.
segs=[
 ('ahramat-giza-detected','FIG1A_DETECTED','Giza · northern mapped arm',[(308,34),(308,45),(309,53),(313,63),(319,70),(323,72),(333,70)]),
 ('ahramat-giza-projected-north','FIG1A_PROJECTED','Giza · northern projected reach',[(327,39),(328,54),(331,65),(333,70)]),
 ('ahramat-giza-abusir-projected','FIG1A_PROJECTED','Giza–Abusir · projected reach',[(333,70),(343,82),(354,93),(358,100),(363,111),(371,122)]),
 ('ahramat-abusir-detected','FIG1A_DETECTED','Approach to Abusir · mapped reach',[(371,122),(378,135),(395,150),(405,161),(425,176),(433,185),(438,196),(434,212),(432,226)]),
 ('ahramat-abusir-east-detected','FIG1A_DETECTED','Abusir · east split near Bahr el-Libeini',[(425,176),(440,186),(445,193),(446,203),(441,218),(438,229)]),
 ('ahramat-abusir-east-projected','FIG1A_PROJECTED','Abusir · merge of eastern projected reach',[(438,229),(435,242),(430,258),(430,268)]),
 ('ahramat-saqqara-projected','FIG1A_PROJECTED','Abusir–Saqqara–Dahshur · projected reach',[(432,226),(426,240),(432,258),(431,276),(433,292),(430,307),(423,323)]),
 ('ahramat-dahshur-detected','FIG1A_DETECTED','Dahshur · mapped reach',[(423,323),(423,336),(423,343),(421,351),(421,357)]),
 ('ahramat-dahshur-projected','FIG1A_PROJECTED','Dahshur · projected reach',[(421,357),(424,368),(428,382),(432,397)]),
 ('ahramat-dahshur-south-detected','FIG1A_DETECTED','South of Dahshur · mapped reach',[(432,397),(432,417),(434,435),(435,454),(437,471),(436,480)]),
 ('ahramat-lisht-projected','FIG1A_PROJECTED','South of Dahshur–Lisht · projected reach',[(436,480),(431,493),(423,505),(416,514),(421,525),(420,539),(416,553),(415,567),(416,580),(419,598),(420,610),(416,622),(415,638),(417,646)]),
 ('ahramat-lisht-detected','FIG1A_DETECTED','Lisht · mapped reach',[(417,646),(420,662),(418,675),(419,684),(428,696),(428,709),(428,719),(424,724),(416,724),(413,735),(412,745),(413,757),(414,770),(415,781)]),
 ('ahramat-lisht-branch-detected','FIG1A_DETECTED','Lisht · short mapped western branch',[(419,684),(415,688),(410,691),(405,692)]),
 ('ahramat-south-fork-detected','FIG1A_DETECTED','South of Lisht · mapped eastern branch',[(415,781),(422,773),(428,769),(438,768),(449,764)]),
 ('ahramat-south-lisht-projected','FIG1A_PROJECTED','South of Lisht · short projected break',[(415,781),(414,790),(403,800)]),
 ('ahramat-jirza-detected','FIG1A_DETECTED','Jirza sector · mapped reach to study margin',[(403,800),(391,811),(381,821),(371,839),(358,866),(351,877),(332,899),(333,910),(329,925),(326,943),(325,951)]),
]
source='https://doi.org/10.1038/s43247-024-01379-7'
epoch='Ancient fluvial feature near Old/Middle Kingdom pyramid sites, 2686–1649 BCE range pertains to adjacent monuments; the whole trace is not one dated wet phase.'
features=[]
for name,state,label,points in segs:
 ll=[coord(*p) for p in points]
 features.append({'id':name,'label':label,'kind':state,'source':source,'figure':'1a',
  'epoch':epoch,'source_px':points,'lonlat':ll,'utm36_en':[epoint(*p) for p in ll],
  'bathymetry_m':None,'water_level_m':None,'banks':None,'georeference_class':'APPROX_FIGURE_AXIS_NOT_FIELD_SURVEY'})
# Conceptual connectors intentionally separate. The points are support for a readable *route sketch*,
# not a georeferenced paleochannel. Do not join into the paper's reach automatically.
connect=[
 ('lower-nile-valley-schematic','Lower Nile valley · schematic continuation',[(31.225,29.560),(31.176,29.433),(31.142,29.206),(31.158,28.982),(31.012,28.749),(30.887,28.527),(30.848,28.321),(30.754,28.081),(30.832,27.861),(30.915,27.651),(31.138,27.369),(31.183,27.193)]),
 ('nile-north-fan-schematic','Lower valley into delta · schematic direction only',[(31.142,29.982),(31.207,30.058),(31.193,30.169),(31.184,30.287),(31.192,30.417)]),
]
for name,label,ll in connect:
 features.append({'id':name,'label':label,'kind':'SCHEMATIC_VALLEY_CONTINUATION','source':None,
  'epoch':'No paleochannel dated or located. A schematic interpretation of the geographic Nile valley corridor; not a continuation proven by Fig. 1a.',
  'lonlat':ll,'utm36_en':[epoint(*p) for p in ll],'bathymetry_m':None,'water_level_m':None,'banks':None,
  'gap_behavior':'do not use as submerged actual banks or replace with JRC present-day water'})
def mpath(rows):
 aa=np.array([epoint(*a) for a in rows])
 return round(np.linalg.norm(np.diff(aa,axis=0),axis=1).sum()/1000,3)
for f in features:f['digitized_axis_km']=mpath(f['lonlat'])
assert 68<abs(k)<76,abs(k)
assert np.sqrt(np.mean(err**2))<145,err
assert len(features)==18 and set(f['kind'] for f in features)=={'FIG1A_DETECTED','FIG1A_PROJECTED','SCHEMATIC_VALLEY_CONTINUATION'}
assert all(f['water_level_m'] is None for f in features)
out={'schema':'PRIME_NILE_ROUTE_1','lonlat_crs':'EPSG:4326 [longitude,latitude]','utm_crs':'EPSG:32636 [E,N]','vertical':'none',
 'source':source,'figure_url':'https://www.nature.com/articles/s43247-024-01379-7/figures/1','source_image_sha256':hashlib.sha256(IMAGE.read_bytes()).hexdigest(),
 'source_image_dimensions':[1200,1366],'pixel_fit':{'sizing_m_per_px':round(abs(k),3),
  'method':'UTM similarity from recognizable pyramid symbols; scene-level digitization','anchor_rmse_m':round(np.sqrt(np.mean(err**2)),1),
  'loo_rmse_m':round(np.sqrt(np.mean(loo**2)),1),'loo_max_m':round(max(loo),1),
  'survey_uncertainty_m':None,'anchors':[{'name':a[0],'pixel':list(a[1:3]),'lonlat':list(a[3:]),'residual_m':round(float(v),1)} for a,v in zip(anchors,err)]},
 'paper_envelope':{'reach_km_approx':64,'regional_width_m_range':[200,700],'reported_surface_channel_depth_m_range':[2,8],'do_not_use_as_cross_section':True},
 'features':features}
(Path(sys.argv[2]) if len(sys.argv)>2 else R/'prime-nile-routes.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print(out['pixel_fit']);print('features:',[(f['kind'],f['digitized_axis_km']) for f in features])
print('anchor and endpoint',[features[0]['lonlat'][0],features[15]['lonlat'][-1]])
