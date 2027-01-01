"""ICT, commerce and genetics: the chapters where a sum can prove the answer."""
from .core import *
def R(r, a, b, st=1): return r.randrange(a, b + 1, st)
I, AC, FI, EC, BI, BZ = "ict", "accounting", "finance", "economics", "biology", "business"
def base(v, b):
    o = ""
    while v: o = "0123456789ABCDEF"[v % b] + o; v //= b
    return o or "0"
sb = lambda t, b: f"({t})_{{{b}}}" if str(t).isdigit() else rf"(\mathrm{{{t}}})_{{{b}}}"
def expand(t, b): return " + ".join(rf"{int(ch, 16)} \times {b}^{{{len(t)-1-i}}}" for i, ch in enumerate(t))

@kind(I, "সংখ্যা পদ্ধতি", "hsc", 120)
def to_dec(r):
    b = r.choice([2, 2, 8, 16]); v = R(r, 9, 255) if b == 2 else R(r, 20, 900); t = base(v, b); A = v; W = [v+b, v-1, v+2, v*2]; U = ""; x, e = sb(t, b), expand(t, b); nm = {2: "বাইনারি", 8: "অক্টাল", 16: "হেক্সাডেসিমাল"}[b]
    Q = r"«nm» সংখ্যা $«x»$ এর দশমিক মান কত?"
    S = r"ডান দিক থেকে স্থানীয় মান $«b»^{0}, «b»^{1}, \ldots$ ধরে: $«e» = «v»$।"
    K = {2: r"বাইনারিতে শেষ অঙ্ক $1$ হলে সংখ্যা বিজোড়, $0$ হলে জোড়। অর্ধেক option এভাবেই বাদ।", 8: r"শেষ অঙ্কটাই $8$ দিয়ে ভাগের ভাগশেষ। option-গুলোকে $8$ দিয়ে ভাগ করে মিলিয়ে নাও।", 16: r"$\mathrm{A} = 10$ থেকে $\mathrm{F} = 15$। শেষ অঙ্কটাই $16$ দিয়ে ভাগের ভাগশেষ।"}[b]
    return locals()
@kind(I, "সংখ্যা পদ্ধতি", "hsc", 120)
def from_dec(r):
    b = r.choice([2, 2, 8, 16]); v = R(r, 9, 200) if b == 2 else R(r, 30, 999); t = base(v, b); A = f"${sb(t, b)}$"; W = [f"${sb(base(w, b), b)}$" for w in (v+1, v-1, v+b, v+2, v*2)]; e = expand(t, b); nm = {2: "বাইনারি", 8: "অক্টাল", 16: "হেক্সাডেসিমাল"}[b]; V = lambda: int(t, b) == v
    Q = r"দশমিক সংখ্যা $«v»$ এর «nm» রূপ কোনটি?"
    S = r"$«v»$ কে বারবার $«b»$ দিয়ে ভাগ করে ভাগশেষগুলো নিচ থেকে উপরে লিখলে $«A[1:-1]»$। মিলিয়ে দেখি: $«e» = «v»$।"
    K = r"প্রথম ভাগের ভাগশেষই শেষ অঙ্ক। $«v» \div «b»$ এর ভাগশেষ দেখেই অনেক option বাদ যায়।"
    return locals()
@kind(I, "সংখ্যা পদ্ধতি", "hsc", 60)
def bin_add(r):
    a, b = R(r, 5, 63), R(r, 5, 63); sub_ = r.random() < .4 and a > b; v = a-b if sub_ else a+b
    if v < 2: return
    T = lambda k: f"${sb(base(k, 2), 2)}$"; A = T(v); W = [T(v+1), T(v-1), T(v+2), T(v+4)]; V = lambda: int(base(a, 2), 2) + (-1 if sub_ else 1)*int(base(b, 2), 2) == v; x, y, o = sb(base(a, 2), 2), sb(base(b, 2), 2), "-" if sub_ else "+"
    Q = r"$«x» «o» «y»$ এর মান কোনটি?"
    S = r"দশমিকে নিয়ে মেলাই: $«x»$ হলো $«a»$, $«y»$ হলো $«b»$। $«a» «o» «b» = «v»$, বাইনারিতে যা $«A[1:-1]»$।"
    K = r"বাইনারিতে $1 + 1 = 10$: লেখো $0$, হাতে $1$। সন্দেহ হলে দশমিকে নিয়ে মিলিয়ে নাও।"
    S = S.replace("মেলাই", "মিলিয়ে দেখি"); K = K.replace(r"$1 + 1 = 10$", "এক আর এক মিলে $10$")
    return locals()
