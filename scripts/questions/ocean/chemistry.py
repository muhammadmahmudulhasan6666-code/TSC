"""Chemistry: sums whose printed working proves the answer. Molar masses are the ones NCTB books use."""
from .core import *
C_ = "chemistry"
def R(r, a, b, st=1): return r.randrange(a, b + 1, st)
M = {"H2O": 18, "CO2": 44, "NaOH": 40, "HCl": 36.5, "H2SO4": 98, "CaCO3": 100, "NaCl": 58.5, "NH3": 17, "C6H12O6": 180, "Na2CO3": 106, "KOH": 56, "HNO3": 63, "CH4": 16, "O2": 32, "N2": 28, "MgO": 40, "CaO": 56, "KClO3": 122.5, "C2H5OH": 46, "CuSO4": 159.5}
ce = lambda x: rf"\ce{{{x}}}"
NA = 6.02e23

@kind(C_, "মোল ধারণা", "ssc", 90)
def mole(r):
    k = r.choice(list(M)); m = M[k]; f = r.choice([0.1, 0.2, 0.25, 0.4, 0.5, 0.75, 1.5, 2, 2.5, 3, 4, 5]); w = round(m*f, 4); A = float(f); W = [f*2, f/2, round(m/w, 4), f*10]; U = "mol"; x = ce(k)
    Q = r"$«w»\ \mathrm{g}$ $«x»$ এ কত মোল আছে? (আণবিক ভর $«m»$)"
    S = r"মোলসংখ্যা $n = \dfrac{W}{M} = \dfrac{«w»}{«m»} = «f»\ \mathrm{mol}$।"
    K = r"ভর ÷ আণবিক ভর। ভর আণবিক ভরের চেয়ে কম হলে উত্তর অবশ্যই ১-এর কম।"
    return locals()
@kind(C_, "মোল ধারণা", "ssc", 90)
def mass(r):
    k = r.choice(list(M)); m = M[k]; f = r.choice([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 1.5, 2, 2.5, 3, 4]); A = round(m*f, 4); W = [round(m/f, 3), m, A*2, A/2]; U = "g"; D = 5; x = ce(k); A = float(A)
    Q = r"$«f»\ \mathrm{mol}$ $«x»$ এর ভর কত? (আণবিক ভর $«m»$)"
    S = r"$W = nM = «f» \times «m» = «A»\ \mathrm{g}$।"
    K = r"১ মোলের ভর $«m»\ \mathrm{g}$, সেটাকে $«f»$ গুণ করলেই শেষ।"
    return locals()
@kind(C_, "মোল ধারণা", "ssc", 70)
def particles(r):
    k = r.choice(list(M)); m = M[k]; f = r.choice([0.1, 0.2, 0.25, 0.5, 2, 3, 4, 5]); w = round(m*f, 4); v = f*NA; A = sig(v); W = [NA, v*2, v/2, v*10, v/10]; U = "টি"; x = ce(k)
    Q = r"$«w»\ \mathrm{g}$ $«x»$ এ অণুর সংখ্যা কত? $(N_A = 6.02 \times 10^{23})$"
    S = r"$«w»\ \mathrm{g}$ মানে $\dfrac{«w»}{«m»} = «f»\ \mathrm{mol}$। অণু $= «f» \times 6.02 \times 10^{23} «eq(v)»$ টি।"
    K = r"আগে মোল বের করো, তারপর $N_A$ দিয়ে গুণ। সরাসরি ভর দিয়ে গুণ করা সবচেয়ে বড় ভুল।"
    return locals()
@kind(C_, "মোল ধারণা", "ssc", 60)
def stp(r):
    k = r.choice(["CO2", "O2", "N2", "NH3", "CH4"]); m = M[k]; f = r.choice([0.1, 0.2, 0.25, 0.5, 0.75, 1.5, 2, 2.5, 3]); w = round(m*f, 4); v = f*22.4; A = round(v, 4); W = [22.4, v*2, v/2, round(w*22.4/10, 3), f*24.8]; U = "L"; D = 5; x = ce(k)
    Q = r"প্রমাণ অবস্থায় (STP) $«w»\ \mathrm{g}$ $«x»$ গ্যাসের আয়তন কত?"
    S = r"$n = \dfrac{«w»}{«m»} = «f»\ \mathrm{mol}$। STP-তে ১ মোল গ্যাসের আয়তন $22.4\ \mathrm{L}$, তাই $V = «f» \times 22.4 = «A»\ \mathrm{L}$।"
    K = r"গ্যাস যেটাই হোক, STP-তে $1\ \mathrm{mol}$ সবসময় $22.4\ \mathrm{L}$।"
    return locals()
@kind(C_, "মোল ধারণা", "ssc", 40)
def percent(r):
    T = {"H2O": ("O", 16, 18), "CO2": ("C", 12, 44), "CaCO3": ("Ca", 40, 100), "NaOH": ("Na", 23, 40), "NH3": ("N", 14, 17), "CH4": ("C", 12, 16), "H2SO4": ("S", 32, 98), "MgO": ("Mg", 24, 40), "CaO": ("Ca", 40, 56), "NaCl": ("Na", 23, 58.5), "CO(NH2)2": ("N", 28, 60), "NH4NO3": ("N", 28, 80), "Fe2O3": ("Fe", 112, 160), "C6H12O6": ("C", 72, 180), "CaCO3 ": ("C", 12, 100), "H2SO4 ": ("O", 64, 98), "KOH": ("K", 39, 56), "HNO3": ("N", 14, 63), "Al2O3": ("Al", 54, 102), "SO2": ("S", 32, 64), "SO3": ("S", 32, 80), "CuO": ("Cu", 63.5, 79.5)}
    k = r.choice(list(T)); e, a, m = T[k]; v = a/m*100; A = sig(v, 4); D = 4; W = [100-v, v/2, a, v*0.8]; U = r"\%"; x, y = ce(k.strip()), ce(e)
    Q = r"$«x»$ যৌগে $«y»$ এর শতকরা সংযুতি কত?"
    S = r"$«x»$ এর আণবিক ভর $«m»$, তার মধ্যে $«y»$ এর ভর $«a»$। শতকরা সংযুতি $= \dfrac{«a»}{«m»} \times 100 «eq(v, 4)»\%$।"
    K = r"অংশ ÷ মোট $\times 100$। সব মৌলের শতকরা যোগ করলে ১০০ হবে, এটা দিয়ে মিলিয়ে নাও।"
    return locals()
