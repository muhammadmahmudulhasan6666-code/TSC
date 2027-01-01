// Model tests: shaped like a real exam, a different paper each time, marked by subject, and only with the larger plan.
import { beforeAll, expect, it } from "vitest";
import { call } from "../app.ts";
import { deal } from "../model.ts";
import { PATTERNS, totalOf, usual, wrongShape } from "../patterns.ts";
// @ts-expect-error plain module
import { openCore } from "./load.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
let core: any, admin: string, me: string, two: string;
const as = (uid: string | null, fn: string, args = {}) => core.tx(uid, (c: any) => call(c, fn, args));
const code = (f: () => unknown) => { try { f(); return "no error"; } catch (e) { return (e as any).code; } };
const ask = (pattern: string, parts?: any, minutes?: number) => { const p = PATTERNS.find((x) => x.code === pattern); return { pattern, parts: parts ?? usual(p!), minutes: minutes ?? p!.minutes }; };
const buy = (uid: string, plan: string, trx: string) => {
  const id = as(uid, "mcq_buy", { _plan: plan }).payment_request_id;
  as(uid, "submit_payment_proof", { _agree: true, _request: id, _trx: trx, _sender: "01700000000" });
  as(admin, "admin_review_payment", { _request: id, _approve: true, _note: null });
};
const DAY = 864e5, inDays = (iso: string) => Math.round((Date.parse(iso) - Date.now()) / DAY);
beforeAll(() => {
  core = openCore();
  const all = (q: string) => core.raw.prepare(q).all().map((r: any) => r.user_id);
  admin = all("SELECT user_id FROM user_roles WHERE role = 'super_admin'")[0];
  [me, two] = all("SELECT user_id FROM student_profiles ORDER BY created_at LIMIT 2");
  const add = core.raw.prepare("INSERT INTO quiz_questions (id, subject, topic, q, options, answer, explain, level, is_active, reports, created_at, review) VALUES (?, ?, ?, ?, '[\"a\",\"b\",\"c\",\"d\"]', 0, 'why', ?, 1, 0, '2027-01-01', 'ok')");
  for (const s of ["math", "physics", "chemistry", "biology", "english", "gk", "bangla"]) for (let i = 0; i < 260; i++) add.run(`${s}${i}`, s, `t${i % 13}`, `Q${i}`, i % 5 ? "M" : "E");
  core.raw.exec("UPDATE service_prices SET is_active = 1 WHERE code LIKE 'mcq_full_%'");
});

