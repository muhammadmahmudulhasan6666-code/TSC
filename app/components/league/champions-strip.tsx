import { ArrowRight, MapPin, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { champText } from "~/content/champions";
import { useLocale } from "~/i18n";
import { formatDate, formatNumber } from "~/lib/format";
import { type Champions, getChampions } from "~/lib/league";
import { placeLine } from "~/components/site/school-picker";
import { Button } from "~/components/ui/button";

/** Home page: the latest winning schools and colleges, always in sight. Before the first ones, the empty place and the date. */
export function ChampionsStrip({ first }: { first: Champions }) {
  const { locale, href } = useLocale();
  const x = champText(locale), bn = locale === "bn", n = (v: number) => formatNumber(v, locale);
  const [d, setD] = useState(first);
  useEffect(() => void getChampions().then(setD).catch(() => {}), []);
  const last = d.editions.find((e) => e.school.length || e.college.length), next = d.next[0];
  return (
    <div className="glass tint-gold relative grid gap-6 overflow-hidden rounded-[32px] p-6 sm:p-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0 max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-[var(--chip)] px-3 py-1 text-sm font-bold text-gold"><Trophy className="size-4" aria-hidden />{last ? `${x.home} · ${last.label}` : x.eyebrow}</span>
          <h2 className="mt-4 text-3xl sm:text-4xl">{x.title}</h2>
          <p className="mt-2 text-muted">{last ? x.lead : x.empty}</p>
        </div>
        <Button asChild><Link to={href("/champions")}>{last ? x.homeCta : x.how}<ArrowRight aria-hidden /></Link></Button>
      </div>
      {last ? (
        <div className="grid gap-4 md:grid-cols-2">
          {(["school", "college"] as const).filter((l) => last[l].length).map((l) => (
            <ol key={l} className="grid content-start gap-2 rounded-3xl bg-surface/70 p-4">
              <li className="px-1 font-bold text-muted">{x[l]}</li>
              {last[l].map((t) => (
                <li key={t.key} className="flex items-center gap-3 rounded-2xl bg-surface/80 p-3">
                  <b className="grid h-9 min-w-9 shrink-0 place-items-center rounded-xl bg-gold-soft px-1.5 text-sm text-gold">{[x.first, x.second, x.third][(t.rank ?? 1) - 1]}</b>
                  <span className="min-w-0 flex-1"><b className="block leading-snug [overflow-wrap:anywhere]">{t.name}</b><span className="flex items-center gap-1 text-sm text-muted"><MapPin className="size-3.5 shrink-0" aria-hidden />{placeLine(t, bn)}</span></span>
                  <b className="tabular shrink-0 text-xl">{n(t.score)}</b>
                </li>
              ))}
            </ol>
          ))}
        </div>
      ) : next ? (
        <p className="rounded-2xl bg-surface/70 p-4 font-bold">{next.label} · {x.regFrom}: {formatDate(next.reg_opens_at, locale, { dateStyle: "long" })} · {x.examAt}: {formatDate(next.exam_at, locale, { dateStyle: "long" })}</p>
      ) : null}
    </div>
  );
}
