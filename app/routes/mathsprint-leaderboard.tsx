import { Landmark, Search, Trophy, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import type { Route } from "./+types/mathsprint-leaderboard";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { classLabel, type Participant } from "~/lib/league";
import { TIERS, fmtMs, msLeaderboard, type BoardRow, type Tier } from "~/lib/mathsprint";
import { pageMeta } from "~/lib/seo";
import { Spinner, Tabs } from "~/components/admin/kit";
import { Reveal } from "~/components/fx/reveal";
import { Seal } from "~/components/league/badges";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta: Route.MetaFunction = ({ location, params }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: `MathSprint ${params.edition}: ফলাফল ও অংশগ্রহণকারী | TSC`, description: `MathSprint ${params.edition}-এর ফলাফল, অংশগ্রহণকারী আর তাদের স্কুল-কলেজ।` },
    en: { title: `MathSprint ${params.edition}: results and participants | TSC`, description: `Results, participants and schools of MathSprint ${params.edition}.` },
  });

type View = "results" | "participants" | "schools";
type SchoolLine = { name: string; players: number; score: number };

/** Everything about one edition and only that edition. */
export default function EditionPage() {
  const { t, locale, href } = useLocale();
  const x = leagueText(locale);
  const n = (v: number) => formatNumber(v, locale);
  const { edition = "" } = useParams();
  const { me, ready } = useAuth();
  const [view, setView] = useState<View>("results");
  const [tier, setTier] = useState<Tier>("senior");
  const [board, setBoard] = useState<Record<Tier, BoardRow[]> | null>(null);
  const [people, setPeople] = useState<Participant[] | null>(null);
  const [schools, setSchools] = useState<SchoolLine[] | null>(null);
  const [q, setQ] = useState("");

  useEffect(() => {
    setBoard(null);
    setPeople(null);
    setSchools(null);
    let live = true;
    Promise.all(TIERS.map((k) => msLeaderboard(edition, k).catch(() => [] as BoardRow[]))).then(([junior, mid, senior]) => {
      if (!live) return;
      setBoard({ junior, mid, senior });
      if (!senior.length) setTier(mid.length ? "mid" : junior.length ? "junior" : "senior");
      if (!junior.length && !mid.length && !senior.length) setView("participants");
    });
    call<SchoolLine[]>("ms_schools", { _edition: edition }).then((r) => live && setSchools(r)).catch(() => live && setSchools([]));
    return () => {
      live = false;
    };
  }, [edition]);
  useEffect(() => {
    if (me) call<Participant[]>("ms_participants", { _edition: edition }).then(setPeople).catch(() => setPeople([]));
  }, [me, edition]);

  const rows = board?.[tier];
  const shown = people?.filter((p) => `${p.name} ${p.school ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-24 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="flex items-center gap-3 text-3xl sm:text-4xl">
          <Trophy className="size-8 shrink-0 text-gold" aria-hidden />
          MathSprint {edition}
        </h1>
      </Reveal>
      <Tabs value={view} onChange={setView} items={[["results", x.results], ["participants", x.participants, people?.length], ["schools", x.schools, schools?.length]]} />
      {view === "results" && (
        <>
          <Tabs value={tier} onChange={setTier} items={TIERS.map((k) => [k, k[0].toUpperCase() + k.slice(1)] as [Tier, string])} />
          <Card>
            <CardBody className="p-2 sm:p-4">
              {!rows ? (
                <div className="h-40 animate-pulse rounded-2xl bg-text/6" />
              ) : rows.length === 0 ? (
                <p className="py-10 text-center text-muted">{t.ms.noResults}</p>
              ) : (
                <ol className="grid gap-1.5">
                  {rows.map((r, i) => (
                    <li key={i} className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5", r.rank <= 3 ? "bg-gold-soft" : "bg-surface/60")}>
                      <span className="tabular grid w-9 place-items-center text-lg font-bold">{r.rank <= 3 ? <Seal code={["ms_gold", "ms_silver", "ms_bronze"][r.rank - 1]} size={34} /> : n(r.rank)}</span>
                      <span className="min-w-0 flex-1">
                        <b className="block truncate">{r.name}</b>
                        {r.institution_name && <span className="block truncate text-xs text-muted">{r.institution_name}</span>}
                      </span>
                      <span className="tabular shrink-0 text-right">
                        <b>
                          {n(r.score)}/{n(r.total)}
                        </b>
                        <span className="block text-xs text-muted">{fmtMs(r.total_ms)}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </CardBody>
          </Card>
        </>
      )}
      {view === "participants" &&
        (ready && !me ? (
          <Card tint="gold">
            <CardBody className="grid justify-items-center gap-4 py-10 text-center">
              <Users className="size-10 text-gold" aria-hidden />
              <p>{x.loginToSee}</p>
              <Button asChild>
                <Link to={`${href("/login")}?next=${encodeURIComponent(href(`/mathsprint/leaderboard/${edition}`))}`}>{x.login}</Link>
              </Button>
            </CardBody>
          </Card>
        ) : !shown ? (
          <Spinner />
        ) : (
          <>
            {people!.length > 0 && (
              <label className="glass flex items-center gap-3 rounded-2xl px-4">
                <Search className="size-5 shrink-0 text-muted" aria-hidden />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.findPerson} aria-label={x.findPerson} className="h-12 min-w-0 flex-1 bg-transparent text-base focus:outline-none" />
              </label>
            )}
            {shown.length === 0 ? (
              <p className="py-10 text-center text-muted">{people!.length ? x.none : x.noneYet}</p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {shown.map((p, i) => {
                  const body = (
                    <>
                      <Seal code={p.medal ? `ms_${p.medal}` : "ms_player"} size={42} />
                      <span className="min-w-0 flex-1">
                        <b className="block truncate">
                          {p.name}
                          {p.me && ` (${x.you})`}
                        </b>
                        {p.school && <span className="block text-sm [overflow-wrap:anywhere]">{p.school}</span>}
                        <span className="block text-xs text-muted">{[p.tier[0].toUpperCase() + p.tier.slice(1), classLabel(p.class, locale)].filter(Boolean).join(" · ")}</span>
                      </span>
                    </>
                  );
                  const cls = cn("glass flex h-full items-center gap-3 rounded-2xl p-3", p.me && "ring-2 ring-primary/50");
                  return <li key={i}>{p.tsc_id ? <Link to={href(`/dashboard/students/${p.tsc_id}`)} className={cls}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
                })}
              </ul>
            )}
          </>
        ))}
      {view === "schools" &&
        (!schools ? (
          <Spinner />
        ) : schools.length === 0 ? (
          <p className="py-10 text-center text-muted">{x.noneYet}</p>
        ) : (
          <ol className="grid gap-2">
            {schools.map((s, i) => (
              <li key={s.name} className="glass flex items-center gap-3 rounded-2xl p-3">
                <span className="tabular grid size-9 shrink-0 place-items-center rounded-xl bg-gold-soft font-bold text-gold">{i < 3 ? <Landmark className="size-5" aria-hidden /> : n(i + 1)}</span>
                <b className="min-w-0 flex-1 [overflow-wrap:anywhere]">{s.name}</b>
                <span className="shrink-0 text-sm text-muted">
                  {n(s.players)} {x.people}
                </span>
              </li>
            ))}
          </ol>
        ))}
    </div>
  );
}
