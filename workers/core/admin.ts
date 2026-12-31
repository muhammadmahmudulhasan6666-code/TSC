// Admin: people, verification, notices, broadcasts, numbers for the dashboard.
import type { Row } from "./db.ts";
import { applySensitive, recalcCompletion } from "./account.ts";
import { type Ctx, DAY, VSQL, ago, audit, bool, card, fail, hasRole, isAdmin, left, mustAdmin, ne, notify, nt, str, ts } from "./util.ts";

/** Stands in for Postgres 'infinity' in banned_until. */
export const FOREVER = "9999-12-31T23:59:59.999Z";
const ROLES = ["student", "teacher", "admin", "super_admin"];
const DHAKA = (col: string) => `date(${col}, '+6 hours')`;
const PAID = "status = 'approved'";
const rolesOf = (c: Ctx, user: string) =>
  c.db.all("SELECT role FROM user_roles WHERE user_id = ?", user).map((r) => r.role as string).sort((a, b) => ROLES.indexOf(a) - ROLES.indexOf(b));
const mustSuper = (c: Ctx) => void (hasRole(c, c.uid, "super_admin") || fail("super admin only"));
const lit = (s: string) => s.replace(/[\\%_]/g, (x) => `\\${x}`);
const optBool = (v: any) => bool(v) ?? undefined;

/** Who a broadcast goes to: an SQL condition on user_profiles `up`, or null for an unknown audience. */
function audienceSql(a: string): [string, ...unknown[]] | null {
  const role = (r: string) => `EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = up.user_id AND r.role = '${r}')`;
  const teacher = (w: string) => `EXISTS (SELECT 1 FROM teacher_profiles t WHERE t.user_id = up.user_id AND t.${w})`;
  if (a === "all") return ["1"];
  if (a === "students") return [role("student")];
  if (a === "teachers") return [role("teacher")];
  if (a === "verified_teachers") return [teacher(VSQL)];
  if (a === "unverified_teachers") return [teacher("verification_status IN ('pending', 'under_review', 'rejected')")];
  if (a.startsWith("district:"))
    return [`(${teacher("district = ?")} OR EXISTS (SELECT 1 FROM student_profiles s WHERE s.user_id = up.user_id AND s.district = ?))`, a.slice(9), a.slice(9)];
  return null;
}

