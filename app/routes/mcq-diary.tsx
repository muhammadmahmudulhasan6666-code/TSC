import { ArrowRight, BookOpenCheck, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { leagueText } from "~/content/league";
import { mcqText, ordinal } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber } from "~/lib/format";
import { type McqHistory, getHistory, voteExam, topicName } from "~/lib/mcq";
import { Reveal } from "~/components/fx/reveal";
import { ShareCard } from "~/components/league/share-card";
import { LikeButton } from "~/components/mcq/vote";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "TSC MCQ | TSC" }, { name: "robots", content: "noindex" }];

/** Every exam a student took: which day, which marks, which place, and a button to show it off. */
export default function McqDiary() {
  const { t, locale, href } = useLocale(), x = mcqText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale), { me } = useRequireAuth();
  const [d, setD] = useState<McqHistory | null>(null), [busy, setBusy] = useState(false);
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
      {!d.total ? <Card tint="violet"><CardBody className="grid justify-items-center gap-4 py-12 text-center"><BookOpenCheck className="size-10 text-primary" aria-hidden /><p className="text-muted">{x.none}</p><Button asChild><Link to={href("/mcq")}>{x.freeCta}<ArrowRight aria-hidden /></Link></Button></CardBody></Card> : <>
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