@kind(I, "সংখ্যা পদ্ধতি", "hsc", 60)
def twos(r):
    v = R(r, 3, 120); t = format(256-v, "08b"); p = format(v, "08b"); i_ = format(255-v, "08b"); T = lambda s_: f"$({s_})_{{2}}$"; A = T(t); W = [T(i_), T(p), T(format(256-v+1, "08b")), T(format(128+v, "08b"))]; V = lambda: (int(t, 2)+v) % 256 == 0
    Q = r"$8$ বিট রেজিস্টারে $-«v»$ এর $2$-এর পরিপূরক কোনটি?"
    S = r"$«v»$ এর বাইনারি $«p»$। সব বিট উল্টালে ($1$-এর পরিপূরক) $«i_»$। এর সাথে $1$ যোগ করলে $«t»$।"
    K = r"ডান দিক থেকে প্রথম $1$ পর্যন্ত যেমন আছে তেমন রাখো, তার বাঁয়ের সব বিট উল্টে দাও। এক ধাপেই উত্তর।"
    return locals()
@kind(I, "লজিক গেইট", "hsc", 80)
def gate(r):
    G = {"AND": lambda a, b: a & b, "OR": lambda a, b: a | b, "NAND": lambda a, b: 1-(a & b), "NOR": lambda a, b: 1-(a | b), "XOR": lambda a, b: a ^ b, "XNOR": lambda a, b: 1-(a ^ b)}
    a, b = [(R(r, 0, 1), R(r, 0, 1)) for _ in range(2)]; g1, g2 = r.sample(list(G), 2); p, q, c_ = a[0], a[1], b[0]; m = G[g1](p, q); z = G[g2](m, c_)
    A = f"$Y = {z}$"; W = [f"$Y = {1-z}$", r"$Y = C$ এর বিপরীত, সবসময়", r"ইনপুট থেকে বলা যায় না"]; V = lambda: G[g2](G[g1](p, q), c_) == z
    Q = r"$A = «p», B = «q»$ একটি $\mathrm{«g1»}$ গেইটে গেল। তার আউটপুট আর $C = «c_»$ গেল $\mathrm{«g2»}$ গেইটে। শেষ আউটপুট $Y$ কত?"
    S = r"প্রথম $\mathrm{«g1»}$ গেইটের আউটপুট $«m»$। এরপর $\mathrm{«g2»}$ গেইটে ইনপুট $«m»$ ও $«c_»$, আউটপুট $«z»$।"
    K = r"$\mathrm{AND}$: সব $1$ হলে $1$। $\mathrm{OR}$: একটা $1$ হলেই $1$। $\mathrm{XOR}$: দুটো আলাদা হলে $1$। নামের আগে $\mathrm{N}$ থাকলে ফল উল্টে দাও।"
    return locals()
@kind(I, "C প্রোগ্রামিং", "hsc", 80)
def loop(r):
    a, n_, st = R(r, 1, 6), R(r, 8, 40), R(r, 1, 5); v = list(range(a, n_+1, st)); A = sum(v); W = [A-v[-1], A+v[-1]+st, len(v), v[-1]]; U = ""
    if not 3 <= len(v) <= 9: return
    L = " + ".join(map(str, v))
    Q = r"int s = 0, i; for (i = «a»; i <= «n_»; i = i + «st») s = s + i; কোডটি চলার পর s এর মান কত?"
    S = r"i এর মান «', '.join(map(str, v))»। যোগফল $«L» = «A»$।"
    K = r"শেষ মান «v[-1]» ধরা পড়ল কি না দেখো: শর্ত $\le$ হলে সীমাটাও ঢোকে, $<$ হলে ঢোকে না। ধারার যোগফলের সূত্রেও হয়।"
    return locals()
