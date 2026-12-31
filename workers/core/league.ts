// TSC League: short timed quizzes, a weekly board per subject, and schools competing with the points of their students.
// The server alone keeps time and score. No entry fee and no prize money: the reward is rank and badges.
import type { Row } from "./db.ts";
import { flag } from "./guard.ts";
import { badgesOf, playDays, solved, streaks, taught } from "./badges.ts";
import { type Ctx, DAY, ago, audit, connected, dhakaDay, fail, findContact, int, isAdmin, left, list, mustAdmin, mustLogin, notify, nt, str, verifiedTeacher } from "./util.ts";

export const SUBJECTS = ["math", "physics", "chemistry", "biology", "ict", "bangla", "english", "gk"];
/** Everything the question bank holds; the League plays the first eight. */
export const BANK = [...SUBJECTS, "accounting", "business", "finance", "economics", "history", "civics", "geography"];
const SIZE = 10, SECS = 45, DAILY = 3;
/** A quarter of a right answer's 10 points: guessing blindly does not pay, leaving a question out costs nothing. */
const WRONG = -2.5;
/** An institution's score is its players' average, held back while few play: points / (players + 10). Every classmate who
 *  joins lifts it, and a big college cannot win by size alone. */
const REST = 10;
export const schoolScore = (points: number, players: number) => Math.round((points / (players + REST)) * 10) / 10;
export const isCollege = (name: unknown) => /college|collage|কলেজ|university|বিশ্ববিদ্যালয়|বিশ্ববিদ্যালয়|polytechnic|পলিটেকনিক/i.test(String(name ?? ""));

