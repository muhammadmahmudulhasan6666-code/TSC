import { FileUp, Loader2, Plus, Send, Wallet } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { toast } from "sonner";
import { useLocale } from "~/i18n";
import { SUBJECTS } from "~/data/education";
import { useRequireAuth } from "~/lib/auth";
import { findContact } from "~/lib/contact-guard";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { uploadFile } from "~/lib/upload";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Chips } from "~/components/ui/chips";
import { FormError, TextField } from "~/components/auth/parts";
import { Field, useOptions } from "~/components/posts/requirement-steps";
import { Reveal } from "~/components/fx/reveal";

export const meta = () => [{ title: "Sell notes — TSC" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;
const blank = { id: "", title: "", description: "", item_type: "note", subject: "", class_level: "", pages: "", price_bdt: "100", full_key: "" };

export default function MySelling() {
  const { t, href, locale } = useLocale();
  const x = t.mod;
  const L = useOptions();
  const { me } = useRequireAuth();
  const [d, setD] = useState<R | null>(null);
  const [f, setF] = useState<R | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [amount, setAmount] = useState("");
  const [number, setNumber] = useState("");
  const [own, setOwn] = useState(false);
  const pdfRef = useRef<HTMLInputElement>(null);
  const load = useCallback(() => supabase().rpc("seller_dashboard").then(({ data }) => setD(data as R)), []);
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
    if (!f.id && !f.full_key) return setError(x.pdf);
    if (findContact(`${f.title} ${f.description}`)) return setError(t.account.errContact);
    setBusy(true);
    setError(null);
    const { error: e } = await supabase().rpc("submit_note", { _p: f });
    setBusy(false);
    if (e) return setError(e.code === "TS422" ? t.account.errContact : t.auth.genericError);
    toast.success(x.storySent);
    setF(null);
    setOwn(false);
    load();
  }

  if (!d) return <div className="grid min-h-[60svh] place-items-center text-primary"><Loader2 className="size-8 animate-spin" aria-hidden /></div>;

  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      <Reveal from="blur">
        <h1 className="text-3xl sm:text-4xl">{x.sellTitle}</h1>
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
              {f.full_key && <span className="text-sm font-bold text-brand">{x.pdfReady}</span>}
            </div>
            <label className="flex items-start gap-3 text-sm font-medium">
              <input type="checkbox" className="mt-0.5 size-5 shrink-0 accent-[var(--color-primary)]" checked={own} onChange={(e) => setOwn(e.target.checked)} />
              {x.ownWork}
            </label>
            <FormError>{error}</FormError>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setF(null)}>✕</Button>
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

      {d.notes.map((n: R) => (
        <Card key={n.id}>
          <CardBody className="grid gap-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <Link to={href(`/mynotes/${n.code}`)} className="min-w-0 font-bold hover:underline">
                {n.code} · {n.title}
              </Link>
              <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", n.status === "live" ? "bg-brand-soft text-brand" : n.status === "rejected" ? "bg-danger/10 text-danger" : "bg-gold-soft text-gold")}>
                {x.noteStatus[n.status as keyof typeof x.noteStatus]}
              </span>
            </div>
            <p className="text-sm text-muted">
              {formatTaka(n.price_bdt, locale)} · {formatNumber(n.sales_count, locale)} {x.sold}
            </p>
            {n.rejection_reason && <p className="text-sm text-danger">{n.rejection_reason}</p>}
            <Button size="sm" variant="ghost" className="justify-self-start" onClick={() => setF({ ...blank, ...n, pages: n.pages ?? "", price_bdt: String(n.price_bdt), full_key: "" })}>
              ✎
            </Button>
          </CardBody>
        </Card>
      ))}

      <Card tint="mint">
        <CardBody className="grid gap-3">
          <h2 className="flex items-center gap-2 text-xl">
            <Wallet className="size-5" aria-hidden />
            {x.payout}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <TextField label={x.payoutAmount} type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <TextField label={x.payoutNumber} inputMode="tel" value={number} onChange={(e) => setNumber(e.target.value)} />
          </div>
          <Button
            className="justify-self-start"
            disabled={!amount || !number}
            onClick={() =>
              supabase()
                .rpc("request_payout", { _amount: Number(amount), _method: "bkash", _number: number })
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