@kind(I, "C প্রোগ্রামিং", "hsc", 60)
def intdiv(r):
    a, b = R(r, 17, 199), R(r, 3, 12); d, m = a//b, a % b; what = r.choice(["/", "%"])
    if not m or d == m: return
    A = d if what == "/" else m; W = [m if what == "/" else d, d+1, a-b, round(a/b, 2)]; U = ""; V = lambda: d*b+m == a
    Q = r"C ভাষায় int a = «a», b = «b»; হলে a «what» b এর মান কত?"
    S = r"$«b» \times «d» + «m» = «a»$। দুটোই int, তাই a / b দেয় ভাগফল $«d»$ (দশমিক বাদ), আর a % b দেয় ভাগশেষ $«m»$। এখানে উত্তর $«A»$।"
    K = r"int ÷ int সবসময় int। দশমিক পেতে হলে অন্তত একটাকে float করতে হয়।"
    return locals()
@kind(I, "নেটওয়ার্ক", "hsc", 50)
def xfer(r):
    mb, sp_ = r.choice([1, 2, 4, 5, 10, 20, 25, 40, 50, 100, 250, 500]), r.choice([1, 2, 4, 5, 8, 10, 16, 20, 40, 50, 100]); x = F(mb*8, sp_)
    if 20 % x.denominator: return
    A = x; W = [F(mb, sp_), x/8, x*2, F(sp_, mb)]; U = "s"
    Q = r"$«mb»\ \mathrm{MB}$ ফাইল $«sp_»\ \mathrm{Mbps}$ গতিতে পাঠাতে কত সময় লাগবে? ($1$ বাইট $= 8$ বিট)"
    S = r"ফাইল $= «mb» \times 8 = «mb*8»\ \mathrm{Mb}$। সময় $= \dfrac{«mb*8»}{«sp_»} = «A»\ \mathrm{s}$।"
    K = r"বড় হাতের $\mathrm{B}$ মানে বাইট, ছোট হাতের $\mathrm{b}$ মানে বিট। আগে $8$ দিয়ে গুণ।"
    return locals()

@kind(AC, "হিসাব সমীকরণ", "ssc", 80)
def acc_eq(r):
    l, e = R(r, 10, 400)*1000, R(r, 10, 600)*1000; a = l+e; w = r.choice("ALE"); nm = {"A": "মোট সম্পদ", "L": "মোট দায়", "E": "মালিকানা স্বত্ব"}; v = {"A": a, "L": l, "E": e}; k1, k2 = [k for k in "ALE" if k != w]; A = v[w]; W = [abs(v[k1]-v[k2]) if w == "A" else v[k1]+v[k2], A+10000, abs(A-5000), A*2]; U = "টাকা"; f_ = {"A": f"{l} + {e}", "L": f"{a} - {e}", "E": f"{a} - {l}"}[w]
    Q = r"একটি প্রতিষ্ঠানের «nm[k1]» $«v[k1]»$ টাকা ও «nm[k2]» $«v[k2]»$ টাকা। «nm[w]» কত?"
    S = r"হিসাব সমীকরণ $A = L + E$। তাই «nm[w]» $= «f_» = «A»$ টাকা।"
    K = r"সম্পদ একাই এক পাশে। সম্পদ চাইলে যোগ, বাকি দুটোর যেকোনোটা চাইলে সম্পদ থেকে বিয়োগ।"
    return locals()
@kind(AC, "অবচয়", "hsc", 90)
def straight(r):
    y = r.choice([4, 5, 8, 10]); d, s_ = R(r, 2, 40)*500, r.choice([0, 1000, 2000, 5000, 10000]); cst = d*y+s_; A = d; W = [F(cst, y), F(cst-s_, y+1), F(cst+s_, y), d*2]; U = "টাকা"
    W = [w for w in W if F(w).denominator == 1]
    Q = r"একটি যন্ত্রের ক্রয়মূল্য $«cst»$ টাকা, আয়ুষ্কাল $«y»$ বছর, ভগ্নাবশেষ মূল্য $«s_»$ টাকা। সরলরৈখিক পদ্ধতিতে বার্ষিক অবচয় কত?"
    S = r"বার্ষিক অবচয় $= \dfrac{«cst» - «s_»}{«y»} = «A»$ টাকা।"
    K = r"আগে ভগ্নাবশেষ মূল্য বাদ, তারপর বছর দিয়ে ভাগ। বাদ না দিলে যে মান আসে সেটা সবচেয়ে বড় ফাঁদ।"
    return locals()
