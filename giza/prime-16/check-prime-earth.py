"""One continuous scene: evidence in geometry, present-day data stays archival."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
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
   errors=[]
   p.on('pageerror',lambda e: errors.append(str(e)))
   p.goto(url+join+'place=prime-nile',wait_until='domcontentloaded')
   p.wait_for_function("window.inspectPrimeEarth && universeModel.state().focus==='prime-nile' && inspectPrimeEarth().egyptFaces>200")
   d=p.evaluate('inspectPrimeEarth()')
   assert d['grid']['width']==144 and d['grid']['height']==72 and len(d['grid']['sha'])==64
   assert d['grid']['seam']==0 and d['grid']['samples'][0]>3000 and d['grid']['samples'][1]<-3000,d
   assert d['nile']['mapped']==9 and d['nile']['projected']==7 and d['nile']['schematic']>=9 and not d['nile']['banksInferred'],d
   assert d['nile']['frame']['mapped']>35 and d['nile']['frame']['projected']>15 and p.evaluate('inspectGizaLandscape().frame.water')==0
   expect(p.get_by_role('slider')).to_have_count(1)
   def go(identifier):
    p.locator('#zenFind').click()
    p.locator('#zenQuery').fill(identifier)
    p.locator(f'#zenResults [data-object-id="{identifier}"]').click()
    p.wait_for_function('id=>universeModel.state().focus===id',arg=identifier)
   go('prime-nile-basin')
   p.wait_for_function("inspectPrimeEarth().nile.frame.schematic>=30 && universeModel.state().planetPortrait.frame?.evidence==='NOAA_ETOPO_DISPLAY_2_5_DEG'")
   go('prime-megaliths')
   p.wait_for_function('inspectPrimeEarth().monumentFrame.markers>=2')
   data=p.evaluate('inspectPrimeEarth().sites')
   assert len(data)>=12 and len({s['id'] for s in data})==len(data) and min(s['parts'] for s in data)>0
   assert {'human-trace-stonehenge','human-trace-gobekli','prime-megalith-ganghwa-dolmen','human-trace-nan-madol'}<={s['id'] for s in data}
   for id0 in ['human-trace-stonehenge','prime-megalith-ganghwa-dolmen','human-trace-gobekli']:
    go(id0)
    p.wait_for_function('inspectPrimeEarth().monumentFrame.faces>5')
    expect(p.locator('#objectDetail')).to_contain_text('нулевая высота локальная')
   go('richat')
   p.wait_for_function('inspectPrimeEarth().richat.geometryDrawn===6')
   a=p.evaluate('inspectPrimeEarth().richat')
   assert not a['pointRegistration'] and a['inputs']['breccia']['minimumReportedThicknessM']==40
   assert a['inputs']['section']['outer']['radiusKm']==[7,8]
   rc=p.locator('#scene').bounding_box();x,y=rc['x']+rc['width']*.45,rc['y']+rc['height']*.43
   p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+42,y+13,steps=6);p.mouse.up()
   p.wait_for_function('v=>JSON.stringify(inspectPrimeEarth().richat.rotationCamera)!==JSON.stringify(v)',arg=a['rotationCamera'])
   assert not errors,errors
   print(f'PASS {w}: historical Nile + global DEM + {len(data)} modeled archaeological sites + rotating sourced Richat calculation',flush=True)
   p.close()
