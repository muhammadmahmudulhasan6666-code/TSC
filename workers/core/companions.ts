// Preparation Companions: one book per Sprint and class group. The free part is a public file; the whole book opens after payment.
import { createPayment } from "./money.ts";
import { type Ctx, RETRY, fail, mustLogin, notify, reason, str } from "./util.ts";
import type { Row } from "./db.ts";

/** book → the price it is sold at. Only books whose PDFs are in storage stand here. */
export const BOOKS: Record<string, string> = { "math-junior": "mathsprint_junior", "math-mid": "mathsprint_mid", "math-senior": "mathsprint_senior",
  "physics-ssc": "companion_physics_ssc", "physics-hsc": "companion_physics_hsc", "chem-ssc": "companion_chem_ssc", "chem-hsc": "companion_chem_hsc", "bio-ssc": "companion_bio_ssc", "bio-hsc": "companion_bio_hsc" };
export const bookKey = (code: string) => `companions/${code}.pdf`;
const has = (code: unknown): code is string => typeof code === "string" && Object.hasOwn(BOOKS, code);

export const ownsBook = (c: Ctx, key: string) => c.db.find("companion_buys", { user_id: c.uid, status: "paid" }).some((b) => bookKey(b.book) === key);

export const companions: Record<string, (c: Ctx, a: any) => any> = {
  companions(c) {
    const mine = new Map<string, Row>(c.uid ? c.db.find("companion_buys", { user_id: c.uid }).map((b) => [b.book, b]) : []);
    return Object.entries(BOOKS).flatMap(([code, price]) => {
      const p = c.db.get("service_prices", { code: price }), b = mine.get(code);
      // A book taken off sale stays with those who bought it.
      return p?.is_active || b?.status === "paid" ? [{ code, price: p?.price_bdt ?? null, on_sale: !!p?.is_active, status: b?.status ?? null, pay: b && b.status !== "paid" ? b.payment_request_id : null }] : [];
    });
  },
  companion_buy(c, a) {
    const me = mustLogin(c), code = has(a._book) ? a._book : fail("book not found", "TS404");
    let b = c.db.get("companion_buys", { user_id: me, book: code });
    if (b?.status === "paid") fail("already yours", "TS409");
    if (b && c.db.has("payment_requests", { id: b.payment_request_id, status: "pending" })) return { payment_request_id: b.payment_request_id };
    b ??= c.db.insert("companion_buys", { user_id: me, book: code, status: "waiting", created_at: c.db.now })!;
    const pay = createPayment(c, BOOKS[code], "companion_buys", b.id, a._voucher);
    c.db.update("companion_buys", { payment_request_id: pay.id }, { id: b.id });
    return { payment_request_id: pay.id, amount_bdt: pay.amount_bdt };
  },
};

/** Called by setPayment when the payment of a book was reviewed or refunded. */
export function companionPaid(c: Ctx, pay: Row, ok: boolean, no: boolean) {
  const b = c.db.update("companion_buys", { status: ok ? "paid" : no ? "waiting" : "refunded" }, { id: str(pay.ref_id) })[0];
  if (!b) return;
  if (ok) notify(c, b.user_id, "mathsprint", "Preparation Companion এখন আপনার", "পুরো বইটা download করে নিন। বন্ধুদের সাথে মিলে পড়লে আরও মজা।", { link: "/companions" });
  else if (no) notify(c, b.user_id, "payment", "Payment যাচাই করা যায়নি", reason(pay.admin_note) + RETRY, { link: "/companions" });
}
