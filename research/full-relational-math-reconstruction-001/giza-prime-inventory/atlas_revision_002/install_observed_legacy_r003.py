"""Owner-run update of the one observed legacy R003 file. Adapted from runtime@3e95051b. No service restart or queue writes."""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import sqlite3
import argparse
import stat
import subprocess
import tempfile
import time
import urllib.request
from pathlib import Path

TARGET = Path(r'C:\Users\Muzey\Downloads\atlas_schematic_R003.html')
PAYLOAD_BLOB = '501078118e95dfa05320bffc446b11df61ffc3b9'
EXPECTED_BEFORE = '694dc91bf0d4c33b9c340df44a2bace3170f67e14f2fe07aa18f6d4030638d8b'
RUNTIME = Path(r'F:\MEGABRAIN\TOOLS\OPENHANDS\workspace\megabrain\.runtime')
EXTERNAL = 'GIZA-ATLAS-R003-INPLACE-20261202-001'
IDEMPOTENCY = 'giza:atlas:r003:integrate-r004-r005:afcaf9f8:once'
MARKER = b'id="giza-native-integration-r005"'
SNAPSHOTS = {
    'atlas-snapshot': 'd988552d94744cc7c5767d4af60a2d8bdbfc9e39f89ec7a660d1f4c0676c8329',
    'spatial-snapshot': '951f572d43ffd9637dd55dc7429f1ddc85c030da0f80809c2f35ae751b3c21f2',
    'campaign-snapshot': '8213796b75175c04c5c63670b9aef2e430099a76125e836f3abc7375d755f348',
    'r002-frf-data': '71ec793509148a075204a35bdd8f87433304155a2fa63c12b63ae0b4a122849e',
}
LIMIT = 32 * 1024 * 1024


class Hold(RuntimeError):
    pass


def require(ok, code):
    if not ok:
        raise Hold(code)


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def snapshot_hashes(raw):
    require(isinstance(raw, bytes) and 0 < len(raw) <= LIMIT, 'INVALID_HTML_SIZE')
    text = raw.decode('utf-8-sig')
    result = {}
    for key in SNAPSHOTS:
        pattern = r'<script\b[^>]*\bid\s*=\s*["\']' + re.escape(key) + r'["\'][^>]*>([\s\S]*?)</script\s*>'
        matches = re.findall(pattern, text, re.I)
        require(len(matches) == 1, 'SNAPSHOT_COUNT:' + key)
        result[key] = sha(matches[0].replace('\r\n', '\n').encode('utf-8'))
    require(result == SNAPSHOTS, 'SNAPSHOT_SHA256_MISMATCH')
    return result


def load_candidate(original, payload):
    snapshot_hashes(original)
    require(sha(original) == EXPECTED_BEFORE, 'OBSERVED_ORIGINAL_SHA256_MISMATCH')
    require(MARKER not in original, 'ALREADY_INTEGRATED_RECONCILE_ONLY')
    raw = Path(payload).read_bytes()
    blob = hashlib.sha1(b'blob ' + str(len(raw)).encode() + b'\0' + raw).hexdigest()
    require(blob == PAYLOAD_BLOB, 'PINNED_PAYLOAD_MISMATCH')
    namespace = {'__name__': '_giza_pinned_payload_'}
    exec(compile(raw, '<pinned integration payload>', 'exec'), namespace)
    require(namespace['r003_variant'](original.decode('utf-8-sig')) == 'archived_builder', 'LEGACY_R003_REQUIRED')
    candidate = namespace['inspect'](original)
    snapshot_hashes(candidate)
    require(candidate.count(MARKER) == 1, 'INTEGRATION_MARKER_COUNT')
    # The only permitted delta is the existing pinned additive integration.
    boundary = re.search(br'</body>\s*</html>\s*$', original, re.I)
    require(boundary is not None, 'ORIGINAL_BOUNDARY_UNKNOWN')
    offset = boundary.start()
    extra = len(candidate) - len(original)
    require(extra > 0 and candidate[:offset] == original[:offset] and
            candidate[offset + extra:] == original[offset:], 'ORIGINAL_BYTES_CHANGED')
    return candidate


