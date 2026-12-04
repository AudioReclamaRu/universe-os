"""One real viewport and one phase slider. Camera and evidence cannot follow the slider."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import hashlib, os
from playwright.sync_api import sync_playwright,expect
os.chdir(Path(__file__).resolve().parents[2])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('ATLAS_URL',f'http://127.0.0.1:{server.server_port}/giza/prime-16/')
with sync_playwright() as pw:
 kw={'executable_path':os.environ.get('CHROME'),'args':['--no-sandbox']}
 if os.environ.get('HTTPS_ATLAS_PROXY'): kw['proxy']={'server':os.environ['HTTPS_ATLAS_PROXY']}
 b=pw.chromium.launch(**kw)
 for w,h in [(1440,1000),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce',is_mobile=w<600,has_touch=w<600)
  err=[];p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('window.universeModel && window.inspectVisibleSky')
  slider=p.get_by_role('slider')
  expect(slider).to_have_count(1)
  expect(slider).to_be_in_viewport()
  expect(slider).to_have_value('0')
  expect(slider).to_have_attribute('min','-128')
  expect(slider).to_have_attribute('max','128')
  expect(p.locator('#zenChannel,#zenDolphin,#openPatterns').first).to_be_hidden()
  def go(identifier):
   p.locator('#zenFind').click()
   p.locator('#zenQuery').fill(identifier)
   p.locator(f'#zenResults [data-object-id="{identifier}"]').click()
   p.wait_for_function('id=>universeModel.state().focus===id',arg=identifier)
  def phase(angle):
   if angle in (-180,180):slider.press('Home' if angle==-180 else 'End')
   else:slider.fill(str(round(angle*128/180)))
   p.wait_for_function('a=>universeModel.state().phaseview.degrees===a',arg=angle)
   p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  def view():return p.evaluate('universeModel.state().phaseview')
  def frame():return hashlib.sha256(p.locator('#scene').evaluate('c=>c.toDataURL()').encode()).hexdigest()
  go('gaia-bh21')
  p.wait_for_function("inspectVisibleSky().evidencePins.includes('gaia-bh21')")
  camera=view()['camera'];coord=p.evaluate("universeModel.screen('gaia-bh21')")
  data=p.evaluate("document.querySelector('#data-pack').textContent.length")
  snapshots=[]
  for angle in (0,45,90,135,180):
   phase(angle);v=view()
   assert v['camera']==camera and p.evaluate("universeModel.screen('gaia-bh21')")==coord,v
   assert abs(v['known']+v['latent']-1)<1e-12
   assert p.evaluate("inspectVisibleSky().evidencePins.includes('gaia-bh21')")== (angle<180)
   assert p.evaluate("inspectVisibleSky().phasePins.includes('gaia-bh21')")== (angle>0)
   snapshots.append(frame())
  assert len(set(snapshots))==5
  phase(-180);assert frame()==snapshots[-1] and view()['canonicalDegrees']==180
  phase(0);assert frame()==snapshots[0]
  go('sgr-black-hole')
  p.wait_for_function("inspectVisibleSky().evidencePins.includes('sgr-black-hole')")
  camera=view()['camera']
  phase(180)
  assert view()['camera']==camera
  assert p.evaluate("inspectVisibleSky().evidencePins.includes('sgr-black-hole') && inspectVisibleSky().phasePins.includes('sgr-black-hole')")
  phase(0)
  go('gravity-field')
  gravity=p.get_by_role('checkbox',name='Гравитационный объём CF4')
  expect(gravity).to_be_visible()
  assert not gravity.is_checked()
  assert view()['gravityFaces']==0 and view()['voidModelIds']==[]
  gravity.check()
  p.wait_for_function('universeModel.state().phaseview.gravityFaces>0')
  camera=view()['camera'];mesh=view()['gravityFaces'];normal=frame()
  g0=view()['gravity']
  assert g0['positiveDrawn']>0 and g0['negativeDrawn']==0,g0
  phase(90)
  g90=view()['gravity'];assert g90['positiveDrawn']>0 and g90['negativeDrawn']>0,g90
  phase(180)
  g180=view()['gravity'];assert g180['positiveDrawn']==0 and g180['negativeDrawn']>0,g180
  assert [g0[k] for k in ('negativeFaces','positiveFaces')]==[g180[k] for k in ('negativeFaces','positiveFaces')]
  assert view()['camera']==camera and view()['gravityFaces']==mesh and frame()!=normal
  ids=view()['voidModelIds']
  assert ids and view()['supportedVoidModels']==5,view()
  gravity.uncheck()
  p.wait_for_function('universeModel.state().phaseview.gravityFaces===0')
  assert view()['voidModelIds']==ids and view()['camera']==camera and view()['degrees']==180
  assert p.evaluate("universeModel.state().positionsStable && universeModel.state().catalog>0")
  go('au-hg')
  p.wait_for_function('universeModel.state().phaseview.hexCount===216')
  assert view()['hexRms']>0
  atom=frame(); phase(-180);assert frame()==atom and view()['canonicalDegrees']==180
  phase(0);assert view()['hexRms']==0
  # The same control survives from the Au anchor through the catalog and analytical model.
  go('whole')
  p.wait_for_function("universeModel.state().regime==='theory'")
  normal=frame();camera=view()['camera'];q0=view()['whole']
  # A visible substance is not a hidden state because of the binary spelling of its Z.
  # At zero the entire schematic is visible, including the independent element markers.
  assert q0.get('visibleNodes')==128 and q0.get('baseEdges')==448,q0
  assert set(['H','Fe','Au','Hg','Og']).issubset(q0['anchors']),q0
  assert q0['anchorAlpha']==1 and q0['residualEdges']==0 and q0['observerSlot']==79 and q0['locusCount']==1 and q0['counterparts']==[],q0
  phase(90)
  q90=view()['whole']
  assert q90['baseEdges']==448 and 0<q90['residualEdges']<448 and q90['anchors']==q0['anchors'],q90
  phase(180)
  q180=view()['whole']
  assert q180['baseEdges']==448 and 0<q180['residualEdges']<448,q180
  assert q180['modelGeometry']==q0['modelGeometry'] and q180['residualEdges']==q90['residualEdges'],q180
  assert q180['observerSlot']==0 and q180['antiphase'] and q180['locusCount']==1
  assert q180['counterparts']==[{'label':'анти-Au','vertex':79},{'label':'анти-Hg','vertex':80}]
  assert {'анти-Au','анти-Hg'}.issubset(q180['anchors']),q180
  assert q180['anchorAlpha']>=.68 and frame()!=normal and view()['camera']==camera
  positive_frame=frame()
  phase(-180)
  qneg=view()['whole']
  assert q180==qneg,(q180,qneg)
  assert view()['camera']==camera and view()['phaseIndex']==-128 and view()['canonicalDegrees']==180
  assert frame()==positive_frame
  phase(135);p_right=frame();assert 115<view()['whole']['observerSlot']<118
  phase(-135);assert 18<view()['whole']['observerSlot']<21 and frame()!=p_right
  assert q180['noiseControl']['flat'] == 0 and q180['noiseControl']['largerBound']<=q180['residualEdges']
  phase(0);assert frame()==normal
  assert p.evaluate("document.querySelector('#data-pack').textContent.length")==data
  phase(0)
  p.get_by_role('button',name='Наблюдения, связи и источники').click()
  expect(slider).to_have_count(1)
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  assert not err,err
  deep=url+('&' if '?' in url else '?')+'place=whole&phase=-128'
  p.goto(deep,wait_until='domcontentloaded')
  p.wait_for_function("window.universeModel && universeModel.state().phaseview.whole?.antiphase")
  assert view()['phaseIndex']==-128 and view()['whole']['counterparts']==q180['counterparts']
  assert not err,err
  print(f'PASS {w}: one slider and winding; two approach paths, identical +/-128 images and Au/Hg anchors; CF4 and camera retained',flush=True)
 b.close()
