from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import math,os,json
os.chdir(Path(__file__).resolve().parents[2])
srv=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=srv.serve_forever,daemon=True).start()
base=os.getenv('PUBLIC') or f'http://127.0.0.1:{srv.server_port}/giza/'
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for width,height in [(1363,936),(390,844)]:
  pg=b.new_page(viewport=dict(width=width,height=height),has_touch=width<600,is_mobile=width<600)
  err=[];pg.on('pageerror',lambda e:err.append(str(e)))
  pg.goto(base)
  pg.get_by_role('link',name='Дельфин · 3D',exact=True).click(timeout=5000)
  c=pg.locator('#space')
  expect(c).to_have_attribute('data-zoo-object','a79')
  assert c.bounding_box()['y']+100<height
  lookup=pg.get_by_role('searchbox',name='Найти объект')
  lookup.fill('197Au')
  pg.locator('#zoo-results button').first.click()
  expect(c).to_have_attribute('data-zoo-object','n79-118')
  expect(pg.locator('#zoo-facts')).to_contain_text('118 нейтронов')
  geom=c.get_attribute('data-zoo-geometry')
  pg.get_by_role('button',name='Противофаза 180°',exact=True).click()
  read=lambda k:json.loads(c.get_attribute('data-'+k))
  assert max(abs(u+v) for u,v in zip(read('reference'),read('shifted')))<1e-12
  assert c.get_attribute('data-zoo-geometry')==geom
  pg.get_by_role('button',name='Au–Hg на фоне Parker',exact=True).click()
  assert read('sample')==[190,-181,36.4]
  pg.get_by_role('button',name='Модель Au–Hg',exact=True).click()
  pg.get_by_role('button',name='Ветвь +',exact=True).click()
  assert read('plus')==[1,1,1]
  pg.get_by_role('button',name='Ветвь −',exact=True).click()
  pg.get_by_label('Фаза X').fill('23')
  assert read('minus')[1:]==[1, 1] and read('minus')[0]<.95
  start=c.evaluate('c=>c.toDataURL()');c.press('ArrowRight')
  assert start!=c.evaluate('c=>c.toDataURL()')
  pg.get_by_role('checkbox',name='Нулевой контроль').check()
  assert read('plus')==[0,0,0] and read('minus')==[0,0,0]
  pg.get_by_role('link',name='Единый шум →',exact=True).click()
  expect(pg.locator('#giza-input')).to_contain_text('3 точки')
  assert not pg.get_by_role('button',name='180° · вычесть',exact=True).is_visible()
  assert pg.locator('#giza-select option').count()==110
  pg.locator('#giza-select').select_option('KKT_MONUMENT')
  expect(pg.locator('#giza-title')).to_contain_text('Хенткаус')
  expect(pg.locator('#giza-explore')).to_have_attribute('href','../?place=KKT_MONUMENT')
  pg.get_by_role('button',name='Kepler · транзит',exact=True).click()
  expect(pg.locator('#readout')).to_contain_text('6,63')
  before=pg.locator('#chart').evaluate('c=>c.toDataURL()')
  pg.get_by_role('button',name='180° · вычесть',exact=True).click()
  expect(pg.locator('#readout')).to_contain_text('20,74')
  assert before!=pg.locator('#chart').evaluate('c=>c.toDataURL()')
  expect(pg.locator('#conclusion')).to_contain_text('был виден и до')
  pg.get_by_role('button',name='LIGO · помеха',exact=True).click()
  expect(pg.locator('#conclusion')).to_contain_text('не подтверждена')
  pg.get_by_role('button',name='180° · вычесть',exact=True).click()
  expect(pg.locator('#readout')).to_contain_text('-0,01')
  assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth') and not err,err
  pg.get_by_role('link',name='← К 3D «Дельфину»').click()
  expect(pg.get_by_role('link',name='В атлас Гизы')).to_be_visible()
  pg.close()
 print('DOLPHIN RELEASE PASS desktop/mobile: atlas navigation, compressed catalog, fixed antiphase, Parker, legacy controls, archive plot and results')
