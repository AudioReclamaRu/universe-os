from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import os,math
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright,expect
os.chdir(Path(__file__).resolve().parents[2])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
url=os.environ.get('ATLAS_URL',f'http://127.0.0.1:{server.server_port}/giza/prime-16/')
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
 for w,h in [(1440,900),(390,844)]:
  p=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce',is_mobile=w<600,has_touch=w<600)
  err=[];p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(url,wait_until='domcontentloaded')
  p.wait_for_function('window.universeModel && inspectPrimeApex().visible.length>=3')
  data=p.evaluate('inspectPrimeApex()')['caps']
  core=[x for x in data if x['status']=='SCENARIO']
  assert len(core)==3 and len(set(round(x['height'],3) for x in core))==3
  assert all(x['material'] is None for x in core)
  gid=[x for x in data if x['status']=='DORNER_RECONSTRUCTION'][0]
  assert (gid['width'],gid['breadth'],gid['height'],gid['tenon'])==(1.123,1.112,.709,.072)
  j=[x for x in data if x['status']=='JANOSI_FRAGMENT_RECONSTRUCTION'][0]
  assert (j['width'],j['breadth'],j['recess'],j['seatFaces'])==(1.125,1.125,{'width':.525,'depth':.075},9)
  assert math.isclose(j['height'],1.125/2*9/7) and j['top']!=gid['top']
  p.get_by_role('button',name='Объекты',exact=True).click()
  menu=p.locator('[data-object-group=pyramidions]')
  menu.locator('summary').click()
  menu.get_by_role('button',name='G I-d · пирамидион Дорнера').click()
  p.wait_for_function("universeModel.state().focus==='GI_D:material:2' && inspectPrimeApex().visible.includes('GI_D:material:2')")
  if os.environ.get('APEX_SHOT'):p.screenshot(path=f'/tmp/gid-{w}.png')
  p.get_by_role('button',name='Объекты',exact=True).click()
  if not menu.evaluate('(el)=>el.open'):menu.locator('summary').click()
  menu.get_by_role('button',name='G III-a · пирамидион Яноши').click()
  p.wait_for_function("inspectPrimeApex().visible.includes('GIII_A:material:2') && universeModel.state().focus==='GIII_A:material:2'")
  p.get_by_role('button',name='Наблюдения, связи и источники').click()
  p.get_by_role('button',name='Разрез посадочной выемки').click()
  p.wait_for_function('inspectPrimeApex().seatPainted')
  p.get_by_role('button',name='Закрыть свидетельства').click()
  if os.environ.get('APEX_SHOT'):p.screenshot(path=f'/tmp/g3-seat-{w}.png')
  p.get_by_role('button',name='Поиск объектов',exact=True).click()
  p.get_by_role('searchbox',name='Найти объект').fill('второй сфинкс')
  p.get_by_role('button',name='Второй Сфинкс · исходная скала Хенткаус',exact=True).click()
  p.wait_for_function("window.universeModel && inspectPaleoGeology().active && inspectPaleoGeology().patches===3 && inspectPaleoGeology().faces>100 && universeModel.state().focus==='giza-paleo-kkt'")
  expect(p.locator('#zenName')).to_contain_text('Второй Сфинкс')
  k=p.evaluate('inspectPaleoGeology()')
  assert k['patches']==3 and k['khentkaus']['coreMinAtCorners']>=10 and not k['khentkaus']['masonry'],k
  assert math.dist(k['khentkaus']['anchor'],k['markerXY'])>28 and not k['archaeologicalFrameDrawn']
  if os.environ.get('APEX_SHOT'):p.screenshot(path=f'/tmp/kkt-{w}.png')
  p.goto(url+'?place=KHAFRE_PYRAMID%3Amaterial%3A2',wait_until='domcontentloaded')
  p.wait_for_function("window.universeModel && universeModel.state().focus==='KHAFRE_PYRAMID:material:2' && inspectPrimeApex().visible.includes('KHAFRE_PYRAMID:material:2')")
  if os.environ.get('APEX_SHOT'):p.screenshot(path=f'/tmp/khafre-cap-{w}.png')
  p.goto(url+'?place=GIII_A%3Amaterial%3A2',wait_until='domcontentloaded')
  p.wait_for_function("window.universeModel && universeModel.state().focus==='GIII_A:material:2' && inspectPrimeApex().visible.includes('GIII_A:material:2')")
  assert not p.evaluate('inspectPrimeApex().seatPainted')
  assert not err,err
  print(f'PASS {w}: three cap scenarios, Dorner and Janosi reconstructions, visible G III-a seat section',flush=True)
  p.close()
 b.close()
