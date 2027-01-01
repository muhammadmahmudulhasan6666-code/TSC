import { ArrowLeft, EyeOff, Hourglass, Loader2, LockKeyhole, MonitorSmartphone, RotateCcw, ShieldCheck, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { Button } from "~/components/ui/button";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { type Opened, drawPage } from "~/lib/reader";

export const meta = () => [{ title: "Reader | TSC" }, { name: "robots", content: "noindex" }];

const T = {
  bn: { page: "পাতা", back: "ফিরে যান", bigger: "বড় করুন", smaller: "ছোট করুন", yours: "শুধু আপনার জন্য খোলা। প্রতি পাতায় আপনার TSC ID আছে।", hidden: "পাতা ঢাকা আছে", hiddenBody: "এখানে ফিরে এসে চাপ দিলেই আবার দেখা যাবে।", show: "পড়া চালিয়ে যান", making: "আপনার নোট সাজানো হচ্ছে", makingBody: "প্রথমবার খোলার আগে একটু সময় লাগে। কিছুক্ষণ পর আবার দেখুন।", again: "আবার দেখুন", locked: "এই নোটটা এখনো আপনার নয়", lockedBody: "নিলে এখানেই পুরোটা পড়তে পারবেন।", see: "নোটটা দেখুন", other: "অন্য device-এ খোলা হয়েছে", otherBody: "একসাথে একটা device-এই পড়া যায়।", here: "এখানে পড়ব", slow: "একটু ধীরে পড়ুন", slowBody: "অল্প সময়ে অনেক পাতা খোলা হয়েছে। কিছুক্ষণ পর আবার খুলবে।", bad: "পাতাটা এলো না", print: "এই নোট শুধু TSC-র ভেতরেই পড়া যায়।" },
  en: { page: "Page", back: "Back", bigger: "Larger", smaller: "Smaller", yours: "Open only for you. Your TSC ID is on every page.", hidden: "The page is covered", hiddenBody: "Come back and tap to see it again.", show: "Keep reading", making: "Your note is being prepared", makingBody: "It takes a little while before the first opening. Please look again soon.", again: "Look again", locked: "This note is not yours yet", lockedBody: "Once you get it, you can read all of it right here.", see: "See the note", other: "Open on another device", otherBody: "You can read on one device at a time.", here: "Read here", slow: "A little slower, please", slowBody: "Many pages were opened in a short time. It opens again in a while.", bad: "This page did not load", print: "This note can only be read inside TSC." },
};

/** Draws itself when it comes near the screen and forgets its picture when it is far away. */
function Page({ doc, o, n, next, root, seen, fail }: { doc: string; o: Opened; n: number; next: boolean; root: React.RefObject<HTMLDivElement | null>; seen: (n: number) => void; fail: (code: string) => void }) {
  const { locale } = useLocale(), x = T[locale], box = useRef<HTMLDivElement>(null), pic = useRef<HTMLCanvasElement>(null), [near, setNear] = useState(false), [state, setState] = useState<"" | "wait" | "ok" | "bad">(""), [turn, setTurn] = useState(0), [w, h] = o.pages[n];
  useEffect(() => {
    const el = box.current!, a = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { root: root.current, rootMargin: "70% 0px" }), b = new IntersectionObserver(([e]) => e.isIntersecting && seen(n), { root: root.current, rootMargin: "-45% 0px" });
    a.observe(el); b.observe(el);
    return () => { a.disconnect(); b.disconnect(); };
  }, [n, root, seen]);
  useEffect(() => {
    const c = pic.current!;
    if (!near) return;
    const stop = new AbortController(), t = setTimeout(() => { // a page that only flies past is not fetched
      setState("wait");
      drawPage(c, doc, o, n, next, stop.signal).then(() => !stop.signal.aborted && setState("ok"), (e) => { if (!stop.signal.aborted) { setState("bad"); fail(e.code ?? ""); } });
    }, 180);
    return () => { clearTimeout(t); stop.abort(); c.width = c.height = 0; setState(""); };
  }, [near, turn, doc, o, n, next, fail]);
  return (
    <div ref={box} data-page={n + 1} data-state={state} className="relative w-full overflow-hidden rounded-md bg-white shadow-lg" style={{ aspectRatio: `${w} / ${h}` }}>
      <canvas ref={pic} role="img" aria-label={`${x.page} ${formatNumber(n + 1, locale)}`} className={cn("pointer-events-none absolute inset-0 size-full select-none transition-opacity", state === "ok" ? "opacity-100" : "opacity-0")} />
      {state !== "ok" && <div className="absolute inset-0 grid place-content-center justify-items-center gap-3 text-slate-500">{state === "bad" ? <><p>{x.bad}</p><Button size="sm" variant="secondary" onClick={() => setTurn((v) => v + 1)}><RotateCcw aria-hidden />{x.again}</Button></> : <Loader2 className="size-7 animate-spin" aria-hidden />}</div>}
    </div>
  );
}

