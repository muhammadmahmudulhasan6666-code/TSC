import { Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatDate } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { Card } from "~/components/ui/card";
import { AdminPage, CsvButton, Spinner, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "Audit log: TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type A = Record<string, any>;

export default function AdminAudit() {
  const { t, locale } = useLocale();
  const x = t.admin;
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(100);
  const [rows, setRows] = useState<A[] | null>(null);
  const load = useCallback(() => rpc<A[]>("admin_audit_log", { _q: q || null, _limit: limit }).then((r) => setRows(r ?? [])), [q, limit]);
  useEffect(() => {
    const id = setTimeout(load, 250);
    return () => clearTimeout(id);
  }, [load]);

  return (
    <AdminPage title={x.sections.audit} actions={<CsvButton name="tsc-audit" rows={rows} />}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="payment_approved, teacher_status…" className="h-12 w-full rounded-full border border-border-strong bg-surface/80 pl-12 pr-4" />
      </div>
      {!rows ? (
        <Spinner />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-muted">
                  <th className="p-3">{x.when}</th>
                  <th className="p-3">{x.by}</th>
                  <th className="p-3">{x.actions}</th>
                  <th className="p-3">Details</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-border align-top">
                    <td className="whitespace-nowrap p-3 text-muted">{formatDate(r.created_at, locale, { dateStyle: "short", timeStyle: "short" })}</td>
                    <td className="p-3">{r.admin?.full_name || r.admin_email || "—"}</td>
                    <td className="p-3 font-bold">{r.action_type}</td>
                    <td className="max-w-md p-3 text-xs text-muted [overflow-wrap:anywhere]">
                      {[r.target_table, ...Object.entries(r.action_details ?? {}).filter(([, v]) => v !== null && v !== "").map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`)].filter(Boolean).join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      {rows && rows.length >= limit && (
        <Button variant="secondary" className="justify-self-center" onClick={() => setLimit((l) => l + 100)}>
          {x.loadMore}
        </Button>
      )}
    </AdminPage>
  );
}
