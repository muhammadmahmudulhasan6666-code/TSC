"""Mathematics, second shelf: coordinate geometry, vectors, chance, data and the SSC chapters."""
from .core import *
M_ = "math"
def R(r, a, b, st=1): return r.randrange(a, b + 1, st)
def nz(r, a, b):
    while True:
        v = R(r, a, b)
        if v: return v
TRI = [(3, 4, 5), (6, 8, 10), (5, 12, 13), (8, 15, 17), (7, 24, 25), (9, 12, 15), (20, 21, 29), (12, 16, 20), (9, 40, 41), (10, 24, 26)]

@kind(M_, "সরলরেখা")
def dist(r):
    a, b, h = r.choice(TRI); x, y = R(r, -6, 6), R(r, -6, 6); sx, sy = r.choice([1, -1]), r.choice([1, -1]); p, q = x+a*sx, y+b*sy; A = h; W = [a+b, h*h, abs(a-b), h+1]; U = "একক"
    Q = r"$(«x», «y»)$ ও $(«p», «q»)$ বিন্দু দুটির মধ্যবর্তী দূরত্ব কত?"
    S = r"দূরত্ব $= \sqrt{(x_2-x_1)^2 + (y_2-y_1)^2} = \sqrt{«P(a*sx)»^2 + «P(b*sy)»^2} = \sqrt{«h*h»} = «h»$ একক।"
    K = r"$3$-$4$-$5$, $5$-$12$-$13$ এর মতো পরিচিত ত্রয়ী চোখে পড়লে বর্গ করতেই হবে না।"
    return locals()
@kind(M_, "সরলরেখা")
def midp(r):
    a, b, c_, d = [R(r, -12, 12) for _ in range(4)]; x, y = F(a+c_, 2), F(b+d, 2); T = lambda i, j: f"$({n(i)}, {n(j)})$"; A = T(x, y); W = [T(a+c_, b+d), T(F(c_-a, 2), F(d-b, 2)), T(y, x), T(x+1, y)]
    V = lambda: (x-a == c_-x) and (y-b == d-y)
    Q = r"$(«a», «b»)$ ও $(«c_», «d»)$ বিন্দুর সংযোগ রেখাংশের মধ্যবিন্দু কোনটি?"
    S = r"মধ্যবিন্দু $= \left(\dfrac{x_1+x_2}{2}, \dfrac{y_1+y_2}{2}\right)$। এখানে $x = \dfrac{«a» «s(c_)»}{2} = «x»$ এবং $y = \dfrac{«b» «s(d)»}{2} = «y»$।"
    K = r"মধ্যবিন্দু মানে গড়। দুই $x$-এর গড়, দুই $y$-এর গড়, ব্যস।"
    if c_ == 0 or d == 0 or a == c_ and b == d: return
    return locals()
@kind(M_, "সরলরেখা")
def slope(r):
    a, b, c_, d = [R(r, -9, 9) for _ in range(4)]
    if a == c_ or b == d: return
    A = F(d-b, c_-a); W = [1/A, -A, -1/A, A+1]; NEG = True; U = ""
    Q = r"$(«a», «b»)$ ও $(«c_», «d»)$ বিন্দুগামী সরলরেখার ঢাল কত?"
    S = r"ঢাল $m = \dfrac{y_2 - y_1}{x_2 - x_1} = \dfrac{«P(d)» - «P(b)»}{«P(c_)» - «P(a)»} = «A»$।"
    K = r"উপরে সবসময় $y$ এর পার্থক্য। উল্টো বসালে যে মান আসে, সেটাও option-এ থাকে।"
    return locals()
