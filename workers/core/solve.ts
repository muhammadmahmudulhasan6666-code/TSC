// Questions TSCI has solved for a student: how many a day, what came out, and sharing one. The solving itself is in solver.ts.
import type { Row } from "./db.ts";
import { settingOr } from "./control.ts";
import { poolOf } from "./model.ts";
import { buyPlan, plansOf } from "./money.ts";
import { OWN_SUBJECTS } from "./patterns.ts";
import { type Like, type Outcome, type Solved, SUBJECTS } from "./solver.ts";
import { type Ctx, DAY, ago, card, dayMon, fail, int, isAdmin, left, mustAdmin, mustLogin, notify, str } from "./util.ts";

const MORE = 3, LOST = 5 * 6e4, MAX = 2000;
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const today = (c: Ctx) => c.db.now.slice(0, 10); // 00:00 UTC is 6 in the morning in Dhaka
const until = (c: Ctx, me: string | null) => c.db.val<string>("SELECT max(ends_at) FROM solve_plans WHERE user_id = ? AND status = 'active' AND ends_at > ?", me, c.db.now) ?? null;
const limits = (c: Ctx) => { const s = settingOr(c, "solver"), n = (k: string, d: number) => Math.max(0, int(s[k]) ?? d); return { free: n("free_per_day", 1), paid: n("paid_per_day", 10), all: n("site_per_day", 40), seats: n("seats", 4) }; };
/** One that was being worked on for five minutes is lost, and does not count. */
const counts = "(status IN ('done', 'deleted') OR (status = 'working' AND started_at > ?))";
const used = (c: Ctx, me: string) => c.db.count("solves", [`user_id = ? AND day = ? AND ${counts}`, me, today(c), ago(c, LOST)]);
const holders = (c: Ctx) => c.db.val<number>("SELECT count(DISTINCT user_id) FROM solve_plans WHERE status = 'active' AND ends_at > ?", c.db.now) ?? 0;
/** What the whole site may still solve today for those without a plan: the places of those who paid are kept for them. */
function freeRoom(c: Ctx) {
  const l = limits(c), D = c.db, paid = "user_id IN (SELECT user_id FROM solve_plans WHERE status = 'active' AND ends_at > ?)";
  const all = D.count("solves", [`day = ? AND ${counts}`, today(c), ago(c, LOST)]), theirs = D.count("solves", [`day = ? AND ${counts} AND ${paid}`, today(c), ago(c, LOST), D.now]);
  return Math.max(0, l.all - all - Math.max(0, holders(c) * l.paid - theirs));
}
const examOn = (c: Ctx, me: string) =>
  c.db.has("mcq_sets", ["user_id = ? AND status = 'open' AND unixepoch(started_at) + (minutes + 2) * 60 > unixepoch(?)", me, c.db.now]) || c.db.has("ms_attempts", { user_id: me, status: "in_progress" });
const J = (v: any) => (typeof v === "string" ? JSON.parse(v) : v);
const view = (r: Row) => { const a = r.answer ? (J(r.answer) as Solved) : null; return { id: r.id, status: r.status, lang: r.lang, subject: r.subject, question: a?.question ?? r.question, photo: r.photo_key, answer: a, more: J(r.more ?? "[]"), more_left: MORE - J(r.more ?? "[]").length, code: r.code, bad: !!r.bad, at: r.started_at }; };
const mine = (c: Ctx, id: any) => c.db.one("SELECT * FROM solves WHERE id = ? AND user_id = ? AND status <> 'deleted'", str(id), mustLogin(c)) ?? fail("not found", "TS404");

export function solvePaid(c: Ctx, p: Row, ok: boolean) {
  if (!ok) return;
  const D = c.db, days = D.val<number>("SELECT duration_days FROM service_prices WHERE code = ?", p.service_code) ?? 30, from = until(c, p.user_id) ?? D.now;
  const r = D.update("solve_plans", { status: "active", starts_at: from, ends_at: new Date(Date.parse(from) + days * DAY).toISOString() }, { id: p.ref_id })[0];
  notify(c, p.user_id, "solve", "TSCI Solve Premium চালু হয়েছে", `${dayMon(r.ends_at)} পর্যন্ত দিনে ${limits(c).paid}টা পর্যন্ত প্রশ্নের সমাধান পাবে।`, { link: "/solve" });
}

