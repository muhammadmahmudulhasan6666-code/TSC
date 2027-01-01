// TSC Pro for teachers: 30 days, 6 or 12 months, the first 30 days free. Nothing renews by itself and no money is taken unasked.
// What it gives: tuition post news first, one 7-day Boost in every 30 days, where the profile views come from, a Pro badge.
// It never buys a place in the ranking, a Verified badge or a better Trust Score.
import type { Row } from "./db.ts";
import { buyPlan, plansOf } from "./money.ts";
import { type Ctx, DAY, H, ago, dayMon, fail, later, mustLogin, notify, verifiedTeacher } from "./util.ts";

const DAYS = 30;
/** How much earlier a Pro teacher hears of a new tuition post. The post itself is open to everybody at once. */
export const HEAD_START = H;
const LIVE = "status = 'active' AND starts_at <= ?1 AND ends_at > ?1";

export const proTeachers = (c: Ctx) => new Set(c.db.all(`SELECT teacher_id FROM teacher_pro WHERE ${LIVE}`, c.db.now).map((r) => r.teacher_id as string));
const current = (c: Ctx, me: string) => c.db.one(`SELECT * FROM teacher_pro WHERE ${LIVE} AND teacher_id = ?2 ORDER BY ends_at`, c.db.now, me);
const until = (c: Ctx, me: string) => c.db.val<string>("SELECT max(ends_at) FROM teacher_pro WHERE teacher_id = ? AND status = 'active' AND ends_at > ?", me, c.db.now);

function start(c: Ctx, id: string, teacher: string) {
  const from = until(c, teacher) ?? c.db.now;
  return c.db.update("teacher_pro", { status: "active", starts_at: from, ends_at: new Date(Date.parse(from) + DAYS * DAY).toISOString() }, { id })[0];
}
export function proPaid(c: Ctx, p: Row, ok: boolean) {
  if (!ok) return;
  // A longer plan is a row of 30-day turns, so that each of them brings its own Boost; twelve months end on day 365.
  const days = c.db.val<number>("SELECT duration_days FROM service_prices WHERE code = ?", p.service_code) ?? DAYS;
  let r = start(c, p.ref_id, p.user_id);
  for (let n = Math.floor(days / DAYS); n > 1; n--) {
    const id = c.db.insert("teacher_pro", { id: crypto.randomUUID(), teacher_id: p.user_id, status: "active", payment_request_id: p.id, starts_at: null, ends_at: null, boost_used: 0, told: 0, created_at: c.db.now })!.id;
    r = start(c, id, p.user_id);
    if (n === 2 && days % DAYS) r = c.db.update("teacher_pro", { ends_at: new Date(Date.parse(r.ends_at) + (days % DAYS) * DAY).toISOString() }, { id })[0];
  }
  notify(c, p.user_id, "pro", "TSC Pro চালু হয়েছে", `${dayMon(r.ends_at)} পর্যন্ত চলবে। এবারের ৭ দিনের Boost-টা যেদিন খুশি চালু করুন।`);
}

/** Who should hear of this post: same subject, and near enough or online. */
function fits(c: Ctx, p: Row): string[] {
  return c.db.all(
    `SELECT t.user_id, t.subjects_offered, t.district, t.teaching_mode_offered FROM teacher_profiles t JOIN user_profiles u ON u.user_id = t.user_id AND u.user_status = 'active'
     WHERE t.verification_status IN ('verified', 'active') AND t.notify_teacher_needed AND (?1 = 'any' OR t.gender = ?1)`, p.teacher_gender)
    .filter((x) => x.subjects_offered.some((s: string) => p.subjects.includes(s)) &&
      (p.mode === "online" || (x.district !== null && x.district === p.district) || (p.mode === "both" && ["online", "both"].includes(x.teaching_mode_offered))))
    .map((x) => x.user_id);
}
const tell = (c: Ctx, p: Row, who: string[]) =>
  who.slice(0, 200).forEach((u) => notify(c, u, "tuition_post", `নতুন Tuition Post: ${p.code}`, `${p.subjects.slice(0, 3).join(", ")} · ${p.district ?? "Online"}, আগ্রহ থাকলে Hand Raise করুন।`, { post_id: p.id, code: p.code }));

/** A post has opened. Pro teachers hear at once, the others an hour later; with no Pro teacher to tell, nobody waits. */
export function postOpened(c: Ctx, p: Row) {
  const who = fits(c, p), pro = proTeachers(c), first = who.filter((u) => pro.has(u));
  tell(c, p, first.length ? first : who);
  if (first.length && first.length < who.length) c.db.update("tuition_posts", { news_at: later(c, HEAD_START) }, { id: p.id });
}