@kind(C_, "দ্রবণ", "hsc", 80)
def molarity(r):
    k = r.choice(["NaOH", "HCl", "H2SO4", "Na2CO3", "NaCl", "KOH", "C6H12O6"]); m = M[k]; vol, c0 = r.choice([100, 200, 250, 400, 500, 1000]), r.choice([0.05, 0.1, 0.2, 0.25, 0.4, 0.5, 1, 2]); w = round(m*vol*c0/1000, 5); A = float(c0); W = [c0*2, c0/2, c0*10, c0/10]; U = "M"; x = ce(k)
    Q = r"$«vol»\ \mathrm{mL}$ দ্রবণে $«w»\ \mathrm{g}$ $«x»$ আছে। দ্রবণের মোলারিটি কত? (আণবিক ভর $«m»$)"
    S = r"$S = \dfrac{1000W}{MV} = \dfrac{1000 \times «w»}{«m» \times «vol»} = «c0»\ \mathrm{M}$।"
    K = r"আয়তন $\mathrm{mL}$-এ থাকলে উপরে $1000$, $\mathrm{L}$-এ থাকলে $1000$ লাগবে না।"
    return locals()
@kind(C_, "দ্রবণ", "hsc", 80)
def solute(r):
    k = r.choice(["NaOH", "H2SO4", "Na2CO3", "NaCl", "KOH", "HNO3"]); m = M[k]; vol, c0 = r.choice([50, 100, 200, 250, 500, 750]), r.choice([0.05, 0.1, 0.2, 0.25, 0.5]); A = float(round(m*vol*c0/1000, 6)); W = [m*c0, A*2, A/2, A*10]; U = "g"; D = 5; x = ce(k)
    Q = r"$«c0»\ \mathrm{M}$ ঘনমাত্রার $«vol»\ \mathrm{mL}$ $«x»$ দ্রবণ বানাতে কত গ্রাম $«x»$ লাগবে? (আণবিক ভর $«m»$)"
    S = r"$W = \dfrac{SMV}{1000} = \dfrac{«c0» \times «m» \times «vol»}{1000} = «A»\ \mathrm{g}$।"
    K = r"ডেসিমোলার মানে $0.1\ \mathrm{M}$, সেমিমোলার মানে $0.5\ \mathrm{M}$। শুধু মানটা বসাও।"
    return locals()
@kind(C_, "দ্রবণ", "hsc", 70)
def dilute(r):
    a, v, b = r.choice([1, 2, 4, 5, 6, 8, 10, 12]), R(r, 10, 100, 5), r.choice([0.1, 0.2, 0.25, 0.5, 1]); t = a*v/b; A = float(t-v); W = [t, t+v, A/2, a*v]; U = "mL"; D = 6
    if b >= a or t != int(t): return
    Q = r"$«a»\ \mathrm{M}$ ঘনমাত্রার $«v»\ \mathrm{mL}$ দ্রবণকে $«b»\ \mathrm{M}$ করতে কত $\mathrm{mL}$ পানি মেশাতে হবে?"
    S = r"লঘুকরণে $S_1V_1 = S_2V_2$। নতুন আয়তন $V_2 = \dfrac{«a» \times «v»}{«b»} = «t»\ \mathrm{mL}$। পানি লাগবে $«t» - «v» = «A»\ \mathrm{mL}$।"
    K = r"প্রশ্নে 'পানি মেশাতে হবে' থাকলে শেষে আগের আয়তন বিয়োগ করতে হবে। $V_2$ নিজেই একটা ফাঁদ option।"
    return locals()
@kind(C_, "দ্রবণ", "hsc", 50)
def ppm(r):
    w, vol = r.choice([0.5, 1, 2, 2.5, 4, 5, 8, 10, 12, 15, 20, 25]), r.choice([0.25, 0.5, 1, 2, 4, 5]); A = round(w/vol, 5); W = [w*vol, A*10, A/10, A*1000]; U = "ppm"
    if W[0] == A: W[0] = A*2
    Q = r"$«vol»\ \mathrm{L}$ পানিতে $«w»\ \mathrm{mg}$ আর্সেনিক আছে। ঘনমাত্রা কত $\mathrm{ppm}$?"
    S = r"পানিতে $1\ \mathrm{ppm}$ মানে $1\ \mathrm{mg/L}$। তাই ঘনমাত্রা $= \dfrac{«w»}{«vol»} = «A»\ \mathrm{ppm}$।"
    K = r"মিলিগ্রাম ÷ লিটার, সরাসরি $\mathrm{ppm}$। অন্য এককে থাকলে আগে এই দুটোতে নাও।"
    return locals()
