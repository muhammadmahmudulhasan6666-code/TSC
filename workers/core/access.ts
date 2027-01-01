// Who is signed in where, and the second step of an admin's login: a six-digit code sent by e-mail.
import { strike, throttle } from "./app.ts";
import { type Ctx, audit, fail, isAdmin, later, notify } from "./util.ts";

const TEN_MINUTES = 6e5, TRIES = 5;

/** "Chrome · Windows" from the browser's own description. Only this short name is kept. */
export function deviceName(ua: string): string {
  const os = /Android/i.test(ua) ? "Android" : /iPhone|iPad|iPod/i.test(ua) ? "iPhone" : /Windows/i.test(ua) ? "Windows" : /Mac OS/i.test(ua) ? "Mac" : /CrOS/i.test(ua) ? "Chromebook" : /Linux/i.test(ua) ? "Linux" : "";
  const app = /FBAN|FBAV/i.test(ua) ? "Facebook" : /Edg(e|A|iOS)?\//i.test(ua) ? "Edge" : /SamsungBrowser/i.test(ua) ? "Samsung Internet" : /OPR\/|Opera/i.test(ua) ? "Opera" : /Firefox|FxiOS/i.test(ua) ? "Firefox" : /Chrome|CriOS/i.test(ua) ? "Chrome" : /Safari/i.test(ua) ? "Safari" : "";
  return [app, os].filter(Boolean).join(" · ") || "অজানা device";
}

/** Writes the device on a fresh session, and tells the owner when it is one their other sessions have not seen. */
export function nameDevice(c: Ctx, session: string, user: string, device: string) {
  const others = c.db.all("SELECT device FROM sessions WHERE user_id = ? AND token_hash <> ? AND device IS NOT NULL AND expires_at > ?", user, session, c.db.now);
  c.db.update("sessions", { device }, { token_hash: session });
  if (others.length && !others.some((s) => s.device === device))
    notify(c, user, "security", "নতুন device থেকে login হয়েছে", `${device} থেকে আপনার account-এ ঢোকা হয়েছে। আপনি না হলে এখনই password বদলান, তাহলে বাকি সব device থেকে logout হয়ে যাবে।`, { link: "/dashboard/profile#security" });
}

// ── The second step ── Only for admins: it is their account that opens everyone's data.
export const needsCode = (c: Ctx, user: string) => isAdmin({ db: c.db, uid: user }) && c.db.has("two_step", { user_id: user });
export function startCode(c: Ctx, session: string, user: string, codeHash: string, device: string, purpose: "login" | "on") {
  throttle(c, `c:${user}`);
  strike(c, `c:${user}`);
  c.db.del("login_codes", ["expires_at < ? OR user_id = ?", c.db.now, user]);
  c.db.insert("login_codes", { token_hash: session, user_id: user, code_hash: codeHash, purpose, device, tries: 0, expires_at: later(c, TEN_MINUTES) });
}
/** The user behind a right code. A wrong one returns null, and is counted: call it in a transaction that is not rolled back. */
export function takeCode(c: Ctx, session: string, codeHash: string, purpose: "login" | "on"): { user: string; device: string } | null {
  const r = c.db.get("login_codes", { token_hash: session, purpose });
  if (!r || r.expires_at < c.db.now || r.tries >= TRIES) fail("code expired", "code_expired");
  if (r!.code_hash !== codeHash) {
    c.db.update("login_codes", { tries: r!.tries + 1 }, { token_hash: session });
    return null;
  }
  c.db.del("login_codes", { token_hash: session });
  return { user: r!.user_id, device: r!.device };
}

// ── The list in the profile ──
export function access(c: Ctx, session: string) {
  return {
    admin: isAdmin(c), two_step: c.db.has("two_step", { user_id: c.uid }), first_password: Boolean(c.db.val("SELECT needs_password_setup FROM user_profiles WHERE user_id = ?", c.uid)),
    devices: c.db.all("SELECT token_hash, device, created_at FROM sessions WHERE user_id = ? AND expires_at > ? ORDER BY created_at DESC LIMIT 20", c.uid, c.db.now).map((s) => ({ id: s.token_hash.slice(0, 16), device: s.device, at: s.created_at, here: s.token_hash === session })),
  };
}
/** Signs one other device out, or all of them. */
export const signOut = (c: Ctx, session: string, id: string | null) =>
  c.db.del("sessions", id ? ["user_id = ? AND token_hash <> ? AND substr(token_hash, 1, 16) = ?", c.uid, session, id] : ["user_id = ? AND token_hash <> ?", c.uid, session]);
export function setTwoStep(c: Ctx, on: boolean) {
  if (!isAdmin(c)) fail("admins only", "TS403");
  if (on) c.db.insert("two_step", { user_id: c.uid, created_at: c.db.now }, true);
  else c.db.del("two_step", { user_id: c.uid });
  audit(c, on ? "two_step_on" : "two_step_off", "auth_users", c.uid);
}
