// Journeys on the local copy: log-out for every role, the two-step login, the list of devices, the support form, a refund, and every way a paid lesson could leak.
//   node scripts/test/journeys-access.mjs [desk|phone] [login|money]      the two halves share nothing and can run side by side
import { PDFDocument } from "pdf-lib";
import fs from "node:fs";
import { begin } from "./kit.mjs";

const { b, B, ok, api, as, cookies, text, until, go, press, fill, area, shot, settle, end } = await begin(process.argv[3] === "money" ? 160 : 150);
const S = process.env.STUDENT ?? "S158", T = process.env.TEACHER ?? "T96", path = () => b.eval("location.pathname");
const signed = async (who) => !!(await (await fetch(`${B}/api/auth/me`, { headers: { cookie: cookies[who] } })).json());
const submit = () => b.eval("document.querySelector('main form').requestSubmit()");
const logOut = () => b.eval("(()=>{const e=[...document.querySelectorAll('button')].find(e=>/^\\s*(Log ?out|লগ ?আউট)/i.test(e.innerText)&&e.getBoundingClientRect().width);e?.click();return !!e})()");
const left = async () => { for (let i = 0; i < 40; i++) { if (!/login/.test(await path())) return true; await b.wait(200); } return false; };
const quiet = () => b.wait(900);

