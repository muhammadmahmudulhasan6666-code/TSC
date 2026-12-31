import { useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, CsvButton, Person, Spinner, Stats, rpc, type Who } from "~/components/admin/kit";

export const meta = () => [{ title: "Referrals — TSC Admin" }, { name: "robots", content: "noindex" }];

interface D { counts: Record<string, number>; top: { n: number; person: Who }[]; rows: { id: string; status: string; code: string; created_at: string; referrer: Who; referee: Who }[]; vouchers: { n: number; bdt: number; used: number } }
const ST: Record<string, [string, string]> = { joined: ["যোগ দিয়েছেন", "Joined"], qualified: ["যোগ্য", "Qualified"], rewarded: ["উপহার পেয়েছেন", "Rewarded"] };

export default function AdminReferrals() {
  const { locale } = useLocale();
  const bn = locale === "bn";
  const [d, setD] = useState<D | null>(null);
  useEffect(() => { rpc<D>("admin_list_referrals").then(setD); }, []);
  const n = (v: number) => formatNumber(v, locale);
  return (
    <AdminPage title={bn ? "Referral ও ছাড়" : "Referrals & vouchers"} actions={<CsvButton name="tsc-referrals" rows={d?.rows.map(({ referrer, referee, ...r }) => ({ ...r, referrer: referrer.tsc_id, referee: referee.tsc_id })) ?? null} />}>
      {!d ? <Spinner /> : (
        <>
          <Stats items={[
            [bn ? "Link দিয়ে এসেছেন" : "Joined by link", n(Object.values(d.counts).reduce((a, b) => a + b, 0))],
            [bn ? "উপহার পেয়েছেন" : "Rewarded", n(d.counts.rewarded ?? 0)],
            [bn ? "মোট ছাড় দেওয়া" : "Vouchers given", formatTaka(d.vouchers.bdt, locale)],
            [bn ? "ছাড় ব্যবহার হয়েছে" : "Vouchers used", `${n(d.vouchers.used)} / ${n(d.vouchers.n)}`],
          ]} />
          {d.top.length > 0 && (
            <Card><CardBody>
              <h2 className="text-lg">{bn ? "সবচেয়ে বেশি মানুষ এনেছেন" : "Top referrers"}</h2>
              <ol className="mt-3 grid gap-2 sm:grid-cols-2">{d.top.map((x, i) => <li key={i} className="flex justify-between gap-3 rounded-2xl bg-surface/70 px-4 py-3"><Person p={x.person} /><b className="tabular">{n(x.n)}</b></li>)}</ol>
            </CardBody></Card>
          )}
          <Card>
            {d.rows.length === 0 && <CardBody className="py-12 text-center text-muted">{bn ? "এখনো কেউ referral link দিয়ে আসেননি" : "Nobody has joined by a referral link yet"}</CardBody>}
            <ul className="divide-y divide-border">
              {d.rows.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-4 text-sm">
                  <span className="min-w-0"><Person p={r.referrer} /> → <Person p={r.referee} /></span>
                  <span className="text-xs text-muted">{ST[r.status]?.[bn ? 0 : 1] ?? r.status} · {formatDate(r.created_at, locale, { dateStyle: "medium" })}</span>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </AdminPage>
  );
}
