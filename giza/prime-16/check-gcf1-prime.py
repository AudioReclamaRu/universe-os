from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright, expect
os.chdir(Path(__file__).resolve().parents[2])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('ATLAS_URL',f'http://127.0.0.1:{server.server_port}/giza/prime-16/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for width,height in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':width,'height':height},reduced_motion='reduce',is_mobile=width<600,has_touch=width<600)
  err=[];p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('window.universeModel && inspectGcfOutcrop().primeFaces>0')
  p.get_by_role('button',name='Поиск объектов',exact=True).click()
  p.get_by_role('searchbox',name='Найти объект').fill('второй скальный выступ')
  p.get_by_role('button',name='Второй скальный выступ у Хенткаус · GCF1',exact=True).click()
  p.wait_for_function("window.universeModel && universeModel.state().focus==='GCF1_MEMBER_III_OUTCROP' && inspectGcfOutcrop().primeFaces>100")
  data=p.evaluate('inspectGcfOutcrop()')
  assert data['painted']==0 and data['modernSamples']==24 and not data['primeUsesRepereZ'] and not data['pastSurfaceAdmitted'],data
  p.locator('#zenPlus').click()
  p.wait_for_function('inspectGcfOutcrop().primeFaces>90')
  p.get_by_role('button',name='Наблюдения, связи и источники').click()
  expect(p.locator('#objectDetail')).to_contain_text('контур, высота и объём достроены')
  p.get_by_role('button',name='Современный обмер · C3',exact=True).click()
  p.wait_for_function("window.universeModel && universeModel.state().focus==='gcf1-relief-c3' && inspectGcfOutcrop().painted>0")
  assert p.evaluate('inspectGcfOutcrop().primeFaces')==0
  p.get_by_role('button',name='Вернуться к скале Прайм',exact=True).click()
  p.wait_for_function("window.universeModel && universeModel.state().focus==='GCF1_MEMBER_III_OUTCROP' && inspectGcfOutcrop().primeFaces>100")
  p.get_by_role('button',name='Закрыть свидетельства',exact=True).click()
  if os.environ.get('GCF_SCREENSHOT'):
   p.screenshot(path=f'/tmp/gcf-prime-{width}.png')
  p.goto(url+'?place=GCF1_MEMBER_III_OUTCROP',wait_until='domcontentloaded')
  p.wait_for_function("window.universeModel && universeModel.state().focus==='GCF1_MEMBER_III_OUTCROP' && inspectGcfOutcrop().primeFaces>100")
  assert not err,err
  print(f'{width} px: {data}',flush=True)
  p.close()
 b.close()