/** The only place a paid note, book or course PDF can be read. */
export default function Read() {
  const { locale, href } = useLocale(), x = T[locale], n = (v: number) => formatNumber(v, locale), { doc = "" } = useParams(), [q] = useSearchParams(), next = q.get("next") === "1", { me } = useRequireAuth(), nav = useNavigate();
  const [o, setO] = useState<Opened | null>(null), [stop, setStop] = useState<"locked" | "other" | "slow" | null>(null), [cover, setCover] = useState(false), [at, setAt] = useState(1), [zoom, setZoom] = useState(100), root = useRef<HTMLDivElement>(null);
  const open = useCallback(() => { setStop(null); setO(null); call<Opened>("reader_open", { _doc: doc, _next: next }).then(setO, () => setStop("locked")); }, [doc, next]);
  useEffect(() => { if (me) open(); }, [me, open]);
  const fail = useCallback((code: string) => { if (code === "TS409") setStop("other"); else if (code === "TS429") setStop("slow"); else if (code === "TS403" || code === "TS401") setStop("locked"); }, []), seen = useCallback((k: number) => setAt(k + 1), []);
  // Covered whenever the reader is not what the person is looking at: another window, a screen recorder's menu, the app switcher.
  useEffect(() => {
    const hide = () => setCover(true), vis = () => document.hidden && hide();
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase(), cmd = e.ctrlKey || e.metaKey;
      if (k === "printscreen" || (e.metaKey && e.shiftKey)) { hide(); void navigator.clipboard?.writeText(x.print).catch(() => {}); }
      if (cmd && ["p", "s", "u", "c", "a"].includes(k)) { e.preventDefault(); e.stopPropagation(); }
    };
    const no = (e: Event) => e.preventDefault();
    window.addEventListener("blur", hide); document.addEventListener("visibilitychange", vis); window.addEventListener("keydown", key, true); window.addEventListener("keyup", key, true); window.addEventListener("beforeprint", hide);
    for (const k of ["contextmenu", "copy", "cut", "dragstart", "selectstart"]) document.addEventListener(k, no);
    const old = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("blur", hide); document.removeEventListener("visibilitychange", vis); window.removeEventListener("keydown", key, true); window.removeEventListener("keyup", key, true); window.removeEventListener("beforeprint", hide);
      for (const k of ["contextmenu", "copy", "cut", "dragstart", "selectstart"]) document.removeEventListener(k, no);
      document.documentElement.style.overflow = old;
    };
  }, [x.print]);
  const back = o?.back ?? (/^N\d+$/i.test(doc) ? `/mynotes/${doc}` : doc.startsWith("B-") ? "/companions" : "/dashboard/courses");
  const say = (Icon: typeof EyeOff, title: string, body: string, button: string, go: () => void) => <div className="m-auto grid max-w-sm justify-items-center gap-3 p-8 text-center text-white"><Icon className="size-12 text-white/80" aria-hidden /><h1 className="text-2xl">{title}</h1><p className="text-white/80">{body}</p><Button size="lg" onClick={go}>{button}</Button></div>;
  return (
    <>
      <style>{`@media print { body * { display: none !important } body::after { content: "${x.print}"; display: block; padding: 4rem; font-size: 24px } }`}</style>
      <div className="fixed inset-0 z-[80] flex select-none flex-col bg-slate-800 [-webkit-touch-callout:none]">
        <header className="flex items-center gap-2 bg-slate-900 px-2 py-1.5 pt-[max(.375rem,env(safe-area-inset-top))] text-white sm:px-4">
          <Link to={href(back)} aria-label={x.back} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10"><ArrowLeft className="size-5" aria-hidden /></Link>
          <p className="min-w-0 flex-1 truncate font-bold">{o?.title}</p>
          {o?.ready && !stop && <><span className="tabular shrink-0 rounded-full bg-white/10 px-3 py-1 text-sm">{n(at)}/{n(o.pages.length)}</span>
            <button type="button" aria-label={x.smaller} disabled={zoom <= 60} onClick={() => setZoom((z) => z - 20)} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10 disabled:opacity-40"><ZoomOut className="size-5" aria-hidden /></button>
            <button type="button" aria-label={x.bigger} disabled={zoom >= 220} onClick={() => setZoom((z) => z + 20)} className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-white/10 disabled:opacity-40"><ZoomIn className="size-5" aria-hidden /></button></>}
        </header>
        <div ref={root} className="relative flex min-h-0 flex-1 flex-col overflow-auto overscroll-contain">
          {stop === "locked" ? say(LockKeyhole, x.locked, x.lockedBody, x.see, () => nav(href(back)))
            : stop === "other" ? say(MonitorSmartphone, x.other, x.otherBody, x.here, open)
            : stop === "slow" ? say(Hourglass, x.slow, x.slowBody, x.again, open)
            : !o ? <Loader2 className="m-auto size-9 animate-spin text-white" aria-hidden />
            : !o.ready ? say(Hourglass, x.making, x.makingBody, x.again, open)
            : <div className="mx-auto grid gap-4 p-2 pb-[max(2rem,env(safe-area-inset-bottom))] sm:p-5" style={{ width: `min(${zoom}%, ${zoom * 9}px)`, minWidth: `${Math.max(zoom, 60)}%`, maxWidth: zoom <= 100 ? 900 : zoom * 9 }}>
                <p className="flex items-center justify-center gap-2 text-center text-sm text-white/80"><ShieldCheck className="size-4 shrink-0" aria-hidden />{x.yours}</p>
                {o.pages.map((_, i) => <Page key={`${o.lease}${i}`} doc={doc} o={o} n={i} next={next} root={root} seen={seen} fail={fail} />)}
              </div>}
        </div>
        {cover && o?.ready && !stop && <button type="button" autoFocus onClick={() => setCover(false)} className="absolute inset-0 z-10 grid cursor-pointer place-content-center justify-items-center gap-3 bg-slate-900 p-8 text-center text-white"><EyeOff className="size-12 text-white/80" aria-hidden /><b className="text-2xl">{x.hidden}</b><span className="text-white/80">{x.hiddenBody}</span><span className="rounded-full bg-primary px-6 py-3 font-bold text-on-primary">{x.show}</span></button>}
      </div>
    </>
  );
}
