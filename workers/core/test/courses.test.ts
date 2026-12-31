// Recorded courses: only an admin opens them, only buyers play them, and the money goes where it was promised.
import { beforeAll, expect, it } from "vitest";
import { call } from "../app.ts";
import { courseTick } from "../courses.ts";
// @ts-expect-error plain module
import { openCore } from "./load.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
let core: any, admin: string, me: string, two: string, teacher: string, other: string, id: string, code: string, ls: any[];
const as = (uid: string | null, fn: string, args = {}) => core.tx(uid, (c: any) => call(c, fn, args));
const get = (uid: string | null) => as(uid, "get_course", { _code: code });
const pay = (uid: string, trx: string) => {
  const r = as(uid, "course_buy", { _id: id }).payment_request_id;
  as(uid, "submit_payment_proof", { _request: r, _trx: trx, _sender: "01700000000" });
  as(admin, "admin_review_payment", { _request: r, _approve: true, _note: null });
  return r;
};
const file = (kind: string, name: string) => {
  const key = `${kind}s/${teacher}/${name}`;
  as(teacher, "register_upload", { _key: key, _kind: kind, _mime: "x/y", _size: 1000, _private: true });
  return key;
};
beforeAll(() => {
  core = openCore();
  const all = (q: string) => core.raw.prepare(q).all().map((r: any) => r.user_id);
  admin = all("SELECT user_id FROM user_roles WHERE role = 'super_admin'")[0];
  [me, two] = all("SELECT s.user_id FROM student_profiles s JOIN user_profiles u ON u.user_id = s.user_id AND u.user_status = 'active' LIMIT 2");
  [teacher, other] = all("SELECT user_id FROM teacher_profiles WHERE verification_status IN ('verified', 'active') LIMIT 2");
});
const base = { title: "HSC Physics: ভেক্টর", about: "ভেক্টরের পুরো অধ্যায়", goals_text: "এক\nদুই", subject: "physics", level: "HSC", price_bdt: 500 };

