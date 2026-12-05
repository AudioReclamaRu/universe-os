from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect
os.chdir(Path(__file__).resolve().parents[2])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
root=os.environ.get('ATLAS_URL',f'http://127.0.0.1:{server.server_port}/giza/prime-16/')
url=root+('&' if '?' in root else '?')+'place=giza-paleo-50-10'
with sync_playwright() as pw:
 kw=dict(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 if os.environ.get('HTTPS_ATLAS_PROXY'):kw['proxy']={'server':os.environ['HTTPS_ATLAS_PROXY']}
 b=pw.chromium.launch(**kw)
 for w,h in [(1280,920),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce',is_mobile=w<600,has_touch=w<600)
  err=[];p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('window.universeModel && window.inspectPaleoGeology && inspectPaleoGeology().active && inspectPaleoGeology().faces>50')
  r=p.evaluate('inspectPaleoGeology()');print(w,r,flush=True)
  assert r['patches']==3 and r['khentkaus']['coreMinAtCorners']>=10 and r['c3Samples']==24 and not r['repereZUsed'] and not r['pastSurfaceMeasured'] and not r['archaeologicalFrameDrawn']
  p.locator('#gizaPaleoEvidence summary').click()
  assert '20,7' in p.locator('#gizaPaleoEvidence').inner_text()
  p.locator('#gizaPaleoQuickAge').select_option('10')
  p.wait_for_function('inspectPaleoGeology().ka===10 && document.querySelector("#metric").textContent.includes("10")')
  assert p.evaluate('inspectPaleoGeology().faces')==r['faces']
  assert 'Ранний голоцен' in p.locator('#gizaPaleoEvidence').inner_text() and '20,7' not in p.locator('#gizaPaleoEvidence').inner_text()
  e=p.evaluate('inspectPaleoGeology().evidence');assert [v['scope'] for v in e]==['GIZA_LOCAL_GAP','NILE_SUDAN_NOT_GIZA','GLOBAL_SEA_NOT_GIZA_WATER_LEVEL']
  p.goto(url.replace('50-10','gcf1-c0'),wait_until='domcontentloaded')
  p.wait_for_function('window.universeModel && inspectPaleoGeology().active && inspectPaleoGeology().faces>80')
  p.mouse.move(w*.5,h*.47)
  p.mouse.wheel(0,-920)
  p.wait_for_function('inspectPaleoGeology().faces>20')
  p.get_by_role('button',name='Памятники',exact=True).click()
  p.wait_for_function('window.universeModel && !inspectPaleoGeology().selected')
  p.goto(url.replace('giza-paleo-50-10','gcf1-relief-c3'),wait_until='domcontentloaded')
  p.wait_for_function("window.universeModel && universeModel.state().focus==='gcf1-relief-c3' && !inspectPaleoGeology().active && inspectGcfOutcrop().modernSamples===24")
  p.get_by_role('button',name='Объекты',exact=True).click()
  g=p.locator('[data-object-group=landscape]');g.locator('summary').click();g.locator('[data-atlas-object=giza-paleo-50-10]').click()
  p.wait_for_function('inspectPaleoGeology().active && inspectPaleoGeology().faces>100')
  expect(p.locator('#primeCutPublic')).to_be_hidden()
  assert not err,err
  p.close()
 b.close()
