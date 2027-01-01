// The admin's desk: notes with a price both sides agree on, the question checking engine, support answers, the board.
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { call, signUp } from "../app";
import { checkDone, checkRead, checkSettle, checkState, checkTake } from "../check";
import { Db } from "../db";
import { doneLetter, takeLetter } from "../support";

const raw = new DatabaseSync(":memory:");
raw.exec("PRAGMA foreign_keys = ON");
const db = new Db({ exec: (q, p) => raw.prepare(q).all(...(p as string[])).map((r) => ({ ...r })) });
db.now = "2027-01-10T06:00:00.000Z";
db.migrate();
const run = (uid: string | null, fn: string, a = {}) => {
  raw.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
  try { const r = call({ db, uid }, fn, a); raw.exec("COMMIT"); return r; } catch (e) { raw.exec("ROLLBACK"); throw e; }
};
const c = { db, uid: null };
const join = (n: string) => signUp(c, { email: `${n}@example.test`, full_name: n, role: "student" }, "hash");
const admin = join("boss"), writer = join("writer"), buyer = join("buyer");
db.insert("user_roles", { user_id: admin, role: "super_admin" });
const file = (who: string, kind: string, key: string) => db.insert("media_files", { key, owner_id: who, kind, mime: "application/pdf", size_bytes: 9, is_private: kind === "note" });
const note = (id: string) => db.get("notes", { id })!;
const send = (p = {}) => run(writer, "submit_note", { _p: { terms: true, title: "Vector", price_bdt: 200, pages: 20, full_key: "notes/w/1.pdf", ...p } }).id as string;
file(writer, "note", "notes/w/1.pdf");
file(writer, "note", "notes/w/2.pdf");

it("needs the agreement and the file", () => {
  expect(() => run(writer, "submit_note", { _p: { title: "x", price_bdt: 10, full_key: "notes/w/1.pdf" } })).toThrow("agreement");
  expect(() => send({ full_key: "" })).toThrow("PDF");
  expect(() => send({ full_key: "notes/other/1.pdf" })).toThrow("bad file");
  expect(() => send({ description: "call 01712345678" })).toThrow("contact");
});

it("goes live only at a price both sides said yes to", () => {
  const id = send();
  expect(run(admin, "admin_note_step", { _id: id, _do: "live", _price: 120 })).toBe("offer");
  expect(note(id)).toMatchObject({ status: "draft", stage: "offer", offer_bdt: 120, price_bdt: 200 });
  expect(() => run(buyer, "buy_note", { _note: id })).toThrow("not available");
  expect(() => run(buyer, "note_reply", { _note: id, _do: "accept", _terms: true })).toThrow("not yours");
  expect(() => run(writer, "note_reply", { _note: id, _do: "accept" })).toThrow("agreement");
  run(writer, "note_reply", { _note: id, _do: "counter", _price: 150, _terms: true, _text: "একটু বাড়ান" });
  expect(note(id)).toMatchObject({ status: "pending_review", stage: "counter", offer_bdt: 150 });
  expect(run(admin, "admin_note_step", { _id: id, _do: "live", _price: 150 })).toBe("live");
  expect(note(id)).toMatchObject({ status: "live", stage: null, price_bdt: 150, offer_bdt: null });
  expect(() => run(writer, "note_reply", { _note: id, _do: "accept", _terms: true })).toThrow("no open price");
  expect(run(writer, "my_notes")[0].thread.map((t: any) => t.kind)).toEqual(["submitted", "offer", "counter", "live"]);
});

it("sends an old note without the agreement to its writer, even at the writer's own price", () => {
  const id = send();
  db.update("notes", { terms_at: null }, { id });
  expect(run(admin, "admin_note_step", { _id: id, _do: "live" })).toBe("offer");
  run(writer, "note_reply", { _note: id, _do: "accept", _terms: true });
  expect(note(id)).toMatchObject({ status: "live", price_bdt: 200 });
});

