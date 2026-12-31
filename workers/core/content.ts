// MyNotes store, free materials, community.
import type { Row } from "./db.ts";
import { ownFile } from "./account.ts";
import { newPayment } from "./money.ts";
import { recount, talkDecide, talkIn } from "./talk.ts";
import { alertTeachers } from "./tuition.ts";
import { BD_PHONE, type Ctx, DAY, MEDIA, ago, audit, card, digits, fail, int, isAdmin, left, mustAdmin, mustLogin, ne, noContact, notify, nt, num, round, setting, str, tscIdOf, words } from "./util.ts";

const sharePct = (c: Ctx) => Number(setting(c, "mynotes")?.seller_share_pct ?? 70);
const SELLER = `coalesce(n.byline, t.full_name, s.full_name) AS seller_name, CASE WHEN n.byline IS NULL THEN coalesce(t.tsc_id, s.tsc_id) END AS seller_tsc_id
  FROM notes n LEFT JOIN teacher_profiles t ON t.user_id = n.seller_id LEFT JOIN student_profiles s ON s.user_id = n.seller_id`;
const noteBy = (c: Ctx, code: any) => c.db.get("notes", ["upper(code) = upper(?)", str(code)]);
const balance = (c: Ctx, user: string | null) => c.db.val<number>("SELECT coalesce(sum(amount_bdt), 0) FROM note_ledger WHERE seller_id = ?", user)!;
const price10 = (v: any) => {
  const n = num(v);
  return n === null ? fail("price required", "TS422") : Math.round(n / 10) * 10;
};

