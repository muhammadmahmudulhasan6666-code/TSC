// জ্ঞান পিপাসা (Knowledge Thirst): a student names a topic, an exam and a day; TSC writes the note, shows a few pages and a
// final price, and only a student who likes it pays. Nothing is owed before that.
import type { Row } from "./db.ts";
import { newPayment } from "./money.ts";
import { type Ctx, audit, card, fail, int, isAdmin, left, list, mustAdmin, mustLogin, notify, nt, reason, RETRY, str, tscIdOf } from "./util.ts";

const KINDS = ["chapter", "short", "concept", "mindmap", "solved", "formula", "modeltest", "other"];
const LINK = { link: "/knowledge#mine" };
/** Pages shown before paying: five of a big note, one or two of a small one. */
export const previewPages = (pages: number) => (pages >= 15 ? 5 : pages >= 5 ? 2 : 1);
const get = (c: Ctx, id: unknown): Row => c.db.get("note_requests", { id: str(id) }) ?? fail("request not found", "TS404");
const mine = (c: Ctx, id: unknown): Row => { const me = mustLogin(c), r = get(c, id); return r.user_id === me ? r : fail("not yours", "TS403"); };
const day = (v: unknown) => { const s = str(v); return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null; };

export function thirstPaid(c: Ctx, p: Row, proof: boolean, ok: boolean, no: boolean, old: string) {
  const D = c.db, r = D.get("note_requests", { id: p.ref_id });
  if (!r) return;
  if (ok) {
    D.update("note_requests", { status: "paid", paid_at: D.now, updated_at: D.now }, { id: r.id });
    notify(c, r.user_id, "knowledge", "আপনার নোট তৈরি, এখনই পড়ুন", `"${r.topic}" নোটটা এখন download করা যাবে।`, LINK);
  } else if (old === "approved" && p.status !== "approved") D.update("note_requests", { status: "refunded", updated_at: D.now }, { id: r.id });
  else if (no) notify(c, r.user_id, "payment", "Payment যাচাই করা যায়নি", reason(p.admin_note) + RETRY, LINK);
  if (proof || no) D.update("note_requests", { updated_at: D.now }, { id: r.id });
}
/** The file a buyer may take home; the same shape as a MyNotes file. */
export function thirstFile(c: Ctx, code: string): Row | null {
  const r = c.db.get("note_requests", { code });
  if (!r?.file_key || !c.uid || !(isAdmin(c) || (r.user_id === c.uid && r.status === "paid"))) return null;
  if (r.user_id === c.uid) c.db.update("note_requests", { downloads: r.downloads + 1 }, { id: r.id });
  return { key: r.file_key, title: r.topic, code: r.code, free: false, email: c.db.val("SELECT email FROM auth_users WHERE id = ?", c.uid), tsc_id: tscIdOf(c, c.uid) };
}
const payOf = (c: Ctx, r: Row) => (r.payment_id ? c.db.get("payment_requests", { id: r.payment_id }) : null);

