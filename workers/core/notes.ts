// MyNotes between a writer and TSC: sending in, quality check, a price both agree on, changes, and taking down.
//
// status         stage      whose turn
// pending_review (empty)    TSC checks it
// pending_review counter    TSC answers the writer's price
// draft          changes    the writer improves it and sends it again
// draft          offer      the writer says yes or no to TSC's price
// live           (empty)    nobody's; `next` holds an edited version until TSC has checked it, and the old one stays on sale
import type { Row } from "./db.ts";
import { ownFile } from "./account.ts";
import { sharePct } from "./content.ts";
import { type Ctx, audit, card, fail, int, isAdmin, left, mustAdmin, mustLogin, ne, noContact, notify, nt, num, str, words } from "./util.ts";

/** The writer agreement in /terms; its date is kept with the writer's yes. */
export const NOTE_TERMS = "2027-01-01";
const price = (v: any) => {
  const n = num(v);
  if (n === null || n < 0 || n > 5000) fail("price must be between 0 and 5000", "TS422");
  return Math.round(n! / 10) * 10;
};
const nextOf = (n: Row): Row | null => (n.next ? JSON.parse(n.next) : null);
/** The price the writer asks for now. */
export const asked = (n: Row): number => (n.stage === "counter" ? n.offer_bdt : (nextOf(n)?.price_bdt ?? n.price_bdt));
const say = (c: Ctx, n: Row, kind: string, body: string | null = null, price_bdt: number | null = null, from_admin = false) =>
  c.db.insert("note_thread", { id: crypto.randomUUID(), note_id: n.id, user_id: c.uid, from_admin, kind, body: left(body, 1500), price_bdt, created_at: c.db.now });
const threadOf = (c: Ctx, id: string) => c.db.all("SELECT id, from_admin, kind, body, price_bdt, created_at FROM note_thread WHERE note_id = ? ORDER BY created_at, rowid", id);
const tell = (c: Ctx, n: Row, title: string, body: string) => notify(c, n.seller_id, "mynotes", title, body, { note: n.code, link: `/dashboard/selling?note=${n.code}` });
/** Both sides said yes: the checked version goes on sale at the agreed price. */
function publish(c: Ctx, n: Row, at: number) {
  const key = nextOf(n)?.full_key ?? n.full_key;
  if (!key) fail("the PDF is missing", "TS422");
  c.db.update("notes", { ...nextOf(n), price_bdt: at, status: "live", stage: null, offer_bdt: null, next: null, rejection_reason: null, approved_at: n.approved_at ?? c.db.now }, { id: n.id });
}

