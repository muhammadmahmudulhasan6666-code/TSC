// Exams a teacher or a coaching centre gives under its own name: topics and time chosen by them, questions from TSC's checked store.
// Students sit them from their own dashboard, free and outside the daily limit. The questions are seen on TSC only; no answer leaves the server before the exam has closed.
import type { Row } from "./db.ts";
import { deal, poolOf } from "./model.ts";
import { buyPlan, plansOf } from "./money.ts";
import { OWN_SUBJECTS } from "./patterns.ts";
import { type Ctx, DAY, ago, audit, dayMon, fail, int, isAdmin, left, mustLogin, noContact, notify, nt, str, tscIdOf, verifiedTeacher } from "./util.ts";

/** Plenty for a coaching centre, and too few to copy the store. */
const PER_MONTH = 40, SWAPS = 30, SEATS = 300, TELL = 100;
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const MIN = 60e3, GRACE_OPEN = 10 * MIN;
const ids = (v: any): string[] => (Array.isArray(v) ? v : JSON.parse(v));
const partsOf = (x: Row): { subject: string; topics: string[]; n: number }[] => (typeof x.parts === "string" ? JSON.parse(x.parts) : x.parts);

const until = (c: Ctx, me: string) => c.db.val<string>("SELECT max(ends_at) FROM exam_plans WHERE teacher_id = ? AND status = 'active' AND ends_at > ?", me, c.db.now) ?? null;
const may = (c: Ctx, me: string) => isAdmin(c) || (verifiedTeacher(c, me) && until(c, me) !== null);

export function examPaid(c: Ctx, p: Row, ok: boolean) {
  if (!ok) return;
  const D = c.db, days = D.val<number>("SELECT duration_days FROM service_prices WHERE code = ?", p.service_code) ?? 30, from = until(c, p.user_id) ?? D.now;
  const r = D.update("exam_plans", { status: "active", starts_at: from, ends_at: new Date(Date.parse(from) + days * DAY).toISOString() }, { id: p.ref_id })[0];
  notify(c, p.user_id, "class_exam", "নিজের নামে পরীক্ষা চালু হয়েছে", `${dayMon(r.ends_at)} পর্যন্ত নিজের নাম আর logo দিয়ে পরীক্ষা নিতে পারবেন।`, { link: "/dashboard/exams" });
}

const state = (c: Ctx, x: Row) => (x.closes_at <= c.db.now ? "closed" : x.shut ? "ending" : x.opens_at > c.db.now ? "soon" : "open");
/** What anyone with the code may see. */
const face = (c: Ctx, x: Row) => ({
  id: x.id, code: x.code, title: x.title, brand: x.brand, logo: x.logo_key, parts: partsOf(x).map(({ subject, n }) => ({ subject, n })), n: ids(x.paper).length,
  minutes: x.minutes, neg: x.neg, opens_at: x.opens_at, closes_at: x.closes_at, state: state(c, x),
});
const own = (c: Ctx, id: unknown): Row => {
  const me = mustLogin(c), x = c.db.get("class_exams", { id: str(id) ?? "" });
  return x && (x.teacher_id === me || isAdmin(c)) ? x : fail("not yours", "TS404");
};
const byCode = (c: Ctx, code: unknown) => c.db.get("class_exams", { code: (str(code) ?? "").trim().toUpperCase() }) ?? fail("no such exam", "TS404");
/** The questions of a level: a school class gets the easy ones first, an admission batch the others. */
function cards(c: Ctx, subject: string, level: string, topics: string[]) {
  return Object.fromEntries(Object.entries(poolOf(c, subject)).filter(([t]) => !topics.length || topics.includes(t)).map(([t, [hard, easy]]) => [t, level === "ssc" ? [easy, hard] : level === "hsc" ? [hard, easy] : [[...hard, ...easy], []]] as [string, [string[], string[]]]));
}
const count = (p: ReturnType<typeof cards>) => Object.values(p).reduce((n, [a, b]) => n + a.length + b.length, 0);

