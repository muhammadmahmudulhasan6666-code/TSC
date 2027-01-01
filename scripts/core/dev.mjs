// The whole API on http://localhost:8799 from a backup file, kept in memory: for building and testing without touching Cloudflare.
//   node scripts/core/dev.mjs [backup.json]      then: npm run dev:local
// Nothing leaves this computer: no mail, no push, no AI. Sign in as anyone with POST /api/dev/login {"tsc_id":"T119"} (or {"role":"super_admin"}).
import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { JOBS, call, openSession, signUp, sessionUser, whoAmI } from "../../workers/core/app.ts";
import { Db } from "../../workers/core/db.ts";
import { talkDone, talkTake } from "../../workers/core/talk.ts";
import { access, needsCode, setTwoStep, signOut } from "../../workers/core/access.ts";
import { buildTests } from "../../workers/core/mcq.ts";
import { COLS, readQuestions } from "./question-file.mjs";
import { moreBegin, moreEnd, solveBegin, solveEnd, solveLook } from "../../workers/core/solve.ts";
import { more, solve } from "../../workers/core/solver.ts";
import { noEmoji } from "../../workers/core/plain.ts";

const ROOT = "C:/TSC Local/data-backup", FILES = path.join(os.tmpdir(), "tsc-dev-files");
const file = process.argv[2] ?? path.join(ROOT, fs.readdirSync(ROOT).filter((f) => f.startsWith("core-main-")).sort().at(-1));
const raw = new DatabaseSync(":memory:"), cache = new Map();
const db = new Db({ exec(q, p) { let s = cache.get(q); if (!s) cache.set(q, (s = raw.prepare(q))); return s.all(...p).map((r) => ({ ...r })); } });
// First only as far as the backup's own shape, then the rows, then the steps it has not had: the same order as on Cloudflare.
const DUMP = JSON.parse(fs.readFileSync(file, "utf8")), names = (t) => raw.prepare(`PRAGMA table_info("${t}")`).all().map((c) => c.name);
for (let n = 1; n < 99; n++) { db.migrate(n); if (Object.entries(DUMP).every(([t, { cols }]) => cols.every((c) => names(t).includes(c)))) break; }
raw.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
for (const [t, { cols, rows }] of Object.entries(DUMP)) {
  const has = new Set(raw.prepare(`PRAGMA table_info("${t}")`).all().map((c) => c.name)), keep = cols.map((c, i) => [c, i]).filter(([c]) => has.has(c));
  if (!keep.length) continue;
  const q = raw.prepare(`INSERT OR REPLACE INTO "${t}" (${keep.map(([c]) => `"${c}"`)}) VALUES (${keep.map(() => "?")})`);
  for (const r of rows) q.run(...keep.map(([, i]) => r[i]));
}
raw.exec("COMMIT");
db.migrate();
raw.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
// Question files not sent to Cloudflare yet: open here at once, so their pages can be seen.
const QF = path.join(ROOT, "questions");
for (const f of fs.existsSync(QF) ? fs.readdirSync(QF) : [])
  for (const r of readQuestions(path.join(QF, f))) raw.prepare(`INSERT OR IGNORE INTO quiz_questions (${COLS}) VALUES (${COLS.map(() => "?")})`).run(...r.map((v, i) => (COLS[i] === "is_active" ? 1 : COLS[i] === "review" ? "ok" : v)));
const MCQ = path.join(ROOT, "mcq-import.json");
if (fs.existsSync(MCQ))
  for (const [t, { cols, rows }] of Object.entries(JSON.parse(fs.readFileSync(MCQ, "utf8")))) { const q = raw.prepare(`INSERT OR IGNORE INTO ${t} (${cols}) VALUES (${cols.map(() => "?")})`); for (const r of rows) q.run(...r); }
