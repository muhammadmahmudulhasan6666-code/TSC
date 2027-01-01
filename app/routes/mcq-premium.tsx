import { ArrowLeft, CalendarCheck, Check, Loader2, Play, Trophy, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router";
import { mcqText, ordinal } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { formatNumber, formatTaka } from "~/lib/format";
import { type McqHome, getMcq, topicName } from "~/lib/mcq";
import { isFull } from "~/components/mcq/exams";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Premium } from "./mcq";

export const meta = () => [{ title: "TSC MCQ Premium | TSC" }, { name: "robots", content: "noindex" }];

/** Where the exam after the last free one leads: what was done today, what Premium opens, and that tomorrow is free again. */
export default function McqPremium() {
  const { locale, href } = useLocale(), x = mcqText(locale), n = (v: number) => formatNumber(v, locale), { me } = useAuth(), [sp] = useSearchParams(), want = sp.get("want"), name = (useLocation().state as { name?: string } | null)?.name, [d, setD] = useState<McqHome | null>(null);
  useEffect(() => { getMcq().then(setD).catch(() => {}); }, [me]);
  if (!d) return <div className="grid min-h-[60svh] place-items-center"><Loader2 className="size-8 animate-spin text-muted" aria-hidden /></div>;
  const full = isFull(d), k = n(d.free_per_day), today = d.me?.recent.slice(0, Math.min(d.me.today, d.free_per_day)) ?? [];
  return (
    <div className="container-page grid max-w-4xl grid-cols-1 gap-7 pb-28 pt-6 [&>*]:min-w-0">
      <Link to={href("/mcq#find")} className="inline-flex min-h-11 items-center gap-1.5 justify-self-start font-bold text-muted hover:text-text"><ArrowLeft className="size-4" aria-hidden />{x.back}</Link>
      <div className="grid gap-3 text-center">
        <h1 className="text-4xl leading-tight [text-wrap:balance] sm:text-5xl">{d.me?.premium ? x.unlimited : full ? x.fullTitle(k) : x.premTitle}</h1>
        <p className="mx-auto max-w-xl text-lg text-muted">{d.me?.premium ? x.premBody : full ? x.fullBody : x.premBody}</p>
      </div>
      {d.me?.premium ? <Button size="lg" className="justify-self-center" asChild><Link to={href(want ? `/mcq/play/${want}` : "/mcq#find")}><Play aria-hidden />{x.start}</Link></Button> : <>
        {!!today.length && <ul className="grid gap-3 sm:grid-cols-3">{today.map((r) => <li key={r.id}><Link to={href(`/mcq/play/${r.test}?r=${r.id}`)} className="glass block h-full rounded-[22px] p-4 hover:ring-1 hover:ring-primary"><span className="line-clamp-2 text-sm text-muted">{topicName(r.topic, locale)}</span><b className="tabular text-2xl">{n(r.score)}/{n(r.full)}</b>{r.rank && <span className="ml-2 text-sm font-bold text-primary">{x.rankOf(ordinal(r.rank, locale, n(r.rank)), n(r.players))}</span>}</Link></li>)}</ul>}
        {name && want && <p className="rounded-2xl bg-gold-soft p-4 text-center">{x.wantNext(name)}</p>}
        <Card><CardBody className="overflow-x-auto p-0"><table className="w-full text-left">
          <thead><tr className="border-b border-border"><th className="p-4"><span className="sr-only">{x.what}</span></th><th className="p-4 text-center">Free</th><th className="bg-violet/10 p-4 text-center text-violet">Premium</th></tr></thead>
          <tbody>{x.compare(k).map(([what, a, b]) => <tr key={what} className="border-b border-border last:border-0"><th className="p-4 font-normal">{what}</th>{[a, b].map((v, i) => <td key={i} className={i ? "bg-violet/10 p-4 text-center font-bold" : "p-4 text-center text-muted"}>{v === "yes" ? <Check className="mx-auto size-5 text-brand" aria-label={x.yes} /> : v === "no" ? <X className="mx-auto size-5" aria-label={x.noWord} /> : v}</td>)}</tr>)}</tbody>
        </table></CardBody></Card>
        {d.price != null && <><Premium price={d.price} me={d.me} /><p className="-mt-3 text-center text-muted">{x.perDay(formatTaka(Math.ceil(d.price / 30), locale))}</p></>}
        <p className="flex items-center justify-center gap-2 text-center"><CalendarCheck className="size-5 shrink-0 text-brand" aria-hidden />{x.tomorrow(k)}</p>
        <Button variant="secondary" className="justify-self-center" asChild><Link to={href("/league")}><Trophy aria-hidden />{x.vault}</Link></Button>
      </>}
    </div>
  );
}