// ── Called by the server only (functions/api/solve.ts), never by a browser ──
export function solveBegin(c: Ctx, a: any): { id: string; photo: string | null; question: string; subject: string; lang: "bn" | "en" } {
  const me = mustLogin(c), D = c.db, question = (left(a.question, MAX) ?? "").trim(), photo = str(a.photo) || null;
  if (!question && !photo) fail("nothing asked", "TS422");
  if (photo && (!photo.startsWith(`solve/${me}/`) || !D.has("media_files", { key: photo, owner_id: me }))) fail("not your photo", "TS403");
  if (examOn(c, me)) fail("an exam is running", "TS409");
  if (D.has("solves", ["user_id = ? AND status = 'working' AND started_at > ?", me, ago(c, LOST)])) fail("one at a time", "TS425");
  const l = limits(c), plan = until(c, me), n = used(c, me);
  if (!isAdmin(c)) {
    if (n >= (plan ? l.paid : l.free)) fail("no more today", "TS402");
    if (!plan && freeRoom(c) < 1) fail("the free ones of today are gone", "TS429");
    // Photos nobody can read cost the site too.
    if (D.count("solves", ["user_id = ? AND day = ?", me, today(c)]) >= (plan ? l.paid : l.free) * 2 + 4) fail("too many tries today", "TS429");
  }
  const r = D.insert("solves", { id: crypto.randomUUID(), user_id: me, day: today(c), lang: a.lang === "en" ? "en" : "bn", subject: SUBJECTS.includes(a.subject) ? a.subject : "other", question, photo_key: photo, answer: null, more: "[]", status: "working", code: null, bad: 0, started_at: D.now, finished_at: null })!;
  return { id: r.id, photo, question, subject: r.subject, lang: r.lang };
}
/** Two of TSC's own solved questions nearest to this one: the topic whose words fit best, then the question. */
export function solveLook(c: Ctx, subject: string, question: string): Like[] {
  if (!OWN_SUBJECTS.includes(subject)) return [];
  const bag = (t: string) => new Set(t.toLowerCase().replace(/\$|\\[a-z]+/g, " ").match(/[\p{L}\p{M}]{3,}/gu) ?? []), ask = bag(question), near = (t: string) => { let k = 0; for (const w of bag(t)) if (ask.has(w)) k++; return k; };
  const pool = poolOf(c, subject), topics = Object.entries(pool).map(([t, [x, y]]) => [near(t), t, [...x, ...y]] as const).filter(([k]) => k > 0).sort((a, b) => b[0] - a[0]).slice(0, 2);
  const ids = topics.flatMap(([, , l]) => l.slice(0, 60));
  if (!ids.length) return [];
  return c.db.all("SELECT q, options, answer, explain, topic FROM quiz_questions WHERE id IN (SELECT value FROM json_each(?)) AND explain IS NOT NULL", JSON.stringify(ids))
    .map((r) => ({ k: near(r.q), r })).filter((x) => x.k >= 3).sort((a, b) => b.k - a.k).slice(0, 2).map(({ r }) => ({ q: r.q, answer: String(J(r.options)[r.answer] ?? ""), explain: r.explain, topic: r.topic }));
}
export function solveEnd(c: Ctx, id: string, out: Outcome) {
  const r = c.db.get("solves", { id, status: "working" });
  if (!r) return null;
  return view(c.db.update("solves", out.ok ? { status: "done", answer: JSON.stringify(out.solved), subject: out.solved.subject, finished_at: c.db.now } : { status: out.why, finished_at: c.db.now }, { id })[0]);
}
export function moreBegin(c: Ctx, id: any, ask: any) {
  const r = mine(c, id), said = (left(ask, 400) ?? "").trim(), turns = J(r.more ?? "[]") as { ask: string; text: string }[];
  if (r.status !== "done" || said.length < 2) fail("nothing asked", "TS422");
  if (turns.length >= MORE) fail("no more questions on this one", "TS402");
  if (examOn(c, r.user_id)) fail("an exam is running", "TS409");
  // Counted before the model answers, so pressing ten times at once gives one answer.
  c.db.update("solves", { more: JSON.stringify([...turns, { ask: said, text: "" }]) }, { id: r.id });
  return { solved: J(r.answer) as Solved, turns: turns.filter((t) => t.text), ask: said, lang: r.lang as "bn" | "en" };
}
export function moreEnd(c: Ctx, id: string, ask: string, text: string) {
  const r = mine(c, id), turns = (J(r.more) as { ask: string; text: string }[]).slice(), at = turns.findLastIndex((t) => t.ask === ask && !t.text);
  if (at >= 0) text ? (turns[at] = { ask, text }) : turns.splice(at, 1);
  return view(c.db.update("solves", { more: JSON.stringify(turns) }, { id: r.id })[0]);
}

