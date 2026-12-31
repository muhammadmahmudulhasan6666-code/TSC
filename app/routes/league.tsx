import { ArrowRight, Atom, Banknote, BookOpen, Briefcase, Calculator, ChartLine, Clock, Cpu, Crown, Dna, ExternalLink, Flame, FlaskConical, Globe, Landmark, Languages, Map, ReceiptText, Scale, Loader2, Play, Share2, Trophy, Users } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import type { Route } from "./+types/league";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { getLeague, type League } from "~/lib/league";
import { pageMeta } from "~/lib/seo";
import { TextField } from "~/components/auth/parts";
import { Tabs } from "~/components/admin/kit";
import { Reveal, Stagger } from "~/components/fx/reveal";
import { shareLink } from "~/components/league/share";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

const EMPTY: League = { week: { start: "", ends_at: "" }, subjects: [], players: [], schools: [], total_players: 0, total_schools: 0, last_school: null, me: null };
export async function loader() {
  return { league: await getLeague().catch(() => EMPTY) };
}
export const meta: Route.MetaFunction = ({ location }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: "TSC League: নিজের স্কুলকে জেতাও | TSC", description: leagueText("bn").metaDesc },
    en: { title: "TSC League: win it for your school | TSC", description: leagueText("en").metaDesc },
  });

export const SUBJECT_LOOK: Record<string, { icon: typeof Atom; tint: "rose" | "mint" | "gold" | "violet" }> = {
  math: { icon: Calculator, tint: "gold" }, physics: { icon: Atom, tint: "violet" }, chemistry: { icon: FlaskConical, tint: "mint" }, biology: { icon: Dna, tint: "rose" }, ict: { icon: Cpu, tint: "violet" },
  bangla: { icon: BookOpen, tint: "rose" }, english: { icon: Languages, tint: "mint" }, gk: { icon: Globe, tint: "gold" },
  accounting: { icon: ReceiptText, tint: "mint" }, business: { icon: Briefcase, tint: "gold" }, finance: { icon: Banknote, tint: "violet" }, economics: { icon: ChartLine, tint: "mint" }, history: { icon: Landmark, tint: "gold" }, civics: { icon: Scale, tint: "rose" }, geography: { icon: Map, tint: "violet" },
};

