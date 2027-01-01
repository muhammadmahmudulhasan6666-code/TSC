// Support requests and their answers by e-mail, also to people without an account.
import type { Row } from "./db.ts";
import { dailyLimit, sentToday } from "./outbox.ts";
import { type Ctx, audit, card, fail, isAdmin, left, list, mustAdmin, nt, str } from "./util.ts";

const MAIL_OK = /^[^\s@<>",;]{1,64}@[^\s@<>",;]+\.[^\s@<>",;]{2,}$/;
export interface Letter { id: string; to: string; subject: string; body: string }

export const support: Record<string, (c: Ctx, a: any) => any> = {
  admin_list_support(c, a) {
    if (!isAdmin(c)) return null;
    const D = c.db, mails = D.find("support_mails", {}, "ORDER BY created_at");
    const acc = new Map<string, Row | null>();
    /** The account behind a request: the one it was sent from, or the one with exactly this e-mail. */
    const account = (s: Row) => {
      const k = `${s.user_id}|${s.email}`;
      if (!acc.has(k)) {
        const id = s.user_id ?? (s.email && D.val<string>("SELECT id FROM auth_users WHERE lower(email) = ? AND deleted_at IS NULL", s.email.toLowerCase()));
        const u = id && D.one("SELECT u.email, u.last_sign_in_at, p.user_status FROM auth_users u JOIN user_profiles p ON p.user_id = u.id WHERE u.id = ?", id);
        acc.set(k, u ? { ...u, ...card(c, id) } : null);
      }
      return acc.get(k);
    };
    return D.find("support_requests", ["((?1 = 'open' AND status IN ('new', 'in_progress')) OR ?1 = 'all' OR status = ?1) AND (?2 IS NULL OR kind = ?2)", a._status ?? "open", str(a._kind)], "ORDER BY created_at DESC LIMIT 300")
      .map((s) => ({ ...s, account: account(s), draft: D.get("support_drafts", { support_id: s.id }), mails: mails.filter((m) => JSON.parse(m.requests).includes(s.id)).map(({ requests, ...m }) => m) }));
  },
  admin_update_support(c, a) {
    mustAdmin(c);
    if (!["new", "in_progress", "resolved", "declined"].includes(a._status)) fail("bad status", "TS422");
    for (const id of Array.isArray(a._keys) ? list(a._keys) : [str(a._id)!]) {
      c.db.update("support_requests", { status: a._status, admin_note: str(a._note) ?? undefined, updated_at: c.db.now }, { id });
      audit(c, "support_updated", "support_requests", id, { status: a._status });
    }
  },
  /** One mail that answers all requests of one person. */
  admin_support_reply(c, a) {
    mustAdmin(c);
    const D = c.db, ids = list(a._keys), to = nt(a._to)?.toLowerCase() ?? "", subject = left(nt(a._subject), 150), body = left(nt(a._body), 4000), st = a._status ?? "resolved";
    if (!MAIL_OK.test(to) || !subject || !body) fail("address, subject and text needed", "TS422");
    if (!["in_progress", "resolved", "declined"].includes(st)) fail("bad status", "TS422");
    const rows = D.find("support_requests", { id: ids });
    if (!rows.length || rows.length !== ids.length) fail("request not found", "TS404");
    D.insert("support_mails", { id: crypto.randomUUID(), requests: JSON.stringify(ids), admin_id: c.uid, to_addr: to, subject, body, status: "queued", attempts: 0, created_at: D.now });
    D.mailQueued = true;
    for (const id of ids) {
      D.update("support_requests", { status: st, updated_at: D.now }, { id });
      D.del("support_drafts", { support_id: id });
      audit(c, "support_answered", "support_requests", id, { status: st });
    }
    return true;
  },
};

/** The next answer to send. `only` limits the receivers (test copy). */
export function takeLetter(c: Ctx, only: string | null): Letter | null {
  const D = c.db;
  D.update("support_mails", { status: "queued" }, ["status = 'sending' AND tried_at < ?", new Date(Date.parse(D.now) - 6e5).toISOString()]);
  if (only) D.update("support_mails", { status: "skipped", error: "test copy" }, ["status = 'queued' AND to_addr NOT LIKE ?", `%${only}`]);
  if (dailyLimit(c) - sentToday(c) <= 0) return null;
  const m = D.one("SELECT * FROM support_mails WHERE status = 'queued' AND (tried_at IS NULL OR tried_at < ?) ORDER BY created_at LIMIT 1", new Date(Date.parse(D.now) - 6e5).toISOString());
  if (!m) return null;
  D.update("support_mails", { status: "sending", attempts: m.attempts + 1, tried_at: D.now }, { id: m.id });
  return { id: m.id, to: m.to_addr, subject: m.subject, body: m.body };
}
export function doneLetter(c: Ctx, m: Letter, error: string | null) {
  const n = c.db.get("support_mails", { id: m.id })!;
  c.db.update("support_mails", error === null ? { status: "sent", sent_at: c.db.now, error: null } : { status: n.attempts >= 4 ? "failed" : "queued", error }, { id: m.id });
}
