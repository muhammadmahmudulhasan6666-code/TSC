// Payments, contact unlocks, boosts. Prices and every state change live here, never in the browser.
import type { Row } from "./db.ts";
import { companionPaid } from "./companions.ts";
import { examPaid } from "./exams.ts";
import { solvePaid } from "./solve.ts";
import { coursePaid } from "./courses.ts";
import { mcqPaid } from "./mcq.ts";
import { proPaid } from "./pro.ts";
import {
  BD_PHONE, type Ctx, DAY, H, RETRY, V, addMonths, ago, audit, card, code6, digits, fail, findContact, hasRole, isAdmin, later, left, mustAdmin, mustLogin, ne, notify, nt,
  phoneOf, reason, setting, str, verifiedTeacher,
} from "./util.ts";

export const newPayment = (c: Ctx, p: Row): Row =>
  c.db.insert("payment_requests", { user_id: c.uid, reference_code: `TSC-${code6()}`, ...p })!;

/** A voucher this user can spend now, or null when none was given. */
function usableVoucher(c: Ctx, id: any): Row | null {
  if (!id) return null;
  const v = c.db.get("vouchers", ["id = ? AND user_id = ? AND redeemed_at IS NULL AND (expires_at IS NULL OR expires_at > ?)", id, c.uid, c.db.now]);
  return v ?? fail("voucher not usable");
}

export function createPayment(c: Ctx, service: string, refTable: string, refId: string, voucher: any = null): Row {
  mustLogin(c);
  const price = c.db.get("service_prices", { code: service, is_active: true }) ?? fail("unknown service");
  const v = usableVoucher(c, voucher);
  const discount = v ? Math.min(v.amount_bdt, price.price_bdt) : 0;
  return newPayment(c, {
    service_code: service, ref_table: refTable, ref_id: refId, list_price_bdt: price.price_bdt, discount_bdt: discount, amount_bdt: price.price_bdt - discount, voucher_id: v?.id ?? null,
  });
}
/** The terms on the site now (app/content/pages.ts): kept with every payment. */
export const TERMS = "2027-01-02";
/** The plans of one service that are on sale: shortest first. */
export const plansOf = (c: Ctx, like: "mcq" | "mcq_full" | "pro" | "exam" | "solve") =>
  c.db.all(`SELECT code, price_bdt AS price, duration_days AS days FROM service_prices WHERE code IN ('${like}_month', '${like}_3m', '${like}_6m', '${like}_12m') AND is_active ORDER BY duration_days`) as { code: string; price: number; days: number }[];
/** Buying one of them. An unpaid request for the same plan is opened again; one for another plan makes way, unless its proof is already in. */
export function buyPlan(c: Ctx, like: "mcq" | "mcq_full" | "pro" | "exam" | "solve", want: unknown, table: "mcq_plans" | "teacher_pro" | "exam_plans" | "solve_plans", old: Row | null | undefined, fresh: () => Row, voucher: unknown) {
  const code = plansOf(c, like).find((p) => p.code === (want ?? `${like}_month`))?.code ?? fail("no such plan", "TS404");
  const open = old?.payment_request_id ? c.db.get("payment_requests", { id: old.payment_request_id, status: "pending" }) : null;
  if (open && (open.trx_id !== null || open.service_code === code)) return { payment_request_id: open.id as string };
  if (open) setPayment(c, open.id, { status: "cancelled" });
  const row = old ?? fresh(), pay = createPayment(c, code, table, row.id, voucher);
  c.db.update(table, { payment_request_id: pay.id }, { id: row.id });
  return { payment_request_id: pay.id as string };
}
const isPending = (c: Ctx, id: any) => !!id && c.db.has("payment_requests", { id, status: "pending" });

