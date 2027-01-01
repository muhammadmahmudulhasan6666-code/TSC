"""Checks the sums in questions with SymPy, so no wrong answer is taught on TSC.

    python scripts/questions/check.py <core backup .json | own questions .txt> [--list]

What it can prove: every "a = b" written in an explanation (numbers, powers, roots, fractions, sin/cos/tan/log) is worked
out again, and for a question whose options are numbers the last result must be the marked option and no other.
What it cannot: a sum that starts from the wrong formula, and plain facts. Those stay with the person who says yes.
Exit code 1 when something is wrong; `own-questions.mjs` refuses such a file.
"""
import json, re, sys
from sympy import E, Float, Rational, cos, log, pi, sin, sqrt, sympify, tan

sys.stdout.reconfigure(encoding="utf-8")
BN = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")
SUP = {**{c: str(i) for i, c in enumerate("⁰¹²³⁴⁵⁶⁷⁸⁹")}, "⁻": "-", "⁺": "+", "·": ".", "ˑ": "."}
NAMES = {"sqrt": sqrt, "pi": pi, "sind": lambda v: sin(v * pi / 180), "cosd": lambda v: cos(v * pi / 180), "tand": lambda v: tan(v * pi / 180), "lg": lambda v: log(v, 10), "ln": log}

def value(s):
    """The number an expression stands for, or None when it holds letters or words."""
    s = s.translate(BN).strip().rstrip(".।,;")
    s = re.sub(r"(?<=[0-9)])\s*([⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺·ˑ]+)", lambda m: "**(" + "".join(SUP[c] for c in m[1]) + ")", s)
    s = re.sub(r"(\d+(?:\.\d+)?)\s*×\s*10\*\*(\([^)]*\))", r"(\1*10**\2)", s)  # 3 × 10⁸ is one number
    s = s.replace("−", "-").replace("–", "-").replace("×", "*").replace("÷", "/").replace("·", "*").replace("π", " pi ").replace("½", "(1/2)").replace("¼", "(1/4)").replace("¾", "(3/4)")
    s = re.sub(r"(?<=\d),(?=\d)", "", s)
    s = re.sub(r"√\s*(\d+(?:\.\d+)?|\()", lambda m: " sqrt" + ("(" if m[1] == "(" else f"({m[1]})"), s)
    s = re.sub(r"\b(sin|cos|tan)\s*\(?(\d+(?:\.\d+)?)\s*°\)?", r" \1d(\2)", s)
    s = re.sub(r"\blog(?:10|₁₀)?\s*\(", "lg(", s)
    s = re.sub(r"(?<=[\d)])\s*%", "/100", s) if re.search(r"[*/+\-(]", s) else s.rstrip("%")
    s = re.sub(r"(?<=[\d)])\s*(?=\(|sqrt|pi|sind|cosd|tand|lg\()", "*", s)
    if re.search(r"[^\d\s+\-*/().]", re.sub(r"sqrt|pi|sind|cosd|tand|lg|ln", "", s)) or not re.search(r"\d", s) or len(s) > 120 or re.search(r"\d\s+\d", s):
        return None
    if re.search(r"\*\*\(?-?\d{4,}", s): return None
    try:
        v = sympify(s, locals=NAMES, rational=True).evalf(20)
        return float(v) if v.is_real else None
    except Exception:
        return None

UNIT = r"\s*(?:টাকা|মিটার|বর্গমিটার|ঘনমিটার|সেমি|সে\.মি\.|বর্গ সেমি|দিন|জন|বছর|ঘণ্টা|মিনিট|সেকেন্ড|কেজি|কিমি|টি|টা|গুণ|একক|বর্গ একক|ডিগ্রি|°|Ω|m/s²|m/s|km/h|kg|cm²|cm|mm|m²|m³|m|mA|A|V|W|J|N|s|Hz|K|g|mol/L|mol|L|min|atm|eV|°C)\s*$"
bare = lambda s: re.sub(UNIT, "", s.strip().rstrip("।.;,"))
def near(a, b, rough):
    d = abs(a - b); m = max(abs(a), abs(b))
    return d <= (0.03 if rough else 0.006) * m + 1e-12