@kind(AC, "অবচয়", "hsc", 80)
def reducing(r):
    p, q, y = R(r, 10, 200)*1000, r.choice([10, 20]), r.choice([2, 3]); x = F(p)
    for _ in range(y-1): x = x*(100-q)/100
    A = x*q/100
    if A.denominator != 1: return
    W = [F(p*q, 100), A*2, x, A*(100-q)/100]; U = "টাকা"; W = [w for w in W if F(w).denominator == 1]; nth = {2: "দ্বিতীয়", 3: "তৃতীয়"}[y]
    Q = r"$«p»$ টাকার একটি সম্পদে ক্রমহ্রাসমান জের পদ্ধতিতে $«q»\%$ অবচয় ধরা হয়। «nth» বছরের অবচয় কত?"
    S = r"«nth» বছরের শুরুতে বইমূল্য $= «p» \times \left(\dfrac{«100-q»}{100}\right)^{«y-1»} = «x»$ টাকা। অবচয় $= «x» \times \dfrac{«q»}{100} = «A»$ টাকা।"
    K = r"প্রতি বছর অবচয় আগের বছরের $«100-q»\%$ হয়ে যায়। প্রথম বছরেরটা বের করে গুণ করতে থাকলেই চলে।"
    return locals()
@kind(AC, "লাভ-ক্ষতি হিসাব", "hsc", 80)
def cogs(r):
    o, p, c_ = R(r, 5, 80)*1000, R(r, 20, 300)*1000, R(r, 5, 60)*1000; A = o+p-c_; W = [o+p+c_, p-c_, p+c_-o, o+p]; U = "টাকা"
    Q = r"প্রারম্ভিক মজুদ $«o»$ টাকা, নিট ক্রয় $«p»$ টাকা ও সমাপনী মজুদ $«c_»$ টাকা। বিক্রীত পণ্যের ব্যয় কত?"
    S = r"বিক্রীত পণ্যের ব্যয় = প্রারম্ভিক মজুদ + নিট ক্রয় − সমাপনী মজুদ $= «o» + «p» - «c_» = «A»$ টাকা।"
    K = r"যা ছিল আর যা কেনা হলো, তার থেকে যা রয়ে গেল বাদ: বাকিটাই বিক্রি হয়েছে।"
    return locals()
@kind(AC, "অনুপাত বিশ্লেষণ", "hsc", 70)
def ratio(r):
    l, k_ = R(r, 5, 80)*1000, r.choice([1.2, 1.5, 1.6, 2, 2.25, 2.5, 3, 4]); a = round(l*k_); iv = R(r, 1, max(2, int(a/1000*0.5)))*1000; quick = r.random() < .5; x = F(a-iv, l) if quick else F(a, l)
    if 100 % x.denominator: return
    A = x; W = [F(a, l) if quick else F(l, a), x*2, x+1, F(a-iv, l) if not quick else F(iv, l)]; W = [w for w in W if 100 % F(w).denominator == 0]; U = ""; z = "ত্বরিত" if quick else "চলতি"
    Q = r"চলতি সম্পদ $«a»$ টাকা (এর মধ্যে মজুদ পণ্য $«iv»$ টাকা), চলতি দায় $«l»$ টাকা। «z» অনুপাত কত?"
    S = (r"ত্বরিত অনুপাতে মজুদ বাদ যায়: $\dfrac{«a» - «iv»}{«l»} = «A»$।" if quick else r"চলতি অনুপাত $= \dfrac{«a»}{«l»} = «A»$।")
    K = r"চলতি অনুপাতে মজুদ থাকে, ত্বরিত অনুপাতে থাকে না। আদর্শ মান যথাক্রমে $2$ ও $1$।"
    return locals()
@kind(FI, "ব্রেক-ইভেন বিশ্লেষণ", "hsc", 80)
def bep(r):
    v, m, u = R(r, 5, 200), R(r, 5, 100), R(r, 2, 80)*50; s_, fx = v+m, m*u; A = u; W = [F(fx, s_), F(fx, v), u*2, u+50]; W = [w for w in W if F(w).denominator == 1]; U = "একক"
    Q = r"মোট স্থায়ী ব্যয় $«fx»$ টাকা, একক প্রতি বিক্রয়মূল্য $«s_»$ টাকা ও পরিবর্তনশীল ব্যয় $«v»$ টাকা। সমচ্ছেদ বিন্দু কত একক?"
    S = r"সমচ্ছেদ বিন্দু $= \dfrac{«fx»}{«s_» - «v»} = \dfrac{«fx»}{«m»} = «A»$ একক।"
    K = r"প্রতি এককে হাতে থাকে $«m»$ টাকা (কন্ট্রিবিউশন)। সেটা দিয়ে স্থায়ী ব্যয় কয়বারে শোধ হয়, সেটাই উত্তর।"
    return locals()
