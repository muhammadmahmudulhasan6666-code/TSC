import { useCallback, useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatDate } from "~/lib/format";
import type { PersonCard } from "~/lib/money";
import { supabase } from "~/lib/supabase";
import { cn } from "~/lib/cn";
import { Card, CardBody } from "~/components/ui/card";
import { Avatar } from "~/components/teachers/teacher-card";
import { AdminPage, Spinner, rpc } from "~/components/admin/kit";
import { Thread, type Msg } from "./my-messages";

export const meta = () => [{ title: "Messages — TSC Admin" }, { name: "robots", content: "noindex" }];

interface ThreadRow {
  user_id: string;
  last_at: string;
  unread: number;
  last_body: string;
  person: PersonCard;
}

export default function AdminMessages() {
  const { t, locale } = useLocale();
  const x = t.admin;
  const [threads, setThreads] = useState<ThreadRow[] | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [items, setItems] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(false);
  const loadThreads = useCallback(() => rpc<ThreadRow[]>("admin_message_threads").then((r) => setThreads(r ?? [])), []);
  const loadThread = useCallback((u: string) => rpc<Msg[]>("admin_thread", { _user: u }).then((r) => setItems(r ?? [])), []);
  useEffect(() => {
    loadThreads();
    const ch = supabase()
      .channel("admin-msg")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages" }, () => loadThreads())
      .subscribe();
    return () => {
      supabase().removeChannel(ch);
    };
  }, [loadThreads]);
  useEffect(() => {
    if (sel) loadThread(sel);
  }, [sel, loadThread]);

  async function send(body: string) {
    if (!sel) return;
    setBusy(true);
    await rpc("send_message", { _body: body, _to: sel }).catch(() => {});
    setBusy(false);
    loadThread(sel);
    loadThreads();
  }

  return (
    <AdminPage title={x.sections.messages}>
      {!threads ? (
        <Spinner />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
          <Card className={cn(sel && "hidden lg:block")}>
            <CardBody className="grid max-h-[70svh] gap-1 overflow-y-auto p-2">
              {threads.map((th) => (
                <button
                  key={th.user_id}
                  type="button"
                  onClick={() => setSel(th.user_id)}
                  className={cn("flex items-center gap-3 rounded-2xl p-2.5 text-left hover:bg-text/5", sel === th.user_id && "bg-primary/10")}
                >
                  <Avatar name={th.person?.full_name ?? null} url={th.person?.photo_url ?? null} size={40} />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2">
                      <b className="truncate">{th.person?.full_name || th.person?.tsc_id || "—"}</b>
                      <span className="shrink-0 text-xs text-muted">{formatDate(th.last_at, locale, { day: "numeric", month: "short" })}</span>
                    </span>
                    <span className="block truncate text-xs text-muted">{th.last_body}</span>
                  </span>
                  {th.unread > 0 && <span className="tabular rounded-full bg-primary px-2 text-xs font-bold text-on-primary">{th.unread}</span>}
                </button>
              ))}
            </CardBody>
          </Card>
          <Card className={cn(!sel && "hidden lg:block")}>
            <CardBody>
              {sel ? (
                <>
                  <button type="button" className="mb-3 text-sm font-bold text-primary lg:hidden" onClick={() => setSel(null)}>
                    ← {x.threads}
                  </button>
                  <Thread items={items} mineIsAdmin onSend={send} busy={busy} />
                </>
              ) : (
                <p className="py-16 text-center text-muted">{x.pickThread}</p>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </AdminPage>
  );
}
