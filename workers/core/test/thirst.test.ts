// জ্ঞান পিপাসা from the request to a note in MyNotes, and the in-site reader that is the only door to paid pages.
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";
import { call, signUp } from "../app";
import { Db } from "../db";
import { COLS, ROWS, order } from "../scramble";
import { QUICK } from "../reader";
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
db.insert("service_prices", { code: "note_purchase", audience: "any", sort_order: 1, name_bn: "নোট", name_en: "Note", price_bdt: 0, is_active: true });
const media = (key: string, kind: string, size = 9) => db.insert("media_files", { key, owner_id: admin, kind, mime: "application/pdf", size_bytes: size, is_private: kind !== "preview" });
media("notes/a/1.pdf", "note"); media("notes/a/2.pdf", "note"); media("note-previews/a/1.pdf", "preview"); media("reader/a/1.bin", "pages", 300); media("reader/a/2.bin", "pages", 300);
const ask = (p = {}) => run(pupil, "ask_note", { _p: { topic: "জৈব যৌগের নামকরণ", kinds: ["chapter"], phone: "01711111111", agree: true, ...p } });
const row = () => run(pupil, "my_note_requests").at(-1);
const step = (_do: string, p = {}) => run(admin, "admin_note_request", { _id: row().id, _do, _p: p });
const ready = { file: "notes/a/1.pdf", preview: "note-previews/a/1.pdf", pages: 22, price: 60, title: "জৈব যৌগের নামকরণ: শুরু থেকে শেষ" };
const bundle = (doc: string, src: string, key = "reader/a/1.bin", p = {}) => run(admin, "reader_save", { _p: { doc, src, key, seed: "ab".repeat(16), pages: [[0, 100, 960, 1280], [100, 200, 960, 1280]], ...p } });
/** Buys as anyone does: request, bKash proof, the admin's yes. */
const buy = (uid: string, code: string) => {
  const r = run(uid, "buy_note", { _note: db.get("notes", { code })!.id });
  run(uid, "submit_payment_proof", { _request: r.payment_request_id, _sender: "01711111111", _trx: `TRX${uid.slice(0, 7).toUpperCase()}` });
  run(admin, "admin_review_payment", { _request: r.payment_request_id, _approve: true });
  return r;
};
let code = "";

