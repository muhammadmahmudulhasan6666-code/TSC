"""The workshop for TSC's own sums in LaTeX. A kind picks numbers, works the answer out exactly, and names the usual slips.

Nothing is kept on trust. A question survives only when (1) every sum printed in its solution is read back from the LaTeX and
worked out again, (2) the last printed result, or a second way of solving (V), gives the marked option, (3) the four options differ.
"""
import hashlib, json, math, random, re
from fractions import Fraction as F
import sympy as sp

KINDS = []
def kind(subject, topic, level="hsc", n=60):
    def deco(f): KINDS.append((subject, topic, level, n, f)); return f
    return deco

# ── Writing numbers ──
def n(v):
    if isinstance(v, str): return v
    if isinstance(v, sp.Basic): return sp.latex(v, fold_short_frac=False).replace(r"\frac", r"\dfrac").replace(r"\log", r"\ln")
    if isinstance(v, F):
        if v.denominator == 1: return str(v.numerator)
        if 1000 % v.denominator == 0: return f"{float(v):g}" if abs(v) < 1e5 else str(float(v))
        return fr(v)
    if isinstance(v, float):
        if v != 0 and (abs(v) >= 1e6 or abs(v) < 1e-3): return sci(v)
        t = f"{v:.10f}".rstrip("0").rstrip("."); return t if t not in ("-0", "") else "0"
    return str(v)
def fr(a, b=1):
    v = F(a) / F(b)
    return str(v.numerator) if v.denominator == 1 else ("-" if v < 0 else "") + rf"\dfrac{{{abs(v.numerator)}}}{{{v.denominator}}}"
def sci(v, d=3):
    e = math.floor(math.log10(abs(v)) + 1e-12); m = float(f"{v / 10 ** e:.{d-1}f}")
    if abs(m) == 10: m /= 10; e += 1
    return rf"{m:g} \times 10^{{{e}}}"
def sig(v, d=3): return float(f"{float(v):.{d}g}")
def c(a): return "" if a == 1 else "-" if a == -1 else n(a)                      # coefficient at the front
def s(b): return ("- " if b < 0 else "+ ") + n(abs(b))                          # + 3, - 3
def sc(b): return ("- " if b < 0 else "+ ") + ("" if abs(b) == 1 else n(abs(b)))  # + x, - 3x
def P(v): return f"({n(v)})" if (isinstance(v, str) and v.startswith("-")) or (not isinstance(v, str) and v < 0) else n(v)
def eq(v, d=3):  # "= 2.5" when exact, "≈ 2.47" when rounded
    t = sig(v, d); return ("= " if near(float(v), t) else r"\approx ") + n(t)
def rt(k):  # square root in its simplest form
    return sp.latex(sp.sqrt(k))

def fill(t, env):
    return re.sub(r"«(.+?)»", lambda m: n(eval(m[1], globals(), env)), t, flags=re.S)

# ── Reading the printed sums back ──
def group(s, i):
    d = 0
    for j in range(i, len(s)):
        d += (s[j] == "{") - (s[j] == "}")
        if d == 0: return s[i + 1:j], j + 1
    raise ValueError("braces")
def plain(s):
    out, i = "", 0
    while i < len(s):
        m = re.match(r"\\[dt]?frac\s*", s[i:])
        if m:
            a, j = group(s, i + m.end()); b, j = group(s, j); out += f"(({plain(a)})/({plain(b)}))"; i = j; continue
        m = re.match(r"\\sqrt\s*(\[(\d)\])?\s*", s[i:])
        if m:
            a, j = group(s, i + m.end()); out += f"(({plain(a)})**(Rational(1,{m[2] or 2})))"; i = j; continue
        m = re.match(r"\\(sin|cos|tan)\s*(\d+(?:\.\d+)?)\s*\^\\circ", s[i:])
        if m: out += f"{m[1]}({m[2]}*pi/180)"; i += m.end(); continue
        m = re.match(r"\\(text|mathrm)\s*", s[i:])
        if m: _, i = group(s, i + m.end()); continue
        m = re.match(r"\\log_\{?(\d+)\}?\s*", s[i:])
        if m:
            k = re.match(r"(\d+(?:\.\d+)?)|\{", s[i + m.end():])
            if k and k[1]: out += f"(log({k[1]})/log({m[1]}))"; i += m.end() + k.end(); continue
            a, j = group(s, i + m.end()); out += f"(log({plain(a)})/log({m[1]}))"; i = j; continue
        m = re.match(r"\\ln\s*(\d+(?:\.\d+)?)", s[i:])
        if m: out += f"log({m[1]})"; i += m.end(); continue
        m = re.match(r"\^\s*\{", s[i:])
        if m: a, j = group(s, i + m.end() - 1); out += f"**({plain(a)})"; i = j; continue
        m = re.match(r"\^\s*(\d)", s[i:])
        if m: out += f"**{m[1]}"; i += m.end(); continue
        m = re.match(r"\\mu\s*(?=\\mathrm)|\\Omega", s[i:])
        if m: i += m.end(); continue
        for a, b in ((r"\times", "*"), (r"\cdot", "*"), (r"\div", "/"), (r"\pi", " pi "), (r"\left", ""), (r"\right", ""), (r"\,", " "), (r"\ ", " "), (r"\;", " "), (r"\%", "")):
            if s.startswith(a, i): out += b; i += len(a); break
        else: out += s[i]; i += 1
    return out
