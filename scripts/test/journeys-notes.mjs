// Journeys on the local copy: signing up, asking for a note (জ্ঞান পিপাসা) up to the opened file, and buying one from MyNotes.
//   node scripts/test/journeys-notes.mjs [desk|phone]
import { PDFDocument } from "pdf-lib";
import fs from "node:fs";
import { begin } from "./kit.mjs";

const { b, ok, api, as, cookies, text, until, go, press, fill, area, shot, pick, settle, end } = await begin(110);
const pdf = `${process.env.TEMP}/walk/journeys/note.pdf`, doc = await PDFDocument.create();
for (let i = 0; i < 16; i++) doc.addPage([300, 400]);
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
ok("login returns to the page that was wanted", await until(/আপনার জন্য আলাদা করে লেখা নোট/) && (await b.eval("location.pathname")) === "/knowledge", await text());
const jar = (await b.send("Network.getCookies")).result.cookies.find((c) => c.name === "tsc_session");
cookies.me = `tsc_session=${jar.value}`;

// ── জ্ঞান পিপাসা ──
await b.wait(500);
await b.eval("document.querySelector('#ask').requestSubmit()"); await b.wait(300);
ok("an empty request is not sent", (await api("me", "my_note_requests")).length === 0);
await press(/পুরো অধ্যায়ের নোট/); await press(/বিগত প্রশ্নের সমাধান/);
await fill(0, "জৈব যৌগের নামকরণ"); await fill(1, "HSC 2027"); await area(0, "উদাহরণ বেশি চাই");
await shot("ask-form");
await b.eval("document.querySelector('#ask').requestSubmit()");
ok("the request is sent", await until(/অনুরোধ পেয়েছি/) && (await api("me", "my_note_requests"))[0]?.kinds.length === 2, await text());
await as("admin", { role: "super_admin" });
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
ok("a 16-page note gives a 5-page preview", await until(/আগে ৫ পাতা দেখবে/), await text());
await b.eval("(()=>{const e=document.querySelector('main form input[type=number]');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,'60');e.dispatchEvent(new Event('input',{bubbles:true}))})()");
await shot("admin-deliver");
await press(/Preview আর দাম পাঠান/); await b.wait(900);
await as("me");
await go("/knowledge");
ok("the student sees preview and price", await until(/৳\s?৬০|৬০/) && /preview দেখুন/.test(await text()), await text());
await shot("ask-ready");
await press(/পুরো নোট নিন/);
ok("the student pays and the admin approves", await settle("me", "KT12CD34EF"), await text());
await go("/knowledge");
ok("the note is there", await until(/নোট খুলুন/), await text());
const head = async (code) => { const r = await fetch(`${await b.eval("location.origin")}/api/note?code=${code}`, { headers: { cookie: cookies.me } }); return r.ok ? (await r.text()).slice(0, 4) : r.status; };
ok("the file opens", (await head("KT1")) === "%PDF");
await press(/^৫$/); await b.wait(700);
ok("the student rates it", (await api("me", "my_note_requests"))[0].rating === 5);
await shot("ask-done");

// ── MyNotes ──
await go("/mynotes/N6");
ok("a file that is not bought stays shut", (await head("N6")) === 403);
await press(/কিনুন|নিন/);
for (let i = 0; i < 20 && !/\/pay\//.test(await b.eval("location.pathname")); i++) await b.wait(200);
ok("buying leads to the payment page", await until(/bKash/) && /\/pay\//.test(await b.eval("location.pathname")), await text());
ok("the note is paid", await settle("me", "MN12CD34EF"), await text());
ok("and opens", (await head("N6")) === "%PDF");
await go("/dashboard/library");
await b.wait(600); await shot("library");
ok("the library holds it", (await text()).length > 300);
await go("/dashboard/notifications");
ok("every step was told", ((await text()).match(/নোট/g) ?? []).length >= 3, await text());
end();
