// BoostEdly MCQ: ten free questions a day, and a Model Test pack per subject. Same question bank as the League, no ranking.
// A set is written twice only, when it starts and when it is handed in.
import type { Db, Row } from "./db.ts";
import { BANK as MCQ_SUBJECTS } from "./league.ts";
import { createPayment } from "./money.ts";
import { type Ctx, dhakaDay, fail, int, isAdmin, mustLogin, notify, str } from "./util.ts";

const SIZE = 10, TESTS = 10, PACK_AT = SIZE * TESTS, TEST_MS = SIZE * 60e3, WRONG = 0.25;

/** Question ids per subject, kept in memory so that starting a set does not read the whole bank. */
const banks = new WeakMap<Db, { ver: number; at: number; ids: Map<string, string[]> }>();
function bank(c: Ctx): Map<string, string[]> {
  const ver = c.db.ver.quiz_questions ?? 0, have = banks.get(c.db);
  if (have?.ver === ver && Date.now() - have.at < 6e5) return have.ids;
  const ids = new Map<string, string[]>(MCQ_SUBJECTS.map((s) => [s, []]));
  for (const r of c.db.all("SELECT id, subject FROM quiz_questions WHERE is_active")) ids.get(r.subject)?.push(r.id);
  banks.set(c.db, { ver, at: Date.now(), ids });
  return ids;
}
const sets = (c: Ctx, subject: string | null = null) =>
  c.db.all("SELECT * FROM mcq_sets WHERE user_id = ?1 AND (?2 IS NULL OR subject = ?2) ORDER BY started_at DESC LIMIT 300", c.uid, subject).map((r): Row => ({ ...r, picked: r.picked ? JSON.parse(r.picked) : null, marks: r.marks ? JSON.parse(r.marks) : null }));
const owns = (c: Ctx, subject: string) => isAdmin(c) || c.db.has("mcq_packs", { user_id: c.uid, subject, status: "active" });
/** Questions whose latest answer was wrong. */
function wrongIds(done: Row[]): string[] {
  const last = new Map<string, number>();
  for (const s of done) if (s.marks) s.paper.forEach((q: string, i: number) => !last.has(q) && last.set(q, s.marks[i]));
  return [...last].filter(([, m]) => m === 0).map(([q]) => q);
}
const questions = (c: Ctx, ids: string[]) => {
  const all = new Map(c.db.find("quiz_questions", { id: ids }).map((q) => [q.id, q]));
  return ids.map((id) => all.get(id)).filter((q) => !!q) as Row[];
};
/** While it is open no answer leaves the server. */
function show(c: Ctx, r: Row): Row {
  const base = { id: r.id, subject: r.subject, kind: r.kind, no: r.no, status: r.status, started_at: r.started_at, server_now: c.db.now, deadline: r.kind === "test" ? new Date(Date.parse(r.started_at) + TEST_MS).toISOString() : null };
  const qs = questions(c, r.paper), done = r.status === "done", picked = done ? JSON.parse(r.picked) : [];
  return {
    ...base, ...(done ? { score: r.score, correct: r.correct, wrong: r.wrong, finished_at: r.finished_at, pack: owns(c, r.subject) } : {}),
    questions: qs.map((q, i) => ({ id: q.id, q: q.q, options: JSON.parse(q.options), topic: q.topic, year: q.year, ...(done ? { answer: q.answer, explain: q.explain, picked: picked[i] ?? null } : {}) })),
  };
}
const mine = (c: Ctx, id: unknown): Row => c.db.get("mcq_sets", { id: str(id), user_id: mustLogin(c) }) ?? fail("not yours", "TS404");

export function mcqPaid(c: Ctx, p: Row, ok: boolean) {
  const pack = c.db.update("mcq_packs", { status: ok ? "active" : "awaiting_payment", started_at: ok ? c.db.now : null }, { id: p.ref_id })[0];
  if (pack && ok) notify(c, p.user_id, "mcq", "Model Test pack চালু হয়েছে", "১০টা Model Test, ভুলের খাতা আর topic বিশ্লেষণ এখন খোলা।", { link: `/boostedly-mcq?s=${pack.subject}` });
  return !!pack;
}

