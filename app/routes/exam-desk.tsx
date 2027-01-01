import { Check, ImagePlus, Loader2, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import { OWN_SUBJECTS } from "../../workers/core/patterns";
import { classText } from "~/content/class-exam";
import { leagueText } from "~/content/league";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { type ExamDesk, type ExamForm, buyExams, createExam, fromBox, getDesk, getTopics, toBox } from "~/lib/class-exam";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { topicName } from "~/lib/mcq";
import { uploadFile } from "~/lib/upload";
import { BrandMark, ExamRow } from "~/components/mcq/exam-face";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "নিজের নামে পরীক্ষা | TSC" }, { name: "robots", content: "noindex" }];
const box = "h-12 w-full rounded-[14px] border border-border-strong bg-surface px-4";

function Topics({ subject, value, onChange }: { subject: string; value: string[]; onChange: (v: string[]) => void }) {
  const { locale } = useLocale(), x = classText(locale), n = (v: number) => formatNumber(v, locale), [list, setList] = useState<{ topic: string; n: number }[] | null>(null), [q, setQ] = useState("");
  useEffect(() => { getTopics(subject).then(setList, () => setList([])); }, [subject]);
  if (!list) return <Loader2 className="size-5 animate-spin text-primary" aria-hidden />;
  return (
    <details className="rounded-2xl bg-surface/80 p-3">
      <summary className="min-h-8 cursor-pointer font-bold">{x.topics}: <span className="font-normal text-muted">{value.length ? x.picked(n(value.length)) : x.allTopics}</span></summary>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.find} aria-label={x.find} className={cn(box, "mt-3")} />
      <ul className="mt-3 flex max-h-64 flex-wrap gap-2 overflow-y-auto">{list.filter((t) => value.includes(t.topic) || (topicName(t.topic, locale) ?? "").toLowerCase().includes(q.trim().toLowerCase())).slice(0, 120).map((t) => { const on = value.includes(t.topic); return <li key={t.topic}><button type="button" aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== t.topic) : [...value, t.topic])} className={cn("inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-left text-sm", on ? "border-primary bg-primary font-bold text-white" : "border-border-strong bg-surface hover:border-primary")}>{on && <Check className="size-4" aria-hidden />}{topicName(t.topic, locale)}<span className="tabular opacity-70">{n(t.n)}</span></button></li>; })}</ul>
    </details>
  );
}

