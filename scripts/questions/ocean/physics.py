"""Physics: SSC and HSC. A float answer is given to three figures; the printed sum is what proves it."""
from .core import *
P_ = "physics"
g = 9.8
def R(r, a, b, st=1): return r.randrange(a, b + 1, st)
mm = lambda x: rf"\ \mathrm{{{x}}}"

@kind(P_, "নিউটনের গতিসূত্র", "ssc")
def f_ma(r):
    m, a = R(r, 2, 60), r.choice([1.5, 2, 2.5, 3, 4, 5, 6, 8]); A = float(m*a); W = [m/a, m+a, m*a/2, m*a*9.8]; U = "N"
    Q = r"$«m»\ \mathrm{kg}$ ভরের একটি বস্তুতে কত বল প্রয়োগ করলে ত্বরণ $«a»\ \mathrm{m/s^2}$ হবে?"
    S = r"নিউটনের দ্বিতীয় সূত্র $F = ma$। তাই $F = «m» \times «a» = «A»\ \mathrm{N}$।"
    K = r"একক দেখে মেলাও: $\mathrm{kg \times m/s^2} = \mathrm{N}$, তাই গুণ।"
    return locals()
@kind(P_, "নিউটনের গতিসূত্র")
def lift(r):
    m, a, up = R(r, 40, 80, 5), r.choice([0.8, 1, 1.2, 1.5, 2, 2.2]), r.random() < .5; A = round(m*(g+a if up else g-a), 4); W = [m*g, m*(g-a if up else g+a), m*a]; U = "N"; D = 4; w, z = ("উপরে", "+") if up else ("নিচে", "-")
    Q = r"$«m»\ \mathrm{kg}$ ভরের এক ব্যক্তি লিফটে দাঁড়িয়ে আছেন। লিফটটি $«a»\ \mathrm{m/s^2}$ ত্বরণে «w» নামলে তাঁর আপাত ওজন কত? $(g = 9.8\ \mathrm{m/s^2})$"
    if up: Q = Q.replace("«w» নামলে", "উপরে উঠলে")
    S = r"লিফট ত্বরণে «w» গেলে আপাত ওজন $R = m(g «z» a) = «m» \times (9.8 «z» «a») = «A»\ \mathrm{N}$।"
    K = r"উপরে ত্বরণ হলে ভারী লাগে (যোগ), নিচে ত্বরণ হলে হালকা লাগে (বিয়োগ)। সমবেগে গেলে কোনো বদল নেই।"
    return locals()
@kind(P_, "নিউটনের গতিসূত্র")
def connected(r):
    m1, m2 = R(r, 2, 12), R(r, 2, 12); a = r.choice([1, 2, 3, 4, 5]); T = (m1+m2)*a; A = m2*a; W = [T, m1*a, T+m2*a, abs(m1-m2)*a]; U = "N"
    if m1 == m2: return
    Q = r"মসৃণ তলে $«m1»\ \mathrm{kg}$ ও $«m2»\ \mathrm{kg}$ ভরের দুটি বস্তু সুতা দিয়ে বাঁধা। $«m1»\ \mathrm{kg}$ বস্তুটিকে $«T»\ \mathrm{N}$ বলে টানলে সুতার টান কত?"
    S = r"দুটির ত্বরণ একই: $a = \dfrac{«T»}{«m1» + «m2»} = «a»\ \mathrm{m/s^2}$। সুতা শুধু পেছনের $«m2»\ \mathrm{kg}$ বস্তুকে টানে, তাই টান $«m2» \times «a» = «A»\ \mathrm{N}$।"
    K = r"মোট বল ভরের অনুপাতে ভাগ হয়: টান $= F \times \dfrac{\text{m}_2}{\text{m}_1 + \text{m}_2}$।".replace(r"\text{m}", "m")
    return locals()
@kind(P_, "ঘর্ষণ")
def friction(r):
    m, mu = R(r, 2, 50), r.choice([0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5]); v = mu*m*g; A = sig(v); W = [m*g, mu*m, v/2, m*g/mu/10]; U = "N"
    Q = r"অনুভূমিক তলে রাখা $«m»\ \mathrm{kg}$ ভরের বস্তুর চল ঘর্ষণ গুণাঙ্ক $«mu»$। বস্তুটিকে সমবেগে চালাতে কত বল লাগবে? $(g = 9.8\ \mathrm{m/s^2})$"
    S = r"সমবেগে চললে প্রযুক্ত বল = ঘর্ষণ বল। $F = \mu mg = «mu» \times «m» \times 9.8 «eq(v)»\ \mathrm{N}$।"
    K = r"সমবেগ মানে লব্ধি বল শূন্য, তাই শুধু ঘর্ষণটুকু কাটালেই চলে।"
    return locals()
@kind(P_, "ঘর্ষণ")
def stop_dist(r):
    u, mu = R(r, 5, 30), r.choice([0.2, 0.25, 0.4, 0.5]); v = u*u/(2*mu*g); A = sig(v); W = [u*u/(mu*g), u/(mu*g), u*u/(2*g), v/2]; U = "m"
    Q = r"$«u»\ \mathrm{m/s}$ বেগে চলা একটি বস্তু অমসৃণ অনুভূমিক তলে এসে থেমে গেল। ঘর্ষণ গুণাঙ্ক $«mu»$ হলে কত দূর গিয়ে থামবে? $(g = 9.8\ \mathrm{m/s^2})$"
    S = r"মন্দন $a = \mu g$ এবং $v^2 = u^2 - 2as$। শেষ বেগ শূন্য, তাই $s = \dfrac{u^2}{2\mu g} = \dfrac{«u»^2}{2 \times «mu» \times 9.8} «eq(v)»\ \mathrm{m}$।"
    K = r"ভর কোথাও নেই! থামার দূরত্ব শুধু বেগের বর্গ আর $\mu$ এর উপর নির্ভর করে।"
    return locals()
@kind(P_, "ভরবেগ", "ssc")
def collide(r):
    m1, m2, u1, u2 = R(r, 1, 12), R(r, 1, 12), R(r, 4, 25), R(r, 0, 3); v = F(m1*u1+m2*u2, m1+m2)
    if 20 % v.denominator: return
    A = v; W = [F(u1+u2, 2), F(m1*u1, m2), F(abs(m1*u1-m2*u2), m1+m2), F(m1*u1+m2*u2, m1)]; U = "m/s"; z = r"স্থির" if u2 == 0 else r"একই দিকে $«u2»\ \mathrm{m/s}$ বেগে চলা"
    Q = r"$«m1»\ \mathrm{kg}$ ভরের একটি বস্তু $«u1»\ \mathrm{m/s}$ বেগে গিয়ে " + z + r" $«m2»\ \mathrm{kg}$ ভরের বস্তুকে ধাক্কা দিয়ে একসাথে আটকে গেল। মিলিত বেগ কত?"
    S = r"ভরবেগ সংরক্ষিত থাকে: $v = \dfrac{m_1u_1 + m_2u_2}{m_1 + m_2} = \dfrac{«m1» \times «u1» + «m2» \times «u2»}{«m1» + «m2»} = «v»\ \mathrm{m/s}$।"
    K = r"আটকে গেলে মিলিত বেগ হলো দুই বেগের ভরভিত্তিক গড়, তাই উত্তর সবসময় দুই বেগের মাঝে থাকবে।"
    return locals()
@kind(P_, "ভরবেগ")
def recoil(r):
    b, v, M = r.choice([5, 8, 10, 12, 15, 20, 25, 50]), R(r, 200, 900, 50), r.choice([2, 2.5, 4, 5, 8, 10]); x = b/1000*v/M; A = sig(x); W = [b*v/M, x*2, x/2, x*10]; U = "m/s"
    Q = r"$«M»\ \mathrm{kg}$ ভরের বন্দুক থেকে $«b»\ \mathrm{g}$ ভরের গুলি $«v»\ \mathrm{m/s}$ বেগে বের হলে বন্দুকের পশ্চাৎবেগ কত?"
    S = r"শুরুর ভরবেগ শূন্য, তাই $MV = mv$। $V = \dfrac{«n(b/1000)» \times «v»}{«M»} «eq(x)»\ \mathrm{m/s}$।"
    K = r"গ্রামকে কেজি করতে ভুলো না: $«b»\ \mathrm{g} = «n(b/1000)»\ \mathrm{kg}$।".replace(r" = «n(b/1000)»\ \mathrm{kg}$", r"$ মানে $«n(b/1000)»\ \mathrm{kg}$")
    return locals()
@kind(P_, "ভরবেগ")
def impulse(r):
    m, u, v, t = r.choice([0.15, 0.2, 0.25, 0.4, 0.5]), R(r, 10, 30), R(r, 5, 25), r.choice([0.01, 0.02, 0.05, 0.1]); x = m*(u+v)/t; A = sig(x); W = [m*abs(u-v)/t, m*(u+v)*t, m*u/t, m*(u+v)]; U = "N"
    if u == v: return
    Q = r"$«m»\ \mathrm{kg}$ ভরের একটি বল $«u»\ \mathrm{m/s}$ বেগে এসে ব্যাটে লেগে $«v»\ \mathrm{m/s}$ বেগে ঠিক উল্টো দিকে ফিরে গেল। স্পর্শকাল $«t»\ \mathrm{s}$ হলে গড় বল কত?"
    S = r"দিক উল্টে যাওয়ায় বেগের পরিবর্তন দুই বেগের যোগফল। $F = \dfrac{m(v + u)}{t} = \dfrac{«m» \times («v» + «u»)}{«t»} «eq(x)»\ \mathrm{N}$।"
    K = r"বল ফিরে এলে যোগ, একই দিকে গেলে বিয়োগ। এখানেই সবচেয়ে বেশি ভুল হয়।"
    return locals()
@kind(P_, "গতি", "ssc")
def v_uat(r):
    u, a, t = R(r, 0, 20), r.choice([1, 1.5, 2, 2.5, 3, 4, 5]), R(r, 2, 20); A = float(u*t)+a*t*t/2; W = [u*t+a*t*t, u+a*t, a*t*t/2, u*t+a*t/2]; U = "m"; D = 5; z = "স্থির অবস্থান থেকে" if u == 0 else r"$«u»\ \mathrm{m/s}$ আদিবেগে"
    Q = r"একটি গাড়ি " + z + r" $«a»\ \mathrm{m/s^2}$ সমত্বরণে চললে $«t»\ \mathrm{s}$ এ কত দূর যাবে?"
    S = r"$s = ut + \dfrac{1}{2}at^2 = «u» \times «t» + \dfrac{1}{2} \times «a» \times «t»^2 = «A»\ \mathrm{m}$।"
    K = r"বিকল্প পথ: গড়বেগ × সময়। শেষ বেগ $«u+a*t»\ \mathrm{m/s}$, গড় $«(u+u+a*t)/2»\ \mathrm{m/s}$।"
    return locals()