ALLOWED = re.compile(r"sin|cos|tan|log|pi|Rational|[\d\s+\-*/().,!]")
def value(t):
    t = t.strip().rstrip(".,;")
    if not t or "|" in t and t.count("|") != 2: return None
    t = re.sub(r"^\|(.*)\|$", r"\1", t) if t.startswith("|") else t
    try: e = plain(t)
    except ValueError: return None
    if ALLOWED.sub("", e).strip() or not re.search(r"\d|pi", e) or re.search(r"\d\s+\d", e): return None
    e = re.sub(r"(\d+)!", r"factorial(\1)", e)
    e = re.sub(r"(?<=[\d)])\s*(?=\(|pi|sin|cos|tan|log|factorial)", "*", e); e = re.sub(r"(?<=\))\s*(?=\d)", "*", e); e = re.sub(r"pi\s*(?=[\d(])", "pi*", e)
    e = re.sub(r"(log|sin|cos|tan|Rational|factorial)\*\(", r"\1(", e)
    try:
        v = complex(sp.sympify(e, rational=True).evalf(25)); return v.real if abs(v.imag) < 1e-12 else None
    except Exception: return None
def near(a, b, tol=1e-9): return abs(a - b) <= tol * max(1e-30, abs(a), abs(b)) or abs(a - b) < 1e-14
def chains(text):
    """(proved sums, wrong sums, last number) of a solution."""
    good, bad, last = 0, [], None
    for seg in re.findall(r"\$([^$]+)\$", text):
        for run in re.split(r"\\Rightarrow|\\therefore|\\quad|;|(?<!\\),(?!\d{3}\b)", seg):
            bits = re.split(r"(\\approx|(?<![<>\\])=)", run)
            vals = [value(x) for x in bits[::2]]
            for i in range(len(vals) - 1):
                a, b = vals[i], vals[i + 1]
                if b is not None: last = b
                if a is None or b is None: continue
                if near(a, b, 0.006 if "approx" in bits[2 * i + 1] else 1e-9): good += 1
                else: bad.append(f"{bits[2*i].strip()} {bits[2*i+1]} {bits[2*i+2].strip()} ({a:g} / {b:g})")
    return good, bad, last
def number(v):
    if isinstance(v, str): return value(v.strip("$"))
    return float(v)

def option(v, u):
    t = n(v)
    if isinstance(v, str) and "$" in v: return v
    if isinstance(v, str) and re.search(r"[\u0980-\u09ff]", v): return v
    if not u: return f"${t}$"
    return f"${t}$ {u}" if re.search(r"[\u0980-\u09ff]", u) else f"${t}{u if u.startswith(('^', chr(92) + '%', 'x', 'i')) else chr(92) + ' ' + chr(92) + 'mathrm{' + u + '}'}$"

def build(k, r):
    """One question, or a reason why not."""
    subject, topic, level, _, f = k
    e = f(r)
    if e is None: return None
    u, A = e.get("U", ""), e["A"]
    env = {**f.__globals__, **e}
    q, sol, trick = (fill(e[x], env).strip() for x in ("Q", "S", "K"))
    a = option(A, u); av = None if isinstance(A, str) and value(A.strip("$")) is None else number(A)
    opts, seen = [a], [av]
    extra = []
    if av is not None and not isinstance(A, str):
        step = abs(A) if A else 1
        extra = [A * 2, A + (1 if isinstance(A, int) else step / 2), A * 3, A + (2 if isinstance(A, int) else step / 4)]
    for w in [*e["W"], *extra]:
        if w is None or len(opts) == 4: continue
        if isinstance(w, float) and isinstance(A, float): w = sig(w, e.get("D", 3))
        t = option(w, u); wv = None if isinstance(w, str) and value(w.strip("$")) is None else number(w)
        if t in opts or (wv is not None and any(x is not None and near(x, wv, 1e-3) for x in seen)): continue
        if wv is not None and av is not None and av >= 0 > wv and not e.get("NEG"): continue
        opts.append(t); seen.append(wv)
    if len(opts) < 4: return "options"
    good, bad, last = chains(sol + " " + trick)
    if bad: return "wrong sum: " + bad[0]
    V = e.get("V")
    if V is not None:
        v = V() if callable(V) else V
        if v is not True and not (v is not False and av is not None and near(float(v), av, 0.006 if isinstance(A, float) else 1e-7)): return f"second way gives {v}, marked {A}"
    else:
        _, _, last = chains(sol)
        if not good or last is None or av is None: return f"nothing proves it (sums {good}, last {last}, answer {av})"
        if not near(last, av, 0.006 if isinstance(A, float) else 1e-9): return f"solution ends at {last}, marked {av}"
    if any(re.search(r"«|»|\bNone\b|\bnan\b|\+ -|- -|\+ 0(?![.\d])", x) for x in (q, sol, trick, *opts)): return "untidy: " + q + sol
    return {"subject": subject, "topic": topic, "level": level, "q": q, "options": opts, "explain": sol + " MMH Trick: " + trick}

def make(variants=None, only=None):
    out, seen, notes = [], set(), []
    for i, k in enumerate(KINDS):
        if only and k[0] not in only: continue
        r, want, got, why = random.Random(f"tsc-{k[0]}-{k[1]}-{k[4].__name__}"), variants or k[3], 0, {}
        for _ in range(want * 12):
            if got >= want: break
            try: x = build(k, r)
            except Exception as e: x = f"error {type(e).__name__}: {e}"
            if not isinstance(x, dict):
                if x: why[x.split(":")[0]] = x
                continue
            key = (x["subject"], x["q"])
            if key in seen: continue
            seen.add(key); out.append({**x, "kind": k[4].__name__, "no": got}); got += 1
        bad = {a: b for a, b in why.items() if a != "options"}
        if bad or got < 5: notes.append(f"{k[0]} {k[1]} {k[4].__name__}: {got} made; " + " / ".join(list(bad.values())[:2]))
    return out, notes
