// End-to-end check of the Cloudflare login on a deployed preview, with a throwaway account that is always removed.
// Usage: node scripts/d1/test-login.mjs https://<preview>.tscmmh.pages.dev
import crypto from "node:crypto";
import fs from "node:fs";
import bcrypt from "bcryptjs";
const base = process.argv[2];
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]));
const DB = fs.readFileSync("wrangler.toml", "utf8").match(/database_id = "(.*)"/)[1];
const sql = async (q, params = []) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/83b2cf7b658bd114af1d9c39b8e6fb78/d1/database/${DB}/query`, { method: "POST", headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}`, "content-type": "application/json" }, body: JSON.stringify({ sql: q, params }) });
  const j = await r.json();
  if (!j.success) throw new Error(JSON.stringify(j.errors));
  return j.result[0].results;
};
const id = crypto.randomUUID(), pw = crypto.randomBytes(12).toString("base64url"), email = "qa-claude-cf@tscmmh.bd", now = new Date().toISOString();
const post = (path, body, h = {}) => fetch(`${base}/api/auth/${path}`, { method: "POST", headers: { origin: base, "content-type": "application/json", ...h }, body: JSON.stringify(body ?? {}) });
const out = [];
const check = (name, ok, extra = "") => out.push(`${ok ? "PASS" : "FAIL"} ${name} ${extra}`);
try {
  await sql("DELETE FROM login_failures WHERE key IN (?, 'e:nobody@example.com') OR key LIKE 'ip:%'", [`e:${email}`]);
  await sql("INSERT INTO auth_users (id, email, encrypted_password, is_sso_user, is_anonymous, created_at) VALUES (?, ?, ?, 0, 0, ?)", [id, email, bcrypt.hashSync(pw, 10), now]);
  await sql("INSERT INTO user_profiles (user_id, user_status, moderation_warning_count, needs_password_setup, created_at, updated_at) VALUES (?, 'active', 0, 0, ?, ?)", [id, now, now]);
  await sql("INSERT INTO user_roles (id, user_id, role, created_at) SELECT max(id) + 1, ?, 'student', ? FROM user_roles", [id, now]);

  let r = await post("login", { email, password: pw }, { origin: "https://evil.example" });
  check("other sites cannot post", r.status === 403, r.status);
  r = await post("login", { email, password: "wrong" });
  check("wrong password", r.status === 401, r.status);
  r = await post("login", { email: "nobody@example.com", password: "wrong" });
  check("unknown email looks the same", r.status === 401, r.status);
  r = await post("login", { email: ` ${email.toUpperCase()} `, password: pw });
  const cookie = r.headers.get("set-cookie") ?? "";
  check("right password", r.status === 200 && /HttpOnly; Secure; SameSite=Lax/.test(cookie), r.status);
  const c = { cookie: cookie.split(";")[0] };
  const me = async (h = c) => (await (await fetch(`${base}/api/auth/me`, { headers: h })).json()).user;
  check("me", (await me())?.email === email && (await me()).roles.join() === "student");
  check("no cookie = nobody", (await me({})) === null);
  await sql("UPDATE user_profiles SET user_status = 'suspended' WHERE user_id = ?", [id]);
  check("suspended loses access at once", (await me()) === null);
  check("suspended cannot log in", (await post("login", { email, password: pw })).status === 403);
  await sql("UPDATE user_profiles SET user_status = 'active' WHERE user_id = ?", [id]);
  await post("logout", null, c);
  check("logout ends the session", (await me()) === null);

  // Free plan CPU limit: 120 real password checks, 5 at a time.
  const codes = {}, ms = [];
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let i = 0; i < 24; i++) {
      const t = performance.now();
      const s = (await post("login", { email, password: pw })).status;
      ms.push(performance.now() - t);
      codes[s] = (codes[s] ?? 0) + 1;
    }
  }));
  ms.sort((a, b) => a - b);
  check("120 logins under load", codes[200] === 120, JSON.stringify(codes) + ` median ${Math.round(ms[60])} ms, slowest ${Math.round(ms.at(-1))} ms`);
  const wrong = [];
  for (let i = 0; i < 9; i++) wrong.push((await post("login", { email, password: "wrong" })).status);
  const saved = await sql("SELECT substr(key, 1, 2) k, count(*) n FROM login_failures GROUP BY 1");
  const last = (await post("login", { email, password: pw })).status;
  check("guessing is blocked after 8 tries", last === 429 && wrong[8] === 429, `${wrong.join(",")} then ${last} ${JSON.stringify(saved)}`);
} finally {
  await sql("DELETE FROM sessions WHERE user_id = ?", [id]);
  await sql("DELETE FROM user_roles WHERE user_id = ?", [id]);
  await sql("DELETE FROM user_profiles WHERE user_id = ?", [id]);
  await sql("DELETE FROM auth_users WHERE id = ?", [id]);
  await sql("DELETE FROM login_failures WHERE key IN (?, 'e:nobody@example.com') OR key LIKE 'ip:%'", [`e:${email}`]); // by key: the PC clock may differ from Cloudflare's
  const [n] = await sql("SELECT (SELECT count(*) FROM auth_users) users, (SELECT count(*) FROM sessions) sessions, (SELECT count(*) FROM user_roles) roles");
  console.log(out.join("\n"), "\nafter cleanup:", JSON.stringify(n));
}
