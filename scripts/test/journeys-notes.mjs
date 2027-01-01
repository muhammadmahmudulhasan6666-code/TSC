// Journeys on the local copy: signing up, asking for a note (জ্ঞান পিপাসা) up to reading it, every way a paid note could leak, and buying one from MyNotes.
//   node scripts/test/journeys-notes.mjs [desk|phone]
import { PDFDocument } from "pdf-lib";
import fs from "node:fs";
import { begin } from "./kit.mjs";

const { b, ok, api, as, cookies, text, until, go, press, fill, area, shot, pick, settle, end } = await begin(110);
const pdf = `${process.env.TEMP}/walk/journeys/note.pdf`, doc = await PDFDocument.create();
for (let i = 0; i < 16; i++) { // lines and words all over, so a tile in the wrong place would be seen
  const p = doc.addPage([595, 842]);
  p.drawText(`Page ${i + 1}`, { x: 60, y: 760, size: 40 });
  for (let y = 60; y < 720; y += 22) p.drawText(`${i + 1}.${y}  The quick brown fox jumps over the lazy dog, line by line.`, { x: 60, y, size: 14 });
  p.drawLine({ start: { x: 20, y: 20 }, end: { x: 575, y: 822 }, thickness: 2 });
}
fs.writeFileSync(pdf, await doc.save());

// ── Sign up, log out, log in ──
await go("/register");
await fill(2, "Journey Student"); await fill(3, "journey@example.test"); await fill(4, "abc");
await b.eval("document.querySelector('main form').requestSubmit()");
await b.wait(300);
ok("a weak password is refused", (await b.eval("location.pathname")) === "/register");
await fill(4, "Journey#2027pass");
await b.eval("[...document.querySelectorAll('main input[type=checkbox]')].forEach(e=>e.checked||e.click())");
await b.eval("document.querySelector('main form').requestSubmit()");
for (let i = 0; i < 30 && !/dashboard/.test(await b.eval("location.pathname")); i++) await b.wait(200);
ok("a new student lands on the dashboard", /dashboard/.test(await b.eval("location.pathname")), await text());
await b.wait(1200); await shot("new-student");
ok("no note page breaks without a session", !(await api("nobody", "my_note_requests"))?.length);
await b.send("Network.clearBrowserCookies");
await go("/login?next=/knowledge");
await fill(0, "journey@example.test"); await fill(1, "wrong#Pass2027");
await b.eval("document.querySelector('main form').requestSubmit()"); await b.wait(600);
ok("a wrong password stays out", /login/.test(await b.eval("location.pathname")));
await fill(1, "Journey#2027pass");
await b.eval("document.querySelector('main form').requestSubmit()");
ok("login returns to the page that was wanted", await until(/যে নোটটা খুঁজে পাচ্ছেন না/) && (await b.eval("location.pathname")) === "/knowledge", await text());
const jar = (await b.send("Network.getCookies")).result.cookies.find((c) => c.name === "tsc_session");
cookies.me = `tsc_session=${jar.value}`;

