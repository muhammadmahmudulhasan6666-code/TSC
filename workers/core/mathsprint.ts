// MathSprint: registration, the timed exam, results. The server alone decides time, order and score.
import type { Row } from "./db.ts";
import { type Ctx, BD_PHONE, audit, bool, digits, fail, int, isAdmin, left, mustAdmin, mustLogin, notify, nt, str, ts } from "./util.ts";
import { schoolFrom } from "./account.ts";
import { createPayment } from "./money.ts";
import { TEAM, awardRounders, awardTeams } from "./sprint.ts";

const DONE_SQL = "status IN ('submitted', 'auto_submitted')";
const TIERS = ["junior", "mid", "senior"];
const plus = (iso: string, ms: number) => new Date(Date.parse(iso) + ms).toISOString();
const by = (...f: ((r: Row) => any)[]) => (a: Row, b: Row) => {
  for (const g of f) {
    const x = g(a), y = g(b);
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};

const bestBadge = (c: Ctx, user: string, edition: string): string | null => {
  const have = c.db.find("ms_badges", { user_id: user, edition }).map((b) => b.badge);
  return ["gold", "silver", "bronze", "cracker", "competitor"].find((b) => have.includes(b)) ?? null;
};
const editionOf = (c: Ctx, code: string) => c.db.get("ms_editions", { code })!;

function finish(c: Ctx, id: string, status: string) {
  const D = c.db, at = D.get("ms_attempts", { id });
  if (at?.status !== "in_progress") return;
  const full = editionOf(c, at.edition).seconds_per_question * 1000;
  const s = D.one("SELECT coalesce(sum(is_correct), 0) AS score, coalesce(sum(coalesce(ms, ?)), 0) AS total FROM ms_answers WHERE attempt_id = ?", full, id)!;
  D.update("ms_attempts", { status, finished_at: D.now, served_at: null, score: s.score, total_ms: s.total }, { id });
}
const serve = (c: Ctx, at: Row, index: number, when: string) =>
  c.db.insert("ms_answers", { attempt_id: at.id, q_index: index, question_id: at.paper[index], served_at: when }, true);

function state(c: Ctx, id: string): Row {
  const D = c.db, get = () => D.get("ms_attempts", { id })!;
  let at = get();
  const e = editionOf(c, at.edition), secs = e.seconds_per_question * 1000, n = at.paper.length;
  // Time ran out on the current question: leave it blank and move on (possibly several, if the tab was closed).
  while (at.status === "in_progress" && at.served_at !== null && D.now > plus(at.served_at, secs + 2000)) {
    const next = at.current_index + 1;
    at = D.update("ms_attempts", { current_index: next, served_at: next < n ? plus(at.served_at, secs) : null }, { id })[0];
    if (next >= n) {
      finish(c, id, "submitted");
      at = get();
      break;
    }
    serve(c, at, next, at.served_at);
  }
  if (at.status !== "in_progress") return { status: at.status, score: at.score, total: n, total_ms: at.total_ms, attempt_id: id };
  if (at.served_at === null) {
    at = D.update("ms_attempts", { served_at: D.now }, { id })[0];
    serve(c, at, at.current_index, at.served_at);
  }
  const q = D.get("ms_questions", { id: at.paper[at.current_index] })!;
  return {
    status: "in_progress", attempt_id: id, index: at.current_index, total: n, image_url: q.image_url, image_key: q.image_key, num_options: q.num_options,
    deadline: plus(at.served_at, secs), server_now: D.now, seconds: e.seconds_per_question, strikes: at.strikes,
  };
}
const mine = (c: Ctx, id: any): Row => c.db.get("ms_attempts", { id: str(id), user_id: c.uid }) ?? fail("not yours", "TS403");

/** The gift of a Sprint from 2027 on: a month of MCQ Premium for the best three of each group. Publishing again corrects it. */
const GIFT = 30;
function gifts(c: Ctx, e: Row, ranked: Row[]) {
  if (e.exam_at < "2027") return;
  const D = c.db, won = new Map(ranked.filter((x) => x.rk <= 3 && x.score > 0).map((x) => [`gift:${e.code}:${x.user_id}`, x.user_id as string]));
  for (const p of D.all("SELECT id FROM mcq_plans WHERE id LIKE ? AND status = 'active'", `gift:${e.code}:%`)) if (!won.has(p.id)) D.update("mcq_plans", { status: "cancelled", ends_at: D.now }, { id: p.id });
  for (const [id, user] of won) {
    const old = D.get("mcq_plans", { id });
    if (old?.status === "active") continue;
    const last = D.val<string>("SELECT max(ends_at) FROM mcq_plans WHERE user_id = ? AND status = 'active'", user), from = last && last > D.now ? last : D.now, plan = { status: "active", starts_at: from, ends_at: plus(from, GIFT * 864e5) };
    old ? D.update("mcq_plans", plan, { id }) : D.insert("mcq_plans", { id, user_id: user, payment_request_id: null, created_at: D.now, ...plan });
    notify(c, user, "mcq", `${e.label}-এর সেরা তিনে তুমি!`, "উপহার হিসেবে ১ মাসের TSC MCQ Premium চালু হয়ে গেছে। কিছু করতে হবে না, এখনই পরীক্ষা দেওয়া শুরু করো।", { link: "/mcq" });
  }
}

function shuffle<T>(xs: T[]): T[] {
  for (let i = xs.length - 1; i > 0; i--) {
    const j = Math.floor((crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) * (i + 1));
    [xs[i], xs[j]] = [xs[j], xs[i]];
  }
  return xs;
}

export const mathsprint: Record<string, (c: Ctx, a: any) => any> = {
  ms_overview(c) {
    const D = c.db, prices: Row = {};
    for (const p of D.find("service_prices", ["code LIKE 'mathsprint\\_%' ESCAPE '\\' AND is_active"])) prices[p.code.replace("mathsprint_", "")] = p.price_bdt;
    const me = c.uid
      ? D.find("ms_registrations", { user_id: c.uid }).map((r) => ({
          edition: r.edition, tier: r.tier, status: r.status, registration_id: r.id, payment_request_id: r.companion_payment_id, companion_status: r.companion_status,
          attempt: D.one("SELECT id, status, score, total_ms, rank FROM ms_attempts WHERE user_id = ? AND edition = ?", r.user_id, r.edition),
        }))
      : [];
    return {
      editions: D.find("ms_editions", { is_published: true }, "ORDER BY exam_at DESC").map((e) => ({
        code: e.code, label: e.label, reg_opens_at: e.reg_opens_at, reg_closes_at: e.reg_closes_at, exam_at: e.exam_at, late_start_minutes: e.late_start_minutes, seconds_per_question: e.seconds_per_question,
        questions_per_paper: e.questions_per_paper, subject: e.subject, tiers: e.tiers, prizes: e.prizes, results_published: e.results_published, registered: D.count("ms_registrations", { edition: e.code, status: "registered" }),
      })),
      prices: Object.keys(prices).length ? prices : null,
      free_entry: true,
      now: D.now,
      me: me.length ? me : null,
    };
  },
  ms_register(c, a) {
    const me = mustLogin(c), D = c.db, p = a._p ?? {}, tier = p.tier;
    const e = D.get("ms_editions", { code: str(a._edition), is_published: true }) ?? fail("edition not found", "TS404");
    if (D.now < e.reg_opens_at || D.now > e.reg_closes_at) fail("registration is closed", "TS423");
    if (!TIERS.includes(tier) || !e.tiers?.[tier]) fail("bad tier");
    if (!BD_PHONE.test(digits(p.guardian_phone))) fail("invalid phone", "TS422");
    const phone = digits(p.guardian_phone).slice(-11), name = nt(p.full_name) ?? fail("name required", "TS422");
    if (D.has("ms_registrations", ["edition = ? AND guardian_phone = ? AND user_id <> ? AND status <> 'cancelled'", e.code, phone, me])) fail("this guardian phone is already registered", "TS409");
    const row = { full_name: name, current_class: str(p.current_class), ...schoolFrom(c, p, D.get("ms_registrations", { edition: e.code, user_id: me }) ?? D.get("student_profiles", { user_id: me })), guardian_phone: phone, status: "registered" };
    let r = D.get("ms_registrations", { edition: e.code, user_id: me });
    // Details can be corrected until the exam; the tier is locked once a Companion was bought for it.
    if (r) r = D.update("ms_registrations", { ...row, tier: r.companion_status === "none" ? tier : r.tier }, { id: r.id })[0];
    else {
      r = D.insert("ms_registrations", { edition: e.code, user_id: me, tier, ...row })!;
      notify(c, me, "mathsprint", `${e.label}: registration সম্পন্ন`, `পরীক্ষার দিন সময়মতো চলে আসুন। সহপাঠীদেরও ডাকুন: ${TEAM} জন পরীক্ষা দিলেই আপনার প্রতিষ্ঠান স্কুল-কলেজের লড়াইয়ে নামবে।`, { edition: e.code });
    }
    return { registration_id: r.id, status: r.status };
  },
  ms_start(c, a) {
    const me = mustLogin(c), D = c.db, device = str(a._device);
    const r = D.get("ms_registrations", { edition: str(a._edition), user_id: me, status: "registered" }) ?? fail("not registered", "TS403");
    const e = editionOf(c, r.edition), at = D.get("ms_attempts", { edition: e.code, user_id: me });
    if (at) {
      if (at.status === "in_progress" && at.device_id === null) D.update("ms_attempts", { device_id: device }, { id: at.id }); // admin rescue: the new device takes over
      else if (at.status === "in_progress" && at.device_id !== device) fail("exam already open on another device", "TS409");
      return state(c, at.id);
    }
    if (D.now < e.exam_at) fail("exam has not started", "TS423");
    if (D.now > plus(e.exam_at, e.late_start_minutes * 6e4)) fail("start window closed", "TS423");
    const paper = shuffle(D.all("SELECT id FROM ms_questions WHERE edition = ? AND tier = ?", e.code, r.tier).map((q) => q.id)).slice(0, e.questions_per_paper);
    if (!paper.length) fail("no questions yet");
    return state(c, D.insert("ms_attempts", { registration_id: r.id, user_id: me, edition: e.code, tier: r.tier, paper, device_id: device })!.id);
  },
  ms_state: (c, a) => state(c, mine(c, a._attempt).id),
  ms_answer(c, a) {
    const id = mine(c, a._attempt).id, D = c.db, i = a._index;
    const now = state(c, id); // applies any timeouts first
    const at = D.get("ms_attempts", { id })!;
    if (at.status !== "in_progress" || at.current_index !== i) return now; // stale or duplicate tap
    const e = editionOf(c, at.edition), q = D.get("ms_questions", { id: at.paper[i] })!, sel = str(a._selected)?.toUpperCase() ?? null;
    D.update("ms_answers", { answered_at: D.now, selected: sel, is_correct: sel === q.correct_answer, ms: Math.min(Date.parse(D.now) - Date.parse(at.served_at), e.seconds_per_question * 1000) }, { attempt_id: id, q_index: i });
    if (i + 1 >= at.paper.length) finish(c, id, "submitted");
    else {
      D.update("ms_attempts", { current_index: i + 1, served_at: D.now }, { id });
      serve(c, at, i + 1, D.now);
    }
    return state(c, id);
  },
  ms_strike(c, a) {
    const at = mine(c, a._attempt), D = c.db;
    if (at.status === "in_progress") {
      const strikes = at.strikes + (["tab", "fullscreen"].includes(a._kind) ? 1 : 0);
      D.update("ms_attempts", { strikes, events: [...at.events, { kind: left(a._kind, 30), at: D.now, index: at.current_index }].slice(-200) }, { id: at.id });
      if (strikes >= 3) {
        finish(c, at.id, "auto_submitted");
        D.update("ms_attempts", { flagged: true, flag_reason: at.flag_reason ?? "3 strikes" }, { id: at.id });
      }
    }
    return state(c, at.id);
  },
  ms_claim_device(c, a) {
    if (c.uid) c.db.update("ms_attempts", { device_id: str(a._device) }, { id: str(a._attempt), user_id: c.uid, device_id: null });
  },
  ms_leaderboard(c, a) {
    const D = c.db, edition = str(a._edition);
    if (!D.has("ms_editions", { code: edition, results_published: true }) && !isAdmin(c)) return [];
    return D.all(
      `SELECT a.rank, a.score, a.paper, a.total_ms, a.user_id, r.full_name, r.institution_name FROM ms_attempts a LEFT JOIN ms_registrations r ON r.id = a.registration_id
       WHERE a.edition = ? AND a.tier = ? AND a.${DONE_SQL} AND NOT a.flagged ORDER BY a.score DESC, a.total_ms LIMIT 100`, edition, a._tier,
    ).map((x) => {
      const w = String(x.full_name ?? "TSC").split(" ");
      return { rank: x.rank, score: x.score, total: x.paper.length, total_ms: x.total_ms, name: `${w[0]} ${left(x.full_name === null ? "" : (w[1] ?? ""), 1)}`, institution_name: x.institution_name, badge: bestBadge(c, x.user_id, edition!) };
    }).sort(by((x) => x.rank ?? Infinity, (x) => -x.score, (x) => x.total_ms));
  },
  ms_certificate(c, a) {
    const x = c.db.one(
      `SELECT a.id, r.full_name AS name, r.institution_name AS institution, r.current_class AS class, a.tier, a.edition, e.label, e.exam_at, a.score, a.paper, a.rank, a.user_id, s.tsc_id
       FROM ms_attempts a JOIN ms_editions e ON e.code = a.edition LEFT JOIN ms_registrations r ON r.id = a.registration_id LEFT JOIN student_profiles s ON s.user_id = a.user_id
       WHERE a.id = ? AND e.results_published AND a.${DONE_SQL} AND NOT a.flagged`, str(a._attempt));
    if (!x) return null;
    const { paper, user_id, edition, label, ...o } = x;
    return { ...o, edition: label, total: paper.length, badge: bestBadge(c, user_id, edition) };
  },

  /** Once results are out: my paper again, with what I chose and what was right. */
  ms_review(c, a) {
    const at = mine(c, a._attempt), D = c.db, e = editionOf(c, at.edition);
    if (at.status === "in_progress") fail("still running", "TS409");
    if (!e.results_published) return { published: false };
    const said = new Map(D.find("ms_answers", { attempt_id: at.id }).map((x) => [x.q_index, x])), r = D.get("ms_registrations", { id: at.registration_id });
    return {
      // Papers from the old site came without what each person chose: then nobody is told they were wrong.
      published: true, kept: said.size > 0 || at.score === 0, attempt: at.id, edition: e.code, label: e.label, name: r?.full_name ?? null, school: r?.institution_name ?? null, score: at.score, total: at.paper.length, total_ms: at.total_ms, rank: at.rank, flagged: !!at.flagged,
      players: D.val(`SELECT count(*) FROM ms_attempts WHERE edition = ? AND tier = ? AND ${DONE_SQL} AND NOT flagged`, e.code, at.tier),
      questions: at.paper.map((id: string, i: number) => {
        const q = D.get("ms_questions", { id }), x = said.get(i);
        return { index: i, image_url: q?.image_url ?? null, image_key: q?.image_key ?? null, answer: q?.correct_answer ?? null, selected: x?.selected ?? null, correct: !!x?.is_correct };
      }),
    };
  },

  // ── Admin ──
  admin_ms_dashboard(c, a) {
    if (!isAdmin(c)) return null;
    const D = c.db, code = str(a._edition);
    return {
      edition: D.get("ms_editions", { code }),
      registrations: D.all("SELECT r.id, r.tier, r.full_name AS name, r.current_class AS class, r.institution_name AS institution, r.guardian_phone AS phone, r.status, r.created_at, s.tsc_id FROM ms_registrations r LEFT JOIN student_profiles s ON s.user_id = r.user_id WHERE r.edition = ? ORDER BY r.created_at", code),
      questions: D.all("SELECT id, tier, image_url, image_key, correct_answer AS correct, num_options FROM ms_questions WHERE edition = ? ORDER BY tier, sort_order", code),
      attempts: D.all(
        `SELECT a.id, a.tier, r.full_name AS name, a.status, a.current_index AS "index", a.paper, a.score, a.total_ms, a.strikes, a.flagged, a.flag_reason, a.rank, a.events, a.started_at
         FROM ms_attempts a LEFT JOIN ms_registrations r ON r.id = a.registration_id WHERE a.edition = ? ORDER BY a.tier, a.score DESC, a.total_ms`, code).map(({ paper, ...x }) => ({ ...x, total: paper.length })),
    };
  },
  admin_ms_add_question(c, a) {
    mustAdmin(c);
    const w = { edition: str(a._edition), tier: str(a._tier) };
    const next = c.db.val<number>("SELECT coalesce(max(sort_order) + 1, 0) FROM ms_questions WHERE edition = ? AND tier = ?", w.edition, w.tier);
    return c.db.insert("ms_questions", { ...w, image_key: str(a._key), correct_answer: String(a._correct ?? "").toUpperCase(), num_options: a._num_options ?? 4, sort_order: next })!.id;
  },
  admin_ms_delete_question(c, a) {
    mustAdmin(c);
    if (c.db.has("ms_answers", { question_id: str(a._id) })) fail("question already used in an attempt");
    c.db.del("ms_questions", { id: str(a._id) });
  },
  admin_ms_flag(c, a) {
    mustAdmin(c);
    c.db.update("ms_attempts", { flagged: !!a._flag, flag_reason: a._flag ? str(a._reason) : null }, { id: str(a._attempt) });
    audit(c, "ms_flag", "ms_attempts", str(a._attempt), { flag: !!a._flag, reason: str(a._reason) });
  },
  admin_ms_reset_device(c, a) {
    mustAdmin(c);
    c.db.update("ms_attempts", { device_id: null }, { id: str(a._attempt) });
  },
  admin_ms_publish(c, a) {
    mustAdmin(c);
    const D = c.db, edition = D.get("ms_editions", { code: str(a._edition) })?.code ?? fail("edition not found", "TS404");
    for (const x of D.find("ms_attempts", { edition, status: "in_progress" })) finish(c, x.id, "auto_submitted");
    D.update("ms_attempts", { rank: null }, { edition });
    D.del("ms_badges", { edition, badge: ["gold", "silver", "bronze", "competitor"] });
    const ranked = D.all(`SELECT id, user_id, tier, score, rank() OVER (PARTITION BY tier ORDER BY score DESC, total_ms) AS rk FROM ms_attempts WHERE edition = ? AND ${DONE_SQL} AND NOT flagged`, edition);
    for (const x of ranked) {
      D.update("ms_attempts", { rank: x.rk }, { id: x.id });
      for (const badge of ["competitor", ["gold", "silver", "bronze"][x.rk - 1]]) if (badge) D.insert("ms_badges", { user_id: x.user_id, edition, tier: x.tier, rank: x.rk, badge }, true);
    }
    D.update("ms_editions", { results_published: true, results_published_at: D.now }, { code: edition });
    awardTeams(c, edition, D.get("ms_editions", { code: edition })!.label);
    awardRounders(c, edition);
    gifts(c, editionOf(c, edition), ranked);
    for (const x of D.find("ms_attempts", ["edition = ? AND status <> 'void'", edition]))
      notify(c, x.user_id, "mathsprint", `${D.get("ms_editions", { code: edition })!.label}: ফলাফল প্রকাশিত`, `আপনার স্কোর ${x.score}/${x.paper.length}, rank আর সঠিক উত্তরগুলো দেখে নিন।`, { edition, link: `/mathsprint/exam/${edition}` });
    audit(c, "ms_results_published", "ms_editions", null, { edition });
    return ranked.length;
  },
  admin_ms_save_edition(c, a) {
    mustAdmin(c);
    const p = a._p ?? {}, code = str(p.code);
    const row: Row = {
      label: str(p.label), subject: ["math", "physics", "chemistry", "biology"].includes(p.subject) ? p.subject : "math", reg_opens_at: ts(p.reg_opens_at), reg_closes_at: ts(p.reg_closes_at), exam_at: ts(p.exam_at), late_start_minutes: int(p.late_start_minutes) ?? 10, seconds_per_question: int(p.seconds_per_question) ?? 60,
      questions_per_paper: int(p.questions_per_paper) ?? 10, prizes: p.prizes ?? {}, companion_keys: "companion_keys" in p ? (p.companion_keys ?? {}) : undefined, is_published: bool(p.is_published) ?? true,
    };
    if (c.db.has("ms_editions", { code })) c.db.update("ms_editions", row, { code });
    else c.db.insert("ms_editions", { code, ...row });
    audit(c, "ms_edition_saved", "ms_editions", null, { code });
  },
};
