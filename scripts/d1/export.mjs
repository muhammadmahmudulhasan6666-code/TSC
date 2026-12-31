// Supabase (Postgres) → Cloudflare D1 (SQLite): exports every table of public, legacy and the auth users/identities,
// builds a local SQLite copy, verifies every row, and writes import files for D1.
// Output holds personal data and password hashes: it stays in data-backup/, never in git.
// Naming: public.x → x, legacy.x → legacy_x, auth.users → auth_users.
// Types: uuid/enum/text → TEXT, timestamps → ISO-8601 UTC TEXT, bool/int → INTEGER, numeric → REAL, json/arrays → JSON TEXT.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const REF = "ijfjncsdkhnqpjdgjupo";
const OUT = process.argv[2] ?? `C:/TSC Local/data-backup/d1-${new Date().toISOString().slice(0, 10)}`;
const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
async function q(sql) {
  for (let i = 1; ; i++) {
    const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/database/query`, {
      method: "POST",
      headers: { Authorization: `Bearer ${env.TSC_SUPABASE_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify({ query: `set default_transaction_read_only = on; ${sql}` }),
    });
    if (r.ok) return r.json();
    if (i >= 6 || (r.status < 500 && r.status !== 429)) throw new Error(`${r.status} ${(await r.text()).slice(0, 300)}`);
    await new Promise((f) => setTimeout(f, 1500 * i));
  }
}
const scope = `(n.nspname in ('public','legacy') or (n.nspname = 'auth' and c.relname in ('users','identities')))`;
const cols = await q(`select n.nspname s, c.relname t, a.attname c, format_type(a.atttypid, null) ty, t.typcategory cat, a.attnotnull nn
  from pg_class c join pg_namespace n on n.oid = c.relnamespace join pg_attribute a on a.attrelid = c.oid and a.attnum > 0 and not a.attisdropped
  join pg_type t on t.oid = a.atttypid where c.relkind = 'r' and ${scope} order by 1, 2, a.attnum`);
const cons = await q(`select n.nspname s, c.relname t, k.contype ty, k.confdeltype del, fn.nspname fs, fc.relname ft,
  (select json_agg(a.attname order by o) from unnest(k.conkey) with ordinality u(x, o) join pg_attribute a on a.attrelid = c.oid and a.attnum = u.x) cols,
  (select json_agg(a.attname order by o) from unnest(k.confkey) with ordinality u(x, o) join pg_attribute a on a.attrelid = k.confrelid and a.attnum = u.x) fcols
  from pg_constraint k join pg_class c on c.oid = k.conrelid join pg_namespace n on n.oid = c.relnamespace
  left join pg_class fc on fc.oid = k.confrelid left join pg_namespace fn on fn.oid = fc.relnamespace
  where k.contype in ('p','u','f') and ${scope}`);
const idx = await q(`select n.nspname s, c.relname t, i.relname nm, x.indisunique uq, pg_get_expr(x.indpred, x.indrelid) pred,
  (select json_agg(a.attname order by o) from unnest(x.indkey) with ordinality u(k, o) left join pg_attribute a on a.attrelid = c.oid and a.attnum = u.k) cols
  from pg_index x join pg_class i on i.oid = x.indexrelid join pg_class c on c.oid = x.indrelid join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and not exists (select 1 from pg_constraint k where k.conindid = i.oid and k.contype in ('p','u'))`);

const nameOf = (s, t) => (s === "public" ? t : `${s}_${t}`);
const Q = (x) => `"${x}"`;
const kind = (c) => (c.cat === "A" || /^jsonb?$/.test(c.ty) ? "json" : c.ty === "boolean" ? "bool" : /^(smallint|integer|bigint)$/.test(c.ty) ? "int" : c.cat === "N" ? "real" : /^timestamp/.test(c.ty) ? "ts" : "text");
const SQLT = { json: "TEXT", bool: "INTEGER", int: "INTEGER", real: "REAL", ts: "TEXT", text: "TEXT" };
const tables = new Map();
for (const c of cols) {
  const n = nameOf(c.s, c.t);
  if (!tables.has(n)) tables.set(n, { s: c.s, t: c.t, cols: [] });
  tables.get(n).cols.push({ ...c, k: kind(c) });
}
const conv = (k, v) => {
  if (v === null || v === undefined) return null;
  if (k === "json") return JSON.stringify(v);
  if (k === "bool") return v ? 1 : 0;
  if (k === "ts") return /^-?infinity$/.test(v) ? "9999-12-31T23:59:59.999Z" : new Date(v).toISOString();
  if (k === "text") return String(v);
  return v;
};
// Schema
const ddl = [];
for (const [n, t] of tables) {
  const mine = cons.filter((k) => k.s === t.s && k.t === t.t);
  const body = t.cols.map((c) => `  ${Q(c.c)} ${SQLT[c.k]}${c.nn ? " NOT NULL" : ""}`);
  for (const k of mine) {
    if (k.ty === "p") body.push(`  PRIMARY KEY (${k.cols.map(Q).join(", ")})`);
    if (k.ty === "u") body.push(`  UNIQUE (${k.cols.map(Q).join(", ")})`);
    if (k.ty === "f" && tables.has(nameOf(k.fs, k.ft)))
      body.push(`  FOREIGN KEY (${k.cols.map(Q).join(", ")}) REFERENCES ${Q(nameOf(k.fs, k.ft))} (${k.fcols.map(Q).join(", ")})${{ c: " ON DELETE CASCADE", n: " ON DELETE SET NULL" }[k.del] ?? ""} DEFERRABLE INITIALLY DEFERRED`);
  }
  ddl.push(`CREATE TABLE ${Q(n)} (\n${body.join(",\n")}\n);`);
}
const skipped = [];
for (const i of idx) {
  if (!i.cols.every(Boolean)) { skipped.push(i.nm); continue; }
  const pred = i.pred?.replace(/::(?:\w+\.)?"?[\w ]+"?(\[\])?/g, "").replace(/= ANY \(+ARRAY\[(.*?)\]\)+/g, "IN ($1))").replace(/\bfalse\b/g, "0").replace(/\btrue\b/g, "1");
  ddl.push(`CREATE ${i.uq ? "UNIQUE " : ""}INDEX ${Q(i.nm)} ON ${Q(nameOf(i.s, i.t))} (${i.cols.map(Q).join(", ")})${pred ? ` WHERE ${pred}` : ""};`);
}
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, "tsc.sqlite");
fs.rmSync(file, { force: true });
const db = new DatabaseSync(file);
for (const s of ddl) try { db.exec(s); } catch (e) { console.log("DDL FAIL", e.message, s.slice(0, 300)); process.exitCode = 1; }

