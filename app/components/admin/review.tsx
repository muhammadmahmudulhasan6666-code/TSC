import { Check, ChevronLeft, ChevronRight, CircleCheck, CircleDashed, Clock, FileText, Loader2, RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatDate, formatTaka } from "~/lib/format";
import { privateFileUrl, publicMediaUrl } from "~/lib/upload";
import { CURRICULA, TEACHER_LEVELS } from "~/data/education";
import { DISTRICTS } from "~/data/geo";
import { Button } from "~/components/ui/button";
import { act, rpc } from "./kit";
import { DOC_LABEL, FIELD_LABEL, ITEMS, ITEM_LABEL } from "../../../workers/core/labels";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Row = Record<string, any>;
export type State = "yes" | "wait" | "no";

/** What a teacher gave: green given, gold waits for the admin, grey missing. */
export function Checklist({ items, onPick, short }: { items: Record<string, State>; onPick?: (k: string) => void; short?: boolean }) {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const word = { yes: bn ? "দিয়েছেন" : "given", wait: bn ? "আপনার অপেক্ষায়" : "waits for you", no: bn ? "দেননি" : "missing" };
  return (
    <ul className="flex flex-wrap gap-1.5">
      {ITEMS.map((k) => {
        const s = items[k], Icon = s === "yes" ? CircleCheck : s === "wait" ? Clock : CircleDashed, El = onPick ? "button" : "span";
        return (
          <li key={k}>
            <El
              {...(onPick ? { type: "button" as const, onClick: () => onPick(k) } : {})}
              title={`${ITEM_LABEL[k][locale]}: ${word[s]}`}
              className={cn("inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-bold", short && "px-1.5", s === "yes" ? "bg-brand-soft text-brand" : s === "wait" ? "bg-gold-soft text-gold ring-1 ring-gold/50" : "bg-text/6 text-muted line-through decoration-text/30", onPick && "min-h-9 hover:ring-2 hover:ring-primary/30")}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden />
              {ITEM_LABEL[k][locale]}
              <span className="sr-only">: {word[s]}</span>
            </El>
          </li>
        );
      })}
    </ul>
  );
}

/** A profile value in words, never a database code. */
export function Value({ field, value }: { field: string; value: any }) {
  const { locale, t } = useLocale();
  const bn = locale === "bn";
  if (field === "profile_photo_key") return value ? <img src={publicMediaUrl(value)} alt="" className="size-24 rounded-2xl object-cover" /> : <span className="text-muted">{bn ? "ছবি নেই" : "No photo"}</span>;
  if (value === null || value === undefined || value === "" || (Array.isArray(value) && !value.length)) return <span className="text-muted">{bn ? "খালি" : "Empty"}</span>;
  const pick = (list: readonly { code: string; bn: string; en: string }[], v: string) => list.find((o) => o.code === v)?.[locale] ?? v;
  if (field === "gender") return <>{value === "male" ? t.account.male : value === "female" ? t.account.female : value}</>;
  if (field === "teaching_mode_offered") return <>{value === "both" ? t.teachers.both : value === "online" ? t.teachers.online : t.teachers.offline}</>;
  if (field === "rate_negotiable") return <>{value ? (bn ? "হ্যাঁ" : "Yes") : bn ? "না" : "No"}</>;
  if (field === "curricula") return <>{value.map((v: string) => pick(CURRICULA, v)).join(", ")}</>;
  if (field === "teaching_level") return <>{String(value).split(",").map((v) => pick(TEACHER_LEVELS, v.trim())).join(", ")}</>;
  if (field === "district") return <>{DISTRICTS.find((d) => d.en === value)?.[locale] ?? value}</>;
  if (field === "monthly_rate_inperson" || field === "hourly_rate_online") return <>{formatTaka(Number(value), locale)}</>;
  return <span className="whitespace-pre-line">{Array.isArray(value) ? value.join(", ") : String(value)}</span>;
}

