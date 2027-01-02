// TSC MCQ: types and calls (server: workers/core/mcq.ts).
import type { Plan } from "~/components/money/plans";
import type { ModelAsk } from "../../workers/core/patterns";
import { call } from "./backend";

export type McqKind = "set" | "mmh" | "topic" | "past" | "wrong" | "build" | "model" | "class";
export interface McqRecent { id: string; test: string; subject: string; topic: string | null; no: number | null; score: number; full: number; correct: number; wrong: number; n: number; day: string; rank: number | null; players: number }
export interface McqVotes { likes: number; rating: number | null; raters: number; my_like: boolean; my_rating: number | null }
export interface McqHistory { total: number; active_days: number; streak: number; best: number; days: { day: string; n: number }[]; items: (McqRecent & { likes: number; my_like: boolean; my_rating: number | null })[]; more: boolean }
export interface McqMe {
  premium: boolean; premium_until: string | null; model: boolean; model_until: string | null; payment: string | null; used: number; total: number; today: number; days: { day: string; n: number }[];
  right: number; answered: number; wrong: number; recent: McqRecent[]; topics: { topic: string; subject: string; right: number; n: number }[];
}
export interface McqHome { subjects: { code: string; tests: number; questions: number }[]; plans: Plan[]; model_plans: Plan[]; free_per_day: number; now: string; next_day: string; me: McqMe | null }
export interface McqTopic { topic: string; kind: McqKind; tests: { id: string; no: number; n: number; minutes: number; main?: string; done: boolean; open: boolean; score: number | null; likes: number }[] }
export interface McqPaper {
  id: string; test: string | null; subject: string; kind: McqKind; topic: string | null; no: number | null; status: "open" | "done"; started_at: string; server_now: string; deadline: string; mark: number; neg: number; full: number; n?: number; cls?: { title: string; brand: string; logo: string | null; closes_at: string | null; hidden: boolean }; shape: { pattern: string; parts: [subject: string, n: number, mark: number][] } | null;
  sheet?: { subject: string; n: number; mark: number; right: number; wrong: number; score: number }[] | null;
  score?: number; correct?: number; wrong?: number; ms?: number; late?: boolean; first?: boolean; rank?: number | null; players?: number; votes?: McqVotes | null;
  board?: { rank: number; name: string | null; school: string | null; score: number; ms: number; me: boolean }[];
  questions: { id: string; subject: string; q: string; options: string[]; topic: string | null; year: string | null; answer?: number; explain?: string | null; picked?: number | null }[];
}
export interface McqStanding { ends_at: string; players: number; top: McqStander[]; me: (McqStander & { gap: number }) | null }
interface McqStander { rank: number; name: string | null; school: string | null; points: number; exams: number; me: boolean }
export const getStanding = () => call<McqStanding>("mcq_standing");
export const getMcq = () => call<McqHome>("mcq_home");
export const getMcqSubject = (subject: string) => call<{ subject: string; topics: McqTopic[] }>("mcq_subject", { _subject: subject });
export interface McqIndex { subject: string; topic: string; kind: McqKind; tests: number; of?: Record<string, number> }
export const getMcqIndex = () => call<McqIndex[]>("mcq_index");
export const startExam = (test: string) => call<McqPaper>("mcq_start", { _test: test });
export const buildExam = (v: { subject: string | null; level: string | null; n: number }) => call<McqPaper>("mcq_start", { _test: "build", _value: v });
export interface McqModels { stock: Record<string, number>; may: boolean; plans: Plan[]; mine: { id: string; day: string; open: boolean; pattern: string; n: number; score: number | null; full: number; correct: number; wrong: number; ms: number | null }[] }
export const getModels = () => call<McqModels>("mcq_models");
export const startModel = (v: ModelAsk) => call<McqPaper>("mcq_start", { _test: "model", _value: v });
export const openExam = (id: string) => call<McqPaper>("mcq_set", { _id: id });
export const submitExam = (id: string, picks: (number | null)[]) => call<McqPaper>("mcq_submit", { _id: id, _value: picks });
export interface McqGuardian { exams: number; active_days: number; average: number | null; before: number | null; best: number | null; asked: number; ms: number; subjects: { subject: string; right: number; n: number }[]; weak: { topic: string; subject: string; right: number; n: number }[]; models: { pattern: string; day: string; score: number; full: number }[] }
export const getGuardian = (days: number) => call<McqGuardian>("mcq_guardian", { _days: days });
export const getHistory = (from = 0) => call<McqHistory>("mcq_history", { _from: from });
export interface McqMistakes { total: number; premium: boolean; more: boolean; items: { id: string; subject: string; topic: string | null; year: string | null; q: string; options: string[]; answer: number; explain: string | null; day: string; picked: number | null }[] }
export const getMistakes = (from = 0) => call<McqMistakes>("mcq_mistakes", { _from: from });
export const voteExam = (test: string, v: { like?: boolean; rating?: number }) => call<McqVotes>("mcq_vote", { _test: test, _like: v.like ?? null, _rating: v.rating ?? null });
export const buyPremium = (plan: string) => call<{ payment_request_id: string }>("mcq_buy", { _plan: plan });

