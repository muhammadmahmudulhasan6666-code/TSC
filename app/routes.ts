import { type RouteConfig, index, layout, route } from "@react-router/dev/routes";

/**
 * Every public page exists twice: Bangla at `/…` and English at `/en/…` (same module, distinct ids).
 * Add pages here as [path, file]; `PUBLIC_PATHS` feeds pre-rendering in react-router.config.ts.
 */
const publicPages: [path: string, file: string][] = [
  ["dev/styleguide", "routes/dev.styleguide.tsx"],
  ["login", "routes/login.tsx"],
  ["register", "routes/register.tsx"],
  ["forgot-password", "routes/forgot-password.tsx"],
  ["reset-password", "routes/reset-password.tsx"],
  ["dashboard", "routes/dashboard.tsx"],
  ["teachers", "routes/teachers.tsx"],
  ["tuition-posts", "routes/tuition-posts.tsx"],
  ["smart-match", "routes/smart-match.tsx"],
  ["compare", "routes/compare.tsx"],
  ["mathsprint", "routes/mathsprint.tsx"],
  ["league", "routes/league.tsx"],
  ["champions", "routes/champions.tsx"],
  ["mcq", "routes/mcq.tsx"],
  ["courses", "routes/courses.tsx"],
  ["mynotes", "routes/mynotes.tsx"],
  ["free-materials", "routes/free-materials.tsx"],
  ["alap-salap", "routes/community.tsx"],
  ["success-stories", "routes/success-stories.tsx"],
  ["support", "routes/support.tsx"],
  ["pricing", "routes/pricing.tsx"],
  ["contact", "routes/contact.tsx"],
  ["app", "routes/get-app.tsx"],
  ["how-it-works", "routes/info.tsx"],
  ["for-students", "routes/info.tsx"],
  ["for-guardians", "routes/info.tsx"],
  ["for-teachers", "routes/info.tsx"],
  ["about", "routes/info.tsx"],
  ["user-guide", "routes/info.tsx"],
  ["terms", "routes/info.tsx"],
  ["privacy-policy", "routes/info.tsx"],
  ["refund-policy", "routes/info.tsx"],
];

