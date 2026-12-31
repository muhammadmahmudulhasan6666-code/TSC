// Cutover-day sync (ROADMAP H): fresh read-only dump of the old site → bring over new users/changed rows →
// refresh the legacy archive → print a migration report (old vs new counts). Safe to run more than once.
// Usage: node scripts/rescue/final-sync.mjs [--since 2026-10-10T00:00Z]
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const OLD = "pipxumfqykczzwcvfgua";
const NEW = "ijfjncsdkhnqpjdgjupo";
const ROOT = "C:/TSC Local/data-backup";
// Every run takes its own fresh dump (date + time), so a second sync on the same day still sees the newest sign-ups.
const date = new Date().toISOString().slice(0, 16).replace(":", "");
const dir = `${ROOT}/${date}`;
const dump = `${dir}/db`;
// The last complete run: it has a dump and the list of files already on R2.
const prev = fs.readdirSync(ROOT).filter((d) => /^\d{4}-/.test(d) && d < date && fs.existsSync(`${ROOT}/${d}/media-map.json`) && fs.existsSync(`${ROOT}/${d}/db/_row_counts.json`)).sort().at(-1);
if (!prev) throw new Error("no earlier complete dump found");
const sinceIdx = process.argv.indexOf("--since");
const since = sinceIdx > 0 ? process.argv[sinceIdx + 1] : "2026-10-01T00:00:00Z";

const run = (args, env = {}) => execFileSync("node", args, { stdio: "inherit", env: { ...process.env, ...env } });
const q = (ref, sql) => JSON.parse(execFileSync("node", ["scripts/sql.mjs", ref, "-e", sql], { maxBuffer: 1 << 28 }).toString());

console.log(`\n① Dump old site → ${dump}`);
run(["scripts/rescue/dump-old-db.mjs"], { DUMP_OUT: dump });

console.log(`\n② Users & profiles (new + changed since ${since})`);
run(["scripts/rescue/import-core.mjs", "--delta", "--since", since], { DUMP_DIR: dump });

console.log("\n③ Every other old table (legacy archive refresh)");
run(["scripts/rescue/import-legacy.mjs", "--refresh"], { DUMP_DIR: dump, PREV_DUMP_DIR: `${ROOT}/${prev}/db` });
run(["scripts/sql.mjs", NEW, "scripts/rescue/derive-modules.sql", "--write"]);

console.log(`\n③b New photos and documents (since ${prev})`);
run(["scripts/rescue/fetch-new-files.mjs", dir, `${ROOT}/${prev}`]);
run(["scripts/rescue/upload-media.mjs"], { BACKUP_DIR: dir });
run(["scripts/rescue/map-media.mjs"], { MEDIA_MAP: `${dir}/media-map.json` });

console.log("\n④ Migration report");
const old = q(OLD, `select (select count(*) from auth.users) users, (select count(*) from public.student_profiles) students,
  (select count(*) from public.teacher_profiles) teachers, (select count(*) from public.notifications) notifications,
  (select count(*) from public.mathsprint_registrations) ms_regs, (select count(*) from public.notes_listings) notes,
  (select count(*) from public.documents) documents, (select count(*) from public.admin_messages) messages`)[0];
const now = q(NEW, `select (select count(*) from auth.users) users, (select count(*) from public.student_profiles) students,
  (select count(*) from public.teacher_profiles) teachers, (select count(*) from public.notifications) notifications,
  (select count(*) from public.ms_registrations where edition in ('1.0','2.0')) ms_regs, (select count(*) from public.notes) notes,
  (select count(*) from public.verification_documents) documents, (select count(*) from public.messages) messages`)[0];
const rows = Object.keys(old).map((k) => ({ table: k, old: Number(old[k]), new: Number(now[k]), ok: Number(now[k]) >= Number(old[k]) ? "✓" : "✗ CHECK" }));
console.table(rows);
// 20 random old users: same email and TSC ID on both sides.
const sample = q(OLD, `select u.email, coalesce(s.tsc_id, t.tsc_id) tsc_id from auth.users u left join public.student_profiles s on s.user_id = u.id
  left join public.teacher_profiles t on t.user_id = u.id order by random() limit 20`);
const ids = sample.map((r) => `'${String(r.email).replace(/'/g, "''")}'`).join(",");
const mine = new Map(q(NEW, `select u.email, coalesce(s.tsc_id, t.tsc_id) tsc_id from auth.users u left join public.student_profiles s on s.user_id = u.id
  left join public.teacher_profiles t on t.user_id = u.id where u.email in (${ids})`).map((r) => [r.email, r.tsc_id]));
const bad = sample.filter((r) => mine.get(r.email) !== r.tsc_id);
console.log(`Spot check: ${sample.length - bad.length}/${sample.length} users match (email + TSC ID)${bad.length ? " — mismatches: " + bad.map((b) => b.tsc_id).join(", ") : ""}`);
fs.writeFileSync(`${dir}/migration-report.json`, JSON.stringify({ at: new Date().toISOString(), rows, spot_check: { total: sample.length, mismatches: bad } }, null, 2));
// Stops the cutover when anything is missing.
if (bad.length || rows.some((r) => r.new < r.old)) process.exit(1);