/** The only way a payment changes: updates the row, then moves whatever was being paid for (was: database triggers). */
export function setPayment(c: Ctx, id: string, set: Row): Row {
  const old = c.db.get("payment_requests", { id })!;
  const now = c.db.update("payment_requests", set, { id })[0];
  const D = c.db, svc: string = now.service_code;
  const proof = now.trx_id !== null && old.trx_id === null;
  const reviewed = old.status === "pending" && now.status !== "pending";
  const ok = reviewed && now.status === "approved", no = reviewed && now.status === "rejected";
  const review = { status: "payment_review" }, waiting = { status: "awaiting_payment" };
  const sorry = (user: string, meta: Row) => notify(c, user, "payment", "Payment যাচাই করা যায়নি", reason(now.admin_note) + RETRY, meta);

  if (svc === "contact_unlock" && proof) D.update("contact_unlocks", review, { payment_request_id: id, ...waiting });
  if (svc === "smart_match") {
    if (proof) D.update("smart_match_requests", review, { payment_request_id: id, ...waiting });
    if (ok) {
      D.update("smart_match_requests", { status: "searching" }, { id: now.ref_id });
      notify(c, now.user_id, "smart_match", "Smart Match শুরু হয়েছে", `৳${now.amount_bdt} পেয়েছি। আপনার চাহিদা মিলিয়ে TSC এখন একজন dedicated teacher খুঁজছে, সাধারণত ২৪–৪৮ ঘণ্টা লাগে।`, { match_id: now.ref_id });
    } else if (no) {
      D.update("smart_match_requests", waiting, { id: now.ref_id });
      sorry(now.user_id, { match_id: now.ref_id });
    }
  }
  if (svc.startsWith("boost_")) {
    if (ok) {
      const b = D.get("profile_boosts", { id: now.ref_id })!;
      const last = D.val<string>("SELECT max(ends_at) FROM profile_boosts WHERE teacher_id = ? AND status = 'active'", b.teacher_id);
      const start = last && last > D.now ? last : D.now;
      D.update("profile_boosts", { status: "active", starts_at: start, ends_at: new Date(Date.parse(start) + (b.plan === "boost_7d" ? 7 : 30) * DAY).toISOString() }, { id: b.id });
      notify(c, b.teacher_id, "boost", "Profile Boost চালু", "আপনার profile এখন মূল তালিকায় Boost ছাড়া profile-এর আগে দেখাবে।", { boost_id: b.id });
    } else if (no) sorry(now.user_id, { boost_id: now.ref_id });
  }
  if (now.ref_table === "companion_buys" && (ok || no || (old.status === "approved" && now.status === "refund_due"))) companionPaid(c, now, ok, no);
  if (svc === "note_purchase") {
    if (proof) D.update("note_purchases", review, { payment_request_id: id, ...waiting });
    if (reviewed) {
      const p = D.get("note_purchases", { id: now.ref_id })!, n = D.get("notes", { id: p.note_id })!;
      if (ok) {
        D.update("note_purchases", { status: "paid", paid_at: D.now }, { id: p.id });
        D.update("notes", { sales_count: n.sales_count + 1 }, { id: n.id });
        // The seller's share is on the list price; a voucher discount is TSC's cost, never the seller's.
        if (!n.house) D.insert("note_ledger", { seller_id: n.seller_id, entry_type: "sale", amount_bdt: p.seller_share_bdt, purchase_id: p.id, note: n.code });
        notify(c, p.buyer_id, "mynotes", "নোট আপনার library-তে", `${n.title} এখনই পড়তে পারেন, যত বার খুশি।`, { note: n.code, link: `/read/${n.code}` });
        if (!n.house) notify(c, n.seller_id, "mynotes", `আপনার নোট বিক্রি হয়েছে: +৳${p.seller_share_bdt}`, n.title, { note: n.code });
      } else D.update("note_purchases", no ? waiting : { status: "refunded" }, { id: p.id });
    }
  }
  // Money going back closes the document again, and takes the writer's share back with it.
  if (svc === "note_purchase" && old.status === "approved" && now.status === "refund_due") {
    const p = D.update("note_purchases", { status: "refunded" }, { id: now.ref_id })[0], n = p && D.get("notes", { id: p.note_id });
    if (n && !n.house && p.seller_share_bdt) D.insert("note_ledger", { seller_id: n.seller_id, entry_type: "refund", amount_bdt: -p.seller_share_bdt, purchase_id: p.id, note: `${n.code}: refund` });
  }
  if (svc.startsWith("portfolio_") && ok) {
    const b = D.update("portfolio_purchases", { status: "active" }, { id: now.ref_id })[0];
    const year = (from: string | null) => addMonths(from && from > D.now ? from : D.now, 12);
    const slug = String(D.val("SELECT tsc_id FROM teacher_profiles WHERE user_id = ?", b.teacher_id) ?? b.teacher_id.slice(0, 8)).toLowerCase();
    const have = D.get("teacher_portfolios", { user_id: b.teacher_id });
    if (have) D.update("teacher_portfolios", { enabled: true, started_at: have.started_at ?? D.now, expires_at: year(have.expires_at), vanity_slug: have.vanity_slug ?? slug }, { user_id: b.teacher_id });
    else D.insert("teacher_portfolios", { user_id: b.teacher_id, enabled: true, started_at: D.now, expires_at: year(null), vanity_slug: slug });
    notify(c, b.teacher_id, "portfolio", "Premium Portfolio চালু", "এখন Portfolio editor থেকে নিজের brand page সাজান।");
  }
  if (svc === "course" && reviewed) {
    coursePaid(c, now, ok, no);
    if (no) sorry(now.user_id, {});
  }
  if (svc.startsWith("mcq_") && reviewed) {
    mcqPaid(c, now, ok);
    if (no) sorry(now.user_id, {});
  }
  if (svc.startsWith("exam_") && reviewed) {
    examPaid(c, now, ok);
    if (no) sorry(now.user_id, {});
  }
  if (svc.startsWith("solve_") && reviewed) {
    solvePaid(c, now, ok);
    if (no) sorry(now.user_id, {});
  }
  if (svc.startsWith("pro_") && reviewed) {
    proPaid(c, now, ok);
    if (no) sorry(now.user_id, {});
  }
  // A rejected proof is cleared, so the same TrxID can be corrected and sent again.
  if (no) D.update("payment_requests", { trx_id: null }, { id });
  return now;
}
const refund = (c: Ctx, id: any) => {
  if (id && c.db.has("payment_requests", { id, status: "approved" })) setPayment(c, id, { status: "refund_due" });
};
export { refund };