@kind(M_, "সরলরেখা")
def perp(r):
    a, b = nz(r, -9, 9), nz(r, -9, 9); c_ = nz(r, -15, 15); A = F(b, a); W = [F(-a, b), F(a, b), F(-b, a), A+1]; NEG = True; U = ""; m = F(-a, b)
    if abs(a) == abs(b): return
    Q = r"$«c(a)»x «sc(b)»y «s(c_)» = 0$ রেখার উপর লম্ব রেখার ঢাল কত?"
    S = r"প্রদত্ত রেখার ঢাল $m = -\dfrac{a}{b} = -\dfrac{«P(a)»}{«P(b)»} = «m»$। লম্ব হলে দুই ঢালের গুণফল $-1$, তাই লম্ব রেখার ঢাল $= -1 \div «P(m)» = «A»$।"
    K = r"$ax + by + c = 0$ এর লম্ব রেখার ঢাল সরাসরি $\dfrac{b}{a}$। সমান্তরাল হলে $-\dfrac{a}{b}$।"
    return locals()
@kind(M_, "সরলরেখা")
def pt_line(r):
    a, b, h = r.choice(TRI[:5]); sb = r.choice([1, -1]); x, y = R(r, -7, 7), R(r, -7, 7); c_ = nz(r, -40, 40); u = a*x+sb*b*y+c_
    if u == 0: return
    A = F(abs(u), h); W = [F(abs(u)), F(abs(u), a+b), F(abs(u), h*h), A*2]; U = "একক"
    if 1000 % A.denominator: return
    Q = r"$(«x», «y»)$ বিন্দু থেকে $«a»x «sc(sb*b)»y «s(c_)» = 0$ রেখার লম্ব দূরত্ব কত?"
    S = r"দূরত্ব $= \dfrac{|ax_1 + by_1 + c|}{\sqrt{a^2+b^2}}$। লব $= |«a» \times «P(x)» «'-' if sb < 0 else '+'» «b» \times «P(y)» «s(c_)»| = «abs(u)»$, হর $= \sqrt{«a»^2 + «b»^2} = «h»$। দূরত্ব $= \dfrac{«abs(u)»}{«h»} = «A»$ একক।"
    K = r"বিন্দুটা রেখার বাঁ পাশে বসাও, চিহ্ন ফেলে দাও, তারপর $\sqrt{a^2+b^2}$ দিয়ে ভাগ।"
    return locals()
@kind(M_, "সরলরেখা")
def tri_area(r):
    p = [R(r, -7, 7) for _ in range(6)]; a, b, c_, d, e, f_ = p; z = a*(d-f_)+c_*(f_-b)+e*(b-d)
    if z == 0: return
    A = F(abs(z), 2); W = [F(abs(z)), A/2, A+2, A*3]; U = "বর্গ একক"; d1, d2, d3 = d-f_, f_-b, b-d
    Q = r"$(«a», «b»)$, $(«c_», «d»)$ ও $(«e», «f_»)$ শীর্ষবিশিষ্ট ত্রিভুজের ক্ষেত্রফল কত?"
    S = r"ক্ষেত্রফল $= \dfrac{1}{2}|x_1(y_2-y_3) + x_2(y_3-y_1) + x_3(y_1-y_2)|$। ভেতরের যোগফল $«a» \times «P(d1)» + «P(c_)» \times «P(d2)» + «P(e)» \times «P(d3)» = «z»$। তাই ক্ষেত্রফল $= \dfrac{«abs(z)»}{2} = «A»$ বর্গ একক।"
    K = r"শেষে $\dfrac{1}{2}$ ভুলে গেলে দ্বিগুণ উত্তর আসে, আর সেটা option-এ বসেই থাকে। ফল $0$ হলে বিন্দু তিনটি সমরেখ।"
    return locals()
@kind(M_, "বৃত্ত")
def circ(r):
    h, k_, R0 = R(r, -8, 8), R(r, -8, 8), R(r, 1, 11); g2, f2, c_ = -2*h, -2*k_, h*h+k_*k_-R0*R0
    if not h or not k_ or not c_: return
    A = R0; W = [R0*R0, 2*R0, abs(h)+abs(k_), R0+2]; U = "একক"
    Q = r"$x^2 + y^2 «sc(g2)»x «sc(f2)»y «s(c_)» = 0$ বৃত্তের ব্যাসার্ধ কত?"
    S = r"এখানে $g = «-h»$, $f = «-k_»$, $c = «c_»$। ব্যাসার্ধ $= \sqrt{g^2 + f^2 - c} = \sqrt{«P(-h)»^2 + «P(-k_)»^2 - «P(c_)»} = «R0»$ একক।"
    K = r"$x$ আর $y$ এর সহগকে আগে অর্ধেক করো, তারপর বর্গ। অর্ধেক না করলেই ভুল।"
    return locals()
