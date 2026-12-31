// Alap-Salap: nothing private goes public before an admin's yes, and silence from the model is never a yes.
import { beforeAll, expect, it } from "vitest";
import { call } from "../app.ts";
import { talkDone, talkRead, talkRule, talkTake } from "../talk.ts";
// @ts-expect-error plain module
import { openCore } from "./load.mjs";

/* eslint-disable @typescript-eslint/no-explicit-any */
let core: any, admin: string, me: string, two: string, post: string;
const as = (uid: string | null, fn: string, args = {}) => core.tx(uid, (c: any) => call(c, fn, args));
const read = (raw: string) => core.tx(null, (c: any) => { const l = talkTake(c); talkDone(c, l, talkRead(raw, l)); return l; });
const shown = () => as(null, "community_feed", {}).find((p: any) => p.id === post)?.comments.map((m: any) => m.body) ?? [];
const say = (body: string) => as(two, "comment_post", { _post: post, _body: body });
const held = (ref: string) => as(admin, "admin_guard", {}).rows.find((r: any) => r.ref === ref);
beforeAll(() => {
  core = openCore();
  const all = (q: string) => core.raw.prepare(q).all().map((r: any) => r.user_id);
  admin = all("SELECT user_id FROM user_roles WHERE role = 'super_admin'")[0];
  [me, two] = all("SELECT s.user_id FROM student_profiles s JOIN user_profiles u ON u.user_id = s.user_id AND u.user_status = 'active' WHERE s.user_id NOT IN (SELECT user_id FROM user_roles WHERE role LIKE '%admin') LIMIT 2");
});

it("rules catch private details and leave study talk alone", () => {
  for (const t of ["কল দাও ০১৭১২৩৪৫৬৭৮", "শূন্য এক সাত এক দুই তিন চার পাঁচ ছয় সাত আট", "mail koro abc@x.com", "আমার পাসওয়ার্ড: abcdef", "password is hunter", "বাসা নং ১২, রোড নং ৫", "আমার জন্ম তারিখ ১২ মে ২০১০", "NID 1234567890", "তুই একটা হারামজাদা"]) expect(talkRule(t), t).not.toBeNull();
  for (const t of ["ভেক্টরের অঙ্ক কেউ বোঝাবে?", "আমি HSC 2027, GPA 5.00 চাই", "x² + 5x + 6 = 0 সমাধান করো", "Facebook কম চালিয়ে পড়ায় মন দাও", "বাড়ি ফিরে পড়তে বসি", "রোড accident নিয়ে রচনা"]) expect(talkRule(t), t).toBeNull();
});
it("a post waits for the admin, who sees what was found in it", () => {
  const p = as(me, "create_post", { _category: "question", _body: "HSC-র পড়া কীভাবে গুছাব? কল ০১৭১২৩৪৫৬৭৮" });
  post = p.id;
  expect(p.state).toBe("wait");
  expect(as(null, "community_feed", {}).some((x: any) => x.id === post)).toBe(false);
  expect(as(admin, "admin_content_queue").posts.find((x: any) => x.id === post).found).toMatch(/ফোন/);
  as(admin, "admin_guard_decide", { _id: held(post).id, _ok: true });
  expect(as(null, "community_feed", {}).some((x: any) => x.id === post)).toBe(true);
  expect(held(post)).toBeUndefined();
});
it("a clean comment opens once it is read, not before", () => {
  expect(say("সকালে গণিত, রাতে রসায়ন").state).toBe("check");
  expect(shown()).toEqual([]);
  read('{"found":[]}');
  expect(shown()).toEqual(["সকালে গণিত, রাতে রসায়ন"]);
});
it("a comment with private details waits; the admin's yes opens it, a no keeps it out", () => {
  const a = say("আমাকে এই নম্বরে কল দাও 01712345678");
  expect(a.state).toBe("wait");
  read('{"found":[]}');
  expect(shown()).toHaveLength(1);
  expect(() => as(two, "admin_guard_decide", { _id: held(a.id).id, _ok: true })).toThrow(/admin/);
  as(admin, "admin_guard_decide", { _id: held(a.id).id, _ok: true });
  expect(shown()).toHaveLength(2);
  const b = say("রহিমের বাবা অসুস্থ, টাকা নেই");
  read('{"found":[{"i":0,"kind":"secret","why":"অন্যের ব্যক্তিগত কথা"}]}');
  expect(held(b.id).why).toBe("অন্যের ব্যক্তিগত কথা");
  as(admin, "admin_guard_decide", { _id: held(b.id).id, _ok: false });
  expect(shown()).toHaveLength(2);
  expect(core.raw.prepare("SELECT comment_count AS n FROM community_posts WHERE id = ?").get(post).n).toBe(2);
});
it("no answer, or a broken one, never opens a text; after three tries an admin is asked", () => {
  const m = say("একটা সাধারণ কথা");
  read(""); read("I think it is fine");
  expect(shown()).toHaveLength(2);
  expect(held(m.id)).toBeUndefined();
  read('{"found":"none"}');
  expect(shown()).toHaveLength(2);
  expect(held(m.id).kind).toBe("unread");
  expect(read("")).toHaveLength(0);
});
it("the content page's yes also clears the mark and the queue", () => {
  const p = as(me, "create_post", { _category: "thought", _body: "আজ একটা অধ্যায় শেষ করলাম" });
  expect(p.state).toBe("check");
  read('{"found":[{"i":0,"kind":"contact","why":"সন্দেহ"}]}');
  as(admin, "admin_moderate_post", { _id: p.id, _status: "approved" });
  expect(held(p.id)).toBeUndefined();
  as(admin, "admin_moderate_post", { _id: p.id, _status: null, _pinned: true });
  expect(as(null, "community_feed", {})[0]).toMatchObject({ id: p.id, pinned: true });
});
