// Sign-in: GET me · POST login, signup, logout, reset (mail a link), reset-check, reset-save, password, code (second step), devices, two-step. See Core in workers/core.
import { type Env, cookie, core, foreign, json, oops, newSession, reply, session } from "../../_lib/core";

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  const url = new URL(request.url), route = url.pathname.slice("/api/auth/".length);
  try {
    const me = await session(request), db = core(env, request);
    if (request.method === "GET" && route === "me") return me ? reply(await db.me(me)) : json(null);
    if (request.method !== "POST") return json({ code: "TS404", message: "not found" }, 404);
    if (foreign(request)) return json({ code: "TS403", message: "forbidden" }, 403);
    const b = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
    const ip = request.headers.get("cf-connecting-ip") ?? "?", ua = (request.headers.get("user-agent") ?? "").slice(0, 400);
    if (route === "login" || route === "signup" || route === "reset-save") {
      const s = await newSession();
      const r = route === "login" ? await db.login(b, ip, s.hash, ua, url.origin) : route === "signup" ? await db.signup(b, ip, s.hash, ua) : await db.resetSave(String(b.token ?? ""), b.password, s.hash, ua);
      return reply(r, s.cookie);
    }
    if (route === "code") return reply(await db.loginCode(me, b.code));
    if (route === "devices") return reply(await db.access(me, b));
    if (route === "two-step") return reply(await db.twoStep(me, b, ua, url.origin));
    if (route === "logout") return reply(await db.logout(me), { "set-cookie": cookie("", 0) });
    if (route === "reset") return reply(await db.resetMail(b, ip, url.origin, me));
    if (route === "reset-link") return reply(await db.resetLink(String(b.user ?? ""), url.origin, me));
    if (route === "reset-check") return reply(await db.resetCheck(String(b.token ?? "")));
    if (route === "password") return reply(await db.changePassword(me, b.password, b.old));
    return json({ code: "TS404", message: "not found" }, 404);
  } catch (e) {
    console.error("auth", e);
    return oops(e);
  }
};