def read_regular(path):
    path = Path(path)
    before = path.lstat()
    require(stat.S_ISREG(before.st_mode) and not path.is_symlink() and
            not getattr(before, 'st_file_attributes', 0) & 1024 and
            0 < before.st_size <= LIMIT, 'UNSAFE_TARGET')
    raw = path.read_bytes()
    after = path.lstat()
    require((before.st_size, before.st_mtime_ns, before.st_ino) ==
            (after.st_size, after.st_mtime_ns, after.st_ino) and len(raw) == before.st_size,
            'TARGET_CHANGED_DURING_READ')
    return raw


def exclusive_write(path, raw):
    with Path(path).open('xb') as stream:
        stream.write(raw)
        stream.flush()
        os.fsync(stream.fileno())
    require(sha(Path(path).read_bytes()) == sha(raw), 'BACKUP_OR_STAGE_READBACK_MISMATCH')


def compare_and_replace(path, expected, raw):
    path = Path(path)
    require(read_regular(path) == expected, 'TARGET_CHANGED')
    fd, name = tempfile.mkstemp(prefix='.giza-atomic-', suffix='.html', dir=path.parent)
    try:
        with os.fdopen(fd, 'wb') as stream:
            stream.write(raw)
            stream.flush()
            os.fsync(stream.fileno())
        require(Path(name).read_bytes() == raw and read_regular(path) == expected, 'PRE_REPLACE_MISMATCH')
        os.replace(name, path)
    finally:
        if os.path.exists(name):
            os.unlink(name)


def transact(target, original, candidate, backup, postcheck):
    """Caller has passed browser preflight and reserved one canonical effect."""
    exclusive_write(backup, original)
    compare_and_replace(target, original, candidate)
    try:
        require(read_regular(target) == candidate, 'INSTALL_READBACK_MISMATCH')
        postcheck(target)
        require(read_regular(target) == candidate, 'POSTCHECK_TARGET_CHANGED')
    except Exception as exc:
        # Never overwrite concurrent third-party edits or blindly repeat an effect.
        try:
            require(Path(backup).read_bytes() == original, 'BACKUP_CHANGED')
            compare_and_replace(target, candidate, original)
            require(read_regular(target) == original, 'ROLLBACK_READBACK_MISMATCH')
        except Exception as restore:
            raise Hold('INDETERMINATE_RECONCILE_NO_REPLAY') from restore
        raise Hold('ROLLED_BACK_VERIFIED') from exc
    return {'status': 'INSTALLED_READBACK', 'before_sha256': sha(original),
            'after_sha256': sha(candidate), 'backup_verified': True}


def browser_executable():
    candidates = []
    if os.name == 'nt':
        for base in (os.environ.get('ProgramFiles(x86)'), os.environ.get('ProgramFiles'),
                     os.environ.get('LOCALAPPDATA')):
            if base:
                candidates.extend(Path(base) / p for p in
                                  ('Microsoft/Edge/Application/msedge.exe', 'Google/Chrome/Application/chrome.exe'))
    else:
        for name in ('chromium', 'chromium-browser', 'google-chrome'):
            found = shutil.which(name)
            if found:
                candidates.append(Path(found))
    return next((str(p) for p in candidates if p.is_file()), None)


