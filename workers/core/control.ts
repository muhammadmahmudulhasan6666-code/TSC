// Admin: notification mail, unlock monitor, work done on someone's behalf, referrals, tutorials, system health.
import { plainText } from "./plain.ts";
import type { Row } from "./db.ts";
import { newPayment, refund, setPayment } from "./money.ts";
import { dailyLimit, linkOf, prefsOf, sentToday } from "./outbox.ts";
import { createPost } from "./tuition.ts";
import { BD_PHONE, type Ctx, DAY, H, ago, audit, bool, card, digits, fail, hasRole, isAdmin, later, left, mustAdmin, mustLogin, ne, notify, nt, phoneOf, str } from "./util.ts";

/** Something a visitor did that an admin should look at: title, page, and whether it is worth an e-mail. */
const ALERTS: Record<string, [title: string, link: string, mail?: true]> = {
  submit_payment_proof: ["নতুন payment যাচাই করুন", "/admin/payments", true],
  submit_verification_document: ["নতুন document যাচাই করুন", "/admin/verification?tab=docs", true],
  report_unlock_number: ["নম্বরে সমস্যা জানানো হয়েছে", "/admin/payments", true],
  request_match_replacement: ["Smart Match: teacher বদলানোর অনুরোধ", "/admin/matches", true],
  request_payout: ["MyNotes: টাকা তোলার অনুরোধ", "/admin/mynotes", true],
  submit_note: ["নতুন নোট যাচাই করুন", "/admin/mynotes"],
  ask_note: ["জ্ঞান পিপাসা: নতুন নোটের অনুরোধ", "/admin/knowledge", true],
  note_reply: ["MyNotes: লেখক উত্তর দিয়েছেন", "/admin/mynotes"],
  submit_free_material: ["নতুন Free Material যাচাই করুন", "/admin/content"],
  submit_success_story: ["নতুন সাফল্যের গল্প", "/admin/content"],
  submit_review: ["নতুন review", "/admin/quality"],
  create_post: ["আলাপ-সালাপে নতুন লেখা", "/admin/content"],
  add_teacher_media: ["নতুন ছবি বা video", "/admin/verification?tab=media"],
  apply_ambassador: ["Ambassador আবেদন", "/admin/content"],
  send_message: ["নতুন বার্তা", "/admin/messages"],
};
export function tellAdmins(c: Ctx, title: string, body: string, link: string, mail = false) {
  for (const { user_id } of c.db.all("SELECT DISTINCT user_id FROM user_roles WHERE role IN ('admin', 'super_admin')")) {
    // A burst of the same kind is one reminder, not twenty.
    if (c.db.has("notifications", ["user_id = ? AND type = 'admin' AND title = ? AND NOT is_read AND created_at > ?", user_id, title, ago(c, 6e5)])) continue;
    notify(c, user_id, "admin", title, body, { link, ...(mail ? { email: true } : {}) });
  }
}
export function alertAdmins(c: Ctx, fn: string) {
  const x = ALERTS[fn];
  if (!x || isAdmin(c)) return;
  const p = c.uid ? card(c, c.uid) : null;
  tellAdmins(c, x[0], [p?.full_name, p?.tsc_id].filter(Boolean).join(" · ") || "TSC", x[1], x[2]);
}

