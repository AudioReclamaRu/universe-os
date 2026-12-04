"""Public boot must paint, recover from an incomplete asset, or explain a persistent failure."""
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect
os.chdir(Path(__file__).resolve().parents[2])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('ATLAS_URL',f'http://127.0.0.1:{server.server_port}/giza/prime-16/')
start='atlas-start-169.js'
survey='atlas-surveys-169.json'
runtime='atlas-runtime-169.js'
def ready(page):
 expect(page.locator('#load-status')).to_have_attribute('data-state','ready',timeout=20000)
 expect(page.locator('#scene')).to_be_visible()
 assert page.evaluate('universeModel.state().catalog')==55877
 expect(page.get_by_role('slider')).to_have_count(1)
with sync_playwright() as pw:
 kw={'executable_path':os.environ.get('CHROME'),'args':['--no-sandbox']}
 if os.environ.get('HTTPS_ATLAS_PROXY'):kw['proxy']={'server':os.environ['HTTPS_ATLAS_PROXY']}
 b=pw.chromium.launch(**kw)
 p=b.new_page()
 old=os.environ.get('OLD_ATLAS')
 if old:
  # An interrupted body with no trustworthy size header used to leave the static status forever.
  truncated=Path(old).read_bytes()[:4*1024*1024]
  p.route('**/boot-old/',lambda q:q.fulfill(status=200,content_type='text/html; charset=utf-8',body=truncated))
  p.goto(f'http://127.0.0.1:{server.server_port}/boot-old/')
  expect(p.locator('#load-status')).to_contain_text('Загружаю закреплённые съёмки Гизы и каталог CF4')
  assert not p.evaluate('!!window.universeModel')
  print('REPRO: interrupted old response gives exact reported permanent status',flush=True)
  p.close()
 p=b.new_page()
 p.add_init_script('Object.defineProperty(window,"DecompressionStream",{value:undefined})')
 def csp(q):
  received=q.fetch()
  q.fulfill(response=received,headers={**received.headers,'Content-Security-Policy':"script-src 'self'"})
 p.route(lambda u:u==url,csp)
 p.goto(url,wait_until='domcontentloaded');ready(p);p.close()
 p=b.new_page()
 intercepted=[]
 def partial(q):
  intercepted.append(q.request.url)
  if len(intercepted)==1:q.fulfill(status=200,content_type='application/json',body='{"giza":')
  else:q.continue_()
 p.route('**/'+survey+'*',partial)
 p.goto(url,wait_until='domcontentloaded');ready(p)
 assert len(intercepted)==2 and 'retry=' in intercepted[-1],intercepted
 p.close()
 p=b.new_page()
 p.route('**/'+runtime+'*',lambda q:q.abort())
 p.goto(url,wait_until='domcontentloaded')
 expect(p.locator('#load-status')).to_have_attribute('data-state','error',timeout=20000)
 expect(p.locator('#load-status')).to_contain_text('модуль 3D недоступен')
 expect(p.locator('#scene')).to_be_hidden()
 p.unroute('**/'+runtime+'*')
 p.get_by_role('link',name='Открыть заново').click()
 ready(p);p.close()
 p=b.new_page()
 p.route('**/'+start,lambda q:q.abort())
 p.goto(url,wait_until='domcontentloaded')
 expect(p.get_by_role('link',name='Открыть заново')).to_be_visible()
 expect(p.locator('#scene')).to_be_hidden()
 p.close()
 print('BOOT PASS: no inline scripts or browser gzip API; partial data auto-recovers; failed module and blocked bootstrap offer retry',flush=True)
 b.close()
