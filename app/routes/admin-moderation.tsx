import { Check, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatDate } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, Spinner, Tabs, act, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "Moderation — TSC Admin" }, { name: "robots", content: "noindex" }];

/* eslint-disable @typescript-eslint/no-explicit-any */
type R = Record<string, any>;

export default function AdminModeration() {
  const { t, locale } = useLocale();
  const x = t.admin;
  const [tab, setTab] = useState<"changes" | "media">("changes");
  const [rows, setRows] = useState<R[] | null>(null);
  const load = useCallback(() => {
    setRows(null);
    rpc<R[]>(tab === "changes" ? "admin_list_change_requests" : "admin_list_media", { _status: "pending" }).then((r) => setRows(r ?? []));
  }, [tab]);
  useEffect(() => {
    load();
  }, [load]);
  const run = (fn: () => Promise<unknown>) => act(fn, x.done).then((ok) => ok && load());

  return (
    <AdminPage title={x.sections.moderation}>
      <Tabs value={tab} onChange={setTab} items={[["changes", x.queues.changes], ["media", x.queues.media]]} />
      {!rows ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Card>
          <CardBody className="py-12 text-center text-muted">{x.nothing}</CardBody>
        </Card>
      ) : tab === "changes" ? (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {rows.map((c) => (
            <Card key={c.id}>
              <CardBody className="grid gap-3">
                <p className="font-bold">
                  {c.person?.full_name} ({c.person?.tsc_id})
                </p>
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-muted">
                      <th className="py-1" />
                      <th className="py-1">{x.current}</th>
                      <th className="py-1">{x.proposed}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(c.changes as R).map(([k, v]) => (
                      <tr key={k} className="border-t border-border align-top">
                        <td className="py-1.5 pr-2 text-muted">{k}</td>
                        <td className="py-1.5 pr-2 [overflow-wrap:anywhere]">{String(c.current?.[k] ?? "—")}</td>
                        <td className="py-1.5 font-bold text-primary [overflow-wrap:anywhere]">{String(v ?? "—")}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-xs text-muted">{formatDate(c.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}</p>
                <div className="grid grid-cols-2 gap-2">
                  <Button onClick={() => run(() => rpc("admin_review_change_request", { _id: c.id, _approve: true }))}>
                    <Check aria-hidden />
                    {x.acceptAll}
                  </Button>
                  <Button variant="secondary" onClick={() => run(() => rpc("admin_review_change_request", { _id: c.id, _approve: false, _note: window.prompt(x.suspendReason) || null }))}>
                    <X aria-hidden />
                    {x.rejectAll}
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {rows.map((m) => (
            <Card key={m.id}>
              {m.kind === "video" ? <video src={m.url} controls preload="metadata" className="aspect-video w-full bg-black" /> : <img src={m.url} alt="" className="aspect-[4/3] w-full object-cover" loading="lazy" />}
              <CardBody className="grid gap-2 p-3">
                <p className="truncate text-sm font-bold">
                  {m.teacher?.full_name} ({m.teacher?.tsc_id})
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <Button size="sm" onClick={() => run(() => rpc("admin_review_media", { _id: m.id, _approve: true }))} aria-label="approve">
                    <Check aria-hidden />
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => run(() => rpc("admin_review_media", { _id: m.id, _approve: false }))} aria-label="reject">
                    <X aria-hidden />
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </AdminPage>
  );
}
