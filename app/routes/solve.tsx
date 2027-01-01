import { Camera, CheckCircle2, Clock, Crown, ImagePlus, Loader2, MessageCircle, Search, Sparkles, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import type { Route } from "./+types/solve";
import { SUBJECTS } from "../../workers/core/solver";
import { leagueText } from "~/content/league";
import { EXAMPLE, solveText } from "~/content/solve";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { pageMeta } from "~/lib/seo";
import { type SolveCard, type SolveHome, askSolve, buySolve, mySolves, solveHome } from "~/lib/solve";
import { uploadFile } from "~/lib/upload";
import { Plans, usePlan } from "~/components/money/plans";
import { Answer } from "~/components/solve/answer";
import { TsciMark } from "~/components/site/tsci-mark";
import { Veil } from "~/components/site/veil";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Tex } from "~/components/ui/tex";

export const meta: Route.MetaFunction = ({ location }) => pageMeta({
  path: location.pathname,
  bn: { title: "TSCI Solve: প্রশ্নের ছবি দাও, ধাপে ধাপে সমাধান নাও | TSC", description: "গণিত, পদার্থ, রসায়ন, জীববিজ্ঞান বা অন্য যেকোনো পড়ার প্রশ্নের ছবি দাও। TSCI বাংলায় ধাপে ধাপে বুঝিয়ে দেবে। প্রতিদিন free।" },
  en: { title: "TSCI Solve: photo in, step-by-step solution out | TSC", description: "Send a photo of a maths, physics, chemistry, biology or any study question. TSCI explains it step by step, in Bangla or English. Free every day." },
});

/** Six in the morning, counted down by the server's clock. */
function Until({ d }: { d: SolveHome }) {
  const { locale } = useLocale(), [now, setNow] = useState(Date.now), [end] = useState(() => now + Date.parse(d.next_day) - Date.parse(d.now)), s = Math.max(0, Math.round((end - now) / 1000)), two = (v: number) => formatNumber(v, locale).padStart(2, locale === "bn" ? "০" : "0");
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  return <b className="tabular" role="timer">{two(Math.floor(s / 3600))}:{two(Math.floor(s / 60) % 60)}:{two(s % 60)}</b>;
}
const box = "w-full rounded-[18px] border border-border-strong bg-surface px-4 py-3 text-base focus:border-primary focus:outline-none";
const useNames = () => { const { locale } = useLocale(), names = leagueText(locale).subjects, x = solveText(locale); return (s: string) => names[s]?.[1] ?? x.other; };

function Working() {
  const { locale } = useLocale(), x = solveText(locale), [s, setS] = useState(0), at = s < 8 ? 0 : s < 18 ? 1 : s < 70 ? 2 : s < 120 ? 3 : 4;
  useEffect(() => { const t = setInterval(() => setS((v) => v + 1), 1000); return () => clearInterval(t); }, []);
  return (
    <div role="status" className="grid justify-items-center gap-4 py-8 text-center">
      <span className="relative grid size-24 place-items-center"><span className="absolute inset-0 animate-ping rounded-full bg-primary/15 motion-reduce:hidden" /><TsciMark className="size-20" /></span>
      <b className="text-2xl">{x.steps[at]}…</b><span className="tabular text-lg text-muted">{formatNumber(Math.floor(s / 60), locale)}:{formatNumber(s % 60, locale).padStart(2, locale === "bn" ? "০" : "0")}</span><p className="text-muted">{x.keep}</p>
    </div>
  );
}

