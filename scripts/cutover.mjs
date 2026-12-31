// Domain cutover: tscmmh.bd + www → Cloudflare Pages project "tscmmh" (ROADMAP H).
// Dry run by default (prints what it would do). `node scripts/cutover.mjs --apply` performs it.
// Order: final data sync → production build (robots open) → deploy to production → attach domains →
// point DNS at Pages → Supabase auth URLs → second sync. Undo the DNS change with --rollback.
// NOTE: step 6 and the syncs target Supabase; switch them to D1 when the site moves (ADR 0002, stage 6).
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

const UNDO = "C:/TSC Local/data-backup/dns-before-cutover.json";

// node scripts/cutover.mjs --rollback : puts the saved DNS values back, so the old site answers again.
if (process.argv.includes("--rollback")) {
  for (const [name, [first]] of Object.entries(JSON.parse(fs.readFileSync(UNDO, "utf8")))) {
    const { result } = await cf(`/zones/${ZONE}/dns_records?per_page=100&name=${name}`);
    const now = result.find((r) => ["A", "AAAA", "CNAME"].includes(r.type));
    const r = await cf(`/zones/${ZONE}/dns_records/${now.id}`, { method: "PUT", body: JSON.stringify({ type: first.type, name, content: first.content, proxied: first.proxied, ttl: first.ttl }) });
    console.log(name, "→", first.content, r.success);
  }
  process.exit(0);
}

await step("1. Final data sync from the old site (dump → users → legacy → report)", () => sh("node", ["scripts/rescue/final-sync.mjs"]));
await step("2. Production build (robots.txt open, sitemap for tscmmh.bd)", () => sh("npm", ["run", "build"], { TSC_PRODUCTION: "1", VITE_SITE_URL: "https://tscmmh.bd" }));
await step("3. Deploy to the production branch (main)", () => sh("npx", ["wrangler", "pages", "deploy", "--branch=main", "--commit-dirty=true"]));

const must = (r, what) => {
  if (!r.success) throw new Error(`${what}: ${JSON.stringify(r.errors)}`);
  return r.result;
};
const isAddress = (r) => ["A", "AAAA", "CNAME"].includes(r.type);
const records = async (name) => must(await cf(`/zones/${ZONE}/dns_records?per_page=100&name=${name}`), "read DNS").filter(isAddress);

await step("4. www → apex redirect worker, and tscmmh.bd attached to the Pages project", async () => {
  sh("npx", ["wrangler", "deploy", "--config", "workers/www/wrangler.toml"]);
  const have = must(await cf(`/accounts/${ACC}/pages/projects/${PROJECT}/domains`), "list domains");
  if (!have.some((d) => d.name === "tscmmh.bd")) must(await cf(`/accounts/${ACC}/pages/projects/${PROJECT}/domains`, { method: "POST", body: JSON.stringify({ name: "tscmmh.bd" }) }), "attach domain");
});

await step("5. DNS: tscmmh.bd and www → tscmmh.pages.dev (changed in place, old values saved for --rollback)", async () => {
  const before = Object.fromEntries(await Promise.all(["tscmmh.bd", "www.tscmmh.bd"].map(async (n) => [n, await records(n)])));
  if (before["tscmmh.bd"].some((r) => r.type === "A")) fs.writeFileSync(UNDO, JSON.stringify(before, null, 2));
  for (const [name, [first, ...extra]] of Object.entries(before)) {
    for (const r of extra) must(await cf(`/zones/${ZONE}/dns_records/${r.id}`, { method: "DELETE" }), `remove extra ${name}`);
    const body = JSON.stringify({ type: "CNAME", name, content: `${PROJECT}.pages.dev`, proxied: true, ttl: 1 });
    must(await cf(`/zones/${ZONE}/dns_records${first ? `/${first.id}` : ""}`, { method: first ? "PUT" : "POST", body }), `point ${name}`);
    console.log("  ", name, "→", `${PROJECT}.pages.dev`);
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

await step("7. Second sync: anyone who signed up on the old site during the switch", () => sh("node", ["scripts/rescue/final-sync.mjs"]));

console.log(APPLY ? "\nDone. Check https://tscmmh.bd in a few minutes (SSL is issued automatically)." : "\nDry run only. Re-run with --apply at cutover time.");