@kind(C_, "অম্ল-ক্ষার", "hsc", 70)
def ph_acid(r):
    a, e = r.choice([1, 2, 3, 4, 5, 6, 8, 2.5, 1.5]), R(r, 1, 6); h = a*10**-e; v = -math.log10(h); A = sig(v, 3); W = [14-v, v+1, v-1, float(e+1)]; U = ""
    k = r.choice(["HCl", "HNO3"]); x = ce(k); cc = rf"{n(a)} \times 10^{{-{e}}}" if a != 1 else f"10^{{-{e}}}"
    Q = r"$«cc»\ \mathrm{M}$ $«x»$ দ্রবণের $\mathrm{pH}$ কত? $(25\ ^\circ\mathrm{C})$"
    S = r"$«x»$ সবল এসিড, পুরোটা আয়নিত হয়, তাই $[\ce{H+}] = «cc»\ \mathrm{M}$। $\mathrm{pH} = -\log[\ce{H+}] «eq(v)»$।"
    V = lambda: -math.log10(h)
    K = r"$a \times 10^{-n}$ হলে $\mathrm{pH} = n - \log a$। তাই উত্তর সবসময় $n$ এর সমান বা একটু কম।"
    return locals()
@kind(C_, "অম্ল-ক্ষার", "hsc", 60)
def ph_base(r):
    a, e = r.choice([1, 2, 3, 4, 5, 6, 8]), R(r, 1, 5); v = 14+math.log10(a*10**-e); A = sig(v, 4); D = 4; W = [14-v, v-1, v-2, float(e)]; U = ""; cc = rf"{a} \times 10^{{-{e}}}" if a != 1 else f"10^{{-{e}}}"; po = 14-v
    x = ce(r.choice(["NaOH", "KOH"]))
    Q = r"$«cc»\ \mathrm{M}$ $«x»$ দ্রবণের $\mathrm{pH}$ কত? $(25\ ^\circ\mathrm{C})$"
    S = r"সবল ক্ষার, তাই $[\ce{OH-}] = «cc»\ \mathrm{M}$ এবং $\mathrm{pOH} «eq(po, 4)»$। $\mathrm{pH} = 14 - \mathrm{pOH} «eq(v, 4)»$।"
    V = lambda: 14 + math.log10(a) - e
    K = r"ক্ষার দেখলে আগে $\mathrm{pOH}$, তারপর $14$ থেকে বিয়োগ। উত্তর $7$ এর কম এলে বুঝবে এক ধাপ বাদ পড়েছে।"
    return locals()
@kind(C_, "অম্ল-ক্ষার", "hsc", 60)
def weak(r):
    a, ce_, c0 = r.choice([1, 1.6, 1.8, 2.5, 4, 4.9, 6.4, 9]), R(r, 5, 9), r.choice([0.01, 0.05, 0.1, 0.2, 0.25, 0.5, 1]); ka = a*10**-ce_; h = math.sqrt(ka*c0); A = sig(h); W = [ka*c0, h*10, h/2, ka/c0]; U = "M"; kk = rf"{n(a)} \times 10^{{-{ce_}}}" if a != 1 else f"10^{{-{ce_}}}"
    Q = r"$«c0»\ \mathrm{M}$ একটি দুর্বল এসিডের $K_a = «kk»$ হলে $[\ce{H+}]$ কত?"
    S = r"দুর্বল এসিডে $[\ce{H+}] = \sqrt{K_a C} = \sqrt{«kk» \times «c0»} «eq(h)»\ \mathrm{M}$।"
    K = r"Ostwald-এর সূত্র: বর্গমূলটা ভুললে উত্তর অনেক ছোট আসবে।"
    return locals()
@kind(C_, "পরিমাণগত রসায়ন", "hsc", 80)
def titrate(r):
    acid, na = r.choice([("HCl", 1), ("H2SO4", 2), ("HNO3", 1)]); v1, v2, s2 = R(r, 10, 50, 5), R(r, 10, 60, 2), r.choice([0.05, 0.1, 0.2, 0.25, 0.5]); v = v2*s2/(na*v1); A = sig(v); W = [v*2, v/2, v1*s2/(na*v2), v2*s2/v1*3]; U = "M"; x = ce(acid)
    Q = r"$«v1»\ \mathrm{mL}$ $«x»$ দ্রবণকে প্রশমিত করতে $«s2»\ \mathrm{M}$ $\ce{NaOH}$ দ্রবণের $«v2»\ \mathrm{mL}$ লাগল। এসিডটির ঘনমাত্রা কত?"
    S = r"প্রশমন বিন্দুতে $\ce{H+}$ ও $\ce{OH-}$ এর মোল সমান: $«na» \times S_1 \times «v1» = «s2» \times «v2»$। তাই $S_1 = \dfrac{«s2» \times «v2»}{«na» \times «v1»} «eq(v)»\ \mathrm{M}$।"
    K = r"$\ce{H2SO4}$ দুটি $\ce{H+}$ দেয়, তাই হরে $2$। $\ce{HCl}$ আর $\ce{HNO3}$ দেয় একটি।"
    return locals()
