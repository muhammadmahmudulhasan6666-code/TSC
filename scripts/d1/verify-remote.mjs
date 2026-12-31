// Downloads the live D1 database and compares every table with the local verified export (count + content hash).
// Usage: node scripts/d1/verify-remote.mjs   (the download is deleted afterwards: it holds personal data)
import { execSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
const root = "C:/TSC Local/data-backup";
const dir = path.join(root, fs.readdirSync(root).filter((d) => /^d1-/.test(d)).sort().at(-1));
const file = path.join(dir, "remote.sql");
execSync(`npx wrangler d1 export tsc-db --remote --output "${file}"`, { stdio: "pipe" });
const B = new DatabaseSync(":memory:");
B.exec("PRAGMA foreign_keys = OFF;");
B.exec(fs.readFileSync(file, "utf8"));
fs.rmSync(file);
const A = new DatabaseSync(path.join(dir, "tsc.sqlite"), { readOnly: true });
const tables = A.prepare("select name from sqlite_master where type = 'table'").all().map((r) => r.name);
const read = (db, t) => db.prepare(`SELECT * FROM "${t}"`).all().map((r) => JSON.stringify(r)).sort();
const hash = (rows) => crypto.createHash("sha256").update(rows.join("\n")).digest("hex");
let rows = 0;
const bad = [];
for (const t of tables) {
  const a = read(A, t), b = read(B, t);
  rows += b.length;
  if (a.length !== b.length || hash(a) !== hash(b)) bad.push(`${t} ${a.length}/${b.length}`);
}
const n = (db, type) => db.prepare("select count(*) c from sqlite_master where type = ? and name not like 'sqlite_%' and name not like '_cf_%'").get(type).c;
console.log({ tables: tables.length, rows, different: bad, fk_violations: B.prepare("PRAGMA foreign_key_check").all().length, tables_local_remote: [n(A, "table"), n(B, "table")], indexes_local_remote: [n(A, "index"), n(B, "index")] });
