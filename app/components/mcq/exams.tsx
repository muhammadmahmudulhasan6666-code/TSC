import { Check, Lock, Play } from "lucide-react";
import { Link } from "react-router";
import { leagueText } from "~/content/league";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { type McqHome, type McqTopic, topicName } from "~/lib/mcq";

/** Today's free exams are all taken: a new one opens the Premium page instead. */
export const isFull = (d: McqHome | null) => !!d?.me && !d.me.premium && d.me.used >= d.free_per_day;

/** The exams of one topic as numbered buttons, with my best marks. */
export function Exams({ t, full, main }: { t: McqTopic; full: boolean; main?: string }) {
  const { locale, href } = useLocale(), x = mcqText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale), name = topicName(t.topic, locale);
  return (
    <ul className="flex flex-wrap gap-2">
      {t.tests.filter((e) => !main || e.main === main).map((e) => {
        const shut = full && !e.open;
        return (
          <li key={e.id}><Link to={href(shut ? `/mcq/premium?want=${e.id}` : `/mcq/play/${e.id}`)} state={{ name: `${name}, ${n(e.no)}` }} aria-label={`${name} ${n(e.no)}${e.done ? `, ${n(e.score!)}` : ""}${shut ? `, ${x.premOnly}` : ""}`}
            className={cn("grid min-h-14 min-w-14 place-items-center content-center rounded-2xl border bg-surface/85 px-3 hover:border-primary", e.open ? "border-gold" : e.done ? "border-brand/60" : "border-border-strong")}>
            <b className="tabular text-lg leading-tight">{n(e.no)}</b>
            {e.main && <span className="text-[11px] text-muted">{names[e.main]?.[1]}</span>}
            {e.open ? <span className="text-[11px] font-bold text-gold-text">{x.open}</span> : e.done ? <span className="tabular inline-flex items-center gap-0.5 text-[11px] font-bold text-brand"><Check className="size-3" aria-hidden />{n(e.score!)}</span> : shut ? <Lock className="size-3.5 text-muted" aria-hidden /> : <Play className="size-3.5 text-muted" aria-hidden />}
          </Link></li>
        );
      })}
    </ul>
  );
}
