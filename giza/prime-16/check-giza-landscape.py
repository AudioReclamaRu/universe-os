"""One real map: local foundation and both Nile contexts stay spatially and epistemically distinct."""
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
 kw={'executable_path':os.environ.get('CHROME'),'args':['--no-sandbox']}
 if os.environ.get('HTTPS_ATLAS_PROXY'):kw['proxy']={'server':os.environ['HTTPS_ATLAS_PROXY']}
 b=pw.chromium.launch(**kw)
 for w,h in [(1440,1000),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce',is_mobile=w<600,has_touch=w<600)
  err=[];p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('window.universeModel && window.inspectGizaLandscape')
  expect(p.get_by_role('slider')).to_have_count(1)
  def go(identifier):
   p.locator('#zenFind').click()
   p.locator('#zenQuery').fill(identifier)
   p.locator(f'#zenResults [data-object-id="{identifier}"]').click()
   p.wait_for_function('id=>universeModel.state().focus===id',arg=identifier)
  p.get_by_role('button',name='Объекты',exact=True).click()
  g=p.locator('[data-object-group="landscape"]')
  g.locator('summary').click()
  g.locator('[data-atlas-object="giza-landscape"]').click()
  p.wait_for_function('inspectGizaLandscape().frame.water===0 && inspectGizaLandscape().frame.antique>5 && inspectPrimeEarth().nile.frame.mapped>0')
  a=p.evaluate('inspectGizaLandscape()')
  assert a['heights']==10450 and a['detailHeights']==6708 and a['waterCells']==1832 and a['frame']['ground']>400,a
  assert not a['registeredSurveyZ'] and a['ancientScope']=='FIGURE_DIGITISED_HYPOTHESIS_NO_SHORELINE',a
  markers=p.evaluate("['giza-bedrock','khufu-paleo-nile','nile-giza'].map(universeModel.screen)")
  assert all(q and 0<q[0]<w and 0<q[1]<h for q in markers),markers
  im=os.environ.get('GIZA_LANDSCREEN')
  if im:p.screenshot(path=f'{im}-{w}-overview.png')
  go('giza-bedrock')
  p.wait_for_function('inspectGizaLandscape().frame.footings===3 && inspectGizaLandscape().frame.detail>200 && inspectGizaLandscape().frame.section===24 && inspectGizaLandscape().bedrockEnvelope.faces>20 && universeModel.state().plateau.faces>30')
  expect(p.locator('#objectDetail')).to_contain_text('формации Мокаттам')
  if im:p.screenshot(path=f'{im}-{w}-bedrock.png')
  go('khufu-core-g1')
  expect(p.locator('#objectDetail')).to_contain_text('8.9 м')
  go('nile-giza')
  p.wait_for_function('inspectGizaLandscape().frame.water>25')
  expect(p.locator('#objectDetail')).to_contain_text('1984–2021')
  p.goto(url+('&' if '?' in url else '?')+'place=giza-landscape',wait_until='domcontentloaded')
  p.wait_for_function("window.universeModel && universeModel.state().focus==='giza-landscape' && inspectGizaLandscape().frame.water===0 && inspectGizaLandscape().frame.antique>5")
  assert not err,err
  print(f'PASS {w}: overview, Giza footings, ancient trace and published core, modern Nile',flush=True)
 b.close()
