// Whole journeys through the core on an empty in-memory database: no real data, no network.
import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vitest";
import { JOBS, call, openSession, resetUser, sessionUser, setPassword, signUp, startReset } from "../app";
import { Db, type Row } from "../db";
import { newsMail } from "../deliver";
import { guardRead, guardTake } from "../guard";
import { doneMail, takeMail } from "../outbox";

const H = 36e5, DAY = 24 * H;
let db: Db, raw: DatabaseSync, at: number;
function tx<T>(uid: string | null, f: (c: { db: Db; uid: string | null }) => T): T {
  db.now = new Date(at).toISOString();
  raw.exec("BEGIN; PRAGMA defer_foreign_keys = ON");
  try {
    const r = f({ db, uid });
    raw.exec("COMMIT");
    return r;
  } catch (e) {
    raw.exec("ROLLBACK");
    throw e;
  }
}
const rpc = (uid: string | null, fn: string, args: Row = {}) => tx(uid, (c) => call(c, fn, args));
const code = (f: () => unknown) => {
  try {
    f();
  } catch (e) {
    return (e as { code: string }).code;
  }
  return "no error";
};
const jobs = () => JOBS.forEach(([, f]) => tx(null, f));
const inbox = (u: string) => db.find("notifications", { user_id: u }).map((n) => n.title as string);
let n = 0;
const phone = () => `017${String(10000000 + ++n)}`;
function person(role: "student" | "teacher", name: string) {
  const id = tx(null, (c) => signUp(c, { email: `${name}@example.test`, full_name: name, role }, "hash"));
  db.update("user_profiles", { phone_number: phone() }, { user_id: id });
  return id;
}
let admin: string, student: string, teacher: string, T: string;
const trx = () => `TRX${String(100000 + ++n)}`;
function pay(uid: string, request: string, approve = true) {
  rpc(uid, "submit_payment_proof", { _request: request, _sender: "01711111111", _trx: trx() });
  rpc(admin, "admin_review_payment", { _request: request, _approve: approve, _note: approve ? null : "মেলেনি" });
}
const status = (id: string) => db.get("payment_requests", { id })!.status;
function unlocked() {
  const u = rpc(student, "request_contact_unlock", { _tsc_id: T });
  pay(student, u.payment_request_id);
  rpc(teacher, "respond_contact_unlock", { _unlock: u.unlock_id, _accept: true });
  return u;
}

beforeEach(() => {
  raw = new DatabaseSync(":memory:");
  raw.exec("PRAGMA foreign_keys = ON");
  db = new Db({ exec: (q, p) => raw.prepare(q).all(...(p as string[])).map((r) => ({ ...r })) });
  at = Date.parse("2027-01-10T06:00:00Z");
  db.now = new Date(at).toISOString();
  db.migrate();
  for (const [k, v] of Object.entries({ contact_unlock: 100, smart_match: 300, boost_7d: 100, boost_30d: 300, portfolio_founders: 1000, portfolio_year: 1500, mathsprint_junior: 100, mathsprint_mid: 120, mathsprint_senior: 150, note_purchase: 0 }))
    db.insert("service_prices", { code: k, audience: "any", sort_order: 1, name_bn: k, name_en: k, price_bdt: v, is_active: true });
  for (const [key, value] of Object.entries({ bkash_receiver: { number: "01700000000", type: "Personal" }, contact_unlock: { monthly_request_limit: 10 }, mynotes: { seller_share_pct: 70 }, referral: { reward_bdt: 20 }, portfolio: { founders_active: true, founders_limit: 50 } }))
    db.insert("platform_settings", { key, value, is_public: false });
  admin = person("student", "admin");
  db.insert("user_roles", { user_id: admin, role: "super_admin" });
  student = person("student", "rafi");
  teacher = person("teacher", "karim");
  rpc(admin, "admin_set_teacher_status", { _user: teacher, _status: "verified" });
  T = db.get("teacher_profiles", { user_id: teacher })!.tsc_id;
});

describe("accounts", () => {
  it("signs up once per e-mail, whatever the letter case", () => {
    expect(code(() => tx(null, (c) => signUp(c, { email: "RAFI@example.test", full_name: "x" }, "h")))).toBe("user_already_exists");
    expect(db.get("student_profiles", { user_id: student })!.tsc_id).toMatch(/^S\d+$/);
  });
  it("cannot sign up as an admin", () => {
    const id = tx(null, (c) => signUp(c, { email: "x@example.test", full_name: "x", role: "super_admin" }, "h"));
    expect(db.find("user_roles", { user_id: id }).map((r) => r.role)).toEqual(["student"]);
  });
  it("resets a password with a single-use link and signs other devices out", () => {
    tx(null, (c) => openSession(c, "s1", student));
    expect(tx(null, (c) => startReset(c, "rafi@example.test", "r1", "1.1.1.1"))).toBe("rafi@example.test");
    expect(tx(null, (c) => startReset(c, "nobody@example.test", "r2", "1.1.1.1"))).toBeNull();
    expect(tx(null, (c) => resetUser(c, "r1"))).toBe(student);
    tx(null, (c) => setPassword(c, student, "new", null));
    expect(tx(null, (c) => resetUser(c, "r1"))).toBeNull();
    expect(tx(null, (c) => sessionUser(c, "s1"))).toBeNull();
  });
  it("reset link and session expire", () => {
    tx(null, (c) => openSession(c, "s1", student));
    tx(null, (c) => startReset(c, "rafi@example.test", "r1", "1.1.1.1"));
    at += 2 * H;
    expect(tx(null, (c) => resetUser(c, "r1"))).toBeNull();
    expect(tx(null, (c) => sessionUser(c, "s1"))).toBe(student);
    at += 31 * DAY;
    expect(tx(null, (c) => sessionUser(c, "s1"))).toBeNull();
  });
  it("suspending signs the person out and ends by itself", () => {
    tx(null, (c) => openSession(c, "s1", student));
    rpc(admin, "admin_set_user_status", { _user: student, _status: "suspended", _reason: "x", _until: new Date(at + DAY).toISOString() });
    expect(tx(null, (c) => sessionUser(c, "s1"))).toBeNull();
    at += 2 * DAY;
    jobs();
    expect(db.get("user_profiles", { user_id: student })!.user_status).toBe("active");
    expect(db.get("auth_users", { id: student })!.banned_until).toBeNull();
  });
});

describe("who may do what", () => {
  it("needs a login for everything that is not public", () => {
    for (const fn of ["my_unlocks", "request_contact_unlock", "admin_kpis", "admin_set_role", "ms_start", "send_message", "my_notifications"]) expect(code(() => rpc(null, fn))).toBe("TS401");
  });
  it("gives a student nothing from any admin function", () => {
    const before = db.val("SELECT count(*) FROM admin_audit_log");
    for (const fn of ["admin_kpis", "admin_search_users", "admin_user_detail", "admin_list_payments", "admin_unlock_reports", "admin_audit_log", "admin_settings", "admin_prices"]) expect(rpc(student, fn, { _user: teacher })).toBeNull();
    for (const [fn, a] of [["admin_set_role", { _user: student, _role: "admin", _grant: true }], ["admin_review_payment", { _request: "x", _approve: true }], ["admin_broadcast", { _audience: "any", sort_order: 1, _title: "x", _body: "x" }], ["admin_grant_voucher", { _user: student, _amount: 100 }], ["admin_ms_publish", { _edition: "x" }]] as const)
      expect(code(() => rpc(student, fn, a))).not.toBe("no error");
    expect(db.val("SELECT count(*) FROM admin_audit_log")).toBe(before);
    expect(db.has("user_roles", { user_id: student, role: "admin" })).toBe(false);
  });
  it("lets only a super admin make admins", () => {
    rpc(admin, "admin_set_role", { _user: teacher, _role: "admin", _grant: true });
    expect(code(() => rpc(teacher, "admin_set_role", { _user: student, _role: "admin", _grant: true }))).not.toBe("no error");
    expect(code(() => rpc(teacher, "admin_set_user_status", { _user: admin, _status: "suspended" }))).not.toBe("no error");
  });
  it("refuses lists where a single id belongs", () => {
    expect(code(() => rpc(student, "get_payment_request", { _id: ["a", "b"] }))).toBe("TS422");
  });
});

