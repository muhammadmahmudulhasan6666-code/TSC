import { ArrowLeft, Check, Clock, Loader2, Play, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { leagueText } from "~/content/league";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { getMcq, getMcqSubject, type McqHome, type McqTopic } from "~/lib/mcq";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "TSC MCQ | TSC" }, { name: "robots", content: "noindex" }];

/** Every exam of a subject, by topic. */
export default function McqSubject() {
  const { locale, href } = useLocale();
  const x = mcqText(locale), n = (v: number) => formatNumber(v, locale), { subject = "" } = useParams(), { me } = useAuth();
  const [topics, setTopics] = useState<McqTopic[] | null>(null);
  const [home, setHome] = useState<McqHome | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    getMcqSubject(subject).then((r) => setTopics(r.topics), () => setTopics([]));
    getMcq().then(setHome).catch(() => {});
  }, [subject, me]);
  const shown = topics?.filter((t) => t.topic.toLowerCase().includes(q.trim().toLowerCase())) ?? [], open = home?.me?.premium;
  return (
    <div className="container-page grid grid-cols-1 gap-6 pb-28 pt-6 [&>*]:min-w-0">
      <Link to={href("/mcq")} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start font-bold text-muted hover:text-text"><ArrowLeft className="size-4" aria-hidden />{x.back}</Link>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">{leagueText(locale).subjects[subject]?.[1] ?? "TSC MCQ"}</h1>
          {home?.me && <p className="mt-1 font-bold text-primary">{open ? x.unlimited : x.todayLeft(n(Math.min(home.me.used, home.free_per_day)), n(home.free_per_day))}</p>}
        </div>
        <label className="relative w-full sm:w-72"><span className="sr-only">{x.find}</span><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.find} className="min-h-12 w-full rounded-full border border-border-strong bg-surface/85 pl-11 pr-4 focus:border-primary focus:outline-none" /></label>
      </div>
      {!topics ? <Loader2 className="mx-auto my-20 size-8 animate-spin text-muted" aria-hidden /> : !shown.length ? <p className="py-16 text-center text-muted">{x.noFind}</p> : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {shown.map((t) => (
            <li key={t.kind + t.topic} className="min-w-0">
              <Card tint={t.kind === "past" ? "gold" : undefined} className="h-full"><CardBody className="grid content-start gap-3">
                <div className="flex items-baseline justify-between gap-3"><h2 className="min-w-0 text-xl [overflow-wrap:anywhere]">{t.topic}</h2><span className="shrink-0 text-sm text-muted">{x.kinds[t.kind]}</span></div>
                <p className="inline-flex items-center gap-1.5 text-sm text-muted"><Clock className="size-4" aria-hidden />{n(t.tests[0].n)}{x.n} · {n(t.tests[0].minutes)} {x.min}</p>
                <ul className="flex flex-wrap gap-2">
                  {t.tests.map((e) => {
                    return (
                      <li key={e.id}><Link to={href(`/mcq/play/${e.id}`)} aria-label={`${t.topic} ${n(e.no)}${e.done ? `, ${n(e.score!)}` : ""}`}
                        className={cn("grid min-h-14 min-w-14 place-items-center content-center rounded-2xl border bg-surface/85 px-3 hover:border-primary", e.open ? "border-gold" : e.done ? "border-brand/60" : "border-border-strong")}>
                        <b className="tabular text-lg leading-tight">{n(e.no)}</b>
                        {e.open ? <span className="text-[11px] font-bold text-gold-text">{x.open}</span> : e.done ? <span className="tabular inline-flex items-center gap-0.5 text-[11px] font-bold text-brand"><Check className="size-3" aria-hidden />{n(e.score!)}</span> : <Play className="size-3.5 text-muted" aria-hidden />}
                      </Link></li>
                    );
                  })}
                </ul>
              </CardBody></Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