/** The league week runs Saturday to Friday, Dhaka time; named by its Saturday. */
export const weekOf = (iso: string) => {
  const d = new Date(dhakaDay(iso));
  return new Date(+d - ((d.getUTCDay() + 1) % 7) * DAY).toISOString().slice(0, 10);
};
/** "Govt. Model High Schl." and "govt model high school" are one school. */
export function schoolKey(name: unknown): string | null {
  const s = String(name ?? "").toLowerCase().normalize("NFKC").replace(/['’`]/g, "").replace(/[^\p{L}\p{M}\p{N}]+/gu, " ").trim().split(" ")
    .map((w) => (/^(gov|govt|goverment|government|govt)$/.test(w) ? "govt" : /^(collage|college|clg|colleg|coll)$/.test(w) ? "college" : /^(school|schol|schl|schllo|skul|scool)$/.test(w) ? "school" : /^(madrasa|madrasah|madrasha)$/.test(w) ? "madrasah" : w))
    .filter((w) => !["the", "and", "of"].includes(w)).join(" ");
  return s.length >= 3 && /\p{L}{2}/u.test(s) ? s.slice(0, 120) : null;
}
/** First name and an initial: enough to be proud of, not enough to be found by a stranger. */
export function shortName(full: unknown): string {
  const w = String(full ?? "").trim().split(/\s+/).filter(Boolean);
  if (!w.length) return "TSC Student";
  const title = /^(md|mst|mohammad|mohammed|muhammad|mohd|মো|মোঃ|মোছাঃ|মোসাঃ)\.?$/i.test(w[0]) && w.length > 1 ? `${w.shift()} ` : "";
  return `${title}${w[0]}${w[1] ? ` ${[...w[1]][0]}.` : ""}`;
}
const hiddenSet = (c: Ctx) => new Set(c.db.all("SELECT user_id FROM student_privacy WHERE hidden = 1").map((r) => r.user_id as string));
const schoolOf = (c: Ctx, name: unknown): { key: string; name: string } | null => {
  let key = schoolKey(name);
  if (!key) return null;
  const known = c.db.get("school_names", { key });
  if (!known) c.db.insert("school_names", { key, name: left(nt(name), 120), merged_into: null, created_at: c.db.now });
  else if (known.merged_into) key = known.merged_into as string;
  return { key, name: c.db.get("school_names", { key })?.name ?? String(name) };
};

// ── A run ──
const mine = (c: Ctx, id: unknown): Row => c.db.get("quiz_runs", { id: str(id), user_id: c.uid }) ?? fail("not yours", "TS403");
const late = (c: Ctx, r: Row) => r.served_at !== null && Date.parse(c.db.now) > Date.parse(r.served_at) + SECS * 1000 + 2500;
function finish(c: Ctx, id: string) {
  const D = c.db, r = D.get("quiz_runs", { id })!;
  if (r.status !== "playing") return;
  const s = D.one("SELECT coalesce(sum(points), 0) AS score, coalesce(sum(is_correct), 0) AS correct, coalesce(sum(ms), 0) AS ms FROM quiz_answers WHERE run_id = ?", id)!;
  const st = D.get("student_profiles", { user_id: r.user_id }), sc = st ? schoolOf(c, st.institution_name) : null;
  // Nobody reads and solves this fast, and nobody needs another window: such runs wait for a person to look.
  const quick = D.one("SELECT count(*) AS n FROM quiz_answers WHERE run_id = ? AND is_correct AND ms < 1800", id)!.n as number;
  const odd = r.counted ? (quick >= 6 ? "fast" : r.away >= 3 ? "away" : null) : null;
  if (odd) flag(c, { source: "quiz_runs", ref: id, kind: "quiz", high: false, why: odd === "fast" ? `${quick}টা সঠিক উত্তর ১.৮ সেকেন্ডের কমে` : `খেলার মাঝে ${r.away} বার অন্য পাতায় গেছে` }, r.user_id, `${r.subject}: ${s.correct}/${r.paper.length} সঠিক, মোট ${Math.round(s.ms / 1000)} সেকেন্ড`);
  D.update("quiz_runs", { status: "done", flag: odd, finished_at: D.now, served_at: null, score: Math.max(0, s.score), correct: s.correct, total_ms: s.ms, school_key: sc?.key ?? null }, { id });
}
function mark(c: Ctx, r: Row, choice: number | null) {
  const D = c.db, q = D.get("quiz_questions", { id: r.paper[r.idx] })!, ms = Math.min(Date.parse(D.now) - Date.parse(r.served_at), SECS * 1000);
  const ok = choice !== null && choice === q.answer, points = ok ? 10 + Math.round(5 * (1 - ms / (SECS * 1000))) : choice === null ? 0 : WRONG;
  D.insert("quiz_answers", { run_id: r.id, q_index: r.idx, question_id: q.id, selected: choice, is_correct: ok, ms, points }, true);
  const done = r.idx + 1 >= r.paper.length;
  D.update("quiz_runs", { idx: r.idx + 1, served_at: null }, { id: r.id });
  if (done) finish(c, r.id);
  return { correct: ok, answer: q.answer, explain: q.explain, points, question: q.id, done };
}
function result(c: Ctx, r: Row) {
  const D = c.db;
  return {
    status: "done", run: r.id, subject: r.subject, score: r.score, correct: r.correct, total: r.paper.length, total_ms: r.total_ms, counted: !!r.counted, held: !!r.flag, vs: r.vs ? versus(c, r.vs) : null,
    review: D.all("SELECT a.q_index, a.selected, a.is_correct, a.points, q.id, q.q, q.options, q.answer, q.explain, q.topic FROM quiz_answers a JOIN quiz_questions q ON q.id = a.question_id WHERE a.run_id = ? ORDER BY a.q_index", r.id)
      .map(({ options, ...x }) => ({ ...x, options: JSON.parse(options) })),
  };
}
/** The friend's run behind a challenge link: a short name and the score, nothing else. */
function versus(c: Ctx, id: string): Row | null {
  const r = c.db.get("quiz_runs", { id, status: "done" });
  if (!r) return null;
  const who = c.db.one("SELECT full_name FROM student_profiles WHERE user_id = ?1 UNION ALL SELECT full_name FROM teacher_profiles WHERE user_id = ?1", r.user_id);
  return { run: r.id, subject: r.subject, name: c.db.has("student_privacy", { user_id: r.user_id, hidden: 1 }) ? null : shortName(who?.full_name), score: r.score, correct: r.correct, mine: r.user_id === c.uid };
}
function serve(c: Ctx, id: string): Row {
  const D = c.db;
  let r = D.get("quiz_runs", { id })!;
  if (r.status === "playing" && late(c, r)) {
    mark(c, r, null); // the tab was closed: that question is gone, the rest can still be played
    r = D.get("quiz_runs", { id })!;
  }
  if (r.status !== "playing") return result(c, r);
  if (r.served_at === null) r = D.update("quiz_runs", { served_at: D.now }, { id })[0];
  const q = D.get("quiz_questions", { id: r.paper[r.idx] })!;
  return {
    status: "playing", run: r.id, subject: r.subject, index: r.idx, total: r.paper.length, counted: !!r.counted, q: q.q, options: JSON.parse(q.options), topic: q.topic, year: q.year,
    seconds: SECS, server_now: D.now, deadline: new Date(Date.parse(r.served_at) + SECS * 1000).toISOString(),
  };
}

// ── Boards ──
const people = (c: Ctx, week: string, subject: string | null) =>
  c.db.all(
    `SELECT user_id, sum(score) AS points, sum(correct) AS correct, count(*) AS runs, sum(total_ms) AS ms, max(school_key) AS school_key FROM quiz_runs
     WHERE week = ?1 AND counted = 1 AND flag IS NULL AND status = 'done' AND (?2 IS NULL OR subject = ?2) GROUP BY user_id HAVING points > 0 ORDER BY points DESC, ms`, week, subject);
const schools = (c: Ctx, week: string, subject: string | null, kind: string | null = null): Row[] =>
  c.db.all(
    `SELECT r.school_key AS key, n.name, sum(r.score) AS points, count(DISTINCT r.user_id) AS players FROM quiz_runs r JOIN school_names n ON n.key = r.school_key
     WHERE r.week = ?1 AND r.counted = 1 AND r.flag IS NULL AND r.status = 'done' AND (?2 IS NULL OR r.subject = ?2) GROUP BY r.school_key HAVING points > 0`, week, subject)
    .filter((x) => !kind || (kind === "college") === isCollege(x.name)).map((x): Row => ({ ...x, score: schoolScore(x.points, x.players) }))
    .sort((a, b) => b.score - a.score || b.players - a.players || (a.key < b.key ? -1 : 1));
const named = (c: Ctx, rows: Row[], hide: Set<string>, offset = 0) =>
  rows.map((x, i) => {
    const s = c.db.one("SELECT full_name, institution_name FROM student_profiles WHERE user_id = ?", x.user_id);
    return { rank: offset + i + 1, name: hide.has(x.user_id) ? null : shortName(s?.full_name), school: hide.has(x.user_id) ? null : (s?.institution_name ?? null), points: x.points, correct: x.correct, runs: x.runs, me: x.user_id === c.uid };
  });

const seeStudents = (c: Ctx) => verifiedTeacher(c, c.uid) || isAdmin(c);

/** Every quarter hour: closes last week once, gives its badges, tells the winners. */
export function leagueTick(c: Ctx) {
  const D = c.db, week = weekOf(ago(c, 7 * DAY));
  if (D.has("quiz_weeks", { week })) return;
  D.insert("quiz_weeks", { week, closed_at: D.now });
  const award = (user: string, code: string, ref: string, title: string, body: string) => {
    if (D.insert("user_badges", { user_id: user, code, ref, created_at: D.now }, true)) notify(c, user, "league", title, body, {});
  };
  for (const s of SUBJECTS) {
    const top = people(c, week, s);
    if (top.length >= 3)
      top.slice(0, 3).forEach((x, i) => award(x.user_id, `league_${["gold", "silver", "bronze"][i]}`, `${s}:${week}`, `TSC League-এ আপনি ${["১ম", "২য়", "৩য়"][i]}!`, "গত সপ্তাহের League-এর badge আপনার profile-এ যোগ হয়েছে। অভিনন্দন!"));
  }
  for (const kind of ["school", "college"]) {
    const best = schools(c, week, null, kind).find((x) => x.players >= 3);
    if (!best) continue;
    for (const r of D.all("SELECT DISTINCT user_id FROM quiz_runs WHERE week = ? AND counted = 1 AND flag IS NULL AND status = 'done' AND score > 0 AND school_key = ?", week, best.key))
      award(r.user_id, "school_win", week, "আপনার প্রতিষ্ঠান জিতেছে!", `${best.name} গত সপ্তাহের TSC League-এ ${kind === "college" ? "কলেজ" : "স্কুল"}দের মধ্যে সবার উপরে। এই জয়ে আপনার পয়েন্টও আছে।`);
  }
}

export const league: Record<string, (c: Ctx, a: any) => any> = {
  league_overview(c, a) {
    const D = c.db, subject = SUBJECTS.includes(a._subject) ? (a._subject as string) : null, week = weekOf(D.now), hide = hiddenSet(c), kind = ["school", "college"].includes(a._kind) ? (a._kind as string) : null;
    const ppl = people(c, week, subject), sch = schools(c, week, subject, kind);
    const count = Object.fromEntries(D.all("SELECT subject, count(*) AS n FROM quiz_questions WHERE is_active GROUP BY subject").map((r) => [r.subject, r.n]));
    const st = c.uid ? D.get("student_profiles", { user_id: c.uid }) : null, key = st ? schoolOf(c, st.institution_name)?.key : null;
    const at = ppl.findIndex((x) => x.user_id === c.uid), sat = sch.findIndex((x) => x.key === key);
    const today = dhakaDay(D.now);
    const prev = weekOf(ago(c, 7 * DAY)), last = schools(c, prev, null)[0];
    return {
      week: { start: week, ends_at: new Date(Date.parse(week) + 7 * DAY - 6 * 36e5).toISOString() },
      subjects: SUBJECTS.map((code) => ({ code, questions: count[code] ?? 0 })).filter((s) => s.questions >= SIZE),
      players: named(c, ppl.slice(0, 20), hide), schools: sch.slice(0, 20).map((x, i) => ({ rank: i + 1, name: x.name, score: x.score, points: x.points, players: x.players, mine: x.key === key })),
      total_players: ppl.length, total_schools: sch.length, last_school: last ? { name: last.name, score: last.score } : null,
      me: c.uid ? {
        student: !!st, school: nt(st?.institution_name), points: ppl[at]?.points ?? 0, rank: at < 0 ? null : at + 1, school_score: sch[sat]?.score ?? 0, school_rank: sat < 0 ? null : sat + 1, school_players: sch[sat]?.players ?? 0,
        gap: sat > 0 ? Math.max(1, Math.ceil((sch[sat - 1].score + 0.1) * (sch[sat].players + REST) - sch[sat].points)) : null,
        left: Object.fromEntries(SUBJECTS.map((s) => [s, Math.max(0, DAILY - D.count("quiz_runs", { user_id: c.uid, subject: s, day: today, counted: 1 }))])),
        streak: streaks(playDays(c, c.uid), today).now, played_today: D.has("quiz_runs", { user_id: c.uid, day: today, status: "done" }), solved: solved(c, c.uid),
      } : null,
    };
  },
  league_start(c, a) {
    const me = mustLogin(c), D = c.db, subject = SUBJECTS.includes(a._subject) ? (a._subject as string) : fail("unknown subject", "TS404"), day = dhakaDay(D.now);
    for (const r of D.find("quiz_runs", { user_id: me, status: "playing" })) {
      if (r.subject === subject && r.day === day) return serve(c, r.id);
      finish(c, r.id);
    }
    if (D.count("quiz_runs", { user_id: me, day }) >= 40) fail("enough for today", "TS429");
    const seen = new Map(D.all("SELECT a.question_id AS q, count(*) AS n FROM quiz_answers a JOIN quiz_runs r ON r.id = a.run_id WHERE r.user_id = ? AND r.subject = ? GROUP BY 1", me, subject).map((r) => [r.q, r.n as number]));
    const all = D.all("SELECT id FROM quiz_questions WHERE subject = ? AND is_active", subject).map((r) => ({ id: r.id as string, k: (seen.get(r.id) ?? 0) + Math.random() * 0.99 }));
    if (all.length < SIZE) fail("no questions yet", "TS404");
    const paper = all.sort((x, y) => x.k - y.k).slice(0, SIZE).map((x) => x.id);
    const counted = D.has("student_profiles", { user_id: me }) && D.count("quiz_runs", { user_id: me, subject, day, counted: 1 }) < DAILY;
    const id = crypto.randomUUID();
    D.insert("quiz_runs", { id, user_id: me, subject, paper, away: 0, flag: null, vs: null, idx: 0, served_at: null, status: "playing", score: 0, correct: 0, total_ms: 0, counted: counted ? 1 : 0, day, week: weekOf(D.now), school_key: null, started_at: D.now, finished_at: null });
    return serve(c, id);
  },
  /** Same ten questions as a friend's finished run. A duel, so it never counts for the board. */
  league_challenge(c, a) {
    const me = mustLogin(c), D = c.db, v = versus(c, str(a._run) ?? "") ?? fail("challenge not found", "TS404");
    if (!a._start || v.mine) return v;
    const had = D.get("quiz_runs", { user_id: me, vs: v.run });
    if (had) return serve(c, had.id);
    const day = dhakaDay(D.now);
    if (D.count("quiz_runs", { user_id: me, day }) >= 40) fail("enough for today", "TS429");
    for (const r of D.find("quiz_runs", { user_id: me, status: "playing" })) finish(c, r.id);
    const id = crypto.randomUUID();
    D.insert("quiz_runs", { id, user_id: me, subject: v.subject, paper: D.get("quiz_runs", { id: v.run })!.paper, away: 0, flag: null, vs: v.run, idx: 0, served_at: null, status: "playing", score: 0, correct: 0, total_ms: 0, counted: 0, day, week: weekOf(D.now), school_key: null, started_at: D.now, finished_at: null });
    return serve(c, id);
  },
  /** The player left the page in the middle of a question. */
  league_away(c, a) {
    const r = mine(c, a._run);
    if (r.status === "playing" && r.served_at !== null) c.db.update("quiz_runs", { away: r.away + 1 }, { id: r.id });
    return r.away + 1;
  },
  league_next: (c, a) => serve(c, mine(c, a._run).id),
  league_answer(c, a) {
    const r = mine(c, a._run), pick = int(a._choice);
    if (r.status !== "playing" || r.idx !== a._index || r.served_at === null) return { stale: true };
    return mark(c, r, late(c, r) || pick === null || pick < 0 ? null : pick);
  },
  /** "This question looks wrong": the admin sees the count. */
  league_report(c, a) {
    const q = str(a._question);
    if (!c.db.has("quiz_answers", ["question_id = ? AND run_id IN (SELECT id FROM quiz_runs WHERE user_id = ?)", q, c.uid])) fail("not yours", "TS403");
    if (c.db.insert("quiz_reports", { question_id: q, user_id: c.uid, created_at: c.db.now }, true)) c.db.update("quiz_questions", { reports: c.db.count("quiz_reports", { question_id: q }) }, { id: q });
    return true;
  },
  league_schools(c, a) {
    const q = schoolKey(a._q);
    if (!q || q.length < 3) return [];
    return c.db.all("SELECT name FROM school_names WHERE merged_into IS NULL AND instr(key, ?) > 0 ORDER BY length(key) LIMIT 8", q).map((r) => r.name);
  },
  league_set_school(c, a) {
    const name = left(nt(a._name), 120);
    if (!c.db.has("student_profiles", { user_id: c.uid })) fail("students only", "TS403");
    if (!name || !schoolKey(name) || findContact(name)) fail("school name needed", "TS422");
    c.db.update("student_profiles", { institution_name: schoolOf(c, name)!.name }, { user_id: c.uid });
    return true;
  },

  // ── Honours and student profiles ──
  my_honours(c) {
    const me = mustLogin(c), D = c.db, s = D.get("student_profiles", { user_id: me }), t = D.get("teacher_profiles", { user_id: me });
    const p = s ?? t, st = streaks(playDays(c, me), dhakaDay(D.now));
    return { role: t ? "teacher" : "student", name: p?.full_name ?? null, tsc_id: p?.tsc_id ?? null, photo_url: p?.profile_photo_url ?? null, school: s?.institution_name ?? t?.university_name ?? null, badges: badgesOf(c, me), solved: solved(c, me), streak: st.now, best_streak: st.best, taught: t ? taught(c, me) : 0, hidden: D.has("student_privacy", { user_id: me, hidden: 1 }) };
  },
  student_hide(c, a) {
    c.db.del("student_privacy", { user_id: c.uid });
    c.db.insert("student_privacy", { user_id: c.uid, hidden: a._hidden ? 1 : 0 });
    return !!a._hidden;
  },
  /** For verified teachers and admins. Short names only; phone, photo, address and guardian never. */
  search_students(c, a) {
    if (!seeStudents(c)) fail("verified teachers only", "TS403");
    const D = c.db, q = String(a._q ?? "").trim().toLowerCase(), ed = str(a._edition), hide = hiddenSet(c);
    const rows = D.all(
      `SELECT s.user_id, s.tsc_id, s.full_name, s.current_class, s.institution_name, s.district,
         (SELECT count(*) FROM ms_registrations r WHERE r.user_id = s.user_id AND r.status = 'registered') AS joined, (SELECT count(*) FROM ms_badges b WHERE b.user_id = s.user_id AND b.rank IS NOT NULL) AS medals
       FROM student_profiles s JOIN user_profiles u ON u.user_id = s.user_id WHERE u.user_status = 'active' AND (?1 IS NULL OR EXISTS (SELECT 1 FROM ms_registrations r WHERE r.user_id = s.user_id AND r.edition = ?1 AND r.status = 'registered'))
       ORDER BY medals DESC, joined DESC, s.created_at DESC`, ed,
    ).filter((s) => !hide.has(s.user_id) && nt(s.full_name) && (!q || [s.tsc_id, shortName(s.full_name), s.institution_name, s.district, s.current_class].join(" ").toLowerCase().includes(q)));
    const from = Math.max(int(a._offset) ?? 0, 0);
    return { total: rows.length, items: rows.slice(from, from + 24).map((s) => ({ tsc_id: s.tsc_id, name: shortName(s.full_name), class: s.current_class, school: s.institution_name, district: s.district, badges: badgesOf(c, s.user_id).slice(0, 5) })) };
  },
  get_student(c, a) {
    const D = c.db, s = D.get("student_profiles", { tsc_id: String(a._tsc_id ?? "").toUpperCase() }), own = s?.user_id === c.uid;
    if (!own && !seeStudents(c)) fail("verified teachers only", "TS403");
    if (!s || (!own && !isAdmin(c) && (D.has("student_privacy", { user_id: s.user_id, hidden: 1 }) || !D.has("user_profiles", { user_id: s.user_id, user_status: "active" })))) return null;
    const full = own || isAdmin(c) || connected(c, s.user_id, c.uid), st = streaks(playDays(c, s.user_id), dhakaDay(D.now));
    return {
      tsc_id: s.tsc_id, name: full ? s.full_name : shortName(s.full_name), own, class: s.current_class, curriculum: s.curriculum, school: s.institution_name, district: s.district, subjects: s.subjects ?? [], badges: badgesOf(c, s.user_id), solved: solved(c, s.user_id), streak: st.now, best_streak: st.best,
      mathsprint: D.all(
        `SELECT r.edition, e.label, r.tier, r.current_class AS class, r.institution_name AS school, CASE WHEN e.results_published AND NOT a.flagged AND a.status IN ('submitted', 'auto_submitted') THEN a.rank END AS rank,
           CASE WHEN e.results_published AND NOT a.flagged AND a.status IN ('submitted', 'auto_submitted') THEN a.score END AS score
         FROM ms_registrations r JOIN ms_editions e ON e.code = r.edition LEFT JOIN ms_attempts a ON a.registration_id = r.id WHERE r.user_id = ? AND r.status = 'registered' ORDER BY e.exam_at DESC`, s.user_id),
    };
  },

  // ── MathSprint: who is in which edition, and for which school ──
  ms_schools(c, a) {
    const by = new Map<string, Row>();
    for (const r of c.db.all(
      `SELECT r.institution_name AS name, CASE WHEN e.results_published AND NOT a.flagged AND a.status IN ('submitted', 'auto_submitted') THEN a.score ELSE 0 END AS score FROM ms_registrations r JOIN ms_editions e ON e.code = r.edition
       LEFT JOIN ms_attempts a ON a.registration_id = r.id WHERE r.edition = ? AND r.status = 'registered' AND e.is_published`, str(a._edition))) {
      const k0 = schoolKey(r.name), k = k0 && ((c.db.get("school_names", { key: k0 })?.merged_into as string | null) ?? k0);
      if (!k) continue;
      const x = by.get(k) ?? { name: c.db.get("school_names", { key: k })?.name ?? nt(r.name), players: 0, score: 0 };
      x.players++;
      x.score += r.score ?? 0;
      by.set(k, x);
    }
    return [...by.values()].sort((x, y) => y.score - x.score || y.players - x.players || (x.name < y.name ? -1 : 1)).slice(0, 100);
  },
  ms_participants(c, a) {
    mustLogin(c);
    const hide = hiddenSet(c), can = seeStudents(c), q = String(a._q ?? "").trim().toLowerCase();
    return c.db.all(
      `SELECT r.user_id, r.full_name, r.institution_name AS school, r.current_class AS class, r.tier, s.tsc_id, (SELECT b.badge FROM ms_badges b WHERE b.user_id = r.user_id AND b.edition = r.edition AND b.rank IS NOT NULL ORDER BY b.rank LIMIT 1) AS medal
       FROM ms_registrations r JOIN ms_editions e ON e.code = r.edition LEFT JOIN student_profiles s ON s.user_id = r.user_id WHERE r.edition = ?1 AND (?2 IS NULL OR r.tier = ?2) AND r.status = 'registered' AND e.is_published ORDER BY medal IS NULL, r.created_at`,
      str(a._edition), str(a._tier),
    ).filter((r) => !hide.has(r.user_id)).map((r) => ({ name: shortName(r.full_name), school: nt(r.school), class: r.class, tier: r.tier, medal: r.medal, me: r.user_id === c.uid, tsc_id: can ? r.tsc_id : null }))
      .filter((r) => !q || `${r.name} ${r.school ?? ""}`.toLowerCase().includes(q)).slice(0, 500);
  },

  // ── Admin ──
  admin_league(c, a) {
    mustAdmin(c);
    const D = c.db, subject = str(a._subject), q = `%${String(a._q ?? "").trim()}%`, week = weekOf(D.now);
    return {
      counts: D.all("SELECT subject, sum(is_active) AS active, count(*) AS total, sum(reports > 0) AS reported, sum(review = 'pending') AS pending FROM quiz_questions GROUP BY subject"),
      week: { runs: D.count("quiz_runs", { week, status: "done" }), players: people(c, week, null).length, schools: schools(c, week, null).slice(0, 5) },
      pending: D.all("SELECT * FROM quiz_questions WHERE review = 'pending' AND (?1 IS NULL OR subject = ?1) ORDER BY topic, id LIMIT 100", subject).map((x) => ({ ...x, options: JSON.parse(x.options) })),
      questions: D.all("SELECT * FROM quiz_questions WHERE (?1 IS NULL OR subject = ?1) AND (q LIKE ?2 OR topic LIKE ?2) ORDER BY reports DESC, created_at DESC LIMIT 60", subject, q).map((x) => ({ ...x, options: JSON.parse(x.options) })),
      schools: D.all("SELECT n.key, n.name, (SELECT count(DISTINCT user_id) FROM quiz_runs r WHERE r.school_key = n.key) AS players FROM school_names n WHERE merged_into IS NULL ORDER BY n.key LIMIT 500"),
    };
  },
  admin_quiz_save(c, a) {
    mustAdmin(c);
    const p = a._p ?? {}, options = list(p.options).map((o) => o.trim()).filter(Boolean), answer = int(p.answer);
    if (!BANK.includes(p.subject) || !nt(p.q) || options.length < 2 || options.length > 5 || answer === null || answer < 0 || answer >= options.length) fail("question, options and answer needed", "TS422");
    const row = { subject: p.subject, topic: left(nt(p.topic), 80), q: left(nt(p.q), 1500), options: JSON.stringify(options), answer, explain: left(nt(p.explain), 1500), is_active: p.is_active !== false, review: "ok" };
    const id = str(p.id);
    if (id) c.db.update("quiz_questions", { ...row, reports: 0 }, { id });
    else c.db.insert("quiz_questions", { id: crypto.randomUUID(), ...row, year: left(nt(p.year), 40), level: null, reports: 0, created_at: c.db.now });
    if (id) c.db.del("quiz_reports", { question_id: id });
    audit(c, "quiz_question_saved", "quiz_questions", id, { subject: p.subject });
    return true;
  },
  /** Yes: the question opens in the League. No: it never does. */
  admin_quiz_review(c, a) {
    mustAdmin(c);
    const q = c.db.update("quiz_questions", { review: a._ok === true ? "ok" : "no", is_active: a._ok === true }, { id: str(a._id), review: "pending" })[0] ?? fail("already decided", "TS409");
    audit(c, a._ok === true ? "quiz_question_approved" : "quiz_question_declined", "quiz_questions", null, { subject: q.subject, id: q.id });
    return true;
  },
  /** Two spellings of one school become one, with all their points. */
  admin_school_merge(c, a) {
    mustAdmin(c);
    const D = c.db, from = str(a._from), to = str(a._to);
    if (from === to || !D.has("school_names", { key: from }) || !D.has("school_names", ["key = ? AND merged_into IS NULL", to])) fail("pick two schools", "TS422");
    D.update("school_names", { merged_into: to }, ["key = ? OR merged_into = ?", from, from]);
    D.update("quiz_runs", { school_key: to }, { school_key: from });
    audit(c, "school_merged", "school_names", null, { from, to });
    return true;
  },
};
