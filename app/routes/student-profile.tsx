import { ArrowLeft, Flame, MapPin, Medal, School, Target } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { formatNumber } from "~/lib/format";
import { hueStyle } from "~/lib/hue";
import { classLabel, type StudentPage } from "~/lib/league";
import { Spinner } from "~/components/admin/kit";
import { BadgeWall } from "~/components/league/badges";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "Student | TSC" }, { name: "robots", content: "noindex" }];

export default function StudentProfile() {
  const { locale, href } = useLocale();
  const x = leagueText(locale);
  const n = (v: number) => formatNumber(v, locale);
  const { tscId } = useParams();
  const { me } = useRequireAuth();
  const [s, setS] = useState<StudentPage | null | undefined>(undefined);
  useEffect(() => {
    if (me) call<StudentPage | null>("get_student", { _tsc_id: tscId }).then(setS).catch(() => setS(null));
  }, [me, tscId]);
  if (s === undefined) return <Spinner />;
  const back = s?.own ? ["/dashboard/honours", x.honours] : ["/dashboard/students", x.students];
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-6 sm:pt-10 [&>*]:min-w-0">
      <Link to={href(back[0])} className="inline-flex items-center gap-1.5 justify-self-start rounded-full px-3 py-1.5 text-sm font-bold text-muted hover:bg-text/5 hover:text-text">
        <ArrowLeft className="size-4" aria-hidden />
        {back[1]}
      </Link>
      {s === null ? (
        <h1 className="py-16 text-center text-xl text-muted">{x.studentGone}</h1>
      ) : (
        <>
          <Card tint="own" style={hueStyle(s.tsc_id)}>
            <CardBody className="grid gap-5">
              <div className="flex items-center gap-4">
                <span className="grid size-20 shrink-0 place-items-center rounded-[24px] bg-[var(--chip)] text-4xl font-bold text-[var(--accent)]">{[...(s.name ?? "T")][0]}</span>
                <div className="min-w-0">
                  <h1 className="text-2xl [overflow-wrap:anywhere] sm:text-3xl">{s.name ?? s.tsc_id}</h1>
                  <p className="tabular text-muted">{[s.tsc_id, classLabel(s.class, locale)].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
              <div className="grid gap-1.5">
                {s.school && <p className="flex items-start gap-2"><School className="mt-0.5 size-5 shrink-0 text-[var(--accent)]" aria-hidden />{s.school}</p>}
                {s.district && <p className="flex items-center gap-2 text-muted"><MapPin className="size-5 shrink-0" aria-hidden />{s.district}</p>}
              </div>
              {s.solved > 0 && (
                <dl className="grid grid-cols-3 gap-2 text-center">
                  {([[Target, s.solved, x.solved], [Flame, s.streak, x.streak], [Flame, s.best_streak, x.bestStreak]] as const).map(([Icon, v, l]) => (
                    <div key={l} className="rounded-2xl bg-surface/70 p-3">
                      <Icon className="mx-auto size-5 text-[var(--accent)]" aria-hidden />
                      <dd className="tabular text-2xl font-bold">{n(v)}</dd>
                      <dt className="text-xs text-muted">{l}</dt>
                    </div>
                  ))}
                </dl>
              )}
            </CardBody>
          </Card>
          {s.badges.length > 0 && (
            <Card>
              <CardBody className="grid gap-4">
                <h2 className="text-xl">{x.achievements}</h2>
                <BadgeWall badges={s.badges} />
              </CardBody>
            </Card>
          )}
          {s.mathsprint.length > 0 && (
            <Card>
              <CardBody className="grid gap-3">
                <h2 className="text-xl">{x.msHistory}</h2>
                <ul className="grid gap-2">
                  {s.mathsprint.map((m) => (
                    <li key={m.edition}>
                      <Link to={href(`/mathsprint/leaderboard/${m.edition}`)} className="flex items-center gap-3 rounded-2xl bg-surface/70 p-3 hover:bg-text/5">
                        <Medal className="size-6 shrink-0 text-gold" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <b className="block">{m.label}</b>
                          <span className="block text-sm text-muted">{[m.tier[0].toUpperCase() + m.tier.slice(1), classLabel(m.class, locale), m.school].filter(Boolean).join(" · ")}</span>
                        </span>
                        <span className="shrink-0 text-right text-sm font-bold">{m.rank ? `Rank ${n(m.rank)}` : x.participant}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardBody>
            </Card>
          )}
          {s.subjects.length > 0 && (
            <Card>
              <CardBody className="grid gap-3">
                <h2 className="text-xl">{x.subjectsOf}</h2>
                <ul className="flex flex-wrap gap-2">{s.subjects.map((v) => <li key={v} className="rounded-full border border-border-strong bg-surface/70 px-3.5 py-1.5">{v}</li>)}</ul>
              </CardBody>
            </Card>
          )}
          {!s.own && me?.roles.includes("teacher") && (
            <Button asChild variant="secondary" className="justify-self-start">
              <Link to={href("/tuition-posts")}>Tuition Posts</Link>
            </Button>
          )}
        </>
      )}
    </div>
  );
}
