import { ArrowRight, BookOpenCheck, Check, CheckCircle2, ExternalLink, GraduationCap, Loader2, NotebookPen, Play, Target, Timer, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { toast } from "sonner";
import type { Route } from "./+types/boostedly-mcq";
import { leagueText } from "~/content/league";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber, formatTaka } from "~/lib/format";
import { GROUPS, buyPack, getMcq, type McqHome } from "~/lib/mcq";
import { pageMeta } from "~/lib/seo";
import { useAuth } from "~/lib/auth";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal } from "~/components/fx/reveal";
import { SUBJECT_LOOK } from "./league";

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({ path: location.pathname, bn: { title: "BoostEdly MCQ: প্রতিদিন ১০টা MCQ free | TSC", description: mcqText("bn").metaDesc }, en: { title: "BoostEdly MCQ: ten free MCQs a day | TSC", description: mcqText("en").metaDesc } });
export const loader = () => getMcq().catch(() => null);

const ADMISSION = "https://boostedly-mcq.pages.dev";

export default function BoostEdlyMcq({ loaderData }: Route.ComponentProps) {
  const { locale, href } = useLocale();
  const x = mcqText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale);
  const { me } = useAuth();
  const go = useNavigate();
  const [sp, setSp] = useSearchParams();
  const [d, setD] = useState<McqHome | null>(loaderData);
  const [busy, setBusy] = useState(false);
  const pick = sp.get("s");
  useEffect(() => {
    getMcq().then(setD).catch(() => {});
  }, [me]);
  const sub = (code: string) => d?.subjects.find((s) => s.code === code);
  const daily = d?.me?.daily, per = d?.me?.per ?? [];
  const chosen = pick && sub(pick)?.pack ? pick : (per.find((p) => p.active)?.subject ?? d?.subjects.find((s) => s.pack)?.code ?? null);
  const own = per.find((p) => p.subject === chosen);
  const play = (s: string, q = "") => href(`/boostedly-mcq/play/${s}${q}`);
  async function buy() {
    if (!me) return go(href(`/login?next=${encodeURIComponent(href(`/boostedly-mcq?s=${chosen}`))}`));
    setBusy(true);
    try {
      go(href(`/pay/${(await buyPack(chosen!)).payment_request_id}`));
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <div className="container-page grid grid-cols-1 gap-12 pb-28 pt-8 sm:gap-16 sm:pt-12 [&>*]:min-w-0">
      <section className="grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
        <Reveal>
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 font-bold text-primary"><BookOpenCheck className="size-5" aria-hidden />BoostEdly MCQ</p>
          <h1 className="text-4xl leading-tight sm:text-5xl">{x.title}</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">{x.lead}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            {daily ? (
              <Button size="lg" asChild><Link to={play(daily.subject)}>{daily.status === "done" ? <CheckCircle2 aria-hidden /> : <Play aria-hidden />}{daily.status === "done" ? x.seeResult : x.resume}</Link></Button>
            ) : (
              <Button size="lg" onClick={() => document.getElementById("subjects")?.scrollIntoView({ behavior: "smooth" })}><Play aria-hidden />{x.start}</Button>
            )}
            <Button size="lg" variant="secondary" asChild><Link to={href("/league")}><Trophy aria-hidden />{x.leagueCta}</Link></Button>
          </div>
          {daily?.status === "done" && <p className="mt-4 text-muted"><b className="text-brand">{x.doneToday}: {n(daily.score ?? 0)}/{n(10)}.</b> {x.tomorrow}</p>}
        </Reveal>
        <Reveal delay={0.1}>
          <Card tint="gold"><CardBody className="grid gap-4">
            <h2 className="text-xl">{x.rulesTitle}</h2>
            <ul className="grid gap-3">{x.rules.map((r) => <li key={r} className="flex gap-3"><Check className="mt-1 size-5 shrink-0 text-brand" aria-hidden /><span>{r}</span></li>)}</ul>
          </CardBody></Card>
        </Reveal>
      </section>

      <section id="subjects" className="grid scroll-mt-24 gap-8">
        <p className="text-lg text-muted">{x.pickBody}</p>
        {GROUPS.map((g) => (
          <div key={g.code} className="grid gap-4">
            <h2 className="text-2xl">{g[locale]} <span className="ml-1 text-base font-normal text-muted">{locale === "bn" ? g.hintBn : g.hintEn}</span></h2>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {g.subjects.map((code) => {
                const s = sub(code), look = SUBJECT_LOOK[code], Icon = look.icon, off = !s?.open, owned = per.find((p) => p.subject === code)?.active;
                const body = (
                  <CardBody className="grid h-full content-between gap-4 p-4 sm:p-5">
                    <span className="grid size-12 place-items-center rounded-2xl bg-[var(--chip)] text-[var(--accent)]"><Icon className="size-6" aria-hidden /></span>
                    <span>
                      <b className="block text-lg leading-snug">{names[code][1]}</b>
                      <span className="text-sm text-muted">{off ? x.soon : `${n(s!.questions)} ${x.questions}`}</span>
                    </span>
                    {!off && <span className="inline-flex items-center gap-1 text-sm font-bold text-[var(--accent)]">{owned ? x.packOwned : x.play}<ArrowRight className="size-4" aria-hidden /></span>}
                  </CardBody>
                );
                return (
                  <li key={code}>
                    <Card tint={look.tint} className={cn("h-full", off ? "opacity-60" : "lift")}>
                      {off ? body : owned ? <button type="button" className="block h-full w-full text-left" onClick={() => { setSp({ s: code }, { replace: true, preventScrollReset: true }); document.getElementById("pack")?.scrollIntoView({ behavior: "smooth" }); }}>{body}</button> : <Link to={play(daily ? daily.subject : code)} className="block h-full">{body}</Link>}
                    </Card>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>

      {chosen && d?.price != null && (
        <section id="pack" className="scroll-mt-24">
          <Card tint="violet"><CardBody className="grid gap-6 p-6 sm:p-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl">{own?.active ? `${names[chosen][1]}: ${x.pack}` : x.packTitle}</h2>
                {!own?.active && <p className="mt-1 text-muted">{x.packBody}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {d.subjects.filter((s) => s.pack).map((s) => <button key={s.code} type="button" aria-pressed={s.code === chosen} onClick={() => setSp({ s: s.code }, { replace: true, preventScrollReset: true })} className={cn("min-h-11 rounded-full border px-4 text-sm font-bold", s.code === chosen ? "border-primary bg-primary/10 text-primary" : "border-border-strong bg-surface/70 text-muted hover:text-text")}>{names[s.code][1]}</button>)}
              </div>
            </div>
            {own?.active ? (
              <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr] [&>*]:min-w-0">
                <div className="grid content-start gap-3">
                  <h3 className="flex items-center gap-2 text-xl"><Timer className="size-5 text-primary" aria-hidden />{x.tests}</h3>
                  <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                    {own.tests.map((t) => (
                      <li key={t.no}><Link to={play(chosen, `?kind=test&no=${t.no}`)} className={cn("grid min-h-20 place-items-center content-center rounded-2xl border bg-surface/80 text-center hover:border-primary", t.status === "done" ? "border-brand/50" : t.status === "open" ? "border-gold" : "border-border-strong")}>
                        <b className="tabular text-xl">{n(t.no)}</b><span className={cn("text-xs font-bold", t.status === "done" ? "text-brand" : "text-muted")}>{t.status === "done" ? `${n(t.score ?? 0)}/${n(10)}` : x.play}</span>
                      </Link></li>
                    ))}
                  </ul>
                </div>
                <div className="grid content-start gap-5">
                  <div className="grid gap-2 rounded-2xl bg-surface/80 p-4">
                    <h3 className="flex items-center gap-2 text-xl"><NotebookPen className="size-5 text-primary" aria-hidden />{x.wrongBook}</h3>
                    <p className="text-muted">{own.wrong ? x.wrongN(n(own.wrong)) : x.wrongNone}</p>
                    {!!own.wrong && <Button size="sm" className="justify-self-start" asChild><Link to={play(chosen, "?kind=wrong")}>{x.practise}</Link></Button>}
                  </div>
                  <div className="grid gap-3 rounded-2xl bg-surface/80 p-4">
                    <h3 className="flex items-center gap-2 text-xl"><Target className="size-5 text-primary" aria-hidden />{x.topics}</h3>
                    {!own.topics.length ? <p className="text-muted">{x.topicsNone}</p> : own.topics.map((t) => (
                      <div key={t.topic} className="grid gap-1">
                        <span className="flex justify-between gap-3 text-sm"><b className="min-w-0 [overflow-wrap:anywhere]">{t.topic}</b><span className="tabular shrink-0 text-muted">{n(t.right)}/{n(t.n)} {x.accuracy}</span></span>
                        <span className="h-2 overflow-hidden rounded-full bg-text/8"><span className="block h-full rounded-full bg-brand" style={{ width: `${(t.right / t.n) * 100}%` }} /></span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid items-end gap-6 sm:grid-cols-[1fr_auto]">
                <ul className="grid gap-3">{x.packList.map((r) => <li key={r} className="flex gap-3"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /><span>{r}</span></li>)}</ul>
                <div className="grid gap-2 sm:justify-items-end">
                  <b className="text-xl">{names[chosen][1]}</b>
                  {own?.pack_status === "awaiting_payment" && own.payment_request_id ? <Button size="lg" onClick={buy} disabled={busy}>{x.packPay}</Button> : <Button size="lg" onClick={buy} disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden />}{x.buy(formatTaka(d.price, locale))}</Button>}
                  <span className="max-w-60 text-sm text-muted sm:text-right">{x.packOnly}</span>
                </div>
              </div>
            )}
          </CardBody></Card>
        </section>
      )}

      {per.some((p) => p.sets > 0) && (
        <section className="grid gap-4">
          <h2 className="text-2xl">{x.mine}</h2>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {per.filter((p) => p.sets > 0).map((p) => <li key={p.subject} className="glass flex items-center justify-between gap-3 rounded-2xl p-4"><b>{names[p.subject][1]}</b><span className="tabular text-sm text-muted">{n(p.sets)} {x.sets} · {n(Math.round((p.correct / Math.max(1, p.answered)) * 100))}% {x.accuracy}</span></li>)}
          </ul>
        </section>
      )}

      <section>
        <Card tint="mint"><CardBody className="flex flex-wrap items-center gap-5 p-6 sm:p-8">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[var(--chip)] text-[var(--accent)]"><GraduationCap className="size-8" aria-hidden /></span>
          <div className="min-w-0 flex-1 basis-64"><h2 className="text-2xl">{x.admTitle}</h2><p className="mt-1 text-muted">{x.admBody}</p><p className="mt-1 text-sm text-muted">{x.admNote}</p></div>
          <Button size="lg" variant="secondary" asChild><a href={ADMISSION} target="_blank" rel="noopener">{x.admCta}<ExternalLink aria-hidden /></a></Button>
        </CardBody></Card>
      </section>
    </div>
  );
}
