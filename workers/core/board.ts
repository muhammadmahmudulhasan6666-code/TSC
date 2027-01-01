// The admin board: every feature with the number of things in each state.
import { type Ctx, VSQL, isAdmin } from "./util.ts";

type Tone = "wait" | "ok" | "no" | "idle";
interface Part { state: string; n: number; tone: Tone }

/** ID checked, nobody pressed Verified yet. */
const READY = `verification_status = 'under_review' AND EXISTS (SELECT 1 FROM verification_documents d WHERE d.user_id = teacher_profiles.user_id AND d.status = 'verified') AND NOT EXISTS (SELECT 1 FROM verification_documents d WHERE d.user_id = teacher_profiles.user_id AND d.status = 'pending')`;

export const board: Record<string, (c: Ctx, a: any) => any> = {
  admin_board(c) {
    if (!isAdmin(c)) return null;
    const D = c.db, out: Record<string, Part[]> = {};
    const by = (key: string, table: string, parts: [state: string, tone: Tone, where: string][]) => {
      const count = () => D.one(`SELECT ${parts.map(([, , w], i) => `sum(CASE WHEN ${w} THEN 1 ELSE 0 END) AS n${i}`).join(", ")} FROM ${table}`)!, r = key === "teachers" ? count() : D.keep(`board_${key}`, table, "", count); // teachers also depend on their documents
      out[key] = parts.map(([state, tone], i) => ({ state, tone, n: r[`n${i}`] ?? 0 }));
    };
    const is = (...s: string[]) => `status IN (${s.map((x) => `'${x}'`).join(", ")})`;
    const plain = (key: string, table: string, wait = "pending", ok = "approved") => by(key, table, [["pending", "wait", is(wait)], ["approved", "ok", is(ok)], ["rejected", "no", is("rejected")]]);
    by("payments", "payment_requests", [["pending", "wait", "status = 'pending' AND (trx_id IS NOT NULL OR amount_bdt = 0)"], ["refund_due", "wait", is("refund_due")], ["approved", "ok", is("approved")], ["rejected", "no", is("rejected")], ["refunded", "idle", is("refunded")]]);
    by("teachers", "teacher_profiles", [["under_review", "wait", READY], ["verified", "ok", VSQL], ["pending", "idle", `verification_status IN ('pending', 'under_review') AND NOT (${READY})`], ["rejected", "no", "verification_status = 'rejected'"]]);
    plain("docs", "verification_documents", "pending", "verified");
    by("changes", "profile_change_requests", [["pending", "wait", is("pending")], ["approved", "ok", is("approved", "partially_approved")], ["rejected", "no", is("rejected")]]);
    plain("media", "teacher_media");
    by("unlocks", "contact_unlocks", [["pending_teacher", "wait", is("pending_teacher", "payment_review")], ["accepted", "ok", is("accepted")], ["rejected", "no", is("rejected", "expired", "cancelled")]]);
    by("matches", "smart_match_requests", [["open", "wait", is("searching", "replacement_requested", "payment_review")], ["done", "ok", "teacher_1 IS NOT NULL"], ["all", "idle", "1"]]);
    by("posts", "tuition_posts", [["pending_review", "wait", is("pending_review")], ["open", "ok", is("open")], ["expired", "idle", is("expired", "closed", "filled")], ["rejected", "no", is("rejected", "removed")]]);
    plain("reviews", "reviews");
    by("trials", "trial_bookings", [["disputed", "wait", is("disputed")], ["accepted", "idle", is("requested", "accepted", "awaiting_confirmation")], ["completed", "ok", is("completed")], ["cancelled", "no", is("cancelled", "no_show", "declined", "expired")]]);
    by("notes", "notes", [["review", "wait", "status = 'pending_review' OR (status = 'live' AND next IS NOT NULL AND stage IS NULL)"], ["writer", "idle", "stage IN ('changes', 'offer')"], ["live", "ok", is("live")], ["closed", "no", is("rejected", "takedown")]]);
    by("payouts", "note_payouts", [["requested", "wait", is("requested")], ["paid", "ok", is("paid")], ["rejected", "no", is("rejected")]]);
    by("courses", "courses", [["pending", "wait", "status = 'pending' OR changes IS NOT NULL"], ["live", "ok", is("live")], ["all", "idle", "1"]]);
    plain("community", "community_posts");
    plain("materials", "free_materials");
    plain("stories", "success_stories");
    by("ambassadors", "ambassadors", [["pending", "wait", is("applied")], ["approved", "ok", is("active")], ["rejected", "no", is("rejected")]]);
    by("quiz", "quiz_questions", [["differs", "wait", "review = 'pending' AND checked = 'differs'"], ["checking", "idle", "review = 'pending' AND checked IS NOT 'differs'"], ["live", "ok", "is_active"], ["off", "no", "review = 'no'"]]);
    by("knowledge", "note_requests", [["new", "wait", is("new")], ["working", "wait", is("working")], ["ready", "idle", is("ready")], ["paid", "ok", is("paid")], ["closed", "no", is("declined", "dropped", "refunded")]]);
    by("support", "support_requests", [["open", "wait", is("new", "in_progress")], ["resolved", "ok", is("resolved")], ["declined", "no", is("declined")]]);
    by("messages", "messages", [["unread", "wait", "NOT from_admin AND read_at IS NULL"], ["all", "idle", "1"]]);
    by("guard", "guard_flags", [["open", "wait", is("open")], ["done", "ok", "status <> 'open'"]]);
    by("sprint", "ms_registrations", [["registered", "ok", is("registered")], ["waiting", "idle", is("awaiting_payment", "payment_review")]]);
    by("portfolio", "teacher_portfolios", [["live", "ok", "enabled"], ["off", "idle", "NOT enabled"]]);
    return out;
  },
};
