// TSCI Solve: types and calls (server: workers/core/solve.ts and functions/api/solve.ts).
import type { Solved } from "../../workers/core/solver";
import type { Plan } from "~/components/money/plans";
import { call } from "./backend";

export type { Solved };
export interface SolveHome { free_per_day: number; paid_per_day: number; plans: Plan[]; seats_left: number; now: string; next_day: string; left: number; until: string | null; waiting: boolean; exam: boolean; room: boolean }
export interface Solve { id: string; status: string; lang: "bn" | "en"; subject: string; question: string; photo: string | null; answer: Solved | null; more: { ask: string; text: string }[]; more_left: number; code: string | null; bad: boolean; at: string }
export interface SolveCard { id: string; subject: string; question: string; final: string | null; at: string; photo: boolean; checked: boolean; more: number }
export const solveHome = () => call<SolveHome>("solve_home");
export const mySolves = (a: { find?: string; before?: string | null } = {}) => call<{ items: SolveCard[]; next: string | null }>("my_solves", { _find: a.find ?? "", _before: a.before ?? null });
export const getSolve = (id: string) => call<Solve>("solve_one", { _id: id });
export const buySolve = (plan: string) => call<{ payment_request_id: string }>("solve_buy", { _plan: plan });
export const shareSolve = (id: string, on = true) => call<{ code: string | null }>("solve_share", { _id: id, _on: on });
export const sharedSolve = (code: string) => call<{ subject: string; question: string; answer: Solved; lang: "bn" | "en" } | null>("solve_shared", { _code: code });
export const badSolve = (id: string) => call("solve_bad", { _id: id });
export const deleteSolve = (id: string) => call("solve_delete", { _id: id });
/** A question or a follow-up. This one takes minutes, so it has its own address and no retry. */
export async function askSolve(body: Record<string, unknown>): Promise<Solve> {
  const r = await fetch("/api/solve", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), d = await r.json().catch(() => null);
  if (!r.ok || !d) throw Object.assign(new Error(d?.message ?? "no answer"), { code: d?.code });
  return d as Solve;
}
