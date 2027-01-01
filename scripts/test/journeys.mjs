// Whole journeys on the local copy, with real presses in Chrome: an exam, the free limit, a quiz, and an unlock from request to the opened number.
//   node scripts/test/journeys.mjs [desk|phone]        needs a finished build; nothing leaves this computer
import { spawn } from "node:child_process";
import fs from "node:fs";
import { open } from "./chrome.mjs";

const phone = process.argv[2] === "phone", n = phone ? 9 : 8, API = 8700 + n, SITE = 5600 + n, B = `http://127.0.0.1:${SITE}`, SHOTS = `${process.env.TEMP}/walk/journeys`;
fs.mkdirSync(SHOTS, { recursive: true });
const kids = [spawn(process.execPath, ["scripts/core/dev.mjs", process.env.DUMP ?? ""].filter(Boolean), { env: { ...process.env, PORT: API }, stdio: ["ignore", "ignore", fs.openSync(`${SHOTS}/api-${n}.err`, "w")] }), spawn(process.execPath, ["scripts/test/serve.mjs", SITE, API], { stdio: "ignore" })];
process.on("exit", () => kids.forEach((k) => k.kill()));
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${B}/api/auth/me`)).ok) break; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 300)); }
const b = await open(9400 + n);
await (phone ? b.size(390, 800, true) : b.size(1280, 850));
await b.send("Page.addScriptToEvaluateOnNewDocument", { source: "window.confirm=()=>true;window.prompt=()=>'ok'" });
let good = 0, bad = 0;
const ok = (name, yes, more = "") => { yes ? good++ : bad++; console.log(yes ? "ok  " : "FAIL", name, yes ? "" : String(more).replace(/\s+/g, " ").slice(0, 300)); };
const cookies = {};
const api = async (who, fn, args = {}) => (await fetch(`${B}/api/rpc/${fn}`, { method: "POST", headers: { "content-type": "application/json", cookie: cookies[who] }, body: JSON.stringify(args) })).json();
const as = async (who, body) => {
  cookies[who] ??= (await fetch(`${B}/api/dev/login`, { method: "POST", body: JSON.stringify(body) })).headers.get("set-cookie").split(";")[0];
  const [name, value] = cookies[who].split("=");
  await b.send("Network.setCookie", { name, value, domain: "127.0.0.1", path: "/", httpOnly: true });
};
const text = () => b.eval("document.body.innerText");
const until = async (re, ms = 8000) => { for (let t = 0; t < ms; t += 200) { if (re.test(await text().catch(() => ""))) return true; await b.wait(200); } return false; };
const go = async (p) => { await b.goto(B + p, 300); await until(/[\s\S]{250}/); };
const press = async (re, ms = 5000) => { for (let t = 0; t < ms; t += 200) { if (await once(re)) return true; await b.wait(200); } return false; };
const once = (re) => b.eval(`(()=>{const e=[...document.querySelectorAll('main button,main a,[role=dialog] button')].find(e=>${re}.test(e.innerText||e.ariaLabel||'')&&e.getBoundingClientRect().width&&!e.disabled);if(!e)return false;e.click();return true})()`);
const fill = (i, v) => b.eval(`(()=>{const e=[...document.querySelectorAll('main input:not([type=hidden]):not([disabled])')][${i}];if(!e)return false;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(v)});e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
const shot = (name) => b.shot(`${SHOTS}/${phone ? "phone" : "desk"}-${name}.png`);

