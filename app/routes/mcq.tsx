import { ArrowRight, BookOpenCheck, Check, CheckCircle2, ClipboardList, GraduationCap, Loader2, Play, Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import type { Route } from "./+types/mcq";
import { leagueText } from "~/content/league";
import { modelText } from "~/content/model";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber, formatTaka } from "~/lib/format";
import { GROUPS, TRACKS, buyPremium, getMcq, type McqHome } from "~/lib/mcq";
import { pageMeta } from "~/lib/seo";
import { useAuth } from "~/lib/auth";
import { Finder } from "~/components/mcq/finder";
import { FreeSlots } from "~/components/mcq/free-slots";
import { McqNumbers } from "~/components/mcq/numbers";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal } from "~/components/fx/reveal";
import { type Plan, Plans, planName, usePlan } from "~/components/money/plans";
import { Standing } from "~/components/mcq/standing";
import { SUBJECT_LOOK } from "~/lib/subject-look";

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({ path: location.pathname, bn: { title: mcqText("bn").metaTitle, description: mcqText("bn").metaDesc }, en: { title: mcqText("en").metaTitle, description: mcqText("en").metaDesc } });
export const loader = () => getMcq().catch(() => null);

export function Premium({ plans: plain, modelPlans = [], me }: { plans: Plan[]; modelPlans?: Plan[]; me: McqHome["me"] }) {
  const { locale, href } = useLocale();
  const x = mcqText(locale), go = useNavigate();
  const [busy, setBusy] = useState(false), [model, setModel] = useState(!plain.length), m = modelText(locale), plans = model ? modelPlans : plain, [plan, setPlan] = usePlan(plans), at = plans.find((p) => p.code === plan) ?? plans[0];
  async function buy() {
    if (!me) return go(href(`/login?next=${encodeURIComponent(href("/mcq#premium"))}`));
    setBusy(true);
    try {
      go(href(`/pay/${(await buyPremium(at.code)).payment_request_id}`));
    } catch (e) {
      toast.error((e as Error).message);
      setBusy(false);
    }
  }
  return (
    <Card tint="violet"><CardBody className="grid items-start gap-6 p-6 sm:p-8 lg:grid-cols-2 [&>*]:min-w-0">
      <div>
        <h2 className="text-3xl">{model ? m.plan : x.premTitle}</h2>
        <p className="mt-1 text-muted">{model ? m.planBody : x.premBody}</p>
        <ul className="mt-5 grid gap-3">{[...(model ? m.planList : []), ...x.premList].map((r) => <li key={r} className="flex gap-3"><CheckCircle2 className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /><span>{r}</span></li>)}</ul>
      </div>
      <div className="grid gap-4">
        {!!plain.length && !!modelPlans.length && <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-full bg-surface/90 p-1">{[false, true].map((v) => <button key={String(v)} type="button" role="radio" aria-checked={model === v} onClick={() => setModel(v)} className={cn("min-h-11 rounded-full px-3 font-bold", model === v && "bg-primary text-white")}>{v ? m.plan : m.plain}</button>)}</div>}
        <Plans plans={plans} value={at.code} onChange={setPlan} />
        <Button size="lg" onClick={buy} disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden />}{x.buy(planName(at, locale === "bn"), formatTaka(at.price, locale))}</Button>
        {me?.payment && <Link to={href(`/pay/${me.payment}`)} className="text-center font-bold text-primary underline">{x.pay}</Link>}
      </div>
    </CardBody></Card>
  );
}

/** Your own test: subject, level and length. */
function Builder({ d }: { d: McqHome }) {
  const { locale, href } = useLocale();
  const x = mcqText(locale), names = leagueText(locale).subjects, go = useNavigate();
  const [v, setV] = useState({ subject: "", level: "" });
  const pick = (on: boolean) => cn("min-h-11 rounded-full border px-4 font-bold", on ? "border-primary bg-primary text-white" : "border-border-strong bg-surface/85 hover:border-primary");
  return (
    <Card tint="gold"><CardBody className="grid gap-5 p-6 sm:p-8">
      <div><h2 className="text-3xl">{x.build}</h2><p className="mt-1 text-muted">{x.buildBody}</p></div>
      <label className="grid gap-2 font-bold sm:max-w-sm">{x.subject}
        <select value={v.subject} onChange={(e) => setV({ ...v, subject: e.target.value })} className="min-h-12 rounded-full border border-border-strong bg-surface/85 px-4 font-normal focus:border-primary focus:outline-none">
          <option value="">{x.allSubjects}</option>
          {d.subjects.filter((s) => s.tests && !TRACKS.some((t) => t.code === s.code)).map((s) => <option key={s.code} value={s.code}>{names[s.code]?.[1]}</option>)}
        </select>
      </label>
      <fieldset className="grid gap-2"><legend className="mb-2 font-bold">{x.level}</legend><div className="flex flex-wrap gap-2">{(["", "E", "M", "H"] as const).map((l) => <button key={l} type="button" aria-pressed={v.level === l} onClick={() => setV({ ...v, level: l })} className={pick(v.level === l)}>{x.levels[l || "all"]}</button>)}</div></fieldset>
      <Button className="justify-self-start" onClick={() => go(href(`/mcq/play/build?subject=${v.subject}&level=${v.level}&n=10`))}><Play aria-hidden />{x.go}</Button>
    </CardBody></Card>
  );
}

