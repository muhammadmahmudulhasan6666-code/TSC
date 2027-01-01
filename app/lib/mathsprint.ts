// MathSprint client API (migration 1800). Public reads use plain fetch so pages pre-render.
import { publicRpc } from "./api";
import { call } from "./backend";

export type Tier = "junior" | "mid" | "senior";
export const TIERS: Tier[] = ["junior", "mid", "senior"];

export interface Edition {
  code: string;
  label: string;
  subject?: string;
  reg_opens_at: string;
  reg_closes_at: string;
  exam_at: string;
  late_start_minutes: number;
  seconds_per_question: number;
  questions_per_paper: number;
  tiers: Record<Tier, { bn: string; en: string }>;
  prizes: Partial<Record<Tier, string[]>>;
  results_published: boolean;
  registered: number;
}
export interface MyReg {
  edition: string;
  tier: Tier;
  status: "awaiting_payment" | "payment_review" | "registered" | "cancelled";
  registration_id: string;
  payment_request_id: string | null;
  /** Optional Preparation Companion purchase (2026-12-31 migration); missing on the older backend. */
  companion_status?: "none" | "awaiting_payment" | "payment_review" | "paid";
  attempt: { id: string; status: string; score: number; total_ms: number; rank: number | null } | null;
}
export interface Overview {
  editions: Edition[];
  prices: Partial<Record<Tier, number>>;
  me: MyReg[] | null;
}
export interface ExamState {
  status: "in_progress" | "submitted" | "auto_submitted" | "void";
  attempt_id: string;
  index?: number;
  total: number;
  image_url?: string | null;
  image_key?: string | null;
  num_options?: number;
  deadline?: string;
  server_now?: string;
  seconds?: number;
  strikes?: number;
  score?: number;
  total_ms?: number;
}
export interface BoardRow {
  rank: number;
  score: number;
  total: number;
  total_ms: number;
  name: string;
  institution_name: string | null;
  badge: string | null;
}

/** Signed-in → includes "me"; build time / logged out → public part only. */
export const msOverview = (signedIn = false) => (signedIn ? call<Overview>("ms_overview") : publicRpc<Overview>("ms_overview"));
export const msRegister = (edition: string, p: Record<string, unknown>) => call<{ registration_id: string; payment_request_id?: string; status?: string }>("ms_register", { _edition: edition, _p: p });
export const msBuyCompanion = (reg: string) =>
  call<{ payment_request_id: string | null; companion_status?: string }>("ms_buy_companion", { _registration: reg }).catch(async () => ({
    payment_request_id: await call<string>("ms_renew_payment", { _registration: reg }),
  }));
export const msRenewPayment = (reg: string) => call<string>("ms_renew_payment", { _registration: reg });
export const msStart = (edition: string, device: string) => call<ExamState>("ms_start", { _edition: edition, _device: device });
export const msState = (attempt: string) => call<ExamState>("ms_state", { _attempt: attempt });
export const msAnswer = (attempt: string, index: number, selected: string) => call<ExamState>("ms_answer", { _attempt: attempt, _index: index, _selected: selected });
export const msStrike = (attempt: string, kind: string) => call<ExamState>("ms_strike", { _attempt: attempt, _kind: kind });
export const msLeaderboard = (edition: string, tier: Tier) => publicRpc<BoardRow[]>("ms_leaderboard", { _edition: edition, _tier: tier });
export const msCertificate = (attempt: string) => publicRpc<Record<string, string | number | null> | null>("ms_certificate", { _attempt: attempt });

/** Stable per-browser id so an exam can only be open on one device at a time. */
export function deviceId() {
  try {
    let id = localStorage.getItem("tsc-device");
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem("tsc-device", id);
    }
    return id;
  } catch {
    return "nostorage";
  }
}

export const fmtMs = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.round((ms % 60000) / 1000)).padStart(2, "0")}`;

export interface MsReviewDone {
  published: true; /** false: an old paper, what the person chose was not saved */ kept: boolean; attempt: string; edition: string; label: string; name: string | null; school: string | null; score: number; total: number; total_ms: number; rank: number | null; flagged: boolean; players: number;
  questions: { index: number; image_url: string | null; image_key: string | null; answer: string | null; selected: string | null; correct: boolean }[];
}
export type MsReview = { published: false } | MsReviewDone;
export const msReview = (attempt: string) => call<MsReview>("ms_review", { _attempt: attempt });