raw.exec("COMMIT");
const waiting = new Map(); // logins that still need the code
let skew = 0; // /api/dev/jump moves this copy's clock, so a trial can be over and a Sprint can begin
const tx = (uid, f) => {
  db.now = new Date(Date.now() + skew).toISOString();
  db.events = [];
  raw.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
  try { const r = f({ db, uid }); raw.exec("COMMIT"); return r; } catch (e) { raw.exec("ROLLBACK"); throw e; }
};
for (const { subject } of raw.prepare("SELECT DISTINCT subject FROM quiz_questions WHERE is_active AND subject NOT IN (SELECT subject FROM mcq_tests)").all()) tx(null, (c) => buildTests(c, subject));
const hash = (t) => crypto.createHash("sha256").update(t).digest("hex");
const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf", "video/mp4": "mp4", "video/webm": "webm" };
const PRIVATE = new Set(["solve", "document", "ask", "payment", "note", "question", "course", "pages"]);
const FOLDER = { solve: "solve", avatar: "avatars", teaching: "teaching", video: "videos", community: "community", material: "materials", brand: "brand", document: "documents", ask: "documents", preview: "note-previews", payment: "payments", note: "notes", question: "mathsprint", pages: "reader", course: "courses" };

http.createServer({ keepAliveTimeout: 120_000 }, async (q, r) => {
  const url = new URL(q.url, "http://localhost"), send = (d, status = 200, h = {}) => { r.writeHead(status, { "content-type": "application/json", ...h }); r.end(noEmoji(JSON.stringify(d ?? null))); };
  const chunks = []; for await (const c of q) chunks.push(c);
  const body = Buffer.concat(chunks), json = () => { try { return JSON.parse(body.toString() || "{}"); } catch { return {}; } };
  const token = q.headers.cookie?.match(/tsc_session=([0-9a-f]{64})/)?.[1], me = token ? hash(token) : null;
  const as = (f) => tx(null, (c) => { c.uid = sessionUser(c, me); return f(c); });
  try {
    const p = url.pathname;
    if (p === "/api/dev/login") {
      const b = json(), id = tx(null, (c) => b.role ? c.db.val("SELECT user_id FROM user_roles WHERE role = ?", b.role) : c.db.val("SELECT user_id FROM teacher_profiles WHERE tsc_id = ?1 UNION SELECT user_id FROM student_profiles WHERE tsc_id = ?1", b.tsc_id));
      const t = crypto.randomBytes(32).toString("hex");
      tx(null, (c) => openSession(c, hash(t), id));
      return send({ ok: true }, 200, { "set-cookie": `tsc_session=${t}; Path=/; HttpOnly` });
    }
    if (p === "/api/dev/jump") return (skew = Date.parse(json().to) - Date.now()), send(true);
    if (p === "/api/auth/signup" || p === "/api/auth/login") {
      const b = json(), pass = `dev:${hash(String(b.password))}`, t = crypto.randomBytes(32).toString("hex"); // real passwords are hashed in functions/_lib; this copy has none
      const who = tx(null, (c) => p.endsWith("signup") ? signUp(c, b, pass) : c.db.val("SELECT id FROM auth_users WHERE lower(email) = lower(?) AND encrypted_password = ?", b.email, pass) ?? (() => { throw Object.assign(new Error("wrong"), { code: "invalid_credentials" }); })()), later = tx(null, (c) => needsCode(c, who));
      later ? waiting.set(hash(t), who) : tx(null, (c) => openSession(c, hash(t), who));
      return send(later ? { code: true } : true, 200, { "set-cookie": `tsc_session=${t}; Path=/; HttpOnly` });
    }
    if (p === "/api/note") {
      const d = as((c) => call(c, "note_download_info", { _code: url.searchParams.get("code") }));
      if (!d) return send({ error: "forbidden" }, 403);
      const f = path.join(FILES, d.key), blank = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 400]>>endobj\ntrailer<</Root 1 0 R>>";
      return r.writeHead(200, { "content-type": "application/pdf" }), r.end(fs.existsSync(f) ? fs.readFileSync(f) : blank);
    }
    if (p === "/api/page") { // the same gate as functions/api: only the reader itself
      const v = (k) => url.searchParams.get(k), dest = q.headers["sec-fetch-dest"];
      if ((dest && dest !== "empty") || q.headers["x-tsc-reader"] !== "1") return send({ error: "read this inside TSC" }, 403);
      const d = as((c) => call(c, "reader_page", { _doc: v("doc"), _n: Number(v("n")), _lease: v("lease"), _next: v("next") === "1" }));
      if (d.slow) return send({ code: "TS429" }, 429);
      return r.writeHead(200, { "content-type": "application/octet-stream", "x-place": d.place.join("."), "cache-control": "private, no-store" }), r.end(fs.readFileSync(path.join(FILES, d.key)).subarray(d.from, d.from + d.length));
    }
    if (p === "/api/dev/jobs") return JOBS.forEach(([, j]) => tx(null, j)), send(true);
    if (p === "/api/auth/me") return send(me ? as(whoAmI) : null);
    if (p === "/api/auth/devices") return send(as((c) => { const b = json(); if (!c.uid) throw Object.assign(new Error("login required"), { code: "TS401" }); if (typeof b.out === "string") signOut(c, me, b.out === "all" ? null : b.out); return access(c, me); }));
    // No mail here: the code is always 123456.
    if (p === "/api/auth/two-step" && !json().code) return send({ code: true });
    if (p === "/api/auth/two-step" || p === "/api/auth/code") {
      if (json().code !== "123456") return send({ code: "wrong_code" }, 400);
      if (p.endsWith("two-step")) return as((c) => setTwoStep(c, json().on === true)), send(true);
      tx(null, (c) => openSession(c, me, waiting.get(me)));
      return waiting.delete(me), send(true);
    }
    if (p === "/api/auth/reset-check") return send(false);
    if (p === "/api/auth/logout") return tx(null, (c) => c.db.del("sessions", { token_hash: me })), send(true, 200, { "set-cookie": "tsc_session=; Path=/; Max-Age=0" });
    const fn = p.match(/^\/api\/rpc\/([a-z_]+)$/)?.[1];
    if (fn) {
      const out = as((c) => call(c, fn, json()));
      if (out?.state !== "check") return send(out);
      tx(null, (c) => { const l = talkTake(c); talkDone(c, l, new Map()); }); // no model here: what the rules let pass is clean
      return send({ ...out, state: fn === "comment_post" ? "live" : "check" });
    }
    if (p === "/api/upload") {
      const kind = url.searchParams.get("kind"), uid = as((c) => c.uid), type = q.headers["content-type"], key = `${FOLDER[kind]}/${uid}/${crypto.randomUUID()}.${EXT[type] ?? "bin"}`;
      as((c) => call(c, "register_upload", { _key: key, _kind: kind, _mime: type, _size: body.length, _private: PRIVATE.has(kind) }));
      fs.mkdirSync(path.join(FILES, path.dirname(key)), { recursive: true });
      fs.writeFileSync(path.join(FILES, key), body);
      return send({ key, url: PRIVATE.has(kind) ? null : `https://media.tscmmh.bd/${key}` });
    }
    if (p === "/api/solve") {
      // No model here: one worked example stands in, and "unreadable" in the question gives the other ending.
      const b = json(), said = String(b.question ?? "");
      const run = async (m, { think }) => {
        await new Promise((k) => setTimeout(k, think ? 1200 : 300));
        if (m[0].content.startsWith("You read")) return JSON.stringify({ state: /unreadable/.test(said) ? "unreadable" : "ok", question: b.photo ? "একটি বস্তু $20\\,\\text{m/s}$ বেগে খাড়া উপরে ছোড়া হলো। সর্বোচ্চ উচ্চতা কত?" : said, subject: "physics", search: "" });
        if (!think) return "$v^2 = u^2 - 2gh$ সূত্রে সর্বোচ্চ বিন্দুতে $v = 0$, কারণ বস্তুটা ওই মুহূর্তে থেমে যায়।";
        return "## মূল ধারণা\nসর্বোচ্চ বিন্দুতে বেগ শূন্য, তাই $v^2 = u^2 - 2gh$ সূত্রটা সরাসরি কাজ করে।\n## সমাধান\nদেওয়া আছে $u = 20\\,\\text{m/s}$ আর $g = 9.8\\,\\text{m/s}^2$।\n$$0 = u^2 - 2gh$$\n$$h = \\frac{u^2}{2g} = \\frac{400}{19.6} = 20.4\\,\\text{m}$$\n## উত্তর\n$h \\approx 20.4\\,\\text{m}$\n## মনে রাখো\n$g = 10$ ধরলে উচ্চতা হয় $\\frac{u^2}{20}$।\nCHECK: 20^2/(2*9.8) = 20.41\nPLOT: 20*x-4.9*x^2 ; 0 ; 4.08";
      };
      if (b.id) { const m = as((c) => moreBegin(c, b.id, b.ask)), t = await more(m.solved, m.turns, m.ask, m.lang, run); return send(as((c) => moreEnd(c, b.id, m.ask, t))); }
      const a = as((c) => solveBegin(c, b)), out = await solve({ ...a, image: a.photo ? "data:," : null }, run, async (s, t) => tx(null, (c) => solveLook(c, s, t)), async () => []);
      return send(tx(null, (c) => solveEnd(c, a.id, out)));
    }
    if (p === "/api/video") {
      const v = (k) => url.searchParams.get(k), me2 = as((c) => c.uid);
      if (!v("key")) return as((c) => call(c, "course_upload_ok", { _size: Number(v("size")) })), send({ key: `courses/${me2}/${crypto.randomUUID()}.${EXT[v("type")] ?? "mp4"}`, id: "local", part: 16 << 20 });
      const to = path.join(FILES, v("key"));
      fs.mkdirSync(path.dirname(to), { recursive: true });
      if (q.method === "PUT") return fs.appendFileSync(to, body), send({ etag: "x" });
      if (v("stop")) return send(true);
      return as((c) => call(c, "register_upload", { _key: v("key"), _kind: "course", _mime: "video/mp4", _size: fs.statSync(to).size, _private: true })), send({ key: v("key") });
    }
    if (p === "/api/lesson") {
      const d = as((c) => call(c, "course_file", { _lesson: url.searchParams.get("id"), _next: url.searchParams.get("next") === "1" }));
      if (!d) return send({ error: "forbidden" }, 403);
      const f = path.join(FILES, d.key);
      if (d.kind === "pdf" && !d.own) return send({ error: "read this inside TSC" }, 403);
      if (!fs.existsSync(f)) return send({ error: "not found" }, 404);
      const size = fs.statSync(f).size, m = q.headers.range?.match(/bytes=(\d*)-(\d*)/), from = m ? Number(m[1] || 0) : 0, to = Math.min(m?.[2] ? Number(m[2]) : size - 1, from + (4 << 20) - 1, size - 1);
      r.writeHead(206, { "content-type": d.kind === "pdf" ? "application/pdf" : f.endsWith(".webm") ? "video/webm" : "video/mp4", "accept-ranges": "bytes", "content-length": to - from + 1, "content-range": `bytes ${from}-${to}/${size}` });
      return void fs.createReadStream(f, { start: from, end: to }).pipe(r);
    }
    if (p === "/api/file") {
      const key = url.searchParams.get("key") ?? "";
      if (as((c) => call(c, "can_read_file", { _key: key })) !== true) return send({ error: "forbidden" }, 403);
      const f = path.join(FILES, path.normalize(key).replace(/^(\.\.[\\/])+/, ""));
      // Real documents stay in Cloudflare; here a grey card with the file's name stands in.
      if (!fs.existsSync(f)) return r.writeHead(200, { "content-type": "image/svg+xml" }), r.end(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 400"><rect width="640" height="400" fill="#d9e2dc"/><rect x="40" y="60" width="150" height="180" rx="8" fill="#a9b8af"/><text x="220" y="110" font-size="30" font-family="sans-serif">TEST DOCUMENT</text><text x="40" y="330" font-size="18" font-family="monospace">${key.slice(-40)}</text></svg>`);
      const type = Object.entries(EXT).find(([, e]) => f.endsWith(`.${e}`))?.[0] ?? "application/octet-stream";
      return r.writeHead(200, { "content-type": type }), r.end(fs.readFileSync(f));
    }
    send({ code: "TS404", message: "not here" }, 404);
  } catch (e) {
    const known = e.constructor?.name === "Fail" || e.code === "invalid_credentials";
    if (!known) console.error(q.url, e.message, e.stack?.split("\n")[1]);
    send({ code: e.code ?? "server_error", message: e.message }, { TS401: 401, TS402: 402, TS403: 403, TS404: 404, TS409: 409, TS429: 429 }[e.code] ?? 422);
  }
}).listen(Number(process.env.PORT ?? 8799), "127.0.0.1", () => console.log("ready", path.basename(file)));
