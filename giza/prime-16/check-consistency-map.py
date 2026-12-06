from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json
import os
from playwright.sync_api import sync_playwright, expect
os.chdir(Path(__file__).resolve().parents[2])
server=ThreadingHTTPServer(('127.0.0.1',0),SimpleHTTPRequestHandler)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox'])
    for width,height in ((1440,1000),(390,844)):
        page=browser.new_page(viewport={'width':width,'height':height},is_mobile=width<600,has_touch=width<600)
        errors=[]
        page.on('pageerror', lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
        page.on('console', lambda m:print('CONSOLE',m.text,flush=True) if m.type=='error' else None)
        page.goto(f'http://127.0.0.1:{server.server_port}/giza/prime-16/', wait_until='domcontentloaded')
        page.wait_for_function("window.universeModel || document.getElementById('load-status').textContent.startsWith('Данные не открылись')", timeout=12000)
        assert page.evaluate('!!window.universeModel'), page.locator('#load-status').text_content()
        page.wait_for_function('window.universeModel')
        page.get_by_role('button',name='Карта согласованностей',exact=True).click()
        panel=page.locator('#gizaRelationMap')
        expect(panel).to_be_visible()
        expect(panel.locator('#gizaRelationCounts')).to_contain_text('128 связей')
        expect(panel.locator('#gizaRelationCounts')).to_contain_text('321 наблюдений')
        page.wait_for_function("() => document.querySelector('#gizaRelationCounts').textContent.includes('128 связей')")
        panel.locator('#gizaRelationNode').select_option('KKT_LOWER_TERRACE_E')
        expect(panel.locator('#gizaRelationNeighbors')).to_contain_text('one_metre_local_step')
        counts=page.evaluate("""()=>{const x=JSON.parse(document.querySelector('#data-pack').textContent);return [x.giza.reduce((a,g)=>a+g.points.length,0),x.registry.objects.length,x.registry.relations.length]}""")
        assert counts==[12078,116,126],counts
        expect(panel.locator('#gizaRelationNode option')).to_have_count(116)
        panel.locator('#gizaRelationNode').select_option('KHUFU_W_RECTANGULAR_CUT')
        expect(panel.locator('#gizaRelationSummary')).to_contain_text('1 связей')
        expect(panel.locator('#gizaRelationNeighbors')).to_contain_text('recorded_around')
        panel.locator('#gizaRelationKind').select_option('chronological')
        expect(panel.locator('#gizaRelationSummary')).to_contain_text('0 связей')
        panel.locator('#gizaRelationKind').select_option('')
        panel.locator('#gizaRelationPoints > summary').click()
        expect(panel.locator('#gizaRelationPointList')).to_contain_text('GDFS')
        expect(panel.locator('#gizaRelationPointList')).to_contain_text('499878.388')
        expect(panel.locator('#gizaRelationPointList')).to_contain_text('GDFS-2016:003342')
        panel.locator('#gizaRelationSurvey').select_option('GDFS-2012')
        panel.locator('#gizaRelationFly').click()
        expect(page.locator('#campaign')).to_have_value('GDFS-2012')
        panel.locator('#gizaRelationNode').select_option('G7000X')
        expect(panel.locator('#gizaRelationNeighbors')).to_contain_text('part_of')
        panel.locator('[data-focus-node="G7000X"]').click()
        page.wait_for_function("document.getElementById('zenName').textContent.includes('7000')")
        page.locator('#gizaContextMode').click()
        expect(page.locator('#atlasFacilitationBody')).to_contain_text('Наблюдения')
        expect(page.locator('#objectDetail')).to_contain_text('27.42')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        assert not errors,errors
        print(f'PASS {width}px: graph, 116 nodes, filter, original points, 3D focus and sourced G7000X')
