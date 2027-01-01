// Which calls read whole tables? Runs each read-only call on a local copy and adds up the rows of every table that SQLite says it must scan.
//   node scripts/test/reads.mjs <dump.json>        An upper estimate: a LIMIT can stop a scan early.
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { JOBS, call } from "../../workers/core/app.ts";
import { Db } from "../../workers/core/db.ts";

const raw = new DatabaseSync(":memory:"), dump = JSON.parse(fs.readFileSync(process.argv[2])), plans = new Map();
let now = null;
const run = (q, p) => { const s = raw.prepare(q); return s.columns().length ? s.all(...p).map((r) => ({ ...r })) : (s.run(...p), []); };
const db = new Db({ exec: (q, p) => {
  if (now && /^\s*(SELECT|UPDATE|DELETE|WITH)/i.test(q)) {
    if (!plans.has(q)) plans.set(q, raw.prepare(`EXPLAIN QUERY PLAN ${q}`).all(...p).map((r) => r.detail).filter((d) => /^SCAN (?!CONSTANT)/.test(d)).map((d) => d.split(" ")[1]));
    for (const t of plans.get(q)) { const n = size(t, q); now.rows += n; now.by[`${t} ${n}`] = (now.by[`${t} ${n}`] ?? 0) + 1; }
  }
  return run(q, p);
} });
const sizes = {};
function size(alias, q) {
  const t = new RegExp(`(\\w+)\\s+(?:AS\\s+)?${alias}\\b`, "i").exec(q)?.[1], name = [alias, t].find((x) => x && raw.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(x));
  return name ? (sizes[name] ??= raw.prepare(`SELECT count(*) AS n FROM "${name}"`).get().n) : 0;
}
db.now = new Date().toISOString();
db.migrate();
raw.exec("PRAGMA foreign_keys = OFF");
for (const [t, { cols, rows }] of Object.entries(dump)) { raw.exec("BEGIN"); raw.exec(`DELETE FROM "${t}"`); const s = raw.prepare(`INSERT INTO "${t}" (${cols.map((c) => `"${c}"`)}) VALUES (${cols.map(() => "?")})`); rows.forEach((r) => s.run(...r)); raw.exec("COMMIT"); }
const user = (role) => raw.prepare("SELECT user_id FROM user_roles WHERE role = ? LIMIT 1").get(role).user_id, out = [];
const measure = (name, uid, f) => { now = { rows: 0, by: {} }; let err = ""; raw.exec("BEGIN"); try { f({ db, uid }); } catch (e) { err = e.code ?? e.message; } raw.exec("ROLLBACK"); out.push({ name, ...now, err }); now = null; };
for (const [n, j] of JOBS) measure(`job ${n}`, null, j);
const names = [...new Set([...fs.readdirSync("app", { recursive: true }).filter((f) => /\.tsx?$/.test(f)).flatMap((f) => [...fs.readFileSync(`app/${f}`, "utf8").matchAll(/(?:rpc|call)(?:<.*?>)?\(\s*"([a-z_]+)"/g)].map((m) => m[1]))])];
for (const fn of names) for (const role of fn.startsWith("admin") ? ["super_admin"] : ["student", "teacher"]) measure(`${role} ${fn}`, user(role), (c) => call(c, fn, { _subject: "physics", _q: "", _query: "", _tsc_id: "T96", _code: "N6", _limit: 20, _offset: 0, _edition: "2.0" }));
for (const r of out.sort((a, b) => b.rows - a.rows).slice(0, 40)) console.log(String(r.rows).padStart(8), r.name, r.err, Object.entries(r.by).sort((a, b) => parseInt(b[0].split(" ")[1]) * b[1] - parseInt(a[0].split(" ")[1]) * a[1]).slice(0, 3).map(([k, n]) => `${k}x${n}`).join(", "));
console.log("jobs together", out.filter((r) => r.name.startsWith("job")).reduce((a, r) => a + r.rows, 0));
