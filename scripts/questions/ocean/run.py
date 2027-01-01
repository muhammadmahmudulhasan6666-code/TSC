"""python scripts/questions/ocean/run.py <out.jsonl> [variants] [subject,...]   Same seed, same questions."""
import json, sys, os
from collections import Counter
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.stdout.reconfigure(encoding="utf-8")
from ocean import core
for m in ("maths", "maths2", "physics", "chemistry", "others", "commerce"):
    try: __import__(f"ocean.{m}")
    except ModuleNotFoundError as e:
        if f"ocean.{m}" not in str(e): raise
out, notes = core.make(int(sys.argv[2]) if len(sys.argv) > 2 and sys.argv[2] != "0" else None, sys.argv[3].split(",") if len(sys.argv) > 3 else None)
with open(sys.argv[1], "w", encoding="utf-8", newline="\n") as f:
    for x in out: f.write(json.dumps(x, ensure_ascii=False) + "\n")
print("\n".join(notes)); print(len(core.KINDS), "kinds,", len(out), "questions", dict(Counter(x["subject"] for x in out)))
