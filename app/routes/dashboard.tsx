import { leagueText } from "~/content/league";
import { BadgeRow } from "~/components/league/badges";
import type { Badge as LBadge, Honours } from "~/lib/league";
import { getMcq, type McqHome } from "~/lib/mcq";
import { classText } from "~/content/class-exam";
import { courseText, teachText } from "~/content/courses";
import { McqNumbers } from "~/components/mcq/numbers";
import { lightPhoto } from "~/lib/hue";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  Bell,
  CalendarCheck,
  Camera,
  CreditCard,
  Eye,
  FileCheck2,
  Gift,
  Heart,
  Inbox,
  KeyRound,
  GraduationCap,
  LayoutDashboard,
  Megaphone,
  MessageCircle,
  Pin,
  Rocket,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  UserRound,
  Users,
  Zap,
  BookOpenCheck,
} from "lucide-react";
import { useEffect, useState } from "react";
import { NextSprint } from "~/components/sprint/next-sprint";
import { Link, Navigate } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { useLocale } from "~/i18n";
import type { Trust } from "~/lib/api";
import { TrustCard } from "~/components/teachers/trust";
import { AppSetup } from "~/components/site/app-setup";
import { OutcomeCards } from "~/components/site/outcome-card";
import { isAdminRole, useRequireAuth } from "~/lib/auth";
import { formatDate, formatNumber, formatTaka } from "~/lib/format";
import { Badge } from "~/components/ui/badge";
import { Button } from "~/components/ui/button";
import { Card, CardBody } from "~/components/ui/card";
import { CountUp } from "~/components/fx/count-up";
import { Reveal, Stagger } from "~/components/fx/reveal";
import { rpc } from "~/lib/backend";

export const meta = () => [{ title: "Dashboard | TSC" }, { name: "robots", content: "noindex" }];

interface Summary {
  student: { tsc_id: string; completion: number; open_posts: number; hand_raises: number } | null;
  teacher: { trust?: Trust; tsc_id: string; verification_status: string; completion: number; average_rating: number; total_reviews: number; documents: number; views_30d: number; views_total: number; boosted: boolean } | null;
  pending_payments: number;
  incoming_requests: number;
  trials_requested: number;
  trials_upcoming: number;
  trials_to_confirm: number;
  to_review: number;
  unlocks_accepted: number;
  matches_open: number;
  unread_messages: number;
  notices: { id: string; title: string; body: string; link: string | null; pinned: boolean; published_at: string }[];
}

type Step = { key: string; label: string; to: string; icon: typeof Bell; tone: "rose" | "gold" | "violet" | "mint" };

const WELCOME_KEY = "tsc-welcome-seen";