export const admin: Record<string, (c: Ctx, a: any) => any> = {
  admin_kpis(c) {
    if (!isAdmin(c)) return null;
    const D = c.db, n = (t: string, w = "1", ...p: unknown[]) => D.count(t, [w, ...p]);
    const month = `${D.now.slice(0, 7)}-01T00:00:00.000Z`;
    const sum = (w: string, ...p: unknown[]) => D.val<number>(`SELECT coalesce(sum(amount_bdt), 0) FROM payment_requests WHERE ${PAID} AND ${w}`, ...p);
    return {
      users: n("auth_users"),
      teachers: n("teacher_profiles"),
      students: n("student_profiles"),
      verified_teachers: n("teacher_profiles", VSQL),
      pending_verification: n("teacher_profiles", "verification_status IN ('pending', 'under_review')"),
      under_review: n("teacher_profiles", "verification_status = 'under_review'"),
      signups_7d: n("auth_users", "created_at > ?", ago(c, 7 * DAY)),
      active_30d: n("auth_users", "last_sign_in_at > ?", ago(c, 30 * DAY)),
      payments_to_review: n("payment_requests", "status = 'pending' AND (trx_id IS NOT NULL OR amount_bdt = 0)"),
      refunds_due: n("payment_requests", "status = 'refund_due'"),
      revenue_total: sum("1"),
      revenue_month: sum("reviewed_at >= ?", month),
      matches_open: n("smart_match_requests", "status IN ('searching', 'replacement_requested')"),
      posts_review: n("tuition_posts", "status = 'pending_review'"),
      reviews_pending: n("reviews", "status = 'pending'"),
      media_pending: n("teacher_media", "status = 'pending'"),
      changes_pending: n("profile_change_requests", "status = 'pending'"),
      trials_disputed: n("trial_bookings", "status = 'disputed'"),
      support_open: n("support_requests", "status IN ('new', 'in_progress')"),
      notes_pending: n("notes", "status = 'pending_review'"),
      payouts_pending: n("note_payouts", "status = 'requested'"),
      messages_unread: n("messages", "NOT from_admin AND read_at IS NULL"),
      signups_by_day: D.all(`SELECT ${DHAKA("created_at")} AS day, count(*) AS n FROM auth_users WHERE created_at > ? GROUP BY 1 ORDER BY 1`, ago(c, 30 * DAY)),
      revenue_by_service: D.all(`SELECT service_code AS service, sum(amount_bdt) AS bdt FROM payment_requests WHERE ${PAID} GROUP BY 1`),
    };
  },
  admin_analytics(c, a) {
    if (!isAdmin(c)) return null;
    const D = c.db, days = Math.max(1, Math.min(Math.trunc(Number(a._days ?? 30)) || 30, 3650)), since = ago(c, days * DAY);
    return {
      days,
      signups: D.all(`SELECT ${DHAKA("u.created_at")} AS day, count(s.user_id) AS students, count(t.user_id) AS teachers FROM auth_users u LEFT JOIN student_profiles s ON s.user_id = u.id LEFT JOIN teacher_profiles t ON t.user_id = u.id WHERE u.created_at > ? GROUP BY 1 ORDER BY 1`, since),
      revenue: D.all(`SELECT ${DHAKA("reviewed_at")} AS day, sum(amount_bdt) AS bdt FROM payment_requests WHERE ${PAID} AND reviewed_at > ? GROUP BY 1 ORDER BY 1`, since),
      by_service: D.all(`SELECT service_code AS service, sum(amount_bdt) AS bdt, count(*) AS n FROM payment_requests WHERE ${PAID} AND reviewed_at > ? GROUP BY 1 ORDER BY 2 DESC`, since),
      payments: D.one(
        "SELECT count(*) FILTER (WHERE status = 'approved') AS approved, count(*) FILTER (WHERE status = 'rejected') AS rejected, count(*) FILTER (WHERE status IN ('refunded', 'refund_due')) AS refunded, count(*) FILTER (WHERE status = 'pending' AND trx_id IS NULL) AS abandoned FROM payment_requests WHERE created_at > ?", since),
      funnel: {
        teachers: D.count("teacher_profiles"),
        teachers_70: D.count("teacher_profiles", ["profile_completion_percentage >= 70"]),
        teachers_docs: D.val("SELECT count(DISTINCT user_id) FROM verification_documents"),
        teachers_verified: D.count("teacher_profiles", [VSQL]),
      },
      top_districts: D.all("SELECT district, count(*) AS n FROM teacher_profiles WHERE district IS NOT NULL GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 8"),
      demand_subjects: D.all("SELECT j.value AS subject, count(*) AS n FROM tuition_posts p, json_each(p.subjects) j WHERE p.created_at > ? GROUP BY 1 ORDER BY 2 DESC, 1 LIMIT 8", since),
      active: D.count("auth_users", ["last_sign_in_at > ?", since]),
      notes_sold: D.count("note_purchases", ["status = 'paid' AND paid_at > ?", since]),
      posts: D.count("tuition_posts", ["created_at > ?", since]),
    };
  },

  // ── Users ──
  admin_search_users(c, a) {
    if (!isAdmin(c)) return null;
    const D = c.db, q = nt(a._q), w: string[] = ["1"], p: unknown[] = [];
    if (q) {
      w.push("(coalesce(u.email, '') || ' ' || coalesce(up.phone_number, '') || ' ' || coalesce(t.full_name, '') || ' ' || coalesce(s.full_name, '') || ' ' || coalesce(t.tsc_id, '') || ' ' || coalesce(s.tsc_id, '')) LIKE ? ESCAPE '\\'");
      p.push(`%${lit(q)}%`);
    }
    if (ne(a._role)) w.push("EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id AND r.role = ?)"), p.push(a._role);
    if (ne(a._status)) w.push("up.user_status = ?"), p.push(a._status);
    const from = `FROM auth_users u LEFT JOIN user_profiles up ON up.user_id = u.id LEFT JOIN teacher_profiles t ON t.user_id = u.id LEFT JOIN student_profiles s ON s.user_id = u.id WHERE ${w.join(" AND ")}`;
    return {
      total: D.val(`SELECT count(*) ${from}`, ...p),
      items: D.all(
        `SELECT u.id, u.email, u.created_at, u.last_sign_in_at, u.banned_until, up.phone_number, up.user_status, up.suspension_reason, up.suspended_until,
         coalesce(t.full_name, s.full_name) AS full_name, coalesce(t.tsc_id, s.tsc_id) AS tsc_id, coalesce(t.profile_photo_url, s.profile_photo_url) AS photo_url, t.verification_status
         ${from} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`, ...p, Math.min(a._limit ?? 50, 200), a._offset ?? 0,
      ).map((r) => ({ ...r, roles: rolesOf(c, r.id) })),
    };
  },
  admin_user_detail(c, a) {
    if (!isAdmin(c)) return null;
    const D = c.db, id = str(a._user), w = { user_id: id };
    return {
      auth: D.one("SELECT id, email, created_at, last_sign_in_at, banned_until, email_confirmed_at FROM auth_users WHERE id = ?", id),
      account: D.get("user_profiles", w),
      roles: rolesOf(c, id!),
      student: D.get("student_profiles", w),
      student_private: D.get("student_private", w),
      teacher: D.get("teacher_profiles", w),
      teacher_private: D.get("teacher_private", w),
      documents: D.find("verification_documents", w, "ORDER BY created_at DESC"),
      payments: D.find("payment_requests", w, "ORDER BY created_at DESC"),
      vouchers: D.find("vouchers", w),
      notes: D.find("admin_user_notes", w, "ORDER BY created_at DESC").map((n) => ({ id: n.id, note: n.note, created_at: n.created_at, admin: card(c, n.admin_id) })),
      counts: {
        unlocks: D.count("contact_unlocks", ["requester_id = ?1 OR target_id = ?1", id]),
        trials: D.count("trial_bookings", ["student_id = ?1 OR teacher_id = ?1", id]),
        posts: D.count("tuition_posts", { author_id: id }),
        messages: D.count("messages", w),
      },
    };
  },
  admin_add_user_note(c, a) {
    mustAdmin(c);
    c.db.insert("admin_user_notes", { user_id: a._user, admin_id: c.uid, note: left(nt(a._note) ?? fail("empty note"), 2000) });
  },
  admin_set_role(c, a) {
    mustAdmin(c);
    const role = str(a._role) ?? "", user = str(a._user);
    if (!ROLES.includes(role)) fail("bad role");
    if (role.includes("admin")) mustSuper(c);
    if (a._grant) c.db.insert("user_roles", { user_id: user, role }, true);
    else {
      if (role === "super_admin" && user === c.uid) fail("cannot remove your own super admin");
      c.db.del("user_roles", { user_id: user, role });
    }
    audit(c, `role_${a._grant ? "granted" : "removed"}`, "user_roles", user, { role });
  },
  admin_set_user_status(c, a) {
    mustAdmin(c);
    const D = c.db, user = str(a._user)!, st = a._status, active = st === "active", until = ts(a._until);
    if (!["active", "suspended", "deleted"].includes(st)) fail("bad status");
    if (!active && hasRole(c, user, "super_admin")) fail("cannot suspend a super admin");
    if (!active && hasRole(c, user, "admin")) mustSuper(c);
    D.update("user_profiles", {
      user_status: st, suspension_reason: active ? null : str(a._reason), suspended_at: active ? null : D.now, suspended_until: st === "suspended" ? until : null,
    }, { user_id: user });
    D.update("auth_users", { banned_until: active ? null : (until ?? FOREVER) }, { id: user });
    if (!active) D.del("sessions", { user_id: user });
    audit(c, "user_status", "user_profiles", user, { status: st, reason: str(a._reason), until });
  },

  // ── Teachers ──
  admin_list_verification(c, a) {
    if (!isAdmin(c)) return null;
    return c.db.all(
      `SELECT t.user_id, t.tsc_id, t.full_name, t.profile_photo_url, t.university_name, t.department, t.academic_year, t.subjects_offered, t.district, t.verification_status, t.is_tsc_certified, t.is_featured,
       t.profile_completion_percentage, t.updated_at, t.created_at, au.email, up.phone_number FROM teacher_profiles t JOIN auth_users au ON au.id = t.user_id LEFT JOIN user_profiles up ON up.user_id = t.user_id
       WHERE ?1 = 'all' OR t.verification_status = ?1 ORDER BY t.updated_at DESC LIMIT 300`, a._status ?? "under_review",
    ).map((t) => ({ ...t, documents: c.db.find("verification_documents", { user_id: t.user_id }, "ORDER BY created_at DESC") }));
  },
  admin_set_teacher_status(c, a) {
    mustAdmin(c);
    const D = c.db, user = str(a._user)!, st = ne(a._status), why = str(a._reason);
    const old = D.get("teacher_profiles", { user_id: user }) ?? fail("teacher not found");
    D.update("teacher_profiles", { verification_status: st ?? undefined, is_tsc_certified: optBool(a._certified), is_featured: optBool(a._featured) }, { user_id: user });
    if (st === "verified" || st === "rejected")
      D.update("verification_documents", { status: st, rejection_reason: st === "rejected" ? why : undefined, reviewed_by: c.uid, reviewed_at: D.now }, { user_id: user, status: "pending" });
    if (st && st !== old.verification_status)
      notify(c, user, "verification",
        st === "verified" ? "অভিনন্দন! আপনি এখন Verified Teacher ✅" : st === "rejected" ? "Verification সম্পন্ন হয়নি" : "Verification status বদলেছে",
        st === "verified" ? "আপনার profile এখন সবাই খুঁজে পাবে। Profile সম্পূর্ণ রাখুন — বেশি request আসবে।" : st === "rejected" ? `${why === null ? "" : `কারণ: ${why}। `}ঠিক document আবার upload করুন।` : st,
        { status: st });
    audit(c, "teacher_status", "teacher_profiles", old.id, { from: old.verification_status, to: str(a._status), reason: why, certified: a._certified ?? null, featured: a._featured ?? null });
  },
  admin_list_change_requests(c, a) {
    if (!isAdmin(c)) return null;
    const st = a._status ?? "pending";
    return c.db.find("profile_change_requests", ["?1 = 'all' OR status = ?1", st], "ORDER BY created_at DESC LIMIT 200").map((r) => ({
      ...r, person: card(c, r.user_id),
      current: c.db.one("SELECT full_name, gender, university_name, institution_name, department, academic_year FROM teacher_profiles WHERE user_id = ?", r.user_id),
    }));
  },
  admin_review_change_request(c, a) {
    mustAdmin(c);
    const D = c.db, r = D.get("profile_change_requests", { id: str(a._id), status: "pending" }) ?? fail("not pending");
    const keys: string[] | null = Array.isArray(a._keys) ? a._keys.map(String) : null, all = Object.keys(r.changes), yes = !!a._approve, note = str(a._note);
    if (yes) applySensitive(c, r.user_id, Object.fromEntries(all.filter((k) => !keys || keys.includes(k)).map((k) => [k, r.changes[k]])));
    D.update("profile_change_requests", { status: !yes ? "rejected" : !keys || keys.length === all.length ? "approved" : "partially_approved", note, reviewed_by: c.uid, reviewed_at: D.now }, { id: r.id });
    notify(c, r.user_id, "profile", yes ? "Profile পরিবর্তন approve হয়েছে" : "Profile পরিবর্তন approve হয়নি", note ?? (yes ? "নতুন তথ্য এখন profile-এ দেখাচ্ছে।" : "প্রয়োজনে admin-এর সাথে WhatsApp-এ কথা বলুন।"));
    recalcCompletion(c, r.user_id);
    audit(c, "profile_change_reviewed", "profile_change_requests", r.id, { approve: yes, keys });
  },
  admin_list_media(c, a) {
    if (!isAdmin(c)) return null;
    return c.db.find("teacher_media", ["?1 = 'all' OR status = ?1", a._status ?? "pending"], "ORDER BY created_at LIMIT 200").map((m) => ({ ...m, teacher: card(c, m.teacher_id) }));
  },
  admin_review_media(c, a) {
    mustAdmin(c);
    const yes = !!a._approve, m = c.db.update("teacher_media", { status: yes ? "approved" : "rejected", reviewed_at: c.db.now }, { id: str(a._id) })[0] ?? fail("not found", "TS404");
    const video = m.kind === "video";
    notify(c, m.teacher_id, "media", yes ? `আপনার ${video ? "video intro" : "teaching ছবি"} profile-এ যোগ হয়েছে` : `${video ? "Video intro" : "Teaching ছবি"} approve হয়নি`, "");
    audit(c, "media_reviewed", "teacher_media", m.id, { approve: yes });
  },

  admin_audit_log(c, a) {
    if (!isAdmin(c)) return null;
    const q = nt(a._q);
    return c.db.all(
      `SELECT a.id, a.action_type, a.target_table, a.target_id, a.action_details, a.created_at, a.admin_user_id, u.email AS admin_email FROM admin_audit_log a LEFT JOIN auth_users u ON u.id = a.admin_user_id
       WHERE ?1 IS NULL OR (a.action_type || ' ' || coalesce(a.target_table, '') || ' ' || a.action_details) LIKE ?1 ESCAPE '\\' ORDER BY a.created_at DESC LIMIT ?2 OFFSET ?3`, q && `%${lit(q)}%`, Math.min(a._limit ?? 100, 500), a._offset ?? 0,
    ).map(({ admin_user_id, ...x }) => ({ ...x, admin: card(c, admin_user_id) }));
  },

  // ── Notices, broadcasts, settings ──
  admin_save_notice(c, a) {
    mustAdmin(c);
    const p = a._p ?? {}, row: Row = { title: str(p.title), body: str(p.body), audience: p.audience ?? "all", pinned: bool(p.pinned) ?? false, link: ne(p.link), expires_at: ts(p.expires_at) };
    let id = ne(p.id) as string | null;
    if (id) c.db.update("notices", row, { id });
    else id = c.db.insert("notices", { ...row, created_by: c.uid })!.id as string;
    audit(c, "notice_saved", "notices", id);
    return id;
  },
  admin_delete_notice(c, a) {
    mustAdmin(c);
    c.db.update("notices", { expires_at: c.db.now }, { id: str(a._id) }); // archived, never hard-deleted
  },
  admin_broadcast(c, a) {
    mustAdmin(c);
    const D = c.db, aud = str(a._audience) ?? "", who = audienceSql(aud);
    const ids = who ? D.all(`SELECT up.user_id AS id FROM user_profiles up WHERE up.user_status = 'active' AND ${who[0]}`, ...who.slice(1)).map((r) => r.id as string) : [];
    if (a._dry_run) return ids.length;
    // Same title to the same audience within 10 minutes is treated as an accidental double send.
    if (D.has("broadcasts", ["title = ? AND audience = ? AND created_at > ?", a._title, aud, ago(c, 6e5)])) fail("already sent", "TS409");
    const link = str(a._link), b = D.insert("broadcasts", { audience: aud, title: a._title, body: a._body, link, recipients: ids.length, sent_by: c.uid })!;
    for (const id of ids) notify(c, id, "broadcast", a._title, a._body, { broadcast_id: b.id, link });
    audit(c, "broadcast", "broadcasts", b.id, { audience: aud, recipients: ids.length });
    return ids.length;
  },
  admin_set_setting(c, a) {
    mustSuper(c);
    if (!c.db.update("platform_settings", { value: a._value, updated_by: c.uid }, { key: str(a._key) }).length) fail("unknown setting");
    audit(c, "setting_updated", "platform_settings", null, { key: a._key, value: a._value });
  },
};

/** Hourly: a suspension with an end date lifts itself. */
export function autoUnsuspend(c: Ctx) {
  for (const u of c.db.find("user_profiles", ["user_status = 'suspended' AND suspended_until IS NOT NULL AND suspended_until < ?", c.db.now])) {
    c.db.update("user_profiles", { user_status: "active", suspension_reason: null, suspended_at: null, suspended_until: null }, { user_id: u.user_id });
    c.db.update("auth_users", { banned_until: null }, { id: u.user_id });
  }
}
