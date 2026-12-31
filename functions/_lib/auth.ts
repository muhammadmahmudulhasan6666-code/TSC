// Sessions on D1: a random token in an HttpOnly cookie, its SHA-256 hash in the database.

export interface AuthEnv {
  DB: D1Database;
  PASSWORD: DurableObjectNamespace;
}
interface Hasher {
  verify(password: string, hash: string): Promise<boolean>;
  hash(password: string): Promise<string>;
}
/** bcrypt runs in the tsc-password worker, spread over a few objects so sign-ins do not queue behind each other. */
export const hasher = (env: AuthEnv) =>
  env.PASSWORD.get(env.PASSWORD.idFromName(`h${crypto.getRandomValues(new Uint8Array(1))[0] % 16}`)) as unknown as Hasher;

export const COOKIE = "tsc_session";
const DAYS = 30;

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const readCookie = (req: Request) => req.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})(?:;|$)`))?.[1] ?? null;
const cookie = (value: string, maxAge: number) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
export const clearCookie = cookie("", 0);

/** A state-changing request must come from our own pages (the cookie is sent automatically by the browser). */
export const sameOrigin = (req: Request) => req.headers.get("origin") === new URL(req.url).origin;

export async function createSession(env: AuthEnv, userId: string) {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const now = new Date();
  const expires = new Date(now.getTime() + DAYS * 864e5);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").bind(await sha256(token), userId, now.toISOString(), expires.toISOString()),
    env.DB.prepare("UPDATE auth_users SET last_sign_in_at = ? WHERE id = ?").bind(now.toISOString(), userId),
    env.DB.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now.toISOString()),
  ]);
  return cookie(token, DAYS * 86400);
}

export async function endSession(env: AuthEnv, req: Request) {
  const token = readCookie(req);
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
}

export interface Me {
  id: string;
  email: string;
  roles: string[];
  full_name: string | null;
  tsc_id: string | null;
  photo_url: string | null;
}

/** The signed-in, active (not suspended or deleted) user behind this request, or null. */
export async function currentUser(env: AuthEnv, req: Request): Promise<Me | null> {
  const token = readCookie(req);
  if (!token) return null;
  const now = new Date().toISOString();
  const r = await env.DB.prepare(
    `SELECT u.id, u.email, (SELECT json_group_array(role) FROM user_roles WHERE user_id = u.id) AS roles,
            coalesce(t.full_name, s.full_name) AS full_name, coalesce(t.tsc_id, s.tsc_id) AS tsc_id, coalesce(t.profile_photo_url, s.profile_photo_url) AS photo_url
       FROM sessions x JOIN auth_users u ON u.id = x.user_id JOIN user_profiles p ON p.user_id = u.id
       LEFT JOIN teacher_profiles t ON t.user_id = u.id LEFT JOIN student_profiles s ON s.user_id = u.id
      WHERE x.token_hash = ?1 AND x.expires_at > ?2 AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until <= ?2) AND p.user_status = 'active'`,
  )
    .bind(await sha256(token), now)
    .first<Omit<Me, "roles"> & { roles: string }>();
  return r ? { ...r, roles: JSON.parse(r.roles) } : null;
}
