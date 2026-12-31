import { Trophy } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import type { Route } from "./+types/mathsprint-leaderboard";
import { useLocale } from "~/i18n";
import { formatNumber } from "~/lib/format";
import { TIERS, fmtMs, msLeaderboard, type BoardRow, type Tier } from "~/lib/mathsprint";
import { pageMeta } from "~/lib/seo";
import { cn } from "~/lib/cn";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal } from "~/components/fx/reveal";
import { Tabs } from "~/components/admin/kit";

export const meta: Route.MetaFunction = ({ location, params }) =>
  pageMeta({
    path: location.pathname,
    bn: { title: `MathSprint ${params.edition} Leaderboard — TSC`, description: `MathSprint ${params.edition}-এর Junior, Mid, Senior বিভাগের ফলাফল।` },
    en: { title: `MathSprint ${params.edition} leaderboard — TSC`, description: `Results of MathSprint ${params.edition} — Junior, Mid and Senior.` },
  });

export default function Leaderboard() {
  const { t, locale } = useLocale();
  const x = t.ms;
  const { edition = "" } = useParams();
  const [tier, setTier] = useState<Tier>("senior");
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  useEffect(() => {
    setRows(null);
    msLeaderboard(edition, tier).then(setRows).catch(() => setRows([]));
  }, [edition, tier]);

  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-24 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="flex items-center gap-3 text-3xl sm:text-4xl">
          <Trophy className="size-8 text-gold" aria-hidden />
          MathSprint {edition} — {x.leaderboard}
        </h1>
      </Reveal>
      <Tabs value={tier} onChange={setTier} items={TIERS.map((k) => [k, k[0].toUpperCase() + k.slice(1)] as [Tier, string])} />
      <Card>
        <CardBody className="p-2 sm:p-4">
          {rows === null ? (
            <div className="h-40 animate-pulse rounded-2xl bg-text/6" />
          ) : rows.length === 0 ? (
            <p className="py-10 text-center text-muted">{x.noResults}</p>
          ) : (
            <ol className="grid gap-1.5">
              {rows.map((r, i) => (
                <li key={i} className={cn("flex items-center gap-3 rounded-2xl px-3 py-2.5", r.rank <= 3 ? "bg-gold-soft" : "bg-surface/60")}>
                  <span className="tabular w-8 text-center text-lg font-bold">{r.rank <= 3 ? <Trophy className={cn("mx-auto size-6", ["text-gold", "text-muted", "text-[#a8642a]"][r.rank - 1])} aria-label={formatNumber(r.rank, locale)} /> : formatNumber(r.rank, locale)}</span>
                  <span className="min-w-0 flex-1">
                    <b className="block truncate">{r.name}</b>
                    {r.institution_name && <span className="block truncate text-xs text-muted">{r.institution_name}</span>}
                  </span>
                  <span className="tabular shrink-0 text-right">
                    <b>
                      {formatNumber(r.score, locale)}/{formatNumber(r.total, locale)}
                    </b>
                    <span className="block text-xs text-muted">{fmtMs(r.total_ms)}</span>
                  </span>
                </li>
              ))}
            </ol>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