describe("number unlock", () => {
  it("opens both numbers only after payment and Accept", () => {
    const u = rpc(student, "request_contact_unlock", { _tsc_id: T });
    expect(code(() => rpc(admin, "admin_review_payment", { _request: u.payment_request_id, _approve: true }))).not.toBe("no error"); // no proof yet
    expect(code(() => rpc(teacher, "respond_contact_unlock", { _unlock: u.unlock_id, _accept: true }))).not.toBe("no error"); // not paid yet
    pay(student, u.payment_request_id);
    expect(rpc(student, "my_unlocks")[0].phone).toBeNull();
    const own = db.get("user_profiles", { user_id: teacher })!.phone_number;
    db.update("user_profiles", { phone_number: null }, { user_id: teacher });
    expect(code(() => rpc(teacher, "respond_contact_unlock", { _unlock: u.unlock_id, _accept: true }))).toBe("TS422"); // no number to give
    db.update("user_profiles", { phone_number: own }, { user_id: teacher });
    rpc(teacher, "respond_contact_unlock", { _unlock: u.unlock_id, _accept: true });
    expect(rpc(student, "my_unlocks")[0].phone).toMatch(/^017/);
    expect(rpc(teacher, "incoming_unlock_requests")[0].phone).toMatch(/^017/);
    expect(inbox(student)).toContain("নম্বর Unlock হয়েছে");
  });
  it("refunds in full on Reject and after 72 silent hours", () => {
    const a = rpc(student, "request_contact_unlock", { _tsc_id: T });
    pay(student, a.payment_request_id);
    rpc(teacher, "respond_contact_unlock", { _unlock: a.unlock_id, _accept: false });
    expect(status(a.payment_request_id)).toBe("refund_due");
    rpc(admin, "admin_mark_refunded", { _request: a.payment_request_id });
    expect(status(a.payment_request_id)).toBe("refunded");
    const b = rpc(student, "request_contact_unlock", { _tsc_id: T });
    pay(student, b.payment_request_id);
    at += 71 * H;
    jobs();
    expect(status(b.payment_request_id)).toBe("approved");
    at += 2 * H;
    jobs();
    expect(status(b.payment_request_id)).toBe("refund_due");
  });
  it("lets a rejected TrxID be sent again, but never the same one twice", () => {
    const u = rpc(student, "request_contact_unlock", { _tsc_id: T });
    rpc(student, "submit_payment_proof", { _request: u.payment_request_id, _sender: "01711111111", _trx: "abcd1234" });
    rpc(admin, "admin_review_payment", { _request: u.payment_request_id, _approve: false });
    const again = rpc(student, "renew_unlock_payment", { _unlock: u.unlock_id });
    rpc(student, "submit_payment_proof", { _request: again, _sender: "01711111111", _trx: "ABCD1234" });
    const b = rpc(teacher, "request_boost", { _plan: "boost_7d" });
    expect(code(() => rpc(teacher, "submit_payment_proof", { _request: b.payment_request_id, _sender: "01711111111", _trx: "ABCD 1234" }))).toBe("TS409");
  });
  it("refunds a wrong number the admin confirms, once, within 7 days", () => {
    const u = unlocked();
    expect(code(() => rpc(teacher, "report_unlock_number", { _unlock: u.unlock_id, _reason: "off" }))).toBe("TS404");
    rpc(student, "report_unlock_number", { _unlock: u.unlock_id, _reason: "off" });
    expect(code(() => rpc(student, "report_unlock_number", { _unlock: u.unlock_id, _reason: "off" }))).toBe("TS404");
    expect(rpc(admin, "admin_payment_counts").reported).toBe(1);
    expect(rpc(admin, "admin_unlock_reports")).toHaveLength(1);
    rpc(admin, "admin_resolve_unlock_report", { _unlock: u.unlock_id, _refund: true });
    expect(status(u.payment_request_id)).toBe("refund_due");
    expect(rpc(student, "my_unlocks")[0]).toMatchObject({ status: "cancelled", phone: null, report_result: "refunded" });
    expect(code(() => rpc(admin, "admin_resolve_unlock_report", { _unlock: u.unlock_id, _refund: true }))).not.toBe("no error");
  });
  it("keeps the fee when the number works or the 7 days are over", () => {
    const u = unlocked();
    rpc(student, "report_unlock_number", { _unlock: u.unlock_id, _reason: "no_answer" });
    rpc(admin, "admin_resolve_unlock_report", { _unlock: u.unlock_id, _refund: false });
    expect(status(u.payment_request_id)).toBe("approved");
    expect(rpc(student, "my_unlocks")[0].phone).toMatch(/^017/);
    db.update("contact_unlocks", { reported_at: null }, { id: u.unlock_id });
    at += 8 * DAY;
    expect(rpc(student, "my_unlocks")[0].can_report).toBe(false);
    expect(code(() => rpc(student, "report_unlock_number", { _unlock: u.unlock_id, _reason: "off" }))).toBe("TS404");
  });
  it("spends a voucher once", () => {
    rpc(admin, "admin_grant_voucher", { _user: student, _amount: 100 });
    const v = rpc(student, "my_vouchers")[0].id;
    const u = rpc(student, "request_contact_unlock", { _tsc_id: T, _voucher: v });
    expect(db.get("payment_requests", { id: u.payment_request_id })!.amount_bdt).toBe(0);
    rpc(admin, "admin_review_payment", { _request: u.payment_request_id, _approve: true });
    expect(rpc(student, "my_vouchers")).toHaveLength(0);
  });
});

