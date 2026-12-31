// TSC MCQ: types and calls (server: workers/core/mcq.ts).
import { call } from "./backend";

export type McqKind = "set" | "past" | "wrong" | "build";
export interface McqRecent { id: string; test: string; subject: string; topic: string | null; no: number | null; score: number; full: number; correct: number; wrong: number; n: number; day: string; rank: number | null; players: number }
export interface McqVotes { likes: number; rating: number | null; raters: number; my_like: boolean; my_rating: number | null }
export interface McqHistory { total: number; active_days: number; streak: number; best: number; days: { day: string; n: number }[]; items: (McqRecent & { likes: number; my_like: boolean; my_rating: number | null })[]; more: boolean }
export interface McqMe {
  premium: boolean; premium_until: string | null; payment: string | null; used: number; total: number; today: number; days: { day: string; n: number }[];
  right: number; answered: number; wrong: number; recent: McqRecent[]; topics: { topic: string; subject: string; right: number; n: number }[];
}
export interface McqHome { subjects: { code: string; tests: number; questions: number }[]; price: number | null; free_per_day: number; me: McqMe | null }
export interface McqTopic { topic: string; kind: McqKind; tests: { id: string; no: number; n: number; minutes: number; done: boolean; open: boolean; score: number | null; likes: number }[] }
export interface McqPaper {
  id: string; test: string | null; subject: string; kind: McqKind; topic: string | null; no: number | null; status: "open" | "done"; started_at: string; server_now: string; deadline: string; mark: number; neg: number;
  score?: number; correct?: number; wrong?: number; ms?: number; late?: boolean; first?: boolean; rank?: number | null; players?: number; votes?: McqVotes | null;
  board?: { rank: number; name: string | null; school: string | null; score: number; ms: number; me: boolean }[];
  questions: { id: string; q: string; options: string[]; topic: string | null; year: string | null; answer?: number; explain?: string | null; picked?: number | null }[];
}
export const getMcq = () => call<McqHome>("mcq_home");
export const getMcqSubject = (subject: string) => call<{ subject: string; topics: McqTopic[] }>("mcq_subject", { _subject: subject });
export const startExam = (test: string) => call<McqPaper>("mcq_start", { _test: test });
export const buildExam = (v: { subject: string | null; level: string | null; n: number }) => call<McqPaper>("mcq_start", { _test: "build", _value: v });
export const openExam = (id: string) => call<McqPaper>("mcq_set", { _id: id });
export const submitExam = (id: string, picks: (number | null)[]) => call<McqPaper>("mcq_submit", { _id: id, _value: picks });
export const getHistory = (from = 0) => call<McqHistory>("mcq_history", { _from: from });
export const voteExam = (test: string, v: { like?: boolean; rating?: number }) => call<McqVotes>("mcq_vote", { _test: test, _like: v.like ?? null, _rating: v.rating ?? null });
export const buyPremium = () => call<{ payment_request_id: string }>("mcq_buy");

export const GROUPS: { code: string; bn: string; en: string; hintBn: string; hintEn: string; subjects: string[] }[] = [
  { code: "science", bn: "Science", en: "Science", hintBn: "SSC, HSC আর admission-এর ভিত", hintEn: "SSC, HSC and admission basics", subjects: ["physics", "chemistry", "math", "biology"] },
  { code: "commerce", bn: "Commerce", en: "Commerce", hintBn: "হিসাব থেকে ব্যবসা, এক জায়গায়", hintEn: "From accounts to business", subjects: ["accounting", "business", "finance", "economics"] },
  { code: "arts", bn: "Arts", en: "Arts", hintBn: "ভাষা, দেশ আর মানুষের গল্প", hintEn: "Language, country and people", subjects: ["bangla", "english", "gk", "history", "civics", "geography", "ict"] },
];