export function proTick(c: Ctx) {
  const D = c.db;
  for (const p of D.find("tuition_posts", ["news_at IS NOT NULL AND news_at <= ?", D.now])) {
    D.update("tuition_posts", { news_at: null }, { id: p.id });
    if (p.status !== "open") continue;
    const told = new Set(D.all("SELECT user_id FROM notifications WHERE type = 'tuition_post' AND created_at > ? AND json_extract(metadata, '$.post_id') = ?", ago(c, 2 * DAY), p.id).map((r) => r.user_id));
    tell(c, p, fits(c, p).filter((u) => !told.has(u)));
  }
  for (const r of D.find("teacher_pro", ["status = 'active' AND told = 0 AND ends_at > ?1 AND ends_at < ?2", D.now, later(c, 3 * DAY)])) {
    D.update("teacher_pro", { told: 1 }, { id: r.id });
    if (until(c, r.teacher_id) === r.ends_at) notify(c, r.teacher_id, "pro", `TSC Pro শেষ হচ্ছে ${dayMon(r.ends_at)}`, "নিজে থেকে কোনো টাকা কাটবে না। ভালো লাগলে আবার নিন, না নিলেও profile, verification আর Hand Raise আগের মতোই free।");
  }
  if (D.has("teacher_pro", ["status = 'active' AND ends_at < ?", D.now])) D.update("teacher_pro", { status: "expired" }, ["status = 'active' AND ends_at < ?", D.now]);
}

export const pro: Record<string, (c: Ctx, a: any) => any> = {
  my_pro(c) {
    const me = mustLogin(c), D = c.db, on = current(c, me), verified = verifiedTeacher(c, me);
    const from = ago(c, DAYS * DAY), day = "date(viewed_at, '+6 hours')";
    const sum = (a: string, b: string) => D.one("SELECT count(*) AS n, count(DISTINCT viewer_id) AS people FROM profile_views WHERE teacher_id = ? AND viewed_at > ? AND viewed_at <= ?", me, a, b)!;
    const now = sum(from, D.now);
    return {
      verified, plans: plansOf(c, "pro"), trial: !D.has("teacher_pro", ["teacher_id = ? AND starts_at IS NOT NULL", me]),
      on: !!on, ends_at: until(c, me) ?? null, boost_left: !!on && !on.boost_used, boost_until: D.val("SELECT max(ends_at) FROM profile_boosts WHERE teacher_id = ? AND status = 'active' AND ends_at > ?", me, D.now) ?? null,
      waiting: D.has("teacher_pro", ["teacher_id = ? AND status = 'awaiting_payment' AND EXISTS (SELECT 1 FROM payment_requests p WHERE p.id = payment_request_id AND p.status = 'pending' AND p.trx_id IS NOT NULL)", me]),
      views: now.n,
      // Everybody sees their total; the details belong to Pro.
      stats: on && {
        before: sum(ago(c, 2 * DAYS * DAY), from).n, people: now.people,
        days: D.all(`SELECT ${day} AS day, count(*) AS n FROM profile_views WHERE teacher_id = ? AND viewed_at > ? GROUP BY 1 ORDER BY 1`, me, from),
        hours: D.all("SELECT CAST(strftime('%H', viewed_at, '+6 hours') AS INTEGER) AS hour, count(*) AS n FROM profile_views WHERE teacher_id = ? AND viewed_at > ? GROUP BY 1 ORDER BY 2 DESC LIMIT 3", me, from),
        areas: D.all("SELECT s.district, count(DISTINCT v.viewer_id) AS n FROM profile_views v JOIN student_profiles s ON s.user_id = v.viewer_id WHERE v.teacher_id = ? AND v.viewed_at > ? AND s.district IS NOT NULL GROUP BY 1 ORDER BY 2 DESC LIMIT 5", me, from),
      },
    };
  },
  /** The first 30 days: free, once, with no payment details asked. */
  pro_start(c) {
    const me = mustLogin(c), D = c.db;
    if (!verifiedTeacher(c, me)) fail("only verified teachers", "TS403");
    if (D.has("teacher_pro", ["teacher_id = ? AND starts_at IS NOT NULL", me])) fail("the free month was used", "TS409");
    const r = D.insert("teacher_pro", { id: crypto.randomUUID(), teacher_id: me, status: "active", payment_request_id: null, starts_at: null, ends_at: null, boost_used: 0, told: 0, created_at: D.now })!;
    return { ends_at: start(c, r.id, me).ends_at };
  },
  pro_buy(c, a) {
    const me = mustLogin(c), D = c.db;
    if (!verifiedTeacher(c, me)) fail("only verified teachers", "TS403");
    return buyPlan(c, "pro", a._plan, "teacher_pro", D.one("SELECT * FROM teacher_pro WHERE teacher_id = ? AND status = 'awaiting_payment' ORDER BY created_at DESC", me),
      () => D.insert("teacher_pro", { id: crypto.randomUUID(), teacher_id: me, status: "awaiting_payment", payment_request_id: null, starts_at: null, ends_at: null, boost_used: 0, told: 0, created_at: D.now })!, a._voucher);
  },
  /** The Boost that comes with these 30 days. A running Boost is made longer, never replaced. */
  pro_boost(c) {
    const me = mustLogin(c), D = c.db, on = current(c, me);
    if (!on || on.boost_used) fail("no Boost left", "TS409");
    D.update("teacher_pro", { boost_used: 1 }, { id: on!.id });
    const last = D.val<string>("SELECT max(ends_at) FROM profile_boosts WHERE teacher_id = ? AND status = 'active'", me), from = last && last > D.now ? last : D.now;
    return { ends_at: D.insert("profile_boosts", { teacher_id: me, plan: "boost_7d", status: "active", starts_at: from, ends_at: new Date(Date.parse(from) + 7 * DAY).toISOString() })!.ends_at };
  },
};