@kind(C_, "পরিমাণগত রসায়ন", "hsc", 80)
def stoich(r):
    T = [(r"\ce{CaCO3 ->[\Delta] CaO + CO2}", "CaCO3", 100, 1, "CO2", 44, 1), (r"\ce{CaCO3 ->[\Delta] CaO + CO2}", "CaCO3", 100, 1, "CaO", 56, 1), (r"\ce{2KClO3 ->[MnO2][\Delta] 2KCl + 3O2}", "KClO3", 122.5, 2, "O2", 32, 3), (r"\ce{N2 + 3H2 <=>[Fe][450\ ^\circ C] 2NH3}", "N2", 28, 1, "NH3", 17, 2), (r"\ce{2Mg + O2 -> 2MgO}", "Mg", 24, 2, "MgO", 40, 2), (r"\ce{CH4 + 2O2 -> CO2 + 2H2O}", "CH4", 16, 1, "H2O", 18, 2), (r"\ce{2H2 + O2 -> 2H2O}", "H2", 2, 2, "H2O", 18, 2), (r"\ce{C6H12O6 ->[zymase] 2C2H5OH + 2CO2}", "C6H12O6", 180, 1, "C2H5OH", 46, 2), (r"\ce{2SO2 + O2 <=>[V2O5][450\ ^\circ C] 2SO3}", "SO2", 64, 2, "SO3", 80, 2)]
    E, a, ma, na, b, mb, nb = r.choice(T); w = r.choice([5, 8, 10, 12, 16, 20, 24.5, 25, 32, 36, 40, 50, 60, 64, 75, 90]); v = w*nb*mb/(na*ma); A = sig(v, 4); D = 4; W = [w*mb/ma if nb != na else v*2, v/2, w*ma/mb, v*1.5]; U = "g"; x, y = ce(a), ce(b)
    Q = r"$«E»$ বিক্রিয়ায় $«w»\ \mathrm{g}$ $«x»$ থেকে সর্বোচ্চ কত গ্রাম $«y»$ পাওয়া যাবে?"
    S = r"সমীকরণ থেকে $«na» \times «ma»\ \mathrm{g}$ $«x»$ দেয় $«nb» \times «mb»\ \mathrm{g}$ $«y»$। তাই ভর $= \dfrac{«nb» \times «mb» \times «w»}{«na» \times «ma»} «eq(v, 4)»\ \mathrm{g}$।"
    K = r"আগে সমতা দেখো। সহগ দিয়ে গুণ না করলে যে মান আসে, সেটাও option-এ থাকে।"
    return locals()
@kind(C_, "গ্যাসের সূত্র", "hsc", 60)
def boyle(r):
    p, v, q = r.choice([1, 1.5, 2, 2.5, 3, 4, 5]), R(r, 2, 40), r.choice([0.5, 2, 4, 5, 8, 10]); x = p*v/q; A = sig(x, 4); D = 4; W = [v*q/p, x*2, x/2, p*q/v]; U = "L"
    if p == q: return
    Q = r"স্থির তাপমাত্রায় $«p»\ \mathrm{atm}$ চাপে একটি গ্যাসের আয়তন $«v»\ \mathrm{L}$। চাপ $«q»\ \mathrm{atm}$ করলে আয়তন কত হবে?"
    S = r"বয়েলের সূত্র $P_1V_1 = P_2V_2$। $V_2 = \dfrac{«p» \times «v»}{«q»} «eq(x, 4)»\ \mathrm{L}$।"
    K = r"চাপ বাড়লে আয়তন কমবে। উত্তরটা উল্টো দিকে গেলে ভগ্নাংশ উল্টে বসেছে।"
    return locals()
@kind(C_, "গ্যাসের সূত্র", "hsc", 60)
def charles(r):
    t1, t2, v = R(r, 0, 60, 3), R(r, 70, 327, 1), R(r, 2, 60); x = v*(t2+273)/(t1+273); A = sig(x); W = [v*(t1+273)/(t2+273), x*1.5, x/2, v*(t2-t1)/100]; U = "L"
    Q = r"স্থির চাপে $«t1»\ ^\circ\mathrm{C}$ তাপমাত্রায় একটি গ্যাসের আয়তন $«v»\ \mathrm{L}$। $«t2»\ ^\circ\mathrm{C}$ তাপমাত্রায় আয়তন কত?"
    S = r"চার্লসের সূত্রে তাপমাত্রা কেলভিনে: $T_1 = «t1» + 273 = «t1+273»\ \mathrm{K}$, $T_2 = «t2» + 273 = «t2+273»\ \mathrm{K}$। $V_2 = \dfrac{«v» \times «t2+273»}{«t1+273»} «eq(x)»\ \mathrm{L}$।"
    K = r"গ্যাসের সূত্রে সেলসিয়াস বসালেই ভুল। আগে দুই তাপমাত্রাতেই $273$ যোগ করো।"
    return locals()
@kind(C_, "গ্যাসের সূত্র", "hsc", 80)
def ideal(r):
    k = r.choice(["CO2", "O2", "N2", "NH3", "CH4"]); m = M[k]; f, T, V0 = r.choice([0.1, 0.2, 0.25, 0.5, 1, 2, 3]), R(r, 273, 400, 1), r.choice([1, 2, 4, 5, 8, 10, 20]); w = round(m*f, 3); v = f*0.0821*T/V0; A = sig(v); W = [v*2, v/2, f*0.0821*(T-273)/V0 if T > 300 else v*3, v*10]; U = "atm"; x = ce(k)
    Q = r"$«V0»\ \mathrm{L}$ পাত্রে $«T»\ \mathrm{K}$ তাপমাত্রায় $«w»\ \mathrm{g}$ $«x»$ গ্যাসের চাপ কত? $(R = 0.0821\ \mathrm{L\,atm\,mol^{-1}K^{-1}})$"
    S = r"$n = \dfrac{«w»}{«m»} = «f»\ \mathrm{mol}$। $PV = nRT$ থেকে $P = \dfrac{«f» \times 0.0821 \times «T»}{«V0»} «eq(v)»\ \mathrm{atm}$।"
    K = r"$R = 0.0821$ নিলে চাপ $\mathrm{atm}$, আয়তন $\mathrm{L}$। $R = 8.314$ নিলে $\mathrm{Pa}$ আর $\mathrm{m^3}$।"
    return locals()
