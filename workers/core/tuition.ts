// Tuition posts, Smart Match, trial classes, "did it work out?" answers.
import type { Row } from "./db.ts";
import { createPayment, refund } from "./money.ts";
import { recalcStats } from "./teachers.ts";
import {
  type Ctx, DAY, H, ago, audit, bool, card, connected, dayMon, dayTime, fail, findContact, hasRole, int, isAdmin, later, left, list, mustAdmin, mustLogin, ne, noContact, notify, nt, phoneOf, reason, str,
  teacherId, ts, verifiedTeacher,
} from "./util.ts";

const DAYS = new Set(["sat", "sun", "mon", "tue", "wed", "thu", "fri"]);
const onlyTeacher = (c: Ctx, u: string) => hasRole(c, u, "teacher") && !hasRole(c, u, "student");
/** Fields a tuition post and a Smart Match request share. */
const need = (p: Row) => ({
  curriculum: str(p.curriculum), board: ne(p.board), level: str(p.level), group_stream: ne(p.group_stream), subjects: list(p.subjects), student_gender: ne(p.student_gender), mode: str(p.mode),
  district: ne(p.district), thana: ne(p.thana), days: list(p.days).every((d) => DAYS.has(d)) ? list(p.days) : fail("bad days"), time_slot: ne(p.time_slot), budget_min: int(p.budget_min), budget_max: int(p.budget_max),
  teacher_gender: ne(p.teacher_gender) ?? "any", preferred_institutions: list(p.preferred_institutions), min_experience: int(p.min_experience),
});

function alertTeachers(c: Ctx, p: Row) {
  const t = c.db.all(
    `SELECT t.user_id, t.subjects_offered, t.district, t.teaching_mode_offered FROM teacher_profiles t JOIN user_profiles u ON u.user_id = t.user_id AND u.user_status = 'active'
     WHERE t.verification_status IN ('verified', 'active') AND t.notify_teacher_needed AND (?1 = 'any' OR t.gender = ?1)`, p.teacher_gender);
  t.filter((x) => x.subjects_offered.some((s: string) => p.subjects.includes(s)) &&
      (p.mode === "online" || (x.district !== null && x.district === p.district) || (p.mode === "both" && ["online", "both"].includes(x.teaching_mode_offered))))
    .slice(0, 200)
    .forEach((x) => notify(c, x.user_id, "tuition_post", `নতুন Tuition Post — ${p.code}`, `${p.subjects.slice(0, 3).join(", ")} · ${p.district ?? "Online"} — আগ্রহ থাকলে Hand Raise করুন।`, { post_id: p.id, code: p.code }));
}

/** Decides a trial once both sides have answered. */
function settle(c: Ctx, b: Row): string {
  const s = b.student_says, t = b.teacher_says;
  let to: string;
  if (s === "problem" || t === "problem") to = "disputed";
  else if (s && t) to = s === t ? (s === "happened" ? "completed" : "no_show") : "disputed";
  else return b.status;
  c.db.update("trial_bookings", { status: to, completed_at: to === "completed" ? c.db.now : null }, { id: b.id });
  if (to === "completed") notify(c, b.student_id, "review", "Trial কেমন হলো? ⭐", "এক মিনিটে review দিন — অন্য অভিভাবকদের সঠিক teacher বেছে নিতে সাহায্য করবে।", { trial_id: b.id });
  recalcStats(c, b.teacher_id);
  return to;
}
export function trialTick(c: Ctx) {
  const D = c.db;
  D.update("trial_bookings", { status: "expired" }, ["status = 'requested' AND scheduled_at < ?", D.now]);
  for (const b of D.update("trial_bookings", { status: "awaiting_confirmation" }, ["status = 'accepted' AND ends_at < ?", D.now])) {
    notify(c, b.student_id, "trial", "ক্লাস হয়েছে? 🙋", `${b.subject}-এর Trial Class কেমন গেল — এক tap-এ জানান।`, { trial_id: b.id });
    notify(c, b.teacher_id, "trial", "ক্লাস হয়েছে? 🙋", `${b.subject}-এর Trial Class হয়েছে কিনা এক tap-এ জানান।`, { trial_id: b.id });
  }
  // 72 hours without a complaint counts as "it happened".
  for (const b of D.find("trial_bookings", ["status = 'awaiting_confirmation' AND ends_at < ? AND coalesce(student_says, 'happened') = 'happened' AND coalesce(teacher_says, 'happened') = 'happened'", ago(c, 72 * H)]))
    settle(c, D.update("trial_bookings", { student_says: "happened", teacher_says: "happened" }, { id: b.id })[0]);
}
export const expirePosts = (c: Ctx) => void c.db.update("tuition_posts", { status: "expired" }, ["status = 'open' AND expires_at < ?", c.db.now]);

