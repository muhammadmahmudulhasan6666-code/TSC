import { BookOpen, Brain, Camera, CheckCircle2, Eye, FileCheck2, GraduationCap, Lightbulb, Loader2, MessageCircle, NotebookPen, PenLine, Send, Sigma, Workflow } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { toast } from "sonner";
import type { Route } from "./+types/knowledge";
import { askMessage, thirstText } from "~/content/thirst";
import { useLocale } from "~/i18n";
import { useAuth } from "~/lib/auth";
import { call } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { LEVELS, SUBJECTS } from "~/data/education";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { pageMeta } from "~/lib/seo";
import { adminWhatsApp, usePublicSettings } from "~/lib/settings";
import { uploadFile } from "~/lib/upload";
import { TextField } from "~/components/auth/parts";
import { Reveal, Stagger } from "~/components/fx/reveal";
import { Field, selectCls } from "~/components/posts/requirement-steps";
import { ShareLinks } from "~/components/site/share-links";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";

export const meta: Route.MetaFunction = ({ location }) => {
  const bn = thirstText("bn"), en = thirstText("en");
  return pageMeta({ path: location.pathname, bn: { title: bn.metaTitle, description: bn.metaDesc }, en: { title: en.metaTitle, description: en.metaDesc } });
};

export const KIND_ICON: Record<string, typeof BookOpen> = { chapter: BookOpen, short: NotebookPen, concept: Lightbulb, mindmap: Workflow, solved: FileCheck2, formula: Sigma, modeltest: GraduationCap, other: PenLine };
interface Ask {
  id: string; code: string; topic: string; kinds: string[]; level: string | null; subject: string | null; exam: string | null; need_by: string | null; size: string | null; details: string | null; status: string; due_on: string | null; reason: string | null;
  note: { code: string; title: string; pages: number; price_bdt: number; live: boolean; bought: string | null } | null; created_at: string;
}
const EMPTY = { topic: "", kinds: [] as string[], level: "", subject: "", exam: "", need_by: "", size: "", details: "", photo: "", phone: "", agree: false };
const KEEP = "tsc-ask-note", latin = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));
const CLASSES = (["bangla", "english", "madrasah", "technical", "admission"] as const).flatMap((k) => (LEVELS as Record<string, { code: string; bn: string; en: string }[]>)[k] ?? []);

/** One request: where it stands, and the note once it is in MyNotes. */
function Mine({ r, reload, wa }: { r: Ask; reload: () => void; wa: (r: Ask) => string }) {
  const { t, locale, href } = useLocale(), x = thirstText(locale), n = (v: number) => formatNumber(v, locale), [busy, setBusy] = useState(false), day = (d: string) => formatDate(d, locale, { day: "numeric", month: "long" }), note = r.note, mine = note?.bought === "paid";
  const at = mine ? 3 : ["new", "working", "published"].indexOf(r.status), open = r.status === "new" || r.status === "working";
  const drop = async () => { if (!window.confirm(x.dropAsk)) return; setBusy(true); await call("drop_note_request", { _id: r.id }).then(reload, () => toast.error(t.auth.genericError)); setBusy(false); };
  return (
    <Card tint={mine ? "mint" : note ? "gold" : undefined}><CardBody className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0"><p className="text-xs font-bold text-muted">{r.code} · {r.kinds.map((k) => x.kindList[k]?.[0]).join(", ")}</p><h3 className="text-xl [overflow-wrap:anywhere]">{r.topic}</h3></div>
        <span className={cn("rounded-full px-3 py-1 text-sm font-bold", mine ? "bg-brand-soft text-brand" : note ? "bg-gold-soft text-gold-text" : at < 0 ? "bg-text/6 text-muted" : "bg-violet/10 text-violet")}>{note?.bought === "payment_review" ? x.checking : mine ? x.bought : x.status[r.status]}</span>
      </div>
      {at >= 0 && <div className="flex gap-1.5" aria-hidden>{[0, 1, 2, 3].map((i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i <= at ? "bg-primary" : "bg-text/10")} />)}</div>}
      {open && <p className="text-muted">{r.due_on && r.status === "working" ? x.due(day(r.due_on)) : r.need_by ? x.asked(day(r.need_by)) : x.sent}</p>}
      {r.reason && r.status === "declined" && <p className="rounded-2xl bg-text/5 p-3">{r.reason}</p>}
      {note && !mine && <p className="flex flex-wrap items-baseline gap-x-3"><b className="tabular text-3xl text-primary">{formatTaka(note.price_bdt, locale)}</b><span className="text-muted">{x.pages(n(note.pages))} · {x.final}</span></p>}
      <div className="flex flex-wrap gap-2">
        {mine ? <Button asChild><Link to={href(`/read/${note!.code}`)}><BookOpen aria-hidden />{x.read}</Link></Button> : note?.live && <Button asChild><Link to={href(`/mynotes/${note.code}`)}><Eye aria-hidden />{x.look}</Link></Button>}
        {open && <Button asChild variant="secondary"><a href={wa(r)} target="_blank" rel="noreferrer"><MessageCircle aria-hidden />{x.wa}</a></Button>}
        {open && <Button variant="ghost" disabled={busy} onClick={drop}>{x.drop}</Button>}
      </div>
    </CardBody></Card>
  );
}

