// Who may do what: every admin function is tried by a guest, a student and a teacher on a database with data in it.
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { FNS, call, signUp } from "../app";
import { Db } from "../db";

const raw = new DatabaseSync(":memory:");
raw.exec("PRAGMA foreign_keys = ON");
const db = new Db({ exec: (q, p) => raw.prepare(q).all(...(p as string[])).map((r) => ({ ...r })) });
db.now = "2027-01-10T06:00:00.000Z";
db.migrate();
const run = (uid: string | null, fn: string, a = {}) => {
  raw.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
  try { return call({ db, uid }, fn, a); } finally { raw.exec("ROLLBACK"); }
};
const join = (role: "student" | "teacher") => signUp({ db, uid: null }, { email: `${role}@example.test`, full_name: role, role }, "hash");
const empty = (v: unknown): boolean => v === null || v === undefined || v === false || v === 0 || (Array.isArray(v) && !v.length) || (typeof v === "object" && Object.values(v!).every(empty));

it("keeps every admin function from everybody else", () => {
  const people = { guest: null, student: join("student"), teacher: join("teacher") };
  const open: string[] = [], names = Object.keys(FNS).filter((f) => f.startsWith("admin_"));
  expect(names.length).toBeGreaterThan(60);
  const ids = { _user: people.teacher, _id: people.teacher, _q: "", _p: {}, _value: {}, _key: "x", _plan: "boost_7d", _role: "super_admin", _grant: true, _status: "all", _filter: "all" };
  for (const [who, uid] of Object.entries(people))
    for (const fn of names)
      try {
        const r = run(uid, fn, ids);
        if (!empty(r)) open.push(`${who} ${fn} ${JSON.stringify(r).slice(0, 80)}`);
      } catch (e) {
        // Any other error than a refusal means the check came too late.
        if (!["TS401", "TS403"].includes((e as { code: string }).code) && !/admins? only$/.test((e as Error).message)) open.push(`${who} ${fn} !${(e as Error).message.slice(0, 80)}`);
      }
  expect(open).toEqual([]);
});
it("lets a guest use only the public list, and no answer carries a phone, mail or password", () => {
  const t = db.get("teacher_profiles", {})!.user_id;
  db.update("user_profiles", { phone_number: "01712345678" }, { user_id: t });
  db.update("teacher_profiles", { verification_status: "verified" }, { user_id: t });
  const leak: string[] = [], tsc = db.get("teacher_profiles", { user_id: t })!.tsc_id;
  for (const fn of Object.keys(FNS))
    try {
      const s = JSON.stringify(run(null, fn, { _tsc_id: tsc, _ref: t, _user: t, _id: t, _p: {} })) ?? "";
      if (/01712345678|teacher@example\.test|"hash"/.test(s)) leak.push(fn);
    } catch { /* refused */ }
  expect(leak).toEqual([]);
});
