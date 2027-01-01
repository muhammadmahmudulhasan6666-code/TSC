// জ্ঞান পিপাসা (Knowledge Thirst): a student names a topic, an exam and a day, and agrees that the note will stand in MyNotes for
// everyone. TSC writes it and puts it there; whoever wants it, the asker too, buys it at the same price and reads it inside TSC.
import { ownFile } from "./account.ts";
import type { Row } from "./db.ts";
import { BD_PHONE, type Ctx, audit, card, digits, fail, int, left, list, mustAdmin, mustLogin, notify, nt, str } from "./util.ts";

const KINDS = ["chapter", "short", "concept", "mindmap", "solved", "formula", "modeltest", "other"];
const LINK = { link: "/knowledge#mine" };
/** Pages anyone may look through before buying: five of a big note, one or two of a small one. */
export const previewPages = (pages: number) => (pages >= 15 ? 5 : pages >= 5 ? 2 : 1);
const get = (c: Ctx, id: unknown): Row => c.db.get("note_requests", { id: str(id) }) ?? fail("request not found", "TS404");
const mine = (c: Ctx, id: unknown): Row => { const me = mustLogin(c), r = get(c, id); return r.user_id === me ? r : fail("not yours", "TS403"); };
const day = (v: unknown) => { const s = str(v); return s && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null; };
const noteOf = (c: Ctx, r: Row) => (r.note_id ? c.db.get("notes", { id: r.note_id }) : null);