@kind(P_, "গতি", "ssc")
def brake(r):
    k, s_ = r.choice([18, 36, 54, 72, 90, 108]), R(r, 5, 100, 5); u = k*5//18; x = u*u/(2*s_); A = sig(x); W = [u*u/s_, k*k/(2*s_), u/s_, x/2]; U = "m/s^2"
    Q = r"ঘণ্টায় $«k»\ \mathrm{km}$ বেগে চলা একটি গাড়ি ব্রেক করে $«s_»\ \mathrm{m}$ গিয়ে থামল। মন্দন কত?"
    S = r"বেগ $«k» \times \dfrac{1000}{3600} = «u»\ \mathrm{m/s}$। $v^2 = u^2 - 2as$ এ $v = 0$, তাই $a = \dfrac{u^2}{2s} = \dfrac{«u»^2}{2 \times «s_»} «eq(x)»\ \mathrm{m/s^2}$।"
    K = r"$\mathrm{km/h}$ থেকে $\mathrm{m/s}$: $18$ এ $5$, $36$ এ $10$, $72$ এ $20$, $90$ এ $25$। মুখস্থ রাখলে সময় বাঁচে।"
    return locals()
@kind(P_, "পড়ন্ত বস্তু", "ssc")
def fall_h(r):
    t = r.choice([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1.5, 2.5, 3.5]); what = r.choice(["একটি পাথর", "একটি বল", "একটি ফল"]); x = 4.9*t*t; A = sig(x, 4); D = 4; W = [9.8*t*t, 9.8*t, 4.9*t, x/2]; U = "m"
    Q = r"একটি মিনারের উপর থেকে «what» স্থির অবস্থা থেকে ছেড়ে দিলে $«t»\ \mathrm{s}$ পরে মাটিতে পড়ে। মিনারের উচ্চতা কত? $(g = 9.8\ \mathrm{m/s^2})$"
    S = r"$h = \dfrac{1}{2}gt^2 = \dfrac{1}{2} \times 9.8 \times «t»^2 «eq(x,4)»\ \mathrm{m}$।"
    K = r"$h = 4.9t^2$ মনে রাখো। $1, 2, 3, 4\ \mathrm{s}$ এ $4.9, 19.6, 44.1, 78.4\ \mathrm{m}$।"
    return locals()
@kind(P_, "পড়ন্ত বস্তু")
def fall_v(r):
    h = r.choice([4.9, 10, 19.6, 20, 40, 44.1, 50, 78.4, 80, 100, 122.5, 150, 176.4, 200, 240.1, 313.6, 30, 60, 90, 120]); x = math.sqrt(2*g*h); A = sig(x); W = [2*g*h, math.sqrt(g*h), g*h, x*2]; U = "m/s"
    Q = r"$«h»\ \mathrm{m}$ উঁচু থেকে ছেড়ে দেওয়া একটি বস্তু কত বেগে মাটি স্পর্শ করবে? $(g = 9.8\ \mathrm{m/s^2})$"
    S = r"$v^2 = 2gh$, তাই $v = \sqrt{2 \times 9.8 \times «h»} «eq(x)»\ \mathrm{m/s}$।"
    K = r"শক্তির নিত্যতা থেকেও একই: $mgh = \dfrac{1}{2}mv^2$। ভর কাটা যায়, তাই ভারী-হালকা সমান বেগ।"
    return locals()
@kind(P_, "পড়ন্ত বস্তু")
def throw_up(r):
    u = r.choice([9.8, 14.7, 19.6, 24.5, 29.4, 34.3, 39.2, 49, 58.8, 68.6, 78.4, 98]); w = r.random() < .5; t, h = u/g, u*u/(2*g); A, U, W, nm = (sig(h, 4), "m", [u*u/g, u/g, h/2], "সর্বোচ্চ কত উচ্চতায় উঠবে") if w else (sig(2*t, 4), "s", [t, u*g, 4*t, t/2], "কত সময় পর হাতে ফিরে আসবে"); D = 4
    Q = r"একটি বল $«u»\ \mathrm{m/s}$ বেগে খাড়া উপরে ছোঁড়া হলো। বলটি «nm»? $(g = 9.8\ \mathrm{m/s^2})$"
    S = (r"সর্বোচ্চ উচ্চতায় বেগ শূন্য: $h = \dfrac{u^2}{2g} = \dfrac{«u»^2}{2 \times 9.8} «eq(h,4)»\ \mathrm{m}$।" if w else r"উঠতে সময় $\dfrac{u}{g}$, নামতেও তাই। $T = \dfrac{2u}{g} = \dfrac{2 \times «u»}{9.8} «eq(2*t,4)»\ \mathrm{s}$।")
    K = r"ওঠার সময় = নামার সময়, আর যে বেগে ছোঁড়া হয় সেই বেগেই হাতে ফেরে।"
    return locals()
@kind(P_, "প্রক্ষেপক")
def projectile(r):
    u, t = R(r, 10, 60, 2), r.choice([15, 30, 45, 60, 75]); th = math.radians(t); w = r.choice("RHT")
    x, A_, U, W, nm, f = {"R": (u*u*math.sin(2*th)/g, 0, "m", [u*u/g, u*u*math.sin(th)**2/(2*g), u*u*math.sin(2*th)/(2*g)], "অনুভূমিক পাল্লা", r"R = \dfrac{u^2\sin 2\theta}{g} = \dfrac{«u»^2 \times \sin «2*t»^\circ}{9.8}"),
        "H": (u*u*math.sin(th)**2/(2*g), 0, "m", [u*u*math.sin(th)**2/g, u*u*math.sin(2*th)/g, u*u/(2*g)], "সর্বোচ্চ উচ্চতা", r"H = \dfrac{u^2\sin^2\theta}{2g} = \dfrac{«u»^2 \times (\sin «t»^\circ)^2}{2 \times 9.8}"),
        "T": (2*u*math.sin(th)/g, 0, "s", [u*math.sin(th)/g, 2*u/g, 2*u*math.cos(th)/g], "উড্ডয়নকাল", r"T = \dfrac{2u\sin\theta}{g} = \dfrac{2 \times «u» \times \sin «t»^\circ}{9.8}")}[w]
    A = sig(x)
    Q = r"অনুভূমিকের সাথে $«t»^\circ$ কোণে $«u»\ \mathrm{m/s}$ বেগে একটি বস্তু নিক্ষেপ করা হলো। «nm» কত? $(g = 9.8\ \mathrm{m/s^2})$"
    S = r"$" + f + r" «eq(x)»\ \mathrm{«U»}$।"
    K = r"$45^\circ$ কোণে পাল্লা সবচেয়ে বেশি, আর $\theta$ ও $90^\circ - \theta$ কোণে পাল্লা সমান।"
    return locals()
@kind(P_, "বৃত্তাকার গতি")
def centripetal(r):
    m, v, q = r.choice([0.2, 0.5, 1, 2, 5, 10, 50, 1000]), R(r, 2, 20), r.choice([0.5, 1, 2, 4, 5, 10, 20, 50]); x = m*v*v/q; A = sig(x, 4); D = 4; W = [m*v/q, m*v*v*q, x/2, m*q*v]; U = "N"
    Q = r"$«m»\ \mathrm{kg}$ ভরের একটি বস্তু $«q»\ \mathrm{m}$ ব্যাসার্ধের বৃত্তাকার পথে $«v»\ \mathrm{m/s}$ সমদ্রুতিতে ঘুরছে। কেন্দ্রমুখী বল কত?"
    S = r"$F = \dfrac{mv^2}{r} = \dfrac{«m» \times «v»^2}{«q»} «eq(x,4)»\ \mathrm{N}$।"
    K = r"বেগ দ্বিগুণ হলে বল চারগুণ, ব্যাসার্ধ দ্বিগুণ হলে অর্ধেক। এই অনুপাতেই বেশির ভাগ MCQ হয়ে যায়।"
    return locals()
@kind(P_, "বৃত্তাকার গতি")
def banking(r):
    v, q = R(r, 8, 30), R(r, 50, 300, 10); x = math.degrees(math.atan(v*v/(q*g))); A = sig(x); W = [90-x, x*2, math.degrees(math.atan(v/(q*g)))+x/2]; U = "^\\circ"; V = lambda: math.degrees(math.atan2(v*v, q*g))
    Q = r"$«q»\ \mathrm{m}$ ব্যাসার্ধের বাঁকে $«v»\ \mathrm{m/s}$ বেগে নিরাপদে গাড়ি চালাতে রাস্তার ব্যাংকিং কোণ কত হতে হবে? $(g = 9.8\ \mathrm{m/s^2})$"
    S = r"$\tan\theta = \dfrac{v^2}{rg} = \dfrac{«v»^2}{«q» \times 9.8} «eq(v*v/(q*g))»$, তাই $\theta \approx «A»^\circ$।"
    K = r"গাড়ির ভর লাগে না, তাই ট্রাক আর সাইকেলের জন্য একই কোণ।"
    return locals()
@kind(P_, "ঘূর্ণন গতি")
def omega_rpm(r):
    N = r.choice([30, 60, 90, 120, 150, 180, 240, 300, 360, 420, 450, 480, 600, 720, 900, 1200, 1500, 1800, 2400, 3000]); k = F(N, 30); A = (rf"{k}\pi" if k != 1 else r"\pi"); W = [rf"{2*k}\pi", rf"{fr(k,2)}\pi", rf"{N}\pi", rf"{fr(k,60)}\pi"]; U = "rad/s"; V = lambda: near(float(k)*math.pi, 2*math.pi*N/60)
    what = r.choice(["একটি পাখা", "একটি চাকা", "একটি মোটর"])
    if k.denominator != 1: return
    Q = r"«what» মিনিটে $«N»$ বার ঘোরে। এর কৌণিক বেগ কত?"
    S = r"$\omega = \dfrac{2\pi N}{60} = \dfrac{2\pi \times «N»}{60} = «A»\ \mathrm{rad/s}$।"
    K = r"মিনিটে ঘূর্ণনসংখ্যাকে $30$ দিয়ে ভাগ করে $\pi$ বসিয়ে দাও।"
    return locals()
@kind(P_, "ঘূর্ণন গতি")
def torque(r):
    I, a = r.choice([0.5, 1.5, 2, 2.5, 4, 5, 8, 10, 12]), r.choice([0.5, 2, 3, 4, 5, 6, 8]); x = I*a; A = sig(x); W = [I/a, I*a*a/2, I+a, x/2]; U = "N\\,m"
    Q = r"একটি চাকার জড়তার ভ্রামক $«I»\ \mathrm{kg\,m^2}$। এতে $«a»\ \mathrm{rad/s^2}$ কৌণিক ত্বরণ আনতে কত টর্ক লাগবে?"
    S = r"$\tau = I\alpha = «I» \times «a» = «A»\ \mathrm{N\,m}$।"
    K = r"$F = ma$ এর ঘূর্ণন রূপ: $F \to \tau$, $m \to I$, $a \to \alpha$।"
    return locals()
