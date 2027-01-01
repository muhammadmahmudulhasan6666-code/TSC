import { CheckCircle2, Clock, Loader2, Play } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { classText } from "~/content/class-exam";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { enterExam, getDoor } from "~/lib/class-exam";
import { formatNumber } from "~/lib/format";
import { BrandMark, examTime } from "~/components/mcq/exam-face";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "পরীক্ষা | TSC" }, { name: "robots", content: "noindex" }];

/** Where a teacher's link leads: whose exam it is, when, and the way in. */
export default function ExamDoor() {
  const { t, locale, href } = useLocale(), x = classText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale), { me, ready } = useAuth(), { code = "" } = useParams(), go = useNavigate();
  const [d, setD] = useState<Awaited<ReturnType<typeof getDoor>> | null>(null), [none, setNone] = useState(false), [busy, setBusy] = useState(false);
  useEffect(() => { if (ready) getDoor(code).then(setD, () => setNone(true)); }, [code, me, ready]);
  if (none) return <div className="container-page grid min-h-[60svh] max-w-lg content-center justify-items-center gap-5 text-center"><h1 className="text-2xl">{x.gone}</h1><Button asChild><Link to={href("/dashboard/class")}>{x.desk}</Link></Button></div>;
  if (!d) return <div className="grid min-h-[60svh] place-items-center"><Loader2 className="size-8 animate-spin text-primary" aria-hidden /></div>;
  async function begin() {
    if (!me) return go(href(`/login?next=${encodeURIComponent(href(`/exam/${code}`))}`));
    setBusy(true);
    try { go(href(`/mcq/play/class?r=${(await enterExam(code)).id}`)); }
    catch (e) { const c = (e as { code?: string }).code; toast.error(c === "TS429" ? x.full : c === "TS410" ? x.over : c === "TS425" ? x.opensAt(examTime(d!.opens_at, locale)) : t.auth.genericError); setBusy(false); }
  }
  return (
    <div className="container-page grid min-h-[70svh] max-w-xl grid-cols-1 content-center py-10">
      <Card tint="violet"><CardBody className="grid gap-5 p-6 sm:p-9">
        <div className="grid justify-items-center gap-3 text-center"><BrandMark logo={d.logo} className="size-20" /><p className="font-bold text-primary [overflow-wrap:anywhere]">{x.by(d.brand)}</p><h1 className="text-3xl leading-tight [overflow-wrap:anywhere]">{d.title}</h1>
          <p className="tabular font-bold">{x.total(n(d.n), n(d.minutes))}</p><p className="text-muted">{d.parts.map((p) => `${names[p.subject]?.[1] ?? p.subject} ${n(p.n)}`).join(", ")}</p>
          <p className="tabular inline-flex items-center gap-1.5 text-muted"><Clock className="size-4" aria-hidden />{d.state === "soon" ? x.opensAt(examTime(d.opens_at, locale)) : x.closesAt(examTime(d.closes_at, locale))}</p></div>
        <ul className="grid gap-2 text-muted">{[...x.doorRules, d.neg ? x.negRule : x.noNeg].map((r) => <li key={r} className="flex gap-2"><CheckCircle2 className="mt-1 size-4 shrink-0 text-brand" aria-hidden />{r}</li>)}</ul>
        {d.mine ? <p className="rounded-2xl bg-gold-soft p-3 text-center">{x.yours}</p> : d.set ? <Button size="lg" asChild><Link to={href(`/mcq/play/class?r=${d.set.id}`)}>{d.set.done ? x.see : x.resume}</Link></Button> : d.state === "open" ? <Button size="lg" onClick={begin} disabled={busy}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <Play aria-hidden />}{me ? x.begin : x.login}</Button> : <p className="rounded-2xl bg-text/5 p-3 text-center font-bold">{d.state === "soon" ? x.opensAt(examTime(d.opens_at, locale)) : x.over}</p>}
      </CardBody></Card>
    </div>
  );
}
