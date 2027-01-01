import { Crown, Landmark, MapPin, Share2, Trophy, Users } from "lucide-react";
import { champText } from "~/content/champions";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import type { SprintBoard, Team } from "~/lib/league";
import { placeLine } from "~/components/site/school-picker";
import { Button } from "~/components/ui/button";
import { shareLink } from "./share";

const METAL = ["from-[#ffe08a] via-[#e3a92b] to-[#a86d08]", "from-[#f2f5fa] via-[#a9b4c4] to-[#69768a]", "from-[#f6c79a] via-[#c27a3c] to-[#7f4716]"];
const TINT = ["bg-gold-soft ring-1 ring-gold/40", "bg-text/6 ring-1 ring-border", "bg-[#c27a3c]/12 ring-1 ring-[#c27a3c]/30"];

/** First, second and third place, the first one larger. Equal scores share a place. */
export function Podium({ teams }: { teams: Team[] }) {
  const { locale } = useLocale();
  const x = champText(locale), n = (v: number) => formatNumber(v, locale), bn = locale === "bn";
  return (
    <ol className={cn("grid grid-cols-1 items-end gap-3", teams.length > 2 ? "sm:grid-cols-3" : teams.length === 2 ? "sm:grid-cols-2" : "mx-auto w-full max-w-sm")}>
      {teams.map((t, i) => {
        const r = (t.rank ?? 1) - 1;
        return (
          <li key={t.key} className={cn("grid justify-items-center gap-2 rounded-3xl p-5 text-center", TINT[r], i === 0 && "sm:order-2 sm:py-9", i === 1 && "sm:order-1", i === 2 && "sm:order-3")}>
            <span className={cn("grid place-items-center rounded-full bg-gradient-to-br text-white shadow-lg", METAL[r], r === 0 ? "size-16" : "size-12")}>
              <Trophy className={r === 0 ? "size-8" : "size-6"} aria-hidden />
            </span>
            <span className="text-sm font-bold text-muted">{[x.first, x.second, x.third][r]}</span>
            <b className={cn("leading-snug [overflow-wrap:anywhere]", r === 0 ? "text-xl" : "text-lg")}>{t.name}</b>
            {t.district && <span className="flex items-center gap-1 text-sm text-muted"><MapPin className="size-3.5 shrink-0" aria-hidden />{placeLine(t, bn)}</span>}
            <span className="tabular text-3xl font-bold">{n(t.score)}</span>
            <span className="text-xs text-muted">{x.average} {n(t.average)} · {n(t.took)} {x.took}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Every school of one edition: before the exam who is coming, after it the scores. */
export function TeamList({ teams, results }: { teams: Team[]; results: boolean }) {
  const { locale } = useLocale();
  const x = champText(locale), n = (v: number) => formatNumber(v, locale), bn = locale === "bn";
  return (
    <ol className="grid gap-2">
      {teams.map((t) => (
        <li key={t.key} className={cn("flex items-center gap-3 rounded-2xl p-3", t.mine ? "bg-primary/10 ring-1 ring-primary/40" : "bg-surface/70")}>
          <span className={cn("tabular grid size-10 shrink-0 place-items-center rounded-xl font-bold", t.rank && t.rank <= 3 ? cn("bg-gradient-to-br text-white", METAL[t.rank - 1]) : "bg-text/6 text-muted")}>{t.rank ? n(t.rank) : <Landmark className="size-5" aria-hidden />}</span>
          <span className="min-w-0 flex-1">
            <b className="block leading-snug [overflow-wrap:anywhere]">{t.name}</b>
            {t.crown && <span title={x.crownNote(t.crown)} className="my-1 inline-flex items-center gap-1 rounded-full bg-gold-soft px-2.5 py-0.5 text-xs font-bold text-gold ring-1 ring-gold/40"><Crown className="size-3.5" aria-hidden />{x.crown}</span>}
            <span className="block text-sm text-muted">{placeLine(t, bn)}</span>
            {results && t.took > 0 && <span className="block text-xs text-muted">{x.average} {n(t.average)} · {n(t.took)} {x.took}{!t.rank && ` · ${x.unranked}`}</span>}
          </span>
          {results && t.took > 0 ? (
            <b className="tabular shrink-0 text-xl">{n(t.score)}</b>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold"><Users className="size-4 text-muted" aria-hidden />{n(t.joined)}</span>
          )}
        </li>
      ))}
    </ol>
  );
}

/** "Two more classmates and we are in": the reason to call them. */
export function MyTeam({ board, code }: { board: SprintBoard; code: string }) {
  const { locale, href } = useLocale();
  const x = champText(locale), n = (v: number) => formatNumber(v, locale), t = board.mine;
  if (!t || board.results) return null;
  const need = Math.max(0, board.team - t.joined);
  return (
    <div className="grid gap-4 rounded-3xl bg-primary/8 p-5 ring-1 ring-primary/25 sm:p-6">
      <div className="flex items-start gap-3">
        <Landmark className="mt-1 size-6 shrink-0 text-primary" aria-hidden />
        <div className="min-w-0">
          <span className="text-sm text-muted">{x.mine}</span>
          <b className="block text-xl leading-snug [overflow-wrap:anywhere]">{t.name}</b>
        </div>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {Array.from({ length: board.team }, (_, i) => <span key={i} className={cn("h-2.5 flex-1 rounded-full", i < t.joined ? "bg-[image:var(--grad-primary)]" : "bg-text/10")} />)}
      </div>
      <p className="font-bold">{need ? x.need(n(need)) : x.ready}</p>
      <Button className="justify-self-start" onClick={() => shareLink(x.share(t.name, board.label), href(`/mathsprint/leaderboard/${code}?view=schools`))}>
        <Share2 aria-hidden />
        {x.invite}
      </Button>
    </div>
  );
}
