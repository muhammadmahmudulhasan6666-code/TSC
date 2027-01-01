"""Higher maths: algebra, trigonometry, calculus."""
from .core import *
M = "math"

@kind(M, "দ্বিঘাত সমীকরণ")
def sum_squares(r):
    a, b = r.randint(2, 12), r.choice([-9, -7, -5, -4, -3, 3, 4, 6, 8, 11])
    if a + b == 0: return
    p, q = a + b, a * b; A = p*p - 2*q; W = [p*p + 2*q, p*p - q, p*p]; V = a*a + b*b
    Q = r"$x^2 «sc(-p)»x «s(q)» = 0$ সমীকরণের মূলদ্বয় $\alpha$ ও $\beta$ হলে $\alpha^2 + \beta^2$ এর মান কত?"
    S = r"মূলদ্বয়ের যোগফল $\alpha + \beta = «p»$ এবং গুণফল $\alpha\beta = «q»$। এখন $\alpha^2 + \beta^2 = (\alpha + \beta)^2 - 2\alpha\beta = «P(p)»^2 - 2 \times «P(q)» = «A»$।"
    K = r"মূল বের করার দরকার নেই: যোগফলের বর্গ থেকে গুণফলের দ্বিগুণ বাদ দিলেই হয়।"
    return locals()
@kind(M, "দ্বিঘাত সমীকরণ")
def sum_cubes(r):
    a, b = r.randint(1, 8), r.choice([-5, -4, -3, -2, 2, 3, 4, 5, 7])
    p, q = a + b, a * b
    if p == 0: return
    A = p**3 - 3*p*q; W = [p**3 + 3*p*q, p**3 - p*q, p**3]; V = a**3 + b**3; NEG = 1
    Q = r"$x^2 «sc(-p)»x «s(q)» = 0$ সমীকরণের মূলদ্বয় $\alpha$ ও $\beta$ হলে $\alpha^3 + \beta^3 = ?$"
    S = r"$\alpha + \beta = «p»$, $\alpha\beta = «q»$। তাই $\alpha^3 + \beta^3 = (\alpha+\beta)^3 - 3\alpha\beta(\alpha+\beta) = «P(p)»^3 - 3 \times «P(q)» \times «P(p)» = «A»$।"
    K = r"সূত্রটা মনে রাখো: (যোগফল)$^3$ − 3 × গুণফল × যোগফল।"
    return locals()
@kind(M, "দ্বিঘাত সমীকরণ")
def sum_inverse(r):
    a, p, q = r.randint(1, 5), r.randint(2, 15), r.randint(2, 15)
    if p*p < 4*a*q: return
    A = F(p, q); W = [F(q, p), F(p, a), F(q, a), F(a, q)]
    Q = r"$«c(a)»x^2 - «p»x + «q» = 0$ সমীকরণের মূলদ্বয় $\alpha, \beta$ হলে $\dfrac{1}{\alpha} + \dfrac{1}{\beta}$ এর মান কোনটি?"
    V = lambda: sum(1/complex(z) for z in sp.Poly(a*sp.Symbol('x')**2 - p*sp.Symbol('x') + q).nroots()).real
    S = r"$\dfrac{1}{\alpha} + \dfrac{1}{\beta} = \dfrac{\alpha + \beta}{\alpha\beta}$। এখানে $\alpha+\beta = «fr(p,a)»$ ও $\alpha\beta = «fr(q,a)»$, তাই মান $«fr(p,q)»$।"
    K = r"$ax^2 + bx + c = 0$ হলে $\dfrac{1}{\alpha} + \dfrac{1}{\beta} = -\dfrac{b}{c}$, $a$ লাগেই না।"
    return locals()
