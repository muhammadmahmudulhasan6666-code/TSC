// The in-site reader: everything paid that has pages (MyNotes, Companions, course PDFs) is read here and nowhere else.
// The PDF itself never leaves storage for a buyer. An admin's browser draws its pages once, cut into shuffled tiles, into one
// bundle; a reader gets one page at a time, on one device at a time, at a human speed.
import { BOOKS, bookKey } from "./companions.ts";
import type { Row } from "./db.ts";
import { COLS, ROWS, order } from "./scramble.ts";
import { type Ctx, DAY, fail, int, isAdmin, mustAdmin, mustLogin, notify, str, tscIdOf } from "./util.ts";

interface Doc { src: string | null; title: string; may: boolean; own: boolean; back: string }
/** N12 = a note, B-math-mid = a Companion, L-<id> = a PDF lesson. */
function find(c: Ctx, id: string, next = false): Doc | null {
  const D = c.db, me = c.uid, boss = isAdmin(c);
  if (id.startsWith("B-")) {
    const code = id.slice(2);
    return Object.hasOwn(BOOKS, code) ? { src: bookKey(code), title: `Preparation Companion: ${code}`, own: false, back: "/companions", may: boss || D.has("companion_buys", { user_id: me, book: code, status: "paid" }) } : null;
  }
  if (id.startsWith("L-")) {
    let l = D.get("course_lessons", { id: id.slice(2) });
    const x = l && D.get("courses", { id: l.course_id });
    if (!l || !x || l.kind !== "pdf") return null;
    const own = x.teacher_id === me, open = l.status === "live" && ["live", "closed"].includes(x.status) && (l.free || D.has("course_buys", { course_id: x.id, buyer_id: me, status: "active" }));
    if (next && l.changes && (own || boss)) l = { ...l, ...l.changes } as Row;
    return { src: l.file_key, title: l.title, own, back: `/courses/${x.code}/learn`, may: boss || own || !!open };
  }
  const n = D.get("notes", ["upper(code) = upper(?)", id]);
  return n && { src: n.full_key, title: n.title, own: n.seller_id === me, back: `/mynotes/${n.code}`, may: boss || n.seller_id === me || D.has("note_purchases", { note_id: n.id, buyer_id: me, status: "paid" }) };
}
const open = (c: Ctx, a: Row) => {
  mustLogin(c);
  const id = str(a._doc) ?? "", d = find(c, id, a._next === true) ?? fail("not found", "TS404");
  return d.may ? { ...d, id } : fail("not yours", "TS403");
};

// Kept in memory only: who reads on which device, and how many pages were opened. Losing it costs a reader nothing.
const desks = new Map<string, { lease: string; at: number }>(), pace = new Map<string, number[]>(), told = new Map<string, number>();
export const QUICK = 90, LONG = 700; // pages in ten minutes, pages in a day; a person reading stays far below both
const calm = (c: Ctx, doc: string, now: number) => {
  const me = c.uid!, t = (pace.get(me) ?? []).filter((x) => x > now - DAY), fast = t.filter((x) => x > now - 6e5).length;
  if (fast >= QUICK || t.length >= LONG) {
    if (now - (told.get(me) ?? 0) > DAY) {
      told.set(me, now);
      for (const r of c.db.find("user_roles", { role: "super_admin" })) notify(c, r.user_id, "admin", "কেউ খুব দ্রুত পাতা খুলছে", `${tscIdOf(c, me) ?? "একজন user"} অল্প সময়ে ${t.length} পাতা খুলেছে (${doc})। আপাতত আটকে দেওয়া হয়েছে।`, { link: `/admin/users?q=${tscIdOf(c, me) ?? ""}` });
    }
    return false;
  }
  pace.set(me, [...t, now]);
  return true;
};