it("shows five pages of a big note and one or two of a small one", () => expect([3, 8, 14, 15, 40].map(previewPages)).toEqual([1, 2, 2, 5, 5]));
it("takes a request only with consent and a WhatsApp number, and tells the admin", () => {
  expect(() => ask({ topic: "" })).toThrow("topic");
  expect(() => ask({ kinds: ["x"] })).toThrow("kind");
  expect(() => ask({ agree: false })).toThrow("agree");
  expect(() => ask({ agree: "yes" })).toThrow("agree");
  expect(() => ask({ phone: "123" })).toThrow("WhatsApp");
  expect(() => ask({ need_by: "2027-01-01" })).toThrow("passed");
  expect(() => ask({ photo: "documents/other/1.webp" })).toThrow("bad file");
  expect(ask()).toBe("KT1");
  expect(db.has("notifications", { user_id: admin, type: "admin" })).toBe(true);
  ask(); ask();
  expect(() => ask()).toThrow("three are open");
  expect(run(admin, "admin_note_requests")[0]).toMatchObject({ phone: "01711111111", agreed_at: db.now });
});
it("is run only by an admin, and no one else sees it", () => {
  expect(() => run(other, "admin_note_requests")).toThrow();
  expect(() => run(pupil, "admin_note_request", { _id: row().id, _do: "accept", _p: { due: "2027-01-15" } })).toThrow();
  expect(run(other, "my_note_requests")).toEqual([]);
  expect(() => run(other, "drop_note_request", { _id: row().id })).toThrow("not yours");
});
it("puts the note in MyNotes at one price for everyone", () => {
  step("accept", { due: "2027-01-15" });
  expect(() => step("publish", { ...ready, price: 5 })).toThrow("price");
  expect(() => step("publish", { ...ready, file: "notes/x/9.pdf" })).toThrow("bad file");
  code = step("publish", ready);
  expect(row()).toMatchObject({ status: "published", note: { code, price_bdt: 60, pages: 22, live: true, bought: null } });
  expect(JSON.stringify(row())).not.toContain("notes/a/1.pdf");
  expect(db.get("notifications", { user_id: pupil, type: "mynotes" })!.metadata.link).toBe(`/mynotes/${code}`);
  for (const u of [pupil, other]) expect(run(u, "get_note", { _code: code }).note).toMatchObject({ price_bdt: 60, seller_name: "TSC", seller_tsc_id: null });
  expect(() => run(pupil, "drop_note_request", { _id: row().id })).toThrow("too late");
  step("sent");
  expect(row().link_sent_at).toBe(db.now);
  expect(run(pupil, "buy_note", { _note: db.get("notes", { code })!.id }).amount_bdt).toBe(60); // the asker pays what all pay
});
it("keeps every door shut without a payment", () => {
  for (const u of [null, other, pupil]) for (const [fn, a] of [["reader_open", { _doc: code }], ["reader_page", { _doc: code, _n: 0, _lease: "x" }], ["note_download_info", { _code: code }], ["can_read_file", { _key: "notes/a/1.pdf" }], ["can_read_file", { _key: "reader/a/1.bin" }]] as const) {
    let out: unknown; try { out = run(u, fn, a); } catch { out = null; }
    expect(out || null, `${fn} for ${u === null ? "a visitor" : "no buyer"}`).toBeNull();
  }
  expect(() => run(other, "reader_todo")).toThrow();
  expect(() => run(other, "reader_save", { _p: {} })).toThrow();
  expect(JSON.stringify([run(other, "get_note", { _code: code }), run(other, "list_notes")])).not.toMatch(/notes\/a\/|full_key/);
});
it("checks the bundle of pages before taking it", () => {
  expect(run(admin, "reader_todo").filter((x: any) => x.doc === code)).toHaveLength(1);
  expect(() => bundle(code, "notes/a/2.pdf")).toThrow("changed");
  expect(() => bundle(code, "notes/a/1.pdf", "reader/a/1.bin", { pages: [[0, 100, 960, 1280]] })).toThrow("bad pages");
  expect(() => bundle(code, "notes/a/1.pdf", "notes/a/1.pdf")).toThrow("bad file");
  expect(bundle(code, "notes/a/1.pdf")).toBe(2);
  expect(run(admin, "reader_todo").filter((x: any) => x.doc === code)).toHaveLength(0);
});
it("opens for the buyer page by page, with their own stamp, and never as a file", () => {
  for (const u of [pupil, other]) buy(u, code);
  expect(db.count("note_ledger", {})).toBe(0); // TSC's own note: no writer to share with
  expect(db.get("notes", { code })!.sales_count).toBe(2);
  const o = run(pupil, "reader_open", { _doc: code });
  expect(o).toMatchObject({ ready: true, pages: [[960, 1280], [960, 1280]], stamp: { mail: "pupil@example.test" } });
  expect(JSON.stringify(o)).not.toMatch(/seed|\.pdf|\.bin|abab/);
  const p = run(pupil, "reader_page", { _doc: code, _n: 1, _lease: o.lease });
  expect(p).toMatchObject({ from: 100, length: 200 });
  expect(p.seed).toBeUndefined();
  expect(run(pupil, "note_download_info", { _code: code })).toBeNull();
  for (const k of ["notes/a/1.pdf", "reader/a/1.bin"]) expect(run(pupil, "can_read_file", { _key: k })).toBe(false);
  expect(() => run(pupil, "reader_page", { _doc: code, _n: 9, _lease: o.lease })).toThrow("no such page");
  expect(() => run(pupil, "reader_page", { _doc: code, _n: 0 })).toThrow("open the document");
});
it("lets one account read on one device at a time", () => {
  const a = run(pupil, "reader_open", { _doc: code }).lease, b = run(pupil, "reader_open", { _doc: code }).lease;
  expect(() => run(pupil, "reader_page", { _doc: code, _n: 0, _lease: a })).toThrow("another device");
  expect(run(pupil, "reader_page", { _doc: code, _n: 0, _lease: b }).length).toBe(100);
});
it("stops someone who pulls pages faster than anyone reads, and tells the admin", () => {
  const { lease } = run(other, "reader_open", { _doc: code });
  let n = 0;
  while (n < 500 && !run(other, "reader_page", { _doc: code, _n: 0, _lease: lease }).slow) n++;
  expect(n).toBe(QUICK);
  expect(db.count("notifications", ["user_id = ? AND title LIKE '%দ্রুত%'", admin])).toBe(1);
});
it("closes again after a refund, and needs new pages when the file changes", () => {
  const pay = db.get("note_purchases", { buyer_id: pupil })!.payment_request_id;
  expect(() => run(other, "admin_refund_document", { _request: pay, _note: "x" })).toThrow();
  run(admin, "admin_refund_document", { _request: pay, _note: "ফাইলে সমস্যা ছিল" });
  expect(() => run(pupil, "reader_open", { _doc: code })).toThrow("not yours");
  step("publish", { ...ready, file: "notes/a/2.pdf", pages: 23 });
  expect(run(other, "reader_open", { _doc: code }).ready).toBe(false);
});
it("sells a Companion only through the reader", () => {
  db.insert("companion_buys", { user_id: pupil, book: "math-mid", status: "paid", created_at: db.now });
  expect(run(pupil, "can_read_file", { _key: "companions/math-mid.pdf" })).toBe(false);
  expect(run(pupil, "reader_open", { _doc: "B-math-mid" }).ready).toBe(false);
  expect(() => run(other, "reader_open", { _doc: "B-math-mid" })).toThrow("not yours");
  expect(() => run(pupil, "reader_open", { _doc: "B-constructor" })).toThrow("not found");
});
it("shuffles every page its own way and loses no tile", () => {
  const a = order("s", 0), b = order("s", 1);
  expect([...a].sort((x, y) => x - y)).toEqual([...Array(COLS * ROWS).keys()]);
  expect(a).not.toEqual(b);
  expect(a.filter((x, i) => x === i).length).toBeLessThan(8);
});
it("can be declined with a reason, or dropped by the student", () => {
  const [three, two] = run(pupil, "my_note_requests");
  expect(() => run(admin, "admin_note_request", { _id: two.id, _do: "decline" })).toThrow("reason");
  run(admin, "admin_note_request", { _id: two.id, _do: "decline", _p: { reason: "এই topic-এর নোট MyNotes-এ আছে" } });
  run(pupil, "drop_note_request", { _id: three.id });
  expect(run(pupil, "my_note_requests").map((r: any) => r.status)).toEqual(["dropped", "declined", "published"]);
});