@kind(FI, "মূলধন বাজেটিং", "hsc", 70)
def payback(r):
    c_ = R(r, 5, 100)*1000; y = r.choice([2, 2.5, 3, 3.5, 4, 4.5, 5, 6, 8]); inv = round(c_*y); A = float(y); W = [y+1, y/2, y*2, y-.5]; U = "বছর"
    Q = r"$«inv»$ টাকা বিনিয়োগে বছরে সমান $«c_»$ টাকা নগদ আন্তঃপ্রবাহ হলে পে-ব্যাক সময় কত?"
    S = r"পে-ব্যাক সময় $= \dfrac{«inv»}{«c_»} = «y»$ বছর।"
    K = r"সমান নগদ প্রবাহ হলে শুধু এক ভাগ। অসমান হলে বছর ধরে যোগ করতে করতে বিনিয়োগ ছুঁতে হয়।"
    return locals()
@kind(FI, "শেয়ার ও বন্ড", "hsc", 70)
def eps(r):
    k_, e = R(r, 2, 90)*1000, r.choice([2, 2.5, 4, 5, 6, 8, 10, 12, 12.5, 15, 20, 25]); pr = R(r, 1, 15)*1000; ni = round(k_*e)+pr; A = float(e); W = [round(ni/k_, 4), e*2, e/2, e+1]; U = "টাকা"
    Q = r"নিট আয় $«ni»$ টাকা, অগ্রাধিকার শেয়ারের লভ্যাংশ $«pr»$ টাকা ও সাধারণ শেয়ার $«k_»$ টি। শেয়ার প্রতি আয় ($\mathrm{EPS}$) কত?"
    S = r"$\mathrm{EPS} = \dfrac{«ni» - «pr»}{«k_»} = «e»$ টাকা।"
    K = r"আগে অগ্রাধিকার শেয়ারের লভ্যাংশ বাদ। সাধারণ শেয়ারহোল্ডার পান যা বাকি থাকে।"
    return locals()
@kind(FI, "শেয়ার ও বন্ড", "hsc", 50)
def pe(r):
    e, k_ = r.choice([2, 2.5, 4, 5, 8, 10, 12.5, 20]), R(r, 4, 40); m = round(e*k_, 2); A = k_; W = [round(e*m), k_+2, k_*2, max(1, k_-3)]; U = "গুণ"
    Q = r"একটি শেয়ারের বাজারমূল্য $«m»$ টাকা ও শেয়ার প্রতি আয় $«e»$ টাকা। $\mathrm{P/E}$ অনুপাত কত?"
    S = r"$\mathrm{P/E} = \dfrac{«m»}{«e»} = «k_»$ গুণ।"
    K = r"মানে হলো: এখনকার আয়ে দামটা উঠতে $«k_»$ বছর লাগবে। কম হলে শেয়ার তুলনামূলক সস্তা।"
    return locals()
@kind(EC, "ভারসাম্য", "hsc", 90)
def equil(r):
    p, b, d = R(r, 2, 40), R(r, 1, 8), R(r, 1, 8); c_ = R(r, -20, 40); a = c_+(b+d)*p
    if not c_ or a <= 0 or c_+d*p <= 0: return
    q = a-b*p; ask = r.choice(["দাম", "পরিমাণ"]); A = p if ask == "দাম" else q; W = [q if ask == "দাম" else p, A+2, A*2, a]; U = "টাকা" if ask == "দাম" else "একক"
    Q = r"চাহিদা $Q_d = «a» «sc(-b)»P$ ও যোগান $Q_s = «c_» «sc(d)»P$ হলে ভারসাম্য «ask» কত?"
    S = r"ভারসাম্যে $Q_d = Q_s$। তাই $P = \dfrac{«a» - «P(c_)»}{«b» + «d»} = «p»$। $Q = «a» - «b» \times «p» = «q»$। উত্তর $«A»$।"; V = lambda: a-b*p == c_+d*p
    K = r"দুই সমীকরণ সমান ধরো। পাওয়া $P$ যোগানেও বসিয়ে দেখো, একই $Q$ এলে নিশ্চিত।"
    return locals()