# Browser test evaluates only this fixed code, never a command or script from a task.
CHECK = r"""(async (integrated) => {
 const ok=(v,n)=>{if(!v)throw Error(n);};
 const q=s=>document.querySelector(s), qa=s=>Array.from(document.querySelectorAll(s));
 const tabs=qa('.ltab[data-layer]');
 ok(tabs.map(t=>t.dataset.layer).join(',')==='relation,spatial,campaign,model','native tabs');
 const header=q('header');ok(header&&header.getBoundingClientRect().width>0,'native header');
 const rect=el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>Math.round(v));};
 const signature={header:header.textContent.replace(/\s+/g,' ').trim(),rect:rect(header),tabs:tabs.map(t=>[t.dataset.layer,rect(t),getComputedStyle(t).fontFamily])};
 const tab=async k=>{q('.ltab[data-layer="'+k+'"]').click();await new Promise(r=>setTimeout(r,80));ok(!q('#view-'+k).classList.contains('hidden'),'tab '+k);};
 for(const t of tabs)await tab(t.dataset.layer);
 const observer=q('#r003-compare');
 ok(observer&&observer.getBoundingClientRect().width>0&&observer.textContent.trim().length>0,'archived R003 observer');
 signature.legacyObserverText=observer.textContent.replace(/\s+/g,' ').trim();
 const change=(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));};
 const ds=JSON.parse(q('#campaign-snapshot').textContent);
 ok(ds.observation_count===12078&&ds.campaigns.length===7,'source counts');
 ok(ds.campaigns.flatMap(c=>c.points).filter(p=>p[3]===null).length===68,'unknown heights');
 ok(JSON.parse(q('#r002-frf-data').textContent).length===144,'FRF count');
 if(integrated){
  ok(document.documentElement.dataset.gizaNativeIntegration==='R004_R005','runtime marker');
  const r4=k=>q('[data-r004="'+k+'"]'),r5=k=>q('[data-r5="'+k+'"]');
  ok(r4('campaign')&&r4('grid')&&r4('omit')&&r4('map')&&r5('map')&&r5('role'),'native research controls');
  change(r4('campaign'),'GPMP');change(r4('grid'),'4');
  ok(r4('metrics').textContent.includes('24.182'),'GPMP plane');
  r4('omit').click();ok(r4('metrics').textContent.includes('12.231'),'GI5 sensitivity');r4('omit').click();
  change(r4('campaign'),'PETRIE');ok(r4('info').textContent.includes('0 высот')&&r4('grid').disabled,'Petrie unknown');
  change(r4('campaign'),'GDFS-2012');change(r4('grid'),'5');ok(r4('info').textContent.includes('1539'),'campaign selection');
  const row=qa('[data-r5="rows"] tr').find(t=>t.textContent.includes('GP3B'));
  ok(row,'GP3B row');row.click();ok(r5('detail').textContent.includes('105.151'),'GP3B conflict');
  change(r5('role'),'bedrock');ok(r5('count').textContent.includes('20 / 41'),'role filter');
  ok([r4('map'),r5('map'),r5('profile')].every(c=>c&&c.width>0&&c.height>0),'research canvases');
  ok(document.documentElement.dataset.gizaSharedGrid==='GPMP_DOCUMENTED_XY','common GPMP frame');
  const plan=q('#campaign-canvas'),space=q('#spatial-canvas');
  async function drawn(canvas,count,unknown,label){
    const ready=()=>canvas&&canvas.offsetWidth>=10&&canvas.offsetHeight>=10&&canvas.width===canvas.offsetWidth&&canvas.height===canvas.offsetHeight&&canvas.dataset.gpmpRenderStatus==='DRAWN'&&canvas.dataset.rendered===String(count)&&canvas.dataset.unknownZ===String(unknown);
    const deadline=performance.now()+2500;
    while(!ready()&&performance.now()<deadline)await new Promise(r=>setTimeout(r,40));
    if(!ready()){
      const detail=canvas?' w'+canvas.offsetWidth+' h'+canvas.offsetHeight+' n'+(canvas.dataset.rendered||'NA')+' z'+(canvas.dataset.unknownZ||'NA'):' missing';
      throw Error(label+detail);
    }
    const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;
    ok(pixels.some((v,i)=>i%4===3&&v>0),label+' blank bitmap');
  }
  await tab('campaign');await drawn(plan,12078,68,'all plan source records');
  await tab('spatial');await drawn(space,12010,68,'all known spatial records');
  ok(space.offsetHeight>=240,'spatial minimum drawable height');
  ok(plan.dataset.gpmpFrame===space.dataset.gpmpFrame&&plan.dataset.gpmpFrame==='GPMP_DOCUMENTED_XY','same coordinate system');
  await tab('campaign');
  const petrie=q('#camp-list [data-layer="PETRIE"]');ok(petrie,'Petrie layer');
  petrie.click();await drawn(plan,12010,0,'Petrie removal');
  await tab('spatial');await drawn(space,12010,0,'cross-tab filter');
  await tab('campaign');petrie.click();await drawn(plan,12078,68,'plan restoration');
  await tab('spatial');await drawn(space,12010,68,'spatial restoration');
  await tab('model');
 }
 return signature;
})"""