/** Logged-in app pages: client-rendered (SPA fallback in public/_redirects), never pre-rendered. */
const appPages: [path: string, file: string][] = [
  ["pay/:id", "routes/pay.tsx"],
  ["dashboard/unlocks", "routes/my-unlocks.tsx"],
  ["dashboard/requests", "routes/teacher-requests.tsx"],
  ["admin/payments", "routes/admin-payments.tsx"],
  ["admin", "routes/admin-home.tsx"],
  ["admin/analytics", "routes/admin-analytics.tsx"],
  ["admin/users", "routes/admin-users.tsx"],
  ["admin/verification", "routes/admin-verification.tsx"],
  ["admin/moderation", "routes/admin-moderation.tsx"],
  ["admin/teachers/:tscId", "routes/admin-teacher.tsx"],
  ["admin/settings", "routes/admin-settings.tsx"],
  ["admin/broadcast", "routes/admin-broadcast.tsx"],
  ["admin/messages", "routes/admin-messages.tsx"],
  ["admin/support", "routes/admin-support.tsx"],
  ["admin/activity", "routes/admin-activity.tsx"],
  ["admin/unlocks", "routes/admin-unlocks.tsx"],
  ["admin/emails", "routes/admin-emails.tsx"],
  ["admin/referrals", "routes/admin-referrals.tsx"],
  ["admin/tutorials", "routes/admin-tutorials.tsx"],
  ["admin/portfolios", "routes/admin-portfolios.tsx"],
  ["admin/health", "routes/admin-health.tsx"],
  ["dashboard/notifications", "routes/notifications.tsx"],
  ["admin/audit", "routes/admin-audit.tsx"],
  ["admin/mathsprint", "routes/admin-mathsprint.tsx"],
  ["admin/league", "routes/admin-league.tsx"],
  ["admin/guard", "routes/admin-guard.tsx"],
  ["league/play/:subject", "routes/league-play.tsx"],
  ["courses/:code", "routes/course.tsx"],
  ["learn/:code", "routes/learn.tsx"],
  ["dashboard/courses", "routes/my-courses.tsx"],
  ["dashboard/teaching", "routes/teaching.tsx"],
  ["dashboard/pro", "routes/pro.tsx"],
  ["admin/courses", "routes/admin-courses.tsx"],
  ["dashboard/mcq", "routes/mcq-diary.tsx"],
  ["mcq/s/:subject", "routes/mcq-subject.tsx"],
  ["mcq/play/:test", "routes/mcq-play.tsx"],
  ["dashboard/honours", "routes/honours.tsx"],
  ["dashboard/students", "routes/students.tsx"],
  ["dashboard/students/:tscId", "routes/student-profile.tsx"],
  ["admin/mynotes", "routes/admin-mynotes.tsx"],
  ["admin/content", "routes/admin-content.tsx"],
  ["mynotes/seller/:tscId", "routes/note-seller.tsx"],
  ["mynotes/:code", "routes/note-detail.tsx"],
  ["dashboard/library", "routes/my-library.tsx"],
  ["dashboard/selling", "routes/my-selling.tsx"],
  ["dashboard/referral", "routes/referral.tsx"],
  ["dashboard/portfolio", "routes/portfolio-editor.tsx"],
  ["r/:code", "routes/referral-redirect.tsx"],
  ["tuition-posts/new", "routes/tuition-post-new.tsx"],
  ["dashboard/posts", "routes/my-posts.tsx"],
  ["smart-match/new", "routes/smart-match-new.tsx"],
  ["dashboard/matches", "routes/my-matches.tsx"],
  ["admin/matches", "routes/admin-matches.tsx"],
  ["admin/posts", "routes/admin-posts.tsx"],
  ["admin/quality", "routes/admin-quality.tsx"],
  ["trial/:tscId", "routes/trial-new.tsx"],
  ["review/:tscId", "routes/review-new.tsx"],
  ["dashboard/trials", "routes/my-trials.tsx"],
  ["dashboard/saved", "routes/saved-teachers.tsx"],
  ["dashboard/profile", "routes/account.tsx"],
  ["mathsprint/register/:edition", "routes/mathsprint-register.tsx"],
  ["mathsprint/exam/:edition", "routes/mathsprint-exam.tsx"],
  ["mathsprint/certificate/:id", "routes/mathsprint-certificate.tsx"],
  ["mathsprint/leaderboard/:edition", "routes/mathsprint-leaderboard.tsx"],
  ["dashboard/payments", "routes/my-payments.tsx"],
  ["dashboard/messages", "routes/my-messages.tsx"],
  ["teachers/:tscId/portfolio", "routes/teacher-portfolio-redirect.tsx"],
];

/** Pages with a URL parameter: routed in both languages, pre-rendered from live data in react-router.config.ts. */
const dynamicPages: [path: string, file: string][] = [
  ["teachers/:tscId", "routes/teacher-profile.tsx"],
  ["p/:slug", "routes/portfolio.tsx"],
];

const localized = (prefix: "" | "en") =>
  layout("routes/_site.tsx", { id: `site-${prefix || "bn"}` }, [
    prefix ? route(prefix, "routes/home.tsx", { id: "home-en" }) : index("routes/home.tsx", { id: "home-bn" }),
    ...[...publicPages, ...dynamicPages, ...appPages].map(([path, file]) =>
      route(prefix ? `${prefix}/${path}` : path, file, { id: `${prefix || "bn"}:${path}` }),
    ),
  ]);

export const PUBLIC_PATHS = ["/", "/en", ...publicPages.flatMap(([p]) => [`/${p}`, `/en/${p}`])];

export default [localized(""), localized("en"), route("*", "routes/not-found.tsx")] satisfies RouteConfig;
