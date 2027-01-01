import { CalendarCheck, Check, Eye, FileUp, ImageIcon, Loader2, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AdminPage, CsvButton, Person, Spinner, Tabs, act, rpc, useTab } from "~/components/admin/kit";
import { TextField } from "~/components/auth/parts";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { thirstText } from "~/content/thirst";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { makePreview, previewPages } from "~/lib/pdf-preview";
import { noteFileUrl, privateFileUrl, publicMediaUrl, uploadFile } from "~/lib/upload";

export const meta = () => [{ title: "জ্ঞান পিপাসা: TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;
const TABS = ["new", "working", "ready", "paid", "closed"] as const;
const box = "w-full rounded-[14px] border border-border-strong bg-surface p-3 text-base font-normal focus:border-primary focus:outline-none";
const inDays = (n: number) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

/** One request, with only the steps that fit where it stands. */
function Desk({ r, reload }: { r: R; reload: () => void }) {
  const { locale } = useLocale(), bn = locale === "bn", x = thirstText(locale), n = (v: number) => formatNumber(v, locale), day = (d: string) => formatDate(d, locale, { day: "numeric", month: "long" });
  const [due, setDue] = useState<string>(r.due_on ?? r.need_by ?? inDays(3)), [why, setWhy] = useState<string | null>(null), [f, setF] = useState<{ key: string; preview: string; pages: number } | null>(null), [price, setPrice] = useState(String(r.price_bdt ?? "")), [msg, setMsg] = useState<string>(r.message ?? ""), [busy, setBusy] = useState(false), pick = useRef<HTMLInputElement>(null);
  const step = async (_do: string, p: R = {}) => { setBusy(true); const ok = await act(() => rpc("admin_note_request", { _id: r.id, _do, ...p }), bn ? "হয়ে গেছে, student খবর পেয়েছে" : "Done, the student was told"); setBusy(false); if (ok) reload(); };
  const open = async (get: () => Promise<string>) => { const w = window.open("", "_blank"); try { const u = await get(); if (w) w.location.href = u; } catch { w?.close(); toast.error(bn ? "ফাইলটা খোলা গেল না" : "The file did not open"); } };
  const file = async (v?: File) => {
    if (!v) return;
    setBusy(true);
    try {
      const made = await makePreview(await v.arrayBuffer(), previewPages), key = (await uploadFile("note", v)).key;
      if (r.status === "paid") await step("fix", { _file: key, _pages: made.pages });
      else { setF({ key, preview: made.key, pages: made.pages }); if (!price) setPrice(String(Math.max(30, Math.round((made.pages * 3) / 10) * 10))); }
    } catch { toast.error(bn ? "PDF-টা নেওয়া গেল না। ৪০ MB-র কম একটা ঠিক PDF দিন।" : "That PDF did not work. Use a sound PDF under 40 MB."); }
    setBusy(false);
  };
  const info: [string, unknown][] = [[bn ? "Class" : "Class", r.level], [x.subject, r.subject], [bn ? "পরীক্ষা" : "Exam", r.exam], [x.needBy, r.need_by && day(r.need_by)], [x.size, r.size ? x.sizes[r.size] : x.anySize], [bn ? "কথা দেওয়া তারিখ" : "Promised", r.due_on && day(r.due_on)], [bn ? "দাম" : "Price", r.price_bdt && `${formatTaka(r.price_bdt, locale)} · ${x.pages(n(r.pages))}`], [bn ? "Student-এর মতামত" : "Rating", r.rating && `${n(r.rating)}/${n(5)}`]];
  const late = r.status === "working" && r.due_on < inDays(0);
  return (
    <Card className="min-w-0"><CardBody className="grid gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><p className="text-xs font-bold text-muted">{r.code} · {formatDate(r.created_at, locale, { dateStyle: "medium" })}</p><h2 className="text-xl [overflow-wrap:anywhere]">{r.topic}</h2></div><span className={cn("rounded-full px-3 py-1 text-xs font-bold", late ? "bg-danger/10 text-danger" : r.status === "paid" ? "bg-brand-soft text-brand" : "bg-gold-soft text-gold-text")}>{late ? (bn ? "দেরি হয়ে গেছে" : "Late") : r.pay_status === "pending" && r.pay_sent ? x.checking : x.status[r.status]}</span></div>
      <p className="text-sm"><Person p={r.who} /> <span className="text-muted [overflow-wrap:anywhere]">{r.email}</span></p>
      <p className="flex flex-wrap gap-1.5">{r.kinds.map((k: string) => <span key={k} className="rounded-full bg-violet/10 px-2.5 py-1 text-xs font-bold text-violet">{x.kindList[k]?.[0] ?? k}</span>)}</p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">{info.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="font-bold [overflow-wrap:anywhere]">{String(v)}</dd></div>)}</dl>
      {r.details && <p className="whitespace-pre-line rounded-2xl bg-text/5 p-3 [overflow-wrap:anywhere]">{r.details}</p>}
      {r.reason && <p className="rounded-2xl bg-danger/8 p-3 text-danger">{r.reason}</p>}
      <div className="flex flex-wrap gap-2">
        {r.photo_key && <Button size="sm" variant="secondary" onClick={() => open(() => privateFileUrl(r.photo_key))}><ImageIcon aria-hidden />{bn ? "Student-এর ছবি" : "Student's photo"}</Button>}
        {r.preview_key && <Button size="sm" variant="secondary" asChild><a href={publicMediaUrl(r.preview_key)} target="_blank" rel="noreferrer"><Eye aria-hidden />Preview</a></Button>}
        {r.file_key && <Button size="sm" variant="secondary" onClick={() => open(() => noteFileUrl(r.code))}><Eye aria-hidden />{bn ? "পুরো নোট" : "Whole note"}</Button>}
      </div>
      {["new", "working"].includes(r.status) && (
        <div className="flex flex-wrap items-end gap-2 rounded-2xl bg-surface/70 p-3 ring-1 ring-border">
          <TextField type="date" label={bn ? "কবে দেবেন?" : "Ready by"} min={inDays(0)} value={due} onChange={(e) => setDue(e.target.value)} />
          <Button disabled={busy || !due} onClick={() => step("accept", { _due: due })}>{r.status === "new" ? <Check aria-hidden /> : <CalendarCheck aria-hidden />}{r.status === "new" ? (bn ? "কাজটা নিলাম" : "Accept") : bn ? "তারিখ বদলান" : "Change the day"}</Button>
          <Button variant="ghost" onClick={() => setWhy(why === null ? "" : null)}><X aria-hidden />{bn ? "দেওয়া যাবে না" : "Decline"}</Button>
        </div>
      )}
      {why !== null && <div className="grid gap-2"><label className="grid gap-1 text-sm font-bold">{bn ? "কেন? Student এটা পড়বে।" : "Why? The student reads this."}<textarea rows={2} maxLength={500} className={box} value={why} onChange={(e) => setWhy(e.target.value)} /></label><Button className="justify-self-start" disabled={busy || !why.trim()} onClick={() => step("decline", { _reason: why })}>{bn ? "জানিয়ে দিন" : "Send"}</Button></div>}
      {["new", "working", "ready", "paid"].includes(r.status) && !(r.pay_status === "pending") && (
        <div className="grid gap-3">
          <input ref={pick} type="file" accept="application/pdf" hidden onChange={(e) => { const v = e.target.files?.[0]; e.target.value = ""; void file(v); }} />
          <Button variant={r.status === "working" && !f ? "primary" : "secondary"} className="justify-self-start" disabled={busy} onClick={() => pick.current?.click()}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <FileUp aria-hidden />}{r.status === "paid" ? (bn ? "আরও ভালো ফাইল দিন" : "Send a better file") : r.status === "ready" ? (bn ? "নোট বা দাম বদলান" : "Change the note or price") : bn ? "তৈরি নোটের PDF দিন" : "Add the finished PDF"}</Button>
          {f && (
            <form className="grid gap-3 rounded-2xl bg-brand-soft/50 p-4" onSubmit={(e) => { e.preventDefault(); void step("deliver", { _file: f.key, _preview: f.preview, _pages: f.pages, _price: Number(price), _message: msg }); }}>
              <p className="font-bold">{bn ? `${n(f.pages)} পাতার নোট, student আগে ${n(previewPages(f.pages))} পাতা দেখবে।` : `${f.pages} pages; the student first sees ${previewPages(f.pages)}.`}</p>
              <TextField type="number" inputMode="numeric" min={10} max={5000} label={bn ? "দাম (টাকা), এটাই চূড়ান্ত" : "Price in taka, final"} value={price} onChange={(e) => setPrice(e.target.value)} />
              <p className="text-sm text-muted">{bn ? "দামটা পাতা ধরে হিসাব করা একটা পরামর্শ। পরিশ্রম বুঝে বদলে নিন, আর student-এর সাধ্যের কথা মাথায় রাখুন।" : "The price is a suggestion by page count. Change it to fit the work, and keep it within a student's reach."}</p>
              <label className="grid gap-1 text-sm font-bold">{bn ? "Student-কে দুটো কথা (ইচ্ছা হলে)" : "A word to the student (optional)"}<textarea rows={2} maxLength={1000} className={box} value={msg} onChange={(e) => setMsg(e.target.value)} /></label>
              <Button type="submit" className="justify-self-start" disabled={busy || !(Number(price) >= 10)}>{bn ? "Preview আর দাম পাঠান" : "Send preview and price"}</Button>
            </form>
          )}
        </div>
      )}
    </CardBody></Card>
  );
}

export default function AdminKnowledge() {
  const { locale } = useLocale(), bn = locale === "bn", x = thirstText(locale);
  const [tab, setTab] = useTab(TABS, "new"), [rows, setRows] = useState<R[] | null>(null);
  const load = useCallback(() => void rpc<R[]>("admin_note_requests").then((r) => setRows(r ?? []), () => setRows([])), []);
  useEffect(load, [load]);
  const is = (r: R, k: string) => (k === "closed" ? ["declined", "dropped", "refunded"].includes(r.status) : r.status === k), n = (k: string) => rows?.filter((r) => is(r, k)).length, show = rows?.filter((r) => is(r, tab)) ?? [];
  return (
    <AdminPage title={x.name} actions={<CsvButton name="tsc-knowledge" rows={rows?.map(({ who, kinds, file_key: _f, preview_key: _p, photo_key: _k, ...r }) => ({ ...r, kinds: kinds.join(", "), student: who?.tsc_id })) ?? null} />}>
      <Tabs value={tab} onChange={setTab} items={[["new", bn ? "নতুন" : "New", n("new")], ["working", bn ? "তৈরি হচ্ছে" : "In work", n("working")], ["ready", bn ? "Student দেখছে" : "With the student", n("ready")], ["paid", bn ? "বিক্রি হয়েছে" : "Sold", n("paid")], ["closed", bn ? "বন্ধ" : "Closed", n("closed")]]} />
      {!rows ? <Spinner /> : !show.length ? <Card><CardBody className="py-12 text-center text-muted">{bn ? "এখানে এখন কিছু নেই।" : "Nothing here now."}</CardBody></Card> : <div className="grid grid-cols-1 items-start gap-3 xl:grid-cols-2">{show.map((r) => <Desk key={`${r.id}${r.status}${r.updated_at}`} r={r} reload={load} />)}</div>}
    </AdminPage>
  );
}
