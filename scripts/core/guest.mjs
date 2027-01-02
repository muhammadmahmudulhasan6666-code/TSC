// Fills private storage with the public answers visitors see, from the newest backup: what they get while the server rests.
//   node scripts/core/guest.mjs [dump.json]      Opens the public pages on a local copy, notes each question they ask, and keeps the answers.
import { spawn } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import { open } from "../test/chrome.mjs";
const env = fs.readFileSync(".env.local", "utf8"), token = env.match(/^CLOUDFLARE_API_TOKEN=(\S+)/m)[1], ACC = "83b2cf7b658bd114af1d9c39b8e6fb78";
const dir = "C:/TSC Local/data-backup", dump = process.argv[2] ?? `${dir}/${fs.readdirSync(dir).filter((f) => f.startsWith("core-main-")).sort().at(-1)}`;
const GUEST = new Set(fs.readFileSync("functions/api/[[route]].ts", "utf8").match(/const GUEST = new Set\("([^"]+)"/)[1].split(" "));
const routes = [...fs.readFileSync("app/routes.ts", "utf8").matchAll(/^ {2}\["([^"]+)", "routes/gm)].map((m) => `/${m[1]}`).filter((p) => !/:|^\/(dashboard|admin|pay|learn|dev|trial|review|r)\b|\/new$/.test(p));
const walk = (d) => fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : e.name.endsWith(".html") ? [`${d}/${e.name}`] : [])) : [];
const made = ["teachers", "p", "mcq"].flatMap((d) => walk(`build/client/${d}`)).map((f) => f.slice("build/client".length).replace(/(\/index)?\.html$/, ""));
const pages = [...new Set(["/", "/en", "/en/teachers", "/en/mcq", ...routes, ...made])];
const kids = [spawn(process.execPath, ["scripts/core/dev.mjs", dump], { env: { ...process.env, PORT: 8707 }, stdio: "ignore" }), spawn(process.execPath, ["scripts/test/serve.mjs", "5607", "8707"], { env: { ...process.env, PORT: 5607, API: 8707 }, stdio: "ignore" })];
process.on("exit", () => kids.forEach((k) => k.kill()));
const B = "http://127.0.0.1:5607", asked = new Map();
for (let i = 0; i < 80; i++) { try { if ((await fetch(`${B}/api/auth/me`)).ok) break; } catch { /* starting */ } await new Promise((r) => setTimeout(r, 300)); }
const t = await open(9417);
await t.size(1280, 800);
await t.send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__q=[];const f=fetch;window.fetch=(u,o)=>{const m=String(u?.url??u).match(/\\/api\\/rpc\\/([a-z_]+)$/);if(m)__q.push([m[1],o?.body??'{}']);return f(u,o)}` });
for (const p of pages) {
  await t.goto(B + p, 250).catch(() => {});
  for (let i = 0; i < 12; i++) { if (await t.eval(`!document.querySelector("main .animate-spin,main [aria-busy=true]")`).catch(() => 0)) break; await t.wait(150); }
  for (const [fn, body] of (await t.eval("window.__q").catch(() => [])) ?? []) if (GUEST.has(fn)) asked.set(`${fn} ${JSON.stringify(JSON.parse(body))}`, [fn, JSON.parse(body)]);
}
console.log(pages.length, "pages,", asked.size, "different questions");
let kept = 0, bad = 0;
const list = [...asked.values()];
await Promise.all([...Array(6)].map(async () => {
  for (let x; (x = list.pop()); ) {
    const [fn, args] = x, r = await fetch(`${B}/api/rpc/${fn}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(args) });
    if (!r.ok) { bad++; continue; }
    const key = `guest/${fn}/${crypto.createHash("sha256").update(JSON.stringify(args)).digest("hex")}.json`;
    const w = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACC}/r2/buckets/tsc-private/objects/${key}`, { method: "PUT", headers: { authorization: `Bearer ${token}`, "content-type": "application/json" }, body: await r.text() });
    if (w.ok) kept++; else { bad++; if (bad < 4) console.log(fn, w.status, (await w.text()).slice(0, 200)); }
  }
}));
console.log("kept", kept, "failed", bad);
process.exit(0);