@kind(C_, "গ্যাসের সূত্র", "hsc", 40)
def graham(r):
    a, b = r.sample(["H2", "CH4", "O2", "SO2", "HCl", "NH3", "CO2", "N2"], 2); G = {**M, "H2": 2, "SO2": 64}; x = math.sqrt(G[b]/G[a]); A = sig(x); W = [G[b]/G[a], 1/x, x*2, x/2]; U = ""; X, Y = ce(a), ce(b); p, q = G[b], G[a]
    if abs(x-1) < .02: return
    Q = r"একই তাপমাত্রা ও চাপে $«X»$ ও $«Y»$ গ্যাসের ব্যাপনহারের অনুপাত $\dfrac{r_1}{r_2}$ কত?"
    S = r"গ্রাহামের সূত্র: $\dfrac{r_1}{r_2} = \sqrt{\dfrac{M_2}{M_1}} = \sqrt{\dfrac{«p»}{«q»}} «eq(x)»$।"
    K = r"হালকা গ্যাস দ্রুত ছড়ায়। হরে-লবে ভর উল্টো বসে, আর বর্গমূল ভোলা যাবে না।"
    return locals()
@kind(C_, "রাসায়নিক সাম্যাবস্থা", "hsc", 80)
def kc(r):
    a, b, c_ = r.choice([0.1, 0.2, 0.4, 0.5, 1, 2]), r.choice([0.1, 0.2, 0.4, 0.5, 1, 2]), r.choice([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 2, 4]); v = c_*c_/(a*b); A = sig(v); W = [a*b/(c_*c_), c_/(a*b), v*2, v/2]; U = ""
    Q = r"$\ce{H2 + I2 <=> 2HI}$ বিক্রিয়ায় সাম্যাবস্থায় $[\ce{H2}] = «a»$, $[\ce{I2}] = «b»$ এবং $[\ce{HI}] = «c_»\ \mathrm{M}$। $K_c$ কত?"
    S = r"$K_c = \dfrac{[\ce{HI}]^2}{[\ce{H2}][\ce{I2}]} = \dfrac{(«c_»)^2}{«a» \times «b»} «eq(v)»$।"
    K = r"উৎপাদ উপরে, বিক্রিয়ক নিচে, আর সহগটা হয় ঘাত। $\ce{HI}$ এর সহগ $2$, তাই বর্গ।"
    return locals()
@kind(C_, "রাসায়নিক সাম্যাবস্থা", "hsc", 60)
def kp(r):
    T = [(r"\ce{N2O4 <=> 2NO2}", 1), (r"\ce{PCl5 <=> PCl3 + Cl2}", 1), (r"\ce{2SO2 + O2 <=> 2SO3}", -1), (r"\ce{N2 + 3H2 <=> 2NH3}", -2), (r"\ce{2NH3 <=> N2 + 3H2}", 2)]
    E, d = r.choice(T); k, t = r.choice([0.02, 0.04, 0.05, 0.1, 0.2, 0.5, 1.5, 2, 4, 5]), R(r, 300, 800, 50); v = k*(0.0821*t)**d; A = sig(v); W = [k, k*(0.0821*t)**-d, v*2, k*0.0821*t if abs(d) == 2 else v/2]; U = ""
    Q = r"$«t»\ \mathrm{K}$ তাপমাত্রায় $«E»$ বিক্রিয়ার $K_c = «k»$ হলে $K_p$ কত? $(R = 0.0821)$"
    S = r"গ্যাসের মোলসংখ্যার পরিবর্তন $\Delta n = «d»$। $K_p = K_c(RT)^{\Delta n} = «k» \times (0.0821 \times «t»)^{«d»} «eq(v)»$।"
    K = r"$\Delta n$ = গ্যাসীয় উৎপাদের মোল বিয়োগ গ্যাসীয় বিক্রিয়কের মোল। শূন্য হলে $K_p = K_c$।"
    return locals()
@kind(C_, "রাসায়নিক গতিবিদ্যা", "hsc", 70)
def half(r):
    t = r.choice([2, 5, 10, 12, 15, 20, 25, 30, 40, 50, 69.3, 100, 120]); v = 0.693/t; A = sig(v); W = [t/0.693, v*2, v/2, 1/t]; u = r.choice(["s", "min"]); U = u + "^{-1}"
    Q = r"একটি প্রথম ক্রম বিক্রিয়ার অর্ধায়ু $«t»\ \mathrm{«u»}$। হার ধ্রুবক কত?"
    S = r"প্রথম ক্রমে $t_{1/2} = \dfrac{0.693}{k}$। তাই $k = \dfrac{0.693}{«t»} «eq(v)»\ \mathrm{«u»^{-1}}$।"
    K = r"প্রথম ক্রমে অর্ধায়ু শুরুর ঘনমাত্রার উপর নির্ভর করে না, শুধু $0.693 \div t_{1/2}$।"
    return locals()
