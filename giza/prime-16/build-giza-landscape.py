"""Reproduce the atlas ROI from four official rasters; requires rasterio/numpy/scipy."""
import argparse, hashlib, json
from pathlib import Path
import numpy as np
from rasterio import open as raster_open
from rasterio.transform import from_origin
from rasterio.warp import reproject, Resampling
from rasterio.windows import from_bounds
from pyproj import Transformer
from scipy.ndimage import label

p=argparse.ArgumentParser()
for arg in ('south_dem','north_dem','south_water','north_water','out'):p.add_argument(arg,type=Path)
a=p.parse_args()
x0,y0,spanx,spany=315000,3326600,19800,17100
target='EPSG:32636'
fwd=Transformer.from_crs(4326,32636,always_xy=True)
back=Transformer.from_crs(32636,4326,always_xy=True)
L,B=back.transform(x0-1200,y0-spany-1200)
R,T=back.transform(x0+spanx+1200,y0+1200)

def grid(paths,space,water=False,frame=(x0,y0,spanx,spany)):
    px,py,ww,hh=frame
    tr=from_origin(px,py,space,space)
    dst=np.full((hh//space,ww//space),-9999,dtype='float32')
    for path in paths:
        with raster_open(path) as src:
            l,r=max(L,src.bounds.left),min(R,src.bounds.right)
            b,t=max(B,src.bounds.bottom),min(T,src.bounds.top)
            window=from_bounds(l,b,r,t,src.transform).round_offsets().round_lengths()
            cut=src.read(1,window=window,masked=True)
            data=np.asarray(cut,dtype='float32')
            if water:data=np.where((data>=75)&(data<=100),1,0).astype('float32')
            tmp=np.full_like(dst,-9999)
            reproject(data,tmp,src_transform=src.window_transform(window),src_crs='EPSG:4326',
                     dst_transform=tr,dst_crs=target,dst_nodata=-9999,resampling=Resampling.average if water else Resampling.bilinear)
            valid=tmp!=-9999
            dst[valid]=tmp[valid]
    return dst,tr

ground,tr=grid([a.south_dem,a.north_dem],180)
detail_origin=(318150,3319470,3870,3510)
detail,_=grid([a.south_dem,a.north_dem],45,frame=detail_origin)
assert not (detail==-9999).any()
w,trw=grid([a.south_water,a.north_water],60,True)
lab,n=label(w>=.50)
ids,counts=np.unique(lab[lab>0],return_counts=True)
main=np.isin(lab,ids[counts>=38])  # Four main-channel components; gaps left open.
spans=[]
for y,row in enumerate(main):
    where=np.where(np.diff(np.r_[False,row,False]))[0]
    for x,end in zip(where[::2],where[1::2]):spans.append([y,int(x),int(end)])
assert main.sum()>1000 and not (ground==-9999).any()
sample=ground.round(1).tolist()
# Optional antique corridor: approximate paths from pixels of a published Fig. 1 copy
# rendered at 813×1150, with control ticks (193, 31.120°E), (538,31.160°E),
# (730,29.990°N), (930,29.970°N). These pixels describe assumed centerlines only.
trace_px=[[[438,678],[448,712],[465,746],[477,774],[478,798],[479,817],[497,828],[525,841],[550,854],[579,863],[590,865]],[[352,893],[384,884],[411,879],[441,875],[480,871],[515,865]]]
def antique(x,y):return [round(z,1) for z in fwd.transform(31.12+(x-193)*.04/345,29.99-(y-730)*.02/200)]
core_defs=[['G1',31+9/60+7/3600,29+59/60+4/3600,18,8.90],['G4',31+9/60+39/3600,29+58/60+40/3600,19,7.00]]
cores=[[name,lon,lat,*[round(z,2) for z in fwd.transform(lon,lat)],h,depth] for name,lon,lat,h,depth in core_defs]
out={
 'schema':'GIZA_LANDSCAPE_1','frame':'UTM 36N WGS84; DEM heights EGM2008; not GPMP Z',
 'origin_corners':[x0,y0], 'grid_step':180, 'water_step':60,
 'ground':[[round(z,1) for z in row] for row in sample], 'range':[round(float(ground.min()),2),round(float(ground.max()),2)],
 'detail_origin':list(detail_origin[:2]),'detail_step':45,'detail_ground':[[round(float(z),1) for z in row] for row in detail],
 'water_spans':spans,'water_cells':int(main.sum()),
 'ancient':[list(map(lambda t:antique(*t),path)) for path in trace_px],
 'core_data':cores,'raster_sha256':[hashlib.sha256(path.read_bytes()).hexdigest() for path in [a.south_dem,a.north_dem,a.south_water,a.north_water]],
 'copDEM':'https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM',
 'jrc':'https://developers.google.com/earth-engine/datasets/catalog/JRC_GSW1_4_GlobalSurfaceWater','pnas':'https://doi.org/10.1073/pnas.2202530119'
}
a.out.write_text(json.dumps(out,separators=(',',':'),ensure_ascii=False)+'\n')
print(f"{ground.size} terrain heights + {detail.size} detail heights, {main.sum()} water cells in {len(spans)} runs; {out['range']}",flush=True)