export const content: Record<string, (c: Ctx, a: any) => any> = {
  // ── Store ──
  list_notes(c, a) {
    const q = String(a._q ?? "").toLowerCase(), sort = a._sort ?? "popular", seller = a._seller == null ? null : String(a._seller).toUpperCase();
    const rows = c.db.all(
      `SELECT n.id, n.code, n.title, n.description, n.item_type, n.subject, n.class_level, n.language, n.pages, n.price_bdt, n.preview_url, n.cover_url, n.sales_count, n.love_count, n.rating_avg, n.featured, n.created_at, ${SELLER}
       WHERE n.status = 'live' ORDER BY n.created_at DESC`,
    ).filter(
      (n) =>
        (!q || words(n.title, n.description, n.subject, n.class_level, n.code).toLowerCase().includes(q)) && (a._subject == null || n.subject === a._subject) && (a._class == null || n.class_level === a._class) &&
        (a._type == null || n.item_type === a._type) && (seller === null || n.seller_tsc_id?.toUpperCase() === seller),
    );
    if (sort === "popular") rows.sort((x, y) => +y.featured - +x.featured || y.sales_count - x.sales_count);
    if (sort === "rating") rows.sort((x, y) => (y.rating_avg ?? 0) - (x.rating_avg ?? 0));
    if (sort === "price_low") rows.sort((x, y) => x.price_bdt - y.price_bdt);
    if (sort === "price_high") rows.sort((x, y) => y.price_bdt - x.price_bdt);
    const mine = new Set(c.uid ? c.db.find("note_purchases", { buyer_id: c.uid, status: "paid" }).map((p) => p.note_id) : []);
    return rows.slice(0, Math.min(Math.max(a._limit ?? 60, 1), 100)).map((n) => ({ ...n, owned: mine.has(n.id) }));
  },
  note_facets(c) {
    const f = (col: string) => c.db.all(`SELECT ${col} AS v, count(*) AS n FROM notes WHERE status = 'live' AND ${col} IS NOT NULL GROUP BY 1 ORDER BY 2 DESC, 1`);
    return { subjects: f("subject"), classes: f("class_level"), types: f("item_type") };
  },
  get_note(c, a) {
    const n = c.db.one(
      `SELECT n.id, n.code, n.title, n.description, n.item_type, n.subject, n.class_level, n.language, n.pages, n.price_bdt, n.preview_url, n.cover_url, n.sales_count, n.love_count, n.rating_avg, n.status, n.created_at, n.seller_id, ${SELLER}
       WHERE upper(n.code) = upper(?)`, str(a._code));
    if (!n || (n.status !== "live" && n.seller_id !== c.uid && !isAdmin(c))) return null;
    const { seller_id, ...note } = n, p = c.uid ? c.db.get("note_purchases", { note_id: n.id, buyer_id: c.uid }) : null;
    return {
      note: { ...note, my_purchase: p?.status ?? null, my_payment_request: p?.payment_request_id ?? null, is_mine: c.uid ? seller_id === c.uid : null },
      reviews: c.db.all("SELECT r.rating, r.comment, r.created_at, s.full_name FROM note_reviews r LEFT JOIN student_profiles s ON s.user_id = r.buyer_id WHERE r.note_id = ? AND r.status = 'approved' ORDER BY r.created_at DESC", n.id)
        .map(({ full_name, ...r }) => ({ ...r, name: (full_name ?? "TSC").split(" ")[0] })),
    };
  },
  note_seller(c, a) {
    const D = c.db, t = str(a._tsc_id)?.toUpperCase() ?? null;
    const u = D.one(
      `SELECT u.id, coalesce(t.tsc_id, s.tsc_id) AS tsc_id, coalesce(t.full_name, s.full_name) AS name, t.profile_photo_url AS photo_url, coalesce(t.university_name, s.institution_name) AS institution
       FROM auth_users u LEFT JOIN teacher_profiles t ON t.user_id = u.id LEFT JOIN student_profiles s ON s.user_id = u.id WHERE upper(coalesce(t.tsc_id, s.tsc_id)) = ?`, t);
    const n = u && D.one("SELECT count(*) AS notes, coalesce(sum(sales_count), 0) AS sales FROM notes WHERE seller_id = ? AND status = 'live' AND byline IS NULL", u.id);
    if (!u || !n!.notes) return null;
    const { id, ...rest } = u;
    return { ...rest, ...n };
  },
  buy_note(c, a) {
    const me = mustLogin(c), D = c.db, n = D.get("notes", { id: a._note, status: "live" }) ?? fail("note not available", "TS404");
    if (n.seller_id === me) fail("you own this note", "TS409");
    let p = D.get("note_purchases", { note_id: n.id, buyer_id: me });
    if (p && ["paid", "payment_review"].includes(p.status)) return { purchase_id: p.id, status: p.status };
    if (p?.payment_request_id && D.has("payment_requests", { id: p.payment_request_id, status: "pending" })) return { purchase_id: p.id, payment_request_id: p.payment_request_id };
    if (!p) {
      const pct = sharePct(c), share = round((n.price_bdt * pct) / 100);
      p = D.insert("note_purchases", { note_id: n.id, buyer_id: me, amount_bdt: n.price_bdt, share_pct: pct, seller_share_bdt: share, platform_share_bdt: n.price_bdt - share })!;
    }
    const v = a._voucher ? D.get("vouchers", ["id = ? AND user_id = ? AND redeemed_at IS NULL AND (expires_at IS NULL OR expires_at > ?)", a._voucher, me, D.now]) : null;
    const off = v ? Math.min(v.amount_bdt, n.price_bdt) : 0;
    const pay = newPayment(c, { service_code: "note_purchase", ref_table: "note_purchases", ref_id: p.id, list_price_bdt: n.price_bdt, discount_bdt: off, amount_bdt: n.price_bdt - off, voucher_id: off > 0 ? v!.id : null });
    D.update("note_purchases", { payment_request_id: pay.id, status: pay.amount_bdt === 0 ? "payment_review" : "awaiting_payment" }, { id: p.id });
    return { purchase_id: p.id, payment_request_id: pay.id, amount_bdt: pay.amount_bdt };
  },
  submit_note(c, a) {
    const me = mustLogin(c), p = a._p ?? {};
    if (ne(p.full_key)) ownFile(c, p.full_key, "note");
    noContact(words(p.title, p.description));
    const row: Row = { title: str(p.title)?.trim(), description: nt(p.description), subject: str(p.subject), class_level: str(p.class_level), pages: int(p.pages), price_bdt: price10(p.price_bdt) };
    let n: Row | undefined;
    if (!ne(p.id)) n = c.db.insert("notes", { ...row, seller_id: me, item_type: p.item_type ?? "note", language: p.language ?? "bn", full_key: ne(p.full_key), status: "pending_review" })!;
    else {
      const old = c.db.get("notes", { id: p.id, seller_id: me }) ?? fail("not yours", "TS403");
      n = c.db.update("notes", { ...row, item_type: p.item_type ?? old.item_type, language: p.language ?? old.language, full_key: ne(p.full_key) ?? old.full_key, status: old.status === "live" ? "live" : "pending_review" }, { id: old.id })[0];
    }
    return { id: n!.id, code: n!.code, status: n!.status };
  },
  review_note(c, a) {
    const D = c.db, n = noteBy(c, a._code);
    if (!n || !D.has("note_purchases", { note_id: n.id, buyer_id: mustLogin(c), status: "paid" })) fail("buyers only", "TS403");
    noContact(a._comment);
    const w = { note_id: n!.id, buyer_id: c.uid }, row = { rating: int(a._rating), comment: nt(a._comment), created_at: D.now };
    if (D.has("note_reviews", w)) D.update("note_reviews", row, w);
    else D.insert("note_reviews", { ...w, ...row });
    const avg = D.val<number>("SELECT avg(rating) FROM note_reviews WHERE note_id = ? AND status = 'approved'", n!.id);
    D.update("notes", { rating_avg: avg === null ? null : round(avg, 2) }, { id: n!.id });
  },
  my_library: (c) =>
    c.db.all("SELECT n.id, n.code, n.title, n.subject, n.pages, p.paid_at, p.status, p.payment_request_id FROM note_purchases p JOIN notes n ON n.id = p.note_id WHERE p.buyer_id = ? ORDER BY p.created_at DESC", c.uid)
      .map(({ id, ...n }) => ({ ...n, reviewed: c.db.has("note_reviews", { note_id: id, buyer_id: c.uid }) })),
  note_download_info(c, a) {
    const D = c.db, me = c.uid, n = noteBy(c, a._code);
    if (!n || !me) return null;
    const p = D.get("note_purchases", { note_id: n.id, buyer_id: me });
    if (n.seller_id !== me && !isAdmin(c) && p?.status !== "paid") return null;
    if (p) D.update("note_purchases", { download_count: p.download_count + 1 }, { id: p.id });
    const name = (t: string) => D.val(`SELECT full_name FROM ${t} WHERE user_id = ?`, me);
    return { key: n.full_key, title: n.title, code: n.code, email: D.val("SELECT email FROM auth_users WHERE id = ?", me), tsc_id: tscIdOf(c, me), name: name("student_profiles") ?? name("teacher_profiles") };
  },
  seller_dashboard(c) {
    const D = c.db, me = c.uid, sum = (q: string) => D.val(`SELECT coalesce(sum(amount_bdt), 0) FROM ${q}`, me);
    return {
      notes: D.all("SELECT id, code, title, status, price_bdt, sales_count, view_count, love_count, rating_avg, rejection_reason, subject, class_level, description, item_type, pages, full_key FROM notes WHERE seller_id = ? ORDER BY created_at DESC", me)
        .map(({ full_key, ...n }) => ({ ...n, has_file: full_key !== null })),
      earned: sum("note_ledger WHERE seller_id = ? AND entry_type = 'sale'"), balance: balance(c, me), pending_payout: sum("note_payouts WHERE seller_id = ? AND status = 'requested'"),
      ledger: D.all("SELECT entry_type, amount_bdt, note, created_at FROM note_ledger WHERE seller_id = ? ORDER BY created_at DESC LIMIT 100", me),
      payouts: D.find("note_payouts", { seller_id: me }, "ORDER BY created_at DESC"), share_pct: sharePct(c),
    };
  },
  request_payout(c, a) {
    const me = mustLogin(c), D = c.db, amount = int(a._amount) ?? 0, phone = digits(a._number);
    const free = balance(c, me) - D.val<number>("SELECT coalesce(sum(amount_bdt), 0) FROM note_payouts WHERE seller_id = ? AND status = 'requested'", me)!;
    if (amount < 100) fail("minimum payout is ৳100", "TS422");
    if (amount > free) fail("not enough balance", "TS422");
    if (!BD_PHONE.test(phone)) fail("invalid number", "TS423");
    D.insert("note_payouts", { seller_id: me, amount_bdt: amount, method: a._method, recipient_number: phone.slice(-11) });
    for (const r of D.find("user_roles", { role: "super_admin" })) notify(c, r.user_id, "mynotes", "নতুন payout request", `৳${amount}`);
  },
  toggle_love(c, a) {
    const me = mustLogin(c), D = c.db, row = { content_type: a._type, content_id: a._id, user_id: me };
    if (!D.del("content_loves", row)) D.insert("content_loves", row);
    const n = D.count("content_loves", { content_type: a._type, content_id: a._id });
    const t = ({ note: "notes", material: "free_materials", post: "community_posts", media: "teacher_media" } as Row)[a._type];
    if (t) D.update(t, { love_count: n }, { id: a._id });
    return n;
  },

  // ── Free materials ──
  list_free_materials(c, a) {
    const q = String(a._q ?? "").toLowerCase();
    return c.db.all("SELECT id, title, description, subject, class_level, file_url, download_count, love_count, created_at, uploader_id FROM free_materials WHERE status = 'approved' ORDER BY created_at DESC")
      .filter((m) => !q || words(m.title, m.description, m.subject).toLowerCase().includes(q)).slice(0, 200)
      .map(({ uploader_id, ...m }) => {
        const u = card(c, uploader_id);
        return { ...m, uploader: u.full_name ?? null, uploader_tsc_id: u.tsc_id ?? null };
      });
  },
  submit_free_material(c, a) {
    const me = mustLogin(c), p = a._p ?? {};
    ownFile(c, p.key, "material");
    noContact(words(p.title, p.description));
    return c.db.insert("free_materials", { uploader_id: me, title: str(p.title)?.trim(), description: nt(p.description), subject: str(p.subject), class_level: str(p.class_level), file_url: MEDIA + p.key, status: isAdmin(c) ? "approved" : "pending" })!.id;
  },
  count_material_download(c, a) {
    const m = c.db.get("free_materials", { id: a._id, status: "approved" });
    if (m) c.db.update("free_materials", { download_count: m.download_count + 1 }, { id: m.id });
  },

  // ── Community ──
  community_feed(c, a) {
    const D = c.db;
    return D.all(
      `SELECT id, category, body, image_url, bg_style, pinned, love_count, comment_count, created_at, user_id FROM community_posts WHERE status = 'approved' AND (?1 IS NULL OR category = ?1)
       ORDER BY pinned DESC, created_at DESC LIMIT ?2 OFFSET ?3`, str(a._category), Math.min(Math.max(a._limit ?? 30, 0), 60), Math.max(a._offset ?? 0, 0),
    ).map(({ user_id, ...p }) => ({
      ...p, author: card(c, user_id), loved: !!c.uid && D.has("content_loves", { content_type: "post", content_id: p.id, user_id: c.uid }),
      comments: D.all("SELECT id, body, created_at, user_id FROM community_comments WHERE post_id = ? AND status = 'approved' ORDER BY created_at", p.id).map(({ user_id: u, ...x }) => ({ ...x, author: card(c, u) })),
    }));
  },
  /** Goes live after an admin's yes; TSCI marks private details for them. */
  create_post(c, a) {
    const me = mustLogin(c), D = c.db, admin = isAdmin(c);
    if (D.count("community_posts", ["user_id = ? AND created_at > ?", me, ago(c, DAY)]) >= 5) fail("too many posts today", "TS429");
    if (a._image_key) ownFile(c, a._image_key, "community");
    const p = D.insert("community_posts", { user_id: me, category: a._category, body: str(a._body)?.trim(), image_url: a._image_key ? MEDIA + a._image_key : null, status: admin ? "approved" : "pending" })!;
    return { id: p.id, state: admin ? "live" : talkIn(c, "community_posts", p) };
  },
  /** Out of sight until it is read: "live" now, "wait" for an admin, or "check" while TSCI reads. */
  comment_post(c, a) {
    const me = mustLogin(c), D = c.db, admin = isAdmin(c);
    if (!D.has("community_posts", { id: a._post, status: "approved" })) fail("post not found");
    if (D.count("community_comments", ["user_id = ? AND created_at > ?", me, ago(c, DAY)]) >= 60) fail("too many comments today", "TS429");
    const m = D.insert("community_comments", { post_id: a._post, user_id: me, body: left(str(a._body)?.trim(), 1000), status: admin ? "approved" : "hidden" })!;
    if (admin) recount(c, a._post);
    return { id: m.id, state: admin ? "live" : talkIn(c, "community_comments", m) };
  },

  // ── Admin ──
  /** Two callers share this name: `_post` moderates a tuition post, `_id` a community post. */
  admin_moderate_post(c, a) {
    mustAdmin(c);
    const D = c.db, why = str(a._reason);
    if (a._post) {
      const ok = !!a._approve;
      const p = D.update("tuition_posts", { status: ok ? "open" : "rejected", moderation_reason: why ?? undefined }, { id: a._post, status: "pending_review" })[0] ?? fail("not awaiting review");
      if (ok) alertTeachers(c, p);
      notify(c, p.author_id, "tuition_post", ok ? "Tuition Post চালু হয়েছে" : "Tuition Post প্রকাশ করা যায়নি", ok ? `${p.code} এখন teacher-রা দেখতে পাচ্ছেন।` : why === null ? "নোটে যোগাযোগের তথ্য ছিল।" : `কারণ: ${why}`, { post_id: p.id });
      return audit(c, ok ? "post_approved" : "post_rejected", "tuition_posts", p.id, { reason: why });
    }
    if (a._pinned != null) D.update("community_posts", { pinned: a._pinned }, { id: a._id });
    if (["approved", "rejected"].includes(a._status)) talkDecide(c, "community_posts", a._id, a._status === "approved", why) ?? fail("post not found");
  },
  admin_hide_comment(c, a) {
    mustAdmin(c);
    const m = c.db.update("community_comments", { status: "hidden" }, { id: a._id })[0];
    if (m) recount(c, m.post_id);
  },
  admin_content_queue(c) {
    if (!isAdmin(c)) return null;
    const who = (k: string, to: string) => ({ [k]: u, ...r }: Row) => ({ ...r, [to]: card(c, u) });
    return {
      materials: c.db.all("SELECT id, title, subject, file_url, status, created_at, uploader_id FROM free_materials WHERE status = 'pending' ORDER BY created_at DESC").map(who("uploader_id", "uploader")),
      posts: c.db.all("SELECT id, category, body, image_url, pinned, status, created_at, user_id FROM community_posts WHERE status = 'pending' OR pinned ORDER BY created_at DESC").map(who("user_id", "author")).map((p: Row) => ({ ...p, found: c.db.val("SELECT why FROM guard_flags WHERE source = 'community_posts' AND ref = ?", p.id), reading: c.db.has("talk_queue", { ref: p.id }) })),
      stories: c.db.all("SELECT id, student_name, achievement, institution, story, teacher_id FROM success_stories WHERE status = 'pending' ORDER BY created_at DESC").map(who("teacher_id", "teacher")),
    };
  },
  admin_notes_overview(c) {
    if (!isAdmin(c)) return null;
    const D = c.db;
    return {
      notes: D.all("SELECT id, code, title, status, price_bdt, sales_count, full_key, preview_url, featured, byline, subject, created_at, seller_id FROM notes ORDER BY created_at DESC").map(({ seller_id, ...n }) => ({ ...n, seller: card(c, seller_id) })),
      payouts: D.all("SELECT id, amount_bdt, method, recipient_number, status, created_at, seller_id FROM note_payouts ORDER BY created_at DESC").map(({ seller_id, ...p }) => ({ ...p, seller: card(c, seller_id), balance: balance(c, seller_id) })),
      sales_total: D.val("SELECT coalesce(sum(amount_bdt), 0) FROM note_purchases WHERE status = 'paid'"), platform_total: D.val("SELECT coalesce(sum(platform_share_bdt), 0) FROM note_purchases WHERE status = 'paid'"),
    };
  },
  admin_review_note(c, a) {
    mustAdmin(c);
    const st = str(a._status), why = str(a._reason), old = c.db.get("notes", { id: a._id }) ?? fail("note not found");
    c.db.update("notes", {
      status: st ?? undefined, rejection_reason: st === "rejected" ? why : undefined, price_bdt: a._price ?? undefined, preview_url: ne(a._preview_url) ?? undefined, featured: a._featured ?? undefined,
      byline: a._byline == null ? undefined : ne(a._byline), approved_at: st === "live" && old.approved_at === null ? c.db.now : undefined,
    }, { id: old.id });
    if (st) notify(c, old.seller_id, "mynotes", st === "live" ? "আপনার নোট এখন MyNotes-এ live" : st === "rejected" ? "নোট প্রকাশ করা যায়নি" : "নোটের status বদলেছে", why ?? old.title, { note: old.code });
    audit(c, "note_reviewed", "notes", old.id, { status: st, price: a._price ?? null, reason: why });
  },
  admin_review_material(c, a) {
    mustAdmin(c);
    const m = c.db.update("free_materials", { status: a._approve ? "approved" : "rejected", rejection_reason: str(a._reason) }, { id: a._id })[0] ?? fail("not found");
    notify(c, m.uploader_id, "material", a._approve ? "আপনার Free Material প্রকাশিত হয়েছে" : "Free Material প্রকাশ হয়নি", str(a._reason) ?? m.title);
  },
  admin_process_payout(c, a) {
    mustAdmin(c);
    const paid = !!a._paid, trx = str(a._trx);
    const p = c.db.update("note_payouts", { status: paid ? "paid" : "rejected", admin_trx_id: trx, admin_note: str(a._note), processed_at: c.db.now }, { id: a._id, status: "requested" })[0] ?? fail("not pending");
    if (paid) c.db.insert("note_ledger", { seller_id: p.seller_id, entry_type: "payout", amount_bdt: -p.amount_bdt, payout_id: p.id, note: trx });
    notify(c, p.seller_id, "mynotes", paid ? `৳${p.amount_bdt} পাঠানো হয়েছে` : "Payout request বাতিল", str(a._note) ?? (trx ? `TrxID: ${trx}` : ""));
    audit(c, "payout_processed", "note_payouts", p.id, { paid, trx });
  },
};
