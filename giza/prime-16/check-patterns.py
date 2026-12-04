"""Patterns are explicit comparator layers; preserve the observed scene."""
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
 opts={'executable_path':os.environ.get('CHROME'),'args':['--no-sandbox']}
 if os.environ.get('ATLAS_URL') and os.environ.get('HTTPS_PROXY'):opts['proxy']={'server':os.environ['HTTPS_PROXY']}
 browser=pw.chromium.launch(**opts)
 for width,height in [(1440,1000),(390,844)]:
  p=browser.new_page(viewport={'width':width,'height':height},reduced_motion='reduce',is_mobile=width<600,has_touch=width<600)
  err=[]
  p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('window.inspectPatternAtlas && window.universeModel')
  original=p.locator('#data-pack').text_content()
  p.get_by_role('button',name='Эталоны',exact=True).click()
  expect(p.locator('#patternPanel')).to_be_visible()
  expect(p.locator('#patternReadout')).to_contain_text('апофема')
  p.locator('#patternOverlay').check()
  p.wait_for_function('inspectPatternAtlas().overlayLines===8')
  stats=p.evaluate('inspectPatternAtlas()')
  assert 1.60<stats['comparison']['value']<1.63 and not stats['writesObservedGeometry'],stats
  mode=p.locator('#patternMode')
  for key in ('constants','phi','mandel','julia','tetra','menger','logistic','wave','q7','torv','hex'):
   mode.select_option(key)
   p.wait_for_function('inspectPatternAtlas().drawn>0')
  a=p.evaluate('inspectPatternAtlas()')
  assert a['rms']==0 and a['control']['minus2'] is None and a['control']['one']==3,a
  assert abs(a['alphaDelta']+.062779376509)<1e-8,a
  assert a['referenceCount']==12,a
  p.locator('#patternNoise').fill('70')
  noisy=p.evaluate('inspectPatternAtlas().rms')
  assert noisy>.02
  p.locator('#patternMix').select_option('tri')
  assert p.evaluate('inspectPatternAtlas().rms')!=noisy
  p.locator('#patternNoise').fill('0')
  assert p.evaluate('inspectPatternAtlas().rms')==0
  mode.select_option('compare')
  p.locator('#patternOverlay').uncheck()
  p.locator('#patternClose').click()
  p.locator('#zenFind').click()
  p.locator('#zenQuery').fill('Эрида')
  p.locator('#zenResults [data-object-id="sbdb-20136199"]').click()
  p.get_by_role('button',name='Эталоны',exact=True).click()
  mode.select_option('compare')
  expect(p.locator('#patternReadout')).to_contain_text('афелий/перигелий')
  assert p.evaluate('inspectPatternAtlas().comparison.value>1')
  assert p.locator('#data-pack').text_content()==original
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  assert not err,err
  print(f'PASS {width}px: 12 references, 8 overlay lines, Mandelbrot controls, stable original data, reversible distortion')
