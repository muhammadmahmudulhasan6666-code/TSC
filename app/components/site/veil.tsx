import { ArrowRight, Lock } from "lucide-react";
import { Link, useLocation } from "react-router";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";

// What a visitor sees of something free: that it is there, out of focus, and one step away.
// Only stand-ins go under the blur. The real thing never leaves the server without a login, so taking the blur off shows nothing.

/** The login page, and back to this very page afterwards. */
export function useLoginHere(next?: string) {
  const { href } = useLocale(), at = useLocation();
  return `${href("/login")}?next=${encodeURIComponent(next ?? at.pathname + at.search)}`;
}

export function Veil({ title, body, next, children, className }: { title: string; body: string; next?: string; children: React.ReactNode; className?: string }) {
  const { locale, href } = useLocale(), login = useLoginHere(next), bn = locale === "bn";
  return (
    <section className={cn("relative isolate grid overflow-hidden rounded-[22px] border border-border bg-surface/60", className)}>
      <div aria-hidden inert className="pointer-events-none col-start-1 row-start-1 max-h-[34rem] select-none overflow-hidden opacity-80 blur-[7px]">{children}</div>
      <div className="z-10 col-start-1 row-start-1 grid place-items-center bg-linear-to-b from-surface/20 via-surface/50 to-surface/85 p-4 py-10 sm:p-8">
        <div className="glass grid w-full max-w-md justify-items-center gap-3 rounded-[22px] p-6 text-center shadow-[var(--shadow-lift)]">
          <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary"><Lock className="size-6" aria-hidden /></span>
          <h2 className="text-2xl leading-snug [overflow-wrap:anywhere]">{title}</h2>
          <p className="text-muted">{body}</p>
          <Button asChild size="lg" block><Link to={login}>{bn ? "Login করে খুলুন" : "Log in to open"}<ArrowRight aria-hidden /></Link></Button>
          <Link to={login.replace(href("/login"), href("/register"))} className="inline-flex min-h-11 items-center font-bold text-primary hover:underline">{bn ? "নতুন? Free account খুলুন" : "New here? Open a free account"}</Link>
        </div>
      </div>
    </section>
  );
}

const LINES = ["92%", "78%", "86%", "60%", "94%", "70%", "83%", "48%"];
/** A page of writing that says nothing. */
export const PaperDecoy = () => (
  <div className="grid gap-4 bg-white p-8 sm:p-12">
    <div className="h-7 w-1/2 rounded bg-rose-500/70" />
    {[...LINES, ...LINES, ...LINES].map((w, i) => <div key={i} className={cn("h-3.5 rounded", i % 8 === 0 ? "mt-4 bg-slate-700" : "bg-slate-400")} style={{ width: w }} />)}
  </div>
);

/** The same as a small picture for a card. */
export function VeiledPage({ wide }: { wide?: boolean }) {
  return (
    <span aria-hidden className={cn("relative block overflow-hidden bg-white", wide ? "aspect-video w-full" : "h-28 rounded-2xl")}>
      <span className="grid gap-2 p-4 blur-[3px]"><span className="h-3.5 w-2/5 rounded bg-rose-500/70" />{LINES.map((w, i) => <span key={i} className="h-2 rounded bg-slate-400" style={{ width: w }} />)}</span>
      <span className="absolute inset-0 grid place-items-center bg-white/30"><span className="grid size-11 place-items-center rounded-full bg-primary text-on-primary shadow-lg"><Lock className="size-5" /></span></span>
    </span>
  );
}

/** An exam someone was sent to, or picked, before logging in. */
export function VeiledExam({ name }: { name?: string }) {
  const { locale, href } = useLocale(), x = mcqText(locale), bn = locale === "bn";
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-8 [&>*]:min-w-0">
      <Veil title={name ?? (bn ? "পরীক্ষাটা তৈরি আছে" : "Your exam is ready")} body={bn ? "Login করলেই প্রশ্নগুলো পরিষ্কার হবে, আর ঠিক এই পরীক্ষাতেই ফিরে আসবে। প্রতিদিন কয়েকটা পরীক্ষা একদম free।" : "Log in and the questions come into focus; you return to this very exam. A few exams are free every day."}>
        <div className="grid gap-4 p-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="grid gap-4 rounded-[22px] bg-white p-6">
              <div className="flex gap-3"><span className="size-9 rounded-full bg-violet-300" /><span className="grid flex-1 gap-2"><span className="h-4 rounded bg-slate-700" /><span className="h-4 w-2/3 rounded bg-slate-700" /></span></div>
              <div className="grid gap-2 sm:grid-cols-2">{[0, 1, 2, 3].map((k) => <span key={k} className="flex h-12 items-center rounded-2xl border border-slate-300 px-4"><span className="h-3 w-1/2 rounded bg-slate-400" /></span>)}</div>
            </div>
          ))}
        </div>
      </Veil>
      <Link to={href("/mcq")} className="inline-flex min-h-11 items-center justify-self-center font-bold text-muted hover:text-text">{x.back}</Link>
    </div>
  );
}
