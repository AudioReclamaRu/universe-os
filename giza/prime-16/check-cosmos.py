"""Public route checks for real navigation, model layers, and evidence boundaries."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect
os.chdir(Path(__file__).resolve().parents[2])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('ATLAS_URL',f'http://127.0.0.1:{server.server_port}/giza/prime-16/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for width,height in [(1440,1000),(390,844)]:
  p=b.new_page(viewport={'width':width,'height':height},reduced_motion='reduce',is_mobile=width<600,has_touch=width<600)
  err=[]
  p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function("window.inspectVisibleSky && window.universeModel")
  menu=p.locator('#atlasObjectsMenu')
  def open_menu():
   p.get_by_role('button',name='Объекты',exact=True).click()
   expect(menu).to_be_visible()
  def choose(group,id):
   if not menu.is_visible(): open_menu()
   g=menu.locator(f'[data-object-group="{group}"]')
   if not g.get_attribute('open')=='':g.locator('summary').click()
   g.locator(f'[data-atlas-object="{id}"]').click()
  open_menu()
  choose('bh','gaia-bh21')
  expect(p.locator('#zenName')).to_contain_text('Gaia BH21')
  p.wait_for_function("inspectVisibleSky().evidencePins.includes('gaia-bh21')")
  assert p.evaluate("inspectVisibleSky().blackHoles.length")==28
  pos=p.evaluate("universeModel.state().navigation.anchor")
  camera=p.evaluate("universeModel.screen('gaia-bh21')")
  open_menu()
  menu.locator('[data-action="bh-antiphase"]').click()
  p.wait_for_function("inspectVisibleSky().phasePins.includes('gaia-bh21')")
  assert p.evaluate("universeModel.state().navigation.anchor")==pos
  assert p.evaluate("universeModel.screen('gaia-bh21')")==camera
  assert p.evaluate("inspectVisibleSky().evidencePins.length")==0
  p.locator('#zenDolphin').click()
  p.wait_for_function("inspectVisibleSky().evidencePins.includes('gaia-bh21')")
  for query,cid,title in [('20000001','sbdb-20000001','Церера'),('Эрида','sbdb-20136199','Эрида'),('аррокот','sbdb-20486958','Аррокот'),('2012 VP113','sbdb-50666516','2012 VP113'),('лелеакухонуа','sbdb-20541132','Лелеакухонуа')]:
   p.locator('#zenFind').click()
   p.locator('#zenQuery').fill(query)
   p.locator(f'#zenResults [data-object-id="{cid}"]').click()
   expect(p.locator('#zenName')).to_contain_text(title)
   p.wait_for_function("inspectVisibleSky().selectedOrbit")
  assert p.evaluate("inspectVisibleSky().searchableSmallBodies")==3315
  choose('minor','scattered-disc')
  p.wait_for_function("Object.keys(inspectVisibleSky().visibleMinor).join(',')==='TNO' && inspectVisibleSky().visibleMinor.TNO>10")
  open_menu()
  menu.locator('[data-object-group="oort"] summary').click()
  menu.locator('[data-action="oort-inner"]').click()
  expect(p.locator('#zenName')).to_contain_text('Облако Оорта')
  p.wait_for_function("inspectVisibleSky().oort.segments>0")
  assert p.evaluate("inspectVisibleSky().hasOortBodies") is False
  assert 'Оорта' in p.locator('#objectDetail').text_content()
  choose('human','human-traces')
  p.wait_for_function("inspectHumanTraces().visible.length>0")
  assert p.evaluate("inspectHumanTraces().count")==20
  assert p.evaluate("inspectHumanTraces().sites.filter(x=>x.bbox&&x.lon===null&&x.lat===null).length")==6
  choose('human','human-trace-irhoud')
  expect(p.locator('#zenName')).to_contain_text('Джебель-Ирхуд')
  p.wait_for_function("inspectHumanTraces().visible.includes('human-trace-irhoud')")
  assert p.evaluate("inspectHumanTraces().coverage")=='SELECTED_SITES_NOT_A_SURVEY'
  choose('rock','GCF1_MEMBER_III_OUTCROP')
  expect(p.locator('#zenName')).to_contain_text('GCF1')
  choose('rock','gcf1-relief-c3')
  expect(p.locator('#zenName')).to_contain_text('C3')
  p.wait_for_function("inspectGcfOutcrop().painted>0")
  rock=p.evaluate('inspectGcfOutcrop()')
  assert rock['modernSamples']==24 and rock['triangles']==26 and not rock['mixedZ'],rock
  assert p.locator('#gizaConsistencyMethod').count()==1
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  assert not err,err
  print(f'PASS {width}px: 28 black-hole systems, invariant phase switch, searchable asteroids and TNO, Oort, land sites')
