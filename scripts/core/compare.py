"""Two backups: which rows are gone, and how many are new or changed.  python scripts/core/compare.py old.json new.json"""
import json, sys
a, b = (json.load(open(f, encoding="utf-8")) for f in sys.argv[1:3])
gone = 0
for t, x in a.items():
    if not isinstance(x, dict) or "rows" not in x: continue
    y = b.get(t)
    if y is None: print("TABLE GONE", t); gone += 1; continue
    k = "id" if "id" in x["cols"] else None
    if k: 
        i, j = x["cols"].index(k), y["cols"].index(k); O, N = {str(r[i]) for r in x["rows"]}, {str(r[j]) for r in y["rows"]}; lost = len(O - N)
    else: lost = max(0, len(x["rows"]) - len(y["rows"])); O, N = x["rows"], y["rows"]
    if lost or len(O) != len(N): print(f"{t}: {len(O)} -> {len(N)}, gone {lost}")
    gone += lost
print("rows gone:", gone, "| users:", len(b["auth_users"]["rows"]))