/** Exams by goal. Hints: what ten questions hold. */
export const TRACKS: { code: string; bn: string; en: string }[] = [
  { code: "engineering", bn: "BUET, CKRUET ধাঁচে: Math, Physics, Chemistry", en: "Maths, Physics, Chemistry" },
  { code: "medical", bn: "Biology, Chemistry, Physics, English, GK", en: "Biology, Chemistry, Physics, English, GK" },
  { code: "unit_ka", bn: "Physics, Chemistry, Math, Biology", en: "Physics, Chemistry, Maths, Biology" },
  { code: "unit_kha", bn: "বাংলা, English, সাধারণ জ্ঞান", en: "Bangla, English, GK" },
  { code: "unit_ga", bn: "English, হিসাববিজ্ঞান, ব্যবসা, Finance, বাংলা", en: "English, Accounting, Business, Finance, Bangla" },
  { code: "unit_gha", bn: "বাংলা, English, সাধারণ জ্ঞান বেশি", en: "Bangla, English and more GK" },
  { code: "unit_cha", bn: "সাধারণ জ্ঞান, বাংলা, English (আঁকা ছাড়া)", en: "GK, Bangla, English (drawing not included)" },
];
const UNI: Record<string, [string, string]> = { JnU: ["জগন্নাথ বিশ্ববিদ্যালয়", "Jagannath University"], CoU: ["কুমিল্লা বিশ্ববিদ্যালয়", "Comilla University"], GST: ["GST গুচ্ছ", "GST cluster"], DU: ["ঢাকা বিশ্ববিদ্যালয়", "University of Dhaka"], RU: ["রাজশাহী বিশ্ববিদ্যালয়", "University of Rajshahi"], CU: ["চট্টগ্রাম বিশ্ববিদ্যালয়", "University of Chittagong"], JU: ["জাহাঙ্গীরনগর বিশ্ববিদ্যালয়", "Jahangirnagar University"], KU: ["খুলনা বিশ্ববিদ্যালয়", "Khulna University"] };
/** Medical, dental, armed forces and agriculture cluster papers have no unit. */
const MED: Record<string, [string, string]> = { MAT: ["Medical ভর্তি (MBBS)", "Medical admission (MBBS)"], DAT: ["Dental ভর্তি (BDS)", "Dental admission (BDS)"], AFMC: ["AFMC ভর্তি", "AFMC admission"], Agri: ["কৃষি গুচ্ছ", "Agriculture cluster"] };
/** "JnU-B 05-06" → the university, its unit and the session. Null for an ordinary topic. */
export function pastOf(topic: string | null | undefined, l: "bn" | "en") {
  const m = /^(?:([A-Za-z]+)-([A-Z])|(MAT|DAT|AFMC|Agri)()) (\d\d)-(\d\d)$/.exec(topic ?? "");
  if (!m) return null;
  const code = m[1] ?? m[3], from = (+m[5] > 60 ? 1900 : 2000) + +m[5], year = `${from}-${m[6]}`, i = l === "bn" ? 0 : 1;
  return { code, uni: (MED[code] ?? UNI[code])?.[i] ?? code, unit: m[2] ?? "", year: l === "bn" ? year.replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d]) : year, sort: from };
}
/** "SSC Dhaka 2019" → a board paper. */
const BOARDS: Record<string, string> = { All: "সব বোর্ড", Dhaka: "ঢাকা", Rajshahi: "রাজশাহী", Cumilla: "কুমিল্লা", Jashore: "যশোর", Chattogram: "চট্টগ্রাম", Barishal: "বরিশাল", Sylhet: "সিলেট", Dinajpur: "দিনাজপুর", Mymensingh: "ময়মনসিংহ", Madrasah: "মাদ্রাসা", Technical: "কারিগরি" };
const boardOf = (topic: string) => /^(SSC|HSC) (.+) (\d{4})$/.exec(topic);
export type McqLane = "mmh" | "chapter" | "past" | "board" | "goal";
export const laneOf = (r: McqIndex): McqLane => (TRACKS.some((t) => t.code === r.subject) ? "goal" : r.kind === "mmh" ? "mmh" : r.kind !== "past" ? "chapter" : boardOf(r.topic) ? "board" : "past");
/** The year a real paper was set in; a session counts as its first year. */
export const yearOf = (topic: string) => { const b = boardOf(topic), p = pastOf(topic, "en"); return b ? Number(b[3]) : p ? p.sort : null; };
/** Which exam a real paper belongs to: SSC, HSC, a university, medical. */
export const examOf = (topic: string, l: "bn" | "en"): [string, string] | null => { const b = boardOf(topic), p = pastOf(topic, l); return b ? [b[1], b[1]] : p ? [p.code, p.uni] : null; };
/** The name of an exam as people say it. */
export const topicName = (topic: string | null | undefined, l: "bn" | "en") => { const p = pastOf(topic, l), b = boardOf(topic ?? ""); if (b) return l === "bn" ? `${b[1]} ${b[3].replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[+d])}, ${BOARDS[b[2]] ?? b[2]}${b[2] === "All" ? "" : " বোর্ড"}` : `${b[1]} ${b[3]}, ${b[2] === "All" ? "All boards" : `${b[2]} Board`}`; return p ? `${p.uni}${p.unit ? `, ${p.unit} Unit` : ""} ${p.year}` : (topic ?? null); };

export const GROUPS: { code: string; bn: string; en: string; hintBn: string; hintEn: string; subjects: string[] }[] = [
  { code: "science", bn: "Science", en: "Science", hintBn: "SSC, HSC আর admission-এর ভিত", hintEn: "SSC, HSC and admission basics", subjects: ["physics", "chemistry", "math", "biology"] },
  { code: "commerce", bn: "Commerce", en: "Commerce", hintBn: "হিসাব থেকে ব্যবসা, এক জায়গায়", hintEn: "From accounts to business", subjects: ["accounting", "business", "finance", "economics"] },
  { code: "arts", bn: "Arts", en: "Arts", hintBn: "ভাষা, দেশ আর মানুষের গল্প", hintEn: "Language, country and people", subjects: ["bangla", "english", "gk", "history", "civics", "geography", "ict"] },
];