@kind(M_, "বৃত্ত")
def centre(r):
    h, k_, R0 = nz(r, -9, 9), nz(r, -9, 9), R(r, 1, 9); c_ = h*h+k_*k_-R0*R0; T = lambda i, j: f"$({i}, {j})$"; A = T(h, k_); W = [T(-h, -k_), T(2*h, 2*k_), T(k_, h), T(-2*h, -2*k_)]
    if not c_: return
    V = lambda: h*h + k_*k_ - c_ == R0*R0
    Q = r"$x^2 + y^2 «sc(-2*h)»x «sc(-2*k_)»y «s(c_)» = 0$ বৃত্তের কেন্দ্র কোনটি?"
    S = r"$x^2 + y^2 + 2gx + 2fy + c = 0$ এর কেন্দ্র $(-g, -f)$। এখানে $g = \dfrac{«-2*h»}{2} = «-h»$ এবং $f = \dfrac{«-2*k_»}{2} = «-k_»$, তাই কেন্দ্র $(«h», «k_»)$।"
    K = r"সহগের অর্ধেক নিয়ে চিহ্ন উল্টে দাও, এটাই কেন্দ্র।"
    return locals()
@kind(M_, "বৃত্ত", "ssc")
def chord(r):
    a, b, h = r.choice(TRI); a, b = r.choice([(a, b), (b, a)]); k_ = R(r, 1, 3); a, b, h = a*k_, b*k_, h*k_; A = 2*b; W = [b, h, 2*a, a+b]; U = "সে.মি."
    Q = r"$«h»$ সে.মি. ব্যাসার্ধের বৃত্তের কেন্দ্র থেকে $«a»$ সে.মি. দূরে অবস্থিত জ্যা-এর দৈর্ঘ্য কত?"
    S = r"কেন্দ্র থেকে জ্যা-এর উপর লম্ব জ্যা-কে সমান দুই ভাগ করে। অর্ধ-জ্যা $= \sqrt{«h»^2 - «a»^2} = «b»$। পুরো জ্যা $= 2 \times «b» = «A»$ সে.মি."
    K = r"পিথাগোরাসে যা আসে তা অর্ধেক জ্যা। শেষে $2$ দিয়ে গুণ করতেই হবে।"
    return locals()
@kind(M_, "কণিক")
def para(r):
    a = nz(r, -12, 12); ax = r.random() < .5; T = lambda i, j: f"$({i}, {j})$"; A = T(a, 0) if ax else T(0, a); W = [T(0, a) if ax else T(a, 0), T(-a, 0) if ax else T(0, -a), T(4*a, 0) if ax else T(0, 4*a), T(2*a, 0) if ax else T(0, 2*a)]; x, y = ("y", "x") if ax else ("x", "y")
    V = lambda: 4*a/4 == a
    Q = r"$«x»^2 = «4*a»«y»$ পরাবৃত্তের উপকেন্দ্র কোনটি?"
    S = r"$«x»^2 = 4a«y»$ এর সাথে তুলনা করলে $a = \dfrac{«4*a»}{4} = «a»$। অক্ষ $«y»$-অক্ষ বরাবর, তাই উপকেন্দ্র «A»।"
    K = r"যে চলকের ঘাত $1$, উপকেন্দ্র তার অক্ষেই থাকে। সংখ্যাটা $4$ দিয়ে ভাগ।"
    return locals()