@kind(EC, "চাহিদা", "hsc", 80)
def elast(r):
    p1, q1 = r.choice([10, 20, 25, 40, 50, 80, 100]), r.choice([50, 80, 100, 200, 400, 500]); dp, dq = r.choice([10, 20, 25, 50]), r.choice([5, 10, 15, 20, 25, 30, 40, 50, 75]); p2, q2 = F(p1*(100+dp), 100), F(q1*(100-dq), 100)
    if p2.denominator != 1 or q2.denominator != 1: return
    x = F(dq, dp)
    if 20 % x.denominator: return
    A = x; W = [F(dp, dq), x*2, x+1, x/2]; W = [w for w in W if 1000 % F(w).denominator == 0]; U = ""; a, b = q1-int(q2), int(p2)-p1
    Q = r"দাম $«p1»$ টাকা থেকে $«p2»$ টাকা হলে চাহিদা $«q1»$ থেকে কমে $«q2»$ একক হয়। চাহিদার দাম স্থিতিস্থাপকতার মান কত?"
    S = r"চাহিদার পরিবর্তন $«a»$, দামের পরিবর্তন $«b»$। $E_d = \dfrac{«a»}{«b»} \times \dfrac{«p1»}{«q1»} = «A»$ (চিহ্ন বাদে)।"
    K = r"শতকরা ভাবো: চাহিদা কমেছে $«dq»\%$, দাম বেড়েছে $«dp»\%$, ভাগ করলেই শেষ। $1$ এর বেশি হলে স্থিতিস্থাপক।"
    return locals()
@kind(EC, "জাতীয় আয়", "hsc", 70)
def gdp(r):
    c_, i, g_, x, m = R(r, 200, 900, 10), R(r, 50, 400, 10), R(r, 50, 300, 10), R(r, 20, 250, 10), R(r, 20, 250, 10); A = c_+i+g_+x-m; W = [c_+i+g_+x+m, c_+i+g_, A+m, A-i]; U = "কোটি টাকা"
    if x == m: return
    Q = r"$C = «c_»$, $I = «i»$, $G = «g_»$, $X = «x»$ ও $M = «m»$ (কোটি টাকা) হলে ব্যয় পদ্ধতিতে জিডিপি কত?"
    S = r"$Y = C + I + G + (X - M) = «c_» + «i» + «g_» + «x» - «m» = «A»$ কোটি টাকা।"
    K = r"আমদানি বাদ যায়, কারণ সেটা অন্য দেশে তৈরি। শুধু $M$ এর চিহ্নটা খেয়াল রাখো।"
    return locals()
@kind(EC, "জাতীয় আয়", "hsc", 50)
def multip(r):
    m, di = r.choice([0.5, 0.6, 0.75, 0.8, 0.9]), R(r, 10, 300, 10); k_ = round(1/(1-m), 4); x = round(di*k_, 4); A = float(x); W = [di*m, di*(1-m), x*2, di+x]; U = "কোটি টাকা"; D = 6
    Q = r"প্রান্তিক ভোগ প্রবণতা $«m»$। বিনিয়োগ $«di»$ কোটি টাকা বাড়লে জাতীয় আয় কত বাড়বে?"
    S = r"গুণক $k = \dfrac{1}{1 - \mathrm{MPC}} = \dfrac{1}{1 - «m»} = «k_»$। আয় বাড়বে $«k_» \times «di» = «x»$ কোটি টাকা।"
    K = r"$1 - \mathrm{MPC}$ মানে সঞ্চয়ের প্রবণতা। বিনিয়োগকে সরাসরি সেটা দিয়ে ভাগ করলেই এক ধাপে হয়।"
    return locals()