export const mcq: Record<string, (c: Ctx, a: any) => any> = {
  mcq_home(c) {
    const D = c.db, b = bank(c), price = D.get("service_prices", { code: "mcq_pack", is_active: true })?.price_bdt ?? null;
    const subjects = MCQ_SUBJECTS.map((code) => ({ code, questions: b.get(code)!.length, open: b.get(code)!.length >= SIZE, pack: price !== null && b.get(code)!.length >= PACK_AT }));
    if (!c.uid) return { subjects, price, tests: TESTS, me: null };
    const all = sets(c), today = dhakaDay(D.now), daily = all.find((s) => s.kind === "daily" && s.day === today);
    const packs = new Map(D.find("mcq_packs", { user_id: c.uid }).map((p) => [p.subject, p]));
    const topicOf = new Map<string, string>();
    const done = all.filter((s) => s.status === "done"), ids = [...new Set(done.filter((s) => owns(c, s.subject)).flatMap((s) => s.paper as string[]))];
    // One bound value however many ids: a query here takes 100 at most.
    for (const q of ids.length ? D.all("SELECT id, topic FROM quiz_questions WHERE id IN (SELECT value FROM json_each(?))", JSON.stringify(ids)) : []) topicOf.set(q.id, q.topic);
    const per = MCQ_SUBJECTS.flatMap((subject) => {
      const own = done.filter((s) => s.subject === subject), p = packs.get(subject), active = owns(c, subject);
      if (!own.length && !p && !active) return [];
      const topics = new Map<string, [right: number, all: number]>();
      if (active) for (const s of own) s.paper.forEach((q: string, i: number) => {
        const t = topicOf.get(q);
        if (t) topics.set(t, [(topics.get(t)?.[0] ?? 0) + (s.marks[i] === 1 ? 1 : 0), (topics.get(t)?.[1] ?? 0) + 1]);
      });
      return [{
        subject, sets: own.length, answered: own.length * SIZE, correct: own.reduce((n, s) => n + s.correct, 0), active, payment_request_id: active ? null : (p?.payment_request_id ?? null), pack_status: active ? "active" : (p?.status ?? null),
        wrong: active ? wrongIds(own).length : null, topics: [...topics].map(([topic, [right, n]]) => ({ topic, right, n })).filter((t) => t.n >= 3).sort((x, y) => x.right / x.n - y.right / y.n).slice(0, 6),
        tests: active ? Array.from({ length: TESTS }, (_, i) => { const t = all.find((s) => s.subject === subject && s.kind === "test" && s.no === i + 1); return { no: i + 1, id: t?.id ?? null, status: t?.status ?? null, score: t?.score ?? null }; }) : [],
      }];
    });
    return { subjects, price, tests: TESTS, me: { daily: daily ? { id: daily.id, subject: daily.subject, status: daily.status, score: daily.score } : null, per } };
  },
  /** `_kind`: daily (one a day, free) · test (pack, `_no` 1–10) · wrong (pack, the questions got wrong). Opens a started one again. */
  mcq_start(c, a) {
    const me = mustLogin(c), D = c.db, subject = str(a._subject) ?? "", kind = str(a._kind) ?? "daily", day = dhakaDay(D.now), no = kind === "test" ? int(a._no) : null;
    if (!MCQ_SUBJECTS.includes(subject) || !["daily", "test", "wrong"].includes(kind)) fail("unknown subject", "TS404");
    if (kind === "test" && !(no && no >= 1 && no <= TESTS)) fail("no such test", "TS422");
    if (kind !== "daily" && !owns(c, subject)) fail("pack needed", "TS402");
    const have = kind === "daily" ? D.get("mcq_sets", { user_id: me, kind, day }) : kind === "test" ? D.get("mcq_sets", { user_id: me, kind, subject, no }) : D.get("mcq_sets", { user_id: me, kind, subject, status: "open" });
    if (have) return show(c, have);
    const pool = bank(c).get(subject)!, past = sets(c, subject);
    if (pool.length < SIZE) fail("no questions yet", "TS404");
    let paper: string[];
    if (kind === "wrong") {
      const live = new Set(pool);
      paper = wrongIds(past).filter((q) => live.has(q)).slice(0, SIZE);
      if (!paper.length) fail("nothing wrong", "TS404");
    } else {
      // Tests of one pack never repeat a question; a free set prefers what the student has not met.
      const seen = new Map<string, number>();
      for (const s of past) for (const q of s.paper) seen.set(q, (seen.get(q) ?? 0) + (kind === "test" && s.kind === "test" ? 100 : 1));
      paper = pool.map((id) => ({ id, k: (seen.get(id) ?? 0) + Math.random() * 0.99 })).sort((x, y) => x.k - y.k).slice(0, SIZE).map((x) => x.id);
    }
    return show(c, D.insert("mcq_sets", { id: crypto.randomUUID(), user_id: me, subject, kind, no, day, paper, picked: null, marks: null, status: "open", score: null, correct: 0, wrong: 0, started_at: D.now, finished_at: null })!);
  },
  mcq_set: (c, a) => show(c, mine(c, a._id)),
  /** Marks the whole set. Handing in twice changes nothing. */
  mcq_submit(c, a) {
    const r = mine(c, a._id);
    if (r.status === "done") return show(c, r);
    const given: unknown[] = Array.isArray(a._value) ? a._value : [], qs = new Map(questions(c, r.paper).map((q) => [q.id, q]));
    const picked = r.paper.map((id: string, i: number) => { const v = int(given[i]), n = qs.has(id) ? JSON.parse(qs.get(id)!.options).length : 0; return v !== null && v >= 0 && v < n ? v : null; });
    // 1 right, 0 wrong, null left out.
    const marks = r.paper.map((id: string, i: number) => (picked[i] === null ? null : picked[i] === qs.get(id)!.answer ? 1 : 0));
    const correct = marks.filter((m: number | null) => m === 1).length, wrong = marks.filter((m: number | null) => m === 0).length;
    return show(c, c.db.update("mcq_sets", { status: "done", picked: JSON.stringify(picked), marks: JSON.stringify(marks), correct, wrong, score: correct - wrong * WRONG, finished_at: c.db.now }, { id: r.id })[0]);
  },
  mcq_report(c, a) {
    const q = str(a._question), D = c.db;
    if (!q || !sets(c).some((s) => s.status === "done" && s.paper.includes(q))) fail("not yours", "TS403");
    if (D.insert("quiz_reports", { question_id: q, user_id: c.uid, created_at: D.now }, true)) D.update("quiz_questions", { reports: D.count("quiz_reports", { question_id: q }) }, { id: q });
    return true;
  },
  /** The pack exists only where ten full tests exist. */
  mcq_buy(c, a) {
    const me = mustLogin(c), D = c.db, subject = str(a._subject) ?? "";
    if (!MCQ_SUBJECTS.includes(subject) || bank(c).get(subject)!.length < PACK_AT) fail("not on sale yet", "TS404");
    let p = D.get("mcq_packs", { user_id: me, subject });
    if (p?.status === "active") fail("already yours", "TS409");
    if (p && D.has("payment_requests", { id: p.payment_request_id, status: "pending" })) return { payment_request_id: p.payment_request_id };
    p ??= D.insert("mcq_packs", { id: crypto.randomUUID(), user_id: me, subject, payment_request_id: null, status: "awaiting_payment", started_at: null, created_at: D.now })!;
    const pay = createPayment(c, "mcq_pack", "mcq_packs", p.id, a._voucher);
    D.update("mcq_packs", { payment_request_id: pay.id }, { id: p.id });
    return { payment_request_id: pay.id };
  },
};
