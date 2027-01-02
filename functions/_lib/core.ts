// Shared by all API functions: the session cookie and the way to TSC's data (the Core object in workers/core).
import { noEmoji } from "../../workers/core/plain";
import type { Core, Result } from "../../workers/core/index";

export interface Env {
  CORE: DurableObjectNamespace<Core>;
  PUBLIC_BUCKET: R2Bucket;
  PRIVATE_BUCKET: R2Bucket;
}

/** test.tscmmh.pages.dev works on its own copy of the data; every other address is the real one. */
export const core = (env: Env, req: Request) =>
  env.CORE.get(env.CORE.idFromName(new URL(req.url).hostname === "test.tscmmh.pages.dev" ? "test" : "main"), { locationHint: "apac" }) as unknown as Pick<Core, "rpc" | "me" | "login" | "signup" | "logout" | "resetMail" | "resetLink" | "resetCheck" | "resetSave" | "changePassword" | "loginCode" | "access" | "twoStep" | "mailOff" | "tsci"> & { fetch(r: Request): Promise<Response> };

const text = (body: string, headers: Record<string, string>) => new Response(body, { headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });
export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store", ...headers } });

const STATUS: Record<string, number> = { TS401: 401, TS402: 402, TS403: 403, TS404: 404, TS409: 409, TS423: 423, TS429: 429, rate_limited: 429, invalid_credentials: 401, wrong_code: 401, wrong_old_password: 403, account_suspended: 403, user_already_exists: 409, server_error: 500, resting: 503, TS503: 503 };
export const reply = (r: Result, headers: Record<string, string> = {}) => (r.error ? json(r.error, STATUS[r.error.code] ?? 422) : text(noEmoji(JSON.stringify(r.data)), headers));

/** The limit is counted afresh at 6 am in Dhaka (00:00 UTC). */
export const nextSix = () => (new Date().getUTCHours() >= 18 ? "আজ সকাল ৬টার" : "আগামীকাল সকাল ৬টার");
/** What a visitor gets when the core itself cannot answer: over the host's daily limit, or a fault. */
export const oops = (e: unknown) =>
  /Exceeded allowed|free tier/i.test(String(e))
    ? json({ code: "resting", message: `TSC-র server আজকের সীমায় পৌঁছে গেছে। ${nextSix()} পর আবার সব চলবে, কোনো তথ্য হারায়নি।` }, 503)
    : json({ code: "server_error", message: "server error" }, 500);

const COOKIE = "tsc_session";
const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
export const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
export const cookie = (value: string, days = 30) => `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${days * 86400}`;
export const newSession = async () => {
  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  return { hash: await sha256(token), cookie: { "set-cookie": cookie(token) } };
};
/** Hash of the visitor's session cookie, or null. */
export async function session(req: Request) {
  const token = req.headers.get("cookie")?.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{64})(?:;|$)`))?.[1];
  return token ? sha256(token) : null;
}
/** Browsers send Origin on every cross-site write; one that is not ours is refused. */
export const foreign = (req: Request) => {
  const o = req.headers.get("origin");
  return o !== null && o !== new URL(req.url).origin;
};
