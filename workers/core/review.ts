// Admin review of teachers: what each one gave, what is missing, old and new values side by side, and every ID document.
import { applyFields, recalcCompletion } from "./account.ts";
import type { Row } from "./db.ts";
import { DOC_LABEL, FIELD_LABEL, ITEMS, ITEM_LABEL } from "./labels.ts";
import { myTrust } from "./teachers.ts";
import { type Ctx, DAY, V, ago, audit, card, fail, isAdmin, list, mustAdmin, notify, nt, str } from "./util.ts";

const BOARD = `SELECT t.*, au.email, up.phone_number, up.user_status,
  (SELECT count(*) FROM teacher_availability x WHERE x.teacher_id = t.user_id) AS slots
  FROM teacher_profiles t JOIN auth_users au ON au.id = t.user_id AND au.deleted_at IS NULL JOIN user_profiles up ON up.user_id = t.user_id`;
type Group = Map<string, Row[]>;
const group = (rows: Row[], key: string): Group => {
  const m: Group = new Map();
  for (const r of rows) m.set(r[key], [...(m.get(r[key]) ?? []), r]);
  return m;
};
/** yes: given (and approved, for a document) · wait: given, needs an admin · no: missing. */
function items(t: Row, docs: Row[], media: Row[]): Record<string, "yes" | "wait" | "no"> {
  const has = (v: unknown) => (v ? "yes" : "no") as "yes" | "no";
  const doc = (...kinds: string[]) => {
    const d = docs.filter((x) => kinds.includes(x.doc_type));
    return d.some((x) => x.status === "pending") ? "wait" : has(d.some((x) => x.status === "verified"));
  };
  return {
    photo: has(t.profile_photo_url), bio: has([...(t.bio_summary ?? "")].length >= 60), university: has(nt(t.university_name) && nt(t.department)), subjects: has(t.subjects_offered.length), area: has(t.district && t.teaching_mode_offered),
    rate: has(t.monthly_rate_inperson !== null || t.hourly_rate_online !== null || t.rate_negotiable), phone: has(t.phone_number), nid: doc("nid", "birth_certificate"), university_id: doc("university_id", "institutional_id"),
    media: media.some((m) => m.status === "pending") ? "wait" : has(media.some((m) => m.status === "approved")), availability: has(t.slots),
  };
}
const currentOf = (c: Ctx, user: string, keys: string[]) => {
  const t = c.db.get("teacher_profiles", { user_id: user }) ?? {};
  return Object.fromEntries(keys.map((k) => [k, t[k] ?? null]));
};
const openChange = (c: Ctx, user: string) => {
  const r = c.db.get("profile_change_requests", { user_id: user, status: "pending" });
  return r && { ...r, current: currentOf(c, user, Object.keys(r.changes)) };
};
const names = (keys: string[]) => keys.map((k) => (FIELD_LABEL[k] ?? ITEM_LABEL[k as "bio"])?.bn ?? k).join(", ");