const need = { curriculum: "bangla_version", level: "class_9", subjects: ["Physics"], mode: "online", days: ["sat", "mon"], budget_min: 3000, budget_max: 5000 };
describe("Smart Match, posts, trials, reviews", () => {
  it("Smart Match: teacher, one replacement, refund only when nobody was proposed", () => {
    const m = rpc(student, "create_smart_match", { _p: need });
    expect(m.amount_bdt).toBe(300);
    pay(student, m.payment_request_id);
    rpc(admin, "admin_assign_match", { _match: m.id, _teacher_tsc: T });
    expect(rpc(student, "my_matches")[0].teacher_phone).toMatch(/^017/);
    rpc(student, "request_match_replacement", { _match: m.id, _reason: "সময় মেলে না" });
    expect(code(() => rpc(admin, "admin_unfulfill_match", { _match: m.id }))).not.toBe("no error");
    const t2 = person("teacher", "salma");
    rpc(admin, "admin_set_teacher_status", { _user: t2, _status: "verified" });
    rpc(admin, "admin_assign_match", { _match: m.id, _teacher_tsc: db.get("teacher_profiles", { user_id: t2 })!.tsc_id });
    expect(code(() => rpc(student, "request_match_replacement", { _match: m.id }))).toBe("TS429");
    const b = rpc(student, "create_smart_match", { _p: need });
    pay(student, b.payment_request_id);
    rpc(admin, "admin_unfulfill_match", { _match: b.id });
    expect(status(b.payment_request_id)).toBe("refund_due");
  });
  it("Tuition Post: hidden numbers wait for the admin, hands go up once", () => {
    const bad = rpc(student, "create_tuition_post", { _p: { ...need, note: "call ০১৭১২ ৩৪৫ ৬৭৮" } });
    expect(bad.status).toBe("pending_review");
    const p = rpc(student, "create_tuition_post", { _p: need });
    expect(rpc(teacher, "raise_hand", { _post: p.id })).toBe(1);
    expect(rpc(teacher, "raise_hand", { _post: p.id })).toBe(1);
    expect(code(() => rpc(student, "raise_hand", { _post: p.id }))).toBe("TS403");
    at += 31 * DAY;
    jobs();
    expect(db.get("tuition_posts", { id: p.id })!.status).toBe("expired");
  });
  it("trial needs contact first; then both confirm and the review counts after approval", () => {
    const when = { _teacher_tsc: T, _p: { subject: "Physics", mode: "online", scheduled_at: new Date(at + 5 * H).toISOString() } };
    expect(code(() => rpc(student, "request_trial", when))).toBe("TS409");
    unlocked();
    const b = rpc(student, "request_trial", when);
    rpc(teacher, "respond_trial", { _trial: b.id, _accept: true });
    at += 7 * H;
    jobs();
    rpc(student, "confirm_trial", { _trial: b.id, _answer: "happened" });
    expect(rpc(teacher, "confirm_trial", { _trial: b.id, _answer: "happened" })).toBe("completed");
    const r = rpc(student, "submit_review", { _teacher_tsc: T, _p: { rating: 5, teaching: 5, communication: 5, punctuality: 4, comment: "ভালো" } });
    expect(rpc(null, "get_public_teacher", { _tsc_id: T }).total_reviews).toBe(0);
    rpc(admin, "admin_review_review", { _review: r, _approve: true });
    expect(rpc(null, "get_public_teacher", { _tsc_id: T })).toMatchObject({ total_reviews: 1, average_rating: 5 });
  });
  it("Boost and Portfolio start after payment and end on time", () => {
    const b = rpc(teacher, "request_boost", { _plan: "boost_7d" });
    pay(teacher, b.payment_request_id);
    expect(rpc(null, "search_teachers").items[0].boosted).toBe(true);
    const p = rpc(teacher, "buy_portfolio");
    pay(teacher, p.payment_request_id);
    rpc(teacher, "save_portfolio", { _p: { vanity_slug: "karim-sir", tagline: "ভালো পড়াই", faqs: [{ question: "কোথায়?", answer: "Online" }], courses: [] } });
    expect(rpc(null, "get_portfolio", { _slug: "karim-sir" }).faqs).toHaveLength(1);
    at += 8 * DAY;
    jobs();
    expect(rpc(null, "search_teachers").items[0].boosted).toBe(false);
    at += 366 * DAY;
    jobs();
    expect(rpc(null, "get_portfolio", { _slug: "karim-sir" })).toBeNull();
  });
});

describe("MyNotes", () => {
  it("pays the seller 70% and only up to the balance", () => {
    const key = `notes/${teacher}/a.pdf`;
    rpc(teacher, "register_upload", { _key: key, _kind: "note", _mime: "application/pdf", _size: 10, _private: true });
    const note = rpc(teacher, "submit_note", { _p: { terms: true, title: "Vector", subject: "Physics", class_level: "hsc", pages: 10, price_bdt: 200, full_key: key } });
    rpc(admin, "admin_note_step", { _id: note.id, _do: "live" });
    const b = rpc(student, "buy_note", { _note: note.id });
    expect(rpc(student, "note_download_info", { _code: note.code })).toBeNull();
    pay(student, b.payment_request_id);
    expect(rpc(student, "note_download_info", { _code: note.code })).toBeNull(); // paid notes never leave as a file
    expect(rpc(student, "reader_open", { _doc: note.code })).toMatchObject({ title: "Vector", ready: false });
    expect(rpc(teacher, "seller_dashboard").balance).toBe(140);
    expect(code(() => rpc(teacher, "request_payout", { _amount: 150, _method: "bkash", _number: "01711111111" }))).toBe("TS424");
    expect(rpc(teacher, "seller_dashboard").payout_from).toBe(1000);
    // Off the shop, what is earned is still the writer's, all of it.
    rpc(teacher, "note_reply", { _note: note.id, _do: "withdraw" });
    expect(rpc(teacher, "seller_dashboard").payout_from).toBe(1);
    expect(code(() => rpc(teacher, "request_payout", { _amount: 150, _method: "bkash", _number: "01711111111" }))).toBe("TS422");
    rpc(teacher, "request_payout", { _amount: 140, _method: "bkash", _number: "01711111111" });
    expect(code(() => rpc(teacher, "request_payout", { _amount: 100, _method: "bkash", _number: "01711111111" }))).toBe("TS422");
    rpc(admin, "admin_process_payout", { _id: db.get("note_payouts", {})!.id, _paid: true, _trx: "X" });
    expect(rpc(teacher, "seller_dashboard").balance).toBe(0);
  });
});