/** Old and new next to each other, a tick for every field: ticked ones are approved, the rest keep the old value. */
export function ChangeReview({ change, onDone }: { change: Row; onDone: () => void }) {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const keys = Object.keys(FIELD_LABEL).filter((k) => k in change.changes);
  const [on, setOn] = useState<string[]>(keys);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const all = on.length === keys.length;
  async function send(approve: boolean) {
    if (!approve && !window.confirm(bn ? "সবগুলো বাদ দিলে আগের তথ্যই থাকবে। ঠিক আছে?" : "Turn everything down and keep the old details?")) return;
    setBusy(true);
    if (await act(() => rpc("admin_review_change_request", { _id: change.id, _approve: approve, _keys: on, _note: note || null }), bn ? "হয়ে গেছে, teacher জেনে গেছেন" : "Done, the teacher was told")) onDone();
    setBusy(false);
  }
  return (
    <div className="grid gap-3">
      <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3 font-bold">
        <input type="checkbox" checked={all} ref={(el) => { if (el) el.indeterminate = !all && on.length > 0; }} onChange={() => setOn(all ? [] : keys)} className="size-5 accent-[var(--primary)]" />
        {bn ? `সব (${on.length}/${keys.length})` : `All (${on.length}/${keys.length})`}
      </label>
      <ul className="grid gap-2">
        {keys.map((k) => {
          const yes = on.includes(k);
          return (
            <li key={k}>
              <label className={cn("grid cursor-pointer grid-cols-[auto_1fr] gap-3 rounded-2xl border p-3 transition-colors", yes ? "border-brand/50 bg-brand-soft/50" : "border-border-strong bg-text/4")}>
                <input type="checkbox" checked={yes} onChange={() => setOn((o) => (yes ? o.filter((x) => x !== k) : [...o, k]))} className="mt-0.5 size-5 accent-[var(--primary)]" />
                <span className="grid min-w-0 gap-2">
                  <b>{FIELD_LABEL[k][locale]}</b>
                  <span className="grid gap-2 sm:grid-cols-2">
                    <span className="min-w-0 rounded-xl bg-surface/80 p-2.5 text-sm [overflow-wrap:anywhere]">
                      <span className="mb-1 block text-xs font-bold text-muted">{bn ? "এখন আছে" : "Now"}</span>
                      <Value field={k} value={change.current?.[k]} />
                    </span>
                    <span className={cn("min-w-0 rounded-xl bg-surface/80 p-2.5 text-sm ring-1 ring-brand/40 [overflow-wrap:anywhere]", !yes && "opacity-55")}>
                      <span className="mb-1 block text-xs font-bold text-brand">{bn ? "নতুন" : "New"}</span>
                      <Value field={k} value={change.changes[k]} />
                    </span>
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
      {!all && <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={bn ? "বাদ দেওয়ার কারণ (teacher দেখবেন)" : "Why (the teacher sees this)"} className="h-11 rounded-xl border border-border-strong bg-surface/80 px-3 focus:border-primary focus:outline-none" />}
      <div className="flex flex-wrap gap-2">
        <Button disabled={busy || !on.length} onClick={() => send(true)}>
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
          {all ? (bn ? "সব approve" : "Approve all") : bn ? `${on.length}টা approve, বাকি বাদ` : `Approve ${on.length}, drop the rest`}
        </Button>
        <Button variant="secondary" disabled={busy} onClick={() => send(false)}>
          <X aria-hidden />
          {bn ? "সব বাদ" : "Turn all down"}
        </Button>
      </div>
      <p className="text-xs text-muted">{formatDate(change.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}</p>
    </div>
  );
}

const urls = new Map<string, Promise<string>>();
/** Fetched once per visit, with the admin's own session. */
const fileUrl = (key: string) => {
  if (!urls.has(key)) urls.set(key, privateFileUrl(key).catch((e) => (urls.delete(key), Promise.reject(e))));
  return urls.get(key)!;
};
const isPdf = (key: string) => /\.pdf$/i.test(key);
export function DocImage({ k, className }: { k: string; className?: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [bad, setBad] = useState(false);
  useEffect(() => {
    let live = true;
    if (!isPdf(k)) fileUrl(k).then((u) => live && setUrl(u), () => live && setBad(true));
    return () => { live = false; };
  }, [k]);
  if (isPdf(k) || bad) return <span className={cn("grid place-items-center bg-text/6 text-muted", className)}><span className="grid justify-items-center gap-1 text-xs font-bold"><FileText className="size-8" aria-hidden />{bad ? "!" : "PDF"}</span></span>;
  return url ? <img src={url} alt="" className={cn("object-cover", className)} /> : <span className={cn("block animate-pulse bg-text/8", className)} />;
}

export const docState = (s: string) => (s === "verified" ? "bg-brand-soft text-brand" : s === "rejected" ? "bg-danger/10 text-danger" : "bg-gold-soft text-gold");

/** Approves or returns documents; asks for the reason once. True when it went through. */
export function useDocReview(onDone: () => void) {
  const { locale } = useLocale();
  const bn = locale === "bn";
  return useCallback(async (ids: string[], approve: boolean, verify = true) => {
    let note: string | null = null;
    if (!approve) {
      note = window.prompt(bn ? "কী সমস্যা? Teacher এটা দেখবেন। যেমন: ছবি ঝাপসা, নাম মেলে না।" : "What is wrong? The teacher sees this.")?.trim() || null;
      if (!note) return false;
    }
    const ok = await act(async () => { for (let i = 0; i < ids.length; i += 50) await rpc("admin_review_documents", { _keys: ids.slice(i, i + 50), _approve: approve, _verify: approve && verify, _note: note }); }, bn ? "হয়ে গেছে, teacher জেনে গেছেন" : "Done, the teacher was told");
    if (ok) onDone();
    return ok;
  }, [bn, onDone]);
}

/** Full-screen look at the documents: zoom, turn, previous and next, with the details to compare beside them. */
export function DocViewer({ docs, start, onClose, onDone }: { docs: Row[]; start: string; onClose: () => void; onDone: () => void }) {
  const { locale, t, href } = useLocale();
  const bn = locale === "bn";
  // The list stays as it was when opened, so a decision never makes the next document jump.
  const [list] = useState(docs);
  const [i, setI] = useState(Math.max(0, docs.findIndex((d) => d.id === start)));
  const [said, setSaid] = useState<Record<string, string>>({});
  const [zoom, setZoom] = useState(1);
  const [turn, setTurn] = useState(0);
  const [verify, setVerify] = useState(true);
  const [url, setUrl] = useState<string | null>(null);
  const review = useDocReview(onDone);
  const d = list[i], status = said[d.id] ?? d.status, p = d.teacher ?? {};
  const go = useCallback((n: number) => setI((v) => (v + n + list.length) % list.length), [list.length]);
  useEffect(() => {
    let live = true;
    setUrl(null); setZoom(1); setTurn(0);
    fileUrl(d.file_key).then((u) => live && setUrl(u), () => live && setUrl(""));
    return () => { live = false; };
  }, [d.file_key]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => (e.key === "Escape" ? onClose() : e.key === "ArrowRight" ? go(1) : e.key === "ArrowLeft" && go(-1));
    addEventListener("keydown", on);
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", on); document.body.style.overflow = ""; };
  }, [go, onClose]);
  async function decide(yes: boolean) {
    if (!(await review([d.id], yes, verify))) return;
    const next: Record<string, string> = { ...said, [d.id]: yes ? "verified" : "rejected" };
    setSaid(next);
    const left = list.findIndex((x, n) => n !== i && (next[x.id] ?? x.status) === "pending");
    if (left >= 0) setI(left);
    else onClose();
  }
  const tool = "grid size-11 place-items-center rounded-full bg-white/12 text-white hover:bg-white/25 disabled:opacity-40";
  return (
    <div role="dialog" aria-modal="true" aria-label={DOC_LABEL[d.doc_type]?.[locale]} className="fixed inset-0 z-[90] grid grid-rows-[1fr_auto] bg-black/92 text-white lg:grid-cols-[1fr_22rem] lg:grid-rows-1">
      <div className="relative min-h-0 min-w-0">
        <div className="absolute inset-0 overflow-auto">
          {url === null ? <div className="grid h-full place-items-center"><Loader2 className="size-8 animate-spin" aria-hidden /></div>
            : url === "" ? <p className="grid h-full place-items-center">{bn ? "File-টা খোলা যাচ্ছে না" : "This file did not open"}</p>
            : isPdf(d.file_key) ? <iframe src={url} title="PDF" className="h-full w-full bg-white" />
            : <div className="grid min-h-full min-w-full place-items-center p-3" style={{ width: `${zoom * 100}%`, height: `${zoom * 100}%` }}><img src={url} alt={DOC_LABEL[d.doc_type]?.[locale]} style={{ rotate: `${turn * 90}deg` }} className="max-h-full max-w-full object-contain" onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 2))} /></div>}
        </div>
        <div className="absolute left-3 top-3 flex gap-2">
          <button type="button" className={tool} onClick={onClose} aria-label={bn ? "বন্ধ করুন" : "Close"}><X className="size-5" aria-hidden /></button>
          {!isPdf(d.file_key) && <>
            <button type="button" className={tool} disabled={zoom >= 4} onClick={() => setZoom((z) => z + 0.5)} aria-label={bn ? "বড় করুন" : "Zoom in"}><ZoomIn className="size-5" aria-hidden /></button>
            <button type="button" className={tool} disabled={zoom <= 1} onClick={() => setZoom((z) => z - 0.5)} aria-label={bn ? "ছোট করুন" : "Zoom out"}><ZoomOut className="size-5" aria-hidden /></button>
            <button type="button" className={tool} onClick={() => setTurn((v) => v + 1)} aria-label={bn ? "ঘোরান" : "Turn"}><RotateCw className="size-5" aria-hidden /></button>
          </>}
        </div>
        {list.length > 1 && <>
          <button type="button" className={cn(tool, "absolute left-3 top-1/2")} onClick={() => go(-1)} aria-label={bn ? "আগেরটা" : "Previous"}><ChevronLeft className="size-6" aria-hidden /></button>
          <button type="button" className={cn(tool, "absolute right-3 top-1/2")} onClick={() => go(1)} aria-label={bn ? "পরেরটা" : "Next"}><ChevronRight className="size-6" aria-hidden /></button>
        </>}
      </div>
      <aside className="grid max-h-[46dvh] content-start gap-3 overflow-y-auto bg-surface p-4 text-text lg:max-h-none lg:p-6">
        <div className="flex items-center justify-between gap-2">
          <b className="text-lg">{DOC_LABEL[d.doc_type]?.[locale] ?? d.doc_type}</b>
          <span className="tabular text-sm text-muted">{i + 1} / {list.length}</span>
        </div>
        <span className={cn("w-fit rounded-full px-2.5 py-1 text-xs font-bold", docState(status))}>{t.account.docStatus[status as keyof typeof t.account.docStatus]}</span>
        <p className="text-sm text-muted">{bn ? "Document-এর সাথে মিলিয়ে দেখুন" : "Compare with the document"}</p>
        <dl className="grid gap-2">
          {([[bn ? "নাম" : "Name", p.full_name], [bn ? "বিশ্ববিদ্যালয়" : "University", p.university], ["TSC ID", p.tsc_id && <Link key="l" to={href(`/admin/teachers/${p.tsc_id}`)} className="text-primary underline" onClick={onClose}>{p.tsc_id}</Link>], [bn ? "ফোন" : "Phone", p.phone]] as [string, React.ReactNode][]).map(([k, v]) => (
            <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-bold [overflow-wrap:anywhere]">{v || "-"}</dd></div>
          ))}
        </dl>
        {status !== "verified" && !["verified", "active"].includes(p.status) && (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-bold">
            <input type="checkbox" checked={verify} onChange={(e) => setVerify(e.target.checked)} className="size-5 accent-[var(--primary)]" />
            {bn ? "Approve করলে teacher-ও Verified হবেন" : "Approving also makes the teacher Verified"}
          </label>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button disabled={status === "verified"} onClick={() => decide(true)}><Check aria-hidden />Approve</Button>
          <Button variant="secondary" disabled={status === "rejected"} onClick={() => decide(false)}><X aria-hidden />{bn ? "ফেরত" : "Return"}</Button>
        </div>
      </aside>
    </div>
  );
}
