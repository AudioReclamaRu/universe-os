from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import os
os.chdir(Path(__file__).resolve().parents[1])
srv=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/giza/'
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for width,height in [(1363,936),(390,844)]:
  pg=b.new_page(viewport=dict(width=width,height=height),has_touch=width<600,is_mobile=width<600)
  errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.goto(url+'?place=KHUFU_W_RECTANGULAR_CUT')
  pg.locator('#human-actions').get_by_role('button',name='Связи',exact=True).click()
  panel=pg.locator('#giza-inner-ear')
  panel.locator('summary').first.click(timeout=5500)
  expect(panel).to_contain_text('50573')
  expect(panel).to_contain_text('Что ещё не различаем')
  expect(panel).to_contain_text('Что проверить другим способом')
  pg.locator('#ear-control summary').click()
  pg.locator('#ear-control').get_by_role('button',name='Сложить каналы',exact=True).click()
  expect(pg.locator('#ear-control-result')).to_contain_text('0')
  pg.locator('#ear-control').get_by_role('button',name='Посмотреть раздельно',exact=True).click()
  expect(pg.locator('#ear-control-result')).to_contain_text('+1 и −1')
  pg.locator('#ear-control').get_by_role('button',name='Нулевой контроль',exact=True).click()
  expect(pg.locator('#ear-control-result')).to_contain_text('сумма 0 и разность 0')
  panel.locator('#ear-methods summary').click()
  expect(panel).to_contain_text('Астрея',ignore_case=True)
  expect(panel).to_contain_text('Пустота',ignore_case=True)
  search=pg.locator('#human-search')
  search.fill('G I-d')
  pg.locator('#human-results').get_by_role('button',name='G I-d',exact=True).click()
  expect(panel.locator('#ear-place')).to_contain_text('G I-d')
  expect(panel.locator('#ear-place')).not_to_contain_text('50573')
  assert not errors,errors
  pg.close()
 print('EAR_BROWSER_PASS: switch object, cross-domain lessons and blind-channel control at desktop and 390px')