// ── A student and three free exams ──
const S = process.env.STUDENT ?? "S158", T = process.env.TEACHER ?? "T96";
await as("student", { tsc_id: S });
const sub = await api("student", "mcq_subject", { _subject: "physics" }), exams = sub.topics.flatMap((t) => t.tests).slice(0, 4);
for (const [i, e] of exams.slice(0, 3).entries()) {
  await go(`/mcq/play/${e.id}`);
  ok(`exam ${i + 1} opens`, await press(/শুরু করো/), await text());
  ok(`exam ${i + 1} shows ten questions`, await until(/জমা দাও/) && (await b.eval("document.querySelectorAll('main [role=radiogroup]').length")) === 10, await text());
  await b.eval(`[...document.querySelectorAll('main [role=radiogroup]')].slice(0,${i ? 9 : 10}).forEach(g=>g.querySelector('[role=radio]').click())`);
  await b.wait(300);
  await press(/^\s*জমা দাও/);
  await b.wait(700);
  ok(`exam ${i + 1} gives a result`, await until(/তোমার নম্বর[\s\S]*সঠিক/), await text());
  if (!i) await shot("exam-result");
}
await go(`/mcq/play/${exams[3].id}`);
await press(/শুরু করো/);
await b.wait(800);
ok("the fourth exam is locked and offers Premium", /Premium/i.test(await text()) && !(await b.eval("document.querySelectorAll('main [role=radiogroup]').length")), await text());
await shot("fourth-exam");
await go("/dashboard/mcq");
ok("the diary lists them", (await api("student", "mcq_home")).me.total === 3);
await go("/dashboard/mcq?tab=wrong");
ok("the list of mistakes is filled", (await text()).length > 400);

// ── A quiz in Quiz Vault ──
await go("/league/play/physics");
ok("quiz starts", await press(/শুরু করো/), await text());
for (let i = 0; i < 10; i++) {
  await b.wait(500);
  await b.eval("[...document.querySelectorAll('main button')].filter(e=>!e.disabled&&e.getBoundingClientRect().width)[0]?.click()");
  await until(/পরেরটা|ফল দেখো/, 4000);
  await press(/পরেরটা|ফল দেখো/);
}
await b.wait(1200);
ok("quiz ends with a result card", /Result card/.test(await text()) && /পয়েন্ট/.test(await text()), await text());
await shot("quiz-result");

// ── Unlock: request, pay, approve, accept, number ──
await go(`/teachers/${T}`);
await press(/Unlock/);
ok("unlock leads to the payment page", await until(/bKash/) && /\/pay\//.test(await b.eval("location.pathname")), await text());
const pay = await b.eval("location.pathname.split('/').pop()");
await fill(0, "12345"); await fill(1, "AB12CD34EF");
await b.eval("document.querySelector('main form').requestSubmit()");
await b.wait(500);
ok("a wrong bKash number is refused", !(await api("student", "get_payment_request", { _id: pay }))?.trx_id);
await fill(0, "01711111111"); await fill(1, "AB12CD34EF");
await b.eval("document.querySelector('main form').requestSubmit()");
await b.wait(1200);
ok("the payment waits for the admin", (await api("student", "get_payment_request", { _id: pay }))?.trx_id === "AB12CD34EF", await text());
await shot("paid");
await as("admin", { role: "super_admin" });
await go("/admin/payments");
ok("the admin sees it", await until(/AB12CD34EF/), await text());
await b.eval(`(()=>{const c=[...document.querySelectorAll('main *')].filter(e=>e.innerText?.includes('AB12CD34EF')&&[...e.querySelectorAll('button')].some(b=>/Approve/.test(b.innerText))).pop();[...c.querySelectorAll('button')].find(b=>/Approve/.test(b.innerText)).click()})()`);
await b.wait(1200);
ok("the admin approves it", (await api("student", "get_payment_request", { _id: pay }))?.status === "approved", await text());
const before = await api("student", "my_unlocks");
ok("no number before the teacher agrees", !/01[3-9]\d{8}/.test(JSON.stringify(before).replace("01711111111", "")), JSON.stringify(before));
await as("teacher", { tsc_id: T });
await go("/dashboard/requests");
ok("the teacher accepts", await press(/Accept করুন/), await text());
await b.wait(1500);
await shot("teacher-accepted");
await as("student");
await go("/dashboard/unlocks");
ok("the student sees the number", await until(/(\+?88)?01[3-9]\d{8}|০১[৩-৯]/), await text());
await shot("number");
ok("the student was told", (await api("student", "my_notifications")).length !== 0);
const faults = fs.readFileSync(`${SHOTS}/api-${n}.err`, "utf8").split("\n").filter((l) => l && !/ExperimentalWarning|--trace/.test(l));
ok("no server fault", !faults.length, faults.slice(0, 3).join(" | "));
ok("no page error", !b.errors.filter((e) => !/^\d/.test(e)).length, b.errors.join(" | "));
console.log(`${phone ? "phone" : "desk"}: ${good} ok, ${bad} failed`);
b.close();
process.exit(bad ? 1 : 0);
