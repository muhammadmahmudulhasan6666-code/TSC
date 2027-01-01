// Small synchronous data layer over SQLite. The same code runs in the Durable Object and, for tests, on node:sqlite.
import { BOOL, DDL, JSONC, TABLES } from "./schema.ts";
import { MIGRATIONS } from "./migrations.ts";

export type Row = Record<string, any>;
export interface Sql {
  /** Runs one statement and returns its rows. */
  exec(q: string, params: unknown[]): Row[];
}

const T = true, F = false;
const TOUCH = new Set("contact_unlocks match_outcomes notes payment_requests platform_settings service_prices smart_match_requests student_private student_profiles teacher_portfolios teacher_private teacher_profiles trial_bookings tuition_posts user_profiles".split(" "));
/** Column defaults that Postgres used to fill in (ids and timestamps are handled in insert()). */
const DEFAULTS: Record<string, Row> = {
  admin_audit_log: { action_details: {} },
  ambassadors: { status: "applied" },
  broadcasts: { recipients: 0 },
  community_comments: { status: "approved" },
  community_posts: { status: "pending", pinned: F, love_count: 0, comment_count: 0 },
  contact_unlocks: { status: "awaiting_payment" },
  free_materials: { status: "pending", download_count: 0, view_count: 0, love_count: 0 },
  match_outcomes: { final_status: "open" },
  ms_answers: { is_correct: F },
  ms_attempts: { current_index: 0, strikes: 0, events: [], status: "in_progress", flagged: F, score: 0, total_ms: 0 },
  ms_editions: {
    late_start_minutes: 10, seconds_per_question: 60, questions_per_paper: 10, prizes: {}, companion_keys: {}, is_published: T, results_published: F,
    tiers: { mid: { bn: "Mid (৬ষ্ঠ–৮ম)", en: "Mid (Class 6–8)" }, junior: { bn: "Junior (১ম–৫ম)", en: "Junior (Class 1–5)" }, senior: { bn: "Senior (৯ম–১২শ)", en: "Senior (Class 9–12)" } },
  },
  ms_questions: { num_options: 4, sort_order: 0 },
  ms_registrations: { status: "registered", companion_status: "none" },
  note_payouts: { method: "bkash", status: "requested" },
  note_purchases: { status: "awaiting_payment", download_count: 0 },
  note_reviews: { status: "approved" },
  notes: { item_type: "note", language: "bn", status: "pending_review", featured: F, sales_count: 0, view_count: 0, love_count: 0 },
  notices: { audience: "all", pinned: F },
  notifications: { metadata: {}, is_read: F },
  payment_requests: { discount_bdt: 0, method: "bkash", status: "pending" },
  portfolio_courses: { sort_order: 0 },
  portfolio_faqs: { sort_order: 0 },
  portfolio_leads: { status: "new" },
  portfolio_purchases: { status: "awaiting_payment" },
  profile_boosts: { status: "awaiting_payment" },
  profile_change_requests: { status: "pending" },
  referrals: { status: "joined" },
  reviews: { tags: [], status: "pending" },
  smart_match_requests: { status: "awaiting_payment", days: [], negotiable: T, teacher_gender: "any", preferred_institutions: [], goals: [], learning_styles: [], teacher_qualities: [] },
  student_profiles: { subjects: [], budget_negotiable: F, guardian_consent: F, verification_status: "pending", profile_completion_percentage: 0, tutor_needed_completed: F, is_ambassador: F, consent_success_story: F },
  success_stories: { status: "pending" },
  support_requests: { details: {}, status: "new" },
  teacher_media: { sort_order: 0, status: "pending", love_count: 0 },
  teacher_portfolios: { enabled: F, vanity_slug_change_count: 0, brand_name_change_count: 0, view_count: 0 },
  teacher_profiles: {
    curricula: [], subjects_offered: [], rate_negotiable: F, verification_status: "pending", is_tsc_certified: F, is_online_certified: F, is_featured: F,
    profile_completion_percentage: 0, average_rating: 0, total_reviews: 0, total_students_taught: 0, total_hours_taught: 0, booking_completion_rate: 0,
    services_completed: 0, total_love_count: 0, is_ambassador: F, consent_success_story: F, notify_teacher_needed: T,
  },
  trial_bookings: { status: "requested", duration_min: 60 },
  tuition_posts: { days: [], negotiable: F, teacher_gender: "any", preferred_institutions: [], status: "open", hand_raise_count: 0, view_count: 0 },
  user_profiles: { user_status: "active", moderation_warning_count: 0, needs_password_setup: F },
  verification_documents: { status: "pending" },
  auth_users: { is_sso_user: F, is_anonymous: F, aud: "authenticated", role: "authenticated" },
};
/** Code prefix and the sequence behind it. */
const CODES: Record<string, [string, string]> = {
  notes: ["N", "note_code_seq"], smart_match_requests: ["M", "tuition_post_code_seq"], tuition_posts: ["P", "tuition_post_code_seq"], trial_bookings: ["B", "trial_code_seq"],
};
const STAMPS = ["created_at", "updated_at", "started_at", "awarded_at", "viewed_at", "published_at"];
const NO_STAMP = new Set(["teacher_portfolios.started_at"]);
const AUTO_ID = new Set(["profile_views", "user_roles"]);

