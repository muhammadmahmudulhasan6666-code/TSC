import { ArrowLeft, Check, Clock, Loader2, Play, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router";
import { leagueText } from "~/content/league";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { getMcq, getMcqSubject, pastOf, topicName, type McqHome, type McqTopic } from "~/lib/mcq";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "TSC MCQ | TSC" }, { name: "robots", content: "noindex" }];

/** The exams of one topic as numbered buttons, with my best marks. */
function Exams({ t }: { t: McqTopic }) {
  const { locale, href } = useLocale();
  const x = mcqText(locale), n = (v: number) => formatNumber(v, locale);
  return (
    <ul className="flex flex-wrap gap-2">
      {t.tests.map((e) => {
        return (
          <li key={e.id}><Link to={href(`/mcq/play/${e.id}`)} aria-label={`${topicName(t.topic, locale)} ${n(e.no)}${e.done ? `, ${n(e.score!)}` : ""}`}
            className={cn("grid min-h-14 min-w-14 place-items-center content-center rounded-2xl border bg-surface/85 px-3 hover:border-primary", e.open ? "border-gold" : e.done ? "border-brand/60" : "border-border-strong")}>
            <b className="tabular text-lg leading-tight">{n(e.no)}</b>
            {e.open ? <span className="text-[11px] font-bold text-gold-text">{x.open}</span> : e.done ? <span className="tabular inline-flex items-center gap-0.5 text-[11px] font-bold text-brand"><Check className="size-3" aria-hidden />{n(e.score!)}</span> : <Play className="size-3.5 text-muted" aria-hidden />}
          </Link></li>
        );
      })}
    </ul>
  );
}

/** Past papers: first the university, then the unit, then the session. */
function Past({ topics }: { topics: McqTopic[] }) {
  const { locale } = useLocale();
  const x = mcqText(locale), n = (v: number) => formatNumber(v, locale), [sp, setSp] = useSearchParams();
  const all = topics.map((t) => ({ t, p: pastOf(t.topic, locale)! })).filter((r) => r.p), unis = [...new Map(all.map((r) => [r.p.code, r.p.uni])).entries()];
  const uni = unis.some(([c]) => c === sp.get("u")) ? sp.get("u")! : unis[0]?.[0], here = all.filter((r) => r.p.code === uni), units = [...new Set(here.map((r) => r.p.unit))].sort();
  const unit = units.includes(sp.get("unit") ?? "") ? sp.get("unit")! : units[0], list = here.filter((r) => r.p.unit === unit).sort((a, b) => b.p.sort - a.p.sort);
  const count = (l: typeof all) => l.reduce((k, r) => k + r.t.tests.length, 0), chip = (on: boolean) => cn("min-h-12 rounded-2xl border px-5 text-left font-bold", on ? "border-primary bg-primary text-white" : "border-border-strong bg-surface/85 hover:border-primary");
  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap gap-2">{unis.map(([c, name]) => <button key={c} type="button" aria-pressed={c === uni} onClick={() => setSp({ u: c }, { replace: true })} className={cn(chip(c === uni), "py-2")}>{name}<span className="block text-sm font-normal opacity-80">{n(count(all.filter((r) => r.p.code === c)))} {x.exams}</span></button>)}</div>
      <div className="flex flex-wrap items-center gap-2"><span className="mr-1 font-bold">{x.pickUnit}</span>{units.map((u) => <button key={u} type="button" aria-pressed={u === unit} onClick={() => setSp({ u: uni, unit: u }, { replace: true })} className={chip(u === unit)}>{x.unitOf(u)}</button>)}<span className="text-sm text-muted">{x.yearsN(n(list.length))}, {n(count(list))} {x.exams}</span></div>
      <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">{list.map(({ t, p }) => <li key={t.topic} className="min-w-0"><Card className="h-full"><CardBody className="grid content-start gap-3"><h2 className="text-xl">{p.year}</h2><Exams t={t} /></CardBody></Card></li>)}</ul>
      <p className="text-sm text-muted">{x.moreUni}</p>
    </div>
  );
}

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
        {(topics?.length ?? 0) > 6 && subject !== "admission" && <label className="relative w-full sm:w-72"><span className="sr-only">{x.find}</span><Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.find} className="min-h-12 w-full rounded-full border border-border-strong bg-surface/85 pl-11 pr-4 focus:border-primary focus:outline-none" /></label>}
      </div>
      {!topics ? <Loader2 className="mx-auto my-20 size-8 animate-spin text-muted" aria-hidden /> : !shown.length ? <p className="py-16 text-center text-muted">{x.noFind}</p> : subject === "admission" ? <Past topics={shown} /> : (
        <ul className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {shown.map((t) => (
            <li key={t.kind + t.topic} className="min-w-0">
              <Card tint={t.kind === "past" ? "gold" : undefined} className="h-full"><CardBody className="grid content-start gap-3">
                <div className="flex items-baseline justify-between gap-3"><h2 className="min-w-0 text-xl [overflow-wrap:anywhere]">{t.topic}</h2><span className="shrink-0 text-sm text-muted">{x.kinds[t.kind]}</span></div>
                <p className="inline-flex items-center gap-1.5 text-sm text-muted"><Clock className="size-4" aria-hidden />{n(t.tests[0].n)}{x.n} · {n(t.tests[0].minutes)} {x.min}</p>
                <Exams t={t} />
              </CardBody></Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