it("keeps the checked version on sale while an edit waits", () => {
  const id = send();
  run(admin, "admin_note_step", { _id: id, _do: "live" });
  send({ id, title: "Vector 2", price_bdt: 300, full_key: "notes/w/2.pdf" });
  expect(note(id)).toMatchObject({ status: "live", title: "Vector", price_bdt: 200, full_key: "notes/w/1.pdf" });
  expect(run(admin, "admin_kpis").notes_pending).toBe(1);
  expect(() => run(admin, "admin_note_step", { _id: id, _do: "changes" })).toThrow("reason");
  run(admin, "admin_note_step", { _id: id, _do: "changes", _text: "পাতা ৩ ঝাপসা" });
  send({ id, title: "Vector 3", price_bdt: 300, full_key: "notes/w/2.pdf" });
  run(admin, "admin_note_step", { _id: id, _do: "live", _price: 250 });
  expect(note(id)).toMatchObject({ status: "live", stage: "offer", price_bdt: 200 });
  run(writer, "note_reply", { _note: id, _do: "accept", _terms: true });
  expect(note(id)).toMatchObject({ title: "Vector 3", price_bdt: 250, full_key: "notes/w/2.pdf", next: null });
  send({ id, title: "Bad edit" });
  run(admin, "admin_note_step", { _id: id, _do: "reject", _text: "আগেরটাই ভালো" });
  expect(note(id)).toMatchObject({ status: "live", title: "Vector 3", next: null });
});

it("opens a free note at once, and takes one rating from each reader", () => {
  const id = send({ price_bdt: 0 });
  run(admin, "admin_note_step", { _id: id, _do: "live" });
  expect(run(buyer, "buy_note", { _note: id }).status).toBe("paid");
  run(buyer, "buy_note", { _note: id });
  expect(note(id).sales_count).toBe(1);
  const code = note(id).code;
  expect(run(buyer, "note_download_info", { _code: code }).free).toBe(true);
  run(buyer, "review_note", { _code: code, _rating: 4, _comment: "ভালো" });
  run(buyer, "review_note", { _code: code, _rating: 5 });
  expect(run(buyer, "get_note", { _code: code }).note).toMatchObject({ rating_avg: 5, my_rating: { rating: 5 } });
  expect(() => run(writer, "review_note", { _code: code, _rating: 5 })).toThrow("buyers only");
  run(writer, "note_reply", { _note: id, _do: "withdraw" });
  expect(run(null, "get_note", { _code: code })).toBeNull();
  expect(run(buyer, "note_download_info", { _code: code }).key).toBe("notes/w/1.pdf");
});

it("publishes a question only when the engine gives the same answer", () => {
  raw.exec("DELETE FROM quiz_questions");
  const add = (n: number) => db.insert("quiz_questions", { id: `q${String(n).padStart(2, "0")}`, subject: "gk", topic: "t", q: `${n}?`, options: '["a","b"]', answer: 1, explain: "", is_active: 0, reports: 0, review: "pending", created_at: db.now });
  for (let n = 1; n <= 11; n++) add(n);
  const one = checkTake(c)!;
  expect([one.list.length, one.hard]).toEqual([10, false]);
  expect(checkRead("no idea", one.list)).toBeNull();
  const answer = (l: any[], f: (i: number) => number) => checkRead(`Here: ${JSON.stringify({ a: l.map((_, i) => ({ i, pick: f(i) })) })}`, l)!;
  checkDone(c, one, answer(one.list, (i) => (i === 0 ? 0 : 1)));
  expect(db.count("quiz_questions", { review: "ok", is_active: 1 })).toBe(9);
  const two = checkTake(c)!;
  checkDone(c, two, answer(two.list, () => 1));
  expect(db.count("mcq_tests", { subject: "gk" })).toBe(0);
  const three = checkTake(c)!;
  expect([three.hard, three.list.length]).toEqual([true, 1]);
  checkDone(c, three, answer(three.list, () => -1));
  expect(checkTake(c)).toBeNull();
  expect(db.count("mcq_tests", { subject: "gk" })).toBe(1);
  expect(checkState(c)).toMatchObject({ left: 0, held: [{ id: "q01", answer: 1, check_pick: -1 }] });
  expect(run(admin, "admin_kpis").quiz_pending).toBe(1);
  checkSettle(c, [], ["q01"]);
  expect(db.get("quiz_questions", { id: "q01" })).toMatchObject({ review: "no", is_active: false });
});

