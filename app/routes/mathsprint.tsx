import { GraduationCap, Award, BookOpen, Calculator, CheckCircle2, Clock, CreditCard, Download, Loader2, Play, ShieldCheck, Trophy, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import type { Route } from "./+types/mathsprint";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { champText } from "~/content/champions";
import { type SprintBoard, getSprintSchools } from "~/lib/league";
import { MyTeam } from "~/components/league/teams";
import { Seal } from "~/components/league/badges";
import { useAuth } from "~/lib/auth";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { TIERS, msOverview, msBuyCompanion, type Edition, type Overview } from "~/lib/mathsprint";
import { pageMeta } from "~/lib/seo";
import { privateFileUrl } from "~/lib/upload";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Magnetic } from "~/components/fx/magnetic";
import { Reveal, Stagger } from "~/components/fx/reveal";
import { call } from "~/lib/backend";

export async function loader() {
  return { overview: await msOverview(false).catch(() => ({ editions: [], prices: {}, me: null }) as Overview) };
}

export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "MathSprint: বাংলাদেশের দ্রুততম গণিত প্রতিযোগিতা | TSC", description: "MathSprint 3.0: Junior, Mid, Senior, ১০টা প্রশ্ন, প্রতিটায় ৬০ সেকেন্ড। অংশ নেওয়া free, সাথে TSC certificate, rank আর leaderboard।" },
    en: { title: "MathSprint: Bangladesh's fastest maths contest | TSC", description: "MathSprint 3.0: 10 questions, 60 seconds each. Free to enter, with a TSC certificate, rank and leaderboard." },
    jsonLd: { "@context": "https://schema.org", "@type": "Event", name: "TSC MathSprint 3.0", startDate: "2027-02-06T10:00:00+06:00", eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode", organizer: { "@type": "EducationalOrganization", name: "TSC: Trust · Success · Care" } },
  });

