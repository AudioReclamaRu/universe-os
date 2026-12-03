"""Deterministically update only the embedded registry in the existing atlas.
No network, no model invocation, no coordinate inference. Fail closed on changes
to prior evidence or other atlas content. Use a staged output for installation.
"""
import argparse, hashlib, json, re
from pathlib import Path
p=Path(__file__).parent
a=argparse.ArgumentParser()
a.add_argument('--output', type=Path, required=True)
args=a.parse_args()
raw=(p/'index.html').read_bytes().decode('utf-8')
r=json.loads((p/'registry.json').read_text(encoding='utf-8'))
pattern=r'(<script id="giza-live-registry" type="application/json">\n)([\s\S]*?)(\n</script>)'
m=re.search(pattern,raw)
if not m or len(list(re.finditer(pattern,raw)))!=1: raise ValueError('registry embedding')
old=json.loads(m[2])
appendable={'sources','objects','relations','observations','external_observation_sources'}
for k in appendable:
 if r[k][:len(old[k])]!=old[k]: raise ValueError('prior evidence changed: '+k)
for k in old:
 if k not in appendable|{'revision','scope','research'} and old[k]!=r[k]: raise ValueError('unexpected change: '+k)
if any(r['research'].get(k)!=v for k,v in old['research'].items()): raise ValueError('prior research changed')
payload=json.dumps(r,ensure_ascii=False,separators=(',',':')).replace('<','\\u003c')
out=raw[:m.start(2)]+payload+raw[m.end(2):]
if json.loads(re.search(pattern,out)[2])!=r: raise ValueError('embedding round trip')
if re.sub(pattern,r'\1REGISTRY\3',out)!=re.sub(pattern,r'\1REGISTRY\3',raw): raise ValueError('unexpected HTML change')
args.output.write_bytes(out.encode('utf-8'))
print('SHA256',hashlib.sha256(args.output.read_bytes()).hexdigest(),str(args.output))