export const thirst: Record<string, (c: Ctx, a: any) => any> = {
  ask_note(c, a) {
    const me = mustLogin(c), D = c.db, p = a._p ?? {}, topic = left(nt(p.topic), 200), kinds = list(p.kinds).filter((k: string) => KINDS.includes(k));
    if (!topic || topic.length < 3) fail("name the topic", "TS422");
    if (!kinds.length) fail("pick a kind", "TS422");
    if (p.agree !== true) fail("agree that it is published in MyNotes", "TS428");
    const phone = digits(p.phone);
    if (!BD_PHONE.test(phone)) fail("a WhatsApp number is needed", "TS423");
    const by = day(p.need_by);
    if (by && by < D.now.slice(0, 10)) fail("the day has passed", "TS422");
    if (D.count("note_requests", ["user_id = ? AND status IN ('new', 'working')", me]) >= 3) fail("three are open", "TS429");
    const photo = str(p.photo);
    if (photo && !D.has("media_files", { key: photo, owner_id: me })) fail("bad file", "TS403");
    const n = D.val<number>("SELECT coalesce(max(no), 0) FROM note_requests")! + 1;
    D.insert("note_requests", {
      id: crypto.randomUUID(), no: n, code: `KT${n}`, user_id: me, topic, kinds: JSON.stringify(kinds), level: left(nt(p.level), 60), subject: left(nt(p.subject), 60), exam: left(nt(p.exam), 120), need_by: by, phone: phone.slice(-11), agreed_at: D.now,
      size: ["short", "medium", "full"].includes(p.size) ? p.size : null, details: left(nt(p.details), 2000), photo_key: photo, status: "new", created_at: D.now, updated_at: D.now,
    });
    return `KT${n}`;
  },
  my_note_requests: (c) => c.db.find("note_requests", { user_id: mustLogin(c) }, "ORDER BY no DESC LIMIT 50").map(({ user_id, phone, note_id, ...r }) => {
    const n = noteOf(c, { note_id });
    return { ...r, kinds: JSON.parse(r.kinds), note: n && { code: n.code, title: n.title, pages: n.pages, price_bdt: n.price_bdt, live: n.status === "live", bought: c.db.get("note_purchases", { note_id: n.id, buyer_id: c.uid })?.status ?? null } };
  }),
  drop_note_request(c, a) {
    const r = mine(c, a._id);
    if (!["new", "working"].includes(r.status)) fail("too late to cancel", "TS409");
    c.db.update("note_requests", { status: "dropped", updated_at: c.db.now }, { id: r.id });
  },
  admin_note_requests(c) {
    mustAdmin(c);
    return c.db.find("note_requests", {}, "ORDER BY no DESC LIMIT 300").map(({ note_id, ...r }) => {
      const n = noteOf(c, { note_id });
      return { ...r, kinds: JSON.parse(r.kinds), who: card(c, r.user_id), email: c.db.val("SELECT email FROM auth_users WHERE id = ?", r.user_id),
        note: n && { code: n.code, title: n.title, pages: n.pages, price_bdt: n.price_bdt, status: n.status, sales: n.sales_count, bought: c.db.get("note_purchases", { note_id: n.id, buyer_id: r.user_id })?.status ?? null } };
    });
  },
  /** accept (with a day), decline (with a reason), publish (the PDF goes into MyNotes), sent (the WhatsApp message went out). */
  admin_note_request(c, a) {
    mustAdmin(c);
    const D = c.db, r = get(c, a._id), p = a._p ?? {}, set = (v: Row) => void D.update("note_requests", { ...v, updated_at: D.now }, { id: r.id });
    const at = (...s: string[]) => s.includes(r.status) || fail("not at this step", "TS409");
    let out: unknown = null;
    if (a._do === "accept") {
      at("new", "declined", "working");
      const due = day(p.due) ?? fail("give a day", "TS422");
      set({ status: "working", due_on: due, reason: null });
      notify(c, r.user_id, "knowledge", "আপনার নোট তৈরি হচ্ছে", `"${r.topic}" নোটের কাজ শুরু হয়েছে। ইনশাআল্লাহ ${due.split("-").reverse().join("/")} তারিখের মধ্যে MyNotes-এ পাবেন।`, LINK);
    } else if (a._do === "decline") {
      at("new", "working");
      const why = left(nt(p.reason), 500) ?? fail("give a reason", "TS422");
      set({ status: "declined", reason: why });
      notify(c, r.user_id, "knowledge", "এই নোটটা এখন দিতে পারছি না", why, LINK);
    } else if (a._do === "publish") {
      at("new", "working", "published");
      const price = int(p.price) ?? 0, pages = int(p.pages) ?? 0, title = left(nt(p.title), 160) ?? r.topic.slice(0, 160), old = noteOf(c, r);
      if (price < 10 || price > 5000) fail("price must be 10 to 5000", "TS422");
      if (pages < 1) fail("bad file", "TS422");
      ownFile(c, p.file, "note");
      ownFile(c, p.preview, "preview");
      const row = { title, description: left(nt(p.about), 3000), subject: r.subject, class_level: r.level, pages, price_bdt: price, full_key: p.file, preview_url: `https://media.tscmmh.bd/${p.preview}`, status: "live", approved_at: D.now };
      // The price a buyer saw while paying does not move under them: their payment keeps its own amount.
      const n = old ? D.update("notes", row, { id: old.id })[0] : D.insert("notes", { ...row, item_type: "note", language: "bn", seller_id: c.uid, byline: "TSC", house: true, terms_at: D.now })!;
      set({ status: "published", note_id: n.id, published_at: r.published_at ?? D.now });
      if (!old) notify(c, r.user_id, "mynotes", "আপনার চাওয়া নোটটা এসে গেছে", `"${title}": ${pages} পাতা, সবার জন্য ৳${price}। আগে কয়েক পাতা দেখে নিন, ভালো লাগলে তবেই নিন।`, { note: n.code, link: `/mynotes/${n.code}` });
      out = n.code;
    } else if (a._do === "sent") {
      at("published");
      set({ link_sent_at: D.now });
    } else fail("unknown step", "TS422");
    audit(c, `note_request_${a._do}`, "note_requests", r.id, { code: r.code, price: p.price ?? undefined });
    return out;
  },
};