@kind(C_, "রাসায়নিক গতিবিদ্যা", "hsc", 60)
def left(r):
    t, k_ = r.choice([5, 8, 10, 12, 15, 20, 25, 30]), R(r, 2, 6); T = t*k_; A = 100/2**k_; W = [100/k_, 100-A, 100/2**(k_-1), 100/2**(k_+1)]; U = r"\%"; D = 6
    Q = r"প্রথম ক্রম বিক্রিয়ার অর্ধায়ু $«t»\ \mathrm{min}$। $«T»\ \mathrm{min}$ পরে শতকরা কত ভাগ বিক্রিয়ক অবশিষ্ট থাকবে?"
    S = r"অর্ধায়ুর সংখ্যা $n = \dfrac{«T»}{«t»} = «k_»$। অবশিষ্ট $= \dfrac{100}{2^{«k_»}} = «A»\%$।"
    K = r"প্রতি অর্ধায়ুতে অর্ধেক: $100 \to 50 \to 25 \to 12.5$, আঙুলে গুনেই উত্তর।"
    return locals()
@kind(C_, "তাপরসায়ন", "hsc", 8)
def hess(r):  # measured heats of combustion, so only as many questions as there are compounds here
    f_, a, b, q_, E = r.choice([("CH4", 1, 2, -890.3, "C + 2H2 -> CH4"), ("C2H6", 2, 3, -1559.7, "2C + 3H2 -> C2H6"), ("C2H4", 2, 2, -1411, "2C + 2H2 -> C2H4"), ("C2H2", 2, 1, -1299.6, "2C + H2 -> C2H2"), ("C3H8", 3, 4, -2220, "3C + 4H2 -> C3H8"), ("C6H6", 6, 3, -3267.6, "6C + 3H2 -> C6H6")])
    A = round(a*-393.5 + b*-285.8 - q_, 1); W = [-A, round(-393.5-285.8-q_, 1), round(a*-393.5+b*-285.8+q_, 1), round(A*2, 1)]; U = "kJ/mol"; NEG = True; D = 6; X, Y = ce(f_), ce(E)
    Q = r"দহন তাপ: $\ce{C}$ এর $-393.5$, $\ce{H2}$ এর $-285.8$ এবং $«X»$ এর $«q_»\ \mathrm{kJ/mol}$। $«Y»$ বিক্রিয়ার $\Delta H$ কত?"
    S = r"দহন তাপ থেকে $\Delta H$ = বিক্রিয়কের দহন তাপ বিয়োগ উৎপাদের দহন তাপ। $\Delta H = «a» \times (-393.5) + «b» \times (-285.8) - («q_») = «A»\ \mathrm{kJ/mol}$।"
    K = r"দহন তাপ দিলে 'বিক্রিয়ক বিয়োগ উৎপাদ', গঠন তাপ দিলে ঠিক উল্টো।"
    return locals()
@kind(C_, "তাপরসায়ন", "hsc", 70)
def calor(r):
    m, t = R(r, 50, 500, 25), R(r, 2, 30); v = m*4.2*t; A = sig(v/1000, 4); D = 4; W = [v, m*t/1000, A*2, A/4.2]; U = "kJ"
    Q = r"$«m»\ \mathrm{g}$ পানির তাপমাত্রা $«t»\ ^\circ\mathrm{C}$ বাড়াতে কত তাপ লাগবে? (পানির আপেক্ষিক তাপ $4.2\ \mathrm{J\,g^{-1}{}^\circ C^{-1}}$)"
    S = r"$q = ms\Delta T = \dfrac{«m» \times 4.2 \times «t»}{1000} «eq(v/1000, 4)»\ \mathrm{kJ}$।"
    K = r"গ্রাম আর $4.2$ নিলে উত্তর আসে জুলে। কিলোজুল চাইলে $1000$ দিয়ে ভাগ।"
    return locals()
@kind(C_, "তড়িৎরসায়ন", "hsc", 90)
def faraday(r):
    k, m, z = r.choice([("Cu^{2+}", 63.5, 2), ("Ag+", 108, 1), ("Al^{3+}", 27, 3), ("Zn^{2+}", 65.4, 2), ("Ni^{2+}", 58.7, 2), ("Au^{3+}", 197, 3)]); i, t = r.choice([0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 10]), r.choice([10, 15, 20, 30, 40, 45, 60]); s_ = t*60; v = m*i*s_/(z*96500); A = sig(v); W = [v*z if z > 1 else v*2, v/60, v/2, m*i*t/96500*10]; U = "g"; x = ce(k)
    Q = r"$«x»$ লবণের দ্রবণে $«i»\ \mathrm{A}$ তড়িৎ $«t»$ মিনিট চালালে ক্যাথোডে কত গ্রাম ধাতু জমা হবে? (পারমাণবিক ভর $«m»$, $F = 96500\ \mathrm{C}$)"
    S = r"সময় $= «t» \times 60 = «s_»\ \mathrm{s}$। $W = \dfrac{MIt}{zF} = \dfrac{«m» \times «i» \times «s_»}{«z» \times 96500} «eq(v)»\ \mathrm{g}$।"
    K = r"দুইটা ফাঁদ: মিনিটকে সেকেন্ড করা, আর যোজনী $z = «z»$ দিয়ে ভাগ করা।"
    return locals()