function Maker({ d, onDone }: { d: ExamDesk; onDone: (id: string) => void }) {
  const { locale } = useLocale(), x = classText(locale), names = leagueText(locale).subjects, n = (v: number) => formatNumber(v, locale), [busy, setBusy] = useState(false);
  const [v, setV] = useState<ExamForm>(() => { const now = Math.floor(Date.now() / 3e5) * 3e5; /* open at once: the server allows ten minutes back */ return { title: "", brand: d.last?.brand ?? "", logo: d.last?.logo ?? null, level: "hsc", minutes: 20, neg: true, opens_at: toBox(now), closes_at: toBox(now + 864e5), parts: [{ subject: "physics", topics: [], n: 20 }] }; });
  const set = (p: Partial<ExamForm>) => setV((o) => ({ ...o, ...p })), part = (i: number, p: Partial<ExamForm["parts"][number]>) => setV((o) => ({ ...o, parts: o.parts.map((q, k) => (k === i ? { ...q, ...p } : q)) }));
  const total = v.parts.reduce((a, p) => a + (p.n || 0), 0), free = OWN_SUBJECTS.filter((s) => !v.parts.some((p) => p.subject === s));
  async function run(f: () => Promise<unknown>) {
    setBusy(true);
    try { await f(); } catch (e) { toast.error(x.bad[(e as { code?: string }).code ?? ""] ?? (e as Error).message, { duration: 9000 }); } finally { setBusy(false); }
  }
  return (
    <Card tint="violet"><CardBody className="p-5 sm:p-8">
      <form className="grid grid-cols-1 gap-5 [&>*]:min-w-0" onSubmit={(e) => { e.preventDefault(); void run(async () => onDone((await createExam({ ...v, opens_at: fromBox(v.opens_at), closes_at: fromBox(v.closes_at) })).id)); }}>
        <h2 className="text-2xl">{x.make}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1"><b>{x.name}</b><input required minLength={3} maxLength={80} value={v.title} onChange={(e) => set({ title: e.target.value })} placeholder={x.nameHint} className={box} /></label>
          <label className="grid gap-1"><b>{x.brand}</b><input required minLength={2} maxLength={60} value={v.brand} onChange={(e) => set({ brand: e.target.value })} className={box} /></label>
        </div>
        <div className="flex flex-wrap items-center gap-3"><BrandMark logo={v.logo} /><label className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-border-strong bg-surface px-4 font-bold focus-within:ring-2 focus-within:ring-primary hover:border-primary"><ImagePlus className="size-4" aria-hidden />{x.logoPick}<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void run(async () => set({ logo: (await uploadFile("brand", f)).key })); }} /></label>{v.logo && <Button type="button" size="sm" variant="ghost" onClick={() => set({ logo: null })}>{x.logoDrop}</Button>}<span className="text-sm text-muted">{x.logo}. {x.rights}</span></div>
        <fieldset className="grid gap-2"><legend className="mb-2 font-bold">{x.level}</legend><div role="radiogroup" className="flex flex-wrap gap-2">{Object.entries(x.levels).map(([k, label]) => <button key={k} type="button" role="radio" aria-checked={v.level === k} onClick={() => set({ level: k })} className={cn("min-h-11 rounded-full border px-4 font-bold", v.level === k ? "border-primary bg-primary text-white" : "border-border-strong bg-surface hover:border-primary")}>{label}</button>)}</div></fieldset>
        <div className="grid gap-3"><b>{x.subjects}</b>
          {v.parts.map((p, i) => (
            <div key={p.subject} className="grid gap-3 rounded-[20px] bg-surface/60 p-3 ring-1 ring-border">
              <div className="flex items-center gap-3"><b className="min-w-0 flex-1 truncate text-lg">{names[p.subject]?.[1] ?? p.subject}</b><label className="flex items-center gap-2 text-sm text-muted">{x.count}<input type="number" inputMode="numeric" min={1} max={100} required value={p.n || ""} onChange={(e) => part(i, { n: Math.round(Number(e.target.value)) })} className="tabular h-11 w-16 rounded-[14px] border border-border-strong bg-surface text-center text-lg font-bold text-text" /></label>{v.parts.length > 1 && <button type="button" onClick={() => set({ parts: v.parts.filter((_, k) => k !== i) })} aria-label={`${x.drop}: ${names[p.subject]?.[1]}`} className="grid size-11 place-items-center rounded-full text-muted hover:bg-danger/10 hover:text-danger"><Trash2 className="size-5" aria-hidden /></button>}</div>
              <Topics subject={p.subject} value={p.topics} onChange={(topics) => part(i, { topics })} />
            </div>
          ))}
          {v.parts.length < 8 && <div className="flex flex-wrap items-center gap-2"><span className="text-sm text-muted">{x.add}:</span>{free.map((s) => <button key={s} type="button" onClick={() => set({ parts: [...v.parts, { subject: s, topics: [], n: 10 }] })} className="inline-flex min-h-11 items-center gap-1 rounded-full border border-border-strong bg-surface px-3 text-sm font-bold hover:border-primary"><Plus className="size-4" aria-hidden />{names[s]?.[1] ?? s}</button>)}</div>}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="grid gap-1"><b>{x.minutes}</b><input type="number" inputMode="numeric" min={5} max={180} required value={v.minutes || ""} onChange={(e) => set({ minutes: Math.round(Number(e.target.value)) })} className={box} /></label>
          <label className="grid gap-1"><b>{x.opens}</b><input type="datetime-local" required value={v.opens_at} onChange={(e) => set({ opens_at: e.target.value })} className={box} /></label>
          <label className="grid gap-1"><b>{x.closes}</b><input type="datetime-local" required value={v.closes_at} onChange={(e) => set({ closes_at: e.target.value })} className={box} /></label>
        </div>
        <p className="text-sm text-muted">{x.window}</p>
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={v.neg} onChange={(e) => set({ neg: e.target.checked })} className="size-5 accent-primary" />{x.neg}</label>
        <div className="flex flex-wrap items-center gap-4"><Button size="lg" type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden />}{x.create}</Button><b className="tabular">{x.total(n(total), n(v.minutes || 0))}</b></div>
      </form>
    </CardBody></Card>
  );
}

