import { Clock, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, CsvButton, Person, Spinner, Stats, Tabs, act, rpc, type Who, useTab } from "~/components/admin/kit";

export const meta = () => [{ title: "Contact unlocks: TSC Admin" }, { name: "robots", content: "noindex" }];

interface U { id: string; status: string; created_at: string; expires_at: string | null; responded_at: string | null; amount_bdt: number | null; payment_status: string | null; report_result: string | null; requester: Who; requester_phone: string | null; target: Who; target_phone: string | null }
interface D { counts: Record<string, number>; week: number; week_before: number; rows: U[] }
const LABEL: Record<string, [string, string]> = {
  awaiting_payment: ["টাকা বাকি", "Awaiting payment"], payment_review: ["Payment যাচাই", "Payment review"], pending_teacher: ["উত্তরের অপেক্ষা", "Awaiting answer"], accepted: ["নম্বর খুলেছে", "Opened"],
  rejected: ["রাজি হননি", "Declined"], expired: ["সময় শেষ", "Expired"], cancelled: ["বন্ধ", "Cancelled"],
};

export default function AdminUnlocks() {
  const { locale, t } = useLocale();
  const bn = locale === "bn";
  const [tab, setTab] = useTab(["all", ...Object.keys(LABEL)], "all");
  const [d, setD] = useState<D | null>(null);
  const load = useCallback(() => rpc<D>("admin_list_unlocks", { _status: tab === "all" ? null : tab }).then(setD), [tab]);
  useEffect(() => { load(); }, [load]);
  const n = (k: string) => d?.counts[k] ?? 0;
  const answered = n("accepted") + n("rejected") + n("expired");
  const label = (s: string) => LABEL[s]?.[bn ? 0 : 1] ?? s;
  const run = (u: U, _do: string, ask: string) => window.confirm(ask) && act(() => rpc("admin_unlock_action", { _unlock: u.id, _do }), t.admin.done).then(load);
  return (
    <AdminPage title={bn ? "নম্বর Unlock" : "Contact unlocks"} actions={<CsvButton name="tsc-unlocks" rows={d?.rows.map(({ requester, target, ...u }) => ({ ...u, requester: requester.tsc_id, target: target.tsc_id })) ?? null} />}>
      {!d ? <Spinner /> : (
        <>
          <Stats items={[
            [bn ? "এই ৭ দিনে" : "Last 7 days", formatNumber(d.week, locale)],
            [bn ? "আগের ৭ দিনে" : "7 days before", formatNumber(d.week_before, locale)],
            [bn ? "উত্তরের অপেক্ষায়" : "Awaiting answer", formatNumber(n("pending_teacher"), locale)],
            [bn ? "রাজি হওয়ার হার" : "Accept rate", answered ? `${formatNumber(Math.round((n("accepted") / answered) * 100), locale)}%` : "—"],
          ]} />
          <Tabs value={tab} onChange={setTab} items={[["all", t.admin.all, Object.values(d.counts).reduce((a, c) => a + c, 0)], ...Object.keys(LABEL).map((k) => [k, label(k), n(k)] as [string, string, number])]} />
          {d.rows.length === 0 && <Card><CardBody className="py-12 text-center text-muted">{bn ? "এখানে কিছু নেই" : "Nothing here"}</CardBody></Card>}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {d.rows.map((u) => (
              <Card key={u.id} className="min-w-0">
                <CardBody className="grid gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-text/6 px-2.5 py-1 text-xs font-bold">{label(u.status)}</span>
                    <span className="tabular font-bold text-primary">{u.amount_bdt === null ? "—" : formatTaka(u.amount_bdt, locale)}</span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
                    <div className="min-w-0 rounded-xl bg-surface/70 p-2.5"><p className="text-xs text-muted">{bn ? "চেয়েছেন" : "Asked by"}</p><Person p={u.requester} phone={u.requester_phone} /></div>
                    <div className="min-w-0 rounded-xl bg-surface/70 p-2.5"><p className="text-xs text-muted">{bn ? "যাঁর নম্বর" : "Whose number"}</p><Person p={u.target} phone={u.target_phone} /></div>
                  </div>
                  <p className="text-xs text-muted">
                    {formatDate(u.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}
                    {u.status === "pending_teacher" && u.expires_at && ` · ${bn ? "সময় আছে" : "until"} ${formatDate(u.expires_at, locale, { dateStyle: "medium", timeStyle: "short" })}`}
                  </p>
                  {["pending_teacher", "awaiting_payment"].includes(u.status) && (
                    <div className="flex flex-wrap gap-2">
                      {u.status === "pending_teacher" && <Button size="sm" onClick={() => run(u, "extend", bn ? "উত্তর দিতে আরও ৭২ ঘণ্টা সময় দেবেন?" : "Give 72 more hours to answer?")}><Clock aria-hidden />{bn ? "আরও ৭২ ঘণ্টা" : "72 more hours"}</Button>}
                      <Button size="sm" variant="secondary" onClick={() => run(u, "cancel", u.status === "pending_teacher" ? (bn ? "বন্ধ করলে পুরো টাকা ফেরতের তালিকায় যাবে। নিশ্চিত?" : "The full amount will go to the refund list. Continue?") : t.admin.confirm)}><X aria-hidden />{bn ? "বন্ধ করুন" : "Close"}</Button>
                    </div>
                  )}
                </CardBody>
              </Card>
            ))}
          </div>
        </>
      )}
    </AdminPage>
  );
}
