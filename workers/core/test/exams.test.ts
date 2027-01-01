// Exams under a teacher's own name: who may make one, who may sit it, and that no answer leaves before it has closed.
import { beforeAll, expect, it } from "vitest";
import { call } from "../app.ts";
// @ts-expect-error plain module
import { openCore } from "./load.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
let core: any, admin: string, teacher: string, other: string, a: string, b: string, d: string, id = "", exam = "";
const as = (uid: string | null, fn: string, args = {}) => core.tx(uid, (c: any) => call(c, fn, args));
const code = (f: () => unknown) => { try { f(); return "no error"; } catch (e) { return (e as any).code; } };
const at = (min: number) => new Date(Date.now() + min * 6e4).toISOString();
const form = (v = {}) => ({ title: "গতি, সাপ্তাহিক পরীক্ষা", brand: "আলোর পথ কোচিং", level: "hsc", minutes: 20, opens_at: at(0), closes_at: at(120), parts: [{ subject: "physics", topics: ["t1", "t2"], n: 8 }, { subject: "math", topics: [], n: 7 }], ...v });
const make = (v = {}, who = teacher) => as(who, "exam_create", { _p: form(v) });
const raw = (q: string, ...v: any[]) => core.raw.prepare(q).run(...v);
beforeAll(() => {
  core = openCore();
  const all = (q: string) => core.raw.prepare(q).all().map((r: any) => r.user_id);
  admin = all("SELECT user_id FROM user_roles WHERE role = 'super_admin'")[0];
  [teacher, other] = all("SELECT user_id FROM teacher_profiles ORDER BY created_at LIMIT 2");
  [a, b, d] = all("SELECT user_id FROM student_profiles ORDER BY created_at LIMIT 3");
  raw("UPDATE teacher_profiles SET verification_status = 'verified' WHERE user_id IN (?, ?)", teacher, other);
  const add = core.raw.prepare("INSERT INTO quiz_questions (id, subject, topic, q, options, answer, explain, level, is_active, reports, created_at, review) VALUES (?, ?, ?, ?, '[\"a\",\"b\",\"c\",\"d\"]', 2, 'SECRET', ?, 1, 0, '2027-01-01', 'ok')");
  for (const s of ["math", "physics"]) for (let i = 0; i < 80; i++) add.run(`${s}${i}`, s, `t${i % 8}`, `Q${i}`, i % 2 ? "M" : "E");
});