/** জ্ঞান পিপাসা: ask for a note that will stand in MyNotes for everyone, at one price. */
export default function Knowledge() {
  const { t, locale, href } = useLocale(), x = thirstText(locale), { me } = useAuth(), { contact } = usePublicSettings(), nav = useNavigate(), pick = useRef<HTMLInputElement>(null);
  const [p, setP] = useState(EMPTY), [busy, setBusy] = useState(false), [rows, setRows] = useState<Ask[] | null>(null);
  const load = useCallback(() => void call<Ask[]>("my_note_requests").then(setRows, () => setRows([])), []);
  useEffect(() => { if (me) load(); }, [me, load]);
  // What was typed before logging in is still here afterwards.
  useEffect(() => { try { const s = sessionStorage.getItem(KEEP); if (s) setP({ ...EMPTY, ...JSON.parse(s) }); } catch { /* ignore */ } }, []);
  useEffect(() => { if (rows && location.hash === "#mine") document.getElementById("mine")?.scrollIntoView(); }, [rows !== null]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (v: Partial<typeof EMPTY>) => setP((o) => ({ ...o, ...v }));
  const wa = (r: Parameters<typeof askMessage>[1]) => adminWhatsApp(contact.whatsapp, askMessage(locale, { ...r, subject: SUBJECTS.find((v) => v.code === r.subject)?.[locale] ?? r.subject }, [me?.fullName, me?.tscId].filter(Boolean).join(", ")));
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (p.topic.trim().length < 3) return toast.error(x.needTopic);
    if (!p.kinds.length) return toast.error(x.needKind);
    if (!me) { try { sessionStorage.setItem(KEEP, JSON.stringify({ ...p, photo: "" })); } catch { /* ignore */ } return nav(`${href("/login")}?next=${encodeURIComponent(href("/knowledge"))}`); }
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(latin(p.phone).replace(/[\s-]/g, ""))) return toast.error(x.needPhone);
    if (!p.agree) return toast.error(x.needAgree);
    setBusy(true);
    const w = window.open("", "_blank"); // opened by the tap itself, or the browser would block it
    try {
      const code = await call<string>("ask_note", { _p: { ...p, phone: latin(p.phone) } }), link = wa({ ...p, code });
      if (w) w.location.href = link;
      setP({ ...EMPTY, phone: p.phone });
      try { sessionStorage.removeItem(KEEP); } catch { /* ignore */ }
      toast.success(x.sent);
      load();
      document.getElementById("mine")?.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      w?.close();
      const { code, message } = err as { code?: string; message?: string };
      toast.error(code === "TS429" ? x.tooMany : code === "TS423" ? x.needPhone : /passed/.test(message ?? "") ? x.badDay : t.auth.genericError);
    } finally { setBusy(false); }
  };
  const photo = async (f?: File) => { if (!f) return; setBusy(true); await uploadFile("ask", f).then((r) => set({ photo: r.key }), () => toast.error(t.auth.genericError)); setBusy(false); };
  return (
    <div className="container-page grid max-w-5xl grid-cols-1 gap-10 pb-28 pt-8 sm:pt-14 [&>*]:min-w-0">
      <Reveal from="blur"><header className="grid justify-items-center gap-4 text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-violet/10 px-4 py-1.5 font-bold text-violet"><Brain className="size-5" aria-hidden />{x.name}</span>
        <h1 className="max-w-3xl text-4xl sm:text-5xl">{x.title}</h1><p className="max-w-2xl text-lg text-muted">{x.lead}</p>
        <div className="flex flex-wrap justify-center gap-2"><Button size="lg" asChild><a href="#ask"><PenLine aria-hidden />{x.cta}</a></Button>{!!rows?.length && <Button size="lg" variant="secondary" asChild><a href="#mine">{x.mineCta} ({formatNumber(rows.length, locale)})</a></Button>}</div>
      </header></Reveal>
      <section aria-label={x.stepsTitle}><Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{x.steps.map(([a, b], i) => <Card key={a} tint={(["rose", "violet", "gold", "mint"] as const)[i]} className="h-full"><CardBody className="grid content-start gap-2"><span className="tabular grid size-10 place-items-center rounded-full bg-[var(--chip)] text-lg font-bold text-[var(--accent)]">{formatNumber(i + 1, locale)}</span><h2 className="text-lg">{a}</h2><p className="text-muted">{b}</p></CardBody></Card>)}</Stagger></section>
      {me && (
        <section id="mine" className="grid scroll-mt-24 gap-4"><h2 className="text-3xl">{x.mine}</h2>
          {!rows ? <Loader2 className="mx-auto size-7 animate-spin text-primary" aria-hidden /> : !rows.length ? <p className="text-muted">{x.none}</p> : <div className="grid gap-4 lg:grid-cols-2 lg:items-start">{rows.map((r) => <Mine key={r.id} r={r} reload={load} wa={wa} />)}</div>}
        </section>
      )}
      <form id="ask" onSubmit={send} noValidate className="scroll-mt-24"><Card><CardBody className="grid gap-6 !p-5 sm:!p-8">
        <h2 className="text-3xl">{x.form}</h2>
        <fieldset className="grid gap-2.5"><legend className="mb-2.5 font-bold">{x.kinds}</legend>
          <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2 lg:grid-cols-4">{Object.entries(x.kindList).map(([k, [a, b]]) => { const Icon = KIND_ICON[k], on = p.kinds.includes(k); return (
            <button key={k} type="button" aria-pressed={on} onClick={() => set({ kinds: on ? p.kinds.filter((v) => v !== k) : [...p.kinds, k] })} className={cn("flex min-h-16 items-center gap-3 rounded-2xl border p-3 text-left transition-colors", on ? "border-primary bg-primary/10 ring-1 ring-primary" : "border-border-strong bg-surface/80 hover:border-primary")}><span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", on ? "bg-primary text-on-primary" : "bg-text/6 text-muted")}>{on ? <CheckCircle2 className="size-5" aria-hidden /> : <Icon className="size-5" aria-hidden />}</span><span className="min-w-0"><b className="block leading-tight">{a}</b><span className="text-sm text-muted">{b}</span></span></button>
          ); })}</div>
        </fieldset>
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField label={x.topic} placeholder={x.topicEx} maxLength={200} value={p.topic} onChange={(e) => set({ topic: e.target.value })} />
          <TextField label={x.exam} placeholder={x.examEx} maxLength={120} value={p.exam} onChange={(e) => set({ exam: e.target.value })} />
          <label className="grid gap-1.5 text-sm font-bold">{x.level}<select className={cn(selectCls, "font-normal")} value={p.level} onChange={(e) => set({ level: e.target.value })}><option value="" />{CLASSES.map((l) => <option key={l.code} value={l.en}>{l[locale]}</option>)}</select></label>
          <label className="grid gap-1.5 text-sm font-bold">{x.subject}<select className={cn(selectCls, "font-normal")} value={p.subject} onChange={(e) => set({ subject: e.target.value })}><option value="" />{SUBJECTS.map((l) => <option key={l.code} value={l.code}>{l[locale]}</option>)}</select></label>
          <TextField type="tel" inputMode="tel" autoComplete="tel" label={x.phone} placeholder={x.phoneEx} maxLength={20} value={p.phone} onChange={(e) => set({ phone: e.target.value })} />
          <TextField type="date" label={x.needBy} min={new Date().toISOString().slice(0, 10)} value={p.need_by} onChange={(e) => set({ need_by: e.target.value })} />
        </div>
        <Field label={x.size}><Chips label={x.size} value={p.size || undefined} onChange={(v?: string) => set({ size: v ?? "" })} options={Object.entries(x.sizes).map(([code, label]) => ({ code, label }))} /></Field>
        <label className="grid gap-1.5 text-sm font-bold">{x.details}<textarea rows={4} maxLength={2000} placeholder={x.detailsEx} value={p.details} onChange={(e) => set({ details: e.target.value })} className="w-full rounded-[14px] border border-border-strong bg-surface/80 p-3 text-base font-normal focus:border-primary focus:outline-none focus:ring-4 focus:ring-primary/12" /></label>
        {me && <div><input ref={pick} type="file" hidden accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; void photo(f); }} /><Button type="button" variant="secondary" disabled={busy} onClick={() => pick.current?.click()}>{p.photo ? <CheckCircle2 className="text-brand" aria-hidden /> : <Camera aria-hidden />}{p.photo ? x.photoOk : x.photo}</Button></div>}
        <label className={cn("flex cursor-pointer items-start gap-3 rounded-2xl border p-4 transition-colors", p.agree ? "border-brand bg-brand-soft/60" : "border-border-strong bg-surface/80")}>
          <input type="checkbox" checked={p.agree} onChange={(e) => set({ agree: e.target.checked })} className="mt-1 size-5 shrink-0 accent-primary" /><span className="grid gap-1"><b>{x.agree}</b><span className="text-muted">{x.agreeWhy}</span></span>
        </label>
        <Button type="submit" size="lg" disabled={busy} className="justify-self-start max-sm:w-full">{busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}{me ? x.send : x.login}</Button>
      </CardBody></Card></form>
      <Card tint="mint"><CardBody className="grid gap-4"><h2 className="text-2xl">{x.promiseTitle}</h2><ul className="grid gap-2.5">{x.promise.map((v) => <li key={v} className="flex gap-2.5"><CheckCircle2 className="mt-1 size-5 shrink-0 text-brand" aria-hidden />{v}</li>)}</ul><Button asChild variant="secondary" className="justify-self-start"><Link to={href("/mynotes")}><BookOpen aria-hidden />{x.shelf}</Link></Button></CardBody></Card>
      <Card><CardBody className="grid gap-3"><h2 className="text-xl">{x.share}</h2><ShareLinks url={`https://tscmmh.bd${href("/knowledge")}`} text={x.metaDesc} /></CardBody></Card>
    </div>
  );
}