/** Current time, starting only after mount so the pre-rendered HTML and the first client render match. */
function useNow(ms = 1000) {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

function Countdown({ to }: { to: string }) {
  const { t, locale } = useLocale();
  const x = t.ms;
  const now = useNow();
  const left = now ? Math.max(0, Date.parse(to) - now) : 0;
  const parts: [number, string][] = [
    [Math.floor(left / 864e5), x.days],
    [Math.floor((left / 36e5) % 24), x.hours],
    [Math.floor((left / 6e4) % 60), x.mins],
    [Math.floor((left / 1e3) % 60), x.secs],
  ];
  return (
    <div className="grid grid-cols-4 gap-2" role="timer">
      {parts.map(([n, l]) => (
        <div key={l} className="glass min-w-0 rounded-2xl px-1 py-3 text-center">
          <div className="tabular text-2xl font-bold sm:text-4xl">{now ? formatNumber(n, locale).padStart(2, locale === "bn" ? "০" : "0") : "–"}</div>
          <div className="text-xs text-muted">{l}</div>
        </div>
      ))}
    </div>
  );
}

export default function MathSprint({ loaderData }: Route.ComponentProps) {
  const { t, href, locale } = useLocale();
  const x = t.ms;
  const lt = leagueText(locale);
  const { me } = useAuth();
  const navigate = useNavigate();
  const [ov, setOv] = useState<Overview>(loaderData.overview);
  const clock = useNow(5000);
  const now = clock || 0;
  useEffect(() => {
    msOverview(!!me).then(setOv).catch(() => {});
  }, [me]);

  const editions = ov.editions;
  const [params] = useSearchParams();
  const sorted = [...editions].sort((a, b) => Date.parse(b.exam_at) - Date.parse(a.exam_at));
  // The chosen Sprint, else the next one to come, else the newest. Before the clock starts (pre-rendered page): the first without results.
  const coming = now ? sorted.filter((e) => Date.parse(e.exam_at) + 36e5 > now).reverse() : sorted.filter((e) => !e.results_published).slice(-1);
  const current: Edition | undefined = sorted.find((e) => e.code === params.get("sprint")) ?? coming[0] ?? sorted[0];
  const past = sorted.filter((e) => e.code !== current?.code && !coming.includes(e)), others = coming.filter((e) => e.code !== current?.code);
  const ct = champText(locale), edition = current?.code;
  const [board, setBoard] = useState<SprintBoard | null>(null);
  useEffect(() => {
    if (!edition) return;
    let live = true;
    getSprintSchools(edition).then((b) => live && setBoard(b)).catch(() => {});
    return () => void (live = false);
  }, [edition, me]);
  const mine = current && ov.me?.find((r) => r.edition === current.code);
  const regOpen = current && now >= Date.parse(current.reg_opens_at) && now <= Date.parse(current.reg_closes_at);
  const examStart = current ? Date.parse(current.exam_at) : 0;
  const examLive = current && now >= examStart && now <= examStart + (current.late_start_minutes + current.questions_per_paper * current.seconds_per_question / 60 + 2) * 6e4;

  async function companion() {
    const key = await call<string | null>("ms_companion_key", { _edition: current!.code });
    if (key) privateFileUrl(key).then((u) => window.open(u, "_blank"));
  }

  // Older backend: "registered" meant the Companion was paid for. New backend reports companion_status separately.
  const companionState = mine?.status === "registered" ? (mine.companion_status ?? "paid") : null;
  const buyCompanion = () => msBuyCompanion(mine!.registration_id).then((r) => r.payment_request_id && navigate(href(`/pay/${r.payment_request_id}`)));
  const companionCta =
    companionState === "paid" ? (
      <Button variant="secondary" onClick={companion}>
        <Download aria-hidden />
        {x.companion}
      </Button>
    ) : companionState === "payment_review" ? (
      <span className="rounded-full bg-gold-soft px-4 py-2.5 font-bold text-gold">{x.paymentReview}</span>
    ) : companionState === "awaiting_payment" ? (
      <Button variant="secondary" onClick={buyCompanion}>
        <CreditCard aria-hidden />
        {x.payNow}
      </Button>
    ) : companionState === "none" ? (
      <Button variant="secondary" onClick={buyCompanion}>
        <BookOpen aria-hidden />
        {x.buyCompanion}
        {ov.prices[mine!.tier] != null && ` · ${formatTaka(ov.prices[mine!.tier]!, locale)}`}
      </Button>
    ) : null;

  let cta: React.ReactNode = null;
  if (current) {
    if (mine?.status === "registered") {
      cta = examLive ? (
        <Button size="lg" asChild>
          <Link to={href(`/mathsprint/exam/${current.code}`)}>
            <Play aria-hidden />
            {x.startExam}
          </Link>
        </Button>
      ) : (
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-4 py-2.5 font-bold text-brand">
          <CheckCircle2 className="size-5" aria-hidden />
          {x.registered} · {current.tiers[mine.tier]?.[locale]}
        </span>
      );
    } else if (mine?.status === "payment_review") {
      cta = <span className="rounded-full bg-gold-soft px-4 py-2.5 font-bold text-gold">{x.paymentReview}</span>;
    } else if (mine?.status === "awaiting_payment") {
      cta = (
        <Button size="lg" onClick={buyCompanion}>
          <CreditCard aria-hidden />
          {x.payNow}
        </Button>
      );
    } else if (regOpen) {
      cta = (
        <Magnetic>
          <Button size="lg" asChild>
            <Link to={me ? href(`/mathsprint/register/${current.code}`) : `${href("/login")}?next=${encodeURIComponent(href(`/mathsprint/register/${current.code}`))}`}>
              <Trophy aria-hidden />
              {x.register}
            </Link>
          </Button>
        </Magnetic>
      );
    }
  }

  return (
    <div className="grid grid-cols-1 gap-16 pb-24 pt-10 sm:gap-20 sm:pt-16 [&>*]:min-w-0">
      <section className="container-page grid items-center gap-10 lg:grid-cols-[1.15fr_1fr]">
        <div className="min-w-0">
          <Reveal from="blur">
            <span className="inline-flex items-center gap-2 rounded-full bg-gold-soft px-3 py-1.5 text-sm font-bold text-gold">
              <Calculator className="size-4" aria-hidden />
              {current?.label ?? x.eyebrow}
            </span>
          </Reveal>
          <Reveal from="up" delay={0.05}>
            <h1 className="mt-5 text-4xl leading-tight sm:text-6xl">{current && current.subject !== "math" && current.subject ? current.label : x.title}</h1>
          </Reveal>
          <Reveal from="up" delay={0.1}>
            <p className="mt-5 max-w-xl text-lg text-muted">{x.subtitle}</p>
          </Reveal>
          <Reveal from="up" delay={0.15}>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {cta}
              {!examLive && (
                <Button size="lg" asChild variant={cta ? "secondary" : "primary"}>
                  <Link to={href("/league")}>
                    <Play aria-hidden />
                    {lt.warmupCta}
                  </Link>
                </Button>
              )}
              {mine?.status === "registered" && current?.subject !== "physics" && current?.subject !== "chemistry" && current?.subject !== "biology" && companionCta}
            </div>
            {others.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-2">
                {others.map((e) => <Link key={e.code} to={`?sprint=${e.code}`} className="rounded-full bg-surface/80 px-4 py-2 font-bold ring-1 ring-border">{e.label}</Link>)}
              </div>
            )}
          </Reveal>
        </div>
        {current && (
          <Reveal from="orbitRight">
            <Card tint="gold">
              <CardBody className="grid gap-5 p-6 sm:p-8">
                {examLive ? (
                  <p className="text-center text-xl font-bold text-primary">{x.examOpen}</p>
                ) : now < examStart ? (
                  <>
                    <p className="text-sm font-bold uppercase tracking-wider text-muted">{x.countdown}</p>
                    <Countdown to={current.exam_at} />
                  </>
                ) : (
                  <p className="text-center text-xl font-bold">{x.examOver}</p>
                )}
                <dl className="grid gap-2 text-sm">
                  {(
                    [
                      [x.regOpens, current.reg_opens_at],
                      [x.regCloses, current.reg_closes_at],
                      [x.examAt, current.exam_at],
                    ] as const
                  ).map(([k, v]) => (
                    <div key={k} className="flex justify-between gap-3 rounded-xl bg-surface/70 px-3 py-2">
                      <dt className="text-muted">{k}</dt>
                      <dd className="text-right font-bold">{formatDate(v, locale, { dateStyle: "medium", ...(k === x.examAt ? { timeStyle: "short" } : {}) })}</dd>
                    </div>
                  ))}
                </dl>
              </CardBody>
            </Card>
          </Reveal>
        )}
      </section>

      {current && (
        <section className="container-page">
          <Reveal from="up">
            <h2 className="text-3xl sm:text-4xl">{x.tiers}</h2>
            <p className="mt-2 text-muted">{x.feeNote}</p>
          </Reveal>
          <Stagger orbit className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
            {TIERS.filter((k) => current.tiers[k]).map((tier) => (
              <Card key={tier} tint={tier === "junior" ? "mint" : tier === "mid" ? "violet" : "rose"} className="h-full">
                <CardBody className="grid gap-3">
                  <h3 className="text-2xl">{current.tiers[tier]?.[locale]}</h3>
                  <p className="text-sm text-muted">{x.fee}</p>
                  <p className="text-4xl font-bold text-brand">{x.free}</p>
                  {(current.subject ?? "math") === "math" && ov.prices[tier] != null && (
                    <p className="text-sm text-muted">
                      {x.companionTitle}: <b className="tabular text-text">{formatTaka(ov.prices[tier]!, locale)}</b>
                    </p>
                  )}
                </CardBody>
              </Card>
            ))}
          </Stagger>
          <Reveal from="up">
            <Card tint="gold" className="mt-6">
              <CardBody className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
                <Seal code="ms_player" size={84} />
                <div>
                  <h3 className="text-xl">{lt.honourTitle}</h3>
                  <ul className="mt-2 grid gap-1.5">
                    {lt.honourList.map((h) => (
                      <li key={h} className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden />
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardBody>
            </Card>
          </Reveal>
        </section>
      )}

      {board && (
        <section className="container-page grid gap-4">
          <Reveal from="up">
            <h2 className="text-3xl sm:text-4xl">{ct.title}</h2>
            <p className="mt-2 max-w-3xl text-muted">{ct.lead} {ct.steps[2][1]}</p>
          </Reveal>
          <MyTeam board={board} code={current!.code} />
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="secondary"><Link to={href("/champions")}><Trophy aria-hidden />{ct.how}</Link></Button>
            {board.school.length + board.college.length > 0 && <Button asChild variant="ghost"><Link to={href(`/mathsprint/leaderboard/${current!.code}?view=schools`)}><Users aria-hidden />{ct.all}</Link></Button>}
          </div>
        </section>
      )}

      <section className="container-page max-w-3xl">
        <Reveal from="up">
          <h2 className="flex items-center gap-2 text-3xl sm:text-4xl">
            <ShieldCheck className="size-8 text-brand" aria-hidden />
            {x.rulesTitle}
          </h2>
        </Reveal>
        <ul className="mt-6 grid gap-3">
          {x.rules.map((r, i) => (
            <Reveal key={r} from="up" delay={i * 0.03}>
              <li className="glass flex items-start gap-3 rounded-2xl p-4">
                <Clock className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                {r}
              </li>
            </Reveal>
          ))}
        </ul>
      </section>

      {past.length > 0 && (
        <section className="container-page">
          <Reveal from="up">
            <h2 className="text-3xl sm:text-4xl">{x.pastTitle}</h2>
          </Reveal>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {past.map((e) => {
              const m = ov.me?.find((r) => r.edition === e.code);
              return (
                <Card key={e.code}>
                  <CardBody className="grid gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl">{e.label}</h3>
                      <span className="text-sm text-muted">{formatDate(e.exam_at, locale, { dateStyle: "medium" })}</span>
                    </div>
                    <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
                      <Users className="size-4" aria-hidden />
                      {lt.participants} {formatNumber(e.registered, locale)} {lt.people}
                      {m?.status === "registered" && <span className="rounded-full bg-gold-soft px-2.5 py-0.5 font-bold text-gold">{lt.joined}</span>}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild size="sm" variant="secondary">
                        <Link to={href(`/mathsprint/leaderboard/${e.code}`)}>
                          <Trophy aria-hidden />
                          {lt.who}
                        </Link>
                      </Button>
                      {m?.attempt && ["submitted", "auto_submitted"].includes(m.attempt.status) && (
                        <Button asChild size="sm">
                          <Link to={href(`/mathsprint/exam/${e.code}`)}><GraduationCap aria-hidden />{locale === "bn" ? "ফল ও সঠিক উত্তর" : "Result and answers"}</Link>
                        </Button>
                      )}
                      {m?.attempt && ["submitted", "auto_submitted"].includes(m.attempt.status) && (
                        <Button asChild size="sm" variant="secondary">
                          <Link to={href(`/mathsprint/certificate/${m.attempt.id}`)}>
                            <Award aria-hidden />
                            {x.certificate}
                          </Link>
                        </Button>
                      )}
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        </section>
      )}
      {!editions.length && (
        <div className="grid place-items-center">
          <Loader2 className="size-8 animate-spin text-primary" aria-hidden />
        </div>
      )}
    </div>
  );
}
