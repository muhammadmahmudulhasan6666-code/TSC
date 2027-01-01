// Public teacher search and profiles, home page numbers, reviews, saved teachers, portfolios.
import { badgesOf } from "./badges.ts";
import type { Row } from "./db.ts";
import { createPayment } from "./money.ts";
import { proTeachers } from "./pro.ts";
import { type Trust, trustOf } from "./trust.ts";
import {
  BD_PHONE, type Ctx, DAY, H, V, VSQL, ago, audit, addMonths, card, connected, digits, fail, findContact, int, isAdmin, left, list, mustAdmin, mustLogin, ne, noContact, notify, nt, num, round, setting,
  str, teacherId, verifiedTeacher, words,
} from "./util.ts";

/** Approved document kinds and completed trials of every teacher. */
function proof(c: Ctx, user?: string) {
  const docs = new Map<string, Set<string>>(), trials = new Map<string, number>();
  for (const d of c.db.all("SELECT user_id, doc_type FROM verification_documents WHERE status = 'verified' AND (?1 IS NULL OR user_id = ?1)", user ?? null)) docs.set(d.user_id, (docs.get(d.user_id) ?? new Set()).add(d.doc_type));
  for (const b of c.db.all("SELECT teacher_id, count(*) AS n FROM trial_bookings WHERE status = 'completed' AND (?1 IS NULL OR teacher_id = ?1) GROUP BY 1", user ?? null)) trials.set(b.teacher_id, b.n);
  return (t: Row) => trustOf(t, docs.get(t.user_id) ?? new Set(), trials.get(t.user_id));
}
export const myTrust = (c: Ctx, user: string) => {
  const t = c.db.get("teacher_profiles", { user_id: user });
  return t && proof(c, user)(t);
};