/** Adds a tuition post for `owner`; a phone number or link in the note sends it to review first. */
export function createPost(c: Ctx, owner: string, p: any) {
  const note = nt(p.note), hit = findContact(note);
  if (!/^[a-z0-9_]{2,24}$/.test(p.level ?? "")) fail("bad level");
  const row = c.db.insert("tuition_posts", {
    author_id: owner, ...need(p), days_per_week: int(p.days_per_week), negotiable: bool(p.negotiable) ?? false, note, status: hit ? "pending_review" : "open", moderation_reason: hit && `contact detector: ${hit}`,
  })!;
  if (row.status === "open") alertTeachers(c, row);
  return { id: row.id, code: row.code, status: row.status, flagged: hit };
}

export const tuition: Record<string, (c: Ctx, a: any) => any> = {
  // ── Tuition posts ──
  create_tuition_post(c, a) {
    const me = mustLogin(c);
    if (onlyTeacher(c, me)) fail("teachers cannot post tuition needs", "TS403");
    if (c.db.count("tuition_posts", { author_id: me, status: ["open", "pending_review"] }) >= 5) fail("too many open posts", "TS429");
    return createPost(c, me, a._p ?? {});
  },
  list_tuition_posts(c, a) {
    const f = c.db.find("tuition_posts", ["status = 'open' AND expires_at > ?", c.db.now], "ORDER BY created_at DESC").filter(
      (p) =>
        (a._district == null || p.district === a._district || p.mode === "online") && (a._subject == null || p.subjects.includes(a._subject) || p.subjects.includes("All subjects")) &&
        (a._curriculum == null || p.curriculum === a._curriculum) && (a._mode == null || p.mode === a._mode || p.mode === "both"),
    );
    const from = Math.max(a._offset ?? 0, 0);
    return {
      total: f.length,
      items: f.slice(from, from + Math.min(Math.max(a._limit ?? 24, 1), 48)).map(({ author_id, status, moderation_reason, view_count, updated_at, expires_at, closed_at, ...p }) => ({
        ...p, author_tsc_id: c.db.val("SELECT tsc_id FROM student_profiles WHERE user_id = ?", author_id), i_raised: !!c.uid && c.db.has("tuition_hand_raises", { post_id: p.id, teacher_id: c.uid }),
      })),
    };
  },
  my_tuition_posts: (c) =>
    c.db.all("SELECT id, code, status, level, curriculum, subjects, mode, district, thana, budget_min, budget_max, negotiable, hand_raise_count, created_at, expires_at, moderation_reason FROM tuition_posts WHERE author_id = ? ORDER BY created_at DESC", c.uid)
      .map((p) => ({
        ...p,
        interested: c.db.all("SELECT teacher_id, created_at FROM tuition_hand_raises WHERE post_id = ? ORDER BY created_at DESC", p.id).map((h) => {
          const t = card(c, h.teacher_id);
          return { tsc_id: t.tsc_id, full_name: t.full_name, photo_url: t.photo_url, line: t.line, raised_at: h.created_at };
        }),
      })),
  close_tuition_post: (c, a) => void c.db.update("tuition_posts", { status: (a._filled ?? true) ? "filled" : "closed", closed_at: c.db.now }, { id: a._post, author_id: mustLogin(c), status: ["open", "pending_review"] }),
  raise_hand(c, a) {
    const me = mustLogin(c);
    if (!verifiedTeacher(c, me)) fail("only verified teachers can raise a hand", "TS403");
    const p = c.db.get("tuition_posts", { id: a._post, status: "open" }) ?? fail("post not open", "TS404");
    if (!c.db.insert("tuition_hand_raises", { post_id: p.id, teacher_id: me }, true)) return p.hand_raise_count;
    c.db.update("tuition_posts", { hand_raise_count: p.hand_raise_count + 1 }, { id: p.id });
    notify(c, p.author_id, "hand_raise", "একজন Teacher আগ্রহী 🙋", `আপনার Tuition Post ${p.code}-এ একজন verified teacher আগ্রহ দেখিয়েছেন। Profile দেখে যোগাযোগ করুন।`, { post_id: p.id });
    return p.hand_raise_count + 1;
  },
  admin_list_posts(c, a) {
    if (!isAdmin(c)) return null;
    return c.db.all(
      `SELECT p.id, p.code, p.status, p.curriculum, p.level, p.subjects, p.mode, p.district, p.thana, p.budget_min, p.budget_max, p.note, p.moderation_reason, p.hand_raise_count, p.created_at, p.expires_at, au.email, p.author_id
       FROM tuition_posts p JOIN auth_users au ON au.id = p.author_id WHERE ?1 = 'all' OR p.status = ?1 ORDER BY p.created_at DESC LIMIT ?2`, a._status ?? "pending_review", Math.min(a._limit ?? 50, 200),
    ).map(({ author_id, ...p }) => ({ ...p, author: card(c, author_id) }));
  },
  admin_set_post_note(c, a) {
    mustAdmin(c);
    if (findContact(a._note)) fail("note still contains contact details", "TS422");
    c.db.update("tuition_posts", { note: nt(a._note) }, { id: a._post });
    audit(c, "post_note_edited", "tuition_posts", a._post);
  },
  admin_remove_post(c, a) {
    mustAdmin(c);
    const p = c.db.update("tuition_posts", { status: "rejected", moderation_reason: str(a._reason) }, { id: a._post, status: "open" })[0] ?? fail("post is not live");
    notify(c, p.author_id, "tuition_post", "Tuition Post সরানো হয়েছে", a._reason == null ? "" : `কারণ: ${a._reason}`, { post_id: p.id });
    audit(c, "post_removed", "tuition_posts", p.id, { reason: str(a._reason) });
  },

  // ── Smart Match ──
  create_smart_match(c, a) {
    const me = mustLogin(c), p = a._p ?? {};
    if (onlyTeacher(c, me)) fail("teachers cannot request smart match", "TS403");
    noContact(p.note, p.trial_topic);
    const m = c.db.insert("smart_match_requests", {
      requester_id: me, ...need(p), negotiable: bool(p.negotiable) ?? true, goals: list(p.goals), learning_styles: list(p.learning_styles), teacher_qualities: list(p.teacher_qualities), trial_topic: nt(p.trial_topic), note: nt(p.note),
    })!;
    const pay = createPayment(c, "smart_match", "smart_match_requests", m.id, a._voucher);
    c.db.update("smart_match_requests", { payment_request_id: pay.id, status: pay.amount_bdt === 0 ? "payment_review" : "awaiting_payment" }, { id: m.id });
    return { id: m.id, code: m.code, payment_request_id: pay.id, amount_bdt: pay.amount_bdt };
  },
  renew_match_payment(c, a) {
    const m = c.db.get("smart_match_requests", { id: a._match, requester_id: mustLogin(c), status: "awaiting_payment" }) ?? fail("nothing to renew");
    if (m.payment_request_id && c.db.has("payment_requests", { id: m.payment_request_id, status: "pending" })) return m.payment_request_id;
    const pay = createPayment(c, "smart_match", "smart_match_requests", m.id);
    c.db.update("smart_match_requests", { payment_request_id: pay.id }, { id: m.id });
    return pay.id;
  },
  my_matches: (c) =>
    c.db.all("SELECT m.id, m.code, m.status, m.level, m.curriculum, m.subjects, m.district, m.created_at, m.assigned_at, m.payment_request_id, p.status AS payment_status, m.teacher_1, m.teacher_2 FROM smart_match_requests m LEFT JOIN payment_requests p ON p.id = m.payment_request_id WHERE m.requester_id = ? ORDER BY m.created_at DESC", c.uid)
      .map(({ teacher_1, teacher_2, ...m }) => {
        const t = teacher_2 ?? teacher_1;
        return { ...m, replacement_used: teacher_2 !== null, teacher: t && card(c, t), teacher_phone: ["proposed", "completed"].includes(m.status) ? phoneOf(c, t) : null };
      }),
  teacher_matches: (c) =>
    c.db.all("SELECT id, code, status, level, curriculum, subjects, mode, district, thana, days, time_slot, budget_min, budget_max, goals, learning_styles, trial_topic, note, assigned_at, requester_id FROM smart_match_requests WHERE coalesce(teacher_2, teacher_1) = ? ORDER BY assigned_at DESC", c.uid)
      .map(({ requester_id, ...m }) => ({ ...m, student: card(c, requester_id), phone: ["proposed", "completed"].includes(m.status) ? phoneOf(c, requester_id) : null })),
  request_match_replacement(c, a) {
    const m = c.db.get("smart_match_requests", { id: a._match, requester_id: mustLogin(c) });
    if (m?.status !== "proposed") fail("not possible now");
    if (m!.teacher_2) fail("replacement already used", "TS429");
    noContact(a._reason);
    c.db.update("smart_match_requests", { status: "replacement_requested", replacement_reason: left(a._reason, 200) }, { id: m!.id });
  },
  complete_match: (c, a) => void c.db.update("smart_match_requests", { status: "completed" }, { id: a._match, requester_id: mustLogin(c), status: "proposed" }),
  admin_list_matches(c, a) {
    if (!isAdmin(c)) return null;
    return c.db.all(
      `SELECT m.*, m.mode AS mode_text, au.email FROM smart_match_requests m JOIN auth_users au ON au.id = m.requester_id
       WHERE (?1 = 'open' AND m.status IN ('searching', 'replacement_requested', 'payment_review')) OR ?1 = 'all' OR m.status = ?1 ORDER BY m.created_at`, a._status ?? "open",
    ).map((m) => ({ ...m, requester: card(c, m.requester_id), t1: m.teacher_1 && card(c, m.teacher_1), t2: m.teacher_2 && card(c, m.teacher_2) }));
  },
  admin_assign_match(c, a) {
    mustAdmin(c);
    const m = c.db.get("smart_match_requests", { id: a._match });
    if (!m || !["searching", "replacement_requested"].includes(m.status)) fail("match is not waiting for a teacher");
    const t = teacherId(c, a._teacher_tsc, true) ?? fail("verified teacher not found");
    if (m!.status !== "searching" && t === m!.teacher_1) fail("pick a different teacher for the replacement");
    c.db.update("smart_match_requests", { [m!.status === "searching" ? "teacher_1" : "teacher_2"]: t, status: "proposed", assigned_at: c.db.now, admin_note: str(a._note) ?? m!.admin_note }, { id: m!.id });
    notify(c, m!.requester_id, "smart_match", "আপনার Smart Match Teacher তৈরি 🎉", "TSC আপনার জন্য একজন dedicated teacher বেছে দিয়েছে। নম্বর দেখে আজই যোগাযোগ করুন।", { match_id: m!.id });
    notify(c, t, "smart_match", "Smart Match — নতুন student", "TSC আপনাকে একজন student-এর জন্য recommend করেছে। Dashboard-এ বিস্তারিত ও নম্বর দেখুন।", { match_id: m!.id });
    audit(c, "match_assigned", "smart_match_requests", m!.id, { teacher: a._teacher_tsc });
  },
  admin_unfulfill_match(c, a) {
    mustAdmin(c);
    const m = c.db.update("smart_match_requests", { status: "unfulfilled", admin_note: str(a._note) ?? undefined }, { id: a._match, status: ["searching", "replacement_requested"], teacher_1: null })[0] ??
      fail("only matches with no teacher proposed can be refunded");
    refund(c, m.payment_request_id);
    notify(c, m.requester_id, "smart_match", "দুঃখিত — এবার মানানসই teacher পাইনি", "আপনার Smart Match-এর পুরো টাকা ফেরত দেওয়া হবে। চাইলে Tuition Post দিন বা Teacher খুঁজুন।", { match_id: m.id });
    audit(c, "match_unfulfilled", "smart_match_requests", m.id, { note: str(a._note) });
  },

  // ── Trial classes ──
  request_trial(c, a) {
    const me = mustLogin(c), p = a._p ?? {}, D = c.db, at = ts(p.scheduled_at);
    if (onlyTeacher(c, me)) fail("teachers cannot book trials", "TS403");
    const t = teacherId(c, a._teacher_tsc, true) ?? fail("teacher not found", "TS404");
    if (!connected(c, me, t)) fail("unlock the teacher first", "TS409");
    if (!at || at < later(c, 2 * H) || at > later(c, 30 * DAY)) fail("pick a time between 2 hours and 30 days from now", "TS422");
    noContact(p.note, p.topic);
    if (D.has("trial_bookings", { student_id: me, teacher_id: t, status: ["requested", "accepted", "awaiting_confirmation"] })) fail("you already have an open trial with this teacher", "TS429");
    const min = int(p.duration_min) ?? 60;
    const b = D.insert("trial_bookings", {
      student_id: me, teacher_id: t, subject: str(p.subject), level: ne(p.level), topic: nt(p.topic), mode: str(p.mode), scheduled_at: at, duration_min: min, ends_at: new Date(Date.parse(at!) + min * 6e4).toISOString(), note: nt(p.note),
    })!;
    notify(c, t, "trial", "নতুন Trial Class request 📅", `${b.subject} — ${dayTime(at!)}। Accept বা Reject করুন।`, { trial_id: b.id });
    return { id: b.id, code: b.code };
  },
  respond_trial(c, a) {
    const b = c.db.update("trial_bookings", { status: a._accept ? "accepted" : "rejected", reject_reason: a._accept ? null : left(a._reason, 200) }, ["id = ? AND teacher_id = ? AND status = 'requested' AND scheduled_at > ?", a._trial, mustLogin(c), c.db.now])[0] ?? fail("not possible now");
    notify(c, b.student_id, "trial", a._accept ? "Trial Class নিশ্চিত ✅" : "Trial Class হচ্ছে না",
      a._accept ? `${b.subject} — ${dayTime(b.scheduled_at)}। সময়মতো তৈরি থাকুন।` : `${reason(a._reason)}অন্য সময় চেয়ে আবার request করতে পারেন।`, { trial_id: b.id });
  },
  cancel_trial(c, a) {
    const me = mustLogin(c);
    const b = c.db.update("trial_bookings", { status: "cancelled", cancelled_by: me, reject_reason: left(a._reason, 200) }, ["id = ? AND (student_id = ? OR teacher_id = ?) AND status IN ('requested', 'accepted') AND scheduled_at > ?", a._trial, me, me, c.db.now])[0] ?? fail("not possible now");
    notify(c, me === b.student_id ? b.teacher_id : b.student_id, "trial", "Trial Class বাতিল হয়েছে", `${b.subject} (${dayMon(b.scheduled_at)}) বাতিল করা হয়েছে।${a._reason == null ? "" : ` কারণ: ${a._reason}`}`, { trial_id: b.id });
  },
  confirm_trial(c, a) {
    const me = mustLogin(c), D = c.db;
    if (!["happened", "no_show", "problem"].includes(a._answer)) fail("bad answer");
    noContact(a._note);
    const b = D.get("trial_bookings", { id: a._trial });
    if (!b || (b.student_id !== me && b.teacher_id !== me) || b.status !== "awaiting_confirmation") fail("not possible now");
    const mine = me === b!.student_id ? "student_says" : "teacher_says";
    if (b![mine]) fail("already answered");
    return settle(c, D.update("trial_bookings", { [mine]: a._answer, problem_note: left(a._note, 300) ?? b!.problem_note }, { id: b!.id })[0]);
  },
  my_trials: (c) =>
    c.db.all("SELECT id, code, status, subject, level, topic, mode, scheduled_at, duration_min, note, reject_reason, student_id, teacher_id, student_says, teacher_says FROM trial_bookings WHERE student_id = ?1 OR teacher_id = ?1 ORDER BY scheduled_at DESC", c.uid)
      .map(({ student_id, teacher_id, student_says, teacher_says, ...b }) => {
        const s = student_id === c.uid;
        return { ...b, my_role: s ? "student" : "teacher", my_answer: s ? student_says : teacher_says, person: card(c, s ? teacher_id : student_id), reviewed: c.db.has("reviews", { trial_id: b.id }) };
      }),
  admin_list_trials(c, a) {
    if (!isAdmin(c)) return null;
    return c.db.all("SELECT *, mode AS mode_text FROM trial_bookings WHERE ?1 = 'all' OR status = ?1 ORDER BY scheduled_at DESC LIMIT 200", a._status ?? "disputed").map((b) => ({ ...b, student: card(c, b.student_id), teacher: card(c, b.teacher_id) }));
  },
  admin_resolve_trial(c, a) {
    mustAdmin(c);
    if (!["completed", "no_show", "cancelled"].includes(a._status)) fail("bad status");
    const b = c.db.update("trial_bookings", { status: a._status, admin_note: str(a._note), completed_at: a._status === "completed" ? c.db.now : null }, { id: a._trial })[0] ?? fail("trial not found");
    recalcStats(c, b.teacher_id);
    audit(c, "trial_resolved", "trial_bookings", b.id, { status: a._status, note: str(a._note) });
  },

  // ── Did the match work out? ──
  answer_outcome(c, a) {
    const me = mustLogin(c), D = c.db, isT = hasRole(c, me, "teacher");
    if (!["matched", "talking", "not_matched"].includes(a._answer)) fail("bad answer");
    const other = teacherId(c, a._other_tsc) ?? D.val<string>("SELECT user_id FROM student_profiles WHERE tsc_id = upper(?)", str(a._other_tsc)) ?? fail("not found", "TS404");
    const [s, t] = isT ? [other, me] : [me, other];
    if (!connected(c, s, t)) fail("not connected", "TS403");
    D.insert("match_outcomes", { student_id: s, teacher_id: t }, true);
    const o = D.update("match_outcomes", { [isT ? "teacher_answer" : "student_answer"]: a._answer }, { student_id: s, teacher_id: t })[0];
    const x = o.student_answer, y = o.teacher_answer;
    const final = !x || !y || x === "talking" || y === "talking" ? "open" : x === y ? x : "disputed";
    if (o.admin_note === null) D.update("match_outcomes", { final_status: final }, { id: o.id }); // an admin decision stands
    recalcStats(c, t);
    return final;
  },
  pending_outcomes(c) {
    const me = mustLogin(c), D = c.db, role = hasRole(c, me, "teacher") ? "teacher" : "student";
    const pairs = new Map<string, string>();
    const add = (other: string | null, since: string | null) => {
      if (other && since && since < ago(c, 2 * DAY) && !(pairs.get(other)! <= since)) pairs.set(other, since);
    };
    for (const u of D.all("SELECT requester_id, target_id, responded_at FROM contact_unlocks WHERE status = 'accepted' AND (requester_id = ?1 OR target_id = ?1)", me)) add(u.requester_id === me ? u.target_id : u.requester_id, u.responded_at);
    for (const m of D.all("SELECT requester_id, coalesce(teacher_2, teacher_1) t, assigned_at FROM smart_match_requests WHERE status IN ('proposed', 'completed') AND (requester_id = ?1 OR coalesce(teacher_2, teacher_1) = ?1)", me)) add(m.requester_id === me ? m.t : m.requester_id, m.assigned_at);
    return [...pairs.keys()].sort().filter((other) => {
      const o = D.get("match_outcomes", role === "student" ? { student_id: me, teacher_id: other } : { teacher_id: me, student_id: other });
      const ans = o?.[`${role}_answer`];
      return !o || !ans || (ans === "talking" && o.updated_at < ago(c, 7 * DAY));
    }).map((other) => ({ person: card(c, other), my_role: role }));
  },
  admin_list_outcomes(c, a) {
    if (!isAdmin(c)) return null;
    return c.db.find("match_outcomes", ["?1 = 'all' OR final_status = ?1", a._status ?? "disputed"], "ORDER BY updated_at DESC LIMIT 200").map((o) => ({ ...o, student: card(c, o.student_id), teacher: card(c, o.teacher_id) }));
  },
  admin_resolve_outcome(c, a) {
    mustAdmin(c);
    if (!["matched", "not_matched"].includes(a._final)) fail("bad status");
    // A note is always stored: it marks the decision as the admin's, so later answers cannot overturn it.
    const o = c.db.update("match_outcomes", { final_status: a._final, admin_note: str(a._note) ?? "" }, { id: a._id })[0] ?? fail("not found");
    recalcStats(c, o.teacher_id);
    audit(c, "outcome_resolved", "match_outcomes", o.id, { final: a._final, note: str(a._note) });
  },
};
export { alertTeachers };
