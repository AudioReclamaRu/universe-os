import argparse, hashlib, json, pathlib, subprocess, sys
def blob(path):
    # Git checks out committed LF text as CRLF on some Windows hosts.
    data = path.read_bytes().replace(b"\r\n", b"\n")
    return hashlib.sha1(("blob %d\0" % len(data)).encode() + data).hexdigest()
def main():
    parser = argparse.ArgumentParser(description="Run pinned original UNIVERSE research module tests, read-only.")
    parser.add_argument("archive_root", type=pathlib.Path, help="Checkout directory containing phase-08, phase-09, phase-11, phase-14")
    args = parser.parse_args()
    manifest = json.loads(pathlib.Path(__file__).with_name("reuse_manifest.json").read_text(encoding="utf-8"))
    commit = subprocess.run(["git", "-C", str(args.archive_root), "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()
    if commit != manifest["archive"]["commit"]:
        raise SystemExit("Archive commit mismatch: " + commit)
    results = []
    for method in manifest["archive"]["methods"]:
        folder = args.archive_root / ("phase-" + method["phase"])
        for name, expected in [(method["module"], method["blob"]), (method["test"], method["test_blob"])]:
            if blob(folder / name) != expected:
                raise SystemExit("Pin mismatch: " + str(folder / name))
        result = subprocess.run([sys.executable, "-B", "-m", "unittest", "-v", method["test"]], cwd=folder, capture_output=True, text=True, timeout=120)
        results.append({"phase": method["phase"], "exit_code": result.returncode, "stdout": result.stdout, "stderr": result.stderr})
    print(json.dumps(results, ensure_ascii=False, indent=2))
    return int(any(r["exit_code"] != 0 for r in results))
if __name__ == "__main__":
    sys.exit(main())