if (process.argv[3] !== "money") {
// ── Log-out, for every role ──
for (const [who, body] of [["student", { tsc_id: S }], ["teacher", { tsc_id: T }], ["admin", { role: "super_admin" }]]) {
  await as(who, body);
  await go("/dashboard/profile");
  ok(`${who}: a way out is on the profile page`, (await until(/Log ?out|লগ ?আউট/i)) && (await logOut()), await text());
  ok(`${who}: log-out says so and leads home`, (await until(/Log out হয়েছে/)) && (await path()) === "/", await text());
  ok(`${who}: the old session is dead`, !(await signed(who)));
  delete cookies[who];
  await go(who === "admin" ? "/admin" : "/dashboard");
  ok(`${who}: the private page is shut`, (await until(/আবার স্বাগতম/)) && !(await logOut()), await text());
}

// ── An admin with two steps, and two devices ──
const MAIL = "two@example.test", PASS = "Journey#2027pass";
const post = async (p, b2) => { const r = await fetch(`${B}/api/auth/${p}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(b2) }); return r.headers.get("set-cookie")?.split(";")[0]; };
cookies.old = await post("signup", { email: MAIL, password: PASS, full_name: "Two Steps", role: "student" });
await as("admin", { role: "super_admin" });
const uid = (await (await fetch(`${B}/api/auth/me`, { headers: { cookie: cookies.old } })).json()).id;
const given = await api("admin", "admin_set_role", { _user: uid, _role: "admin", _grant: true });
ok("an admin role is given", !given?.code, JSON.stringify(given));
await b.send("Network.clearBrowserCookies");
await go("/login"); await fill(0, MAIL); await fill(1, PASS); await submit();
ok("before that, the password is enough", await left(), await text());
await go("/dashboard/profile");
await until(/দুই ধাপের login/);
ok("both devices are listed", (await b.eval("document.querySelectorAll('#security li').length")) === 2, await text());
await press(/চালু করুন/); ok("a code is asked for", await until(/৬ সংখ্যার code পাঠিয়েছি/), await text());
const code = (v) => b.eval(`(()=>{const e=document.querySelector('main input[autocomplete=one-time-code]');if(!e)return false;Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'${v}');e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
const give = async (v) => { await code(v); await b.wait(150); await b.eval("document.querySelector('main input[autocomplete=one-time-code]').form.requestSubmit()"); };
await give("999999"); ok("a wrong code does not turn it on", await until(/Code মিলছে না/), await text());
await give("123456"); ok("the right one does", await until(/চালু হয়েছে/), await text());
await shot("two-step");
await press(/^\s*Logout/); await quiet();
ok("the other device is signed out", !(await signed("old")) && (await b.eval("document.querySelectorAll('#security li').length")) === 1);
await logOut(); await until(/Log out হয়েছে/);
await go("/login"); await fill(0, MAIL); await fill(1, PASS); await submit();
ok("now the password alone is not enough", (await until(/Email-এ যাওয়া code দিন/)) && /login/.test(await path()), await text());
const jar = (await b.send("Network.getCookies")).result.cookies.find((c) => c.name === "tsc_session");
cookies.half = `tsc_session=${jar.value}`;
ok("and the server agrees", !(await signed("half")) && !!(await api("half", "admin_overview"))?.code);
await shot("two-step-login");
await give("999999"); ok("a wrong code stays out", await until(/Code মিলছে না/), await text());
await give("123456"); ok("the code lets the admin in", await left(), await text());

// ── The support form, without an account ──
await b.send("Network.clearBrowserCookies");
await as("admin", { role: "super_admin" });
const open = async () => (await api("admin", "admin_list_support", { _status: "open" })).length, before = await open();
await b.send("Network.clearBrowserCookies");
await go("/support");
await press(/অভিভাবক/); await press(/Teacher খুঁজে দিন/);
await area(0, "ক্লাস ৯-এর গণিতের teacher দরকার"); await press(/পাঠান|Send/); await quiet();
ok("without a number or an e-mail it is not sent", (await open()) === before);
await fill(0, "Support Tester"); await fill(1, "01711111111"); await press(/পাঠান|Send/);
ok("with a number it is", (await until(/পেয়েছি/)) && (await open()) === before + 1, await text());
await as("admin"); await go("/admin/support");
ok("and the admin reads it", await until(/Support Tester/), await text());
await shot("admin-support");

}
if (process.argv[3] !== "login") {
// ── A paid lesson, a refund, and the ways out of the site ──
const pdf = `${process.env.TEMP}/walk/journeys/leak.pdf`, doc = await PDFDocument.create();
for (let i = 0; i < 3; i++) doc.addPage([595, 842]).drawText(`Lesson page ${i + 1}`, { x: 60, y: 700, size: 30 });
fs.writeFileSync(pdf, await doc.save());
await as("teacher", { tsc_id: T }); await as("student", { tsc_id: S }); cookies.nobody = ""; await as("admin", { role: "super_admin" });
const up = await (await fetch(`${B}/api/upload?kind=note`, { method: "POST", headers: { "content-type": "application/pdf", cookie: cookies.teacher }, body: fs.readFileSync(pdf) })).json();
const id = await api("teacher", "course_save", { _p: { title: "Leak check", about: "ধাপে ধাপে ত্রিকোণমিতি, উদাহরণ আর অনুশীলনসহ।", goals_text: "অনুপাত বোঝা", subject: "math", level: "class_9", price_bdt: 300 } });
for (const [i, t] of ["এক", "দুই", "তিন"].entries()) await api("teacher", "lesson_save", { _p: { course_id: id, module: "অধ্যায় ১", title: t, kind: "pdf", file_key: up.key, free: i === 0 } });
await api("teacher", "course_submit", { _id: id, _own: true });
ok("a course is ready", (await api("admin", "admin_course_review", { _id: id, _ok: true })) === true);
const course = (await api("teacher", "teach_courses")).courses.find((c) => c.id === id), paid = course.items[1].id;
const get = async (who, url, h = {}) => { const r = await fetch(B + url, { headers: { cookie: cookies[who] ?? "", ...h } }); return { s: r.status, t: r.headers.get("content-type") ?? "", d: r.headers.get("content-disposition") ?? "" }; };
const shut = async (who, name) => {
  const r = [await get(who, `/api/lesson?id=${paid}`), await get(who, `/api/file?key=${encodeURIComponent(up.key)}`), await get(who, `/api/lesson?id=${paid}&next=1`)];
  ok(`${name}: no address gives the file`, r.every((x) => x.s >= 400), JSON.stringify(r));
  ok(`${name}: and no answer names its key`, !JSON.stringify(await api(who, "get_course", { _code: course.code })).includes(up.key));
};
await shut("nobody", "a visitor"); await shut("student", "before paying");
ok("the reader stays shut before paying", !!(await api("student", "reader_open", { _doc: `L-${paid}` })).code);
await as("student");
await go(`/courses/${course.code}`); await until(/Leak check/); await b.wait(300);
await b.eval("[...document.querySelectorAll('main button')].find(e=>/৳|কিনুন|নিন/.test(e.innerText)&&e.getBoundingClientRect().width)?.click()"); await quiet();
ok("the course is paid", await settle("student", "LK12CD34EF"), await text());
await shut("student", "after paying");
ok("only the reader opens it", !(await api("student", "reader_open", { _doc: `L-${paid}` })).code);
await as("admin"); await go("/admin/payments?tab=approved");
await until(/LK12CD34EF/);
ok("a course cannot be refunded by a button", !!(await api("admin", "admin_refund_document", { _request: (await api("admin", "admin_list_payments", { _status: "approved" })).find((p) => p.trx_id === "LK12CD34EF")?.id, _note: "x" })).code);

// A bought note whose file could not be put right: refund, and the reader closes.
const note = (await api("nobody", "list_notes")).find((n) => n.price_bdt > 0 && !n.mine);
await as("student"); await go(`/mynotes/${note?.code}`); await until(/৳/); await b.wait(300);
await b.eval("[...document.querySelectorAll('main button')].find(e=>/৳|কিনুন|নিন/.test(e.innerText)&&e.getBoundingClientRect().width)?.click()"); await quiet();
ok("a note is paid", await settle("student", "RF12CD34EF"), await text());
const row = (await api("admin", "admin_list_payments", { _status: "approved" })).find((p) => p.trx_id === "RF12CD34EF");
await as("admin"); await go("/admin/payments?tab=approved"); await until(/RF12CD34EF/);
await b.eval("(()=>{const c=[...document.querySelectorAll('main *')].filter(e=>e.innerText?.includes('RF12CD34EF')&&[...e.querySelectorAll('button')].some(x=>/টাকা ফেরত দিন/.test(x.innerText))).pop();[...c.querySelectorAll('button')].find(x=>/টাকা ফেরত দিন/.test(x.innerText)).click()})()"); await quiet();
const state = async () => (await api("student", "get_payment_request", { _id: row?.id }))?.status;
ok("the refund button works", (await state()) === "refund_due", await state());
ok("and the note is shut for that buyer", (await get("student", `/api/note?code=${note?.code}`)).s >= 400 || !!(await api("student", "reader_open", { _doc: `N-${note?.code}` })).code);
await go("/admin/payments?tab=refund_due"); await until(/RF12CD34EF|01711111111/);
await shot("refund-due");
await b.eval("[...document.querySelectorAll('main button')].find(x=>/01711111111/.test(x.innerText))?.click()"); await quiet();
ok("sent back, it is closed", (await state()) === "refunded", await state());
ok("the buyer was told", /ফেরত/.test(JSON.stringify(await api("student", "my_notifications"))));
}
end();