export const thirst: Record<string, (c: Ctx, a: any) => any> = {
  ask_note(c, a) {
    const me = mustLogin(c), D = c.db, p = a._p ?? {}, topic = left(nt(p.topic), 200), kinds = list(p.kinds).filter((k: string) => KINDS.includes(k));
    if (!topic || topic.length < 3) fail("name the topic", "TS422");
    if (!kinds.length) fail("pick a kind", "TS422");
    const by = day(p.need_by);
    if (by && by < D.now.slice(0, 10)) fail("the day has passed", "TS422");
    if (D.count("note_requests", ["user_id = ? AND status IN ('new', 'working')", me]) >= 3) fail("three are open", "TS429");
    const photo = str(p.photo);
    if (photo && !D.has("media_files", { key: photo, owner_id: me })) fail("bad file", "TS403");
    const n = D.val<number>("SELECT coalesce(max(no), 0) FROM note_requests")! + 1;
    D.insert("note_requests", {
      id: crypto.randomUUID(), no: n, code: `KT${n}`, user_id: me, topic, kinds: JSON.stringify(kinds), level: left(nt(p.level), 60), subject: left(nt(p.subject), 60), exam: left(nt(p.exam), 120), need_by: by,
      size: ["short", "medium", "full"].includes(p.size) ? p.size : null, details: left(nt(p.details), 2000), photo_key: photo, status: "new", downloads: 0, created_at: D.now, updated_at: D.now,
    });
    return `KT${n}`;
  },
  my_note_requests: (c) => c.db.find("note_requests", { user_id: mustLogin(c) }, "ORDER BY no DESC LIMIT 50").map(({ file_key, user_id, ...r }) => {
    const p = payOf(c, { payment_id: r.payment_id });
    return { ...r, kinds: JSON.parse(r.kinds), pay_status: p?.status ?? null, pay_sent: !!p?.trx_id };
  }),
  drop_note_request(c, a) {
    const r = mine(c, a._id);
    if (!["new", "working", "ready"].includes(r.status)) fail("too late to cancel", "TS409");
    const p = payOf(c, r);
    if (p?.status === "pending" && p.trx_id) fail("a payment is being checked", "TS409");
    if (p?.status === "pending") c.db.update("payment_requests", { status: "cancelled" }, { id: p.id });
    c.db.update("note_requests", { status: "dropped", updated_at: c.db.now }, { id: r.id });
  },
  /** The price is the one TSC set with the note; it does not move. */
  buy_note_request(c, a) {
    const r = mine(c, a._id), old = payOf(c, r);
    if (r.status !== "ready") fail("not for sale now", "TS409");
    if (old?.status === "pending") return old.id;
    const p = newPayment(c, { service_code: "custom_note", ref_table: "note_requests", ref_id: r.id, list_price_bdt: r.price_bdt, discount_bdt: 0, amount_bdt: r.price_bdt });
    c.db.update("note_requests", { payment_id: p.id, updated_at: c.db.now }, { id: r.id });
    return p.id;
  },
  rate_note_request(c, a) {
    const r = mine(c, a._id), n = int(a._rating) ?? 0;
    if (r.status !== "paid") fail("buyers only", "TS403");
    if (n < 1 || n > 5) fail("1 to 5 stars", "TS422");
    c.db.update("note_requests", { rating: n, comment: left(nt(a._comment), 500) }, { id: r.id });
  },
  admin_note_requests(c) {
    mustAdmin(c);
    return c.db.find("note_requests", {}, "ORDER BY no DESC LIMIT 300").map((r) => {
      const p = payOf(c, r);
      return { ...r, kinds: JSON.parse(r.kinds), who: card(c, r.user_id), email: c.db.val("SELECT email FROM auth_users WHERE id = ?", r.user_id), pay_status: p?.status ?? null, pay_sent: !!p?.trx_id };
    });
  },
  /** accept (with a day), decline (with a reason), deliver (file, pages, preview, price), fix (a better file for the same note). */
  admin_note_request(c, a) {
    mustAdmin(c);
    const D = c.db, r = get(c, a._id), set = (v: Row) => void D.update("note_requests", { ...v, updated_at: D.now }, { id: r.id });
    const own = (key: unknown, kind: string) => { const k = str(key); return k && D.has("media_files", { key: k, kind }) ? k : fail("bad file", "TS403"); };
    const at = (...s: string[]) => s.includes(r.status) || fail("not at this step", "TS409");
    if (a._do === "accept") {
      at("new", "declined", "working");
      const due = day(a._due) ?? fail("give a day", "TS422");
      set({ status: "working", due_on: due, reason: null });
      notify(c, r.user_id, "knowledge", "আপনার নোট তৈরি হচ্ছে", `"${r.topic}" নোটের কাজ শুরু হয়েছে। ইনশাআল্লাহ ${due.split("-").reverse().join("/")} তারিখের মধ্যে preview দেখতে পাবেন।`, LINK);
    } else if (a._do === "decline") {
      at("new", "working");
      const why = left(nt(a._reason), 500) ?? fail("give a reason", "TS422");
      set({ status: "declined", reason: why });
      notify(c, r.user_id, "knowledge", "এই নোটটা এখন দিতে পারছি না", why, LINK);
    } else if (a._do === "deliver") {
      at("new", "working", "ready");
      if (payOf(c, r)?.status === "pending") fail("the student is paying now", "TS409"); // a price never moves under a buyer
      const price = int(a._price) ?? 0, pages = int(a._pages) ?? 0;
      if (price < 10 || price > 5000) fail("price must be 10 to 5000", "TS422");
      if (pages < 1) fail("bad file", "TS422");
      set({ status: "ready", file_key: own(a._file, "note"), preview_key: own(a._preview, "preview"), pages, preview_pages: previewPages(pages), price_bdt: price, message: left(nt(a._message), 1000), ready_at: D.now });
      notify(c, r.user_id, "knowledge", "আপনার নোটের preview দেখুন", `"${r.topic}" নোটটা তৈরি: ${pages} পাতা, দাম ৳${price}। আগে preview দেখুন, ভালো লাগলে তবেই নিন।`, LINK);
    } else if (a._do === "fix") {
      at("paid");
      set({ file_key: own(a._file, "note"), pages: int(a._pages) ?? r.pages });
      notify(c, r.user_id, "knowledge", "আপনার নোট আরও ভালো হয়েছে", `"${r.topic}" নোটের নতুন ফাইল দিয়েছি। কোনো বাড়তি টাকা লাগবে না, আবার download করে নিন।`, LINK);
    } else fail("unknown step", "TS422");
    audit(c, `note_request_${a._do}`, "note_requests", r.id, { code: r.code, price: a._price ?? undefined });
  },
};
