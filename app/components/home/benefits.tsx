import { ArrowRight, ArrowUpRight, Award, BookOpen, CalendarCheck, Camera, ClipboardCheck, FilePen, FileText, Gift, GraduationCap, Headset, LineChart, Megaphone, MessagesSquare, PanelsTopLeft, PencilLine, PlaySquare, Rocket, ShieldCheck, Sparkles, Target, Timer, Trophy, UserRound, Wallet, Zap } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { type Art, type RoleKey, benefitText } from "~/content/benefits";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { Reveal } from "~/components/fx/reveal";
import { Button } from "~/components/ui/button";

const ART: Record<Art, typeof Camera> = { solve: Camera, exam: ClipboardCheck, model: Timer, quiz: Trophy, sprint: Award, book: BookOpen, note: FileText, ask: Sparkles, free: Gift, course: PlaySquare, talk: MessagesSquare, teacher: ShieldCheck, trial: CalendarCheck, post: Megaphone, match: Zap, report: LineChart, help: Headset, profile: UserRound, money: Wallet, make: GraduationCap, sell: PencilLine, boost: Rocket, page: PanelsTopLeft, gift: Target, paper: FilePen };
const TINT = ["tint-rose", "tint-violet", "tint-mint", "tint-gold"];

/** Everything TSC has, by who is asking. A tap opens the thing itself; someone who is not signed in does that first and then lands there. */
export function Benefits() {
  const { locale, href } = useLocale(), x = benefitText(locale), { me, ready } = useAuth(), [role, setRole] = useState<RoleKey>("student"), r = x.roles[role];
  const door = (to: string) => (ready && !me ? `${href("/login")}?next=${encodeURIComponent(href(to))}` : href(to));
  return (
    <section id="features" className="container-page scroll-mt-24 py-16 sm:py-24">
      <Reveal from="blur" className="mb-8 grid gap-5 sm:flex sm:items-end sm:justify-between">
        <div><h2 className="text-3xl sm:text-5xl">{x.title}</h2><p className="mt-3 text-lg text-muted">{x.body}</p></div>
        <div role="tablist" className="glass flex gap-1 rounded-full p-1.5">
          {(Object.keys(x.roles) as RoleKey[]).map((k) => <button key={k} type="button" role="tab" aria-selected={role === k} onClick={() => setRole(k)} className={cn("relative min-h-11 flex-1 rounded-full px-5 font-bold", role === k ? "bg-primary text-white" : "text-muted hover:text-text")}>{x.roles[k].tab}</button>)}
        </div>
      </Reveal>
      <ul key={role} role="tabpanel" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {r.items.map(([title, body, to, free, art], i) => {
          const Icon = ART[art];
          return (
            <li key={title} className="rise min-w-0" style={{ "--d": `${i * 0.04}s` } as React.CSSProperties}>
              <Link to={door(to)} className={cn("glass group flex h-full flex-col rounded-[26px] p-4 transition-[translate,box-shadow] duration-300 hover:-translate-y-1.5 hover:shadow-[var(--shadow-lift)] sm:p-6", TINT[i % 4])}>
                <span className="flex items-start justify-between gap-2"><span className="grid size-12 place-items-center rounded-2xl bg-[var(--chip)] text-[var(--accent)] transition-transform duration-300 group-hover:scale-110 sm:size-14"><Icon className="size-6 sm:size-7" aria-hidden /></span>{free && <span className="rounded-full bg-surface/85 px-2.5 py-0.5 text-xs font-bold text-brand">{x.free}</span>}</span>
                <b className="mt-4 text-lg leading-snug sm:text-xl">{title}</b><span className="mt-1.5 text-[0.95rem] leading-relaxed text-muted sm:text-base">{body}</span>
                <ArrowUpRight className="mt-auto size-5 self-end text-[var(--accent)] opacity-60 transition-[translate,opacity] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-8 flex justify-center"><Button asChild size="lg"><Link to={me ? href("/dashboard") : href(r.to)}>{me ? "Dashboard" : r.cta}<ArrowRight aria-hidden /></Link></Button></div>
    </section>
  );
}
