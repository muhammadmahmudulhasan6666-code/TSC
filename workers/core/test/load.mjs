// Test helper: an in-memory core filled with the newest export (scripts/d1/export.mjs).
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { Db } from "../db.ts";
import { TABLES } from "../schema.ts";

export const ROOT = "C:/TSC Local/data-backup";
export const newest = () => path.join(ROOT, fs.readdirSync(ROOT).filter((d) => /^d1-/.test(d) && fs.existsSync(path.join(ROOT, d, "tsc.sqlite"))).sort().at(-1), "tsc.sqlite");
export const SEQ = { tuition_post_code_seq: 8, student_tsc_id_seq: 191, teacher_tsc_id_seq: 180, note_code_seq: 14, trial_code_seq: 0 };
export function openCore(file = newest()) {
  const raw = new DatabaseSync(":memory:"), cache = new Map();
  raw.exec("PRAGMA foreign_keys = ON");
  const sql = {
    exec(q, p) {
      let s = cache.get(q);
      if (!s) cache.set(q, (s = raw.prepare(q)));
      return s.all(...p).map((r) => ({ ...r }));
    },
  };
  const db = new Db(sql);
  db.migrate();
  raw.exec(`ATTACH '${file.replace(/\\/g, "/")}' AS src`);
  raw.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
  for (const [t, cols] of Object.entries(TABLES)) {
    const c = cols.map((x) => `"${x}"`).join(", ");
    raw.exec(`INSERT INTO main."${t}" (${c}) SELECT ${c} FROM src."${t}"`);
  }
  for (const [k, v] of Object.entries(SEQ)) raw.exec(`INSERT INTO _seq VALUES ('${k}', ${v})`);
  raw.exec("COMMIT; DETACH src");
  const tx = (uid, f) => {
    db.now = new Date(tx.at ?? Date.now()).toISOString();
    db.events = [];
    raw.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
    try { const r = f({ db, uid }); raw.exec("COMMIT"); return r; } catch (e) { raw.exec("ROLLBACK"); throw e; }
  };
  return { raw, db, tx };
}
