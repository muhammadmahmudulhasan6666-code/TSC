import { topicName } from "~/lib/mcq";
import { ArrowRight, NotebookPen, Target, Trophy } from "lucide-react";
import { Link } from "react-router";
import { leagueText } from "~/content/league";
import { mcqText, ordinal } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber } from "~/lib/format";
import type { McqHome } from "~/lib/mcq";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

/** Exams of today and of the week, latest places, weak topics. `short` is the version on the dashboard. */
export function McqNumbers({ d, short }: { d: McqHome; short?: boolean }) {
  const { locale, href } = useLocale();
  const x = mcqText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale), me = d.me;
  if (!me) return null;
  const most = Math.max(1, ...me.days.map((v) => v.n)), used = Math.min(me.used, d.free_per_day);
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 [&>*]:min-w-0">
      <Card tint="violet"><CardBody className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <b>{me.premium ? x.unlimited : x.todayLeft(n(used), n(d.free_per_day))}</b>
          {me.premium_until && <span className="text-sm text-muted">{x.until}: {formatDate(me.premium_until, locale, { day: "numeric", month: "long" })}</span>}
        </div>
        {!me.premium && <div className="flex gap-1.5" aria-hidden>{Array.from({ length: Math.min(d.free_per_day, 20) }, (_, i) => <span key={i} className={cn("h-2.5 flex-1 rounded-full", i < used ? "bg-primary" : "bg-text/10")} />)}</div>}
        <dl className="grid grid-cols-3 gap-2 text-center">
          {[[x.today, n(me.today)], [x.total, n(me.total)], [x.accuracy, me.answered ? `${n(Math.round((me.right / me.answered) * 100))}%` : "–"]].map(([k, v]) => <div key={k} className="rounded-2xl bg-surface/80 p-3"><dd className="tabular text-2xl font-bold">{v}</dd><dt className="text-xs text-muted">{k}</dt></div>)}
        </dl>
        <div>
          <p className="mb-2 text-sm text-muted">{x.week}</p>
          <ol className="flex h-20 items-end gap-2">
            {me.days.map((v) => (
              <li key={v.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="sr-only">{n(v.n)}</span>
                <span className={cn("w-full max-w-8 rounded-t-lg", v.n ? "bg-primary" : "bg-text/10")} style={{ height: `${v.n ? 12 + (v.n / most) * 60 : 4}%` }} aria-hidden />
                <span className="text-[11px] text-muted">{formatDate(v.day, locale, { weekday: "short" })}</span>
              </li>
            ))}
          </ol>
        </div>
        {short && <Button className="justify-self-start" asChild><Link to={href("/mcq")}>{x.start}<ArrowRight aria-hidden /></Link></Button>}
      </CardBody></Card>
      <Card tint="gold"><CardBody className="grid content-start gap-2">
        <h3 className="flex items-center gap-2 text-xl"><Trophy className="size-5 text-gold" aria-hidden />{x.recent}</h3>
        {!me.recent.length && <p className="text-muted">{x.none}</p>}
        <ul className="grid gap-2">
          {me.recent.slice(0, short ? 4 : 6).map((r) => (
            <li key={r.id}><Link to={href(`/mcq/play/${r.test}?r=${r.id}`)} className="flex min-h-14 items-center gap-3 rounded-2xl bg-surface/80 px-4 py-2 hover:ring-1 hover:ring-primary">
              <span className="min-w-0 flex-1"><b className="block truncate">{r.topic === "Model Test" ? `${names[r.subject]?.[1]} ${r.topic}` : (topicName(r.topic, locale) ?? names[r.subject]?.[1])}{r.no ? ` ${n(r.no)}` : ""}</b><span className="text-xs text-muted">{names[r.subject]?.[1]}</span></span>
              <span className="text-right"><b className="tabular block">{n(r.score)}/{n(r.full)}</b>{r.rank && <span className="tabular text-xs font-bold text-primary">{x.rankOf(ordinal(r.rank, locale, n(r.rank)), n(r.players))}</span>}</span>
            </Link></li>
          ))}
        </ul>
        {me.total > 0 && <div className="flex flex-wrap gap-2"><Button variant="ghost" asChild><Link to={href("/dashboard/mcq")}>{x.all}<ArrowRight aria-hidden /></Link></Button>{me.wrong > 0 && <Button variant="ghost" asChild><Link to={href("/dashboard/mcq?tab=wrong")}><NotebookPen aria-hidden />{x.wrongSee} ({n(me.wrong)})</Link></Button>}</div>}
      </CardBody></Card>
      {!short && me.premium && (
        <>
          <Card tint="rose"><CardBody className="grid content-start gap-3">
            <h3 className="flex items-center gap-2 text-xl"><NotebookPen className="size-5 text-primary" aria-hidden />{x.wrongBook}</h3>
            <p className="text-muted">{me.wrong ? x.wrongN(n(me.wrong)) : x.wrongNone}</p>
            {!!me.wrong && <Button className="justify-self-start" asChild><Link to={href("/mcq/play/wrong")}>{x.practise}</Link></Button>}
          </CardBody></Card>
          <Card tint="mint"><CardBody className="grid content-start gap-3">
            <h3 className="flex items-center gap-2 text-xl"><Target className="size-5 text-brand" aria-hidden />{x.topics}</h3>
            {!me.topics.length ? <p className="text-muted">{x.topicsNone}</p> : me.topics.map((t) => (
              <div key={t.topic} className="grid gap-1">
                <span className="flex justify-between gap-3 text-sm"><b className="min-w-0 [overflow-wrap:anywhere]">{t.topic}</b><span className="tabular shrink-0 text-muted">{n(t.right)}/{n(t.n)}</span></span>
                <span className="h-2 overflow-hidden rounded-full bg-text/8"><span className="block h-full rounded-full bg-brand" style={{ width: `${(t.right / t.n) * 100}%` }} /></span>
              </div>
            ))}
          </CardBody></Card>
        </>
      )}
    </div>
  );
}
