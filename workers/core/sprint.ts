// School against school in a Sprint. A school's score comes from everybody who sat the exam, as one shared average.
import type { Row } from "./db.ts";
import { levelOf, schoolOf } from "./schools.ts";
import { type Ctx, dhakaDay, isAdmin, notify, str } from "./util.ts";

/** Fewer than this many sat the exam: the school is shown, but not placed (Mahmud, 2 Jan 2027: three friends are enough). */
export const TEAM = 3;
/** Added to the number of examinees, so that one genius cannot win for a school alone. */
const WEIGHT = 5;
/** Sum of everybody's marks out of 100 / (examinees + 5): the average, counted more fully the more classmates came. */
export const teamScore = (sum: number, took: number) => Math.round((sum / (took + WEIGHT)) * 10) / 10;
export type Level = "school" | "college";
export interface Team { key: string; name: string; district: string; thana: string; level: Level; joined: number; took: number; average: number; score: number; rank: number | null; mine?: boolean; crown?: string }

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

/** "3.0" and "physics-3.0" belong to season 3.0. */
export const seasonOf = (code: string) => code.split("-").pop()!;
export const FOUR = (season: string) => [season, `physics-${season}`, `chem-${season}`, `bio-${season}`];
/** Schools that took a place in any Sprint of the season before come back as defending champions: a name to beat, no extra marks. */
export function crowns(c: Ctx, code: string): Map<string, string> {
  const before = Number(seasonOf(code)) - 1, out = new Map<string, string>();
  if (!(before >= 3)) return out;
  for (const e of c.db.all("SELECT code, label FROM ms_editions WHERE results_published = 1 AND code IN (SELECT value FROM json_each(?)) ORDER BY exam_at DESC", JSON.stringify(FOUR(before.toFixed(1)))))
    for (const t of teamsOf(c, e.code, true)) if (t.rank && t.rank <= 3 && (t.rank === 1 || !out.has(`${t.level}|${t.key}`))) out.set(`${t.level}|${t.key}`, e.label);
  return out;
}
const SAT = "SELECT count(DISTINCT edition) FROM ms_attempts a WHERE a.user_id = ?1 AND a.edition IN (SELECT value FROM json_each(?2)) AND " + DONE;
/** Whoever sat all four Sprints of a season is an All-Rounder, whatever the marks. */
export function awardRounders(c: Ctx, code: string) {
  const D = c.db, season = seasonOf(code), ref = `season:${season}`, four = JSON.stringify(FOUR(season));
  if (Number(season) < 3) return;
  for (const { user_id } of D.all("SELECT DISTINCT user_id FROM ms_attempts WHERE edition = ?", code)) {
    const key = { user_id, code: "all_rounder", ref }, all = D.val<number>(SAT, user_id, four) === 4;
    if (!all) D.del("user_badges", key);
    else if (!D.has("user_badges", key)) {
      D.insert("user_badges", { ...key, created_at: D.now });
      notify(c, user_id, "mathsprint", `তুমি এখন Sprint ${season} All-Rounder!`, "চারটা Sprint-ই দিয়েছ, এমন student খুব কম। বিশেষ badge আর certificate তোমার জন্য তৈরি।", { season });
    }
  }
}

/** Everyone who signed up is told the day before and an hour before. Each edition once, whatever happens to the clock. */
export function sprintTick(c: Ctx) {
  const D = c.db, now = Date.parse(D.now);
  for (const e of D.all("SELECT code, label, exam_at, late_start_minutes, reminded FROM ms_editions WHERE is_published AND exam_at > ? AND exam_at <= ?", D.now, new Date(now + 24 * 36e5).toISOString())) {
    const soon = Date.parse(e.exam_at) - now <= 36e5, mark = soon ? "hour" : "day";
    if (e.reminded === "hour" || e.reminded === mark) continue;
    D.update("ms_editions", { reminded: mark }, { code: e.code });
    const at = new Date(Date.parse(e.exam_at) + 6 * 36e5).toISOString().slice(11, 16).replace(/^0/, "").replace(/\d/g, (x) => "০১২৩৪৫৬৭৮৯"[+x]), late = String(e.late_start_minutes).replace(/\d/g, (x) => "০১২৩৪৫৬৭৮৯"[+x]);
    for (const r of D.all("SELECT user_id FROM ms_registrations WHERE edition = ? AND status = 'registered'", e.code))
      soon ? notify(c, r.user_id, "mathsprint", `${e.label} আর ১ ঘণ্টারও কম বাকি`, `ঠিক ${at}-এ শুরু, ঢুকতে হবে ${late} মিনিটের মধ্যে। Charge আর internet দেখে নাও, খাতা-কলম নিয়ে বসো।`, { edition: e.code, link: "/dashboard" })
        : notify(c, r.user_id, "mathsprint", `কাল ${e.label}`, `পরীক্ষা সকাল ${at}-এ, মাত্র ১০ মিনিটের। তোমার স্কুল বা কলেজের সহপাঠীদেরও মনে করিয়ে দাও, সবার নম্বরই যোগ হয়।`, { edition: e.code, link: "/dashboard" });
  }
}

export const sprint: Record<string, (c: Ctx, a: any) => any> = {
  /** One edition's schools and colleges: who is coming, and after the results who won. */
  sprint_schools(c, a) {
    const e = c.db.get("ms_editions", { code: str(a._edition) });
    if (!e || (!e.is_published && !isAdmin(c))) return null;
    const results = !!e.results_published, crown = crowns(c, e.code), all = teamsOf(c, e.code, results).map((t) => ({ ...t, crown: crown.get(`${t.level}|${t.key}`) })), cut = (l: Level) => all.filter((t) => t.level === l).slice(0, 100);
    return { label: e.label, results, at: e.results_published_at ?? null, team: TEAM, school: cut("school"), college: cut("college"), mine: all.find((t) => t.mine) ?? null };
  },
  /** My four Sprints of one season: what I sat, and the results that are out. */
  sprint_season(c, a) {
    const D = c.db, season = /^\d+\.\d$/.test(str(a._season) ?? "") ? str(a._season)! : "3.0", s = D.get("student_profiles", { user_id: c.uid });
    const list = FOUR(season).map((code) => {
      const e = D.get("ms_editions", { code, is_published: true }), t = e && D.one(`SELECT a.score, a.rank, a.paper, a.tier FROM ms_attempts a WHERE a.user_id = ? AND a.edition = ? AND ${DONE}`, c.uid, code), out = !!e?.results_published && !!t;
      return { code, label: e?.label ?? null, exam_at: e?.exam_at ?? null, joined: D.has("ms_registrations", { user_id: c.uid, edition: code, status: "registered" }), sat: !!t, score: out ? t!.score : null, total: out ? (Array.isArray(t!.paper) ? t!.paper : JSON.parse(t!.paper)).length : null, rank: out ? t!.rank : null };
    });
    return { season, name: s?.full_name ?? null, school: s?.institution_name ?? null, tsc_id: s?.tsc_id ?? null, list, all: D.has("user_badges", { user_id: c.uid, code: "all_rounder", ref: `season:${season}` }) };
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
