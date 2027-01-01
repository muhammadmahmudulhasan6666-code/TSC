// Exams under a teacher's own name: types and calls (server: workers/core/exams.ts).
import type { Plan } from "~/components/money/plans";
import { call } from "./backend";

export interface ExamFace { id: string; code: string; title: string; brand: string; logo: string | null; parts: { subject: string; n: number }[]; n: number; minutes: number; neg: number; opens_at: string; closes_at: string; state: "soon" | "open" | "ending" | "closed" }
export interface ExamDesk { verified: boolean; admin: boolean; may: boolean; until: string | null; waiting: boolean; plans: Plan[]; per_month: number; seats: number; last: { brand: string; logo: string | null } | null; exams: (ExamFace & { sat: number; by: string | null })[] }
export interface ExamSheet extends ExamFace {
  swaps_left: number; mine: boolean; average: number | null;
  questions: { id: string; subject: string; topic: string | null; year: string | null; q: string; options: string[]; answer: number; explain: string | null; right: number }[];
  results: { id: string; name: string | null; tsc_id: string | null; rank: number | null; done: boolean; late: boolean; score: number | null; correct: number; wrong: number; ms: number | null }[];
}
export interface ExamForm { title: string; brand: string; logo: string | null; level: string; minutes: number; neg: boolean; opens_at: string; closes_at: string; parts: { subject: string; topics: string[]; n: number }[] }
export const getDesk = () => call<ExamDesk>("my_exam_desk");
export const buyExams = () => call<{ payment_request_id: string }>("exam_buy", { _plan: "exam_month" });
export const getTopics = (subject: string) => call<{ topic: string; n: number }[]>("exam_topics", { _subject: subject });
export const createExam = (p: ExamForm) => call<{ id: string; code: string }>("exam_create", { _p: p });
export const openSheet = (id: string) => call<ExamSheet>("exam_open", { _id: id });
export const swapQuestion = (id: string, question: string) => call("exam_swap", { _id: id, _question: question });
export const closeExam = (id: string) => call<{ gone: boolean }>("exam_close", { _id: id });
export const getDoor = (code: string) => call<ExamFace & { mine: boolean; set: { id: string; done: boolean } | null }>("exam_door", { _code: code });
export const enterExam = (code: string) => call<{ id: string }>("exam_enter", { _code: code });
export const myClassExams = () => call<{ teachers: { tsc_id: string; brand: string }[]; exams: (ExamFace & { set: { id: string; done: boolean; score: number | null } | null })[] }>("my_class_exams");
export const leaveTeacher = (tscId: string) => call("exam_leave", { _tsc_id: tscId });

/** What a datetime-local box holds, always in Bangladesh time wherever the teacher sits. */
export const toBox = (at: number) => new Date(at + 6 * 36e5).toISOString().slice(0, 16);
export const fromBox = (v: string) => { const t = Date.parse(`${v}:00+06:00`); return Number.isNaN(t) ? "" : new Date(t).toISOString(); };