/** A teacher's own exams: the plan, a new paper, and the earlier ones. */
export default function ExamDeskPage() {
  const { t, locale, href } = useLocale(), x = classText(locale), n = (v: number) => formatNumber(v, locale), { me } = useRequireAuth(), go = useNavigate(), [d, setD] = useState<ExamDesk | null>(null), [busy, setBusy] = useState(false);
  const load = useCallback(() => getDesk().then(setD, () => toast.error(t.auth.genericError)), [t]);
  useEffect(() => { if (me) void load(); }, [me, load]);
  if (!d) return <div className="grid min-h-[60svh] place-items-center"><Loader2 className="size-8 animate-spin text-primary" aria-hidden /></div>;
  const price = d.plans[0] && formatTaka(d.plans[0].price, locale);
  const buy = async () => { setBusy(true); try { go(href(`/pay/${(await buyExams()).payment_request_id}`)); } catch { toast.error(t.auth.genericError); setBusy(false); } };
  return (
    <div className="container-page grid max-w-4xl grid-cols-1 gap-7 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <header className="grid gap-3"><h1 className="text-4xl [text-wrap:balance] sm:text-5xl">{x.title}</h1><p className="max-w-2xl text-lg text-muted">{x.lead}</p></header>
      {!d.may && <ul className="grid gap-3 sm:grid-cols-2">{x.gifts.map(([a, b]) => <li key={a} className="glass rounded-3xl p-5"><b className="block text-lg">{a}</b><span className="text-muted">{b}</span></li>)}</ul>}
      {!d.admin && <Card tint="gold"><CardBody className="grid justify-items-start gap-3">
        {d.until && <p className="flex items-center gap-2 text-lg font-bold text-brand"><Check className="size-6" aria-hidden />{x.until(formatDate(d.until, locale, { dateStyle: "medium" }))}</p>}
        {!d.verified ? <><p className="font-bold">{x.notYet}</p><Button asChild><Link to={href("/dashboard/profile")}>{x.verify}</Link></Button></> : d.waiting ? <p className="rounded-full bg-gold-soft px-4 py-2 font-bold text-gold-text">{x.waiting}</p> : price && <Button size={d.may ? "md" : "lg"} variant={d.may ? "secondary" : "primary"} onClick={buy} disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden />}{(d.may ? x.more : x.buy)(price)}</Button>}
        <p className="text-sm text-muted">{x.buyNote} {x.limits(n(d.per_month), n(d.seats))}</p>
      </CardBody></Card>}
      {d.may && <Maker d={d} onDone={(id) => go(href(`/dashboard/exams/${id}`))} />}
      {(d.may || !!d.exams.length) && <section className="grid gap-3"><h2 className="text-2xl">{d.admin ? x.all : x.mine}</h2>
        {d.exams.length ? <ul className="grid gap-3">{d.exams.map((e) => <li key={e.id}><Link to={href(`/dashboard/exams/${e.id}`)} className="block rounded-[22px] bg-surface/90 p-4 ring-1 ring-border hover:ring-primary"><ExamRow x={e}><span className="tabular text-sm font-bold">{x.sat(n(e.sat))}{e.by && ` · ${e.by}`}</span></ExamRow></Link></li>)}</ul> : <p className="text-muted">{x.none}</p>}
      </section>}
    </div>
  );
}