let cache: { key: string; at: number; rows: Row[] } | null = null;
export const dropCache = () => void (cache = null);
/** Every visible teacher (verified, account active). Kept in memory until a related table changes or a minute passes. */
export function publicTeachers(c: Ctx, one?: string): Row[] {
  const D = c.db, key = ["teacher_profiles", "user_profiles", "profile_boosts", "institutions", "verification_documents", "trial_bookings", "teacher_pro"].map((t) => D.ver[t] ?? 0).join();
  if (!one && cache?.key === key && Date.now() - cache.at < 60_000) return cache.rows;
  const inst = D.find("institutions", {}, "ORDER BY sort_order").map((i) => ({ code: i.code, re: new RegExp(i.pattern.replace(/\\m|\\M/g, "\\b"), "i") }));
  const boosted = new Set(D.all("SELECT teacher_id FROM profile_boosts WHERE status = 'active' AND ends_at > ?", D.now).map((r) => r.teacher_id));
  const trust = proof(c), pros = proTeachers(c);
  const rows = (one ? D.find("teacher_profiles", { user_id: one }) : D.all(`SELECT t.* FROM teacher_profiles t JOIN user_profiles u ON u.user_id = t.user_id AND u.user_status = 'active' WHERE t.${VSQL} ORDER BY t.tsc_id`)).map((t) => {
    const uni = nt(t.university_name), score: Trust = trust(t);
    return {
      tsc_id: t.tsc_id, full_name: t.full_name, gender: t.gender, photo_url: t.profile_photo_url, university_name: t.university_name, institution: (uni && inst.find((i) => i.re.test(uni))?.code) || null,
      department: t.department, academic_year: t.academic_year, experience_years: t.experience_years, subjects: t.subjects_offered, teaching_level: t.teaching_level, district: t.district, thana: t.thana,
      mode: t.teaching_mode_offered, hourly_rate_online: t.hourly_rate_online, monthly_rate_inperson: t.monthly_rate_inperson, rate_negotiable: t.rate_negotiable, bio_summary: t.bio_summary,
      is_tsc_certified: t.is_tsc_certified, is_online_certified: t.is_online_certified, is_featured: t.is_featured, average_rating: t.average_rating, total_reviews: t.total_reviews,
      total_students_taught: t.total_students_taught, trust_score: score.total, trust: score, completion: t.profile_completion_percentage, created_at: t.created_at, boosted: boosted.has(t.user_id), pro: pros.has(t.user_id),
    };
  });
  if (!one) cache = { key, at: Date.now(), rows };
  return rows;
}
const tally = (xs: any[]) => {
  const m = new Map<any, number>();
  for (const x of xs) if (x !== null) m.set(x, (m.get(x) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
};
const cmp = (a: any, b: any) => (a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? -1 : 1); // nulls last

export function recalcStats(c: Ctx, teacher: string) {
  const D = c.db, t = D.get("teacher_profiles", { user_id: teacher });
  if (!t) return;
  const r = D.one("SELECT avg(rating) a, count(*) n FROM reviews WHERE teacher_id = ? AND status = 'approved'", teacher)!;
  const b = D.one("SELECT count(*) FILTER (WHERE status = 'completed') done, count(*) FILTER (WHERE status IN ('completed', 'no_show')) held FROM trial_bookings WHERE teacher_id = ?", teacher)!;
  const s = D.val<number>("SELECT count(DISTINCT student_id) FROM match_outcomes WHERE teacher_id = ? AND final_status = 'matched'", teacher)!;
  D.update("teacher_profiles", {
    average_rating: round(r.a ?? 0, 2), total_reviews: r.n, booking_completion_rate: b.held ? round((100 * b.done) / b.held, 1) : t.booking_completion_rate,
    // Counts carried over from the old site are kept as a floor.
    services_completed: Math.max(b.done, t.services_completed), total_students_taught: Math.max(s, t.total_students_taught),
  }, { user_id: teacher });
}

const reviewsOf = (c: Ctx, tsc: any, limit = 20) =>
  c.db.all(
    `SELECT r.id, r.rating, r.teaching, r.communication, r.punctuality, r.tags, r.comment, r.created_at, r.trial_id, s.full_name, s.current_class AS reviewer_class
     FROM reviews r JOIN teacher_profiles t ON t.user_id = r.teacher_id LEFT JOIN student_profiles s ON s.user_id = r.reviewer_id
     WHERE t.tsc_id = upper(?) AND r.status = 'approved' ORDER BY r.created_at DESC LIMIT ?`, str(tsc), Math.min(limit, 50),
  ).map(({ trial_id, full_name, ...r }) => ({ ...r, after_trial: trial_id !== null, reviewer_name: (nt(full_name) ?? "TSC Student").split(" ")[0] }));
const publicTeacher = (c: Ctx, tsc: any) => {
  const id = String(tsc ?? "").toUpperCase(), seen = publicTeachers(c).find((x) => x.tsc_id === id);
  // Not public yet: the teacher and an admin can already look at it.
  const own = seen ? null : c.uid && c.db.one("SELECT user_id, verification_status FROM teacher_profiles WHERE tsc_id = ?", id);
  const t = seen ?? (own && (own.user_id === c.uid || isAdmin(c)) ? publicTeachers(c, own.user_id)[0] : null);
  if (!t) return null;
  const { completion, boosted, ...rest } = t;
  return own ? { ...rest, preview: own.verification_status } : rest;
};
const extras = (c: Ctx, tsc: any) => {
  const id = teacherId(c, tsc, true) ?? (isAdmin(c) ? teacherId(c, tsc) : null);
  return id && {
    badges: badgesOf(c, id),
    media: c.db.all("SELECT id, kind, url, caption FROM teacher_media WHERE teacher_id = ? AND status = 'approved' ORDER BY kind DESC, sort_order", id),
    availability: c.db.all("SELECT day_of_week AS day, start_time AS start, end_time AS end FROM teacher_availability WHERE teacher_id = ? ORDER BY day_of_week, start_time", id),
  };
};
const stories = (c: Ctx, tsc: any = null) =>
  c.db.all(
    `SELECT s.id, s.student_name, s.achievement, s.institution, s.subject, s.year, s.grade, s.story, s.created_at, s.teacher_id FROM success_stories s JOIN teacher_profiles t ON t.user_id = s.teacher_id
     WHERE s.status = 'approved' AND (?1 IS NULL OR t.tsc_id = upper(?1)) ORDER BY s.created_at DESC LIMIT 200`, str(tsc),
  ).map(({ teacher_id, ...s }) => ({ ...s, teacher: card(c, teacher_id) }));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function offer(c: Ctx) {
  const s = setting(c, "portfolio") ?? {};
  return {
    founders_left: Math.max(0, Number(s.founders_slots ?? 50) - c.db.count("portfolio_purchases", { plan: "portfolio_founders", status: "active" })),
    founders_active: s.founders_active ?? true,
    prices: Object.fromEntries(c.db.all("SELECT code, price_bdt FROM service_prices WHERE code LIKE 'portfolio\\_%' ESCAPE '\\' AND is_active").map((p) => [p.code, p.price_bdt])),
    mine: c.uid ? c.db.get("teacher_portfolios", { user_id: c.uid }) : null,
  };
}

export const teachers: Record<string, (c: Ctx, a: any) => any> = {
  search_teachers(c, a) {
    const q = String(a._q ?? "").toLowerCase(), max = num(a._max_monthly);
    const f = publicTeachers(c).filter(
      (p) =>
        (!q || words(p.full_name, p.tsc_id, p.university_name, p.institution, p.department, p.district, p.thana, p.subjects.join(" ")).toLowerCase().includes(q)) &&
        (a._district == null || p.district === a._district) && (a._subject == null || p.subjects.includes(a._subject)) && (a._mode == null || p.mode === a._mode || p.mode === "both") &&
        (a._gender == null || p.gender === a._gender) && (a._institution == null || p.institution === a._institution) &&
        (max === null || p.monthly_rate_inperson === null || p.monthly_rate_inperson <= max),
    );
    const price = (p: Row) => p.monthly_rate_inperson ?? (p.hourly_rate_online === null ? null : p.hourly_rate_online * 12);
    f.sort(
      (x, y) =>
        (a._sort === "rating" ? cmp(y.average_rating, x.average_rating) : a._sort === "price" ? cmp(price(x), price(y)) : a._sort === "newest" ? cmp(y.created_at, x.created_at) : 0) ||
        +y.boosted - +x.boosted || +y.is_featured - +x.is_featured || y.trust_score - x.trust_score || +!!y.photo_url - +!!x.photo_url || y.completion - x.completion || cmp(x.created_at, y.created_at),
    );
    const from = Math.max(a._offset ?? 0, 0);
    return {
      total: f.length,
      items: f.slice(from, from + Math.min(Math.max(a._limit ?? 24, 1), 48)).map(({ trust, teaching_level, bio_summary, total_students_taught, completion, created_at, ...p }) => p),
    };
  },
  get_home_stats(c) {
    const t = publicTeachers(c);
    const inst = tally(t.map((x) => x.institution));
    return {
      verified_teachers: t.length,
      students: c.db.val("SELECT count(*) FROM student_profiles s JOIN user_profiles u ON u.user_id = s.user_id AND u.user_status = 'active'"),
      districts: tally(t.map((x) => x.district)).length, institutions: inst.length, subjects: tally(t.flatMap((x) => x.subjects)).length,
      top_institutions: inst.slice(0, 6).map(([code, n]) => ({ code, n })),
    };
  },
  get_teacher_filters(c) {
    const t = publicTeachers(c), have = new Set(t.map((x) => x.institution));
    return {
      districts: tally(t.map((x) => x.district)).map((x) => x[0]), subjects: tally(t.flatMap((x) => x.subjects)).map((x) => x[0]),
      institutions: c.db.all("SELECT code, name_en, name_bn FROM institutions ORDER BY sort_order").filter((i) => have.has(i.code)),
    };
  },
  get_public_teacher: (c, a) => publicTeacher(c, a._tsc_id),
  list_public_teacher_ids: (c) => publicTeachers(c).map((t) => t.tsc_id),
  get_teacher_extras: (c, a) => extras(c, a._tsc_id),
  get_teacher_reviews: (c, a) => reviewsOf(c, a._tsc_id, a._limit),
  list_success_stories: (c, a) => stories(c, a._tsc_id),
  log_profile_view(c, a) {
    const t = teacherId(c, a._tsc_id);
    if (!t || t === c.uid) return;
    if (c.uid && c.db.has("profile_views", ["teacher_id = ? AND viewer_id = ? AND viewed_at > ?", t, c.uid, ago(c, 6 * H)])) return;
    c.db.insert("profile_views", { teacher_id: t, viewer_id: c.uid, source: left(a._source, 40) });
  },
  resolve_portfolio_slug: (c, a) =>
    c.db.val(`SELECT p.vanity_slug FROM teacher_portfolios p JOIN teacher_profiles t ON t.user_id = p.user_id WHERE p.enabled AND p.vanity_slug IS NOT NULL AND t.${VSQL} AND (t.tsc_id = upper(?1) OR t.id = lower(?1) OR t.user_id = lower(?1))`, str(a._ref)),
  resolve_teacher_ref(c, a) {
    const ref = String(a._ref ?? "").toLowerCase();
    if (UUID.test(ref)) {
      const id = c.db.val(`SELECT tsc_id FROM teacher_profiles WHERE (id = ?1 OR user_id = ?1) AND ${VSQL}`, ref);
      if (id) return { tsc_id: id };
    }
    const slug = c.db.val(`SELECT p.vanity_slug FROM teacher_portfolios p JOIN teacher_profiles t ON t.user_id = p.user_id WHERE p.vanity_slug = ? AND p.enabled AND t.${VSQL}`, ref);
    return slug ? { slug } : null;
  },

  // ── Saved teachers ──
  toggle_saved_teacher(c, a) {
    const me = mustLogin(c), t = teacherId(c, a._tsc_id) ?? fail("teacher not found", "TS404");
    if (c.db.del("saved_teachers", { user_id: me, teacher_id: t })) return false;
    c.db.insert("saved_teachers", { user_id: me, teacher_id: t });
    return true;
  },
  my_saved_ids: (c) => c.db.all("SELECT t.tsc_id FROM saved_teachers s JOIN teacher_profiles t ON t.user_id = s.teacher_id WHERE s.user_id = ?", c.uid).map((r) => r.tsc_id),
  my_saved_teachers(c) {
    const by = new Map(publicTeachers(c).map((t) => [t.tsc_id, t]));
    return c.db.all("SELECT t.tsc_id FROM saved_teachers s JOIN teacher_profiles t ON t.user_id = s.teacher_id WHERE s.user_id = ? ORDER BY s.created_at DESC", c.uid).map((r) => by.get(r.tsc_id)).filter(Boolean);
  },

  // ── Reviews ──
  my_review_for(c, a) {
    const t = teacherId(c, a._teacher_tsc);
    return t && {
      eligible: connected(c, c.uid, t),
      review: c.db.one("SELECT rating, teaching, communication, punctuality, tags, comment, status FROM reviews WHERE teacher_id = ? AND reviewer_id = ?", t, c.uid),
    };
  },
  submit_review(c, a) {
    const me = mustLogin(c), D = c.db, p = a._p ?? {}, t = teacherId(c, a._teacher_tsc) ?? fail("teacher not found", "TS404");
    if (!connected(c, me, t)) fail("only students who were in touch can review", "TS403");
    noContact(p.comment);
    const trial = D.val("SELECT id FROM trial_bookings WHERE student_id = ? AND teacher_id = ? AND status = 'completed' ORDER BY completed_at DESC", me, t);
    const row = { rating: int(p.rating), teaching: int(p.teaching), communication: int(p.communication), punctuality: int(p.punctuality), tags: list(p.tags), comment: nt(p.comment) };
    const old = D.get("reviews", { teacher_id: t, reviewer_id: me });
    const id = old
      ? D.update("reviews", { ...row, trial_id: trial ?? old.trial_id, status: "pending", reviewed_at: null, reviewed_by: null, created_at: D.now }, { id: old.id })[0].id
      : D.insert("reviews", { teacher_id: t, reviewer_id: me, trial_id: trial, ...row })!.id;
    recalcStats(c, t); // an edited review leaves the average until re-approved
    return id;
  },
  submit_success_story(c, a) {
    const p = a._p ?? {};
    if (!c.db.has("user_roles", { user_id: mustLogin(c), role: "teacher" })) fail("teachers only", "TS403");
    noContact(p.story);
    return c.db.insert("success_stories", {
      teacher_id: c.uid, student_name: nt(p.student_name), achievement: nt(p.achievement), institution: str(p.institution), subject: str(p.subject), year: str(p.year), grade: str(p.grade), story: nt(p.story),
    })!.id;
  },
  admin_list_reviews(c, a) {
    if (!isAdmin(c)) return null;
    return c.db.find("reviews", ["?1 = 'all' OR status = ?1", a._status ?? "pending"], "ORDER BY created_at DESC LIMIT 200").map((r) => ({
      ...r, reviewer: card(c, r.reviewer_id), teacher: card(c, r.teacher_id), trial_status: r.trial_id && c.db.val("SELECT status FROM trial_bookings WHERE id = ?", r.trial_id),
    }));
  },
  admin_review_review(c, a) {
    mustAdmin(c);
    const r = c.db.update("reviews", { status: a._approve ? "approved" : "rejected", moderation_reason: str(a._reason), reviewed_by: c.uid, reviewed_at: c.db.now }, { id: a._review })[0] ?? fail("review not found");
    recalcStats(c, r.teacher_id);
    if (a._approve) notify(c, r.teacher_id, "review", `নতুন review: ${r.rating}/5`, "আপনার profile-এ একটা নতুন review যোগ হয়েছে।", { review_id: r.id });
    audit(c, a._approve ? "review_approved" : "review_rejected", "reviews", r.id, { reason: str(a._reason) });
  },
  admin_review_story(c, a) {
    mustAdmin(c);
    c.db.update("success_stories", { status: a._approve ? "approved" : "rejected" }, { id: a._id });
  },

  // ── Premium portfolio ──
  list_portfolio_slugs: (c) =>
    c.db.all(`SELECT p.vanity_slug FROM teacher_portfolios p JOIN teacher_profiles t ON t.user_id = p.user_id WHERE p.enabled AND p.vanity_slug IS NOT NULL AND t.${VSQL}`).map((r) => r.vanity_slug),
  portfolio_offer: offer,
  get_portfolio(c, a) {
    const D = c.db, p = D.get("teacher_portfolios", { vanity_slug: String(a._slug ?? "").toLowerCase(), enabled: true });
    const t = p && D.get("teacher_profiles", { user_id: p.user_id, verification_status: V });
    if (!p || !t) return null;
    D.update("teacher_portfolios", { view_count: p.view_count + 1 }, { user_id: p.user_id });
    return {
      portfolio: {
        slug: p.vanity_slug, brand_name: p.brand_name, tagline: p.tagline, signature_quote: p.signature_quote, accent_color: p.accent_color ?? p.theme_accent, cover_banner_url: p.cover_banner_url,
        intro_video_url: p.intro_video_url, brand_logo_url: p.brand_logo_url,
      },
      teacher: publicTeacher(c, t.tsc_id),
      faqs: D.all("SELECT question AS q, answer AS a FROM portfolio_faqs WHERE teacher_id = ? ORDER BY sort_order", p.user_id),
      courses: D.all("SELECT title, level, description, fee_text AS fee FROM portfolio_courses WHERE teacher_id = ? ORDER BY sort_order", p.user_id),
      stories: stories(c, t.tsc_id), reviews: reviewsOf(c, t.tsc_id, 10), extras: extras(c, t.tsc_id),
    };
  },
  my_portfolio: (c) => ({
    portfolio: c.db.get("teacher_portfolios", { user_id: c.uid }),
    faqs: c.db.find("portfolio_faqs", { teacher_id: c.uid }, "ORDER BY sort_order"),
    courses: c.db.find("portfolio_courses", { teacher_id: c.uid }, "ORDER BY sort_order"),
    leads: c.db.find("portfolio_leads", { teacher_id: c.uid }, "ORDER BY created_at DESC"),
    offer: offer(c),
  }),
  buy_portfolio(c) {
    const me = mustLogin(c), D = c.db;
    if (!verifiedTeacher(c, me)) fail("verified teachers only", "TS403");
    const o = offer(c);
    let b = D.get("portfolio_purchases", { teacher_id: me, status: "awaiting_payment" });
    if (b?.payment_request_id && D.has("payment_requests", { id: b.payment_request_id, status: "pending" })) return { payment_request_id: b.payment_request_id };
    b ??= D.insert("portfolio_purchases", { teacher_id: me, plan: o.founders_active && o.founders_left > 0 ? "portfolio_founders" : "portfolio_year" })!;
    const pay = createPayment(c, b.plan, "portfolio_purchases", b.id);
    D.update("portfolio_purchases", { payment_request_id: pay.id }, { id: b.id });
    return { payment_request_id: pay.id };
  },
  save_portfolio(c, a) {
    const me = mustLogin(c), D = c.db, p = a._p ?? {};
    const have = D.get("teacher_portfolios", { user_id: me, enabled: true }) ?? fail("portfolio not active", "TS403");
    const slug = String(p.vanity_slug ?? "").replace(/[^a-zA-Z0-9-]/g, "").toLowerCase();
    if (slug.length < 3 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) fail("slug too short", "TS422");
    if (D.has("teacher_portfolios", ["vanity_slug = ? AND user_id <> ?", slug, me])) fail("slug taken", "TS409");
    noContact(words(p.tagline, p.signature_quote, p.brand_name));
    D.update("teacher_portfolios", {
      vanity_slug: slug, tagline: left(p.tagline, 140), signature_quote: left(p.signature_quote, 300), brand_name: left(p.brand_name, 40), accent_color: ne(p.accent_color) ?? have.accent_color,
      cover_banner_url: ne(p.cover_banner_url), intro_video_url: ne(p.intro_video_url), brand_logo_url: ne(p.brand_logo_url), last_active_at: D.now,
    }, { user_id: me });
    D.del("portfolio_faqs", { teacher_id: me });
    (p.faqs ?? []).forEach((f: Row, i: number) => nt(f.question) && D.insert("portfolio_faqs", { teacher_id: me, question: left(f.question, 200), answer: left(f.answer, 1500), sort_order: i + 1 }));
    D.del("portfolio_courses", { teacher_id: me });
    (p.courses ?? []).forEach(
      (x: Row, i: number) => nt(x.title) && D.insert("portfolio_courses", { teacher_id: me, title: left(x.title, 160), level: str(x.level), description: left(x.description, 1500), fee_text: left(x.fee_text, 60), sort_order: i + 1 }),
    );
  },
  submit_portfolio_lead(c, a) {
    const p = a._p ?? {}, phone = digits(p.phone);
    const t = c.db.val<string>("SELECT user_id FROM teacher_portfolios WHERE vanity_slug = ? AND enabled", String(a._slug ?? "").toLowerCase()) ?? fail("not found", "TS404");
    if (!BD_PHONE.test(phone)) fail("invalid phone", "TS422");
    if (c.db.count("portfolio_leads", ["phone = ? AND created_at > ?", phone.slice(-11), ago(c, DAY)]) >= 3) fail("too many", "TS429");
    c.db.insert("portfolio_leads", { teacher_id: t, name: left(nt(p.name), 80), phone: phone.slice(-11), class_level: left(p.class_level, 60), message: left(p.message, 1000) });
    notify(c, t, "portfolio", "Portfolio থেকে নতুন lead", `${left(nt(p.name), 40)}, ${p.class_level ?? ""}`);
  },
  update_lead: (c, a) => void c.db.update("portfolio_leads", { status: a._status }, { id: a._id, teacher_id: mustLogin(c) }),
  admin_set_portfolio(c, a) {
    mustAdmin(c);
    const D = c.db, on = !!a._enabled, months = a._months ?? 12, have = D.get("teacher_portfolios", { user_id: a._user });
    const end = (from: string | null) => addMonths(from && from > D.now ? from : D.now, months);
    if (have) D.update("teacher_portfolios", { enabled: on, expires_at: on ? end(have.expires_at) : have.expires_at }, { user_id: a._user });
    else
      D.insert("teacher_portfolios", {
        user_id: a._user, enabled: on, started_at: D.now, expires_at: end(null), vanity_slug: D.val<string>("SELECT lower(tsc_id) FROM teacher_profiles WHERE user_id = ?", a._user),
      });
    audit(c, "portfolio_set", "teacher_portfolios", a._user, { enabled: on, months });
  },
};
