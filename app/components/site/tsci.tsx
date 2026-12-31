import { Send, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { type FormEvent, Fragment, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router";
import { useLocale } from "~/i18n";
import { isAdminRole, useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { PAGES, QUICK } from "../../../workers/core/tsci";

interface Turn { role: "user" | "assistant"; content: string }
const ADMIN_QUICK = { bn: ["আজ আমার কোন কাজ আগে করা উচিত?", "এই সপ্তাহে TSC কেমন চলছে?", "আয় বাড়াতে কী করতে পারি?"], en: ["What should I do first today?", "How is TSC doing this week?", "How can I grow income?"] };

/** Links to TSC's own pages become links; everything else stays plain text. */
function Answer({ text, close }: { text: string; close: () => void }) {
  const { href } = useLocale();
  return text.replace(/\*\*/g, "").split(/(\[[^\]]+\]\([^)\s]+\))/).map((part, i) => {
    const m = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (!m) return <Fragment key={i}>{part}</Fragment>;
    return PAGES.includes(m[2]) ? <Link key={i} to={href(m[2])} onClick={() => innerWidth < 640 && close()} className="font-bold text-primary underline underline-offset-2">{m[1]}</Link> : <Fragment key={i}>{m[1]}</Fragment>;
  });
}

/** TSC's assistant, on every page. In the admin panel it knows today's totals. */
export function Tsci() {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const { me } = useAuth();
  const { pathname } = useLocation();
  const admin = /^(\/en)?\/admin(\/|$)/.test(pathname) && isAdminRole(me);
  const [open, setOpen] = useState(false);
  const [talk, setTalk] = useState<Turn[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  // On a phone the button steps aside while someone reads down the page, and returns on the way up.
  const [aside, setAside] = useState(false);
  useEffect(() => {
    let last = scrollY;
    const on = () => {
      if (Math.abs(scrollY - last) < 12) return;
      setAside(scrollY > last && scrollY > 160);
      last = scrollY;
    };
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [talk, busy, open]);
  useEffect(() => setTalk([]), [admin]);
  useEffect(() => {
    if (!open) return;
    if (innerWidth >= 640) input.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  // The exam page must stay free of help.
  if (pathname.includes("/mathsprint/exam")) return null;

  async function ask(text: string) {
    const question = text.trim();
    if (!question || busy) return;
    const next: Turn[] = [...talk, { role: "user", content: question }];
    setTalk(next);
    setQ("");
    setBusy(true);
    const answer = await fetch("/api/tsci", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ messages: next.slice(-7), locale, admin }) })
      .then((r) => (r.ok ? (r.json() as Promise<{ text: string }>) : null))
      .catch(() => null);
    setTalk([...next, { role: "assistant", content: answer?.text ?? (bn ? "সংযোগ পাওয়া যাচ্ছে না। একটু পরে আবার লিখুন।" : "No connection. Please try again in a moment.") }]);
    setBusy(false);
  }
  const hello = admin
    ? bn ? "আসসালামু আলাইকুম! আজকের সব হিসাব আমার সামনে আছে। কোন কাজ আগে, কোথায় নজর দরকার, জিজ্ঞেস করুন।" : "Hello! I have today's numbers in front of me. Ask what comes first or what needs attention."
    : bn ? "আসসালামু আলাইকুম! আমি TSCI। Teacher খোঁজা, Trial, registration, payment বা Smart Match, যেকোনো বিষয়ে জিজ্ঞেস করুন।" : "Hello! I am TSCI. Ask me about finding a teacher, trials, registration, payments or Smart Match.";
  const bubble = "max-w-[88%] whitespace-pre-line rounded-[20px] px-4 py-3 text-[0.97rem] leading-relaxed [overflow-wrap:anywhere]";
  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={bn ? "TSCI-কে জিজ্ঞেস করুন" : "Ask TSCI"}
          className={cn("fixed right-4 z-40 flex h-13 items-center gap-2 rounded-full bg-[linear-gradient(130deg,#120a0c,#8d0c2c)] px-3.5 font-bold text-white shadow-[var(--shadow-lift)] transition-[translate,opacity,scale] duration-300 hover:scale-105 sm:right-6 print:hidden", aside && "max-sm:translate-x-24 max-sm:opacity-0", admin ? "bottom-[calc(1rem+env(safe-area-inset-bottom)+var(--tabbar-h,0px))] sm:bottom-6" : "bottom-[calc(5.25rem+env(safe-area-inset-bottom)+var(--tabbar-h,0px))] sm:bottom-[5.75rem]")}
        >
          <img src="/brand/tsci-128.webp" alt="" width="44" height="44" className="-ml-1.5 size-11 rounded-full" />
          <span className="hidden text-sm sm:inline">TSCI</span>
        </button>
      )}
      <AnimatePresence>
        {open && (
          <motion.section
            role="dialog"
            aria-label="TSCI"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-[60] flex h-[min(620px,calc(100dvh-5rem))] flex-col overflow-hidden rounded-[26px] border border-border-strong bg-surface shadow-[var(--shadow-lift)] sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[400px]"
          >
            <header className="flex items-center gap-3 bg-[linear-gradient(130deg,#120a0c_0%,#6d0a24_60%,#0b4a38_100%)] p-4 text-white">
              <img src="/brand/tsci-128.webp" alt="" className="size-12 rounded-full ring-1 ring-white/30" />
              <div className="min-w-0 flex-1">
                <p className="font-bold leading-tight">TSCI</p>
                <p className="text-sm text-white/80">{admin ? (bn ? "Admin-এর সহকারী" : "Admin assistant") : bn ? "TSC Intelligent, আপনার সহকারী" : "TSC Intelligent, your assistant"}</p>
              </div>
              <button type="button" onClick={() => setOpen(false)} aria-label={bn ? "বন্ধ করুন" : "Close"} className="grid size-11 place-items-center rounded-full hover:bg-white/15"><X className="size-5" aria-hidden /></button>
            </header>
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4" aria-live="polite">
              <p className={cn(bubble, "bg-text/6")}>{hello}</p>
              {talk.map((m, i) => (
                <div key={i} className={cn(bubble, m.role === "user" ? "self-end bg-primary text-white" : "bg-text/6")}>{m.role === "user" ? m.content : <Answer text={m.content} close={() => setOpen(false)} />}</div>
              ))}
              {busy && <p className={cn(bubble, "animate-pulse bg-text/6 text-muted")}>{bn ? "ভাবছি" : "Thinking"}…</p>}
              {talk.length === 0 && (
                <ul className="flex flex-wrap gap-2">
                  {(admin ? ADMIN_QUICK : QUICK)[locale].map((s) => (
                    <li key={s}><button type="button" onClick={() => ask(s)} className="min-h-11 rounded-full border border-border-strong px-4 text-left text-sm font-bold hover:border-primary hover:text-primary">{s}</button></li>
                  ))}
                </ul>
              )}
              <div ref={end} />
            </div>
            <form className="border-t border-border p-3" onSubmit={(e: FormEvent) => (e.preventDefault(), ask(q))}>
              <div className="flex gap-2">
                <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder={bn ? "TSCI-কে জিজ্ঞেস করুন" : "Ask TSCI"} aria-label={bn ? "আপনার প্রশ্ন" : "Your question"} className="h-12 min-w-0 flex-1 rounded-full border border-border-strong bg-bg px-4 text-base focus:border-primary focus:outline-none" />
                <button type="submit" disabled={busy || !q.trim()} aria-label={bn ? "পাঠান" : "Send"} className="grid size-12 shrink-0 place-items-center rounded-full bg-primary text-white disabled:opacity-45"><Send className="size-5" aria-hidden /></button>
              </div>
              <p className="mt-2 text-center text-xs text-muted">{bn ? "TSCI একটা AI, ভুল হতে পারে। Password বা ফোন নম্বর লিখবেন না।" : "TSCI is an AI and can be wrong. Do not type passwords or phone numbers."}</p>
            </form>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
