import os
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[2])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
u=os.environ.get('ATLAS_URL',f'http://127.0.0.1:{server.server_port}/giza/prime-16/')
with sync_playwright() as q:
 kw=dict(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 if os.environ.get('HTTPS_ATLAS_PROXY'):kw['proxy']={'server':os.environ['HTTPS_ATLAS_PROXY']}
 b=q.chromium.launch(**kw)
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport=dict(width=w,height=h),reduced_motion='reduce')
  errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
  p.goto(u);p.wait_for_function('window.universeModel?.state().observer?.ready')
  for k in [0,12,13,14,20,53]:
   id=f'prime-regional-{k}'
   p.locator('#zenFind').click();p.locator('#zenQuery').fill(id)
   p.locator('#zenResults [data-object-id="'+id+'"]').first.click()
   p.wait_for_function('key=>inspectRegionalPyramidMeshes().rendered.id===key && inspectRegionalPyramidMeshes().rendered.faces>0',arg=id,timeout=10000)
   st=p.evaluate('inspectRegionalPyramidMeshes()')
   assert st['catalog']==50 and len(st['upgraded'])==6
   assert st['rendered']['mode']==('remains' if k==20 else 'original')
   assert st['rendered']['sourceContact'] is False
   assert st['frameUp'][2]>.99,st['frameUp']
   p.locator('#zenEvidence').click();p.locator('#regionalPyramidDetails [data-regional-mode=section]').click()
   p.wait_for_function('inspectRegionalPyramidMeshes().rendered.mode==="section" && inspectRegionalPyramidMeshes().rendered.segments>0',timeout=10000)
   print(w,id,st['rendered']['faces'],p.evaluate('inspectRegionalPyramidMeshes().rendered.segments'),flush=True)
   p.locator('#regionalPyramidDetails [data-regional-mode='+('remains' if k==20 else 'original')+']').click()
   p.wait_for_function('inspectRegionalPyramidMeshes().rendered.mode!=="section"',timeout=10000)
   p.locator('#zenClose').click()
  assert not errs,errs
  assert p.evaluate('document.documentElement.scrollWidth===innerWidth')
  p.close()
 b.close()
