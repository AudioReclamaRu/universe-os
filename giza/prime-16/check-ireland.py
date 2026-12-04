"""Public location statuses and modeled Poulnabrone are visibly distinct."""
import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright,expect
os.chdir(Path(__file__).resolve().parents[2])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('ATLAS_URL',f'http://127.0.0.1:{server.server_port}/giza/prime-16/')
join='&' if '?' in url else '?'
with sync_playwright() as pw:
 kw=dict(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 if os.environ.get('HTTPS_ATLAS_PROXY'):kw['proxy']={'server':os.environ['HTTPS_ATLAS_PROXY']}
 with pw.chromium.launch(**kw) as browser:
  for w,h in [(1440,1000),(390,844)]:
   p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
   errors=[]; p.on('pageerror',lambda e: errors.append(str(e)))
   p.goto(url+join+'place=irish-smr',wait_until='domcontentloaded')
   p.wait_for_function("window.inspectIrishMegalths && universeModel.state().focus==='irish-smr' && inspectIrishMegalths().frame.drawn>80")
   a=p.evaluate('inspectIrishMegalths()')
   assert [a['inventory'],a['frame']['located'],a['unlocated'],a['relocated']]==[6935,6166,698,71],a
   def find(phrase,identifier):
    p.locator('#zenFind').click()
    p.locator('#zenQuery').fill(phrase)
    p.locator(f'#zenResults [data-object-id="{identifier}"]').click()
    p.wait_for_function('id=>universeModel.state().focus===id',arg=identifier)
   find('CL009-034001-','prime-megalith-poulnabrone')
   p.wait_for_function('inspectPrimeEarth().monumentFrame.faces>25')
   expect(p.locator('#objectDetail')).to_contain_text('1,2 / 1,4 / 1,1')
   find('CL005-157----','smr-CL005-157----')
   expect(p.locator('#objectDetail')).to_contain_text('Реестр не даёт пригодной точки')
   assert p.evaluate("universeModel.screen('smr-CL005-157----')") is None
   find('CL021A004----','smr-CL021A004----')
   expect(p.locator('#objectDetail')).to_contain_text('Опорная точка')
   p.wait_for_function("inspectIrishMegalths().frame.drawn>0")
   assert p.evaluate("universeModel.screen('smr-CL021A004----')") is not None
   assert not errors,errors
   print(f'PASS {w}: 6,935 searchable, 6,166 eligible for map, unknown untouched, Poulnabrone model opens',flush=True)
   p.close()