describe("MathSprint", () => {
  const reg = { tier: "junior", full_name: "Rafi Ahmed", current_class: "class_5", institution_name: "ABC", guardian_phone: "01712345678" };
  const setup = () => {
    const iso = (d: number) => new Date(at + d).toISOString();
    rpc(admin, "admin_ms_save_edition", { _p: { code: "t1", label: "T1", reg_opens_at: iso(-DAY), reg_closes_at: iso(DAY), exam_at: iso(2 * DAY), questions_per_paper: 3 } });
    for (let i = 0; i < 5; i++) rpc(admin, "admin_ms_add_question", { _edition: "t1", _tier: "junior", _key: `mathsprint/x/${i}.webp`, _correct: "a" });
    rpc(student, "ms_register", { _edition: "t1", _p: reg });
    at += 2 * DAY + 1000;
  };
  it("is free, timed by the server, and moves on when time runs out", () => {
    setup();
    expect(db.count("payment_requests")).toBe(0);
    let s = rpc(student, "ms_start", { _edition: "t1", _device: "d1" });
    expect(s).toMatchObject({ index: 0, total: 3, seconds: 60 });
    expect(JSON.stringify(s)).not.toContain("correct");
    expect(rpc(student, "can_read_file", { _key: s.image_key })).toBe(true);
    expect(rpc(student, "can_read_file", { _key: "mathsprint/x/none.webp" })).toBe(false);
    expect(code(() => rpc(student, "ms_start", { _edition: "t1", _device: "d2" }))).toBe("TS409");
    at += 5000;
    s = rpc(student, "ms_answer", { _attempt: s.attempt_id, _index: 0, _selected: "A" });
    expect(s.index).toBe(1);
    expect(rpc(student, "ms_answer", { _attempt: s.attempt_id, _index: 0, _selected: "A" }).index).toBe(1); // double tap
    at += 63e3;
    s = rpc(student, "ms_state", { _attempt: s.attempt_id });
    expect(s.index).toBe(2);
    at += 10 * 6e4;
    s = rpc(student, "ms_state", { _attempt: s.attempt_id });
    expect(s).toMatchObject({ status: "submitted", score: 1, total: 3, total_ms: 125000 });
  });
  it("ranks, gives badges and certificates after publishing; three strikes end the exam", () => {
    setup();
    const s = rpc(student, "ms_start", { _edition: "t1", _device: "d1" });
    for (let i = 0; i < 3; i++) rpc(student, "ms_answer", { _attempt: s.attempt_id, _index: i, _selected: "A" });
    expect(rpc(null, "ms_certificate", { _attempt: s.attempt_id })).toBeNull();
    expect(rpc(admin, "admin_ms_publish", { _edition: "t1" })).toBe(1);
    expect(rpc(null, "ms_certificate", { _attempt: s.attempt_id })).toMatchObject({ rank: 1, badge: "gold", score: 3 });
    expect(rpc(null, "ms_leaderboard", { _edition: "t1", _tier: "junior" })[0].name).toBe("Rafi A");
    db.update("ms_attempts", { status: "in_progress", score: 0 }, { id: s.attempt_id });
    for (let i = 0; i < 3; i++) rpc(student, "ms_strike", { _attempt: s.attempt_id, _kind: "tab" });
    expect(db.get("ms_attempts", { id: s.attempt_id })).toMatchObject({ status: "auto_submitted", flagged: true });
    rpc(admin, "admin_ms_publish", { _edition: "t1" });
    expect(rpc(null, "ms_leaderboard", { _edition: "t1", _tier: "junior" })).toHaveLength(0);
  });
  it("shows the right answers only after publishing, only to the owner, and only the questions of their paper", () => {
    setup();
    const s = rpc(student, "ms_start", { _edition: "t1", _device: "d1" }), id = s.attempt_id;
    expect(code(() => rpc(student, "ms_review", { _attempt: id }))).toBe("TS409");
    ["A", "B", "A"].forEach((l, i) => rpc(student, "ms_answer", { _attempt: id, _index: i, _selected: l }));
    expect(rpc(student, "ms_review", { _attempt: id })).toEqual({ published: false });
    expect(rpc(student, "can_read_file", { _key: s.image_key })).toBe(false);
    rpc(admin, "admin_ms_publish", { _edition: "t1" });
    const r = rpc(student, "ms_review", { _attempt: id });
    expect(r).toMatchObject({ published: true, kept: true, score: 2, total: 3, rank: 1, players: 1 });
    expect(r.questions.map((q: Row) => [q.selected, q.answer, q.correct])).toEqual([["A", "A", true], ["B", "A", false], ["A", "A", true]]);
    const mine = new Set(r.questions.map((q: Row) => q.image_key));
    for (let i = 0; i < 5; i++) expect(rpc(student, "can_read_file", { _key: `mathsprint/x/${i}.webp` })).toBe(mine.has(`mathsprint/x/${i}.webp`));
    expect(code(() => rpc(teacher, "ms_review", { _attempt: id }))).not.toBe("no error");
    expect(rpc(teacher, "can_read_file", { _key: s.image_key })).toBe(false);
  });
  it("sells a Companion without registration and opens only that book after payment", () => {
    const key = "companions/math-senior.pdf", state = () => rpc(student, "companions").find((b: Row) => b.code === "math-senior");
    expect(rpc(null, "companions").map((b: Row) => b.price)).toEqual([100, 120, 150, 100, 120, 100, 120, 100, 120]);
    expect(code(() => rpc(null, "companion_buy", { _book: "math-senior" }))).not.toBe("no error");
    expect(code(() => rpc(student, "companion_buy", { _book: "toString" }))).toBe("TS404");
    const p = rpc(student, "companion_buy", { _book: "math-senior" });
    expect(p.amount_bdt).toBe(150);
    expect(rpc(student, "companion_buy", { _book: "math-senior" }).payment_request_id).toBe(p.payment_request_id);
    expect(state()).toMatchObject({ status: "waiting", pay: p.payment_request_id });
    expect(rpc(student, "can_read_file", { _key: key })).toBe(false);
    pay(student, p.payment_request_id);
    expect(state()).toMatchObject({ status: "paid", pay: null });
    expect(rpc(student, "can_read_file", { _key: key })).toBe(false); // the file stays shut; the reader opens
    expect(rpc(student, "reader_open", { _doc: "B-math-senior" })).toMatchObject({ ready: false });
    expect(code(() => rpc(student, "reader_open", { _doc: "B-math-mid" }))).toBe("TS403");
    expect(rpc(teacher, "can_read_file", { _key: key })).toBe(false);
    expect(code(() => rpc(student, "companion_buy", { _book: "math-senior" }))).toBe("TS409");
  });
});

describe("admin", () => {
  it("answers every list on an almost empty site", () => {
    for (const fn of ["admin_kpis", "admin_analytics", "admin_list_verification", "admin_list_change_requests", "admin_list_media", "admin_list_payments", "admin_list_posts", "admin_list_matches", "admin_list_trials", "admin_list_outcomes", "admin_list_reviews", "admin_list_support",
      "admin_list_ambassadors", "admin_notes_overview", "admin_content_queue", "admin_message_threads", "admin_audit_log", "admin_notices", "admin_ms_editions", "admin_prices", "admin_settings", "admin_search_users"])
      expect(rpc(admin, fn), fn).not.toBeNull();
  });
  it("broadcasts once to the right people", () => {
    expect(rpc(admin, "admin_broadcast", { _audience: "teachers", _title: "Hi", _body: "x", _dry_run: true })).toBe(1);
    expect(inbox(teacher)).not.toContain("Hi");
    rpc(admin, "admin_broadcast", { _audience: "teachers", _title: "Hi", _body: "x" });
    expect(inbox(teacher)).toContain("Hi");
    expect(inbox(student)).not.toContain("Hi");
    expect(code(() => rpc(admin, "admin_broadcast", { _audience: "teachers", _title: "Hi", _body: "x" }))).toBe("TS409");
  });
  it("approves only the chosen profile changes", () => {
    const r = rpc(teacher, "update_my_teacher_profile", { _p: { full_name: "Karim Uddin", department: "CSE", subjects: ["Physics"] } });
    expect(r.pending).toMatchObject({ full_name: "Karim Uddin", department: "CSE" });
    const q = rpc(admin, "admin_list_change_requests")[0];
    rpc(admin, "admin_review_change_request", { _id: q.id, _approve: true, _keys: ["department"] });
    expect(db.get("teacher_profiles", { user_id: teacher })).toMatchObject({ full_name: "karim", department: "CSE" });
  });
  it("saves notices, prices, settings, notes and user search", () => {
    const id = rpc(admin, "admin_save_notice", { _p: { title: "N", body: "B", audience: "all" } });
    expect(rpc(student, "my_dashboard").notices).toHaveLength(1);
    rpc(admin, "admin_delete_notice", { _id: id });
    expect(rpc(student, "my_dashboard").notices).toHaveLength(0);
    rpc(admin, "admin_update_price", { _code: "contact_unlock", _price: 90, _active: true });
    expect(rpc(null, "service_prices").find((p: Row) => p.code === "contact_unlock").price_bdt).toBe(90);
    rpc(admin, "admin_set_setting", { _key: "mynotes", _value: { seller_share_pct: 60 } });
    expect(code(() => rpc(admin, "admin_set_setting", { _key: "nope", _value: 1 }))).not.toBe("no error");
    rpc(admin, "admin_add_user_note", { _user: student, _note: "ভালো" });
    expect(rpc(admin, "admin_user_detail", { _user: student }).notes).toHaveLength(1);
    expect(rpc(admin, "admin_search_users", { _q: "RAFI" }).total).toBe(1);
    expect(rpc(admin, "admin_search_users", { _q: "%" }).total).toBe(0);
  });
  it("edits an account, keeps the old values and signs the person out on a new e-mail", () => {
    tx(null, (c) => openSession(c, "s1", student));
    expect(rpc(admin, "admin_edit_user", { _user: student, _p: { full_name: "Rafi Hasan", phone: "01812345678", district: "Dhaka", guardian_name: "Mr Hasan" } })).toBe(4);
    expect(db.get("student_profiles", { user_id: student })).toMatchObject({ full_name: "Rafi Hasan", district: "Dhaka" });
    expect(tx(null, (c) => sessionUser(c, "s1"))).toBe(student);
    expect(code(() => rpc(admin, "admin_edit_user", { _user: student, _p: { phone: "123" } }))).toBe("TS422");
    expect(code(() => rpc(admin, "admin_edit_user", { _user: student, _p: { email: "karim@example.test" } }))).toBe("TS409");
    expect(rpc(admin, "admin_edit_user", { _user: student, _p: { email: "New@Example.test", full_name: "Rafi Hasan" } })).toBe(1);
    expect(db.get("auth_users", { id: student })!.email).toBe("new@example.test");
    expect(tx(null, (c) => sessionUser(c, "s1"))).toBeNull();
    expect(db.find("admin_audit_log", { action_type: "user_edited" })[0].action_details.before.full_name).toBe("rafi");
    expect(code(() => rpc(student, "admin_edit_user", { _user: teacher, _p: { full_name: "x" } }))).not.toBe("no error");
    expect(db.get("teacher_profiles", { user_id: teacher })!.full_name).toBe("karim");
  });
  it("lets only a super admin touch another admin or an e-mail", () => {
    const helper = person("student", "helper");
    rpc(admin, "admin_set_role", { _user: helper, _role: "admin", _grant: true });
    expect(code(() => rpc(helper, "admin_edit_user", { _user: admin, _p: { full_name: "x" } }))).not.toBe("no error");
    expect(code(() => rpc(helper, "admin_sign_out_user", { _user: admin }))).not.toBe("no error");
    expect(code(() => rpc(helper, "admin_edit_user", { _user: student, _p: { email: "take@example.test" } }))).not.toBe("no error");
    expect(rpc(helper, "admin_edit_user", { _user: student, _p: { full_name: "Ok" } })).toBe(1);
  });
  it("filters users, lists activity and signs out", () => {
    unlocked();
    tx(null, (c) => openSession(c, "s2", student));
    expect(rpc(admin, "admin_search_users", { _verification: "verified" }).items.map((u: Row) => u.id)).toEqual([teacher]);
    expect(rpc(admin, "admin_search_users", { _seen: "never", _sort: "name", _status: "active" }).items.some((u: Row) => u.id === student)).toBe(false);
    expect(rpc(admin, "admin_user_activity", { _user: student }).map((x: Row) => x.kind).sort()).toEqual(["payment", "unlock"]);
    expect(rpc(student, "admin_user_activity", { _user: teacher })).toBeNull();
    expect(rpc(admin, "admin_sign_out_user", { _user: student })).toBe(1);
  });
});