export const reader: Record<string, (c: Ctx, a: any) => any> = {
  reader_open(c, a) {
    const d = open(c, a), r = c.db.get("reader_docs", { src: d.src }), me = c.uid!;
    const base = { title: d.title, back: d.back, stamp: { id: tscIdOf(c, me) ?? "TSC", mail: c.db.val<string>("SELECT email FROM auth_users WHERE id = ?", me) } };
    if (!r) return { ...base, ready: false };
    const lease = crypto.randomUUID();
    desks.set(me, { lease, at: Date.parse(c.db.now) });
    return { ...base, ready: true, lease, cols: COLS, rows: ROWS, pages: JSON.parse(r.pages).map((p: number[]) => [p[2], p[3]]) };
  },
  /** Used by /api/page; `place` says where the tiles of this page belong. */
  reader_page(c, a) {
    const d = open(c, a), r = c.db.get("reader_docs", { src: d.src }) ?? fail("not ready", "TS404"), now = Date.parse(c.db.now), desk = desks.get(c.uid!), lease = str(a._lease), pages = JSON.parse(r.pages), n = int(a._n) ?? -1;
    if (!lease) fail("open the document first", "TS403");
    if (desk && desk.lease !== lease) fail("open on another device", "TS409");
    if (!pages[n]) fail("no such page", "TS404");
    if (!isAdmin(c) && !calm(c, d.id, now)) return { slow: true }; // returned, not thrown, so the note to the admin is kept
    desks.set(c.uid!, { lease: lease!, at: now });
    return { key: r.key, from: pages[n][0], length: pages[n][1], place: order(r.seed, n) };
  },
  /** Documents whose pages are not drawn yet, or whose PDF has changed since. */
  reader_todo(c) {
    mustAdmin(c);
    const D = c.db, have = new Set(D.all("SELECT src FROM reader_docs").map((r) => r.src));
    return [
      ...D.all("SELECT id, code, title, full_key AS src, preview_url FROM notes WHERE full_key IS NOT NULL AND price_bdt > 0 AND status IN ('live', 'takedown') ORDER BY created_at DESC").map((n) => ({ doc: n.code, title: n.title, src: n.src, ...(String(n.preview_url).includes("/v2-centered") && { preview: n.id }) })),
      ...Object.entries(BOOKS).filter(([, p]) => D.has("service_prices", { code: p, is_active: true })).map(([b]) => ({ doc: `B-${b}`, title: `Companion ${b}`, src: bookKey(b) })),
      ...D.all("SELECT id, title, file_key AS src FROM course_lessons WHERE kind = 'pdf' AND status = 'live' AND file_key IS NOT NULL").map((l) => ({ doc: `L-${l.id}`, title: l.title, src: l.src })),
    ].filter((x) => !have.has(x.src));
  },
  reader_save(c, a) {
    mustAdmin(c);
    const D = c.db, p = a._p ?? {}, pages = p.pages, d = find(c, str(p.doc) ?? "") ?? fail("not found", "TS404");
    if (d.src !== p.src) fail("the file changed meanwhile", "TS409");
    const file = D.get("media_files", { key: str(p.key), kind: "pages", owner_id: c.uid }) ?? fail("bad file", "TS403");
    if (!/^[0-9a-f]{32}$/.test(String(p.seed))) fail("bad seed", "TS422");
    let at = 0;
    if (!Array.isArray(pages) || !pages.length || pages.length > 600) fail("no pages", "TS422");
    for (const x of pages) {
      if (!Array.isArray(x) || x.length !== 4 || !x.every((v) => Number.isInteger(v) && v > 0 || v === 0) || x[0] !== at || x[1] < 1 || x[2] < 1 || x[3] < 1) fail("bad pages", "TS422");
      at += x[1];
    }
    if (at !== file.size_bytes) fail("bad pages", "TS422");
    D.del("reader_docs", { src: d.src });
    D.insert("reader_docs", { src: d.src, key: file.key, seed: p.seed, pages: JSON.stringify(pages), made_at: D.now });
    return pages.length;
  },
};
