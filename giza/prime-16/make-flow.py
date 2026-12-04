"""Build bounded CF4 ungrouped (64³) tracer subset and basin-1 (128³) source shell."""
from hashlib import sha256
from pathlib import Path
import json
from zipfile import ZipFile
import numpy as np
P=Path(__file__).parent
vy=P/'CF4_new_64.fits'
bo=P/'boa.zip'
known={'v':'3c536f327dc844d97a3dceeafded1d26f4ffb1b7f9b995d93146bd3add576948','b':'cc7cbb218dc6fcbe1b9ea5cbf46d7dd191a07b059c5b3cd14cd5d1ae6475a706'}
sha=lambda a:sha256(a).hexdigest()
rawV=vy.read_bytes()
rawB=ZipFile(bo).read('CF4_new_128-z008_BoA.fits')
assert sha(rawV)==known['v'] and sha(rawB)==known['b']
def read(bytes,shape,dtype):
 assert b'SIMPLE  =                    T' in bytes[:80]
 assert len(bytes)%2880==0
 return np.frombuffer(bytes,dtype=dtype,offset=2880,count=np.prod(shape)).reshape(shape)
v=read(rawV,(3,64,64,64),'>f4')*52
labels=read(rawB,(128,128,128),'>f8').transpose(2,1,0)
step=1000/128
attractors=np.array([[-62,-8,39],[-125,-23,-31],[-39,70,78],[-62,-39,-109],[47,-23,-31],[-141,62,-16],[117,227,-227],[-102,297,102],[31,289,156]])
idx=np.rint(attractors/step+63.5).astype(int)
assert tuple(labels[tuple(idx.T)])==tuple(range(1,10))
basin=labels==1
step=1000/128
# Observer at the cube centre, cell centres. Source representations SGZ,SGY,SGX.
# Pair ungrouped files only. Display h^-1 Mpc with no outside-catalog registrations.
def grid(i):return (i-63.5)*step
axis=grid(np.arange(128))
u=np.argwhere(basin)
print("Basin-1 cells, native min/max", len(u), grid(u).min(0), grid(u).max(0), "grid barycentre",grid(u).mean(0))
face=[]
# Face samples for actual cell boundary, not a hollow radial shell.
for n in range(3):
 n_b=np.moveaxis(basin,n,0)
 b_l=n_b&~np.concatenate([np.zeros((1,128,128),bool),n_b[:-1]])
 b_r=n_b&~np.concatenate([n_b[1:],np.zeros((1,128,128),bool)])
 for sign,b in [(-1,b_l),(1,b_r)]:
  for i in np.argwhere(np.moveaxis(b,0,n)):
   g=grid(i);g[n]+=sign*step/2
   face.append(g)
F=np.asarray(face)[::3]
pool=u[(u>0).all(1)&(u<127).all(1)]
for ax in np.eye(3,dtype=int):
 pool=pool[basin[tuple((pool+ax).T)]&basin[tuple((pool-ax).T)]]
if len(pool)<58: pool=u
c=grid(pool)
assert len(c)>60
# Farthest-point seed coverage, starting from near mean of the eroded basin.
i=np.argmin(((c-c.mean(0))**2).sum(1)); seen=[];d=np.full(len(c),np.inf)
for _ in range(60):
 p=c[i];seen.append(p)
 d=np.minimum(d,((c-p)**2).sum(1));i=np.argmax(d)
h=.746 # model nominal H0/100, for dimensional conversion only
year=31557600
kmMpc=3.08567758149e19
def vect(p):
 q=p/(1000/64)+31.5;i=np.floor(q).astype(int);r=q-i
 assert (i>=0).all() and (i<63).all()
 ans=np.zeros(3)
 for dx in (0,1):
  for dy in (0,1):
   for dz in (0,1):
    b=np.array([dx,dy,dz]);ans+=v[:,*(i+b)]*np.prod(np.where(b,r,1-r))
 return ans
def advance(p,dt):
 dt*=year/kmMpc*h
 k=vect(p);j=vect(p+k*dt*.5);n=vect(p+j*dt*.5);m=vect(p+n*dt)
 return p+dt*(k+2*j+2*n+m)/6
tr=[]
for p in seen:
 r=[p.copy()];l=[p.copy()]
 for a in range(4):
  r.append(advance(r[-1],1.25e8));l.append(advance(l[-1],-1.25e8))
 paths=l[:0:-1]+r
 assert all(basin[tuple(np.rint(q/step+63.5).astype(int))] for q in paths)
 tr.append([p.round(4).tolist(),vect(p).round(2).tolist(),[(q-p).round(5).tolist() for q in paths]])
d={'schema':'CF4_UNGROUPED_BASIN1_NATIVE_TRACERS_1','velocityURL':'https://projets.ip2i.in2p3.fr/cosmicflows/CF4_new_64-z008_velocity.fits','basinURL':'https://projets.ip2i.in2p3.fr/cosmicflows/CF4_new_128-z008_watersheds-fits.zip','velocitySHA256':known['v'],'basinSHA256':known['b'],'units':'SGX, SGY, SGZ [h^-1 Mpc]; velocity [km/s], IP2I × 52; h=0.746 nominal only','cellConvention':'observer centered, cell centers; velocity [component,SGX,SGY,SGZ] and watershed [SGZ,SGY,SGX] in NumPy; 9/9 atlas-published attractor-label controls; no outside-catalog registration','orientationControls':9,'h':h,'attractor':[-62,-8,39],'viewCenter':((grid(u).min(0)+grid(u).max(0))*.5).round(3).tolist(),'basinId':1,'basinVoxels':len(u),'stepGyr':.125,'tracers':tr,'boundary':F.round(3).tolist()}
(P/'cf4-flow.json').write_text(json.dumps(d,separators=(',',':'),ensure_ascii=False)+'\n')
print(f"{len(tr)} tracers, {len(F)} boundary samples, speeds {min(np.linalg.norm(t[1]) for t in tr):.1f}–{max(np.linalg.norm(t[1]) for t in tr):.1f} km/s")
print('size', (P/'cf4-flow.json').stat().st_size)
