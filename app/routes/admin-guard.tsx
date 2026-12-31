import { Check, ExternalLink, EyeOff, ShieldCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { cn } from "~/lib/cn";
import { formatDate, formatNumber } from "~/lib/format";
import type { PersonCard } from "~/lib/money";
import { AdminPage, Spinner, Stats, Tabs, act, rpc } from "~/components/admin/kit";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";

export const meta = () => [{ title: "TSCI Guard: TSC Admin" }, { name: "robots", content: "noindex" }];

interface Row { id: string; source: string; user_id: string | null; kind: string; high: number; why: string; excerpt: string; status: string; created_at: string; person: PersonCard }
interface Data { open: number; week: { kind: string; n: number }[]; rows: Row[] }
const KIND: Record<string, [string, string]> = {
  abuse: ["খারাপ আচরণ", "Abuse"], contact: ["যোগাযোগের তথ্য", "Contact details"], link: ["বাইরের link", "Link"], secret: ["গোপন তথ্য", "Secret shared"], false_info: ["ভুল তথ্য", "False claim"], spam: ["Spam", "Spam"], quiz: ["Quiz সন্দেহ", "Quiz doubt"],
};
const PLACE: Record<string, [string, string, string]> = {
  room_messages: ["আড্ডা ঘর", "Room", "/admin/guard"],
  community_posts: ["আলাপ-সালাপ post", "Community post", "/admin/content"], community_comments: ["আলাপ-সালাপ মন্তব্য", "Comment", "/admin/content"], tuition_posts: ["Tuition Post", "Tuition post", "/admin/posts"], reviews: ["Review", "Review", "/admin/quality"],
  notes: ["MyNotes", "MyNotes", "/admin/mynotes"], trial_bookings: ["Trial", "Trial", "/admin/quality"], profile_change_requests: ["Profile পরিবর্তন", "Profile change", "/admin/moderation"], messages: ["বার্তা", "Message", "/admin/messages"], support_requests: ["Support", "Support", "/admin/support"], quiz_runs: ["Quiz Vault", "Quiz Vault", "/admin/league"],
};

export default function AdminGuard() {
  const { locale, href } = useLocale();
  const b = locale === "bn" ? 0 : 1, n = (v: number) => formatNumber(v, locale), say = (bn: string, en: string) => (b ? en : bn);
  const [d, setD] = useState<Data | null>(null);
  const [tab, setTab] = useState<"open" | "done">("open");
  const load = useCallback(() => rpc<Data>("admin_guard", { _open: tab === "open" }).then(setD).catch(() => {}), [tab]);
  useEffect(() => void load(), [load]);
  const decide = (id: string, ok: boolean) => act(() => rpc("admin_guard_decide", { _id: id, _ok: ok }), say("হয়ে গেছে", "Done")).then(() => void load());
  return (
    <AdminPage title={say("TSCI-র পাহারা", "TSCI guard")}>
      <p className="max-w-2xl text-muted">{say("TSCI প্রতি ১৫ মিনিটে নতুন post, মন্তব্য, বার্তা আর quiz দেখে। সন্দেহ হলে এখানে জানায়, খারাপ মন্তব্য সঙ্গে সঙ্গে লুকায়। কাউকে বের করার সিদ্ধান্ত শুধু আপনার।", "Every 15 minutes TSCI reads new posts, comments, messages and quiz runs. It reports doubts here and hides bad comments at once. Removing a person is only ever your decision.")}</p>
      {!d ? (
        <Spinner />
      ) : (
        <>
          {d.week.length > 0 && <Stats items={d.week.slice(0, 4).map((w) => [`${KIND[w.kind]?.[b] ?? w.kind} · ${say("৭ দিন", "7 days")}`, n(w.n)] as [string, string])} />}
          <Tabs value={tab} onChange={setTab} items={[["open", say("দেখা বাকি", "To check"), d.open], ["done", say("দেখা হয়েছে", "Checked")]]} />
          {d.rows.length === 0 ? (
            <Card><CardBody className="grid justify-items-center gap-3 py-12 text-center text-muted"><ShieldCheck className="size-12 text-brand" aria-hidden />{say("সব ঠিকঠাক। নতুন কিছু ধরা পড়লে এখানেই দেখবেন।", "All clear. Anything new will appear here.")}</CardBody></Card>
          ) : (
            <ul className="grid gap-3">
              {d.rows.map((r) => (
                <li key={r.id}>
                  <Card tint={r.high ? "rose" : undefined}>
                    <CardBody className="grid gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <b className={cn("rounded-full px-3 py-1", r.high ? "bg-danger text-white" : "bg-gold-soft text-gold")}>{KIND[r.kind]?.[b] ?? r.kind}</b>
                        <span className="text-muted">{PLACE[r.source]?.[b] ?? r.source} · {formatDate(r.created_at, locale, { dateStyle: "medium", timeStyle: "short" })}</span>
                      </div>
                      <p className="font-bold">{r.why}</p>
                      <p className="whitespace-pre-line rounded-2xl bg-surface/80 p-3 text-sm [overflow-wrap:anywhere]">{r.excerpt}</p>
                      <div className="flex flex-wrap items-center gap-2">
                        {r.source === "room_messages" && r.user_id && <Button size="sm" variant="ghost" onClick={() => void act(() => rpc("admin_room_mute", { _user: r.user_id, _days: 7 }), say("৭ দিন লেখা বন্ধ", "Muted for 7 days"))}><EyeOff aria-hidden />{say("৭ দিন লেখা বন্ধ", "Mute for 7 days")}</Button>}
                        {tab === "open" ? (
                          <>
                            <Button size="sm" variant="secondary" onClick={() => decide(r.id, true)}><Check aria-hidden />{say("ঠিক আছে, রাখুন", "It is fine")}</Button>
                            <Button size="sm" onClick={() => decide(r.id, false)}><EyeOff aria-hidden />{r.source === "quiz_runs" ? say("League থেকে বাদ", "Remove from Quiz Vault") : r.source === "community_comments" ? say("লুকিয়ে রাখুন", "Keep hidden") : say("ব্যবস্থা নিয়েছি", "Dealt with")}</Button>
                          </>
                        ) : (
                          <span className="text-sm font-bold text-muted">{r.status === "fine" ? say("ঠিক ছিল", "Was fine") : say("ব্যবস্থা নেওয়া হয়েছে", "Acted on")}</span>
                        )}
                        <Link to={href(PLACE[r.source]?.[2] ?? "/admin")} className="inline-flex min-h-10 items-center gap-1.5 px-2 text-sm font-bold text-primary">{say("যেখানে লেখা", "Open the place")}<ExternalLink className="size-3.5" aria-hidden /></Link>
                        {r.user_id && <Link to={href(`/admin/users?open=${r.user_id}`)} className="inline-flex min-h-10 items-center px-2 text-sm font-bold text-primary">{r.person?.full_name || r.person?.tsc_id || say("User দেখুন", "Open user")}</Link>}
                      </div>
                    </CardBody>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </AdminPage>
  );
}
