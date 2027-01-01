// What every journey needs: the built site and a fresh local copy, Chrome, and short names for what a person does.
import { spawn } from "node:child_process";
import fs from "node:fs";
import { open } from "./chrome.mjs";

// Every call gets a connection of its own: Node's shared ones left a call waiting for over a minute after a pause.
const rawFetch = globalThis.fetch;
globalThis.fetch = (url, o = {}) => rawFetch(url, { ...o, headers: { ...o.headers, connection: "close" } });

export async function begin(slot) {
  const phone = process.argv[2] === "phone", n = slot + (phone ? 1 : 0), API = 8600 + n, SITE = 5500 + n, B = `http://127.0.0.1:${SITE}`, SHOTS = `${process.env.TEMP}/walk/journeys`;
  fs.mkdirSync(SHOTS, { recursive: true });
  // A run that was cut off leaves its servers behind, with its own half-used data.
  if (await fetch(`${B}/api/auth/me`).then(() => true, () => false)) throw new Error(`port ${SITE} is still taken by an older run; stop it first`);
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
  /** Puts files into the file box of the page. */
  const pick = async (file, sel = "main input[type=file]") => { const { result: d } = await b.send("DOM.getDocument", { depth: 0 }), { result: q } = await b.send("DOM.querySelector", { nodeId: d.root.nodeId, selector: sel }); return b.send("DOM.setFileInputFiles", { nodeId: q.nodeId, files: [].concat(file) }); };
  /** Moves the clock of the local copy and of the browser. */
  const jump = async (to) => { await fetch(`${B}/api/dev/jump`, { method: "POST", body: JSON.stringify({ to }) }); await b.send("Page.addScriptToEvaluateOnNewDocument", { source: `(()=>{const D=window.__D??=Date,s=${Date.parse(to) - Date.now()};window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+s)}static now(){return D.now()+s}}})()` }); for (const k of Object.keys(cookies)) delete cookies[k]; };
  const area = (i, v) => b.eval(`(()=>{const e=[...document.querySelectorAll('main textarea')][${i}];if(!e)return false;Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(e,${JSON.stringify(v)});e.dispatchEvent(new Event('input',{bubbles:true}));return true})()`);
  /** Pays by bKash as the student and lets the admin approve. */
  const settle = async (who, trx) => {
    for (let i = 0; i < 40 && !(await b.eval("/\\/pay\\//.test(location.pathname)&&document.querySelectorAll('main form input').length>1")); i++) await b.wait(200);
    const id = await b.eval("location.pathname.split('/').pop()");
    await fill(0, "01711111111"); await fill(1, trx);
    await b.eval("document.querySelectorAll('main form input[type=checkbox]:not(:checked)').forEach(e=>e.click())"); await b.wait(150);
    await b.eval("document.querySelector('main form').requestSubmit()");
    for (let i = 0; i < 20 && !(await api(who, "get_payment_request", { _id: id }))?.trx_id; i++) await b.wait(200);
    await as("admin", { role: "super_admin" });
    const r = await api("admin", "admin_review_payment", { _request: id, _approve: true });
    await as(who);
    return !r?.code && (await api(who, "get_payment_request", { _id: id }))?.status === "approved";
  };
  const end = () => {
    const faults = fs.readFileSync(`${SHOTS}/api-${n}.err`, "utf8").split("\n").filter((l) => l && !/ExperimentalWarning|--trace/.test(l));
    ok("no server fault", !faults.length, faults.slice(0, 3).join(" | "));
    ok("no page error", !b.errors.filter((e) => !/^\d/.test(e)).length, b.errors.join(" | "));
    console.log(`${phone ? "phone" : "desk"}: ${good} ok, ${bad} failed`);
    b.close();
    process.exit(bad ? 1 : 0);
  };
  return { b, B, phone, ok, api, as, cookies, text, until, go, press, fill, area, shot, pick, jump, settle, end };
}
