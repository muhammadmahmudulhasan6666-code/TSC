import { Check, FileText, FileUp, Loader2, MessageSquare, Pencil, Plus, Send, Trash2, Wallet, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router";
import { MyNotesLogo } from "~/components/site/brand";
import { fairPrice } from "../../workers/core/labels";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { SUBJECTS } from "~/data/education";
import { useRequireAuth } from "~/lib/auth";
import { findContact } from "~/lib/contact-guard";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { rpc } from "~/lib/backend";
import { privateFileUrl, uploadFile } from "~/lib/upload";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";
import { FormError, TextField } from "~/components/auth/parts";
import { Field, useOptions } from "~/components/posts/requirement-steps";
import { Reveal } from "~/components/fx/reveal";
import { NoteThread } from "~/components/notes/thread";

export const meta = () => [{ title: "Sell notes | TSC" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;
const blank = { id: "", title: "", description: "", item_type: "note", subject: "", class_level: "", pages: "", price_bdt: "100", full_key: "", message: "", digital: false };

/** What a writer says yes to, every time a note is sent or a price agreed. */
function Agree({ on, set }: { on: boolean; set: (v: boolean) => void }) {
  const { t, href, locale } = useLocale();
  return (
    <label className="flex items-start gap-3 text-sm font-medium">
      <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--color-primary)]" checked={on} onChange={(e) => set(e.target.checked)} />
      <span>{t.mod.ownWork} <Link to={href("/terms")} target="_blank" className="font-bold text-primary underline">{locale === "bn" ? "লেখকের চুক্তি (নিয়মাবলির ৭ নম্বর)" : "The writer agreement (Terms, section 7)"}</Link> {locale === "bn" ? "পড়েছি, রাজি আছি।" : "is read and accepted."}</span>
    </label>
  );
}

/** One note of the writer: where it stands, TSC's offer, and the whole conversation. */
function MyNote({ n, share, open, edit, reload }: { n: R; share: number; open: boolean; edit: () => void; reload: () => void }) {
  const { t, href, locale } = useLocale();
  const x = t.mod, bn = locale === "bn";
  const [agree, setAgree] = useState(false);
  const [price, setPrice] = useState(String(n.offer_bdt ?? n.price_bdt));
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const say = async (_do: string, extra: R = {}) => {
    if (findContact(text)) return void toast.error(t.account.errContact);
    setBusy(true);
    const { error } = await rpc("note_reply", { _note: n.id, _do, _text: text.trim() || null, ...extra });
    setBusy(false);
    if (error) return void toast.error(t.auth.genericError);
    toast.success(bn ? "TSC জেনে গেছে" : "TSC has it");
    setText("");
    reload();
  };
  const [label, tone] = n.stage === "offer" ? [bn ? "TSC দাম প্রস্তাব করেছে" : "TSC made an offer", "bg-gold-soft text-gold"] : n.stage === "changes" ? [bn ? "একটু ঠিক করতে হবে" : "Needs a fix", "bg-gold-soft text-gold"] : n.stage === "counter" ? [bn ? "আপনার দাম TSC দেখছে" : "TSC is looking at your price", "bg-text/6 text-muted"] : n.next ? [bn ? "Live, নতুন version যাচাই হচ্ছে" : "Live, new version in review", "bg-brand-soft text-brand"] : n.stage === "withdrawn" ? [bn ? "আপনি তুলে নিয়েছেন" : "Withdrawn by you", "bg-text/6 text-muted"]
    : [x.noteStatus[n.status as keyof typeof x.noteStatus], n.status === "live" ? "bg-brand-soft text-brand" : n.status === "rejected" || n.status === "takedown" ? "bg-danger/10 text-danger" : "bg-gold-soft text-gold"];
  const get = (v: number) => formatTaka(Math.round((v * share) / 100), locale);
  return (
    <Card className={cn(open && "ring-2 ring-primary/40")}>
      <CardBody className="grid gap-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          {n.status === "live" ? <Link to={href(`/mynotes/${n.code}`)} className="min-w-0 text-lg font-bold hover:underline">{n.title}</Link> : <b className="min-w-0 text-lg [overflow-wrap:anywhere]">{n.title}</b>}
          <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", tone)}>{label}</span>
        </div>
        <p className="text-sm text-muted">{n.code} · {n.price_bdt ? formatTaka(n.price_bdt, locale) : "Free"} · {formatNumber(n.sales_count, locale)} {x.sold} · {formatNumber(n.view_count ?? 0, locale)} {bn ? "বার দেখা হয়েছে" : "views"}</p>
        {n.rejection_reason && ["rejected", "takedown"].includes(n.status) && <p className="text-danger">{n.rejection_reason}</p>}
        {n.stage === "offer" && (
          <div className="grid gap-3 rounded-2xl bg-gold-soft p-4">
            {n.digital_key && <Button variant="secondary" className="justify-self-start" onClick={() => privateFileUrl(n.digital_key).then((u) => window.open(u, "_blank"), () => toast.error(t.auth.genericError))}><FileText aria-hidden />{bn ? "আগে digital version-টা দেখুন" : "See the digital version first"}</Button>}
            <p className="text-lg"><b>{bn ? `TSC-র প্রস্তাব ${formatTaka(n.offer_bdt, locale)}` : `TSC offers ${formatTaka(n.offer_bdt, locale)}`}</b><span className="block text-base">{bn ? `প্রতি বিক্রিতে আপনি পাবেন ${get(n.offer_bdt)}। রাজি হলে নোট সাথে সাথে live হবে।` : `You get ${get(n.offer_bdt)} per sale. Say yes and the note goes live at once.`}</span></p>
            <Agree on={agree} set={setAgree} />
            <div className="flex flex-wrap items-center gap-2">
              <Button disabled={busy || !agree} onClick={() => say("accept", { _terms: true })}><Check aria-hidden />{bn ? "রাজি, live করুন" : "Yes, publish"}</Button>
              <input type="number" min={0} max={5000} step={10} value={price} onChange={(e) => setPrice(e.target.value)} aria-label={bn ? "আপনার দাম" : "Your price"} className="tabular h-11 w-28 rounded-[14px] border border-border-strong bg-surface px-3 font-bold" />
              <Button variant="secondary" disabled={busy || !agree || Number(price) === n.offer_bdt || price === ""} onClick={() => say("counter", { _price: Number(price), _terms: true })}>{bn ? "এই দাম চাই" : "I want this price"}</Button>
            </div>
          </div>
        )}
        <NoteThread steps={n.thread} />
        <div className="flex flex-wrap gap-2">
          <input value={text} maxLength={1500} onChange={(e) => setText(e.target.value)} placeholder={bn ? "TSC-কে কিছু লিখুন" : "Write to TSC"} aria-label={bn ? "TSC-কে কিছু লিখুন" : "Write to TSC"} className="h-11 min-w-0 flex-1 basis-52 rounded-[14px] border border-border-strong bg-surface/80 px-3 focus:border-primary focus:outline-none" />
          <Button size="sm" variant="secondary" disabled={busy || !text.trim()} onClick={() => say("message")}><MessageSquare aria-hidden />{bn ? "পাঠান" : "Send"}</Button>
          <Button size="sm" variant={n.stage === "changes" ? "primary" : "ghost"} onClick={edit}><Pencil aria-hidden />{n.stage === "changes" ? (bn ? "ঠিক করে আবার পাঠান" : "Fix and send again") : bn ? "বদলান" : "Edit"}</Button>
          {n.status !== "takedown" && <Button size="sm" variant="ghost" disabled={busy} onClick={() => window.confirm(bn ? "নোটটা MyNotes থেকে তুলে নেবেন? যাঁরা কিনেছেন তাঁদের library-তে থাকবে।" : "Withdraw this note? Buyers keep it in their library.") && say("withdraw")}><Trash2 aria-hidden />{bn ? "তুলে নিন" : "Withdraw"}</Button>}
        </div>
      </CardBody>
    </Card>
  );
}

export default function MySelling() {
  const { t, href, locale } = useLocale();
  const x = t.mod;
  const L = useOptions();
  const { me } = useRequireAuth();
  const [d, setD] = useState<R | null>(null);
  const [mine, setMine] = useState<R[]>([]);
  const [sp] = useSearchParams();
  const bn = locale === "bn", want = sp.get("note");
  const [f, setF] = useState<R | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [number, setNumber] = useState("");
  const [own, setOwn] = useState(false);
  const pdfRef = useRef<HTMLInputElement>(null);
  const load = useCallback(() => Promise.all([rpc("seller_dashboard"), rpc("my_notes")]).then(([a, b]) => { setMine((b.data as R[]) ?? []); setD(a.data as R); }), []);
  useEffect(() => {
    if (me) load();
  }, [me, load]);

  async function pdf(file: File) {
    setBusy(true);
    try {
      const r = await uploadFile("note", file);
      setF((c) => ({ ...c, full_key: r.key }));
    } catch {
      toast.error(t.account.errUpload);
    } finally {
      setBusy(false);
    }
  }
  async function submit() {
    if (!f?.title.trim() || !(Number(f.price_bdt) >= 0)) return setError(x.noteTitle);
    if (!f.full_key && !f.has_file) return setError(x.pdf);
    if (findContact(`${f.title} ${f.description}`)) return setError(t.account.errContact);
    setBusy(true);
    setError(null);
    const { error: e } = await rpc("submit_note", { _p: { ...f, terms: own } });
    setBusy(false);
    if (e) return setError(e.code === "TS422" ? t.account.errContact : t.auth.genericError);
    toast.success(x.storySent);
    setF(null);
    setOwn(false);
    load();
  }

  if (!d) return <div className="grid min-h-[60svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;

  const pct = f?.digital ? d.digital_pct : d.share_pct, free = d.balance - d.pending_payout;
  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="flex items-center gap-3 text-3xl sm:text-4xl"><MyNotesLogo size={48} />{x.sellTitle}</h1>
        <p className="mt-2 text-muted">
          {x.sellSubtitle} <b className="text-text">{formatNumber(d.share_pct, locale)}%</b>
        </p>
      </Reveal>
      <dl className="grid grid-cols-3 gap-3">
        {(
          [
            [x.earned, d.earned],
            [x.balance, d.balance - d.pending_payout],
            [x.pendingPayout, d.pending_payout],
          ] as const
        ).map(([k, v]) => (
          <div key={k} className="glass rounded-[20px] p-3 sm:p-4">
            <dd className="tabular text-xl font-bold sm:text-2xl">{formatTaka(v, locale)}</dd>
            <dt className="text-xs text-muted sm:text-sm">{k}</dt>
          </div>
        ))}
      </dl>

      {f ? (
        <Card tint="violet">
          <CardBody className="grid gap-5">
            <TextField label={x.noteTitle} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={160} />
            <Field label={x.noteDesc}>
              <textarea rows={4} maxLength={3000} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} className="w-full rounded-[14px] border border-border-strong bg-surface/80 p-3" />
            </Field>
            <Field label={x.itemType}>
              <Chips options={L(x.itemTypes)} value={f.item_type} onChange={(v) => setF({ ...f, item_type: v ?? "note" })} />
            </Field>
            <Field label={x.subject}>
              <Chips options={L(SUBJECTS)} value={f.subject || undefined} onChange={(v) => setF({ ...f, subject: v ?? "" })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <TextField label={x.classLevel} value={f.class_level} onChange={(e) => setF({ ...f, class_level: e.target.value })} placeholder="HSC / O Level" />
              <TextField label={x.pages} type="number" value={f.pages} onChange={(e) => setF({ ...f, pages: e.target.value })} />
              <TextField label={x.price} type="number" min={0} step={10} value={f.price_bdt} onChange={(e) => setF({ ...f, price_bdt: e.target.value })} />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <input ref={pdfRef} type="file" accept="application/pdf" hidden onChange={(e) => e.target.files?.[0] && pdf(e.target.files[0])} />
              <Button variant="secondary" disabled={busy} onClick={() => pdfRef.current?.click()}>
                <FileUp aria-hidden />
                {x.uploadPdf}
              </Button>
              {!f.full_key && f.has_file && <span className="text-sm text-muted">{bn ? "আগের PDF-টাই থাকবে, বদলাতে চাইলে নতুন দিন" : "The earlier PDF stays unless you add a new one"}</span>}
              {f.full_key && <span className="text-sm font-bold text-brand">{x.pdfReady}</span>}
            </div>
            <fieldset className="grid gap-2"><legend className="mb-2 font-bold">{bn ? "কীভাবে প্রকাশ হবে" : "How it is published"}</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {([[false, bn ? "যেমন আছে তেমন" : "Just as it is", bn ? "আপনার PDF-ই থাকবে। পাতা পরিষ্কার হলে এটাই ভালো।" : "Your own PDF. Best when the pages are clean.", d.share_pct], [true, bn ? "TSC digital করে দেবে" : "TSC makes it digital", bn ? "আমরা টাইপ করে, চিত্র আর সূত্র সাজিয়ে নতুন PDF বানাব। আপনি দেখে রাজি হলে live হবে।" : "We type it, set the figures and formulas, and make a new PDF. It goes live when you agree.", d.digital_pct]] as const).map(([v, name, body, k]) => (
                  <button key={String(v)} type="button" role="radio" aria-checked={!!f.digital === v} onClick={() => setF({ ...f, digital: v })} className={cn("rounded-[20px] border-2 bg-surface/90 p-4 text-left", !!f.digital === v ? "border-primary" : "border-border hover:border-primary/50")}><b className="block text-lg">{name}</b><span className="block text-sm text-muted">{body}</span><b className="mt-1 block text-brand">{bn ? `প্রতি বিক্রিতে আপনার ${formatNumber(k, locale)}%` : `You get ${k}% of every sale`}</b></button>
                ))}
              </div></fieldset>
            {Number(f.pages) > 0 && <p className="rounded-2xl bg-brand-soft p-3 text-brand">{bn ? `${formatNumber(Number(f.pages), locale)} পাতার নোট সাধারণত ${formatTaka(fairPrice(Number(f.pages))[0], locale)} থেকে ${formatTaka(fairPrice(Number(f.pages))[1], locale)}-তে ভালো চলে। ` : `Notes of ${f.pages} pages usually do well at ${formatTaka(fairPrice(Number(f.pages))[0], locale)} to ${formatTaka(fairPrice(Number(f.pages))[1], locale)}. `}{Number(f.price_bdt) > 0 ? (bn ? `এই দামে প্রতি বিক্রিতে আপনি পাবেন ${formatTaka(Math.round((Number(f.price_bdt) * pct) / 100), locale)}।` : `At this price you get ${formatTaka(Math.round((Number(f.price_bdt) * pct) / 100), locale)} per sale.`) : bn ? "দাম ৳০ রাখলে সবাই free পড়বে।" : "At ৳0 everyone reads it for free."}</p>}
            {f.id && <TextField label={bn ? "কী কী বদলেছেন (ঐচ্ছিক)" : "What did you change? (optional)"} value={f.message} maxLength={500} onChange={(e) => setF({ ...f, message: e.target.value })} />}
            <Agree on={own} set={setOwn} />
            <FormError>{error}</FormError>
            <div className="flex gap-2">
              <Button variant="ghost" aria-label={locale === "bn" ? "বন্ধ করুন" : "Close"} onClick={() => setF(null)}><X aria-hidden /></Button>
              <Button className="flex-1" onClick={submit} disabled={busy || !own}>
                {busy ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
                {x.submitNote}
              </Button>
            </div>
          </CardBody>
        </Card>
      ) : (
        <Button className="justify-self-start" onClick={() => setF({ ...blank })}>
          <Plus aria-hidden />
          {x.newNote}
        </Button>
      )}

      {[...mine].sort((a, b) => Number(b.code === want) - Number(a.code === want) || Number(["offer", "changes"].includes(b.stage)) - Number(["offer", "changes"].includes(a.stage))).map((n) => (
        <MyNote key={`${n.id}-${n.thread.length}`} n={n} share={n.digital ? d.digital_pct : d.share_pct} open={n.code === want} reload={load} edit={() => { setF({ ...blank, ...n, description: n.description ?? "", subject: n.subject ?? "", class_level: n.class_level ?? "", pages: n.pages ?? "", price_bdt: String(n.price_bdt), full_key: "" }); setOwn(false); scrollTo({ top: 0, behavior: "smooth" }); }} />
      ))}

      <Card tint="mint">
        <CardBody className="grid gap-3">
          <h2 className="flex items-center gap-2 text-xl">
            <Wallet className="size-5" aria-hidden />
            {x.payout}
          </h2>
          <p className="text-muted">{d.payout_from > 1 ? (bn ? `${formatTaka(d.payout_from, locale)} জমলে তুলতে পারবেন, সাধারণত ৩ কার্যদিবসে bKash-এ পৌঁছায়। পাঠানোর খরচ TSC দেয়।` : `You can take money out from ${formatTaka(d.payout_from, locale)}. It usually reaches your bKash in 3 working days, and TSC pays the sending cost.`) : bn ? "এখন আপনার কোনো নোট বা course বিক্রিতে নেই, তাই যত জমা আছে সবটাই তুলতে পারবেন।" : "Nothing of yours is on sale now, so you can take out all that is there."}</p>
          {free > 0 && free < d.payout_from && <div className="grid gap-1.5"><div className="h-2.5 overflow-hidden rounded-full bg-text/10"><div className="h-full rounded-full bg-brand" style={{ width: `${(free / d.payout_from) * 100}%` }} /></div><p className="text-sm font-bold text-brand">{bn ? `আর ${formatTaka(d.payout_from - free, locale)} হলেই তুলতে পারবেন` : `${formatTaka(d.payout_from - free, locale)} to go`}</p></div>}
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label={x.payoutAmount} type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <TextField label={x.payoutNumber} inputMode="tel" value={number} onChange={(e) => setNumber(e.target.value)} />
          </div>
          <Button
            className="justify-self-start"
            disabled={!amount || !number || free < d.payout_from || Number(amount) < d.payout_from || Number(amount) > free}
            onClick={() =>
              rpc("request_payout", { _amount: Number(amount), _method: "bkash", _number: number })
                .then(({ error: e }) => {
                  if (e) toast.error(e.message);
                  else {
                    toast.success(x.payoutSent);
                    setAmount("");
                    load();
                  }
                })
            }
          >
            {x.payout}
          </Button>
          {d.ledger.length > 0 && (
            <ul className="mt-2 grid gap-1.5 text-sm">
              {d.ledger.map((l: R, i: number) => (
                <li key={i} className="flex justify-between gap-2 rounded-xl bg-surface/70 px-3 py-2">
                  <span>
                    {l.entry_type} · {l.note} · {formatDate(l.created_at, locale, { dateStyle: "medium" })}
                  </span>
                  <span className={cn("tabular font-bold", l.amount_bdt < 0 ? "text-danger" : "text-brand")}>{formatTaka(l.amount_bdt, locale)}</span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
