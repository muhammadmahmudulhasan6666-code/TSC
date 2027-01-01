// Which notifications also go out by e-mail, the queue they wait in, and the daily limit that keeps the mail service free.
import type { Row } from "./db.ts";
import type { Ctx } from "./util.ts";

const MIN = 6e4, DAY = 864e5;
/** Where a notification leads, and its mail class: 1 urgent · 2 normal · 3 only if not read in the app by then · 0 never. */
const KINDS: Record<string, [link: string, mail: 0 | 1 | 2 | 3]> = {
  contact_request: ["/dashboard/requests", 1], contact_unlocked: ["/dashboard/unlocks", 1], contact_rejected: ["/dashboard/unlocks", 1], contact_expired: ["/dashboard/unlocks", 2],
  payment: ["/dashboard/payments", 1], refund: ["/dashboard/payments", 1], verification: ["/dashboard/profile", 1], trial: ["/dashboard/trials", 1], smart_match: ["/dashboard/matches", 1],
  hand_raise: ["/dashboard/posts", 2], knowledge: ["/knowledge", 1], tuition_post: ["/tuition-posts", 3], mynotes: ["/dashboard/library", 2], portfolio: ["/dashboard/portfolio", 2], mathsprint: ["/mathsprint", 2], league: ["/dashboard/honours", 3], mcq: ["/mcq", 1], solve: ["/solve", 2], class_exam: ["/dashboard/class", 2], course: ["/dashboard/courses", 1],
  profile: ["/dashboard/profile", 2], profile_todo: ["/dashboard/profile", 2], media: ["/dashboard/profile", 3], boost: ["/dashboard", 2], pro: ["/dashboard/pro", 2], gift: ["/dashboard", 2], message: ["/dashboard/messages", 3], review: ["/dashboard", 3],
  referral: ["/dashboard/referral", 3], material: ["/free-materials", 3], community: ["/alap-salap", 0], support: ["/admin/support", 1], broadcast: ["/dashboard", 0], admin: ["/admin", 0], security: ["/dashboard/profile#security", 1],
};
const OLD_SOURCE: Record<string, string> = {
  gift_requests: "/admin/users", pending_profile_changes: "/admin/moderation", contact_submissions: "/admin/support", free_materials: "/admin/content", payment_info_submissions: "/admin/payments",
  notes_listings: "/dashboard/selling", mynotes_purchase_pending: "/admin/mynotes", mynotes_payout_pending: "/admin/mynotes",
};
const OLD_KINDS: Record<string, string> = {
  admin_message: "/dashboard/messages", quick_request: "/admin/support", payment_review: "/admin/payments", contact_unlock_request: "/dashboard/requests", contact_unlock_accepted: "/dashboard/unlocks",
  booking_request: "/dashboard/trials", booking_confirmed: "/dashboard/trials", payment_completed: "/dashboard/trials", payment_verified: "/dashboard/portfolio", match_confirmation: "/dashboard",
  content_moderation: "/dashboard/posts",
  mynotes_payout: "/dashboard/selling", mynotes_sale: "/dashboard/selling", mynotes_sale_earnings: "/dashboard/selling", mynotes_purchase_approved: "/dashboard/library", mynotes_review_approved: "/dashboard/library",
  ambassador_approved: "/dashboard/referral", ambassador_referral_received: "/dashboard/referral",
};
const WAIT = { 1: MIN, 2: 5 * MIN, 3: 20 * MIN, 4: 5 * MIN } as Record<number, number>;
/** Kept free of the daily limit for urgent mail. */
const RESERVE = 25;
const plus = (c: Ctx, ms: number) => new Date(Date.parse(c.db.now) + ms).toISOString();

/** Our own page a notification opens; an outside address is never followed. */
export function linkOf(n: Row): string {
  const m = n.metadata ?? {};
  if (typeof m.link === "string" && /^\/(?!\/)/.test(m.link)) return m.link;
  // Notices written by the old site say what they were about in their metadata.
  const old = OLD_SOURCE[m.source_table] ?? OLD_SOURCE[m.kind];
  if (old && !(m.source_table === "notes_listings")) return m.source_table === "gift_requests" && m.user_id ? `/admin/users?open=${m.user_id}` : old;
  return KINDS[n.type]?.[0] ?? OLD_KINDS[n.type] ?? (m.source_table === "notes_listings" ? "/dashboard/selling" : "/dashboard/notifications");
}
export function prefsOf(c: Ctx, user: string): Row {
  return c.db.get("notification_prefs", { user_id: user }) ?? c.db.insert("notification_prefs", { user_id: user, email_on: 1, push_on: 1, token: crypto.randomUUID().replace(/-/g, "") })!;
}

