from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import os,json
os.chdir(Path(__file__).resolve().parents[2])
srv=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=srv.serve_forever,daemon=True).start()
base=os.getenv('PUBLIC') or f'http://127.0.0.1:{srv.server_port}/giza/'
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for width,height in [(1363,936),(390,844)]:
  pg=b.new_page(viewport=dict(width=width,height=height),has_touch=width<600,is_mobile=width<600)
  errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.goto(base)
  pg.get_by_role('link',name='Дельфин · 3D',exact=True).click(timeout=5000)
  expect(pg.get_by_role('heading',name='Соседняя скрутка')).to_be_visible(timeout=5000)
  c=pg.locator('#space')
  expect(c).to_be_visible()
  assert c.bounding_box()['y']<310
  assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth')
  amp=lambda k:json.loads(c.get_attribute('data-'+k))
  assert amp('plus')==[0,0,-.5] and amp('minus')==[0,0,-.5]
  start=c.evaluate('c=>c.toDataURL()')
  pg.get_by_role('button',name='Ветвь +',exact=True).click()
  assert amp('plus')==[1,1,1] and amp('minus')!=[1,1,1]
  assert start!=c.evaluate('c=>c.toDataURL()')
  pg.get_by_role('button',name='Ветвь −',exact=True).click()
  assert amp('minus')==[1,1,1]
  pg.get_by_label('Фаза X').fill('23')
  assert amp('minus')[1:]==[1,1] and amp('minus')[0]<.95
  c.focus()
  start=c.evaluate('c=>c.toDataURL()')
  c.press('ArrowRight')
  assert start!=c.evaluate('c=>c.toDataURL()')
  pg.get_by_role('checkbox',name='Нулевой контроль').check()
  assert amp('plus')==[0,0,0] and amp('minus')==[0,0,0]
  assert not errors,errors
  pg.close()
 print('DOLPHIN BROWSER PASS: navigation, both branches, independent phase, camera, null, desktop/mobile')