/** Settings that exist even before anyone saved them. */
export const SETTING_DEFAULTS: Record<string, any> = {
  registration: { student: true, teacher: true },
  notifications: { email: true, daily_limit: 80 },
  maintenance_mode: { on: false, message: "" },
  mcq: { free_per_day: 3 },
  solver: { free_per_day: 1, paid_per_day: 10, site_per_day: 40, seats: 4 },
};
export const settingOr = (c: Ctx, key: string) => {
  const v = c.db.get("platform_settings", { key })?.value;
  return v !== null && typeof v === "object" ? { ...SETTING_DEFAULTS[key], ...v } : { ...SETTING_DEFAULTS[key], ...(v === true ? { on: true } : {}) };
};
const asUser = (c: Ctx, tsc: any): string => {
  const id = String(tsc ?? "").trim().toUpperCase();
  return (
    c.db.val<string>("SELECT user_id FROM student_profiles WHERE tsc_id = ?1 UNION SELECT user_id FROM teacher_profiles WHERE tsc_id = ?1", id) ?? fail("no user with this TSC ID", "TS404")
  );
};
const youtube = (v: any) => String(v ?? "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)?.[1] ?? fail("not a YouTube link", "TS422");

export const control: Record<string, (c: Ctx, a: any) => any> = {
  // ── Everyone: own notifications ──
  my_notifications(c, a) {
    const n = Math.min(Math.max(Number(a._limit) || 20, 1), 100), before = str(a._before);
    return {
      items: c.db.all("SELECT id, type, title, message, is_read, created_at, metadata FROM notifications WHERE user_id = ?1 AND (?2 IS NULL OR created_at < ?2) ORDER BY created_at DESC LIMIT ?3", c.uid, before, n).map((x) => {
        const link = linkOf(x), who = link.startsWith("/admin") && x.type !== "admin" && x.metadata?.user_id ? card(c, x.metadata.user_id) : null;
        delete x.metadata;
        // Old admin notices only said "a user"; name the person.
        return { ...x, title: plainText(x.title), message: who?.tsc_id ? `${who.full_name ?? ""} (${who.tsc_id}): ${x.message}`.trim() : x.message, link };
      }),
      unread: c.db.count("notifications", { user_id: c.uid, is_read: false }),
    };
  },
  mark_notifications_read: (c, a) => void c.db.update("notifications", { is_read: true }, { user_id: c.uid, is_read: false, ...(ne(a._id) ? { id: String(a._id) } : {}) }),
  /** An admin without a student or teacher profile has no other place for a name. */
  set_my_name(c, a) {
    mustAdmin(c);
    const name = String(a._name ?? "").trim().replace(/\s+/g, " ").slice(0, 60) || fail("name missing", "TS422");
    c.db.update("auth_users", { raw_user_meta_data: { ...c.db.get("auth_users", { id: c.uid })?.raw_user_meta_data, full_name: name } }, { id: c.uid });
  },
  my_notification_prefs(c) {
    const p = prefsOf(c, mustLogin(c));
    return { email: !!p.email_on, push: !!p.push_on, address: c.db.val("SELECT email FROM auth_users WHERE id = ?", c.uid) };
  },
  set_notification_prefs(c, a) {
    prefsOf(c, mustLogin(c));
    const on = (v: any) => (bool(v) === null ? undefined : bool(v) ? 1 : 0);
    c.db.update("notification_prefs", { user_id: c.uid, email_on: on(a._email), push_on: on(a._push) }, { user_id: c.uid });
  },
  list_tutorials: (c) => c.db.find("tutorials", { is_active: 1 }, "ORDER BY sort_order, created_at DESC").map(({ id, audience, title_bn, title_en, video_id }) => ({ id, audience, title_bn, title_en, video_id: c.uid ? video_id : null })),

  // ── Mail ──
  admin_email_log(c, a) {
    if (!isAdmin(c)) return null;
    const D = c.db, n = (w: string, ...p: unknown[]) => D.count("email_outbox", [w, ...p]), st = ne(a._status), q = nt(a._q);
    return {
      stats: { queued: n("status IN ('queued', 'sending')"), sent: n("status = 'sent'"), failed: n("status = 'failed'"), skipped: n("status = 'skipped'"), today: sentToday(c), limit: dailyLimit(c), push: D.val("SELECT count(DISTINCT user_id) FROM push_subscriptions"), off: D.count("notification_prefs", ["NOT email_on"]) },
      rows: D.all("SELECT id, user_id, to_addr, kind, title, status, error, attempts, created_at, send_after, sent_at FROM email_outbox WHERE (?1 IS NULL OR status = ?1) AND (?2 IS NULL OR instr(lower(to_addr || ' ' || title), lower(?2)) > 0) ORDER BY created_at DESC LIMIT ?3", st, q, Math.min(Number(a._limit) || 100, 500)).map((r) => ({ ...r, person: card(c, r.user_id) })),
    };
  },
  admin_email_action(c, a) {
    mustAdmin(c);
    const w = { id: str(a._id) };
    if (a._do === "cancel") c.db.update("email_outbox", { status: "skipped", error: "stopped by admin" }, { ...w, status: "queued" });
    else if (a._do === "retry") {
      // Password mails hold a one-time link that is not kept, so those cannot be sent again.
      if (!c.db.update("email_outbox", { status: "queued", attempts: 0, error: null, mail_id: null, send_after: c.db.now }, ["id = ? AND status IN ('failed', 'skipped') AND kind NOT IN ('password_reset', 'login_code')", w.id]).length) fail("cannot send this again");
      c.db.mailQueued = true;
    } else fail("unknown action");
    audit(c, `email_${a._do}`, "email_outbox", w.id);
  },
  admin_test_notification(c) {
    mustAdmin(c);
    notify(c, c.uid!, "admin", "TSC notification ঠিকমতো চলছে", "App, phone আর email: তিন জায়গাতেই এই খবরটা পাওয়ার কথা।", { link: "/admin/emails", email: true });
  },

  // ── Contact unlocks ──
  admin_list_unlocks(c, a) {
    if (!isAdmin(c)) return null;
    const D = c.db, st = ne(a._status);
    return {
      counts: Object.fromEntries(D.all("SELECT status, count(*) AS n FROM contact_unlocks GROUP BY 1").map((r) => [r.status, r.n])),
      week: D.count("contact_unlocks", ["created_at > ?", ago(c, 7 * DAY)]), week_before: D.count("contact_unlocks", ["created_at > ? AND created_at <= ?", ago(c, 14 * DAY), ago(c, 7 * DAY)]),
      rows: D.all("SELECT u.id, u.status, u.created_at, u.paid_at, u.expires_at, u.responded_at, u.requester_id, u.target_id, u.report_result, p.amount_bdt, p.status AS payment_status FROM contact_unlocks u LEFT JOIN payment_requests p ON p.id = u.payment_request_id WHERE ?1 IS NULL OR u.status = ?1 ORDER BY u.created_at DESC LIMIT 300", st)
        .map(({ requester_id, target_id, ...u }) => ({ ...u, requester: card(c, requester_id), requester_phone: phoneOf(c, requester_id), target: card(c, target_id), target_phone: phoneOf(c, target_id) })),
    };
  },
  /** extend: 72 more hours to answer. cancel: closes it and returns the money. */
  admin_unlock_action(c, a) {
    mustAdmin(c);
    const D = c.db, id = str(a._unlock), u = D.get("contact_unlocks", { id }) ?? fail("not found", "TS404");
    if (a._do === "extend") {
      if (u.status !== "pending_teacher") fail("nobody is waiting for an answer here");
      D.update("contact_unlocks", { expires_at: later(c, 72 * H) }, { id });
      notify(c, u.target_id, "contact_request", "একজন আপনার উত্তরের অপেক্ষায়", "আপনার নম্বর চেয়ে একটা request এসেছে। Accept বা Reject করতে আরও ৭২ ঘণ্টা সময় পেলেন।", { unlock_id: id });
    } else if (a._do === "cancel") {
      if (!["awaiting_payment", "payment_review", "pending_teacher"].includes(u.status)) fail("already finished");
      if (u.status === "payment_review") fail("review its payment first");
      D.update("contact_unlocks", { status: "cancelled" }, { id });
      refund(c, u.payment_request_id);
      notify(c, u.requester_id, "contact_expired", "Request বন্ধ করা হয়েছে", u.status === "pending_teacher" ? "আপনার পুরো টাকা ফেরত দেওয়া হবে।" : "চাইলে যেকোনো সময় নতুন করে request দিতে পারবেন।", { unlock_id: id });
    } else fail("unknown action");
    audit(c, `unlock_${a._do}`, "contact_unlocks", id);
  },

  // ── On someone's behalf ──
  /** The person paid but sent the TrxID on WhatsApp: fills in the proof. Approving stays a separate step. */
  admin_enter_proof(c, a) {
    mustAdmin(c);
    const trx = String(a._trx ?? "").replace(/\s/g, "").toUpperCase(), sender = digits(a._sender), id = str(a._request)!;
    if (!/^[A-Z0-9]{8,12}$/.test(trx)) fail("invalid TrxID", "TS422");
    if (!BD_PHONE.test(sender)) fail("invalid sender number", "TS422");
    if (c.db.has("payment_requests", ["trx_id = ? AND id <> ?", trx, id])) fail("this TrxID is already used", "TS409");
    if (!c.db.has("payment_requests", { id, status: "pending", trx_id: null })) fail("not waiting for a TrxID", "TS404");
    setPayment(c, id, { sender_number: sender.slice(-11), trx_id: trx });
    audit(c, "payment_proof_entered", "payment_requests", id, { trx });
  },
  /** Starts a boost for a teacher who paid in person (or as a gift with 0 taka); the money shows up in the income report. */
  admin_give_boost(c, a) {
    mustAdmin(c);
    const D = c.db, user = str(a._user)!, plan = str(a._plan)!, paid = Math.round(Number(a._paid ?? 0));
    if (!["boost_7d", "boost_30d"].includes(plan)) fail("bad plan");
    if (!D.has("teacher_profiles", { user_id: user })) fail("teachers only");
    const list = D.get("service_prices", { code: plan })!.price_bdt;
    if (!(paid >= 0 && paid <= list)) fail(`the amount must be 0 to ${list}`, "TS422");
    const b = D.insert("profile_boosts", { teacher_id: user, plan })!;
    const p = newPayment(c, { user_id: user, service_code: plan, ref_table: "profile_boosts", ref_id: b.id, list_price_bdt: list, discount_bdt: list - paid, amount_bdt: paid, voucher_id: null });
    D.update("profile_boosts", { payment_request_id: p.id }, { id: b.id });
    setPayment(c, p.id, { status: "approved", admin_note: "admin", reviewed_by: c.uid, reviewed_at: D.now });
    audit(c, "boost_given", "profile_boosts", user, { plan, paid });
  },
  /** A guardian asked by phone: posts for their account, or for TSC itself when they have none. */
  admin_create_post(c, a) {
    mustAdmin(c);
    const owner = ne(a._tsc_id) ? asUser(c, a._tsc_id) : c.uid!;
    const r = createPost(c, owner, a._p ?? {});
    audit(c, "post_created_for", "tuition_posts", owner, { code: r.code });
    return r;
  },

  // ── Everything that happens, newest first ──
  admin_activity(c, a) {
    if (!isAdmin(c)) return null;
    const kind = ne(a._kind), before = str(a._before) ?? "9999", n = Math.min(Math.max(Number(a._limit) || 60, 1), 200);
    const parts: [kind: string, sql: string][] = [
      ["signup", "SELECT u.id, u.id AS user_id, u.created_at AS at, coalesce((SELECT group_concat(role, ', ') FROM user_roles r WHERE r.user_id = u.id), '') AS detail, 'active' AS status, 'users' AS page FROM auth_users u"],
      ["payment", "SELECT p.id, p.user_id, p.updated_at, coalesce(s.name_bn, p.service_code) || ' · ৳' || p.amount_bdt, p.status, 'payments' FROM payment_requests p LEFT JOIN service_prices s ON s.code = p.service_code"],
      ["unlock", "SELECT id, requester_id, updated_at, (SELECT tsc_id FROM teacher_profiles WHERE user_id = target_id), status, 'unlocks' FROM contact_unlocks"],
      ["match", "SELECT id, requester_id, updated_at, code, status, 'matches' FROM smart_match_requests"],
      ["post", "SELECT id, author_id, created_at, code, status, 'posts' FROM tuition_posts"],
      ["trial", "SELECT id, student_id, updated_at, code || coalesce(' · ' || subject, ''), status, 'quality' FROM trial_bookings"],
      ["review", "SELECT id, reviewer_id, created_at, rating || '/5 · ' || substr(coalesce(comment, ''), 1, 90), status, 'quality' FROM reviews"],
      ["document", "SELECT id, user_id, created_at, doc_type, status, 'verification' FROM verification_documents"],
      ["message", "SELECT id, user_id, created_at, substr(body, 1, 120), CASE WHEN from_admin THEN 'admin' ELSE 'new' END, 'messages' FROM messages"],
      ["support", "SELECT id, user_id, created_at, coalesce(subject, substr(message, 1, 90), name, kind), status, 'support' FROM support_requests"],
      ["note", "SELECT id, seller_id, created_at, title, status, 'mynotes' FROM notes"],
      ["community", "SELECT id, user_id, created_at, substr(body, 1, 90), status, 'content' FROM community_posts"],
      ["mathsprint", "SELECT id, user_id, created_at, edition || ' · ' || tier, status, 'mathsprint' FROM ms_registrations"],
    ];
    const use = parts.filter(([k]) => !kind || k === kind);
    if (!use.length) fail("unknown kind");
    // SQLite allows only a few joined selects at a time here, so each source is read on its own and merged.
    return use
      .flatMap(([k, q]) => c.db.all(`SELECT * FROM (SELECT 0 AS id, 0 AS user_id, '' AS at, '' AS detail, '' AS status, '' AS page WHERE 0 UNION ALL ${q}) WHERE at < ?1 ORDER BY at DESC LIMIT ?2`, before, n).map((r) => ({ ...r, kind: k }) as Row))
      .sort((x, y) => (x.at < y.at ? 1 : -1)).slice(0, n).map((r) => ({ ...r, person: card(c, r.user_id) }));
  },

  // ── Premium portfolios ──
  admin_list_portfolios(c) {
    if (!isAdmin(c)) return null;
    return c.db.all("SELECT user_id, enabled, started_at, expires_at, vanity_slug, view_count, updated_at, (SELECT count(*) FROM portfolio_leads l WHERE l.teacher_id = teacher_portfolios.user_id) AS leads FROM teacher_portfolios ORDER BY coalesce(expires_at, '') DESC")
      .map((p) => ({ ...p, person: card(c, p.user_id) }));
  },

  // ── Referrals ──
  admin_list_referrals(c) {
    if (!isAdmin(c)) return null;
    const D = c.db;
    return {
      counts: Object.fromEntries(D.all("SELECT status, count(*) AS n FROM referrals GROUP BY 1").map((r) => [r.status, r.n])),
      top: D.all("SELECT referrer_id, count(*) AS n FROM referrals GROUP BY 1 ORDER BY 2 DESC LIMIT 10").map((r) => ({ n: r.n, person: card(c, r.referrer_id) })),
      rows: D.all("SELECT * FROM referrals ORDER BY created_at DESC LIMIT 300").map((r) => ({ id: `${r.referrer_id}-${r.referee_id}`, status: r.status, code: r.code, created_at: r.created_at, referrer: card(c, r.referrer_id), referee: card(c, r.referee_id) })),
      vouchers: D.one("SELECT count(*) AS n, coalesce(sum(amount_bdt), 0) AS bdt, count(redeemed_at) AS used FROM vouchers"),
    };
  },

  // ── Video tutorials (YouTube) ──
  admin_list_tutorials: (c) => (isAdmin(c) ? c.db.find("tutorials", {}, "ORDER BY sort_order, created_at DESC") : null),
  admin_save_tutorial(c, a) {
    mustAdmin(c);
    const p: Row = a._p ?? {};
    const row = {
      title_bn: left(nt(p.title_bn), 160) ?? fail("title needed", "TS422"), title_en: left(nt(p.title_en) ?? nt(p.title_bn), 160), video_id: youtube(p.url), sort_order: Math.round(Number(p.sort_order) || 0),
      audience: ["all", "student", "guardian", "teacher"].includes(p.audience) ? p.audience : "all", is_active: bool(p.is_active) === false ? 0 : 1,
    };
    const id = ne(p.id) ?? crypto.randomUUID();
    if (ne(p.id)) c.db.update("tutorials", row, { id });
    else c.db.insert("tutorials", { id, ...row, created_at: c.db.now });
    audit(c, "tutorial_saved", "tutorials", id);
    return id;
  },
  admin_delete_tutorial(c, a) {
    mustAdmin(c);
    const t = c.db.get("tutorials", { id: str(a._id) }) ?? fail("not found", "TS404");
    c.db.del("tutorials", { id: t.id });
    audit(c, "tutorial_deleted", "tutorials", t.id, { title: t.title_bn, video_id: t.video_id });
  },

  // ── System ──
  /** Loose ends worth a look. Core adds storage size and the state of backups. */
  admin_health(c) {
    if (!hasRole(c, c.uid, "super_admin")) return null;
    const D = c.db;
    return {
      sessions: D.count("sessions", ["expires_at > ?", D.now]), push: D.count("push_subscriptions"), files: D.count("media_files"),
      mail: { today: sentToday(c), limit: dailyLimit(c), failed: D.count("email_outbox", { status: "failed" }) },
      checks: [
        ["no_phone", D.count("teacher_profiles", ["verification_status IN ('verified', 'active') AND user_id IN (SELECT user_id FROM user_profiles WHERE coalesce(phone_number, '') = '')"])],
        ["late_payments", D.count("payment_requests", ["status = 'pending' AND trx_id IS NOT NULL AND updated_at < ?", ago(c, DAY)])],
        ["late_refunds", D.count("payment_requests", ["status = 'refund_due' AND updated_at < ?", ago(c, 3 * DAY)])],
        ["late_support", D.count("support_requests", ["status = 'new' AND created_at < ?", ago(c, 2 * DAY)])],
        ["stuck_unlocks", D.count("contact_unlocks", ["status = 'pending_teacher' AND expires_at < ?", ago(c, H)])],
        ["login_failures", D.count("login_failures", ["at > ?", ago(c, H)])],
      ],
    };
  },
};
