// Brings the BoostEdly MCQ exams over exactly as arranged there: the same sets, the same order, every question word for word. The long model tests stay out (Mahmud, 1 January 2027).
// The old site itself is not touched.
// The files stay outside this repository. Writes rows for `ops.mjs add`; sends nothing itself.
//   node scripts/core/mcq-import.mjs <folder with practice.json> <dump.json> <out.json>
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { COLS } from "./question-file.mjs";

const [dir, dumpFile, out] = process.argv.slice(2), read = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const now = new Date().toISOString(), hash = (s, n) => crypto.createHash("sha256").update(s).digest("hex").slice(0, n);
const SUB = { bn: "bangla", en: "english", gk: "gk", math: "math", phy: "physics", chem: "chemistry", pp: "admission" };
// The bank already holds some of these word for word: then it is the same row, so a correction reaches both places.
const old = read(dumpFile).quiz_questions, at = (c) => old.cols.indexOf(c);
const same = (q, o, a) => `${q.trim()}|${JSON.stringify(o)}|${a}`;
const known = new Map(old.rows.map((r) => [same(r[at("q")], JSON.parse(r[at("options")]), r[at("answer")]), r[at("id")]]));
const seen = new Map(), rows = [], tests = [];
const idOf = (q, sub) => {
  const key = same(q.q, q.o, q.a);
  let id = seen.get(key);
  if (!id) {
    id = known.get(key) ?? hash(key, 24);
    seen.set(key, id);
    // Not in the Quiz Vault: is_active stays 0 until the admin opens a question there.
    if (!known.has(key)) rows.push([id, sub, q.t, q.q, JSON.stringify(q.o), q.a, q.e, q.d, q.y ?? null, 0, 0, "ok", now]);
  }
  return id;
};
const add = (subject, topic, kind, no, paper, minutes, mark, neg) => tests.push([hash(`${subject}|${topic}|${kind}|${no}`, 13), subject, topic, kind, no, JSON.stringify(paper), minutes, mark, neg, 1, now]);

const subjects = read(path.join(dir, "practice.json")).subjects;
for (const s of [...subjects.filter((x) => x.key !== "pp"), ...subjects.filter((x) => x.key === "pp")])
  for (const t of s.topics) t.sets.forEach((qs, i) => add(SUB[s.key], t.name, s.key === "pp" ? "past" : "set", i + 1, qs.map((q) => idOf(q, SUB[s.key])), Math.max(5, Math.round(qs.length * 0.8)), 1, 0.25));
if (new Set(tests.map((t) => t[0])).size !== tests.length) throw new Error("two exams with one id");

// Check: every exam, read back from what will be stored, equals the old site's.
const byId = new Map([...old.rows.map((r) => [r[at("id")], [r[at("q")], r[at("options")], r[at("answer")]]]), ...rows.map((r) => [r[0], [r[3], r[4], r[5]]])]);
const src = [...subjects.filter((x) => x.key !== "pp"), ...subjects.filter((x) => x.key === "pp")].flatMap((s) => s.topics.flatMap((t) => t.sets));
let bad = 0;
src.forEach((qs, i) => { const p = JSON.parse(tests[i][5]); if (p.length !== qs.length || qs.some((q, k) => { const [a, b, c] = byId.get(p[k]); return a.trim() !== q.q.trim() || b !== JSON.stringify(q.o) && JSON.stringify(JSON.parse(b)) !== JSON.stringify(q.o) || c !== q.a; })) bad++; });
// Only exams of exactly ten questions are shown; the others stay stored, switched off.
for (const t of tests) t[9] = JSON.parse(t[5]).length === 10 ? 1 : 0;
fs.writeFileSync(out, JSON.stringify({ quiz_questions: { cols: COLS, rows }, mcq_tests: { cols: ["id", "subject", "topic", "kind", "no", "paper", "minutes", "mark", "neg", "active", "created_at"], rows: tests } }));
console.log({ newQuestions: rows.length, shared: seen.size - rows.length, exams: tests.length, questionsInExams: src.reduce((n, q) => n + q.length, 0), examsThatDiffer: bad, repeatsInOneExam: tests.filter((t) => new Set(JSON.parse(t[5])).size !== JSON.parse(t[5]).length).length });
process.exitCode = bad ? 1 : 0;
