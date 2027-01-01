// Own profile, dashboard, uploads, messages, referrals, support.
import { pickSchool } from "./schools.ts";
import type { Row } from "./db.ts";
import { settingOr, tellAdmins } from "./control.ts";
import { myTrust } from "./teachers.ts";
import {
  type Ctx, DAY, H, MEDIA, V, ago, audit, bool, card, digits, fail, hasRole, int, isAdmin, left, list, mustAdmin, mustLogin, ne, noContact, notify, nt, num, setting, str, tscIdOf,
} from "./util.ts";

const TRACKS = new Set(["bangla_version", "english_version", "english_medium", "madrasah", "admission", "university", "other", "technical"]);
/** What everyone sees on a teacher's profile. For a verified teacher each change waits for an admin; before that nobody sees
 *  the profile, so it is saved at once and only written to the history. */
export const FIELDS = [
  "full_name", "gender", "university_name", "institution_name", "department", "academic_year", "bio_summary", "subjects_offered", "teaching_level", "curricula", "teaching_mode_offered", "district", "thana", "experience_years",
  "hourly_rate_online", "monthly_rate_inperson", "rate_negotiable", "profile_photo_key",
];
const optList = (v: any) => (Array.isArray(v) ? v.map(String) : undefined);
const date = (v: any) => (ne(v) === null ? null : /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) ? v : fail("invalid date", "22007"));

export function recalcCompletion(c: Ctx, user: string) {
  const D = c.db, t = D.get("teacher_profiles", { user_id: user }), s = D.get("student_profiles", { user_id: user });
  if (t)
    D.update("teacher_profiles", {
      profile_completion_percentage:
        (nt(t.full_name) ? 10 : 0) + (t.profile_photo_url !== null ? 15 : 0) + (nt(t.university_name) && nt(t.department) ? 15 : 0) + (t.subjects_offered.length ? 15 : 0) + ([...(t.bio_summary ?? "")].length >= 60 ? 15 : 0) +
        (t.district !== null && t.teaching_mode_offered !== null ? 10 : 0) + (t.monthly_rate_inperson !== null || t.hourly_rate_online !== null || t.rate_negotiable ? 5 : 0) + (D.has("verification_documents", { user_id: user }) ? 15 : 0),
    }, { user_id: user });
  if (s)
    D.update("student_profiles", {
      profile_completion_percentage:
        (nt(s.full_name) ? 20 : 0) + (s.profile_photo_url !== null ? 10 : 0) + (s.current_class !== null ? 20 : 0) + (s.subjects.length ? 15 : 0) + (s.district !== null ? 15 : 0) +
        (ne(D.val("SELECT guardian_phone FROM student_private WHERE user_id = ?", user)) ? 20 : 0),
    }, { user_id: user });
}
const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
/** Writes fields to the profile and keeps old and new in the history. An empty name or gender never overwrites. */
export function applyFields(c: Ctx, user: string, x: Row) {
  const D = c.db, t = D.get("teacher_profiles", { user_id: user })!, set: Row = {}, log: Row = {};
  for (const k of FIELDS) {
    if (!(k in x) || same(x[k], t[k]) || (["full_name", "gender"].includes(k) && !ne(x[k]))) continue;
    set[k] = x[k] ?? null;
    log[k] = { from: t[k] ?? null, to: x[k] ?? null };
  }
  if (!Object.keys(set).length) return;
  if (set.profile_photo_key) {
    set.profile_photo_url = MEDIA + set.profile_photo_key;
    D.update("student_profiles", { profile_photo_key: set.profile_photo_key, profile_photo_url: set.profile_photo_url }, { user_id: user });
  }
  D.update("teacher_profiles", set, { user_id: user });
  D.insert("profile_log", { id: crypto.randomUUID(), user_id: user, by_user: c.uid, changes: log, created_at: D.now });
}
/** Applies at once, or files it for an admin when the profile is public. Returns what now waits. */
function propose(c: Ctx, me: string, x: Row): Row {
  const D = c.db, t = D.get("teacher_profiles", { user_id: me })!;
  if (!V.includes(t.verification_status)) return applyFields(c, me, x), {};
  const open = D.get("profile_change_requests", { user_id: me, status: "pending" }), want: Row = { ...open?.changes, ...x };
  for (const k of Object.keys(want)) if (!FIELDS.includes(k) || same(want[k], t[k]) || (["full_name", "gender"].includes(k) && !ne(want[k]))) delete want[k];
  if (!Object.keys(want).length) {
    if (open) D.update("profile_change_requests", { status: "cancelled", reviewed_at: D.now }, { id: open.id });
  } else if (!open) D.insert("profile_change_requests", { user_id: me, changes: want });
  else if (!same(open.changes, want)) D.update("profile_change_requests", { changes: want, created_at: D.now }, { id: open.id });
  else return want;
  if (Object.keys(want).length) tellAdmins(c, "Profile-এর নতুন তথ্য দেখুন", [t.full_name, t.tsc_id].filter(Boolean).join(" · "), `/admin/teachers/${t.tsc_id}`);
  return want;
}
const upsertPrivate = (c: Ctx, table: string, user: string, row: Row) => {
  if (c.db.has(table, { user_id: user })) c.db.update(table, row, { user_id: user });
  else c.db.insert(table, { user_id: user, ...row });
};
const setPhone = (c: Ctx, me: string, p: Row) => {
  if ("phone" in p) c.db.update("user_profiles", { phone_number: ne(digits(p.phone)) }, { user_id: me });
};
export const ownFile = (c: Ctx, key: any, kind: string) => {
  if (!key || !c.db.has("media_files", { key, owner_id: mustLogin(c), kind })) fail("bad file", "TS403");
};

