import { ArrowRight, Award, CalendarDays, Calculator, Trophy, Crown, Orbit } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Route } from "./+types/champions";
import { champText } from "~/content/champions";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { formatDate, formatNumber } from "~/lib/format";
import { type Champions, getChampions } from "~/lib/league";
import { pageMeta } from "~/lib/seo";
import { Tabs } from "~/components/admin/kit";
import { Reveal } from "~/components/fx/reveal";
import { Podium } from "~/components/league/teams";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

const EMPTY: Champions = { team: 3, editions: [], next: [] };
export async function loader() {
  return { champions: await getChampions().catch(() => EMPTY) };
}
export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "Sprint Champions: সেরা স্কুল ও সেরা কলেজ | TSC", description: champText("bn").metaDesc },
    en: { title: "Sprint Champions: the best schools and colleges | TSC", description: champText("en").metaDesc },
  });

function Calc({ team }: { team: number }) {
  const { locale } = useLocale();
  const x = champText(locale), n = (v: number) => formatNumber(v, locale);
  const [people, setPeople] = useState(8);
  const [avg, setAvg] = useState(70);
  const score = (p: number) => Math.round(((avg * p) / (p + 5)) * 10) / 10;
  return (
    <Card tint="violet">
      <CardBody className="grid gap-5 sm:p-8">
        <h3 className="flex items-center gap-2 text-2xl"><Calculator className="size-6 text-violet" aria-hidden />{x.tryIt}</h3>
        {([[x.howMany, people, setPeople, 1, 100], [x.avgWill, avg, setAvg, 0, 100]] as const).map(([label, v, set, min, max]) => (
          <label key={label} className="grid gap-2">
            <span className="flex justify-between gap-3 font-bold">{label}<span className="tabular text-violet">{n(v)}</span></span>
            <input type="range" min={min} max={max} value={v} onChange={(e) => set(Number(e.target.value))} className="h-8 w-full accent-[var(--violet)]" />
          </label>
        ))}
        <div className="rounded-3xl bg-surface/80 p-5 text-center" aria-live="polite">
          <span className="text-sm text-muted">{x.yours}</span>
          <b className="tabular block text-5xl">{n(score(people))}</b>
          <p className="mt-1 text-sm font-bold text-violet">{people < team ? x.under : x.moreHelp(n(10), n(score(people + 10)))}</p>
        </div>
      </CardBody>
    </Card>
  );
}