function WeekClock({ to }: { to: string }) {
  const { locale } = useLocale();
  const x = leagueText(locale);
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 30e3);
    return () => clearInterval(id);
  }, []);
  const left = now && to ? Math.max(0, Date.parse(to) - now) : 0;
  return (
    <div>
      <p className="flex items-center gap-1.5 text-sm font-bold text-muted">
        <Clock className="size-4" aria-hidden />
        {x.weekEnds}
      </p>
      <div className="mt-2 grid grid-cols-3 gap-2" role="timer">
        {([[left / 864e5, x.day], [(left / 36e5) % 24, x.hour], [(left / 6e4) % 60, x.min]] as const).map(([n, l]) => (
          <div key={l} className="rounded-2xl bg-surface/70 p-2.5 text-center">
            <b className="tabular block text-2xl">{now ? formatNumber(Math.floor(n), locale) : "–"}</b>
            <span className="text-xs text-muted">{l}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function SchoolForm({ onSaved }: { onSaved: () => void }) {
  const { locale } = useLocale();
  const x = leagueText(locale);
  const [name, setName] = useState("");
  const [hints, setHints] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => (name.trim().length > 2 ? call<string[]>("league_schools", { _q: name }).then(setHints).catch(() => {}) : setHints([])), 250);
    return () => clearTimeout(id);
  }, [name]);
  async function save(v: string) {
    setBusy(true);
    try {
      await call("league_set_school", { _name: v });
      toast.success(x.saved);
      onSaved();
    } catch {
      toast.error(x.badSchool);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="grid gap-3" onSubmit={(e) => (e.preventDefault(), save(name))}>
      <p className="font-bold">{x.joinSchool}</p>
      <TextField label={x.schoolName} value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoComplete="organization" />
      {hints.filter((h) => h !== name).length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {hints.map((h) => (
            <li key={h}>
              <button type="button" onClick={() => save(h)} className="min-h-10 rounded-2xl border border-border-strong bg-surface/70 px-3 py-1.5 text-left text-sm font-bold hover:border-primary/50">
                {h}
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button type="submit" size="sm" className="justify-self-start" disabled={busy || name.trim().length < 3}>
        {busy && <Loader2 className="animate-spin" aria-hidden />}
        {x.save}
      </Button>
    </form>
  );
}

const ARTS = ["bangla", "english", "gk"];
const PLACE = ["bg-gold-soft ring-1 ring-gold/40", "bg-text/7", "bg-[#c27a3c]/12"];
function Place({ rank }: { rank: number }) {
  const { locale } = useLocale();
  return rank <= 3 ? <Trophy className={cn("mx-auto size-6", ["text-gold", "text-muted", "text-[#b06a2c]"][rank - 1])} aria-label={formatNumber(rank, locale)} /> : <>{formatNumber(rank, locale)}</>;
}

export default function LeaguePage({ loaderData }: Route.ComponentProps) {
  const { locale, href } = useLocale();
  const x = leagueText(locale);
  const n = (v: number) => formatNumber(v, locale);
  const { me } = useAuth();
  const [d, setD] = useState<League>(loaderData.league);
  const [subject, setSubject] = useState("all");
  const [board, setBoard] = useState<"schools" | "players">("schools");
  const [kind, setKind] = useState("all");
  const load = useCallback(() => getLeague(subject === "all" ? null : subject, kind === "all" ? null : kind).then(setD).catch(() => {}), [subject, kind]);
  useEffect(() => void load(), [load, me]);
  const playTo = (s: string) => (me ? href(`/league/play/${s}`) : `${href("/login")}?next=${encodeURIComponent(href(`/league/play/${s}`))}`);
  const mine = d.me;
  const share = () => shareLink(x.shareText(mine?.school ?? null), href("/league"), x.copied);

  return (
    <div className="grid grid-cols-1 gap-14 pb-28 pt-10 sm:gap-20 sm:pt-16 [&>*]:min-w-0">
      <section className="container-page grid items-center gap-8 lg:grid-cols-[1.15fr_1fr]">
        <div className="min-w-0">
          <Reveal from="blur">
            <span className="inline-flex items-center gap-2 rounded-full bg-gold-soft px-3 py-1.5 text-sm font-bold text-gold">
              <Crown className="size-4" aria-hidden />
              {x.name}
            </span>
          </Reveal>
          <Reveal from="up" delay={0.05}>
            <h1 className="mt-5 text-4xl leading-tight sm:text-6xl">
              {x.title}
              <span className="block text-primary">{x.titleB}</span>
            </h1>
          </Reveal>
          <Reveal from="up" delay={0.1}>
            <p className="mt-5 max-w-xl text-lg text-muted">{x.lead}</p>
          </Reveal>
          <Reveal from="up" delay={0.15}>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild>
                <a href="#arena">
                  <Play aria-hidden />
                  {x.play}
                </a>
              </Button>
              <Button size="lg" variant="secondary" onClick={share}>
                <Share2 aria-hidden />
                {x.invite}
              </Button>
            </div>
          </Reveal>
        </div>
        <Reveal from="orbitRight">
          <Card tint="gold">
            <CardBody className="grid gap-5 p-6 sm:p-8">
              <WeekClock to={d.week.ends_at} />
              {mine?.student && !mine.school ? (
                <SchoolForm onSaved={load} />
              ) : mine?.student ? (
                <div className="grid gap-3">
                  <p className="flex items-start gap-2 font-bold">
                    <Landmark className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden />
                    <span className="min-w-0 [overflow-wrap:anywhere]">{mine.school}</span>
                  </p>
                  <dl className="grid grid-cols-3 gap-2 text-center">
                    {([[mine.school_rank, x.schoolRank], [mine.points, x.points], [mine.streak, x.streak]] as const).map(([v, l], i) => (
                      <div key={l} className="rounded-2xl bg-surface/70 p-2.5">
                        <dd className="tabular flex items-center justify-center gap-1 text-2xl font-bold">
                          {i === 2 && <Flame className="size-5 text-primary" aria-hidden />}
                          {v == null ? "–" : n(v)}
                        </dd>
                        <dt className="text-xs text-muted">{l}</dt>
                      </div>
                    ))}
                  </dl>
                  {mine.gap !== null ? <p className="text-sm font-bold text-primary">{x.gap(n(mine.gap + 1))}</p> : mine.school_rank === 1 && <p className="text-sm font-bold text-brand">{x.onTop}</p>}
                </div>
              ) : d.last_school ? (
                <p className="rounded-2xl bg-surface/70 p-4">
                  <span className="text-sm text-muted">{x.lastWinner}</span>
                  <b className="block text-lg [overflow-wrap:anywhere]">{d.last_school.name}</b>
                </p>
              ) : null}
            </CardBody>
          </Card>
        </Reveal>
      </section>

      <section id="arena" className="container-page scroll-mt-24">
        <Reveal from="up">
          <h2 className="text-3xl sm:text-4xl">{x.subjectsTitle}</h2>
          <p className="mt-2 text-muted">{x.subjectsBody}</p>
        </Reveal>
        {([[x.science, d.subjects.filter((s) => !ARTS.includes(s.code))], [x.arts, d.subjects.filter((s) => ARTS.includes(s.code))]] as const).filter(([, l]) => l.length > 0).map(([title, list]) => (
        <div key={title} className="mt-8">
        <h3 className="text-xl text-muted">{title}</h3>
        <Stagger orbit className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((s) => {
            const { icon: Icon, tint } = SUBJECT_LOOK[s.code], left = mine?.left[s.code];
            return (
              <Card key={s.code} tint={tint} className="lift h-full">
                <Link to={playTo(s.code)} className="group flex h-full flex-col gap-4 p-6">
                  <span className="flex items-center justify-between">
                    <span className="grid size-14 place-items-center rounded-2xl bg-[var(--chip)] text-[var(--accent)]">
                      <Icon className="size-7" aria-hidden />
                    </span>
                    {mine?.student && <span className="rounded-full bg-[var(--chip)] px-3 py-1 text-xs font-bold text-[var(--accent)]">{left ? `${x.leftToday} ${n(left)}` : x.practice}</span>}
                  </span>
                  <span>
                    <b className="block text-2xl">{x.subjects[s.code][0]}</b>
                    <span className="text-muted">
                      {x.subjects[s.code][1]} · {n(s.questions)} {x.questions}
                    </span>
                  </span>
                  <span className="mt-auto inline-flex items-center gap-2 font-bold text-[var(--accent)]">
                    {x.play}
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" aria-hidden />
                  </span>
                </Link>
              </Card>
            );
          })}
        </Stagger>
        </div>
        ))}
      </section>

      <section id="board" className="container-page max-w-3xl scroll-mt-24">
        <div className="grid gap-4">
          <Tabs value={board} onChange={setBoard} items={[["schools", x.schoolBoard, d.total_schools], ["players", x.playerBoard, d.total_players]]} />
          <Tabs value={subject} onChange={setSubject} items={[["all", x.all], ...d.subjects.map((s) => [s.code, x.subjects[s.code][1]] as [string, string])]} />
          {board === "schools" && <Tabs value={kind} onChange={setKind} items={(["all", "school", "college"] as const).map((k, i) => [k, x.kinds[i]] as [string, string])} />}
          <Card>
            <CardBody className="p-2 sm:p-4">
              {(board === "schools" ? d.schools : d.players).length === 0 ? (
                <div className="grid justify-items-center gap-3 px-4 py-10 text-center">
                  <Trophy className="size-10 text-gold" aria-hidden />
                  <p className="max-w-sm text-muted">{x.boardEmpty}</p>
                </div>
              ) : board === "schools" ? (
                <ol className="grid gap-1.5">
                  {d.schools.map((r) => (
                    <li key={r.name} className={cn("flex items-center gap-3 rounded-2xl px-3 py-3", r.mine ? "bg-primary/10 ring-1 ring-primary/40" : (PLACE[r.rank - 1] ?? "bg-surface/60"))}>
                      <span className="tabular w-8 text-center text-lg font-bold"><Place rank={r.rank} /></span>
                      <span className="min-w-0 flex-1">
                        <b className="block [overflow-wrap:anywhere]">{r.name}</b>
                        <span className="inline-flex items-center gap-1 text-xs text-muted">
                          <Users className="size-3.5" aria-hidden />
                          {n(r.players)} {x.players}
                          {r.mine && ` · ${x.mySchool}`}
                        </span>
                      </span>
                      <b className="tabular shrink-0 text-lg">{n(r.score)}</b>
                    </li>
                  ))}
                </ol>
              ) : (
                <ol className="grid gap-1.5">
                  {d.players.map((r) => (
                    <li key={r.rank} className={cn("flex items-center gap-3 rounded-2xl px-3 py-3", r.me ? "bg-primary/10 ring-1 ring-primary/40" : (PLACE[r.rank - 1] ?? "bg-surface/60"))}>
                      <span className="tabular w-8 text-center text-lg font-bold"><Place rank={r.rank} /></span>
                      <span className="min-w-0 flex-1">
                        <b className="block truncate">
                          {r.name ?? x.private}
                          {r.me && ` (${x.you})`}
                        </b>
                        {r.school && <span className="block truncate text-xs text-muted">{r.school}</span>}
                      </span>
                      <b className="tabular shrink-0 text-lg">{n(r.points)}</b>
                    </li>
                  ))}
                </ol>
              )}
            </CardBody>
          </Card>
          {board === "schools" && <p className="px-2 text-sm text-muted">{x.avgNote}</p>}
        </div>
      </section>

      <section className="container-page max-w-3xl">
        <h2 className="text-3xl sm:text-4xl">{x.how}</h2>
        <ol className="mt-6 grid gap-3">
          {x.rules.map((r, i) => (
            <li key={r} className="glass flex items-start gap-3 rounded-2xl p-4">
              <b className="tabular grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">{n(i + 1)}</b>
              {r}
            </li>
          ))}
        </ol>
      </section>

      <section className="container-page max-w-3xl">
        <Card tint="violet">
          <CardBody className="grid gap-3 sm:p-8">
            <h2 className="text-2xl">{x.admTitle}</h2>
            <p className="text-muted">{x.admBody}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild variant="secondary">
                <a href="https://boostedly-mcq.pages.dev" target="_blank" rel="noreferrer">
                  {x.admCta}
                  <ExternalLink aria-hidden />
                </a>
              </Button>
              <span className="text-sm text-muted">{x.admNote}</span>
            </div>
          </CardBody>
        </Card>
      </section>
    </div>
  );
}
