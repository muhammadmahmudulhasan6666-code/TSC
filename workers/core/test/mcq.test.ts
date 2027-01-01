// TSC MCQ: answers stay on the server until an exam is handed in; the same exam ranks everyone; free limit, then Premium.
import { beforeAll, expect, it } from "vitest";
import { call } from "../app.ts";
import { buildTests, buildTracks } from "../mcq.ts";
// @ts-expect-error plain module
import { openCore } from "./load.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
let core: any, admin: string, me: string, two: string, set: string[];
const as = (uid: string | null, fn: string, args = {}) => core.tx(uid, (c: any) => call(c, fn, args));
/** Pretend an exam was started some seconds ago. */
const back = (id: string, s: number) => core.raw.prepare("UPDATE mcq_sets SET started_at = ? WHERE id = ?").run(new Date(Date.now() - s * 1000).toISOString(), id);
const play = (uid: string, test: string, value: any[], secs = 60) => {
  const s = as(uid, "mcq_start", { _test: test });
  back(s.id, secs);
  return as(uid, "mcq_submit", { _id: s.id, _value: value });
};
beforeAll(() => {
  core = openCore();
  const all = (q: string) => core.raw.prepare(q).all().map((r: any) => r.user_id);
  admin = all("SELECT user_id FROM user_roles WHERE role = 'super_admin'")[0];
  [me, two] = all("SELECT s.user_id FROM student_profiles s JOIN user_profiles u ON u.user_id = s.user_id AND u.user_status = 'active' LIMIT 2");
  core.raw.exec("DELETE FROM quiz_questions; DELETE FROM mcq_tests");
  const add = core.raw.prepare("INSERT INTO quiz_questions (id, subject, topic, q, options, answer, explain, is_active, reports, created_at, review) VALUES (?, ?, ?, ?, ?, 0, 'why', ?, 0, '2027-01-01', 'ok')");
  for (let i = 0; i < 45; i++) add.run(`p${i}`, "physics", i < 25 ? "আলো" : `t${i % 5}`, `Q${i}`, '["a","b","c","d"]', 1);
  add.run("off", "physics", "আলো", "hidden", '["a","b"]', 0);
});

