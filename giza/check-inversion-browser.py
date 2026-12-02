from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parents[1])
s=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler);Thread(target=s.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{s.server_port}/giza/?utm_source=chatgpt.com&place=KHUFU_W_RECTANGULAR_CUT'
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for width,height in [(1363,936),(390,844)]:
  p=b.new_page(viewport=dict(width=width,height=height),has_touch=width<600,is_mobile=width<600)
  err=[];p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url)
  expect(p.locator('#sp-passport')).to_contain_text('50573')
  expect(p.locator('#human-auhg')).to_be_visible()
  assert p.locator('#universe-scroll').count()==1
  assert p.evaluate("document.getElementById('view-spatial').compareDocumentPosition(document.getElementById('universe-scroll')) & Node.DOCUMENT_POSITION_FOLLOWING")!=0
  host=p.locator('#universe-scroll')
  if width>600:
   p.mouse.move(7, height-90)
   for _ in range(14):
    if p.evaluate("document.querySelector('#universe-scroll').getBoundingClientRect().top < 300"):break
    p.mouse.wheel(0, 420);p.wait_for_timeout(120)
   assert p.evaluate("document.querySelector('#universe-scroll').getBoundingClientRect().top < 300")
  else:
   p.evaluate("window.scrollTo(0,document.querySelector('#universe-scroll').getBoundingClientRect().top+scrollY-80)")
  expect(host.locator('#count')).to_have_attribute('data-total','55877',timeout=15000)
  inv=host.get_by_role('button',name='Инверсия информативности')
  expect(inv).to_be_visible()
  expect(inv).to_have_attribute('aria-pressed','true')
  matrix=host.locator('#coverage-cells')
  expect(matrix).to_have_attribute('data-sectors','144')
  assert sum(map(int,matrix.evaluate("(m)=>Array.from(m.options,o=>o.dataset.rows)"))) == int(matrix.get_attribute('data-rows'))
  assert matrix.get_attribute('data-partition-total')=='55877'
  expect(host.locator('#coverage-card')).to_contain_text('не доказывает пустоту')
  host.locator('#coverage-shell').select_option('0')
  values=matrix.evaluate("(m)=>Array.from(m.options,o=>Number(o.dataset.rows))")
  zero=values.index(0);matrix.select_option(str(zero))
  expect(host.locator('#coverage-card')).to_contain_text('0 галактик')
  expect(host.locator('#coverage-card')).to_contain_text('Не оценена')
  inv.click()
  expect(inv).to_have_attribute('aria-pressed','false')
  expect(host.locator('#coverage-card')).to_be_hidden()
  sid=p.url
  expect(host.get_by_role('heading',name='Наш участок Вселенной')).to_be_visible()
  host.locator('#find').fill('M87');host.locator('#find').press('Enter')
  expect(host.locator('#card')).to_contain_text('M87')
  assert p.url==sid
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  org=p.evaluate('scrollY')
  host.locator('#back-giza').click()
  p.wait_for_function('scrollY < '+str(org))
  expect(p.locator('#sp-passport')).to_contain_text('50573')
  assert not err,err
 print('SCROLL_ATLAS_PASS: same URL, Giza 3D, native scroll, all 55877, M87, return, two viewports')