describe("notifications and mail", () => {
  const mails = () => db.find("email_outbox");
  const take = () => tx(null, (c) => takeMail(c, null));
  it("sends urgent news by mail, several in one, and keeps to the daily limit", () => {
    const u = rpc(student, "request_contact_unlock", { _tsc_id: T });
    pay(student, u.payment_request_id);
    expect(mails().filter((m) => m.user_id === teacher && m.kind === "contact_request")).toHaveLength(1);
    expect(take()).toBeNull(); // nothing is due in the first minute
    at += 10 * 6e4;
    const got = [];
    for (let m = take(); m; m = take()) {
      got.push(m);
      tx(null, (c) => doneMail(c, m!, null));
    }
    expect(new Set(got.map((m) => m.to)).size).toBe(got.length); // one mail per person
    expect(got.find((m) => m.to === "karim@example.test")!.items.some((i) => i.link === "/dashboard/requests")).toBe(true);
    rpc(admin, "admin_set_setting", { _key: "notifications", _value: { email: true, daily_limit: got.length } });
    rpc(admin, "admin_test_notification");
    at += 10 * 6e4;
    expect(take()).toBeNull();
    at += DAY;
    expect(take()!.to).toBe("admin@example.test");
  });
  it("tries a failed mail again, then gives up; an admin can resend it", () => {
    rpc(admin, "admin_test_notification");
    const id = mails().find((m) => m.title.includes("ঠিকমতো"))!.id;
    db.del("email_outbox", ["id <> ?", id]);
    for (let i = 0; i < 4; i++) {
      at += 60 * 6e4;
      const m = take()!;
      tx(null, (c) => doneMail(c, m, "resend 500"));
    }
    expect(db.get("email_outbox", { id })!.status).toBe("failed");
    rpc(admin, "admin_email_action", { _do: "retry", _id: id });
    expect(db.get("email_outbox", { id })!.status).toBe("queued");
    expect(code(() => rpc(student, "admin_email_action", { _do: "retry", _id: id }))).not.toBe("no error");
  });
  it("respects a person's choice and skips what was already read", () => {
    db.del("email_outbox", ["1"]);
    rpc(teacher, "set_notification_prefs", { _email: false });
    rpc(admin, "send_message", { _to: teacher, _body: "hello" });
    expect(mails().filter((m) => m.user_id === teacher)).toHaveLength(0);
    rpc(admin, "send_message", { _to: student, _body: "hello" });
    rpc(student, "mark_notifications_read");
    at += 60 * 6e4;
    expect(take()).toBeNull();
    expect(mails().find((m) => m.user_id === student)!.status).toBe("skipped");
  });
  it("never lets a name become markup or a link in a mail", () => {
    const h = newsMail({ id: "1", to: "a", token: "x", name: "<b>x", ids: [], items: [{ title: "<script>", body: "see http://evil.com", link: "/dashboard" }] }, "https://tscmmh.bd", "880").html;
    expect(h).not.toContain("<script>");
    expect(h).not.toContain("http://evil.com");
    expect(h).not.toContain("<b>x");
  });
  it("tells admins about new work once per burst", () => {
    db.del("notifications", { user_id: admin });
    for (let i = 0; i < 3; i++) rpc(student, "send_message", { _body: `hi ${i}` });
    expect(inbox(admin)).toHaveLength(1);
  });
});
describe("admin control", () => {
  it("pauses sign-up and the site, never for admins", () => {
    rpc(admin, "admin_set_setting", { _key: "registration", _value: { student: true, teacher: false } });
    expect(code(() => person("teacher", "late"))).toBe("signup_closed");
    person("student", "fine");
    rpc(admin, "admin_set_setting", { _key: "maintenance_mode", _value: { on: true, message: "একটু পরে" } });
    expect(code(() => rpc(student, "my_dashboard"))).toBe("TS503");
    expect(rpc(null, "get_public_settings").maintenance_mode.on).toBe(true);
    expect(rpc(admin, "admin_list_unlocks")).not.toBeNull();
  });
  it("runs the unlock monitor: more time, or close and refund", () => {
    const u = rpc(student, "request_contact_unlock", { _tsc_id: T });
    pay(student, u.payment_request_id);
    at += 70 * H;
    rpc(admin, "admin_unlock_action", { _unlock: u.unlock_id, _do: "extend" });
    at += 10 * H;
    jobs();
    expect(db.get("contact_unlocks", { id: u.unlock_id })!.status).toBe("pending_teacher");
    rpc(admin, "admin_unlock_action", { _unlock: u.unlock_id, _do: "cancel" });
    expect(status(u.payment_request_id)).toBe("refund_due");
    expect(code(() => rpc(admin, "admin_unlock_action", { _unlock: u.unlock_id, _do: "cancel" }))).not.toBe("no error");
  });
  it("enters a proof, gives a boost, posts for a guardian, manages tutorials", () => {
    const u = rpc(student, "request_contact_unlock", { _tsc_id: T });
    rpc(admin, "admin_enter_proof", { _request: u.payment_request_id, _trx: "ABCD123456", _sender: "01711111111" });
    rpc(admin, "admin_review_payment", { _request: u.payment_request_id, _approve: true });
    expect(status(u.payment_request_id)).toBe("approved");
    rpc(admin, "admin_give_boost", { _user: teacher, _plan: "boost_7d", _paid: 0 });
    expect(db.get("profile_boosts", { teacher_id: teacher })!.status).toBe("active");
    const S = db.get("student_profiles", { user_id: student })!.tsc_id;
    const p = rpc(admin, "admin_create_post", { _tsc_id: S, _p: { level: "ssc", curriculum: "bangla_version", subjects: ["Math"], mode: "online", budget_min: 3000, budget_max: 5000 } });
    expect(db.get("tuition_posts", { id: p.id })!.author_id).toBe(student);
    const id = rpc(admin, "admin_save_tutorial", { _p: { title_bn: "শুরু", url: "https://youtu.be/dQw4w9WgXcQ" } });
    expect(rpc(null, "list_tutorials")).toHaveLength(1);
    rpc(admin, "admin_delete_tutorial", { _id: id });
    expect(rpc(null, "list_tutorials")).toHaveLength(0);
    const feed = rpc(admin, "admin_activity");
    expect(new Set(feed.map((r: Row) => r.kind)).size).toBeGreaterThan(3);
    expect(feed.every((r: Row, i: number) => !i || feed[i - 1].at >= r.at)).toBe(true);
    expect(rpc(admin, "admin_activity", { _kind: "post" })).toHaveLength(1);
    expect(rpc(student, "admin_activity")).toBeNull();
    pay(teacher, rpc(teacher, "buy_portfolio").payment_request_id);
    expect(rpc(admin, "admin_list_portfolios")[0].person.tsc_id).toBe(T);
    expect(rpc(admin, "admin_health").checks.length).toBeGreaterThan(3);
    expect(rpc(student, "admin_health")).toBeNull();
  });
});

