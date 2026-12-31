// Puts League questions and known school names into the core. Only adds rows that are not there yet.
//   node scripts/core/quiz.mjs <main|test> <practice.json>
// practice.json: the question bank Mahmud made for BoostEdly MCQ (kept outside this repository).
import crypto from "node:crypto";
import fs from "node:fs";
import { schoolKey } from "../../workers/core/league.ts";

const [name, bank] = process.argv.slice(2), now = new Date().toISOString();
const key = fs.readFileSync(".env.local", "utf8").match(/^OPS_KEY=(\S+)/m)[1];
const send = async (op, body = {}) => {
  const r = await fetch(`https://tsc-core.mahmudulhasan2002177.workers.dev/ops/${op}?name=${name}`, { method: "POST", headers: { "x-ops-key": key, "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${op}: ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.json();
};
const SUBJECT = { math: "math", phy: "physics", chem: "chemistry" };
const NEEDS_MORE = /চিত্র|উদ্দীপক|নিচের তথ্য|figure|passage/i;
const rows = new Map();
let skipped = 0;
for (const s of JSON.parse(fs.readFileSync(bank, "utf8")).subjects) {
  if (!SUBJECT[s.key]) continue;
  for (const q of s.topics.flatMap((t) => t.sets.flat())) {
    if (String(q.src).startsWith("jnu_book")) continue; // out of a guide book: not ours to use
    const o = q.o?.map((x) => String(x).trim());
    if (!q.q || !o || o.length < 2 || o.length > 5 || new Set(o).size !== o.length || !(q.a >= 0 && q.a < o.length) || NEEDS_MORE.test(q.q)) { skipped++; continue; }
    const id = crypto.createHash("sha256").update(`${SUBJECT[s.key]}|${q.q}|${o}`).digest("hex").slice(0, 24);
    rows.set(id, [id, SUBJECT[s.key], q.t ?? null, q.q, JSON.stringify(o), q.a, q.e ?? null, q.d ?? null, q.y ?? null, 1, 0, now]);
  }
}
const dump = await send("dump"), at = (t, c) => dump[t].cols.indexOf(c), names = new Map();
for (const t of ["student_profiles", "ms_registrations"])
  for (const r of dump[t].rows) {
    const v = String(r[at(t, "institution_name")] ?? "").trim(), k = schoolKey(v);
    if (!k || !k.includes(" ") || /\d{5}|@/.test(v)) continue;
    const m = names.get(k) ?? new Map();
    names.set(k, m.set(v, (m.get(v) ?? 0) + 1));
  }
const done = await send("add", {
  quiz_questions: { cols: ["id", "subject", "topic", "q", "options", "answer", "explain", "level", "year", "is_active", "reports", "created_at"], rows: [...rows.values()] },
  school_names: { cols: ["key", "name", "merged_into", "created_at"], rows: [...names].map(([k, m]) => [k, [...m].sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)[0][0], null, now]) },
});
console.log(name, "added", done, "skipped", skipped);
