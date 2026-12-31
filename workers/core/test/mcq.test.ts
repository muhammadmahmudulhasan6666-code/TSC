// BoostEdly MCQ: answers stay on the server until a set is handed in, one free set a day, packs only after payment.
import { beforeAll, expect, it } from "vitest";
import { call } from "../app.ts";
// @ts-expect-error plain module
import { openCore } from "./load.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
let core: any, admin: string, me: string;
const as = (uid: string | null, fn: string, args = {}) => core.tx(uid, (c: any) => call(c, fn, args));
beforeAll(() => {
  core = openCore();
  const one = (q: string) => core.raw.prepare(q).get();
  admin = one("SELECT user_id FROM user_roles WHERE role = 'super_admin'").user_id;
  me = one("SELECT s.user_id FROM student_profiles s JOIN user_profiles u ON u.user_id = s.user_id AND u.user_status = 'active' LIMIT 1").user_id;
  core.raw.exec("DELETE FROM quiz_questions");
  const add = core.raw.prepare("INSERT INTO quiz_questions (id, subject, topic, q, options, answer, explain, is_active, reports, created_at, review) VALUES (?, ?, ?, ?, ?, 0, 'why', ?, 0, '2027-01-01', 'ok')");
  for (let i = 0; i < 100; i++) add.run(`p${i}`, "physics", `t${i % 4}`, `Q${i}`, '["a","b","c","d"]', 1);
  for (let i = 0; i < 30; i++) add.run(`h${i}`, "history", "t", `H${i}`, '["a","b","c","d"]', 1);
  add.run("off", "physics", "t", "hidden", '["a","b"]', 0);
});

let daily: any;
it("a free set shows no answers, and the same day gives the same set", () => {
  daily = as(me, "mcq_start", { _subject: "physics", _kind: "daily" });
  expect(daily.questions).toHaveLength(10);
  expect(JSON.stringify(daily)).not.toMatch(/"answer"|"explain"|hidden/);
  expect(as(me, "mcq_start", { _subject: "history", _kind: "daily" }).id).toBe(daily.id);
});
it("right +1, wrong −0.25, left out 0, bad values count as left out", () => {
  const r = as(me, "mcq_submit", { _id: daily.id, _value: [0, 0, 0, 0, 1, 1, null, 9, -1] });
  expect([r.correct, r.wrong, r.score]).toEqual([4, 2, 3.5]);
  expect(r.questions[0].answer).toBe(0);
  expect(as(me, "mcq_submit", { _id: daily.id, _value: Array(10).fill(0) }).score).toBe(3.5);
});
it("nobody opens another person's set", () => expect(() => as(admin, "mcq_set", { _id: daily.id })).toThrow());
it("a pack is sold only where ten tests exist, and opens only after the admin approves the payment", () => {
  expect(() => as(me, "mcq_buy", { _subject: "history" })).toThrow();
  expect(() => as(me, "mcq_start", { _subject: "physics", _kind: "test", _no: 1 })).toThrow();
  const { payment_request_id: id } = as(me, "mcq_buy", { _subject: "physics" });
  expect(as(me, "mcq_buy", { _subject: "physics" }).payment_request_id).toBe(id);
  expect(as(me, "get_payment_request", { _id: id }).amount_bdt).toBe(100);
  as(me, "submit_payment_proof", { _request: id, _trx: "QAMCQ12345", _sender: "01700000000" });
  as(admin, "admin_review_payment", { _request: id, _approve: false, _note: "x" });
  expect(() => as(me, "mcq_start", { _subject: "physics", _kind: "test", _no: 1 })).toThrow();
  const next = as(me, "mcq_buy", { _subject: "physics" }).payment_request_id;
  as(me, "submit_payment_proof", { _request: next, _trx: "QAMCQ12345", _sender: "01700000000" });
  as(admin, "admin_review_payment", { _request: next, _approve: true, _note: null });
  expect(() => as(me, "mcq_buy", { _subject: "physics" })).toThrow();
});
it("ten tests hold a hundred different questions", () => {
  const all = Array.from({ length: 10 }, (_, i) => as(me, "mcq_start", { _subject: "physics", _kind: "test", _no: i + 1 }).questions.map((q: any) => q.id)).flat();
  expect(new Set(all).size).toBe(100);
});
it("the mistake book holds what was wrong last time, until it is right", () => {
  const w = as(me, "mcq_start", { _subject: "physics", _kind: "wrong" });
  expect(w.questions).toHaveLength(2);
  as(me, "mcq_submit", { _id: w.id, _value: [0, 0] });
  expect(as(me, "mcq_home").me.per.find((p: any) => p.subject === "physics").wrong).toBe(0);
  expect(() => as(me, "mcq_start", { _subject: "physics", _kind: "wrong" })).toThrow();
});
it("visitors see subjects only", () => expect(as(null, "mcq_home").me).toBeNull());