@kind(P_, "ঘূর্ণন গতি")
def rot_ke(r):
    I, w = r.choice([0.2, 0.4, 0.5, 2, 3, 4, 5, 6]), R(r, 2, 30); x = I*w*w/2; A = sig(x, 4); D = 4; W = [I*w*w, I*w, I*w/2, x/2]; U = "J"
    Q = r"জড়তার ভ্রামক $«I»\ \mathrm{kg\,m^2}$ এবং কৌণিক বেগ $«w»\ \mathrm{rad/s}$ হলে ঘূর্ণন গতিশক্তি কত?"
    S = r"$E = \dfrac{1}{2}I\omega^2 = \dfrac{1}{2} \times «I» \times «w»^2 «eq(x,4)»\ \mathrm{J}$।"
    K = r"$\dfrac{1}{2}mv^2$ এ $m$ এর জায়গায় $I$ আর $v$ এর জায়গায় $\omega$ বসালেই হলো।"
    return locals()
@kind(P_, "কাজ, শক্তি ও ক্ষমতা", "ssc")
def work(r):
    f, s_, t = R(r, 5, 100, 5), R(r, 2, 40), r.choice([0, 30, 60, 90]); x = f*s_*{0: 1, 30: math.sqrt(3)/2, 60: .5, 90: 0}[t]
    if t == 90: return
    A = sig(x); W = [f*s_ if t else f*s_/2, f*s_*math.sin(math.radians(t)) if t else f+s_, f/s_, x*2]; U = "J"
    Q = r"$«f»\ \mathrm{N}$ বল প্রয়োগে একটি বস্তু বলের দিকের সাথে $«t»^\circ$ কোণে $«s_»\ \mathrm{m}$ সরল। কৃতকাজ কত?"
    S = r"$W = Fs\cos\theta = «f» \times «s_» \times \cos «t»^\circ «eq(x)»\ \mathrm{J}$।"
    K = r"বল আর সরণ লম্ব হলে কাজ শূন্য, একই দিকে হলে সর্বোচ্চ। মাঝের কোণে $\cos$ ধরে কমে।"
    return locals()
@kind(P_, "কাজ, শক্তি ও ক্ষমতা", "ssc")
def pump(r):
    m, h, t = R(r, 100, 2000, 100), R(r, 5, 40), r.choice([10, 20, 30, 40, 50, 60, 100]); x = m*g*h/t; A = sig(x); W = [m*h/t, m*g*h, x/2, m*g/t]; U = "W"
    Q = r"একটি পাম্প $«t»\ \mathrm{s}$ এ $«m»\ \mathrm{kg}$ পানি $«h»\ \mathrm{m}$ উপরে তোলে। পাম্পের কার্যকর ক্ষমতা কত? $(g = 9.8\ \mathrm{m/s^2})$"
    S = r"$P = \dfrac{mgh}{t} = \dfrac{«m» \times 9.8 \times «h»}{«t»} «eq(x)»\ \mathrm{W}$।"
    K = r"HP চাইলে $746$ দিয়ে ভাগ, আর পাম্পের দক্ষতা দেওয়া থাকলে দক্ষতা দিয়ে ভাগ করতে হয়।"
    return locals()
@kind(P_, "কাজ, শক্তি ও ক্ষমতা", "ssc")
def ke_momentum(r):
    m, p = R(r, 1, 20), R(r, 4, 60, 2); x = F(p*p, 2*m)
    if 1000 % x.denominator: return
    A = x; W = [F(p*p, m), F(p, 2*m), F(p*p, 4*m), F(m*p, 2)]; U = "J"
    Q = r"$«m»\ \mathrm{kg}$ ভরের একটি বস্তুর ভরবেগ $«p»\ \mathrm{kg\,m/s}$ হলে গতিশক্তি কত?"
    S = r"$E_k = \dfrac{p^2}{2m} = \dfrac{«p»^2}{2 \times «m»} = «x»\ \mathrm{J}$।"
    K = r"ভরবেগ দ্বিগুণ হলে গতিশক্তি চারগুণ। বেগ বের করার ধাপটা বাদ দিতে $\dfrac{p^2}{2m}$ মনে রাখো।"
    return locals()
@kind(P_, "কাজ, শক্তি ও ক্ষমতা")
def spring(r):
    k, x_ = R(r, 50, 1000, 50), r.choice([2, 4, 5, 8, 10, 12, 20]); x = k*(x_/100)**2/2; A = sig(x); W = [x*2, k*x_/100, k*(x_/100)/2, k*x_*x_/2]; U = "J"
    Q = r"$«k»\ \mathrm{N/m}$ স্প্রিং ধ্রুবকের একটি স্প্রিংকে $«x_»\ \mathrm{cm}$ প্রসারিত করতে কৃতকাজ কত?"
    S = r"$W = \dfrac{1}{2}kx^2 = \dfrac{1}{2} \times «k» \times («n(x_/100)»)^2 «eq(x)»\ \mathrm{J}$।"
    K = r"$\mathrm{cm}$ কে $\mathrm{m}$ করো আগে। প্রসারণ দ্বিগুণ হলে কাজ চারগুণ।"
    return locals()
@kind(P_, "মহাকর্ষ")
def g_height(r):
    k = r.choice([F(1, 2), 1, F(3, 2), 2, 3, 4, 5, F(1, 3), F(1, 4), F(2, 3), F(3, 4), F(5, 2), 6, 7, 9]); x = 1/(1+F(k))**2; A = fr(x); W = [fr(1/(1+F(k))), fr(1/F(k)**2) if k != 1 else fr(1, 3), fr(1/(1+F(k)**2)), fr(1-x)]; V = lambda: float(x) and near(float(x), (1/(1+float(k)))**2); w = r.choice(["অভিকর্ষজ ত্বরণ ভূপৃষ্ঠের", "বস্তুর ওজন ভূপৃষ্ঠের ওজনের", "মহাকর্ষ প্রাবল্য ভূপৃষ্ঠের"])
    Q = r"ভূপৃষ্ঠ থেকে পৃথিবীর ব্যাসার্ধের $«fr(k)»$ গুণ উচ্চতায় «w» কত অংশ?"
    S = r"কেন্দ্র থেকে দূরত্ব $R + «fr(k)»R = «fr(1+F(k))»R$। $g \propto \dfrac{1}{r^2}$, তাই অনুপাত $\dfrac{1}{\left(«fr(1+F(k))»\right)^2} = «A»$।"
    K = r"উচ্চতা নয়, কেন্দ্র থেকে দূরত্ব ধরো: সবসময় $1$ যোগ করে তারপর বর্গ।"
    return locals()
@kind(P_, "মহাকর্ষ")
def planet_g(r):
    a, b = r.choice([(2, 1), (4, 2), (1, 2), (3, 2), (9, 3), (8, 2), (5, 2), (6, 3), (1, 3), (18, 3), (16, 2), (12, 4), (2, 4), (3, 4), (10, 2), (4, 3), (8, 4), (50, 5), (25, 5), (7, 2)]); x = a/b**2*g; A = sig(x); W = [a/b*g, a*b*g, b**2/a*g, g]; U = "m/s^2"
    Q = r"একটি গ্রহের ভর পৃথিবীর $«a»$ গুণ এবং ব্যাসার্ধ $«b»$ গুণ। গ্রহটির পৃষ্ঠে অভিকর্ষজ ত্বরণ কত? (পৃথিবীতে $9.8\ \mathrm{m/s^2}$)"
    S = r"$g = \dfrac{GM}{R^2}$, তাই $g' = \dfrac{«a»}{«b»^2} \times 9.8 «eq(x)»\ \mathrm{m/s^2}$।"
    K = r"ভরের অনুপাত উপরে, ব্যাসার্ধের অনুপাতের বর্গ নিচে।"
    return locals()
@kind(P_, "মহাকর্ষ")
def kepler(r):
    k = r.choice([4, 9, 16, 25, 36, 49, 64, 81, 100]); t = r.choice([1, 2, 3, 5, 10]); c_ = round(k**1.5); A = c_*t; W = [k*t, k*k*t, int(k**.5)*t, c_*t*2]; U = "বছর"; z = "বছর"
    Q = r"সূর্য থেকে একটি গ্রহের পর্যায়কাল $«t»$ বছর। আরেকটি গ্রহের দূরত্ব এর $«k»$ গুণ হলে দ্বিতীয়টির পর্যায়কাল কত?"
    S = r"কেপলারের তৃতীয় সূত্র $T^2 \propto r^3$। তাই $T = «t» \times \sqrt{«k»^3} = «A»$ বছর।"
    K = r"দূরত্বের বর্গমূল নাও, তারপর ঘন করো: $\sqrt{«k»} = «int(k**.5)»$, $«int(k**.5)»^3 = «c_»$।"
    return locals()
@kind(P_, "স্থিতিস্থাপকতা")
def young(r):
    f, L, ar, dl = R(r, 50, 1000, 50), r.choice([1, 2, 3, 4, 5]), r.choice([1, 2, 4, 5]), r.choice([0.5, 1, 2, 2.5, 4]); x = f*L/(ar*1e-6*dl*1e-3); A = sig(x); W = [x/10, x*10, x/L if L > 1 else x*2, x*ar**2 if ar > 1 else x/2]; U = "N/m^2"
    Q = r"$«L»\ \mathrm{m}$ লম্বা ও $«ar»\ \mathrm{mm^2}$ প্রস্থচ্ছেদের একটি তারে $«f»\ \mathrm{N}$ বল দিলে $«dl»\ \mathrm{mm}$ বাড়ে। ইয়ং গুণাঙ্ক কত?"
    S = r"$Y = \dfrac{FL}{A\,l} = \dfrac{«f» \times «L»}{«ar» \times 10^{-6} \times «dl» \times 10^{-3}} «eq(x)»\ \mathrm{N/m^2}$।"
    K = r"$\mathrm{mm^2}$ মানে $10^{-6}$, $\mathrm{mm}$ মানে $10^{-3}$; হরে মোট $10^{-9}$, তাই উপরে $10^9$।"
    return locals()
@kind(P_, "সরল ছন্দিত গতি")
def shm_spring(r):
    m, k = r.choice([0.1, 0.2, 0.25, 0.4, 0.5, 1, 2, 4, 5]), R(r, 10, 400, 10); x = 2*math.pi*math.sqrt(m/k); A = sig(x); W = [2*math.pi*math.sqrt(k/m), math.sqrt(m/k), x/2, 2*math.pi*m/k]; U = "s"
    Q = r"$«k»\ \mathrm{N/m}$ স্প্রিং ধ্রুবকের স্প্রিং থেকে $«m»\ \mathrm{kg}$ ভর ঝুলিয়ে দুলালে দোলনকাল কত?"
    S = r"$T = 2\pi\sqrt{\dfrac{m}{k}} = 2\pi \times \sqrt{\dfrac{«m»}{«k»}} «eq(x)»\ \mathrm{s}$।"
    K = r"ভর চারগুণ হলে $T$ দ্বিগুণ। এখানে $g$ নেই, তাই চাঁদেও একই দোলনকাল।"
    return locals()
