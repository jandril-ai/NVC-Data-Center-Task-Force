#!/usr/bin/env python3
"""Drop a new weekly data package into the site.

    python3 scripts/update_data.py path/to/NoVA_Chamber_DC_Dashboard_Package.zip
    python3 scripts/update_data.py package.zip --handled CL-20261208-PL01   # after making the code change it asks for

Steps:
 1. Unzips the package to a temp folder (paths are checked; nothing runs from it).
 2. Lists every changelog entry with action_needed = true that is not yet in data_sync.json.
    If there are any, it stops (exit 2) so the code change can be made first; then re-run with
    --handled <entry_id> ... to record them.
 3. Runs the schema smoke test (scripts/check_data.py) on the new data. Stops on failure.
 4. Replaces ./data with the package's data/ (without source_workbooks/), copies CHANGELOG.md,
    and updates data_sync.json.
"""
import argparse
import json
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent


def safe_extract(zpath, dest):
    with zipfile.ZipFile(zpath) as z:
        for m in z.infolist():
            target = (dest / m.filename).resolve()
            if not str(target).startswith(str(dest.resolve())):
                sys.exit(f"Refusing unsafe path in zip: {m.filename}")
        z.extractall(dest)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("zip")
    ap.add_argument("--handled", nargs="*", default=[], help="changelog entry_ids you have handled in code")
    args = ap.parse_args()

    sync_path = SITE / "data_sync.json"
    sync = json.loads(sync_path.read_text()) if sync_path.exists() else {"package_version": None, "handled_entry_ids": []}
    handled = set(sync.get("handled_entry_ids", [])) | set(args.handled)

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        safe_extract(args.zip, tmp)
        cands = [p for p in tmp.rglob("manifest.json") if p.parent.name == "data"]
        if not cands:
            sys.exit("No data/manifest.json found in the package.")
        new_data = cands[0].parent
        pkg_root = new_data.parent
        manifest = json.loads((new_data / "manifest.json").read_text())
        version = manifest.get("package_version")
        print(f"Package {version} (schema {manifest.get('schema_version')}, generated {manifest.get('generated_at')})")

        cl = json.loads((new_data / "changelog.json").read_text()).get("records", []) if (new_data / "changelog.json").exists() else []
        todo = [e for e in cl if e.get("action_needed") and e.get("entry_id") not in handled]
        if todo:
            print("\nACTION NEEDED before publishing (not yet in data_sync.json):")
            for e in todo:
                print(f"  - {e['entry_id']} [{e.get('module')} / {e.get('dataset')}] {e.get('change_type')}\n      {e.get('action_details')}")
            print("\nMake the code change, then re-run with:  --handled " + " ".join(e["entry_id"] for e in todo))
            sys.exit(2)

        shutil.rmtree(new_data / "source_workbooks", ignore_errors=True)
        r = subprocess.run([sys.executable, str(SITE / "scripts" / "check_data.py"), str(new_data)])
        if r.returncode != 0:
            sys.exit("Schema check failed: the live data was NOT changed.")

        live = SITE / "data"
        backup = SITE / ".data_previous"
        shutil.rmtree(backup, ignore_errors=True)
        if live.exists():
            live.rename(backup)
        shutil.copytree(new_data, live)
        if (pkg_root / "CHANGELOG.md").exists():
            shutil.copy2(pkg_root / "CHANGELOG.md", SITE / "CHANGELOG.md")

    all_action_ids = sorted({e["entry_id"] for e in cl if e.get("action_needed")} & handled | set(sync.get("handled_entry_ids", [])) | set(args.handled))
    sync_path.write_text(json.dumps({"package_version": version, "handled_entry_ids": all_action_ids}, indent=2) + "\n")
    print(f"\nData updated to {version}. Previous data kept in .data_previous/ (not deployed).")
    print("Next: commit and push; the GitHub Action re-checks and publishes.")


if __name__ == "__main__":
    main()
