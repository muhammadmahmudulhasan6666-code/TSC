// Recorded courses: a verified teacher makes lessons, an admin opens them, students buy once and keep them.
// Paid videos stay in the private bucket and play only for a buyer; the free sample may be a YouTube video.
import { ownFile } from "./account.ts";
import { tellAdmins } from "./control.ts";
import type { Row } from "./db.ts";
import { newPayment, refund } from "./money.ts";
import { type Ctx, DAY, ago, audit, card, fail, int, isAdmin, left, mustAdmin, mustLogin, notify, nt, round, setting, str, tscIdOf, verifiedTeacher, words, noContact } from "./util.ts";

/** Days a buyer may change their mind, and the part of the course they may have opened by then. */
const BACK_DAYS = 3, BACK_PART = 0.2;
/** The free plan of the file store ends at 10 GB. */
const ROOM = 9 * 2 ** 30, ONE = 600 * 2 ** 20;
const LIVE = ["live", "closed"]; // a closed course takes no new students; the old ones keep it
const youtube = (v: any) => String(v ?? "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)?.[1] ?? fail("not a YouTube link", "TS422");
const pct = (c: Ctx) => Number(setting(c, "mynotes")?.seller_share_pct ?? 70);
const lessons = (c: Ctx, id: string, all = false): Row[] => c.db.all(`SELECT * FROM course_lessons WHERE course_id = ? ${all ? "" : "AND status = 'live'"} ORDER BY sort, created_at`, id);
const mine = (c: Ctx, id: any): Row => c.db.get("courses", { id: str(id), teacher_id: mustLogin(c) }) ?? fail("not yours", "TS403");
const bought = (c: Ctx, course: string) => (c.uid ? c.db.get("course_buys", { course_id: course, buyer_id: c.uid, status: "active" }) : null);
const opened = (c: Ctx, course: string, user: string) => c.db.val<number>("SELECT count(*) FROM course_seen s JOIN course_lessons l ON l.id = s.lesson_id WHERE l.course_id = ? AND s.user_id = ? AND NOT l.free", course, user)!;
const canRefund = (c: Ctx, b: Row) => b.status === "active" && b.price_bdt > 0 && !b.share_at && b.paid_at > ago(c, BACK_DAYS * DAY) && opened(c, b.course_id, b.buyer_id) <= Math.ceil(lessons(c, b.course_id).filter((l) => !l.free).length * BACK_PART);
const fields = (p: Row) => {
  const price = int(p.price_bdt) ?? fail("price needed", "TS422"), row = { title: left(nt(p.title), 120), about: left(nt(p.about), 3000), goals_text: left(nt(p.goals_text), 1500), subject: str(p.subject), level: left(nt(p.level), 60), price_bdt: Math.round(price / 10) * 10 };
  if (!row.title || !row.about || !row.subject || !row.level) fail("title, description, subject and class needed", "TS422");
  if (price !== 0 && (price < 100 || price > 5000)) fail("price must be 0 or 100 to 5000", "TS422");
  noContact(words(row.title, row.about, row.goals_text));
  return row;
};
const head = (c: Ctx, x: Row) => {
  const l = lessons(c, x.id), t = card(c, x.teacher_id);
  return {
    id: x.id, code: x.code, title: x.title, subject: x.subject, level: x.level, price_bdt: x.price_bdt, rating: x.rating, reviews: c.db.count("course_reviews", { course_id: x.id }), students: x.sales,
    lessons: l.length, seconds: l.reduce((n, v) => n + (v.seconds ?? 0), 0), free: l.filter((v) => v.free).length, teacher: { name: t.full_name, tsc_id: t.tsc_id, photo_url: t.photo_url ?? t.profile_photo_url ?? null, university: t.university ?? t.university_name ?? null },
  };
};
/** What a lesson row shows to someone who may not open it: everything but the file. */
const row = (l: Row, open: boolean) => ({ id: l.id, module: l.module, title: l.title, kind: l.kind, seconds: l.seconds, free: !!l.free, open, video_id: open ? l.video_id : null });

/** For the teacher and the admin: what state it is in and what waits, without the file's place. */
const inside = (l: Row) => {
  const { file_key: file, ...rest } = l.changes ?? {};
  return { status: l.status, note: l.note, changes: l.changes ? { ...rest, ...(file ? { new_file: true } : {}) } : null };
};

export function coursePaid(c: Ctx, p: Row, ok: boolean, no: boolean) {
  const D = c.db, b = D.get("course_buys", { id: p.ref_id })!, x = D.get("courses", { id: b.course_id })!;
  if (ok) {
    D.update("course_buys", { status: "active", paid_at: D.now }, { id: b.id });
    D.update("courses", { sales: x.sales + 1 }, { id: x.id });
    notify(c, b.buyer_id, "course", "Course খুলে গেছে", `${x.title}: এখনই প্রথম lesson শুরু করুন।`, { link: `/courses/${x.code}` });
    notify(c, x.teacher_id, "course", "নতুন student ভর্তি হয়েছে", `${x.title}। আপনার ৳${b.teacher_bdt} ${BACK_DAYS} দিন পর balance-এ যোগ হবে।`, { link: "/dashboard/teaching" });
  } else D.update("course_buys", { status: no ? "awaiting_payment" : "refunded" }, { id: b.id });
}

/** After the days to change one's mind, the teacher's share goes to the same balance as sold notes. */
export function courseTick(c: Ctx) {
  const D = c.db;
  for (const b of D.all("SELECT b.*, x.teacher_id, x.code, x.title FROM course_buys b JOIN courses x ON x.id = b.course_id WHERE b.status = 'active' AND b.share_at IS NULL AND b.price_bdt > 0 AND b.paid_at < ?", ago(c, BACK_DAYS * DAY))) {
    D.update("course_buys", { share_at: D.now }, { id: b.id });
    D.insert("note_ledger", { seller_id: b.teacher_id, entry_type: "sale", amount_bdt: b.teacher_bdt, note: b.code });
    notify(c, b.teacher_id, "course", `আপনার balance-এ +৳${b.teacher_bdt}`, b.title, { link: "/dashboard/selling" });
  }
}

export const courses: Record<string, (c: Ctx, a: any) => any> = {
  list_courses(c, a) {
    const q = String(a._q ?? "").trim().toLowerCase(), subject = str(a._subject), teacher = str(a._teacher)?.toUpperCase();
    return c.db.all("SELECT * FROM courses WHERE status = 'live' ORDER BY sales DESC, live_at DESC LIMIT 300").filter((x) => !subject || x.subject === subject).map((x) => head(c, x))
      .filter((x) => (!q || words(x.title, x.level, x.subject, x.teacher.name, x.code).toLowerCase().includes(q)) && (!teacher || x.teacher.tsc_id === teacher)).slice(0, 60);
  },
  get_course(c, a) {
    const D = c.db, x = D.get("courses", { code: String(a._code ?? "").toUpperCase() }), own = !!c.uid && (x?.teacher_id === c.uid || isAdmin(c));
    if (!x) return null;
    const b = c.uid ? D.get("course_buys", { course_id: x.id, buyer_id: c.uid }) : null, open = own || b?.status === "active";
    if (x.status !== "live" && !open) return null;
    const list = lessons(c, x.id, own), seen = new Map(c.uid ? D.all("SELECT s.* FROM course_seen s JOIN course_lessons l ON l.id = s.lesson_id WHERE l.course_id = ? AND s.user_id = ?", x.id, c.uid).map((s) => [s.lesson_id, s]) : []);
    return {
      ...head(c, x), about: x.about, goals: String(x.goals_text ?? "").split("\n").map((s) => s.trim()).filter(Boolean), status: x.status, own, back_days: BACK_DAYS,
      buy: b && { id: b.id, status: b.status, payment_request_id: b.payment_request_id, can_refund: canRefund(c, b), paid_at: b.paid_at },
      items: list.map((l) => ({ ...row(l, open || !!l.free), done: !!seen.get(l.id)?.done, at: seen.get(l.id)?.seconds ?? 0 })),
      comments: D.all("SELECT r.*, s.full_name FROM course_reviews r LEFT JOIN student_profiles s ON s.user_id = r.user_id WHERE r.course_id = ? ORDER BY r.created_at DESC LIMIT 30", x.id).map((r) => ({ name: String(r.full_name ?? "TSC").split(" ")[0], rating: r.rating, comment: r.comment, mine: r.user_id === c.uid })),
    };
  },
  course_buy(c, a) {
    const me = mustLogin(c), D = c.db, x = D.get("courses", { id: str(a._id), status: "live" }) ?? fail("course not open", "TS404");
    if (x.teacher_id === me) fail("your own course", "TS409");
    let b = D.get("course_buys", { course_id: x.id, buyer_id: me });
    if (b?.status === "active") return { status: "active" };
    if (b?.payment_request_id && D.has("payment_requests", { id: b.payment_request_id, status: "pending" })) return { payment_request_id: b.payment_request_id };
    const price = x.price_bdt as number, share = pct(c), terms = { price_bdt: price, share_pct: share, teacher_bdt: round((price * share) / 100), payment_request_id: null, status: "awaiting_payment", paid_at: null, share_at: null };
    b = b ? D.update("course_buys", terms, { id: b.id })[0] : D.insert("course_buys", { id: crypto.randomUUID(), course_id: x.id, buyer_id: me, created_at: D.now, ...terms })!;
    if (!price) {
      coursePaid(c, { ref_id: b.id }, true, false);
      return { status: "active" };
    }
    const v = a._voucher ? D.get("vouchers", ["id = ? AND user_id = ? AND redeemed_at IS NULL AND (expires_at IS NULL OR expires_at > ?)", a._voucher, me, D.now]) : null, off = v ? Math.min(v.amount_bdt, price) : 0;
    const pay = newPayment(c, { service_code: "course", ref_table: "course_buys", ref_id: b.id, list_price_bdt: price, discount_bdt: off, amount_bdt: price - off, voucher_id: off ? v!.id : null });
    D.update("course_buys", { payment_request_id: pay.id }, { id: b.id });
    return { payment_request_id: pay.id };
  },
  /** Opens a lesson: says what to play and whose name floats over it. */
  course_open(c, a) {
    const D = c.db, l = D.get("course_lessons", { id: str(a._lesson) }) ?? fail("no such lesson", "TS404"), x = D.get("courses", { id: l.course_id })!, me = mustLogin(c), own = x.teacher_id === me || isAdmin(c);
    if (!own && (l.status !== "live" || !LIVE.includes(x.status) || (!l.free && !bought(c, x.id)))) fail("buyers only", "TS403");
    const s = D.get("course_seen", { user_id: me, lesson_id: l.id });
    if (!s && !own) D.insert("course_seen", { user_id: me, lesson_id: l.id, seconds: 0, done: 0, at: D.now });
    return { ...row(l, true), at: s?.seconds ?? 0, done: !!s?.done, stamp: tscIdOf(c, me) ?? "TSC" };
  },
  /** For the file route: the key, only for someone who may open the lesson now. */
  course_file(c, a) {
    let l = c.db.get("course_lessons", { id: str(a._lesson) });
    const x = l && c.db.get("courses", { id: l.course_id });
    if (!l || !c.uid || !x) return null;
    if (x.teacher_id !== c.uid && !isAdmin(c) && (l.status !== "live" || !LIVE.includes(x.status) || (!l.free && !bought(c, x.id)))) return null;
    // The teacher and the admin can look at the version that waits.
    if (a._next === true && l.changes && (x.teacher_id === c.uid || isAdmin(c))) l = { ...l, ...l.changes } as Row;
    if (!l.file_key) return null;
    return { key: l.file_key, kind: l.kind, code: x.code, title: l.title, tsc_id: tscIdOf(c, c.uid), email: l.kind === "pdf" ? c.db.val("SELECT email FROM auth_users WHERE id = ?", c.uid) : null };
  },
  course_progress(c, a) {
    const s = c.db.get("course_seen", { user_id: mustLogin(c), lesson_id: str(a._lesson) });
    if (!s) return false;
    c.db.update("course_seen", { seconds: Math.max(0, int(a._seconds) ?? 0), done: s.done || a._done === true ? 1 : 0, at: c.db.now }, { user_id: c.uid, lesson_id: s.lesson_id });
    return true;
  },
  course_refund(c, a) {
    const D = c.db, b = D.get("course_buys", { id: str(a._id), buyer_id: mustLogin(c) }) ?? fail("not yours", "TS403"), x = D.get("courses", { id: b.course_id })!;
    if (!canRefund(c, b)) fail("the time to return this course is over", "TS409");
    D.update("course_buys", { status: "refunded" }, { id: b.id });
    D.update("courses", { sales: Math.max(0, x.sales - 1) }, { id: x.id });
    refund(c, b.payment_request_id);
    notify(c, b.buyer_id, "refund", "Course ফেরত নেওয়া হয়েছে", "আপনার দেওয়া পুরো টাকা একই bKash নম্বরে ফেরত যাবে।", { link: "/dashboard/payments" });
    tellAdmins(c, "Course-এর টাকা ফেরত দিতে হবে", x.title, "/admin/payments", true);
    return true;
  },
  course_review(c, a) {
    const D = c.db, x = D.get("courses", { id: str(a._id) }) ?? fail("no such course", "TS404"), me = mustLogin(c), n = int(a._rating);
    if (!bought(c, x.id)) fail("buyers only", "TS403");
    if (!n || n < 1 || n > 5) fail("1 to 5 stars", "TS422");
    noContact(a._comment);
    D.del("course_reviews", { course_id: x.id, user_id: me });
    D.insert("course_reviews", { course_id: x.id, user_id: me, rating: n, comment: left(nt(a._comment), 600), created_at: D.now });
    D.update("courses", { rating: round(D.val<number>("SELECT avg(rating) FROM course_reviews WHERE course_id = ?", x.id)!, 1) }, { id: x.id });
    return true;
  },
  /** Bought courses with the last 30 days: the report a guardian can be sent. */
  my_courses(c) {
    const D = c.db, me = mustLogin(c);
    return D.all("SELECT b.status, b.payment_request_id, x.* FROM course_buys b JOIN courses x ON x.id = b.course_id WHERE b.buyer_id = ? AND b.status IN ('active', 'awaiting_payment') ORDER BY b.created_at DESC", me).map((x) => {
      const status = D.val("SELECT status FROM course_buys WHERE course_id = ? AND buyer_id = ?", x.id, me), l = lessons(c, x.id), seen = new Map(D.all("SELECT * FROM course_seen WHERE user_id = ? AND done = 1", me).map((s) => [s.lesson_id, s])), since = ago(c, 30 * DAY), done = l.filter((v) => seen.has(v.id));
      return { ...head(c, x), status, payment_request_id: x.payment_request_id, done: done.length, month: { lessons: done.filter((v) => seen.get(v.id)!.at > since).length, seconds: done.filter((v) => seen.get(v.id)!.at > since).reduce((n, v) => n + (v.seconds ?? 0), 0) } };
    });
  },

  // ── The teacher's side ──
  teach_courses(c) {
    const D = c.db, me = mustLogin(c);
    return {
      verified: verifiedTeacher(c, me), share_pct: pct(c),
      courses: D.all("SELECT * FROM courses WHERE teacher_id = ? ORDER BY created_at DESC", me).map((x) => ({
        ...head(c, x), about: x.about, goals_text: x.goals_text, status: x.status, note: x.note, changes: x.changes,
        waiting: D.val("SELECT coalesce(sum(teacher_bdt), 0) FROM course_buys WHERE course_id = ? AND status = 'active' AND share_at IS NULL", x.id), earned: D.val("SELECT coalesce(sum(teacher_bdt), 0) FROM course_buys WHERE course_id = ? AND share_at IS NOT NULL", x.id),
        items: lessons(c, x.id, true).map((l) => ({ ...row(l, true), ...inside(l) })),
      })),
    };
  },
  /** A live course keeps showing its old text until an admin has read the new one. */
  course_save(c, a) {
    const me = mustLogin(c), D = c.db, p = a._p ?? {}, f = fields(p);
    if (!verifiedTeacher(c, me)) fail("verified teachers only", "TS403");
    if (!p.id) {
      if (D.count("courses", { teacher_id: me }) >= 30) fail("enough courses", "TS429");
      return D.insert("courses", { id: crypto.randomUUID(), code: `C${D.next("course_code_seq")}`, teacher_id: me, ...f, status: "draft", note: null, changes: null, sales: 0, rating: null, created_at: D.now, live_at: null })!.id;
    }
    const x = mine(c, p.id);
    if (!LIVE.includes(x.status)) D.update("courses", f, { id: x.id });
    else {
      const changes = Object.fromEntries(Object.entries(f).filter(([k, v]) => v !== x[k]));
      D.update("courses", { changes: Object.keys(changes).length ? changes : null }, { id: x.id });
      if (Object.keys(changes).length) tellAdmins(c, "Course-এর পরিবর্তন দেখতে হবে", x.title, "/admin/courses");
    }
    return x.id;
  },
  lesson_save(c, a) {
    const p = a._p ?? {}, x = mine(c, p.course_id), D = c.db, title = left(nt(p.title), 140), module = left(nt(p.module), 100), kind = String(p.kind);
    if (!title || !module || !["video", "youtube", "pdf"].includes(kind)) fail("chapter, title and type needed", "TS422");
    noContact(words(title, module));
    const free = p.free === true, old = p.id ? (D.get("course_lessons", { id: str(p.id), course_id: x.id }) ?? fail("no such lesson", "TS404")) : null;
    if (kind === "youtube" && !free) fail("a YouTube video can only be a free lesson", "TS409");
    const file = kind === "youtube" ? null : (str(p.file_key) || (old?.kind === kind ? old!.file_key : null));
    if (kind !== "youtube" && !file) fail("add the file", "TS422");
    if (file && file !== old?.file_key) ownFile(c, file, kind === "pdf" ? "note" : "course");
    const v = { module, title, kind, free: free ? 1 : 0, video_id: kind === "youtube" ? (str(p.link) ? youtube(p.link) : (old?.video_id ?? fail("not a YouTube link", "TS422"))) : null, file_key: file, seconds: Math.max(0, Math.min(int(p.seconds) ?? old?.seconds ?? 0, 36000)) || null, status: "pending", note: null };
    if (old) {
      // A live lesson keeps playing for the students who have it; only the new version waits.
      if (old.status === "live") {
        const { status: _s, note: _n, ...next } = v, changes = Object.fromEntries(Object.entries(next).filter(([k, x]) => x !== old[k]));
        D.update("course_lessons", { changes: Object.keys(changes).length ? changes : null }, { id: old.id });
        if (!Object.keys(changes).length) return x.id;
      } else D.update("course_lessons", v, { id: old.id });
    } else {
      if (D.count("course_lessons", { course_id: x.id }) >= 200) fail("200 lessons at most", "TS429");
      D.insert("course_lessons", { id: crypto.randomUUID(), course_id: x.id, sort: (D.val<number>("SELECT max(sort) FROM course_lessons WHERE course_id = ?", x.id) ?? 0) + 1, changes: null, created_at: D.now, ...v });
    }
    if (LIVE.includes(x.status)) tellAdmins(c, "Course-এ নতুন lesson দেখতে হবে", x.title, "/admin/courses");
    return x.id;
  },
  lesson_move(c, a) {
    const D = c.db, l = D.get("course_lessons", { id: str(a._id) }) ?? fail("no such lesson", "TS404"), list = (mine(c, l.course_id), lessons(c, l.course_id, true)), i = list.findIndex((v) => v.id === l.id), j = i + (a._up ? -1 : 1);
    if (!list[j]) return false;
    [list[i], list[j]] = [list[j], list[i]];
    list.forEach((v, k) => v.sort !== k + 1 && D.update("course_lessons", { sort: k + 1 }, { id: v.id }));
    return true;
  },
  lesson_remove(c, a) {
    const D = c.db, l = D.get("course_lessons", { id: str(a._id) }) ?? fail("no such lesson", "TS404"), x = mine(c, l.course_id);
    if (l.status === "live" && D.has("course_buys", { course_id: x.id, status: "active" })) fail("students have paid for this lesson", "TS409");
    D.del("course_seen", { lesson_id: l.id });
    return D.del("course_lessons", { id: l.id }) > 0;
  },
  course_submit(c, a) {
    const x = mine(c, a._id), l = lessons(c, x.id, true);
    if (a._close === true || a._close === false) {
      if (!LIVE.includes(x.status)) fail("not live", "TS409");
      return c.db.update("courses", { status: a._close ? "closed" : "live" }, { id: x.id })[0].status;
    }
    if (!["draft", "rejected"].includes(x.status)) fail("already sent", "TS409");
    if (l.length < 3 || !l.some((v) => v.free)) fail("at least 3 lessons, one of them free", "TS422");
    if (a._own !== true) fail("confirm that the content is yours", "TS422");
    c.db.update("courses", { status: "pending", note: null }, { id: x.id });
    tellAdmins(c, "নতুন course অনুমোদনের অপেক্ষায়", x.title, "/admin/courses", true);
    return "pending";
  },
  /** Before a video is taken in parts: may this person, and is there room? */
  course_upload_ok(c, a) {
    const me = mustLogin(c), size = int(a._size) ?? 0;
    if (!verifiedTeacher(c, me)) fail("verified teachers only", "TS403");
    if (size <= 0 || size > ONE) fail("600 MB at most", "TS422");
    if ((c.db.val<number>("SELECT coalesce(sum(size_bytes), 0) FROM media_files WHERE kind = 'course'") ?? 0) + size > ROOM) {
      tellAdmins(c, "Video রাখার জায়গা শেষের দিকে", "9 GB পূর্ণ হয়েছে, নতুন video আপাতত নেওয়া যাচ্ছে না।", "/admin/courses", true);
      fail("no room for new videos now", "TS409");
    }
    return me;
  },

  // ── Admin ──
  admin_courses(c) {
    mustAdmin(c);
    const D = c.db;
    return {
      used_bytes: D.val("SELECT coalesce(sum(size_bytes), 0) FROM media_files WHERE kind = 'course'"), room_bytes: ROOM,
      sold_bdt: D.val("SELECT coalesce(sum(price_bdt), 0) FROM course_buys WHERE status = 'active'"), tsc_bdt: D.val("SELECT coalesce(sum(price_bdt - teacher_bdt), 0) FROM course_buys WHERE status = 'active'"),
      courses: D.all("SELECT * FROM courses WHERE status <> 'draft' ORDER BY status = 'pending' DESC, created_at DESC").map((x) => ({
        ...head(c, x), about: x.about, goals_text: x.goals_text, status: x.status, note: x.note, changes: x.changes, items: lessons(c, x.id, true).map((l) => ({ ...row(l, true), ...inside(l) })),
      })),
    };
  },
  /** Yes opens the course with every lesson that waits, or takes in its changed text. No sends it back with the reason. */
  admin_course_review(c, a) {
    mustAdmin(c);
    const D = c.db, x = D.get("courses", { id: str(a._id) }) ?? fail("no such course", "TS404"), ok = a._ok === true, why = left(nt(a._note), 400);
    if (!ok && !why) fail("say why", "TS422");
    const tell = (t: string, b: string) => notify(c, x.teacher_id, "course", t, b, { link: "/dashboard/teaching" });
    if (x.status === "pending") {
      if (ok) D.update("course_lessons", { status: "live", note: null }, { course_id: x.id, status: "pending" });
      D.update("courses", ok ? { status: "live", note: null, live_at: x.live_at ?? D.now } : { status: "rejected", note: why }, { id: x.id });
      tell(ok ? "আপনার course এখন live" : "Course-এ একটু বদল দরকার", ok ? x.title : why!);
    } else if (x.changes) {
      D.update("courses", { ...(ok ? x.changes : {}), changes: null, note: ok ? null : why }, { id: x.id });
      tell(ok ? "Course-এর পরিবর্তন live" : "পরিবর্তনটা নেওয়া যায়নি", ok ? x.title : why!);
    } else fail("nothing waits", "TS409");
    audit(c, ok ? "course_approved" : "course_declined", "courses", x.id, { title: x.title, note: why });
    return true;
  },
  admin_lesson_review(c, a) {
    mustAdmin(c);
    const ok = a._ok === true, why = left(nt(a._note), 400), old = c.db.get("course_lessons", { id: str(a._id) }) ?? fail("no such lesson", "TS404");
    if (!ok && !why) fail("say why", "TS422");
    if (old.status !== "pending" && !old.changes) fail("nothing waits", "TS409");
    const l = c.db.update("course_lessons", old.changes ? { ...(ok ? old.changes : {}), changes: null, note: ok ? null : why } : { status: ok ? "live" : "rejected", note: ok ? null : why }, { id: old.id })[0];
    const x = c.db.get("courses", { id: l.course_id })!;
    notify(c, x.teacher_id, "course", ok ? "Lesson এখন live" : "Lesson-এ একটু বদল দরকার", ok ? `${x.title}: ${l.title}` : `${l.title}: ${why ?? ""}`, { link: "/dashboard/teaching" });
    audit(c, ok ? "lesson_approved" : "lesson_declined", "course_lessons", l.id, { title: l.title, note: why });
    return true;
  },
};