@kind(P_, "সরল ছন্দিত গতি")
def shm_vmax(r):
    a, w = R(r, 2, 50), R(r, 2, 20); k = r.random() < .5; x = a/100*w*(w if k else 1); A = sig(x); nm, e, u_ = ("ত্বরণ", "^2", "m/s^2") if k else ("বেগ", "", "m/s"); U = u_; W = [a/100*w*(1 if k else w), a*w, a/100/w, x/2]; z = r"a = \omega^2A = «w»^2 \times «n(a/100)»" if k else r"v = \omega A = «w» \times «n(a/100)»"
    Q = r"$«a»\ \mathrm{cm}$ বিস্তারের সরল ছন্দিত গতিতে কৌণিক কম্পাঙ্ক $«w»\ \mathrm{rad/s}$ হলে সর্বোচ্চ «nm» কত?"
    S = r"সর্বোচ্চ «nm» $" + z + r" «eq(x)»\ \mathrm{«U»}$।"
    K = r"মাঝখানে বেগ সর্বোচ্চ $\omega A$, প্রান্তে ত্বরণ সর্বোচ্চ $\omega^2A$। একটায় একবার $\omega$, অন্যটায় দুবার।"
    return locals()
@kind(P_, "সরল দোলক")
def pend_T(r):
    L = r.choice([0.25, 0.4, 0.5, 0.6, 0.8, 0.9, 1, 1.2, 1.5, 1.6, 2, 2.25, 2.5, 3, 4]); x = 2*math.pi*math.sqrt(L/g); A = sig(x); W = [x/2, 2*math.pi*math.sqrt(g/L), 2*math.pi*L/g, x*2]; U = "s"
    Q = r"$«L»\ \mathrm{m}$ কার্যকর দৈর্ঘ্যের সরল দোলকের দোলনকাল কত? $(g = 9.8\ \mathrm{m/s^2})$"
    S = r"$T = 2\pi\sqrt{\dfrac{L}{g}} = 2\pi \times \sqrt{\dfrac{«L»}{9.8}} «eq(x)»\ \mathrm{s}$।"
    K = r"$T \approx 2\sqrt{L}$, কারণ $\pi^2$ আর $g$ প্রায় সমান। মুখে মুখে কাছাকাছি উত্তর পেয়ে যাবে।"
    return locals()
@kind(P_, "সরল দোলক")
def pend_ratio(r):
    k = r.choice([2, 3, 4, 5, 6, 9, 16, 25, 36, 49, 64, 81, 100]); up = r.random() < .5; A = rt(k); W = [f"{k}", f"{k*k}", rf"\dfrac{{1}}{{{rt(k)}}}"]; V = k > 0
    if k == 1: return
    Q = (r"একটি সরল দোলকের কার্যকর দৈর্ঘ্য $«k»$ গুণ করলে দোলনকাল কত গুণ হবে?" if up else r"কোনো গ্রহে অভিকর্ষজ ত্বরণ পৃথিবীর $«fr(1,k)»$ অংশ হলে সেখানে সরল দোলকের দোলনকাল কত গুণ হবে?")
    S = r"$T = 2\pi\sqrt{\dfrac{L}{g}}$, অর্থাৎ " + (r"$T \propto \sqrt{L}$" if up else r"$T \propto \dfrac{1}{\sqrt{g}}$") + r"। তাই দোলনকাল $\sqrt{«k»}$ গুণ, মানে $«A»$ গুণ।"
    K = r"দোলনকালের সব অনুপাতই বর্গমূলে: $L$ উপরে, $g$ নিচে। ভরের কোনো ভূমিকা নেই।"
    return locals()
@kind(P_, "পৃষ্ঠটান")
def drop_energy(r):
    T, ra = r.choice([0.072, 0.07, 0.073, 0.465, 0.03]), R(r, 1, 20); soap = r.random() < .5; k = 8 if soap else 4; x = k*math.pi*(ra*1e-3)**2*T; A = sig(x); W = [x/2 if soap else x*2, x/4, x*10, x/10]; U = "J"; nm, why = ("সাবান বুদবুদ", "বুদবুদের ভেতরে-বাইরে দুটি পৃষ্ঠ, তাই ক্ষেত্রফল $8\\pi r^2$") if soap else ("তরলের ফোঁটা", "ফোঁটার একটিই পৃষ্ঠ, তাই ক্ষেত্রফল $4\\pi r^2$")
    Q = r"$«ra»\ \mathrm{mm}$ ব্যাসার্ধের একটি «nm» তৈরি করতে কত কাজ করতে হবে? পৃষ্ঠটান $«T»\ \mathrm{N/m}$।"
    S = r"«why»। $W = «k» \times \pi \times («ra» \times 10^{-3})^2 \times «T» «eq(x)»\ \mathrm{J}$।"
    K = r"ফোঁটায় $4\pi r^2T$, বুদবুদে $8\pi r^2T$। বুদবুদের দুই দেয়াল, এটাই ফাঁদ।"
    return locals()
@kind(P_, "গ্যাসের সূত্র", "ssc")
def boyle(r):
    p, v, k = r.choice([1, 1.5, 2, 2.5, 3, 4]), R(r, 2, 60, 2), r.choice([2, 2.5, 4, 5, 0.5, 0.8]); q = round(p*k, 3); x = p*v/q; A = sig(x); W = [q*v/p, v*k, v, x*2]; U = "L"
    Q = r"স্থির তাপমাত্রায় $«p»\ \mathrm{atm}$ চাপে একটি গ্যাসের আয়তন $«v»\ \mathrm{L}$। চাপ $«q»\ \mathrm{atm}$ করলে আয়তন কত হবে?"
    S = r"বয়েলের সূত্র $P_1V_1 = P_2V_2$। তাই $V_2 = \dfrac{«p» \times «v»}{«q»} «eq(x)»\ \mathrm{L}$।"
    K = r"চাপ যত গুণ, আয়তন তত ভাগ। উত্তর বাড়বে না কমবে আগে ভেবে নিলে অর্ধেক option বাদ।"
    return locals()
@kind(P_, "গ্যাসের সূত্র")
def combined(r):
    t1, t2, p1, p2, v = r.choice([7, 17, 27, 37, 47]), r.choice([57, 77, 87, 97, 127, 177, 227]), 1, r.choice([0.5, 2, 2.5, 1.5]), R(r, 2, 40, 2); a, b = t1+273, t2+273; x = p1*v*b/(a*p2); A = sig(x); W = [v*t2/(t1*p2), v*b*p2/a, v*a/(b*p2), x*2]; U = "L"
    Q = r"$«t1»^\circ\mathrm{C}$ তাপমাত্রা ও $1\ \mathrm{atm}$ চাপে একটি গ্যাসের আয়তন $«v»\ \mathrm{L}$। $«t2»^\circ\mathrm{C}$ ও $«p2»\ \mathrm{atm}$ এ আয়তন কত?"
    S = r"$\dfrac{P_1V_1}{T_1} = \dfrac{P_2V_2}{T_2}$, তাপমাত্রা $«a»\ \mathrm{K}$ ও $«b»\ \mathrm{K}$। $V_2 = \dfrac{1 \times «v» \times «b»}{«a» \times «p2»} «eq(x)»\ \mathrm{L}$।"
    K = r"সেলসিয়াসে হিসাব করলে ভুল option টাই মিলে যাবে। আগে $273$ যোগ করো।"
    return locals()
@kind(P_, "গ্যাসের গতিতত্ত্ব")
def rms(r):
    nm, M = r.choice([("অক্সিজেন", 32), ("নাইট্রোজেন", 28), ("হাইড্রোজেন", 2), ("হিলিয়াম", 4), ("কার্বন ডাইঅক্সাইড", 44), ("মিথেন", 16), ("নিয়ন", 20)]); t = r.choice([0, 7, 17, 27, 37, 47, 77, 100, 127, 227]); T = t+273; x = math.sqrt(3*8.314*T/(M/1000)); A = sig(x); W = [math.sqrt(3*8.314*T/M), math.sqrt(2*8.314*T/(M/1000)), x/2, math.sqrt(3*8.314*max(t, 5)/(M/1000))]; U = "m/s"
    Q = r"$«t»^\circ\mathrm{C}$ তাপমাত্রায় «nm» অণুর মূল গড় বর্গবেগ কত? $(M = «M»\ \mathrm{g/mol},\ R = 8.314\ \mathrm{J\,mol^{-1}K^{-1}})$"
    S = r"$c = \sqrt{\dfrac{3RT}{M}} = \sqrt{\dfrac{3 \times 8.314 \times «T»}{«n(M/1000)»}} «eq(x)»\ \mathrm{m/s}$।"
    K = r"মোলার ভর $\mathrm{kg}$ এ নিতেই হবে। হালকা গ্যাসের বেগ বেশি, তাই হাইড্রোজেন সবার আগে।"
    return locals()
@kind(P_, "তাপগতিবিদ্যা")
def carnot(r):
    a, b = R(r, 350, 1000, 10), R(r, 250, 400, 10)
    if a-b < 40: return
    x = (1-b/a)*100; A = sig(x); W = [b/a*100, (a-b)/b*100, x/2, 100-x/2]; U = "\\%"
    Q = r"একটি কার্নো ইঞ্জিন $«a»\ \mathrm{K}$ ও $«b»\ \mathrm{K}$ তাপমাত্রার মধ্যে কাজ করে। এর দক্ষতা কত?"
    S = r"$\eta = \left(1 - \dfrac{T_2}{T_1}\right) \times 100\% = \left(1 - \dfrac{«b»}{«a»}\right) \times 100 «eq(x)»\%$।".replace("100\\% = ", "100\\%$। অর্থাৎ $\\eta = ")
    K = r"দক্ষতা $= \dfrac{T_1 - T_2}{T_1}$: বিয়োগফলকে সবসময় বড়টা (উৎস) দিয়ে ভাগ।"
    return locals()
@kind(P_, "তাপগতিবিদ্যা")
def first_law(r):
    q, w = R(r, 100, 1500, 50), R(r, 50, 900, 50); by = r.random() < .5
    if q <= w: return
    A = q-w if by else q+w; W = [q+w if by else q-w, q, w, 2*q-w]; U = "J"; z = ("গ্যাসটি", "করলে", "-") if by else ("গ্যাসটির উপর", "করা হলে", "+")
    Q = r"একটি গ্যাসে $«q»\ \mathrm{J}$ তাপ দেওয়ার সময় «z[0]» $«w»\ \mathrm{J}$ কাজ «z[1]» অভ্যন্তরীণ শক্তির পরিবর্তন কত?"
    S = r"প্রথম সূত্র $\Delta U = Q - W$, যেখানে $W$ গ্যাসের করা কাজ। তাই $\Delta U = «q» «z[2]» «w» = «A»\ \mathrm{J}$।"
    K = r"গ্যাস নিজে কাজ করলে শক্তি খরচ (বিয়োগ), গ্যাসের উপর কাজ করলে জমা (যোগ)।"
    return locals()
