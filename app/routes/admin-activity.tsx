import { ChevronRight } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { onLive } from "~/lib/backend";
import { formatDate } from "~/lib/format";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, CsvButton, Person, Spinner, Tabs, rpc, type Who } from "~/components/admin/kit";

export const meta = () => [{ title: "Activity — TSC Admin" }, { name: "robots", content: "noindex" }];

interface Ev { id: string; kind: string; at: string; detail: string | null; status: string; page: string; person: Who }
const KINDS: [kind: string, icon: string, bn: string, en: string][] = [
  ["signup", "👋", "নতুন user", "Sign-ups"], ["payment", "💳", "Payment", "Payments"], ["unlock", "📞", "নম্বর Unlock", "Unlocks"], ["match", "⚡", "Smart Match", "Smart Match"],
  ["post", "📣", "Tuition Post", "Tuition posts"], ["trial", "🎓", "Trial", "Trials"], ["review", "⭐", "Review", "Reviews"], ["document", "🪪", "Document", "Documents"], ["message", "💬", "বার্তা", "Messages"],
  ["support", "🎧", "Support", "Support"], ["note", "📚", "MyNotes", "MyNotes"], ["community", "🗣️", "আলাপ-সালাপ", "Community"], ["mathsprint", "🧮", "MathSprint", "MathSprint"],
];

export default function AdminActivity() {
  const { locale, href, t } = useLocale();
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
      <Tabs value={kind} onChange={setKind} items={[["all", t.admin.all], ...KINDS.map(([k, i, b, e]) => [k, `${i} ${bn ? b : e}`] as [string, string])]} />
      {!rows ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Card><CardBody className="py-12 text-center text-muted">{bn ? "এখনো কিছু নেই" : "Nothing yet"}</CardBody></Card>
      ) : (
        <Card>
          <ul className="divide-y divide-border">
            {rows.map((r) => {
              const k = KINDS.find((x) => x[0] === r.kind)!;
              return (
                <li key={r.kind + r.id} className="flex items-start gap-3 p-4">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/8 text-lg" aria-hidden>{k[1]}</span>
                  <div className="min-w-0 flex-1">
                    <p><Person p={r.person} /></p>
                    <p className="text-sm [overflow-wrap:anywhere]"><b>{bn ? k[2] : k[3]}</b>{r.detail ? ` · ${r.detail}` : ""}</p>
                    <p className="text-xs text-muted">{formatDate(r.at, locale, { dateStyle: "medium", timeStyle: "short" })} · {r.status.replace(/_/g, " ")}</p>
                  </div>
                  <Link to={href(`/admin/${r.page}`)} aria-label={bn ? "পাতাটা খুলুন" : "Open page"} className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-text/8 hover:text-primary"><ChevronRight className="size-5" aria-hidden /></Link>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
      {rows && rows.length > 0 && !end && (
        <Button variant="secondary" className="justify-self-center" onClick={() => get(rows[rows.length - 1].at).then((r) => (setRows([...rows, ...r]), setEnd(r.length < 60)))}>{t.admin.loadMore}</Button>
      )}
    </AdminPage>
  );
}
