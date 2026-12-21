"""Inspect the Twiggy Genie dataset without assuming any schema."""
import csv, json, sys
from collections import Counter
from pathlib import Path

root = Path(sys.argv[1] if len(sys.argv) > 1 else "dataset/raw")

def describe_rows(name, rows):
    print(f"\n=== {name}: {len(rows)} records ===")
    if not rows:
        return
    keys = list(rows[0].keys()) if isinstance(rows[0], dict) else []
    print("fields:", keys)
    print("sample:", json.dumps(rows[0], ensure_ascii=False, default=str)[:600])
    for k in keys:
        vals = [r.get(k) for r in rows]
        types = Counter(type(v).__name__ for v in vals)
        nulls = sum(v in (None, "", []) for v in vals)
        try:
            distinct = {json.dumps(v, sort_keys=True, default=str) for v in vals}
        except Exception:
            distinct = set()
        line = f"  {k}: types={dict(types)} empty={nulls} distinct={len(distinct)}"
        if 0 < len(distinct) <= 12:
            line += f" values={sorted(distinct)}"
        print(line)

for path in sorted(root.rglob("*")):
    if path.suffix.lower() == ".json":
        data = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(data, dict):
            print(f"\n--- {path} (dict) top keys: {list(data.keys())[:15]}")
            for k, v in data.items():
                if isinstance(v, list) and v and isinstance(v[0], dict):
                    describe_rows(f"{path.name}[{k}]", v)
        else:
            describe_rows(path.name, data)
    elif path.suffix.lower() == ".csv":
        with open(path, encoding="utf-8-sig", newline="") as f:
            describe_rows(path.name, list(csv.DictReader(f)))