// How the real admission exams divide their MCQs, and the check that keeps a student's own paper close to them. Used by the server and the page.
// Read from several admission pages on 2 January 2027; a unit whose split was nowhere stated is not here.
export interface Pattern {
  code: string; bn: string; en: string; minutes: number; neg: number;
  /** Questions of each subject everyone answers. */
  must: Record<string, number>;
  /** Subjects to choose from: `k` of them, `n` questions each, at least one of `need`. */
  pick?: { from: string[]; k: number; n: number; need?: string[] };
  /** Marks of a right answer where it is not 1. */
  mark?: Record<string, number>;
  noteBn?: string; noteEn?: string;
}
export const PATTERNS: Pattern[] = [
  { code: "medical", bn: "Medical (MBBS, BDS)", en: "Medical (MBBS, BDS)", minutes: 75, neg: 0.25, must: { biology: 30, chemistry: 25, physics: 15, english: 15, gk: 15 } },
  { code: "buet_pre", bn: "BUET প্রিলি (MCQ)", en: "BUET preliminary (MCQ)", minutes: 60, neg: 0.25, must: { math: 34, physics: 33, chemistry: 33 }, noteBn: "২০২৫-২৬ থেকে BUET শুধু লিখিত পরীক্ষা নিয়েছে। এটা আগের প্রিলির ধাঁচ, গতি বাড়ানোর জন্য ভালো। এ বছরের নিয়ম BUET-এর বিজ্ঞপ্তিতে দেখে নিও।", noteEn: "For 2025-26 BUET held only a written test. This is the earlier preliminary, good for speed. Check BUET's own notice for this year." },
  { code: "cuet", bn: "CUET (প্রকৌশল)", en: "CUET (engineering)", minutes: 150, neg: 0.25, must: { math: 25, physics: 25, chemistry: 25, english: 25 }, mark: { math: 6, physics: 6, chemistry: 6, english: 2 }, noteBn: "২০২৫-২৬ এর ধাঁচ: মোট ৫০০ নম্বর। KUET সেবার লিখিত পরীক্ষা নিয়েছে।", noteEn: "As in 2025-26: 500 marks. KUET's test was written that year." },
  { code: "du_sci", bn: "ঢাবি বিজ্ঞান ইউনিট (MCQ)", en: "DU Science unit (MCQ)", minutes: 45, neg: 0.25, must: { physics: 15, chemistry: 15 }, pick: { from: ["math", "biology", "bangla", "english"], k: 2, n: 15 }, noteBn: "আসল পরীক্ষায় এর পরে ৪০ নম্বরের লিখিত থাকে।", noteEn: "The real exam also has a 40-mark written part." },
  { code: "du_arts", bn: "ঢাবি কলা, আইন ও সামাজিক বিজ্ঞান (MCQ)", en: "DU Arts, Law and Social Science (MCQ)", minutes: 45, neg: 0.25, must: { bangla: 15, english: 15, gk: 30 }, noteBn: "আসল পরীক্ষায় এর পরে ৪০ নম্বরের লিখিত থাকে।", noteEn: "The real exam also has a 40-mark written part." },
  { code: "du_biz", bn: "ঢাবি ব্যবসায় শিক্ষা (MCQ)", en: "DU Business Studies (MCQ)", minutes: 45, neg: 0.25, must: { english: 28 }, pick: { from: ["accounting", "business", "finance"], k: 2, n: 16 }, noteBn: "আসল পরীক্ষায় এর পরে ৪০ নম্বরের লিখিত থাকে।", noteEn: "The real exam also has a 40-mark written part." },
  { code: "gst_a", bn: "GST গুচ্ছ, A ইউনিট", en: "GST cluster, unit A", minutes: 60, neg: 0.25, must: { physics: 25, chemistry: 25 }, pick: { from: ["math", "biology", "bangla", "english"], k: 2, n: 25, need: ["math", "biology"] } },
  { code: "gst_b", bn: "GST গুচ্ছ, B ইউনিট", en: "GST cluster, unit B", minutes: 60, neg: 0.25, must: { bangla: 35, english: 35, gk: 30 } },
  { code: "gst_c", bn: "GST গুচ্ছ, C ইউনিট", en: "GST cluster, unit C", minutes: 60, neg: 0.25, must: { accounting: 35, business: 35, bangla: 15, english: 15 } },
  { code: "agri", bn: "কৃষি গুচ্ছ", en: "Agriculture cluster", minutes: 60, neg: 0.25, must: { biology: 30, physics: 20, chemistry: 20, math: 20, english: 10 } },
];
export const OWN_SUBJECTS = ["math", "physics", "chemistry", "biology", "english", "bangla", "gk", "ict", "accounting", "business", "finance", "economics"];
export type Parts = Record<string, number>;
export interface ModelAsk { pattern: string; parts: Parts; minutes: number }

/** The real paper, with the first choices where there is one. */
export const usual = (p: Pattern, chosen?: string[]): Parts => ({ ...p.must, ...Object.fromEntries((chosen ?? p.pick?.from ?? []).slice(0, p.pick?.k ?? 0).map((s) => [s, p.pick!.n])) });
export const totalOf = (parts: Parts) => Object.values(parts).reduce((a, b) => a + b, 0);

/** Why a paper is not like an exam anyone sits, or null when it is fine. Small changes are free: a fifth of the questions, and a little time. */
export function wrongShape(v: ModelAsk): "subject" | "size" | "shape" | "time" | null {
  const on = Object.entries(v.parts).filter(([, n]) => n !== 0), total = totalOf(v.parts);
  if (!on.length || on.some(([s, n]) => !OWN_SUBJECTS.includes(s) || !Number.isInteger(n) || n < 1)) return "subject";
  if (total < 10 || total > 100) return "size";
  if (!Number.isInteger(v.minutes)) return "time";
  if (v.pattern === "own") return v.minutes * 60 < total * 30 || v.minutes > total * 2 ? "time" : null;
  const p = PATTERNS.find((x) => x.code === v.pattern);
  if (!p) return "subject";
  const extra = on.map(([s]) => s).filter((s) => !(s in p.must));
  if (extra.some((s) => !p.pick?.from.includes(s)) || extra.length !== (p.pick?.k ?? 0) || (p.pick?.need && !extra.some((s) => p.pick!.need!.includes(s)))) return "subject";
  const real = usual(p, extra), off = Object.keys(real).reduce((n, s) => n + Math.abs((v.parts[s] ?? 0) - real[s]), 0);
  if (off > totalOf(real) / 5) return "shape";
  return v.minutes < p.minutes * 0.7 || v.minutes > p.minutes * 1.3 ? "time" : null;
}