/** A number that turned out wrong or dead can be reported for 7 days after Accept. */
const canReport = (c: Ctx, u: Row) => u.status === "accepted" && u.reported_at === null && u.responded_at > ago(c, 7 * DAY);
const OPEN_REPORT = "reported_at IS NOT NULL AND report_result IS NULL";

const PAY = "p.id, p.service_code, s.name_bn, s.name_en, p.list_price_bdt, p.discount_bdt, p.amount_bdt, p.reference_code, p.status, p.trx_id, p.sender_number, p.created_at, p.reviewed_at";
const FROM = "FROM payment_requests p JOIN service_prices s ON s.code = p.service_code";

export const money: Record<string, (c: Ctx, a: any) => any> = {
  get_payment_request(c, a) {
    const p = c.db.one(`SELECT ${PAY}, p.admin_note, p.ref_table, p.ref_id, p.user_id ${FROM} WHERE p.id = ?`, a._id);
    if (!p || (p.user_id !== c.uid && !isAdmin(c))) return null;
    delete p.user_id;
    return { ...p, bkash: setting(c, "bkash_receiver") };
  },
  submit_payment_proof(c, a) {
    const trx = String(a._trx ?? "").replace(/\s/g, "").toUpperCase(), sender = digits(a._sender);
    if (!/^[A-Z0-9]{8,12}$/.test(trx)) fail("invalid trx id", "TS422");
    if (!BD_PHONE.test(sender)) fail("invalid sender number", "TS423");
    if (a._agree !== true) fail("the terms must be agreed to", "TS428");
    if (c.db.has("payment_requests", ["trx_id = ? AND id <> ?", trx, a._request])) fail("trx id already used", "TS409");
    if (!c.db.has("payment_requests", { id: a._request, user_id: mustLogin(c), status: "pending" })) fail("request not found or not pending", "TS404");
    setPayment(c, a._request, { sender_number: sender.slice(-11), trx_id: trx, screenshot_key: str(a._screenshot), terms_at: c.db.now, terms_version: TERMS });
  },
  my_payments: (c) => ({
    payments: c.db.all(`SELECT ${PAY} ${FROM} WHERE p.user_id = ? ORDER BY p.created_at DESC`, c.uid),
  }),

  request_contact_unlock(c, a) {
    const me = mustLogin(c), D = c.db, tsc = String(a._tsc_id ?? "").toUpperCase();
    let target: string | null;
    if (tsc.startsWith("T")) {
      if (hasRole(c, me, "teacher")) fail("teachers cannot unlock teachers", "TS403");
      target = D.get("teacher_profiles", { tsc_id: tsc, verification_status: V })?.user_id ?? null;
    } else {
      if (!verifiedTeacher(c, me)) fail("only verified teachers can contact students", "TS403");
      target = D.get("student_profiles", { tsc_id: tsc })?.user_id ?? null;
    }
    if (!target) fail("not found", "TS404");
    if (target === me) fail("cannot unlock yourself", "TS403");
    const have = D.get("contact_unlocks", { requester_id: me, target_id: target, status: ["awaiting_payment", "payment_review", "pending_teacher", "accepted"] });
    if (have) return { unlock_id: have.id, status: have.status, payment_request_id: have.payment_request_id };
    const used = D.count("contact_unlocks", ["requester_id = ? AND created_at > ?", me, ago(c, 30 * DAY)]);
    if (used >= Number(setting(c, "contact_unlock")?.monthly_request_limit ?? 10)) fail("monthly limit reached", "TS429");
    const u = D.insert("contact_unlocks", { requester_id: me, target_id: target })!;
    const pay = createPayment(c, "contact_unlock", "contact_unlocks", u.id, a._voucher);
    const status = pay.amount_bdt === 0 ? "payment_review" : "awaiting_payment";
    D.update("contact_unlocks", { payment_request_id: pay.id, status }, { id: u.id });
    return { unlock_id: u.id, status, payment_request_id: pay.id };
  },
  renew_unlock_payment(c, a) {
    const u = c.db.get("contact_unlocks", { id: a._unlock, requester_id: mustLogin(c), status: "awaiting_payment" }) ?? fail("nothing to renew");
    if (isPending(c, u.payment_request_id)) return u.payment_request_id;
    const pay = createPayment(c, "contact_unlock", "contact_unlocks", u.id);
    c.db.update("contact_unlocks", { payment_request_id: pay.id }, { id: u.id });
    return pay.id;
  },
  respond_contact_unlock(c, a) {
    const u = c.db.get("contact_unlocks", { id: a._unlock, target_id: mustLogin(c) }) ?? fail("request not found", "TS404");
    if (u.status !== "pending_teacher") fail("request is no longer open");
    if (a._accept && !phoneOf(c, u.target_id)) fail("add your mobile number to your profile first", "TS422"); // the other side pays for this number
    c.db.update("contact_unlocks", { status: a._accept ? "accepted" : "rejected", responded_at: c.db.now, response_note: left(a._note, 200) }, { id: u.id });
    if (a._accept) notify(c, u.requester_id, "contact_unlocked", "নম্বর Unlock হয়েছে", "আপনার request গ্রহণ করা হয়েছে। এখন নম্বর দেখতে পারবেন, আজই যোগাযোগ করুন।", { unlock_id: u.id });
    else {
      refund(c, u.payment_request_id);
      notify(c, u.requester_id, "contact_rejected", "এই মুহূর্তে রাজি হননি", "আপনার টাকা পুরোটা ফেরত দেওয়া হবে (যে bKash নম্বর থেকে পাঠিয়েছিলেন)।", { unlock_id: u.id });
    }
  },
  my_unlocks: (c) =>
    c.db.all("SELECT u.id, u.status, u.created_at, u.expires_at, u.responded_at, u.payment_request_id, p.status AS payment_status, p.amount_bdt, u.reported_at, u.report_result, u.target_id FROM contact_unlocks u LEFT JOIN payment_requests p ON p.id = u.payment_request_id WHERE u.requester_id = ? ORDER BY u.created_at DESC", c.uid)
      .map(({ target_id, ...u }) => ({ ...u, can_report: canReport(c, u), person: card(c, target_id), phone: u.status === "accepted" ? phoneOf(c, target_id) : null })),
  report_unlock_number(c, a) {
    const me = mustLogin(c);
    if (!["wrong", "off", "no_answer"].includes(a._reason)) fail("bad reason", "TS422");
    const u = c.db.get("contact_unlocks", { id: str(a._unlock), requester_id: me });
    if (!u || !canReport(c, u)) fail("cannot report this unlock", "TS404");
    c.db.update("contact_unlocks", { reported_at: c.db.now, report_reason: a._reason }, { id: u!.id });
  },
  incoming_unlock_requests: (c) =>
    c.db.all("SELECT id, status, created_at, expires_at, responded_at, requester_id FROM contact_unlocks WHERE target_id = ? AND status IN ('pending_teacher', 'accepted', 'rejected', 'expired') ORDER BY created_at DESC", c.uid)
      .map(({ requester_id, ...u }) => ({ ...u, person: card(c, requester_id), phone: u.status === "accepted" ? phoneOf(c, requester_id) : null })),

  request_boost(c, a) {
    const me = mustLogin(c), D = c.db;
    if (!["boost_7d", "boost_30d"].includes(a._plan)) fail("bad plan");
    if (!verifiedTeacher(c, me)) fail("only verified teachers can boost", "TS403");
    let b = D.get("profile_boosts", { teacher_id: me, status: "awaiting_payment", plan: a._plan });
    if (b && isPending(c, b.payment_request_id)) return { boost_id: b.id, payment_request_id: b.payment_request_id };
    b ??= D.insert("profile_boosts", { teacher_id: me, plan: a._plan })!;
    const pay = createPayment(c, a._plan, "profile_boosts", b.id, a._voucher);
    D.update("profile_boosts", { payment_request_id: pay.id }, { id: b.id });
    return { boost_id: b.id, payment_request_id: pay.id };
  },

  // ── Admin ──
  admin_list_payments(c, a) {
    if (!isAdmin(c)) return null;
    const st = a._status ?? "pending";
    return c.db.all(
      `SELECT ${PAY}, p.admin_note, p.ref_table, p.ref_id, au.email, coalesce(st.full_name, te.full_name) AS full_name, coalesce(st.tsc_id, te.tsc_id) AS tsc_id ${FROM}
       JOIN auth_users au ON au.id = p.user_id LEFT JOIN student_profiles st ON st.user_id = p.user_id LEFT JOIN teacher_profiles te ON te.user_id = p.user_id
       WHERE ?1 = 'all' OR p.status = ?1 ORDER BY p.created_at DESC LIMIT ?2`, st, Math.min(a._limit ?? 100, 500));
  },
  admin_payment_counts(c) {
    if (!isAdmin(c)) return null;
    const n = (w: string) => c.db.count("payment_requests", [w]);
    return {
      pending_with_proof: n("status = 'pending' AND (trx_id IS NOT NULL OR amount_bdt = 0)"),
      pending_no_proof: n("status = 'pending' AND trx_id IS NULL AND amount_bdt > 0"),
      refund_due: n("status = 'refund_due'"),
      reported: c.db.count("contact_unlocks", [OPEN_REPORT]),
    };
  },
  admin_unlock_reports(c) {
    if (!isAdmin(c)) return null;
    return c.db.all(`SELECT u.id, u.reported_at, u.report_reason, p.amount_bdt, u.requester_id, u.target_id FROM contact_unlocks u LEFT JOIN payment_requests p ON p.id = u.payment_request_id WHERE ${OPEN_REPORT} ORDER BY u.reported_at`)
      .map(({ requester_id, target_id, ...u }) => ({ ...u, requester: card(c, requester_id), requester_phone: phoneOf(c, requester_id), target: card(c, target_id), target_phone: phoneOf(c, target_id) }));
  },
  admin_resolve_unlock_report(c, a) {
    mustAdmin(c);
    if (typeof a._refund !== "boolean") fail("choose an outcome");
    const note = left(a._note, 200);
    const u = c.db.update("contact_unlocks", { report_result: a._refund ? "refunded" : "number_ok", report_note: note, status: a._refund ? "cancelled" : undefined }, [`id = ? AND ${OPEN_REPORT}`, str(a._unlock)])[0] ?? fail("no open report");
    if (a._refund) {
      refund(c, u.payment_request_id);
      notify(c, u.requester_id, "refund", "নম্বরের সমস্যা যাচাই হয়েছে", "আপনার পুরো টাকা ফেরত দেওয়া হবে (যে bKash নম্বর থেকে পাঠিয়েছিলেন)।", { unlock_id: u.id });
    } else
      notify(c, u.requester_id, "contact_unlocked", "নম্বর যাচাই করা হয়েছে", `${nt(note) ? `TSC জানিয়েছে: ${nt(note)}। ` : ""}নম্বরটা চালু আছে, আরেকবার চেষ্টা করুন। দরকার হলে WhatsApp-এ TSC-কে জানান।`, { unlock_id: u.id });
    audit(c, "unlock_report_resolved", "contact_unlocks", u.id, { refund: a._refund, note: str(a._note) });
  },
  admin_review_payment(c, a) {
    mustAdmin(c);
    const D = c.db, id = a._request, ok = !!a._approve;
    const p = D.get("payment_requests", { id });
    if (p?.status !== "pending") fail("payment is not pending");
    if (ok && p!.amount_bdt > 0 && p!.trx_id === null) fail("no bKash proof submitted yet");
    setPayment(c, id, { status: ok ? "approved" : "rejected", admin_note: str(a._note), reviewed_by: c.uid, reviewed_at: D.now });
    if (ok && p!.voucher_id) {
      if (!D.update("vouchers", { redeemed_at: D.now, redeemed_payment_id: id }, { id: p!.voucher_id, redeemed_at: null }).length) fail("voucher was already used on another payment");
    }
    if (p!.service_code === "contact_unlock") {
      const u = D.get("contact_unlocks", { id: p!.ref_id })!, meta = { unlock_id: u.id };
      if (ok) {
        const t = card(c, u.target_id);
        D.update("contact_unlocks", { status: "pending_teacher", paid_at: D.now, expires_at: later(c, 72 * H) }, { id: u.id });
        notify(c, u.target_id, "contact_request", "নতুন Contact Request", "একজন আপনার নম্বর চেয়েছেন। ৭২ ঘণ্টার মধ্যে Accept বা Reject করুন। Accept করলে দুজনের নম্বরই খুলবে।", meta);
        notify(c, p!.user_id, "payment", "Payment যাচাই হয়েছে", `৳${p!.amount_bdt} পেয়েছি। ${nt(t.full_name) ?? t.tsc_id}-এর কাছে request পাঠানো হয়েছে। ৭২ ঘণ্টার মধ্যে উত্তর আসবে।`, meta);
      } else {
        D.update("contact_unlocks", { status: "awaiting_payment" }, { id: u.id });
        notify(c, p!.user_id, "payment", "Payment যাচাই করা যায়নি", reason(a._note) + RETRY, meta);
      }
    }
    audit(c, ok ? "payment_approved" : "payment_rejected", "payment_requests", id, { service: p!.service_code, amount_bdt: p!.amount_bdt, note: str(a._note) });
  },
  /** A note or a book whose file could not be put right: the money goes back and the document closes. */
  admin_refund_document(c, a) {
    mustAdmin(c);
    const p = c.db.get("payment_requests", { id: str(a._request), status: "approved" }), why = left(nt(a._note), 200) ?? fail("write the reason", "TS422");
    if (!p || !["note_purchases", "companion_buys"].includes(p.ref_table)) fail("not a paid document", "TS409");
    refund(c, p!.id);
    notify(c, p!.user_id, "refund", "আপনার টাকা ফেরত দেওয়া হচ্ছে", `৳${p!.amount_bdt} আপনার bKash নম্বরে পাঠানো হবে। ${why}`);
    audit(c, "document_refund", "payment_requests", p!.id, { amount_bdt: p!.amount_bdt, note: why });
  },
  admin_mark_refunded(c, a) {
    mustAdmin(c);
    if (!c.db.has("payment_requests", { id: a._request, status: "refund_due" })) fail("not awaiting refund");
    const p = setPayment(c, a._request, { status: "refunded", admin_note: str(a._note) ?? undefined, reviewed_by: c.uid, reviewed_at: c.db.now });
    notify(c, p.user_id, "refund", "টাকা ফেরত পাঠানো হয়েছে", `৳${p.amount_bdt} আপনার bKash নম্বরে (${p.sender_number ?? ""}) ফেরত পাঠানো হয়েছে।`);
    audit(c, "payment_refunded", "payment_requests", a._request, { amount_bdt: p.amount_bdt, note: str(a._note) });
  },
  admin_grant_voucher(c, a) {
    mustAdmin(c);
    if (!(a._amount > 0 && a._amount <= 5000)) fail("bad amount");
    c.db.insert("vouchers", { user_id: a._user, amount_bdt: a._amount, reason: ne(a._reason) ?? "admin_gift" });
    notify(c, a._user, "gift", `আপনার জন্য ৳${a._amount} ছাড়`, "পরের যেকোনো service-এ এটা নিজে থেকেই কাজে লাগবে।");
    audit(c, "voucher_granted", "vouchers", a._user, { amount: a._amount, reason: a._reason ?? "admin_gift" });
  },
  admin_update_price(c, a) {
    mustAdmin(c);
    if (!(a._price >= 0 && a._price <= 100000)) fail("bad price");
    c.db.update("service_prices", { price_bdt: a._price, is_active: a._active ?? true }, { code: a._code });
    audit(c, "price_updated", "service_prices", null, { code: a._code, price: a._price, active: a._active ?? true });
  },
};

export function expireUnlocks(c: Ctx) {
  const due = c.db.find("contact_unlocks", ["status = 'pending_teacher' AND expires_at < ?", c.db.now]);
  for (const u of due) {
    c.db.update("contact_unlocks", { status: "expired" }, { id: u.id });
    refund(c, u.payment_request_id);
    notify(c, u.requester_id, "contact_expired", "সময়মতো উত্তর আসেনি", "আপনার টাকা পুরোটা ফেরত দেওয়া হবে।", { unlock_id: u.id });
  }
}
