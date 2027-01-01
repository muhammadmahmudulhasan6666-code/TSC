import { ChevronDown, Loader2, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { leagueText } from "~/content/league";
import { mcqText } from "~/content/mcq";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { formatNumber } from "~/lib/format";
import { type McqHome, type McqIndex, type McqLane, type McqTopic, getMcqIndex, getMcqSubject, examOf, laneOf, topicName, yearOf } from "~/lib/mcq";
import { Card, CardBody } from "~/components/ui/card";
import { Exams, isFull } from "./exams";

const LANES: McqLane[] = ["mmh", "past", "chapter", "board", "goal"], STEP = 12;
const plain = (s: string) => s.toLowerCase().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/[,.()-]/g, " ");

/** Search everything there is and pick an exam yourself: by chapter, past paper, board question, year or subject. */
export function Finder({ home }: { home: McqHome | null }) {
  const { t, locale } = useLocale(), x = mcqText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale), { me } = useAuth();
  const [all, setAll] = useState<McqIndex[] | null>(null), [q, setQ] = useState(""), [lane, setLane] = useState<McqLane | "">(""), [subject, setSubject] = useState(""), [year, setYear] = useState(""), [exam, setExam] = useState(""), [show, setShow] = useState(STEP), [open, setOpen] = useState<string | null>(null), [lists, setLists] = useState<Record<string, McqTopic[]>>({});
  useEffect(() => { getMcqIndex().then(setAll, () => setAll([])); }, []);
  useEffect(() => { setLists({}); setOpen(null); }, [me]);
  useEffect(() => setShow(STEP), [q, lane, subject, year, exam]);
  const rows = useMemo(() => (all ?? []).map((r) => ({ ...r, key: `${r.subject}|${r.kind}|${r.topic}`, lane: laneOf(r), year: yearOf(r.topic), exam: r.kind === "past" ? examOf(r.topic, locale) : null, text: plain([r.topic, topicName(r.topic, "bn"), topicName(r.topic, "en"), r.subject, ...Object.keys(r.of ?? { [r.subject]: 1 }).flatMap((s) => [s, leagueText("bn").subjects[s]?.[1], leagueText("en").subjects[s]?.[1]])].join(" ")) })), [all, locale]);
  const words = plain(q).split(/\s+/).filter(Boolean), has = (r: (typeof rows)[number], s: string) => (r.of ? !!r.of[s] : r.subject === s);
  const inLane = rows.filter((r) => !lane || r.lane === lane), subjects = [...new Set(inLane.filter((r) => r.lane !== "goal").flatMap((r) => (r.of ? Object.keys(r.of) : [r.subject])))], years = [...new Set(inLane.map((r) => r.year).filter((y): y is number => !!y))].sort((a, b) => b - a);
  const targets = [...new Map(inLane.flatMap((r) => (r.exam ? [r.exam] : [])))];
  const found = inLane.filter((r) => (!subject || has(r, subject)) && (!year || r.year === Number(year)) && (!exam || r.exam?.[0] === exam) && words.every((w) => r.text.includes(w)));
  const exams = (l: typeof rows) => l.reduce((k, r) => k + (subject && r.of ? (r.of[subject] ?? 0) : r.tests), 0);
  const toggle = (r: (typeof rows)[number]) => {
    setOpen(open === r.key ? null : r.key);
    if (!lists[r.subject]) getMcqSubject(r.subject).then((v) => setLists((l) => ({ ...l, [r.subject]: v.topics })), () => toast.error(t.auth.genericError));
  };
  const pick = (on: boolean) => cn("min-h-12 rounded-2xl border px-4 py-2 text-left font-bold", on ? "border-primary bg-primary text-white" : "border-border-strong bg-surface/85 hover:border-primary"), box = "min-h-12 w-full rounded-2xl border border-border-strong bg-surface/85 px-4 focus:border-primary focus:outline-none";
  return (
    <section id="find" className="grid scroll-mt-24 grid-cols-1 gap-5 [&>*]:min-w-0">
      <div><h2 className="text-3xl sm:text-4xl">{x.findTitle}</h2><p className="mt-1 max-w-2xl text-muted">{isFull(home) ? x.findFull(n(home!.free_per_day)) : x.findBody(n(home?.free_per_day ?? 3))}</p></div>
      <label className="relative block"><span className="sr-only">{x.findTitle}</span><Search className="absolute left-5 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.findHint} className="min-h-14 w-full rounded-full border border-border-strong bg-surface/90 pl-13 pr-5 text-lg shadow-[var(--shadow-card)] focus:border-primary focus:outline-none" /></label>
      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {(["", ...LANES] as const).map((l) => { const k = exams(rows.filter((r) => !l || r.lane === l)); return <button key={l} type="button" aria-pressed={lane === l} onClick={() => { setLane(l); setSubject(""); setYear(""); setExam(""); }} className={cn(pick(lane === l), !l && "col-span-2")}>{x.lanes[l || "all"]}<span className="block text-sm font-normal opacity-80">{all && !k ? x.soon : `${n(k)} ${x.exams}`}</span></button>; })}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:max-w-4xl">
        {targets.length > 1 && <label className="grid gap-1 text-sm font-bold">{x.target}<select value={exam} onChange={(e) => setExam(e.target.value)} className={box}><option value="">{x.allTargets}</option>{targets.map(([c, name]) => <option key={c} value={c}>{name}</option>)}</select></label>}
        {subjects.length > 1 && <label className="grid gap-1 text-sm font-bold">{x.subject}<select value={subject} onChange={(e) => setSubject(e.target.value)} className={box}><option value="">{x.allSubjects}</option>{subjects.map((s) => <option key={s} value={s}>{names[s]?.[1] ?? s}</option>)}</select></label>}
        {years.length > 1 && lane !== "mmh" && lane !== "chapter" && lane !== "goal" && <label className="grid gap-1 text-sm font-bold">{x.year}<select value={year} onChange={(e) => setYear(e.target.value)} className={box}><option value="">{x.allYears}</option>{years.map((y) => <option key={y} value={y}>{String(y).replace(/\d/g, (d) => n(Number(d)))}</option>)}</select></label>}
      </div>
      {!all ? <Loader2 className="mx-auto my-10 size-8 animate-spin text-muted" aria-hidden /> : !found.length ? <p className="rounded-2xl bg-text/5 p-6 text-center text-muted">{lane === "board" && !rows.some((r) => r.lane === "board") ? x.boardSoon : x.noFind}</p> : (
        <>
          <p role="status" className="text-sm text-muted">{x.foundN(n(exams(found)))}</p>
          <ul className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
            {found.slice(0, show).map((r) => {
              const on = open === r.key, list = lists[r.subject]?.find((v) => v.topic === r.topic && v.kind === r.kind);
              return (
                <li key={r.key} className="min-w-0"><Card tint={r.lane === "past" || r.lane === "board" ? "gold" : r.lane === "mmh" ? "violet" : undefined}>
                  <button type="button" aria-expanded={on} onClick={() => toggle(r)} className="flex min-h-16 w-full items-center gap-3 px-5 py-3 text-left">
                    <span className="min-w-0 flex-1"><b className="block text-lg leading-snug [overflow-wrap:anywhere]">{topicName(r.topic, locale)}</b><span className="text-sm text-muted">{[r.lane === "past" ? x.lanes.past : names[r.subject]?.[1], r.lane === "mmh" || r.kind === "topic" ? x.kinds[r.kind] : null, `${n(subject && r.of ? r.of[subject] : r.tests)} ${x.exams}`].filter(Boolean).join(" · ")}</span></span>
                    <ChevronDown className={cn("size-5 shrink-0 text-muted transition-transform", on && "rotate-180")} aria-hidden />
                  </button>
                  {on && <CardBody className="pt-0">{list ? <Exams t={list} full={isFull(home)} main={r.of && subject ? subject : undefined} /> : <Loader2 className="size-6 animate-spin text-muted" aria-hidden />}</CardBody>}
                </Card></li>
              );
            })}
          </ul>
          {found.length > show && <button type="button" onClick={() => setShow(show + STEP * 2)} className="min-h-12 justify-self-center rounded-full border border-border-strong bg-surface/85 px-6 font-bold hover:border-primary">{x.moreRows}</button>}
        </>
      )}
    </section>
  );
}