@kind(C_, "তড়িৎরসায়ন", "hsc", 50)
def cell(r):
    E = {"Zn^{2+}/Zn": -0.76, "Cu^{2+}/Cu": 0.34, "Ag+/Ag": 0.80, "Fe^{2+}/Fe": -0.44, "Mg^{2+}/Mg": -2.37, "Ni^{2+}/Ni": -0.25, "Pb^{2+}/Pb": -0.13, "Al^{3+}/Al": -1.66}
    a, b = r.sample(list(E), 2); a, b = sorted((a, b), key=E.get); p, q = E[a], E[b]; A = round(q-p, 2); W = [round(abs(q+p), 2), round(A*2, 2), round(A/2, 3), round(A+.34, 2)]; U = "V"; x, y = ce(a), ce(b)
    Q = r"প্রমাণ বিজারণ বিভব: $E^\circ(«x») = «p»\ \mathrm{V}$ ও $E^\circ(«y») = «q»\ \mathrm{V}$। এই দুই তড়িৎদ্বারে তৈরি কোষের প্রমাণ বিভব কত?"
    S = r"যার বিজারণ বিভব বেশি, সে ক্যাথোড। $E^\circ_{cell} = E^\circ_{cathode} - E^\circ_{anode} = («q») - («p») = «A»\ \mathrm{V}$।"
    K = r"বড় থেকে ছোট বিয়োগ, তাহলেই কোষ বিভব ধনাত্মক। মোলসংখ্যা দিয়ে গুণ করবে না।"
    return locals()
@kind(C_, "পরমাণুর গঠন", "hsc", 40)
def rydberg(r):
    a = R(r, 1, 4); b = R(r, a+1, a+6); v = 1/(1.097e7*(1/a**2-1/b**2))*1e9; A = sig(v); W = [v*2, v/2, v*b/a, v*1.3]; U = "nm"
    Q = r"হাইড্রোজেন পরমাণুতে ইলেকট্রন $n = «b»$ থেকে $n = «a»$ কক্ষপথে নামলে নির্গত আলোর তরঙ্গদৈর্ঘ্য কত? $(R_H = 1.097 \times 10^{7}\ \mathrm{m^{-1}})$"
    w_ = 1.097e7*(1/a**2-1/b**2); V = lambda: 1e9/w_
    S = r"$\dfrac{1}{\lambda} = R_H\left(\dfrac{1}{n_1^2} - \dfrac{1}{n_2^2}\right) = 1.097 \times 10^{7} \times \left(\dfrac{1}{«a»^2} - \dfrac{1}{«b»^2}\right) «eq(w_)»\ \mathrm{m^{-1}}$। তাই $\lambda «eq(v)»\ \mathrm{nm}$।"
    K = r"$n_1 = 1$ লাইম্যান (অতিবেগুনি), $n_1 = 2$ বামার (দৃশ্যমান), $n_1 = 3$ প্যাশেন (অবলোহিত)। এটা দিয়েই মোটামুটি পাল্লা বোঝা যায়।"
    return locals()
@kind(C_, "পরমাণুর গঠন", "hsc", 60)
def particles_atom(r):
    T = [("Na", 11, 23, 1), ("Mg", 12, 24, 2), ("Al", 13, 27, 3), ("Ca", 20, 40, 2), ("K", 19, 39, 1), ("Fe", 26, 56, 2), ("Fe", 26, 56, 3), ("Cu", 29, 63, 2), ("Zn", 30, 65, 2), ("Cl", 17, 35, -1), ("O", 8, 16, -2), ("S", 16, 32, -2), ("F", 9, 19, -1), ("N", 7, 14, -3), ("Br", 35, 80, -1)]
    e, z, a, q = r.choice(T); what = r.choice(["ইলেকট্রন", "নিউট্রন"]); ch = (str(abs(q)) if abs(q) > 1 else "") + ("+" if q > 0 else "-"); x = ce(f"^{{{a}}}_{{{z}}}{e}^{{{ch}}}"); A = z-q if what == "ইলেকট্রন" else a-z; W = [z, z+q, a-z if what == "ইলেকট্রন" else z-q, a]; U = "টি"
    Q = r"$«x»$ আয়নে «what» সংখ্যা কত?"
    S = (r"প্রোটন $«z»$ টি। চার্জ $«ch»$ হওয়ায় ইলেকট্রন $= «z» «s(-q)» = «A»$ টি।" if what == "ইলেকট্রন" else r"নিউট্রন = ভরসংখ্যা − পারমাণবিক সংখ্যা $= «a» - «z» = «A»$ টি।")
    K = (r"ধনাত্মক চার্জ মানে ইলেকট্রন হারিয়েছে, ঋণাত্মক মানে পেয়েছে।" if what == "ইলেকট্রন" else r"চার্জ বদলালেও নিউট্রন বদলায় না, তাই চার্জের দিকে তাকানোরই দরকার নেই।")
    return locals()