// Data: tables are batched by size into a few queries (the API allows ~60 requests a minute).
// Each batch is one statement, so its tables come from one consistent snapshot.
const sizes = new Map((await q(`select n.nspname s, c.relname t, pg_table_size(c.oid)::int b from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and ${scope}`)).map((r) => [nameOf(r.s, r.t), r.b]));
const batches = [];
for (const n of [...tables.keys()].sort((x, y) => sizes.get(y) - sizes.get(x))) {
  const fit = batches.find((x) => x.b + sizes.get(n) < 3e6 && x.n.length < 40);
  if (fit) { fit.n.push(n); fit.b += sizes.get(n); } else batches.push({ n: [n], b: sizes.get(n) });
}
const src = new Map();
await Promise.all(Array.from({ length: 3 }, async () => {
  for (let x; (x = batches.shift()); ) {
    const res = await q(x.n.map((n) => `select '${n}' n, (select coalesce(json_agg(to_jsonb(x)), '[]') from ${Q(tables.get(n).s)}.${Q(tables.get(n).t)} x) r`).join(" union all "));
    for (const { n, r } of res) src.set(n, r.map((row) => tables.get(n).cols.map((c) => conv(c.k, row[c.c]))));
  }
}));
db.exec("PRAGMA foreign_keys = OFF; BEGIN");
const lit = (v) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`);
let big = 0, sqlFile = [];
for (const [n, t] of tables) {
  const st = db.prepare(`INSERT INTO ${Q(n)} VALUES (${t.cols.map(() => "?").join(",")})`);
  for (const r of src.get(n)) {
    st.run(...r);
    const s = `INSERT INTO ${Q(n)} VALUES (${r.map(lit).join(",")});`;
    if (Buffer.byteLength(s) <= 95000) { sqlFile.push(s); continue; }
    // D1 caps a statement at 100 KB: insert long texts empty, then append them in pieces (row found by its id).
    big++;
    const idAt = t.cols.findIndex((c) => c.c === "id");
    if (idAt < 0) throw new Error(`${n}: oversized row without id`);
    const long = r.map((v) => typeof v === "string" && v.length > 5000);
    sqlFile.push(`INSERT INTO ${Q(n)} VALUES (${r.map((v, i) => (long[i] ? "''" : lit(v))).join(",")});`);
    r.forEach((v, i) => {
      if (!long[i]) return;
      const ch = [...v];
      for (let o = 0; o < ch.length; o += 15000) sqlFile.push(`UPDATE ${Q(n)} SET ${Q(t.cols[i].c)} = ${Q(t.cols[i].c)} || ${lit(ch.slice(o, o + 15000).join(""))} WHERE "id" = ${lit(r[idAt])};`);
    });
  }
}
db.exec("COMMIT");
fs.writeFileSync(path.join(OUT, "schema.sql"), ddl.join("\n") + "\n");
fs.writeFileSync(path.join(OUT, "data.sql"), "PRAGMA defer_foreign_keys = on;\n" + sqlFile.join("\n") + "\n");

// Verify: per-table count and content hash, source vs SQLite; then referential integrity.
const hash = (rows) => crypto.createHash("sha256").update(rows.map((r) => JSON.stringify(r)).sort().join("\n")).digest("hex");
let bad = 0, total = 0;
for (const [n, t] of tables) {
  const got = db.prepare(`SELECT * FROM ${Q(n)}`).all().map((r) => t.cols.map((c) => r[c.c]));
  total += got.length;
  if (got.length !== src.get(n).length || hash(got) !== hash(src.get(n))) { bad++; console.log("MISMATCH", n, src.get(n).length, got.length); }
}
const fk = db.prepare("PRAGMA foreign_key_check").all();
console.log(JSON.stringify({ tables: tables.size, rows: total, mismatched_tables: bad, fk_violations: fk.length, over_100KB_statements: big, skipped_expression_indexes: skipped, sqlite_MB: +(fs.statSync(file).size / 1e6).toFixed(1), users: src.get("auth_users").length }, null, 1));
if (fk.length) console.log([...new Set(fk.map((f) => `${f.table}->${f.parent}`))]);
