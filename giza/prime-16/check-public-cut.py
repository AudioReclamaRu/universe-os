"""Public button reaches the combined cut; room sources and coverage stay distinct."""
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
   p=browser.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce',is_mobile=w<600,has_touch=w<600)
   errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
   p.goto(url,wait_until='domcontentloaded')
   p.wait_for_function('window.universeModel')
   b=p.get_by_role('button',name='Общий разрез пирамид Гизы')
   expect(b).to_be_visible()
   expect(b).to_have_attribute('aria-pressed','false')
   b.click()
   p.wait_for_function('universeModel.state().world.owners.length===11 && universeModel.state().world.features.length===77')
   w0=p.evaluate('universeModel.state().world')
   assert all(x in w0['features'] for x in ('khufu-relief-davison','khufu-relief-wellington','khufu-relief-nelson','khufu-relief-arbuthnot','khufu-relief-campbell','khufu-davison-original-access','khufu-grotto-witness','mk-niche-e1','mk-niche-e4','mk-niche-n2','mk-granite-vault','GIII_C-room'))
   assert not any('vyse-shaft' in x for x in w0['features'])
   expect(b).to_have_attribute('aria-pressed','true')
   for _ in range(3):p.locator('#zenMinus').click()
   p.wait_for_function('universeModel.state().scale>3.6 && universeModel.state().world.owners.length===11')
   b.click()
   p.wait_for_function('universeModel.state().world.features.length===0')
   expect(b).to_have_attribute('aria-pressed','false')
   p.goto(url+join+'place=giza-cut',wait_until='domcontentloaded')
   p.wait_for_function('window.universeModel && universeModel.state().world.owners.length===11')
   assert not errors,errors
   print(f'PASS {w}: public button opens and removes 77 elements across 11 pyramids in one scene; visible when zooming out',flush=True)
   p.close()