@kind(C_, "জারণ-বিজারণ", "hsc", 40)
def oxid(r):
    T = [("KMnO4", "Mn", 7, "1 + x + 4 \\times (-2) = 0"), ("K2Cr2O7", "Cr", 6, "2 + 2x + 7 \\times (-2) = 0"), ("H2SO4", "S", 6, "2 + x + 4 \\times (-2) = 0"), ("Na2S2O3", "S", 2, "2 + 2x + 3 \\times (-2) = 0"), ("HNO3", "N", 5, "1 + x + 3 \\times (-2) = 0"), ("NH3", "N", -3, "x + 3 \\times 1 = 0"), ("H2O2", "O", -1, "2 \\times 1 + 2x = 0"), ("KClO3", "Cl", 5, "1 + x + 3 \\times (-2) = 0"), ("MnO2", "Mn", 4, "x + 2 \\times (-2) = 0"), ("SO4^{2-}", "S", 6, "x + 4 \\times (-2) = -2"), ("NH4+", "N", -3, "x + 4 \\times 1 = 1"), ("Cr2O7^{2-}", "Cr", 6, "2x + 7 \\times (-2) = -2"), ("NO3-", "N", 5, "x + 3 \\times (-2) = -1"), ("PO4^{3-}", "P", 5, "x + 4 \\times (-2) = -3"), ("K2MnO4", "Mn", 6, "2 + x + 4 \\times (-2) = 0"), ("HClO4", "Cl", 7, "1 + x + 4 \\times (-2) = 0"), ("HClO", "Cl", 1, "1 + x + (-2) = 0"), ("SO2", "S", 4, "x + 2 \\times (-2) = 0"), ("Na2O2", "O", -1, "2 \\times 1 + 2x = 0"), ("CO2", "C", 4, "x + 2 \\times (-2) = 0"), ("CaC2O4", "C", 3, "2 + 2x + 4 \\times (-2) = 0"), ("Fe2O3", "Fe", 3, "2x + 3 \\times (-2) = 0"), ("H3PO4", "P", 5, "3 + x + 4 \\times (-2) = 0"), ("LiAlH4", "H", -1, "1 + 3 + 4x = 0"), ("N2H4", "N", -2, "2x + 4 \\times 1 = 0"), ("N2O", "N", 1, "2x + (-2) = 0")]
    f_, e, v, E = r.choice(T); sg = lambda k: f"{k:+d}"; A = "$" + sg(v) + "$"; W = ["$" + sg(k) + "$" for k in r.sample([k for k in range(-4, 8) if k not in (0, v)], 3)]; X, Y = ce(f_), ce(e)
    x_ = sp.Symbol("x"); l, rr = E.split("="); V = lambda: sp.solve(sp.sympify(re.sub(r"(\d)x", r"\1*x", l.replace("\\times", "*"))) - int(rr), x_) == [v]
    Q = r"$«X»$ এ $«Y»$ এর জারণ সংখ্যা কত?"
    S = r"$«Y»$ এর জারণ সংখ্যা $x$ ধরি। সবার যোগফল মোট চার্জের সমান: $«E»$। তাই $x = «v»$।"
    K = r"সাধারণত $\ce{O}$ এর $-2$, $\ce{H}$ এর $+1$, ক্ষার ধাতুর $+1$। ব্যতিক্রম পারঅক্সাইডে $\ce{O}$ $-1$ আর ধাতব হাইড্রাইডে $\ce{H}$ $-1$।"
    return locals()
@kind(C_, "জৈব রসায়ন", "hsc", 60)
def formula(r):
    fam, h, N_ = r.choice([("অ্যালকেন", lambda k: 2*k+2, "ane"), ("অ্যালকিন", lambda k: 2*k, "ene"), ("অ্যালকাইন", lambda k: 2*k-2, "yne")]); k = R(r, 3, 12); H = h(k); A = f"${ce(f'C{k}H{H}')}$"; W = [f"${ce(f'C{k}H{j}')}$" for j in (2*k+2, 2*k, 2*k-2, 2*k+1) if j != H]; gen = {"ane": "C_nH_{2n+2}", "ene": "C_nH_{2n}", "yne": "C_nH_{2n-2}"}[N_]; cal = {"ane": f"2 \\times {k} + 2", "ene": f"2 \\times {k}", "yne": f"2 \\times {k} - 2"}[N_]
    V = lambda: value(cal) == H
    Q = r"$«k»$ টি কার্বনবিশিষ্ট মুক্ত শিকল «fam» এর আণবিক সংকেত কোনটি?"
    S = r"«fam» এর সাধারণ সংকেত $\mathrm{«gen»}$। $n = «k»$ বসালে হাইড্রোজেন $= «cal» = «H»$ টি।"
    K = r"অ্যালকেন থেকে প্রতি ধাপে দুটি করে হাইড্রোজেন কমে: $2n+2$, $2n$, $2n-2$।"
    return locals()
@kind(C_, "রাসায়নিক বন্ধন", "hsc", 40)
def hybrid(r):
    T = [("BeCl2", 2, 0), ("BF3", 3, 0), ("CH4", 4, 0), ("NH3", 3, 1), ("H2O", 2, 2), ("PCl5", 5, 0), ("SF6", 6, 0), ("SF4", 4, 1), ("ClF3", 3, 2), ("XeF2", 2, 3), ("XeF4", 4, 2), ("BrF5", 5, 1), ("CCl4", 4, 0), ("NH4+", 4, 0), ("H3O+", 3, 1), ("BF4-", 4, 0), ("SiCl4", 4, 0), ("PCl3", 3, 1), ("BCl3", 3, 0), ("PH4+", 4, 0), ("H2S", 2, 2), ("IF5", 5, 1), ("I3-", 2, 3), ("PF5", 5, 0)]
    f_, b, l = r.choice(T); H = {2: "sp", 3: "sp^2", 4: "sp^3", 5: "sp^3d", 6: "sp^3d^2"}; t = b+l; A = f"$\\mathrm{{{H[t]}}}$"; W = [f"$\\mathrm{{{v}}}$" for k, v in H.items() if k != t]; r.shuffle(W); X = ce(f_)
    V = lambda: t in H and value(f"{b} + {l}") == t
    Q = r"$«X»$ এর কেন্দ্রীয় পরমাণুর সংকরণ কোনটি?"
    S = r"কেন্দ্রীয় পরমাণুর চারপাশে সিগমা বন্ধন $«b»$ টি, মুক্তজোড় ইলেকট্রন $«l»$ টি। মোট $«t»$ টি, তাই সংকরণ $\mathrm{«H[t]»}$।"
    K = r"শুধু গুনে ফেলো: ২ হলে $\mathrm{sp}$, ৩ হলে $\mathrm{sp^2}$, ৪ হলে $\mathrm{sp^3}$, ৫ হলে $\mathrm{sp^3d}$, ৬ হলে $\mathrm{sp^3d^2}$।"
    return locals()
