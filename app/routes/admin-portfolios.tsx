import { ExternalLink } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { formatDate, formatNumber } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, CsvButton, Person, Spinner, Stats, act, rpc, type Who } from "~/components/admin/kit";

export const meta = () => [{ title: "Portfolios — TSC Admin" }, { name: "robots", content: "noindex" }];

interface P { user_id: string; enabled: boolean; expires_at: string | null; vanity_slug: string | null; view_count: number; leads: number; person: Who }

export default function AdminPortfolios() {
  const { locale, href, t } = useLocale();
  const bn = locale === "bn";
  const [rows, setRows] = useState<P[] | null>(null);
  const load = useCallback(() => rpc<P[]>("admin_list_portfolios").then((r) => setRows(r ?? [])), []);
  useEffect(() => { load(); }, [load]);
  const on = (p: P) => p.enabled && !!p.expires_at && p.expires_at > new Date().toISOString();
  const n = (v: number) => formatNumber(v, locale);
  const set = (p: P, a: Record<string, unknown>) => act(() => rpc("admin_set_portfolio", { _user: p.user_id, ...a }), t.admin.done).then(load);
  return (
    <AdminPage title="Premium Portfolio" actions={<CsvButton name="tsc-portfolios" rows={rows?.map(({ person, ...p }) => ({ ...p, tsc_id: person.tsc_id, name: person.full_name })) ?? null} />}>
      {!rows ? <Spinner /> : (
        <>
          <Stats items={[
            [bn ? "এখন চালু" : "Active now", n(rows.filter(on).length)],
            [bn ? "৩০ দিনে মেয়াদ শেষ" : "Ending in 30 days", n(rows.filter((p) => on(p) && Date.parse(p.expires_at!) < Date.now() + 30 * 864e5).length)],
            [bn ? "মোট দেখা হয়েছে" : "Total views", n(rows.reduce((a, p) => a + p.view_count, 0))],
            [bn ? "Portfolio থেকে যোগাযোগ" : "Leads", n(rows.reduce((a, p) => a + p.leads, 0))],
          ]} />
          {rows.length === 0 && <Card><CardBody className="py-12 text-center text-muted">{bn ? "এখনো কোনো portfolio নেই। User পাতা থেকে কাউকে দিতে পারেন।" : "No portfolios yet. You can give one from the Users page."}</CardBody></Card>}
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {rows.map((p) => (
              <Card key={p.user_id}><CardBody className="grid gap-3">
                <div className="flex items-start justify-between gap-3"><Person p={p.person} /><span className="shrink-0 rounded-full bg-text/6 px-2.5 py-1 text-xs font-bold">{on(p) ? (bn ? "চালু" : "Active") : bn ? "বন্ধ" : "Off"}</span></div>
                <p className="text-sm text-muted">{bn ? "মেয়াদ" : "Until"}: {p.expires_at ? formatDate(p.expires_at, locale, { dateStyle: "medium" }) : "—"} · {n(p.view_count)} {bn ? "বার দেখা" : "views"} · {n(p.leads)} {bn ? "যোগাযোগ" : "leads"}</p>
                <div className="flex flex-wrap gap-2">
                  {p.vanity_slug && on(p) && <Button asChild size="sm" variant="secondary"><Link to={href(`/p/${p.vanity_slug}`)} target="_blank"><ExternalLink aria-hidden />{bn ? "দেখুন" : "Open"}</Link></Button>}
                  <Button size="sm" variant="secondary" onClick={() => { const m = Number(window.prompt(bn ? "কত মাস বাড়াবেন?" : "Add how many months?", "1")); if (m > 0) set(p, { _enabled: true, _months: Math.round(m) }); }}>{bn ? "মেয়াদ বাড়ান" : "Extend"}</Button>
                  {p.enabled && <Button size="sm" variant="ghost" onClick={() => window.confirm(t.admin.confirm) && set(p, { _enabled: false })}>{bn ? "বন্ধ করুন" : "Switch off"}</Button>}
                </div>
              </CardBody></Card>
            ))}
          </div>
        </>
      )}
    </AdminPage>
  );
}
