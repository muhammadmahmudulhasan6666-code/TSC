import { Check, Download, Star, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { formatDate, formatTaka } from "~/lib/format";
import { noteFileUrl } from "~/lib/upload";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, Spinner, Tabs, act, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "MyNotes — TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;

export default function AdminMyNotes() {
  const { t, href, locale } = useLocale();
  const x = t.admin;
  const m = t.mod;
  const [d, setD] = useState<R | null>(null);
  const [tab, setTab] = useState<"review" | "all" | "payouts">("review");
  const load = useCallback(() => rpc<R>("admin_notes_overview").then(setD), []);
  useEffect(() => {
    load();
  }, [load]);
  const run = (fn: () => Promise<unknown>) => act(fn, x.done).then(load);
  if (!d) return <AdminPage title={x.sections.mynotes}><Spinner /></AdminPage>;
  const notes: R[] = d.notes.filter((n: R) => (tab === "review" ? n.status === "pending_review" : true));
  const payouts: R[] = d.payouts;

  return (
    <AdminPage title={x.sections.mynotes}>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="glass rounded-[20px] p-4"><dd className="tabular text-2xl font-bold">{formatTaka(d.sales_total, locale)}</dd><dt className="text-sm text-muted">Sales</dt></div>
        <div className="glass rounded-[20px] p-4"><dd className="tabular text-2xl font-bold">{formatTaka(d.platform_total, locale)}</dd><dt className="text-sm text-muted">TSC share</dt></div>
      </dl>
      <Tabs
        value={tab}
        onChange={setTab}
        items={[
          ["review", m.noteStatus.pending_review, d.notes.filter((n: R) => n.status === "pending_review").length],
          ["all", x.all],
          ["payouts", m.payout, payouts.filter((p) => p.status === "requested").length],
        ]}
      />
      {tab !== "payouts" ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {notes.map((n) => (
            <Card key={n.id}>
              <CardBody className="grid gap-2">
                <div className="flex items-start justify-between gap-2">
                  <Link to={href(`/mynotes/${n.code}`)} className="font-bold hover:underline">
                    {n.code} · {n.title}
                  </Link>
                  <span className="text-xs font-bold text-muted">{m.noteStatus[n.status as keyof typeof m.noteStatus]}</span>
                </div>
                <p className="text-sm text-muted">
                  {n.seller?.full_name} ({n.seller?.tsc_id}) · {formatTaka(n.price_bdt, locale)} · {n.sales_count} {m.sold} · {formatDate(n.created_at, locale, { dateStyle: "medium" })}
                </p>
                <div className="flex flex-wrap gap-2">
                  {n.full_key && (
                    <Button size="sm" variant="secondary" onClick={() => noteFileUrl(n.code).then((u) => window.open(u, "_blank"))}>
                      <Download aria-hidden />
                      PDF
                    </Button>
                  )}
                  {n.status !== "live" && (
                    <Button size="sm" onClick={() => run(() => rpc("admin_review_note", { _id: n.id, _status: "live", _price: Number(window.prompt(m.price, String(n.price_bdt)) ?? n.price_bdt) }))}>
                      <Check aria-hidden />
                      Live
                    </Button>
                  )}
                  {n.status === "pending_review" && (
                    <Button size="sm" variant="secondary" onClick={() => run(() => rpc("admin_review_note", { _id: n.id, _status: "rejected", _reason: window.prompt(x.suspendReason) }))}>
                      <X aria-hidden />
                      {x.rejectTeacher}
                    </Button>
                  )}
                  {n.status === "live" && (
                    <Button size="sm" variant="ghost" onClick={() => window.confirm(x.confirm) && run(() => rpc("admin_review_note", { _id: n.id, _status: "takedown", _reason: "admin" }))}>
                      Takedown
                    </Button>
                  )}
                  <Button size="sm" variant={n.featured ? "primary" : "ghost"} onClick={() => run(() => rpc("admin_review_note", { _id: n.id, _status: null, _featured: !n.featured }))}>
                    <Star aria-hidden />
                    {x.featured}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => run(() => rpc("admin_review_note", { _id: n.id, _status: null, _preview_url: window.prompt("Preview PDF URL", n.preview_url ?? "") ?? "" }))}>
                    Preview URL
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
          {!notes.length && <Card><CardBody className="py-10 text-center text-muted">{x.nothing}</CardBody></Card>}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {payouts.map((p) => (
            <Card key={p.id}>
              <CardBody className="grid gap-2">
                <div className="flex justify-between gap-2">
                  <b>{p.seller?.full_name} ({p.seller?.tsc_id})</b>
                  <span className="tabular text-xl font-bold">{formatTaka(p.amount_bdt, locale)}</span>
                </div>
                <p className="text-sm text-muted">
                  {p.method} · {p.recipient_number} · balance {formatTaka(p.balance, locale)} · {formatDate(p.created_at, locale, { dateStyle: "medium" })}
                </p>
                <span className={cn("text-sm font-bold", p.status === "paid" ? "text-brand" : p.status === "rejected" ? "text-danger" : "text-gold")}>{p.status}</span>
                {p.status === "requested" && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button size="sm" onClick={() => { const trx = window.prompt("bKash TrxID"); if (trx) run(() => rpc("admin_process_payout", { _id: p.id, _paid: true, _trx: trx })); }}>
                      <Check aria-hidden />
                      Paid
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => run(() => rpc("admin_process_payout", { _id: p.id, _paid: false, _note: window.prompt(x.suspendReason) }))}>
                      <X aria-hidden />
                    </Button>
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