it("approved questions become exams of ten, each question once", () => {
  expect(core.tx(admin, (c: any) => buildTests(c, "physics"))).toBe(4);
  expect(core.tx(admin, (c: any) => buildTests(c, "physics"))).toBe(0);
  const idx = as(null, "mcq_index").filter((r: any) => r.subject === "physics");
  const s = as(null, "mcq_subject", { _subject: "physics" });
  expect(idx.map((r: any) => [r.topic, r.tests])).toEqual(s.topics.map((t: any) => [t.topic, t.tests.length]));
  expect(s.topics.map((t: any) => [t.topic, t.tests.length]).sort()).toEqual([["আলো", 2], ["মিশ্র", 2]].sort());
  set = s.topics.flatMap((t: any) => t.tests.map((x: any) => x.id));
  const q = core.raw.prepare("SELECT paper FROM mcq_tests").all().flatMap((r: any) => JSON.parse(r.paper));
  expect(new Set(q).size).toBe(40);
  expect(q).not.toContain("off");
});
it("an open exam shows no answers and is the same for everyone", () => {
  const s = as(me, "mcq_start", { _test: set[0] });
  expect(JSON.stringify(s)).not.toMatch(/"answer"|"explain"/);
  expect(as(me, "mcq_start", { _test: set[0] }).id).toBe(s.id);
  expect(as(two, "mcq_start", { _test: set[0] }).questions.map((q: any) => q.id)).toEqual(s.questions.map((q: any) => q.id));
});
it("right +1, wrong −0.25, left out 0; handing in twice changes nothing", () => {
  const r = play(me, set[0], [0, 0, 0, 0, 1, 1, null, 9, -1]);
  expect([r.correct, r.wrong, r.score, r.rank, r.players]).toEqual([4, 2, 3.5, 1, 1]);
  expect(as(me, "mcq_submit", { _id: r.id, _value: Array(10).fill(0) }).score).toBe(3.5);
});
it("ranks by marks, then time, over first attempts only", () => {
  const r = play(two, set[0], Array(10).fill(0));
  expect([r.rank, r.players]).toEqual([1, 2]);
  const again = play(me, set[0], Array(10).fill(0), 30);
  expect([again.score, again.rank, again.players]).toEqual([10, null, 2]);
  expect(as(me, "mcq_home").me.recent.at(-1)).toMatchObject({ rank: 2, players: 2 });
  expect(again.board.map((b: any) => b.score)).toEqual([10, 3.5]);
});
it("too late or too fast is marked but not ranked", () => {
  expect(play(two, set[1], Array(10).fill(0), 700).rank).toBeNull();
  expect(play(two, set[2], Array(10).fill(0), 2).rank).toBeNull();
});
it("free exams a day follow the admin's setting, Premium has no limit", () => {
  play(me, set[1], []);
  expect(() => as(me, "mcq_start", { _test: set[2] })).toThrow(/used/);
  expect(() => as(me, "mcq_start", { _test: "wrong" })).toThrow(/premium/);
  as(admin, "admin_set_setting", { _key: "mcq", _value: { free_per_day: 4 } });
  expect(as(me, "mcq_home")).toMatchObject({ free_per_day: 4, me: { used: 3, premium: false } });
  play(me, set[2], [1, 1]);
  const { payment_request_id: id } = as(me, "mcq_buy");
  expect(as(me, "mcq_buy").payment_request_id).toBe(id);
  expect(as(me, "get_payment_request", { _id: id }).amount_bdt).toBe(90);
  as(me, "submit_payment_proof", { _agree: true, _request: id, _trx: "QAMCQ12345", _sender: "01700000000" });
  as(admin, "admin_review_payment", { _request: id, _approve: false, _note: "x" });
  expect(() => as(me, "mcq_start", { _test: set[3] })).toThrow(/used/);
  const long = as(me, "mcq_buy", { _plan: "mcq_12m" }).payment_request_id, next = as(me, "mcq_buy", { _plan: "mcq_3m" }).payment_request_id;
  expect(next).not.toBe(long);
  expect(as(me, "get_payment_request", { _id: next }).amount_bdt).toBe(240);
  expect(as(me, "mcq_home").plans.map((p: any) => [p.price, p.days])).toEqual([[90, 30], [240, 90], [440, 180], [790, 365]]);
  as(me, "submit_payment_proof", { _agree: true, _request: next, _trx: "QAMCQ12345", _sender: "01700000000" });
  as(admin, "admin_review_payment", { _request: next, _approve: true, _note: null });
  play(me, set[3], []);
  const days = (Date.parse(as(me, "mcq_home").me.premium_until) - Date.now()) / 864e5;
  expect(Math.round(days)).toBe(90);
});
it("the mistake book holds what was wrong last time, until it is right", () => {
  const n = as(me, "mcq_home").me.wrong;
  expect(n).toBe(2);
  const w = as(me, "mcq_start", { _test: "wrong" });
  as(me, "mcq_submit", { _id: w.id, _value: [0, 0] });
  expect(as(me, "mcq_home").me.wrong).toBe(0);
});
it("everyone sees their own mistakes with the right answer, without Premium", () => {
  const m = as(two, "mcq_mistakes"), q = m.items[0];
  expect(m.total).toBe(m.items.length);
  if (q) expect([q.picked === q.answer, q.explain]).toEqual([false, "why"]);
  expect(as(me, "mcq_mistakes").items.every((i: any) => i.picked !== i.answer)).toBe(true);
  expect(() => as(null, "mcq_mistakes")).toThrow();
});
it("my own test needs Premium and follows my choice", () => {
  expect(() => as(two, "mcq_start", { _test: "build", _value: { n: 10 } })).toThrow(/premium/);
  const b = as(me, "mcq_start", { _test: "build", _value: { subject: "physics" } });
  expect([b.kind, b.subject, b.questions.length]).toEqual(["build", "physics", 10]);
});
it("nobody opens another person's exam; a hidden student stays nameless", () => {
  const id = as(me, "mcq_home").me.recent[0].id;
  expect(() => as(two, "mcq_set", { _id: id })).toThrow();
  as(two, "student_hide", { _hidden: true });
  expect(as(me, "mcq_set", { _id: as(me, "mcq_home").me.recent.at(-1).id }).board[0].name).toBeNull();
});
it("the admin sees the numbers, nobody else", () => {
  expect(as(admin, "admin_mcq")).toMatchObject({ tests: 4, premium: 1 });
  expect(() => as(me, "admin_mcq")).toThrow();
});
it("the diary holds every exam; only those who took it like or rate it", () => {
  const t = core.raw.prepare("SELECT test_id, user_id FROM mcq_sets WHERE status = 'done' AND test_id IS NOT NULL LIMIT 1").get();
  const h = core.tx(t.user_id, (c: any) => call(c, "mcq_history", {}));
  expect(h.total).toBeGreaterThan(0);
  expect(h.days.length).toBe(35);
  expect(h.items[0].full).toBeGreaterThan(0);
  core.tx(t.user_id, (c: any) => call(c, "mcq_vote", { _test: t.test_id, _like: true }));
  expect(core.tx(t.user_id, (c: any) => call(c, "mcq_vote", { _test: t.test_id, _rating: 4 }))).toMatchObject({ likes: 1, rating: 4, my_like: true, my_rating: 4 });
  const other = core.raw.prepare("SELECT user_id FROM teacher_profiles LIMIT 1").get().user_id;
  expect(() => core.tx(other, (c: any) => call(c, "mcq_vote", { _test: t.test_id, _like: true }))).toThrow(/finish/);
});

