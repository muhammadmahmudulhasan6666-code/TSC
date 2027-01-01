import { CheckCircle2, CircleAlert, RefreshCw } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { formatDate, formatNumber } from "~/lib/format";
import { useAuth } from "~/lib/auth";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { AdminPage, Spinner, Stats, rpc } from "~/components/admin/kit";

export const meta = () => [{ title: "System health: TSC Admin" }, { name: "robots", content: "noindex" }];

interface D { sessions: number; push: number; files: number; mail: { today: number; limit: number; failed: number }; checks: [string, number][]; live: boolean; size: number; sockets: number; reads?: number; backup: string | null }
const CHECK: Record<string, [bn: string, en: string, to: string]> = {
  no_phone: ["Verified teacher, কিন্তু নিজের নম্বর দেননি", "Verified teachers without a phone number", "/admin/users"],
  late_payments: ["২৪ ঘণ্টার বেশি যাচাইয়ের অপেক্ষায় payment", "Payments waiting over 24 hours", "/admin/payments"],
  late_refunds: ["৩ দিনের বেশি বাকি থাকা টাকা ফেরত", "Refunds due for over 3 days", "/admin/payments"],
  late_support: ["২ দিনের বেশি উত্তর না পাওয়া support request", "Support requests unanswered for 2 days", "/admin/support"],
  stuck_unlocks: ["সময় পার হয়েও আটকে থাকা Unlock", "Unlocks stuck past their time", "/admin/unlocks"],
  login_failures: ["গত ১ ঘণ্টায় ভুল password", "Wrong passwords in the last hour", "/admin/audit"],
};

export default function AdminHealth() {
  const { locale, href, t } = useLocale();
  const { me } = useAuth();
  const bn = locale === "bn";
  const [d, setD] = useState<D | null>(null);
  const load = useCallback(() => rpc<D | null>("admin_health").then(setD), []);
  useEffect(() => { load(); }, [load]);
  const n = (v: number) => formatNumber(v, locale);
  if (me && !me.roles.includes("super_admin")) return <AdminPage title={bn ? "System-এর অবস্থা" : "System health"}><p className="text-muted">{t.admin.superOnly}</p></AdminPage>;
  return (
    <AdminPage title={bn ? "System-এর অবস্থা" : "System health"} actions={<Button size="sm" variant="secondary" onClick={load}><RefreshCw aria-hidden />{bn ? "আবার দেখুন" : "Check again"}</Button>}>
      {!d ? <Spinner /> : (
        <>
          <Stats items={[
            [bn ? "Database" : "Database size", d.size ? `${n(Math.round(d.size / 104857.6) / 10)} MB` : "–"],
            [bn ? "শেষ backup" : "Last backup", d.backup ? formatDate(d.backup, locale, { dateStyle: "medium" }) : bn ? "আজ রাতে হবে" : "Tonight"],
            [bn ? "আজকের database সীমা" : "Today's database allowance", d.reads === undefined ? "–" : `${n(d.reads)}%`, (d.reads ?? 0) > 60],
            [bn ? "এখন site-এ আছেন" : "Online now", n(d.sockets ?? 0)],
            [bn ? "Login করা device" : "Signed-in devices", n(d.sessions)],
            [bn ? "Push চালু device" : "Devices with push", n(d.push)],
            [bn ? "২৪ ঘণ্টায় email" : "E-mail in 24 hours", `${n(d.mail.today)} / ${n(d.mail.limit)}`],
            [bn ? "যায়নি এমন email" : "Failed e-mail", n(d.mail.failed), d.mail.failed > 0],
            [bn ? "জমা রাখা ফাইল" : "Stored files", n(d.files)],
          ]} />
          <Card><CardBody className="grid gap-2">
            <h2 className="text-lg">{bn ? "নিয়মিত যা দেখা দরকার" : "Worth a look"}</h2>
            {d.checks.map(([k, v]) => (
              <Link key={k} to={href(CHECK[k][2])} className="flex items-center gap-3 rounded-2xl bg-surface/70 px-4 py-3 hover:bg-surface">
                {v ? <CircleAlert className="size-5 shrink-0 text-gold" aria-hidden /> : <CheckCircle2 className="size-5 shrink-0 text-brand" aria-hidden />}
                <span className="min-w-0 flex-1">{CHECK[k][bn ? 0 : 1]}</span>
                <b className="tabular">{n(v)}</b>
              </Link>
            ))}
          </CardBody></Card>
        </>
      )}
    </AdminPage>
  );
}