export default function TscMcq({ loaderData }: Route.ComponentProps) {
  const { locale, href } = useLocale();
  const x = mcqText(locale), mt = modelText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale);
  const { me } = useAuth();
  const [d, setD] = useState<McqHome | null>(loaderData);
  useEffect(() => {
    getMcq().then(setD).catch(() => {});
  }, [me]);
  const sub = (code: string) => d?.subjects.find((s) => s.code === code), adm = sub("admission");
  return (
    <div className="container-page grid grid-cols-1 gap-12 pb-28 pt-8 sm:gap-16 sm:pt-12 [&>*]:min-w-0">
      <section className="grid items-center gap-8 lg:grid-cols-[1.3fr_1fr]">
        <Reveal>
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-1.5 font-bold text-primary"><BookOpenCheck className="size-5" aria-hidden />TSC MCQ</p>
          <h1 className="text-4xl leading-tight sm:text-5xl">{x.title}</h1>
          <p className="mt-4 max-w-xl text-lg text-muted">{x.lead(n(d?.free_per_day ?? 3))}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="lg" onClick={() => document.getElementById("find")?.scrollIntoView({ behavior: "smooth" })}><Play aria-hidden />{x.start}</Button>
            <Button size="lg" variant="secondary" onClick={() => document.getElementById("standing")?.scrollIntoView({ behavior: "smooth" })}><Trophy aria-hidden />{x.stTitle}</Button>
          </div>
        </Reveal>
        <Reveal delay={0.1}>
          <Card tint="gold"><CardBody className="grid gap-4">
            <h2 className="text-xl">{x.rulesTitle}</h2>
            <ul className="grid gap-3">{x.rules.map((r) => <li key={r} className="flex gap-3"><Check className="mt-1 size-5 shrink-0 text-brand" aria-hidden /><span>{r}</span></li>)}</ul>
          </CardBody></Card>
        </Reveal>
      </section>

      {d && !d.me && <Reveal from="up"><FreeSlots d={d} /></Reveal>}
      {d?.me && <section className="grid gap-4"><h2 className="text-2xl">{x.dash}</h2><McqNumbers d={d} /></section>}

      <Finder home={d} />
      <Standing />

      <section id="subjects" className="grid scroll-mt-24 gap-8">
        <div className="grid gap-4">
          <div><h2 className="text-3xl">{x.goalTitle}</h2><p className="mt-1 text-muted">{x.goalBody}</p></div>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {TRACKS.filter((t) => sub(t.code)?.tests).map((t) => {
              const { icon: Icon, tint } = SUBJECT_LOOK[t.code];
              return (
                <li key={t.code}><Card tint={tint} className="lift h-full"><Link to={href(`/mcq/s/${t.code}`)} className="block h-full"><CardBody className="flex h-full items-start gap-4 p-4 sm:p-5">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--chip)] text-[var(--accent)]"><Icon className="size-6" aria-hidden /></span>
                  <span className="min-w-0"><b className="block text-lg leading-snug">{names[t.code][1]}</b><span className="block text-sm text-muted">{t[locale]}</span><span className="mt-1 block text-sm font-bold text-[var(--accent)]">{n(sub(t.code)!.tests)} Model Test</span></span>
                </CardBody></Link></Card></li>
              );
            })}
          </ul>
        </div>
        <Link to={href("/mcq/model")} className="block">
          <Card tint="violet" className="lift"><CardBody className="flex flex-wrap items-center gap-5 p-5 sm:p-7">
            <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[var(--chip)] text-[var(--accent)]"><ClipboardList className="size-8" aria-hidden /></span>
            <span className="min-w-0 flex-1 basis-56"><b className="block text-2xl">{mt.title}</b><span className="text-muted">{mt.lead}</span></span>
            <span className="inline-flex items-center gap-1 font-bold text-[var(--accent)]">Model Test<ArrowRight className="size-5" aria-hidden /></span>
          </CardBody></Card>
        </Link>
        {!!adm?.tests && (
          <Link to={href("/mcq/s/admission")} className="block">
            <Card tint="mint" className="lift"><CardBody className="flex flex-wrap items-center gap-5 p-5 sm:p-7">
              <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-[var(--chip)] text-[var(--accent)]"><GraduationCap className="size-8" aria-hidden /></span>
              <span className="min-w-0 flex-1 basis-56"><b className="block text-2xl">{x.admTitle}</b><span className="text-muted">{x.admBody}</span></span>
              <span className="inline-flex items-center gap-1 font-bold text-[var(--accent)]">{n(adm.tests)} {x.exams}<ArrowRight className="size-5" aria-hidden /></span>
            </CardBody></Card>
          </Link>
        )}
        <h2 className="-mb-4 text-3xl">{x.bySubject}</h2>
        {GROUPS.map((g) => (
          <div key={g.code} className="grid gap-4">
            <h3 className="text-2xl">{g[locale]} <span className="ml-1 text-base font-normal text-muted">{locale === "bn" ? g.hintBn : g.hintEn}</span></h3>
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
              {g.subjects.map((code) => {
                const s = sub(code), look = SUBJECT_LOOK[code], Icon = look.icon, off = !s?.tests;
                const body = (
                  <CardBody className="grid h-full content-between gap-4 p-4 sm:p-5">
                    <span className="grid size-12 place-items-center rounded-2xl bg-[var(--chip)] text-[var(--accent)]"><Icon className="size-6" aria-hidden /></span>
                    <span><b className="block text-lg leading-snug">{names[code][1]}</b><span className="text-sm text-muted">{off ? x.soon : `${n(s.tests)} ${x.exams}`}</span></span>
                  </CardBody>
                );
                return <li key={code}><Card tint={look.tint} className={cn("h-full", off ? "opacity-60" : "lift")}>{off ? body : <Link to={href(`/mcq/s/${code}`)} className="block h-full">{body}</Link>}</Card></li>;
              })}
            </ul>
          </div>
        ))}
      </section>

      {d && <Builder d={d} />}

      {!!d?.plans?.length && <section id="premium" className="scroll-mt-24"><Premium plans={d.plans} modelPlans={d.model_plans} me={d.me} /></section>}
    </div>
  );
}
