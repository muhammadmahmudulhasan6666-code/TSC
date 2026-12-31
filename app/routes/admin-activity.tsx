import { useCallback, useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { onLive } from "~/lib/backend";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { ActivityList, type Ev, KINDS } from "~/components/admin/activity";
import { AdminPage, CsvButton, Spinner, Tabs, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "Activity — TSC Admin" }, { name: "robots", content: "noindex" }];


export default function AdminActivity() {
  const { locale, t } = useLocale();
  const bn = locale === "bn";
  const [kind, setKind] = useState("all");
  const [rows, setRows] = useState<Ev[] | null>(null);
  const [end, setEnd] = useState(false);
  const get = useCallback((before?: string) => rpc<Ev[]>("admin_activity", { _kind: kind === "all" ? null : kind, _before: before ?? null }).then((r) => r ?? []), [kind]);
  const load = useCallback(() => get().then((r) => (setRows(r), setEnd(r.length < 60))), [get]);
  useEffect(() => {
    setRows(null);
    load();
    return onLive("notifications", load);
  }, [load]);
  return (
    <AdminPage title={bn ? "সব খবর" : "Activity"} actions={<CsvButton name="tsc-activity" rows={rows?.map(({ person, ...r }) => ({ ...r, name: person.full_name, tsc_id: person.tsc_id })) ?? null} />}>
      <p className="-mt-3 text-muted">{bn ? "TSC-তে কে কখন কী করল, সবচেয়ে নতুনটা আগে। নিজে থেকেই নতুন খবর আসে।" : "Everything that happens on TSC, newest first. It updates by itself."}</p>
      <Tabs value={kind} onChange={setKind} items={[["all", t.admin.all], ...KINDS.map(([k, , b, e]) => [k, bn ? b : e] as [string, string])]} />
      {!rows ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Card><CardBody className="py-12 text-center text-muted">{bn ? "এখনো কিছু নেই" : "Nothing yet"}</CardBody></Card>
      ) : (
        <ActivityList rows={rows} />
      )}
      {rows && rows.length > 0 && !end && (
        <Button variant="secondary" className="justify-self-center" onClick={() => get(rows[rows.length - 1].at).then((r) => (setRows([...rows, ...r]), setEnd(r.length < 60)))}>{t.admin.loadMore}</Button>
      )}
    </AdminPage>
  );
}