it("only a verified teacher makes a course; phone numbers and odd prices are refused", () => {
  expect(() => as(me, "course_save", { _p: base })).toThrow();
  expect(() => as(teacher, "course_save", { _p: { ...base, about: "কল করুন 01712345678" } })).toThrow();
  expect(() => as(teacher, "course_save", { _p: { ...base, price_bdt: 50 } })).toThrow(/price/);
  id = as(teacher, "course_save", { _p: base });
  expect(() => as(other, "course_save", { _p: { ...base, id } })).toThrow(/not yours/);
});
it("a paid lesson cannot be a YouTube link, and somebody else's file cannot be used", () => {
  const l = { course_id: id, module: "অধ্যায় ১", title: "শুরু" };
  expect(() => as(teacher, "lesson_save", { _p: { ...l, kind: "youtube", link: "https://youtu.be/dQw4w9WgXcQ", free: false } })).toThrow(/free/);
  expect(() => as(teacher, "lesson_save", { _p: { ...l, kind: "video", file_key: "courses/x/y.mp4" } })).toThrow();
  as(teacher, "lesson_save", { _p: { ...l, kind: "youtube", link: "https://youtu.be/dQw4w9WgXcQ", free: true, seconds: 60 } });
  expect(() => as(teacher, "course_submit", { _id: id, _own: true })).toThrow(/3 lessons/);
  for (let i = 0; i < 6; i++) as(teacher, "lesson_save", { _p: { ...l, title: `ক্লাস ${i}`, kind: i === 5 ? "pdf" : "video", file_key: file(i === 5 ? "note" : "course", `v${i}`), seconds: 600 } });
  ls = as(teacher, "teach_courses").courses[0].items;
  code = as(teacher, "teach_courses").courses[0].code;
  expect(ls.length).toBe(7);
  expect(as(teacher, "lesson_move", { _id: ls[2].id, _up: true })).toBe(true);
  expect(as(teacher, "teach_courses").courses[0].items[1].id).toBe(ls[2].id);
});
it("nothing is public before the admin says yes", () => {
  expect(get(null)).toBeNull();
  as(teacher, "course_submit", { _id: id, _own: true });
  expect(as(null, "list_courses").length).toBe(0);
  expect(() => as(teacher, "admin_course_review", { _id: id, _ok: true })).toThrow();
  as(admin, "admin_course_review", { _id: id, _ok: true });
  expect(as(null, "list_courses")[0]).toMatchObject({ code, lessons: 7, free: 1 });
});
it("a visitor sees the free lesson only; no answer ever carries a file's place", () => {
  const x = get(null);
  expect(x.items.filter((l: any) => l.open).length).toBe(1);
  expect(JSON.stringify([x, as(null, "list_courses")])).not.toMatch(/courses\/|file_key/);
  expect(as(me, "course_file", { _lesson: ls[1].id })).toBeNull();
  expect(() => as(me, "course_open", { _lesson: ls[1].id })).toThrow(/buyers/);
});
it("a buyer watches; the teacher is paid 70% after three days, once", () => {
  pay(me, "QACOURSE01");
  expect(as(me, "course_open", { _lesson: ls[1].id }).stamp).toMatch(/^S/);
  expect(as(me, "course_file", { _lesson: ls[1].id }).key).toMatch(/^courses\//);
  as(me, "course_progress", { _lesson: ls[1].id, _seconds: 600, _done: true });
  expect(as(me, "my_courses")[0]).toMatchObject({ done: 1, lessons: 7, status: "active", month: { lessons: 1, seconds: 600 } });
  const bal = () => as(teacher, "seller_dashboard").balance, was = bal();
  core.tx(null, courseTick);
  expect(bal()).toBe(was);
  core.raw.prepare("UPDATE course_buys SET paid_at = ? WHERE buyer_id = ?").run(new Date(Date.now() - 4 * 864e5).toISOString(), me);
  core.tx(null, courseTick);
  core.tx(null, courseTick);
  expect(bal()).toBe(was + 350);
  expect(get(me).buy.can_refund).toBe(false);
});
it("money back inside three days, until a fifth of it was opened", () => {
  const r = pay(two, "QACOURSE02");
  for (const i of [1, 2]) as(two, "course_open", { _lesson: ls[i].id });
  const b = get(two).buy;
  expect(b.can_refund).toBe(true);
  as(two, "course_open", { _lesson: ls[3].id });
  expect(() => as(two, "course_refund", { _id: b.id })).toThrow(/over/);
  core.raw.prepare("DELETE FROM course_seen WHERE user_id = ?").run(two);
  as(two, "course_refund", { _id: b.id });
  expect(core.raw.prepare("SELECT status FROM payment_requests WHERE id = ?").get(r).status).toBe("refund_due");
  expect(as(two, "course_file", { _lesson: ls[1].id })).toBeNull();
  expect(as(two, "course_buy", { _id: id }).payment_request_id).not.toBe(r);
});
it("changes to a live course wait for the admin; sold lessons cannot vanish", () => {
  as(teacher, "course_save", { _p: { ...base, id, price_bdt: 700 } });
  expect(get(null).price_bdt).toBe(500);
  as(admin, "admin_course_review", { _id: id, _ok: true });
  expect(get(null).price_bdt).toBe(700);
  expect(() => as(teacher, "lesson_remove", { _id: ls[1].id })).toThrow(/paid/);
  as(teacher, "lesson_save", { _p: { course_id: id, module: "অধ্যায় ২", title: "নতুন", kind: "video", file_key: file("course", "new") } });
  expect(get(me).items.length).toBe(7);
  const l = as(teacher, "teach_courses").courses[0].items.at(-1);
  as(admin, "admin_lesson_review", { _id: l.id, _ok: true });
  expect(get(me).items.length).toBe(8);
  // A new version of a live lesson waits, while the old one keeps playing.
  const was = as(me, "course_file", { _lesson: ls[1].id }).key;
  as(teacher, "lesson_save", { _p: { id: ls[1].id, course_id: id, module: "অধ্যায় ১", title: "ভালো করা", kind: "video", file_key: file("course", "better"), seconds: 700 } });
  expect(as(me, "course_file", { _lesson: ls[1].id, _next: true }).key).toBe(was);
  expect(as(admin, "course_file", { _lesson: ls[1].id, _next: true }).key).toMatch(/better$/);
  expect(as(admin, "admin_kpis")?.courses_pending ?? 1).toBe(1);
  as(admin, "admin_lesson_review", { _id: ls[1].id, _ok: true });
  expect(as(me, "course_file", { _lesson: ls[1].id }).key).toMatch(/better$/);
});
it("buyers review; a closed course stays open for them", () => {
  expect(() => as(two, "course_review", { _id: id, _rating: 5 })).toThrow(/buyers/);
  as(me, "course_review", { _id: id, _rating: 4, _comment: "ভালো" });
  expect(get(null)).toMatchObject({ rating: 4, reviews: 1 });
  as(teacher, "course_submit", { _id: id, _close: true });
  expect(get(null)).toBeNull();
  expect(get(me).items.length).toBe(8);
  expect(as(me, "course_open", { _lesson: ls[1].id }).done).toBe(true);
});