const enc = (c: string, v: any) =>
  v === undefined || v === null ? null : JSONC.has(c) ? JSON.stringify(v) : typeof v === "boolean" ? (v ? 1 : 0) : v;
const dec = (r: Row): Row => {
  for (const c in r) {
    const v = r[c];
    if (v === null) continue;
    if (BOOL.has(c)) r[c] = !!v;
    else if (JSONC.has(c) && typeof v === "string") r[c] = JSON.parse(v);
  }
  return r;
};

/** Tables with thousands of rows that seldom change: what is counted from them is kept in `kept` (see Db.keep). */
const BIG = new Set(["quiz_questions", "mcq_tests"]);

export class Db {
  sql: Sql;
  now = new Date().toISOString();
  /** Rows added to notifications/messages in this call, for live updates and push. */
  events: { table: string; row: Row }[] = [];
  /** Set when a mail was queued in this call. */
  mailQueued = false;
  /** Per-table write counters, for in-memory caches. */
  ver: Record<string, number> = {};
  constructor(sql: Sql) {
    this.sql = sql;
  }

  /** `upTo` is for a local copy, which opens an older backup the way the live one will meet the newest steps. */
  migrate(upTo = Infinity) {
    // Reads first: when the free plan's daily write limit is used up, the object must still open and answer.
    if (!this.sql.exec("SELECT 1 FROM sqlite_master WHERE name = '_migrations'", []).length) this.sql.exec("CREATE TABLE IF NOT EXISTS _migrations (n INTEGER PRIMARY KEY, at TEXT NOT NULL)", []);
    const done = this.sql.exec("SELECT coalesce(max(n), 0) AS n FROM _migrations", [])[0].n as number;
    const all = [DDL, ...MIGRATIONS];
    for (let i = done; i < Math.min(all.length, upTo); i++) {
      for (const s of all[i]) this.sql.exec(s, []);
      this.sql.exec("INSERT INTO _migrations VALUES (?, ?)", [i + 1, this.now]);
    }
  }

  all(q: string, ...p: unknown[]): Row[] {
    return this.sql.exec(q, p.map((v) => (typeof v === "boolean" ? +v : (v ?? null)))).map(dec);
  }
  one(q: string, ...p: unknown[]): Row | null {
    return this.all(q, ...p)[0] ?? null;
  }
  /** First column of the first row. */
  val<V = any>(q: string, ...p: unknown[]): V | null {
    const r = this.one(q, ...p);
    return r ? (Object.values(r)[0] as V) : null;
  }
  count(table: string, where: Row | [string, ...unknown[]] = {}): number {
    const [w, p] = this.where(where);
    return this.val<number>(`SELECT count(*) FROM ${table} WHERE ${w}`, ...p)!;
  }

  private where(w: Row | [string, ...unknown[]]): [string, unknown[]] {
    if (Array.isArray(w)) return [w[0], w.slice(1)];
    const s: string[] = [], p: unknown[] = [];
    for (const [k, v] of Object.entries(w)) {
      if (v === undefined || v === null) s.push(`${k} IS NULL`);
      else if (Array.isArray(v)) {
        s.push(v.length ? `${k} IN (${v.map(() => "?").join(", ")})` : "0");
        p.push(...v);
      } else {
        s.push(`${k} = ?`);
        p.push(v);
      }
    }
    return [s.join(" AND ") || "1", p];
  }
  find(table: string, where: Row | [string, ...unknown[]] = {}, tail = ""): Row[] {
    const [w, p] = this.where(where);
    return this.all(`SELECT * FROM ${table} WHERE ${w} ${tail}`, ...p);
  }
  get(table: string, where: Row | [string, ...unknown[]], tail = ""): Row | null {
    return this.find(table, where, `${tail} LIMIT 1`)[0] ?? null;
  }
  has(table: string, where: Row | [string, ...unknown[]]) {
    const [w, p] = this.where(where);
    return this.sql.exec(`SELECT 1 FROM ${table} WHERE ${w} LIMIT 1`, p.map((v) => (typeof v === "boolean" ? +v : (v ?? null)))).length > 0;
  }