it("answers all requests of one person with one mail", () => {
  const ids = [1, 2].map(() => run(null, "submit_support_request", { _kind: "contact", _p: { email: "buyer@example.test", message: "password" } }));
  const rows = run(admin, "admin_list_support");
  expect(rows[0].account.email).toBe("buyer@example.test");
  expect(() => run(buyer, "admin_support_reply", { _keys: ids, _to: "a@b.test", _subject: "x", _body: "y" })).toThrow("admin");
  expect(() => run(admin, "admin_support_reply", { _keys: ids, _to: "a@b.test, c@d.test", _subject: "x", _body: "y" })).toThrow("address");
  run(admin, "admin_support_reply", { _keys: ids, _to: "buyer@example.test", _subject: "TSC", _body: "আসসালামু আলাইকুম" });
  const l = takeLetter(c, null)!;
  expect(l).toMatchObject({ to: "buyer@example.test", subject: "TSC" });
  expect(takeLetter(c, null)).toBeNull();
  doneLetter(c, l, null);
  const done = run(admin, "admin_list_support", { _status: "resolved" });
  expect(done).toHaveLength(2);
  expect(done[0].mails[0].status).toBe("sent");
});

it("counts every feature on the board, for the admin only", () => {
  const b = run(admin, "admin_board");
  expect(Object.keys(b).length).toBeGreaterThan(20);
  expect(b.support.find((p: any) => p.state === "resolved").n).toBe(2);
  expect(run(buyer, "admin_board")).toBeNull();
});

db.insert("service_prices", { code: "note_purchase", audience: "any", name_bn: "নোট", name_en: "Note", price_bdt: 0, duration_days: null, is_active: true, sort_order: 90, updated_at: "2027-01-01T00:00:00.000Z" });
it("sells a note TSC made digital only after its writer saw it, at 60%", () => {
  const id = send({ digital: true });
  expect(() => run(admin, "admin_note_step", { _id: id, _do: "live" })).toThrow("digital version");
  file(admin, "note", "notes/boss/d.pdf");
  run(admin, "admin_note_step", { _id: id, _do: "digital", _key: "notes/boss/d.pdf", _pages: 24 });
  expect(run(buyer, "can_read_file", { _key: "notes/boss/d.pdf" })).toBe(false);
  expect(run(writer, "can_read_file", { _key: "notes/boss/d.pdf" })).toBe(true);
  send({ id, title: "Vector, better", digital: true, full_key: "" }); // an edit is no yes to a version they have not agreed to
  expect(run(admin, "admin_note_step", { _id: id, _do: "live" })).toBe("offer");
  run(writer, "note_reply", { _note: id, _do: "accept", _terms: true });
  expect(note(id)).toMatchObject({ status: "live", full_key: "notes/boss/d.pdf", raw_key: "notes/w/1.pdf" });
  const { payment_request_id: p } = run(buyer, "buy_note", { _note: id });
  expect(db.get("note_purchases", { note_id: id })).toMatchObject({ amount_bdt: 200, share_pct: 60, seller_share_bdt: 120, platform_share_bdt: 80 });
  expect(p).toBeTruthy();
  // Back to the larger share means back to their own file.
  send({ id, digital: false, full_key: "" });
  run(admin, "admin_note_step", { _id: id, _do: "live" });
  expect(note(id)).toMatchObject({ digital: 0, full_key: "notes/w/1.pdf", raw_key: null });
});
it("a plain note cannot be swapped for another file", () => {
  const id = send();
  expect(() => run(admin, "admin_note_step", { _id: id, _do: "digital", _key: "notes/boss/d.pdf" })).toThrow("did not ask");
});
