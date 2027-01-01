import { Loader2, Lock, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { guardianText } from "~/content/guardian";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber } from "~/lib/format";
import { type McqGuardian, getGuardian, topicName } from "~/lib/mcq";
import { modelName } from "~/routes/mcq-model";
import { openShare } from "~/components/site/social";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

/** The study record a student sends home: exams, usual marks, subjects, and where time would help. */
export function GuardianReport() {
  const { t, locale, href } = useLocale(), g = guardianText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale), { me } = useAuth();
  const [span, setSpan] = useState(30), [d, setD] = useState<McqGuardian | null>(null), [shut, setShut] = useState(false);
  useEffect(() => {
    let on = true;
    setD(null);
    getGuardian(span).then((r) => on && setD(r), (e) => on && ((e as { code?: string }).code === "TS402" ? setShut(true) : toast.error(t.auth.genericError)));
    return () => { on = false; };
  }, [span, t]);
  if (shut) return <Card tint="violet"><CardBody className="grid justify-items-center gap-4 py-12 text-center"><Lock className="size-10 text-primary" aria-hidden /><h2 className="text-2xl">{g.locked}</h2><p className="max-w-lg text-muted">{g.lockedBody}</p><Button asChild><Link to={href("/mcq/premium")}>{g.see}</Link></Button></CardBody></Card>;
  const min = d ? Math.round(d.ms / 60000) : 0, time = g.hm(n(Math.floor(min / 60)), n(min % 60)), move = d?.before === null || d?.average == null ? null : Math.round(d.average - d!.before!);
  const trend = move === null ? null : move > 1 ? g.up(n(move)) : move < -1 ? g.down(n(-move)) : g.same, name = (s: string) => names[s]?.[1] ?? s;
  const facts: [string, string][] = d?.exams ? [[g.exams, n(d.exams)], [g.days, n(d.active_days)], [g.usual, `${n(d.average!)}%`], [g.best, `${n(d.best!)}%`], [g.asked, n(d.asked)], [g.time, time]] : [];
  const send = () => d && openShare(g.text(me?.fullName ?? "", g.spans[span], [
    ...facts.map(([k, v]) => `${k}: ${v}`), ...(trend ? [trend] : []), "", `${g.subjects}:`, ...d.subjects.map((s) => `${name(s.subject)}: ${g.of(n(s.right), n(s.n))}`),
    ...(d.weak.length ? ["", `${g.weak}: ${d.weak.map((w) => topicName(w.topic, locale)).join(", ")}`] : []),
  ].join("\n")), href("/mcq"));
  return (
    <Card tint="mint"><CardBody className="grid gap-5 p-5 sm:p-7">
      <div><h2 className="text-2xl">{g.title}</h2><p className="text-muted">{g.body}</p></div>
      <div role="radiogroup" aria-label={g.tab} className="flex flex-wrap gap-2">{[7, 30, 0].map((k) => <button key={k} type="button" role="radio" aria-checked={span === k} onClick={() => setSpan(k)} className={cn("min-h-11 rounded-full border px-4 font-bold", span === k ? "border-primary bg-primary text-white" : "border-border-strong bg-surface/85 hover:border-primary")}>{g.spans[k]}</button>)}</div>
      {!d ? <div className="grid min-h-40 place-items-center"><Loader2 className="size-8 animate-spin text-primary" aria-hidden /></div> : !d.exams ? <p className="rounded-2xl bg-surface/80 p-6 text-center">{g.none}</p> : <>
        <dl className="grid grid-cols-2 gap-2 text-center sm:grid-cols-3">{facts.map(([k, v]) => <div key={k} className="rounded-2xl bg-surface/85 p-3"><dd className="tabular text-2xl font-bold">{v}</dd><dt className="text-sm text-muted">{k}</dt></div>)}</dl>
        {trend && <p className="rounded-2xl bg-gold-soft p-3 text-center font-bold">{trend}</p>}
        <section className="grid gap-3"><h3 className="text-xl">{g.subjects}</h3>
          <ul className="grid gap-3">{d.subjects.map((s) => <li key={s.subject}><p className="mb-1 flex justify-between gap-3"><b>{name(s.subject)}</b><span className="tabular text-muted">{g.of(n(s.right), n(s.n))}</span></p><span className="block h-3 overflow-hidden rounded-full bg-text/10"><span className="block h-full rounded-full bg-brand" style={{ width: `${(s.right / s.n) * 100}%` }} /></span></li>)}</ul>
        </section>
        {!!d.weak.length && <section className="grid gap-2"><h3 className="text-xl">{g.weak}</h3><ul className="flex flex-wrap gap-2">{d.weak.map((w) => <li key={w.subject + w.topic} className="rounded-full bg-surface/85 px-4 py-2"><b>{topicName(w.topic, locale)}</b> <span className="tabular text-sm text-muted">{name(w.subject)}, {g.of(n(w.right), n(w.n))}</span></li>)}</ul></section>}
        {!!d.models.length && <section className="grid gap-2"><h3 className="text-xl">{g.models}</h3><ul className="grid gap-2">{d.models.map((m, i) => <li key={i} className="flex justify-between gap-3 rounded-2xl bg-surface/85 px-4 py-3"><span><b className="block">{modelName(m.pattern, locale === "bn")}</b><span className="text-sm text-muted">{formatDate(m.day, locale, { day: "numeric", month: "long" })}</span></span><b className="tabular text-xl">{n(m.score)}/{n(m.full)}</b></li>)}</ul></section>}
        <div className="grid justify-items-start gap-2"><Button size="lg" onClick={send}><Send aria-hidden />{g.send}</Button><p className="text-sm text-muted">{g.note}</p></div>
      </>}
    </CardBody></Card>
  );
}
