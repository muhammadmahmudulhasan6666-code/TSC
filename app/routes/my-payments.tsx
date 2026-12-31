import { CreditCard, Loader2, Printer, Receipt, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { useRequireAuth } from "~/lib/auth";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { rpc } from "~/lib/backend";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { Reveal, Stagger } from "~/components/fx/reveal";

export const meta = () => [{ title: "Payments | TSC" }, { name: "robots", content: "noindex" }];

interface Pay {
  id: string;
  service_code: string;
  name_bn: string;
  name_en: string;
  list_price_bdt: number;
  discount_bdt: number;
  amount_bdt: number;
  reference_code: string;
  status: string;
  trx_id: string | null;
  sender_number: string | null;
  created_at: string;
  reviewed_at: string | null;
}
interface Legacy {
  transaction_type: string;
  amount_connects: number | null;
  amount_bdt: number | null;
  payment_status: string | null;
  created_at: string;
}

const tone: Record<string, string> = {
  approved: "bg-brand-soft text-brand",
  pending: "bg-gold-soft text-gold",
  refund_due: "bg-gold-soft text-gold",
  refunded: "bg-violet/10 text-violet",
  rejected: "bg-text/6 text-muted",
  cancelled: "bg-text/6 text-muted",
};

/** Print-ready receipt; window.print() turns it into a PDF on any phone or PC. */
function ReceiptView({ p, onClose }: { p: Pay; onClose: () => void }) {
  const { t, locale } = useLocale();
  const x = t.hub;
  const { me } = useRequireAuth();
  return (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/50 p-3 backdrop-blur-sm print:static print:bg-white print:p-0" onClick={onClose}>
      <div className="mx-auto my-6 max-w-lg rounded-[24px] bg-white p-7 text-[#1a1a1a] shadow-2xl print:my-0 print:max-w-none print:rounded-none print:shadow-none" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-4">
          <div>
            <img src="/brand/tsc-logo-96.webp" alt="" className="h-10 w-10 rounded-xl" />
            <p className="mt-2 text-lg font-bold">TSC — Trust · Success · Care</p>
            <p className="text-xs text-black/60">tscmmh.bd · tsc.mmh.bd@gmail.com</p>
          </div>
          <div className="text-right">
            <p className="text-xl font-bold">{x.receiptTitle}</p>
            <p className="text-xs text-black/60">
              {x.receiptNo}: <b className="tabular">{p.reference_code}</b>
            </p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-2 gap-y-2 text-sm">
          <dt className="text-black/60">{x.paidBy}</dt>
          <dd className="text-right font-bold">
            {me?.fullName ?? me?.email} {me?.tscId && `(${me.tscId})`}
          </dd>
          <dt className="text-black/60">{x.paidOn}</dt>
          <dd className="text-right">{formatDate(p.reviewed_at ?? p.created_at, locale, { dateStyle: "long" })}</dd>
          <dt className="text-black/60">{x.method}</dt>
          <dd className="text-right">bKash · {p.sender_number ?? "—"}</dd>
          <dt className="text-black/60">TrxID</dt>
          <dd className="tabular text-right">{p.trx_id ?? "—"}</dd>
        </dl>
        <table className="mt-5 w-full text-sm">
          <tbody>
            <tr className="border-t border-black/10">
              <td className="py-2">{locale === "bn" ? p.name_bn : p.name_en}</td>
              <td className="tabular py-2 text-right">{formatTaka(p.list_price_bdt, locale)}</td>
            </tr>
            {p.discount_bdt > 0 && (
              <tr>
                <td className="py-1 text-black/60">{t.pay.discount}</td>
                <td className="tabular py-1 text-right">−{formatTaka(p.discount_bdt, locale)}</td>
              </tr>
            )}
            <tr className="border-t-2 border-black/80 text-base font-bold">
              <td className="py-2">{t.pay.total}</td>
              <td className="tabular py-2 text-right">{formatTaka(p.amount_bdt, locale)}</td>
            </tr>
          </tbody>
        </table>
        <p className="mt-6 text-xs text-black/60">{x.thanks}</p>
        <div className="mt-6 flex gap-2 print:hidden">
          <Button variant="secondary" onClick={onClose} className="flex-1">
            <X aria-label="Close" />
          </Button>
          <Button onClick={() => window.print()} className="flex-1">
            <Printer aria-hidden />
            {x.print}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function MyPayments() {
  const { t, href, locale } = useLocale();
  const x = t.hub;
  const { me } = useRequireAuth();
  const [data, setData] = useState<{ payments: Pay[]; legacy: Legacy[] } | null>(null);
  const [receipt, setReceipt] = useState<Pay | null>(null);
  useEffect(() => {
    if (me) rpc("my_payments").then(({ data: d }) => setData((d as typeof data) ?? { payments: [], legacy: [] }));
  }, [me]);

  return (
    <div className="container-page grid max-w-3xl grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0 print:p-0">
      <Reveal from="blur">
        <h1 className="text-3xl sm:text-4xl print:hidden">{x.payments}</h1>
      </Reveal>
      {!data ? (
        <div className="grid place-items-center py-16 text-primary">
          <Loader2 className="size-8 animate-spin" aria-hidden />
        </div>
      ) : data.payments.length === 0 ? (
        <Card>
          <CardBody className="py-10 text-center text-muted">{x.paymentsEmpty}</CardBody>
        </Card>
      ) : (
        <Stagger step={0.04} className="grid grid-cols-1 gap-3 print:hidden">
          {data.payments.map((p) => (
            <Card key={p.id}>
              <CardBody className="grid gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-bold">{locale === "bn" ? p.name_bn : p.name_en}</p>
                    <p className="tabular text-xs text-muted">
                      {p.reference_code} · {formatDate(p.created_at, locale, { dateStyle: "medium" })}
                    </p>
                  </div>
                  <span className="tabular shrink-0 text-lg font-bold">{formatTaka(p.amount_bdt, locale)}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", tone[p.status] ?? "bg-text/6")}>{t.adminPay.tabs[p.status as keyof typeof t.adminPay.tabs] ?? p.status}</span>
                  {p.status === "approved" || p.status === "refunded" ? (
                    <Button size="sm" variant="secondary" onClick={() => setReceipt(p)}>
                      <Receipt aria-hidden />
                      {x.receipt}
                    </Button>
                  ) : p.status === "pending" ? (
                    <Button asChild size="sm">
                      <Link to={href(`/pay/${p.id}`)}>
                        <CreditCard aria-hidden />
                        {t.unlock.payNow}
                      </Link>
                    </Button>
                  ) : null}
                </div>
              </CardBody>
            </Card>
          ))}
        </Stagger>
      )}
      {data && data.legacy.length > 0 && (
        <Card className="print:hidden">
          <CardBody>
            <h2 className="text-lg">{x.legacyTitle}</h2>
            <ul className="mt-3 grid gap-1.5 text-sm">
              {data.legacy.map((l, i) => (
                <li key={i} className="flex justify-between gap-3 rounded-xl bg-surface/70 px-3 py-2">
                  <span className="min-w-0 truncate">
                    {l.transaction_type} · {formatDate(l.created_at, locale, { dateStyle: "medium" })}
                  </span>
                  <span className="tabular shrink-0">{l.amount_connects != null ? `${formatNumber(Number(l.amount_connects), locale)} C` : l.amount_bdt != null ? formatTaka(Number(l.amount_bdt), locale) : "—"}</span>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}
      {receipt && <ReceiptView p={receipt} onClose={() => setReceipt(null)} />}
    </div>
  );
}
