// tsc-core: TSC's live data and login, in one SQLite-backed Durable Object. The site's Pages Functions call it through a
// binding (functions/api). From the internet only /ops/* answers, and only with the OPS_KEY secret (scripts/core/ops.mjs).
// One object handles calls one after another, so a payment or an unlock can never run twice at the same time.
import { DurableObject } from "cloudflare:workers";
import { JOBS, blocked, call, mail, openSession, resetUser, sessionUser, setPassword, signUp, startReset, strike, throttle, userByMail, whoAmI, EMAIL_OK } from "./app.ts";
import { access, deviceName, nameDevice, needsCode, setTwoStep, signOut, startCode, takeCode } from "./access.ts";
import { Db, type Row } from "./db.ts";
import { type Round, checkDone, checkPrompt, checkRead, checkSettle, buildExams, checkState, checkTake } from "./check.ts";
import { sendCode, sendLetter, sendNews, sendPush, sendReset } from "./deliver.ts";
import { doneLetter, takeLetter } from "./support.ts";
import { flag, guardPrompt, guardRead, guardTake } from "./guard.ts";
import { talkDone, talkPrompt, talkRead, talkTake } from "./talk.ts";
import { doneMail, logMail, mailDue, takeMail } from "./outbox.ts";
import { TABLES } from "./schema.ts";
import type { TsciFacts } from "./tsci.ts";
import { moreBegin, moreEnd, solveBegin, solveEnd, solveLook } from "./solve.ts";
import type { Outcome } from "./solver.ts";
import { tellAdmins } from "./control.ts";
import { Fail, audit, fail, hasRole, isAdmin, later, type Ctx } from "./util.ts";

export interface Env {
  CORE: DurableObjectNamespace<Core>;
  PASSWORD: DurableObjectNamespace;
  BACKUP: R2Bucket;
  OPS_KEY: string;
  RESEND_API_KEY: string;
  VAPID_KEY: string;
  AI?: { run(model: string, input: unknown): Promise<any> };
}
export type Result<T = any> = { data: T; error: null } | { data: null; error: { code: string; message: string } };

const EVERY = 15 * 6e4;
/** Rows a day that Cloudflare's free plan lets the whole account read. */
const READS = 5e6;
// Compared against when the e-mail is unknown, so timing does not reveal which e-mails have accounts.
const DUMMY = "$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";
/** Kept out of dumps and backups. */
const SECRET = new Set(["sessions", "password_resets", "login_failures", "login_codes"]);
/** Tables made by migrations.ts, on top of the generated schema. */
const EXTRA = ["_seq", "push_subscriptions", "notification_prefs", "email_outbox", "tutorials", "quiz_questions", "quiz_runs", "quiz_answers", "quiz_reports", "quiz_weeks", "school_names", "user_badges", "student_privacy", "guard_marks", "guard_flags", "profile_log", "mcq_tests", "mcq_sets", "mcq_plans", "mcq_votes", "talk_queue", "courses", "course_lessons", "course_buys", "course_seen", "course_reviews", "teacher_pro", "exam_plans", "class_exams", "class_members", "solve_plans", "solves", "companion_buys", "note_thread", "note_advice", "support_mails", "support_drafts", "two_step", "note_requests", "reader_docs"];

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha256 = async (s: string) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
export const newToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
/** Six even digits from the secure generator. */
const newCode = () => { const n = new Uint32Array(1); do crypto.getRandomValues(n); while (n[0] >= 4294000000); return String(n[0] % 1e6).padStart(6, "0"); };
const digits = (v: unknown) => String(v ?? "").slice(0, 40).replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/\D/g, "");
const okPassword = (p: unknown): p is string => typeof p === "string" && p.length >= 8 && p.length <= 200;

function toError(e: any) {
  if (e instanceof Fail) return { code: e.code, message: e.message };
  const m = String(e?.message ?? e);
  if (/Exceeded allowed rows/.test(m)) return { code: "resting", message: "TSC-র server আজকের সীমায় পৌঁছে গেছে। সকাল ৬টার পর আবার সব চলবে, কোনো তথ্য হারায়নি।" };
  const code = /CHECK constraint/.test(m) ? "23514" : /UNIQUE constraint/.test(m) ? "23505" : /NOT NULL constraint/.test(m) ? "23502" : /FOREIGN KEY constraint/.test(m) ? "23503" : "server_error";
  console.error("core", m, e?.stack);
  return { code, message: code === "server_error" ? "server error" : "invalid value" };
}

