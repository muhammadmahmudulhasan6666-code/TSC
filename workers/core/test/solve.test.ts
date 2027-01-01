// TSCI Solve: the calculator, the steps of one question, and who may ask how often.
import { beforeAll, describe, expect, it } from "vitest";
import { call } from "../app.ts";
import { curve, formula, holds, value } from "../calc.ts";
import { moreBegin, moreEnd, solveBegin, solveEnd, solveLook } from "../solve.ts";
import { type Outcome, type Run, readJson, solve, unpack, wiki } from "../solver.ts";
// @ts-expect-error plain module
import { openCore } from "./load.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
describe("the calculator", () => {
  it("does school arithmetic", () => {
    for (const [s, v] of [["2+3*4", 14], ["-2^2", -4], ["2^3^2", 512], ["2*pi", 6.2832], ["sqrt(9.8/2)", 2.2136], ["5!", 120], ["sind(30)", 0.5], ["1.6e-19*2", 3.2e-19], ["(1+2)(3+4)", 21], ["৩×৪", 12], ["1,000/4", 250], ["log(1000)", 3], ["e^2", 7.389]] as const) expect(value(s)! / v).toBeCloseTo(1, 3);
  });
  it("runs nothing that is not arithmetic", () => {
    for (const s of ["alert(1)", "constructor", "x", "2+", "(3", "__proto__", "a=1", "", "1;2", "sqrt", "(".repeat(150)]) expect(value(s)).toBeNull();
  });
  it("tells right from wrong within rounding", () => {
    expect(holds("20^2/(2*9.8) = 20.4")).toBe(true);
    expect(holds("3*4 = 13")).toBe(false);
    expect(holds("force = 13")).toBeNull();
    expect(holds("1=1=1")).toBeNull();
  });
  it("draws a curve in pieces", () => {
    expect(formula("x^2-4x")!(5)).toBe(5);
    expect(curve("1/x", -1, 1).length).toBe(2);
    expect(curve("ln(x)", -2, -1)).toEqual([]);
  });
});