it("a goal mixes its subjects by recipe and never repeats a question", () => {
  const add = core.raw.prepare("INSERT INTO quiz_questions (id, subject, topic, q, options, answer, is_active, reports, created_at, review) VALUES (?, ?, 't', ?, '[\"a\",\"b\"]', 0, 1, 0, '2027-01-01', ?)");
  for (const s of ["math", "chemistry"]) for (let i = 0; i < 9; i++) add.run(`${s}${i}`, s, `${s} ${i}`, "ok");
  for (let i = 0; i < 9; i++) add.run(`held${i}`, "math", `held ${i}`, "hold");
  expect(core.tx(admin, buildTracks)).toBe(2);
  expect(core.tx(admin, buildTracks)).toBe(0);
  const papers = core.raw.prepare("SELECT paper FROM mcq_tests WHERE subject = 'engineering'").all().map((r: any) => JSON.parse(r.paper));
  expect(papers.map((p: string[]) => p.length)).toEqual([10, 10]);
  expect(new Set(papers.flat()).size).toBe(20);
  expect(papers.flat().some((q: string) => q.startsWith("held"))).toBe(false);
});

it("keeps the questions of a real paper together, by year, subject and board", () => {
  const add = (n: number, subject: string, year: string) => core.tx(null, (c: any) => { for (let i = 0; i < n; i++) c.db.insert("quiz_questions", { id: `${year}-${subject}-${i}`, subject, topic: "x", q: `${year} ${i}`, options: '["a","b","c","d"]', answer: 0, explain: "", level: "M", year, review: "ok", is_active: 1, created_at: c.db.now }); buildTests(c, subject); });
  add(20, "chemistry", "DU-A 22-23"); add(12, "biology", "SSC Dhaka 2019");
  const idx = as(null, "mcq_index");
  expect(idx.find((r: any) => r.topic === "DU-A 22-23")).toEqual({ subject: "admission", topic: "DU-A 22-23", kind: "past", tests: 2, of: { chemistry: 2 } });
  expect(idx.find((r: any) => r.topic === "SSC Dhaka 2019")).toMatchObject({ subject: "biology", kind: "past", tests: 1 });
});
it("MMH's own, real papers and the same real questions by topic stand apart", () => {
  const add = core.raw.prepare("INSERT INTO quiz_questions (id, subject, topic, q, options, answer, explain, year, is_active, reports, created_at, review) VALUES (?, 'chemistry', ?, ?, '[\"a\",\"b\",\"c\",\"d\"]', 0, ?, ?, 1, 0, '2027-01-01', 'ok')");
  for (let i = 0; i < 10; i++) add.run(`m${i}`, "মোল", `M${i}`, "why MMH Trick: so", null);
  for (let i = 0; i < 20; i++) add.run(`b${i}`, "মোল", `B${i}`, "why MMH Trick: so", i < 10 ? "SSC Dhaka 2019" : "SSC Cumilla 2019");
  core.tx(admin, (c: any) => buildTests(c, "chemistry"));
  const kinds = as(null, "mcq_index").filter((r: any) => r.subject === "chemistry" && r.topic !== "x").map((r: any) => `${r.kind} ${r.topic} ${r.tests}`).sort();
  expect(kinds).toEqual(["mmh মোল 1", "past SSC Cumilla 2019 1", "past SSC Dhaka 2019 1", "topic মোল 2"]);
  const t = as(null, "mcq_subject", { _subject: "chemistry" }).topics.filter((x: any) => x.topic !== "x");
  expect(t.map((x: any) => x.tests.length).sort()).toEqual([1, 1, 1, 2]);
  expect(core.tx(admin, (c: any) => buildTests(c, "chemistry"))).toBe(0);
});
it("a program cannot walk through the exams", () => {
  const ids = as(null, "mcq_index") && core.raw.prepare("SELECT id FROM mcq_tests").all().map((r: any) => r.id);
  expect(() => { for (let k = 0; k < 4; k++) for (const id of ids) { const s = as(me, "mcq_start", { _test: id }); as(me, "mcq_submit", { _id: s.id, _value: [] }); } }).toThrow(/slow/);
});
it("a visitor is told what is free, never where it is", () => {
  core.raw.exec("INSERT INTO free_materials (id, uploader_id, title, file_url, status, view_count, download_count, love_count, created_at) SELECT 'fm1', user_id, 'Free sheet', 'https://media.tscmmh.bd/materials/secret.pdf', 'approved', 0, 0, 0, '2027-01-01' FROM student_profiles LIMIT 1");
  const seen = (u: string | null) => JSON.stringify([as(u, "list_free_materials"), as(u, "list_notes"), as(u, "list_tutorials")]);
  expect(seen(null)).toContain("Free sheet");
  expect(seen(null)).not.toMatch(/https:[^"]*\.pdf/);
  expect(seen(me)).toContain("secret.pdf");
  expect(as(null, "community_feed").length).toBeLessThanOrEqual(3);
  for (const fn of ["mcq_start", "can_read_file"]) expect(() => as(null, fn, { _test: "x", _subject: "math", _key: "companions/math-mid-free.pdf" })).toThrow();
  expect(as(me, "can_read_file", { _key: "companions/math-mid-free.pdf" })).toBe(true);
  expect(as(me, "can_read_file", { _key: "companions/math-mid.pdf" })).toBe(false);
});

it("the week's standing counts the best three first attempts of a day, and hides who wants to be hidden", () => {
  const D = core.raw, day = new Date().toISOString().slice(0, 10), add = (u: string, i: number, score: number, o: any = {}) => D.prepare("INSERT INTO mcq_sets (id, user_id, test_id, subject, day, paper, minutes, mark, neg, first, status, score, correct, wrong, ms, ranked, started_at) VALUES (?, ?, ?, 'x', ?, '[1,2,3,4,5,6,7,8,9,10]', 8, 1, 0.25, 1, 'done', ?, 0, 0, 60000, ?, ?)").run(`w${u}${i}`, u, `T${i}`, day, score, o.ranked ?? 1, new Date().toISOString());
  D.exec("DELETE FROM mcq_sets");
  [10, 9, 8, 7, 6].forEach((s, i) => add(me, i, s)); // five exams, as Premium allows: only three count
  add(two, 0, 10); add(two, 1, 9.5); add(two, 2, 9); add(two, 3, 10, { ranked: 0 });
  const s = as(me, "mcq_standing");
  expect(s.top.map((x: any) => [x.rank, x.points, x.exams])).toEqual([[1, 285, 3], [2, 270, 3]]);
  expect(s.me).toMatchObject({ rank: 2, gap: 16 });
  expect(JSON.stringify(s)).not.toContain(two);
  as(two, "student_hide", { _hidden: true });
  expect(as(null, "mcq_standing").top[0]).toMatchObject({ name: null, school: null });
});
