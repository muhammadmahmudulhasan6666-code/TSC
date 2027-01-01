import { CalendarClock, CheckCircle2, Circle, Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { champText } from "~/content/champions";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { formatDate, formatNumber } from "~/lib/format";
import { sprintName } from "~/lib/league";
import { ShareCard } from "~/components/league/share-card";
import { Spinner } from "~/components/admin/kit";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "Sprint season | TSC" }, { name: "robots", content: "noindex" }];
interface Season { season: string; name: string | null; school: string | null; tsc_id: string | null; all: boolean; list: { code: string; label: string | null; exam_at: string | null; joined: boolean; sat: boolean; score: number | null; total: number | null; rank: number | null }[] }

/** My four Sprints of a season. All four sat: the All-Rounder certificate and a card to share. */
export default function SprintSeason() {
  const { t, locale, href } = useLocale(), x = champText(locale), { season = "3.0" } = useParams(), { me } = useRequireAuth(), [d, setD] = useState<Season | null>(null), n = (v: number) => formatNumber(v, locale);
  useEffect(() => { if (me) call<Season>("sprint_season", { _season: season }).then(setD).catch(() => {}); }, [me, season]);
  if (!d) return <Spinner />;
  const sat = d.list.filter((s) => s.sat).length;
  return (
    <div className="container-page grid max-w-4xl grid-cols-1 gap-6 pb-28 pt-8 sm:pt-12 print:p-0 [&>*]:min-w-0">
      <div className="print:hidden"><h1 className="text-3xl sm:text-5xl">{x.seasonTitle(d.season)}</h1><p className="mt-2 text-lg text-muted">{d.all ? x.seasonDone : sat ? x.seasonLeft(n(4 - sat)) : x.seasonLead}</p></div>
      <ul className="grid gap-3 sm:grid-cols-2 print:hidden">
        {d.list.map((s) => (
          <li key={s.code}><Card tint={s.sat ? "mint" : s.joined ? "gold" : undefined} className="h-full"><CardBody className="flex h-full items-center gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--chip,var(--surface))] text-[var(--accent,var(--muted))]">{s.sat ? <CheckCircle2 className="size-6" aria-hidden /> : s.joined ? <CalendarClock className="size-6" aria-hidden /> : <Circle className="size-6" aria-hidden />}</span>
            <span className="min-w-0 flex-1"><b className="block text-lg">{s.label ?? sprintName(s.code)}</b><span className="block text-sm text-muted">{s.sat ? (s.score === null ? x.resultSoon : x.sat) : s.joined ? x.joinedYou : x.waiting}{!s.sat && s.exam_at && ` · ${formatDate(s.exam_at, locale, { dateStyle: "medium", timeZone: "Asia/Dhaka" })}`}</span></span>
            {s.score !== null && <b className="tabular shrink-0 text-2xl">{n(s.score)}/{n(s.total ?? 10)}</b>}
          </CardBody></Card></li>
        ))}
      </ul>
      {d.all ? <>
        <div className="flex flex-wrap gap-2 print:hidden">
          <ShareCard label={x.seasonCard} text={x.seasonShare(d.season)} path={href("/mathsprint")} card={() => ({ title: `TSC Sprint ${d.season}`, name: d.name ?? "TSC Student", school: d.school, score: n(4), of: `/${n(4)}`, part: 1, line: "All-Rounder", facts: d.list.map((s) => [s.score === null ? "–" : `${n(s.score)}/${n(s.total ?? 10)}`, sprintName(s.code).split("Sprint")[0], "good" as const]), foot: x.seasonFoot, url: "tscmmh.bd/mathsprint" })} />
          <Button variant="secondary" onClick={() => window.print()}><Printer aria-hidden />{t.hub.print}</Button>
        </div>
        <article className="relative grid aspect-[1.414] w-full place-items-center overflow-hidden rounded-[18px] bg-[#fffaf3] p-[6%] text-center text-[#1d1b18] shadow-2xl [container-type:inline-size] print:rounded-none print:shadow-none">
          <div className="absolute inset-[2.5%] rounded-[12px] border-[3px] border-[#c9a227]" aria-hidden />
          <div className="relative grid justify-items-center gap-[2.2cqw]">
            <img src="/brand/tsc-logo-192.webp" alt="TSC" className="size-[9cqw] rounded-[2cqw]" />
            <h2 className="font-serif text-[6cqw] leading-none">All-Rounder</h2>
            <p className="text-[2cqw] text-black/60">{x.certOf}</p>
            <p className="font-serif text-[5.4cqw] font-bold leading-tight">{d.name}</p>
            <p className="text-[1.9cqw] text-black/70">{[d.school, d.tsc_id && `TSC ID: ${d.tsc_id}`].filter(Boolean).join(" · ")}</p>
            <p className="max-w-[72cqw] text-[2.2cqw] leading-relaxed">{x.certFor(d.season)}</p>
            <p className="mt-[2cqw] border-t border-black/50 px-[3cqw] pt-[1cqw] text-[1.6cqw]">Muhammad Mahmudul Hasan · Founder, TSC</p>
          </div>
        </article>
      </> : <Button asChild className="justify-self-start"><Link to={href("/mathsprint")}>{x.see}</Link></Button>}
    </div>
  );
}
