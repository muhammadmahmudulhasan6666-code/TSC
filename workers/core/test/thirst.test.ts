// জ্ঞান পিপাসা from the request to the file in hand.
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { call, signUp } from "../app";
import { Db } from "../db";
import { previewPages } from "../thirst";

const raw = new DatabaseSync(":memory:");
raw.exec("PRAGMA foreign_keys = ON");
const db = new Db({ exec: (q, p) => raw.prepare(q).all(...(p as string[])).map((r) => ({ ...r })) });
db.now = "2027-01-10T06:00:00.000Z";
db.migrate();
const run = (uid: string | null, fn: string, a = {}) => {
  raw.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
  try { const r = call({ db, uid }, fn, a); raw.exec("COMMIT"); return r; } catch (e) { raw.exec("ROLLBACK"); throw e; }
};
const join = (n: string) => signUp({ db, uid: null }, { email: `${n}@example.test`, full_name: n, role: "student" }, "hash");
const admin = join("boss"), pupil = join("pupil"), other = join("other");
db.insert("user_roles", { user_id: admin, role: "super_admin" });
for (const [key, kind] of [["notes/a/1.pdf", "note"], ["note-previews/a/1.pdf", "preview"], ["notes/a/2.pdf", "note"]]) db.insert("media_files", { key, owner_id: admin, kind, mime: "application/pdf", size_bytes: 9, is_private: kind === "note" });
const ask = (p = {}) => run(pupil, "ask_note", { _p: { topic: "জৈব যৌগের নামকরণ", kinds: ["chapter"], ...p } });
const row = () => run(pupil, "my_note_requests")[0];
const step = (_do: string, p = {}) => run(admin, "admin_note_request", { _id: row().id, _do, ...p });
const ready = { _file: "notes/a/1.pdf", _preview: "note-previews/a/1.pdf", _pages: 22, _price: 60 };

it("shows five pages of a big note and one or two of a small one", () => expect([3, 8, 14, 15, 40].map(previewPages)).toEqual([1, 2, 2, 5, 5]));
it("takes a request and tells the admin", () => {
  expect(() => ask({ topic: "" })).toThrow("topic");
  expect(() => ask({ kinds: ["x"] })).toThrow("kind");
  expect(() => ask({ need_by: "2027-01-01" })).toThrow("passed");
  expect(() => ask({ photo: "documents/other/1.webp" })).toThrow("bad file");
  expect(ask()).toBe("KT1");
  expect(db.has("notifications", { user_id: admin, type: "admin" })).toBe(true);
  ask(); ask();
  expect(() => ask()).toThrow("three are open");
});
it("is run only by an admin, and no one else sees it", () => {
  expect(() => run(other, "admin_note_requests")).toThrow();
  expect(() => run(pupil, "admin_note_request", { _id: row().id, _do: "accept", _due: "2027-01-15" })).toThrow();
  expect(run(other, "my_note_requests")).toEqual([]);
  expect(() => run(other, "drop_note_request", { _id: row().id })).toThrow("not yours");
});
it("goes from accept to preview, final price, payment and file", () => {
  step("accept", { _due: "2027-01-15" });
  expect(() => run(pupil, "buy_note_request", { _id: row().id })).toThrow("not for sale");
  expect(() => step("deliver", { ...ready, _price: 5 })).toThrow("price");
  step("deliver", ready);
  expect(row()).toMatchObject({ status: "ready", price_bdt: 60, pages: 22, preview_pages: 5 });
  expect(JSON.stringify(row())).not.toContain("notes/a/1.pdf\""); // the full file stays hidden until it is paid for
  expect(row().file_key).toBeUndefined();
  const pay = run(pupil, "buy_note_request", { _id: row().id });
  expect(run(pupil, "buy_note_request", { _id: row().id })).toBe(pay);
  expect(() => step("deliver", { ...ready, _price: 90 })).toThrow("paying now");
  expect(run(pupil, "get_payment_request", { _id: pay })).toMatchObject({ amount_bdt: 60, name_en: "Knowledge Thirst: a note made for you" });
  expect(run(pupil, "note_download_info", { _code: row().code })).toBeNull();
  run(pupil, "submit_payment_proof", { _request: pay, _sender: "01711111111", _trx: "AB12CD34EF" });
  expect(() => run(pupil, "drop_note_request", { _id: row().id })).toThrow("being checked");
  run(admin, "admin_review_payment", { _request: pay, _approve: true });
  expect(row().status).toBe("paid");
  expect(run(pupil, "note_download_info", { _code: row().code })).toMatchObject({ key: "notes/a/1.pdf", free: false, email: "pupil@example.test" });
  expect(run(other, "note_download_info", { _code: row().code })).toBeNull();
  expect(() => run(pupil, "drop_note_request", { _id: row().id })).toThrow("too late");
  step("fix", { _file: "notes/a/2.pdf", _pages: 23 });
  expect(run(pupil, "note_download_info", { _code: row().code }).key).toBe("notes/a/2.pdf");
  run(pupil, "rate_note_request", { _id: row().id, _rating: 5 });
  expect(row().rating).toBe(5);
});
it("can be declined with a reason, or dropped by the student", () => {
  const two = run(pupil, "my_note_requests")[1];
  expect(() => run(admin, "admin_note_request", { _id: two.id, _do: "decline" })).toThrow("reason");
  run(admin, "admin_note_request", { _id: two.id, _do: "decline", _reason: "এই topic-এর নোট MyNotes-এ আছে" });
  const three = run(pupil, "my_note_requests")[2];
  run(pupil, "drop_note_request", { _id: three.id });
  expect(run(pupil, "my_note_requests").map((r: any) => r.status)).toEqual(["paid", "declined", "dropped"]);
});