// ── জ্ঞান পিপাসা ──
await b.wait(500);
await b.eval("document.querySelector('#ask').requestSubmit()"); await b.wait(300);
ok("an empty request is not sent", (await api("me", "my_note_requests")).length === 0);
await press(/পুরো অধ্যায়ের নোট/); await press(/বিগত প্রশ্নের সমাধান/);
await fill(0, "জৈব যৌগের নামকরণ"); await fill(1, "HSC 2027"); await area(0, "উদাহরণ বেশি চাই");
// Nothing may leave this computer: the WhatsApp window is only written down.
const quiet = "window.__sent=[];window.open=()=>({location:{set href(v){window.__sent.push(v)}},close(){window.__sent.push('closed')}})";
await b.eval(quiet);
const submit = async () => { await b.eval("document.querySelector('#ask').requestSubmit()"); await b.wait(500); };
await submit();
ok("no request without a WhatsApp number", (await api("me", "my_note_requests")).length === 0);
await b.eval("(()=>{const e=document.querySelector('#ask input[type=tel]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'০১৭১১১১১১১১');e.dispatchEvent(new Event('input',{bubbles:true}))})()");
await submit();
ok("no request without consent", (await api("me", "my_note_requests")).length === 0);
await b.eval("document.querySelector('#ask input[type=checkbox]').click()");
await shot("ask-form");
await submit();
ok("the request is sent", await until(/অনুরোধ পেয়েছি/) && (await api("me", "my_note_requests"))[0]?.kinds.length === 2, await text());
const wa = decodeURIComponent((await b.eval("window.__sent.join(' ')")) ?? "");
ok("the same words go to TSC's WhatsApp", /^https:\/\/wa\.me\/880\d+\?text=/.test(wa) && /KT1/.test(wa) && /জৈব যৌগের নামকরণ/.test(wa) && /HSC 2027/.test(wa) && /রাজি/.test(wa), wa);
await as("admin", { role: "super_admin" });
// The real notes stay in Cloudflare; this PDF stands in for each of them, so the admin's browser has something to work through.
for (const t of await api("admin", "reader_todo")) {
  const f = `${process.env.TEMP}/tsc-dev-files/${t.src}`;
  if (!fs.existsSync(f)) { fs.mkdirSync(f.slice(0, f.lastIndexOf("/")), { recursive: true }); fs.copyFileSync(pdf, f); }
}
await go("/admin");
ok("the admin panel counts it", await until(/জ্ঞান পিপাসা/), "");
await go("/admin/knowledge");
ok("the admin reads it", await until(/জৈব যৌগের নামকরণ/), await text());
await shot("admin-ask");
await press(/কাজটা নিলাম/); await b.wait(900);
ok("the student hears the day", !!(await api("me", "my_note_requests"))[0].due_on);
await go("/admin/knowledge?tab=working");
await until(/তৈরি নোটের PDF দিন/);
await pick(pdf);
ok("a 16-page note gives a 5-page preview", await until(/আগে ৫ পাতা দেখতে পারবে/), await text());
await b.eval("(()=>{const e=document.querySelector('main form input[type=number]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'60');e.dispatchEvent(new Event('input',{bubbles:true}))})()");
await shot("admin-deliver");
await press(/MyNotes-এ প্রকাশ করুন/); await b.wait(900);
const mine = async () => (await api("me", "my_note_requests"))[0], code = (await mine()).note?.code;
ok("the note stands in MyNotes", /^N\d+$/.test(code ?? "") && (await mine()).status === "published");
let left = 1;
for (let i = 0; i < 90 && left; i++) { await b.wait(500); left = (await api("admin", "reader_todo")).filter((t) => t.doc === code).length; }
ok("the admin's browser makes the protected pages", left === 0);
left = 1; for (let i = 0; i < 90 && left; i++) { await b.wait(500); left = (await api("admin", "reader_todo")).length; }
ok("previews from before the two logos are made again", (await api("admin", "admin_notes_overview")).notes.filter((n) => n.status === "live").every((n) => !/v2-centered/.test(n.preview_url)));
await go("/admin/knowledge?tab=published");
ok("the link can be sent on WhatsApp", await until(/WhatsApp-এ পাঠান/), await text());
const say = decodeURIComponent(await b.eval("[...document.querySelectorAll('main a[href^=\"https://wa.me\"]')].map(a=>a.href).find(h=>h.includes('text='))"));
ok("with a polite message", say.includes(`tscmmh.bd/mynotes/${code}`) && /আসসালামু আলাইকুম/.test(say) && /সবার জন্য একই দাম/.test(say), say);
await shot("admin-published");

