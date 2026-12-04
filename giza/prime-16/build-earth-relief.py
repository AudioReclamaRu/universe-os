"""Generate compact display grid from the NOAA public ETOPO 2022 surface TIFF."""
import base64
import hashlib
import json
import sys
import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject

with rasterio.open(sys.argv[1]) as src:
    assert src.crs.to_epsg() == 9518 and src.shape == (10800, 21600)
    assert tuple(src.bounds) == (-180, -90, 180, 90)
    # Area-averaged 2.5° cells, W→E, N→S; signed little-endian whole metres.
    a = src.read(1, out_shape=(72,144), out_dtype='float32', masked=True,
                 resampling=Resampling.average)
    assert a.count() == 10368 and a.min() < -6000 and a.max() > 3800
    buf = np.rint(a).astype('<i2').tobytes()
    # Optional regional mesh for the long Lower Egypt view. Same modern model.
    east, north, step, width, height = 145000, 3540000, 2000, 225, 195
    region = np.empty((height, width), dtype='float32')
    reproject(rasterio.band(src, 1), region, src_crs='EPSG:4326',
              dst_crs='EPSG:32636', dst_transform=from_origin(east,north,step,step),
              resampling=Resampling.bilinear)
    assert np.isfinite(region).all()
    egypt = dict(east=east,north=north,step=step,width=width,height=height,
                 values=base64.b64encode(np.rint(region).astype('<i2').tobytes()).decode())
with open(sys.argv[1], 'rb') as f:
    source_hash = hashlib.file_digest(f, 'sha256').hexdigest()
print(json.dumps(dict(width=144,height=72,stepDeg=2.5,north=90,west=-180,
                      unit='m',sourceSha256=source_hash, egypt=egypt, values=base64.b64encode(buf).decode()),
                 separators=(',',':')))