def digits_ok(a, text):
    """b is a rounded writing of a: 2.366 for 2.3662, 0.2 for 0.18."""
    t = bare(text).translate(BN).replace(",", "").replace("−", "-"); m = re.fullmatch(r"-?\d+(?:\.(\d+))?", t)
    return bool(m) and abs(a - float(t)) <= 0.5000001 * 10 ** -len(m[1] or "")

def check(q, options, answer, explain):
    bad, proved, last = [], 0, None
    for part in re.split(r"[।;⇒→]|(?<!\d),(?!\d)|, | অর্থাৎ | তাই | কারণ | এবং | আর |\bso\b|\band\b", explain or ""):
        if re.search(r"[:∶]", part): continue  # a ratio, not a sum
        for run in [part] if "=" in part or "≈" in part else []:
            bits = re.split(r"(=|≈)", run)
            for i in range(0, len(bits) - 2, 2):
                a, b = value(bare(bits[i])), value(bare(bits[i + 2]))
                if a is None or b is None: continue
                if re.search(r"(কিমি|ঘণ্টা|মিনিট|কেজি|মিটার|m/s|km|J|eV|%)\s*$", bits[i].strip()) and a != b: continue  # a change of unit
                pct = "%" in bits[i] + bits[i + 2] and any(near(a * k, b, True) for k in (100, 0.01))
                if near(a, b, bits[i + 1] == "≈") or pct or digits_ok(a, bits[i + 2]): proved += 1
                else: bad.append(f"{bits[i].strip()} {bits[i+1]} {bits[i+2].strip()}  ({a:g} / {b:g})")
                last = b
    opts = [None if re.search(r"\d{4}\s*[-–−]\s*\d{2,4}", o.translate(BN)) else value(bare(o)) for o in options]  # years are no subtraction
    if last is not None and not bad and None not in opts and opts[answer] is not None and not near(opts[answer], last, True):
        hit = [o for o, v in zip(options, opts) if near(v, last, False)]
        named = re.sub(r"[\s,]", "", bare(options[answer]).translate(BN)) in re.sub(r"[\s,]", "", explain.translate(BN))
        if hit and not named: bad.append(f"the sum ends at {last:g} = option {hit[0]}, but {options[answer]} is marked")
    same = [(x, y) for i, x in enumerate(opts) for y in opts[i + 1:] if x is not None and y is not None and abs(x - y) <= 1e-9 * max(1, abs(x))]
    units = {re.sub(r"[\d০-৯.,\s/−-]", "", o) for o in options}
    if same and len(units) == 1 and "%" not in "".join(options): bad.append(f"two options are the same number: {same[0][0]:g}")
    return bad, proved

def load(path):
    if path.endswith(".json"):
        t = json.load(open(path, encoding="utf-8"))["quiz_questions"]
        for r in t["rows"]:
            r = dict(zip(t["cols"], r)); yield r["id"], r["subject"], r["review"], r["q"], json.loads(r["options"]), r["answer"], r["explain"]
    else:
        for n, l in enumerate(open(path, encoding="utf-8"), 1):
            p = l.rstrip("\n").split("|")
            if not l.startswith("#") and len(p) >= 8: yield f"line {n}", p[0], "new", p[2], p[3:7], 0, p[7]

if __name__ == "__main__":
    total, sums, wrong = 0, 0, []
    for id, subject, state, q, options, answer, explain in load(sys.argv[1]):
        total += 1; bad, ok = check(q, options, answer, explain); sums += bool(ok or bad)
        if bad: wrong.append((id, subject, state, q, options, answer, explain, bad))
    for id, subject, state, q, options, answer, explain, bad in wrong:
        print(f"{id} {subject} {state}\n  {q}\n  {options} -> {options[answer]}\n  {explain}\n  !! " + "\n  !! ".join(bad))
    print(f"{total} questions, {sums} with sums worked out again, {len(wrong)} to look at")
    sys.exit(1 if wrong else 0)