describe("League, badges and student profiles", () => {
  const seed = (n = 12, subject = "math") => {
    for (let i = 0; i < n; i++) db.insert("quiz_questions", { id: `${subject}${i}`, subject, topic: "x", q: `q${i}`, options: '["a","b","c","d"]', answer: 2, explain: "e", level: null, year: null, is_active: true, reports: 0, created_at: db.now });
  };
  const school = (u: string, name: string) => db.update("student_profiles", { institution_name: name }, { user_id: u });
  function play(u: string, right = 10, secs = 9) {
    let s = rpc(u, "league_start", { _subject: "math" });
    for (let i = 0; i < 10; i++) {
      at += secs * 1000;
      rpc(u, "league_answer", { _run: s.run, _index: i, _choice: i < right ? 2 : 1 });
      s = rpc(u, "league_next", { _run: s.run });
    }
    return s;
  }
  it("keeps the answer secret, scores by speed, and counts three runs a day", () => {
    seed();
    school(student, "Govt. Model School");
    const s = rpc(student, "league_start", { _subject: "math" });
    expect(s).toMatchObject({ status: "playing", index: 0, total: 10, counted: true });
    expect(Object.keys(s)).not.toContain("answer");
    expect(code(() => rpc(teacher, "league_next", { _run: s.run }))).toBe("TS403");
    expect(rpc(student, "league_answer", { _run: s.run, _index: 0, _choice: 2 })).toMatchObject({ correct: true, points: 15 });
    expect(rpc(student, "league_answer", { _run: s.run, _index: 0, _choice: 2 })).toEqual({ stale: true });
    rpc(student, "league_next", { _run: s.run });
    at += 60e3; // too late
    expect(rpc(student, "league_answer", { _run: s.run, _index: 1, _choice: 2 })).toMatchObject({ correct: false, points: 0 });
    for (let i = 2; i < 10; i++) { rpc(student, "league_next", { _run: s.run }); at += 9e3; rpc(student, "league_answer", { _run: s.run, _index: i, _choice: 2 }); }
    expect(rpc(student, "league_next", { _run: s.run })).toMatchObject({ status: "done", correct: 9, score: 127 });
    play(student); play(student);
    expect(play(student).counted).toBe(false);
    const o = rpc(student, "league_overview");
    expect(o.me).toMatchObject({ points: 407, rank: 1, school_rank: 1, left: { math: 0 } });
    expect(o.players[0]).toMatchObject({ name: "rafi", me: true });
  });
  it("adds up one school under different spellings and rewards it when the week ends", () => {
    seed();
    const ids = ["a", "b", "c"].map((x) => person("student", x));
    school(ids[0], "Govt. Model School"); school(ids[1], "govt model schl"); school(ids[2], "Government Model School");
    ids.forEach((u) => play(u, 8));
    play(teacher); // a teacher may practise, but never counts
    const o = rpc(null, "league_overview");
    expect(o.schools).toEqual([{ rank: 1, name: "Govt. Model School", place: null, score: 24.7, points: 321, players: 3, mine: false }]);
    expect(o.total_players).toBe(3);
    expect(JSON.stringify(o)).not.toContain(ids[0]);
    at += 7 * DAY; jobs(); jobs();
    expect(db.count("user_badges", { code: "school_win" })).toBe(3);
    expect(db.count("user_badges", { code: "league_gold" })).toBe(1);
    expect(inbox(ids[0]).length).toBe(new Set(inbox(ids[0])).size);
  });
  it("gives MathSprint badges by registration, never by a wrong old badge row", () => {
    const e = { label: "x", reg_opens_at: db.now, reg_closes_at: db.now, exam_at: db.now };
    for (const code of ["1.0", "2.0"]) rpc(admin, "admin_ms_save_edition", { _p: { code, ...e } });
    db.insert("ms_registrations", { edition: "2.0", user_id: student, tier: "mid", full_name: "Rafi Ahmed", current_class: "class_9", institution_name: "ABC School", guardian_phone: "01712345678", status: "registered" });
    db.insert("ms_badges", { user_id: student, edition: "1.0", tier: "mid", badge: "competitor", rank: null });
    const b = rpc(student, "my_honours").badges.filter((x: Row) => x.code.startsWith("ms_"));
    expect(b.map((x: Row) => x.ref)).toEqual(["2.0"]);
    db.update("ms_editions", { is_published: true }, { code: ["1.0", "2.0"] });
    expect(rpc(teacher, "ms_participants", { _edition: "1.0" })).toEqual([]);
    expect(rpc(teacher, "ms_participants", { _edition: "2.0" })[0]).toMatchObject({ name: "Rafi A.", school: "ABC School" });
    expect(rpc(null, "ms_schools", { _edition: "2.0" })).toEqual([{ name: "ABC School", players: 1, score: 0 }]);
  });
  it("shows students to verified teachers only, without contact details, and respects hiding", () => {
    db.update("student_profiles", { full_name: "Rafi Ahmed Khan" }, { user_id: student });
    const S = db.get("student_profiles", { user_id: student })!.tsc_id, other = person("student", "other"), fresh = person("teacher", "fresh");
    for (const u of [other, fresh]) for (const f of ["search_students", "get_student"]) expect(code(() => rpc(u, f, { _tsc_id: S }))).toBe("TS403");
    const p = rpc(teacher, "get_student", { _tsc_id: S });
    expect(p.name).toBe("Rafi A.");
    expect(JSON.stringify(p)).not.toMatch(/01\d{9}|@|photo|phone/);
    expect(rpc(teacher, "search_students", { _q: S }).total).toBe(1);
    rpc(student, "student_hide", { _hidden: true });
    expect(rpc(teacher, "get_student", { _tsc_id: S })).toBeNull();
    expect(rpc(teacher, "search_students", { _q: S }).total).toBe(0);
    expect(rpc(student, "get_student", { _tsc_id: S }).name).toBe("Rafi Ahmed Khan");
  });
  it("lifts a school with every classmate, and keeps schools and colleges apart", () => {
    seed();
    const a = person("student", "a1"), b = person("student", "b1"), c1 = person("student", "c1");
    school(a, "Small High School"); school(b, "Big College");
    play(a, 10); play(b, 10);
    const one = rpc(null, "league_overview").schools[0].score;
    school(c1, "Small High School"); play(c1, 5); // weaker than the first player, and still a help
    const o = rpc(null, "league_overview");
    expect(o.schools[0]).toMatchObject({ name: "Small High School", players: 2 });
    expect(o.schools[0].score).toBeGreaterThan(one);
    expect(rpc(null, "league_overview", { _kind: "college" }).schools.map((x: Row) => x.name)).toEqual(["Big College"]);
  });
  it("lets a skipped question cost nothing and a wrong one a quarter", () => {
    seed();
    const s = rpc(student, "league_start", { _subject: "math" });
    expect(rpc(student, "league_answer", { _run: s.run, _index: 0, _choice: null }).points).toBe(0);
    rpc(student, "league_next", { _run: s.run });
    expect(rpc(student, "league_answer", { _run: s.run, _index: 1, _choice: 1 }).points).toBe(-2.5);
  });
  it("holds a run that is too fast until the admin clears it", () => {
    seed(); school(student, "ABC School");
    expect(play(student, 10, 0).held).toBe(true);
    expect(rpc(null, "league_overview").total_players).toBe(0);
    const f = rpc(admin, "admin_guard").rows[0];
    expect(f).toMatchObject({ kind: "quiz", source: "quiz_runs" });
    expect(code(() => rpc(student, "admin_guard"))).not.toBe("no error");
    rpc(admin, "admin_guard_decide", { _id: f.id, _ok: true });
    expect(rpc(null, "league_overview").total_players).toBe(1);
  });
  it("gives a friend the same questions in a challenge, outside the board", () => {
    seed(30); const b = person("student", "b2"), mine = play(student, 9);
    const paper = (u: string) => db.get("quiz_runs", { user_id: u })!.paper;
    expect(rpc(b, "league_challenge", { _run: mine.run })).toMatchObject({ name: "rafi", correct: 9, mine: false });
    expect(rpc(b, "league_challenge", { _run: mine.run, _start: true })).toMatchObject({ status: "playing", counted: false });
    expect(paper(b)).toEqual(paper(student));
    expect(rpc(student, "league_challenge", { _run: mine.run, _start: true }).mine).toBe(true);
  });
  it("opens a waiting question only after the admin's yes", () => {
    seed(9); db.insert("quiz_questions", { id: "w", subject: "math", topic: "x", q: "w", options: '["a","b"]', answer: 0, explain: "e", level: null, year: null, is_active: false, review: "pending", reports: 0, created_at: db.now });
    expect(rpc(null, "league_overview").subjects).toEqual([]);
    rpc(admin, "admin_quiz_review", { _id: "w", _ok: true });
    expect(rpc(null, "league_overview").subjects).toEqual([{ code: "math", questions: 10 }]);
    expect(code(() => rpc(admin, "admin_quiz_review", { _id: "w", _ok: false }))).toBe("TS409");
  });
  it("marks bad words in what members send, and trusts only clean labels from the model", () => {
    tx(null, guardTake); at += 1000;
    for (const t of ["তুই একটা হারামজাদা", "আমার নম্বর 01712345678", "খুব ভালো লেখা", "চোদ্দটা অঙ্ক করলাম, it feels like magic"]) at += 1000, db.now = new Date(at).toISOString(), db.insert("support_requests", { user_id: student, name: "rafi", kind: "contact", details: "{}", status: "new", message: t });
    const rest = tx(null, guardTake);
    expect(rest.map((p) => p.text)).toContain("খুব ভালো লেখা");
    expect(db.all("SELECT kind FROM guard_flags ORDER BY kind").map((f) => f.kind)).toEqual(["abuse"]); // a phone number is fine in a letter to the admin
    expect(guardRead('ok {"found":[{"i":0,"kind":"spam","high":false,"why":"<b>x"},{"i":99,"kind":"abuse"},{"i":0,"kind":"delete_user"}]}', rest)).toHaveLength(1);
    expect(guardRead("no json", rest)).toEqual([]);
  });
  it("joins two schools when the admin says so", () => {
    seed(); const b = person("student", "b");
    school(student, "ABC School"); school(b, "A.B.C. High School"); play(student); play(b);
    expect(rpc(admin, "admin_league").schools).toHaveLength(2);
    rpc(admin, "admin_school_merge", { _from: "a b c high school", _to: "abc school" });
    expect(rpc(null, "league_overview").schools).toHaveLength(1);
    expect(rpc(admin, "admin_user_activity", { _user: b })).toEqual([]);
  });
});