/** Old-site members see a one-time "welcome to the new TSC" sheet. */
function WelcomeBack() {
  const { t, href } = useLocale();
  const x = t.hub;
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      setOpen(!localStorage.getItem(WELCOME_KEY));
    } catch {
      /* ignore */
    }
  }, []);
  const close = () => {
    try {
      localStorage.setItem(WELCOME_KEY, "1");
    } catch {
      /* ignore */
    }
    setOpen(false);
  };
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[60] grid place-items-end bg-black/40 p-3 backdrop-blur-sm sm:place-items-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={close}>
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-title"
            className="glass glass-strong w-full max-w-md rounded-[28px] p-6 shadow-[var(--shadow-lift)]"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", stiffness: 260, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="welcome-title" className="text-2xl">
              {x.welcomeTitle}
            </h2>
            <p className="mt-3 text-muted">{x.welcomeBody}</p>
            <div className="mt-6 grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={close}>
                {x.welcomeLater}
              </Button>
              <Button asChild onClick={close}>
                <Link to={href("/dashboard/profile")}>{x.welcomeCta}</Link>
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function Dashboard() {
  const { t, href, locale } = useLocale();
  const d = t.dash;
  const x = t.hub;
  const lt = leagueText(locale);
  const [badges, setBadges] = useState<LBadge[]>([]);
  const { me } = useRequireAuth();
  const [sum, setSum] = useState<Summary | null>(null);
  const [voucher, setVoucher] = useState<number | null>(null);
  const [mcq, setMcq] = useState<McqHome | null>(null);
  const isAdmin = isAdminRole(me);

  useEffect(() => {
    if (!me) return;
    rpc("my_honours").then(({ data }) => setBadges((data as Honours | null)?.badges ?? []));
    if (!me.roles.includes("teacher")) getMcq().then(setMcq).catch(() => {});
    rpc("my_dashboard").then(({ data }) => setSum(data as Summary));
    rpc("my_vouchers").then(({ data }) => setVoucher(((data as { amount_bdt: number }[]) ?? []).reduce((s, v) => s + v.amount_bdt, 0) || null));
  }, [me]);

  if (!me) return <div className="min-h-[60svh]" aria-busy="true" />;

  // An admin without a student or teacher profile has nothing here.
  if (isAdmin && !me.tscId) return <Navigate to={href("/admin")} replace />;

  const isTeacher = me.roles.includes("teacher");
  const tch = sum?.teacher;
  const steps: Step[] = [];
  if (sum) {
    const s = x.steps;
    if (sum.unread_messages) steps.push({ key: "msg", label: s.messages, to: "/dashboard/messages", icon: MessageCircle, tone: "violet" });
    if (sum.incoming_requests) steps.push({ key: "inc", label: s.incoming, to: "/dashboard/requests", icon: Inbox, tone: "rose" });
    if (sum.trials_requested) steps.push({ key: "tr", label: s.trialsRequested, to: "/dashboard/trials", icon: CalendarCheck, tone: "rose" });
    if (sum.trials_to_confirm) steps.push({ key: "tc", label: s.toConfirm, to: "/dashboard/trials", icon: CalendarCheck, tone: "gold" });
    if (sum.to_review) steps.push({ key: "rv", label: s.toReview, to: "/dashboard/trials", icon: Star, tone: "gold" });
    if (sum.pending_payments) steps.push({ key: "pay", label: s.payProof, to: "/dashboard/payments", icon: CreditCard, tone: "gold" });
    if (tch) {
      if (["pending", "rejected"].includes(tch.verification_status) && tch.documents === 0) steps.push({ key: "doc", label: s.uploadDocs, to: "/dashboard/profile", icon: FileCheck2, tone: "rose" });
      else if (tch.verification_status === "under_review") steps.push({ key: "ur", label: s.underReview, to: "/dashboard/profile", icon: ShieldCheck, tone: "mint" });
      if (tch.completion < 80) steps.push({ key: "cp", label: s.completeProfile, to: "/dashboard/profile", icon: UserRound, tone: "violet" });
      if (["verified", "active"].includes(tch.verification_status) && !tch.boosted && tch.completion >= 80) steps.push({ key: "bo", label: s.boost, to: "/dashboard/profile", icon: Rocket, tone: "gold" });
    } else {
      if ((sum.student?.completion ?? 100) < 60) steps.push({ key: "cp", label: s.completeProfile, to: "/dashboard/profile", icon: UserRound, tone: "violet" });
      if (!sum.unlocks_accepted && !sum.matches_open && !sum.student?.open_posts) steps.push({ key: "find", label: s.findTeacher, to: "/teachers", icon: Search, tone: "mint" });
    }
  }
  const [first, ...rest] = steps;

  const stats: [number | undefined, string, typeof Eye][] = tch
    ? [
        [tch.views_30d, x.stats.views30, Eye],
        [tch.views_total, x.stats.viewsTotal, Eye],
        [tch.total_reviews ? Number(tch.average_rating) : 0, x.stats.rating, Star],
        [tch.completion, x.stats.completion, BadgeCheck],
      ]
    : [
        [sum?.student?.open_posts, x.stats.posts, Megaphone],
        [sum?.student?.hand_raises, x.stats.raises, Sparkles],
        [sum?.unlocks_accepted, x.stats.unlocks, KeyRound],
        [sum?.trials_upcoming, x.stats.upcoming, CalendarCheck],
      ];

  const links = [
    isAdmin && { to: "/admin", icon: LayoutDashboard, label: "Admin Panel", tint: "violet" as const },
    { to: "/dashboard/profile", icon: UserRound, label: t.account.title, tint: "rose" as const },
    !isTeacher && { to: "/dashboard/posts", icon: Megaphone, label: t.posts.myPosts, tint: "mint" as const },
    isTeacher && { to: "/tuition-posts", icon: Megaphone, label: t.posts.boardTitle, tint: "mint" as const },
    { to: "/dashboard/unlocks", icon: KeyRound, label: t.unlock.myTitle, tint: "rose" as const },
    { to: "/dashboard/requests", icon: Inbox, label: t.unlock.requestsTitle, tint: "violet" as const },
    { to: "/dashboard/trials", icon: CalendarCheck, label: t.trial.myTitle, tint: "mint" as const },
    !isTeacher && { to: "/dashboard/saved", icon: Heart, label: t.saved.title, tint: "rose" as const },
    { to: "/dashboard/matches", icon: Zap, label: isTeacher ? t.match.teacherTitle : t.match.myTitle, tint: "violet" as const },
    { to: "/dashboard/payments", icon: CreditCard, label: x.payments, tint: "gold" as const },
    { to: "/dashboard/messages", icon: MessageCircle, label: x.messagesTitle, tint: "mint" as const },
    { to: "/dashboard/honours", icon: Award, label: lt.honours, tint: "gold" as const },
    { to: "/dashboard/courses", icon: GraduationCap, label: courseText(locale).mine, tint: "mint" as const },
    isTeacher && { to: "/dashboard/pro", icon: Sparkles, label: locale === "bn" ? "TSC Pro: প্রথম মাস free" : "TSC Pro: first month free", tint: "violet" as const },
    isTeacher && { to: "/dashboard/teaching", icon: GraduationCap, label: teachText(locale).title, tint: "gold" as const },
    { to: "/solve", icon: Camera, label: "TSCI Solve", tint: "rose" as const },
    { to: "/mcq", icon: BookOpenCheck, label: "TSC MCQ", tint: "violet" as const },
    isTeacher ? { to: "/dashboard/exams", icon: FileCheck2, label: classText(locale).title, tint: "rose" as const } : { to: "/dashboard/class", icon: FileCheck2, label: classText(locale).desk, tint: "rose" as const },
    (isTeacher || isAdmin) && { to: "/dashboard/students", icon: Users, label: lt.students, tint: "mint" as const },
    { to: "/mathsprint", icon: Star, label: "MathSprint", tint: "gold" as const },
    { to: "/dashboard/library", icon: Heart, label: t.mod.library, tint: "violet" as const },
    { to: "/knowledge", icon: Sparkles, label: t.mod.knowledgeTitle, tint: "gold" as const },
    { to: "/dashboard/selling", icon: CreditCard, label: t.mod.sell, tint: "mint" as const },
    { to: "/dashboard/referral", icon: Gift, label: t.mod.referTitle, tint: "rose" as const },
    { to: "/support", icon: Inbox, label: t.mod.supportTitle, tint: "violet" as const },
  ].filter(Boolean) as { to: string; icon: typeof Bell; label: string; tint: "rose" | "violet" | "gold" | "mint" }[];

  return (
    <div className="container-page grid grid-cols-1 gap-5 pb-28 pt-8 sm:pt-12 [&>*]:min-w-0">
      {me.isLegacy && <WelcomeBack />}

      {/* Identity */}
      <Reveal from="blur">
        <Card>
          <CardBody className="flex items-center gap-4">
            <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-[20px] bg-[image:var(--grad-primary)] text-2xl font-bold text-white shadow-[var(--glow-primary)]">
              {me.photoUrl ? <img src={lightPhoto(me.photoUrl)} alt="" className="size-full object-cover" /> : (me.fullName ?? me.email).slice(0, 1).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-muted">{d.hello}</p>
              <h1 className="break-words text-2xl [overflow-wrap:anywhere] sm:text-3xl">{me.fullName ?? me.email.split("@")[0]}</h1>
              <div className="mt-2 flex flex-wrap gap-2">
                {me.roles.map((r) => (
                  <Badge key={r} tone={r === "super_admin" || r === "admin" ? "certified" : "verified"}>
                    {d.role[r]}
                  </Badge>
                ))}
                {me.tscId && <Badge>{`${t.common.tscId}: ${me.tscId}`}</Badge>}
              </div>
              {badges.length > 0 && (
                <Link to={href("/dashboard/honours")} className="mt-3 block" aria-label={lt.honours}>
                  <BadgeRow badges={badges} max={3} />
                </Link>
              )}
            </div>
          </CardBody>
        </Card>
      </Reveal>

      {!isTeacher && <NextSprint />}

      <AppSetup />

      {tch?.trust && <TrustCard trust={tch.trust} own />}

      {/* Next step */}
      <Reveal from="up" delay={0.05}>
        <Card tint={first?.tone ?? "mint"}>
          <CardBody className="grid gap-4">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">{x.nextTitle}</p>
            {!sum ? (
              <div className="h-12 animate-pulse rounded-2xl bg-text/6" />
            ) : first ? (
              <Link to={href(first.to)} className="group flex items-center gap-4">
                <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[image:var(--grad-primary)] text-white shadow-[var(--glow-primary)]">
                  <first.icon className="size-7" aria-hidden />
                </span>
                <span className="min-w-0 flex-1 text-lg font-bold sm:text-xl">{first.label}</span>
                <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            ) : (
              <p className="text-lg font-bold">{x.allDone}</p>
            )}
            {rest.length > 0 && (
              <ul className="grid gap-2 border-t border-border pt-3">
                {rest.map((s) => (
                  <li key={s.key}>
                    <Link to={href(s.to)} className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm hover:bg-text/5">
                      <s.icon className="size-4 shrink-0 text-muted" aria-hidden />
                      <span className="min-w-0 flex-1">{s.label}</span>
                      <ArrowRight className="size-4 shrink-0 text-muted" aria-hidden />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </Reveal>

      {/* Stats */}
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map(([n, label, Icon]) => (
          <div key={label} className="glass min-w-0 rounded-[22px] p-4">
            <Icon className="size-5 text-muted" aria-hidden />
            <dd className="tabular mt-2 text-3xl font-bold">{n === undefined ? "…" : <CountUp value={n} locale={locale} />}</dd>
            <dt className="text-sm leading-snug text-muted">{label}</dt>
          </div>
        ))}
      </dl>

      {voucher && (
        <Reveal from="left">
          <Card tint="gold">
            <CardBody className="flex items-center gap-4">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-[var(--chip)] text-gold">
                <Gift className="size-6" aria-hidden />
              </span>
              <div>
                <h2 className="text-xl">{d.voucherTitle}</h2>
                <p className="text-muted">
                  {d.voucherBody} <b className="tabular text-text">{formatTaka(voucher, locale)}</b>
                </p>
              </div>
            </CardBody>
          </Card>
        </Reveal>
      )}

      <OutcomeCards />

      {sum && sum.notices.length > 0 && (
        <Reveal from="up">
          <Card>
            <CardBody>
              <h2 className="flex items-center gap-2 text-xl">
                <Bell className="size-5 text-primary" aria-hidden />
                {x.notices}
              </h2>
              <ul className="mt-4 grid gap-3">
                {sum.notices.map((n) => (
                  <li key={n.id} className="rounded-2xl bg-surface/70 p-4">
                    <p className="flex items-center gap-2 font-bold">
                      {n.pinned && <Pin className="size-4 shrink-0 text-primary" aria-hidden />}
                      {n.title}
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted">{n.body}</p>
                    <p className="mt-2 flex items-center justify-between gap-2 text-xs text-muted">
                      {formatDate(n.published_at, locale, { dateStyle: "medium" })}
                      {n.link && (
                        <a href={n.link} className="font-bold text-primary hover:underline">
                          →
                        </a>
                      )}
                    </p>
                  </li>
                ))}
              </ul>
            </CardBody>
          </Card>
        </Reveal>
      )}

      {mcq?.me && (
        <section className="grid gap-3">
          <h2 className="mt-2 text-lg font-bold text-muted">TSC MCQ</h2>
          <McqNumbers d={mcq} short />
        </section>
      )}

      <h2 className="mt-2 text-lg font-bold text-muted">{x.shortcuts}</h2>
      <Stagger step={0.04} className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {links.map(({ to, icon: Icon, label, tint }) => (
          <Card key={to} tint={tint}>
            <Link to={href(to)} className="group flex items-center gap-3 p-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-[var(--chip)] text-[var(--accent)]">
                <Icon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 font-bold">{label}</span>
              {to === "/dashboard/messages" && !!sum?.unread_messages && <span className="tabular rounded-full bg-primary px-2 text-xs font-bold text-on-primary">{formatNumber(sum.unread_messages, locale)}</span>}
              <ArrowRight className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-1" aria-hidden />
            </Link>
          </Card>
        ))}
      </Stagger>
    </div>
  );
}