/** Called for every new notification. */
export function queueMail(c: Ctx, n: Row) {
  const mail = n.metadata?.email === true ? (n.type === "broadcast" ? 4 : 1) : (KINDS[n.type]?.[1] ?? 0);
  if (!mail || c.db.get("platform_settings", { key: "notifications" })?.value?.email === false) return;
  const u = c.db.one("SELECT u.email FROM auth_users u JOIN user_profiles p ON p.user_id = u.id WHERE u.id = ? AND p.user_status = 'active'", n.user_id);
  if (!u?.email || !prefsOf(c, n.user_id).email_on) return;
  c.db.insert("email_outbox", {
    id: crypto.randomUUID(), user_id: n.user_id, notification_id: n.id, to_addr: u.email, kind: n.type, title: n.title, body: n.message, link: linkOf(n), class: mail,
    status: "queued", attempts: 0, created_at: c.db.now, send_after: plus(c, WAIT[mail]),
  });
  c.db.mailQueued = true;
}

export interface Mail { id: string; to: string; token: string; name: string | null; items: { title: string; body: string; link: string }[]; ids: string[] }
export const dailyLimit = (c: Ctx) => Math.min(Number(c.db.get("platform_settings", { key: "notifications" })?.value?.daily_limit) || 80, 95);
export const sentToday = (c: Ctx) => c.db.val<number>("SELECT count(DISTINCT mail_id) FROM email_outbox WHERE sent_at > ?", plus(c, -DAY))! + c.db.count("support_mails", ["sent_at > ?", plus(c, -DAY)]);

/** Takes the next mail that is due: everything waiting for one person goes in a single mail. `only` limits the receivers (test copy). */
export function takeMail(c: Ctx, only: string | null): Mail | null {
  const D = c.db, now = D.now;
  D.update("email_outbox", { status: "queued" }, ["status = 'sending' AND send_after < ?", plus(c, -10 * MIN)]);
  D.update("email_outbox", { status: "skipped", error: "too old" }, ["status = 'queued' AND created_at < ?", plus(c, -10 * DAY)]);
  D.update("email_outbox", { status: "skipped", error: "read in the app" }, ["status = 'queued' AND class >= 3 AND send_after <= ? AND notification_id IN (SELECT id FROM notifications WHERE is_read)", now]);
  D.update("email_outbox", { status: "skipped", error: "switched off" }, ["status = 'queued' AND (user_id IN (SELECT user_id FROM notification_prefs WHERE NOT email_on) OR user_id IN (SELECT user_id FROM user_profiles WHERE user_status <> 'active'))"]);
  if (only) D.update("email_outbox", { status: "skipped", error: "test copy" }, ["status = 'queued' AND to_addr NOT LIKE ?", `%${only}`]);
  const left = dailyLimit(c) - sentToday(c);
  if (left <= 0) return null;
  const first = D.one("SELECT user_id FROM email_outbox WHERE status = 'queued' AND send_after <= ? AND class <= ? ORDER BY class, send_after LIMIT 1", now, left > RESERVE ? 4 : 2);
  if (!first) return null;
  const rows = D.find("email_outbox", ["user_id = ? AND status = 'queued'", first.user_id], "ORDER BY class, created_at LIMIT 6"), id = crypto.randomUUID();
  for (const r of rows) D.update("email_outbox", { status: "sending", mail_id: id, attempts: r.attempts + 1, send_after: now }, { id: r.id });
  const name = D.val<string>("SELECT coalesce((SELECT full_name FROM teacher_profiles WHERE user_id = ?1), (SELECT full_name FROM student_profiles WHERE user_id = ?1))", first.user_id);
  return { id, to: rows[0].to_addr, token: prefsOf(c, first.user_id).token, name, ids: rows.map((r) => r.id), items: rows.map((r) => ({ title: r.title, body: r.body, link: r.link })) };
}
export function doneMail(c: Ctx, m: Mail, error: string | null) {
  for (const r of c.db.find("email_outbox", { id: m.ids }))
    c.db.update("email_outbox", error === null ? { status: "sent", sent_at: c.db.now, error: null } : r.attempts >= 4 ? { status: "failed", error } : { status: "queued", error, mail_id: null, send_after: plus(c, r.attempts * 10 * MIN) }, { id: r.id });
}
/** When the queue next needs a look, in ms from now; null when it is empty. */
export function mailDue(c: Ctx): number | null {
  const at = c.db.val<string>("SELECT min(at) FROM (SELECT min(send_after) AS at FROM email_outbox WHERE status = 'queued' UNION ALL SELECT min(coalesce(tried_at, created_at)) FROM support_mails WHERE status = 'queued')");
  return at === null ? null : Math.max(0, Date.parse(at) - Date.parse(c.db.now));
}
/** Password mails are sent at once, outside the queue; this keeps them in the log. The link is never stored. */
export function logMail(c: Ctx, user: string, to: string, kind: string, title: string, error: string | null) {
  const id = crypto.randomUUID();
  c.db.insert("email_outbox", { id, user_id: user, to_addr: to, kind, title, body: "", link: "", class: 1, status: error ? "failed" : "sent", attempts: 1, mail_id: id, error, created_at: c.db.now, send_after: c.db.now, sent_at: error ? null : c.db.now });
}
