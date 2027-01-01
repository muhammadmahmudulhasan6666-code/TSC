import { Check, ChevronDown, FileUp, FileWarning, Loader2, MessageSquare, RotateCcw, Star, Trash2, Undo2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { fairPrice } from "../../workers/core/labels";
import { makePreview, notePreview, pageCount } from "~/lib/pdf-preview";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { privateFileUrl, uploadFile } from "~/lib/upload";
import { AdminPage, CsvButton, Person, Spinner, Stats, Tabs, act, rpc, useTab } from "~/components/admin/kit";
import { NoteThread } from "~/components/notes/thread";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "MyNotes: TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;
const TABS = ["review", "writer", "live", "closed", "payouts", "all"] as const;
type Tab = (typeof TABS)[number];
const KEEP: Record<Exclude<Tab, "payouts">, (n: R) => boolean> = {
  review: (n) => n.status === "pending_review" || (n.status === "live" && n.next && !n.stage),
  writer: (n) => n.stage === "changes" || n.stage === "offer",
  live: (n) => n.status === "live",
  closed: (n) => n.status === "rejected" || n.status === "takedown",
  all: () => true,
};
const MARKS: [string, string, string][] = [["content", "তথ্য ঠিক", "Correct"], ["clear", "বোঝা সহজ", "Clear"], ["scan", "পাতা পরিষ্কার", "Clean pages"], ["full", "পুরোটা আছে", "Complete"], ["price", "দাম মানানসই", "Fair price"]];
const READY: [string, string][] = [
  ["ছবি ঝাপসা", "কয়েকটা পাতা ঝাপসা বা ছায়া পড়েছে। CamScanner বা Google Drive-এর Scan দিয়ে দিনের আলোয় আবার scan করে একটা PDF বানিয়ে দিন।"],
  ["পুরোটা নেই", "PDF-এ সব পাতা আসেনি। পুরো নোটটা একটা PDF-এ যোগ করে আবার পাঠান।"],
  ["ভুল আছে", "কয়েক জায়গায় ভুল চোখে পড়েছে। ঠিক করে আবার পাঠান: "],
  ["ছোট", "নোটটা খুব ছোট। আরও উদাহরণ আর অনুশীলনী যোগ করলে student-দের কাজে লাগবে, দামও ভালো পাবেন।"],
  ["বিবরণ দিন", "নোটে কী কী আছে দুই-তিন লাইনে লিখে দিন, তাহলে কেনার আগে student বুঝতে পারবে।"],
];

/** The preview, made from the private file. */
async function previewOf(key: string): Promise<string> {
  const res = await fetch(`/api/file?key=${encodeURIComponent(key)}`);
  if (!res.ok) throw new Error("The PDF did not open");
  return (await makePreview(await res.arrayBuffer(), notePreview)).key;
}

function Pdf({ k }: { k: string | null }) {
  const { locale } = useLocale();
  const [url, setUrl] = useState<string | null>(null);
  const [bad, setBad] = useState(!k);
  useEffect(() => {
    if (!k) return;
    let live = true, made: string | null = null;
    privateFileUrl(k).then((u) => (live ? setUrl((made = u)) : URL.revokeObjectURL(u)), () => live && setBad(true));
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [k]);
  if (bad) return <p className="grid min-h-40 place-items-center gap-2 rounded-2xl bg-gold-soft p-6 text-center font-bold text-gold"><FileWarning className="mx-auto size-8" aria-hidden />{locale === "bn" ? "এই নোটের PDF নেই বা খোলা যাচ্ছে না" : "This note has no PDF, or it does not open"}</p>;
  if (!url) return <div className="grid h-[70svh] place-items-center rounded-2xl bg-text/5"><Loader2 className="size-8 animate-spin text-primary" aria-hidden /></div>;
  return (
    <div className="grid gap-2">
      <iframe src={url} title="PDF" className="h-[70svh] w-full rounded-2xl bg-white ring-1 ring-border" />
      <a href={url} target="_blank" rel="noreferrer" className="justify-self-start font-bold text-primary hover:underline">{locale === "bn" ? "নতুন tab-এ পুরোটা খুলুন" : "Open in a new tab"}</a>
    </div>
  );
}

/** One note: read it, mark it, agree on a price, answer the writer. */
function Desk({ n, share, reload }: { n: R; share: number; reload: () => void }) {
  const { t, locale } = useLocale();
  const bn = locale === "bn", ad = n.advice as R | null, next = n.next as R | null, key = next?.full_key ?? n.full_key;
  const [price, setPrice] = useState(String(ad?.price_bdt ?? n.asked));
  const [text, setText] = useState<string>(ad?.body ?? "");
  const [marks, setMarks] = useState<R>(n.quality ?? ad?.quality ?? {});
  const [busy, setBusy] = useState(false);
  const at = Math.round((Number(price) || 0) / 10) * 10, pages = next?.pages ?? n.pages, fair = pages ? fairPrice(pages) : null, now = at === n.asked && n.terms_at, waits = KEEP.review(n);
  const step = async (_do: string, extra: R = {}) => {
    setBusy(true);
    const ok = await act(async () => {
      // Buyers look before they buy: a paid note never goes on the shelf without its preview.
      if (_do === "live" && at > 0 && key && (next?.full_key ? !next.preview_url : !n.preview_url)) await rpc("admin_note_step", { _id: n.id, _do: "preview", _key: await previewOf(key) });
      await rpc("admin_note_step", { _id: n.id, _do, _text: text.trim() || null, _p: Object.keys(marks).length ? { quality: marks } : null, ...extra });
    }, t.admin.done);
    setBusy(false);
    if (ok) reload();
  };
  const made = !!(next ?? n).raw_key;
  const digital = async (file: File) => {
    setBusy(true);
    const ok = await act(async () => {
      const pages = await pageCount(await file.arrayBuffer());
      await rpc("admin_note_step", { _id: n.id, _do: "digital", _key: (await uploadFile("note", file)).key, _pages: pages });
    }, t.admin.done);
    setBusy(false);
    if (ok) reload();
  };
  const need = !text.trim();
  return (
    <div className="grid gap-5 border-t border-border pt-4 xl:grid-cols-[1.25fr_1fr] [&>*]:min-w-0">
      <Pdf key={key} k={key} />
      <div className="grid content-start gap-4">
        {!!(next ?? n).digital && (
          <div className="grid gap-2 rounded-2xl bg-gold-soft p-4">
            <p><b>{bn ? "লেখক চান TSC নোটটা digital করে দিক" : "The writer asks TSC to make this digital"}</b><span className="block text-sm">{made ? (bn ? "Digital version বসানো আছে। Live চাপলে লেখকের কাছে সম্মতির জন্য যাবে।" : "The digital version is in place. Publishing asks the writer first.") : bn ? "নতুন PDF বানিয়ে এখানে দিন, তারপর live করা যাবে।" : "Upload the new PDF here, then it can go live."}</span></p>
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 justify-self-start rounded-full bg-primary px-5 font-bold text-white focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2"><input type="file" accept="application/pdf" className="sr-only" disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; if (file) void digital(file); }} /><FileUp className="size-5" aria-hidden />{made ? (bn ? "অন্য PDF দিন" : "Replace the PDF") : bn ? "Digital PDF দিন" : "Upload the digital PDF"}</label>
          </div>
        )}
        {ad && <p className="rounded-2xl bg-brand-soft p-3 text-brand"><b className="block">{bn ? "Claude-এর পরামর্শ" : "Claude's advice"}</b>{ad.why}</p>}
        {next && <p className="rounded-2xl bg-gold-soft p-3 text-gold">{bn ? "লেখক live নোটের নতুন version পাঠিয়েছেন। আপনি রাজি না হওয়া পর্যন্ত আগেরটাই থাকবে।" : "The writer sent a new version. The earlier one stays until you accept this."}{next.title !== n.title && <b className="block">{next.title}</b>}</p>}
        {(next?.description ?? n.description) && <p className="max-h-40 overflow-y-auto whitespace-pre-line text-muted [overflow-wrap:anywhere]">{next?.description ?? n.description}</p>}
        <div className="grid gap-1.5">
          <b>{bn ? "মান" : "Quality"}</b>
          {MARKS.map(([k, b, e]) => (
            <div key={k} className="flex items-center justify-between gap-2">
              <span>{bn ? b : e}</span>
              <span className="flex">{[1, 2, 3, 4, 5].map((v) => <button key={v} type="button" aria-label={`${bn ? b : e} ${v}`} aria-pressed={marks[k] === v} onClick={() => setMarks({ ...marks, [k]: v })} className="grid size-9 place-items-center"><Star className={cn("size-5", v <= (marks[k] ?? 0) ? "fill-gold text-gold" : "text-border-strong")} aria-hidden /></button>)}</span>
            </div>
          ))}
        </div>
        <label className="grid gap-1.5">
          <b>{bn ? "দাম" : "Price"}</b>
          <span className="flex items-center gap-3"><input type="number" min={0} max={5000} step={10} value={price} onChange={(e) => setPrice(e.target.value)} className="tabular h-12 w-32 rounded-[14px] border border-border-strong bg-surface px-3 text-xl font-bold focus:border-primary focus:outline-none" />
            <span className="text-sm text-muted">{bn ? `লেখক চেয়েছেন ${formatTaka(n.asked, locale)}` : `Writer asks ${formatTaka(n.asked, locale)}`}{fair && <span className="block">{bn ? `${formatNumber(pages, locale)} পাতার জন্য মানানসই ${formatTaka(fair[0], locale)}–${formatTaka(fair[1], locale)}` : `Fair for ${pages} pages: ${formatTaka(fair[0], locale)}–${formatTaka(fair[1], locale)}`}</span>}</span></span>
          <span className="text-sm">{at ? (bn ? `প্রতি বিক্রিতে লেখক পাবেন ${formatTaka(Math.round((at * share) / 100), locale)}, TSC ${formatTaka(at - Math.round((at * share) / 100), locale)}` : `Per sale: writer ${formatTaka(Math.round((at * share) / 100), locale)}, TSC ${formatTaka(at - Math.round((at * share) / 100), locale)}`) : bn ? "সবাই free পড়বে" : "Free for everyone"}</span>
        </label>
        <div className="grid gap-2">
          <b>{bn ? "লেখককে যা লিখবেন" : "Your words to the writer"}</b>
          <div className="flex flex-wrap gap-1.5">{READY.map(([k, v]) => <button key={k} type="button" onClick={() => setText((c) => (c.trim() ? `${c.trim()}\n${v}` : v))} className="min-h-9 rounded-full border border-border-strong px-3 text-sm font-bold text-muted hover:border-primary hover:text-text">{k}</button>)}</div>
          <textarea rows={5} maxLength={1500} value={text} onChange={(e) => setText(e.target.value)} aria-label={bn ? "লেখককে যা লিখবেন" : "Message"} className="w-full rounded-[14px] border border-border-strong bg-surface p-3 focus:border-primary focus:outline-none" />
        </div>
        <div className="flex flex-wrap gap-2">
          {(waits || n.status !== "live") && <Button disabled={busy || !key} onClick={() => step("live", { _price: at })}>{busy ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}{now ? (bn ? "Live করুন" : "Publish") : bn ? `${formatTaka(at, locale)} প্রস্তাব পাঠান` : `Offer ${formatTaka(at, locale)}`}</Button>}
          <Button variant="secondary" disabled={busy || need} onClick={() => step("changes")}><Undo2 aria-hidden />{bn ? "ঠিক করতে পাঠান" : "Ask for changes"}</Button>
          <Button variant="secondary" disabled={busy || need} onClick={() => step("message")}><MessageSquare aria-hidden />{bn ? "শুধু বার্তা" : "Only a message"}</Button>
          {(n.status === "pending_review" || n.status === "draft" || next) && <Button variant="ghost" disabled={busy || need} onClick={() => window.confirm(t.admin.confirm) && step("reject")}><X aria-hidden />{bn ? "নেওয়া হবে না" : "Turn down"}</Button>}
          {n.status === "live" && <Button variant="ghost" disabled={busy || need} onClick={() => window.confirm(t.admin.confirm) && step("takedown")}><Trash2 aria-hidden />{bn ? "সরিয়ে ফেলুন" : "Take down"}</Button>}
          {n.status === "live" && <Button variant={n.featured ? "primary" : "ghost"} disabled={busy} onClick={() => step("feature")}><Star aria-hidden />{t.admin.featured}</Button>}
          {KEEP.closed(n) && <Button variant="ghost" disabled={busy} onClick={() => step("reopen")}><RotateCcw aria-hidden />{bn ? "আবার যাচাইয়ে আনুন" : "Review again"}</Button>}
        </div>
        {!now && (waits || n.status !== "live") && <p className="text-sm text-muted">{n.terms_at ? (bn ? "দাম বদলেছেন, তাই লেখক রাজি হলে তবেই live হবে।" : "The price differs, so it goes live when the writer agrees.") : bn ? "লেখক এখনো নতুন চুক্তিতে হ্যাঁ বলেননি। তিনি রাজি হলেই নিজে থেকে live হবে।" : "The writer has not accepted the agreement yet. It goes live by itself when they do."}</p>}
        <NoteThread steps={n.thread} />
      </div>
    </div>
  );
}

export default function AdminMyNotes() {
  const { t, href, locale } = useLocale();
  const x = t.admin, m = t.mod, bn = locale === "bn";
  const [d, setD] = useState<R | null>(null);
  const [tab, setTab] = useTab(TABS, "review");
  const [open, setOpen] = useState<string | null>(null);
  const load = useCallback(() => rpc<R>("admin_notes_overview").then(setD), []);
  useEffect(() => void load(), [load]);
  if (!d) return <AdminPage title={x.sections.mynotes}><Spinner /></AdminPage>;
  const count = (k: keyof typeof KEEP) => d.notes.filter(KEEP[k]).length as number, notes: R[] = tab === "payouts" ? [] : d.notes.filter(KEEP[tab]), payouts: R[] = d.payouts;
  const state = (n: R) => (KEEP.review(n) ? [bn ? (n.stage === "counter" ? "লেখক দাম জানিয়েছেন" : n.next ? "নতুন version যাচাই" : "আপনার যাচাই বাকি") : n.stage === "counter" ? "Writer named a price" : "Waiting for you", "bg-gold-soft text-gold"] : n.stage === "offer" ? [bn ? "লেখকের উত্তরের অপেক্ষা" : "Writer to answer", "bg-text/6 text-muted"] : n.stage === "changes" ? [bn ? "লেখক ঠিক করছেন" : "Writer is fixing it", "bg-text/6 text-muted"] : n.stage === "withdrawn" ? [bn ? "লেখক তুলে নিয়েছেন" : "Withdrawn", "bg-text/6 text-muted"] : [m.noteStatus[n.status as keyof typeof m.noteStatus], n.status === "live" ? "bg-brand-soft text-brand" : "bg-danger/10 text-danger"]);
  return (
    <AdminPage title={x.sections.mynotes} actions={<CsvButton name="tsc-notes" rows={d.notes.map(({ seller, thread: _t, advice: _a, next: _n, quality: _q, ...n }: R) => ({ ...n, seller: seller?.tsc_id }))} />}>
      <Stats items={[[bn ? "মোট বিক্রি" : "Sales", formatTaka(d.sales_total, locale)], [bn ? "TSC-র ভাগ" : "TSC share", formatTaka(d.platform_total, locale)], [bn ? "Live নোট" : "Live notes", formatNumber(count("live"), locale)], [bn ? "আপনার অপেক্ষায়" : "Waiting for you", formatNumber(count("review"), locale), count("review") > 0]]} />
      <Tabs value={tab} onChange={(k) => (setTab(k), setOpen(null))} items={[["review", bn ? "আপনার যাচাই" : "To review", count("review")], ["writer", bn ? "লেখকের কাছে" : "With the writer", count("writer")], ["live", "Live", count("live")], ["closed", bn ? "বন্ধ" : "Closed", count("closed")], ["payouts", m.payout, payouts.filter((p) => p.status === "requested").length], ["all", x.all, d.notes.length]]} />
      {tab !== "payouts" ? (
        <div className="grid grid-cols-1 gap-3">
          {notes.map((n) => {
            const [label, tone] = state(n), on = open === n.id;
            return (
              <Card key={n.id} className={cn("min-w-0", on && "ring-2 ring-primary/40")}>
                <CardBody className="grid gap-4">
                  <button type="button" aria-expanded={on} onClick={() => setOpen(on ? null : n.id)} className="flex w-full items-start gap-3 text-left">
                    <span className="grid min-w-0 flex-1 gap-1">
                      <span className="flex flex-wrap items-center gap-2"><b className="text-lg [overflow-wrap:anywhere]">{n.title}</b><span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", tone)}>{label}</span></span>
                      <span className="text-sm text-muted">{[n.code, n.subject, n.class_level, n.pages && `${formatNumber(n.pages, locale)} ${m.pages}`, formatTaka(n.asked, locale), `${formatNumber(n.sales_count, locale)} ${m.sold}`, `${formatNumber(n.view_count ?? 0, locale)} ${bn ? "বার দেখা" : "views"}`, n.rating_avg && `${formatNumber(Number(n.rating_avg), locale)}/5`, formatDate(n.created_at, locale, { dateStyle: "medium" })].filter(Boolean).join(" · ")}</span>
                    </span>
                    <ChevronDown className={cn("mt-1 size-6 shrink-0 text-muted transition-transform", on && "rotate-180")} aria-hidden />
                  </button>
                  <p className="flex flex-wrap items-center gap-x-4 text-sm"><Person p={n.seller} />{n.status === "live" && <Link to={href(`/mynotes/${n.code}`)} className="font-bold text-primary hover:underline">{bn ? "Site-এ দেখুন" : "See on the site"}</Link>}</p>
                  {n.rejection_reason && <p className="text-sm text-danger">{n.rejection_reason}</p>}
                  {on && <Desk n={n} share={(n.next ?? n).digital ? d.digital_pct : d.share_pct} reload={() => (setOpen(null), load())} />}
                </CardBody>
              </Card>
            );
          })}
          {!notes.length && <Card><CardBody className="py-10 text-center text-muted">{x.nothing}</CardBody></Card>}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {payouts.map((p) => (
            <Card key={p.id}>
              <CardBody className="grid gap-2">
                <div className="flex justify-between gap-2"><Person p={p.seller} /><span className="tabular text-xl font-bold">{formatTaka(p.amount_bdt, locale)}</span></div>
                <p className="text-sm text-muted">{p.method} · {p.recipient_number} · {bn ? "জমা আছে" : "balance"} {formatTaka(p.balance, locale)} · {formatDate(p.created_at, locale, { dateStyle: "medium" })}</p>
                <span className={cn("text-sm font-bold", p.status === "paid" ? "text-brand" : p.status === "rejected" ? "text-danger" : "text-gold")}>{p.status === "paid" ? (bn ? "পাঠানো হয়েছে" : "Paid") : p.status === "rejected" ? (bn ? "বাতিল" : "Rejected") : bn ? "পাঠানো বাকি" : "To send"}{p.admin_trx_id && ` · ${p.admin_trx_id}`}</span>
                {p.status === "requested" && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => { const trx = window.prompt("bKash TrxID")?.trim(); if (trx) act(() => rpc("admin_process_payout", { _id: p.id, _paid: true, _trx: trx }), x.done).then(load); }}><Check aria-hidden />{bn ? "টাকা পাঠিয়েছি" : "I sent it"}</Button>
                    <Button size="sm" variant="secondary" onClick={() => { const why = window.prompt(x.suspendReason)?.trim(); if (why) act(() => rpc("admin_process_payout", { _id: p.id, _paid: false, _note: why }), x.done).then(load); }}><X aria-hidden />{bn ? "বাতিল" : "Reject"}</Button>
                  </div>
                )}
              </CardBody>
            </Card>
          ))}
          {!payouts.length && <Card><CardBody className="py-10 text-center text-muted">{x.nothing}</CardBody></Card>}
        </div>
      )}
    </AdminPage>
  );
}