// ── The paid note: every door but the reader is shut ──
const from = async (who, path, headers = {}) => (await fetch(`${await b.eval("location.origin")}${path}`, { headers: { cookie: cookies[who] ?? "", ...headers } })).status;
await as("me");
await go(`/read/${code}`);
ok("the reader is shut before payment", await until(/এখনো আপনার নয়/), await text());
await go("/knowledge");
ok("the asker sees the note at the common price", await until(/সবার জন্য একই দাম/) && /৬০/.test(await text()), await text());
await shot("ask-ready");
await press(/নোটটা দেখুন/); await until(/৬০/);
await press(/কিনুন|নিন/);
for (let i = 0; i < 20 && !/\/pay\//.test(await b.eval("location.pathname")); i++) await b.wait(200);
ok("the student pays and the admin approves", await settle("me", "KT12CD34EF"), await text());
await go(`/mynotes/${code}`);
ok("the note offers reading, not a file", await until(/নোট পড়ুন/) && !/Download \/ পড়ুন/.test(await text()), await text());
await go(`/read/${code}`);
const drawn = () => b.eval("document.querySelectorAll('[data-page][data-state=ok]').length"), come = async () => { for (let i = 0; i < 40 && !(await drawn()); i++) await b.wait(250); return drawn(); };
ok("the pages are drawn", (await come()) >= 1, await text());
await shot("reader");
ok("only the near pages are in memory", (await b.eval("document.querySelectorAll('[data-page]:not([data-state=\"\"])').length")) < 8);
ok("nothing on the page is a file, a picture or a link to one", (await b.eval("document.querySelectorAll('[data-page] img,a[download],iframe,embed,object,a[href*=\".pdf\"]').length")) === 0);
const stop = (t, o = "{}") => b.eval(`(()=>{const e=new ${t}(${o});document.dispatchEvent(e);return e.defaultPrevented})()`);
ok("right click, copy and drag do nothing", (await stop("MouseEvent", "'contextmenu',{cancelable:true,bubbles:true}")) && (await stop("Event", "'copy',{cancelable:true,bubbles:true}")) && (await stop("Event", "'dragstart',{cancelable:true,bubbles:true}")));
for (const k of ["p", "s", "c", "u"]) ok(`Ctrl+${k} does nothing`, await b.eval(`(()=>{const e=new KeyboardEvent('keydown',{key:'${k}',ctrlKey:true,cancelable:true,bubbles:true});document.body.dispatchEvent(e);return e.defaultPrevented})()`));
await b.eval("window.dispatchEvent(new Event('blur'))"); await b.wait(300);
ok("another window covers the page", /পাতা ঢাকা আছে/.test(await text()) || (await b.eval("document.body.innerText.includes('পাতা ঢাকা আছে')")));
await shot("reader-covered");
await b.eval("[...document.querySelectorAll('button')].find(e=>/পড়া চালিয়ে যান/.test(e.innerText)).click()");
const print = await b.send("Page.printToPDF", {}), paper = Buffer.from(print.result?.data ?? "", "base64");
ok("printing gives one page of words and no note", paper.length > 500 && ((paper.toString("latin1").match(/\/Type\s*\/Page\b/g) ?? []).length <= 1) && !/\/Subtype\s*\/Image/.test(paper.toString("latin1")), String(paper.length));
ok("no PDF for the buyer either", (await from("me", `/api/note?code=${code}`)) === 403);
ok("no bare page outside the reader", (await from("me", `/api/page?doc=${code}&n=0&lease=x`)) === 403);
ok("no page without the open reader", (await from("me", `/api/page?doc=${code}&n=0&lease=x`, { "x-tsc-reader": "1" })) >= 400);
ok("no page for a visitor", (await from("nobody", `/api/page?doc=${code}&n=0&lease=x`, { "x-tsc-reader": "1" })) >= 400);
const other = await api("me", "reader_open", { _doc: code }); // a second device opens it
await b.eval("document.querySelector('[data-page=\"12\"]').scrollIntoView()");
ok("the first device is closed when a second opens", !!other.lease && (await (async () => { for (let i = 0; i < 20; i++) { if (await b.eval("document.body.innerText.includes('অন্য device-এ খোলা হয়েছে')")) return true; await b.wait(250); } })()));
await go("/knowledge");
ok("the request shows it as theirs", await until(/আপনার নোট/), await text());
await shot("ask-done");

// ── MyNotes ──
await go("/mynotes/N6");
ok("a file that is not bought stays shut", (await from("me", "/api/note?code=N6")) === 403);
await press(/কিনুন|নিন/);
for (let i = 0; i < 20 && !/\/pay\//.test(await b.eval("location.pathname")); i++) await b.wait(200);
ok("buying leads to the payment page", await until(/bKash/) && /\/pay\//.test(await b.eval("location.pathname")), await text());
ok("the note is paid", await settle("me", "MN12CD34EF"), await text());
ok("and opens only in the reader", (await from("me", "/api/note?code=N6")) === 403 && !!(await api("me", "reader_open", { _doc: "N6" }))?.title);
await go("/dashboard/library");
await b.wait(600); await shot("library");
ok("the library holds it", (await text()).length > 300);
await go("/dashboard/notifications");
ok("every step was told", ((await text()).match(/নোট/g) ?? []).length >= 3, await text());
end();
