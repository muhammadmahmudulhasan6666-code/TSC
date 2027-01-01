import { ArrowRight, Check, CheckCircle2, Play } from "lucide-react";
import { Link } from "react-router";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import type { McqHome } from "~/lib/mcq";
import { NextDay } from "~/components/mcq/next-day";
import { Button } from "~/components/ui/button";

/** Today's free exams as places to fill: the first thing a visitor sees that TSC gives away every day. */
export function FreeSlots({ d, to = "/mcq#find" }: { d: McqHome | null; to?: string }) {
  const { locale, href } = useLocale(), x = mcqText(locale), n = (v: number) => formatNumber(v, locale), k = d?.free_per_day ?? 3, used = Math.min(d?.me?.used ?? 0, k);
  if (!k || d?.me?.premium) return null;
  return (
    <div className="glass tint-mint relative overflow-hidden rounded-[32px] p-6 sm:p-10">
      <div className="relative grid items-center gap-8 lg:grid-cols-[1.1fr_1fr] [&>*]:min-w-0">
        <div className="grid gap-4">
          <h2 className="text-3xl leading-tight [text-wrap:balance] sm:text-5xl">{x.freeTitle(n(k))}</h2>
          <p className="max-w-xl text-lg text-muted">{x.freeBody}</p>
          <ul className="grid gap-2">{x.freePts.map((p) => <li key={p} className="flex gap-2.5"><Check className="mt-1 size-5 shrink-0 text-brand" aria-hidden />{p}</li>)}</ul>
          {d?.me && <NextDay d={d} />}
          <Button asChild size="lg" className="justify-self-start"><Link to={href(to)}>{x.freeCta}<ArrowRight aria-hidden /></Link></Button>
        </div>
        <ol className="grid gap-3">
          {Array.from({ length: Math.min(k, 5) }, (_, i) => (
            <li key={i}>
              <Link to={href(to)} className={cn("flex min-h-20 items-center gap-4 rounded-[22px] border bg-surface/90 px-5 py-3 transition-transform hover:-translate-y-0.5", i < used ? "border-brand/50" : i === used ? "border-primary shadow-[var(--shadow-card)]" : "border-border")}>
                <span className={cn("grid size-12 shrink-0 place-items-center rounded-2xl", i < used ? "bg-brand text-white" : i === used ? "bg-primary text-white" : "bg-text/8 text-muted")}>{i < used ? <CheckCircle2 className="size-6" aria-hidden /> : <Play className="size-5 fill-current" aria-hidden />}</span>
                <span className="min-w-0 flex-1"><b className="block text-lg">{x.slot(n(i + 1))}</b><span className="text-sm text-muted">{i < used ? x.slotDone : `${n(10)}${x.n} · ${n(8)} ${x.min}`}</span></span>
                {i === used && <span className="hidden font-bold text-primary sm:block">{x.slotGo}</span>}
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
