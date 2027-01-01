import { ArrowRight, BookOpenCheck, CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { toast } from "sonner";
import { guardianText } from "~/content/guardian";
import { leagueText } from "~/content/league";
import { mcqText, ordinal } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber } from "~/lib/format";
import { type McqHistory, type McqMistakes, getHistory, getMistakes, voteExam, topicName } from "~/lib/mcq";
import { Reveal } from "~/components/fx/reveal";
import { ShareCard } from "~/components/league/share-card";
import { GuardianReport } from "~/components/mcq/guardian";
import { LikeButton } from "~/components/mcq/vote";
import { Button } from "~/components/ui/button";
import { Solution, Tex } from "~/components/ui/tex";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "TSC MCQ | TSC" }, { name: "robots", content: "noindex" }];

/** What I got wrong, with the right answer and why. */
function Mistakes() {
  const { t, locale, href } = useLocale(), x = mcqText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale);
  const [d, setD] = useState<McqMistakes | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => { getMistakes().then(setD, () => toast.error(t.auth.genericError)); }, [t]);
  if (!d) return <div className="grid min-h-40 place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;
  const more = async () => {
    setBusy(true);
    await getMistakes(d.items.length).then((r) => setD({ ...r, items: [...d.items, ...r.items] })).catch(() => toast.error(t.auth.genericError));
    setBusy(false);
  };
  if (!d.total) return <Card tint="mint"><CardBody className="grid justify-items-center gap-3 py-12 text-center"><CheckCircle2 className="size-10 text-brand" aria-hidden /><p>{x.wrongNone}</p></CardBody></Card>;
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="min-w-0 flex-1 basis-64 text-muted">{x.wrongBody}</p><Button asChild><Link to={href(d.premium ? "/mcq/play/wrong" : "/mcq#premium")}>{x.againPrem}{!d.premium && ` (${x.premOnly})`}</Link></Button></div>
      <ol className="grid gap-3">{d.items.map((q) => (
        <li key={q.id}><Card><CardBody className="grid gap-3 !p-4 sm:!p-5">
          <p className="text-xs font-bold text-muted">{[names[q.subject]?.[1], q.topic, topicName(q.year, locale), formatDate(q.day, locale, { day: "numeric", month: "long" })].filter(Boolean).join(" · ")}</p>
          <p className="whitespace-pre-line text-lg font-bold leading-relaxed [overflow-wrap:anywhere]"><Tex subject={q.subject}>{q.q}</Tex></p>
          <div className="grid gap-2 sm:grid-cols-2">
            {q.picked !== null && <p className="flex items-start gap-2 rounded-2xl bg-danger/10 px-4 py-2.5 text-danger"><XCircle className="mt-1 size-4 shrink-0" aria-hidden /><span className="min-w-0 [overflow-wrap:anywhere]"><span className="block text-xs">{x.yours}</span><Tex subject={q.subject}>{q.options[q.picked]}</Tex></span></p>}
            <p className="flex items-start gap-2 rounded-2xl bg-brand-soft px-4 py-2.5 font-bold text-brand"><CheckCircle2 className="mt-1 size-4 shrink-0" aria-hidden /><span className="min-w-0 [overflow-wrap:anywhere]"><span className="block text-xs font-normal">{x.correct}</span><Tex subject={q.subject}>{q.options[q.answer]}</Tex></span></p>
          </div>
          <Solution text={q.explain} subject={q.subject} label={x.explain} />
        </CardBody></Card></li>
      ))}</ol>
      {d.more && <Button variant="secondary" className="justify-self-center" onClick={more} disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden />}{x.moreRows} ({n(d.total - d.items.length)})</Button>}
    </>
  );
}

