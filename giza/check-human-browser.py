from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import os,json
os.chdir(Path(__file__).resolve().parents[1])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/giza/'
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for width,height in [(1363,936),(390,844)]:
  pg=b.new_page(viewport=dict(width=width,height=height),has_touch=width<600,is_mobile=width<600)
  errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.goto(url)
  expect(pg.locator('#human-entry')).to_be_visible(timeout=5000)
  expect(pg.locator('#view-spatial')).to_be_visible()
  canvas=pg.locator('#spatial-canvas')
  assert canvas.bounding_box()['width']>width*.54
  assert canvas.bounding_box()['y']<460
  expect(canvas).to_have_attribute('data-rendered','15')
  pg.locator('#human-overview').click()
  expect(canvas).to_have_attribute('data-rendered','12010')
  pg.locator('#human-overview').click()
  expect(canvas).to_have_attribute('data-rendered','15')
  search=pg.locator('#human-search')
  search.fill('радиатор')
  results=pg.locator('#human-results')
  expect(results).to_contain_text('не установлен')
  results.get_by_role('button',name='Прямоугольная выемка к западу от Хуфу',exact=True).click()
  expect(pg.locator('#human-insight')).to_contain_text('Прямоугольная выемка')
  expect(pg.locator('#view-spatial')).to_be_visible()
  expect(pg.locator('#sp-passport')).to_contain_text('50573')
  pg.locator('#human-actions').get_by_role('button',name='Связи',exact=True).click()
  expect(pg.locator('#view-relation')).to_be_visible()
  expect(pg.locator('#giza-object-detail')).to_contain_text('50573')
  assert pg.locator('#giza-rel-ego').is_checked()
  pg.locator('#human-actions').get_by_role('button',name='Промеры',exact=True).click()
  expect(pg.locator('#view-campaign')).to_be_visible()
  expect(pg.locator('#camp-passport')).to_contain_text('GDFS-2016:003340')
  assert 'place=KHUFU_W_RECTANGULAR_CUT' in pg.url
  pg.reload()
  expect(pg.locator('#human-insight')).to_contain_text('Прямоугольная выемка')
  expect(pg.locator('#giza-adapt-indicator')).to_contain_text('По данным текущего выпуска')
  gold=pg.locator('#human-auhg')
  expect(gold).to_be_visible()
  expect(gold).to_contain_text('50573')
  expect(gold).to_contain_text('Не измерено')
  expect(gold).to_contain_text('Ртутное разбавление')
  expect(gold).to_contain_text('Гипотезу не засчитываем')
  expect(gold.get_by_role('link',name='Проверить Канал в «Дельфине»')).to_have_attribute('href','dolphin/archive.html')
  pg.goto(url+'?utm_source=chatgpt.com&place=KHUFU_W_RECTANGULAR_CUT')
  expect(gold).to_be_visible()
  expect(gold.locator('summary')).to_contain_text('Золотая форма')
  assert gold.evaluate('(el)=>el.open')
  assert pg.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
  pg.goto(url+'?place=KHUFU_PYRAMID')
  expect(pg.locator('#human-insight')).to_be_visible()
  expect(gold).to_have_count(0)
  assert not errors,errors
  pg.close()
 # Replay one new scoped survey record through the actual registry refresh,
 # not by calling the rendering function; synthetic data stays in this test only.
 pg=b.new_page(viewport=dict(width=1363,height=936))
 pg.clock.install()
 baseline=json.loads(Path('giza/registry.json').read_text())
 updated=json.loads(json.dumps(baseline))
 updated['revision']='test-only-new-field-reading'
 updated['points'].append({'id':'TEST-GID:1','object':'GI_D','source':'HAWASS_GID','locator':'synthetic browser fixture',
    'E':500123.0,'N':99700.0,'Z':None,'crs':'TEST_LOCAL','datum':'XY fixture only','unit':'m',
    'evidence':'published_measured_point','control_monument':False,'frame_id':'TEST_LOCAL'})
 pub={'updated':False}
 pg.route('**/registry.json?*',lambda route:route.fulfill(json=updated if pub['updated'] else baseline))
 pg.goto(url+'?place=GI_D')
 expect(pg.locator('#human-insight')).to_contain_text('G I-d')
 expect(pg.locator('#human-state')).to_contain_text('оценка')
 initial=pg.locator('#human-next').inner_text()
 pub['updated']=True
 pg.clock.fast_forward(31000)
 expect(pg.locator('#human-state')).to_contain_text('полевые точки')
 expect(pg.locator('#human-next')).to_contain_text('вторую полевую точку')
 assert pg.locator('#human-next').inner_text()!=initial
 expect(pg.locator('#giza-adapt-indicator')).to_contain_text('Следующий шаг пересчитан')
 expect(pg.locator('#human-summary')).to_contain_text('Высота в этой привязке неизвестна')
 accepted_next=pg.locator('#human-next').inner_text()
 # Known old release reappears after a newer one. Do not lose accepted evidence.
 pub['updated']=False
 pg.clock.fast_forward(31000)
 expect(pg.locator('#conn-lbl')).to_contain_text('REPLAYED_REVISION')
 expect(pg.locator('#human-state')).to_contain_text('полевые точки')
 assert pg.locator('#human-next').inner_text()==accepted_next
 pg.close()
 print('HUMAN_BROWSER_PASS: desktop, 390 px, alias, 3D, Relation Skeleton, observations, deep link and actual registry refresh')