@kind(M_, "কণিক")
def ellipse(r):
    c_, b, a = r.choice(TRI[:5]); c_, b = r.choice([(c_, b), (b, c_)]); A = F(c_, a); W = [F(b, a), F(a, c_), F(c_, b), F(c_*c_, a*a)]; U = ""
    what = r.choice(["উৎকেন্দ্রিকতা"]); sw = r.random() < .5; p, q = (a*a, b*b) if not sw else (b*b, a*a)
    Q = r"$\dfrac{x^2}{«p»} + \dfrac{y^2}{«q»} = 1$ উপবৃত্তের উৎকেন্দ্রিকতা কত?"
    S = r"বড় হর $a^2 = «a*a»$, ছোট হর $b^2 = «b*b»$। $e = \sqrt{1 - \dfrac{b^2}{a^2}} = \sqrt{1 - \dfrac{«b*b»}{«a*a»}} = «A»$।"
    K = r"উপবৃত্তে $e < 1$, অধিবৃত্তে $e > 1$। তাই $1$ এর বড় option আগেই বাদ।"
    return locals()
@kind(M_, "কণিক")
def latus(r):
    a, b = R(r, 2, 15), R(r, 2, 15)
    if a <= b: return
    A = F(2*b*b, a); W = [F(2*a*a, b), F(b*b, a), F(2*b, a), A+1]; U = "একক"
    Q = r"$\dfrac{x^2}{«a*a»} + \dfrac{y^2}{«b*b»} = 1$ উপবৃত্তের উপকেন্দ্রিক লম্বের দৈর্ঘ্য কত?"
    S = r"$a = «a»$, $b = «b»$। উপকেন্দ্রিক লম্ব $= \dfrac{2b^2}{a} = \dfrac{2 \times «b»^2}{«a»} = «A»$ একক।"
    K = r"ছোটটার বর্গ উপরে, বড়টা নিচে: $\dfrac{2b^2}{a}$। পরাবৃত্তে এটা শুধু $4a$।"
    return locals()
vec = lambda t: " ".join(x for x in [(c(t[0]) + r"\hat{i}") if t[0] else "", *((("+ " if v > 0 and i else "- " if v < 0 and i else "") + (c(abs(v)) if i else c(v)) + rf"\hat{{{k}}}") if v else "" for i, (v, k) in enumerate(zip(t[1:], "jk"), 1))] if x)
@kind(M_, "ভেক্টর")
def dotp(r):
    p, q = [nz(r, -6, 6) for _ in range(3)], [nz(r, -6, 6) for _ in range(3)]; A = sum(i*j for i, j in zip(p, q)); W = [-A, sum(abs(i*j) for i, j in zip(p, q)), A+2, sum(p)+sum(q)]; NEG = True; U = ""; x, y = vec(p), vec(q); a, b, c_ = p; d, e, f_ = q
    Q = r"$\vec{A} = «x»$ এবং $\vec{B} = «y»$ হলে $\vec{A} \cdot \vec{B}$ কত?"
    S = r"একই দিকের উপাংশ গুণ করে যোগ: $«P(a)» \times «P(d)» + «P(b)» \times «P(e)» + «P(c_)» \times «P(f_)» = «A»$।"
    K = r"ডট গুণফল একটা সংখ্যা, ভেক্টর নয়। $0$ এলে ভেক্টর দুটি লম্ব।"
    return locals()
@kind(M_, "ভেক্টর")
def perpm(r):
    a, b, d, e = nz(r, -6, 6), nz(r, -6, 6), nz(r, -6, 6), nz(r, -6, 6); k_ = nz(r, -5, 5); t = a*d+b*e
    if t % k_ or not t: return
    A = -t//k_; W = [-A, A+1, t, A*2]; NEG = True; U = ""; x, y = vec((a, b, k_)), vec((d, e, 0)) + r" + m\hat{k}"
    Q = r"$\vec{A} = «x»$ ও $\vec{B} = «y»$ পরস্পর লম্ব হলে $m$ এর মান কত?"
    S = r"লম্ব হলে $\vec{A} \cdot \vec{B} = 0$। $«P(a)» \times «P(d)» + «P(b)» \times «P(e)» = «t»$, তাই $«t» «sc(k_)»m = 0$। সুতরাং $m = \dfrac{«-t»}{«k_»} = «A»$।"
    K = r"লম্ব দেখলেই ডট গুণফল শূন্য; সমান্তরাল দেখলে উপাংশের অনুপাত সমান।"
    return locals()