@kind(P_, "তাপগতিবিদ্যা")
def entropy(r):
    m, k = r.choice([1, 2, 3, 5, 10, 20, 50, 100]), r.random() < .5; L, T, nm = (3.36e5, 273, r"$0^\circ\mathrm{C}$ তাপমাত্রার বরফকে একই তাপমাত্রার পানিতে") if k else (2.26e6, 373, r"$100^\circ\mathrm{C}$ তাপমাত্রার পানিকে একই তাপমাত্রার বাষ্পে"); x = m/1000*L/T; A = sig(x); W = [x*1000, m/1000*L, x/2, x*T/100 if T != 100 else x*3]; U = "J/K"; lt = "3.36 \\times 10^5" if k else "2.26 \\times 10^6"
    Q = r"$«m»\ \mathrm{g}$ " + nm + r" পরিণত করলে এনট্রপি কত বাড়ে? (সুপ্ততাপ $«lt»\ \mathrm{J/kg}$)"
    S = r"$\Delta S = \dfrac{mL}{T} = \dfrac{«n(m/1000)» \times «lt»}{«T»} «eq(x)»\ \mathrm{J/K}$।"
    K = r"তাপমাত্রা না বদলালে $\Delta S = \dfrac{Q}{T}$, $T$ অবশ্যই কেলভিনে।"
    return locals()
@kind(P_, "তাপ", "ssc")
def heat(r):
    nm, c_ = r.choice([("পানি", 4200), ("অ্যালুমিনিয়াম", 900), ("তামা", 400), ("লোহা", 450), ("সিসা", 130), ("রুপা", 230)]); m, d = r.choice([0.2, 0.25, 0.5, 1, 2, 3, 5]), R(r, 5, 80, 5); t = R(r, 10, 30); x = m*c_*d; A = sig(x, 4); D = 4; W = [m*c_*(d+t), c_*d, x/2, x*4.2]; U = "J"
    Q = r"$«m»\ \mathrm{kg}$ «nm» এর তাপমাত্রা $«t»^\circ\mathrm{C}$ থেকে $«t+d»^\circ\mathrm{C}$ করতে কত তাপ লাগবে? (আপেক্ষিক তাপ $«c_»\ \mathrm{J\,kg^{-1}K^{-1}}$)"
    S = r"$Q = ms\Delta\theta = «m» \times «c_» \times («t+d» - «t») «eq(x,4)»\ \mathrm{J}$।"
    K = r"শুধু তাপমাত্রার পার্থক্য লাগে; পার্থক্য সেলসিয়াস আর কেলভিনে একই, তাই $273$ যোগ করতে হয় না।"
    return locals()
@kind(P_, "তরঙ্গ", "ssc")
def wave(r):
    f, l = r.choice([50, 100, 170, 200, 250, 256, 320, 340, 400, 500, 512, 660]), r.choice([0.2, 0.25, 0.5, 0.64, 0.68, 1, 1.5, 2, 3, 0.8]); x = f*l; A = sig(x, 4); D = 4; W = [f/l, l/f, x/2, f+l]; U = "m/s"
    Q = r"একটি তরঙ্গের কম্পাঙ্ক $«f»\ \mathrm{Hz}$ এবং তরঙ্গদৈর্ঘ্য $«l»\ \mathrm{m}$ হলে তরঙ্গবেগ কত?"
    S = r"$v = f\lambda = «f» \times «l» «eq(x,4)»\ \mathrm{m/s}$।"
    K = r"এক সেকেন্ডে $f$ টা ঢেউ, প্রতিটা $\lambda$ লম্বা। গুণ করলেই এক সেকেন্ডের দূরত্ব।"
    return locals()
@kind(P_, "তরঙ্গ")
def wave_eq(r):
    a, w, k = R(r, 2, 12), R(r, 10, 200, 10), r.choice([2, 4, 5, 8, 10, 20]); x = w/k; A = sig(x); W = [k/w, w*k, a*w, x*2]; U = "m/s"
    Q = r"$y = «a»\sin(«w»t - «k»x)$ একটি অগ্রগামী তরঙ্গের সমীকরণ, রাশিগুলো SI এককে। তরঙ্গের বেগ কত?"
    S = r"$y = A\sin(\omega t - kx)$ এর সাথে মিলিয়ে $\omega = «w»$, $k = «k»$। $v = \dfrac{\omega}{k} = \dfrac{«w»}{«k»} «eq(x)»\ \mathrm{m/s}$।"
    K = r"তরঙ্গবেগ = $t$ এর সহগ ÷ $x$ এর সহগ। বিস্তার $«a»$ শুধু বিভ্রান্ত করতে দেওয়া।"
    return locals()
@kind(P_, "শব্দ", "ssc")
def echo(r):
    v, t = r.choice([330, 332, 340, 344, 350]), r.choice([0.2, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4]); x = v*t/2; A = sig(x, 4); D = 4; W = [v*t, v/t, v*t/4, v*2/t]; U = "m"
    Q = r"পাহাড়ের সামনে শব্দ করার $«t»\ \mathrm{s}$ পর প্রতিধ্বনি শোনা গেল। শব্দের বেগ $«v»\ \mathrm{m/s}$ হলে পাহাড় কত দূরে?"
    S = r"শব্দ গিয়ে আবার ফিরে আসে, তাই $2d = vt$। $d = \dfrac{«v» \times «t»}{2} «eq(x,4)»\ \mathrm{m}$।"
    K = r"প্রতিধ্বনি মানেই যাওয়া-আসা, শেষে $2$ দিয়ে ভাগ।"
    return locals()
@kind(P_, "শব্দ")
def doppler(r):
    f, v, vs = R(r, 300, 1000, 50), 340, r.choice([10, 17, 20, 34, 40, 30]); to = r.random() < .5; x = f*v/(v-vs if to else v+vs); A = sig(x); W = [f*v/(v+vs if to else v-vs), f*(v+vs)/v if to else f*(v-vs)/v, f]; U = "Hz"; z, e = ("স্থির শ্রোতার দিকে এগিয়ে আসছে", "-") if to else ("স্থির শ্রোতা থেকে দূরে সরে যাচ্ছে", "+")
    if abs(sig(W[1])-A) < 2: W[1] = x*1.3
    Q = r"$«f»\ \mathrm{Hz}$ কম্পাঙ্কের সাইরেন বাজিয়ে একটি গাড়ি $«vs»\ \mathrm{m/s}$ বেগে «z»। শব্দের বেগ $340\ \mathrm{m/s}$ হলে শ্রোতা কত কম্পাঙ্ক শুনবেন?"
    S = r"$f' = \dfrac{v}{v «e» v_s}f = \dfrac{340}{340 «e» «vs»} \times «f» «eq(x)»\ \mathrm{Hz}$।"
    K = r"কাছে এলে তীক্ষ্ণ (কম্পাঙ্ক বাড়ে), দূরে গেলে মোটা (কমে)। হরের চিহ্ন সেই মতো বসাও।"
    return locals()
@kind(P_, "শব্দ")
def intensity(r):
    k = r.choice([2, 4, 5, 10, 20, 50, 100, 200, 500, 1000, 10000, 3, 8, 40, 25]); x = 10*math.log10(k); A = sig(x); W = [math.log10(k), 20*math.log10(k), 5*math.log10(k), float(k)]; U = "dB"
    Q = r"শব্দের তীব্রতা $«k»$ গুণ হলে তীব্রতা লেভেল কত ডেসিবেল বাড়ে?"
    S = r"$\Delta\beta = 10\log_{10}\dfrac{I_2}{I_1} = 10 \times \log_{10} «k» «eq(x)»\ \mathrm{dB}$।"
    K = r"দ্বিগুণে $3\ \mathrm{dB}$, দশগুণে $10\ \mathrm{dB}$, একশ গুণে $20\ \mathrm{dB}$। বাকিগুলো এখান থেকেই যোগ করে পাওয়া যায়।"
    return locals()
@kind(P_, "স্থির তড়িৎ")
def coulomb(r):
    a, b, d = R(r, 1, 12), R(r, 1, 12), r.choice([0.1, 0.2, 0.3, 0.5, 1, 2, 3]); x = 9e9*a*b*1e-12/d**2; A = sig(x); W = [9e9*a*b*1e-12/d if d != 1 else x*10, x/2, x*9, x/10]; U = "N"
    Q = r"বায়ুতে $«d»\ \mathrm{m}$ দূরে রাখা $«a»\ \mu\mathrm{C}$ ও $«b»\ \mu\mathrm{C}$ আধানের মধ্যে বল কত?"
    S = r"$F = \dfrac{1}{4\pi\epsilon_0}\dfrac{q_1q_2}{r^2} = \dfrac{9 \times 10^9 \times «a» \times 10^{-6} \times «b» \times 10^{-6}}{«d»^2} «eq(x)»\ \mathrm{N}$।"
    K = r"$9 \times 10^9 \times 10^{-12}$ মানে $9 \times 10^{-3}$। তাই $F$ এর জন্য শুধু $0.009 \times q_1q_2 \div r^2$ ($\mu\mathrm{C}$ এ)।"
    return locals()
@kind(P_, "স্থির তড়িৎ")
def cap_energy(r):
    c_, v = r.choice([2, 4, 5, 8, 10, 20, 25, 50, 100]), R(r, 20, 400, 20); x = c_*1e-6*v*v/2; A = sig(x); W = [x*2, c_*1e-6*v, c_*1e-6*v/2, x*10]; U = "J"
    Q = r"$«c_»\ \mu\mathrm{F}$ ধারকত্বের একটি ধারককে $«v»\ \mathrm{V}$ বিভবে আহিত করলে সঞ্চিত শক্তি কত?"
    S = r"$E = \dfrac{1}{2}CV^2 = \dfrac{1}{2} \times «c_» \times 10^{-6} \times «v»^2 «eq(x)»\ \mathrm{J}$।"
    K = r"বিভব দ্বিগুণ করলে শক্তি চারগুণ। $\mu$ মানে $10^{-6}$ বসাতে ভুলো না।"
    return locals()