@kind(BI, "বংশগতি", "hsc", 60)
def hardy(r):
    q = r.choice([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.05, 0.25]); q2 = round(q*q, 6); p = round(1-q, 4); ask = r.choice(["হেটারোজাইগাস", "হোমোজাইগাস প্রকট"]); x = round(2*p*q, 6) if "হেটা" in ask else round(p*p, 6); A = float(x); W = [round(p*q, 6), p, q2, round(1-q2, 6)]; U = ""; D = 5; f_ = f"2 \\times {n(p)} \\times {n(q)}" if "হেটা" in ask else f"{n(p)}^2"
    Q = r"হার্ডি-ওয়াইনবার্গ সাম্যে থাকা জনসংখ্যায় প্রচ্ছন্ন বৈশিষ্ট্যধারীর অনুপাত $«q2»$। «ask» ব্যক্তির অনুপাত কত?"
    S = r"প্রচ্ছন্ন মানে $q^2 = «q2»$, তাই $q = \sqrt{«q2»} = «q»$ এবং $p = 1 - «q» = «p»$। «ask» $= «f_» = «x»$।"
    K = r"শুরু সবসময় $q^2$ থেকে। শেষে $p^2 + 2pq + q^2 = 1$ হয় কি না মিলিয়ে নাও।"
    return locals()
@kind(BI, "বংশগতি", "hsc", 40)
def cross(r):
    k_ = R(r, 1, 5); what = r.choice(["gamete", "pheno", "geno"]); A = {"gamete": 2**k_, "pheno": 2**k_, "geno": 3**k_}[what]; W = [3**k_ if what != "geno" else 2**k_, 4**k_, 2*k_ if 2*k_ != A else A+1, A+2]; U = "ধরনের" if what == "gamete" else "টি"; b = 2 if what != "geno" else 3
    q_ = {"gamete": "একটি জীবের $«k_»$ জোড়া জিন হেটারোজাইগাস (জিনগুলো স্বাধীনভাবে বণ্টিত)। সে কত ধরনের গ্যামেট তৈরি করবে?", "pheno": "$«k_»$ জোড়া স্বাধীন হেটারোজাইগাস জিনের স্ব-পরাগায়নে (পূর্ণ প্রকটতায়) কয়টি ফিনোটাইপ পাওয়া যাবে?", "geno": "$«k_»$ জোড়া স্বাধীন হেটারোজাইগাস জিনের স্ব-পরাগায়নে কয়টি জিনোটাইপ পাওয়া যাবে?"}[what]; Q = q_
    S = r"প্রতি জোড়া থেকে $«b»$ রকম পাওয়া যায়, আর জোড়াগুলো স্বাধীন, তাই গুণ হয়: $«b»^{«k_»} = «A»$।"
    K = r"মনে রাখো: গ্যামেট $2^n$, ফিনোটাইপ $2^n$, জিনোটাইপ $3^n$।"
    return locals()
@kind(BI, "কোষ ও কোষ বিভাজন", "hsc", 40)
def mitosis(r):
    s_, k_ = r.choice([1, 1, 2, 3, 4, 5]), R(r, 2, 9); A = s_*2**k_; W = [s_*2*k_, s_*2**(k_-1), s_*2**(k_+1), s_*k_]; U = "টি"
    Q = r"$«s_»$ টি কোষ পরপর $«k_»$ বার মাইটোসিস বিভাজনে মোট কয়টি কোষ তৈরি করবে?"
    S = r"প্রতি বিভাজনে সংখ্যা দ্বিগুণ হয়: $«s_» \times 2^{«k_»} = «A»$ টি।"
    K = r"দ্বিগুণ হওয়া মানে ঘাত, গুণ নয়। $2 \times «k_»$ আর $2^{«k_»}$ এক নয়।"
    return locals()
@kind(BI, "জিনতত্ত্ব ও বিবর্তন", "hsc", 50)
def chargaff(r):
    a = R(r, 11, 39); g_ = 50-a; give = r.choice(["A", "G"]); v = a if give == "A" else g_; o = r.choice(["C", "G"] if give == "A" else ["A", "T"]); A = 50-v; W = [v, 100-v, 100-2*v, A*2]; U = r"\%"; nm = {"A": "অ্যাডেনিন", "T": "থাইমিন", "G": "গুয়ানিন", "C": "সাইটোসিন"}
    Q = r"দ্বিসূত্রক $\mathrm{DNA}$-তে «nm[give]» $«v»\%$ হলে «nm[o]» শতকরা কত?"
    S = r"চারগাফের নিয়মে $A = T$ ও $G = C$। তাই এক জোড়ার একটি আর অন্য জোড়ার একটির যোগফল $50\%$: «nm[o]» $= 50 - «v» = «A»\%$।"
    K = r"নিজের জোড়া চাইলে একই মান, অন্য জোড়া চাইলে $50$ থেকে বিয়োগ। $100$ থেকে বিয়োগ করা ফাঁদ।"
    return locals()
