// Rooms: each side stays on its own side, nothing private or rude gets in, and an admin has the last word.
import { beforeAll, expect, it } from "vitest";
import { call } from "../app.ts";
// @ts-expect-error plain module
import { openCore } from "./load.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
let core: any, admin: string, me: string, two: string, three: string, teacher: string;
const as = (uid: string | null, fn: string, args = {}) => core.tx(uid, (c: any) => call(c, fn, args));
beforeAll(() => {
  core = openCore();
  const all = (q: string) => core.raw.prepare(q).all().map((r: any) => r.user_id);
  admin = all("SELECT user_id FROM user_roles WHERE role = 'super_admin'")[0];
  [me, two, three] = all("SELECT s.user_id FROM student_profiles s JOIN user_profiles u ON u.user_id = s.user_id AND u.user_status = 'active' WHERE s.user_id NOT IN (SELECT user_id FROM user_roles WHERE role LIKE '%admin') LIMIT 3");
  teacher = all("SELECT user_id FROM teacher_profiles WHERE verification_status IN ('verified', 'active') AND user_id NOT IN (SELECT user_id FROM user_roles WHERE role LIKE '%admin') LIMIT 1")[0];
});

it("students and teachers have their own rooms; visitors none", () => {
  expect(as(me, "room_list").map((r: any) => r.code)).toEqual(["ssc", "hsc", "admission"]);
  expect(as(teacher, "room_list").map((r: any) => r.code)).toEqual(["teachers"]);
  expect(() => as(me, "room_read", { _room: "teachers" })).toThrow(/not your room/);
  expect(() => as(teacher, "room_send", { _room: "hsc", _body: "hello" })).toThrow(/not your room/);
  expect(() => as(null, "room_list")).toThrow();
});
it("numbers, links, rude words and secrets never get in", () => {
  for (const [body, why] of [["কল দাও 01712345678", /contact/], ["https://example.com/x দেখো", /contact/], ["তুই একটা হারামজাদা", /rude/], ["আমার password 123456", /secret/]] as const) expect(() => as(me, "room_send", { _room: "hsc", _body: body })).toThrow(why);
  expect(as(me, "room_read", { _room: "hsc" }).items).toHaveLength(0);
});
it("a message shows a short name and school only, and can be answered", () => {
  const a = as(me, "room_send", { _room: "hsc", _body: "ভেক্টরের অঙ্ক কেউ বোঝাবে?" }), b = as(two, "room_send", { _room: "hsc", _body: "আমি পারি", _reply: a.id });
  expect(b.reply.body).toContain("ভেক্টর");
  const seen = as(two, "room_read", { _room: "hsc" }).items[0];
  expect(Object.keys(seen.by).sort()).toEqual(["admin", "line", "name", "photo"]);
  expect(seen.by.photo).toBeNull();
  expect(JSON.stringify(seen)).not.toContain(me);
});
it("two reports hide a message, the admin can put it back or stop the writer", () => {
  const m = as(me, "room_send", { _room: "ssc", _body: "একটা কথা" });
  expect(() => as(me, "room_report", { _id: m.id })).toThrow();
  as(two, "room_report", { _id: m.id }); as(two, "room_report", { _id: m.id });
  expect(as(me, "room_read", { _room: "ssc" }).items).toHaveLength(1);
  as(three, "room_report", { _id: m.id });
  expect(as(me, "room_read", { _room: "ssc" }).items).toHaveLength(0);
  const f = as(admin, "admin_guard", {}).rows.find((r: any) => r.source === "room_messages");
  as(admin, "admin_guard_decide", { _id: f.id, _ok: true });
  expect(as(me, "room_read", { _room: "ssc" }).items).toHaveLength(1);
  expect(() => as(two, "admin_room_mute", { _user: me, _days: 7 })).toThrow();
  as(admin, "admin_room_mute", { _user: me, _days: 7 });
  expect(() => as(me, "room_send", { _room: "ssc", _body: "আবার" })).toThrow(/muted/);
  expect(as(me, "room_read", { _room: "ssc" }).muted_until).toBeTruthy();
  as(admin, "admin_room_mute", { _user: me, _days: 0 });
  as(me, "room_remove", { _id: m.id });
  as(admin, "admin_guard_decide", { _id: f.id, _ok: true });
  expect(as(me, "room_read", { _room: "ssc" }).items).toHaveLength(0);
});
it("nobody floods a room", () => {
  for (let i = 0; i < 8; i++) as(three, "room_send", { _room: "admission", _body: `কথা ${i}` });
  expect(() => as(three, "room_send", { _room: "admission", _body: "আরও" })).toThrow(/too fast/);
});
