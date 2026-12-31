// BoostEdly MCQ: types and calls (server: workers/core/mcq.ts).
import { call } from "./backend";

export interface McqTest { no: number; id: string | null; status: "open" | "done" | null; score: number | null }
export interface McqMine {
  subject: string; sets: number; answered: number; correct: number; active: boolean; pack_status: string | null; payment_request_id: string | null; wrong: number | null;
  topics: { topic: string; right: number; n: number }[]; tests: McqTest[];
}
export interface McqHome {
  subjects: { code: string; questions: number; open: boolean; pack: boolean }[]; price: number | null; tests: number;
  me: { daily: { id: string; subject: string; status: "open" | "done"; score: number | null } | null; per: McqMine[] } | null;
}
export interface McqSet {
  id: string; subject: string; kind: "daily" | "test" | "wrong"; no: number | null; status: "open" | "done"; started_at: string; server_now: string; deadline: string | null;
  score?: number; correct?: number; wrong?: number; pack?: boolean;
  questions: { id: string; q: string; options: string[]; topic: string | null; year: string | null; answer?: number; explain?: string | null; picked?: number | null }[];
}
export const getMcq = () => call<McqHome>("mcq_home");
export const startSet = (subject: string, kind: string, no: number | null) => call<McqSet>("mcq_start", { _subject: subject, _kind: kind, _no: no });
export const submitSet = (id: string, picks: (number | null)[]) => call<McqSet>("mcq_submit", { _id: id, _value: picks });
export const buyPack = (subject: string) => call<{ payment_request_id: string }>("mcq_buy", { _subject: subject });

export const GROUPS: { code: string; bn: string; en: string; hintBn: string; hintEn: string; subjects: string[] }[] = [
  { code: "science", bn: "Science", en: "Science", hintBn: "SSC, HSC আর admission-এর ভিত", hintEn: "SSC, HSC and admission basics", subjects: ["physics", "chemistry", "math", "biology"] },
  { code: "commerce", bn: "Commerce", en: "Commerce", hintBn: "হিসাব থেকে ব্যবসা, এক জায়গায়", hintEn: "From accounts to business", subjects: ["accounting", "business", "finance"] },
  { code: "arts", bn: "Arts", en: "Arts", hintBn: "সমাজ, দেশ আর মানুষের গল্প", hintEn: "Society, country and people", subjects: ["history", "civics", "geography", "economics"] },
  { code: "common", bn: "সবার জন্য", en: "For everyone", hintBn: "যে group-ই হোক, এগুলো লাগবেই", hintEn: "Needed in every group", subjects: ["bangla", "english", "ict", "gk"] },
];
