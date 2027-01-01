// Every card of the landing page leads somewhere: to the login for a visitor, to the thing itself for a member.
import { begin } from "./kit.mjs";
const { b, ok, text, until, go, press, shot, as, end } = await begin(200);
await go("/"); await until(/TSCI Solve/); await b.eval("document.getElementById('features').scrollIntoView()"); await b.wait(900); await shot("home-cards");
ok("no Quiz Vault", !/Quiz Vault/.test(await text())); ok("wide", (await b.eval("document.documentElement.scrollWidth-innerWidth")) <= 1);
const list = []; for (const r of ["student", "guardian", "teacher"]) { await b.eval(`document.querySelectorAll('#features [role=tab]')[${["student", "guardian", "teacher"].indexOf(r)}].click()`); await b.wait(300); list.push(...(await b.eval("[...document.querySelectorAll('#features li a')].map(a=>a.getAttribute('href'))"))); }
ok("a visitor is led to sign in first", list.every((h) => h.startsWith("/login?next=")), list.join(" "));
await as("t", { role: "teacher" }); await go("/"); await b.wait(500); const own = [];
for (let i = 0; i < 3; i++) { await b.eval(`document.querySelectorAll('#features [role=tab]')[${i}].click()`); await b.wait(250); own.push(...(await b.eval("[...document.querySelectorAll('#features li a')].map(a=>a.getAttribute('href'))"))); }
for (const h of [...new Set(own)]) { await go(h); const t = await text(); ok(`opens ${h}`, !/404|খুঁজে পাওয়া যায়নি|Oops/.test(t) && !/login/.test(await b.eval("location.pathname")), t.slice(0, 200)); }
for (const p of ["/terms", "/privacy-policy", "/refund-policy", "/pricing"]) { await go(p); await b.wait(200); await shot(`doc${p.slice(1)}`); ok(p, (await text()).length > 800); }
end();