export default function ChampionsPage({ loaderData }: Route.ComponentProps) {
  const { locale, href } = useLocale();
  const x = champText(locale), n = (v: number) => formatNumber(v, locale);
  const { me } = useAuth();
  const [d, setD] = useState<Champions>(loaderData.champions);
  const [level, setLevel] = useState<"school" | "college">("school");
  useEffect(() => void getChampions().then(setD).catch(() => {}), [me]);
  const won = d.editions.filter((e) => e.school.length || e.college.length);

  return (
    <div className="grid grid-cols-1 gap-14 pb-28 pt-10 sm:gap-20 sm:pt-16 [&>*]:min-w-0">
      <section className="container-page max-w-4xl text-center">
        <Reveal from="blur">
          <span className="inline-flex items-center gap-2 rounded-full bg-gold-soft px-3 py-1.5 text-sm font-bold text-gold"><Trophy className="size-4" aria-hidden />{x.eyebrow}</span>
        </Reveal>
        <Reveal from="up" delay={0.05}><h1 className="mt-5 text-4xl leading-tight sm:text-6xl">{x.title}</h1></Reveal>
        <Reveal from="up" delay={0.1}><p className="mx-auto mt-5 max-w-2xl text-lg text-muted">{x.lead}</p></Reveal>
      </section>

      <section className="container-page grid max-w-4xl gap-5">
        <div className="justify-self-center"><Tabs value={level} onChange={setLevel} items={[["school", x.school], ["college", x.college]]} /></div>
        {won.filter((e) => e[level].length).map((e) => (
          <Card key={e.code} tint="gold">
            <CardBody className="grid gap-5 sm:p-8">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-2xl sm:text-3xl">{e.label}</h2>
                <span className="text-sm text-muted">{formatDate(`${e.day}T06:00:00Z`, locale, { dateStyle: "long" })}</span>
              </div>
              <Podium teams={e[level]} />
              <div className="flex flex-wrap justify-center gap-2">{e[level].map((t) => <Button key={t.key} asChild variant="ghost" size="sm"><Link to={href(`/mathsprint/letter/${e.code}/${level}/${encodeURIComponent(t.key)}`)}><Award aria-hidden />{x.letter}: {t.name}</Link></Button>)}</div>
              <Button asChild variant="secondary" size="sm" className="justify-self-center"><Link to={href(`/mathsprint/leaderboard/${e.code}?view=schools`)}>{x.all}<ArrowRight aria-hidden /></Link></Button>
            </CardBody>
          </Card>
        ))}
        {!won.some((e) => e[level].length) && (
          <Card tint="gold">
            <CardBody className="grid justify-items-center gap-4 py-12 text-center">
              <div className="flex items-end gap-3" aria-hidden>
                {["h-16 w-20 bg-text/8", "h-24 w-24 bg-gold-soft ring-1 ring-gold/40", "h-12 w-20 bg-[#c27a3c]/12"].map((c, i) => <span key={c} className={`grid place-items-center rounded-t-2xl text-2xl font-bold text-muted ${c}`}>{n([2, 1, 3][i])}</span>)}
              </div>
              <p className="max-w-md text-lg font-bold">{x.empty}</p>
            </CardBody>
          </Card>
        )}
      </section>

      {d.next.length > 0 && (
        <section className="container-page grid max-w-4xl gap-4">
          <h2 className="text-3xl sm:text-4xl">{x.next}</h2>
          {d.next.map((e) => (
            <Card key={e.code} tint="rose">
              <CardBody className="flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-2xl">{e.label}</h3>
                  <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-muted">
                    <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" aria-hidden />{x.regFrom}: {formatDate(e.reg_opens_at, locale, { dateStyle: "medium" })}</span>
                    <span>{x.examAt}: {formatDate(e.exam_at, locale, { dateStyle: "medium", timeStyle: "short" })}</span>
                  </p>
                </div>
                <Button asChild><Link to={href("/mathsprint")}>{x.see}<ArrowRight aria-hidden /></Link></Button>
              </CardBody>
            </Card>
          ))}
        </section>
      )}

      <section className="container-page max-w-4xl">
        <h2 className="text-3xl sm:text-4xl">{x.how}</h2>
        <div className="mt-6 grid gap-5 lg:grid-cols-[1.1fr_1fr]">
          <ol className="grid content-start gap-3">
            {x.steps.map(([t, b], i) => (
              <li key={t} className="glass flex items-start gap-3 rounded-2xl p-4">
                <b className="tabular grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">{n(i + 1)}</b>
                <span><b className="block">{t}</b><span className="text-muted">{b}</span></span>
              </li>
            ))}
            <li className="px-2 text-sm text-muted">{x.levels}</li>
          </ol>
          <Calc team={d.team} />
        </div>
      </section>

      <section className="container-page grid max-w-4xl gap-4">
        <h2 className="text-2xl sm:text-3xl">{x.futureTitle}</h2>
        <ul className="grid gap-4 sm:grid-cols-2">{x.future.map(([a, b], i) => <li key={a}><Card tint={i ? "violet" : "gold"} className="h-full"><CardBody className="grid gap-2 sm:p-7"><b className="flex items-center gap-2 text-xl">{i ? <Orbit className="size-6 text-[var(--accent)]" aria-hidden /> : <Crown className="size-6 text-[var(--accent)]" aria-hidden />}{a}</b><p className="text-muted">{b}</p></CardBody></Card></li>)}</ul>
        <Link to={href("/mathsprint/season/3.0")} className="justify-self-start font-bold text-primary">{x.mySeason}</Link>
      </section>

      <section className="container-page max-w-4xl">
        <Card tint="mint">
          <CardBody className="grid gap-3 sm:p-8">
            <h2 className="text-2xl">{x.weekly}</h2>
            <p className="text-muted">{x.weeklyBody}</p>
            <Button asChild variant="secondary" className="justify-self-start"><Link to={href("/mcq")}>{x.weeklyCta}</Link></Button>
          </CardBody>
        </Card>
      </section>
    </div>
  );
}
