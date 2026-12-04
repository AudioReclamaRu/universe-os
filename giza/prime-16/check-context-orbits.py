"""Chromium acceptance: modeled orbits are independent of selection, never inventoried Oort members."""
import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright,expect
root=Path(os.environ.get('ATLAS_ROOT',Path(__file__).resolve().parents[2])).resolve()
if not os.environ.get('ATLAS_URL'):
 os.chdir(root)
 server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
 Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('ATLAS_URL') or f'http://127.0.0.1:{server.server_port}/giza/prime-16/'
with sync_playwright() as pw:
 kw=dict(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 if os.environ.get('HTTPS_ATLAS_PROXY'):kw['proxy']={'server':os.environ['HTTPS_ATLAS_PROXY']}
 b=pw.chromium.launch(**kw)
 for width,height in [(1440,1000),(390,844)]:
  p=b.new_page(viewport={'width':width,'height':height},reduced_motion='reduce',is_mobile=width<600,has_touch=width<600)
  err=[]
  p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('window.inspectVisibleSky')
  menu=p.locator('#atlasObjectsMenu')
  def choose(group,attrs):
   if not menu.is_visible(): p.get_by_role('button',name='Объекты',exact=True).click()
   g=menu.locator(f'[data-object-group="{group}"]')
   if g.get_attribute('open') is None:g.locator('summary').click()
   g.locator(attrs).click()
  choose('oort','[data-action="oort-context"]')
  expect(p.locator('#zenName')).to_contain_text('Облако Оорта')
  p.wait_for_function("""inspectVisibleSky().minorOrbits?.['sbdb-20541132']?.segments>0 &&
   inspectVisibleSky().oort.segments>0 && inspectVisibleSky().belts.segments>0""")
  s=p.evaluate("inspectVisibleSky()")
  assert s['kuiperBoundaryAU']==[30,50] and s['belts']['paths']>=3
  assert s['hasOortBodies'] is False
  assert s['oort']['paths']>=3
  assert s['selectedOrbit'] is False
  assert s['minorOrbits']['sbdb-20541132']['selected'] is False
  assert abs(s['minorOrbits']['sbdb-20541132']['aphelionAU']-2625.13)<.1
  assert all(s['minorOrbits'][ident]['segments']>0 for ident in ['sbdb-20090377','sbdb-20136199','sbdb-50666516','sbdb-54526835'])
  choose('minor','[data-atlas-object="sbdb-20541132"]')
  expect(p.locator('#zenName')).to_contain_text('Лелеакухонуа')
  p.wait_for_function("inspectVisibleSky().minorOrbits['sbdb-20541132']?.selected")
  choose('oort','[data-action="oort-inner"]')
  p.wait_for_function("!inspectVisibleSky().selectedOrbit&&inspectVisibleSky().minorOrbits['sbdb-20541132']?.segments>0")
  assert not err,err
  assert p.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
  print(f"PASS {width}px: unselected Leleākūhonua {s['minorOrbits']['sbdb-20541132']['segments']} segments, {len(s['minorOrbits'])} visible SBDB paths, Kuiper+Oort, reselect/back, no fabricated Oort bodies")
