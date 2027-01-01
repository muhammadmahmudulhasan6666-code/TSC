import { Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber } from "~/lib/format";
import { type McqStanding, getStanding } from "~/lib/mcq";
import { Card, CardBody } from "~/components/ui/card";

const METAL = ["from-[#ffe08a] via-[#e3a92b] to-[#a86d08]", "from-[#f2f5fa] via-[#a9b4c4] to-[#69768a]", "from-[#f6c79a] via-[#c27a3c] to-[#7f4716]"];

/** This week's best in TSC MCQ, and my own place. Every student for themself; schools meet in the Sprints. */
export function Standing() {
  const { locale } = useLocale(), x = mcqText(locale), n = (v: number) => formatNumber(v, locale), [d, setD] = useState<McqStanding | null>(null);
  useEffect(() => { getStanding().then(setD).catch(() => {}); }, []);
  if (!d) return null;
  return (
    <section id="standing" className="scroll-mt-24">
      <Card tint="gold"><CardBody className="grid gap-5 p-5 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0 max-w-2xl"><h2 className="text-3xl">{x.stTitle}</h2><p className="mt-1 text-muted">{x.stBody}</p></div><span className="rounded-full bg-surface/80 px-4 py-1.5 text-sm font-bold">{x.stEnds}: {formatDate(d.ends_at, locale, { weekday: "long", hour: "numeric", timeZone: "Asia/Dhaka" })}</span></div>
        {d.me ? <p className="rounded-2xl bg-primary/10 p-4 ring-1 ring-primary/30"><b className="block text-xl">{x.stMe(n(d.me.rank), n(d.players))}</b><span className="text-muted">{d.me.gap ? x.stGap(n(d.me.gap)) : x.stTop}</span></p> : !!d.top.length && <p className="rounded-2xl bg-surface/70 p-4">{x.stNone}</p>}
        {d.top.length ? (
          <ol className="grid gap-2 md:grid-cols-2">
            {d.top.map((p) => (
              <li key={p.rank} className={cn("flex min-w-0 items-center gap-3 rounded-2xl p-3", p.me ? "bg-primary/10 ring-1 ring-primary/40" : "bg-surface/75")}>
                <span className={cn("tabular grid size-11 shrink-0 place-items-center rounded-xl font-bold", p.rank <= 3 ? cn("bg-gradient-to-br text-white", METAL[p.rank - 1]) : "bg-text/6 text-muted")}>{n(p.rank)}</span>
                <span className="min-w-0 flex-1"><b className="block truncate">{p.me ? x.you : (p.name ?? x.hidden)}</b><span className="block truncate text-sm text-muted">{p.school}</span></span>
                <span className="shrink-0 text-right"><b className="tabular block text-xl leading-tight">{n(p.points)}</b><span className="text-xs text-muted">{x.stPts}</span></span>
              </li>
            ))}
          </ol>
        ) : <p className="flex items-center gap-3 rounded-2xl bg-surface/70 p-5"><Trophy className="size-6 shrink-0 text-gold" aria-hidden />{x.stEmpty}</p>}
      </CardBody></Card>
    </section>
  );
}
