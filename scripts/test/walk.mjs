// Walks the whole site as one kind of user on the local copy: opens every page, then presses every button once.
//   node scripts/test/walk.mjs <visitor|student|teacher|admin> <desk|phone> <n> [press]      n: a number of its own, 0 to 9
// Nothing leaves this computer: own copy of the data, no mail, no push; links outside are not opened.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { open } from "./chrome.mjs";

const [who, mode, n, press] = process.argv.slice(2), API = 8700 + +n, SITE = 5600 + +n, B = `http://127.0.0.1:${SITE}`;
const src = fs.readFileSync("app/routes.ts", "utf8"), all = [...src.matchAll(/^ {2}\["([^"]+)", "routes/gm)].map((m) => m[1]).filter((p) => !p.startsWith("dev/"));
const FILL = { "teachers/:tscId": "teachers/T96", "teachers/:tscId/portfolio": "teachers/T96/portfolio", "trial/:tscId": "trial/T96", "review/:tscId": "review/T96", "admin/teachers/:tscId": "admin/teachers/T156", "league/play/:subject": "league/play/physics", "mcq/s/:subject": "mcq/s/physics", "mynotes/:code": "mynotes/N6", "mynotes/seller/:tscId": "mynotes/seller/T156", "mathsprint/leaderboard/:edition": "mathsprint/leaderboard/2.0", "mathsprint/register/:edition": "mathsprint/register/3.0", "dashboard/students/:tscId": "dashboard/students/S56" };
const MINE = {
  visitor: (p) => !/^(dashboard|admin|pay|learn|trial|review|r\/)/.test(p) && !/\/new$/.test(p),
  student: (p) => /^(dashboard|trial|review|mcq|league)|\/new$|^courses$|^mynotes\/:code|register\/:/.test(p) && !/requests|teaching|portfolio|dashboard\/students|pro$/.test(p),
  teacher: (p) => /^dashboard|^tuition-posts$|^mcq$|^courses$/.test(p) && !/unlocks|matches|trials$|posts$/.test(p),
  admin: (p) => /^admin/.test(p),
}[who];
const extra = { visitor: ["/", "/en", "/en/mcq", "/en/teachers", "/mcq/s/admission?u=JnU&unit=A", "/mcq/s/engineering", "/p/boostedly-with-mmh"], student: ["/dashboard/mcq?tab=wrong"], teacher: ["/dashboard/trials", "/dashboard/mcq?tab=wrong"], admin: ["/admin/mynotes?tab=review", "/admin/verification?tab=docs"] }[who];
const P = [...new Set([...extra, ...all.filter(MINE).map((p) => "/" + (FILL[p] ?? p)).filter((p) => !p.includes(":"))])];
const kids = [spawn(process.execPath, ["scripts/core/dev.mjs", process.env.DUMP ?? ""].filter(Boolean), { env: { ...process.env, PORT: API }, stdio: ["ignore", fs.openSync(`${process.env.TEMP}/walk-api-${n}.log`, "w"), fs.openSync(`${process.env.TEMP}/walk-api-${n}.err`, "w")] }), spawn(process.execPath, ["scripts/test/serve.mjs", SITE, API], { stdio: "ignore" })];
process.on("exit", () => kids.forEach((k) => k.kill()));
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${B}/api/auth/me`)).ok) break; } catch { /* still starting */ } await new Promise((r) => setTimeout(r, 300)); }

const b = await open(9400 + +n), SHOTS = `${process.env.TEMP}/walk/${who}-${mode}`;
fs.mkdirSync(SHOTS, { recursive: true });
await (mode === "phone" ? b.size(360, 760, true) : b.size(1280, 800));
await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__x=[];for(const k of ['open','print','alert'])window[k]=(...a)=>{__x.push(k+':'+(a[0]??''));return null};window.confirm=(m)=>{__x.push('confirm:'+m);return false};window.prompt=()=>{__x.push('prompt');return null};HTMLInputElement.prototype.showPicker=function(){__x.push('picker')};const c=HTMLInputElement.prototype.click;HTMLInputElement.prototype.click=function(){if(this.type==='file'){__x.push('file');return}return c.call(this)};try{Object.defineProperty(navigator.clipboard,'writeText',{value:async()=>{__x.push('copy')}});navigator.share=async()=>{__x.push('share')}}catch{}` });
const login = who === "visitor" ? null : who === "admin" ? { role: "super_admin" } : { tsc_id: who === "teacher" ? "T156" : "S56" };
const enter = async () => { if (!login) return; const r = await fetch(`${B}/api/dev/login`, { method: "POST", body: JSON.stringify(login) }), [name, value] = r.headers.get("set-cookie").split(";")[0].split("="); await b.send("Network.setCookie", { name, value, domain: "127.0.0.1", path: "/", httpOnly: true }); };
await enter();
const settle = async (p) => { await b.goto(B + p, 250); for (let i = 0; i < 25; i++) { if (await b.eval(`document.body.innerText.length>250&&!document.querySelector("main .animate-spin,main [aria-busy=true]")`).catch(() => 0)) break; await b.wait(200); } await b.wait(350); };
const real = () => b.errors.filter((e) => !/ 40[13] |^40[13] |media\.tscmmh|cloudflareinsights/.test(e));
let bad = 0;
const say = (...a) => { bad++; console.log(who, mode, ...a.filter(Boolean)); };
const shells = [];
for (const p of P) {
  b.errors.length = 0;
  await settle(p);
  const r = await b.eval(`(()=>{const W=innerWidth,seen=(e)=>{const r=e.getBoundingClientRect();return r.width&&r.height&&getComputedStyle(e).visibility!=='hidden'},
    o=[...document.querySelectorAll('main *')].filter(e=>{const r=e.getBoundingClientRect();if(!(r.width&&r.right>W+2&&r.left<W)||e.closest('.reveal,[aria-hidden=true]'))return false;for(let x=e.parentElement;x&&x!==document.body;x=x.parentElement)if(/hidden|auto|scroll|clip/.test(getComputedStyle(x).overflowX))return false;return true}).slice(0,2).map(e=>e.tagName+'.'+String(e.className).slice(0,50)),
    mute=[...document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea')].filter(e=>seen(e)&&!(e.innerText||e.ariaLabel||e.title||e.labels?.length||e.getAttribute('aria-labelledby')||e.placeholder||e.querySelector('img[alt]:not([alt=""]),.sr-only'))).slice(0,3).map(e=>e.outerHTML.slice(0,90)),
    small=W<500?[...document.querySelectorAll('main button,main a.inline-flex')].filter(e=>{const r=e.getBoundingClientRect();return seen(e)&&r.height<32}).slice(0,3).map(e=>(e.innerText||e.ariaLabel||'?').slice(0,25)+' '+Math.round(e.getBoundingClientRect().height)+'px'):[],
    dead=[...document.images].filter(i=>i.complete&&!i.naturalWidth&&i.src&&!/media\\.tscmmh/.test(i.src)).slice(0,2).map(i=>i.src.slice(-50)),t=document.body.innerText;
    return{path:location.pathname,sw:document.documentElement.scrollWidth,W,o,mute,small,dead,len:t.length,h1:document.querySelectorAll('h1').length,spin:!!document.querySelector('main .animate-spin'),odd:(t.match(/undefined|NaN|\\[object|null[ ,।]|Invalid Date/)||[])[0]}})()`);
  const err = real();
  if (r.sw > r.W + 1 || r.o.length) say(p, `WIDE ${r.sw}/${r.W}`, r.o.join(" | "));
  if (r.path !== p.split("?")[0]) say(p, "MOVED", r.path);
  if (r.h1 !== 1) say(p, `H1 x${r.h1}`);
  if (r.len < 250) say(p, "EMPTY", r.len);
  if (r.spin) say(p, "STILL LOADING");
  if (r.odd) say(p, "ODD TEXT", r.odd);
  if (r.mute.length) say(p, "NO NAME", r.mute.join(" | "));
  if (r.small.length) say(p, "SMALL", r.small.join(" | "));
  if (r.dead.length) say(p, "DEAD IMAGE", r.dead.join(" | "));
  if (err.length) say(p, "ERROR", err.slice(0, 3).join(" || "));
  await b.shot(`${SHOTS}/${p.replace(/\W+/g, "_")}.png`);
}
let pressed = 0;
if (press) {
  const SKIP = /log ?out|লগ ?আউট/i, LIST = `[...document.querySelectorAll('main button, main [role=button], main [role=tab], main summary')].filter(e=>e.getBoundingClientRect().width&&!e.disabled)`, SHELL = `[...document.querySelectorAll('header button, footer button, aside button, nav button')].filter(e=>e.getBoundingClientRect().width&&!e.disabled&&!e.closest('main'))`;
  const NAME = `(e=>(e.ariaLabel||e.innerText||e.title||'?').replace(/\\s+/g,' ').trim().slice(0,40))`;
  const SIG = `(()=>{const f=[...document.querySelectorAll('input,select,textarea')].map(e=>e.value+e.checked+e.validity.valid).join();return location.href+document.documentElement.outerHTML.slice(0,400)+'|'+document.body.innerHTML+'|'+f+'|'+(document.activeElement?.tagName||'')+'|'+Math.round(scrollY)+'|'+__x.join()})()`;
  const one = async (p, list, i) => {
    await settle(p);
    const name = await b.eval(`(()=>{const e=${list}[${i}];return e?${NAME}(e):null})()`);
    if (!name || SKIP.test(name)) return;
    pressed++; b.errors.length = 0;
    const s0 = await b.eval(SIG);
    await b.eval(`${list}[${i}].click()`);
    await b.wait(600);
    const s1 = await b.eval(SIG).catch(() => "moved"), broke = await b.eval(`document.body.innerText.length<120||/সমস্যা হয়েছে|Something went wrong/.test(document.querySelector('h1')?.innerText||'')||(document.querySelector('[data-sonner-toast][data-type=error]')?.innerText??false)`).catch(() => false), err = real();
    if (s0 === s1 || err.length || broke) say("PRESS", p, `#${i} "${name}"`, s0 === s1 && "NO EFFECT", broke && `SAYS ${broke}`, err.slice(0, 2).join(" || "));
  };
  for (const [k, p] of P.entries()) {
    await settle(p);
    const names = await b.eval(`${LIST}.map(${NAME})`), seen = {};
    for (let i = 0; i < names.length && i < 45; i++) { const key = names[i].replace(/[\d০-৯]+/g, "#"); if ((seen[key] = (seen[key] ?? 0) + 1) > 1) continue; await one(p, LIST, i).catch((e) => say("PRESS", p, names[i], String(e).slice(0, 120))); }
    if (!k) for (let i = 0, m = await b.eval(SHELL + ".length"); i < m; i++) await one(p, SHELL, i);
  }
}
console.log(`${who} ${mode}: ${P.length} pages, ${pressed} buttons, ${bad} to look at`);
const faults = fs.readFileSync(`${process.env.TEMP}/walk-api-${n}.err`, "utf8").split("\n").filter((l) => l && !/ExperimentalWarning|--trace/.test(l));
if (faults.length) console.log("API faults:\n" + [...new Set(faults)].slice(0, 15).join("\n"));
b.close();
process.exit();
