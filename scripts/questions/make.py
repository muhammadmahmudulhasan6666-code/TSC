"""Writes TSC's own sums: each answer is worked out here with exact numbers, wrong options are the usual slips.

    python scripts/questions/make.py <out.txt> [variants per kind]

Same seed, same questions. Output is the question-file format; run check.py on it, then the engine solves them again.
"""
import math, random, sys
from fractions import Fraction as F

BN = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")
def num(v, d=4):
    if isinstance(v, F):
        if v.denominator == 1: v = int(v)
        elif 10**4 % v.denominator == 0: v = float(v)
        else: return f"{v.numerator}/{v.denominator}".replace("-", "−").translate(BN)
    if isinstance(v, float): v = round(v, d); v = int(v) if v == int(v) else v
    return (f"{v}").replace("-", "−").translate(BN)
SUP = str.maketrans("0123456789-", "⁰¹²³⁴⁵⁶⁷⁸⁹⁻")
n = num
sq = lambda v: f"({n(v)})²" if v < 0 else f"{n(v)}²"
par = lambda v: f"({n(v)})" if v < 0 else n(v)
co = lambda v: "" if v == 1 else n(v)  # a coefficient
def lin(a, b, x="x"):  # ax + b
    h = ("−" if a < 0 else "") + ("" if abs(a) == 1 else n(abs(a))) + x
    return h if b == 0 else f"{h} {'−' if b < 0 else '+'} {n(abs(b))}"
def quad(a, b, c):
    s = ("" if a == 1 else "−" if a == -1 else n(a)) + "x²"
    if b: s += f" {'−' if b < 0 else '+'} {'' if abs(b) == 1 else n(abs(b))}x"
    if c: s += f" {'−' if c < 0 else '+'} {n(abs(c))}"
    return s
KINDS = []
def kind(subject, topic):
    def deco(f): KINDS.append((subject, topic, f)); return f
    return deco
M, P, C = "math", "physics", "chemistry"

# ── Maths ──
@kind(M, "দ্বিঘাত সমীকরণ")
def _(r):
    a, b = r.randint(2, 9), r.choice([-7, -5, -4, -3, 3, 4, 6, 8])
    s, p = a + b, a * b
    if s == 0: return
    return f"{quad(1, -s, p)} = 0 সমীকরণের মূলদ্বয় α ও β হলে α² + β² এর মান কত?", n(s*s-2*p), [n(s*s+2*p), n(s*s-p), n(s*s)], f"α + β = {n(s)} আর αβ = {n(p)}। α² + β² = (α + β)² − 2αβ, অর্থাৎ {sq(s)} − 2 × {par(p)} = {n(s*s-2*p)}"
