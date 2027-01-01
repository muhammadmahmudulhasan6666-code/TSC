import { ArrowRight, BadgeCheck, Bell, BookOpen, GraduationCap, Megaphone, Pencil, Plus, Search, Settings, ShieldCheck, UserPlus, Users, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { useLocale } from "~/i18n";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { Card, CardBody } from "~/components/ui/card";
import { CountUp } from "~/components/fx/count-up";
import { AppSetup } from "~/components/site/app-setup";
import { ActivityList, type Ev } from "~/components/admin/activity";
import { Board, useBoard, useWaiting } from "~/components/admin/board";
import { AdminPage, act, rpc } from "~/components/admin/kit";
import { useAuth } from "~/lib/auth";
import { onLive } from "~/lib/backend";
import { useKpis } from "~/components/admin/shell";

export const meta = () => [{ title: "Admin | TSC" }, { name: "robots", content: "noindex" }];

type K = Record<string, number> & { signups_by_day: { day: string; n: number }[]; revenue_by_service: { service: string; bdt: number }[] };

/** Who is in, what waits today, and the things an admin does most. */
function Hero({ todo, first, signups }: { todo: number | null; first?: { label: string; to: string }; signups: number | null }) {
  const { href, locale, t } = useLocale();
  const { me, refresh } = useAuth();
  const bn = locale === "bn";
  const h = new Date().getHours();
  const hello = h < 5 || h >= 19 ? ["শুভ রাত্রি", "Good evening"] : h < 12 ? ["শুভ সকাল", "Good morning"] : h < 16 ? ["শুভ দুপুর", "Good afternoon"] : ["শুভ বিকেল", "Good afternoon"];
  const rename = () => {
    const name = window.prompt(bn ? "আপনার নাম" : "Your name", me?.fullName ?? "")?.trim();
    if (name) act(() => rpc("set_my_name", { _name: name }), t.admin.done).then(refresh);
  };
  const quick: [string, string, typeof Bell][] = [
    [bn ? "User খুঁজুন" : "Find a user", "/admin/users", Search],
    [bn ? "সবাইকে জানান" : "Tell everyone", "/admin/broadcast", Megaphone],
    [bn ? "অভিভাবকের হয়ে Post" : "Post for a guardian", "/tuition-posts/new?for=guardian", Plus],
    [bn ? "দাম ও Settings" : "Prices & settings", "/admin/settings", Settings],
  ];
  return (
    <section className="relative isolate overflow-hidden rounded-[28px] bg-[linear-gradient(130deg,#120a0c_0%,#6d0a24_52%,#0b4a38_100%)] p-6 text-white shadow-[var(--shadow-lift)] sm:p-9">
      <img src="/brand/tsc-logo-384.webp" alt="" className="absolute -right-8 -top-8 -z-10 size-52 rounded-[48px] opacity-25 [mask-image:linear-gradient(225deg,#000,transparent_75%)] sm:size-72" />
      <p className="text-white/80">{formatDate(new Date().toISOString(), locale, { weekday: "long", day: "numeric", month: "long" })}</p>
      <h1 className="mt-2 text-3xl leading-tight text-white [overflow-wrap:anywhere] sm:text-5xl">
        {hello[bn ? 0 : 1]}, {me?.fullName ?? "Admin"}
        {!me?.tscId && (
          <button type="button" onClick={rename} aria-label={bn ? "নাম বদলান" : "Change name"} className="ml-3 inline-grid size-10 place-items-center rounded-full bg-white/12 align-middle hover:bg-white/20">
            <Pencil className="size-4" aria-hidden />
          </button>
        )}
      </h1>
      <p className="mt-3 max-w-xl text-lg text-white/90">
        {todo === null
          ? bn ? "আজকের হিসাব আনছি" : "Getting today's numbers"
          : todo > 0
            ? bn ? `আজ ${formatNumber(todo, locale)}টা কাজ আপনার সিদ্ধান্তের অপেক্ষায়।` : `${todo} things are waiting for your decision today.`
            : bn ? "সব কাজ শেষ। TSC সুন্দরভাবে চলছে।" : "Everything is done. TSC is running well."}
        {!!signups && (bn ? ` গত ৭ দিনে ${formatNumber(signups, locale)} জন নতুন এসেছেন।` : ` ${signups} new people joined in the last 7 days.`)}
      </p>
      {first && (
        <Link to={href(first.to)} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-[24px] bg-white px-6 py-2.5 font-bold text-[#8d0c2c] transition-transform hover:-translate-y-0.5">
          {bn ? "শুরু করুন" : "Start"}: {first.label}
          <ArrowRight className="size-5 shrink-0" aria-hidden />
        </Link>
      )}
      <ul className="mt-6 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {quick.map(([label, to, Icon]) => (
          <li key={to}>
            <Link to={href(to)} className="flex h-full min-h-12 items-center gap-2 rounded-2xl bg-white/12 px-3.5 py-2 text-[0.92rem] font-bold leading-snug hover:bg-white/20">
              <Icon className="size-4 shrink-0" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function AdminHome() {
  const { t, href, locale } = useLocale();
  const x = t.admin;
  const k = useKpis() as K | null;
  const bn = locale === "bn";

  const tiles: [string, number | undefined, typeof Bell, string, boolean?][] = [
    [x.kpi.users, k?.users, Users, "/admin/users"],
    [x.kpi.teachers, k?.teachers, GraduationCap, "/admin/users?role=teacher"],
    [x.kpi.students, k?.students, BookOpen, "/admin/users?role=student"],
    [x.kpi.verified, k?.verified_teachers, BadgeCheck, "/admin/verification"],
    [x.kpi.pending, k?.pending_verification, ShieldCheck, "/admin/verification"],
    [x.kpi.signups7, k?.signups_7d, UserPlus, "/admin/activity"],
    [x.kpi.revenueMonth, k?.revenue_month, Wallet, "/admin/payments", true],
    [x.kpi.revenueTotal, k?.revenue_total, Wallet, "/admin/payments", true],
  ];
  const board = useBoard(), open = useWaiting(board);
  const [feed, setFeed] = useState<Ev[] | null>(null);
  useEffect(() => {
    const load = () => rpc<Ev[]>("admin_activity", { _limit: 6 }).then((r) => setFeed((r ?? []).slice(0, 6)), () => {});
    load();
    return onLive("notifications", load);
  }, []);
  const maxDay = Math.max(1, ...(k?.signups_by_day ?? []).map((d) => d.n));

  return (
    <AdminPage title={x.title} hideTitle>
      <Hero todo={open && open.reduce((a, q) => a + q.n, 0)} first={open?.[0] && { label: open[0].label, to: open[0].to }} signups={k?.signups_7d ?? null} />
      {open && open.length > 0 && (
        <Card tint="rose">
          <CardBody>
            <h2 className="text-xl">{x.needsAttention}</h2>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              {open.map((q) => (
                <li key={q.key}>
                  <Link to={href(q.to)} className="flex items-center gap-3 rounded-2xl bg-surface/70 px-4 py-3 hover:bg-surface">
                    <q.icon className="size-5 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 flex-1"><b className="block">{q.label}</b><span className="text-sm text-muted">{q.state}</span></span>
                    <span className="tabular rounded-full bg-primary px-2.5 py-0.5 text-sm font-bold text-on-primary">{formatNumber(q.n, locale)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}
      <section className="grid gap-3">
        <div><h2 className="text-2xl">{bn ? "সব feature এক নজরে" : "Every feature at a glance"}</h2><p className="text-muted">{bn ? "যে সংখ্যায় চাপ দেবেন, ঠিক সেই তালিকাটা খুলবে।" : "Press a number to open exactly that list."}</p></div>
        <Board data={board} />
      </section>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([label, n, Icon, to, money]) => (
          <Link key={label} to={href(to)} className="glass lift min-w-0 rounded-[22px] p-4">
            <span className="grid size-10 place-items-center rounded-xl bg-primary/10 text-primary">
              <Icon className="size-5" aria-hidden />
            </span>
            <dd className="tabular mt-3 text-2xl font-bold sm:text-3xl">{n === undefined ? "…" : money ? formatTaka(n, locale) : <CountUp value={n} locale={locale} />}</dd>
            <dt className="mt-1 text-sm leading-snug text-muted">{label}</dt>
          </Link>
        ))}
      </dl>

      {k && k.signups_by_day.length > 0 && (
        <Card>
          <CardBody>
            <h2 className="text-lg">{bn ? "গত ৩০ দিনে নতুন signup" : "Signups: last 30 days"}</h2>
            <div className="mt-4 flex h-28 items-end gap-1" role="img" aria-label="signups per day">
              {k.signups_by_day.map((d) => (
                <div key={d.day} className="flex-1 rounded-t-md bg-[image:var(--grad-primary)]" style={{ height: `${(d.n / maxDay) * 100}%` }} title={`${d.day}: ${d.n}`} />
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      <AppSetup />

      <section className="grid gap-3">
        <div className="flex items-end justify-between gap-3">
          <h2 className="text-xl">{bn ? "এইমাত্র TSC-তে" : "Just now on TSC"}</h2>
          <Link to={href("/admin/activity")} className="shrink-0 font-bold text-primary hover:underline">
            {bn ? "সব দেখুন" : "See all"}
          </Link>
        </div>
        {feed ? <ActivityList rows={feed} /> : <div className="h-40 animate-pulse rounded-[22px] bg-text/6" />}
      </section>
    </AdminPage>
  );
}
