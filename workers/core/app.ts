// Every function the site can call, who may call it, sign-in, and the timed jobs.
import type { Row } from "./db.ts";
import { account, newUserRows, qualifyReferrals } from "./account.ts";
import { board } from "./board.ts";
import { admin, autoUnsuspend } from "./admin.ts";
import { alertAdmins, control, SETTING_DEFAULTS, settingOr, tellAdmins } from "./control.ts";
import { companions } from "./companions.ts";
import { content } from "./content.ts";
import { courses } from "./courses.ts";
import { guard } from "./guard.ts";
import { league } from "./league.ts";
import { schoolTick, schools } from "./schools.ts";
import { sprint, sprintTick } from "./sprint.ts";
import { mathsprint } from "./mathsprint.ts";
import { expireUnlocks, money } from "./money.ts";
import { exams } from "./exams.ts";
import { mcq } from "./mcq.ts";
import { solves } from "./solve.ts";
import { notes } from "./notes.ts";
import { pro, proTick } from "./pro.ts";
import { review } from "./review.ts";
import { support } from "./support.ts";
import { suggest } from "./suggest.ts";
import { reader } from "./reader.ts";
import { thirst } from "./thirst.ts";
import { teachers } from "./teachers.ts";
import { expirePosts, trialTick, tuition } from "./tuition.ts";
import { type Ctx, DAY, ago, fail, isAdmin, later, mustLogin, nt, str } from "./util.ts";

type Fn = (c: Ctx, a: any) => any;