function Asker({ d, onBroke }: { d: SolveHome | null; onBroke: () => void }) {
  const { t, locale, href } = useLocale(), x = solveText(locale), name = useNames(), go = useNavigate(), pick = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null), [src, setSrc] = useState(""), [q, setQ] = useState(""), [subject, setSubject] = useState("other"), [lang, setLang] = useState<"bn" | "en">(locale), [busy, setBusy] = useState(false), [bad, setBad] = useState("");
  useEffect(() => { if (!file) return setSrc(""); const u = URL.createObjectURL(file); setSrc(u); return () => URL.revokeObjectURL(u); }, [file]);
  // A screenshot can be pasted straight in.
  useEffect(() => { const on = (e: ClipboardEvent) => { const f = [...(e.clipboardData?.files ?? [])].find((v) => v.type.startsWith("image/")); if (f) setFile(f); }; addEventListener("paste", on); return () => removeEventListener("paste", on); }, []);
  async function send(e: React.FormEvent) {
    e.preventDefault(); setBad("");
    if (!file && q.trim().length < 3) return setBad(x.err.TS422);
    setBusy(true);
    try {
      const photo = file ? (await uploadFile("solve", file)).key : null, r = await askSolve({ question: q, photo, subject, lang });
      if (r.status === "done") go(href(`/solve/${r.id}`)); else setBad(x.out[r.status] ?? x.out.failed);
    } catch (err) {
      const c = (err as { code?: string }).code;
      if (c) setBad(x.err[c] ?? t.auth.genericError); else { setBad(x.broke); onBroke(); }
    } finally { setBusy(false); }
  }
  if (busy) return <Working />;
  return (
    <form onSubmit={send} className="grid grid-cols-1 gap-4 [&>*]:min-w-0">
      <input ref={pick} type="file" accept="image/*" aria-label={x.photo} className="sr-only" tabIndex={-1} onChange={(e) => { const f = e.target.files?.[0]; if (f) setFile(f); e.target.value = ""; }} />
      {src ? <div className="grid justify-items-center gap-3 rounded-[22px] bg-surface/80 p-3 ring-1 ring-border"><img src={src} alt={x.question} className="max-h-80 rounded-2xl object-contain" /><div className="flex flex-wrap justify-center gap-2"><Button type="button" size="sm" variant="secondary" onClick={() => pick.current?.click()}><ImagePlus aria-hidden />{x.change}</Button><Button type="button" size="sm" variant="ghost" onClick={() => setFile(null)}><Trash2 aria-hidden />{x.remove}</Button></div></div>
        : <button type="button" onClick={() => pick.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = [...e.dataTransfer.files].find((v) => v.type.startsWith("image/")); if (f) setFile(f); }} className="group grid min-h-44 justify-items-center gap-2 rounded-[22px] border-2 border-dashed border-primary/40 bg-primary/5 p-6 text-center hover:border-primary"><span className="grid size-16 place-items-center rounded-full bg-primary text-white transition-transform group-hover:scale-105"><Camera className="size-7" aria-hidden /></span><b className="text-xl">{x.photo}</b><span className="max-w-md text-sm text-muted">{x.tip}</span></button>}
      <label className="grid gap-1.5"><b>{src ? x.typeWith : x.type}</b><textarea value={q} onChange={(e) => setQ(e.target.value)} maxLength={2000} rows={src ? 2 : 3} className={box} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1.5"><b>{x.subject}</b><select value={subject} onChange={(e) => setSubject(e.target.value)} className={box}><option value="other">{x.auto}</option>{SUBJECTS.filter((s) => s !== "other").map((s) => <option key={s} value={s}>{name(s)}</option>)}</select></label>
        <fieldset className="grid gap-1.5"><legend className="mb-1.5 font-bold">{x.lang}</legend><div role="radiogroup" className="flex gap-2">{(["bn", "en"] as const).map((l) => <button key={l} type="button" role="radio" aria-checked={lang === l} onClick={() => setLang(l)} className={cn("min-h-12 flex-1 rounded-full border px-4 font-bold", lang === l ? "border-primary bg-primary text-white" : "border-border-strong bg-surface")}>{x.langs[l]}</button>)}</div></fieldset>
      </div>
      {bad && <p role="alert" className="rounded-2xl bg-gold-soft p-4">{bad}</p>}
      <div className="flex flex-wrap items-center gap-4"><Button size="lg" type="submit" disabled={!d || d.exam || !d.left || !d.room}><Sparkles aria-hidden />{x.go}</Button>
        {d && <span className="font-bold">{d.exam ? x.err.TS409 : d.left && d.room ? x.left(formatNumber(d.left, locale)) : <span className="inline-flex flex-wrap items-center gap-2"><Clock className="size-4" aria-hidden />{d.left ? x.err.TS429 : <>{x.leftNone}. {x.again}:</>} <Until d={d} /></span>}</span>}</div>
    </form>
  );
}

function Premium({ d }: { d: SolveHome }) {
  const { t, locale, href } = useLocale(), x = solveText(locale), go = useNavigate(), [code, setCode] = usePlan(d.plans), [busy, setBusy] = useState(false), at = d.plans.find((p) => p.code === code) ?? d.plans[0], n = (v: number) => formatNumber(v, locale);
  return (
    <Card tint="gold" id="premium"><CardBody className="grid gap-4 p-6 sm:p-8">
      <h2 className="flex items-center gap-2 text-2xl"><Crown className="size-6 text-gold-text" aria-hidden />{x.premTitle}</h2><p>{x.premBody(n(d.paid_per_day), n(d.free_per_day))}</p>
      {d.waiting ? <p className="font-bold">{x.waiting}</p> : !d.until && !d.seats_left ? <p className="font-bold">{x.seatsNone}</p> : <>
        <Plans plans={d.plans} value={code} onChange={setCode} />
        <Button size="lg" className="justify-self-start" disabled={busy} onClick={async () => { setBusy(true); try { go(href(`/pay/${(await buySolve(at.code)).payment_request_id}`)); } catch { toast.error(t.auth.genericError); setBusy(false); } }}>{busy && <Loader2 className="animate-spin" aria-hidden />}{x.take(formatTaka(at.price, locale))}</Button>
        <p className="text-sm text-muted">{x.noAuto} {!d.until && x.seats(n(d.seats_left))}</p></>}
    </CardBody></Card>
  );
}

