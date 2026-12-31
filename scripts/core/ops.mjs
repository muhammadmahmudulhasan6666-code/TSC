// Operations on the live data (workers/core), run from this PC with OPS_KEY from .env.local.
//   node scripts/core/ops.mjs stats <main|test>
//   node scripts/core/ops.mjs load  <main|test> [sqlite]   replaces everything from an export (refused once live)
//   node scripts/core/ops.mjs add   <main|test> [sqlite]   only rows that are not there yet
//   node scripts/core/ops.mjs verify <main|test> [sqlite]  every exported row must be there, unchanged
//   node scripts/core/ops.mjs dump  <main|test>            full copy into data-backup/
//   node scripts/core/ops.mjs live  main                   from now on a full load is impossible
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { TABLES } from "../../workers/core/schema.ts";
import { execFileSync } from "node:child_process";
import { newest, ROOT, SEQ } from "../../workers/core/test/load.mjs";

const [op, name, file = newest()] = process.argv.slice(2);
const key = fs.readFileSync(".env.local", "utf8").match(/^OPS_KEY=(\S+)/m)[1];
const send = async (op, body) => {
  const r = await fetch(`https://tsc-core.mahmudulhasan2002177.workers.dev/ops/${op}?name=${name}`, { method: "POST", headers: { "x-ops-key": key, "content-type": "application/json" }, body: JSON.stringify(body ?? {}) });
  const t = await r.text();
  if (!r.ok) throw new Error(`${op}: ${r.status} ${t.slice(0, 400)}`);
  return JSON.parse(t);
};
const read = () => {
  const src = new DatabaseSync(file, { readOnly: true }), out = {};
  for (const [t, cols] of Object.entries(TABLES)) {
    const s = src.prepare(`SELECT ${cols.map((c) => `"${c}"`).join(", ")} FROM "${t}"`);
    s.setReturnArrays(true);
    out[t] = { cols, rows: s.all() };
  }
  return out;
};
const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);

if (op === "stats" || op === "live") console.log(await send(op));
if (op === "load" || op === "add") {
  const data = read();
  if (op === "load") {
    // Continue the TSC ID and code numbering exactly where Supabase stands.
    const now = JSON.parse(execFileSync("node", ["scripts/sql.mjs", "ijfjncsdkhnqpjdgjupo", "-e", "select sequencename n, coalesce(last_value, 0)::int v from pg_sequences where schemaname = 'public'"]).toString());
    const at = Object.fromEntries(now.map((s) => [s.n, s.v])), missing = Object.keys(SEQ).filter((k) => !(k in at));
    if (missing.length) throw new Error(`no such counter: ${missing}`);
    data._seq = { cols: ["name", "value"], rows: Object.keys(SEQ).map((k) => [k, Math.max(at[k], SEQ[k])]) };
    console.log("counters", Object.fromEntries(data._seq.rows));
  }
  const done = await send(op, data);
  console.log(file, "→", name, total(done), "rows", op === "add" ? Object.fromEntries(Object.entries(done).filter(([, n]) => n)) : "");
}
if (op === "dump") {
  const f = `${ROOT}/core-${name}-${new Date().toISOString().slice(0, 16).replace(":", "")}.json`;
  fs.writeFileSync(f, JSON.stringify(await send("dump")));
  console.log(f, fs.statSync(f).size);
}
if (op === "verify") {
  const there = await send("dump"), here = read();
  let rows = 0, bad = 0;
  for (const [t, { cols, rows: mine }] of Object.entries(here)) {
    const at = cols.map((c) => there[t].cols.indexOf(c)), have = new Map();
    for (const r of there[t].rows) { const k = JSON.stringify(at.map((i) => r[i])); have.set(k, (have.get(k) ?? 0) + 1); }
    for (const r of mine) {
      const k = JSON.stringify(r), n = have.get(k) ?? 0;
      rows++;
      if (!n) bad++ < 5 && console.log("missing or changed:", t, String(r[0]).slice(0, 40));
      else have.set(k, n - 1);
    }
  }
  console.log(`${rows} rows checked, ${bad} missing or changed`);
  process.exitCode = bad ? 1 : 0;
}