export class Core extends DurableObject<Env> {
  private db: Db;
  private mailing = false;
  /** Rows read since this object woke up. */
  private read = 0;
  private checkedBy = { day: "", read: 0 };
  /** Rows read today (the free plan allows READS a day for the whole account). Saved every quarter hour, so a restart loses little. */
  private today: { day: string; read: number; told?: boolean } = { day: "", read: 0 };
  /** Today's TSCI questions. In memory: a restart only forgets the count, and the model has its own daily limit. */
  private asked = { day: "", all: 0, by: new Map<string, number>() };
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    this.db = new Db({ exec: (q, p) => { const cur = ctx.storage.sql.exec(q, ...(p as SqlStorageValue[])), rows = cur.toArray() as Row[]; this.read += cur.rowsRead; this.today.read += cur.rowsRead; return rows; } });
    ctx.blockConcurrencyWhile(async () => {
      this.db.now = new Date().toISOString();
      const was = await ctx.storage.get<{ day: string; read: number; told?: boolean }>("reads").catch(() => undefined);
      this.today = was?.day === this.db.now.slice(0, 10) ? was : { day: this.db.now.slice(0, 10), read: 0 };
      ctx.storage.transactionSync(() => this.db.migrate());
      try {
        if ((await ctx.storage.getAlarm()) === null) await ctx.storage.setAlarm(Date.now() + EVERY);
      } catch (e) { console.error("alarm", e); }
    });
  }

  /** One transaction. New notifications and messages go out to open pages and phones after it commits. */
  private tx<T>(uid: string | null, f: (c: Ctx) => T): T {
    const { db } = this;
    db.now = new Date().toISOString();
    db.events = [];
    db.mailQueued = false;
    const out = this.ctx.storage.transactionSync(() => {
      this.ctx.storage.sql.exec("PRAGMA defer_foreign_keys = ON");
      return f({ db, uid });
    });
    this.deliver(db.events);
    if (db.mailQueued) this.ctx.waitUntil(this.wakeForMail());
    return out;
  }
  private deliver(events: Db["events"]) {
    if (!events.length) return;
    const who = new Map<string, Set<string>>();
    const add = (tag: string, table: string) => who.set(tag, (who.get(tag) ?? new Set()).add(table));
    for (const { table, row } of events) {
      add(row.user_id, table);
      if (table === "messages") add("admin", table);
    }
    for (const [tag, tables] of who)
      for (const ws of this.ctx.getWebSockets(tag)) for (const t of tables) try { ws.send(t); } catch { /* closing */ }
    const users = [...new Set(events.filter((e) => e.table === "notifications").map((e) => e.row.user_id as string))];
    const subs = users.filter((u) => !this.db.has("notification_prefs", { user_id: u, push_on: 0 })).flatMap((u) => this.db.find("push_subscriptions", { user_id: u })).slice(0, 40); // free plan: 50 outgoing calls per request
    if (subs.length && this.env.VAPID_KEY)
      this.ctx.waitUntil(sendPush(this.env.VAPID_KEY, subs.map((s) => s.endpoint)).then((gone) => gone.forEach((endpoint) => this.db.del("push_subscriptions", { endpoint }))).catch((e) => console.error("push", e)));
  }
  /** Share of the day's free reads already used. Past 70% the background work waits for tomorrow, so that visitors never do. */
  private used() {
    const day = new Date().toISOString().slice(0, 10);
    if (this.today.day !== day) this.today = { day, read: 0 };
    return this.today.read / READS;
  }
  private async safe<T>(f: () => T | Promise<T>): Promise<Result<T>> {
    try {
      return { data: await f(), error: null };
    } catch (e) {
      return { data: null, error: toError(e) };
    }
  }
  private who(c: Ctx, session: string | null) {
    c.uid = sessionUser(c, session);
    return c;
  }
  private hasher() {
    const id = this.env.PASSWORD.idFromName(`h${crypto.getRandomValues(new Uint8Array(1))[0] % 16}`);
    return this.env.PASSWORD.get(id) as unknown as { verify(p: string, h: string): Promise<boolean>; hash(p: string): Promise<string> };
  }

  // ── Called by the site ── `session` is the SHA-256 of the cookie, never the cookie itself.
  rpc(session: string | null, fn: string, args: Row) {
    return this.safe(async () => {
      const out = this.tx(null, (c) => call(this.who(c, session), fn, args));
      if (fn === "comment_post" && out?.state === "check") {
        await this.talk(12e3);
        if (this.db.has("community_comments", { id: out.id, status: "approved" })) return { ...out, state: "live" };
        return { ...out, state: this.db.has("talk_queue", { ref: out.id }) ? "check" : "wait" };
      }
      if (fn === "create_post") this.ctx.waitUntil(this.talk(25e3));
      return fn === "admin_health" && out ? { ...out, live: this.live(), size: this.ctx.storage.sql.databaseSize, sockets: this.ctx.getWebSockets().length, reads: Math.round(this.used() * 100), backup: (await this.ctx.storage.get<string>("backup")) ?? null } : out;
    });
  }
  // TSCI Solve (functions/api/solve.ts). Kept apart from rpc(), so that no browser can write an answer of its own.
  solveBegin(session: string | null, a: Row) { return this.safe(() => this.tx(null, (c) => solveBegin(this.who(c, session), a))); }
  solveLook(subject: string, question: string) { return this.safe(() => this.tx(null, (c) => solveLook(c, subject, question))); }
  solveEnd(id: string, out: Outcome) { return this.safe(() => this.tx(null, (c) => solveEnd(c, id, out))); }
  moreBegin(session: string | null, id: unknown, ask: unknown) { return this.safe(() => this.tx(null, (c) => moreBegin(this.who(c, session), id, ask))); }
  moreEnd(session: string | null, id: string, ask: string, text: string) { return this.safe(() => this.tx(null, (c) => moreEnd(this.who(c, session), id, ask, text))); }
  /** One question to TSCI: counts it, and hands back only totals and public facts, never a person's data. */
  tsci(session: string | null, ip: string, wantAdmin: boolean, free: boolean): Promise<Result<{ ok: boolean; facts: TsciFacts }>> {
    return this.safe(() =>
      this.tx(null, (c0) => {
        const c = this.who(c0, session), admin = wantAdmin && isAdmin(c), day = c.db.now.slice(0, 10), key = c.uid ?? `ip:${ip}`;
        if (this.asked.day !== day) this.asked = { day, all: 0, by: new Map() };
        const n = this.asked.by.get(key) ?? 0, ok = n < (admin ? 40 : 15) && this.asked.all < 90;
        if (ok && !free) this.asked.all++, this.asked.by.set(key, n + 1);
        const home = call(c, "get_home_stats", {});
        return {
          ok,
          facts: {
            prices: c.db.all("SELECT code, name_en AS name, price_bdt AS bdt FROM service_prices WHERE is_active ORDER BY code") as TsciFacts["prices"],
            teachers: home.verified_teachers, districts: home.districts, signedIn: !!c.uid, role: c.uid ? (c.db.val<string>("SELECT role FROM user_roles WHERE user_id = ?", c.uid) ?? null) : null,
            admin: admin ? call(c, "admin_kpis", {}) : null,
          },
        };
      }),
    );
  }
  me(session: string | null) {
    return this.safe(() => this.tx(null, (c) => whoAmI(this.who(c, session))));
  }
  /** True when signed in; `{ code: true }` when an admin must first type the code from the mail. */
  login(p: Row, ip: string, session: string, ua = "", origin = "https://tscmmh.bd") {
    return this.safe(async () => {
      const email = mail(p.email), keys = [`e:${email}`, `ip:${ip}`];
      if (typeof p.password !== "string" || !p.password || p.password.length > 200) fail("wrong e-mail or password", "invalid_credentials");
      const u = this.tx(null, (c) => (throttle(c, ...keys), userByMail(c, email)));
      const ok = await this.hasher().verify(p.password, u?.hash || DUMMY);
      if (!u || !ok) {
        this.tx(null, (c) => strike(c, ...keys));
        fail("wrong e-mail or password", "invalid_credentials");
      }
      const device = deviceName(ua), code = newCode(), codeHash = await sha256(session + code);
      const wait = this.tx(null, (c) => {
        if (blocked(c, u!)) fail("account suspended", "account_suspended");
        c.db.del("login_failures", { key: keys[0] });
        if (needsCode(c, u!.id)) return startCode(c, session, u!.id, codeHash, device, "login"), true;
        openSession(c, session, u!.id);
        nameDevice(c, session, u!.id, device);
        return false;
      });
      if (!wait) return true;
      await this.mailCode(u!.id, u!.email, code, device, origin);
      return { code: true };
    });
  }
  private async mailCode(user: string, to: string, code: string, device: string, origin: string) {
    const contact = this.db.get("platform_settings", { key: "contact" })?.value;
    const log = (e: unknown) => this.tx(null, (c) => logMail(c, user, to, "login_code", "Login code", e ? String(e).slice(0, 300) : null));
    try {
      await sendCode(this.env.RESEND_API_KEY, to, code, device, origin, String(contact?.whatsapp ?? "8801861977995").replace(/\D/g, ""));
    } catch (e) {
      log(e);
      fail("the code could not be mailed", "code_not_sent");
    }
    log(null);
  }
  /** The second step: the six digits from the mail open the session that the password prepared. */
  loginCode(session: string | null, code: unknown) {
    return this.safe(async () => {
      if (!session) fail("code expired", "code_expired");
      const h = await sha256(session + digits(code));
      const ok = this.tx(null, (c) => {
        const r = takeCode(c, session!, h, "login");
        if (!r) return false;
        const u = c.db.one("SELECT u.banned_until, p.user_status FROM auth_users u JOIN user_profiles p ON p.user_id = u.id WHERE u.id = ? AND u.deleted_at IS NULL", r.user);
        if (!u || blocked(c, u)) fail("account suspended", "account_suspended");
        openSession(c, session!, r.user);
        nameDevice(c, session!, r.user, r.device);
        return true;
      });
      if (!ok) fail("wrong code", "wrong_code"); // outside the transaction, so the try stays counted
      return true;
    });
  }
  /** What the security card in the profile shows; `p.out` first signs out one device, or "all" others. */
  access(session: string | null, p: Row) {
    return this.safe(() => this.tx(null, (c0) => {
      const c = this.who(c0, session);
      if (!c.uid) fail("login required", "TS401");
      if (typeof p.out === "string") signOut(c, session!, p.out === "all" ? null : p.out);
      return access(c, session!);
    }));
  }
  /** Turning the second step on or off: the first call mails a code, the second carries it. So it can never be on with a mailbox that does not work. */
  twoStep(session: string | null, p: Row, ua: string, origin: string) {
    return this.safe(async () => {
      const me = this.tx(null, (c) => {
        this.who(c, session);
        if (!isAdmin(c)) fail("admins only", "TS403");
        return c.db.get("auth_users", { id: c.uid })!;
      });
      if (!p.code) {
        const code = newCode(), h = await sha256(session + code), device = deviceName(ua);
        this.tx(null, (c) => startCode(c, session!, me.id, h, device, "on"));
        await this.mailCode(me.id, me.email, code, device, origin);
        return { code: true };
      }
      const h = await sha256(session + digits(p.code));
      const ok = this.tx(null, (c) => (takeCode(this.who(c, session), session!, h, "on") ? (setTwoStep(c, p.on === true), true) : false));
      if (!ok) fail("wrong code", "wrong_code");
      return true;
    });
  }
  signup(p: Row, ip: string, session: string, ua = "") {
    return this.safe(async () => {
      if (!EMAIL_OK.test(mail(p.email))) fail("invalid e-mail", "invalid_email");
      if (!okPassword(p.password)) fail("password should be 8 characters or more", "weak_password");
      this.tx(null, (c) => (throttle(c, `s:${ip}`), strike(c, `s:${ip}`)));
      const hash = await this.hasher().hash(p.password);
      this.tx(null, (c) => {
        const user = signUp(c, { email: p.email, full_name: String(p.full_name ?? "").slice(0, 120), role: p.role }, hash);
        openSession(c, session, user);
        nameDevice(c, session, user, deviceName(ua));
      });
      return true;
    });
  }
  logout(session: string | null) {
    return this.safe(() => session && this.tx(null, (c) => c.db.del("sessions", { token_hash: session })) > 0);
  }
  /** Mails a one-hour link. The answer is the same whether or not the account exists; admins see real errors. */
  resetMail(p: Row, ip: string, origin: string, session: string | null) {
    return this.safe(async () => {
      const token = newToken(), hash = await sha256(token);
      const { to, admin, uid, me, contact } = this.tx(null, (c) => {
        const to = startReset(this.who(c, session), mail(p.email), hash, ip);
        const uid = to ? (userByMail(c, to)!.id as string) : null;
        return { to, admin: isAdmin(c), uid, me: uid ? whoAmI({ db: c.db, uid }) : null, contact: c.db.get("platform_settings", { key: "contact" })?.value };
      });
      if (!to) return true;
      const locale = p.locale === "en" ? "en" : "bn";
      const job = sendReset(this.env.RESEND_API_KEY, {
        to, origin, locale, link: `${origin}${locale === "en" ? "/en" : ""}/reset-password#token=${token}`,
        name: me?.full_name ?? null, tscId: me?.tsc_id ?? null, whatsapp: String(contact?.whatsapp ?? "8801861977995").replace(/\D/g, ""),
      });
      const log = (e: unknown) => this.tx(null, (c) => logMail(c, uid!, to, "password_reset", "নতুন password-এর link", e ? String(e).slice(0, 300) : null));
      const sent = job.then(() => log(null), (e) => { log(e); throw e; });
      if (admin) await sent;
      else this.ctx.waitUntil(sent.catch((e) => console.error("mail", String(e))));
      return true;
    });
  }
  /** A one-hour link the super admin can hand over on WhatsApp when someone's e-mail is out of reach. */
  resetLink(user: string, origin: string, session: string | null) {
    return this.safe(async () => {
      const token = newToken(), hash = await sha256(token);
      return this.tx(null, (c0) => {
        const c = this.who(c0, session);
        if (!hasRole(c, c.uid, "super_admin")) fail("super admin only", "TS403");
        if (user !== c.uid && hasRole(c, user, "super_admin")) fail("not for another super admin", "TS403");
        const email = c.db.val<string>("SELECT email FROM auth_users WHERE id = ?", user) ?? fail("user not found", "TS404");
        if (!startReset(c, mail(email), hash, "")) fail("this account is closed", "TS404");
        audit(c, "reset_link_created", "auth_users", user);
        return `${origin}/reset-password#token=${token}`;
      });
    });
  }
  resetCheck(token: string) {
    return this.safe(async () => {
      const h = await sha256(String(token));
      return this.tx(null, (c) => resetUser(c, h) !== null);
    });
  }
  resetSave(token: string, password: unknown, session: string, ua = "") {
    return this.safe(async () => {
      if (!okPassword(password)) return fail("password should be 8 characters or more", "weak_password");
      const h = await sha256(String(token));
      if (!this.tx(null, (c) => resetUser(c, h))) fail("link expired", "link_expired");
      const hash = await this.hasher().hash(password);
      this.tx(null, (c) => {
        const user = resetUser(c, h) ?? fail("link expired", "link_expired");
        setPassword(c, user, hash, null);
        openSession(c, session, user);
        nameDevice(c, session, user, deviceName(ua));
      });
      return true;
    });
  }
  /** Asks for the old password too, so a phone left open is not enough to take an account over. */
  changePassword(session: string | null, password: unknown, old: unknown) {
    return this.safe(async () => {
      if (!okPassword(password)) return fail("password should be 8 characters or more", "weak_password");
      const u = this.tx(null, (c) => {
        const uid = sessionUser(c, session) ?? fail("login required", "TS401");
        throttle(c, `p:${uid}`);
        return c.db.one("SELECT u.id, u.encrypted_password AS hash, p.needs_password_setup AS first FROM auth_users u JOIN user_profiles p ON p.user_id = u.id WHERE u.id = ?", uid)!;
      });
      if (!u.first && u.hash && !(typeof old === "string" && old.length <= 200 && (await this.hasher().verify(old, u.hash)))) {
        this.tx(null, (c) => strike(c, `p:${u.id}`));
        fail("wrong old password", "wrong_old_password");
      }
      const hash = await this.hasher().hash(password);
      this.tx(null, (c) => setPassword(c, sessionUser(c, session) ?? fail("login required", "TS401"), hash, session));
      return true;
    });
  }

  // ── Live updates ── the socket only says "something new in notifications / messages"; the page then asks for it as usual.
  override async fetch(req: Request) {
    const { uid, admin } = this.tx(null, (c) => ({ uid: this.who(c, req.headers.get("x-tsc-session")).uid, admin: isAdmin(c) }));
    if (!uid) return new Response("login required", { status: 401 });
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, admin ? [uid, "admin"] : [uid]);
    return new Response(null, { status: 101, webSocket: client });
  }
  override webSocketMessage() {}
  override webSocketClose(ws: WebSocket) {
    try { ws.close(); } catch { /* already closed */ }
  }

  // ── Timed work ──
  override async alarm() {
    try { await this.ctx.storage.setAlarm(Date.now() + EVERY); } catch (e) { return console.error("alarm", e); } // over the daily limit: the next visit sets it again
    // Waiting mail can wake us sooner; the other jobs keep their own pace.
    if (Date.now() - ((await this.ctx.storage.get<number>("jobs")) ?? 0) > EVERY - 6e4) {
      await this.ctx.storage.put("jobs", Date.now());
      const used = this.used();
      await this.ctx.storage.put("reads", this.today);
      if (used > 0.7 && !this.today.told) try { this.today.told = true; this.tx(null, (c) => tellAdmins(c, "Database আজ বেশি পড়া হচ্ছে", "আজকের free সীমার বড় অংশ শেষ। TSCI-র পেছনের কাজ থামিয়ে রেখেছি, যাতে site চালু থাকে।", "/admin/health")); } catch (e) { console.error("reads", e); }
      for (const [name, job] of JOBS)
        try { this.tx(null, job); } catch (e) { console.error("job", name, e); }
      await this.talk(40e3);
      try { await this.watch(); } catch (e) { console.error("guard", e); }
      try { for (let i = 0; i < 3 && (await this.solve()); i++); } catch (e) { console.error("quiz check", e); }
      try { await this.backup(); } catch (e) { console.error("backup", e); }
    }
    try { await this.sendMail(); } catch (e) { console.error("mail", e); }
    await this.wakeForMail();
  }
  private async ask(messages: { role: string; content: string }[], ms: number, think = false): Promise<string> {
    if (!this.env.AI) throw new Error("no model");
    const out = await Promise.race([
      this.env.AI.run("@cf/google/gemma-4-26b-a4b-it", { messages, max_tokens: think ? 6000 : 700, temperature: 0, chat_template_kwargs: { enable_thinking: think } }),
      new Promise<never>((_, no) => setTimeout(() => no(new Error("too slow")), ms)),
    ]);
    return String(out?.choices?.[0]?.message?.content ?? out?.response ?? "");
  }
  /** Reads waiting Alap-Salap texts. No answer keeps them out of sight for the next round. */
  private async talk(ms: number) {
    try {
      const list = this.tx(null, talkTake);
      if (!list.length) return;
      const raw = await this.ask(talkPrompt(list), ms).catch((e) => (console.error("talk", e), ""));
      this.tx(null, (c) => talkDone(c, list, talkRead(raw, list)));
    } catch (e) { console.error("talk", e); }
  }
  /** TSCI reads what is new. Rules mark at once; the model gets the rest, and only its labels come back. */
  private async watch() {
    const list = this.tx(null, guardTake);
    if (!list.length || !this.env.AI) return;
    const found = guardRead(await this.ask(guardPrompt(list), 40e3), list);
    if (found.length) this.tx(null, (c) => found.forEach(({ user, text, ...f }) => flag(c, f, user, text)));
  }
  /** One round of the checking engine; false when nothing is left. */
  private async solve(): Promise<boolean> {
    // Checking may use a fifth of the day's free reads (5 million for the whole site); the visitors come first.
    const day = new Date().toISOString().slice(0, 10);
    if (this.checkedBy.day !== day) this.checkedBy = { day, read: 0 };
    if (this.checkedBy.read > 1e6 || this.used() > 0.7) return false;
    const r: Round | null = this.tx(null, checkTake);
    if (!r || !this.env.AI) return false;
    const picks = checkRead(await this.ask(checkPrompt(r.list), r.hard ? 100e3 : 50e3, r.hard), r.list);
    const before = this.read;
    if (picks) this.tx(null, (c) => checkDone(c, r, picks));
    this.checkedBy.read += this.read - before + r.list.length * 2;
    return true;
  }
  /** From the owner's PC: settles held questions, runs rounds, and tells where it stands. */
  async quiz(p: { ok?: string[]; no?: string[]; rounds?: number }) {
    if (p.ok?.length || p.no?.length) this.tx(null, (c) => checkSettle(c, p.ok ?? [], p.no ?? []));
    let error: string | null = null;
    try { for (let i = 0; i < Math.min(p.rounds ?? 0, 4); i++) if (!(await this.solve())) break; } catch (e) { error = String(e); }
    return { ...this.tx(null, checkState), error, read: this.checkedBy.read };
  }
  /** After questions were added by hand (scripts/core/ocean.mjs): exams out of them, and what it read. */
  exams() {
    const was = this.read, n = () => this.db.val<number>("SELECT count(*) FROM mcq_tests")!, before = n();
    this.tx(null, buildExams);
    return { before, now: n(), read: this.read - was };
  }
  private async wakeForMail() {
    const due = this.tx(null, mailDue);
    if (due === null) return;
    const at = Date.now() + Math.max(due, 3e4), have = await this.ctx.storage.getAlarm();
    if (have === null || at < have) await this.ctx.storage.setAlarm(at);
  }
  /** Until goLive() this object is a copy: only the mail service's own test addresses get anything. */
  private async sendMail() {
    if (this.mailing || !this.env.RESEND_API_KEY) return;
    this.mailing = true;
    try {
      const live = this.live(), origin = live ? "https://tscmmh.bd" : "https://test.tscmmh.pages.dev";
      for (let i = 0; i < 12; i++) {
        const l = this.tx(null, (c) => takeLetter(c, live ? null : "@resend.dev"));
        if (!l) break;
        const contact = this.db.get("platform_settings", { key: "contact" })?.value ?? {};
        const error = await sendLetter(this.env.RESEND_API_KEY, l, origin, String(contact.whatsapp ?? "8801861977995").replace(/\D/g, ""), contact.email ?? null).then(() => null, (e) => String(e).slice(0, 300));
        this.tx(null, (c) => doneLetter(c, l, error));
        await new Promise((r) => setTimeout(r, 600));
      }
      for (let i = 0; i < 12; i++) {
        const m = this.tx(null, (c) => takeMail(c, live ? null : "@resend.dev"));
        if (!m) return;
        const whatsapp = String(this.db.get("platform_settings", { key: "contact" })?.value?.whatsapp ?? "8801861977995").replace(/\D/g, "");
        const error = await sendNews(this.env.RESEND_API_KEY, m, origin, whatsapp).then(() => null, (e) => String(e).slice(0, 300));
        this.tx(null, (c) => doneMail(c, m, error));
        await new Promise((r) => setTimeout(r, 600)); // the mail service allows two a second
      }
    } finally {
      this.mailing = false;
    }
  }
  /** From the link in a mail: stops notification mail for its receiver. Password mail still goes out. */
  mailOff(token: string) {
    return this.safe(() => this.tx(null, (c) => c.db.update("notification_prefs", { email_on: 0 }, { token: String(token) }).length > 0));
  }
  /** Once a night (after 2 am in Dhaka) the whole database goes to the private bucket; the last 30 copies stay. */
  private async backup() {
    const now = new Date(), day = now.toISOString().slice(0, 10);
    if (now.getUTCHours() < 20 || !this.live() || (await this.ctx.storage.get("backup")) === day) return;
    const body = new Response(new Blob([JSON.stringify(this.dump())]).stream().pipeThrough(new CompressionStream("gzip")));
    await this.env.BACKUP.put(`backups/core-${day}.json.gz`, await body.arrayBuffer());
    await this.ctx.storage.put("backup", day);
    const old = (await this.env.BACKUP.list({ prefix: "backups/core-" })).objects.map((o) => o.key).sort().slice(0, -30);
    if (old.length) await this.env.BACKUP.delete(old);
  }

  // ── Operations (OPS_KEY only) ──
  live() {
    return this.db.sql.exec("SELECT count(*) AS n FROM _seq WHERE name = 'live'", [])[0].n === 1;
  }
  goLive() {
    this.db.sql.exec("INSERT OR IGNORE INTO _seq VALUES ('live', 1)", []);
    return this.live();
  }
  dump() {
    const out: Record<string, { cols: string[]; rows: unknown[][] }> = {};
    for (const t of [...Object.keys(TABLES), ...EXTRA].filter((x) => !SECRET.has(x))) {
      const cur = this.ctx.storage.sql.exec(`SELECT * FROM "${t}"`);
      out[t] = { cols: cur.columnNames, rows: [...cur.raw()] };
    }
    return out;
  }
  /**
   * fresh: replaces everything (refused once the object is live). add: only rows whose key is not there yet, for sign-ups
   * that reached the old site during the switch; existing rows are never changed. Returns the rows written per table.
   */
  load(data: Record<string, { cols: string[]; rows: SqlStorageValue[][] }>, mode: "fresh" | "add") {
    if (mode === "fresh" && this.live()) throw new Error("this object is live; a full load would overwrite real data");
    const sql = this.ctx.storage.sql, done: Record<string, number> = {};
    this.ctx.storage.transactionSync(() => {
      sql.exec("PRAGMA defer_foreign_keys = ON");
      if (mode === "fresh") for (const t of [...Object.keys(TABLES), ...EXTRA, ...SECRET]) sql.exec(`DELETE FROM "${t}"`);
      for (const [t, { cols, rows }] of Object.entries(data)) {
        if (!TABLES[t] && !EXTRA.includes(t)) throw new Error(`unknown table ${t}`);
        if (mode === "add" && t === "_seq") continue;
        const q = `INSERT ${mode === "add" ? "OR IGNORE " : ""}INTO "${t}" (${cols.map((c) => `"${c}"`).join(", ")}) VALUES (${cols.map(() => "?").join(", ")})`;
        let n = 0;
        for (const r of rows) n += sql.exec(`${q} RETURNING 1 AS x`, ...r).toArray().length;
        done[t] = n;
      }
    });
    for (const t of Object.keys(done)) this.db.bump(t);
    return done;
  }
  stats() {
    const n = (t: string) => this.db.sql.exec(`SELECT count(*) AS n FROM "${t}"`, [])[0].n;
    return { live: this.live(), size: this.ctx.storage.sql.databaseSize, rows: Object.fromEntries(Object.keys(TABLES).map((t) => [t, n(t)])), sockets: this.ctx.getWebSockets().length, now: later({ db: this.db, uid: null }, 0) };
  }
}

const same = async (a: string, b: string) => {
  const [x, y] = await Promise.all([a, b].map((s) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(s))));
  return crypto.subtle.timingSafeEqual(x, y);
};
export default {
  async fetch(req: Request, env: Env) {
    const url = new URL(req.url), op = url.pathname.match(/^\/ops\/(load|add|dump|stats|live|quiz|exams)$/)?.[1];
    const name = url.searchParams.get("name") ?? "";
    if (!op || req.method !== "POST" || !env.OPS_KEY || !["main", "test"].includes(name) || !(await same(req.headers.get("x-ops-key") ?? "", env.OPS_KEY))) return new Response(null, { status: 404 });
    const core = env.CORE.get(env.CORE.idFromName(name), { locationHint: "apac" });
    try {
      if (op === "stats") return Response.json(await core.stats());
      if (op === "dump") return Response.json(await core.dump());
      if (op === "quiz") return Response.json(await core.quiz(await req.json()));
      if (op === "exams") return Response.json(await core.exams());
      if (op === "live") return Response.json({ live: await core.goLive() });
      return Response.json(await core.load(await req.json(), op === "add" ? "add" : "fresh"));
    } catch (e) {
      return Response.json({ error: String(e) }, { status: 500 });
    }
  },
};