it("every real paper passes its own check", () => {
  for (const p of PATTERNS) { expect([p.code, wrongShape(ask(p.code))]).toEqual([p.code, null]); expect(totalOf(usual(p))).toBe(p.code.startsWith("du_") ? 60 : 100); }
});
it("stops papers nobody sits", () => {
  expect(wrongShape(ask("medical", { biology: 500 }))).toBe("size");
  expect(wrongShape(ask("medical", { biology: 60, chemistry: 10, physics: 10, english: 10, gk: 10 }))).toBe("shape");
  expect(wrongShape(ask("medical", { biology: 28, chemistry: 27, physics: 15, english: 15, gk: 15 }))).toBeNull();
  expect(wrongShape(ask("medical", { math: 100 }))).toBe("subject");
  expect(wrongShape(ask("medical", undefined, 10))).toBe("time");
  expect(wrongShape(ask("gst_a", { physics: 25, chemistry: 25, bangla: 25, english: 25 }))).toBe("subject"); // maths or biology is a must
  expect(wrongShape(ask("gst_a", { physics: 25, chemistry: 25, biology: 25, english: 25 }))).toBeNull();
  expect(wrongShape({ pattern: "own", parts: { physics: 20 }, minutes: 5 })).toBe("time");
  expect(wrongShape({ pattern: "own", parts: { physics: 20, math: -10 }, minutes: 15 })).toBe("subject");
  expect(wrongShape({ pattern: "own", parts: { physics: 12.5 }, minutes: 15 })).toBe("subject");
  expect(wrongShape({ pattern: "x", parts: { physics: 20 }, minutes: 15 })).toBe("subject");
});
it("deals new and proper questions first, over all topics", () => {
  const cards: any = { a: [["a1", "a2"], ["a3"]], b: [["b1"], []], c: [["c1"], ["c2"]] };
  expect(deal(cards, 3, new Set()).sort().map((x) => x[0])).toEqual(["a", "b", "c"]);
  expect(deal(cards, 2, new Set(["a1", "a2", "b1"]))[0]).toBe("c1");
  expect(deal(cards, 99, new Set(["a1"])).length).toBe(6);
  expect(deal(cards, 99, new Set(["a1"])).at(-1)).toBe("a1");
});
it("needs the larger plan, which starts at once and loses no day of the smaller", () => {
  expect(code(() => as(me, "mcq_start", { _test: "model", _value: ask("buet_pre") }))).toBe("TS402");
  buy(me, "mcq_month", "MODELA0001");
  expect(code(() => as(me, "mcq_start", { _test: "model", _value: ask("buet_pre") }))).toBe("TS402");
  buy(me, "mcq_full_3m", "MODELA0002");
  const h = as(me, "mcq_home").me;
  expect([h.model, inDays(h.model_until), inDays(h.premium_until)]).toEqual([true, 90, 120]);
  buy(me, "mcq_full_month", "MODELA0003");
  expect([inDays(as(me, "mcq_home").me.model_until), inDays(as(me, "mcq_home").me.premium_until)]).toEqual([120, 150]);
});
it("makes the paper asked for and hides its answers", () => {
  const s = as(me, "mcq_start", { _test: "model", _value: ask("cuet") });
  expect(JSON.stringify(s)).not.toMatch(/"answer"|"explain"/);
  expect([s.kind, s.questions.length, s.full]).toEqual(["model", 100, 500]);
  expect(new Set(s.questions.map((q: any) => q.id)).size).toBe(100);
  expect(s.questions.slice(0, 25).every((q: any) => q.subject === "math")).toBe(true);
  expect(as(me, "mcq_start", { _test: "model", _value: ask("medical") }).id).toBe(s.id); // one at a time
  expect(code(() => as(two, "mcq_set", { _id: s.id }))).toBe("TS404");
  // Maths: 20 right, 4 wrong, 1 blank. English: 10 wrong.
  const r = as(me, "mcq_submit", { _id: s.id, _value: s.questions.map((_: any, i: number) => (i < 20 ? 0 : i < 24 ? 1 : i >= 75 && i < 85 ? 1 : null)) });
  expect(r.score).toBe(20 * 6 - 4 * 1.5 - 10 * 0.5);
  expect(r.sheet.map((x: any) => [x.subject, x.right, x.wrong, x.score])).toEqual([["math", 20, 4, 114], ["physics", 0, 0, 0], ["chemistry", 0, 0, 0], ["english", 0, 10, -5]]);
  const next = as(me, "mcq_start", { _test: "model", _value: ask("cuet") }), old = new Set(s.questions.map((q: any) => q.id));
  expect(next.questions.some((q: any) => old.has(q.id))).toBe(false); // nothing seen before while there is something new
  as(me, "mcq_submit", { _id: next.id, _value: [] });
  expect(as(me, "mcq_models").mine.map((m: any) => [m.pattern, m.full, m.score])).toEqual([["cuet", 500, 0], ["cuet", 500, 109]]);
});
it("says no to odd papers, thin subjects and a copying program", () => {
  expect(code(() => as(me, "mcq_start", { _test: "model", _value: ask("medical", { biology: 100 }) }))).toBe("TS426");
  expect(code(() => as(me, "mcq_start", { _test: "model" }))).toBe("TS426");
  expect(code(() => as(me, "mcq_start", { _test: "model", _value: ask("gst_c") }))).toBe("TS404");
  let taken = 200;
  for (; taken < 1500; taken += 100) { let s: any; if (code(() => (s = as(me, "mcq_start", { _test: "model", _value: ask("agri") }))) !== "no error") break; as(me, "mcq_submit", { _id: s.id, _value: [] }); }
  expect(taken).toBe(600);
});
it("the other exams still work beside it", () => {
  const b = as(me, "mcq_start", { _test: "build", _value: { subject: "physics", level: null, n: 10 } });
  expect([b.kind, b.questions.length, b.full]).toEqual(["build", 10, 10]);
  expect(as(null, "mcq_models")).toMatchObject({ may: false, mine: [] });
});
it("the guardian report counts what was done and says nothing about who", () => {
  expect(code(() => as(two, "mcq_guardian", { _days: 30 }))).toBe("TS402");
  const r = as(me, "mcq_guardian", { _days: 30 }), all = as(me, "mcq_guardian", { _days: 0 });
  expect(r).toMatchObject({ exams: 6, active_days: 1, best: 22, before: null });
  expect(r.asked).toBe(600);
  expect(r.average).toBe(Math.round(109 / 5 / 6));
  expect(r.subjects.find((s: any) => s.subject === "math").n).toBe(25 + 25 + 4 * 20);
  expect(r.models[0].full).toBe(100);
  expect(all.exams).toBe(6);
  expect(Object.keys(r).sort()).toEqual(["active_days", "asked", "average", "before", "best", "exams", "models", "ms", "subjects", "weak"]);
});
