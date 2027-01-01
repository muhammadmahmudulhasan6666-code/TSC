// School against school in a Sprint. A school's score comes from everybody who sat the exam, as one shared average.
import type { Row } from "./db.ts";
import { levelOf, schoolOf } from "./schools.ts";
import { type Ctx, dhakaDay, isAdmin, notify, str } from "./util.ts";

/** Fewer than this many sat the exam: the school is shown, but not placed. One genius is not a school. */
export const TEAM = 5;
/** Sum of everybody's marks out of 100 / (examinees + 5): the average, counted more fully the more classmates came. */
export const teamScore = (sum: number, took: number) => Math.round((sum / (took + TEAM)) * 10) / 10;
export type Level = "school" | "college";
export interface Team { key: string; name: string; district: string; thana: string; level: Level; joined: number; took: number; average: number; score: number; rank: number | null; mine?: boolean }

const DONE = "a.status IN ('submitted', 'auto_submitted') AND NOT a.flagged";

export function teamsOf(c: Ctx, edition: string, results: boolean): Team[] {
  const by = new Map<string, Team & { sum: number }>();
  for (const r of c.db.all(
    `SELECT r.user_id, r.institution_name, r.school_key, r.current_class, CASE WHEN ${DONE} THEN a.score END AS score, a.paper FROM ms_registrations r LEFT JOIN ms_attempts a ON a.registration_id = r.id WHERE r.edition = ? AND r.status = 'registered'`, edition)) {
    const s = schoolOf(c, r);
    if (!s) continue;
    const level = levelOf(s, r.current_class), k = `${level}|${s.key}`;
    const t = by.get(k) ?? { key: s.key, name: s.name, district: s.district, thana: s.thana, level, joined: 0, took: 0, average: 0, score: 0, rank: null, sum: 0 };
    t.joined++;
    if (r.user_id === c.uid) t.mine = true;
    if (results && r.score !== null && r.score !== undefined && r.paper?.length) {
      t.took++;
      t.sum += (r.score / r.paper.length) * 100;
    }
    by.set(k, t);
  }
  const out = [...by.values()].map(({ sum, ...t }) => ({ ...t, average: t.took ? Math.round((sum / t.took) * 10) / 10 : 0, score: teamScore(sum, t.took) }));
  for (const level of ["school", "college"]) {
    const placed = out.filter((t) => t.level === level && t.took >= TEAM && t.score > 0).sort(order);
    // Equal scores share a place.
    placed.forEach((t, i) => (t.rank = i && placed[i - 1].score === t.score && placed[i - 1].average === t.average ? placed[i - 1].rank : i + 1));
  }
  return out.sort((a, b) => (a.rank ?? 1e9) - (b.rank ?? 1e9) || order(a, b));
}
const order = (a: Team, b: Team) => b.score - a.score || b.average - a.average || b.joined - a.joined || (a.name < b.name ? -1 : 1);

/** When results are published: everybody who sat for a winning school gets its badge. Publishing again corrects it. */
export function awardTeams(c: Ctx, edition: string, label: string) {
  const D = c.db, teams = teamsOf(c, edition, true).filter((t) => t.rank && t.rank <= 3), had = new Set(D.all("SELECT user_id || ref || code AS k FROM user_badges WHERE ref = ?", `sprint:${edition}`).map((r) => r.k));
  D.del("user_badges", { ref: `sprint:${edition}` });
  for (const r of D.all(`SELECT r.user_id, r.institution_name, r.school_key, r.current_class FROM ms_registrations r JOIN ms_attempts a ON a.registration_id = r.id WHERE r.edition = ? AND r.status = 'registered' AND ${DONE}`, edition)) {
    const s = schoolOf(c, r), t = s && teams.find((x) => x.key === s.key && x.level === levelOf(s, r.current_class));
    if (!t) continue;
    const code = `team_${["gold", "silver", "bronze"][t.rank! - 1]}`, ref = `sprint:${edition}`;
    D.insert("user_badges", { user_id: r.user_id, code, ref, created_at: D.now }, true);
    if (!had.has(r.user_id + ref + code))
      notify(c, r.user_id, "mathsprint", `${t.name} ${["১ম", "২য়", "৩য়"][t.rank! - 1]} হয়েছে!`, `${label}-এ আপনার প্রতিষ্ঠান সেরা ${t.level === "college" ? "কলেজ" : "স্কুল"}গুলোর একটি। এই জয়ে আপনার নম্বরও আছে।`, { edition });
  }
}

export const sprint: Record<string, (c: Ctx, a: any) => any> = {
  /** One edition's schools and colleges: who is coming, and after the results who won. */
  sprint_schools(c, a) {
    const e = c.db.get("ms_editions", { code: str(a._edition) });
    if (!e || (!e.is_published && !isAdmin(c))) return null;
    const results = !!e.results_published, all = teamsOf(c, e.code, results), cut = (l: Level) => all.filter((t) => t.level === l).slice(0, 100);
    return { label: e.label, results, team: TEAM, school: cut("school"), college: cut("college"), mine: all.find((t) => t.mine) ?? null };
  },
  /** Every winner so far, for good: nothing is stored twice, the exam papers themselves are the record. */
  champions(c) {
    const top = (code: string, level: Level) => teamsOf(c, code, true).filter((t) => t.level === level && t.rank && t.rank <= 3).map(({ mine: _, ...t }) => t);
    return {
      team: TEAM,
      editions: c.db.find("ms_editions", { is_published: true, results_published: true }, "ORDER BY exam_at DESC LIMIT 20").map((e): Row => ({ code: e.code, label: e.label, day: dhakaDay(e.exam_at), school: top(e.code, "school"), college: top(e.code, "college") })),
      next: c.db.find("ms_editions", ["is_published AND exam_at > ?", c.db.now], "ORDER BY exam_at LIMIT 4").map((e) => ({ code: e.code, label: e.label, subject: e.subject, exam_at: e.exam_at, reg_opens_at: e.reg_opens_at, reg_closes_at: e.reg_closes_at })),
    };
  },
};