@kind(P_, "স্থির তড়িৎ")
def cap_comb(r):
    a, b = R(r, 2, 30), R(r, 2, 30); se = r.random() < .6; v = F(a*b, a+b) if se else F(a+b)
    if 20 % v.denominator: return
    A = v; W = [F(a+b) if se else F(a*b, a+b), F(a+b, 2), F(a*b), v*2]; U = "\\mu F"; z = "শ্রেণিতে" if se else "সমান্তরালে"
    W = [w for w in W if 1000 % F(w).denominator == 0]
    Q = r"$«a»\ \mu\mathrm{F}$ ও $«b»\ \mu\mathrm{F}$ ধারক দুটি «z» যুক্ত করলে তুল্য ধারকত্ব কত?"
    S = (r"শ্রেণিতে $C = \dfrac{C_1C_2}{C_1 + C_2} = \dfrac{«a» \times «b»}{«a» + «b»} = «v»\ \mu\mathrm{F}$।" if se else r"সমান্তরালে $C = C_1 + C_2 = «a» + «b» = «v»\ \mu\mathrm{F}$।")
    K = r"ধারকের নিয়ম রোধের ঠিক উল্টো: সমান্তরালে যোগ, শ্রেণিতে গুণ ÷ যোগ।"
    return locals()
@kind(P_, "চলতড়িৎ", "ssc")
def res_comb(r):
    a, b = R(r, 2, 60), R(r, 2, 60); v = F(a*b, a+b)
    if 20 % v.denominator: return
    A = v; W = [F(a+b), F(a+b, 2), F(abs(a-b)) if a != b else v/2, v*2]; U = "\\Omega"
    Q = r"$«a»\ \Omega$ ও $«b»\ \Omega$ রোধ দুটি সমান্তরালে যুক্ত। তুল্য রোধ কত?"
    S = r"$R = \dfrac{R_1R_2}{R_1 + R_2} = \dfrac{«a» \times «b»}{«a» + «b»} = «v»\ \Omega$।"
    K = r"সমান্তরালে তুল্য রোধ সবসময় ছোটটার চেয়েও ছোট, তাই বড় option গুলো আগে বাদ।"
    return locals()
@kind(P_, "চলতড়িৎ", "ssc")
def emf(r):
    a, ri, i = R(r, 2, 30), r.choice([0.5, 1, 1.5, 2]), r.choice([0.2, 0.25, 0.4, 0.5, 1, 1.5, 2, 3]); E = round(i*(a+ri), 4); A = float(i); W = [E/a, E/ri, E*(a+ri), i*2]; U = "A"
    Q = r"$«E»\ \mathrm{V}$ তড়িচ্চালক বল ও $«ri»\ \Omega$ অভ্যন্তরীণ রোধের কোষের সাথে $«a»\ \Omega$ রোধ যুক্ত করলে প্রবাহ কত?"
    S = r"$I = \dfrac{E}{R + r} = \dfrac{«E»}{«a» + «ri»} = «i»\ \mathrm{A}$।"
    K = r"কোষের ভেতরের রোধও পথের অংশ, হরে দুটোই যোগ হবে।"
    return locals()
@kind(P_, "চলতড়িৎ", "ssc")
def bill(r):
    p, h, d, t = R(r, 40, 2000, 20), R(r, 1, 12), r.choice([7, 15, 30]), r.choice([5, 6, 7, 8, 10]); x = p*h*d/1000; c_ = x*t; A = sig(c_, 4); D = 4; W = [x, c_*10, c_/2, p*h*t/1000]; U = "টাকা"
    Q = r"$«p»\ \mathrm{W}$ এর একটি যন্ত্র দিনে $«h»$ ঘণ্টা করে $«d»$ দিন চলল। প্রতি ইউনিট $«t»$ টাকা হলে বিল কত?"
    S = r"ইউনিট $= \dfrac{«p» \times «h» \times «d»}{1000} «eq(x,5)»$। বিল $= \dfrac{«p» \times «h» \times «d»}{1000} \times «t» «eq(c_,4)»$ টাকা।"
    K = r"ওয়াট × ঘণ্টা ÷ $1000$ = ইউনিট (kWh)। বিল শুধু ইউনিট × দর।"
    return locals()