/** Everything a new account needs beside its login row (was: trigger on auth.users). */
export function newUserRows(c: Ctx, id: string, meta: Row) {
  const D = c.db, role = meta.role === "teacher" ? "teacher" : "student";
  D.insert("user_profiles", { user_id: id, referral_code: crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase() });
  D.insert("user_roles", { user_id: id, role });
  D.insert(`${role}_profiles`, { user_id: id, tsc_id: `${role === "teacher" ? "T" : "S"}${D.next(`${role}_tsc_id_seq`)}`, full_name: nt(meta.full_name) });
  D.insert(`${role}_private`, { user_id: id });
}

/** The school of a profile form. An untouched name keeps the school it already has. */
export function schoolFrom(c: Ctx, p: Row, old: Row | null): Row {
  const name = nt(p.institution_name);
  if (!p.school && !p.school_add && old && name === nt(old.institution_name)) return { institution_name: old.institution_name, school_key: old.school_key };
  return pickSchool(c, { id: p.school, name, district: p.school_district, thana: p.school_thana, add: p.school_add === true }, ne(p.district));
}

export const account: Record<string, (c: Ctx, a: any) => any> = {
  get_my_profile(c) {
    const D = c.db, w = { user_id: c.uid };
    return {
      phone: D.val("SELECT phone_number FROM user_profiles WHERE user_id = ?", c.uid),
      student: D.get("student_profiles", w), student_private: D.get("student_private", w), teacher: D.get("teacher_profiles", w), teacher_private: D.get("teacher_private", w),
      pending_change: D.get("profile_change_requests", { ...w, status: "pending" }),
      documents: D.find("verification_documents", w, "ORDER BY created_at DESC"),
      availability: D.find("teacher_availability", { teacher_id: c.uid }, "ORDER BY day_of_week, start_time"),
      media: D.find("teacher_media", { teacher_id: c.uid }, "ORDER BY kind, sort_order, created_at"),
      boost: D.get("profile_boosts", ["teacher_id = ? AND status = 'active' AND ends_at > ?", c.uid, D.now], "ORDER BY ends_at DESC"),
    };
  },
  update_my_student_profile(c, a) {
    const me = mustLogin(c), p = a._p ?? {}, old = c.db.get("student_profiles", { user_id: me }) ?? fail("not a student", "TS403");
    noContact(p.bio_summary);
    c.db.update("student_profiles", {
      full_name: nt(p.full_name) ?? old.full_name, gender: ne(p.gender), curriculum: ne(p.curriculum), current_class: ne(p.current_class), group_stream: ne(p.group_stream), subjects: list(p.subjects),
      ...schoolFrom(c, p, old), district: ne(p.district), thana: ne(p.thana), teaching_mode_preference: ne(p.mode), monthly_budget_min: num(p.budget_min), monthly_budget_max: num(p.budget_max),
      budget_negotiable: bool(p.negotiable) ?? old.budget_negotiable, bio_summary: left(nt(p.bio_summary), 300),
    }, { user_id: me });
    upsertPrivate(c, "student_private", me, { guardian_name: nt(p.guardian_name), guardian_phone: ne(digits(p.guardian_phone)), guardian_relationship: ne(p.guardian_relationship), exact_address: nt(p.address) });
    setPhone(c, me, p);
    recalcCompletion(c, me);
  },
  update_my_teacher_profile(c, a) {
    const me = mustLogin(c), D = c.db, p = a._p ?? {}, t = D.get("teacher_profiles", { user_id: me }) ?? fail("not a teacher", "TS403");
    noContact(p.bio_summary);
    const cur = optList(p.curricula);
    if (cur?.some((x) => !TRACKS.has(x))) fail("bad curriculum", "22P02");
    const clean: Record<string, (v: any) => any> = {
      full_name: nt, gender: ne, university_name: nt, institution_name: nt, department: nt, academic_year: nt, bio_summary: (v) => left(nt(v), 1200), subjects: list, teaching_level: ne, curricula: list, mode: ne, district: ne, thana: ne,
      experience_years: int, hourly_rate_online: num, monthly_rate_inperson: num, rate_negotiable: (v) => bool(v) ?? false,
    }, column: Record<string, string> = { subjects: "subjects_offered", mode: "teaching_mode_offered" };
    const x: Row = {};
    for (const [k, f] of Object.entries(clean)) if (p[k] !== undefined) x[column[k] ?? k] = f(p[k]);
    const pending = propose(c, me, x);
    if (p.notify_teacher_needed !== undefined) D.update("teacher_profiles", { notify_teacher_needed: bool(p.notify_teacher_needed) ?? t.notify_teacher_needed }, { user_id: me });
    upsertPrivate(c, "teacher_private", me, { date_of_birth: date(p.date_of_birth), preferred_address: nt(p.address) });
    setPhone(c, me, p);
    recalcCompletion(c, me);
    return { pending };
  },
  set_my_availability(c, a) {
    const me = mustLogin(c), slots: Row[] = a._slots ?? [];
    if (!c.db.has("teacher_profiles", { user_id: me })) fail("teachers only", "TS403");
    if (slots.length > 42) fail("too many slots");
    const time = (v: any) => (/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(v) ? `${v}:00`.slice(0, 8) : fail("bad time", "22007"));
    c.db.del("teacher_availability", { teacher_id: me });
    for (const s of slots) c.db.insert("teacher_availability", { teacher_id: me, day_of_week: int(s.day), start_time: time(s.start), end_time: time(s.end) });
  },
  set_my_photo(c, a) {
    const me = mustLogin(c), url = MEDIA + a._key;
    ownFile(c, a._key, "avatar");
    const teacher = c.db.has("teacher_profiles", { user_id: me });
    const waits = teacher && "profile_photo_key" in propose(c, me, { profile_photo_key: a._key });
    if (!teacher) c.db.update("student_profiles", { profile_photo_key: a._key, profile_photo_url: url }, { user_id: me });
    recalcCompletion(c, me);
    return { url, pending: waits };
  },
  add_teacher_media(c, a) {
    const me = mustLogin(c), D = c.db, image = a._kind === "image";
    ownFile(c, a._key, image ? "teaching" : "video");
    if (image && D.count("teacher_media", ["teacher_id = ? AND kind = 'image' AND status <> 'rejected'", me]) >= 12) fail("max 12 images", "TS429");
    if (a._kind === "video") D.del("teacher_media", ["teacher_id = ? AND kind = 'video' AND status <> 'approved'", me]);
    noContact(a._caption);
    return D.insert("teacher_media", { teacher_id: me, kind: a._kind, url: MEDIA + a._key, caption: nt(a._caption), sort_order: D.val("SELECT coalesce(max(sort_order) + 1, 0) FROM teacher_media WHERE teacher_id = ?", me) })!.id;
  },
  remove_teacher_media: (c, a) => void c.db.del("teacher_media", isAdmin(c) ? { id: a._id } : { id: a._id, teacher_id: mustLogin(c) }),
  submit_verification_document(c, a) {
    const me = mustLogin(c);
    if (!c.db.has("teacher_profiles", { user_id: me })) fail("teachers only", "TS403");
    ownFile(c, a._key, "document");
    c.db.insert("verification_documents", { user_id: me, doc_type: a._type, file_key: a._key, file_name: left(a._file_name, 120) });
    c.db.update("teacher_profiles", { verification_status: "under_review" }, { user_id: me, verification_status: ["pending", "rejected"] });
    recalcCompletion(c, me);
  },
  my_dashboard(c) {
    const D = c.db, me = c.uid, n = (t: string, w: string, ...p: unknown[]) => D.count(t, [w, ...p]);
    const s = D.one("SELECT tsc_id, profile_completion_percentage AS completion, current_class, district FROM student_profiles WHERE user_id = ?", me);
    const t = D.one("SELECT tsc_id, verification_status, profile_completion_percentage AS completion, average_rating, total_reviews FROM teacher_profiles WHERE user_id = ?", me);
    const who = ["all", ...(hasRole(c, me, "teacher") ? ["teachers"] : []), ...(hasRole(c, me, "student") ? ["students"] : [])];
    return {
      student: s && { ...s, open_posts: n("tuition_posts", "author_id = ? AND status = 'open'", me), hand_raises: D.val("SELECT coalesce(sum(hand_raise_count), 0) FROM tuition_posts WHERE author_id = ? AND status = 'open'", me) },
      teacher: t && {
        ...t, trust: myTrust(c, me!), documents: n("verification_documents", "user_id = ?", me), views_30d: n("profile_views", "teacher_id = ? AND viewed_at > ?", me, ago(c, 30 * DAY)), views_total: n("profile_views", "teacher_id = ?", me),
        boosted: D.has("profile_boosts", ["teacher_id = ? AND status = 'active' AND ends_at > ?", me, D.now]),
      },
      pending_payments: n("payment_requests", "user_id = ? AND status = 'pending' AND trx_id IS NULL AND amount_bdt > 0", me),
      incoming_requests: n("contact_unlocks", "target_id = ? AND status = 'pending_teacher'", me),
      trials_requested: n("trial_bookings", "teacher_id = ? AND status = 'requested'", me),
      trials_upcoming: n("trial_bookings", "(teacher_id = ? OR student_id = ?) AND status = 'accepted'", me, me),
      trials_to_confirm: n("trial_bookings", "status = 'awaiting_confirmation' AND ((student_id = ? AND student_says IS NULL) OR (teacher_id = ? AND teacher_says IS NULL))", me, me),
      to_review: n("trial_bookings", "student_id = ? AND status = 'completed' AND NOT EXISTS (SELECT 1 FROM reviews r WHERE r.reviewer_id = trial_bookings.student_id AND r.teacher_id = trial_bookings.teacher_id)", me),
      unlocks_accepted: n("contact_unlocks", "requester_id = ? AND status = 'accepted'", me),
      matches_open: n("smart_match_requests", "requester_id = ? AND status IN ('searching', 'proposed', 'replacement_requested')", me),
      unread_messages: n("messages", "user_id = ? AND from_admin AND read_at IS NULL", me),
      notices: D.all(`SELECT id, title, body, link, pinned, published_at FROM notices WHERE published_at <= ? AND (expires_at IS NULL OR expires_at > ?) AND audience IN (${who.map(() => "?").join()}) ORDER BY pinned DESC, published_at DESC LIMIT 5`, D.now, D.now, ...who),
    };
  },

  // ── Files ──
  register_upload(c, a) {
    const me = mustLogin(c), k = a._kind;
    if (String(a._key).split("/")[1] !== me) fail("bad key", "TS403");
    if (k === "question") isAdmin(c) || fail("admin only", "TS403");
    if (["material", "video", "teaching", "brand", "course"].includes(k) && !hasRole(c, me, "teacher") && !isAdmin(c)) fail("teachers only", "TS403");
    if (c.db.count("media_files", ["owner_id = ? AND created_at > ?", me, ago(c, H)]) >= 60) fail("too many uploads", "TS429");
    c.db.insert("media_files", { key: a._key, owner_id: me, kind: k, mime: a._mime, size_bytes: a._size, is_private: !!a._private });
  },
  can_read_file(c, a) {
    const me = c.uid, D = c.db, key = String(a._key ?? "");
    if (!me) return false;
    if (isAdmin(c)) return true;
    if (key.startsWith("mathsprint/")) {
      const at = D.find("ms_attempts", { user_id: me, status: "in_progress" });
      if (at.some((x) => x.paper[x.current_index] && D.has("ms_questions", { id: x.paper[x.current_index], image_key: key }))) return true;
      // After the results are out, a candidate may look at their own paper again.
      const q = D.get("ms_questions", { image_key: key });
      if (q && D.has("ms_editions", { code: q.edition, results_published: true }) && D.find("ms_attempts", ["user_id = ? AND edition = ? AND status <> 'in_progress'", me, q.edition]).some((x) => x.paper.includes(q.id))) return true;
      return D.all("SELECT e.companion_keys, r.tier FROM ms_registrations r JOIN ms_editions e ON e.code = r.edition WHERE r.user_id = ? AND r.companion_status = 'paid'", me).some((r) => r.companion_keys?.[r.tier] === key);
    }
    return D.has("media_files", { key, owner_id: me }) || key.includes(me);
  },

  // ── Messages and support ──
  my_messages(c) {
    c.db.update("messages", { read_at: c.db.now }, { user_id: c.uid, from_admin: true, read_at: null });
    return c.db.all("SELECT id, from_admin, subject, body, created_at, read_at FROM messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 200", c.uid).reverse();
  },
  send_message(c, a) {
    const me = mustLogin(c), body = nt(a._body) ?? fail("empty"), subject = nt(a._subject);
    if (isAdmin(c) && a._to) {
      const m = c.db.insert("messages", { user_id: a._to, from_admin: true, sender_id: me, subject, body })!;
      notify(c, a._to, "message", subject ?? "TSC Admin-এর বার্তা", left(body, 140)!, { message_id: m.id });
      return m.id;
    }
    if (c.db.count("messages", ["sender_id = ? AND created_at > ?", me, ago(c, H)]) >= 20) fail("slow down", "TS429");
    return c.db.insert("messages", { user_id: me, from_admin: false, sender_id: me, subject, body })!.id;
  },
  admin_message_threads(c) {
    if (!isAdmin(c)) return null;
    return c.db.all("SELECT user_id, max(created_at) AS last_at, count(*) FILTER (WHERE NOT from_admin AND read_at IS NULL) AS unread, body AS last_body FROM messages GROUP BY user_id ORDER BY last_at DESC LIMIT 300").map((m) => ({ ...m, person: card(c, m.user_id) }));
  },
  admin_thread(c, a) {
    mustAdmin(c);
    c.db.update("messages", { read_at: c.db.now }, { user_id: a._user, from_admin: false, read_at: null });
    return c.db.all("SELECT id, from_admin, subject, body, created_at, read_at FROM messages WHERE user_id = ? ORDER BY created_at DESC LIMIT 300", a._user).reverse();
  },
  submit_support_request(c, a) {
    const p = a._p ?? {}, D = c.db, email = nt(p.email)?.toLowerCase() ?? null, phone = ne(digits(p.phone));
    if (!["callback", "contact", "knowledge"].includes(a._kind)) fail("bad kind");
    if (!c.uid && !email && !phone) fail("email or phone required", "TS422");
    if (D.count("support_requests", ["created_at > ? AND (user_id = ? OR email = ? OR phone = ?)", ago(c, H), c.uid, email, phone]) >= 5) fail("too many requests", "TS429");
    const id = D.insert("support_requests", {
      kind: a._kind, user_id: c.uid, name: left(p.name?.trim(), 120), email, phone, tsc_id: tscIdOf(c, c.uid), role: left(p.role, 30), subject: left(p.subject?.trim(), 200), message: left(p.message?.trim(), 3000), details: p.details ?? {},
    })!.id;
    for (const r of D.find("user_roles", { role: "super_admin" })) notify(c, r.user_id, "support", "নতুন support request", left(p.subject?.trim(), 80) ?? a._kind, { support_id: id });
    return id;
  },
  admin_list_support(c, a) {
    if (!isAdmin(c)) return null;
    return c.db.find("support_requests", ["((?1 = 'open' AND status IN ('new', 'in_progress')) OR ?1 = 'all' OR status = ?1) AND (?2 IS NULL OR kind = ?2)", a._status ?? "open", str(a._kind)], "ORDER BY created_at DESC LIMIT 300");
  },
  admin_update_support(c, a) {
    mustAdmin(c);
    c.db.update("support_requests", { status: a._status, admin_note: str(a._note) ?? undefined, updated_at: c.db.now }, { id: a._id });
    audit(c, "support_updated", "support_requests", a._id, { status: a._status });
  },

  // ── Referrals and ambassadors ──
  claim_referral(c, a) {
    const me = c.uid, D = c.db;
    if (!me || !a._code) return false;
    if (D.val<string>("SELECT created_at FROM auth_users WHERE id = ?", me)! < ago(c, 3 * DAY)) return false; // only new accounts
    const code = String(a._code).toUpperCase(), ref = D.val<string>("SELECT user_id FROM user_profiles WHERE upper(referral_code) = ?", code);
    if (!ref || ref === me) return false;
    if (!D.insert("referrals", { referrer_id: ref, referee_id: me, code }, true)) return false;
    notify(c, ref, "referral", "আপনার link দিয়ে নতুন কেউ যোগ দিয়েছেন", "Profile সম্পূর্ণ করলে আপনার reward যোগ হবে।");
    return true;
  },
  my_referral(c) {
    const me = mustLogin(c), D = c.db;
    let code = D.val<string>("SELECT referral_code FROM user_profiles WHERE user_id = ?", me);
    if (code === null) {
      const next = tscIdOf(c, me) ?? me.replace(/-/g, "").slice(0, 6).toUpperCase();
      if (!D.has("user_profiles", { referral_code: next })) code = D.update("user_profiles", { referral_code: next }, { user_id: me })[0]?.referral_code ?? null;
    }
    return {
      code, joined: D.count("referrals", { referrer_id: me }), qualified: D.count("referrals", { referrer_id: me, status: ["qualified", "rewarded"] }), ambassador: D.get("ambassadors", { user_id: me }),
      reward_bdt: Number(setting(c, "referral")?.reward_bdt ?? 20),
    };
  },
  apply_ambassador(c, a) {
    const me = mustLogin(c), institution = left(String(a._institution ?? "").trim(), 160), old = c.db.get("ambassadors", { user_id: me });
    if (old) c.db.update("ambassadors", { institution, status: old.status === "rejected" ? "applied" : old.status }, { user_id: me });
    else c.db.insert("ambassadors", { user_id: me, institution });
  },
  admin_set_ambassador(c, a) {
    mustAdmin(c);
    c.db.update("ambassadors", { status: a._status, tier: str(a._tier) ?? undefined }, { user_id: a._user });
    notify(c, a._user, "referral", a._status === "active" ? "আপনি এখন TSC Ambassador" : "Ambassador আবেদন", "");
  },
  admin_list_ambassadors(c) {
    if (!isAdmin(c)) return null;
    return c.db.all("SELECT user_id, institution, status, tier, created_at FROM ambassadors ORDER BY created_at DESC").map((a) => ({ ...a, person: card(c, a.user_id), referrals: c.db.count("referrals", { referrer_id: a.user_id }) }));
  },
  get_public_settings: (c) => ({ ...Object.fromEntries(c.db.find("platform_settings", { is_public: true }).map((s) => [s.key, s.value])), maintenance_mode: settingOr(c, "maintenance_mode"), registration: settingOr(c, "registration") }),

  // ── Push notifications ──
  save_push_subscription(c, a) {
    const me = mustLogin(c), s = a._sub ?? {};
    if (!/^https:\/\//.test(s.endpoint ?? "") || s.endpoint.length > 1000 || !s.keys?.p256dh || !s.keys?.auth) fail("bad subscription", "TS422");
    c.db.del("push_subscriptions", { endpoint: s.endpoint });
    c.db.insert("push_subscriptions", { endpoint: s.endpoint, user_id: me, p256dh: String(s.keys.p256dh), auth: String(s.keys.auth), created_at: c.db.now });
  },
  remove_push_subscription: (c, a) => void c.db.del("push_subscriptions", { endpoint: String(a._endpoint), user_id: mustLogin(c) }),
};

export function qualifyReferrals(c: Ctx) {
  const s = setting(c, "referral") ?? {}, amt = Number(s.reward_bdt ?? 20), D = c.db;
  if (s.enabled === false) return;
  for (const f of D.find("referrals", { status: "joined" })) {
    const done = Math.max(...["student_profiles", "teacher_profiles"].map((t) => D.val<number>(`SELECT profile_completion_percentage FROM ${t} WHERE user_id = ?`, f.referee_id) ?? 0));
    if (done < 80) continue;
    D.update("referrals", { status: "rewarded" }, { id: f.id });
    D.insert("vouchers", { user_id: f.referrer_id, amount_bdt: amt, reason: "referral" });
    notify(c, f.referrer_id, "referral", `Referral reward: ৳${amt} ছাড়`, "আপনার আমন্ত্রিত বন্ধু profile সম্পূর্ণ করেছেন।");
  }
}
