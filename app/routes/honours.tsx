import { Eye, EyeOff, Flame, GraduationCap, Play, Share2, Target } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { formatNumber } from "~/lib/format";
import type { Honours } from "~/lib/league";
import { Spinner, act } from "~/components/admin/kit";
import { Reveal } from "~/components/fx/reveal";
import { BadgeWall } from "~/components/league/badges";
import { shareLink } from "~/components/league/share";
import { Avatar } from "~/components/teachers/teacher-card";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "Achievements | TSC" }, { name: "robots", content: "noindex" }];

export default function HonoursPage() {
  const { locale, href } = useLocale();
  const x = leagueText(locale);
  const { me } = useRequireAuth();
  const [h, setH] = useState<Honours | null>(null);
  useEffect(() => {
    if (me) call<Honours>("my_honours").then(setH);
  }, [me]);
  if (!h) return <Spinner />;
  const stats = [
    h.role === "teacher" && h.taught > 0 && ([GraduationCap, h.taught, x.taughtN] as const),
    [Target, h.solved, x.solved] as const, [Flame, h.streak, x.streak] as const, [Flame, h.best_streak, x.bestStreak] as const,
  ].filter((s): s is readonly [typeof Target, number, string] => !!s);
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="text-3xl sm:text-4xl">{x.honours}</h1>
        <p className="mt-2 text-muted">{x.honoursBody}</p>
      </Reveal>
      <Card tint="gold">
        <CardBody className="grid gap-5">
          <div className="flex items-center gap-4">
            <Avatar name={h.name} url={h.photo_url} size={64} />
            <div className="min-w-0">
              <p className="text-xl font-bold [overflow-wrap:anywhere]">{h.name ?? me?.email}</p>
              <p className="text-sm text-muted">{[h.tsc_id, h.school].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
          <dl className="grid grid-cols-3 gap-2 text-center">
            {stats.slice(0, 3).map(([Icon, v, l]) => (
              <div key={l} className="rounded-2xl bg-surface/70 p-3">
                <Icon className="mx-auto size-5 text-gold" aria-hidden />
                <dd className="tabular mt-1 text-2xl font-bold">{formatNumber(v, locale)}</dd>
                <dt className="text-xs text-muted">{l}</dt>
              </div>
            ))}
          </dl>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to={href("/league")}>
                <Play aria-hidden />
                {x.play}
              </Link>
            </Button>
            <Button variant="secondary" onClick={() => shareLink(x.shareText(h.role === "student" ? h.school : null), href("/league"))}>
              <Share2 aria-hidden />
              {x.invite}
            </Button>
          </div>
        </CardBody>
      </Card>
      <Card>
        <CardBody>{h.badges.length ? <BadgeWall badges={h.badges} /> : <p className="py-6 text-center text-muted">{x.first}</p>}</CardBody>
      </Card>
      {h.role === "student" && (
        <Card>
          <CardBody className="grid gap-3">
            <h2 className="text-xl">{x.hideTitle}</h2>
            <p className="text-sm text-muted">{x.hideBody}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                aria-pressed={!h.hidden}
                onClick={() => act(() => call<boolean>("student_hide", { _hidden: !h.hidden }).then((v) => setH({ ...h, hidden: v })), x.saved)}
              >
                {h.hidden ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
                {h.hidden ? x.off : x.on}
              </Button>
              <Button asChild size="sm" variant="ghost">
                <Link to={href(`/dashboard/students/${h.tsc_id}`)}>{x.seeMine}</Link>
              </Button>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
