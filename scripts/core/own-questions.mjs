// Sends our own questions to the core, where they wait for Mahmud's yes or no (/admin/league). Only adds new ones.
//   node scripts/core/own-questions.mjs <main|test> <file.txt>      one question a line:
//   subject|topic|question|right|wrong|wrong|wrong|explanation      (texts stay outside this repository)
import crypto from "node:crypto";
import fs from "node:fs";
import { SUBJECTS } from "../../workers/core/league.ts";

const [name, file] = process.argv.slice(2), now = new Date().toISOString();
const key = fs.readFileSync(".env.local", "utf8").match(/^OPS_KEY=(\S+)/m)[1];
const seen = new Set();
const rows = fs.readFileSync(file, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("# ")).map((l, n) => {
  const p = l.split("|").map((x) => x.trim()), [subject, topic, q, right, ...rest] = p;
  const wrong = rest.slice(0, 3), explain = rest[3];
  if (p.length !== 8 || !SUBJECTS.includes(subject) || p.some((x) => !x) || new Set([right, ...wrong]).size !== 4) throw new Error(`line ${n + 1}: ${l.slice(0, 80)}`);
  const h = crypto.createHash("sha256").update(`${subject}|${q}|${right}`).digest("hex"), id = h.slice(0, 24);
  if (seen.has(id)) throw new Error(`twice: ${q}`);
  seen.add(id);
  const options = [right, ...wrong].map((o, i) => [crypto.createHash("sha256").update(h + i).digest("hex"), o]).sort().map((x) => x[1]);
  return [id, subject, topic, q, JSON.stringify(options), options.indexOf(right), explain, null, null, 0, 0, "pending", now];
});
const r = await fetch(`https://tsc-core.mahmudulhasan2002177.workers.dev/ops/add?name=${name}`, {
  method: "POST", headers: { "x-ops-key": key, "content-type": "application/json" },
  body: JSON.stringify({ quiz_questions: { cols: ["id", "subject", "topic", "q", "options", "answer", "explain", "level", "year", "is_active", "reports", "review", "created_at"], rows } }),
});
console.log(name, rows.length, "sent", r.status, (await r.text()).slice(0, 300), "right answers at", [0, 1, 2, 3].map((k) => rows.filter((x) => x[5] === k).length).join("/"));
