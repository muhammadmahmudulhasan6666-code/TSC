// Login on Cloudflare (D1):
//   POST /api/auth/login {email, password} · POST /api/auth/logout · GET /api/auth/me
// Accounts keep the bcrypt hashes they already had, so everyone signs in with the same password as before.
import { type AuthEnv, clearCookie, createSession, currentUser, endSession, hasher, json, sameOrigin } from "../../_lib/auth";

const WINDOW_MIN = 15;
const MAX_PER_EMAIL = 8;
const MAX_PER_IP = 40; // schools and hostels share one address
// Compared against when the email is unknown, so timing does not reveal which emails have accounts.
const DUMMY = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

async function login(req: Request, env: AuthEnv) {
  const b = (await req.json().catch(() => null)) as { email?: unknown; password?: unknown } | null;
  if (typeof b?.email !== "string" || typeof b.password !== "string" || !b.password || b.password.length > 200) return json({ error: "invalid_credentials" }, 400);
  const email = b.email.trim().toLowerCase();
  const keys = [`e:${email}`, `ip:${req.headers.get("cf-connecting-ip") ?? "?"}`];
  const since = new Date(Date.now() - WINDOW_MIN * 6e4).toISOString();
  const [user, byEmail, byIp] = await env.DB.batch<Record<string, string & number>>([
    env.DB.prepare(
      `SELECT u.id, u.encrypted_password AS hash, u.banned_until, p.user_status FROM auth_users u JOIN user_profiles p ON p.user_id = u.id
        WHERE lower(u.email) = ? AND u.deleted_at IS NULL`,
    ).bind(email),
    ...keys.map((k) => env.DB.prepare("SELECT count(*) AS n FROM login_failures WHERE key = ? AND at > ?").bind(k, since)),
  ]);
  if (byEmail.results[0].n >= MAX_PER_EMAIL || byIp.results[0].n >= MAX_PER_IP) return json({ error: "too_many_attempts" }, 429);

  const u = user.results[0];
  const ok = await hasher(env).verify(b.password, u?.hash || DUMMY);
  const now = new Date().toISOString();
  if (!u || !ok) {
    await env.DB.batch([
      ...keys.map((k) => env.DB.prepare("INSERT INTO login_failures (key, at) VALUES (?, ?)").bind(k, now)),
      env.DB.prepare("DELETE FROM login_failures WHERE at < ?").bind(since),
    ]);
    return json({ error: "invalid_credentials" }, 401);
  }
  if (u.user_status !== "active" || (u.banned_until && u.banned_until > now)) return json({ error: "account_suspended" }, 403);
  await env.DB.prepare("DELETE FROM login_failures WHERE key = ?").bind(keys[0]).run();
  return json({ ok: true }, 200, { "set-cookie": await createSession(env, u.id) });
}

export const onRequest: PagesFunction<AuthEnv> = async ({ request, env }) => {
  const route = `${request.method} ${new URL(request.url).pathname}`;
  try {
    if (route === "GET /api/auth/me") return json({ user: await currentUser(env, request) });
    if (request.method === "POST" && !sameOrigin(request)) return json({ error: "forbidden" }, 403);
    if (route === "POST /api/auth/login") return await login(request, env);
    if (route === "POST /api/auth/logout") {
      await endSession(env, request);
      return json({ ok: true }, 200, { "set-cookie": clearCookie });
    }
    return json({ error: "not_found" }, 404);
  } catch (e) {
    console.error("auth", e);
    return json({ error: "server_error" }, 500);
  }
};