@kind(P_, "চলতড়িৎ")
def wire_stretch(r):
    k, R0 = r.choice([2, 3, 4, 5, 6, 10]), R(r, 2, 50); A = R0*k*k; W = [R0*k, R0, R0*k**3, R0*k*k//2]; U = "\\Omega"
    Q = r"$«R0»\ \Omega$ রোধের একটি তারকে টেনে $«k»$ গুণ লম্বা করা হলো। নতুন রোধ কত?"
    S = r"আয়তন ঠিক থাকে, তাই দৈর্ঘ্য $«k»$ গুণ হলে প্রস্থচ্ছেদ $«k»$ ভাগের এক ভাগ। $R = \rho\dfrac{L}{A}$ হওয়ায় নতুন রোধ $«R0» \times «k»^2 = «A»\ \Omega$।"
    K = r"টেনে লম্বা করলে রোধ $n^2$ গুণ; কেটে জোড়া দিয়ে লম্বা করলে $n$ গুণ।"
    return locals()
@kind(P_, "চলতড়িৎ")
def power_r(r):
    V0, p, v = 220, r.choice([40, 60, 100, 200, 500, 1000]), r.choice([110, 200, 180, 55, 160, 132]); x = p*(v/V0)**2; A = sig(x); W = [p*v/V0, p, x/2, x*2]; U = "W"
    Q = r"$220\ \mathrm{V}, «p»\ \mathrm{W}$ লেখা একটি বাতি $«v»\ \mathrm{V}$ লাইনে জ্বালালে কত ক্ষমতা খরচ করবে?"
    S = r"রোধ একই থাকলে $P \propto V^2$। তাই $P' = «p» \times \left(\dfrac{«v»}{220}\right)^2 «eq(x)»\ \mathrm{W}$।"
    K = r"ভোল্টেজ অর্ধেক হলে ক্ষমতা চার ভাগের এক ভাগ, অর্ধেক নয়।"
    return locals()
@kind(P_, "চৌম্বক ক্ষেত্র")
def b_wire(r):
    i, d = R(r, 1, 40), r.choice([1, 2, 4, 5, 8, 10, 20, 25, 50]); x = 2e-7*i/(d/100); A = sig(x); W = [x/2, 2*math.pi*1e-7*i/(d/100), x*10, x/10]; U = "T"
    Q = r"দীর্ঘ সোজা তারে $«i»\ \mathrm{A}$ প্রবাহ চললে $«d»\ \mathrm{cm}$ দূরে চৌম্বক ক্ষেত্রের মান কত? $(\mu_0 = 4\pi \times 10^{-7}\ \mathrm{T\,m/A})$"
    S = r"$B = \dfrac{\mu_0I}{2\pi r} = \dfrac{2 \times 10^{-7} \times «i»}{«n(d/100)»} «eq(x)»\ \mathrm{T}$।"
    K = r"$\dfrac{\mu_0}{2\pi} = 2 \times 10^{-7}$ মনে রাখো; বৃত্তাকার কুণ্ডলী হলে $\dfrac{\mu_0I}{2r}$, তখন $\pi$ থাকে।".replace(r"\dfrac{\mu_0}{2\pi} = 2", r"\dfrac{\mu_0}{2\pi}$ এর মান $2")
    return locals()
@kind(P_, "চৌম্বক ক্ষেত্র")
def lorentz(r):
    q, v, B = r.choice([1.6, 3.2]), R(r, 1, 9), r.choice([0.1, 0.2, 0.5, 1, 1.5, 2]); e = r.choice([5, 6, 7]); x = q*1e-19*v*10**e*B; A = sig(x); W = [x*10, x/2, x/10, x*3]; U = "N"; nm = "প্রোটন" if q == 1.6 else "আলফা কণা"
    Q = r"একটি «nm» $«v» \times 10^{«e»}\ \mathrm{m/s}$ বেগে $«B»\ \mathrm{T}$ চৌম্বক ক্ষেত্রে লম্বভাবে ঢুকলে তার উপর বল কত?"
    S = r"আধান $«q» \times 10^{-19}\ \mathrm{C}$। $F = qvB = «q» \times 10^{-19} \times «v» \times 10^{«e»} \times «B» «eq(x)»\ \mathrm{N}$।"
    K = r"লম্বভাবে ঢুকলে বল সর্বোচ্চ, ক্ষেত্রের সমান্তরালে চললে শূন্য। আলফা কণার আধান প্রোটনের দ্বিগুণ।"
    return locals()
@kind(P_, "তড়িৎচুম্বকীয় আবেশ")
def induced(r):
    N, a, b, t = R(r, 50, 500, 50), r.choice([2, 4, 5, 6, 8]), r.choice([0, 1, 2, 3]), r.choice([0.1, 0.2, 0.25, 0.5])
    if a <= b: return
    x = N*(a-b)*1e-3/t; A = sig(x); W = [(a-b)*1e-3/t, N*(a+b)*1e-3/t if b else x*2, N*(a-b)*1e-3*t, x/2]; U = "V"
    Q = r"$«N»$ পাকের একটি কুণ্ডলীতে চৌম্বক ফ্লাক্স $«t»\ \mathrm{s}$ এ $«a» \times 10^{-3}\ \mathrm{Wb}$ থেকে $«b» \times 10^{-3}\ \mathrm{Wb}$ হলো। আবিষ্ট তড়িচ্চালক বল কত?"
    if b == 0: Q = Q.replace(r"$«b» \times 10^{-3}\ \mathrm{Wb}$ হলো", "শূন্য হলো")
    S = r"ফ্যারাডের সূত্র $E = N\dfrac{\Delta\phi}{\Delta t} = «N» \times \dfrac{(«a» - «b») \times 10^{-3}}{«t»} «eq(x)»\ \mathrm{V}$।"
    K = r"মোট ফ্লাক্স নয়, ফ্লাক্সের পরিবর্তনের হার লাগে; আর পাকসংখ্যা দিয়ে গুণ।"
    return locals()
@kind(P_, "পরিবর্তী প্রবাহ")
def transformer(r):
    n1, k, v = R(r, 100, 2000, 100), r.choice([F(1, 2), F(1, 4), F(1, 5), F(1, 10), 2, 3, 5, 10, 20]), r.choice([110, 220, 240, 440]); n2 = n1*k
    if n2 != int(n2): return
    n2 = int(n2); x = F(v)*k; A = x; W = [F(v)/k, F(v), x*2, x/2]; U = "V"
    Q = r"একটি ট্রান্সফর্মারের মুখ্য কুণ্ডলীতে $«n1»$ পাক ও গৌণ কুণ্ডলীতে $«n2»$ পাক। মুখ্যে $«v»\ \mathrm{V}$ দিলে গৌণে কত ভোল্ট পাওয়া যাবে?"
    S = r"$\dfrac{V_s}{V_p} = \dfrac{N_s}{N_p}$, তাই $V_s = «v» \times \dfrac{«n2»}{«n1»} = «x»\ \mathrm{V}$।"
    K = r"পাক যত গুণ, ভোল্টেজ তত গুণ, প্রবাহ তত ভাগ। গৌণে পাক বেশি হলে step-up।"
    return locals()
@kind(P_, "পরিবর্তী প্রবাহ")
def ac_rms(r):
    k = r.choice([10, 20, 50, 100, 141, 200, 220, 230, 240, 282, 300, 311, 325, 400, 440]); w = r.random() < .5; x = k*math.sqrt(2) if w else k/math.sqrt(2); A = sig(x); W = [k/math.sqrt(2) if w else k*math.sqrt(2), k*2.0, k/2, 2*k/math.pi]; U = "V"; a, b = ("কার্যকর (rms)", "শীর্ষ") if w else ("শীর্ষ", "কার্যকর (rms)")
    Q = r"একটি পরিবর্তী ভোল্টেজের «a» মান $«k»\ \mathrm{V}$ হলে «b» মান কত?"
    S = (r"$V_0 = \sqrt{2}\,V_{rms} = \sqrt{2} \times «k» «eq(x)»\ \mathrm{V}$।" if w else r"$V_{rms} = \dfrac{V_0}{\sqrt{2}} = \dfrac{«k»}{\sqrt{2}} «eq(x)»\ \mathrm{V}$।")
    K = r"শীর্ষ মান সবসময় বড়: rms থেকে শীর্ষে যেতে $1.414$ গুণ, উল্টো দিকে $0.707$ গুণ।"
    return locals()
@kind(P_, "পরিবর্তী প্রবাহ")
def impedance(r):
    a, b, h = r.choice([(3, 4, 5), (6, 8, 10), (5, 12, 13), (8, 15, 17), (7, 24, 25), (20, 21, 29)]); k = R(r, 1, 6); x1 = R(r, 2, 30); a, b, h = a*k, b*k, h*k; L = b+x1; A = h; W = [a+b, a+L+x1, a+L, b]; U = "\\Omega"; V = lambda: abs(complex(a, L-x1))
    Q = r"$LCR$ শ্রেণি বর্তনীতে $R = «a»\ \Omega$, $X_L = «L»\ \Omega$ ও $X_C = «x1»\ \Omega$ হলে প্রতিবন্ধকতা কত?"
    S = r"$Z = \sqrt{R^2 + (X_L - X_C)^2} = \sqrt{«a»^2 + («L» - «x1»)^2} = «h»\ \Omega$।"
    K = r"$X_L$ আর $X_C$ একে অপরকে কাটে, বিয়োগফলের সঙ্গে $R$ এর পিথাগোরাস। দুটো সমান হলে অনুনাদ, $Z = R$।"
    return locals()
@kind(P_, "আলোর প্রতিসরণ", "ssc")
def lens(r):
    f, k = r.choice([5, 6, 8, 10, 12, 15, 20, 25, 30, 40]), r.choice([F(3, 2), 2, 3, 4, 5, 6, F(5, 2), F(4, 3), F(5, 4)]); u = f*F(k)
    if u.denominator != 1: return
    v = F(f)*u/(u-f); u = int(u)
    if 20 % v.denominator: return
    A = v; W = [F(f*u, u+f), F(u-f), F(u+f), v*2]; W = [w for w in W if 1000 % w.denominator == 0]; U = "cm"
    Q = r"$«f»\ \mathrm{cm}$ ফোকাস দূরত্বের উত্তল লেন্সের $«u»\ \mathrm{cm}$ সামনে বস্তু রাখলে প্রতিবিম্ব কত দূরে হবে?"
    S = r"$\dfrac{1}{v} + \dfrac{1}{u} = \dfrac{1}{f}$ থেকে $v = \dfrac{uf}{u - f} = \dfrac{«u» \times «f»}{«u» - «f»} = «v»\ \mathrm{cm}$। বিম্বটি বাস্তব ও উল্টো।"
    K = r"$v = \dfrac{uf}{u - f}$ সরাসরি মনে রাখো। $u = 2f$ হলে $v = 2f$, এটা দিয়ে যাচাই করা যায়।"
    return locals()
@kind(P_, "আলোর প্রতিসরণ", "ssc")
def lens_power(r):
    p = r.choice([-5, -4, -2.5, -2, -1.25, -1, -0.5, 0.5, 1, 1.25, 2, 2.5, 4, 5, 8, 10]); f = 100/p; A = float(p); W = [-p, 1/f, p*2, p/2, p*10]; NEG = 1; U = "D"; nm = "উত্তল" if p > 0 else "অবতল"; fx = abs(f)
    Q = r"$«fx»\ \mathrm{cm}$ ফোকাস দূরত্বের «nm» লেন্সের ক্ষমতা কত?"
    S = r"$P = \dfrac{1}{f}$, $f$ মিটারে। «nm» লেন্সে $f$ " + ("ধনাত্মক" if p > 0 else "ঋণাত্মক") + r", তাই $P = \dfrac{100}{«f»} = «A»\ \mathrm{D}$।"
    K = r"$100$ কে সেন্টিমিটারের ফোকাস দূরত্ব দিয়ে ভাগ করো; উত্তলে $+$, অবতলে $-$।"
    return locals()
@kind(P_, "আলোর প্রতিসরণ")
def crit(r):
    nm, mu = r.choice([("পানি", 1.33), ("কাচ", 1.5), ("হীরক", 2.42), ("গ্লিসারিন", 1.47), ("বরফ", 1.31), ("বেনজিন", 1.5), ("ফ্লিন্ট কাচ", 1.62), ("কোয়ার্টজ", 1.54), ("রুবি", 1.77), ("অ্যালকোহল", 1.36), ("তারপিন তেল", 1.48)]); x = math.degrees(math.asin(1/mu)); A = sig(x); W = [90-x, x/2, 60.0, 30.0]; U = "^\\circ"; V = lambda: math.degrees(math.acos(math.sqrt(1-1/mu**2)))
    Q = r"বায়ু সাপেক্ষে «nm» এর প্রতিসরাঙ্ক $«mu»$ হলে সংকট কোণ কত?"
    S = r"$\sin\theta_c = \dfrac{1}{\mu} = \dfrac{1}{«mu»} «eq(1/mu)»$, তাই $\theta_c \approx «A»^\circ$।"
    K = r"প্রতিসরাঙ্ক যত বড়, সংকট কোণ তত ছোট। হীরার কোণ সবচেয়ে ছোট বলেই এত ঝিলিক।"
    return locals()
@kind(P_, "আলোর ব্যতিচার")
def young_fringe(r):
    l, D_, d = r.choice([400, 450, 480, 500, 550, 589, 600, 632, 650, 700]), r.choice([0.5, 1, 1.5, 2]), r.choice([0.1, 0.2, 0.25, 0.4, 0.5, 1]); x = l*1e-9*D_/(d*1e-3)*1000; A = sig(x); W = [x/2, x*2, x*10, l*d/1000/D_]; U = "mm"
    Q = r"ইয়ং-এর দ্বিচিড় পরীক্ষায় আলোর তরঙ্গদৈর্ঘ্য $«l»\ \mathrm{nm}$, চিড় দুটির দূরত্ব $«d»\ \mathrm{mm}$ এবং পর্দা $«D_»\ \mathrm{m}$ দূরে। ডোরার প্রস্থ (ব্যবধান) কত?"
    S = r"$\beta = \dfrac{\lambda D}{d} = \dfrac{«l» \times 10^{-9} \times «D_»}{«d» \times 10^{-3}}\ \mathrm{m}$। মিলিমিটারে $\dfrac{«l» \times 10^{-9} \times «D_»}{«d» \times 10^{-3}} \times 1000 «eq(x)»$।"
    K = r"চিড় কাছাকাছি আনলে ডোরা চওড়া হয়, পর্দা দূরে নিলেও চওড়া হয়।"
    return locals()
@kind(P_, "আধুনিক পদার্থবিজ্ঞান")
def photon(r):
    l = r.choice([200, 250, 300, 310, 350, 400, 450, 500, 550, 589, 600, 620, 650, 700]); x = 1240/l; A = sig(x); W = [l/1240, x*2, x/2, x*1.6]; U = "eV"
    Q = r"$«l»\ \mathrm{nm}$ তরঙ্গদৈর্ঘ্যের ফোটনের শক্তি কত? $(hc = 1240\ \mathrm{eV\,nm})$"
    S = r"$E = \dfrac{hc}{\lambda} = \dfrac{1240}{«l»} «eq(x)»\ \mathrm{eV}$।"
    K = r"$E(\mathrm{eV}) = \dfrac{1240}{\lambda(\mathrm{nm})}$। এটা জানা থাকলে $10^{-34}$ এর ঝামেলাই নেই।"
    return locals()
@kind(P_, "আধুনিক পদার্থবিজ্ঞান")
def photoelectric(r):
    w, e = r.choice([1.9, 2.1, 2.14, 2.28, 2.3, 2.5, 3.2, 4.1, 4.3, 4.5]), r.choice([3, 3.1, 3.5, 4, 4.13, 5, 6, 6.2, 7, 8]); x = round(e-w, 4)
    if x <= .1: return
    A = x; W = [round(e+w, 3), e, w, round(x/2, 3)]; U = "eV"
    Q = r"কার্যাপেক্ষক $«w»\ \mathrm{eV}$ এমন ধাতুতে $«e»\ \mathrm{eV}$ শক্তির ফোটন ফেললে নির্গত ইলেকট্রনের সর্বোচ্চ গতিশক্তি কত?"
    S = r"আইনস্টাইনের সমীকরণ $E_k = h\nu - W_0 = «e» - «w» = «x»\ \mathrm{eV}$।"
    K = r"ফোটনের শক্তি থেকে “বের হওয়ার ভাড়া” (কার্যাপেক্ষক) বাদ দিলে যা থাকে সেটাই গতিশক্তি। নিবৃত্তি বিভবও সংখ্যায় এটাই।"
    return locals()
@kind(P_, "আধুনিক পদার্থবিজ্ঞান")
def debroglie_e(r):
    v = r.choice([25, 50, 54, 64, 81, 100, 121, 144, 150, 200, 225, 400, 500, 625, 900, 1000]); x = 1.227/math.sqrt(v); A = sig(x); W = [1.227/v, x*2, x/2, x*10]; U = "nm"
    Q = r"$«v»\ \mathrm{V}$ বিভব পার্থক্যে ত্বরিত ইলেকট্রনের ডি ব্রগলি তরঙ্গদৈর্ঘ্য কত?"
    S = r"ইলেকট্রনের জন্য $\lambda = \dfrac{1.227}{\sqrt{V}}\ \mathrm{nm}$। তাই $\lambda = \dfrac{1.227}{\sqrt{«v»}} «eq(x)»\ \mathrm{nm}$।"
    K = r"বিভব চারগুণ করলে তরঙ্গদৈর্ঘ্য অর্ধেক। $100\ \mathrm{V}$ এ $0.123\ \mathrm{nm}$ মনে রেখে বাকিগুলো মেলাও।"
    return locals()
@kind(P_, "আপেক্ষিকতা")
def lorentz_f(r):
    a, b, h = r.choice([(3, 4, 5), (4, 3, 5), (5, 12, 13), (12, 5, 13), (8, 15, 17), (15, 8, 17), (7, 24, 25), (24, 7, 25)]); L = R(r, 1, 12)*h; w = r.random() < .5; A = F(L*b, h) if w else F(L*h, b); W = [F(L*h, b) if w else F(L*b, h), F(L*a, h), F(L), F(L*b*b, h*h)]; U = "m" if w else "বছর"
    if 20 % A.denominator: return
    W = [x for x in W if 1000 % x.denominator == 0]
    Q = (r"$«L»\ \mathrm{m}$ লম্বা একটি মহাকাশযান $«fr(a,h)»c$ বেগে চললে ভূমির পর্যবেক্ষক এর দৈর্ঘ্য কত দেখবেন?" if w else r"$«fr(a,h)»c$ বেগে চলা মহাকাশযানের ঘড়িতে $«L»$ বছর কাটলে পৃথিবীতে কত বছর কাটবে?")
    S = r"$\sqrt{1 - \dfrac{v^2}{c^2}} = \sqrt{1 - \left(«fr(a,h)»\right)^2} = «fr(b,h)»$। " + (r"দৈর্ঘ্য কমে: $«L» \times «fr(b,h)» = «A»\ \mathrm{m}$।" if w else r"চলন্ত ঘড়ি ধীর, তাই পৃথিবীতে সময় বেশি: $«L» \div «fr(b,h)» = «A»$ বছর।")
    K = r"দৈর্ঘ্য ছোট হয় (গুণ), সময় লম্বা হয় (ভাগ)। $0.6c$ হলে গুণক $0.8$, $0.8c$ হলে $0.6$।"
    return locals()
@kind(P_, "তেজস্ক্রিয়তা")
def half_life(r):
    T, k, m = r.choice([2, 3, 5, 6, 8, 10, 12, 15, 20, 30]), R(r, 2, 6), r.choice([16, 32, 64, 80, 96, 160, 200, 320, 400, 640, 800]); x = m/2**k; A = sig(x, 4); D = 4; W = [m/(2*k), m/k, m-x, x*2]; U = "g"; z = r.choice(["দিন", "ঘণ্টা", "বছর"])
    Q = r"একটি তেজস্ক্রিয় মৌলের অর্ধায়ু $«T»$ «z»। $«m»\ \mathrm{g}$ মৌলের $«T*k»$ «z» পর কত অবশিষ্ট থাকবে?"
    S = r"অর্ধায়ু পার হয়েছে $\dfrac{«T*k»}{«T»} = «k»$ টি। অবশিষ্ট $\dfrac{«m»}{2^{«k»}} «eq(x,4)»\ \mathrm{g}$।"
    K = r"প্রতি অর্ধায়ুতে অর্ধেক: $«m»$ কে $«k»$ বার $2$ দিয়ে ভাগ করে যাও।"
    return locals()
@kind(P_, "তেজস্ক্রিয়তা")
def decay_const(r):
    T = r.choice([2, 3, 3.8, 4, 5, 6, 8, 10, 12, 14, 15, 20, 24, 25, 28, 30, 50]); w = r.random() < .5; z = r.choice(["day", "h", "year"]); x = .693/T if w else T/.693; A = sig(x); W = [T/.693 if w else .693/T, .693*T, 1/T if w else T/2, x*2]; U = z+"^{-1}" if w else z
    bn = {"day": "দিন", "h": "ঘণ্টা", "year": "বছর"}[z]; nm = "ক্ষয় ধ্রুবক" if w else "গড় আয়ু"
    Q = r"একটি তেজস্ক্রিয় মৌলের অর্ধায়ু $«T»$ «bn» হলে এর «nm» কত?"
    S = (r"$\lambda = \dfrac{0.693}{T_{1/2}} = \dfrac{0.693}{«T»} «eq(x)»\ \mathrm{«U»}$।" if w else r"$\tau = \dfrac{1}{\lambda} = \dfrac{T_{1/2}}{0.693} = \dfrac{«T»}{0.693} «eq(x)»\ \mathrm{«U»}$।")
    K = r"গড় আয়ু সবসময় অর্ধায়ুর চেয়ে বড়, প্রায় $1.44$ গুণ।"
    return locals()
@kind(P_, "নিউক্লিয়ার পদার্থবিজ্ঞান")
def mass_energy(r):
    k = r.choice([0.01, 0.02, 0.03, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.5, 0.0304, 0.1365, 0.215, 0.0186]); x = k*931.5; A = sig(x); W = [k*9e16/1e13, x/2, 931.5/k/1e3, x*1.6]; U = "MeV"
    Q = r"একটি নিউক্লীয় বিক্রিয়ায় ভরত্রুটি $«k»\ \mathrm{u}$ হলে মুক্ত শক্তি কত? $(1\ \mathrm{u} = 931.5\ \mathrm{MeV})$"
    S = r"$E = \Delta m \times 931.5 = «k» \times 931.5 «eq(x)»\ \mathrm{MeV}$।"
    K = r"ভর $\mathrm{u}$ এককে থাকলে $E = mc^2$ করতে যেয়ো না, সোজা $931.5$ দিয়ে গুণ।"
    return locals()
@kind(P_, "পরমাণুর গঠন")
def bohr_e(r):
    a, b = R(r, 1, 5), R(r, 2, 7)
    if a >= b: return
    x = 13.6*(1/a**2-1/b**2); A = sig(x); W = [13.6*(1/a-1/b), 13.6/b**2, 13.6/a**2, 13.6*(1/a**2+1/b**2)]; U = "eV"
    Q = r"হাইড্রোজেন পরমাণুতে ইলেকট্রন $n = «b»$ থেকে $n = «a»$ কক্ষপথে নামলে নির্গত ফোটনের শক্তি কত?"
    S = r"$E = 13.6\left(\dfrac{1}{n_1^2} - \dfrac{1}{n_2^2}\right) = 13.6 \times \left(\dfrac{1}{«a»^2} - \dfrac{1}{«b»^2}\right) «eq(x)»\ \mathrm{eV}$।"
    K = r"শক্তিস্তর $-13.6, -3.4, -1.51, -0.85\ \mathrm{eV}$ মুখস্থ থাকলে শুধু বিয়োগ।"
    return locals()
@kind(P_, "সেমিকন্ডাক্টর")
def transistor(r):
    al = r.choice([.9, .95, .96, .97, .98, .99, .995, .92, .94, .8]); w = r.random() < .5; be = al/(1-al); A = sig(be) if w else al; W = [al/(1+al), 1/al, 1-al, be*2] if w else [1-al, round(al/2, 3), 1/al]
    Q = (r"একটি ট্রানজিস্টরের $\alpha = «al»$ হলে $\beta$ এর মান কত?" if w else r"একটি ট্রানজিস্টরের $\beta = «sig(be,4)»$ হলে $\alpha$ এর মান প্রায় কত?")
    S = (r"$\beta = \dfrac{\alpha}{1 - \alpha} = \dfrac{«al»}{1 - «al»} «eq(be)»$।" if w else r"$\alpha = \dfrac{\beta}{1 + \beta} = \dfrac{«sig(be,4)»}{1 + «sig(be,4)»} \approx «al»$।")
    K = r"$\alpha$ সবসময় $1$ এর একটু কম, $\beta$ অনেক বড় ($20$ থেকে $200$ এর মতো)। উল্টো option সাথে সাথে বাদ।"
    return locals()
@kind(P_, "সেমিকন্ডাক্টর")
def trans_i(r):
    ib, be = R(r, 10, 100, 5), R(r, 40, 200, 10); x = ib*be/1000; A = sig(x, 4); D = 4; W = [ib/be, x*10, x/2, ib*(be+1)/100]; U = "mA"
    Q = r"ট্রানজিস্টরের $\beta = «be»$ এবং ভূমি প্রবাহ $«ib»\ \mu\mathrm{A}$ হলে সংগ্রাহক প্রবাহ কত?"
    S = r"$I_C = \beta I_B = \dfrac{«be» \times «ib»}{1000} «eq(x,4)»\ \mathrm{mA}$।"
    K = r"$\mu\mathrm{A}$ থেকে $\mathrm{mA}$ করতে $1000$ দিয়ে ভাগ।"
    return locals()
@kind(P_, "ভেক্টর")
def resultant(r):
    a, b = R(r, 3, 20), R(r, 3, 20); t = r.choice([60, 90, 120]); v = a*a+b*b+{60: a*b, 90: 0, 120: -a*b}[t]; A = rt(v); W = [rt(a*a+b*b+{60: -1, 90: 1, 120: 1}[t]*a*b), str(a+b), str(abs(a-b)) if a != b else str(a*2)]; U = "N"; V = lambda: near(math.sqrt(v), abs(a+b*complex(math.cos(math.radians(t)), math.sin(math.radians(t)))))
    Q = r"$«a»\ \mathrm{N}$ ও $«b»\ \mathrm{N}$ মানের দুটি বল $«t»^\circ$ কোণে ক্রিয়া করে। লব্ধি কত?"
    S = r"$R = \sqrt{P^2 + Q^2 + 2PQ\cos\alpha}$। ভেতরে $«a»^2 + «b»^2 + 2 \times «a» \times «b» \times \cos «t»^\circ = «v»$। তাই $R = «A»\ \mathrm{N}$।"
    K = r"$60^\circ$ এ $+PQ$, $90^\circ$ এ কিছু নয়, $120^\circ$ এ $-PQ$। সমান দুই বল $120^\circ$ এ থাকলে লব্ধিও তাদের সমান।"
    return locals()
@kind(P_, "ভেক্টর")
def river(r):
    a, b, h = r.choice([(3, 4, 5), (6, 8, 10), (5, 12, 13), (9, 12, 15), (8, 15, 17), (7, 24, 25)]); d = R(r, 1, 12)
    if r.random() < .5: a, b = b, a
    x = F(d*60, b)
    if 10 % x.denominator: return
    A = x; W = [F(d*60, h), F(d*60, a), x*2]; W = [w for w in W if 1000 % w.denominator == 0]; U = "min"
    Q = r"স্রোতের বেগ $«a»\ \mathrm{km/h}$, নৌকার বেগ $«h»\ \mathrm{km/h}$। $«d»\ \mathrm{km}$ চওড়া নদী সোজাসুজি (ন্যূনতম পথে) পার হতে কত সময় লাগবে?"
    S = r"সোজাসুজি পার হতে নৌকার একটি অংশ স্রোত কাটায়। আড়াআড়ি বেগ $\sqrt{«h»^2 - «a»^2} = «b»\ \mathrm{km/h}$। সময় $\dfrac{«d» \times 60}{«b»} = «x»\ \mathrm{min}$।"
    K = r"ন্যূনতম পথে $\sqrt{v^2 - u^2}$ লাগে, ন্যূনতম সময়ে শুধু $v$। প্রশ্নে কোনটা চেয়েছে আগে দেখো।"
    return locals()