export const solves = {
  solve_home(c: Ctx) {
    const l = limits(c), D = c.db, sold = holders(c), plans = plansOf(c, "solve"), base = { free_per_day: l.free, paid_per_day: l.paid, plans, seats_left: Math.max(0, l.seats - sold), now: D.now, next_day: new Date(Date.parse(today(c)) + DAY).toISOString() };
    if (!c.uid) return { ...base, left: 0, until: null, waiting: false, exam: false, room: true };
    const plan = until(c, c.uid), wait = D.one("SELECT payment_request_id FROM solve_plans WHERE user_id = ? AND status = 'awaiting_payment' ORDER BY created_at DESC", c.uid), admin = isAdmin(c);
    return {
      ...base, until: plan, left: admin ? 99 : Math.max(0, (plan ? l.paid : l.free) - used(c, c.uid)), room: admin || !!plan || freeRoom(c) > 0, exam: examOn(c, c.uid),
      waiting: !!wait?.payment_request_id && D.has("payment_requests", ["id = ? AND status = 'pending' AND trx_id IS NOT NULL", wait.payment_request_id]),
    };
  },
  solve_buy(c: Ctx, a: any) {
    const me = mustLogin(c), D = c.db;
    if (!until(c, me) && holders(c) >= limits(c).seats) fail("all places are taken", "TS409");
    return buyPlan(c, "solve", a._plan, "solve_plans", D.one("SELECT * FROM solve_plans WHERE user_id = ? AND status = 'awaiting_payment' ORDER BY created_at DESC", me),
      () => D.insert("solve_plans", { id: crypto.randomUUID(), user_id: me, payment_request_id: null, status: "awaiting_payment", starts_at: null, ends_at: null, created_at: D.now })!, a._voucher);
  },
  /** A student's own answers, newest first, as cards. */
  my_solves(c: Ctx, a: any) {
    const find = (left(a._find, 60) ?? "").trim().replace(/[\\%_]/g, "\\$&"), subject = SUBJECTS.includes(a._subject) ? a._subject : null;
    const rows = c.db.all(`SELECT * FROM solves WHERE user_id = ? AND status = 'done' AND started_at < ? ${subject ? "AND subject = ?" : ""} ${find ? "AND answer LIKE ? ESCAPE '\\'" : ""} ORDER BY started_at DESC LIMIT 13`, ...[mustLogin(c), str(a._before) ?? "9", ...(subject ? [subject] : []), ...(find ? [`%${find}%`] : [])]);
    return { items: rows.slice(0, 12).map((r) => { const v = view(r); return { id: v.id, subject: v.subject, question: left(v.question, 260), final: left(v.answer?.final, 200), at: v.at, photo: !!v.photo, checked: !!v.answer?.checked, more: v.more.length }; }), next: rows.length > 12 ? rows[11].started_at : null };
  },
  solve_one: (c: Ctx, a: any) => view(mine(c, a._id)),
  solve_share(c: Ctx, a: any) {
    const r = mine(c, a._id);
    if (r.status !== "done") fail("not ready", "TS422");
    if (a._on === false) return { code: c.db.update("solves", { code: null }, { id: r.id })[0].code };
    const code = r.code ?? Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => LETTERS[n % LETTERS.length]).join("");
    return { code: c.db.update("solves", { code }, { id: r.id })[0].code };
  },
  /** What a friend with the link sees: the question and the answer. No name, and no photo. */
  solve_shared(c: Ctx, a: any) {
    const r = c.db.get("solves", { code: String(a._code ?? "").toUpperCase(), status: "done" });
    if (!r) return null;
    const v = view(r);
    return { subject: v.subject, question: v.question, answer: v.answer, lang: v.lang };
  },
  solve_bad(c: Ctx, a: any) {
    c.db.update("solves", { bad: a._on === false ? 0 : 1 }, { id: mine(c, a._id).id });
  },
  /** Takes the words and the answer away. The day's count stays. */
  solve_delete(c: Ctx, a: any) {
    const r = mine(c, a._id);
    c.db.update("solves", { status: "deleted", question: "", answer: null, more: "[]", photo_key: null, code: null }, { id: r.id });
    return { photo: r.photo_key }; // the caller (functions/api) takes the file away too
  },
  admin_solve_seen(c: Ctx, a: any) {
    mustAdmin(c);
    if (!c.db.update("solves", { bad: 0 }, { id: str(a._id) ?? "" }).length) fail("not found", "TS404");
    return true;
  },
  admin_solves(c: Ctx) {
    mustAdmin(c);
    const D = c.db, week = ago(c, 7 * DAY).slice(0, 10);
    return {
      today: D.count("solves", { day: today(c), status: "done" }), week: D.count("solves", ["day >= ? AND status = 'done'", week]), failed: D.count("solves", ["day >= ? AND status IN ('failed', 'unreadable')", week]), plans: holders(c), ...limits(c),
      bad: D.all("SELECT * FROM solves WHERE bad = 1 AND status = 'done' ORDER BY started_at DESC LIMIT 20").map((r) => { const v = view(r); return { id: v.id, subject: v.subject, question: v.question, final: v.answer?.final, by: card(c, r.user_id).tsc_id ?? null, at: v.at }; }),
    };
  },
};