def browser_check(path, integrated, scratch):
    """Exact file URL, isolated native Chromium, existing WebSocket library only."""
    from websockets.sync.client import connect
    exe = browser_executable()
    require(exe is not None, 'BROWSER_UNAVAILABLE')
    with tempfile.TemporaryDirectory(prefix='giza-browser-', dir=scratch, ignore_cleanup_errors=True) as profile:
        args = [exe, '--headless=new', '--remote-debugging-address=127.0.0.1',
                '--remote-debugging-port=0', '--disable-background-networking',
                '--disable-extensions', '--no-first-run', '--window-size=1440,1000',
                '--user-data-dir=' + profile, 'about:blank']
        if os.name != 'nt':
            args.insert(1, '--no-sandbox')  # isolated Linux qualification container only
        proc = subprocess.Popen(args, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            port_file = Path(profile) / 'DevToolsActivePort'
            deadline = time.monotonic() + 15
            while not port_file.exists() and time.monotonic() < deadline and proc.poll() is None:
                time.sleep(.1)
            require(port_file.exists(), 'BROWSER_START_FAILED')
            port = int(port_file.read_text().splitlines()[0])
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            with opener.open(f'http://127.0.0.1:{port}/json/list', timeout=5) as response:
                pages = json.load(response)
            ws = next(p['webSocketDebuggerUrl'] for p in pages if p['type'] == 'page')
            require(ws.startswith(f'ws://127.0.0.1:{port}/devtools/page/'), 'NONLOCAL_DEVTOOLS')
            with connect(ws, open_timeout=5, close_timeout=2, max_size=8 * LIMIT) as sock:
                serial = 0
                errors = []
                def call(method, params=None):
                    nonlocal serial
                    serial += 1
                    sock.send(json.dumps({'id': serial, 'method': method, 'params': params or {}}))
                    while True:
                        msg = json.loads(sock.recv(timeout=30))
                        if msg.get('method') == 'Runtime.exceptionThrown':
                            errors.append(True)
                        if msg.get('id') == serial:
                            require('error' not in msg, 'DEVTOOLS_ERROR:' + method)
                            return msg.get('result', {})
                call('Runtime.enable')
                call('Page.enable')
                call('Network.enable')
                call('Network.setBlockedURLs', {'urls': ['http://*', 'https://*']})
                nav = call('Page.navigate', {'url': Path(path).resolve().as_uri()})
                require(not nav.get('errorText') and not nav.get('isDownload'), 'BROWSER_FILE_NAVIGATION_BLOCKED')
                deadline = time.monotonic() + 15
                while time.monotonic() < deadline:
                    ready = call('Runtime.evaluate', {'expression': 'document.readyState === "complete" && !!document.querySelector("#view-model")', 'returnByValue': True})
                    if ready.get('result', {}).get('value') is True:
                        break
                    time.sleep(.1)
                else:
                    raise Hold('BROWSER_DOCUMENT_NOT_READY')
                result = call('Runtime.evaluate', {'expression': CHECK + '(' + json.dumps(integrated) + ')',
                              'awaitPromise': True, 'returnByValue': True})
                details = result.get('exceptionDetails')
                if details:
                    description = str(details.get('exception', {}).get('description', ''))
                    # Only the fixed assertion label, never local HTML or a stack dump.
                    label = re.match(r'Error: ([A-Za-z0-9 _.-]{1,80})(?:\n|$)', description)
                    raise Hold('BROWSER_ACCEPTANCE_FAILED:' + (label.group(1) if label else 'SCRIPT_EXCEPTION'))
                require(not errors, 'BROWSER_UNCAUGHT_EXCEPTION')
                signature = result.get('result', {}).get('value')
                require(isinstance(signature, dict), 'BROWSER_SIGNATURE_MISSING')
                return signature
        finally:
            proc.terminate()
            try:
                proc.wait(timeout=10)
            except subprocess.TimeoutExpired:
                proc.kill()
                proc.wait(timeout=5)


def reconcile(scratch):
    database = scratch / 'agent_mesh.sqlite3'
    require(database.is_file(), 'CANONICAL_DATABASE_MISSING')
    with sqlite3.connect(database.resolve().as_uri() + '?mode=ro', uri=True, timeout=5) as db:
        db.execute('PRAGMA query_only=ON')
        rows = db.execute('SELECT id,description,status FROM tasks WHERE id=? OR instr(description,?)>0', (EXTERNAL, EXTERNAL)).fetchall()
        matches = []
        for mid, description, status in rows:
            def fields(key):
                return set(re.findall(r'(?m)^'+key+r'=(.*)$', str(description or '')))
            identities = fields('TASK_ID') | fields('EXTERNAL_TASK_ID')
            if mid == EXTERNAL or identities == {EXTERNAL}:
                require(not identities - {EXTERNAL} and fields('IDEMPOTENCY_KEY') == {IDEMPOTENCY}, 'ATLAS_IDENTITY_CONFLICT')
                matches.append((mid,status))
        require(len(matches)==1 and matches[0][1]=='completed', 'EXISTING_ATLAS_NOT_UNAMBIGUOUSLY_COMPLETED')
        mid = matches[0][0]
        require(re.fullmatch(r'PL-[0-9A-F]{10}',mid) is not None, 'CANONICAL_ID_REQUIRED')
        require(not any(m!=mid and st in ('queued','running','blocked','indeterminate') for m,_,st in rows), 'RELATED_TASK_ACTIVE')
        row = db.execute('SELECT value FROM mesh_meta WHERE key=?', ('megabrain_task_effects:'+mid,)).fetchone()
        ledger = json.loads(row[0]) if row else {}
        require(isinstance(ledger,dict) and 'giza_r003_native_install' not in ledger, 'PRIOR_EFFECT_RECONCILE_NO_REPLAY')
        return mid


def stage_and_install(payload, scratch, *, apply=False):
    """Explicit owner invocation, not a Coordinator job."""
    require(os.name == 'nt' and TARGET.resolve(strict=True) == TARGET, 'EXACT_WINDOWS_TARGET_REQUIRED')
    scratch = Path(scratch).resolve(strict=True)
    require(scratch == RUNTIME and scratch.is_dir(), 'AUTHORIZED_SCRATCH_REQUIRED')
    canonical_id = reconcile(scratch)
    original = read_regular(TARGET)
    candidate = load_candidate(original, payload)
    with tempfile.TemporaryDirectory(prefix='giza-owner-stage-', dir=scratch) as work:
        stage = Path(work) / TARGET.name
        exclusive_write(stage, candidate)
        before = browser_check(TARGET, False, work)
        after = browser_check(stage, True, work)
        require(before == after, 'NATIVE_SHELL_CHANGED')
        if not apply:
            return {'status': 'STAGED_BROWSER_PASS', 'before_sha256': sha(original), 'candidate_sha256': sha(candidate)}
        require(reconcile(scratch) == canonical_id, 'TASK_CHANGED_BEFORE_INSTALL')
        backup = scratch / ('giza-r003-owner-original-' + sha(original) + '.bak')
        def postcheck(path):
            require(browser_check(path, True, work) == before, 'INSTALLED_SHELL_CHANGED')
        result = transact(TARGET, original, candidate, backup, postcheck)
        result['snapshot_sha256'] = SNAPSHOTS
        result.update(canonical_task=canonical_id, mode='OWNER_MANUAL_NOT_COORDINATOR', browser='PASS', shared_grid='GPMP_DOCUMENTED_XY', plan_records=12078, height_records=12010, unknown_heights=68)
        return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    try:
        print(json.dumps(stage_and_install(Path(__file__).with_name('integrate_native_r003_r004_r005.py'), RUNTIME, apply=args.apply), sort_keys=True))
    except Exception as error:
        print(json.dumps({'status':'HOLD','reason':str(error)}, ensure_ascii=True))
        raise SystemExit(1)
