// Honours, student profiles, a student's school, and the store of questions in the admin panel.
import type { Row } from "./db.ts";
import { badgesOf, playDays, solved, streaks, taught } from "./badges.ts";
import { buildTests } from "./mcq.ts";
import { levelOf, pickSchool, schoolKey, schoolOf } from "./schools.ts";
import { MCQ_SUBJECTS, SUBJECTS } from "./subjects.ts";
import { type Ctx, DAY, ago, audit, connected, dhakaDay, fail, findContact, int, isAdmin, left, list, mustAdmin, mustLogin, notify, nt, str, verifiedTeacher } from "./util.ts";

/** A TSC week runs Saturday to Friday, Dhaka time; named by its Saturday. */
export const weekOf = (iso: string) => {
  const d = new Date(dhakaDay(iso));
  return new Date(+d - ((d.getUTCDay() + 1) % 7) * DAY).toISOString().slice(0, 10);
};
/** First name and an initial: enough to be proud of, not enough to be found by a stranger. */
export function shortName(full: unknown): string {
  const w = String(full ?? "").trim().split(/\s+/).filter(Boolean);
  if (!w.length) return "TSC Student";
  const title = /^(md|mst|mohammad|mohammed|muhammad|mohd|মো|মোঃ|মোছাঃ|মোসাঃ)\.?$/i.test(w[0]) && w.length > 1 ? `${w.shift()} ` : "";
  return `${title}${w[0]}${w[1] ? ` ${[...w[1]][0]}.` : ""}`;
}
const hiddenSet = (c: Ctx) => new Set(c.db.all("SELECT user_id FROM student_privacy WHERE hidden = 1").map((r) => r.user_id as string));

const seeStudents = (c: Ctx) => verifiedTeacher(c, c.uid) || isAdmin(c);

export const league: Record<string, (c: Ctx, a: any) => any> = {
  league_schools(c, a) {
    const q = schoolKey(a._q);
    if (!q || q.length < 3) return [];
    return c.db.all("SELECT name FROM school_names WHERE merged_into IS NULL AND instr(key, ?) > 0 ORDER BY length(key) LIMIT 8", q).map((r) => r.name);
  },
  /** A picked school, a new one with its place, or only a name. */
  league_set_school(c, a) {
    const st = c.db.get("student_profiles", { user_id: c.uid }) ?? fail("students only", "TS403");
    const got = pickSchool(c, { id: a._school, name: a._name, district: a._district, thana: a._thana, add: a._add === true }, st.district);
    if (!got.institution_name || (!got.school_key && !schoolKey(got.institution_name))) fail("school name needed", "TS422");
    c.db.update("student_profiles", got, { user_id: c.uid });
    return got;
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
  ms_schools(c, a) { // older open pages still ask for this; sprint_schools has taken over
    const by = new Map<string, Row>();
    for (const r of c.db.all(
      `SELECT r.institution_name AS name, r.school_key, CASE WHEN e.results_published AND NOT a.flagged AND a.status IN ('submitted', 'auto_submitted') THEN a.score ELSE 0 END AS score FROM ms_registrations r JOIN ms_editions e ON e.code = r.edition
       LEFT JOIN ms_attempts a ON a.registration_id = r.id WHERE r.edition = ? AND r.status = 'registered' AND e.is_published`, str(a._edition))) {
      const s = schoolOf(c, { institution_name: r.name, school_key: r.school_key }), k = s?.key;
      if (!k) continue;
      const x = by.get(k) ?? { name: s.name, players: 0, score: 0 };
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
    const D = c.db, subject = str(a._subject), q = `%${String(a._q ?? "").trim()}%`;
    return {
      counts: D.keep("quiz_admin", "quiz_questions", "", () => D.all("SELECT subject, sum(is_active) AS active, count(*) AS total, sum(reports > 0) AS reported, sum(review = 'pending' AND checked IS 'differs') AS pending, sum(review = 'pending' AND checked IS NOT 'differs') AS checking FROM quiz_questions GROUP BY subject")),
      pending: D.all("SELECT * FROM quiz_questions WHERE review = 'pending' AND checked = 'differs' AND (?1 IS NULL OR subject = ?1) ORDER BY topic, id LIMIT 100", subject).map((x) => ({ ...x, options: JSON.parse(x.options) })),
      questions: D.keep("quiz_list", "quiz_questions", `${subject}|${q}`, () => D.all("SELECT * FROM quiz_questions WHERE (?1 IS NULL OR subject = ?1) AND (q LIKE ?2 OR topic LIKE ?2) ORDER BY reports DESC, created_at DESC LIMIT 60", subject, q).map((x) => ({ ...x, options: JSON.parse(x.options) }))),
      schools: D.all("SELECT n.key, n.name, n.district, n.thana, (SELECT count(DISTINCT user_id) FROM quiz_runs r WHERE r.school_key = n.key) AS players FROM school_names n WHERE merged_into IS NULL ORDER BY n.key LIMIT 500"),
    };
  },
  admin_quiz_save(c, a) {
    mustAdmin(c);
    const p = a._p ?? {}, options = list(p.options).map((o) => o.trim()).filter(Boolean), answer = int(p.answer);
    if (!MCQ_SUBJECTS.includes(p.subject) || !nt(p.q) || options.length < 2 || options.length > 5 || answer === null || answer < 0 || answer >= options.length) fail("question, options and answer needed", "TS422");
    const row = { subject: p.subject, topic: left(nt(p.topic), 80), q: left(nt(p.q), 1500), options: JSON.stringify(options), answer, explain: left(nt(p.explain), 1500), is_active: p.is_active !== false, review: "ok" };
    const id = str(p.id);
    if (id) c.db.update("quiz_questions", { ...row, reports: 0 }, { id });
    else c.db.insert("quiz_questions", { id: crypto.randomUUID(), ...row, year: left(nt(p.year), 40), level: null, reports: 0, created_at: c.db.now });
    if (id) c.db.del("quiz_reports", { question_id: id });
    if (row.is_active) buildTests(c, p.subject);
    audit(c, "quiz_question_saved", "quiz_questions", id, { subject: p.subject });
    return true;
  },
  /** Yes: the question opens in TSC MCQ. No: it never does. */
  admin_quiz_review(c, a) {
    mustAdmin(c);
    const q = c.db.update("quiz_questions", { review: a._ok === true ? "ok" : "no", is_active: a._ok === true }, { id: str(a._id), review: "pending" })[0] ?? fail("already decided", "TS409");
    if (a._ok === true) buildTests(c, q.subject);
    audit(c, a._ok === true ? "quiz_question_approved" : "quiz_question_declined", "quiz_questions", null, { subject: q.subject, id: q.id });
    return true;
  },
};
