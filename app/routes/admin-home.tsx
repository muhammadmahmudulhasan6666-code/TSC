import {
  ArrowRight,
  BadgeCheck,
  Bell,
  BookOpen,
  Calculator,
  CreditCard,
  FileSearch,
  Headphones,
  History,
  Image,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  Settings,
  ShieldCheck,
  Star,
  UserCog,
  Users,
  Zap,
} from "lucide-react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { formatNumber, formatTaka } from "~/lib/format";
import { Card, CardBody } from "~/components/ui/card";
import { CountUp } from "~/components/fx/count-up";
import { Stagger } from "~/components/fx/reveal";
import { AdminPage } from "~/components/admin/kit";
import { useKpis } from "~/components/admin/shell";

export const meta = () => [{ title: "Admin — TSC" }, { name: "robots", content: "noindex" }];

type K = Record<string, number> & { signups_by_day: { day: string; n: number }[]; revenue_by_service: { service: string; bdt: number }[] };

export default function AdminHome() {
  const { t, href, locale } = useLocale();
  const x = t.admin;
  const k = useKpis() as K | null;
  const bn = locale === "bn";

  const tiles: [string, number | undefined, boolean?][] = [
    [x.kpi.users, k?.users],
    [x.kpi.teachers, k?.teachers],
    [x.kpi.students, k?.students],
    [x.kpi.verified, k?.verified_teachers],
    [x.kpi.pending, k?.pending_verification],
    [x.kpi.signups7, k?.signups_7d],
    [x.kpi.revenueMonth, k?.revenue_month, true],
    [x.kpi.revenueTotal, k?.revenue_total, true],
  ];
  const queues: [string, number | undefined, string, typeof Bell][] = [
    [x.queues.payments, k?.payments_to_review, "/admin/payments", CreditCard],
    [x.queues.refunds, k?.refunds_due, "/admin/payments", CreditCard],
    [x.queues.verification, k?.under_review, "/admin/verification", ShieldCheck],
    [x.queues.changes, k?.changes_pending, "/admin/moderation", UserCog],
    [x.queues.media, k?.media_pending, "/admin/moderation", Image],
    [x.queues.reviews, k?.reviews_pending, "/admin/quality", Star],
    [x.queues.posts, k?.posts_review, "/admin/posts", Megaphone],
    [x.queues.matches, k?.matches_open, "/admin/matches", Zap],
    [x.queues.trials, k?.trials_disputed, "/admin/quality", Star],
    [x.queues.support, k?.support_open, "/admin/support", Headphones],
    [x.queues.messages, k?.messages_unread, "/admin/messages", MessageCircle],
    [bn ? "MyNotes-এ নতুন নোট যাচাই" : "New notes to review", k?.notes_pending, "/admin/mynotes", BookOpen],
    [bn ? "লেখকদের টাকা পাঠানো বাকি" : "Writer payouts to send", k?.payouts_pending, "/admin/mynotes", CreditCard],
  ];
  const open = queues.filter(([, n]) => n);
  const sections: [string, string, typeof Bell][] = [
    [x.sections.users, "/admin/users", Users],
    [x.sections.verification, "/admin/verification", BadgeCheck],
    [x.sections.moderation, "/admin/moderation", FileSearch],
    [x.sections.payments, "/admin/payments", CreditCard],
    [x.sections.matches, "/admin/matches", Zap],
    [x.sections.posts, "/admin/posts", Megaphone],
    [x.sections.quality, "/admin/quality", Star],
    [x.sections.messages, "/admin/messages", MessageCircle],
    [x.sections.support, "/admin/support", Headphones],
    [x.sections.broadcast, "/admin/broadcast", Bell],
    [x.sections.mathsprint, "/admin/mathsprint", Calculator],
    [x.sections.mynotes, "/admin/mynotes", BookOpen],
    [x.sections.content, "/admin/content", LayoutDashboard],
    [x.sections.settings, "/admin/settings", Settings],
    [x.sections.audit, "/admin/audit", History],
  ];
  const maxDay = Math.max(1, ...(k?.signups_by_day ?? []).map((d) => d.n));

  return (
    <AdminPage title={x.title}>
      <p className="-mt-3 text-muted">{x.subtitle}</p>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([label, n, money]) => (
          <div key={label} className="glass min-w-0 rounded-[22px] p-4">
            <dd className="tabular text-2xl font-bold sm:text-3xl">{n === undefined ? "…" : money ? formatTaka(n, locale) : <CountUp value={n} locale={locale} />}</dd>
            <dt className="mt-1 text-sm leading-snug text-muted">{label}</dt>
          </div>
        ))}
      </dl>

      <Card tint={open.length ? "rose" : "mint"}>
        <CardBody>
          <h2 className="text-xl">{x.needsAttention}</h2>
          {!k ? (
            <div className="mt-4 h-12 animate-pulse rounded-2xl bg-text/6" />
          ) : open.length === 0 ? (
            <p className="mt-3 font-bold">{x.nothing}</p>
          ) : (
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {open.map(([label, n, to, Icon]) => (
                <li key={label}>
                  <Link to={href(to)} className="flex items-center gap-3 rounded-2xl bg-surface/70 px-4 py-3 hover:bg-surface">
                    <Icon className="size-5 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 flex-1 font-bold">{label}</span>
                    <span className="tabular rounded-full bg-primary px-2.5 py-0.5 text-sm font-bold text-on-primary">{formatNumber(n!, locale)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>

      {k && k.signups_by_day.length > 0 && (
        <Card>
          <CardBody>
            <h2 className="text-lg">{bn ? "গত ৩০ দিনে নতুন signup" : "Signups — last 30 days"}</h2>
            <div className="mt-4 flex h-28 items-end gap-1" role="img" aria-label="signups per day">
              {k.signups_by_day.map((d) => (
                <div key={d.day} className="flex-1 rounded-t-md bg-[image:var(--grad-primary)]" style={{ height: `${(d.n / maxDay) * 100}%` }} title={`${d.day}: ${d.n}`} />
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      <Stagger step={0.03} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
        {sections.map(([label, to, Icon]) => (
          <Card key={to}>
            <Link to={href(to)} className="group flex items-center gap-3 p-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 font-bold">{label}</span>
              <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </Card>
        ))}
      </Stagger>
    </AdminPage>
  );
}
