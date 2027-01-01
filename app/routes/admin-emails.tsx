import { BellRing, RotateCcw, Search, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useLocale } from "~/i18n";
import { formatDate, formatNumber } from "~/lib/format";
import { cn } from "~/lib/cn";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, CsvButton, Person, Spinner, Stats, Tabs, act, rpc, type Who } from "~/components/admin/kit";

export const meta = () => [{ title: "E-mail & push. TSC Admin" }, { name: "robots", content: "noindex" }];

interface M { id: string; to_addr: string; kind: string; title: string; status: string; error: string | null; created_at: string; send_after: string; sent_at: string | null; person: Who }
interface D { stats: Record<"queued" | "sent" | "failed" | "skipped" | "today" | "limit" | "push" | "off", number>; rows: M[] }
const LABEL: Record<string, [string, string]> = { queued: ["অপেক্ষায়", "Waiting"], sending: ["যাচ্ছে", "Sending"], sent: ["পাঠানো হয়েছে", "Sent"], failed: ["যায়নি", "Failed"], skipped: ["পাঠানো লাগেনি", "Not needed"] };

export default function AdminEmails() {
  const { locale, t } = useLocale();
  const bn = locale === "bn";
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [d, setD] = useState<D | null>(null);
  const load = useCallback(() => rpc<D>("admin_email_log", { _status: tab === "all" ? null : tab, _q: q || null }).then(setD), [tab, q]);
  useEffect(() => {
    const id = setTimeout(load, 200);
    return () => clearTimeout(id);
  }, [load]);
  const n = (v: number) => formatNumber(v, locale);
  return (
    <AdminPage
      title={bn ? "Email ও Push" : "E-mail & push"}
      actions={
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => act(() => rpc("admin_test_notification"), bn ? "পাঠানো হয়েছে। Email আসতে ১-২ মিনিট লাগে।" : "Sent. The e-mail takes 1–2 minutes.").then(load)}><BellRing aria-hidden />{bn ? "নিজেকে test পাঠান" : "Send me a test"}</Button>
          <CsvButton name="tsc-emails" rows={d?.rows.map(({ person, ...m }) => ({ ...m, tsc_id: person.tsc_id })) ?? null} />
        </div>
      }
    >
      {!d ? <Spinner /> : (
        <>
          <Stats items={[
            [bn ? "২৪ ঘণ্টায় গেছে" : "Sent in 24 hours", `${n(d.stats.today)} / ${n(d.stats.limit)}`],
            [bn ? "অপেক্ষায়" : "Waiting", n(d.stats.queued)],
            [bn ? "যায়নি" : "Failed", n(d.stats.failed), d.stats.failed > 0],
            [bn ? "Phone notification চালু" : "People with push on", n(d.stats.push)],
          ]} />
          <p className="text-sm text-muted">{bn ? "জরুরি খবর আগে যায়। দিনের সীমা পূর্ণ হলে বাকিগুলো পরদিন নিজে থেকেই যাবে। App-এ আগেই পড়া হয়ে গেলে কম জরুরি email আর পাঠানো হয় না।" : "Urgent mail goes first. When the daily limit is reached, the rest goes out by itself the next day. Less urgent mail is dropped once it was read in the app."}</p>
          <Tabs value={tab} onChange={setTab} items={[["all", t.admin.all], ...["queued", "sent", "failed", "skipped"].map((k) => [k, LABEL[k][bn ? 0 : 1], d.stats[k as "sent"]] as [string, string, number])]} />
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted" aria-hidden />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={bn ? "Email বা শিরোনাম" : "E-mail or title"} aria-label={bn ? "খুঁজুন" : "Search"} className="h-12 w-full rounded-full border border-border-strong bg-surface/80 pl-12 pr-4" />
          </div>
          <Card>
            {d.rows.length === 0 && <CardBody className="py-12 text-center text-muted">{bn ? "এখনো কোনো email নেই" : "No e-mail yet"}</CardBody>}
            <ul className="divide-y divide-border">
              {d.rows.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-3 p-4">
                  <div className="min-w-0 flex-1 basis-60">
                    <p className="font-bold [overflow-wrap:anywhere]">{m.title}</p>
                    <p className="text-sm text-muted [overflow-wrap:anywhere]"><Person p={m.person} /> · {m.to_addr}</p>
                    <p className="text-xs text-muted">{formatDate(m.sent_at ?? m.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}{m.error && ` · ${m.error}`}</p>
                  </div>
                  <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", m.status === "sent" ? "bg-brand-soft text-brand" : m.status === "failed" ? "bg-danger/10 text-danger" : "bg-text/6")}>{LABEL[m.status][bn ? 0 : 1]}</span>
                  {m.status === "queued" && <Button size="sm" variant="ghost" onClick={() => act(() => rpc("admin_email_action", { _id: m.id, _do: "cancel" }), t.admin.done).then(load)}><X aria-hidden />{bn ? "পাঠাব না" : "Do not send"}</Button>}
                  {["failed", "skipped"].includes(m.status) && !["password_reset", "login_code"].includes(m.kind) && <Button size="sm" variant="ghost" onClick={() => act(() => rpc("admin_email_action", { _id: m.id, _do: "retry" }), t.admin.done).then(load)}><RotateCcw aria-hidden />{bn ? "আবার পাঠান" : "Send again"}</Button>}
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </AdminPage>
  );
}