/** Every exam a student took: which day, which marks, which place, and a button to show it off. */
export default function McqDiary() {
  const { t, locale, href } = useLocale(), x = mcqText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale), { me } = useRequireAuth();
  const [q] = useSearchParams(), tab = q.get("tab") ?? "", wrong = tab === "wrong", home = tab === "report", [d, setD] = useState<McqHistory | null>(null), [busy, setBusy] = useState(false);
  useEffect(() => {
    if (me) getHistory().then(setD, () => toast.error(t.auth.genericError));
  }, [me, t]);
  if (!d || !me) return <div className="grid min-h-[60svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;
  const more = async () => {
    setBusy(true);
    await getHistory(d.items.length).then((r) => setD({ ...r, items: [...d.items, ...r.items] })).catch(() => toast.error(t.auth.genericError));
    setBusy(false);
  };
  const like = (test: string, on: boolean) => voteExam(test, { like: on }).then((v) => setD((o) => o && { ...o, items: o.items.map((i) => (i.test === test ? { ...i, likes: v.likes, my_like: v.my_like } : i)) }), () => toast.error(t.auth.genericError));
  return (
    <div className="container-page grid max-w-4xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur"><h1 className="text-3xl sm:text-4xl">{x.diary}</h1><p className="mt-2 text-lg text-muted">{x.diaryBody}</p></Reveal>
      <nav className="flex flex-wrap gap-2" aria-label={x.diary}>{([["", x.results], ["?tab=wrong", x.wrongBook], ["?tab=report", guardianText(locale).tab]] as const).map(([k, label]) => <Link key={k} to={href(`/dashboard/mcq${k}`)} replace preventScrollReset aria-current={k === (tab && `?tab=${tab}`) ? "page" : undefined} className={cn("inline-flex min-h-11 items-center rounded-full px-5 font-bold", k === (tab && `?tab=${tab}`) ? "bg-primary text-on-primary" : "bg-text/6 text-muted hover:text-text")}>{label}</Link>)}</nav>
      {home ? <GuardianReport /> : !d.total && !wrong ? <Card tint="violet"><CardBody className="grid justify-items-center gap-4 py-12 text-center"><BookOpenCheck className="size-10 text-primary" aria-hidden /><p className="text-muted">{x.none}</p><Button asChild><Link to={href("/mcq")}>{x.freeCta}<ArrowRight aria-hidden /></Link></Button></CardBody></Card> : wrong ? <Mistakes /> : <>
        <Card tint="violet"><CardBody className="grid gap-5">
          <dl className="grid grid-cols-2 gap-2 text-center sm:grid-cols-4">{([[x.total, n(d.total)], [x.streak, n(d.streak)], [x.activeDays, n(d.active_days)], [x.best, `${n(d.best)}%`]] as const).map(([k, v]) => <div key={k} className="rounded-2xl bg-surface/80 p-3"><dd className="tabular text-3xl font-bold">{v}</dd><dt className="text-sm text-muted">{k}</dt></div>)}</dl>
          <div><p className="mb-2 text-sm text-muted">{x.last35}</p>
            <ol className="grid max-w-md grid-cols-7 gap-1.5">{d.days.map((v) => { const label = x.dayN(formatDate(v.day, locale, { day: "numeric", month: "long" }), n(v.n)); return <li key={v.day} title={label} aria-label={label} className={cn("tabular grid aspect-square place-items-center rounded-xl text-sm font-bold", v.n >= 3 ? "bg-primary text-white" : v.n ? "bg-primary/20 text-primary" : "bg-text/6 font-normal text-muted")}>{n(Number(v.day.slice(8)))}</li>; })}</ol>
          </div>
        </CardBody></Card>
        <ul className="grid gap-3">
          {d.items.map((r) => {
            const title = `${r.topic === "Model Test" ? `${names[r.subject]?.[1]} ${r.topic}` : (topicName(r.topic, locale) ?? names[r.subject]?.[1])}${r.no ? ` ${n(r.no)}` : ""}`, marks = `${n(r.score)}/${n(r.full)}`;
            return (
              <li key={r.id}><Card><CardBody className="flex flex-wrap items-center gap-x-4 gap-y-3 !p-4 sm:!p-5">
                <Link to={href(`/mcq/play/${r.test}?r=${r.id}`)} className="min-w-0 flex-1 basis-56 hover:text-primary"><b className="block text-lg leading-snug [overflow-wrap:anywhere]">{title}</b><span className="text-sm text-muted">{names[r.subject]?.[1]} · {formatDate(r.day, locale, { day: "numeric", month: "long" })} · {n(r.correct)} {x.right}, {n(r.wrong)} {x.wrong}</span></Link>
                <span className="sm:text-right"><b className="tabular block text-2xl">{marks}</b>{r.rank && <span className="tabular text-sm font-bold text-primary">{x.rankOf(ordinal(r.rank, locale, n(r.rank)), n(r.players))}</span>}</span>
                <span className="flex gap-2 max-sm:w-full">
                  <LikeButton on={r.my_like} likes={r.likes} label={`${x.like}: ${title}`} onClick={() => like(r.test, !r.my_like)} />
                  <ShareCard variant="secondary" className="max-sm:flex-1" label={x.share} text={x.shareText(title, marks)} path={href(`/mcq/play/${r.test}`)} card={() => ({ title: "TSC MCQ", name: me.fullName ?? x.hidden, school: title, score: n(r.score), of: `/ ${n(r.full)}`, part: r.score / r.full, facts: [[n(r.correct), x.right, "good"], [n(r.wrong), x.wrong, "bad"]], line: r.rank ? `${x.rank}: ${ordinal(r.rank, locale, n(r.rank))} (${x.among(n(r.players))})` : `${n(r.correct)}/${n(r.n)} ${x.right}`, foot: x.foot, url: "tscmmh.bd/mcq" })} />
                </span>
              </CardBody></Card></li>
            );
          })}
        </ul>
        {d.more && <Button variant="secondary" className="justify-self-center" onClick={more} disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden />}{x.moreRows}</Button>}
      </>}
    </div>
  );
}