const good = "## মূল ধারণা\nসংরক্ষণশীলতা থেকে উচ্চতা বের হয়, বেগ শূন্য হয় উপরে।\n## সমাধান\n\\[h = \\frac{u^2}{2g}\\]\n**ধাপ** \\(u=20\\)\n## উত্তর\n$20.4$ m\n## মনে রাখো\nএকক\n`CHECK: 20^2/(2*9.8) = 20.41`\nPLOT: 20x-4.9x^2 ; 0 ; 4";
const model = (read: object, ...answers: string[]): Run & { seen: any[] } => { const seen: any[] = []; return Object.assign(async (m: any, o: any) => (seen.push({ m, o }), m[0].content.startsWith("You read") ? "```json\n" + JSON.stringify(read) + "\n```" : (answers.shift() ?? "")), { seen }); };
const ask = { question: "u = 20 হলে h কত?", image: null, subject: "other", lang: "bn" as const };
const none = async () => [];
describe("one question", () => {
  it("comes back clean: LaTeX, final answer, checked sums, a curve", async () => {
    const r = await solve(ask, model({ state: "ok", question: "u = 20 হলে h কত?", subject: "physics", search: "" }, good), none, none) as any;
    expect(r.ok).toBe(true);
    expect(r.solved).toMatchObject({ subject: "physics", final: "$20.4$ m", checked: true, checks: 1, plot: { f: "20x-4.9x^2", from: 0, to: 4 } });
    expect(r.solved.text).toContain("$$h = \\frac{u^2}{2g}$$");
    expect(r.solved.text).not.toMatch(/CHECK|PLOT|\*\*|\\\(/);
  });
  it("is looked at again when its own sums are wrong", async () => {
    const run = model({ state: "ok", question: "u = 20 হলে h কত?", subject: "physics" }, good.replace("20.41", "44"), good);
    const r = await solve(ask, run, none, none) as any;
    expect(run.seen.length).toBe(3);
    expect(JSON.stringify(run.seen[2].m)).toContain("do not hold");
    expect(r.solved.checked).toBe(true);
  });
  it("never says checked when the sums stay wrong", async () => {
    const bad = good.replace("20.41", "44"), r = await solve(ask, model({ state: "ok", question: "u = 20?" }, bad, bad), none, none) as any;
    expect(r.ok).toBe(true); expect(r.solved.checked).toBe(false);
  });
  it("says so when a photo cannot be read or is not study", async () => {
    for (const why of ["unreadable", "not_study"]) expect(await solve(ask, model({ state: why }), none, none)).toEqual({ ok: false, why });
    expect(await solve(ask, model({ state: "ok", question: "u = 20?" }, "", ""), none, none)).toEqual({ ok: false, why: "failed" });
  });
  it("keeps LaTeX when the model forgets to double its backslashes", () => {
    expect(readJson('{"question":"$\\frac{1}{2}$ ও $\\theta$ \\nশেষ","state":"ok"}')!.question).toMatch(/\\frac\{1\}\{2\}.*\\theta/);
  });
  it("drops tags from what the model writes", () => expect(unpack("a <script src=x>b</script> c < d").text).toBe("a b c < d"));
  it("sends the encyclopedia the topic only", async () => {
    let url = "";
    const r = await wiki("Projectile motion <b>", (async (u: string) => (url = u, Response.json({ query: { pages: { 1: { title: "Projectile motion", index: 1, extract: "x".repeat(100) } } } }))) as any);
    expect(decodeURIComponent(url)).toContain("gsrsearch=Projectile motion  b"); expect(r[0].url).toBe("https://en.wikipedia.org/wiki/Projectile_motion");
  });
});

let core: any, a: string, b: string, admin: string;
const tx = (uid: string | null, f: (c: any) => any) => core.tx(uid, f), as = (uid: string | null, fn: string, args = {}) => tx(uid, (c) => call(c, fn, args));
const code = (f: () => unknown) => { try { f(); return "no error"; } catch (e) { return (e as any).code ?? (e as any).message; } };
const done: Outcome = { ok: true, solved: { question: "Q", subject: "physics", text: "T", final: "F", checks: 1, checked: true, plot: null, sources: [], topic: null } };
const one = (uid: string, v = {}) => { const r = tx(uid, (c) => solveBegin(c, { question: "h কত?", lang: "bn", ...v })); return () => tx(null, (c) => solveEnd(c, r.id, done)); };
const set = (v: object) => core.raw.prepare("INSERT OR REPLACE INTO platform_settings (key, value, is_public, updated_at) VALUES ('solver', ?, 0, '2027-01-01')").run(JSON.stringify(v));
beforeAll(() => {
  core = openCore();
  const all = (q: string) => core.raw.prepare(q).all().map((r: any) => r.user_id);
  admin = all("SELECT user_id FROM user_roles WHERE role = 'super_admin'")[0];
  [a, b] = all("SELECT user_id FROM student_profiles ORDER BY created_at LIMIT 2");
});
describe("who may ask", () => {
  it("not a visitor, and not the browser itself", () => {
    expect(code(() => tx(null, (c) => solveBegin(c, { question: "h?" })))).toBe("TS401");
    for (const f of ["solveEnd", "solveBegin", "moreEnd", "solve_end"]) expect(code(() => as(a, f))).not.toBe("no error");
    expect(as(null, "solve_home").left).toBe(0);
  });
  let id = "";
  it("one free a day, one at a time, and a lost one does not count", () => {
    const end = one(a);
    expect(code(() => one(a))).toBe("TS425");
    id = end().id;
    expect(as(a, "solve_home").left).toBe(0);
    expect(code(() => one(a))).toBe("TS402");
    const r = tx(b, (c) => solveBegin(c, { question: "h?" }));
    tx(null, (c) => solveEnd(c, r.id, { ok: false, why: "unreadable" }));
    expect(as(b, "solve_home").left).toBe(1);
  });
  it("an answer is its own student's, until shared; then without name or photo", () => {
    expect(code(() => as(b, "solve_one", { _id: id }))).toBe("TS404");
    expect(as(a, "my_solves").items.map((x: any) => x.id)).toEqual([id]);
    expect(as(a, "my_solves", { _find: "100%_" }).items).toEqual([]);
    const s = as(a, "solve_share", { _id: id }).code;
    expect(Object.keys(as(null, "solve_shared", { _code: s })).sort()).toEqual(["answer", "lang", "question", "subject"]);
    as(a, "solve_share", { _id: id, _on: false });
    expect(as(null, "solve_shared", { _code: s })).toBeNull();
  });
  it("three follow-ups, and a failed one is given back", () => {
    for (let k = 0; k < 3; k++) { const m = tx(a, (c) => moreBegin(c, id, `কেন ${k}?`)); tx(a, (c) => moreEnd(c, id, m.ask, k === 0 ? "" : "কারণ")); }
    expect(as(a, "solve_one", { _id: id }).more.length).toBe(2);
    tx(a, (c) => moreBegin(c, id, "শেষ?"));
    expect(code(() => tx(a, (c) => moreBegin(c, id, "আরও?")))).toBe("TS402");
    expect(code(() => tx(b, (c) => moreBegin(c, id, "আমারটা?")))).toBe("TS404");
  });
  it("someone else's photo is refused, and nobody but the student opens one", () => {
    expect(code(() => one(b, { photo: `solve/${a}/x.jpg` }))).toBe("TS403");
    expect([a, b, admin].map((u) => as(u, "can_read_file", { _key: `solve/${a}/x.jpg` }))).toEqual([true, false, false]);
  });
  it("never while an exam is running", () => {
    core.raw.prepare("INSERT INTO mcq_sets (id, user_id, subject, day, paper, minutes, mark, neg, first, status, correct, wrong, ranked, started_at) VALUES ('run', ?, 'math', '2027-01-01', '[]', 10, 1, 0, 1, 'open', 0, 0, 0, ?)").run(b, new Date().toISOString());
    expect(code(() => one(b))).toBe("TS409");
    core.raw.prepare("DELETE FROM mcq_sets WHERE id = 'run'").run();
  });
  it("is not on sale before its price is agreed; then the paid have their places kept", () => {
    expect(as(a, "solve_home").plans).toEqual([]);
    expect(code(() => as(a, "solve_buy", { _plan: "solve_month" }))).toBe("TS404");
    core.raw.prepare("UPDATE service_prices SET is_active = 1 WHERE code LIKE 'solve_%'").run();
    const p = as(a, "solve_buy", { _plan: "solve_month" }).payment_request_id;
    expect(code(() => as(a, "submit_payment_proof", { _request: p, _trx: "SOLVEX0001", _sender: "01700000000" }))).toBe("TS428");
    as(a, "submit_payment_proof", { _agree: true, _request: p, _trx: "SOLVEX0001", _sender: "01700000000" });
    expect(core.raw.prepare("SELECT terms_version AS v FROM payment_requests WHERE id = ?").get(p).v).toBe("2027-01-02");
    as(admin, "admin_review_payment", { _request: p, _approve: true });
    expect(as(a, "solve_home")).toMatchObject({ left: 9, seats_left: 3 });
    set({ free_per_day: 1, paid_per_day: 10, site_per_day: 10, seats: 1 });
    expect(code(() => one(b))).toBe("TS429");
    expect(code(() => as(b, "solve_buy", { _plan: "solve_month" }))).toBe("TS409");
    one(a)();
    set({ free_per_day: 1, paid_per_day: 10, site_per_day: 40, seats: 4 });
    one(b)();
  });
  it("a deleted one is gone, and the day's count is not", () => {
    as(a, "solve_delete", { _id: id });
    expect(code(() => as(a, "solve_one", { _id: id }))).toBe("TS404");
    expect(core.raw.prepare("SELECT question, answer, photo_key FROM solves WHERE id = ?").get(id)).toMatchObject({ question: "", answer: null });
  });
  it("the admin clears a report; nobody else can", () => {
    core.raw.prepare("UPDATE solves SET bad = 1 WHERE id = ?").run(id);
    expect(code(() => as(a, "admin_solve_seen", { _id: id }))).toBe("P0001");
    as(admin, "admin_solve_seen", { _id: id });
    expect(core.raw.prepare("SELECT bad FROM solves WHERE id = ?").get(id)).toMatchObject({ bad: 0 });
  });
  it("looks up TSC's own solved questions near to it", () => {
    for (let i = 0; i < 4; i++) core.raw.prepare("INSERT INTO quiz_questions (id, subject, topic, q, options, answer, explain, level, is_active, reports, created_at, review) VALUES (?, 'physics', 'projectile motion', ?, '[\"a\",\"b\"]', 1, 'EX', 'M', 1, 0, '2027-01-01', 'ok')").run(`lk${i}`, `projectile thrown maximum height number ${i}`);
    expect(tx(null, (c) => solveLook(c, "physics", "A projectile in motion: find the maximum height when thrown"))[0]).toMatchObject({ answer: "b", explain: "EX", topic: "projectile motion" });
  });
});
