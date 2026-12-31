// Reads a question file (one question a line, see own-questions.mjs) into rows of quiz_questions, all waiting for approval.
import crypto from "node:crypto";
import fs from "node:fs";
import { BANK } from "../../workers/core/subjects.ts";

export const COLS = ["id", "subject", "topic", "q", "options", "answer", "explain", "level", "year", "is_active", "reports", "review", "created_at"];
export function readQuestions(file, now = new Date().toISOString()) {
  const seen = new Set();
  return fs.readFileSync(file, "utf8").split(/\r?\n/).filter((l) => l && !l.startsWith("# ")).map((l, n) => {
    const p = l.split("|").map((x) => x.trim()), [subject, topic, q, right, ...rest] = p;
    const wrong = rest.slice(0, 3), explain = rest[3];
    if (p.length !== 8 || !BANK.includes(subject) || p.some((x) => !x) || new Set([right, ...wrong]).size !== 4) throw new Error(`line ${n + 1}: ${l.slice(0, 80)}`);
    const h = crypto.createHash("sha256").update(`${subject}|${q}|${right}`).digest("hex"), id = h.slice(0, 24);
    if (seen.has(id)) throw new Error(`twice: ${q}`);
    seen.add(id);
    const options = [right, ...wrong].map((o, i) => [crypto.createHash("sha256").update(h + i).digest("hex"), o]).sort().map((x) => x[1]);
    return [id, subject, topic, q, JSON.stringify(options), options.indexOf(right), explain, null, null, 0, 0, "pending", now];
  });
}