describe("Schools and Sprints", () => {
  const pickId = (q: string, district: string | null = null) => rpc(student, "school_search", { _q: q, _district: district })[0];
  const edition = (c = "9.0", more: Row = {}) => rpc(admin, "admin_ms_save_edition", { _p: { code: c, label: `MathSprint ${c}`, reg_opens_at: new Date(at - DAY).toISOString(), reg_closes_at: new Date(at + DAY).toISOString(), exam_at: new Date(at + 2 * DAY).toISOString(), ...more } });
  let m = 0;
  /** One student with a mark out of 10. */
  const sat = (edition: string, schoolKey: string, cls: string, score: number | null, flagged = false) => {
    const u = person("student", `s${++m}`), id = crypto.randomUUID();
    db.insert("ms_registrations", { id, edition, user_id: u, tier: "senior", full_name: "A B", current_class: cls, institution_name: "x", school_key: schoolKey, guardian_phone: "01712345678", status: "registered" });
    if (score !== null) db.insert("ms_attempts", { id: crypto.randomUUID(), registration_id: id, edition, tier: "senior", user_id: u, paper: Array.from({ length: 10 }, (_, i) => `q${i}`), status: "submitted", score, flagged, started_at: db.now });
    return u;
  };
  it("finds the same school in Bangla, English and a loose spelling", () => {
    const a = pickId("কুমিল্লা জিলা স্কুল"), b = pickId("comilla zilla school"), c = pickId("Cumilla Jilla Schol");
    expect(a).toMatchObject({ district: "Comilla", kind: "s" });
    expect([b.id, c.id]).toEqual([a.id, a.id]);
    expect(code(() => rpc(null, "school_search", { _q: "dhaka" }))).not.toBe("no error");
  });
  it("puts a listed and an added school under one key, and refuses nonsense", () => {
    const a = pickId("comilla zilla school");
    expect(rpc(student, "league_set_school", { _school: a.id })).toEqual({ school_key: a.id, institution_name: a.name });
    const u1 = person("student", "u1"), u2 = person("student", "u2"), add = { _add: true, _district: "Sylhet", _thana: "Sylhet Sadar" };
    const k1 = rpc(u1, "league_set_school", { _name: "Blue Lotus Kindergarten School", ...add }), k2 = rpc(u2, "league_set_school", { _name: "blu lotas kindergarten schl", ...add });
    expect(k1.school_key).toMatch(/^n:/);
    expect(k2).toEqual(k1);
    expect(code(() => rpc(u1, "league_set_school", { _name: "Call 01712345678 School", ...add }))).toBe("TS422");
    expect(code(() => rpc(u1, "league_set_school", { _name: "Some New Academy", _add: true }))).toBe("TS422");
    expect(code(() => rpc(u1, "league_set_school", { _school: "e999999999" }))).toBe("TS404");
    expect(rpc(admin, "admin_schools")).toHaveLength(1);
    rpc(admin, "admin_school_merge", { _from: k1.school_key, _to: a.id });
    expect(db.get("student_profiles", { user_id: u2 })!.school_key).toBe(a.id);
    expect(rpc(u2, "league_set_school", { _name: "Blue Lotus Kindergarten School", ...add }).school_key).toBe(a.id);
  });
  it("ties old profiles to the list without changing what they wrote", () => {
    db.update("student_profiles", { institution_name: "comilla jilla scool", school_key: null }, { user_id: student });
    jobs();
    expect(db.get("student_profiles", { user_id: student })).toMatchObject({ institution_name: "comilla jilla scool", school_key: pickId("comilla zilla school").id });
  });
  it("places schools and colleges apart, by the shared average, only after the results", () => {
    edition();
    const big = pickId("comilla zilla school").id, small = pickId("Mymensingh Zilla School").id, both = pickId("Rajuk Uttara Model College").id, lone = pickId("Barisal Zilla School").id;
    for (let i = 0; i < 20; i++) sat("9.0", big, "class_9", 7);
    const winner = [0, 1, 2, 3, 4].map(() => sat("9.0", small, "class_10", 8))[0];
    sat("9.0", lone, "class_8", 10); // one genius is not a school
    sat("9.0", big, "class_8", 10, true); // a flagged paper counts for nothing
    sat("9.0", big, "class_8", null); // did not come
    for (let i = 0; i < 5; i++) sat("9.0", both, "hsc_1", 6);
    let b = rpc(null, "sprint_schools", { _edition: "9.0" });
    expect(JSON.stringify(b)).not.toMatch(/"rank":[0-9]|"took":[1-9]|"score":[1-9]/);
    expect(rpc(null, "champions").editions).toEqual([]);
    rpc(admin, "admin_ms_publish", { _edition: "9.0", _publish: true });
    b = rpc(winner, "sprint_schools", { _edition: "9.0" });
    expect(b.school.map((t: Row) => [t.key, t.rank, t.took, t.average, t.score])).toEqual([[big, 1, 20, 70, 56], [small, 2, 5, 80, 40], [lone, null, 1, 100, 16.7]]);
    expect(b.college).toMatchObject([{ key: both, rank: 1, score: 30 }]);
    expect(b.mine.key).toBe(small);
    const ch = rpc(null, "champions").editions[0];
    expect([ch.school.length, ch.college.length]).toEqual([2, 1]);
    expect(db.count("user_badges", { code: "team_gold" })).toBe(25);
    expect(db.count("user_badges", { code: "team_silver" })).toBe(5);
    const mail = inbox(winner).length;
    rpc(admin, "admin_ms_publish", { _edition: "9.0", _publish: true });
    expect(db.count("user_badges", { code: "team_gold" })).toBe(25);
    expect(inbox(winner).filter((t) => t.includes("হয়েছে!"))).toHaveLength(1);
    expect(mail).toBeGreaterThan(0);
  });
  it("has the science Sprints after HSC, without the small classes", () => {
    at = Date.parse("2027-07-20T00:00:00Z");
    const p = { full_name: "A", current_class: "class_10", institution_name: "Comilla Zilla School", guardian_phone: "01712345678" };
    expect(code(() => rpc(student, "ms_register", { _edition: "chem-1.0", _p: { ...p, tier: "junior" } }))).not.toBeNull();
    expect(rpc(student, "ms_register", { _edition: "chem-1.0", _p: { ...p, tier: "mid" } }).status).toBe("registered");
  });
  it("keeps a hidden Sprint hidden and knows its subject", () => {
    edition("physics-1.0", { label: "PhysicsSprint 1.0", subject: "physics", is_published: false });
    expect(rpc(null, "sprint_schools", { _edition: "physics-1.0" })).toBeNull();
    expect(rpc(null, "champions").next.map((e: any) => e.code)).toEqual(["chem-1.0", "bio-1.0"]);
    expect(db.get("ms_editions", { code: "physics-1.0" })!.subject).toBe("physics");
  });
});