@kind(M, "দ্বিঘাত সমীকরণ")
def _(r):
    b = r.choice([6, 8, 10, 12, 14, 16, 18, 20])
    return f"x² − {n(b)}x + k = 0 সমীকরণের মূলদ্বয় সমান হলে k এর মান কত?", n(b*b//4), [n(b*b), n(b//2), n(b*b//2)], f"নিশ্চায়ক শূন্য হবে, {sq(b)} − 4k = 0। k = {sq(b)}/4 = {n(b*b//4)}"
@kind(M, "সমান্তর ধারা")
def _(r):
    a, d, m = r.randint(1, 9), r.randint(2, 7), r.choice([10, 12, 15, 20, 25])
    s = m*(2*a+(m-1)*d)//2
    return f"{n(a)} + {n(a+d)} + {n(a+2*d)} + … ধারাটির প্রথম {n(m)} টি পদের যোগফল কত?", n(s), [n(s+m*d), n(s-a), n(m*(2*a+m*d)//2 + d)], f"S = n/2 × (2a + (n − 1)d)। S = {n(m)}/2 × (2 × {n(a)} + {n(m-1)} × {n(d)}) = {n(s)}"
@kind(M, "সমান্তর ধারা")
def _(r):
    a, d, m = r.randint(2, 15), r.randint(2, 9), r.randint(11, 30)
    return f"একটি সমান্তর ধারার প্রথম পদ {n(a)} এবং সাধারণ অন্তর {n(d)} হলে {n(m)} তম পদ কত?", n(a+(m-1)*d), [n(a+m*d), n(a+(m-2)*d), n(a*d+m)], f"n তম পদ = a + (n − 1)d। {n(a)} + {n(m-1)} × {n(d)} = {n(a+(m-1)*d)}"
@kind(M, "গুণোত্তর ধারা")
def _(r):
    a, k = r.choice([3, 4, 5, 6, 8, 9, 10, 12]), r.choice([2, 3, 4, 5])
    s = F(a*k, k-1)
    return f"{n(a)} + {n(F(a,k)) if 10**4%F(a,k).denominator==0 else f'{n(a)}/{n(k)}'} + … গুণোত্তর ধারাটির সাধারণ অনুপাত ১/{n(k)} হলে অসীমতক সমষ্টি কত?", n(s), [n(F(a*k, k+1)), n(a*k), n(s+a)], f"S = a/(1 − r)। S = {n(a)}/(1 − 1/{n(k)}) = {n(s)}"
@kind(M, "অন্তরীকরণ")
def _(r):
    a, b, x = r.randint(2, 6), r.randint(2, 9), r.randint(1, 4)
    v = 3*a*x*x + 2*b*x
    return f"f(x) = {n(a)}x³ + {n(b)}x² হলে f′({n(x)}) এর মান কত?", n(v), [n(a*x**3+b*x*x), n(3*a*x+2*b), n(v+b)], f"f′(x) = {n(3*a)}x² + {n(2*b)}x। x = {n(x)} বসালে {n(3*a)} × {sq(x)} + {n(2*b)} × {n(x)} = {n(v)}"
@kind(M, "অন্তরীকরণ")
def _(r):
    a = r.randint(2, 9); b = r.randint(2, 9)
    if a == b: return
    return f"y = e^({n(a)}x) sin {n(b)}x হলে x = 0 বিন্দুতে dy/dx এর মান কত?", n(b), [n(a), n(a*b), "০"], f"dy/dx = e^({n(a)}x)({n(a)} sin {n(b)}x + {n(b)} cos {n(b)}x)। x = 0 হলে sin 0 = 0, cos 0 = 1, তাই মান {n(b)}"
@kind(M, "অন্তরীকরণ")
def _(r):
    k = r.randint(2, 15); h = r.choice([1, 2, 3, 4, 5, 6]); m = k + h*h
    return f"f(x) = {quad(1, -2*h, m)} এর সর্বনিম্ন মান কত?", n(k), [n(m), n(h), n(m+h*h)], f"f(x) = (x − {n(h)})² + {n(k)}। বর্গের সর্বনিম্ন মান 0, তাই f(x) এর সর্বনিম্ন মান {n(k)}, x = {n(h)} হলে"
@kind(M, "যোগজীকরণ")
def _(r):
    a, t = r.choice([3, 6, 9, 12]), r.randint(1, 4); b = r.choice([2, 4, 6, 8])
    v = a*t**3//3 + b*t*t//2
    return f"∫₀{n(t).translate(str.maketrans('১২৩৪','¹²³⁴'))} ({n(a)}x² + {n(b)}x) dx এর মান কত?", n(v), [n(a*t*t+b*t), n(a*t**3+b*t*t), n(v+b)], f"যোগজ = {n(a//3)}x³ + {n(b//2)}x²। সীমা বসিয়ে {n(a//3)} × {n(t)}³ + {n(b//2)} × {n(t)}² = {n(v)}"
@kind(M, "যোগজীকরণ")
def _(r):
    a = r.choice([2, 3, 4, 5, 6])
    return f"y² = {n(4*a)}x পরাবৃত্ত ও এর উপকেন্দ্রিক লম্ব দ্বারা আবদ্ধ ক্ষেত্রের ক্ষেত্রফল কত বর্গ একক?", n(F(8*a*a,3)), [n(F(4*a*a,3)), n(F(16*a*a,3)), n(8*a*a)], f"y² = 4ax হলে ক্ষেত্রফল 8a²/3। এখানে a = {n(a)}, তাই 8 × {sq(a)}/3 = {n(F(8*a*a,3))}"
@kind(M, "লিমিট")
def _(r):
    a, b = r.sample(range(2, 12), 2)
    return f"lim x→0 (sin {n(a)}x)/(tan {n(b)}x) এর মান কত?", fr(F(a, b)), [fr(F(b, a)), "১", "০"], f"x → 0 হলে sin {n(a)}x ≈ {n(a)}x এবং tan {n(b)}x ≈ {n(b)}x, তাই মান {fr(F(a,b))}"
@kind(M, "লিমিট")
def _(r):
    a = r.randint(2, 7)
    return f"lim x→{n(a)} (x³ − {n(a**3)})/(x − {n(a)}) এর মান কত?", n(3*a*a), [n(a*a), n(a**3), n(2*a*a)], f"x³ − a³ = (x − a)(x² + ax + a²), তাই মান 3a²। 3 × {sq(a)} = {n(3*a*a)}"
@kind(M, "লিমিট")
def _(r):
    a = r.choice([2, 4, 6, 8, 10])
    return f"lim x→0 (1 − cos {n(a)}x)/x² এর মান কত?", n(a*a//2), [n(a*a), n(a), n(a//2)], f"1 − cos ax = 2sin²(ax/2), তাই মান a²/2। {sq(a)}/2 = {n(a*a//2)}"
@kind(M, "সরলরেখা")
def _(r):
    x, y = r.randint(-5, 6), r.randint(-5, 6); a, b, h = r.choice([(3, 4, 5), (4, 3, 5), (5, 12, 13), (6, 8, 10), (8, 15, 17)]); k = r.randint(1, 4)*h
    c = k - a*x - b*y
    if x == 0 or y == 0 or c == 0: return
    return f"({n(x)}, {n(y)}) বিন্দু থেকে {n(a)}x + {n(b)}y {'−' if c<0 else '+'} {n(abs(c))} = 0 রেখার লম্ব দূরত্ব কত একক?", n(k//h), [n(k), n(k//h+1), n(k//h+2)], f"দূরত্ব = |{n(a)} × {par(x)} + {n(b)} × {par(y)} {'−' if c<0 else '+'} {n(abs(c))}|/√({sq(a)} + {sq(b)})। লব {n(k)}, হর {n(h)}, তাই দূরত্ব {n(k//h)} একক"
@kind(M, "সরলরেখা")
def _(r):
    a, b = r.sample(range(2, 13), 2)
    return f"x/{n(a)} + y/{n(b)} = 1 রেখা ও অক্ষদ্বয় দ্বারা গঠিত ত্রিভুজের ক্ষেত্রফল কত বর্গ একক?", n(F(a*b, 2)), [n(a*b), n(a+b), n(F(a*b, 4))], f"রেখাটি অক্ষ দুটিকে ({n(a)}, 0) ও (0, {n(b)}) বিন্দুতে ছেদ করে। ক্ষেত্রফল = 1/2 × {n(a)} × {n(b)} = {n(F(a*b,2))}"
@kind(M, "বৃত্ত")
def _(r):
    g, f, R = r.randint(1, 6), r.randint(1, 6), r.randint(2, 9); c = g*g+f*f-R*R
    if c == 0: return
    return f"x² + y² − {n(2*g)}x − {n(2*f)}y {'−' if c<0 else '+'} {n(abs(c))} = 0 বৃত্তের ব্যাসার্ধ কত?", n(R), [n(R*R), n(R+1), n(2*R)], f"কেন্দ্র ({n(g)}, {n(f)})। ব্যাসার্ধ = √({sq(g)} + {sq(f)} {'+' if c<0 else '−'} {n(abs(c))}) = {n(R)}"
@kind(M, "কণিক")
def _(r):
    a, b, e = r.choice([(5, 4, F(3,5)), (5, 3, F(4,5)), (13, 12, F(5,13)), (13, 5, F(12,13)), (10, 8, F(3,5)), (10, 6, F(4,5)), (17, 15, F(8,17)), (25, 24, F(7,25)), (25, 20, F(3,5)), (17, 8, F(15, 17))])
    return f"x²/{n(a*a)} + y²/{n(b*b)} = 1 উপবৃত্তের উৎকেন্দ্রিকতা কত?", f"{n(e.numerator)}/{n(e.denominator)}", [f"{n(F(b,a).numerator)}/{n(F(b,a).denominator)}", f"{n(e.denominator)}/{n(e.numerator)}", f"{n(F(b*b,a*a).numerator)}/{n(F(b*b,a*a).denominator)}"], f"e = √(1 − b²/a²)। √(1 − {n(b*b)}/{n(a*a)}) = {n(e.numerator)}/{n(e.denominator)}"
@kind(M, "জটিল সংখ্যা")
def _(r):
    a, b, h = r.choice([(3, 4, 5), (5, 12, 13), (8, 15, 17), (6, 8, 10), (7, 24, 25), (9, 12, 15), (20, 21, 29), (12, 16, 20), (9, 40, 41), (10, 24, 26)]); s = r.choice("+−")
    return f"{n(a)} {s} {n(b)}i জটিল সংখ্যাটির মডুলাস কত?", n(h), [n(a+b), n(h*h), n(abs(b-a))], f"মডুলাস = √({sq(a)} + {sq(b)}) = {n(h)}"
@kind(M, "জটিল সংখ্যা")
def _(r):
    k = r.randint(13, 199); v = ["১", "i", "−১", "−i"]
    return f"i² = −1 হলে i^{n(k)} এর মান কত?", v[k % 4], [x for x in v if x != v[k % 4]], f"{n(k)} কে ৪ দিয়ে ভাগ করলে ভাগশেষ {n(k%4)} থাকে, আর i⁴ = 1। তাই মান {v[k%4]}"
@kind(M, "বিন্যাস ও সমাবেশ")
def _(r):
    m, w = r.randint(4, 8), r.randint(3, 6); a, b = r.choice([(2, 2), (3, 2), (2, 1), (3, 1)])
    v = math.comb(m, a)*math.comb(w, b)
    return f"{n(m)} জন ছেলে ও {n(w)} জন মেয়ে থেকে {n(a)} জন ছেলে ও {n(b)} জন মেয়ে নিয়ে কতভাবে দল গঠন করা যায়?", n(v), [n(math.comb(m, a)+math.comb(w, b)), n(math.comb(m+w, a+b)), n(math.perm(m, a)*math.perm(w, b))], f"ছেলে বাছাই {n(math.comb(m,a))} ভাবে, মেয়ে বাছাই {n(math.comb(w,b))} ভাবে। মোট {n(math.comb(m,a))} × {n(math.comb(w,b))} = {n(v)}"
@kind(M, "বিন্যাস ও সমাবেশ")
def _(r):
    m = r.randint(6, 16)
    return f"{n(m)} বাহুবিশিষ্ট একটি বহুভুজের কর্ণের সংখ্যা কত?", n(m*(m-3)//2), [n(m*(m-1)//2), n(m*(m-3)), n(m*(m-2)//2+1)], f"কর্ণের সংখ্যা n(n − 3)/2। {n(m)} × {n(m-3)}/2 = {n(m*(m-3)//2)}"
@kind(M, "বিন্যাস ও সমাবেশ")
def _(r):
    m = r.randint(5, 9); v = 2*math.factorial(m-1)
    return f"{n(m)} জন ছাত্রকে এক সারিতে কতভাবে বসানো যায়, যেন নির্দিষ্ট দুইজন সবসময় পাশাপাশি থাকে?", n(v), [n(math.factorial(m-1)), n(math.factorial(m)), n(math.factorial(m)-v)], f"পাশাপাশি দুইজনকে একজন ধরলে {n(m-1)} জনকে সাজানো যায় {n(math.factorial(m-1))} ভাবে, আর ওই দুইজন নিজেদের মধ্যে ২ ভাবে। {n(math.factorial(m-1))} × 2 = {n(v)}"
@kind(M, "সম্ভাবনা")
def _(r):
    a, b = r.randint(3, 9), r.randint(3, 9); t = a+b; v = F(a*(a-1), t*(t-1))
    w = [F(a*a, t*t), F(a, t), F(b*(b-1), t*(t-1))]
    return f"একটি বাক্সে {n(a)} টি লাল ও {n(b)} টি সাদা বল আছে। পুনঃস্থাপন না করে পরপর ২টি বল নিলে দুটিই লাল হওয়ার সম্ভাবনা কত?", fr(v), [fr(x) for x in w], f"প্রথমটি লাল {n(a)}/{n(t)}, দ্বিতীয়টি লাল {n(a-1)}/{n(t-1)}। {n(a)}/{n(t)} × {n(a-1)}/{n(t-1)} = {fr(v)}"
def fr(v): return f"{v.numerator}/{v.denominator}".translate(BN) if v.denominator > 1 else n(v.numerator)
@kind(M, "ম্যাট্রিক্স")
def _(r):
    a, b, c = r.randint(2, 9), r.randint(2, 9), r.randint(2, 9)
    if b*c % a: return
    return f"একটি ২×২ ম্যাট্রিক্সের প্রথম সারি ({n(a)}, {n(b)}) ও দ্বিতীয় সারি ({n(c)}, x)। ম্যাট্রিক্সটি ব্যতিক্রমী (singular) হলে x এর মান কত?", n(b*c//a), [n(-b*c//a), n(a*b), n(b*c)], f"নির্ণায়ক শূন্য, {n(a)}x − {n(b)} × {n(c)} = 0। x = {n(b*c)}/{n(a)} = {n(b*c//a)}"
@kind(M, "ভেক্টর")
def _(r):
    a = [r.randint(1, 6) for _ in range(3)]; b = [r.randint(1, 6), -r.randint(1, 6), 0]; s = a[0]*b[0]+a[1]*b[1]
    if s % a[2] or s == 0: return
    k = -s//a[2]
    return f"A = {co(a[0])}i + {co(a[1])}j + {co(a[2])}k এবং B = {co(b[0])}i − {co(-b[1])}j + λk ভেক্টরদ্বয় পরস্পর লম্ব হলে λ এর মান কত?", n(k), [n(-k), n(s), n(k+2)], f"লম্ব হলে A·B = 0, {n(a[0]*b[0])} − {n(-a[1]*b[1])} + {co(a[2])}λ = 0। λ = {n(-s)}/{n(a[2])} = {n(k)}"
@kind(M, "লগারিদম")
def _(r):
    b, p = r.choice([(2, 3), (2, 4), (2, 5), (2, 6), (3, 2), (3, 3), (3, 4), (5, 2), (5, 3), (7, 2), (4, 3), (6, 2)])
    return f"logₓ {n(b**p)} = {n(p)} হলে x এর মান কত?", n(b), [n(p), n(F(b**p, p)), n(b**p)], f"সংজ্ঞা অনুসারে x এর ঘাত {n(p)} হলে মান {n(b**p)}, আর {n(b)}{str(p).translate(SUP)} = {n(b**p)}, তাই x = {n(b)}"
@kind(M, "দ্বিপদী বিস্তৃতি")
def _(r):
    m, k, a = r.randint(4, 8), r.randint(1, 3), r.randint(2, 4); v = math.comb(m, k)*a**k
    return f"(1 + {n(a)}x){str(m).translate(SUP)} এর বিস্তৃতিতে x{'' if k==1 else str(k).translate(SUP)} এর সহগ কত?", n(v), [n(math.comb(m, k)), n(math.comb(m, k)*a**(k+1)), n(math.comb(m, k+1)*a**k)], f"সহগ = {n(m)}C{n(k)} × {n(a)}{str(k).translate(SUP)}। {n(math.comb(m,k))} × {n(a**k)} = {n(v)}"
@kind(M, "দ্বিপদী বিস্তৃতি")
def _(r):
    h = r.randint(2, 5); m = 2*h
    return f"(x + 1/x){str(m).translate(SUP)} এর বিস্তৃতিতে x-বর্জিত পদ কত?", n(math.comb(m, h)), [n(math.comb(m, h-1)), n(2**m), n(math.comb(m, h)*2)], f"x-বর্জিত পদ মাঝের পদ, {n(m)}C{n(h)} = {n(math.comb(m,h))}".replace("C", "C")
@kind(M, "সেট ও ফাংশন")
def _(r):
    a, b, x = r.randint(2, 6), r.randint(1, 9), r.randint(1, 6); y = a*x+b
    return f"f(x) = {lin(a, b)} হলে f⁻¹({n(y)}) এর মান কত?", n(x), [n(a*y+b), n(y), n(x+b)], f"{lin(a, b)} = {n(y)} ধরলে x = ({n(y)} − {n(b)})/{n(a)} = {n(x)}"
@kind(M, "সেট ও ফাংশন")
def _(r):
    a, b, c = r.randint(18, 40), r.randint(15, 35), r.randint(4, 12)
    return f"একটি শ্রেণির {n(a)} জন ক্রিকেট, {n(b)} জন ফুটবল এবং {n(c)} জন দুটোই খেলে। অন্তত একটি খেলা খেলে কতজন?", n(a+b-c), [n(a+b), n(a+b-2*c), n(a+b+c)], f"{n(a)} + {n(b)} − {n(c)} = {n(a+b-c)}"
@kind(M, "ত্রিকোণমিতি")
def _(r):
    a, b, h = r.choice([(3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13), (8, 15, 17), (15, 8, 17), (7, 24, 25), (24, 7, 25)])
    return f"θ সূক্ষ্মকোণ এবং tan θ = {n(a)}/{n(b)} হলে sin 2θ এর মান কত?", fr(F(2*a*b, h*h)), [fr(F(a*b, h*h)), fr(F(2*a, h)), fr(F(abs(b*b-a*a), h*h))], f"sin 2θ = 2tan θ/(1 + tan² θ) = 2ab/(a² + b²)। 2 × {n(a)} × {n(b)}/({sq(a)} + {sq(b)}) = {fr(F(2*a*b,h*h))}"
@kind(M, "পরিসংখ্যান")
def _(r):
    k = r.randint(4, 9); v = sorted(r.sample(range(3, 40), 5)); m = sum(v)
    if m % 5: return
    x = m//5; var = sum((i-x)**2 for i in v)
    return f"{', '.join(n(i) for i in r.sample(v, 5))} সংখ্যাগুলোর ভেদাঙ্ক কত?", n(F(var, 5)), [n(var), n(F(var, 4)), n(F(var, 5)+x)], f"গড় {n(x)}। বিচ্যুতির বর্গের সমষ্টি {n(var)}, তাই ভেদাঙ্ক = {n(var)}/5 = {n(F(var,5))}"

# ── Physics ──
@kind(P, "নিউটনের গতিসূত্র")
def _(r):
    m, a = r.choice([2, 4, 5, 8, 10, 12]), r.choice([2, 3, 4, 5]); f = r.choice([4, 5, 6, 8, 10])
    return f"{n(m)} kg ভরের বস্তুকে অনুভূমিক তলে {n(m*a+f)} N বলে টানা হচ্ছে। ঘর্ষণ বল {n(f)} N হলে ত্বরণ কত?", f"{n(a)} m/s²", [f"{n(F(m*a+f, m))} m/s²", f"{n(F(m*a+2*f, m))} m/s²", f"{n(a+1)} m/s²" if F(m*a+f, m) != a+1 else f"{n(a+3)} m/s²"], f"লব্ধি বল {n(m*a+f)} − {n(f)} = {n(m*a)}। a = {n(m*a)}/{n(m)} = {n(a)}"
@kind(P, "গতিবিদ্যা")
def _(r):
    u, a, t = r.choice([5, 8, 10, 12, 15, 20]), r.choice([2, 3, 4, 5, 6]), r.choice([2, 4, 5, 6, 8, 10]); s = F(a*t*t, 2)+u*t
    return f"{n(u)} m/s আদিবেগ ও {n(a)} m/s² সমত্বরণে চলা বস্তু {n(t)} s-এ কত দূরত্ব যায়?", f"{n(s)} m", [f"{n(u*t)} m", f"{n(u*t+a*t*t)} m", f"{n(u+a*t)} m"], f"s = ut + ½at²। {n(u)} × {n(t)} + 1/2 × {n(a)} × {sq(t)} = {n(s)}"
@kind(P, "পড়ন্ত বস্তু")
def _(r):
    t = r.choice([2, 3, 4, 5, 6, 7, 8]); 
    return f"স্থির অবস্থা থেকে মুক্তভাবে পড়া বস্তু {n(t)} s-এ কত দূরত্ব নামবে? (g = 9.8 m/s²)".replace("9.8", "৯.৮"), f"{n(F(49*t*t,10))} m", [f"{n(F(98*t,10))} m", f"{n(F(98*t*t,10))} m", f"{n(F(49*t,10))} m"], f"h = ½gt²। 1/2 × ৯.৮ × {sq(t)} = {n(F(49*t*t,10))}"
@kind(P, "প্রক্ষেপক")
def _(r):
    u = r.choice([14, 28, 42, 49, 56, 70, 98])
    return f"{n(u)} m/s বেগে অনুভূমিকের সাথে ৪৫° কোণে নিক্ষিপ্ত বস্তুর অনুভূমিক পাল্লা কত? (g = ৯.৮ m/s²)", f"{n(F(u*u*10,98))} m", [f"{n(F(u*u*10,196))} m", f"{n(F(u*u*10,49))} m", f"{n(F(u*u*10,392))} m"], f"R = u² sin 2θ/g আর sin 90° = 1। {sq(u)}/৯.৮ = {n(F(u*u*10,98))}"
@kind(P, "ভরবেগ")
def _(r):
    m, M_, v = r.choice([(10, 5, 400), (20, 4, 300), (10, 4, 500), (20, 5, 350), (25, 5, 400), (15, 5, 600), (50, 10, 300), (40, 8, 500)]); w = F(m*v, 1000*M_)
    return f"{n(M_)} kg ভরের বন্দুক থেকে {n(m)} g ভরের গুলি {n(v)} m/s বেগে বের হলে বন্দুকের পশ্চাৎ বেগ কত?", f"{n(w)} m/s", [f"{n(w*10)} m/s", f"{n(w*2)} m/s", f"{n(w/2)} m/s"], f"ভরবেগ সংরক্ষিত থাকে, V = mv/M। {n(F(m,1000))} × {n(v)}/{n(M_)} = {n(w)}"
@kind(P, "কাজ, শক্তি ও ক্ষমতা")
def _(r):
    m, v = r.choice([2, 3, 4, 5, 6, 8, 10, 12]), r.choice([4, 5, 6, 8, 10, 12, 20]); k = F(m*v*v, 2)
    return f"{n(m)} kg ভরের বস্তু {n(v)} m/s বেগে চললে গতিশক্তি কত?", f"{n(k)} J", [f"{n(m*v*v)} J", f"{n(F(m*v,2))} J", f"{n(m*v)} J"], f"E = ½mv²। 1/2 × {n(m)} × {sq(v)} = {n(k)}"
@kind(P, "কাজ, শক্তি ও ক্ষমতা")
def _(r):
    k = r.choice([2, 3, 4, 5, 6])
    return f"একটি বস্তুর ভরবেগ {n(k)} গুণ করা হলে গতিশক্তি কত গুণ হবে?", f"{n(k*k)} গুণ", [f"{n(k)} গুণ", f"{n(2*k) if 2*k != k*k else n(3*k)} গুণ", f"{n(k**3)} গুণ"], f"E = p²/2m, তাই গতিশক্তি ভরবেগের বর্গের সমানুপাতিক। {n(k)} × {n(k)} = {n(k*k)}"
@kind(P, "কাজ, শক্তি ও ক্ষমতা")
def _(r):
    m, h, t = r.choice([50, 100, 200, 500]), r.choice([5, 10, 15, 20]), r.choice([10, 20, 49, 50]); p = F(98*m*h, 10*t)
    if p.denominator > 1: return
    return f"একটি পাম্প {n(t)} s-এ {n(m)} kg পানি {n(h)} m উপরে তোলে। পাম্পের কার্যকর ক্ষমতা কত? (g = ৯.৮ m/s²)", f"{n(p)} W", [f"{n(p*t)} W", f"{n(p/2)} W", f"{n(F(m*h,t))} W"], f"P = mgh/t। {n(m)} × ৯.৮ × {n(h)}/{n(t)} = {n(p)}"
@kind(P, "বৃত্তাকার গতি")
def _(r):
    m, v, R = r.choice([1, 2, 3, 4, 5]), r.choice([4, 6, 8, 10, 12, 20]), r.choice([2, 4, 5, 8, 10]); f = F(m*v*v, R)
    if f.denominator > 1: return
    return f"{n(m)} kg ভরের বস্তু {n(R)} m ব্যাসার্ধের বৃত্তপথে {n(v)} m/s সমদ্রুতিতে ঘুরলে কেন্দ্রমুখী বল কত?", f"{n(f)} N", [f"{n(F(m*v, R))} N", f"{n(f/2)} N", f"{n(f*R)} N"], f"F = mv²/r। {n(m)} × {sq(v)}/{n(R)} = {n(f)}"
@kind(P, "ঘূর্ণন গতি")
def _(r):
    i, w = r.choice([2, 3, 4, 5, 6, 8]), r.choice([4, 5, 6, 8, 10, 12])
    return f"{n(i)} kg m² জড়তার ভ্রামকের চাকা {n(w)} rad/s কৌণিক বেগে ঘুরলে কৌণিক ভরবেগ কত?", f"{n(i*w)} kg m²/s", [f"{n(F(i*w*w,2))} kg m²/s", f"{n(i*w*w)} kg m²/s", f"{n(i+w)} kg m²/s"], f"L = Iω। {n(i)} × {n(w)} = {n(i*w)}"
@kind(P, "মহাকর্ষ")
def _(r):
    k = r.choice([1, 2, 3, 4])
    return f"পৃথিবীর ব্যাসার্ধ R হলে ভূপৃষ্ঠ থেকে {'' if k==1 else n(k)}R উচ্চতায় অভিকর্ষজ ত্বরণ ভূপৃষ্ঠের মানের কত অংশ?", f"১/{n((k+1)**2)}", [f"১/{n(k+1)}", f"১/{n((k+1)**3)}", f"১/{n((k+1)**2+1)}"], f"কেন্দ্র থেকে দূরত্ব {n(k+1)}R, আর g দূরত্বের বর্গের ব্যস্তানুপাতিক। {n(k+1)} × {n(k+1)} = {n((k+1)**2)}, তাই ১/{n((k+1)**2)} অংশ"
@kind(P, "সরল দোলক")
def _(r):
    k = r.choice([4, 9, 16, 25, 36]); q = int(math.sqrt(k))
    return f"একটি সরল দোলকের কার্যকর দৈর্ঘ্য {n(k)} গুণ করা হলে দোলনকাল কত গুণ হবে?", f"{n(q)} গুণ", [f"{n(k)} গুণ", f"{n(k*k)} গুণ", f"১/{n(q)} গুণ"], f"T = 2π√(L/g), তাই দোলনকাল দৈর্ঘ্যের বর্গমূলের সমানুপাতিক। √{n(k)} = {n(q)}"
@kind(P, "স্থিতিস্থাপকতা")
def _(r):
    k, x = r.choice([100, 200, 400, 500, 800]), r.choice([5, 10, 20]); e = F(k*x*x, 20000)
    return f"{n(k)} N/m স্প্রিং ধ্রুবকের একটি স্প্রিং {n(x)} cm প্রসারিত করতে কত কাজ করতে হবে?", f"{n(e)} J", [f"{n(2*e)} J", f"{n(F(k*x,100))} J", f"{n(4*e)} J" if 4*e != F(k*x,100) else f"{n(3*e)} J"], f"W = ½kx²। 1/2 × {n(k)} × ({n(F(x,100))})² = {n(e)}"
@kind(P, "তরঙ্গ")
def _(r):
    f, l = r.choice([170, 200, 250, 256, 320, 500, 512, 680]), r.choice([F(1, 2), 1, 2, F(5, 4), F(3, 2)]); v = f*l
    return f"একটি তরঙ্গের কম্পাঙ্ক {n(f)} Hz ও তরঙ্গদৈর্ঘ্য {n(F(l))} m হলে তরঙ্গবেগ কত?", f"{n(F(v))} m/s", [f"{n(F(v)/2)} m/s", f"{n(F(v)*2)} m/s", f"{n(F(v)+f)} m/s" if F(v)+f != 2*F(v) else f"{n(F(v)*3)} m/s"], f"v = fλ। {n(f)} × {n(F(l))} = {n(F(v))}"
@kind(P, "শব্দ")
def _(r):
    a = r.choice([256, 320, 384, 400, 440, 512]); b = r.choice([2, 3, 4, 5, 6, 8])
    return f"{n(a)} Hz ও {n(a+b)} Hz কম্পাঙ্কের দুটি সুরশলাকা একসাথে বাজালে প্রতি সেকেন্ডে কয়টি বিট শোনা যাবে?", n(b), [n(2*b), n(a), n(F(b, 2))], f"বিট সংখ্যা = কম্পাঙ্কের পার্থক্য। {n(a+b)} − {n(a)} = {n(b)}"
@kind(P, "তাপগতিবিদ্যা")
def _(r):
    c, h = r.choice([(300, 400), (300, 500), (300, 600), (300, 750), (300, 1000), (300, 1200), (300, 375), (280, 400), (240, 400), (250, 500), (360, 450), (320, 800)]); e = F(100*(h-c), h)
    return f"একটি কার্নো ইঞ্জিন {n(h)} K ও {n(c)} K তাপমাত্রার মধ্যে কাজ করে। ইঞ্জিনটির দক্ষতা কত?", f"{n(e)}%", [f"{n(100-e) if 100-e != e else n(e+10)}%", f"{n(e/2)}%", f"{n(e+5)}%"], f"η = 1 − T₂/T₁। 1 − {n(c)}/{n(h)} = {n(F(h-c,h))}, শতকরায় {n(e)}%"
@kind(P, "তাপগতিবিদ্যা")
def _(r):
    q, w = r.choice([500, 600, 800, 1000, 1200]), r.choice([150, 200, 250, 300, 350])
    return f"একটি সিস্টেমে {n(q)} J তাপ দিলে তা {n(w)} J কাজ করে। অন্তঃস্থ শক্তির পরিবর্তন কত?", f"{n(q-w)} J", [f"{n(q+w)} J", f"{n(w)} J", f"{n(q)} J"], f"ΔU = Q − W। {n(q)} − {n(w)} = {n(q-w)}"
@kind(P, "চলতড়িৎ")
def _(r):
    a, b = r.choice([(3, 6), (4, 12), (6, 12), (10, 10), (20, 5), (12, 24), (6, 30), (10, 40), (15, 30), (20, 30), (8, 24), (20, 80)])
    return f"{n(a)} Ω ও {n(b)} Ω রোধ দুটি সমান্তরালে যুক্ত করলে তুল্য রোধ কত?", f"{n(F(a*b,a+b))} Ω", [f"{n(a+b)} Ω", f"{n(F(a+b,2))} Ω", f"{n(F(a+b,a*b)) if 10**4%F(a+b,a*b).denominator==0 else fr(F(a+b,a*b))} Ω"], f"R = {n(a)} × {n(b)}/({n(a)} + {n(b)}) = {n(F(a*b,a+b))}"
@kind(P, "চলতড়িৎ")
def _(r):
    e, i, R = r.choice([(2, 1, 9), (6, 1, 11), (12, 2, 22), (6, 2, 10), (12, 1, 23), (10, 2, 18), (9, 1, 17), (1.5, 0.5, 5.5)]); e, i, R = F(e), F(i), F(R); I = e/(R+i)
    return f"{n(e)} V তড়িচ্চালক বল ও {n(i)} Ω অভ্যন্তরীণ রোধের কোষের সাথে {n(R)} Ω রোধ যুক্ত করলে প্রবাহ কত?", f"{n(I)} A", [f"{n(2*I)} A", f"{n(I/2)} A", f"{n(4*I)} A"], f"I = E/(R + r)। {n(e)}/({n(R)} + {n(i)}) = {n(I)}"
@kind(P, "চলতড়িৎ")
def _(r):
    w, h, d = r.choice([40, 60, 100, 500, 1000, 1500]), r.choice([2, 4, 5, 6, 8]), r.choice([10, 20, 30]); u = F(w*h*d, 1000)
    return f"{n(w)} W এর একটি যন্ত্র দিনে {n(h)} ঘণ্টা করে {n(d)} দিন চালালে কত unit বিদ্যুৎ খরচ হবে?", f"{n(u)} unit", [f"{n(u*10)} unit", f"{n(u/d)} unit", f"{n(u*2)} unit"], f"Unit = ওয়াট × ঘণ্টা/1000। {n(w)} × {n(h)} × {n(d)}/1000 = {n(u)}"
@kind(P, "চলতড়িৎ")
def _(r):
    k = r.choice([2, 3, 4, 5])
    return f"একটি তারকে টেনে দৈর্ঘ্য {n(k)} গুণ করা হলে (আয়তন অপরিবর্তিত) রোধ কত গুণ হবে?", f"{n(k*k)} গুণ", [f"{n(k)} গুণ", f"{n(k**3)} গুণ", "অপরিবর্তিত"], f"দৈর্ঘ্য {n(k)} গুণ হলে প্রস্থচ্ছেদ {n(k)} ভাগের এক ভাগ হয়। তাই রোধ {n(k)} × {n(k)} = {n(k*k)}"
@kind(P, "স্থির তড়িৎ")
def _(r):
    k = r.choice([2, 3, 4, 5, 6])
    return f"দুটি চার্জের মধ্যবর্তী দূরত্ব {n(k)} গুণ করা হলে কুলম্ব বল কত অংশ হবে?", f"১/{n(k*k)}", [f"১/{n(k)}", f"{n(k*k)} গুণ", f"১/{n(k**3)}"], f"বল দূরত্বের বর্গের ব্যস্তানুপাতিক। {n(k)} × {n(k)} = {n(k*k)}, তাই ১/{n(k*k)} অংশ"
@kind(P, "স্থির তড়িৎ")
def _(r):
    c, v = r.choice([2, 4, 5, 10, 20, 50]), r.choice([10, 20, 100, 200]); e = F(c*v*v, 2)
    return f"{n(c)} μF ধারকত্বের একটি ধারককে {n(v)} V বিভবে চার্জিত করলে সঞ্চিত শক্তি কত?", f"{n(e)} μJ", [f"{n(2*e)} μJ", f"{n(c*v)} μJ", f"{n(e/2)} μJ"], f"E = ½CV²। 1/2 × {n(c)} × {sq(v)} = {n(e)}"
@kind(P, "আলোর প্রতিসরণ")
def _(r):
    f = r.choice([10, 20, 25, 40, 50, 80]); p = F(100, f); s = r.choice([1, -1])
    return f"{n(f)} cm ফোকাস দূরত্বের একটি {'উত্তল' if s>0 else 'অবতল'} লেন্সের ক্ষমতা কত?", f"{'+' if s>0 else '−'}{n(p)} D", [f"{'−' if s>0 else '+'}{n(p)} D", f"{'+' if s>0 else '−'}{n(p/10)} D", f"{'+' if s>0 else '−'}{n(p*2)} D"], f"P = 100/f (cm এককে)। 100/{n(f)} = {n(p)}, {'উত্তল লেন্সে ধনাত্মক' if s>0 else 'অবতল লেন্সে ঋণাত্মক'}"
@kind(P, "আলোর প্রতিসরণ")
def _(r):
    m, t = r.choice([(F(3,2), 12), (F(3,2), 9), (F(3,2), 15), (F(4,3), 20), (F(4,3), 40), (F(4,3), 60), (F(4,3), 80), (F(3,2), 30)]); a = F(t)/m
    return f"{fr(m)} প্রতিসরণাঙ্কের মাধ্যমে {n(t)} cm গভীরে থাকা বস্তুকে উপর থেকে দেখলে আপাত গভীরতা কত?", f"{n(a)} cm", [f"{n(t*m)} cm", f"{n(t-a)} cm", f"{n(t)} cm"], f"আপাত গভীরতা = প্রকৃত গভীরতা/প্রতিসরণাঙ্ক। {n(t)}/({fr(m)}) = {n(a)}"
@kind(P, "তেজস্ক্রিয়তা")
def _(r):
    T, k = r.choice([2, 3, 5, 8, 10, 12, 20]), r.choice([2, 3, 4, 5])
    return f"একটি তেজস্ক্রিয় মৌলের অর্ধায়ু {n(T)} দিন। {n(T*k)} দিন পর কত অংশ অবশিষ্ট থাকবে?", f"১/{n(2**k)}", [f"১/{n(k)}" if k not in (2,) else "১/৩", f"১/{n(2**(k+1))}", f"{n(2**k-1)}/{n(2**k)}"], f"অর্ধায়ু পার হয়েছে {n(T*k)}/{n(T)} = {n(k)} টি। প্রতিবার অর্ধেক হয়, তাই অবশিষ্ট ১/{n(2**k)}"
@kind(P, "পরিবর্তী প্রবাহ")
def _(r):
    a, b, h = r.choice([(3, 4, 5), (6, 8, 10), (30, 40, 50), (12, 16, 20), (5, 12, 13), (60, 80, 100), (8, 15, 17), (9, 12, 15)])
    return f"LR বর্তনীতে রোধ {n(a)} Ω ও আবেশী প্রতিক্রিয়তা {n(b)} Ω হলে প্রতিবন্ধকতা (impedance) কত?", f"{n(h)} Ω", [f"{n(a+b)} Ω", f"{n(b-a)} Ω", f"{n(h*2)} Ω"], f"Z = √(R² + X²)। √({sq(a)} + {sq(b)}) = {n(h)}"
@kind(P, "পরিবর্তী প্রবাহ")
def _(r):
    p, s, v = r.choice([(1000, 100, 220), (500, 50, 220), (200, 1000, 20), (100, 500, 40), (400, 40, 240), (800, 200, 220), (300, 900, 110), (600, 150, 240)]); w = F(v*s, p)
    return f"একটি আদর্শ ট্রান্সফরমারের মুখ্য কুণ্ডলীর পাক {n(p)}, গৌণ কুণ্ডলীর পাক {n(s)}। মুখ্য ভোল্টেজ {n(v)} V হলে গৌণ ভোল্টেজ কত?", f"{n(w)} V", [f"{n(F(v*p, s))} V", f"{n(w*2)} V", f"{n(v)} V"], f"Vₛ = Vₚ × Nₛ/Nₚ। {n(v)} × {n(s)}/{n(p)} = {n(w)}"
@kind(P, "আধুনিক পদার্থবিজ্ঞান")
def _(r):
    w, e = r.choice([2, 2.5, 3, 4, 4.5]), r.choice([5, 5.5, 6, 6.5, 8]); w, e = F(w), F(e)
    return f"{n(w)} eV কার্যাপেক্ষকের ধাতুতে {n(e)} eV শক্তির ফোটন পড়লে নির্গত ইলেকট্রনের সর্বোচ্চ গতিশক্তি কত?", f"{n(e-w)} eV", [f"{n(e+w)} eV", f"{n(e)} eV" , f"{n(w)} eV" if w != e-w else f"{n(w/2)} eV"], f"K = hf − φ। {n(e)} − {n(w)} = {n(e-w)}"

# ── Chemistry ──
MOL = [("H₂O", 18), ("CO₂", 44), ("NaOH", 40), ("CaCO₃", 100), ("H₂SO₄", 98), ("NaCl", F(117,2)), ("NH₃", 17), ("CH₄", 16), ("O₂", 32), ("N₂", 28), ("Na₂CO₃", 106), ("C₆H₁₂O₆", 180), ("KOH", 56)]
@kind(C, "মোল ধারণা")
def _(r):
    f, m = r.choice(MOL); k = r.choice([F(1, 2), 2, F(1, 4), F(5, 2), 3, F(1, 10), F(1, 5)])
    return f"{n(F(m)*k)} g {f} এ কত মোল {f} আছে? (আণবিক ভর {n(F(m))})", f"{n(F(k))} mol", [f"{n(F(k)*2)} mol", f"{n(F(k)/2)} mol", f"{n(F(k)*10)} mol"], f"মোল = ভর/আণবিক ভর। {n(F(m)*k)}/{n(F(m))} = {n(F(k))}"
@kind(C, "মোল ধারণা")
def _(r):
    k = r.choice([F(1, 2), 2, F(1, 4), 3, F(1, 10), F(3, 2), 5]); g = r.choice(["O₂", "N₂", "CO₂", "H₂", "CH₄", "NH₃"]); v = F(224, 10)*k
    return f"প্রমাণ তাপমাত্রা ও চাপে (STP) {n(F(k))} mol {g} গ্যাসের আয়তন কত?", f"{n(v)} L", [f"{n(v*2)} L", f"{n(v/2)} L", f"{n(v*10)} L"], f"STP-তে ১ মোল গ্যাসের আয়তন ২২.৪ L। {n(F(k))} × ২২.৪ = {n(v)}"
@kind(C, "দ্রবণ")
def _(r):
    f, m = r.choice([("NaOH", 40), ("Na₂CO₃", 106), ("H₂SO₄", 98), ("KOH", 56), ("NaCl", F(117,2))]); M_, v = r.choice([F(1,10), F(1,5), F(1,2), 1, 2]), r.choice([100, 250, 500, 1000]); w = F(m)*M_*v/1000
    return f"{n(v)} mL {n(F(M_))} M {f} দ্রবণ তৈরি করতে কত গ্রাম {f} লাগবে? (আণবিক ভর {n(F(m))})", f"{n(w)} g", [f"{n(w*2)} g", f"{n(w*10)} g", f"{n(w/2)} g"], f"w = MVS/1000। {n(F(m))} × {n(v)} × {n(F(M_))}/1000 = {n(w)}"
@kind(C, "দ্রবণ")
def _(r):
    a, v, b = r.choice([(2, 50, 1), (1, 100, F(1,10)), (F(1,2), 200, F(1,10)), (2, 100, F(1,2)), (6, 50, 2), (12, 10, 1), (1, 250, F(1,2)), (4, 25, 1), (10, 20, F(1,2)), (3, 100, 1)]); t = F(a)*v/F(b)
    return f"{n(v)} mL {n(F(a))} M দ্রবণকে {n(F(b))} M করতে কত mL পানি যোগ করতে হবে?", f"{n(t-v)} mL", [f"{n(t)} mL", f"{n(t+v)} mL", f"{n((t-v)/2)} mL"], f"V₂ = V₁S₁/S₂। {n(v)} × {n(F(a))}/{n(F(b))} = {n(t)}। যোগ করতে হবে {n(t)} − {n(v)} = {n(t-v)}"
@kind(C, "অম্ল-ক্ষার")
def _(r):
    k = r.choice([1, 2, 3, 4, 5]); base = r.choice([True, False])
    c = f"{n(F(1, 10**k)) if k<5 else '১০⁻⁵'} M"
    return f"{c} {'NaOH' if base else 'HCl'} দ্রবণের pH কত? (২৫°C)", n(14-k if base else k), [n(k if base else 14-k), n(7), n((14-k if base else k)+1)], (f"pOH = {n(k)}। pH = 14 − {n(k)} = {n(14-k)}" if base else f"[H⁺] = 10⁻{str(k).translate(SUP)} M, তাই pH = {n(k)}")
@kind(C, "পরমাণুর গঠন")
def _(r):
    nm, z, a = r.choice([("Na", 11, 23), ("Al", 13, 27), ("P", 15, 31), ("Cl", 17, 35), ("K", 19, 39), ("Ca", 20, 40), ("Fe", 26, 56), ("Cu", 29, 63), ("Zn", 30, 65), ("F", 9, 19), ("Mn", 25, 55)])
    return f"{nm} পরমাণুর পারমাণবিক সংখ্যা {n(z)} ও ভরসংখ্যা {n(a)} হলে নিউট্রন সংখ্যা কত?", n(a-z), [n(z), n(a), n(a+z)], f"নিউট্রন = ভরসংখ্যা − প্রোটন। {n(a)} − {n(z)} = {n(a-z)}"
@kind(C, "পরমাণুর গঠন")
def _(r):
    k = r.choice([2, 3, 4, 5]); what = r.choice([0, 1])
    return (f"প্রধান কোয়ান্টাম সংখ্যা n = {n(k)} শক্তিস্তরে সর্বোচ্চ কয়টি ইলেকট্রন থাকতে পারে?" if what else f"n = {n(k)} শক্তিস্তরে মোট অরবিটাল সংখ্যা কত?"), n(2*k*k if what else k*k), [n(k*k if what else 2*k*k), n(2*k) if 2*k != k*k else n(2*k+1), n((2*k*k if what else k*k)+2)], (f"সর্বোচ্চ ইলেকট্রন 2n²। 2 × {sq(k)} = {n(2*k*k)}" if what else f"অরবিটাল সংখ্যা n²। {n(k)} × {n(k)} = {n(k*k)}")
@kind(C, "গ্যাসের সূত্র")
def _(r):
    p, v, q = r.choice([(1, 10, 2), (2, 6, 4), (1, 500, 5), (3, 8, 4), (2, 15, 5), (1, 24, 3), (4, 5, 2), (2, 9, 6), (5, 6, 3), (1, 300, 4)]); w = F(p*v, q)
    return f"স্থির তাপমাত্রায় {n(p)} atm চাপে একটি গ্যাসের আয়তন {n(v)} L। চাপ {n(q)} atm করলে আয়তন কত হবে?", f"{n(w)} L", [f"{n(F(q*v, p))} L", f"{n(v)} L", f"{n(w*2)} L" if w*2 != v else f"{n(w*3)} L"], f"P₁V₁ = P₂V₂ (বয়েল)। {n(p)} × {n(v)}/{n(q)} = {n(w)}"
@kind(C, "গ্যাসের সূত্র")
def _(r):
    t, v, u = r.choice([(300, 600, 400), (300, 150, 450), (300, 90, 600), (273, 100, 546), (250, 50, 500), (300, 30, 360), (400, 80, 300), (200, 40, 350)]); w = F(v*u, t)
    return f"স্থির চাপে {n(t)} K তাপমাত্রায় একটি গ্যাসের আয়তন {n(v)} mL। {n(u)} K তাপমাত্রায় আয়তন কত হবে?", f"{n(w)} mL", [f"{n(F(v*t, u))} mL" if 10**4 % F(v*t,u).denominator == 0 else f"{n(w+v)} mL", f"{n(w/2)} mL", f"{n(w+10)} mL"], f"V₁/T₁ = V₂/T₂ (চার্লস)। {n(v)} × {n(u)}/{n(t)} = {n(w)}"
@kind(C, "জারণ-বিজারণ")
def _(r):
    f, e, v, why = r.choice([("KMnO₄", "Mn", 7, "1 + x + 4 × (−2) = 0"), ("K₂Cr₂O₇", "Cr", 6, "2 × 1 + 2x + 7 × (−2) = 0"), ("H₂SO₄", "S", 6, "2 × 1 + x + 4 × (−2) = 0"), ("HNO₃", "N", 5, "1 + x + 3 × (−2) = 0"), ("Na₂S₂O₃", "S", 2, "2 × 1 + 2x + 3 × (−2) = 0"), ("H₃PO₄", "P", 5, "3 × 1 + x + 4 × (−2) = 0"), ("K₂MnO₄", "Mn", 6, "2 × 1 + x + 4 × (−2) = 0"), ("KClO₃", "Cl", 5, "1 + x + 3 × (−2) = 0"), ("MnO₂", "Mn", 4, "x + 2 × (−2) = 0"), ("HClO₄", "Cl", 7, "1 + x + 4 × (−2) = 0"), ("H₂C₂O₄", "C", 3, "2 × 1 + 2x + 4 × (−2) = 0")])
    o = [x for x in (v-1, v+1, v-2, v+2) if x > 0]
    return f"{f} যৌগে {e} এর জারণ সংখ্যা কত?", f"+{n(v)}", [f"+{n(x)}" for x in o[:3]], f"যৌগের মোট জারণ সংখ্যা শূন্য, {why} থেকে x = +{n(v)}"
@kind(C, "তড়িৎরসায়ন")
def _(r):
    i, t, m, z, e = r.choice([(2, 965, 64, 2, "Cu"), (5, 1930, 64, 2, "Cu"), (1, 9650, 108, 1, "Ag"), (2, 4825, 108, 1, "Ag"), (10, 965, 27, 3, "Al"), (5, 965, 108, 1, "Ag"), (4, 4825, 64, 2, "Cu"), (3, 9650, 27, 3, "Al")]); w = F(m*i*t, z*96500)
    return f"{'গলিত Al₂O₃' if e == 'Al' else e + ' লবণের দ্রবণ'} এর মধ্য দিয়ে {n(i)} A প্রবাহ {n(t)} s চালালে ক্যাথোডে কত গ্রাম {e} জমা হবে? ({e} = {n(m)}, যোজনী {n(z)}, F = ৯৬৫০০ C)", f"{n(w)} g", [f"{n(w*z) if z>1 else n(w/2)} g", f"{n(w*4)} g", f"{n(w*10)} g"], f"W = MIt/(zF)। {n(m)} × {n(i)} × {n(t)}/({n(z)} × 96500) = {n(w)}"
@kind(C, "রাসায়নিক গতিবিদ্যা")
def _(r):
    k = r.choice([F(1386,10000), F(693,1000), F(231,1000), F(693,10000), F(77,1000), F(99,1000), F(63,1000), F(33,1000)]); t = F(693,1000)/k
    return f"একটি প্রথম ক্রম বিক্রিয়ার হার ধ্রুবক {n(k)} s⁻¹ হলে অর্ধায়ু কত?", f"{n(t)} s", [f"{n(2*t)} s", f"{n(t/2)} s", f"{n(t+3)} s"], f"t½ = ০.৬৯৩/k। ০.৬৯৩/{n(k)} = {n(t)}"
@kind(C, "পরিমাণগত রসায়ন")
def _(r):
    f, e, a, m = r.choice([("CaCO₃", "Ca", 40, 100), ("CO₂", "C", 12, 44), ("CH₄", "C", 12, 16), ("NaOH", "Na", 23, 40), ("SO₂", "S", 32, 64), ("MgO", "Mg", 24, 40), ("CaO", "O", 16, 56), ("Fe₂O₃", "Fe", 112, 160), ("NH₄NO₃", "N", 28, 80), ("CuO", "Cu", 64, 80), ("SO₃", "S", 32, 80)]); v = F(100*a, m)
    if 10**4 % v.denominator: return
    return f"{f} যৌগে {e} এর শতকরা পরিমাণ কত?", f"{n(v)}%", [f"{n(100-v) if 100-v != v else n(v+15)}%", f"{n(v/2)}%", f"{n(v+5)}%"], f"{e} এর ভর {n(a)}, যৌগের ভর {n(m)}। {n(a)}/{n(m)} × 100 = {n(v)}"

def main(out, want):
    lines, seen = [], set()
    for k, (subject, topic, f) in enumerate(KINDS):
        r, got = random.Random(2027_000 + k), 0
        for _ in range(want * 40):
            if got == want: break
            x = f(r)
            if not x: continue
            q, right, wrong, why = x
            q, right, why, wrong = q.translate(BN), right.translate(BN), why.translate(BN), [w.translate(BN) for w in wrong]  # one set of digits
            opts = [right, *wrong]
            if len(set(opts)) != 4 or (q in seen) or any(o.startswith("−") and "D" not in o for o in wrong) and not right.startswith("−") and r.random() < .5: continue
            assert "|" not in "".join([q.replace("|", ""), *opts]), q
            seen.add(q); got += 1
            lines.append("|".join([subject, topic, q, *opts, why.replace("|", "∣") + ("" if why.endswith("।") else "।")]))
    lines = [l if l.count("|") == 7 else None for l in lines]
    assert None not in lines
    open(out, "w", encoding="utf-8", newline="\n").write("# subject | topic | question | right | wrong | wrong | wrong | explanation\n" + "\n".join(lines) + "\n")
    print(len(KINDS), "kinds", len(lines), "questions")
main(sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 10)