export const notes: Record<string, (c: Ctx, a: any) => any> = {
  submit_note(c, a) {
    const me = mustLogin(c), p = a._p ?? {}, D = c.db;
    if (p.terms !== true) fail("the writer agreement is needed", "TS422");
    if (ne(p.full_key)) ownFile(c, p.full_key, "note");
    noContact(words(p.title, p.description, p.message));
    const title = str(p.title)?.trim();
    if (!title || title.length > 160) fail("title needed", "TS422");
    const row: Row = { title, description: left(nt(p.description), 3000), subject: str(p.subject), class_level: str(p.class_level), pages: int(p.pages), price_bdt: price(p.price_bdt), item_type: p.item_type ?? "note", digital: p.digital === true ? 1 : 0 };
    if (ne(p.full_key)) Object.assign(row, { full_key: p.full_key, raw_key: null });
    const msg = nt(p.message);
    if (!ne(p.id)) {
      if (!row.full_key) fail("the PDF is missing", "TS422");
      const n = D.insert("notes", { ...row, seller_id: me, language: p.language ?? "bn", status: "pending_review", terms_at: D.now })!;
      say(c, n, "submitted", msg, row.price_bdt);
      return { id: n.id, code: n.code, status: n.status };
    }
    const old = D.get("notes", { id: str(p.id), seller_id: me }) ?? fail("not yours", "TS403");
    const was = { ...old, ...nextOf(old) } as Row;
    let agreed: string | null = D.now;
    if (!row.full_key && was.raw_key) {
      // TSC's digital version stays with the note, unless the writer goes back to their own file and its larger share.
      Object.assign(row, row.digital ? { full_key: was.full_key, raw_key: was.raw_key } : { full_key: was.raw_key, raw_key: null, preview_url: null });
      if (row.digital) agreed = old.terms_at; // not before they have looked at it
    }
    // A live note stays as buyers see it until TSC has checked the new version.
    const n = D.update("notes", old.status === "live" ? { next: JSON.stringify(row), stage: null, offer_bdt: null, terms_at: agreed } : { ...row, status: "pending_review", stage: null, offer_bdt: null, terms_at: agreed }, { id: old.id })[0];
    say(c, n, "again", msg, row.price_bdt);
    return { id: n.id, code: n.code, status: n.status };
  },
  /** The writer's answer: yes to TSC's price, another price, a message, or off the shop. */
  note_reply(c, a) {
    const D = c.db, n = D.get("notes", { id: str(a._note), seller_id: mustLogin(c) }) ?? fail("not yours", "TS403"), text = nt(a._text);
    noContact(text);
    if (a._do === "message") {
      if (!text) fail("write something", "TS422");
      say(c, n, "message", text);
    } else if (a._do === "accept" || a._do === "counter") {
      if (n.stage !== "offer") fail("there is no open price offer", "TS409");
      if (a._terms !== true) fail("the writer agreement is needed", "TS422");
      const at = a._do === "accept" ? n.offer_bdt : price(a._price);
      D.update("notes", { terms_at: D.now }, { id: n.id });
      say(c, n, a._do, text, at);
      if (at === n.offer_bdt) {
        publish(c, n, at);
        say(c, n, "live", null, at, true);
      } else D.update("notes", { stage: "counter", offer_bdt: at, status: n.status === "live" ? "live" : "pending_review" }, { id: n.id });
    } else if (a._do === "withdraw") {
      D.update("notes", { status: "takedown", stage: "withdrawn", offer_bdt: null, next: null, featured: false }, { id: n.id });
      say(c, n, "withdraw", text);
    } else fail("unknown answer", "TS422");
    return true;
  },
  /** Everything for the writer's own page. */
  my_notes: (c) =>
    c.db.all("SELECT * FROM notes WHERE seller_id = ? ORDER BY updated_at DESC", mustLogin(c)).map((n) => ({
      id: n.id, code: n.code, title: n.title, description: n.description, item_type: n.item_type, subject: n.subject, class_level: n.class_level, pages: n.pages, price_bdt: n.price_bdt, status: n.status, stage: n.stage, offer_bdt: n.offer_bdt,
      next: !!n.next, has_file: !!n.full_key, digital: !!n.digital, digital_key: nextOf(n)?.raw_key ? nextOf(n)!.full_key : n.raw_key ? n.full_key : null, sales_count: n.sales_count, view_count: n.view_count, love_count: n.love_count, rating_avg: n.rating_avg, rejection_reason: n.rejection_reason, thread: threadOf(c, n.id),
    })),

  // ── Admin ──
  admin_notes_overview(c) {
    if (!isAdmin(c)) return null;
    const D = c.db, bal = (u: string) => D.val<number>("SELECT coalesce(sum(amount_bdt), 0) FROM note_ledger WHERE seller_id = ?", u);
    return {
      notes: D.all("SELECT * FROM notes ORDER BY created_at DESC").map(({ seller_id, next, quality, ...n }) => {
        const d = D.get("note_advice", { note_id: n.id });
        return { ...n, asked: asked({ ...n, next }), next: next ? JSON.parse(next) : null, quality: quality ? JSON.parse(quality) : null, advice: d && { ...d, quality: d.quality ? JSON.parse(d.quality) : null }, seller: card(c, seller_id), thread: threadOf(c, n.id) };
      }),
      payouts: D.all("SELECT id, amount_bdt, method, recipient_number, status, admin_trx_id, admin_note, created_at, seller_id FROM note_payouts ORDER BY created_at DESC").map(({ seller_id, ...p }) => ({ ...p, seller: card(c, seller_id), balance: bal(seller_id) })),
      sales_total: D.val("SELECT coalesce(sum(amount_bdt), 0) FROM note_purchases WHERE status = 'paid'"), platform_total: D.val("SELECT coalesce(sum(platform_share_bdt), 0) FROM note_purchases WHERE status = 'paid'"),
      share_pct: sharePct(c), digital_pct: sharePct(c, true),
    };
  },
  /** One step on a note. `live` at another price than the writer's, or before the writer's yes to the agreement, becomes an offer. */
  admin_note_step(c, a) {
    mustAdmin(c);
    const D = c.db, n = D.get("notes", { id: str(a._id) }) ?? fail("note not found", "TS404"), text = nt(a._text), act = str(a._do), live = n.status === "live";
    const marks = a._p?.quality, quality = marks && Object.fromEntries(["content", "clear", "scan", "full", "price"].map((k) => [k, Math.min(Math.max(int(marks[k]) ?? 0, 0), 5)]));
    if (quality) D.update("notes", { quality: JSON.stringify(quality) }, { id: n.id });
    const why = () => text ?? fail("write the reason for the writer", "TS422");
    let did = act;
    if (act === "live") {
      const at = a._price == null ? asked(n) : price(a._price);
      const v = { ...n, ...nextOf(n) } as Row;
      if (!v.full_key) fail("the PDF is missing", "TS422");
      if (v.digital && !v.raw_key) fail("the digital version is missing", "TS425");
      if (at === asked(n) && n.terms_at) {
        publish(c, n, at);
        say(c, n, "live", text, at, true);
        tell(c, n, "আপনার নোট এখন MyNotes-এ live", `${n.title}: দাম ৳${at}।${text ? ` ${text}` : ""}`);
      } else {
        did = "offer";
        D.update("notes", { stage: "offer", offer_bdt: at, status: live ? "live" : "draft" }, { id: n.id });
        say(c, n, "offer", text, at, true);
        tell(c, n, `আপনার নোটের জন্য TSC-র প্রস্তাব: ৳${at}`, `${n.title}। রাজি থাকলে এক চাপেই live হবে, না হলে নিজের দাম জানান।${text ? ` ${text}` : ""}`);
      }
    } else if (act === "changes") {
      D.update("notes", { stage: "changes", offer_bdt: null, status: live ? "live" : "draft" }, { id: n.id });
      say(c, n, "changes", why(), null, true);
      tell(c, n, "আপনার নোটে একটু কাজ বাকি", `${n.title}: ${text}`);
    } else if (act === "reject") {
      // Turning down an edit leaves the version on sale as it is.
      D.update("notes", live ? { next: null, stage: null, offer_bdt: null } : { status: "rejected", stage: null, offer_bdt: null, rejection_reason: left(why(), 500) }, { id: n.id });
      say(c, n, "rejected", why(), null, true);
      tell(c, n, live ? "নোটের নতুন version নেওয়া যায়নি" : "নোট প্রকাশ করা যায়নি", `${n.title}: ${text}`);
    } else if (act === "takedown") {
      D.update("notes", { status: "takedown", stage: null, offer_bdt: null, next: null, featured: false, rejection_reason: left(why(), 500) }, { id: n.id });
      say(c, n, "takedown", why(), null, true);
      tell(c, n, "নোটটা MyNotes থেকে সরানো হয়েছে", `${n.title}: ${text}`);
    } else if (act === "message") {
      say(c, n, "message", text ?? fail("write something", "TS422"), null, true);
      tell(c, n, "আপনার নোট নিয়ে TSC-র বার্তা", `${n.title}: ${text}`);
    } else if (act === "reopen") {
      if (live) fail("the note is live", "TS409");
      D.update("notes", { status: "pending_review", stage: null, offer_bdt: null, rejection_reason: null }, { id: n.id });
      say(c, n, "reopen", text, null, true);
    } else if (act === "feature") D.update("notes", { featured: !n.featured }, { id: n.id });
    else if (act === "digital") {
      // TSC's digital version takes the place of the writer's file. The writer sees it and says yes before it is sold.
      const key = str(a._key), next = nextOf(n), v = { ...n, ...next } as Row;
      ownFile(c, key, "note");
      if (!v.digital) fail("the writer did not ask for this", "TS409");
      const set = { full_key: key, raw_key: v.raw_key ?? v.full_key, pages: int(a._pages) ?? v.pages, preview_url: null };
      D.update("notes", { terms_at: null, ...(next ? { next: JSON.stringify({ ...next, ...set }) } : set) }, { id: n.id });
    } else if (act === "preview") {
      const key = str(a._key);
      ownFile(c, key, "preview");
      const url = `https://media.tscmmh.bd/${key}`, next = nextOf(n);
      D.update("notes", next ? { next: JSON.stringify({ ...next, preview_url: url }) } : { preview_url: url }, { id: n.id });
    } else if (act !== "score") fail("unknown step", "TS422");
    if (["live", "offer", "changes", "reject", "takedown"].includes(did!)) D.del("note_advice", { note_id: n.id });
    audit(c, "note_reviewed", "notes", n.id, { step: did, price: a._price ?? null, reason: text });
    return did;
  },
};
