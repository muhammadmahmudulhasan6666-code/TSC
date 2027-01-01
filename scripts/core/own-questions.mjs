// Sends our own questions to the core, where they wait for Mahmud's yes or no (/admin/league). Only adds new ones.
//   node scripts/core/own-questions.mjs <main|test> <file.txt>      one question a line:
//   subject|topic|question|right|wrong|wrong|wrong|explanation      (texts stay outside this repository)
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import { COLS, readQuestions } from "./question-file.mjs";

const [name, file] = process.argv.slice(2);
const key = fs.readFileSync(".env.local", "utf8").match(/^OPS_KEY=(\S+)/m)[1];
// Mahmud, 1 January 2027: nothing goes on TSC unchecked. Every sum is worked out again with SymPy first.
if (spawnSync("python", ["scripts/questions/check.py", file], { stdio: "inherit", env: { ...process.env, PYTHONIOENCODING: "utf-8" } }).status !== 0) {
  console.error("Not sent: correct the questions above first.");
  process.exit(1);
}
const rows = readQuestions(file);
const r = await fetch(`https://tsc-core.mahmudulhasan2002177.workers.dev/ops/add?name=${name}`, {
  method: "POST", headers: { "x-ops-key": key, "content-type": "application/json" },
  body: JSON.stringify({ quiz_questions: { cols: COLS, rows } }),
});
console.log(name, rows.length, "sent", r.status, (await r.text()).slice(0, 300), "right answers at", [0, 1, 2, 3].map((k) => rows.filter((x) => x[5] === k).length).join("/"));