  next(seq: string): number {
    return this.sql.exec("INSERT INTO _seq VALUES (?, 1) ON CONFLICT (name) DO UPDATE SET value = value + 1 RETURNING value", [seq])[0].value as number;
  }

  /** Inserts with defaults; returns the row, or null when `ignore` is set and it already existed. */
  insert(table: string, row: Row, ignore = false): Row | null {
    const cols = TABLES[table] ?? [];
    const full: Row = { ...DEFAULTS[table] };
    if (cols.includes("id") && !AUTO_ID.has(table)) full.id = crypto.randomUUID();
    for (const s of STAMPS) if (cols.includes(s) && !NO_STAMP.has(`${table}.${s}`)) full[s] = this.now;
    if (CODES[table] && !row.code) full.code = CODES[table][0] + this.next(CODES[table][1]);
    if (table === "tuition_posts") full.expires_at = new Date(Date.parse(this.now) + 30 * 864e5).toISOString();
    for (const [k, v] of Object.entries(row)) if (v !== undefined) full[k] = v;
    const k = Object.keys(full);
    const r = this.sql.exec(`INSERT ${ignore ? "OR IGNORE " : ""}INTO ${table} (${k.join(", ")}) VALUES (${k.map(() => "?").join(", ")}) RETURNING *`, k.map((c) => enc(c, full[c])));
    if (!r.length) return null;
    this.bump(table);
    const out = dec(r[0]);
    if (table === "notifications" || table === "messages") this.events.push({ table, row: out });
    return out;
  }
  update(table: string, set: Row, where: Row | [string, ...unknown[]]): Row[] {
    const s: Row = {};
    if (TOUCH.has(table)) s.updated_at = this.now;
    for (const [k, v] of Object.entries(set)) if (v !== undefined) s[k] = v;
    const [w, p] = this.where(where);
    const k = Object.keys(s);
    this.bump(table);
    return this.sql
      .exec(`UPDATE ${table} SET ${k.map((c) => `${c} = ?`).join(", ")} WHERE ${w} RETURNING *`, [...k.map((c) => enc(c, s[c])), ...p.map((v) => (typeof v === "boolean" ? +v : v))])
      .map(dec);
  }
  del(table: string, where: Row | [string, ...unknown[]]): number {
    const [w, p] = this.where(where);
    this.bump(table);
    return this.sql.exec(`DELETE FROM ${table} WHERE ${w} RETURNING 1 AS x`, p).length;
  }
  private kept = new Map<string, { key: string; at: number; v: unknown }>();
  /** Keeps an answer that reads a whole table until that table changes (ten minutes at most). The host counts every row read. One answer per name. */
  keep<V>(name: string, table: string, args: string, f: () => V): V {
    const key = `${this.ver[table] ?? 0}|${args}`, have = this.kept.get(name), big = BIG.has(table) && !args;
    if (have?.key === key && Date.now() - have.at < 6e5) return have.v as V;
    // An idle object is put to sleep and forgets its memory, so answers from big tables are written down too: one row to read instead of thousands.
    const old = big ? this.sql.exec("SELECT v FROM kept WHERE name = ?", [name])[0] : undefined, v = old ? (JSON.parse(old.v as string) as V) : f();
    if (big && !old) try { this.sql.exec("INSERT OR REPLACE INTO kept VALUES (?, ?, ?)", [name, table, JSON.stringify(v)]); } catch { /* too long, or today's writes are used up: memory only */ }
    this.kept.set(name, { key, at: Date.now(), v });
    return v;
  }
  bump(table: string) {
    this.ver[table] = (this.ver[table] ?? 0) + 1;
    if (BIG.has(table)) this.sql.exec("DELETE FROM kept WHERE tbl = ?", [table]);
  }
}