@kind(M_, "ভেক্টর")
def mag(r):
    a, b, c_, h = r.choice([(1, 2, 2, 3), (2, 3, 6, 7), (1, 4, 8, 9), (4, 4, 7, 9), (2, 6, 9, 11), (6, 6, 7, 11), (2, 4, 4, 6), (3, 4, 12, 13), (2, 5, 14, 15), (2, 10, 11, 15), (1, 12, 12, 17), (8, 9, 12, 17), (3, 6, 6, 9), (2, 2, 1, 3)]); t = [v*r.choice([1, -1]) for v in r.sample([a, b, c_], 3)]; A = h; W = [a+b+c_, h*h, h+1, h-1]; U = "একক"; x = vec(t); i, j, k_ = t
    Q = r"$\vec{A} = «x»$ ভেক্টরটির মান কত?"
    S = r"$|\vec{A}| = \sqrt{«P(i)»^2 + «P(j)»^2 + «P(k_)»^2} = \sqrt{«h*h»} = «h»$ একক।"
    K = r"ঋণাত্মক চিহ্ন বর্গে হারিয়ে যায়, তাই চিহ্ন নিয়ে ভাবার দরকার নেই।"
    return locals()
@kind(M_, "সম্ভাবনা", "ssc")
def balls(r):
    a, b, d = R(r, 2, 12), R(r, 2, 12), R(r, 2, 12); t = a+b+d; what = r.choice(["লাল", "না-লাল"]); x = F(a, t) if what == "লাল" else F(b+d, t); W = [1-x, F(a, b+d), F(1, 3), F(b, t)]; z = "লাল হওয়ার" if what == "লাল" else "লাল না হওয়ার"; k_ = a if what == "লাল" else b+d
    Q = r"একটি থলেতে $«a»$ টি লাল, $«b»$ টি সাদা ও $«d»$ টি কালো বল আছে। দৈবভাবে একটি বল তুললে সেটি «z» সম্ভাবনা কত?"
    S = r"মোট বল $«a» + «b» + «d» = «t»$ টি, অনুকূল বল $«k_»$ টি। সম্ভাবনা $= \dfrac{«k_»}{«t»} = «fr(x)»$।"; A = "$" + fr(x) + "$"; W = ["$" + fr(w) + "$" for w in W]; V = lambda: F(k_, t) == x
    K = r"'না হওয়ার' সম্ভাবনা $= 1 -$ 'হওয়ার' সম্ভাবনা।"
    return locals()
@kind(M_, "সম্ভাবনা")
def two_balls(r):
    a, b = R(r, 3, 12), R(r, 2, 12); t = a+b; x = F(a*(a-1), t*(t-1)); W = [F(a*a, t*t), F(2, t), F(a*b, t*(t-1)), 1-x]; p1, p2 = a*(a-1)//2, t*(t-1)//2
    Q = r"একটি বাক্সে $«a»$ টি লাল ও $«b»$ টি নীল বল আছে। একসাথে দুটি বল তুললে দুটিই লাল হওয়ার সম্ভাবনা কত?"
    S = r"অনুকূল উপায় $^{«a»}C_2 = «p1»$, মোট উপায় $^{«t»}C_2 = «p2»$। সম্ভাবনা $= \dfrac{«p1»}{«p2»} = «fr(x)»$।"; A = "$" + fr(x) + "$"; W = ["$" + fr(w) + "$" for w in W]; V = lambda: F(math.comb(a, 2), math.comb(t, 2)) == x
    K = r"পরপর তোলার মতোও ভাবা যায়: $\dfrac{«a»}{«t»} \times \dfrac{«a-1»}{«t-1»}$। ফেরত না রাখলে দ্বিতীয়বার দুটোই এক কমে।"
    return locals()