export const exams: Record<string, (c: Ctx, a: any) => any> = {
  /** The teacher's desk. An admin sees everybody's exams. */
  my_exam_desk(c) {
    const me = mustLogin(c), D = c.db, all = isAdmin(c), verified = verifiedTeacher(c, me);
    return {
      verified, admin: all, may: may(c, me), until: until(c, me), plans: plansOf(c, "exam"), per_month: PER_MONTH, seats: SEATS,
      waiting: D.has("exam_plans", ["teacher_id = ? AND status = 'awaiting_payment' AND EXISTS (SELECT 1 FROM payment_requests p WHERE p.id = payment_request_id AND p.status = 'pending' AND p.trx_id IS NOT NULL)", me]),
      last: D.one("SELECT brand, logo_key AS logo FROM class_exams WHERE teacher_id = ? ORDER BY created_at DESC", me) ?? null,
      exams: D.all(`SELECT x.*, (SELECT count(*) FROM mcq_sets s WHERE s.class_id = x.id) AS sat FROM class_exams x ${all ? "" : "WHERE teacher_id = ?"} ORDER BY created_at DESC LIMIT 100`, ...(all ? [] : [me])).map((x) => ({ ...face(c, x), sat: x.sat, by: all ? tscIdOf(c, x.teacher_id) : null })),
    };
  },
  exam_buy(c, a) {
    const me = mustLogin(c), D = c.db;
    if (!verifiedTeacher(c, me)) fail("only verified teachers", "TS403");
    return buyPlan(c, "exam", a._plan, "exam_plans", D.one("SELECT * FROM exam_plans WHERE teacher_id = ? AND status = 'awaiting_payment' ORDER BY created_at DESC", me),
      () => D.insert("exam_plans", { id: crypto.randomUUID(), teacher_id: me, status: "awaiting_payment", payment_request_id: null, starts_at: null, ends_at: null, created_at: D.now })!, a._voucher);
  },
  /** Topics of a subject with the number of questions, for the form. */
  exam_topics(c, a) {
    const me = mustLogin(c), subject = str(a._subject) ?? "";
    if (!verifiedTeacher(c, me) && !isAdmin(c)) fail("teachers only", "TS403");
    if (!OWN_SUBJECTS.includes(subject)) fail("unknown subject", "TS404");
    return Object.entries(poolOf(c, subject)).map(([topic, [x, y]]) => ({ topic, n: x.length + y.length })).filter((t) => t.topic && t.n >= 3).sort((x, y) => y.n - x.n);
  },
  exam_create(c, a) {
    const me = mustLogin(c), D = c.db, p = a._p ?? {};
    if (!may(c, me)) fail("the plan is needed", "TS402");
    if (!isAdmin(c) && D.count("class_exams", ["teacher_id = ? AND created_at > ?", me, ago(c, 30 * DAY)]) >= PER_MONTH) fail("enough for this month", "TS429");
    const title = left(nt(p.title), 80), brand = left(nt(p.brand), 60), logo = str(p.logo) || null, minutes = int(p.minutes) ?? 0, level = ["ssc", "hsc", "mix"].includes(p.level) ? p.level : "mix";
    if (!title || title.length < 3 || !brand || brand.length < 2) fail("title and name needed", "TS422");
    noContact(`${title} ${brand}`);
    if (logo && (!logo.startsWith(`brand/${me}/`) || !D.has("media_files", { key: logo, owner_id: me }))) fail("bad picture", "TS422");
    const want = Array.isArray(p.parts) ? p.parts : [], used = new Set<string>();
    if (!want.length || want.length > 8) fail("choose subjects", "TS422");
    const parts = want.map((w: any) => {
      const subject = str(w?.subject) ?? "", n = Number(w?.n), topics = (Array.isArray(w?.topics) ? w.topics : []).map(String).slice(0, 60);
      if (!OWN_SUBJECTS.includes(subject) || used.has(subject) || !Number.isInteger(n) || n < 1 || n > 100) fail("bad subject", "TS422");
      used.add(subject);
      return { subject, topics, n };
    });
    const total = parts.reduce((n: number, x: any) => n + x.n, 0);
    if (total < 5 || total > 100) fail("5 to 100 questions", "TS422");
    if (minutes < 5 || minutes > 180) fail("5 to 180 minutes", "TS422");
    const opens = Date.parse(p.opens_at), closes = Date.parse(p.closes_at), now = Date.parse(D.now);
    if (!(opens >= now - GRACE_OPEN) || opens > now + 60 * DAY || !(closes >= Math.max(opens, now) + minutes * MIN) || closes > opens + 14 * DAY) fail("check the times", "TS423");
    // New to this teacher's students first.
    const seen = new Set(D.all("SELECT paper FROM class_exams WHERE teacher_id = ? ORDER BY created_at DESC LIMIT 60", me).flatMap((x) => ids(x.paper)));
    const paper = parts.flatMap((x: any) => { const have = cards(c, x.subject, level, x.topics); if (count(have) < x.n) fail(`not enough in ${x.subject}`, "TS404"); return deal(have, x.n, seen); });
    let code = "";
    do code = Array.from(crypto.getRandomValues(new Uint8Array(7)), (b) => LETTERS[b % LETTERS.length]).join(""); while (D.has("class_exams", { code }));
    const x = D.insert("class_exams", { id: crypto.randomUUID(), code, teacher_id: me, title, brand, logo_key: logo, parts: JSON.stringify(parts), level, paper: JSON.stringify(paper), minutes, neg: p.neg === false ? 0 : 0.25, opens_at: new Date(opens).toISOString(), closes_at: new Date(closes).toISOString(), swaps: 0, created_at: D.now })!;
    // Students who sat this teacher's exams before hear of the new one.
    for (const r of D.all("SELECT user_id FROM class_members WHERE teacher_id = ? ORDER BY joined_at DESC LIMIT ?", me, TELL)) notify(c, r.user_id, "class_exam", `নতুন পরীক্ষা: ${title}`, `${brand} একটা পরীক্ষা দিয়েছে। ${total}টা প্রশ্ন, ${minutes} মিনিট।`, { link: `/exam/${code}` });
    return { id: x.id, code };
  },
  /** The paper with its answers and everybody's results: for the teacher who made it. */
  exam_open(c, a) {
    const x = own(c, a._id), D = c.db, list = ids(x.paper), qs = new Map(D.all("SELECT id, subject, topic, year, q, options, answer, explain FROM quiz_questions WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(list)).map((q) => [q.id, q]));
    const sets = D.all("SELECT s.*, p.full_name, p.tsc_id FROM mcq_sets s LEFT JOIN student_profiles p ON p.user_id = s.user_id WHERE s.class_id = ? ORDER BY s.status = 'done' DESC, s.ranked DESC, s.score DESC, s.ms", x.id), done = sets.filter((s) => s.status === "done");
    const right = new Map<string, number>();
    for (const s of done) { const m = JSON.parse(s.marks); ids(s.paper).forEach((q, i) => m[i] === 1 && right.set(q, (right.get(q) ?? 0) + 1)); }
    return {
      ...face(c, x), swaps_left: sets.length ? 0 : SWAPS - x.swaps, mine: x.teacher_id === c.uid,
      questions: list.map((id) => qs.get(id)).filter((q) => !!q).map((q) => ({ id: q!.id, subject: q!.subject, topic: q!.topic, year: q!.year, q: q!.q, options: JSON.parse(q!.options), answer: q!.answer, explain: q!.explain, right: right.get(q!.id) ?? 0 })),
      // A name, a TSC ID and marks. No phone, address or school.
      results: sets.map((s, i) => ({ id: s.id, name: nt(s.full_name) ?? null, tsc_id: s.tsc_id ?? tscIdOf(c, s.user_id), rank: s.ranked ? i + 1 : null, done: s.status === "done", late: s.status === "done" && !s.ranked, score: s.score, correct: s.correct, wrong: s.wrong, ms: s.ms })),
      average: done.length ? Math.round((done.reduce((n, s) => n + s.score, 0) / done.length) * 10) / 10 : null,
    };
  },
  /** Another question on the same topic, while nobody has begun. */
  exam_swap(c, a) {
    const x = own(c, a._id), D = c.db, list = ids(x.paper), at = list.indexOf(str(a._question) ?? "");
    if (at < 0) fail("no such question", "TS404");
    if (D.has("mcq_sets", { class_id: x.id })) fail("students have begun", "TS409");
    if (x.swaps >= SWAPS) fail("enough changes", "TS429");
    const q = D.get("quiz_questions", { id: list[at] })!, part = partsOf(x).find((p) => p.subject === q.subject), same = cards(c, q.subject, x.level, [q.topic]), taken = new Set(list);
    const fresh = (p: ReturnType<typeof cards>) => Object.fromEntries(Object.entries(p).map(([t, [m, n]]) => [t, [m.filter((id) => !taken.has(id)), n.filter((id) => !taken.has(id))] as [string[], string[]]]));
    const next = deal(fresh(same), 1, new Set())[0] ?? deal(fresh(cards(c, q.subject, x.level, part?.topics ?? [])), 1, new Set())[0] ?? fail("no other question", "TS404");
    list[at] = next;
    D.update("class_exams", { paper: JSON.stringify(list), swaps: x.swaps + 1 }, { id: x.id });
    return true;
  },
  /** Ends it now: nobody can begin any more, and answers open. One nobody sat is taken away. */
  exam_close(c, a) {
    const x = own(c, a._id), D = c.db;
    if (x.teacher_id !== c.uid) audit(c, "class_exam_closed", "class_exams", x.id, { code: x.code });
    if (!D.has("mcq_sets", { class_id: x.id })) { D.del("class_exams", { id: x.id }); return { gone: true }; }
    if (!["closed", "ending"].includes(state(c, x))) {
      // Whoever is writing may finish: answers stay shut until the last of them runs out of time.
      const last = D.val<string>("SELECT max(started_at) FROM mcq_sets WHERE class_id = ? AND status = 'open'", x.id), end = last ? new Date(Date.parse(last) + x.minutes * MIN).toISOString() : D.now;
      D.update("class_exams", { closes_at: end <= D.now ? D.now : end < x.closes_at ? end : x.closes_at, shut: 1 }, { id: x.id });
    }
    return { gone: false };
  },

  // ── The student's side ──
  exam_door(c, a) {
    const x = byCode(c, a._code), s = c.uid ? c.db.get("mcq_sets", { class_id: x.id, user_id: c.uid }) : null;
    return { ...face(c, x), mine: x.teacher_id === c.uid, set: s ? { id: s.id, done: s.status === "done" } : null };
  },
  /** Begins the exam, once. The questions are the same for everyone, in another order for each. */
  exam_enter(c, a) {
    const me = mustLogin(c), D = c.db, x = byCode(c, a._code), have = D.get("mcq_sets", { class_id: x.id, user_id: me });
    if (have) return { id: have.id };
    if (x.teacher_id === me) fail("your own exam", "TS403");
    if (state(c, x) === "soon") fail("not yet", "TS425");
    if (state(c, x) !== "open") fail("closed", "TS410");
    if (D.count("mcq_sets", { class_id: x.id }) >= SEATS) fail("full", "TS429");
    const list = ids(x.paper), paper: string[] = [];
    let at = 0;
    for (const { n } of partsOf(x)) { const some = list.slice(at, (at += n)); for (let i = some.length - 1; i > 0; i--) { const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1); [some[i], some[j]] = [some[j], some[i]]; } paper.push(...some); }
    if (!D.has("class_members", { teacher_id: x.teacher_id, user_id: me })) D.insert("class_members", { teacher_id: x.teacher_id, user_id: me, joined_at: D.now });
    const s = D.insert("mcq_sets", { id: crypto.randomUUID(), user_id: me, test_id: null, class_id: x.id, subject: "class", day: D.now.slice(0, 10), paper, minutes: x.minutes, mark: 1, neg: x.neg, first: 0, picked: null, marks: null, status: "open", score: null, correct: 0, wrong: 0, ms: null, ranked: 0, started_at: D.now, finished_at: null })!;
    return { id: s.id };
  },
  /** Exams of the teachers I sit with: to come, open, and done. */
  my_class_exams(c) {
    const me = mustLogin(c), D = c.db;
    return {
      teachers: D.all("SELECT m.teacher_id, (SELECT brand FROM class_exams x WHERE x.teacher_id = m.teacher_id ORDER BY created_at DESC LIMIT 1) AS brand FROM class_members m WHERE m.user_id = ? ORDER BY m.joined_at DESC", me).filter((t) => t.brand).map((t) => ({ tsc_id: tscIdOf(c, t.teacher_id), brand: t.brand })),
      exams: D.all("SELECT x.*, s.id AS set_id, s.status AS set_status, s.score FROM class_exams x LEFT JOIN mcq_sets s ON s.class_id = x.id AND s.user_id = ?1 WHERE s.id IS NOT NULL OR (x.closes_at > ?2 AND x.shut = 0 AND x.teacher_id IN (SELECT teacher_id FROM class_members WHERE user_id = ?1)) ORDER BY x.opens_at DESC LIMIT 60", me, D.now)
        .map((x) => ({ ...face(c, x), set: x.set_id ? { id: x.set_id, done: x.set_status === "done", score: x.score } : null })),
    };
  },
  /** No more news from this teacher. */
  exam_leave(c, a) {
    const me = mustLogin(c), t = c.db.val<string>("SELECT user_id FROM teacher_profiles WHERE tsc_id = ?", str(a._tsc_id) ?? "");
    if (t) c.db.del("class_members", { teacher_id: t, user_id: me });
    return true;
  },
};
