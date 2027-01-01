// Honours on a profile. Only things a person really did, never anything money can buy.
// MathSprint badges follow the registrations: the old site gave "1.0" badges to people who had only joined 2.0.
import { type Ctx, dhakaDay, V } from "./util.ts";
import { trustOf } from "./trust.ts";

export interface Badge { code: string; ref?: string | null; n?: number; at?: string | null }
const PIONEER = "2027-01-01T00:00:00.000Z"; // members from before the new TSC
const step = (n: number, steps: number[]) => steps.filter((s) => n >= s).pop() ?? 0;

/** Longest run of days in a row, and the one still going (today or yesterday counts). */
export function streaks(days: string[], today: string) {
  let best = 0, run = 0, prev = "";
  for (const d of [...new Set(days)].sort()) {
    run = prev && Date.parse(d) - Date.parse(prev) === 864e5 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return { best, now: prev && Date.parse(today) - Date.parse(prev) <= 864e5 ? run : 0 };
}
export const playDays = (c: Ctx, user: string) => c.db.all("SELECT day FROM quiz_runs WHERE user_id = ?1 AND status = 'done' UNION SELECT day FROM mcq_sets WHERE user_id = ?1 AND status = 'done'", user).map((r) => r.day as string);
export const solved = (c: Ctx, user: string) => c.db.val<number>("SELECT (SELECT coalesce(sum(correct), 0) FROM quiz_runs WHERE user_id = ?1 AND status = 'done') + (SELECT coalesce(sum(correct), 0) FROM mcq_sets WHERE user_id = ?1 AND status = 'done' AND (first = 1 OR test_id IS NULL))", user)!;
/** Students this teacher really started with through TSC, each counted once. */
export const taught = (c: Ctx, user: string) => {
  const ids = new Set<string>();
  for (const [q] of [
    ["SELECT student_id AS s FROM match_outcomes WHERE teacher_id = ? AND final_status = 'matched'"],
    ["SELECT student_id AS s FROM trial_bookings WHERE teacher_id = ? AND status = 'completed'"],
    ["SELECT requester_id AS s FROM smart_match_requests WHERE coalesce(teacher_2, teacher_1) = ? AND status = 'completed'"],
  ]) for (const r of c.db.all(q, user)) ids.add(r.s);
  return ids.size;
};

export function badgesOf(c: Ctx, user: string): Badge[] {
  const D = c.db, out: Badge[] = [], add = (code: string, x: Omit<Badge, "code"> = {}) => out.push({ code, ...x });
  const medals = D.all("SELECT edition, tier, badge, awarded_at FROM ms_badges WHERE user_id = ? AND badge IN ('gold', 'silver', 'bronze', 'cracker')", user);
  const regs = D.all("SELECT edition, created_at FROM ms_registrations WHERE user_id = ? AND status = 'registered' ORDER BY edition DESC", user);
  const order = ["gold", "silver", "bronze", "cracker"];
  for (const m of medals.filter((m) => regs.some((r) => r.edition === m.edition)).sort((a, b) => order.indexOf(a.badge) - order.indexOf(b.badge)))
    add(`ms_${m.badge}`, { ref: `${m.edition}:${m.tier}`, at: m.awarded_at });
  const t = D.get("teacher_profiles", { user_id: user });
  if (t) {
    const n = taught(c, user);
    if (n) add("taught", { n });
    if (V.includes(t.verification_status)) {
      const docs = new Set(D.all("SELECT DISTINCT doc_type AS d FROM verification_documents WHERE user_id = ? AND status = 'verified'", user).map((r) => r.d as string));
      const trials = D.count("trial_bookings", { teacher_id: user, status: "completed" }), trust = trustOf(t, docs, trials);
      if (trust.nid && trust.university) add("double_id");
      if (trust.total >= 90) add("trust", { n: trust.total });
      if (trials >= 5) add("trials", { n: step(trials, [5, 10, 25, 50, 100]) });
    }
    if (t.total_reviews >= 3 && t.average_rating >= 4.5) add("loved", { n: t.total_reviews });
    if (t.is_tsc_certified) add("certified");
  }
  for (const b of D.all("SELECT code, ref, created_at FROM user_badges WHERE user_id = ? ORDER BY created_at DESC LIMIT 30", user)) add(b.code, { ref: b.ref, at: b.created_at });
  for (const r of regs) add("ms_player", { ref: r.edition, at: r.created_at });
  const right = step(solved(c, user), [50, 100, 250, 500, 1000, 2500, 5000]);
  if (right) add("solver", { n: right });
  const days = step(streaks(playDays(c, user), dhakaDay(D.now)).best, [3, 7, 15, 30, 60, 100]);
  if (days) add("streak", { n: days });
  const notes = D.count("notes", { seller_id: user, status: "live" });
  if (notes) add("author", { n: notes });
  const amb = t?.is_ambassador || D.get("student_profiles", { user_id: user })?.is_ambassador;
  if (amb) add("ambassador");
  const since = D.val<string>("SELECT created_at FROM auth_users WHERE id = ?", user);
  if (since && since < PIONEER) add("pioneer", { at: since });
  return out;
}