@kind(M_, "সম্ভাবনা")
def union(r):
    den = r.choice([12, 20, 24, 30]); a, b, i = R(r, 4, den-4), R(r, 4, den-4), R(r, 1, 6)
    if i >= min(a, b) or a+b-i >= den: return
    x = F(a+b-i, den); W = [F(a+b, den) if a+b < den else F(a, den), F(i, den), 1-x, F(a*b, den*den)]
    Q = r"$P(A) = «fr(a, den)»$, $P(B) = «fr(b, den)»$ এবং $P(A \cap B) = «fr(i, den)»$ হলে $P(A \cup B)$ কত?"
    S = r"$P(A \cup B) = P(A) + P(B) - P(A \cap B) = «fr(a, den)» + «fr(b, den)» - «fr(i, den)» = «fr(x)»$।"; A = "$" + fr(x) + "$"; W = ["$" + fr(w) + "$" for w in W]
    K = r"সাধারণ অংশ দুইবার গোনা হয়ে যায়, তাই একবার বিয়োগ। বিচ্ছিন্ন ঘটনা হলে বিয়োগের অংশ $0$।"
    return locals()
@kind(M_, "পরিসংখ্যান", "ssc")
def mean(r):
    k_ = R(r, 5, 8); v = [R(r, 2, 60) for _ in range(k_)]; t = sum(v)
    if t % k_: return
    A = t//k_; m = sorted(v)[k_//2]; W = [m, t, A+1, max(v)-min(v)]; U = ""; L = ", ".join(map(str, v)); P0 = " + ".join(map(str, v))
    Q = r"$«L»$ সংখ্যাগুলোর গাণিতিক গড় কত?"
    S = r"যোগফল $«P0» = «t»$, সংখ্যা $«k_»$ টি। গড় $= \dfrac{«t»}{«k_»} = «A»$।"
    K = r"একটা মাঝামাঝি সংখ্যা গড় ধরে বাকিগুলোর কম-বেশি যোগ করলে বড় যোগ এড়ানো যায়।"
    return locals()