export const review: Record<string, (c: Ctx, a: any) => any> = {
  /** Every teacher in one table: what is given, what waits, what is missing. */
  admin_teacher_board(c) {
    if (!isAdmin(c)) return null;
    const D = c.db;
    const docs = group(D.all("SELECT id, user_id, doc_type, status, file_key, created_at FROM verification_documents ORDER BY created_at DESC"), "user_id");
    const media = group(D.all("SELECT teacher_id, status FROM teacher_media"), "teacher_id");
    const change = new Map(D.all("SELECT user_id, changes, created_at FROM profile_change_requests WHERE status = 'pending'").map((r) => [r.user_id, r]));
    return D.all(BOARD).map((t) => {
      const d = docs.get(t.user_id) ?? [], m = media.get(t.user_id) ?? [], ch = change.get(t.user_id), wait = d.filter((x) => x.status === "pending");
      const pics = m.filter((x) => x.status === "pending").length, changes = ch ? Object.keys(ch.changes).length : 0;
      return {
        user_id: t.user_id, tsc_id: t.tsc_id, full_name: t.full_name, photo_url: t.profile_photo_url, university: [nt(t.university_name), nt(t.department)].filter(Boolean).join(", "), email: t.email, phone: t.phone_number, district: t.district,
        status: t.verification_status, user_status: t.user_status, completion: t.profile_completion_percentage, certified: t.is_tsc_certified, featured: t.is_featured, items: items(t, d, m), docs_waiting: wait.map((x) => x.id), changes, media_waiting: pics,
        // ID checked, but nobody pressed Verified yet.
        ready: !wait.length && t.verification_status === "under_review" && d.some((x) => x.status === "verified"),
        work: wait.length + changes + pics + +(!wait.length && t.verification_status === "under_review" && d.some((x) => x.status === "verified")), since: [ch?.created_at, wait.at(-1)?.created_at].filter(Boolean).sort()[0] ?? null, updated_at: t.updated_at, created_at: t.created_at,
      };
    }).sort((x, y) => +!!y.work - +!!x.work || (x.since ?? "").localeCompare(y.since ?? "") || y.updated_at.localeCompare(x.updated_at));
  },
  /** One teacher, everything on one page. */
  admin_teacher_file(c, a) {
    if (!isAdmin(c)) return null;
    const D = c.db, t = D.one(`${BOARD} WHERE t.tsc_id = upper(?)`, str(a._tsc_id)) ?? fail("teacher not found", "TS404"), u = t.user_id as string, w = { user_id: u };
    const docs = D.find("verification_documents", w, "ORDER BY created_at DESC"), media = D.find("teacher_media", { teacher_id: u }, "ORDER BY status = 'pending' DESC, created_at DESC");
    return {
      teacher: t, private: D.get("teacher_private", w), items: items(t, docs, media), documents: docs, media, change: openChange(c, u), trust: myTrust(c, u),
      availability: D.find("teacher_availability", { teacher_id: u }, "ORDER BY day_of_week, start_time"),
      history: D.find("profile_log", w, "ORDER BY created_at DESC LIMIT 40").map((x) => ({ ...x, by: x.by_user === u ? null : card(c, x.by_user) })),
      nudged_at: D.val("SELECT max(created_at) FROM notifications WHERE user_id = ? AND type = 'profile_todo'", u),
    };
  },
  /** Every document with its teacher, newest last so the one waiting longest comes first. */
  admin_documents(c) {
    if (!isAdmin(c)) return null;
    return c.db.all(
      `SELECT d.id, d.doc_type, d.file_key, d.status, d.rejection_reason, d.created_at, coalesce(t.full_name, s.full_name) AS full_name, coalesce(t.tsc_id, s.tsc_id) AS tsc_id, coalesce(t.university_name, s.institution_name) AS university_name, t.department, t.verification_status,
         up.phone_number, up.user_status, t.user_id IS NULL AS not_teacher FROM verification_documents d
       LEFT JOIN teacher_profiles t ON t.user_id = d.user_id LEFT JOIN student_profiles s ON s.user_id = d.user_id LEFT JOIN user_profiles up ON up.user_id = d.user_id ORDER BY d.created_at`,
    ).map(({ full_name, tsc_id, university_name, department, verification_status, phone_number, user_status, not_teacher, ...d }) => ({
      ...d, teacher: { full_name, tsc_id, university: [nt(university_name), nt(department)].filter(Boolean).join(", "), status: verification_status, phone: phone_number, user_status, not_teacher: !!not_teacher },
    }));
  },
  admin_list_change_requests(c, a) {
    if (!isAdmin(c)) return null;
    return c.db.find("profile_change_requests", ["?1 = 'all' OR status = ?1", a._status ?? "pending"], "ORDER BY created_at DESC LIMIT 200")
      .map((r) => ({ ...r, person: card(c, r.user_id), current: currentOf(c, r.user_id, Object.keys(r.changes)) }));
  },
  /** `_keys`: the fields to accept. The rest is turned down, and the teacher is told which is which. */
  admin_review_change_request(c, a) {
    mustAdmin(c);
    const D = c.db, r = D.get("profile_change_requests", { id: str(a._id), status: "pending" }) ?? fail("not pending"), all = Object.keys(r.changes), note = nt(a._note);
    const take = a._approve ? (Array.isArray(a._keys) ? all.filter((k) => list(a._keys).includes(k)) : all) : [], drop = all.filter((k) => !take.includes(k));
    if (a._approve && !take.length) fail("nothing selected", "TS422");
    if (take.length) applyFields(c, r.user_id, Object.fromEntries(take.map((k) => [k, r.changes[k]])));
    D.update("profile_change_requests", { status: !take.length ? "rejected" : drop.length ? "partially_approved" : "approved", note, reviewed_by: c.uid, reviewed_at: D.now }, { id: r.id });
    const why = note ? ` কারণ: ${note}` : "";
    notify(c, r.user_id, "profile", !take.length ? "Profile-এর নতুন তথ্য এবার নেওয়া যায়নি" : drop.length ? "Profile-এর কিছু তথ্য approve হয়েছে" : "Profile-এর নতুন তথ্য approve হয়েছে",
      !take.length ? `${names(drop)}: আগেরটাই থাকছে।${why} ঠিক করে আবার জমা দিতে পারেন।` : drop.length ? `এখন profile-এ দেখাচ্ছে: ${names(take)}। আগেরটাই থাকছে: ${names(drop)}।${why}` : `${names(take)} এখন সবাই দেখতে পাচ্ছেন।`);
    recalcCompletion(c, r.user_id);
    audit(c, "profile_change_reviewed", "profile_change_requests", r.id, { taken: take, dropped: drop, note });
  },
  /** One document or many (`_keys` = document ids). `_verify` also makes their teachers Verified. */
  admin_review_documents(c, a) {
    mustAdmin(c);
    const D = c.db, ids = list(a._keys), yes = !!a._approve, why = nt(a._note);
    if (!ids.length || ids.length > 90) fail("pick documents first", "TS422");
    if (!yes && !why) fail("a reason is needed", "TS422");
    const done = D.update("verification_documents", { status: yes ? "verified" : "rejected", rejection_reason: yes ? null : why, reviewed_by: c.uid, reviewed_at: D.now }, { id: ids });
    let verified = 0;
    for (const [user, docs] of group(done, "user_id")) {
      const t = D.get("teacher_profiles", { user_id: user }), was = t?.verification_status, kinds = [...new Set(docs.map((d) => DOC_LABEL[d.doc_type]?.bn ?? d.doc_type))].join(", ");
      let up = false;
      if (yes && a._verify && t && !V.includes(was)) {
        D.update("teacher_profiles", { verification_status: "verified" }, { user_id: user });
        up = !!++verified;
      }
      if (!yes && was === "under_review" && !D.has("verification_documents", { user_id: user, status: ["pending", "verified"] })) D.update("teacher_profiles", { verification_status: "rejected" }, { user_id: user });
      notify(c, user, "verification", up ? "অভিনন্দন! আপনি এখন Verified Teacher" : yes ? `${kinds} approve হয়েছে` : `${kinds} আবার দিতে হবে`,
        up ? "আপনার profile এখন সবাই খুঁজে পাবে। Profile সম্পূর্ণ রাখুন, বেশি request আসবে।" : yes ? "আপনার Trust Score-এ এটা যোগ হয়েছে।" : `কারণ: ${why}। Profile পাতা থেকে নতুন ছবি দিন।`, up ? { status: "verified" } : {});
      audit(c, "documents_reviewed", "verification_documents", docs[0].id, { user, approve: yes, kinds, count: docs.length, verified: up, note: why });
      recalcCompletion(c, user);
    }
    return { documents: done.length, verified };
  },
  /** A friendly list of what is still missing. Once in three days at most. */
  admin_nudge_teacher(c, a) {
    mustAdmin(c);
    const D = c.db;
    let sent = 0;
    for (const id of list(a._keys).slice(0, 200)) {
      const t = D.one(`${BOARD} WHERE t.user_id = ?`, id);
      if (!t || D.has("notifications", ["user_id = ? AND type = 'profile_todo' AND created_at > ?", id, ago(c, 3 * DAY)])) continue;
      const it = items(t, D.find("verification_documents", { user_id: id }), D.find("teacher_media", { teacher_id: id }));
      // One of the two ID documents is enough to be verified.
      const need = ITEMS.filter((k) => it[k] === "no" && !(k === "nid" && it.university_id !== "no") && !(k === "university_id" && it.nid !== "no") && k !== "media" && k !== "availability");
      if (!need.length) continue;
      notify(c, id, "profile_todo", "আর একটু হলেই profile সম্পূর্ণ", `বাকি আছে: ${names([...need])}। দিয়ে দিলে অভিভাবকরা আপনাকে সহজে খুঁজে পাবেন।`);
      sent++;
    }
    audit(c, "teachers_reminded", "teacher_profiles", null, { sent });
    return { sent };
  },
};