@kind(M, "দ্বিঘাত সমীকরণ")
def equal_roots(r):
    a, t = r.randint(1, 9), r.randint(1, 12); b = 2*a*t; A = a*t*t; W = [b*b, b*b//(2*a) if b*b % (2*a) == 0 else 2*A, A + a, t*t*4]; V = lambda: F(b*b, 4*a)
    Q = r"$«c(a)»x^2 - «b»x + k = 0$ সমীকরণের মূলদ্বয় সমান হলে $k$ এর মান কত?"
    S = r"মূল সমান হলে নিশ্চায়ক শূন্য: $b^2 - 4ac = 0$। অর্থাৎ $«b»^2 - 4 \times «a» \times k = 0$, তাই $k = \dfrac{«b»^2}{4 \times «a»} = «A»$।"
    K = r"সমান মূল মানেই পূর্ণবর্গ: $c = \dfrac{b^2}{4a}$ সোজা বসিয়ে দাও।"
    return locals()
@kind(M, "দ্বিঘাত সমীকরণ")
def new_equation(r):
    a, b, k = r.randint(1, 7), r.randint(1, 7), r.randint(2, 5)
    p, q = a+b, a*b; A = f"x^2 - {k*p}x + {k*k*q} = 0"; W = [f"x^2 - {k*p}x + {k*q} = 0", f"x^2 - {p}x + {k*k*q} = 0", f"x^2 + {k*p}x + {k*k*q} = 0"]
    V = lambda: sorted(sp.solve(sp.sympify(f"x**2-{k*p}*x+{k*k*q}"))) == sorted({k*a, k*b})
    Q = r"$x^2 - «p»x + «q» = 0$ সমীকরণের মূলদ্বয়ের «k» গুণ মূলবিশিষ্ট সমীকরণ কোনটি?"
    Q = Q.replace("«k» গুণ", "$«k»$ গুণ")
    S = r"নতুন মূল $«k»\alpha$ ও $«k»\beta$। যোগফল $«k» \times «p» = «k*p»$, গুণফল $«k»^2 \times «q» = «k*k*q»$। তাই সমীকরণ $«A»$।"
    K = r"মূল $k$ গুণ হলে $x$ এর সহগ $k$ গুণ আর ধ্রুবক পদ $k^2$ গুণ করলেই নতুন সমীকরণ।"
    return locals()
@kind(M, "দ্বিঘাত সমীকরণ")
def root_diff(r):
    a, d = r.randint(1, 10), r.randint(1, 9); b = a+d; p, q = a+b, a*b; A = d; W = [p, d*d, d+2, 2*d]; V = b-a
    Q = r"$x^2 - «p»x + «q» = 0$ সমীকরণের মূলদ্বয়ের অন্তর কত?"
    S = r"$|\alpha - \beta| = \sqrt{(\alpha+\beta)^2 - 4\alpha\beta} = \sqrt{«p»^2 - 4 \times «q»} = «d»$।"
    K = r"মূলের অন্তর $= \dfrac{\sqrt{D}}{|a|}$, যেখানে $D$ নিশ্চায়ক।"
    return locals()

@kind(M, "সমান্তর ধারা")
def ap_sum(r):
    a, d, m = r.randint(1, 15), r.randint(2, 9), r.choice([10, 12, 15, 20, 25, 30, 40]); A = m*(2*a+(m-1)*d)//2; W = [A + m*d, A - a, A + d, m*(a+(m-1)*d)]; V = sum(a+i*d for i in range(m))
    Q = r"$«a» + «a+d» + «a+2*d» + \cdots$ ধারাটির প্রথম $«m»$ টি পদের সমষ্টি কত?"
    S = r"প্রথম পদ $a = «a»$, সাধারণ অন্তর $d = «d»$। $S_n = \dfrac{n}{2}\{2a + (n-1)d\}$, তাই $S = \dfrac{«m»}{2}(2 \times «a» + «m-1» \times «d») = «A»$।"
    K = r"সমষ্টি = পদসংখ্যা × (প্রথম পদ + শেষ পদ)/2। শেষ পদ $«a+(m-1)*d»$ বের করে গড় ধরে গুণ করো।"
    return locals()
@kind(M, "সমান্তর ধারা")
def ap_term(r):
    a, d, m = r.randint(-9, 25), r.choice([-5, -4, -3, 2, 3, 4, 5, 6, 7, 8, 9]), r.randint(11, 60); A = a+(m-1)*d; W = [a+m*d, a+(m-2)*d, A+1]; V = [a+i*d for i in range(m)][-1]; NEG = 1
    Q = r"একটি সমান্তর ধারার প্রথম পদ $«a»$ ও সাধারণ অন্তর $«d»$। ধারাটির $«m»$ তম পদ কত?"
    S = r"$n$ তম পদ $= a + (n-1)d = «a» + «m-1» \times «P(d)» = «A»$।"
    K = r"$«m»$ তম পদে পৌঁছাতে অন্তর যোগ হয় $«m-1»$ বার, $«m»$ বার নয়।"
    return locals()
@kind(M, "সমান্তর ধারা")
def ap_from_two(r):
    a, d, p, q = r.randint(1, 20), r.randint(2, 9), r.randint(3, 8), r.randint(12, 20); x, y = a+(p-1)*d, a+(q-1)*d; A = d; W = [d+1, d+2, d-1, a]; V = F(y-x, q-p)
    Q = r"একটি সমান্তর ধারার $«p»$ তম পদ $«x»$ এবং $«q»$ তম পদ $«y»$ হলে সাধারণ অন্তর কত?"
    S = r"দুই পদের মাঝে অন্তর যোগ হয়েছে $«q» - «p» = «q-p»$ বার। তাই $d = \dfrac{«y» - «x»}{«q-p»} = «d»$।"
    K = r"$d = \dfrac{\text{pod}_q - \text{pod}_p}{q - p}$, ঠিক সরলরেখার ঢালের মতো।".replace(r"\text{pod}_q - \text{pod}_p", "T_q - T_p")
    return locals()
@kind(M, "সমান্তর ধারা")
def ap_count(r):
    a, d, m = r.randint(1, 15), r.randint(2, 9), r.randint(12, 60); l = a+(m-1)*d; A = m; W = [m-1, m+1, m+2]; V = len(range(a, l+1, d))
    Q = r"$«a» + «a+d» + «a+2*d» + \cdots + «l»$ ধারাটির পদসংখ্যা কত?"
    S = r"$n = \dfrac{\text{last} - \text{first}}{d} + 1 = \dfrac{«l» - «a»}{«d»} + 1 = «m»$।".replace(r"\text{last} - \text{first}", "l - a")
    K = r"ফাঁকের সংখ্যা $«m-1»$, পদ সবসময় ফাঁকের চেয়ে $1$ বেশি।"
    return locals()
@kind(M, "গুণোত্তর ধারা")
def gp_inf(r):
    k, a = r.choice([2, 3, 4, 5, 6]), r.randint(2, 40); j = r.randint(1, k-1)
    q = F(j, k)
    if q.denominator != k: return
    A = F(a) / (1-q); W = [F(a)*(1-q), F(a)/(1+q), F(a)/q, A+a]; V = lambda: float(sum(F(a)*q**i for i in range(400)))
    Q = r"একটি গুণোত্তর ধারার প্রথম পদ $«a»$ ও সাধারণ অনুপাত $«fr(q)»$ হলে অসীমতক সমষ্টি কত?"
    S = r"$|r| < 1$ বলে সমষ্টি আছে। $S_\infty = \dfrac{a}{1-r} = \dfrac{«a»}{1 - «fr(q)»} = «fr(F(a)/(1-q))»$।"
    K = r"প্রথম পদকে $\dfrac{«k»}{«k-j»}$ দিয়ে গুণ করলেই হলো, অর্থাৎ হর ÷ (হর − লব)।"; A = fr(A); W = [fr(w) for w in W]
    return locals()
@kind(M, "গুণোত্তর ধারা")
def gp_term(r):
    a, q, m = r.randint(1, 9), r.choice([2, 3, -2, 4, 5]), r.randint(4, 8); A = a*q**(m-1); W = [a*q**m, a*q**(m-2), a*q*(m-1)]; V = lambda: __import__("functools").reduce(lambda x, _: x*q, range(m-1), a); NEG = 1
    Q = r"$«a», «a*q», «a*q*q», \ldots$ গুণোত্তর অনুক্রমের $«m»$ তম পদ কত?"
    S = r"$r = \dfrac{«a*q»}{«a»} = «q»$। $«m»$ তম পদ $ar^{n-1} = «a» \times «P(q)»^{«m-1»} = «A»$।"
    K = r"ঘাত সবসময় পদের নম্বরের চেয়ে $1$ কম: $«m»$ তম পদে $r^{«m-1»}$।"
    return locals()
@kind(M, "গুণোত্তর ধারা")
def gp_sum(r):
    a, q, m = r.randint(1, 9), r.choice([2, 3, 4]), r.randint(4, 9); A = a*(q**m-1)//(q-1); W = [a*(q**(m-1)-1)//(q-1), a*(q**m-1) if q > 2 else A+a, a*q**m, A+q]; V = sum(a*q**i for i in range(m))
    Q = r"$«a» + «a*q» + «a*q*q» + \cdots$ ধারাটির প্রথম $«m»$ টি পদের সমষ্টি কত?"
    S = r"$a = «a»$, $r = «q»$। $S_n = \dfrac{a(r^n - 1)}{r-1} = \dfrac{«a» \times («q»^{«m»} - 1)}{«q» - 1} = «A»$।"
    K = r"শেষ পদ জানা থাকলে $S = \dfrac{\text{l}r - a}{r - 1}$, হিসাব আরও ছোট।".replace(r"\text{l}", "l")
    return locals()

@kind(M, "বিন্যাস ও সমাবেশ")
def committee(r):
    m, w, a, b = r.randint(4, 9), r.randint(3, 8), r.randint(2, 4), r.randint(1, 3)
    if a > m or b > w: return
    x, y = math.comb(m, a), math.comb(w, b); A = x*y; W = [x+y, math.comb(m+w, a+b), math.perm(m, a)*y]; V = lambda: sum(1 for i in __import__("itertools").combinations(range(m+w), a+b) if sum(j < m for j in i) == a)
    Q = r"$«m»$ জন ছাত্র ও $«w»$ জন ছাত্রী থেকে $«a»$ জন ছাত্র ও $«b»$ জন ছাত্রী নিয়ে কতভাবে একটি কমিটি গঠন করা যায়?"
    S = r"ছাত্র বাছা যায় ${}^{«m»}C_{«a»} = «x»$ ভাবে, ছাত্রী ${}^{«w»}C_{«b»} = «y»$ ভাবে। দুটোই করতে হবে, তাই মোট $«x» \times «y» = «A»$ ভাবে।"
    K = r"“এবং” থাকলে গুণ, “অথবা” থাকলে যোগ। কমিটিতে ক্রম লাগে না, তাই $C$।"
    return locals()
@kind(M, "বিন্যাস ও সমাবেশ", n=40)
def letters(r):
    w = r.choice("BANANA APPLE COLLEGE MISSISSIPPI BALLOON ENGINEER ASSASSIN CALCULUS PARALLEL STATISTICS ALGEBRA COMMITTEE SUCCESS PHYSICS SCHOOL TEACHER LETTER COFFEE PEPPER GOOGLE ACCOUNT CHITTAGONG DHAKA RAJSHAHI KHULNA JESSORE COMILLA EXAMINATION INTERMEDIATE DIFFERENCE TRIANGLE MATHEMATICS INDEPENDENCE ARRANGE MEDICAL COMMERCE ADDRESS HAPPINESS BOOK MIRROR SUMMER WINNER".split())
    from collections import Counter
    k = sorted((v for v in Counter(w).values() if v > 1), reverse=True); m = len(w); A = math.factorial(m)
    if not k: return
    for v in k: A //= math.factorial(v)
    den = r" \times ".join(f"{v}!" for v in k); W = [math.factorial(m), math.factorial(m)//math.factorial(k[0]) if len(k) > 1 else A*3, math.factorial(m-1), A//2 if A % 2 == 0 else A*4]; V = lambda: sp.functions.combinatorial.numbers.nC and math.prod(math.comb(sum(list(Counter(w).values())[i:]), x) for i, x in enumerate(Counter(w).values()))
    Q = r"“«w»” শব্দটির সবগুলো বর্ণ একত্রে নিয়ে কতভাবে সাজানো যায়?"
    S = r"শব্দটিতে মোট $«m»$ টি বর্ণ, আর একই বর্ণ বারবার এসেছে বলে সেই সংখ্যার factorial দিয়ে ভাগ করতে হয়। তাই $\dfrac{«m»!}{«den»} = «A»$।"
    K = r"আগে মোট বর্ণ গোনো, তারপর যে বর্ণ একাধিকবার আছে শুধু সেগুলোর factorial হরে বসাও।"
    return locals()
@kind(M, "বিন্যাস ও সমাবেশ")
def diagonals(r):
    m = r.randint(5, 40); A = m*(m-3)//2; W = [m*(m-1)//2, m*(m-3), m*(m-2)//2, A+m-1]; V = math.comb(m, 2)-m
    Q = r"$«m»$ বাহুবিশিষ্ট একটি বহুভুজের কর্ণের সংখ্যা কত?"
    S = r"$«m»$ টি শীর্ষের যেকোনো দুটি যোগ করলে ${}^{«m»}C_2$ টি রেখাংশ, তার মধ্যে $«m»$ টি বাহু। তাই কর্ণ $= \dfrac{«m» \times «m-1»}{2} - «m» = «A»$।"
    K = r"কর্ণ $= \dfrac{n(n-3)}{2}$: প্রতিটি শীর্ষ থেকে $n-3$ টি কর্ণ যায়।"
    return locals()
@kind(M, "বিন্যাস ও সমাবেশ", n=30)
def handshakes(r):
    m = r.randint(6, 45); A = m*(m-1)//2; W = [m*(m-1), m*(m+1)//2, m*(m-3)//2]; V = len([1 for i in range(m) for j in range(i)])
    Q = r"একটি অনুষ্ঠানে $«m»$ জন উপস্থিত। প্রত্যেকে প্রত্যেকের সাথে একবার করমর্দন করলে মোট করমর্দন কতটি?"
    S = r"প্রতি দুজনে একটি করমর্দন, তাই ${}^{«m»}C_2 = \dfrac{«m» \times «m-1»}{2} = «A»$।"
    K = r"$\dfrac{n(n-1)}{2}$ মনে রাখো: করমর্দন, দাবা খেলা, সরলরেখা, সবখানে একই সূত্র।"
    return locals()
@kind(M, "বিন্যাস ও সমাবেশ", n=30)
def round_table(r):
    m = r.randint(4, 11); h = r.choice(["গোল টেবিলে বসতে", "বৃত্তাকারে দাঁড়াতে"]); g = r.choice(["বন্ধু", "ছাত্র", "অতিথি", "সদস্য"]); A = math.factorial(m-1); W = [math.factorial(m), math.factorial(m-1)//2, math.factorial(m-2)]; V = math.factorial(m)//m
    Q = r"$«m»$ জন «g» কতভাবে «h» পারে?"
    S = r"বৃত্তে শুরু বা শেষ নেই, তাই একজনকে স্থির ধরে বাকি $«m-1»$ জনকে সাজাই: $(«m» - 1)! = «A»$।".replace("(«m» - 1)!", "«m-1»!")
    K = r"গোল হলে $(n-1)!$; মালা বা চুড়ি হলে উল্টানো যায় বলে তার অর্ধেক।"
    return locals()
@kind(M, "বিন্যাস ও সমাবেশ")
def triangles_from_points(r):
    m, k = r.randint(7, 18), r.randint(3, 6); x, y = math.comb(m, 3), math.comb(k, 3); A = x-y; W = [x, x+y, x-y+1, math.comb(m-k, 3)]; V = lambda: sum(1 for t in __import__("itertools").combinations(range(m), 3) if max(t) >= k)
    Q = r"একটি সমতলে $«m»$ টি বিন্দুর মধ্যে $«k»$ টি একই সরলরেখায় আছে, বাকিগুলোর কোনো তিনটি সমরেখ নয়। বিন্দুগুলো যোগ করে কতগুলো ত্রিভুজ হয়?"
    S = r"যেকোনো তিনটি বিন্দু নিলে ${}^{«m»}C_3 = «x»$। সমরেখ $«k»$ টি থেকে তিনটি নিলে ত্রিভুজ হয় না, এমন ${}^{«k»}C_3 = «y»$। তাই $«x» - «y» = «A»$।"
    K = r"আগে সব ধরে নাও, তারপর যেগুলো হয় না সেগুলো বাদ দাও।"
    return locals()
@kind(M, "বিন্যাস ও সমাবেশ", n=25)
def find_n(r):
    m, k = r.randint(6, 30), r.randint(2, 5); j = m-k
    if j <= k: return
    A = m; W = [j, abs(j-k), m+1, j*k]; V = k+j
    Q = r"${}^{n}C_{«k»} = {}^{n}C_{«j»}$ হলে $n$ এর মান কত?"
    S = r"${}^{n}C_x = {}^{n}C_y$ এবং $x \ne y$ হলে $x + y = n$। তাই $n = «k» + «j» = «A»$।"
    K = r"নিচের দুটি সংখ্যা যোগ করলেই $n$।"
    return locals()

@kind(M, "দ্বিপদী উপপাদ্য")
def binom_coef(r):
    a, m, k = r.choice([2, 3, 4, 5, -2, -3]), r.randint(5, 10), r.randint(2, 4); C = math.comb(m, k); A = C*a**k; W = [C, C*a, -A, math.comb(m, k-1)*a**(k-1)]; NEG = 1
    V = lambda: sp.Poly((1+a*sp.Symbol('x'))**m, sp.Symbol('x')).coeff_monomial(sp.Symbol('x')**k)
    Q = r"$(1 «sc(a)»x)^{«m»}$ এর বিস্তৃতিতে $x^{«k»}$ এর সহগ কত?"
    S = r"সাধারণ পদ ${}^{«m»}C_r(«a»x)^r$। $r = «k»$ নিলে সহগ ${}^{«m»}C_{«k»} \times «P(a)»^{«k»}$, অর্থাৎ $«C» \times «P(a)»^{«k»} = «A»$।"
    K = r"$x$ এর সঙ্গে যে সংখ্যা আছে তারও ঘাত নিতে ভুলো না, চিহ্নসহ।"
    return locals()
@kind(M, "দ্বিপদী উপপাদ্য")
def binom_const(r):
    m, a = r.choice([4, 6, 8, 10]), r.randint(1, 4); k = m//2; C = math.comb(m, k); A = C*a**k; W = [C*a, math.comb(m, k-1)*a**(k-1), C*a**k*2, C+a]
    V = lambda: sp.expand((sp.Symbol('x')+sp.Integer(a)/sp.Symbol('x'))**m).as_coefficients_dict()[sp.Integer(1)]
    Q = r"$\left(x + \dfrac{«a»}{x}\right)^{«m»}$ এর বিস্তৃতিতে $x$ বর্জিত পদ কোনটি?"
    S = r"$(r+1)$ তম পদ ${}^{«m»}C_r\,x^{«m»-2r}\,«a»^r$। $x$ না থাকলে $«m» - 2r = 0$, তাই $r = «k»$। পদটি $«C» \times «a»^{«k»} = «A»$।"
    K = r"$\left(x + \dfrac{a}{x}\right)^{n}$ হলে $r = \dfrac{n}{2}$, মাঝের পদটাই $x$ বর্জিত।"
    return locals()
@kind(M, "দ্বিপদী উপপাদ্য", n=25)
def binom_sum(r):
    a, b, m = r.randint(1, 5), r.randint(1, 5), r.randint(3, 8); A = (a+b)**m; W = [2**m, a**m+b**m, (a*b)**m, abs(a-b)**m]; V = lambda: sum(math.comb(m, i)*a**(m-i)*b**i for i in range(m+1))
    Q = r"$(«c(a)»x + «c(b)»y)^{«m»}$ এর বিস্তৃতির সহগগুলোর সমষ্টি কত?"
    S = r"সহগের সমষ্টি পেতে $x = y = 1$ বসাই: $(«a» + «b»)^{«m»} = «A»$।"
    K = r"সহগের যোগফল মানেই চলকের জায়গায় $1$।"
    return locals()

@kind(M, "ম্যাট্রিক্স")
def det2(r):
    a, b, p, q = (r.choice([-7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 7, 8]) for _ in range(4)); A = a*q-b*p; W = [a*q+b*p, b*p-a*q, a*b-p*q]; NEG = 1; V = lambda: sp.Matrix([[a, b], [p, q]]).det()
    Q = r"$\begin{vmatrix} «a» & «b» \\ «p» & «q» \end{vmatrix}$ নির্ণায়কের মান কত?"
    S = r"মুখ্য কর্ণের গুণফল থেকে গৌণ কর্ণের গুণফল বাদ: $«P(a)» \times «P(q)» - «P(b)» \times «P(p)» = «A»$।"
    K = r"চিহ্ন ভুল এড়াতে আগে দুটি গুণফল আলাদা লিখে তারপর বিয়োগ করো।"
    return locals()
@kind(M, "ম্যাট্রিক্স")
def singular(r):
    a, t, k = r.randint(2, 9), r.randint(2, 9), r.randint(2, 6); b, q = a*k, t*k; A = t; W = [q, t+1, k*t+1, a]; V = lambda: F(a*q, b)
    Q = r"$\begin{pmatrix} «a» & «b» \\ x & «q» \end{pmatrix}$ ম্যাট্রিক্সটি ব্যতিক্রমী (singular) হলে $x$ এর মান কত?"
    S = r"ব্যতিক্রমী ম্যাট্রিক্সের নির্ণায়ক শূন্য: $«a» \times «q» - «b»x = 0$। তাই $x = \dfrac{«a*q»}{«b»} = «A»$।"
    K = r"নির্ণায়ক শূন্য মানে দুই সারি সমানুপাতিক, অনুপাত মেলালেই $x$।"
    return locals()
@kind(M, "ম্যাট্রিক্স")
def adj_det(r):
    d, m = r.choice([-5, -4, -3, -2, 2, 3, 4, 5, 6, 7]), r.choice([2, 3]); k = r.randint(2, 4); A = k**m*d; W = [k*d, k**m+d, d**m, k**(m-1)*d]; NEG = 1; V = lambda: (k*sp.eye(m)*sp.diag(d, *[1]*(m-1))).det()
    Q = r"$A$ একটি $«m» \times «m»$ ম্যাট্রিক্স এবং $|A| = «d»$ হলে $|«k»A|$ এর মান কত?"
    S = r"$m$ ক্রমের ম্যাট্রিক্সে $|kA| = k^m|A|$। তাই $|«k»A| = «k»^{«m»} \times «P(d)» = «A»$।"
    K = r"নির্ণায়কে $k$ প্রতিটি সারি থেকে একবার করে বের হয়, তাই $k^{\,«m»}$।"
    return locals()
@kind(M, "ম্যাট্রিক্স")
def mat_entry(r):
    X = [[r.randint(-4, 6) for _ in range(2)] for _ in range(2)]; Y = [[r.randint(-4, 6) for _ in range(2)] for _ in range(2)]; i, j = r.randint(0, 1), r.randint(0, 1)
    a, b, p, q = X[i][0], X[i][1], Y[0][j], Y[1][j]; A = a*p+b*q; W = [X[i][j]*Y[i][j], a*p-b*q, a*q+b*p, A+3]; NEG = 1; V = lambda: (sp.Matrix(X)*sp.Matrix(Y))[i, j]
    mx = lambda Z: r"\begin{pmatrix} " + r" \\ ".join(" & ".join(map(str, z)) for z in Z) + r" \end{pmatrix}"
    Q = r"$A = «mx(X)»$ এবং $B = «mx(Y)»$ হলে $AB$ এর $(«i+1», «j+1»)$ তম ভুক্তি কোনটি?"
    S = r"$A$ এর $«i+1»$ নম্বর সারি আর $B$ এর $«j+1»$ নম্বর কলাম গুণ করে যোগ: $«P(a)» \times «P(p)» + «P(b)» \times «P(q)» = «A»$।"
    K = r"পুরো গুণফল বের করার দরকার নেই, যে ভুক্তি চাওয়া হয়েছে শুধু সেই সারি × কলাম।"
    return locals()

@kind(M, "জটিল সংখ্যা")
def modulus(r):
    a, b, h = r.choice([(3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29), (9, 40, 41)]); k = r.randint(1, 5); a, b, h = a*k, b*k, h*k
    if r.random() < .5: a, b = b, a
    t = r.choice([1, -1]); u = r.choice([1, -1]); A = h; W = [a+b, abs(a-b), h+k, h*2]; V = lambda: abs(complex(u*a, t*b))
    Q = r"$«u*a» «sc(t*b)»i$ জটিল সংখ্যাটির মডুলাস কত?"
    S = r"$|x + iy| = \sqrt{x^2 + y^2} = \sqrt{«a»^2 + «b»^2} = «h»$।"
    K = r"পিথাগোরাসের ত্রয়ী চিনে ফেলো: $3,4,5$; $5,12,13$; $8,15,17$; $7,24,25$ আর তাদের গুণিতক।"
    return locals()
@kind(M, "জটিল সংখ্যা", n=40)
def i_power(r):
    m = r.randint(15, 999); A = ["1", "i", "-1", "-i"][m % 4]; W = [x for x in ["1", "i", "-1", "-i"] if x != A]; V = lambda: sp.I**m == sp.sympify(A.replace("i", "I"))
    Q = r"$i^{«m»}$ এর মান কত?"
    S = r"$i^4 = 1$, তাই ঘাতকে $4$ দিয়ে ভাগ করে ভাগশেষ দেখি: $«m» = 4 \times «m//4» + «m%4»$। সুতরাং $i^{«m»} = i^{«m%4»} = «A»$।"
    K = r"শুধু শেষ দুই অঙ্ক $4$ দিয়ে ভাগ করো, ভাগশেষ $0, 1, 2, 3$ হলে মান যথাক্রমে $1, i, -1, -i$।"
    return locals()
@kind(M, "জটিল সংখ্যা")
def complex_div(r):
    a, b = r.randint(1, 6), r.randint(1, 6); x, y = r.randint(-4, 5), r.choice([-4, -3, -2, 2, 3, 4])
    if x == 0: return
    p, q = a*x-b*y, a*y+b*x
    if not p or not q: return
    A = f"{x} {sc(y)}i"; W = [f"{x} {sc(-y)}i", f"{y} {sc(x)}i", f"{-x} {sc(y)}i"]; V = lambda: sp.simplify((p+q*sp.I)/(a+b*sp.I)-(x+y*sp.I)) == 0
    Q = r"$\dfrac{«p» «sc(q)»i}{«a» «sc(b)»i}$ কে $x + iy$ আকারে লিখলে কোনটি হয়?"
    S = r"হরের অনুবন্ধী $«a» «sc(-b)»i$ দিয়ে লব ও হর গুণ করি। হর হয় $«a»^2 + «b»^2 = «a*a+b*b»$, লব হয় $«(a*a+b*b)*x» «sc((a*a+b*b)*y)»i$। ভাগ করে পাই $«A»$।"
    K = r"উত্তরগুলোকে হর দিয়ে গুণ করে লব মেলে কি না দেখো, অনেক সময় ভাগ করার চেয়ে দ্রুত।"
    return locals()
@kind(M, "জটিল সংখ্যা", n=40)
def complex_sqrt(r):
    a, b = r.randint(1, 9), r.randint(1, 9)
    if a == b: return
    p, q = a*a-b*b, 2*a*b; t = r.choice([1, -1]); A = rf"\pm({a} {sc(t*b)}i)"; W = [rf"\pm({a} {sc(-t*b)}i)", rf"\pm({b} {sc(t*a)}i)", rf"\pm({a+1} {sc(t*b)}i)"]; V = lambda: sp.expand((a+t*b*sp.I)**2-(p+t*q*sp.I)) == 0
    Q = r"$«p» «sc(t*q)»i$ এর বর্গমূল কোনটি?"
    S = r"$(x + iy)^2 = x^2 - y^2 + 2ixy$। এমন দুটি সংখ্যা চাই যার গুণফল $\dfrac{«q»}{2} = «q//2»$ এবং বর্গের অন্তর $«p»$। $«a»^2 - «b»^2 = «p»$, তাই বর্গমূল $«A»$।"
    K = r"$i$ এর সহগের অর্ধেক $«q//2»$ কে দুই উৎপাদকে ভাঙো, বর্গের অন্তর মিললেই উত্তর।"
    return locals()

@kind(M, "অন্তরীকরণ")
def diff_poly(r):
    a, b, d, x = r.randint(2, 7), r.choice([-6, -5, -4, -3, -2, 2, 3, 4, 5, 7]), r.randint(1, 9), r.choice([-3, -2, -1, 1, 2, 3, 4]); A = 3*a*x*x+2*b*x; W = [a*x**3+b*x*x+d, 3*a*x+2*b, A+d, a*x*x+b*x]; NEG = 1; V = lambda: sp.diff(a*sp.Symbol('x')**3+b*sp.Symbol('x')**2+d).subs(sp.Symbol('x'), x)
    Q = r"$f(x) = «a»x^3 «sc(b)»x^2 + «d»$ হলে $f'(«x»)$ এর মান কত?"
    S = r"$f'(x) = «3*a»x^2 «sc(2*b)»x$। $x = «x»$ বসালে $«3*a» \times «P(x)»^2 «s(2*b)» \times «P(x)» = «A»$।"
    K = r"ঘাত সামনে নামাও, ঘাত এক কমাও, ধ্রুবক উধাও। তারপর মান বসাও।"
    return locals()
@kind(M, "অন্তরীকরণ")
def diff_exp(r):
    a, b = r.randint(2, 12), r.randint(2, 12); g = r.choice([("\\sin", b, 1), ("\\cos", a, 0)])
    if a == b: return
    fn, A, _ = g; W = [a*b, a+b, 0, b if A == a else a]; X = sp.Symbol('x'); V = lambda: sp.diff(sp.exp(a*X)*(sp.sin if fn == "\\sin" else sp.cos)(b*X)).subs(X, 0)
    Q = r"$y = e^{«a»x}«fn» «b»x$ হলে $x = 0$ বিন্দুতে $\dfrac{dy}{dx}$ এর মান কত?"
    S = r"গুণের নিয়মে $\dfrac{dy}{dx} = e^{«a»x}\left(«a»«fn» «b»x " + (r"+ «b»\cos «b»x" if fn == "\\sin" else r"- «b»\sin «b»x") + r"\right)$। $x = 0$ হলে $\sin 0 = 0$, $\cos 0 = 1$, $e^0 = 1$, তাই মান $«A»$।"
    K = r"$x = 0$ বসালে $\sin$ এর পদ মরে যায়, শুধু $\cos$ এর সহগ টিকে থাকে।"
    return locals()
@kind(M, "অন্তরীকরণ")
def min_value(r):
    h, k, a = r.randint(1, 9), r.randint(-20, 20), r.randint(1, 4); m = a*h*h+k
    if not k or not m: return
    A = k; W = [m, h, m+a*h*h, -k]; NEG = 1; V = lambda: m-F((2*a*h)**2, 4*a)
    Q = r"$f(x) = «c(a)»x^2 - «2*a*h»x «s(m)»$ এর লঘিষ্ঠ মান কত?"
    S = r"$f'(x) = «2*a»x - «2*a*h» = 0$ থেকে $x = «h»$। $f''(x) = «2*a» > 0$, তাই এখানে লঘিষ্ঠ। $f(«h») = «a» \times «h»^2 - «2*a*h» \times «h» «s(m)» = «A»$।"
    K = r"$ax^2 + bx + c$ এর চরম মান $= c - \dfrac{b^2}{4a}$।"
    return locals()
@kind(M, "অন্তরীকরণ")
def tangent_slope(r):
    a, b, x = r.randint(1, 6), r.choice([-9, -7, -5, -4, -3, 2, 3, 5, 6, 8]), r.choice([-4, -3, -2, -1, 1, 2, 3, 4, 5]); A = 2*a*x+b; W = [a*x*x+b*x, 2*a*x, 2*a+b, -A]; NEG = 1
    if not A: return
    V = lambda: sp.diff(a*sp.Symbol('x')**2+b*sp.Symbol('x')).subs(sp.Symbol('x'), x)
    Q = r"$y = «c(a)»x^2 «sc(b)»x$ বক্ররেখার $x = «x»$ বিন্দুতে স্পর্শকের ঢাল কত?"
    S = r"ঢাল $= \dfrac{dy}{dx} = «2*a»x «s(b)»$। $x = «x»$ বসালে $«2*a» \times «P(x)» «s(b)» = «A»$।"
    K = r"স্পর্শকের ঢাল মানেই প্রথম অন্তরজ; অভিলম্বের ঢাল তার ঋণাত্মক উল্টো।"
    return locals()
@kind(M, "অন্তরীকরণ")
def chain_power(r):
    a, b, m, x = r.randint(2, 5), r.choice([-5, -3, -1, 1, 3, 5]), r.randint(3, 5), r.randint(1, 2); t = a*x+b
    if t in (0,): return
    A = m*a*t**(m-1); W = [m*t**(m-1), a*t**(m-1), t**m, -A]; NEG = 1; V = lambda: sp.diff((a*sp.Symbol('x')+b)**m).subs(sp.Symbol('x'), x)
    Q = r"$y = («a»x «s(b)»)^{«m»}$ হলে $x = «x»$ বিন্দুতে $\dfrac{dy}{dx} = ?$"
    S = r"শৃঙ্খল নিয়মে $\dfrac{dy}{dx} = «m»(«a»x «s(b)»)^{«m-1»} \times «a»$। $x = «x»$ হলে $«m» \times «P(t)»^{«m-1»} \times «a» = «A»$।"
    K = r"বাইরের অন্তরজের সঙ্গে ভেতরের অন্তরজ $«a»$ গুণ করতে ভুলো না।"
    return locals()
@kind(M, "অন্তরীকরণ")
def rate_circle(r):
    R, v = r.randint(2, 25), r.choice([1, 2, 3, 4, 5]); A = rf"{2*R*v}\pi"; W = [rf"{R*R*v}\pi", rf"{R*v}\pi", rf"{4*R*v}\pi", rf"{2*R*v+2}\pi"]; U = "cm^2/s"
    Q = r"একটি বৃত্তের ব্যাসার্ধ $«v»\ \mathrm{cm/s}$ হারে বাড়ছে। ব্যাসার্ধ $«R»\ \mathrm{cm}$ হলে ক্ষেত্রফল বৃদ্ধির হার কত?"
    S = r"$A = \pi r^2$, তাই $\dfrac{dA}{dt} = 2\pi r\dfrac{dr}{dt} = 2\pi \times «R» \times «v» = «A»$।"
    K = r"ক্ষেত্রফলের হার = পরিধি × ব্যাসার্ধ বৃদ্ধির হার।"
    return locals()

@kind(M, "যোগজীকরণ")
def integ_poly(r):
    a, b, t = r.randint(1, 5), r.randint(1, 6), r.randint(1, 4); A = a*t**3+b*t*t; W = [3*a*t*t+2*b*t, A+b, a*t**3, A*2]; X = sp.Symbol('x'); V = lambda: sp.integrate(3*a*X**2+2*b*X, (X, 0, t))
    Q = r"$\int_0^{«t»} («3*a»x^2 + «2*b»x)\,dx$ এর মান কত?"
    S = r"যোগজ $«c(a)»x^3 + «c(b)»x^2$। সীমা বসালে $«a» \times «t»^3 + «b» \times «t»^2 = «A»$। নিচের সীমা $0$ বলে বাদ দেওয়ার কিছু নেই।"
    K = r"ঘাত এক বাড়াও, নতুন ঘাত দিয়ে ভাগ করো। নিচের সীমা $0$ আর বহুপদী হলে শুধু উপরেরটা বসাও।"
    return locals()
@kind(M, "যোগজীকরণ")
def integ_trig(r):
    a = r.randint(2, 20); fn, hi, A, x = r.choice([(r"\sin x", r"\frac{\pi}{2}", a, sp.sin), (r"\cos x", r"\frac{\pi}{2}", a, sp.cos), (r"\sin x", r"\pi", 2*a, sp.sin), (r"\cos x", r"\frac{\pi}{6}", F(a, 2), sp.cos)])
    W = [0, 2*a if A == a else a, F(a, 4), -a]; X = sp.Symbol('x'); h = {r"\frac{\pi}{2}": sp.pi/2, r"\pi": sp.pi, r"\frac{\pi}{6}": sp.pi/6}[hi]; V = lambda: sp.integrate(a*x(X), (X, 0, h))
    g = r"-\cos x" if "sin" in fn else r"\sin x"
    Q = r"$\int_0^{«hi»} «a»«fn»\,dx$ এর মান কত?"
    S = r"$\int «fn»\,dx = «g»$। সীমা বসিয়ে $«a»$ দিয়ে গুণ করলে মান হয় $«A»$।"
    K = r"$0$ থেকে $\dfrac{\pi}{2}$ পর্যন্ত $\sin x$ বা $\cos x$ এর ক্ষেত্রফল $1$, আর $0$ থেকে $\pi$ পর্যন্ত $\sin x$ এর $2$।"
    return locals()
@kind(M, "যোগজীকরণ")
def integ_inv(r):
    a = r.randint(2, 20); b = r.randint(a+1, 60); g = F(b, a); A = rf"\ln {fr(g)}"; W = [rf"\ln {a*b}", rf"\ln {b-a}" if b-a > 1 else rf"\ln {a+b}", fr(F(1, a)-F(1, b)), rf"\ln {fr(1/g)}"]; X = sp.Symbol('x'); V = lambda: abs(float(sp.integrate(1/X, (X, a, b)))-math.log(b/a)) < 1e-12
    Q = r"$\int_{«a»}^{«b»} \dfrac{dx}{x}$ এর মান কোনটি?"
    S = r"$\int \dfrac{dx}{x} = \ln x$। তাই মান $\ln «b» - \ln «a» = «A»$।"
    K = r"$\ln$ এর বিয়োগ মানে ভেতরে ভাগ: উপরের সীমা ÷ নিচের সীমা।"
    return locals()
@kind(M, "যোগজীকরণ")
def area_parabola(r):
    k, h = r.randint(1, 12), r.randint(1, 9)
    if (k*h) % 1: return
    A = F(8*k*k, 3); W = [F(4*k*k, 3), F(8*k, 3), F(16*k*k, 3), 4*k*k]; X = sp.Symbol('x', positive=True); V = lambda: 2*sp.integrate(sp.sqrt(4*k*X), (X, 0, k)); U = "বর্গ একক"
    Q = r"$y^2 = «4*k»x$ পরাবৃত্ত ও এর উপকেন্দ্রিক লম্ব দ্বারা আবদ্ধ ক্ষেত্রের ক্ষেত্রফল কত?"
    S = r"$4a = «4*k»$, তাই $a = «k»$। ক্ষেত্রফল $= 2\int_0^{a} \sqrt{4ax}\,dx = \dfrac{8a^2}{3} = \dfrac{8 \times «k»^2}{3} = «A»$।"
    K = r"পরাবৃত্ত আর উপকেন্দ্রিক লম্বের ক্ষেত্রফল সবসময় $\dfrac{8a^2}{3}$।"
    return locals()
@kind(M, "যোগজীকরণ", n=40)
def area_line_curve(r):
    k = r.randint(1, 14); A = F(k**3, 6); W = [F(k**3, 3), F(k**3, 2), F(k*k, 6), F(k**3, 12)]; X = sp.Symbol('x'); V = lambda: sp.integrate(k*X-X**2, (X, 0, k)); U = "বর্গ একক"
    Q = r"$y = x^2$ বক্ররেখা ও $y = «c(k)»x$ সরলরেখা দ্বারা আবদ্ধ ক্ষেত্রের ক্ষেত্রফল কত?"
    S = r"ছেদবিন্দু $x = 0$ ও $x = «k»$। ক্ষেত্রফল $= \int_0^{«k»}(«c(k)»x - x^2)\,dx = \dfrac{«k»^3}{2} - \dfrac{«k»^3}{3} = «A»$।"
    K = r"$y = x^2$ আর $y = kx$ হলে ক্ষেত্রফল $\dfrac{k^3}{6}$।"
    return locals()
@kind(M, "যোগজীকরণ", n=40)
def quarter_circle(r):
    a = r.randint(2, 30); A = rf"{fr(a*a, 4)}\pi" if a*a != 4 else r"\pi"; W = [rf"{fr(a*a, 2)}\pi", rf"{a*a}\pi", rf"{fr(a, 4)}\pi"]; V = lambda: abs(float(sp.Integral(sp.sqrt(a*a-sp.Symbol('x')**2), (sp.Symbol('x'), 0, a)).evalf())-math.pi*a*a/4) < 1e-6
    Q = r"$\int_0^{«a»} \sqrt{«a*a» - x^2}\,dx$ এর মান কত?"
    S = r"$y = \sqrt{«a»^2 - x^2}$ হলো $«a»$ ব্যাসার্ধের বৃত্ত, আর সীমা $0$ থেকে $«a»$ মানে তার এক চতুর্থাংশ। তাই মান $\dfrac{1}{4}\pi \times «a»^2 = «A»$।"
    K = r"$\int_0^{a}\sqrt{a^2 - x^2}\,dx$ দেখলেই বৃত্তের চার ভাগের এক ভাগ: $\dfrac{\pi a^2}{4}$।"
    return locals()

@kind(M, "লিমিট")
def lim_sin(r):
    a, b = r.sample(range(2, 20), 2); f, g = r.choice([(r"\sin", r"\tan"), (r"\sin", ""), (r"\tan", r"\sin"), (r"\tan", "")]); A = fr(a, b); W = [fr(b, a), "1", "0", fr(a*b)]; X = sp.Symbol('x'); H = {r"\sin": sp.sin, r"\tan": sp.tan, "": lambda z: z}; V = lambda: abs(float((H[f](a*X)/H[g](b*X)).subs(X, sp.Rational(1, 10**8)).evalf(30))-a/b) < 1e-9
    Q = r"$\lim\limits_{x \to 0} \dfrac{«f» «a»x}{«g» «b»x}$ এর মান কত?"
    S = r"$x \to 0$ হলে $\dfrac{\sin ax}{ax} \to 1$ এবং $\dfrac{\tan ax}{ax} \to 1$। তাই $x$ কেটে গিয়ে মান থাকে $«A»$।"
    K = r"খুব ছোট কোণে $\sin\theta = \tan\theta = \theta$ ধরো, শুধু সহগের ভাগ থাকে।"
    return locals()
@kind(M, "লিমিট")
def lim_cos(r):
    a, b = r.randint(1, 14), r.randint(1, 6); A = fr(a*a, 2*b); W = [fr(a*a, b), fr(a, 2*b), fr(a*a, 4*b), "0"]; X = sp.Symbol('x'); V = lambda: sp.limit((1-sp.cos(a*X))/(b*X**2), X, 0) == sp.Rational(a*a, 2*b)
    Q = r"$\lim\limits_{x \to 0} \dfrac{1 - \cos «c(a)»x}{«c(b)»x^2}$ এর মান কত?"
    S = r"$1 - \cos ax = 2\sin^2\dfrac{ax}{2}$, আর ছোট $x$ এ এর মান $\dfrac{a^2x^2}{2}$। তাই লিমিট $\dfrac{«a»^2}{2 \times «b»} = «A»$।"
    K = r"$1 - \cos ax \approx \dfrac{a^2x^2}{2}$, এটা মুখস্থ থাকলে দুই সেকেন্ডের অঙ্ক।"
    return locals()
@kind(M, "লিমিট")
def lim_power(r):
    a, m = r.randint(1, 6), r.randint(2, 5); A = m*a**(m-1); W = [a**m, a**(m-1), m*a**m, 0]; X = sp.Symbol('x'); V = lambda: sp.diff(X**m).subs(X, a)
    Q = r"$\lim\limits_{x \to «a»} \dfrac{x^{«m»} - «a**m»}{x - «a»}$ এর মান কত?"
    S = r"$\lim\limits_{x \to a}\dfrac{x^n - a^n}{x - a} = na^{n-1}$। এখানে $a = «a»$, $n = «m»$, তাই মান $«m» \times «a»^{«m-1»} = «A»$।"
    K = r"এটা আসলে $x^n$ এর অন্তরজ, শুধু $x = a$ বসানো।"
    return locals()
@kind(M, "লিমিট")
def lim_inf(r):
    a, b, p, q = r.randint(1, 15), r.randint(1, 9), r.randint(2, 15), r.randint(1, 9); A = fr(a, p); W = [fr(b, q), "0", r"\infty", fr(p, a), fr(a+b, p+q)]; X = sp.Symbol('x'); V = lambda: sp.limit((a*X**2+b*X)/(p*X**2+q), X, sp.oo) == sp.Rational(a, p)
    Q = r"$\lim\limits_{x \to \infty} \dfrac{«c(a)»x^2 + «c(b)»x}{«p»x^2 + «q»}$ এর মান কত?"
    S = r"লব ও হরকে $x^2$ দিয়ে ভাগ করলে $\dfrac{«a» + \frac{«b»}{x}}{«p» + \frac{«q»}{x^2}}$। $x \to \infty$ হলে ছোট ভগ্নাংশগুলো $0$, থাকে $«A»$।"
    K = r"অসীমে শুধু সবচেয়ে বড় ঘাতের সহগ দুটোর ভাগ দেখো।"
    return locals()
@kind(M, "লিমিট", n=40)
def lim_exp(r):
    a, b = r.sample(range(1, 16), 2)
    if a < b: a, b = b, a
    A = a-b; W = [a+b, a*b, 0, fr(a, b), 1]; X = sp.Symbol('x'); V = lambda: sp.limit((sp.exp(a*X)-sp.exp(b*X))/X, X, 0)
    Q = r"$\lim\limits_{x \to 0} \dfrac{e^{«c(a)»x} - e^{«c(b)»x}}{x}$ এর মান কত?"
    S = r"ছোট $x$ এ $e^{ax} \approx 1 + ax$। তাই লব $\approx («a» - «b»)x$ এবং মান $«a» - «b» = «A»$।"
    K = r"ঘাতের সহগ দুটোর বিয়োগফলই উত্তর।"
    return locals()

@kind(M, "ত্রিকোণমিতি")
def sin_to(r):
    a, b, h = r.choice([(3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13), (8, 15, 17), (15, 8, 17), (7, 24, 25), (24, 7, 25), (20, 21, 29), (9, 40, 41)]); t = r.choice([("\\cos\\theta", b, h), ("\\tan\\theta", a, b), ("\\cot\\theta", b, a), ("\\sec\\theta", h, b), ("\\operatorname{cosec}\\theta", h, a)]); nm, u, v = t
    A = fr(u, v); W = [fr(v, u), fr(a, h), fr(b, h), fr(a, b), fr(b, a)]; V = lambda: abs({"c": math.cos, "t": math.tan}.get(nm[1], math.cos)(math.asin(a/h)) - u/v) < 1e-9 if nm in ("\\cos\\theta", "\\tan\\theta") else a*a+b*b == h*h
    Q = r"$\theta$ সূক্ষ্মকোণ এবং $\sin\theta = «fr(a,h)»$ হলে $«nm»$ এর মান কত?"
    S = r"সমকোণী ত্রিভুজে লম্ব $«a»$, অতিভুজ $«h»$ ধরলে ভূমি $\sqrt{«h»^2 - «a»^2} = «b»$। তাই $«nm» = «A»$।"
    K = r"$«min(a,b)», «max(a,b)», «h»$ একটা পিথাগোরীয় ত্রয়ী, চিনে ফেললে বর্গমূলও লাগে না।"
    return locals()
@kind(M, "ত্রিকোণমিতি")
def max_asin(r):
    a, b, h = r.choice([(3, 4, 5), (5, 12, 13), (8, 15, 17), (7, 24, 25), (6, 8, 10), (20, 21, 29), (9, 12, 15), (12, 16, 20)]); k = r.randint(0, 9)
    if r.random() < .5: a, b = b, a
    A = h+k; W = [a+b+k, h, a*b, h-k if k else h+1]; V = lambda: round(max(a*math.sin(i/2000)+b*math.cos(i/2000) for i in range(12600)), 3)+k if abs(max(a*math.sin(i/2000)+b*math.cos(i/2000) for i in range(12600))-h) > 1e-4 else h+k
    e = f" + {k}" if k else ""
    Q = r"$«a»\sin\theta + «b»\cos\theta«e»$ এর সর্বোচ্চ মান কত?"
    S = r"$a\sin\theta + b\cos\theta$ এর সর্বোচ্চ মান $\sqrt{a^2 + b^2}$। তাই $\sqrt{«a»^2 + «b»^2}«e» = «A»$।"
    K = r"$\sin$ আর $\cos$ একসাথে $1$ হয় না, তাই $a + b$ কখনো উত্তর নয়। সবসময় বর্গের যোগের বর্গমূল।"
    return locals()
@kind(M, "ত্রিকোণমিতি")
def cosine_rule(r):
    a, b = r.randint(3, 15), r.randint(3, 15); t, k = r.choice([(60, 1), (120, -1)]); v = a*a+b*b-k*a*b; z = sp.sqrt(v); A = rt(v); W = [rt(a*a+b*b+k*a*b), rt(a*a+b*b), f"{a+b}"]; U = "cm"; V = lambda: near(float(z), math.dist((a, 0), (b*math.cos(math.radians(t)), b*math.sin(math.radians(t)))))
    Q = r"একটি ত্রিভুজের দুই বাহু $«a»\ \mathrm{cm}$ ও $«b»\ \mathrm{cm}$ এবং অন্তর্ভুক্ত কোণ $«t»^\circ$। তৃতীয় বাহুর দৈর্ঘ্য কত?"
    S = r"কোসাইন সূত্রে $c^2 = a^2 + b^2 - 2ab\cos C = «a»^2 + «b»^2 - 2 \times «a» \times «b» \times \cos «t»^\circ = «v»$। তাই $c = «A»$।"
    K = r"কোণ $60^\circ$ হলে $c^2 = a^2 + b^2 - ab$, আর $120^\circ$ হলে $c^2 = a^2 + b^2 + ab$।"
    return locals()
@kind(M, "ত্রিকোণমিতি")
def triangle_area(r):
    a, b, t = r.randint(4, 20), r.randint(4, 20), r.choice([30, 150]); A = F(a*b, 4); W = [F(a*b, 2), a*b, F(a*b, 8)]; U = "cm^2"
    Q = r"ত্রিভুজের দুই বাহু $«a»\ \mathrm{cm}$ ও $«b»\ \mathrm{cm}$ এবং অন্তর্ভুক্ত কোণ $«t»^\circ$ হলে ক্ষেত্রফল কত?"
    S = r"ক্ষেত্রফল $= \dfrac{1}{2}ab\sin C = \dfrac{1}{2} \times «a» \times «b» \times \sin «t»^\circ = «A»$।"
    K = r"$\sin 30^\circ = \sin 150^\circ = \dfrac{1}{2}$, তাই ক্ষেত্রফল সোজা $\dfrac{ab}{4}$।"
    return locals()
@kind(M, "ত্রিকোণমিতি")
def tan_sum(r):
    p, q = F(r.randint(1, 6), r.randint(1, 7)), F(r.randint(1, 6), r.randint(1, 7))
    if p*q == 1 or p == q: return
    v = (p+q)/(1-p*q); A = fr(v); W = [fr((p-q)/(1+p*q)), fr(p+q), fr((p+q)/(1+p*q)), fr(-v)]; NEG = 1; V = lambda: abs(math.tan(math.atan(p)+math.atan(q))-float(v)) < 1e-9*max(1, abs(float(v)))
    Q = r"$\tan A = «fr(p)»$ এবং $\tan B = «fr(q)»$ হলে $\tan(A + B)$ এর মান কত?"
    S = r"$\tan(A+B) = \dfrac{\tan A + \tan B}{1 - \tan A\tan B} = \dfrac{«fr(p)» + «fr(q)»}{1 - «fr(p)» \times «fr(q)»} = «A»$।"
    K = r"$\tan A\tan B = 1$ হলে কোণের যোগ $90^\circ$; $1$ এর কম হলে ধনাত্মক, বেশি হলে ঋণাত্মক।"
    return locals()
@kind(M, "ত্রিকোণমিতি")
def double_angle(r):
    a, h = r.randint(1, 9), r.randint(2, 11)
    if a >= h or math.gcd(a, h) > 1: return
    v = 1-2*F(a, h)**2; A = fr(v); W = [fr(-v), fr(2*F(a, h)), fr(1-F(a, h)**2), fr(1+2*F(a, h)**2)]; NEG = 1; V = lambda: near(math.cos(2*math.asin(a/h)), float(v), 1e-9)
    Q = r"$\sin\theta = «fr(a,h)»$ হলে $\cos 2\theta$ এর মান কত?"
    S = r"$\cos 2\theta = 1 - 2\sin^2\theta = 1 - 2 \times \left(«fr(a,h)»\right)^2 = «A»$।"
    K = r"$\cos 2\theta$ এর তিনটা রূপের যেটায় জানা অনুপাতটা আছে সেটাই নাও, বাকিটা বের করতে হয় না।"
    return locals()
@kind(M, "বিপরীত ত্রিকোণমিতি")
def atan_sum(r):
    p, q = F(1, r.randint(2, 9)), F(1, r.randint(2, 12))
    if p*q == 1: return
    v = (p+q)/(1-p*q); A = rf"\tan^{{-1}}{fr(v)}" if v != 1 else r"\dfrac{\pi}{4}"; W = [rf"\tan^{{-1}}{fr(p+q)}", rf"\tan^{{-1}}{fr((p+q)/(1+p*q))}", rf"\tan^{{-1}}{fr(p*q)}"]; V = lambda: near(math.atan(p)+math.atan(q), math.atan(v))
    Q = r"$\tan^{-1}«fr(p)» + \tan^{-1}«fr(q)»$ এর মান কোনটি?"
    S = r"$\tan^{-1}x + \tan^{-1}y = \tan^{-1}\dfrac{x+y}{1-xy}$। এখানে $\dfrac{«fr(p)» + «fr(q)»}{1 - «fr(p)» \times «fr(q)»} = «fr(v)»$, তাই মান $«A»$।"
    K = r"লব: আড়াআড়ি যোগ। হর: হরের গুণ − লবের গুণ। $\dfrac{«p.denominator+q.denominator»}{«p.denominator*q.denominator-1»}$ কেটে ছোট করো।"
    return locals()
@kind(M, "বিপরীত ত্রিকোণমিতি")
def inv_convert(r):
    a, b, h = r.choice([(3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13), (8, 15, 17), (15, 8, 17), (7, 24, 25), (24, 7, 25), (20, 21, 29), (21, 20, 29), (9, 40, 41), (40, 9, 41), (12, 35, 37), (35, 12, 37)]); A = fr(b, h); W = [fr(a, h), fr(a, b), fr(b, a), fr(h, b)]; g, f = r.choice([(r"\sin^{-1}", r"\cos"), (r"\cos^{-1}", r"\sin")]); V = a*a+b*b == h*h
    Q = r"$«f»\left(«g»«fr(a,h)»\right)$ এর মান কত?"
    S = r"ধরি কোণটি $\theta$। এক বাহু $«a»$, অতিভুজ $«h»$, তাই অন্য বাহু $\sqrt{«h»^2 - «a»^2} = «b»$। সুতরাং মান $«A»$।"
    K = r"ভেতরের বিপরীত ফাংশন থেকে একটা সমকোণী ত্রিভুজ এঁকে ফেলো, বাকিটা চোখে দেখা যায়।"
    return locals()
@kind(M, "সূচক", "ssc")
def expo_eq(r):
    b, p, q, x = r.choice([2, 3, 5, 7]), r.randint(1, 3), r.randint(-4, 6), r.randint(1, 5); e = p*x+q
    if e < 1 or b**e > 20000: return
    A = x; W = [x+1, e, x+2, e-1]; V = lambda: F(e-q, p); qs = f" {s(q)}" if q else ""
    Q = r"$«b»^{«c(p)»x«qs»} = «b**e»$ হলে $x$ এর মান কত?"
    S = r"$«b**e» = «b»^{«e»}$। ভিত্তি সমান বলে ঘাতও সমান: $«c(p)»x«qs» = «e»$। তাই $x = \dfrac{«e» «s(-q) if q else '- 0.0'»}{«p»} = «x»$।".replace(" - 0.0", "")
    K = r"ডান পাশকে $«b»$ এর ঘাতে লেখো, তারপর শুধু ঘাত দুটো সমান করো।"
    return locals()
@kind(M, "লগারিদম", "ssc")
def log_val(r):
    b, p, q = r.choice([2, 3, 5]), r.randint(1, 4), r.randint(1, 7)
    if p == q or b**q > 20000: return
    A = fr(q, p); W = [fr(p, q), str(q*p) if p > 1 else str(q+2), str(q+p), str(b)]; V = lambda: near(math.log(b**q)/math.log(b**p), q/p)
    Q = r"$\log_{«b**p»} «b**q»$ এর মান কত?"
    S = r"ধরি মান $x$। তাহলে $«b**p»^x = «b**q»$, অর্থাৎ $«b»^{«c(p)»x} = «b»^{«q»}$। তাই $x = «A»$।"
    K = r"$\log_{a^m} a^n = \dfrac{n}{m}$: সংখ্যার ঘাত উপরে, ভিত্তির ঘাত নিচে।"
    return locals()
@kind(M, "লগারিদম", "ssc")
def log_sum(r):
    b = r.choice([2, 3, 5, 6, 10]); k = r.randint(2, 4); N = b**k; x = r.choice([d for d in range(2, 60) if N*6 % d == 0]); y, z = None, None
    d = r.choice([1, 2, 3, 4, 6]); tot = N*d
    fs = [f for f in range(2, tot) if tot % f == 0 and tot//f > 1]
    if not fs or d == 1: return
    x = r.choice(fs); y = tot//x; A = k; W = [k+1, k-1, k+2, 2*k]; V = lambda: round(math.log(x*y/d)/math.log(b), 9)
    Q = r"$\log_{«b»} «x» + \log_{«b»} «y» - \log_{«b»} «d»$ এর মান কত?"
    S = r"যোগ হলে গুণ, বিয়োগ হলে ভাগ: $\log_{«b»}\dfrac{«x» \times «y»}{«d»} = \log_{«b»} «N»$। যেহেতু $«N» = «b»^{«k»}$, মান $«k»$।"
    K = r"তিনটা log আলাদা বের করতে যেয়ো না, আগে এক log এ আনো।"
    return locals()