@kind(M_, "পরিসংখ্যান", "ssc")
def median(r):
    k_ = r.choice([6, 7, 8, 9, 10]); v = r.sample(range(2, 70), k_); o = sorted(v); A = F(o[k_//2]) if k_ % 2 else F(o[k_//2-1]+o[k_//2], 2); W = [F(v[k_//2]), F(o[k_//2-1]), F(o[-1]-o[0]), A+2]; U = ""; L, O = ", ".join(map(str, v)), ", ".join(map(str, o)); V = lambda: __import__("statistics").median(v)
    Q = r"$«L»$ উপাত্তের মধ্যক কত?"
    S = r"মানের ক্রমে সাজালে: $«O»$। " + (r"পদ $«k_»$ টি (বিজোড়), তাই মাঝের $«(k_+1)//2»$-তম পদ $«A»$ হলো মধ্যক।" if k_ % 2 else r"পদ $«k_»$ টি (জোড়), তাই মাঝের দুই পদের গড় $\dfrac{«o[k_//2-1]» + «o[k_//2]»}{2} = «A»$।")
    K = r"সবার আগে সাজাও। না সাজিয়ে মাঝেরটা তুলে নেওয়া সবচেয়ে সাধারণ ভুল।"
    if k_ % 2: S = S.replace("«A»$ হলো", "«A»$ হলো")
    return locals()
@kind(M_, "পরিসংখ্যান")
def sd(r):
    m, d = R(r, 5, 40), R(r, 1, 6); pat = r.choice([(-2, -1, 0, 1, 2), (-3, -1, 1, 3), (-1, 1, -1, 1), (-4, -2, 0, 2, 4), (-3, -2, -1, 0, 1, 2, 3)]); v = [m+d*p for p in pat]; r.shuffle(v)
    if min(v) < 1: return
    x = F(sum((i-m)**2 for i in v), len(v)); A = x; W = [x*2, F(sum((i-m)**2 for i in v)), F(d*d), F(m)]; U = ""; L = ", ".join(map(str, v)); Z = " + ".join(f"{P(i-m)}^2" for i in v); k_ = len(v)
    Q = r"$«L»$ উপাত্তের ভেদাঙ্ক কত?"
    S = r"গড় $= «m»$। ভেদাঙ্ক $\sigma^2 = \dfrac{\sum(x-\bar{x})^2}{n} = \dfrac{«Z»}{«k_»} = «A»$।"
    K = r"ভেদাঙ্কের বর্গমূলই পরিমিত ব্যবধান। সব উপাত্তে একই সংখ্যা যোগ করলে দুটোর কোনোটাই বদলায় না।"
    return locals()
@kind(M_, "পরিসংখ্যান")
def sd_scale(r):
    s_, a, b = R(r, 2, 15), R(r, 2, 9), nz(r, -20, 20); A = a*s_; W = [a*s_+b, s_, a*a*s_, s_+b]; U = ""
    Q = r"$x$ চলকের পরিমিত ব্যবধান $«s_»$। $y = «a»x «s(b)»$ হলে $y$ এর পরিমিত ব্যবধান কত?"
    S = r"ধ্রুবক যোগ বা বিয়োগে ছড়ানো বদলায় না, গুণে বদলায়: $\sigma_y = |a|\sigma_x = «a» \times «s_» = «A»$।"
    K = r"যোগ-বিয়োগ ভুলে যাও, শুধু $x$ এর সহগ দিয়ে গুণ। ভেদাঙ্ক চাইলে সহগের বর্গ।"
    return locals()
@kind(M_, "লাভ-ক্ষতি", "ssc")
def profit(r):
    cst, p = R(r, 100, 3000, 20), r.choice([5, 10, 12, 15, 20, 25, 30, 40]); up = r.random() < .6; sp_ = F(cst*(100+p if up else 100-p), 100)
    if sp_.denominator != 1: return
    A = int(sp_); W = [cst+p, int(F(cst*100, 100+p if up else 100-p)), 2*cst-A, A+p]; U = "টাকা"; z, g, h = ("লাভে", "+", 100+p) if up else ("ক্ষতিতে", "-", 100-p)
    Q = r"$«cst»$ টাকায় কেনা একটি জিনিস $«p»\%$ «z» বিক্রি করলে বিক্রয়মূল্য কত?"
    S = r"ক্রয়মূল্য $100$ হলে বিক্রয়মূল্য $100 «g» «p» = «h»$। তাই বিক্রয়মূল্য $= «cst» \times \dfrac{«h»}{100} = «A»$ টাকা।"
    K = r"শতকরা লাভ-ক্ষতি সবসময় ক্রয়মূল্যের উপর, আলাদা করে বলা না থাকলে।"
    return locals()
@kind(M_, "কাজ ও সময়", "ssc")
def work(r):
    a, b = R(r, 4, 40), R(r, 4, 60); x = F(a*b, a+b)
    if x.denominator != 1 or a == b: return
    A = int(x); W = [(a+b)//2, a+b, abs(a-b), A+2]; U = "দিন"
    Q = r"একটি কাজ ক একা $«a»$ দিনে ও খ একা $«b»$ দিনে করতে পারে। একসাথে করলে কত দিনে শেষ হবে?"
    S = r"দিনে একসাথে করে $\dfrac{1}{«a»} + \dfrac{1}{«b»} = «fr(1/x)»$ অংশ। সময় $= \dfrac{«a» \times «b»}{«a» + «b»} = «A»$ দিন।"
    K = r"গুণফল ÷ যোগফল। উত্তর সবসময় দুজনের একার সময়ের চেয়ে কম।"
    return locals()
@kind(M_, "জ্যামিতি", "ssc")
def polygon(r):
    k_ = R(r, 5, 36); x = F((k_-2)*180, k_)
    if 20 % x.denominator: return
    A = x; W = [F(360, k_), F((k_-2)*180), 180-x/2, x-10]; U = "^\\circ"
    Q = r"$«k_»$ বাহুবিশিষ্ট সুষম বহুভুজের প্রতিটি অন্তঃকোণ কত?"
    S = r"অন্তঃকোণের সমষ্টি $(n-2) \times 180^\circ$। প্রতিটি কোণ $= \dfrac{(«k_» - 2) \times 180}{«k_»} = «A»$ ডিগ্রি।"
    K = r"বহিঃকোণ $= 360^\circ \div n$, সেটা $180^\circ$ থেকে বাদ দিলেই অন্তঃকোণ। এভাবে অনেক দ্রুত হয়।"
    return locals()
@kind(M_, "জ্যামিতি", "ssc")
def solid(r):
    k_, h = R(r, 1, 6), R(r, 3, 30); rr = 7*k_ if r.random() < .5 else R(r, 2, 15); cone = r.random() < .5; x = F(rr*rr*h, 3 if cone else 1)
    if x.denominator != 1: return
    x = int(x); W = [x*3 if cone else F(x, 3) if x % 3 == 0 else x*2, 2*rr*h, x+rr, rr*h]; z = "কোণকের" if cone else "বেলনের"; f_ = r"\dfrac{1}{3} \times " if cone else ""
    Q = r"ভূমির ব্যাসার্ধ $«rr»$ সে.মি. ও উচ্চতা $«h»$ সে.মি. হলে সমবৃত্তভূমিক «z» আয়তন কত?"
    S = r"আয়তন $= «f_»\pi r^2h = «f_»\pi \times «rr»^2 \times «h» = «x»\pi$ ঘন সে.মি."; A = f"${x}\\pi$ ঘন সে.মি."; W = [f"${n(w)}\\pi$ ঘন সে.মি." for w in W]; V = lambda: value(fill(r"«f_»\pi \times «rr»^2 \times «h»", dict(f_=f_, rr=rr, h=h))) / math.pi - x < 1e-6
    K = r"একই ভূমি ও উচ্চতায় কোণকের আয়তন বেলনের ঠিক তিন ভাগের এক ভাগ।"
    return locals()
@kind(M_, "ত্রিকোণমিতি", "ssc")
def height(r):
    ang = r.choice([30, 45, 60]); k_ = R(r, 2, 40); d = k_*3 if ang == 30 else k_; h = {30: (k_, True), 45: (k_, False), 60: (k_, True)}[ang]; T = lambda q, s_: f"${q if q != 1 or not s_ else ''}" + (r"\sqrt{3}" if s_ else "") + r"\ \mathrm{m}$"; A = T(*h); W = [T(h[0], not h[1]), T(2*h[0], h[1]), T(3*h[0], h[1]), T(h[0]+1, h[1])]; V = lambda: abs(d*math.tan(math.radians(ang)) - h[0]*(math.sqrt(3) if h[1] else 1)) < 1e-9; tv = {30: r"\dfrac{1}{\sqrt{3}}", 45: "1", 60: r"\sqrt{3}"}[ang]; out = A.strip("$")
    Q = r"একটি টাওয়ারের পাদদেশ থেকে $«d»\ \mathrm{m}$ দূরে ভূমির একটি বিন্দুতে চূড়ার উন্নতি কোণ $«ang»^\circ$। টাওয়ারটির উচ্চতা কত?"
    S = r"$\tan «ang»^\circ = \dfrac{h}{«d»}$। তাই $h = «d» \times «tv» = «out»$।"
    K = r"$45^\circ$ হলে উচ্চতা = দূরত্ব। $60^\circ$ হলে $\sqrt{3}$ গুণ বেশি, $30^\circ$ হলে $\sqrt{3}$ ভাগের এক ভাগ।"
    return locals()
@kind(M_, "লিমিট")
def lim_fac(r):
    a, k_ = nz(r, -9, 9), R(r, 2, 4); A = k_*a**(k_-1); W = [a**k_, k_*a, A*2, (k_-1)*a**(k_-1)]; NEG = True; U = ""; V = lambda: float(sp.limit((sp.Symbol("x")**k_-a**k_)/(sp.Symbol("x")-a), sp.Symbol("x"), a))
    Q = r"$\displaystyle\lim_{x \to «a»} \dfrac{x^{«k_»} «s(-a**k_)»}{x «s(-a)»}$ এর মান কত?"
    S = r"$\displaystyle\lim_{x \to a} \dfrac{x^n - a^n}{x - a} = na^{n-1}$। এখানে $«k_» \times «P(a)»^{«k_-1»} = «A»$।"
    K = r"এটা আসলে $x^{«k_»}$ এর অন্তরজ, $x = «a»$ বিন্দুতে।"
    return locals()