/** Small reads the pages used to make straight from the tables. */
const reads: Record<string, Fn> = {
  service_prices: (c) => c.db.all("SELECT code, name_bn, name_en, price_bdt FROM service_prices WHERE is_active ORDER BY code"),
  my_vouchers: (c) => c.db.all("SELECT id, amount_bdt FROM vouchers WHERE user_id = ? AND redeemed_at IS NULL AND (expires_at IS NULL OR expires_at > ?) ORDER BY created_at", c.uid, c.db.now),
  /** This browser wants notifications. Only the browsers' own push services are accepted as an address. */
  push_on(c, a) {
    const url = URL.parse(str(a._endpoint) ?? "");
    if (url?.protocol !== "https:" || url.href.length > 1000 || !/(^|\.)(googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/.test(url.hostname)) fail("unknown push service", "TS422");
    if (c.db.has("push_subscriptions", { endpoint: url!.href, user_id: c.uid })) return; // told again on every visit
    c.db.del("push_subscriptions", { endpoint: url!.href });
    c.db.insert("push_subscriptions", { endpoint: url!.href, user_id: c.uid, p256dh: "", auth: "", created_at: c.db.now }); // keys unused: pushes carry no content
    c.db.del("push_subscriptions", ["user_id = ?1 AND endpoint NOT IN (SELECT endpoint FROM push_subscriptions WHERE user_id = ?1 ORDER BY created_at DESC LIMIT 5)", c.uid]);
  },
  push_off: (c, a) => void c.db.del("push_subscriptions", { endpoint: str(a._endpoint), user_id: c.uid }),
  admin_notices: (c) => (isAdmin(c) ? c.db.find("notices", {}, "ORDER BY published_at DESC LIMIT 50") : null),
  admin_ms_editions: (c) => (isAdmin(c) ? c.db.all("SELECT code FROM ms_editions ORDER BY exam_at DESC").map((r) => r.code) : null),
  admin_prices: (c) => (isAdmin(c) ? c.db.all("SELECT code, name_bn, name_en, price_bdt, is_active FROM service_prices ORDER BY code") : null),
  admin_settings(c) {
    if (!isAdmin(c)) return null;
    const rows = c.db.all("SELECT key, value, description FROM platform_settings WHERE key NOT IN ('registration', 'notifications', 'maintenance_mode', 'mcq', 'solver') ORDER BY key");
    return [...rows, ...Object.keys(SETTING_DEFAULTS).map((key) => ({ key, value: settingOr(c, key), description: null }))];
  },
};

export const FNS: Record<string, Fn> = Object.assign(Object.create(null), account, admin, board, companions, content, control, courses, exams, guard, league, mathsprint, mcq, money, notes, pro, reader, review, schools, solves, sprint, suggest, support, teachers, thirst, tuition, reads);

/** Callable without signing in. Everything else needs an account. */
export const PUBLIC = new Set(
  ("service_prices list_portfolio_slugs portfolio_offer get_portfolio submit_portfolio_lead get_public_settings get_home_stats search_teachers get_teacher_filters list_public_teacher_ids get_public_teacher resolve_teacher_ref " +
    "resolve_portfolio_slug note_facets note_seller list_notes list_tuition_posts ms_overview get_teacher_reviews count_material_download get_teacher_extras submit_support_request log_profile_view ms_leaderboard ms_certificate " +
    "list_free_materials get_note community_feed list_success_stories list_tutorials mcq_home mcq_standing mcq_models exam_door mcq_index mcq_subject list_courses get_course ms_schools sprint_schools champions school_total companions solve_home solve_shared").split(" "),
);

/** Arguments that may hold a list or an object; all others must be plain values, so an id can never turn into a wider query. */
const RICH = new Set(["_p", "_slots", "_keys", "_sub", "_value"]);
export function call(c: Ctx, fn: string, args: any): any {
  const f = FNS[fn] ?? fail(`unknown function ${fn}`, "TS404");
  if (!PUBLIC.has(fn)) mustLogin(c);
  const a: Row = {};
  for (const [k, v] of Object.entries(args ?? {})) {
    if (v !== null && typeof v === "object" && !RICH.has(k)) fail(`bad argument ${k}`, "TS422");
    a[k] = v;
  }
  for (const k of ["_p", "_sub"]) if (a[k] != null && (typeof a[k] !== "object" || Array.isArray(a[k]))) fail(`bad argument ${k}`, "TS422");
  const down = settingOr(c, "maintenance_mode");
  if (down.on && !fn.startsWith("get_") && !isAdmin(c)) fail(down.message || "TSC is being updated", "TS503");
  const out = f(c, a) ?? null;
  alertAdmins(c, fn);
  return out;
}

// ── Sign-in ── (password hashing happens outside, in the tsc-password worker)
const WINDOW = 15 * 6e4;
const LIMITS: Record<string, number> = { "e:": 8, "ip:": 40, "s:": 20, "r:": 4, "c:": 6, "p:": 8 }; // failed logins per e-mail / per address, sign-ups per address, reset mails per e-mail, login codes and wrong old passwords per person
const SESSION = 30 * DAY;

export function throttle(c: Ctx, ...keys: string[]) {
  for (const k of keys) {
    const max = LIMITS[k.slice(0, k.indexOf(":") + 1)];
    if (c.db.count("login_failures", ["key = ? AND at > ?", k, ago(c, WINDOW)]) >= max) fail("too many attempts", "rate_limited");
  }
}
export const strike = (c: Ctx, ...keys: string[]) => {
  c.db.del("login_failures", ["at < ?", ago(c, WINDOW)]);
  for (const k of keys) c.db.insert("login_failures", { key: k, at: c.db.now });
};
export const mail = (v: any) => String(v ?? "").trim().toLowerCase();
export const userByMail = (c: Ctx, email: string): Row | null =>
  c.db.one("SELECT u.id, u.email, u.encrypted_password AS hash, u.banned_until, p.user_status FROM auth_users u JOIN user_profiles p ON p.user_id = u.id WHERE lower(u.email) = ? AND u.deleted_at IS NULL", email);
export const blocked = (c: Ctx, u: Row) => u.user_status !== "active" || (u.banned_until !== null && u.banned_until > c.db.now);

export function openSession(c: Ctx, tokenHash: string, user: string) {
  c.db.del("sessions", ["expires_at < ?", c.db.now]);
  c.db.insert("sessions", { token_hash: tokenHash, user_id: user, created_at: c.db.now, expires_at: later(c, SESSION) });
  c.db.update("auth_users", { last_sign_in_at: c.db.now }, { id: user });
}
export function sessionUser(c: Ctx, tokenHash: string | null): string | null {
  if (!tokenHash) return null;
  return c.db.val(
    `SELECT u.id FROM sessions x JOIN auth_users u ON u.id = x.user_id JOIN user_profiles p ON p.user_id = u.id
     WHERE x.token_hash = ?1 AND x.expires_at > ?2 AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until <= ?2) AND p.user_status = 'active'`, tokenHash, c.db.now);
}
export function whoAmI(c: Ctx) {
  if (!c.uid) return null;
  const u = c.db.one("SELECT id, email, created_at, raw_user_meta_data FROM auth_users WHERE id = ?", c.uid)!;
  const p = c.db.one("SELECT full_name, tsc_id, profile_photo_url FROM teacher_profiles WHERE user_id = ?", c.uid) ?? c.db.one("SELECT full_name, tsc_id, profile_photo_url FROM student_profiles WHERE user_id = ?", c.uid);
  return {
    id: u.id, email: u.email, created_at: u.created_at, roles: c.db.all("SELECT role FROM user_roles WHERE user_id = ?", c.uid).map((r) => r.role),
    full_name: p?.full_name ?? u.raw_user_meta_data?.full_name ?? null, tsc_id: p?.tsc_id ?? null, photo_url: p?.profile_photo_url ?? null,
  };
}
export const EMAIL_OK = /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/;
export function signUp(c: Ctx, p: Row, hash: string): string {
  const email = mail(p.email), D = c.db;
  if (D.has("auth_users", ["lower(email) = ?", email])) fail("email already registered", "user_already_exists");
  const role = p.role === "teacher" ? "teacher" : "student";
  if (!settingOr(c, "registration")[role]) fail("sign-up is paused", "signup_closed");
  const id = crypto.randomUUID(), meta = { full_name: nt(p.full_name), role: p.role === "teacher" ? "teacher" : "student" };
  D.insert("auth_users", { id, email, encrypted_password: hash, raw_app_meta_data: { provider: "email", providers: ["email"] }, raw_user_meta_data: meta, updated_at: D.now });
  newUserRows(c, id, meta);
  tellAdmins(c, role === "teacher" ? "নতুন teacher যোগ দিয়েছেন" : "নতুন student যোগ দিয়েছেন", meta.full_name ?? email, `/admin/users?open=${id}`);
  return id;
}
/** A one-hour, single-use link. Returns the address to mail, or null when there is nobody to mail. */
export function startReset(c: Ctx, email: string, tokenHash: string, ip: string): string | null {
  const bySelf = isAdmin(c);
  if (!bySelf) {
    throttle(c, `r:${email}`, `s:${ip}`);
    strike(c, `r:${email}`, `s:${ip}`);
  }
  const u = userByMail(c, email);
  if (!u || u.user_status === "deleted") return null;
  c.db.del("password_resets", ["expires_at < ? OR user_id = ?", c.db.now, u.id]);
  c.db.insert("password_resets", { token_hash: tokenHash, user_id: u.id, created_at: c.db.now, expires_at: later(c, 36e5) });
  return u.email;
}
export const resetUser = (c: Ctx, tokenHash: string): string | null =>
  c.db.val("SELECT user_id FROM password_resets WHERE token_hash = ? AND expires_at > ?", tokenHash, c.db.now);
/** Saves the new password and signs out every other device. */
export function setPassword(c: Ctx, user: string, hash: string, keep: string | null) {
  c.db.update("auth_users", { encrypted_password: hash, updated_at: c.db.now }, { id: user });
  c.db.update("user_profiles", { needs_password_setup: false }, { user_id: user });
  c.db.del("password_resets", { user_id: user });
  c.db.del("sessions", ["user_id = ? AND token_hash <> ?", user, keep ?? ""]);
}

// ── Timed jobs ── every 15 minutes; each only touches rows that are due.
export const JOBS: [string, (c: Ctx) => unknown][] = [
  ["unlocks", expireUnlocks],
  ["trials", trialTick],
  ["posts", expirePosts],
  ["boosts", (c) => c.db.has("profile_boosts", ["status = 'active' AND ends_at < ?", c.db.now]) && c.db.update("profile_boosts", { status: "expired" }, ["status = 'active' AND ends_at < ?", c.db.now])],
  ["portfolios", (c) => c.db.has("teacher_portfolios", ["enabled AND expires_at < ?", c.db.now]) && c.db.update("teacher_portfolios", { enabled: false }, ["enabled AND expires_at < ?", c.db.now])],
  ["suspensions", autoUnsuspend],
  ["referrals", qualifyReferrals],
  ["schools", schoolTick],
  ["pro", proTick],
  ["sprint", sprintTick],
];
