// Puts a prepared exam (images + list.json, kept outside git) on the live site, privately. Adds to what an edition has; refused when a place (tier + number) is taken.
//   node scripts/core/exam.mjs <main|test> <edition> <folder> [rows]   (rows: the images are there already)
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
const [name, edition, dir] = process.argv.slice(2), run = promisify(execFile);
const key = fs.readFileSync(".env.local", "utf8").match(/^OPS_KEY=(\S+)/m)[1];
const ops = async (op, body = {}) => {
  const r = await fetch(`https://tsc-core.mahmudulhasan2002177.workers.dev/ops/${op}?name=${name}`, { method: "POST", headers: { "x-ops-key": key, "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${op}: ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.json();
};
const list = JSON.parse(fs.readFileSync(path.join(dir, "list.json"), "utf8")), old = (await ops("dump")).ms_questions;
const at = (r, c) => r[old.cols.indexOf(c)], have = new Set(old.rows.filter((r) => at(r, "edition") === edition).map((r) => `${at(r, "tier")} ${at(r, "sort_order")}`));
const clash = list.filter((q) => have.has(`${q.tier} ${q.n}`));
if (clash.length) throw new Error(`${clash.length} of these places already hold a question; nothing was added`);
const put = (q) => run(process.execPath, ["node_modules/wrangler/bin/wrangler.js", "r2", "object", "put", `tsc-private/${q.key}`, "--file", path.join(dir, q.file), "--content-type", "image/webp", "--cache-control", "private, no-store", "--remote"]);
if (process.argv[5] !== "rows") for (let i = 0; i < list.length; i += 6) await Promise.all(list.slice(i, i + 6).map(put));
const cols = ["id", "edition", "tier", "image_key", "correct_answer", "num_options", "sort_order", "created_at"];
console.log(await ops("add", { ms_questions: { cols, rows: list.map((q) => [crypto.randomUUID(), edition, q.tier, q.key, q.answer, 5, q.n, new Date().toISOString()]) } }));
