"""Integration acceptance for Prime 16 display-only physical time."""
import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright,expect
if not os.environ.get('ATLAS_URL'):
 os.chdir(Path(os.environ.get('ATLAS_ROOT',Path(__file__).resolve().parents[2])))
 s=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
 Thread(target=s.serve_forever,daemon=True).start()
url=os.environ.get('ATLAS_URL') or f'http://127.0.0.1:{s.server_port}/giza/prime-16/'
with sync_playwright() as pw:
 kw=dict(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 if os.environ.get('HTTPS_ATLAS_PROXY'):kw['proxy']={'server':os.environ['HTTPS_ATLAS_PROXY']}
 b=pw.chromium.launch(**kw)
 for width,height in [(1440,1000),(390,844)]:
  p=b.new_page(viewport={'width':width,'height':height},reduced_motion='reduce',is_mobile=width<600,has_touch=width<600)
  p.set_default_timeout(4500)
  err=[]
  p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('window.inspectSceneTime&&window.universeModel')
  p.locator('#sceneTimeOpen').click()
  slider=p.locator('#sceneTime')
  expect(slider).to_be_visible()
  p.wait_for_function("inspectSceneTime().frame.some(x=>x.id==='Mars')")
  base=p.evaluate("inspectSceneTime()")
  assert len(base['frame'])>=7,base
  pos0=p.evaluate("universeModel.screen('orbit-Mars')")
  cam0=p.evaluate("universeModel.state().navigation.anchor")
  slider.fill('0.25')
  p.wait_for_function("inspectSceneTime().offsetYears===.25")
  p.wait_for_timeout(120)
  a=p.evaluate("inspectSceneTime()")
  assert a['yearsPer12s']==1 and a['frame']!=base['frame']
  assert p.evaluate("universeModel.screen('orbit-Mars')")==pos0
  assert p.evaluate("universeModel.state().navigation.anchor")==cam0
  p.locator('#auPhase').fill('64')
  assert p.evaluate("inspectSceneTime().phase")==64 and p.evaluate("inspectSceneTime().offsetYears")==.25
  p.locator('#sceneTimeReset').click()
  p.locator('#sceneTimePlay').click()
  p.wait_for_function("inspectSceneTime().playing && inspectSceneTime().offsetYears>.04")
  p.locator('#sceneTimePlay').click()
  stopped=p.evaluate("inspectSceneTime().offsetYears")
  p.wait_for_timeout(180)
  assert p.evaluate("inspectSceneTime().offsetYears")==stopped
  p.locator('[data-time-mode="stars"]').click()
  p.wait_for_function("inspectSceneTime().frame.length===3 && inspectSceneTime().yearsPer12s===1e7")
  z=p.evaluate("inspectSceneTime().frame")
  slider.fill('0.01')
  p.wait_for_function("inspectSceneTime().offsetYears===1e5")
  p.wait_for_timeout(120)
  stars=p.evaluate("inspectSceneTime().frame")
  assert len(stars)==3 and stars!=z
  def solar_star():
   return p.evaluate("inspectSceneTime().frame.find(x=>x.id==='time-sun').p")
  start=next(x['p'] for x in z if x['id']=='time-sun')
  slider.fill('0.5')
  p.wait_for_timeout(120)
  mid=solar_star()
  slider.press('End')
  p.wait_for_timeout(120)
  end=solar_star()
  def parsec(a,b):
   return sum((u-v)**2 for u,v in zip(a,b))**.5/3.08567758149e16
  assert 2200<parsec(start,end)<2600
  assert 50<parsec(mid,[(u+v)/2 for u,v in zip(start,end)])<150
  p.locator('[data-time-mode="flow"]').click()
  p.wait_for_function("inspectSceneTime().frame.length===60&&inspectSceneTime().yearsPer12s===5e8")
  cf0=p.evaluate("inspectSceneTime()")
  assert all(t['displacementMpc']==0 for t in cf0['frame'])
  assert sum(t['drawn'] for t in cf0['frame'])>=15
  a0=p.evaluate("universeModel.state().navigation.anchor")
  slider.press('End')
  p.wait_for_function("inspectSceneTime().frame[2]?.displacementMpc>.05")
  cf=p.evaluate("inspectSceneTime()")
  assert cf['offsetYears']==5e8 and cf['peculiarFlow']=='CF4_NATIVE_FIXED_FIELD_TRACERS'
  assert cf['flowData']=={'tracers':60,'basinVoxels':4079,'orientationControls':9,'displayBump':32}
  assert .1<max(z['displacementMpc'] for z in cf['frame'])<.56
  assert p.evaluate("universeModel.state().navigation.anchor")==a0
  p.locator('#auPhase').press('End')
  p.wait_for_function("inspectSceneTime().phase===128")
  assert p.evaluate("inspectSceneTime().frame")==cf['frame']
  slider.press('Home')
  p.wait_for_function("inspectSceneTime().offsetYears===-5e8")
  p.wait_for_timeout(120)
  neg=p.evaluate("inspectSceneTime()")
  for a,row_neg in zip(cf['frame'],neg['frame']):
   assert a['seedSG']==row_neg['seedSG']
   assert sum((u-s)*(v-s) for s,u,v in zip(a['seedSG'],a['sg'],row_neg['sg']))<0
  expect(p.locator('#sceneTimeNote')).to_contain_text('не траектории галактик')
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  p.locator('#sceneTimeClose').click()
  expect(slider).not_to_be_visible()
  assert not err,err
  print(f'PASS {width}px: JPL planets, stellar proper motions, 60 native CF4 flow tracers, Au/camera invariant, play/pause/reset')
