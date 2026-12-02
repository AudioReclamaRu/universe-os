from playwright.sync_api import sync_playwright,expect
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from pathlib import Path
import os,json
os.chdir(Path(__file__).resolve().parents[1])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/giza/'
d=json.loads(Path('giza/registry.json').read_text())
with sync_playwright() as pw:
 b=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for width,height in [(1440,1000),(1100,720)]:
  pg=b.new_page(viewport=dict(width=width,height=height))
  errors=[];pg.on('pageerror',lambda e: errors.append(str(e)))
  pg.goto(url)
  for a in d['plateau_control_anchors']+d['plateau_survey_features']:
   pg.locator('.ltab[data-layer="relation"]').click()
   pg.locator('#giza-rel-object').select_option(a['object'])
   detail=pg.locator('#giza-object-detail')
   expect(detail).to_contain_text(a['object'])
   expect(detail).to_contain_text('контроль' if 'ref' in a else a['feature'])
   detail.get_by_role('button',name='ПОКАЗАТЬ В 3D →').click()
   expect(pg.locator('#giza-sp-object-link')).to_contain_text(a['object'])
   expect(pg.locator('#sp-passport')).to_contain_text(a.get('ref',a.get('feature')))
  pg.locator('.ltab[data-layer="relation"]').click()
  pg.locator('#giza-rel-object').select_option('KHUFU_W_RECTANGULAR_CUT')
  pg.locator('#giza-object-detail').get_by_role('button',name='ТОЧКИ В OBSERVATIONS →').click()
  expect(pg.locator('#camp-passport')).to_contain_text('50573')
  expect(pg.locator('#camp-passport')).to_contain_text('GDFS-2016:003340')
  pg.locator('.ltab[data-layer="relation"]').click()
  pg.locator('#giza-rel-object').select_option('GI_D')
  expect(pg.locator('#giza-object-detail')).to_contain_text('размещение в общей 3D сетке запрещено')
  pg.locator('#giza-rel-object').select_option('KHUFU_WEST_BEDROCK_TROUGH')
  expect(pg.locator('#giza-object-detail')).to_contain_text('не тождество')
  pg.locator('#giza-rel-object').select_option('KKT_BASIN_LIMESTONE')
  pg.locator('#giza-object-detail').get_by_role('button',name='ПОКАЗАТЬ В 3D →').click()
  expect(pg.locator('#giza-frame')).to_have_value('KKT_FIG3_CORE_PLAN')
  expect(pg.locator('#giza-observer-mode')).to_have_value('PLAN')
  assert pg.locator('#giza-observer-mode option[value="XYZ"]').evaluate('(el) => el.disabled')
  pg.locator('.ltab[data-layer="campaign"]').click()
  pg.locator('#giza-document-observations summary').click()
  pg.locator('#giza-doc-filter').select_option('TAVARES_ETAL_BIFAO114_2015')
  expect(pg.locator('[data-observation-id="KKT_CORE_BOTTOM:A1"]')).to_contain_text('12.66')
  expect(pg.locator('[data-observation-id="KKT_CORE_BOTTOM:A2"]')).to_contain_text('не известняка')
  expect(pg.locator('[data-observation-id="KKT_CORE_BOTTOM:A3"]')).to_contain_text('кровля породы не измерена')
  assert not errors,errors
  pg.close()
 print('PASS 2 viewports: 24 linked controls/features each, G I-d not placed, west identity unclaimed; zero browser errors')
