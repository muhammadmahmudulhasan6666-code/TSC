// TSC MCQ: fixed exams, the same for everyone, so each has its own ranking. A few free exams a day, no limit with Premium.
// An exam is written twice only, when it starts and when it is handed in.
import type { Db, Row } from "./db.ts";
import { settingOr } from "./control.ts";
import { shortName, weekOf } from "./league.ts";
import { type Shape, marksOf, modelPaper, roomToday, shapeOf, stock } from "./model.ts";
import { buyPlan, plansOf } from "./money.ts";
import { OWN_SUBJECTS } from "./patterns.ts";
import { MCQ_SUBJECTS, TRACKS } from "./subjects.ts";
import { type Ctx, DAY, ago, fail, int, isAdmin, mustAdmin, mustLogin, notify, nt, str } from "./util.ts";

const SIZE = 10, MINUTES = 8, NEG = 0.25, MONTH = 30;
const RUSH = 15, RUSH_MS = 10 * 60e3; // nobody sits more exams than this in ten minutes; a copying program would
const GRACE = 30e3; // a slow connection may hand in this much late and still be ranked

type Test = { id: string; subject: string; topic: string; kind: "set" | "mmh" | "topic" | "past"; no: number; n: number; minutes: number; mark: number; neg: number; main?: string };
/** The list of exams without their questions. It changes only when exams are added; `main` is the subject most of a mixed past paper comes from. */
const lists = new WeakMap<Db, { ver: number; at: number; all: Test[]; by: Map<string, Test> }>();
function tests(c: Ctx) {
  const D = c.db, ver = D.ver.mcq_tests ?? 0, have = lists.get(D);
  if (have?.ver === ver && Date.now() - have.at < 6e5) return have;
  const all = D.keep<Test[]>("mcq_list", "mcq_tests", "", () => {
    const list = D.all("SELECT id, subject, topic, kind, no, json_array_length(paper) AS n, minutes, mark, neg FROM mcq_tests WHERE active ORDER BY rowid") as Test[], by = new Map(list.map((t) => [t.id, t]));
    for (const r of D.all("SELECT t.id, q.subject FROM mcq_tests t, json_each(t.paper) j JOIN quiz_questions q ON q.id = j.value WHERE t.active AND t.kind = 'past' AND t.subject = 'admission' GROUP BY t.id, q.subject ORDER BY t.id, count(*), q.subject")) by.get(r.id)!.main = r.subject;
    return list;
  });
  const next = { ver, at: Date.now(), all, by: new Map(all.map((t) => [t.id, t])) };
  lists.set(D, next);
  return next;
}
const title = (t: Test) => ({ id: t.id, topic: t.topic, kind: t.kind, no: t.no, n: t.n, minutes: t.minutes, main: t.main });
/** n of a long list, at random, none twice. */
const some = (list: string[], n: number) => { const out = new Set<string>(); while (out.size < Math.min(n, list.length)) out.add(list[Math.floor(Math.random() * list.length)]); return [...out]; };
/** An exam day runs from 6 am to 6 am in Dhaka, which is one day in UTC. */
const examDay = (iso: string) => iso.slice(0, 10);
const freeLimit = (c: Ctx) => Math.max(0, int(settingOr(c, "mcq").free_per_day) ?? 3);
const premiumUntil = (c: Ctx): string | null => c.db.val("SELECT max(ends_at) FROM mcq_plans WHERE user_id = ? AND status = 'active' AND ends_at > ?", c.uid, c.db.now);
const premium = (c: Ctx) => isAdmin(c) || premiumUntil(c) !== null;
/** Model tests come with the larger plan. */
const modelUntil = (c: Ctx): string | null => c.db.val("SELECT max(ends_at) FROM mcq_plans WHERE user_id = ?1 AND status = 'active' AND model = 1 AND ends_at > ?2 AND EXISTS (SELECT 1 FROM mcq_plans WHERE user_id = ?1 AND status = 'active' AND model = 1 AND starts_at <= ?2 AND ends_at > ?2)", c.uid, c.db.now);
const canModel = (c: Ctx) => isAdmin(c) || modelUntil(c) !== null;
const usedToday = (c: Ctx) => c.db.count("mcq_sets", ["user_id = ? AND day = ? AND test_id IS NOT NULL", c.uid, examDay(c.db.now)]);
/** What I have finished. A class exam that others are still sitting stays out, or its answers would show in the mistake book. */
const mySets = (c: Ctx): Row[] => c.db.all("SELECT * FROM mcq_sets WHERE user_id = ?1 AND status = 'done' AND (class_id IS NULL OR NOT EXISTS (SELECT 1 FROM class_exams x WHERE x.id = class_id AND x.closes_at > ?2)) ORDER BY started_at DESC LIMIT 400", c.uid, c.db.now).map((r) => ({ ...r, paper: ids(r.paper), marks: JSON.parse(r.marks) }));
const ids = (v: any): string[] => (Array.isArray(v) ? v : JSON.parse(v));
/** Questions whose latest answer was wrong. */
function wrongIds(done: Row[]): string[] {
  const last = new Map<string, number>();
  for (const s of done) s.paper.forEach((q: string, i: number) => !last.has(q) && last.set(q, s.marks[i]));
  return [...last].filter(([, m]) => m === 0).map(([q]) => q);
}
/** One bound value however many ids: a query here takes 100 at most. */
const questions = (c: Ctx, list: string[]) => {
  const all = new Map(c.db.all("SELECT id, subject, q, options, answer, explain, topic, year FROM quiz_questions WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(list)).map((q) => [q.id, q]));
  return list.map((id) => all.get(id)).filter((q) => !!q) as Row[];
};

// ── Ranking: first attempts only, higher marks first, then less time ──
const AHEAD = "test_id = ?1 AND ranked = 1 AND (score > ?2 OR (score = ?2 AND ms < ?3))";
function place(c: Ctx, r: Row) {
  if (!r.test_id) return { rank: null, players: 0 };
  const players = c.db.count("mcq_sets", { test_id: r.test_id, ranked: 1 });
  return { rank: r.ranked ? (c.db.val<number>(`SELECT count(*) FROM mcq_sets WHERE ${AHEAD}`, r.test_id, r.score, r.ms) ?? 0) + 1 : null, players };
}
function board(c: Ctx, test: string) {
  return c.db.all(
    `SELECT m.user_id, m.score, m.ms, s.full_name, s.institution_name, coalesce(p.hidden, 0) AS hidden FROM mcq_sets m LEFT JOIN student_profiles s ON s.user_id = m.user_id LEFT JOIN student_privacy p ON p.user_id = m.user_id
     WHERE m.test_id = ? AND m.ranked = 1 ORDER BY m.score DESC, m.ms, m.finished_at LIMIT 10`, test,
  ).map((x, i) => ({ rank: i + 1, name: x.hidden ? null : shortName(x.full_name), school: x.hidden ? null : nt(x.institution_name), score: x.score, ms: x.ms, me: x.user_id === c.uid }));
}
/** Likes and stars of an exam, and mine. */
function votes(c: Ctx, test: string) {
  const v = c.db.one("SELECT coalesce(sum(liked), 0) AS likes, avg(rating) AS rating, count(rating) AS raters FROM mcq_votes WHERE test_id = ?", test)!, my = c.uid ? c.db.get("mcq_votes", { test_id: test, user_id: c.uid }) : null;
  return { likes: v.likes, rating: v.rating === null ? null : Math.round(v.rating * 10) / 10, raters: v.raters, my_like: !!my?.liked, my_rating: my?.rating ?? null };
}
const result = (c: Ctx, s: Row) => {
  const t = tests(c).by.get(s.test_id);
  return { id: s.id, test: s.test_id, subject: s.subject, topic: t?.topic ?? null, no: t?.no ?? null, score: s.score, full: s.paper.length * s.mark, correct: s.correct, wrong: s.wrong, n: s.paper.length, day: s.day, ...place(c, s) };
};
/** A model test by subject: how many were right, wrong and left, and the marks. Its marks may differ from subject to subject. */
function sheet(r: Row) {
  const shape = shapeOf(r)!, marks: (number | null)[] = typeof r.marks === "string" ? JSON.parse(r.marks) : r.marks;
  let at = 0;
  return shape.parts.map(([subject, n, mark]) => { const mine = marks.slice(at, (at += n)), right = mine.filter((m) => m === 1).length, wrong = mine.filter((m) => m === 0).length; return { subject, n, mark, right, wrong, score: Math.round((right - wrong * r.neg) * mark * 100) / 100 }; });
}
const fullOf = (r: Row) => (r.shape ? marksOf(r).reduce((a, b) => a + b, 0) : ids(r.paper).length * r.mark);
const deadline = (r: Row) => new Date(Date.parse(r.started_at) + r.minutes * 60e3).toISOString();
/** While it is open no answer leaves the server. */
function show(c: Ctx, r: Row): Row {
  if (r.class_id) return showClass(c, r);
  const t = r.test_id ? tests(c).by.get(r.test_id) : null, qs = questions(c, ids(r.paper)), done = r.status === "done", picked = done ? JSON.parse(r.picked) : [];
  return {
    id: r.id, test: r.test_id, subject: r.subject, kind: r.shape ? "model" : t?.kind ?? (r.subject === "mixed" ? "wrong" : "build"), topic: t?.topic ?? null, no: t?.no ?? null, status: r.status, started_at: r.started_at, server_now: c.db.now, deadline: deadline(r), mark: r.mark, neg: r.neg, full: fullOf(r), shape: shapeOf(r),
    ...(done ? { sheet: r.shape ? sheet(r) : null, score: r.score, correct: r.correct, wrong: r.wrong, ms: r.ms, finished_at: r.finished_at, late: !!r.first && !r.ranked, first: !!r.first, ...place(c, r), board: r.test_id ? board(c, r.test_id) : [], votes: r.test_id ? votes(c, r.test_id) : null } : {}),
    questions: qs.map((q, i) => ({ id: q.id, subject: q.subject, q: q.q, options: JSON.parse(q.options), topic: q.topic, year: q.year, ...(done ? { answer: q.answer, explain: q.explain, picked: picked[i] ?? null } : {}) })),
  };
}
/** A class exam ends with its window. Until then a finished paper shows marks only. */
function showClass(c: Ctx, r: Row): Row {
  const x = c.db.get("class_exams", { id: r.class_id }), base = show(c, { ...r, class_id: null }), shut = !!x && x.closes_at > c.db.now, done = r.status === "done", end = deadline(r);
  const cls = { title: x?.title ?? "", brand: x?.brand ?? "", logo: x?.logo_key ?? null, closes_at: x?.closes_at ?? null, hidden: done && shut };
  const all = done && !shut ? c.db.all("SELECT s.user_id, s.score, s.ms, p.full_name, coalesce(h.hidden, 0) AS hidden FROM mcq_sets s LEFT JOIN student_profiles p ON p.user_id = s.user_id LEFT JOIN student_privacy h ON h.user_id = s.user_id WHERE s.class_id = ? AND s.ranked = 1 ORDER BY s.score DESC, s.ms, s.finished_at", r.class_id) : [];
  return {
    ...base, kind: "class", cls, late: done && !r.ranked, deadline: x && x.closes_at < end ? x.closes_at : end, n: ids(r.paper).length,
    rank: r.ranked && all.length ? all.findIndex((v) => v.user_id === r.user_id) + 1 : null, players: all.length,
    board: all.slice(0, 10).map((v, i) => ({ rank: i + 1, name: v.hidden ? null : shortName(v.full_name), school: null, score: v.score, ms: v.ms, me: v.user_id === c.uid })),
    questions: cls.hidden ? [] : base.questions,
  };
}
const mine = (c: Ctx, id: unknown): Row => c.db.get("mcq_sets", { id: str(id), user_id: mustLogin(c) }) ?? fail("not yours", "TS404");

/** How many exams of one day count: as many as everybody may sit free, so that Premium buys practice and never a place. */
const DAILY = 3;
/** The Saturday this exam week began, at 6 am like every exam day. */
const examWeek = (c: Ctx) => weekOf(`${examDay(c.db.now)}T00:00:00Z`);
/** A week's standing: marks out of 100 in first attempts handed in on time, the best three of each day, added up. */
export function standing(c: Ctx): Row[] {
  const from = examWeek(c);
  return c.db.all(
    `SELECT user_id, sum(pct) AS points, count(*) AS exams, sum(ms) AS ms FROM (
       SELECT user_id, ms, max(0, round(100.0 * score / (json_array_length(paper) * mark))) AS pct, row_number() OVER (PARTITION BY user_id, day ORDER BY score / (json_array_length(paper) * mark) DESC, ms) AS k
       FROM mcq_sets WHERE day >= ? AND status = 'done' AND ranked = 1 AND test_id IS NOT NULL
     ) WHERE k <= ${DAILY} GROUP BY user_id ORDER BY points DESC, ms, user_id`, from);
}

export function mcqPaid(c: Ctx, p: Row, ok: boolean) {
  const D = c.db;
  if (!ok) return;
  const days = D.val<number>("SELECT duration_days FROM service_prices WHERE code = ?", p.service_code) ?? MONTH;
  const model = String(p.service_code).startsWith("mcq_full_") ? 1 : 0;
  // The larger plan begins at once: the ordinary days still left move behind it, so none is lost.
  const last = D.val<string>(`SELECT max(ends_at) FROM mcq_plans WHERE user_id = ? AND status = 'active'${model ? " AND model = 1" : ""}`, p.user_id), start = last && last > D.now ? last : D.now;
  const end = new Date(Date.parse(start) + days * DAY).toISOString();
  if (model) for (const r of D.all("SELECT id, starts_at, ends_at FROM mcq_plans WHERE user_id = ? AND status = 'active' AND model = 0 AND ends_at > ?", p.user_id, start)) {
    const from = r.starts_at > start ? r.starts_at : start, on = (v: string) => new Date(Date.parse(v) + days * DAY).toISOString();
    D.update("mcq_plans", { starts_at: on(from), ends_at: on(r.ends_at) }, { id: r.id });
  }
  D.update("mcq_plans", { status: "active", starts_at: start, ends_at: end, model }, { id: p.ref_id });
  notify(c, p.user_id, "mcq", "TSC MCQ Premium চালু হয়েছে", model ? "এখন আসল ভর্তি পরীক্ষার ধাঁচে পুরো Model Test দাও। যত খুশি পরীক্ষা আর ভুলের খাতাও খোলা।" : "এখন যত খুশি পরীক্ষা দাও। সব বিষয়, নিজের Test আর ভুলের খাতা খোলা।", { link: model ? "/mcq/model" : "/mcq" });
}

/** What the exams already hold, read once. Reading it again for every subject and every new exam cost 2.5 million rows on 2 Jan 2027. */
interface Held { used: Set<string>; byTopic: Set<string>; last: Map<string, number>; tracks: Map<string, string[][]> }
export function held(c: Ctx): Held {
  const h: Held = { used: new Set(), byTopic: new Set(), last: new Map(), tracks: new Map() };
  for (const t of c.db.all("SELECT subject, topic, kind, no, paper FROM mcq_tests")) {
    const list = ids(t.paper), at = `${t.subject}|${t.topic}|${t.kind}`;
    for (const q of list) { h.used.add(q); if (t.kind !== "past") h.byTopic.add(q); }
    h.last.set(at, Math.max(h.last.get(at) ?? 0, t.no));
    if (t.subject in TRACKS) h.tracks.set(t.subject, [...(h.tracks.get(t.subject) ?? []), list]);
  }
  return h;
}
/** Approved questions that are in no exam yet become new exams, ten at a time: by topic where a topic has ten, mixed otherwise.
 *  past: one real paper. mmh: questions written by MMH for TSC. topic: real past questions of one topic. set: the rest. */
export function buildTests(c: Ctx, subject: string, h = held(c)): number {
  const D = c.db, { used, byTopic, last } = h;
  const every = D.all("SELECT id, topic, year, year IS NULL AND instr(explain, 'MMH Trick:') > 0 AS ours FROM quiz_questions WHERE subject = ? AND is_active AND review = 'ok' ORDER BY created_at, id", subject), free = every.filter((q) => !used.has(q.id));
  // Questions of one real paper stay together: a university's under "admission", a board's under their subject.
  const papers = new Map<string, string[]>();
  for (const q of free) if (q.year) papers.set(q.year, [...(papers.get(q.year) ?? []), q.id]);
  for (const [y, list] of papers) if (list.length < SIZE) papers.delete(y);
  const by = new Map<string, string[]>(), ours = new Map<string, string[]>(), rest: string[] = [], real = new Set([...papers.values()].flat());
  for (const q of free) if (q.ours) ours.set(q.topic ?? "", [...(ours.get(q.topic ?? "") ?? []), q.id]);
  else if (!real.has(q.id)) by.set(q.topic ?? "", [...(by.get(q.topic ?? "") ?? []), q.id]);
  let made = 0;
  const add = (topic: string, paper: string[], kind = "set", under = subject) => {
    const at = `${under}|${topic}|${kind}`, no = (last.get(at) ?? 0) + 1;
    last.set(at, no);
    D.insert("mcq_tests", { id: crypto.randomUUID().slice(0, 13), subject: under, topic, kind, no, paper, minutes: MINUTES, mark: 1, neg: NEG, active: 1, created_at: D.now });
    made++;
  };
  for (const [y, list] of papers) {
    while (list.length >= SIZE) add(y, list.splice(0, SIZE), "past", /^(SSC|HSC) /.test(y) ? subject : "admission");
    rest.push(...list);
  }
  for (const [topic, list] of by) {
    while (topic && list.length >= SIZE) add(topic, list.splice(0, SIZE));
    rest.push(...list);
  }
  const own: string[] = [];
  for (const [topic, list] of ours) {
    while (topic && list.length >= SIZE) add(topic, list.splice(0, SIZE), "mmh");
    own.push(...list);
  }
  // Leftovers of many topics are dealt out in turn, so a mixed exam is really mixed.
  for (const [list, kind] of [[rest, "set"], [own, "mmh"]] as const) while (list.length >= SIZE) add("মিশ্র", Array.from({ length: SIZE }, (_, i) => list.splice(Math.floor((i * list.length) / SIZE) % list.length, 1)[0]), kind);
  // The real questions of one topic, whatever paper they come from: a student can take a paper, or only its topic.
  const again = new Map<string, string[]>(), now = new Set(rest);
  for (const q of every) if (q.year && q.topic && (papers.has(q.year) || used.has(q.id)) && !byTopic.has(q.id) && !now.has(q.id)) again.set(q.topic, [...(again.get(q.topic) ?? []), q.id]);
  for (const [topic, list] of again) while (list.length >= SIZE) add(topic, list.splice(0, SIZE), "topic");
  return made;
}

/** A fixed shuffle: the same question always gets the same place in a goal, so new ones join at the end of what is left. */
const mix = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };
const TRACK_MAX = 40;
/** Exams for one goal (engineering, medical, a university unit), mixed from approved questions. No question comes twice in the same goal. */
export function buildTracks(c: Ctx, h = held(c)): number {
  const D = c.db, bank = new Map<string, string[]>();
  const of = (s: string) => bank.get(s) ?? bank.set(s, D.all("SELECT id FROM quiz_questions WHERE subject = ? AND review = 'ok'", s).map((q) => q.id as string)).get(s)!;
  let made = 0;
  for (const [track, recipe] of Object.entries(TRACKS)) {
    const old = h.tracks.get(track) ?? [];
    if (old.length >= TRACK_MAX) continue;
    const used = new Set(old.flat());
    const left = new Map(recipe.map(([s]) => [s, of(s).filter((q) => !used.has(q)).sort((x, y) => mix(track + x) - mix(track + y))]));
    for (let no = old.length + 1; no <= TRACK_MAX && recipe.every(([s, n]) => left.get(s)!.length >= n); no++, made++)
      D.insert("mcq_tests", { id: crypto.randomUUID().slice(0, 13), subject: track, topic: "Model Test", kind: "set", no, paper: recipe.flatMap(([s, n]) => left.get(s)!.splice(0, n)), minutes: MINUTES, mark: 1, neg: NEG, active: 1, created_at: D.now });
  }
  return made;
}

export const mcq: Record<string, (c: Ctx, a: any) => any> = {
  /** Who stands where this week, Saturday to Friday. Short names only, and none of somebody who hides. */
  mcq_standing(c) {
    const all = standing(c), at = all.findIndex((x) => x.user_id === c.uid), from = examWeek(c);
    const who = (x: Row, i: number) => {
      const s = c.db.one("SELECT s.full_name, s.institution_name, coalesce(p.hidden, 0) AS hidden FROM student_profiles s LEFT JOIN student_privacy p ON p.user_id = s.user_id WHERE s.user_id = ?", x.user_id);
      return { rank: i + 1, name: !s || s.hidden ? null : shortName(s.full_name), school: !s || s.hidden ? null : nt(s.institution_name), points: x.points, exams: x.exams, me: x.user_id === c.uid };
    };
    return { ends_at: new Date(Date.parse(from) + 7 * DAY).toISOString(), players: all.length, top: all.slice(0, 10).map(who), me: at < 0 ? null : { ...who(all[at], at), gap: at ? all[at - 1].points - all[at].points + 1 : 0 } };
  },
  /** Visitors see what there is; a student also sees today's use, marks, places and weak topics. */
  mcq_home(c) {
    const D = c.db, all = tests(c).all, plans = plansOf(c, "mcq"), model_plans = plansOf(c, "mcq_full");
    const subjects = MCQ_SUBJECTS.map((code) => { const l = all.filter((t) => t.subject === code); return { code, tests: l.length, questions: l.reduce((n, t) => n + t.n, 0) }; });
    const base = { subjects, plans, model_plans, free_per_day: freeLimit(c), now: D.now, next_day: new Date(Date.parse(examDay(D.now)) + DAY).toISOString() };
    if (!c.uid) return { ...base, me: null };
    const done = mySets(c), today = examDay(D.now), exams = done.filter((s) => s.test_id), open = premium(c), plan = D.one("SELECT payment_request_id FROM mcq_plans WHERE user_id = ? AND status = 'awaiting_payment' ORDER BY created_at DESC", c.uid);
    const topics = new Map<string, [right: number, all: number, subject: string]>();
    if (open && done.length) {
      const topicOf = new Map(D.all("SELECT id, topic, subject FROM quiz_questions WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify([...new Set(done.flatMap((s) => s.paper))])).map((q) => [q.id, q]));
      for (const s of done) s.paper.forEach((q: string, i: number) => {
        const { topic: t, subject } = topicOf.get(q) ?? {}, was = topics.get(t) ?? [0, 0, subject];
        if (t) topics.set(t, [was[0] + (s.marks[i] === 1 ? 1 : 0), was[1] + 1, s.subject]);
      });
    }
    const days = Array.from({ length: 7 }, (_, i) => examDay(ago(c, (6 - i) * DAY)));
    return {
      ...base,
      me: {
        premium: open, premium_until: premiumUntil(c), model: canModel(c), model_until: modelUntil(c), payment: plan && D.has("payment_requests", { id: plan.payment_request_id, status: "pending" }) ? plan.payment_request_id : null, used: usedToday(c),
        total: exams.length, today: exams.filter((s) => s.day === today).length, days: days.map((day) => ({ day, n: exams.filter((s) => s.day === day).length })),
        right: done.reduce((n, s) => n + s.correct, 0), answered: done.reduce((n, s) => n + s.correct + s.wrong, 0), wrong: wrongIds(done).length,
        recent: exams.slice(0, 6).map((s) => result(c, s)),
        topics: [...topics].map(([topic, [right, n, subject]]) => ({ topic, subject, right, n })).filter((t) => t.n >= 3).sort((x, y) => x.right / x.n - y.right / y.n).slice(0, 6),
      },
    };
  },
  /** The record a student sends home (`_days`: 7, 30, or 0 for since Premium began). Results only: nothing that tells who or where the student is. */
  mcq_guardian(c, a) {
    mustLogin(c);
    if (!premium(c)) fail("premium only", "TS402");
    const D = c.db, span = [7, 30].includes(int(a._days) ?? 30) ? (int(a._days) ?? 30) : 0, began = D.val<string>("SELECT min(starts_at) FROM mcq_plans WHERE user_id = ? AND status = 'active'", c.uid);
    const all = mySets(c), from = span ? ago(c, span * DAY) : (began ?? ""), now = all.filter((s) => s.started_at >= from), old = span ? all.filter((s) => s.started_at < from && s.started_at >= ago(c, 2 * span * DAY)) : [];
    const part = (s: Row) => Math.max(0, (s.score / fullOf(s)) * 100), mean = (l: Row[]) => (l.length ? Math.round(l.reduce((n, s) => n + part(s), 0) / l.length) : null);
    const of = new Map(D.all("SELECT id, topic, subject FROM quiz_questions WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify([...new Set(now.flatMap((s) => s.paper))])).map((q) => [q.id, q]));
    const bySubject = new Map<string, { subject: string; right: number; n: number }>(), byTopic = new Map<string, { topic: string; subject: string; right: number; n: number }>();
    for (const s of now) s.paper.forEach((id: string, i: number) => {
      const q = of.get(id), right = s.marks[i] === 1 ? 1 : 0;
      if (!q) return;
      const a = bySubject.get(q.subject) ?? { subject: q.subject, right: 0, n: 0 }, k = `${q.subject}|${q.topic}`, b = byTopic.get(k) ?? { topic: q.topic, subject: q.subject, right: 0, n: 0 };
      a.right += right; a.n++; b.right += right; b.n++;
      bySubject.set(q.subject, a); if (q.topic) byTopic.set(k, b);
    });
    return {
      exams: now.length, active_days: new Set(now.map((s) => s.day)).size, average: mean(now), before: mean(old), best: now.length ? Math.round(Math.max(...now.map(part))) : null, asked: now.reduce((n, s) => n + s.paper.length, 0), ms: now.reduce((n, s) => n + (s.ms ?? 0), 0),
      subjects: [...bySubject.values()].sort((x, y) => y.n - x.n), weak: [...byTopic.values()].filter((t) => t.n >= 5 && t.right / t.n < 0.6).sort((x, y) => x.right / x.n - y.right / y.n).slice(0, 4),
      models: now.filter((s) => s.shape).slice(0, 5).map((s) => ({ pattern: shapeOf(s)!.pattern, day: s.day, score: s.score, full: fullOf(s) })),
    };
  },
  /** My diary: every exam I took, newest first, and how many on each of the last 35 days. */
  mcq_history(c, a) {
    mustLogin(c);
    const D = c.db, exams = mySets(c).filter((s) => s.test_id), from = Math.max(0, int(a._from) ?? 0), per = new Map<string, number>();
    for (const s of exams) per.set(s.day, (per.get(s.day) ?? 0) + 1);
    let streak = 0;
    for (let i = per.has(examDay(D.now)) ? 0 : 1; per.has(examDay(ago(c, i * DAY))); i++) streak++;
    return {
      total: exams.length, active_days: per.size, streak, best: exams.reduce((n, s) => Math.max(n, Math.round((s.score / (s.paper.length * s.mark)) * 100)), 0),
      days: Array.from({ length: 35 }, (_, i) => examDay(ago(c, (34 - i) * DAY))).map((day) => ({ day, n: per.get(day) ?? 0 })),
      items: exams.slice(from, from + 20).map((s) => { const v = votes(c, s.test_id); return { ...result(c, s), likes: v.likes, my_like: v.my_like, my_rating: v.my_rating }; }), more: exams.length > from + 20,
    };
  },
  /** Everything I got wrong last time I met it, with the right answer and why. Free for everyone; taking them again as an exam is Premium. */
  mcq_mistakes(c, a) {
    mustLogin(c);
    const done = mySets(c), all = wrongIds(done), from = Math.max(0, int(a._from) ?? 0), seen = new Map<string, { day: string; picked: number | null }>();
    for (const s of done) { const picked = JSON.parse(s.picked); s.paper.forEach((q: string, i: number) => !seen.has(q) && seen.set(q, { day: s.day, picked: picked[i] ?? null })); }
    return { total: all.length, premium: premium(c), more: all.length > from + 20, items: questions(c, all.slice(from, from + 20)).map((q) => ({ id: q.id, subject: q.subject, topic: q.topic, year: q.year, q: q.q, options: JSON.parse(q.options), answer: q.answer, explain: q.explain, ...seen.get(q.id) })) };
  },
  /** A like or stars (1 to 5) for an exam I have finished. */
  mcq_vote(c, a) {
    const me = mustLogin(c), D = c.db, test = str(a._test) ?? "", key = { test_id: test, user_id: me };
    if (!D.has("mcq_sets", { ...key, status: "done" })) fail("finish the exam first", "TS403");
    const rating = a._rating == null ? undefined : int(a._rating)!;
    if (rating !== undefined && (rating < 1 || rating > 5)) fail("1 to 5 stars", "TS422");
    const old = D.get("mcq_votes", key), liked = typeof a._like === "boolean" ? (a._like ? 1 : 0) : (old?.liked ? 1 : 0), now = { liked, rating: rating ?? old?.rating ?? null };
    if (old) D.update("mcq_votes", now, key);
    else D.insert("mcq_votes", { ...key, ...now, created_at: D.now });
    return votes(c, test);
  },
  /** Every topic and real paper there are exams for, without the exams: what the search box looks through. */
  mcq_index(c) {
    const by = new Map<string, Row>();
    for (const t of tests(c).all) {
      const k = `${t.subject}|${t.kind}|${t.topic}`, r = by.get(k) ?? by.set(k, { subject: t.subject, topic: t.topic, kind: t.kind, tests: 0 }).get(k)!;
      r.tests++;
      if (t.main) (r.of ??= {})[t.main] = (r.of[t.main] ?? 0) + 1;
    }
    return [...by.values()];
  },
  /** Every exam of one subject, with my best marks. */
  mcq_subject(c, a) {
    const subject = str(a._subject) ?? "", all = tests(c).all.filter((t) => t.subject === subject);
    if (!MCQ_SUBJECTS.includes(subject)) fail("unknown subject", "TS404");
    const my = new Map(c.uid ? c.db.all("SELECT test_id, status, max(score) AS score FROM mcq_sets WHERE user_id = ? AND subject = ? AND test_id IS NOT NULL GROUP BY test_id", c.uid, subject).map((r) => [r.test_id, r]) : []);
    const loved = new Map(c.db.all("SELECT v.test_id, sum(v.liked) AS likes, avg(v.rating) AS rating FROM mcq_votes v JOIN mcq_tests t ON t.id = v.test_id WHERE t.subject = ? GROUP BY v.test_id", subject).map((v) => [v.test_id, v]));
    const by = new Map<string, Row[]>();
    for (const t of all) by.set(`${t.kind}|${t.topic}`, [...(by.get(`${t.kind}|${t.topic}`) ?? []), { ...title(t), done: my.get(t.id)?.score != null, open: my.get(t.id)?.status === "open", score: my.get(t.id)?.score ?? null, likes: loved.get(t.id)?.likes ?? 0 }]);
    // As the exams were laid out.
    return { subject, topics: [...by.values()].map((list) => ({ topic: list[0].topic, kind: list[0].kind, tests: list })) };
  },
  /** The model tests: how many questions each subject has, and my own results. */
  mcq_models(c) {
    return {
      stock: stock(c, OWN_SUBJECTS), may: !!c.uid && canModel(c), plans: plansOf(c, "mcq_full"),
      mine: c.uid ? c.db.all("SELECT * FROM mcq_sets WHERE user_id = ? AND shape IS NOT NULL ORDER BY started_at DESC LIMIT 20", c.uid).map((r) => ({ id: r.id, day: r.day, open: r.status === "open" && deadline(r) > c.db.now, pattern: shapeOf(r)!.pattern, n: ids(r.paper).length, score: r.score, full: fullOf(r), correct: r.correct, wrong: r.wrong, ms: r.ms })) : [],
    };
  },
  /** Starts an exam (`_test`), ten questions from my mistakes ("wrong") or my own mix ("build", with `_value`: subject, level, n). An open one is opened again. */
  mcq_start(c, a) {
    const me = mustLogin(c), D = c.db, id = str(a._test) ?? "", day = examDay(D.now), row = { id: crypto.randomUUID(), user_id: me, day, picked: null, marks: null, status: "open", score: null, correct: 0, wrong: 0, ms: null, ranked: 0, started_at: D.now, finished_at: null };
    const rush = () => { if (!isAdmin(c) && D.count("mcq_sets", ["user_id = ? AND started_at > ?", me, ago(c, RUSH_MS)]) >= RUSH) fail("slow down a little", "TS425"); };
    if (id === "model") {
      if (!canModel(c)) fail("the larger plan is needed", "TS402");
      const have = D.one("SELECT * FROM mcq_sets WHERE user_id = ? AND shape IS NOT NULL AND status = 'open' ORDER BY started_at DESC", me);
      if (have && deadline(have) > D.now) return show(c, have); // one at a time, and the clock does not stop
      const made = modelPaper(c, a._value, new Set(mySets(c).flatMap((s) => s.paper)));
      rush(); roomToday(c, day, made.paper.length);
      return show(c, D.insert("mcq_sets", { ...row, test_id: null, subject: "model", paper: made.paper, shape: JSON.stringify(made.shape satisfies Shape), minutes: made.minutes, mark: 1, neg: made.neg, first: 0 })!);
    }
    if (id === "wrong" || id === "build") {
      if (!premium(c)) fail("premium needed", "TS402");
      const v = a._value, wrong = id === "wrong", n = SIZE;
      const have = D.one("SELECT * FROM mcq_sets WHERE user_id = ? AND test_id IS NULL AND shape IS NULL AND class_id IS NULL AND status = 'open' AND (subject = 'mixed') = ? ORDER BY started_at DESC", me, wrong ? 1 : 0);
      if (have && (wrong || !v) && deadline(have) > D.now) return show(c, have);
      const subject = MCQ_SUBJECTS.includes(v?.subject) ? (v.subject as string) : null, level = ["E", "M", "H"].includes(v?.level) ? (v.level as string) : null;
      const paper = wrong ? wrongIds(mySets(c)).slice(0, SIZE)
        : some(MCQ_SUBJECTS.filter((s) => !subject || s === subject).flatMap((s) => D.keep<Record<string, string[]>>(`mcq_ids_${s}`, "quiz_questions", "", () => {
            const by: Record<string, string[]> = {};
            for (const q of D.all("SELECT id, level FROM quiz_questions WHERE subject = ? AND review = 'ok'", s)) (by[q.level ?? ""] ??= []).push(q.id);
            return by;
          })).flatMap((by) => (level ? (by[level] ?? []) : Object.values(by).flat())), n);
      if (!paper.length) fail("no questions", "TS404");
      rush();
      return show(c, D.insert("mcq_sets", { ...row, test_id: null, subject: wrong ? "mixed" : (subject ?? "all"), paper, minutes: MINUTES, mark: 1, neg: NEG, first: 0 })!);
    }
    const t = D.one("SELECT * FROM mcq_tests WHERE id = ? AND active", id) ?? fail("no such exam", "TS404");
    const before = D.all("SELECT * FROM mcq_sets WHERE user_id = ? AND test_id = ? ORDER BY started_at DESC", me, id);
    if (before[0]?.status === "open") return show(c, before[0]);
    if (!premium(c) && usedToday(c) >= freeLimit(c)) fail("free exams of today are used", "TS429");
    rush();
    return show(c, D.insert("mcq_sets", { ...row, test_id: id, subject: t.subject, paper: ids(t.paper), minutes: t.minutes, mark: t.mark, neg: t.neg, first: before.length ? 0 : 1 })!);
  },
  mcq_set: (c, a) => show(c, mine(c, a._id)),
  /** Marks the whole exam. Handing in twice changes nothing. */
  mcq_submit(c, a) {
    const r = mine(c, a._id), D = c.db;
    if (r.status === "done") return show(c, r);
    const paper = ids(r.paper), given: unknown[] = Array.isArray(a._value) ? a._value : [], qs = new Map(questions(c, paper).map((q) => [q.id, q]));
    const picked = paper.map((id, i) => { const v = int(given[i]), n = qs.has(id) ? JSON.parse(qs.get(id)!.options).length : 0; return v !== null && v >= 0 && v < n ? v : null; });
    // 1 right, 0 wrong, null left out.
    const marks = paper.map((id, i) => (picked[i] === null ? null : picked[i] === qs.get(id)!.answer ? 1 : 0));
    const worth = marksOf(r), score = marks.reduce<number>((n, m, i) => n + (m === null ? 0 : m ? 1 : -r.neg) * (worth[i] ?? r.mark), 0);
    const correct = marks.filter((m) => m === 1).length, wrong = marks.filter((m) => m === 0).length, took = Date.parse(D.now) - Date.parse(r.started_at), ends = r.class_id ? D.val<string>("SELECT closes_at FROM class_exams WHERE id = ?", r.class_id) : null, limit = Math.min(r.minutes * 60e3, ends ? Date.parse(ends) - Date.parse(r.started_at) : Infinity);
    // Ranked: a student's first attempt, handed in on time, and not faster than anyone can read.
    const ranked = (r.class_id ? took <= limit + GRACE : r.first && took <= limit + GRACE && took >= correct * 1800 && D.has("student_profiles", { user_id: r.user_id })) ? 1 : 0;
    return show(c, D.update("mcq_sets", { status: "done", picked: JSON.stringify(picked), marks: JSON.stringify(marks), correct, wrong, score: Math.round(score * 100) / 100, ms: Math.min(took, limit), ranked, finished_at: D.now }, { id: r.id })[0]);
  },
  mcq_report(c, a) {
    const q = str(a._question), D = c.db;
    if (!q || !D.has("mcq_sets", ["user_id = ? AND status = 'done' AND instr(paper, ?) > 0", mustLogin(c), JSON.stringify(q)])) fail("not yours", "TS403");
    if (D.insert("quiz_reports", { question_id: q, user_id: c.uid, created_at: D.now }, true)) D.update("quiz_questions", { reports: D.count("quiz_reports", { question_id: q }) }, { id: q });
    return true;
  },
  /** One, 3, 6 or 12 months, every subject. Nothing renews by itself; buying early adds to the days left. */
  mcq_buy(c, a) {
    const me = mustLogin(c), D = c.db;
    return buyPlan(c, String(a._plan).startsWith("mcq_full_") ? "mcq_full" : "mcq", a._plan, "mcq_plans", D.one("SELECT * FROM mcq_plans WHERE user_id = ? AND status = 'awaiting_payment' ORDER BY created_at DESC", me),
      () => D.insert("mcq_plans", { id: crypto.randomUUID(), user_id: me, payment_request_id: null, status: "awaiting_payment", starts_at: null, ends_at: null, created_at: D.now })!, a._voucher);
  },
  admin_mcq(c) {
    mustAdmin(c);
    const D = c.db, today = examDay(D.now), week = examDay(ago(c, 6 * DAY)), all = tests(c).all;
    return {
      tests: all.length, today: D.count("mcq_sets", { day: today, status: "done" }), week: D.count("mcq_sets", ["day >= ? AND status = 'done'", week]), players: D.val("SELECT count(DISTINCT user_id) FROM mcq_sets WHERE day >= ? AND status = 'done'", week),
      premium: D.val("SELECT count(DISTINCT user_id) FROM mcq_plans WHERE status = 'active' AND ends_at > ?", D.now), full: D.val("SELECT count(*) FROM (SELECT 1 FROM mcq_sets WHERE day = ? AND test_id IS NOT NULL GROUP BY user_id HAVING count(*) >= ?)", today, freeLimit(c)),
      top: D.all("SELECT test_id, count(*) AS n, avg(score / mark) AS score FROM mcq_sets WHERE day >= ? AND status = 'done' AND test_id IS NOT NULL GROUP BY test_id ORDER BY n DESC LIMIT 8", week).map((x) => { const t = tests(c).by.get(x.test_id); return { subject: t?.subject ?? null, topic: t?.topic ?? null, no: t?.no ?? null, n: x.n, score: Math.round(x.score * 10) / 10 }; }),
    };
  },
};