it("needs a verified teacher with a paid plan of 240", () => {
  expect(code(() => make())).toBe("TS402");
  expect(code(() => as(a, "exam_buy", { _plan: "exam_month" }))).toBe("TS403");
  const pay = as(teacher, "exam_buy", { _plan: "exam_month" }).payment_request_id;
  expect(core.raw.prepare("SELECT amount_bdt AS n FROM payment_requests WHERE id = ?").get(pay).n).toBe(240);
  expect(as(teacher, "exam_buy", { _plan: "exam_month" }).payment_request_id).toBe(pay);
  expect(code(() => make())).toBe("TS402");
  as(teacher, "submit_payment_proof", { _agree: true, _request: pay, _trx: "CLASSX0001", _sender: "01700000000" });
  as(admin, "admin_review_payment", { _request: pay, _approve: true, _note: null });
  const desk = as(teacher, "my_exam_desk");
  expect([desk.may, Math.round((Date.parse(desk.until) - Date.now()) / 864e5)]).toEqual([true, 30]);
});
it("makes the paper asked for and refuses nonsense", () => {
  ({ id, code: exam } = make());
  const o = as(teacher, "exam_open", { _id: id });
  expect(o.questions.map((q: any) => q.subject)).toEqual([...Array(8).fill("physics"), ...Array(7).fill("math")]);
  expect(o.questions.slice(0, 8).every((q: any) => ["t1", "t2"].includes(q.topic))).toBe(true);
  expect(new Set(o.questions.map((q: any) => q.id)).size).toBe(15);
  const bad = (v: any) => code(() => make(v));
  expect([bad({ title: "x" }), bad({ brand: "Call 01712345678" }) !== "no error", bad({ logo: "brand/someone/else.png" }), bad({ minutes: 500 }), bad({ parts: [{ subject: "math", n: 500 }] }), bad({ parts: [{ subject: "math", n: 5 }, { subject: "math", n: 5 }] }), bad({ parts: [{ subject: "physics", topics: ["t1"], n: 40 }] })]).toEqual(["TS422", true, "TS422", "TS422", "TS422", "TS422", "TS404"]);
  expect([bad({ opens_at: at(-60) }), bad({ closes_at: at(5) }), bad({ closes_at: at(60 * 24 * 30) }), bad({ opens_at: "x" })]).toEqual(["TS423", "TS423", "TS423", "TS423"]);
  expect([code(() => as(other, "exam_open", { _id: id })), code(() => as(a, "exam_open", { _id: id })), code(() => as(a, "exam_topics", { _subject: "math" }))]).toEqual(["TS404", "TS404", "TS403"]);
});
it("changes a question only before anyone begins", () => {
  const before = as(teacher, "exam_open", { _id: id }).questions.map((q: any) => q.id);
  as(teacher, "exam_swap", { _id: id, _question: before[0] });
  const now = as(teacher, "exam_open", { _id: id }).questions.map((q: any) => q.id);
  expect(now[0]).not.toBe(before[0]);
  expect(now.slice(1)).toEqual(before.slice(1));
});
it("shows the door to anyone and the questions only to whoever began", () => {
  const door = as(null, "exam_door", { _code: exam.toLowerCase() });
  expect([door.brand, door.n, door.state]).toEqual(["আলোর পথ কোচিং", 15, "open"]);
  expect(JSON.stringify(door)).not.toMatch(/paper|physics\d|SECRET/);
  expect(code(() => as(null, "exam_enter", { _code: exam }))).not.toBe("no error");
  expect(code(() => as(teacher, "exam_enter", { _code: exam }))).toBe("TS403");
});
it("keeps every answer shut until the exam has closed, by every way in", () => {
  const sid = as(a, "exam_enter", { _code: exam }).id;
  expect(as(a, "exam_enter", { _code: exam }).id).toBe(sid); // once each
  const s = as(a, "mcq_set", { _id: sid });
  expect([s.kind, s.questions.length, s.cls.brand]).toEqual(["class", 15, "আলোর পথ কোচিং"]);
  expect(code(() => as(teacher, "exam_swap", { _id: id, _question: s.questions[0].id }))).toBe("TS409");
  const r = as(a, "mcq_submit", { _id: sid, _value: s.questions.map((_: any, i: number) => (i < 10 ? 2 : i < 12 ? 0 : null)) });
  expect([r.score, r.correct, r.wrong, r.n, r.questions.length, r.rank, r.board.length]).toEqual([9.5, 10, 2, 15, 0, null, 0]);
  for (const out of [r, as(a, "mcq_set", { _id: sid }), as(a, "mcq_mistakes"), as(a, "mcq_home"), as(a, "mcq_history"), as(a, "my_class_exams")]) expect(JSON.stringify(out)).not.toMatch(/SECRET/);
  expect(as(a, "mcq_mistakes").total).toBe(0);
  expect(code(() => as(b, "mcq_set", { _id: sid }))).toBe("TS404");
  const two = as(b, "exam_enter", { _code: exam }).id;
  as(b, "mcq_submit", { _id: two, _value: Array(15).fill(2) });
});
it("opens answers and ranks when it is over, and tells the teacher no phone", () => {
  raw("UPDATE class_exams SET closes_at = ? WHERE id = ?", at(-1), id);
  const sid = as(a, "exam_enter", { _code: exam }).id, s = as(a, "mcq_set", { _id: sid });
  expect([s.rank, s.players, s.questions.length, s.questions[0].explain, s.cls.hidden]).toEqual([2, 2, 15, "SECRET", false]);
  expect(as(a, "mcq_mistakes").total).toBe(2);
  expect(code(() => as(d, "exam_enter", { _code: exam }))).toBe("TS410");
  const o = as(teacher, "exam_open", { _id: id });
  expect(o.results.map((x: any) => [x.rank, x.score])).toEqual([[1, 15], [2, 9.5]]);
  expect(Object.keys(o.results[0]).sort()).toEqual(["correct", "done", "id", "late", "ms", "name", "rank", "score", "tsc_id", "wrong"]);
  expect(o.average).toBe(12.3);
});
it("tells earlier students of the next one, until they leave", () => {
  const next = make({ title: "দ্বিতীয় পরীক্ষা", opens_at: at(60), closes_at: at(200) });
  const news = (u: string) => core.raw.prepare("SELECT count(*) AS n FROM notifications WHERE user_id = ? AND type = 'class_exam'").get(u).n;
  expect([news(a), news(b), news(d)]).toEqual([1, 1, 0]);
  expect(code(() => as(a, "exam_enter", { _code: next.code }))).toBe("TS425");
  expect(as(a, "my_class_exams").exams.map((x: any) => x.state)).toEqual(["soon", "closed"]);
  as(a, "exam_leave", { _tsc_id: as(a, "my_class_exams").teachers[0].tsc_id });
  expect(as(a, "my_class_exams").exams.map((x: any) => x.state)).toEqual(["closed"]);
  expect(as(teacher, "exam_close", { _id: next.id }).gone).toBe(true); // nobody sat it
});
it("closing early lets those who write finish, and answers wait for them", () => {
  const e = make({ minutes: 30 }), sid = as(a, "exam_enter", { _code: e.code }).id;
  expect(as(teacher, "exam_close", { _id: e.id }).gone).toBe(false);
  expect(as(null, "exam_door", { _code: e.code }).state).toBe("ending");
  expect(code(() => as(b, "exam_enter", { _code: e.code }))).toBe("TS410");
  const r = as(a, "mcq_submit", { _id: sid, _value: Array(15).fill(2) });
  expect([r.score, r.questions.length]).toEqual([15, 0]);
});
it("an admin can look into and close any of them, without a plan", () => {
  expect(as(admin, "my_exam_desk").exams.length).toBe(2);
  expect(as(admin, "exam_open", { _id: id }).questions.length).toBe(15);
});
it("it ends with the plan", () => {
  raw("UPDATE exam_plans SET ends_at = ?", at(-1));
  expect(code(() => make())).toBe("TS402");
  expect(as(teacher, "exam_open", { _id: id }).results.length).toBe(2);
});
