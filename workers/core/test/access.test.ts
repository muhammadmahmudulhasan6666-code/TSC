// Devices and the second login step, on node:sqlite.
import { DatabaseSync } from "node:sqlite";
import { beforeEach, expect, it } from "vitest";
import { access, deviceName, nameDevice, needsCode, setTwoStep, signOut, startCode, takeCode } from "../access";
import { openSession, sessionUser, signUp } from "../app";
import { Db } from "../db";

let db: Db, raw: DatabaseSync, at: number, boss: string, pupil: string;
type C = { db: Db; uid: string | null };
function tx<T>(uid: string | null, f: (c: C) => T): T {
  db.now = new Date(at).toISOString();
  raw.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
  try { const r = f({ db, uid }); raw.exec("COMMIT"); return r; } catch (e) { raw.exec("ROLLBACK"); throw e; }
}
const code = (f: () => unknown) => { try { f(); return "no error"; } catch (e: any) { return e.code ?? String(e); } };
beforeEach(() => {
  at = Date.parse("2027-01-02T04:00:00Z");
  raw = new DatabaseSync(":memory:");
  db = new Db({ exec: (q, p) => { const s = raw.prepare(q); return s.columns().length ? (s.all(...(p as any[])) as any[]).map((r) => ({ ...r })) : (s.run(...(p as any[])), []); } });
  db.now = new Date(at).toISOString();
  db.migrate();
  boss = tx(null, (c) => signUp(c, { email: "boss@example.test", full_name: "Boss", role: "student" }, "h"));
  pupil = tx(null, (c) => signUp(c, { email: "rafi@example.test", full_name: "Rafi", role: "student" }, "h"));
  tx(null, (c) => c.db.insert("user_roles", { user_id: boss, role: "super_admin" }));
});

it("names devices shortly", () => {
  expect(deviceName("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0 Safari/537.36 Edg/143.0")).toBe("Edge · Windows");
  expect(deviceName("Mozilla/5.0 (Linux; Android 15; SM-A165F) AppleWebKit/537.36 Chrome/143.0 Mobile Safari/537.36")).toBe("Chrome · Android");
  expect(deviceName("")).toBe("অজানা device");
});
it("tells the owner about a new device once, and not about the first or a known one", () => {
  const enter = (s: string, d: string) => tx(null, (c) => (openSession(c, s, pupil), nameDevice(c, s, pupil, d)));
  const told = () => db.count("notifications", { user_id: pupil, type: "security" });
  enter("a".repeat(64), "Chrome · Android");
  expect(told()).toBe(0);
  enter("b".repeat(64), "Edge · Windows");
  expect(told()).toBe(1);
  enter("c".repeat(64), "Edge · Windows");
  expect(told()).toBe(1);
});
it("signs out only one's own other devices", () => {
  const S = ["a", "b", "c", "d"].map((x) => x.repeat(64));
  tx(null, (c) => { S.slice(0, 3).forEach((s) => openSession(c, s, pupil)); openSession(c, S[3], boss); });
  expect(tx(pupil, (c) => access(c, S[0])).devices).toHaveLength(3);
  tx(pupil, (c) => signOut(c, S[0], S[3].slice(0, 16))); // somebody else's
  expect(tx(null, (c) => sessionUser(c, S[3]))).toBe(boss);
  tx(pupil, (c) => signOut(c, S[0], S[1].slice(0, 16)));
  expect(tx(null, (c) => [sessionUser(c, S[1]), sessionUser(c, S[2])])).toEqual([null, pupil]);
  tx(pupil, (c) => signOut(c, S[0], null));
  expect(tx(null, (c) => [sessionUser(c, S[0]), sessionUser(c, S[2])])).toEqual([pupil, null]);
});
it("the second step: admins only, one use, five tries, ten minutes, its own session and purpose", () => {
  expect(code(() => tx(pupil, (c) => setTwoStep(c, true)))).toBe("TS403");
  expect(tx(null, (c) => needsCode(c, boss))).toBe(false);
  tx(boss, (c) => setTwoStep(c, true));
  expect(tx(null, (c) => needsCode(c, boss))).toBe(true);
  const begin = () => tx(null, (c) => startCode(c, "s", boss, "right", "Chrome · Windows", "login"));
  begin();
  expect(code(() => tx(null, (c) => takeCode(c, "other", "right", "login")))).toBe("code_expired");
  expect(code(() => tx(null, (c) => takeCode(c, "s", "right", "on")))).toBe("code_expired");
  expect(tx(null, (c) => takeCode(c, "s", "wrong", "login"))).toBeNull();
  expect(tx(null, (c) => takeCode(c, "s", "right", "login"))).toEqual({ user: boss, device: "Chrome · Windows" });
  expect(code(() => tx(null, (c) => takeCode(c, "s", "right", "login")))).toBe("code_expired");
  begin();
  for (let i = 0; i < 5; i++) tx(null, (c) => takeCode(c, "s", "wrong", "login"));
  expect(code(() => tx(null, (c) => takeCode(c, "s", "right", "login")))).toBe("code_expired");
  begin();
  at += 11 * 6e4;
  expect(code(() => tx(null, (c) => takeCode(c, "s", "right", "login")))).toBe("code_expired");
  at += 3e6;
  for (let i = 0; i < 6; i++) begin();
  expect(code(begin)).toBe("rate_limited");
});