/** Ask TSCI with a photo or words, and everything it has solved for this student. */
export default function SolvePage() {
  const { t, locale } = useLocale(), x = solveText(locale), { me, ready } = useAuth(), [d, setD] = useState<SolveHome | null>(null), [list, setList] = useState<{ items: SolveCard[]; next: string | null } | null>(null), [find, setFind] = useState("");
  const load = useCallback(() => { void solveHome().then(setD, () => {}); }, []);
  useEffect(load, [me, load]);
  const look = useCallback((f: string) => mySolves({ find: f }).then(setList, () => toast.error(t.auth.genericError)), [t]);
  useEffect(() => { if (!me) return; const k = setTimeout(() => void look(find), find ? 350 : 0); return () => clearTimeout(k); }, [me, find, look]);
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-8 pb-28 pt-8 sm:pt-14 [&>*]:min-w-0">
      <header className="grid justify-items-center gap-4 text-center"><TsciMark className="size-20" /><h1 className="text-4xl leading-tight [text-wrap:balance] sm:text-5xl">{x.title}</h1><p className="max-w-xl text-lg text-muted">{x.lead}</p>{d?.until && <span className="rounded-full bg-gold-soft px-4 py-1.5 font-bold text-gold-text">{x.until(formatDate(d.until, locale, { dateStyle: "medium" }))}</span>}</header>
      {ready && !me ? <Veil title={x.veilT} body={x.veilB}><div className="grid gap-4 p-6"><div className="h-44 rounded-[22px] bg-rose-200" /><div className="h-24 rounded-[18px] bg-slate-300" /><div className="h-12 w-40 rounded-full bg-rose-500" /></div></Veil> : <Card tint="violet"><CardBody className="p-5 sm:p-8"><Asker d={d} onBroke={() => setTimeout(() => void look(""), 20_000)} /></CardBody></Card>}
      {!!d?.plans.length && me && <Premium d={d} />}
      {me && list && (!!list.items.length || !!find) && <section className="grid gap-4">
        <div><h2 className="text-3xl">{x.mine}</h2><p className="text-muted">{x.mineLead}</p></div>
        <label className="relative"><Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden /><input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder={x.find} aria-label={x.find} className="h-12 w-full rounded-full border border-border-strong bg-surface pl-12 pr-4" /></label>
        {list.items.length ? <Cards items={list.items} /> : <p className="text-muted">{x.noneFound}</p>}
        {list.next && <Button variant="secondary" className="justify-self-center" onClick={() => void mySolves({ find, before: list.next }).then((r) => setList((o) => ({ items: [...(o?.items ?? []), ...r.items], next: r.next })))}>{x.older}</Button>}
      </section>}
      {(!me || (list && !list.items.length && !find)) && <section className="grid gap-4"><h2 className="text-2xl">{x.example}</h2><p className="rounded-[22px] bg-surface/80 p-5 text-lg font-bold ring-1 ring-border"><Tex subject="physics">{EXAMPLE[locale].question}</Tex></p><Answer example a={{ text: EXAMPLE[locale].text, subject: "physics", plot: EXAMPLE.plot, checked: true, sources: [] }} /></section>}
    </div>
  );
}
function Cards({ items }: { items: SolveCard[] }) {
  const { locale, href } = useLocale(), x = solveText(locale), name = useNames();
  return <ul className="grid gap-4 sm:grid-cols-2">{items.map((v) => <li key={v.id} className="min-w-0"><Link to={href(`/solve/${v.id}`)} className="glass grid h-full content-between gap-4 rounded-[24px] p-5 transition-transform hover:-translate-y-1"><span className="grid gap-2"><span className="flex items-center justify-between gap-2 text-sm font-bold text-primary">{name(v.subject)}<span className="font-normal text-muted">{formatDate(v.at, locale, { day: "numeric", month: "short", timeZone: "Asia/Dhaka" })}</span></span><span className="line-clamp-3 text-lg font-bold leading-snug [overflow-wrap:anywhere]"><Tex subject={v.subject}>{v.question}</Tex></span></span><span className="flex items-center gap-2 border-t border-border pt-3 text-brand"><CheckCircle2 className="size-5 shrink-0" aria-label={x.answer} /><span className="line-clamp-1 min-w-0 flex-1 font-bold"><Tex subject={v.subject}>{v.final?.replace(/\$\$/g, "$")}</Tex></span>{!!v.more && <MessageCircle className="size-4 text-muted" aria-hidden />}</span></Link></li>)}</ul>;
}
