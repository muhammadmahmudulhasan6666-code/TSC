// Domain cutover: tscmmh.bd + www → Cloudflare Pages project "tscmmh" (ROADMAP H).
// Dry run by default (prints what it would do). `node scripts/cutover.mjs --apply` performs it.
// Order: final data sync → production build (robots open) → deploy to production → attach domains →
// point DNS at Pages → Supabase auth URLs → www → apex redirect is served by Pages (_redirects).
import { execFileSync } from "node:child_process";
import fs from "node:fs";

const APPLY = process.argv.includes("--apply");
const ACC = "83b2cf7b658bd114af1d9c39b8e6fb78";
const ZONE = "1d55a4908be5be72fc8480b873cb0c57";
const PROJECT = "tscmmh";
const REF = "ijfjncsdkhnqpjdgjupo";
const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=") && !l.startsWith("#")).map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]),
);
const cf = (path, init = {}) =>
  fetch(`https://api.cloudflare.com/client/v4${path}`, { ...init, headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, "content-type": "application/json" } }).then((r) => r.json());
const step = async (label, fn) => {
  console.log(`${APPLY ? "▶" : "·"} ${label}`);
  if (APPLY) await fn();
};
const sh = (cmd, args, extra = {}) => execFileSync(cmd, args, { stdio: "inherit", shell: process.platform === "win32", env: { ...process.env, ...extra } });

await step("1. Final data sync from the old site (dump → users → legacy → report)", () => sh("node", ["scripts/rescue/final-sync.mjs"]));
await step("2. Production build (robots.txt open, sitemap for tscmmh.bd)", () => sh("npm", ["run", "build"], { TSC_PRODUCTION: "1", VITE_SITE_URL: "https://tscmmh.bd" }));
await step("3. Deploy to the production branch (main)", () => sh("npx", ["wrangler", "pages", "deploy", "--branch=main", "--commit-dirty=true"]));

for (const name of ["tscmmh.bd", "www.tscmmh.bd"]) {
  await step(`4. Attach ${name} to Pages project`, async () => console.log(JSON.stringify(await cf(`/accounts/${ACC}/pages/projects/${PROJECT}/domains`, { method: "POST", body: JSON.stringify({ name }) })).slice(0, 200)));
}

await step("5. DNS: replace Lovable A records with proxied CNAMEs to tscmmh.pages.dev", async () => {
  const { result } = await cf(`/zones/${ZONE}/dns_records?per_page=100`);
  for (const name of ["tscmmh.bd", "www.tscmmh.bd"]) {
    for (const r of result.filter((r) => r.name === name && (r.type === "A" || r.type === "AAAA" || r.type === "CNAME"))) {
      console.log("   delete", r.type, r.name, r.content);
      await cf(`/zones/${ZONE}/dns_records/${r.id}`, { method: "DELETE" });
    }
    const add = await cf(`/zones/${ZONE}/dns_records`, { method: "POST", body: JSON.stringify({ type: "CNAME", name, content: `${PROJECT}.pages.dev`, proxied: true, ttl: 1 }) });
    console.log("   add CNAME", name, add.success);
  }
});

await step("6. Supabase auth: site URL + redirect URLs → tscmmh.bd", async () => {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/config/auth`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${env.TSC_SUPABASE_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({
      site_url: "https://tscmmh.bd",
      uri_allow_list: "https://tscmmh.bd/**,https://www.tscmmh.bd/**,https://beta.tscmmh.bd/**,http://localhost:5173/**",
    }),
  });
  console.log("   auth config", r.status);
});

console.log(APPLY ? "\nDone. Check https://tscmmh.bd in a few minutes (SSL is issued automatically)." : "\nDry run only. Re-run with --apply at cutover time.");
