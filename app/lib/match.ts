// Smart Match (৳300): requirement → bKash → admin assigns 1 teacher (+1 replacement). See migration 1200.
import type { Requirement } from "~/components/posts/requirement-steps";
import type { PaymentStatus, PersonCard } from "./money";
import { call } from "./backend";

export type MatchStatus = "awaiting_payment" | "payment_review" | "searching" | "proposed" | "replacement_requested" | "completed" | "unfulfilled" | "cancelled";

export interface NewMatch extends Requirement {
  goals: string[];
  learning_styles: string[];
  teacher_qualities: string[];
  trial_topic?: string;
}

export interface MyMatch {
  id: string;
  code: string;
  status: MatchStatus;
  level: string;
  curriculum: string;
  subjects: string[];
  district: string | null;
  created_at: string;
  assigned_at: string | null;
  payment_request_id: string | null;
  payment_status: PaymentStatus | null;
  replacement_used: boolean;
  teacher: PersonCard | null;
  teacher_phone: string | null;
}

export interface TeacherMatch {
  id: string;
  code: string;
  status: MatchStatus;
  level: string;
  curriculum: string;
  subjects: string[];
  mode: string;
  district: string | null;
  thana: string | null;
  days: string[];
  time_slot: string | null;
  budget_min: number | null;
  budget_max: number | null;
  goals: string[];
  learning_styles: string[];
  trial_topic: string | null;
  note: string | null;
  assigned_at: string;
  student: PersonCard;
  phone: string | null;
}

export interface AdminMatch extends Omit<NewMatch, "mode"> {
  id: string;
  code: string;
  status: MatchStatus;
  mode_text: string;
  email: string;
  created_at: string;
  replacement_reason: string | null;
  admin_note: string | null;
  requester: PersonCard;
  t1: PersonCard | null;
  t2: PersonCard | null;
}

export const createSmartMatch = (p: NewMatch, voucher?: string | null) =>
  call<{ id: string; code: string; payment_request_id: string; amount_bdt: number }>("create_smart_match", { _p: p, _voucher: voucher ?? null });
export const renewMatchPayment = (id: string) => call<string>("renew_match_payment", { _match: id });
export const myMatches = () => call<MyMatch[]>("my_matches");
export const teacherMatches = () => call<TeacherMatch[]>("teacher_matches");
export const requestReplacement = (id: string, reason?: string) => call<void>("request_match_replacement", { _match: id, _reason: reason || null });
export const completeMatch = (id: string) => call<void>("complete_match", { _match: id });
export const adminListMatches = (status: string) => call<AdminMatch[]>("admin_list_matches", { _status: status });
export interface MatchPick { tsc_id: string; full_name: string | null; photo_url: string | null; institution: string | null; district: string | null; trust_score: number; score: number; why: string[]; check: string[] }
export const adminMatchSuggestions = (id: string) => call<MatchPick[]>("admin_match_suggestions", { _match: id });
export const adminAssignMatch = (id: string, tscId: string, note?: string) => call<void>("admin_assign_match", { _match: id, _teacher_tsc: tscId, _note: note || null });
export const adminUnfulfillMatch = (id: string, note?: string) => call<void>("admin_unfulfill_match", { _match: id, _note: note || null });

/** The signed-in user's unused legacy voucher (first service only), if any. */
export async function myVoucher() {
  return (await call<{ id: string; amount_bdt: number }[]>("my_vouchers"))[0] ?? null;
}
