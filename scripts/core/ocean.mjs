// Puts the workshop's questions (scripts/questions/ocean) into a copy or into the live bank, a part at a time.
//   node scripts/core/ocean.mjs local <dump.json> <out.json>     into a copy on this computer
//   node scripts/core/ocean.mjs main|test <from> <count>         into the server; about 4 row writes a question, 100,000 a day in all
// Each one was worked out twice by the workshop and its formulas set by KaTeX, so it goes in as checked.
import crypto from "node:crypto";
import fs from "node:fs";
import katex from "katex";
import "katex/contrib/mhchem";
import { COLS } from "./question-file.mjs";
import { BANK } from "../../workers/core/subjects.ts";

const DIR = "C:/TSC Local/question-bank/ocean", hash = (s) => crypto.createHash("sha256").update(s).digest("hex"), LEVEL = { ssc: "E", hsc: "M" }, START = Date.parse("2027-01-02T00:00:00Z");
/** Small topics go under the chapter of the textbook they belong to, so that an exam of ten is never one pattern ten times. */
const CHAPTER = {
  physics: { "গতি": "গতিবিদ্যা", "পড়ন্ত বস্তু": "গতিবিদ্যা", "প্রক্ষেপক": "গতিবিদ্যা", "নিউটনের গতিসূত্র": "নিউটনীয় বলবিদ্যা", "ঘর্ষণ": "নিউটনীয় বলবিদ্যা", "ভরবেগ": "নিউটনীয় বলবিদ্যা", "ঘূর্ণন গতি": "বৃত্তাকার ও ঘূর্ণন গতি", "বৃত্তাকার গতি": "বৃত্তাকার ও ঘূর্ণন গতি", "সরল ছন্দিত গতি": "পর্যাবৃত্ত গতি", "সরল দোলক": "পর্যাবৃত্ত গতি", "স্থিতিস্থাপকতা": "পদার্থের গাঠনিক ধর্ম", "পৃষ্ঠটান": "পদার্থের গাঠনিক ধর্ম", "গ্যাসের সূত্র": "আদর্শ গ্যাস ও গতিতত্ত্ব", "গ্যাসের গতিতত্ত্ব": "আদর্শ গ্যাস ও গতিতত্ত্ব", "তাপ": "তাপগতিবিদ্যা", "তরঙ্গ": "তরঙ্গ ও শব্দ", "শব্দ": "তরঙ্গ ও শব্দ", "চৌম্বক ক্ষেত্র": "চৌম্বক ক্ষেত্র ও পরিবর্তী প্রবাহ", "তড়িৎচুম্বকীয় আবেশ": "চৌম্বক ক্ষেত্র ও পরিবর্তী প্রবাহ", "পরিবর্তী প্রবাহ": "চৌম্বক ক্ষেত্র ও পরিবর্তী প্রবাহ", "আলোর প্রতিসরণ": "আলোকবিজ্ঞান", "আলোর ব্যতিচার": "আলোকবিজ্ঞান", "আপেক্ষিকতা": "আধুনিক পদার্থবিজ্ঞান", "পরমাণুর গঠন": "আধুনিক পদার্থবিজ্ঞান", "তেজস্ক্রিয়তা": "পরমাণু ও নিউক্লিয়ার পদার্থবিজ্ঞান", "নিউক্লিয়ার পদার্থবিজ্ঞান": "পরমাণু ও নিউক্লিয়ার পদার্থবিজ্ঞান" },
  chemistry: { "রাসায়নিক সাম্যাবস্থা": "সাম্যাবস্থা ও গতিবিদ্যা", "রাসায়নিক গতিবিদ্যা": "সাম্যাবস্থা ও গতিবিদ্যা", "দ্রবণ": "পরিমাণগত রসায়ন", "জারণ-বিজারণ": "তড়িৎরসায়ন ও জারণ-বিজারণ", "তড়িৎরসায়ন": "তড়িৎরসায়ন ও জারণ-বিজারণ", "রাসায়নিক বন্ধন": "পরমাণুর গঠন ও বন্ধন", "পরমাণুর গঠন": "পরমাণুর গঠন ও বন্ধন" },
  accounting: { "হিসাব সমীকরণ": "হিসাববিজ্ঞানের অঙ্ক", "লাভ-ক্ষতি হিসাব": "হিসাববিজ্ঞানের অঙ্ক", "অনুপাত বিশ্লেষণ": "হিসাববিজ্ঞানের অঙ্ক", "অবচয়": "হিসাববিজ্ঞানের অঙ্ক" },
  finance: { "ব্রেক-ইভেন বিশ্লেষণ": "ফিন্যান্সের অঙ্ক", "মূলধন বাজেটিং": "ফিন্যান্সের অঙ্ক", "শেয়ার ও বন্ড": "ফিন্যান্সের অঙ্ক" },
  economics: { "ভারসাম্য": "অর্থনীতির অঙ্ক", "চাহিদা": "অর্থনীতির অঙ্ক", "জাতীয় আয়": "অর্থনীতির অঙ্ক" },
  biology: { "কোষ ও কোষ বিভাজন": "জিনতত্ত্বের অঙ্ক", "জিনতত্ত্ব ও বিবর্তন": "জিনতত্ত্বের অঙ্ক", "বংশগতি": "জিনতত্ত্বের অঙ্ক" },
  ict: { "নেটওয়ার্ক": "সংখ্যা পদ্ধতি ও নেটওয়ার্কের অঙ্ক", "সংখ্যা পদ্ধতি": "সংখ্যা পদ্ধতি ও নেটওয়ার্কের অঙ্ক" },
  math: { "সূচক": "সূচক ও লগারিদম", "লগারিদম": "সূচক ও লগারিদম", "বিপরীত ত্রিকোণমিতি": "ত্রিকোণমিতি", "জ্যামিতি": "পাটিগণিত ও পরিমিতি", "লাভ-ক্ষতি": "পাটিগণিত ও পরিমিতি", "কাজ ও সময়": "পাটিগণিত ও পরিমিতি" },
};
/** Real medical, dental and AFMC admission questions: the text comes from BanglaMedQA (CC BY-SA 4.0, credited on /credits); each answer was checked and each solution written by TSC. */
function medical(seen) {
  const dir = "C:/TSC Local/question-bank/medical", list = JSON.parse(fs.readFileSync(`${dir}/list.json`, "utf8")), texts = new Set(), out = [];
  for (const f of ["a1", "a2", "a3", "a4"]) for (const l of fs.readFileSync(`${dir}/${f}.txt`, "utf8").trim().split(/\r?\n/)) {
    const [i, right, topic, explain, trick] = l.split("|"), x = list[+i], raw = ["A", "B", "C", "D"].map((k) => String(x[`options/${k}`]).trim()), q = x.question.trim(), key = q.replace(/[\s?।:'-]/g, ""), m = /^(MAT|DAT|AFMC) \d\d(\d\d)- ?\d\d(\d\d)$/.exec(x.exam_name);
    if (!trick || !m || !"ABCD".includes(right) || new Set(raw).size !== 4) throw new Error(`medical ${i}`);
    if (texts.has(key)) continue;
    texts.add(key);
    const h = hash(`medical|${m[0]}|${q}`), id = h.slice(0, 24), options = raw.map((o, n) => [hash(h + n), o]).sort().map((o) => o[1]);
    seen.add(id);
    out.push([id, "biology", topic, q, JSON.stringify(options), options.indexOf(raw["ABCD".indexOf(right)]), `${explain} MMH Trick: ${trick}`, "M", `${m[1]} ${m[2]}-${m[3]}`, 1, 0, "ok", new Date(START - 1e6 + out.length).toISOString(), "ok"]);
  }
  return out;
}
/** SSC and HSC board papers, typed in from the printed papers; answers worked out again, solutions and tricks by TSC. Questions that need their figure or whose answer is in doubt were left out.
 *  A line "#SSC Dhaka 2019|physics|E" opens a paper; then topic|question|right|wrong|wrong|wrong|solution|trick. "#own|biology|M" opens questions of our own, in C:/TSC Local/question-bank/own. */
function board(seen, dir = "C:/TSC Local/question-bank/board") {
  const out = [], papers = {};
  let year, subject, level;
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith(".txt")).sort()) for (const l of fs.readFileSync(`${dir}/${f}`, "utf8").trim().split(/\r?\n/)) {
    if (l[0] === "#") { [year, subject, level] = l.slice(1).split("|"); continue; }
    const p = l.split("|").map((v) => v.trim()), [topic, q, ...raw] = p, [explain, trick] = raw.splice(4);
    if (p.length !== 8 || p.some((v) => !v) || new Set(raw).size !== 4 || !BANK.includes(subject) || !/^(own|(SSC|HSC) [A-Z][a-z]+ \d{4}|([A-Za-z]+-[A-Z]|Agri) \d\d-\d\d)$/.test(year)) throw new Error(`board ${f}: ${l.slice(0, 120)}`);
    for (const t of p) { if ((t.match(/\$/g)?.length ?? 0) % 2) throw new Error(`open formula: ${t}`); for (const m of t.matchAll(/\$([^$]+)\$/g)) katex.renderToString(m[1], { throwOnError: true, strict: "ignore" }); }
    const h = hash(`${year}|${subject}|${q}`), id = h.slice(0, 24), options = raw.map((o, n) => [hash(h + n), o]).sort().map((o) => o[1]);
    if (seen.has(id)) throw new Error(`twice: ${q}`);
    seen.add(id);
    papers[`${year} ${subject}`] = (papers[`${year} ${subject}`] ?? 0) + 1;
    out.push([id, subject, topic, q, JSON.stringify(options), options.indexOf(raw[0]), `${explain} MMH Trick: ${trick}`, level, year === "own" ? null : year, 1, 0, "ok", new Date(START - (year === "own" ? 3e6 : 2e6) + out.length).toISOString(), "ok"]);
  }
  console.log("board papers:", papers);
  return out;
}
export function rows() {
  let all = fs.readdirSync(DIR).filter((f) => f.endsWith(".jsonl")).sort().flatMap((f) => fs.readFileSync(`${DIR}/${f}`, "utf8").trim().split("\n").map((l) => JSON.parse(l)));
  const group = (f) => all.reduce((m, x) => m.set(f(x), [...(m.get(f(x)) ?? []), x]), new Map()), topic = (x) => `${x.subject}|${x.topic}`, kind = (x) => `${topic(x)}|${x.kind}`;
  for (const x of all) x.topic = CHAPTER[x.subject]?.[x.topic] ?? x.topic;
  // A chapter with one or two patterns gets few questions; elsewhere no pattern may fill more than a third of it.
  for (const list of group(topic).values()) {
    const kinds = [...new Set(list.map((x) => x.kind))], cap = (k) => list.filter((x) => x.kind === k && !x.out);
    if (kinds.length < 3) for (const k of kinds) cap(k).slice(10).forEach((x) => (x.out = true));
    else for (let n = Infinity; ; ) {
      const sizes = kinds.map((k) => cap(k).length), sum = sizes.reduce((p, q) => p + q, 0), top = Math.max(...sizes);
      if (top * 3 <= sum * 1.25 || top >= n) break;
      n = top;
      cap(kinds[sizes.indexOf(top)]).slice(Math.max(1, top - 3)).forEach((x) => (x.out = true));
      n = Infinity;
    }
  }
  all = all.filter((x) => !x.out);
  // Every pattern is spread evenly over the exams of its chapter.
  for (const list of group(kind).values()) list.forEach((x, i) => (x.at = (i + (parseInt(hash(x.kind).slice(0, 4), 16) % 100) / 100) / list.length));
  all.sort((p, q) => p.at - q.at || hash(p.kind).localeCompare(hash(q.kind)));
  const seen = new Set();
  const out = all.map((x, n) => {
    const h = hash(`${x.subject}|${x.q}|${x.options[0]}`), id = h.slice(0, 24), options = x.options.map((o, i) => [hash(h + i), o]).sort().map((o) => o[1]);
    if (!BANK.includes(x.subject) || seen.has(id) || new Set(options).size !== 4) throw new Error(`bad: ${x.q}`);
    seen.add(id);
    for (const t of [x.q, x.explain, ...options]) for (const m of t.matchAll(/\$([^$]+)\$/g)) katex.renderToString(m[1], { throwOnError: true, strict: "ignore" });
    return [id, x.subject, x.topic, x.q, JSON.stringify(options), options.indexOf(x.options[0]), x.explain, LEVEL[x.level], null, 1, 0, "ok", new Date(START + n).toISOString(), "ok"];
  });
  return [...board(seen), ...board(seen, "C:/TSC Local/question-bank/own"), ...medical(seen), ...out];
}
const cols = [...COLS, "checked"], [to, a, b] = process.argv.slice(2), list = rows();
if (to === "local") {
  const d = JSON.parse(fs.readFileSync(a, "utf8")), t = d.quiz_questions ?? Object.values(d).find((v) => v?.quiz_questions)?.quiz_questions, have = new Set(t.rows.map((r) => r[t.cols.indexOf("id")]));
  const add = list.filter((r) => !have.has(r[0]));
  for (const r of add) t.rows.push(t.cols.map((c) => { const i = cols.indexOf(c); return i < 0 ? null : r[i]; }));
  fs.writeFileSync(b, JSON.stringify(d));
  console.log("local", add.length, "added,", t.rows.length, "in all");
} else if (to) {
  const part = list.slice(+a, +a + +b), key = fs.readFileSync(".env.local", "utf8").match(/^OPS_KEY=(\S+)/m)[1];
  for (let i = 0; i < part.length; i += 500) {
    const r = await fetch(`https://tsc-core.mahmudulhasan2002177.workers.dev/ops/add?name=${to}`, { method: "POST", headers: { "x-ops-key": key, "content-type": "application/json" }, body: JSON.stringify({ quiz_questions: { cols, rows: part.slice(i, i + 500) } }) });
    console.log(to, +a + i, r.status, (await r.text()).slice(0, 200));
    if (!r.ok) process.exit(1);
  }
}