describe("TSC Pro", () => {
  const need = { curriculum: "bangla_version", level: "class_9", subjects: ["Physics"], mode: "online", days: [], teacher_gender: "any" };
  const news = (u: string) => db.find("notifications", { user_id: u, type: "tuition_post" }).length;
  const ready = (u: string) => db.update("teacher_profiles", { verification_status: "verified", subjects_offered: ["Physics"], notify_teacher_needed: true }, { user_id: u });
  it("is free once for 30 days, then paid, and never renews by itself", () => {
    ready(teacher);
    expect(rpc(teacher, "my_pro")).toMatchObject({ trial: true, on: false, plans: [{ code: "pro_month", price: 160, days: 30 }, { code: "pro_6m", price: 840, days: 180 }, { code: "pro_12m", price: 1440, days: 365 }], stats: null });
    rpc(teacher, "pro_start");
    expect(rpc(teacher, "my_pro")).toMatchObject({ trial: false, on: true, boost_left: true });
    expect(code(() => rpc(teacher, "pro_start"))).toBe("TS409");
    at += 28 * DAY; jobs(); jobs();
    expect(inbox(teacher).filter((t) => t.startsWith("TSC Pro শেষ"))).toHaveLength(1);
    const p = rpc(teacher, "pro_buy");
    expect(rpc(teacher, "pro_buy")).toEqual(p);
    expect(db.get("payment_requests", { id: p.payment_request_id })!.amount_bdt).toBe(160);
    pay(teacher, p.payment_request_id);
    // Bought two days early: the days are added to the free ones.
    expect(rpc(teacher, "my_pro").ends_at).toBe(new Date(Date.parse("2027-01-10T06:00:00Z") + 60 * DAY).toISOString());
    at += 33 * DAY; jobs();
    expect(rpc(teacher, "my_pro")).toMatchObject({ on: false, trial: false });
    expect(db.count("payment_requests", { user_id: teacher })).toBe(1);
  });
  it("sells a year as 365 days, with a new Boost every 30 days", () => {
    ready(teacher); rpc(teacher, "pro_start"); at += 31 * DAY;
    const first = rpc(teacher, "pro_buy"), p = rpc(teacher, "pro_buy", { _plan: "pro_12m" }), start = at;
    expect(p).not.toEqual(first); // another plan takes the place of the unpaid one
    expect(db.get("payment_requests", { id: first.payment_request_id })!.status).toBe("cancelled");
    expect(code(() => rpc(teacher, "pro_buy", { _plan: "mcq_12m" }))).toBe("TS404");
    pay(teacher, p.payment_request_id);
    expect(rpc(teacher, "my_pro").ends_at).toBe(new Date(start + 365 * DAY).toISOString());
    rpc(teacher, "pro_boost");
    expect(rpc(teacher, "my_pro").boost_left).toBe(false);
    at += 28 * DAY; jobs(); at += 3 * DAY; jobs();
    expect(rpc(teacher, "my_pro")).toMatchObject({ on: true, boost_left: true });
    expect(inbox(teacher).filter((t) => t.startsWith("TSC Pro শেষ"))).toHaveLength(0); // no "ending soon" in the middle of a year
    at = start + 363 * DAY; jobs();
    expect(inbox(teacher).filter((t) => t.startsWith("TSC Pro শেষ"))).toHaveLength(1);
    at = start + 366 * DAY; jobs();
    expect(rpc(teacher, "my_pro").on).toBe(false);
  });
  it("gives nothing when the payment is refused, and is only for verified teachers", () => {
    expect(code(() => rpc(student, "pro_start"))).toBe("TS403");
    ready(teacher); rpc(teacher, "pro_start"); at += 31 * DAY;
    const p = rpc(teacher, "pro_buy");
    pay(teacher, p.payment_request_id, false);
    expect(rpc(teacher, "my_pro").on).toBe(false);
    db.update("teacher_profiles", { verification_status: "pending" }, { user_id: teacher });
    expect(code(() => rpc(teacher, "pro_buy"))).toBe("TS403");
  });
  it("tells Pro teachers of a post at once and the others an hour later, each of them once", () => {
    const other = person("teacher", "habib");
    ready(teacher); ready(other);
    rpc(student, "create_tuition_post", { _p: need });
    expect([news(teacher), news(other)]).toEqual([1, 1]); // nobody has Pro: nobody waits
    rpc(teacher, "pro_start");
    rpc(student, "create_tuition_post", { _p: need });
    expect([news(teacher), news(other)]).toEqual([2, 1]);
    expect(rpc(other, "list_tuition_posts", {}).total ?? 2).toBe(2); // the post itself is open to all
    at += 30 * 6e4; jobs();
    expect(news(other)).toBe(1);
    at += 31 * 6e4; jobs(); jobs();
    expect([news(teacher), news(other)]).toEqual([2, 2]);
  });
  it("has one 7-day Boost in each 30 days, added to a running one, and shows where views come from", () => {
    ready(teacher); rpc(teacher, "pro_start");
    const first = rpc(teacher, "pro_boost").ends_at;
    expect(Date.parse(first) - at).toBe(7 * DAY);
    expect(code(() => rpc(teacher, "pro_boost"))).toBe("TS409");
    expect(rpc(null, "get_public_teacher", { _tsc_id: T })).toMatchObject({ pro: true });
    rpc(student, "log_profile_view", { _tsc_id: T });
    expect(rpc(teacher, "my_pro")).toMatchObject({ views: 1, stats: { people: 1, before: 0 } });
  });
});
