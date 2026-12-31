// Rooms: students talk with students, teachers with teachers. Group rooms only, never one to one: many members are minors.
// No numbers, links or photos; bad words never get in, a reported message is hidden until an admin has looked.
import type { Row } from "./db.ts";
import { flag, textRule } from "./guard.ts";
import { shortName } from "./league.ts";
import { type Ctx, DAY, H, ago, audit, card, fail, int, isAdmin, left, mustAdmin, mustLogin, noContact, notify, nt, str, verifiedTeacher } from "./util.ts";

export const ROOMS = { ssc: "student", hsc: "student", admission: "student", teachers: "teacher" } as const;
type Room = keyof typeof ROOMS;
const REPORTS = 2; // this many members are enough to hide a message at once
const isStudent = (c: Ctx, u: string) => c.db.has("student_profiles", { user_id: u });
const allowed = (c: Ctx, r: Room) => isAdmin(c) || (ROOMS[r] === "student" ? isStudent(c, c.uid!) : verifiedTeacher(c, c.uid));
const mine = (c: Ctx) => (Object.keys(ROOMS) as Room[]).filter((r) => allowed(c, r));
function enter(c: Ctx, v: unknown): Room {
  mustLogin(c);
  const r = str(v) as Room;
  if (!Object.hasOwn(ROOMS, r ?? "")) fail("no such room", "TS404");
  if (!allowed(c, r)) fail("not your room", "TS403");
  return r;
}
const mute = (c: Ctx, u: string): string | null => c.db.val("SELECT until FROM room_mutes WHERE user_id = ? AND until > ?", u, c.db.now);
/** Students show a short name and school; teachers their public card. */
function who(c: Ctx, u: string): Row {
  const s = c.db.get("student_profiles", { user_id: u });
  if (s) return c.db.has("student_privacy", { user_id: u, hidden: 1 }) ? { name: null, line: null, photo: null, admin: false } : { name: shortName(s.full_name), line: nt(s.institution_name), photo: null, admin: false };
  const t = card(c, u);
  return t.kind === "teacher" ? { name: t.full_name, line: t.line, photo: t.photo_url, admin: false } : { name: "TSC", line: null, photo: null, admin: true };
}
const view = (c: Ctx, list: Row[]) => {
  const seen = new Map<string, Row>(), of = (u: string) => seen.get(u) ?? (seen.set(u, who(c, u)), seen.get(u)!);
  return list.map((m) => {
    const q = m.reply_to ? c.db.get("room_messages", { id: m.reply_to, status: "shown" }) : null;
    return { id: m.id, body: m.body, at: m.created_at, mine: m.user_id === c.uid, by: of(m.user_id), reply: q ? { name: of(q.user_id).name, body: left(q.body, 90) } : null };
  });
};

export const rooms: Record<string, (c: Ctx, a: any) => any> = {
  room_list(c) {
    mustLogin(c);
    return mine(c).map((code) => ({
      code, today: c.db.count("room_messages", ["room = ? AND status = 'shown' AND created_at > ?", code, ago(c, DAY)]),
      last: c.db.val("SELECT substr(body, 1, 80) FROM room_messages WHERE room = ? AND status = 'shown' ORDER BY created_at DESC LIMIT 1", code),
    }));
  },
  /** The latest sixty, or sixty before `_before`. */
  room_read(c, a) {
    const r = enter(c, a._room), before = str(a._before) ?? "9";
    const list = c.db.all("SELECT * FROM room_messages WHERE room = ? AND status = 'shown' AND created_at < ? ORDER BY created_at DESC LIMIT 61", r, before);
    return { items: view(c, list.slice(0, 60).reverse()), more: list.length > 60, muted_until: mute(c, c.uid!) };
  },
  room_send(c, a) {
    const r = enter(c, a._room), me = c.uid!, D = c.db, body = left(str(a._body)?.trim(), 600);
    if (!body) fail("empty", "TS422");
    if (mute(c, me)) fail("muted", "TS403");
    noContact(body);
    const bad = textRule(body!);
    if (bad) fail(bad.kind === "secret" ? "secret" : "rude", "TS422");
    if (D.count("room_messages", ["user_id = ? AND created_at > ?", me, ago(c, 60e3)]) >= 8 || D.count("room_messages", ["user_id = ? AND created_at > ?", me, ago(c, DAY)]) >= 200) fail("too fast", "TS429");
    const reply = str(a._reply);
    const m = D.insert("room_messages", { id: crypto.randomUUID(), room: r, user_id: me, body, reply_to: reply && D.has("room_messages", { id: reply, room: r }) ? reply : null, status: "shown", created_at: D.now })!;
    return view(c, [m])[0];
  },
  room_remove(c, a) {
    if (!c.db.update("room_messages", { status: "removed" }, { id: str(a._id), user_id: mustLogin(c), status: "shown" }).length) fail("not yours", "TS404");
    return true;
  },
  room_report(c, a) {
    const D = c.db, me = mustLogin(c), m = D.get("room_messages", { id: str(a._id), status: "shown" }) ?? fail("not found", "TS404");
    enter(c, m.room);
    if (m.user_id === me) fail("your own", "TS422");
    D.insert("room_reports", { message_id: m.id, user_id: me, created_at: D.now }, true);
    const n = D.count("room_reports", { message_id: m.id });
    flag(c, { source: "room_messages", ref: m.id, kind: "abuse", high: false, why: "আড্ডা ঘরের সদস্য report করেছেন" }, m.user_id, m.body);
    if (n >= REPORTS || isAdmin(c)) D.update("room_messages", { status: "hidden" }, { id: m.id });
    return true;
  },
  /** Stops someone writing in every room for some days; 0 lifts it. They can still read. */
  admin_room_mute(c, a) {
    mustAdmin(c);
    const D = c.db, u = str(a._user) ?? fail("no user", "TS422"), days = Math.min(365, Math.max(0, int(a._days) ?? 0));
    if (!D.has("auth_users", { id: u })) fail("no user", "TS404");
    D.del("room_mutes", { user_id: u });
    if (days) {
      D.insert("room_mutes", { user_id: u, until: new Date(Date.parse(D.now) + days * 24 * H).toISOString(), created_at: D.now });
      notify(c, u, "community", "আড্ডা ঘরে লেখা আপাতত বন্ধ", `${days} দিন পর আবার লিখতে পারবেন। কোনো প্রশ্ন থাকলে admin-কে জানান।`, { link: "/support" });
    }
    audit(c, days ? "room_muted" : "room_unmuted", "room_mutes", u, { days });
    return true;
  },
};
