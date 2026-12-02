"""Immutable Atlas R002 projection of the exact R001 source. Python stdlib only."""
from pathlib import Path
import hashlib, json, re

HERE = Path(__file__).resolve().parent
BASE = HERE.parent / "atlas_schematic.html"
MODELS = HERE.parent / "phase_b_model_registry.json"
OUTPUT = HERE / "atlas_schematic_R002.html"

def blob_sha(data):
    return hashlib.sha1(("blob %d\0" % len(data)).encode("ascii") + data).hexdigest()

def snapshots(text):
    return dict(re.findall(r'<script id="([^"]+)" type="application/json">(.*?)</script>', text, re.S))

def main():
    p = json.loads((HERE / "revision_payload.json").read_text(encoding="utf-8"))
    base_bytes = BASE.read_bytes()
    if blob_sha(base_bytes) != p["receipt"]["base_atlas_blob"]:
        raise RuntimeError("base atlas revision mismatch; refuse overwrite")
    if blob_sha(MODELS.read_bytes()) != p["receipt"]["model_registry_blob"]:
        raise RuntimeError("source model registry mismatch")
    s = base_bytes.decode("utf-8")
    old = snapshots(s)
    if len(old) != 3:
        raise RuntimeError("unexpected base snapshots")
    for needle, replacement in p["markers"]:
        if s.count(needle) != 1:
            raise RuntimeError("anchor not unique")
        s = s.replace(needle, replacement, 1)
    new = snapshots(s)
    if any(new.get(k) != v for k,v in old.items()):
        raise RuntimeError("source snapshot changed")
    result = s.encode("utf-8")
    if OUTPUT.exists():
        if OUTPUT.read_bytes() != result:
            raise RuntimeError("immutable output differs; new revision required")
    else:
        with OUTPUT.open("xb") as f:
            f.write(result)
    print("R002_REPRODUCED", hashlib.sha256(result).hexdigest())

if __name__ == "__main__":
    main()
